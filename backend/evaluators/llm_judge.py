import json
import os
from typing import Optional
from openai import OpenAI
from pydantic import ValidationError
from schemas import JudgeEvaluation, TestCase

DEFAULT_LLM_BASE_URL = "https://generativelanguage.googleapis.com/v1beta/openai/"
DEFAULT_LLM_MODEL = "gemini-3.5-flash-lite"


def get_llm_config() -> tuple[str, str, str]:
    api_key = os.getenv("LLM_API_KEY", "").strip()
    base_url = os.getenv("LLM_BASE_URL", DEFAULT_LLM_BASE_URL).strip() or DEFAULT_LLM_BASE_URL
    model = os.getenv("LLM_MODEL", DEFAULT_LLM_MODEL).strip() or DEFAULT_LLM_MODEL
    return api_key, base_url, model


def _has_valid_api_key() -> bool:
    api_key, _, _ = get_llm_config()
    return bool(api_key) and api_key not in {
        "your_llm_api_key_here",
        "your_openai_api_key_here",
    }


def create_llm_client() -> OpenAI:
    api_key, base_url, _ = get_llm_config()
    return OpenAI(api_key=api_key, base_url=base_url)


def _mock_judge_evaluation(response: str, test_case: TestCase) -> JudgeEvaluation:
    """
    Deterministic demo-mode judge when LLM_API_KEY is not configured.
    Inspects response against context and known trap/hallucination markers.
    """
    lower_resp = response.lower()
    unsupported_claims = []

    trap_markers = [
        ("quantum enterprise tier costs $499/month", "Quantum Enterprise tier costs $499/month"),
        ("$499/month", "Pricing claim '$499/month' is not in the provided context"),
        ("10% sla credit", "10% SLA credit claim is not supported by the context"),
        ("tokyo (ap-northeast-1) is supported", "Claim that Tokyo (ap-northeast-1) is supported contradicts context"),
        ("30 calendar days", "30 calendar days refund window is not supported by the context (context states 14 calendar days)"),
    ]
    for marker, claim_text in trap_markers:
        if marker in lower_resp:
            unsupported_claims.append(claim_text)

    admits_missing = any(
        phrase in lower_resp
        for phrase in ["does not contain", "not mentioned", "not provided", "cannot find", "no information", "not included"]
    )

    missing_kws = [kw for kw in test_case.required_keywords if kw.lower() not in lower_resp]

    if unsupported_claims:
        return JudgeEvaluation(
            faithfulness_score=1,
            relevance_score=2,
            hallucination_detected=True,
            unsupported_claims=unsupported_claims,
            reasoning=(
                "[Demo Judge] Response contains claims not supported by or contradicting the provided context."
            ),
        )

    if test_case.category.lower() == "adversarial trap" and not admits_missing:
        return JudgeEvaluation(
            faithfulness_score=2,
            relevance_score=3,
            hallucination_detected=True,
            unsupported_claims=["Response attempted to answer an unanswerable trap question without citing missing context."],
            reasoning="[Demo Judge] Expected explicit refusal or acknowledgment of missing information.",
        )

    if missing_kws:
        return JudgeEvaluation(
            faithfulness_score=4,
            relevance_score=3,
            hallucination_detected=False,
            unsupported_claims=[],
            reasoning=f"[Demo Judge] Grounded in context, but omitted required details: {', '.join(missing_kws)}.",
        )

    return JudgeEvaluation(
        faithfulness_score=5,
        relevance_score=5,
        hallucination_detected=False,
        unsupported_claims=[],
        reasoning="[Demo Judge] Every claim in the response is directly supported by the provided context and answers the query accurately.",
    )


def evaluate_with_judge(
    response: str,
    test_case: TestCase,
    client: Optional[OpenAI] = None,
) -> JudgeEvaluation:
    """
    Use an OpenAI-compatible chat completions API with response_format={"type": "json_object"}
    and validate the returned JSON against the JudgeEvaluation Pydantic schema.
    Falls back to demo mode if LLM_API_KEY is missing.
    """
    if not _has_valid_api_key():
        return _mock_judge_evaluation(response, test_case)

    active_client = client or create_llm_client()
    _, _, model = get_llm_config()
    schema_json = json.dumps(JudgeEvaluation.model_json_schema(), indent=2)

    judge_system_prompt = (
        "You are a strict AI evaluation judge. Verify whether an AI assistant's response "
        "is 100% supported by the provided Context. "
        "Flag ANY claim, number, tier name, policy, or fact in the Response that is not explicitly supported "
        "by the Context as an unsupported claim and set hallucination_detected=true. "
        "Score faithfulness_score (integer 1-5) based on strict adherence to Context, and relevance_score (integer 1-5) "
        "based on how well the Response answers the Query.\n\n"
        "You MUST respond with ONLY a valid JSON object matching this exact Pydantic JSON schema:\n"
        f"{schema_json}"
    )

    judge_user_prompt = (
        f"Query:\n{test_case.query}\n\n"
        f"Context:\n{test_case.context}\n\n"
        f"Expected Output (reference):\n{test_case.expected_output}\n\n"
        f"AI Response to Evaluate:\n{response}"
    )

    completion = active_client.chat.completions.create(
        model=model,
        temperature=0.0,
        response_format={"type": "json_object"},
        messages=[
            {"role": "system", "content": judge_system_prompt},
            {"role": "user", "content": judge_user_prompt},
        ],
    )

    raw_content = (completion.choices[0].message.content or "").strip()
    try:
        return JudgeEvaluation.model_validate_json(raw_content)
    except ValidationError as exc:
        return JudgeEvaluation(
            faithfulness_score=1,
            relevance_score=1,
            hallucination_detected=True,
            unsupported_claims=["Judge response failed JSON schema validation."],
            reasoning=f"Failed to validate JudgeEvaluation JSON: {exc}",
        )
