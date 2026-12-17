from typing import List, Optional, Literal
# pyrefly: ignore[missing-import]
from pydantic import BaseModel, Field


class TestCase(BaseModel):
    id: str = Field(..., description="Unique identifier for the test case")
    query: str = Field(..., description="User query or prompt input")
    context: str = Field(..., description="Retrieved context / ground-truth source")
    expected_output: str = Field(..., description="Expected ideal answer")
    required_keywords: List[str] = Field(
        default_factory=list,
        description="Case-insensitive keywords that must appear in the response",
    )
    category: str = Field(
        default="RAG Factual",
        description="Category such as 'RAG Factual', 'Edge Case', 'Adversarial Trap', 'Formatting'",
    )
    min_length: int = Field(default=10, ge=0, description="Minimum character length")
    max_length: Optional[int] = Field(default=None, ge=1, description="Maximum character length")


class JudgeEvaluation(BaseModel):
    faithfulness_score: int = Field(
        ..., ge=1, le=5, description="1 (completely unfaithful) to 5 (fully faithful to context)"
    )
    relevance_score: int = Field(
        ..., ge=1, le=5, description="1 (irrelevant) to 5 (directly and completely answers query)"
    )
    hallucination_detected: bool = Field(
        ..., description="True if any claim in the response is unsupported by the context"
    )
    unsupported_claims: List[str] = Field(
        default_factory=list,
        description="Exact claims or statements not supported by the provided context",
    )
    reasoning: str = Field(..., description="Brief explanation of the evaluation scores")


class DeterministicResult(BaseModel):
    passed: bool
    missing_keywords: List[str] = Field(default_factory=list)
    matched_keywords: List[str] = Field(default_factory=list)
    length_ok: bool
    non_empty: bool
    details: str


class TestCaseEvalResult(BaseModel):
    test_case_id: str
    category: str
    query: str
    context: str
    expected_output: str
    required_keywords: List[str]
    response: str
    latency_ms: float
    tokens_used: Optional[int] = None
    deterministic: DeterministicResult
    judge: JudgeEvaluation
    passed: bool


class AggregateMetrics(BaseModel):
    total_cases: int
    passed_cases: int
    pass_rate: float
    avg_faithfulness: float
    avg_relevance: float
    hallucination_count: int
    hallucination_rate: float
    avg_latency_ms: float
    regression_gate: Literal["PASS", "FAIL"]


class EvalResult(BaseModel):
    run_id: str
    timestamp: str
    mode: Literal["live", "demo"]
    hallucination_threshold: float
    prompt_a: str
    prompt_b: Optional[str] = None
    results_a: List[TestCaseEvalResult]
    metrics_a: AggregateMetrics
    results_b: Optional[List[TestCaseEvalResult]] = None
    metrics_b: Optional[AggregateMetrics] = None
    overall_regression_gate: Literal["PASS", "FAIL"]


class RunEvalRequest(BaseModel):
    prompt_a: str = Field(..., min_length=1)
    prompt_b: Optional[str] = None
    hallucination_threshold: float = Field(default=15.0, ge=0.0, le=100.0)
