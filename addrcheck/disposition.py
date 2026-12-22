from __future__ import annotations

from .types import Change, Finding


RANK = {"PASS": 0, "FIXED": 1, "REVIEW": 2, "BLOCK": 3}


def decide(findings: list[Finding], changes: list[Change]) -> tuple[str, str, str]:
    if findings:
        winning = max(findings, key=lambda item: RANK[item.disposition])
        return winning.disposition, winning.reason_code, winning.reason
    if changes:
        return "FIXED", "auto_repaired", f"Applied {len(changes)} deterministic formatting repair(s)."
    return "PASS", "", ""


def validate_specific_questions(findings: list[Finding]) -> None:
    for finding in findings:
        if finding.disposition == "REVIEW" and not finding.reason.strip():
            raise ValueError(f"REVIEW {finding.reason_code} has no answerable question")
