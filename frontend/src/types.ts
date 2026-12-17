export interface TestCase {
  id: string;
  query: string;
  context: string;
  expected_output: string;
  required_keywords: string[];
  category: string;
  min_length?: number;
  max_length?: number | null;
}

export interface JudgeEvaluation {
  faithfulness_score: number;
  relevance_score: number;
  hallucination_detected: boolean;
  unsupported_claims: string[];
  reasoning: string;
}

export interface DeterministicResult {
  passed: boolean;
  missing_keywords: string[];
  matched_keywords: string[];
  length_ok: boolean;
  non_empty: boolean;
  details: string;
}

export interface TestCaseEvalResult {
  test_case_id: string;
  category: string;
  query: string;
  context: string;
  expected_output: string;
  required_keywords: string[];
  response: string;
  latency_ms: number;
  tokens_used?: number | null;
  deterministic: DeterministicResult;
  judge: JudgeEvaluation;
  passed: boolean;
}

export interface AggregateMetrics {
  total_cases: number;
  passed_cases: number;
  pass_rate: number;
  avg_faithfulness: number;
  avg_relevance: number;
  hallucination_count: number;
  hallucination_rate: number;
  avg_latency_ms: number;
  regression_gate: "PASS" | "FAIL";
}

export interface EvalResult {
  run_id: string;
  timestamp: string;
  mode: "live" | "demo";
  hallucination_threshold: number;
  prompt_a: string;
  prompt_b?: string | null;
  results_a: TestCaseEvalResult[];
  metrics_a: AggregateMetrics;
  results_b?: TestCaseEvalResult[] | null;
  metrics_b?: AggregateMetrics | null;
  overall_regression_gate: "PASS" | "FAIL";
}

export interface HealthStatus {
  status: string;
  service: string;
  mode: "live" | "demo";
  dataset_count: number;
}

export interface RunEvalPayload {
  prompt_a: string;
  prompt_b?: string;
  hallucination_threshold: number;
}
