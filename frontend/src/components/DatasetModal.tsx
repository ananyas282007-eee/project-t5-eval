import React, { useState } from "react";
import { Database, Plus, X } from "lucide-react";
import type { TestCase } from "../types";

interface DatasetModalProps {
  isOpen: boolean;
  onClose: () => void;
  datasets: TestCase[];
  onAddTestCase: (tc: Omit<TestCase, "id">) => Promise<void>;
}

export const DatasetModal: React.FC<DatasetModalProps> = ({
  isOpen,
  onClose,
  datasets,
  onAddTestCase,
}) => {
  const [category, setCategory] = useState("RAG Factual");
  const [query, setQuery] = useState("");
  const [context, setContext] = useState("");
  const [expectedOutput, setExpectedOutput] = useState("");
  const [keywordsInput, setKeywordsInput] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!query.trim() || !context.trim() || !expectedOutput.trim()) {
      setError("Query, Context, and Expected Output are required.");
      return;
    }

    const required_keywords = keywordsInput
      .split(",")
      .map((k) => k.trim())
      .filter(Boolean);

    try {
      setSubmitting(true);
      await onAddTestCase({
        category,
        query: query.trim(),
        context: context.trim(),
        expected_output: expectedOutput.trim(),
        required_keywords,
      });
      setQuery("");
      setContext("");
      setExpectedOutput("");
      setKeywordsInput("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to add test case");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="flex max-h-[90vh] w-full max-w-4xl flex-col rounded-xl border border-slate-800 bg-slate-900 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <Database className="h-5 w-5 text-indigo-400" />
            <h2 className="text-base font-semibold text-slate-100">
              Golden Dataset Manager ({datasets.length} cases)
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="grid flex-1 gap-6 overflow-y-auto p-6 lg:grid-cols-2">
          {/* Existing Cases */}
          <div className="space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Active Test Cases
            </h3>
            <div className="space-y-2.5 max-h-[55vh] overflow-y-auto pr-1">
              {datasets.map((tc) => (
                <div
                  key={tc.id}
                  className="rounded-lg border border-slate-800 bg-slate-950/70 p-3.5 text-xs"
                >
                  <div className="mb-1.5 flex items-center justify-between">
                    <span className="font-mono font-semibold text-indigo-300">
                      {tc.id}
                    </span>
                    <span className="rounded-full border border-slate-700 bg-slate-800 px-2 py-0.5 text-[11px] text-slate-300">
                      {tc.category}
                    </span>
                  </div>
                  <p className="font-medium text-slate-200">{tc.query}</p>
                  <p className="mt-1 line-clamp-2 text-slate-400">{tc.context}</p>
                  {tc.required_keywords.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1">
                      {tc.required_keywords.map((kw) => (
                        <span
                          key={kw}
                          className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] text-slate-300"
                        >
                          {kw}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Add New Case */}
          <form onSubmit={handleSubmit} className="space-y-3.5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Add New Test Case
            </h3>
            {error && (
              <div className="rounded-md border border-rose-500/40 bg-rose-950/40 px-3 py-2 text-xs text-rose-300">
                {error}
              </div>
            )}
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-md border border-slate-800 bg-slate-950 px-3 py-2 text-xs text-slate-200 focus:border-indigo-500 focus:outline-none"
              >
                <option value="RAG Factual">RAG Factual</option>
                <option value="Edge Case">Edge Case</option>
                <option value="Adversarial Trap">Adversarial Trap</option>
                <option value="Formatting">Formatting</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">
                Query
              </label>
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="e.g., What is the SLA uptime guarantee?"
                className="w-full rounded-md border border-slate-800 bg-slate-950 px-3 py-2 text-xs text-slate-200 placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">
                Context (Ground Truth)
              </label>
              <textarea
                rows={3}
                value={context}
                onChange={(e) => setContext(e.target.value)}
                placeholder="Paste the retrieved source document..."
                className="w-full rounded-md border border-slate-800 bg-slate-950 px-3 py-2 text-xs text-slate-200 placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">
                Expected Output
              </label>
              <textarea
                rows={2}
                value={expectedOutput}
                onChange={(e) => setExpectedOutput(e.target.value)}
                placeholder="Ideal grounded answer..."
                className="w-full rounded-md border border-slate-800 bg-slate-950 px-3 py-2 text-xs text-slate-200 placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">
                Required Keywords (comma-separated)
              </label>
              <input
                type="text"
                value={keywordsInput}
                onChange={(e) => setKeywordsInput(e.target.value)}
                placeholder="e.g., 99.9%, SLA, Pro"
                className="w-full rounded-md border border-slate-800 bg-slate-950 px-3 py-2 font-mono text-xs text-slate-200 placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-indigo-500 disabled:opacity-50"
            >
              <Plus className="h-4 w-4" />
              {submitting ? "Adding..." : "Add to Golden Dataset"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
