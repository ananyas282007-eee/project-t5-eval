import type { EvalResult, HealthStatus, RunEvalPayload, TestCase } from "./types";

const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE_URL}${path}`, {
    headers: {
      "Content-Type": "application/json",
      ...(options?.headers || {}),
    },
    ...options,
  });

  if (!res.ok) {
    let message = `Request failed with status ${res.status}`;
    try {
      const errBody = await res.json();
      if (errBody?.error) message = errBody.error;
    } catch {
      // ignore json parse error
    }
    throw new Error(message);
  }

  return res.json() as Promise<T>;
}

export const api = {
  getHealth: () => request<HealthStatus>("/api/health"),
  getDatasets: () => request<TestCase[]>("/api/datasets"),
  addDatasetCase: (testCase: Omit<TestCase, "id"> & { id?: string }) =>
    request<TestCase>("/api/datasets", {
      method: "POST",
      body: JSON.stringify(testCase),
    }),
  runEval: (payload: RunEvalPayload) =>
    request<EvalResult>("/api/run-eval", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  getResults: () => request<EvalResult[]>("/api/results"),
};
