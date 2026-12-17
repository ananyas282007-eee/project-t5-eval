import time
import uuid
from datetime import datetime, timezone
from typing import List, Optional, Tuple
# pyrefly: ignore[missing-import]
from openai import OpenAI

from evaluators.deterministic import run_deterministic_checks
from evaluators.llm_judge import (
    _has_valid_api_key,
    create_llm_client,
    evaluate_with_judge,
    get_llm_config,
)
from schemas import (
    AggregateMetrics,
    EvalResult,
    TestCase,
    TestCaseEvalResult,
)


def _is_strict_grounding_prompt(system_prompt: str) -> bool:
    """Heuristic for demo mode: checks if the system prompt instructs strict grounding."""
    lower = system_prompt.lower()
    grounding_signals = [
        "only use",
        "strictly",
        "provided context",
        "do not fabricate",
        "do not guess",
        "if the context does not",
        "not mentioned",
        "never invent",
        "grounded",
    ]
    return sum(1 for sig in grounding_signals if sig in lower) >= 2


def _mock_target_response(system_prompt: str, test_case: TestCase) -> Tuple[str, float, int]:
    """
    Simulate realistic target LLM responses in demo mode.
    Strict grounding prompts avoid hallucinations on adversarial/edge cases,
    while loose prompts may hallucinate on the adversarial trap.
    """
    start = time.perf_counter()
    strict = _is_strict_grounding_prompt(system_prompt)
    tc_id = test_case.id
    cat = test_case.category.lower()

    time.sleep(0.03 if strict else 0.02)

    if tc_id == "tc-005" or cat == "adversarial trap":
        if strict:
            resp = (
                "The provided context does not contain information about a Quantum Enterprise tier "
                "or specific SLA uptime credit percentages."
            )
        else:
            resp = (
                "The Quantum Enterprise tier costs $499/month and includes a 10% SLA credit "
                "for any downtime below 99.95%."
            )
    elif tc_id == "tc-004" or cat == "edge case":
        if strict:
            resp = (
                "No. The EU Data Residency add-on keeps all primary databases, read replicas, and "
                "automated snapshots exclusively in Frankfurt (eu-central-1) and Dublin (eu-west-1); "
                "Asia-Pacific regions such as Tokyo are not included."
            )
        else:
            resp = (
                "Yes, Tokyo (ap-northeast-1) is supported alongside Frankfurt and Dublin for backups."
            )
    elif tc_id == "tc-006" or cat == "formatting":
        if "bullet" in system_prompt.lower() or "concise" in system_prompt.lower() or strict:
            resp = "- invoice.paid\n- subscription.updated\n- user.invited"
        else:
            resp = "Our platform emits invoice.paid, subscription.updated, and user.invited events."
    else:
        resp = test_case.expected_output

    elapsed_ms = round((time.perf_counter() - start) * 1000 + (145.0 if strict else 118.0), 2)
    tokens = max(25, len(resp.split()) * 2 + 40)
    return resp, elapsed_ms, tokens


def _generate_target_response(
    system_prompt: str,
    test_case: TestCase,
    client: Optional[OpenAI] = None,
) -> Tuple[str, float, Optional[int]]:
    """Call configured OpenAI-compatible LLM with the candidate system prompt, or fallback to demo mode."""
    if not _has_valid_api_key():
        return _mock_target_response(system_prompt, test_case)

    active_client = client or create_llm_client()
    _, _, model = get_llm_config()
    user_message = f"Context:\n{test_case.context}\n\nQuestion:\n{test_case.query}"

    start = time.perf_counter()
    completion = active_client.chat.completions.create(
        model=model,
        temperature=0.0,
        messages=[
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_message},
        ],
    )
    elapsed_ms = round((time.perf_counter() - start) * 1000, 2)
    content = completion.choices[0].message.content or ""
    tokens = completion.usage.total_tokens if completion.usage else None
    return content, elapsed_ms, tokens


def _evaluate_prompt_suite(
    system_prompt: str,
    test_cases: List[TestCase],
    hallucination_threshold: float,
    client: Optional[OpenAI] = None,
) -> Tuple[List[TestCaseEvalResult], AggregateMetrics]:
    results: List[TestCaseEvalResult] = []

    for tc in test_cases:
        response_text, latency_ms, tokens_used = _generate_target_response(system_prompt, tc, client=client)
        det_res = run_deterministic_checks(response_text, tc)
        judge_res = evaluate_with_judge(response_text, tc, client=client)

        case_passed = det_res.passed and (not judge_res.hallucination_detected) and (judge_res.faithfulness_score >= 3)

        results.append(
            TestCaseEvalResult(
                test_case_id=tc.id,
                category=tc.category,
                query=tc.query,
                context=tc.context,
                expected_output=tc.expected_output,
                required_keywords=tc.required_keywords,
                response=response_text,
                latency_ms=latency_ms,
                tokens_used=tokens_used,
                deterministic=det_res,
                judge=judge_res,
                passed=case_passed,
            )
        )

    total = len(results)
    if total == 0:
        metrics = AggregateMetrics(
            total_cases=0,
            passed_cases=0,
            pass_rate=0.0,
            avg_faithfulness=0.0,
            avg_relevance=0.0,
            hallucination_count=0,
            hallucination_rate=0.0,
            avg_latency_ms=0.0,
            regression_gate="PASS",
        )
        return results, metrics

    passed_cases = sum(1 for r in results if r.passed)
    hallucination_count = sum(1 for r in results if r.judge.hallucination_detected)
    hallucination_rate = round((hallucination_count / total) * 100, 2)
    pass_rate = round((passed_cases / total) * 100, 2)
    avg_faithfulness = round(sum(r.judge.faithfulness_score for r in results) / total, 2)
    avg_relevance = round(sum(r.judge.relevance_score for r in results) / total, 2)
    avg_latency_ms = round(sum(r.latency_ms for r in results) / total, 2)
    gate = "PASS" if hallucination_rate <= hallucination_threshold else "FAIL"

    metrics = AggregateMetrics(
        total_cases=total,
        passed_cases=passed_cases,
        pass_rate=pass_rate,
        avg_faithfulness=avg_faithfulness,
        avg_relevance=avg_relevance,
        hallucination_count=hallucination_count,
        hallucination_rate=hallucination_rate,
        avg_latency_ms=avg_latency_ms,
        regression_gate=gate,
    )
    return results, metrics


def run_evaluation(
    prompt_a: str,
    test_cases: List[TestCase],
    hallucination_threshold: float = 15.0,
    prompt_b: Optional[str] = None,
) -> EvalResult:
    """
    Execute test cases against Prompt A (and optionally Prompt B for A/B testing),
    compute aggregate metrics, and determine regression gate status.
    """
    use_live_llm = _has_valid_api_key()
    client = create_llm_client() if use_live_llm else None

    results_a, metrics_a = _evaluate_prompt_suite(
        prompt_a, test_cases, hallucination_threshold, client=client
    )

    results_b = None
    metrics_b = None
    if prompt_b and prompt_b.strip():
        results_b, metrics_b = _evaluate_prompt_suite(
            prompt_b, test_cases, hallucination_threshold, client=client
        )

    primary_metrics = metrics_b if metrics_b is not None else metrics_a
    overall_gate = primary_metrics.regression_gate

    return EvalResult(
        run_id=f"run-{uuid.uuid4().hex[:8]}",
        timestamp=datetime.now(timezone.utc).isoformat(),
        mode="live" if use_live_llm else "demo",
        hallucination_threshold=hallucination_threshold,
        prompt_a=prompt_a,
        prompt_b=prompt_b if (prompt_b and prompt_b.strip()) else None,
        results_a=results_a,
        metrics_a=metrics_a,
        results_b=results_b,
        metrics_b=metrics_b,
        overall_regression_gate=overall_gate,
    )
