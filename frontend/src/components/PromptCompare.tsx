import React from "react";
import { GitCompare, Sliders, Sparkles } from "lucide-react";

interface PromptCompareProps {
  promptA: string;
  setPromptA: (val: string) => void;
  promptB: string;
  setPromptB: (val: string) => void;
  enablePromptB: boolean;
  setEnablePromptB: (val: boolean) => void;
  threshold: number;
  setThreshold: (val: number) => void;
  disabled?: boolean;
}

export const PromptCompare: React.FC<PromptCompareProps> = ({
  promptA,
  setPromptA,
  promptB,
  setPromptB,
  enablePromptB,
  setEnablePromptB,
  threshold,
  setThreshold,
  disabled = false,
}) => {
  return (
    <section className="rounded-xl border border-slate-800 bg-slate-900/70 p-5 shadow-lg shadow-black/20">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-500/15 text-indigo-400">
            <GitCompare className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-slate-100">
              Prompt A/B Testing Workbench
            </h2>
            <p className="text-xs text-slate-400">
              Compare a baseline system prompt against a hardened candidate across the golden dataset
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-5">
          <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-300">
            <input
              type="checkbox"
              checked={enablePromptB}
              onChange={(e) => setEnablePromptB(e.target.checked)}
              disabled={disabled}
              className="h-4 w-4 rounded border-slate-700 bg-slate-800 text-indigo-500 focus:ring-indigo-500/40"
            />
            Enable Prompt B (A/B Mode)
          </label>

          <div className="flex items-center gap-3 rounded-lg border border-slate-800 bg-slate-950/70 px-3 py-1.5">
            <Sliders className="h-3.5 w-3.5 text-amber-400" />
            <span className="text-xs text-slate-300">
              Max Hallucination Gate:
            </span>
            <input
              type="range"
              min={0}
              max={50}
              step={1}
              value={threshold}
              onChange={(e) => setThreshold(Number(e.target.value))}
              disabled={disabled}
              className="h-1.5 w-28 cursor-pointer accent-indigo-500"
            />
            <span className="min-w-[3rem] text-right font-mono text-xs font-semibold text-amber-300">
              {threshold}%
            </span>
          </div>
        </div>
      </div>

      <div
        className={`grid gap-4 ${
          enablePromptB ? "grid-cols-1 lg:grid-cols-2" : "grid-cols-1"
        }`}
      >
        {/* System Prompt A */}
        <div className="flex flex-col rounded-lg border border-slate-800 bg-slate-950/60 p-3.5">
          <div className="mb-2 flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-sky-400">
              <span className="h-2 w-2 rounded-full bg-sky-400" />
              System Prompt A (Baseline)
            </span>
            <span className="font-mono text-[11px] text-slate-500">
              {promptA.length} chars
            </span>
          </div>
          <textarea
            value={promptA}
            onChange={(e) => setPromptA(e.target.value)}
            disabled={disabled}
            rows={4}
            placeholder="Enter System Prompt A..."
            className="w-full resize-y rounded-md border border-slate-800 bg-slate-900/90 p-3 font-mono text-xs leading-relaxed text-slate-200 placeholder-slate-500 focus:border-sky-500/60 focus:outline-none focus:ring-1 focus:ring-sky-500/40"
          />
        </div>

        {/* System Prompt B */}
        {enablePromptB && (
          <div className="flex flex-col rounded-lg border border-slate-800 bg-slate-950/60 p-3.5">
            <div className="mb-2 flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-emerald-400">
                <Sparkles className="h-3.5 w-3.5" />
                System Prompt B (Candidate)
              </span>
              <span className="font-mono text-[11px] text-slate-500">
                {promptB.length} chars
              </span>
            </div>
            <textarea
              value={promptB}
              onChange={(e) => setPromptB(e.target.value)}
              disabled={disabled}
              rows={4}
              placeholder="Enter System Prompt B..."
              className="w-full resize-y rounded-md border border-slate-800 bg-slate-900/90 p-3 font-mono text-xs leading-relaxed text-slate-200 placeholder-slate-500 focus:border-emerald-500/60 focus:outline-none focus:ring-1 focus:ring-emerald-500/40"
            />
          </div>
        )}
      </div>
    </section>
  );
};
