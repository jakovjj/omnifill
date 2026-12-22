from __future__ import annotations

from collections.abc import Mapping

from .disposition import decide, validate_specific_questions
from .normalise import normalise_address
from .postal_rules import apply_postal_rules
from .structure import classify, structural_findings
from .types import Finding, ValidationResult


def validate_address(row: Mapping[str, object], tier: int = 1, provider=None) -> ValidationResult:
    if tier not in {1, 3}:
        raise ValueError("tier must be 1 or 3")
    cleaned, changes = normalise_address(row)
    trace = [{"tier": 0, "action": "normalise", "changes": [change.__dict__ for change in changes]}]
    findings = apply_postal_rules(cleaned, changes)
    trace.append({"tier": 1, "action": "postal_rules", "findings": [finding.__dict__ for finding in findings]})
    tags = classify(cleaned)
    structural = structural_findings(cleaned, tags) if not any(item.disposition == "BLOCK" for item in findings) else []
    findings.extend(structural)
    trace.append({"tier": 2, "action": "classify", "tags": tags, "findings": [finding.__dict__ for finding in structural]})
    evidence = []
    if tier == 3 and not findings:
        if provider is None:
            from .providers import ProviderCascade
            provider = ProviderCascade()
        evidence = provider.confirm(cleaned, tags)
        for item in evidence:
            if item.verdict == "CONTRADICT":
                findings.append(Finding("REVIEW", item.reason_code or "provider_contradiction", item.reason or "The provider returned a conflicting postcode or country. Confirm the destination.", 3))
            elif item.verdict == "UNDELIVERABLE":
                findings.append(Finding("BLOCK", item.reason_code or "provider_undeliverable", item.reason or "The postal provider marked this address undeliverable.", 3))
        trace.append({"tier": 3, "action": "external_confirmation", "evidence": [item.__dict__ for item in evidence]})
    validate_specific_questions(findings)
    disposition, reason_code, reason = decide(findings, changes)
    return ValidationResult(cleaned, disposition, reason_code, reason, tags, changes, findings, evidence, trace)


__all__ = ["validate_address", "ValidationResult"]
