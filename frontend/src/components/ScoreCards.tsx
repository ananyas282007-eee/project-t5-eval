import React from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Clock,
  ShieldCheck,
} from "lucide-react";
import type { EvalResult } from "../types";

interface ScoreCardsProps {
  evalResult: EvalResult | null;
}

export const ScoreCards: React.FC<ScoreCardsProps> = ({ evalResult }) => {
  if (!evalResult) {
    return (
      <section className="rounded-xl border border-dashed border-slate-800 bg-slate-900/40 p-8 text-center">
        <p className="text-sm text-slate-400">
          Configure your system prompts above and click{" "}
          <span className="font-semibold text-indigo-400">Run Evaluation</span>{" "}
          to benchmark faithfulness, hallucination rate, and latency.
        </p>
      </section>
    );
  }

  const primary = evalResult.metrics_b ?? evalResult.metrics_a;
  const hasB = Boolean(evalResult.metrics_b);

  const cards = [
    {
      label: hasB ? "Overall Pass Rate (B)" : "Overall Pass Rate",
      value: `${primary.pass_rate}%`,
      sub: `${primary.passed_cases}/${primary.total_cases} cases passed`,
      icon: CheckCircle2,
      accent:
        primary.pass_rate >= 80
          ? "text-emerald-400 bg-emerald-500/10 border-emerald-500/20"
          : "text-amber-400 bg-amber-500/10 border-amber-500/20",
      delta: hasB
        ? `${(primary.pass_rate - evalResult.metrics_a.pass_rate >= 0 ? "+" : "")}${(
            primary.pass_rate - evalResult.metrics_a.pass_rate
          ).toFixed(1)}% vs A`
        : null,
    },
    {
      label: hasB ? "Avg Faithfulness (B)" : "Avg Faithfulness",
      value: `${primary.avg_faithfulness} / 5`,
      sub: `Avg Relevance: ${primary.avg_relevance} / 5`,
      icon: ShieldCheck,
      accent:
        primary.avg_faithfulness >= 4
          ? "text-sky-400 bg-sky-500/10 border-sky-500/20"
          : "text-amber-400 bg-amber-500/10 border-amber-500/20",
      delta: hasB
        ? `${(
            primary.avg_faithfulness - evalResult.metrics_a.avg_faithfulness >= 0
              ? "+"
              : ""
          )}${(
            primary.avg_faithfulness - evalResult.metrics_a.avg_faithfulness
          ).toFixed(2)} vs A`
        : null,
    },
    {
      label: hasB ? "Hallucination Rate (B)" : "Hallucination Rate",
      value: `${primary.hallucination_rate}%`,
      sub: `${primary.hallucination_count} flagged | Gate ≤ ${evalResult.hallucination_threshold}%`,
      icon: AlertTriangle,
      accent:
        primary.hallucination_rate <= evalResult.hallucination_threshold
          ? "text-emerald-400 bg-emerald-500/10 border-emerald-500/20"
          : "text-rose-400 bg-rose-500/10 border-rose-500/20",
      delta: hasB
        ? `${(
            primary.hallucination_rate - evalResult.metrics_a.hallucination_rate >= 0
              ? "+"
              : ""
          )}${(
            primary.hallucination_rate - evalResult.metrics_a.hallucination_rate
          ).toFixed(1)}% vs A`
        : null,
    },
    {
      label: hasB ? "Avg Latency (B)" : "Avg Latency",
      value: `${primary.avg_latency_ms} ms`,
      sub: `Mode: ${evalResult.mode.toUpperCase()}`,
      icon: Clock,
      accent: "text-indigo-400 bg-indigo-500/10 border-indigo-500/20",
      delta: hasB
        ? `${(
            primary.avg_latency_ms - evalResult.metrics_a.avg_latency_ms >= 0
              ? "+"
              : ""
          )}${(
            primary.avg_latency_ms - evalResult.metrics_a.avg_latency_ms
          ).toFixed(1)} ms vs A`
        : null,
    },
  ];

  const chartData = [
    {
      metric: "Pass Rate (%)",
      "Prompt A": evalResult.metrics_a.pass_rate,
      ...(evalResult.metrics_b
        ? { "Prompt B": evalResult.metrics_b.pass_rate }
        : {}),
    },
    {
      metric: "Faithfulness (%)",
      "Prompt A": Number(((evalResult.metrics_a.avg_faithfulness / 5) * 100).toFixed(1)),
      ...(evalResult.metrics_b
        ? {
            "Prompt B": Number(
              ((evalResult.metrics_b.avg_faithfulness / 5) * 100).toFixed(1)
            ),
          }
        : {}),
    },
    {
      metric: "Relevance (%)",
      "Prompt A": Number(((evalResult.metrics_a.avg_relevance / 5) * 100).toFixed(1)),
      ...(evalResult.metrics_b
        ? {
            "Prompt B": Number(
              ((evalResult.metrics_b.avg_relevance / 5) * 100).toFixed(1)
            ),
          }
        : {}),
    },
    {
      metric: "Hallucination (%)",
      "Prompt A": evalResult.metrics_a.hallucination_rate,
      ...(evalResult.metrics_b
        ? { "Prompt B": evalResult.metrics_b.hallucination_rate }
        : {}),
    },
  ];

  return (
    <section className="space-y-4">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="rounded-xl border border-slate-800 bg-slate-900/70 p-4 shadow-md shadow-black/20"
            >
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs font-medium text-slate-400">
                    {card.label}
                  </p>
                  <p className="mt-1.5 font-mono text-2xl font-bold text-slate-100">
                    {card.value}
                  </p>
                </div>
                <div className={`rounded-lg border p-2 ${card.accent}`}>
                  <Icon className="h-4 w-4" />
                </div>
              </div>
              <div className="mt-3 flex items-center justify-between text-xs">
                <span className="text-slate-400">{card.sub}</span>
                {card.delta && (
                  <span className="font-mono font-medium text-slate-300">
                    {card.delta}
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Recharts Comparison Chart */}
      <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-5 shadow-md shadow-black/20">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Activity className="h-4 w-4 text-indigo-400" />
            <h3 className="text-sm font-semibold text-slate-100">
              {hasB
                ? "Prompt A vs Prompt B Benchmark Comparison"
                : "Prompt A Benchmark Overview"}
            </h3>
          </div>
          <span className="font-mono text-xs text-slate-500">
            Run ID: {evalResult.run_id}
          </span>
        </div>

        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={chartData}
              margin={{ top: 10, right: 20, left: 0, bottom: 5 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis
                dataKey="metric"
                stroke="#94a3b8"
                tick={{ fill: "#94a3b8", fontSize: 12 }}
              />
              <YAxis
                domain={[0, 100]}
                stroke="#94a3b8"
                tick={{ fill: "#94a3b8", fontSize: 12 }}
                unit="%"
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#0f172a",
                  borderColor: "#334155",
                  borderRadius: "8px",
                  color: "#f1f5f9",
                  fontSize: "12px",
                }}
              />
              <Legend wrapperStyle={{ fontSize: "12px", color: "#cbd5e1" }} />
              <Bar
                dataKey="Prompt A"
                fill="#38bdf8"
                radius={[4, 4, 0, 0]}
                maxBarSize={48}
              />
              {hasB && (
                <Bar
                  dataKey="Prompt B"
                  fill="#10b981"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={48}
                />
              )}
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </section>
  );
};
