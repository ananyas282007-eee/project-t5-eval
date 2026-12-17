import json
import os
from pathlib import Path
from typing import List
# pyrefly: ignore[missing-import]
from dotenv import load_dotenv
# pyrefly: ignore[missing-import]
from flask import Flask, jsonify, request
from flask_cors import CORS
# pyrefly: ignore[missing-import]
from pydantic import ValidationError

from evaluators.llm_judge import _has_valid_api_key
from runner import run_evaluation
from schemas import EvalResult, RunEvalRequest, TestCase

load_dotenv()

BASE_DIR = Path(__file__).resolve().parent
DATA_DIR = BASE_DIR / "data"
WRITABLE_DATA_DIR = Path("/tmp/project-t5-data") if os.getenv("VERCEL") else DATA_DIR
DATASET_FILE = DATA_DIR / "golden_dataset.json"
WRITABLE_DATASET_FILE = WRITABLE_DATA_DIR / "golden_dataset.json"
RESULTS_FILE = WRITABLE_DATA_DIR / "eval_results.json"

app = Flask(__name__)

frontend_url = os.getenv("FRONTEND_URL", "*").strip()
allowed_origins = (
    "*" if frontend_url == "*" else [origin.strip() for origin in frontend_url.split(",") if origin.strip()]
)
CORS(app, resources={r"/api/*": {"origins": allowed_origins}})

# In-memory cache of evaluation runs (persisted to JSON as well)
_eval_history: List[dict] = []


def _load_dataset() -> List[TestCase]:
    source = WRITABLE_DATASET_FILE if WRITABLE_DATASET_FILE.exists() else DATASET_FILE
    if not source.exists():
        return []
    with open(source, "r", encoding="utf-8") as f:
        raw = json.load(f)
    return [TestCase(**item) for item in raw]


def _save_dataset(cases: List[TestCase]) -> None:
    try:
        WRITABLE_DATA_DIR.mkdir(parents=True, exist_ok=True)
        with open(WRITABLE_DATASET_FILE, "w", encoding="utf-8") as f:
            json.dump([c.model_dump() for c in cases], f, indent=2)
    except OSError:
        pass


def _load_results_history() -> List[dict]:
    if _eval_history:
        return _eval_history
    if RESULTS_FILE.exists():
        try:
            with open(RESULTS_FILE, "r", encoding="utf-8") as f:
                data = json.load(f)
            if isinstance(data, list):
                _eval_history.extend(data)
        except Exception:
            pass
    return _eval_history


def _save_eval_result(result: EvalResult) -> None:
    history = _load_results_history()
    history.insert(0, result.model_dump())
    # Keep up to 50 most recent runs
    del history[50:]
    try:
        WRITABLE_DATA_DIR.mkdir(parents=True, exist_ok=True)
        with open(RESULTS_FILE, "w", encoding="utf-8") as f:
            json.dump(history, f, indent=2)
    except OSError:
        pass


@app.get("/api/health")
def health_check():
    dataset = _load_dataset()
    return jsonify(
        {
            "status": "ok",
            "service": "Project T5 AI Evaluation Framework",
            "mode": "live" if _has_valid_api_key() else "demo",
            "dataset_count": len(dataset),
        }
    )


@app.get("/api/datasets")
def get_datasets():
    dataset = _load_dataset()
    return jsonify([tc.model_dump() for tc in dataset])


@app.post("/api/datasets")
def add_dataset_case():
    payload = request.get_json(silent=True) or {}
    existing = _load_dataset()

    if not payload.get("id"):
        payload["id"] = f"tc-{len(existing) + 1:03d}"

    try:
        new_case = TestCase(**payload)
    except ValidationError as exc:
        return jsonify({"error": "Invalid test case payload", "details": exc.errors()}), 400

    if any(tc.id == new_case.id for tc in existing):
        return jsonify({"error": f"Test case with id '{new_case.id}' already exists."}), 409

    existing.append(new_case)
    _save_dataset(existing)
    return jsonify(new_case.model_dump()), 201


@app.post("/api/run-eval")
def run_eval_endpoint():
    payload = request.get_json(silent=True) or {}
    try:
        req = RunEvalRequest(**payload)
    except ValidationError as exc:
        return jsonify({"error": "Invalid evaluation request", "details": exc.errors()}), 400

    dataset = _load_dataset()
    if not dataset:
        return jsonify({"error": "Golden dataset is empty. Add at least one test case."}), 400

    eval_result = run_evaluation(
        prompt_a=req.prompt_a,
        prompt_b=req.prompt_b,
        test_cases=dataset,
        hallucination_threshold=req.hallucination_threshold,
    )
    _save_eval_result(eval_result)
    return jsonify(eval_result.model_dump())


@app.get("/api/results")
def get_results():
    history = _load_results_history()
    return jsonify(history)


if __name__ == "__main__":
    port = int(os.getenv("PORT", 5000))
    app.run(host="0.0.0.0", port=port, debug=os.getenv("FLASK_DEBUG", "false").lower() == "true")
