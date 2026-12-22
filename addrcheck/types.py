from __future__ import annotations

from dataclasses import asdict, dataclass, field
from typing import Any


@dataclass
class Change:
    field: str
    before: str
    after: str
    rule: str


@dataclass
class Finding:
    disposition: str
    reason_code: str
    reason: str
    tier: int


@dataclass
class ProviderEvidence:
    provider: str
    verdict: str
    reason_code: str = ""
    reason: str = ""
    postcode: str = ""
    country: str = ""
    city: str = ""
    metadata: dict[str, Any] = field(default_factory=dict)


@dataclass
class ValidationResult:
    cleaned: dict[str, str]
    disposition: str
    reason_code: str = ""
    reason: str = ""
    tags: list[str] = field(default_factory=list)
    changes: list[Change] = field(default_factory=list)
    findings: list[Finding] = field(default_factory=list)
    evidence: list[ProviderEvidence] = field(default_factory=list)
    trace: list[dict[str, Any]] = field(default_factory=list)

    def as_dict(self) -> dict[str, Any]:
        return asdict(self)
