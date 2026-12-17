from schemas import DeterministicResult, TestCase


def run_deterministic_checks(response: str, test_case: TestCase) -> DeterministicResult:
    """
    Perform fast rule-based checks on an AI response:
    - Non-empty response
    - Minimum and maximum character length
    - Case-insensitive required keywords
    """
    stripped = response.strip()
    non_empty = len(stripped) > 0

    min_len = test_case.min_length
    max_len = test_case.max_length
    length_ok = len(stripped) >= min_len and (max_len is None or len(stripped) <= max_len)

    lower_resp = stripped.lower()
    matched_keywords = []
    missing_keywords = []
    for kw in test_case.required_keywords:
        if kw.lower() in lower_resp:
            matched_keywords.append(kw)
        else:
            missing_keywords.append(kw)

    passed = non_empty and length_ok and len(missing_keywords) == 0

    issues = []
    if not non_empty:
        issues.append("Response is empty.")
    if not length_ok:
        bound_desc = f">= {min_len}" + (f" and <= {max_len}" if max_len is not None else "")
        issues.append(f"Length {len(stripped)} outside bounds ({bound_desc}).")
    if missing_keywords:
        issues.append(f"Missing keywords: {', '.join(missing_keywords)}.")

    details = "All deterministic checks passed." if passed else " ".join(issues)

    return DeterministicResult(
        passed=passed,
        missing_keywords=missing_keywords,
        matched_keywords=matched_keywords,
        length_ok=length_ok,
        non_empty=non_empty,
        details=details,
    )
