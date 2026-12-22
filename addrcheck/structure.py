from __future__ import annotations

import re


SUBPREMISE_RE = re.compile(r"(?:\b(?:apt|apartment|unit|ste|suite|flat|fl|rm|room|bldg|pmb|po\s*box|floor|no\.|bis|ter|quater|m\.|lok\.|bt\.|em\.|hs|bus|bte)\b|#)", re.I)
HOUSE_NUMBER_RE = re.compile(r"(?:^|\s)\d+[A-Za-z]?(?:[/-]\d+[A-Za-z]?)*(?=\s|[,.]|$)")


def classify(address: dict[str, str]) -> list[str]:
    line = address.get("address1", "")
    city = address.get("city", "")
    country = address.get("country", "")
    tags: list[str] = []
    if SUBPREMISE_RE.search(line):
        tags.append("has_subpremise")
    if not HOUSE_NUMBER_RE.search(line) and country in {"GB", "IE", "IM", "JE", "GG"}:
        tags.append("named_house")
    simple = re.fullmatch(r"([\wÀ-ž'’-]+)\s+(\d+[A-Za-z]?)", line)
    if simple and simple.group(1).casefold() == city.casefold():
        tags.append("village_descriptive_number")
    if re.search(r"\d+\s*/\s*\d+", line):
        tags.append("dual_numbering")
    if country in {"PL", "CZ", "SK", "HU", "HR", "SI"} and re.match(r"^\d+\s+", line):
        tags.append("leading_digit_streetname")
    if re.match(r"^\d+\s+[NSEW]\s+\d+\s+[NSEW](?:\s|$)", line, re.I):
        tags.append("us_grid_address")
    if re.search(r"\bPMB\b", line, re.I):
        tags.append("private_mailbox")
    if "," in line:
        tags.append("multi_component_line")
    if len(line) > 35:
        tags.append("line_over_35_chars")
    return tags


def structural_findings(address: dict[str, str], tags: list[str]):
    from .types import Finding

    line = address.get("address1", "")
    if line and address.get("country") not in {"GB", "IE", "IM", "JE", "GG"} and not HOUSE_NUMBER_RE.search(line):
        return [Finding("REVIEW", "house_number_missing", f"Address line {line!r} has no house number. Confirm the building number.", 2)]
    return []
