import React, { useState } from "react";
import {
  AlertOctagon,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  FileText,
  XCircle,
} from "lucide-react";
import type { EvalResult, TestCaseEvalResult } from "../types";

interface TestResultsTableProps {
  evalResult: EvalResult | null;
}

const CaseResultPanel: React.FC<{
  label: string;
  accentClass: string;
  result: TestCaseEvalResult;
}> = ({ label, accentClass, result }) => {
  return (
    <div className="space-y-3 rounded-lg border border-slate-800 bg-slate-950/70 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className={`text-xs font-semibold uppercase tracking-wider ${accentClass}`}>
          {label}
        </span>
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="rounded bg-slate-800 px-2 py-0.5 font-mono text-slate-300">
            Faithfulness: {result.judge.faithfulness_score}/5
          </span>
          <span className="rounded bg-slate-800 px-2 py-0.5 font-mono text-slate-300">
            Relevance: {result.judge.relevance_score}/5
          </span>
          <span className="rounded bg-slate-800 px-2 py-0.5 font-mono text-slate-300">
            {result.latency_ms} ms
          </span>
          {result.judge.hallucination_detected ? (
            <span className="inline-flex items-center gap-1 rounded bg-rose-500/20 px-2 py-0.5 font-medium text-rose-300 border border-rose-500/30">
              <AlertOctagon className="h-3 w-3" />
              Hallucination
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 rounded bg-emerald-500/15 px-2 py-0.5 font-medium text-emerald-300 border border-emerald-500/30">
              <CheckCircle2 className="h-3 w-3" />
              Grounded
            </span>
          )}
        </div>
      </div>

      {/* AI Response */}
      <div>
        <div className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          AI Response
        </div>
        <div
          className={`rounded-md border p-3 font-mono text-xs leading-relaxed whitespace-pre-wrap ${
            result.judge.hallucination_detected
              ? "border-rose-500/40 bg-rose-950/20 text-rose-100"
              : "border-slate-800 bg-slate-900/80 text-slate-200"
          }`}
        >
          {result.response}
        </div>
      </div>

      {/* Unsupported Claims (Red Highlighting) */}
      {result.judge.unsupported_claims.length > 0 && (
        <div className="rounded-md border border-rose-500/50 bg-rose-950/35 p-3">
          <div className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-rose-300">
            <AlertOctagon className="h-3.5 w-3.5 text-rose-400" />
            Unsupported Claims Detected
          </div>
          <ul className="space-y-1">
            {result.judge.unsupported_claims.map((claim, idx) => (
              <li
                key={idx}
                className="rounded bg-rose-500/15 px-2.5 py-1 font-mono text-xs text-rose-200 border border-rose-500/30"
              >
                {claim}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Judge Reasoning */}
      <div>
        <div className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          LLM Judge Reasoning
        </div>
        <p className="text-xs leading-relaxed text-slate-300">
          {result.judge.reasoning}
        </p>
      </div>

      {/* Deterministic Keyword Badges */}
      <div>
        <div className="mb-1.5 flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          <span>Deterministic Checks</span>
          <span
            className={
              result.deterministic.passed ? "text-emerald-400" : "text-rose-400"
            }
          >
            {result.deterministic.details}
          </span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {result.deterministic.matched_keywords.map((kw) => (
            <span
              key={`matched-${kw}`}
              className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/15 px-2.5 py-0.5 font-mono text-[11px] text-emerald-300"
            >
              <CheckCircle2 className="h-3 w-3" />
              {kw}
            </span>
          ))}
          {result.deterministic.missing_keywords.map((kw) => (
            <span
              key={`missing-${kw}`}
              className="inline-flex items-center gap-1 rounded-full border border-rose-500/40 bg-rose-500/20 px-2.5 py-0.5 font-mono text-[11px] text-rose-300"
            >
              <XCircle className="h-3 w-3" />
              Missing: {kw}
            </span>
          ))}
          {result.required_keywords.length === 0 && (
            <span className="text-xs text-slate-500">No required keywords</span>
          )}
        </div>
      </div>
    </div>
  );
};

export const TestResultsTable: React.FC<TestResultsTableProps> = ({
  evalResult,
}) => {
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});

  if (!evalResult) {
    return null;
  }

  const toggleRow = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const resultsA = evalResult.results_a;
  const resultsB = evalResult.results_b || null;

  return (
    <section className="rounded-xl border border-slate-800 bg-slate-900/70 shadow-lg shadow-black/20 overflow-hidden">
      <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4">
        <div className="flex items-center gap-2.5">
          <FileText className="h-4 w-4 text-indigo-400" />
          <h3 className="text-sm font-semibold text-slate-100">
            Detailed Test Case Results ({resultsA.length})
          </h3>
        </div>
        <span className="text-xs text-slate-400">
          Click any row to inspect context, responses, and judge reasoning
        </span>
      </div>

      <div className="divide-y divide-slate-800/80">
        {resultsA.map((resA, index) => {
          const resB = resultsB ? resultsB[index] : null;
          const isExpanded = Boolean(expandedIds[resA.test_case_id]);
          const primaryRes = resB ?? resA;

          return (
            <div key={resA.test_case_id} className="transition-colors hover:bg-slate-900">
              <button
                type="button"
                onClick={() => toggleRow(resA.test_case_id)}
                className="flex w-full items-center justify-between gap-4 px-5 py-3.5 text-left"
              >
                <div className="flex min-w-0 items-center gap-3">
                  {isExpanded ? (
                    <ChevronDown className="h-4 w-4 shrink-0 text-slate-400" />
                  ) : (
                    <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
                  )}
                  <span className="shrink-0 rounded bg-slate-800 px-2 py-0.5 font-mono text-xs text-slate-300">
                    {resA.test_case_id}
                  </span>
                  <span className="shrink-0 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-2.5 py-0.5 text-[11px] font-medium text-indigo-300">
                    {resA.category}
                  </span>
                  <span className="truncate text-sm text-slate-200">
                    {resA.query}
                  </span>
                </div>

                <div className="flex shrink-0 items-center gap-3">
                  {resB ? (
                    <div className="flex items-center gap-2 text-xs font-mono">
                      <span
                        className={`rounded px-2 py-0.5 border ${
                          resA.passed
                            ? "border-sky-500/30 bg-sky-500/10 text-sky-300"
                            : "border-rose-500/40 bg-rose-500/15 text-rose-300"
                        }`}
                      >
                        A: {resA.passed ? "PASS" : "FAIL"}
                      </span>
                      <span
                        className={`rounded px-2 py-0.5 border ${
                          resB.passed
                            ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                            : "border-rose-500/40 bg-rose-500/15 text-rose-300"
                        }`}
                      >
                        B: {resB.passed ? "PASS" : "FAIL"}
                      </span>
                    </div>
                  ) : (
                    <span
                      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                        primaryRes.passed
                          ? "border-emerald-500/30 bg-emerald-500/15 text-emerald-300"
                          : "border-rose-500/40 bg-rose-500/20 text-rose-300"
                      }`}
                    >
                      {primaryRes.passed ? (
                        <>
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          PASS
                        </>
                      ) : (
                        <>
                          <XCircle className="h-3.5 w-3.5" />
                          FAIL
                        </>
                      )}
                    </span>
                  )}
                </div>
              </button>

              {isExpanded && (
                <div className="border-t border-slate-800/70 bg-slate-950/40 px-5 py-4 space-y-4">
                  {/* Context & Expected Output */}
                  <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                    <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-3.5">
                      <div className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                        Retrieved Context (Ground Truth)
                      </div>
                      <p className="text-xs leading-relaxed text-slate-300">
                        {resA.context}
                      </p>
                    </div>
                    <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-3.5">
                      <div className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                        Expected Output
                      </div>
                      <p className="font-mono text-xs leading-relaxed text-slate-300 whitespace-pre-wrap">
                        {resA.expected_output}
                      </p>
                    </div>
                  </div>

                  {/* Prompt A & Prompt B Evaluations */}
                  <div
                    className={`grid gap-4 ${
                      resB ? "grid-cols-1 lg:grid-cols-2" : "grid-cols-1"
                    }`}
                  >
                    <CaseResultPanel
                      label="Prompt A Evaluation"
                      accentClass="text-sky-400"
                      result={resA}
                    />
                    {resB && (
                      <CaseResultPanel
                        label="Prompt B Evaluation"
                        accentClass="text-emerald-400"
                        result={resB}
                      />
                    )}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
};
