import { useEffect, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Database,
  History,
  Loader2,
  Play,
  ShieldAlert,
  Terminal,
} from "lucide-react";
import { api } from "./api";
import { DatasetModal } from "./components/DatasetModal";
import { PromptCompare } from "./components/PromptCompare";
import { ScoreCards } from "./components/ScoreCards";
import { TestResultsTable } from "./components/TestResultsTable";
import type { EvalResult, HealthStatus, TestCase } from "./types";

const DEFAULT_PROMPT_A =
  "You are a helpful SaaS customer support assistant. Answer the user's question clearly and concisely.";

const DEFAULT_PROMPT_B =
  "You are a strictly grounded AI assistant. Only use facts explicitly stated in the provided context. Do not fabricate or guess numbers, tiers, or policies. If the context does not contain the answer, state that it is not mentioned. Follow any requested formatting such as bulleted lists.";

export function App() {
  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [datasets, setDatasets] = useState<TestCase[]>([]);
  const [history, setHistory] = useState<EvalResult[]>([]);
  const [currentEval, setCurrentEval] = useState<EvalResult | null>(null);

  const [promptA, setPromptA] = useState(DEFAULT_PROMPT_A);
  const [promptB, setPromptB] = useState(DEFAULT_PROMPT_B);
  const [enablePromptB, setEnablePromptB] = useState(true);
  const [threshold, setThreshold] = useState(15);

  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [datasetModalOpen, setDatasetModalOpen] = useState(false);

  useEffect(() => {
    const init = async () => {
      try {
        const [h, ds, res] = await Promise.all([
          api.getHealth(),
          api.getDatasets(),
          api.getResults(),
        ]);
        setHealth(h);
        setDatasets(ds);
        setHistory(res);
        if (res.length > 0) {
          setCurrentEval(res[0]);
        }
      } catch (err) {
        setError(
          err instanceof Error
            ? `Backend connection error: ${err.message}`
            : "Failed to connect to backend API."
        );
      }
    };
    init();
  }, []);

  const handleRunEval = async () => {
    if (!promptA.trim()) {
      setError("System Prompt A cannot be empty.");
      return;
    }
    setError(null);
    setRunning(true);
    try {
      const result = await api.runEval({
        prompt_a: promptA,
        prompt_b: enablePromptB ? promptB : undefined,
        hallucination_threshold: threshold,
      });
      setCurrentEval(result);
      setHistory((prev) => [result, ...prev.filter((r) => r.run_id !== result.run_id)]);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Evaluation run failed."
      );
    } finally {
      setRunning(false);
    }
  };

  const handleAddTestCase = async (tc: Omit<TestCase, "id">) => {
    const created = await api.addDatasetCase(tc);
    setDatasets((prev) => [...prev, created]);
  };

  const gateStatus = currentEval?.overall_regression_gate;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      {/* Top Navigation / Header */}
      <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-slate-950/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-600/20 text-indigo-400 border border-indigo-500/30">
              <Terminal className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2.5">
                <h1 className="text-base font-bold tracking-tight text-slate-100 sm:text-lg">
                  Project T5 — AI Eval Framework
                </h1>
                {health && (
                  <span
                    className={`rounded-full border px-2 py-0.5 font-mono text-[10px] font-semibold uppercase ${
                      health.mode === "live"
                        ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                        : "border-amber-500/30 bg-amber-500/10 text-amber-300"
                    }`}
                  >
                    {health.mode === "live" ? "Live LLM" : "Demo Mode"}
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-400">
                Prompt A/B Testing, Deterministic Checks &amp; LLM-as-a-Judge Hallucination Gate
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Regression Gate Badge */}
            <div className="flex items-center gap-2 rounded-lg border border-slate-800 bg-slate-900 px-3 py-1.5">
              <span className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                Regression Gate
              </span>
              {gateStatus === "PASS" ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-bold text-emerald-400 border border-emerald-500/30">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  PASS
                </span>
              ) : gateStatus === "FAIL" ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/20 px-2.5 py-0.5 text-xs font-bold text-rose-400 border border-rose-500/40">
                  <ShieldAlert className="h-3.5 w-3.5" />
                  FAIL
                </span>
              ) : (
                <span className="rounded-full bg-slate-800 px-2.5 py-0.5 text-xs font-semibold text-slate-400">
                  READY
                </span>
              )}
            </div>

            {/* Golden Dataset Button */}
            <button
              type="button"
              onClick={() => setDatasetModalOpen(true)}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs font-medium text-slate-200 transition hover:border-slate-600 hover:bg-slate-800"
            >
              <Database className="h-4 w-4 text-indigo-400" />
              Dataset ({datasets.length})
            </button>

            {/* Run Evaluation Button */}
            <button
              type="button"
              onClick={handleRunEval}
              disabled={running}
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-sm shadow-indigo-500/20 transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {running ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Evaluating...
                </>
              ) : (
                <>
                  <Play className="h-4 w-4" />
                  Run Evaluation
                </>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
        {error && (
          <div className="flex items-center gap-2.5 rounded-lg border border-rose-500/40 bg-rose-950/40 px-4 py-3 text-xs text-rose-200">
            <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" />
            <span>{error}</span>
          </div>
        )}

        {/* History Bar */}
        {history.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-800/80 bg-slate-900/50 px-4 py-2.5 text-xs">
            <div className="flex items-center gap-2 text-slate-400">
              <History className="h-3.5 w-3.5 text-indigo-400" />
              <span>Evaluation History:</span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {history.slice(0, 6).map((item) => {
                const active = currentEval?.run_id === item.run_id;
                return (
                  <button
                    key={item.run_id}
                    type="button"
                    onClick={() => setCurrentEval(item)}
                    className={`rounded-md border px-2.5 py-1 font-mono text-[11px] transition ${
                      active
                        ? "border-indigo-500/60 bg-indigo-500/15 text-indigo-200"
                        : "border-slate-800 bg-slate-950/60 text-slate-400 hover:border-slate-700 hover:text-slate-200"
                    }`}
                  >
                    {item.run_id} ({item.overall_regression_gate})
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <PromptCompare
          promptA={promptA}
          setPromptA={setPromptA}
          promptB={promptB}
          setPromptB={setPromptB}
          enablePromptB={enablePromptB}
          setEnablePromptB={setEnablePromptB}
          threshold={threshold}
          setThreshold={setThreshold}
          disabled={running}
        />

        <ScoreCards evalResult={currentEval} />

        <TestResultsTable evalResult={currentEval} />
      </main>

      <DatasetModal
        isOpen={datasetModalOpen}
        onClose={() => setDatasetModalOpen(false)}
        datasets={datasets}
        onAddTestCase={handleAddTestCase}
      />
    </div>
  );
}

export default App;
