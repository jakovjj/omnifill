from __future__ import annotations

import re

from .types import Change, Finding


GB_AREAS = frozenset("AB AL B BA BB BD BH BL BN BR BS BT CA CB CF CH CM CO CR CT CV CW DA DD DE DG DH DL DN DT DY E EC EH EN EX FK FY G GL GU HA HD HG HP HR HS HU HX IG IM IP IV JE KA KT KW KY L LA LD LE LL LN LS LU M ME MK ML N NE NG NN NP NR NW OL OX PA PE PH PL PO PR RG RH RM S SA SE SG SK SL SM SN SO SP SR SS ST SW SY TA TD TF TN TQ TR TS TW UB W WA WC WD WF WN WR WS WV YO ZE".split())

PATTERNS = {
    "CZ": (r"\d{3}\s?\d{2}", "NNN NN"), "SK": (r"\d{3}\s?\d{2}", "NNN NN"),
    "SE": (r"\d{3}\s?\d{2}", "NNN NN"), "GR": (r"\d{3}\s?\d{2}", "NNN NN"),
    "NL": (r"\d{4}\s?[A-Z]{2}", "NNNN AA"), "PL": (r"\d{2}-?\d{3}", "NN-NNN"),
    "PT": (r"\d{4}-?\d{3}", "NNNN-NNN"),
    "GB": (r"([A-Z]{1,2}\d[A-Z\d]?)\s*(\d[A-Z]{2})", "outward inward"),
    "IE": (r"[A-Z]\d{2}\s?[A-Z0-9]{4}", "ANN AAAA"),
    "US": (r"\d{5}(?:-\d{4})?", "NNNNN or NNNNN-NNNN"),
    "CA": (r"[ABCEGHJ-NPRSTVXY]\d[ABCEGHJ-NPRSTVWXYZ]\s?\d[ABCEGHJ-NPRSTVWXYZ]\d", "ANA NAN"),
    "AU": (r"\d{4}", "NNNN"),
    "DE": (r"\d{5}", "NNNNN"), "ES": (r"\d{5}", "NNNNN"), "FR": (r"\d{5}", "NNNNN"),
    "IT": (r"\d{5}", "NNNNN"), "FI": (r"\d{5}", "NNNNN"), "EE": (r"\d{5}", "NNNNN"), "HR": (r"\d{5}", "NNNNN"),
    "AT": (r"\d{4}", "NNNN"), "BE": (r"\d{4}", "NNNN"), "BG": (r"\d{4}", "NNNN"), "CH": (r"\d{4}", "NNNN"),
    "DK": (r"\d{4}", "NNNN"), "NO": (r"\d{4}", "NNNN"), "HU": (r"\d{4}", "NNNN"), "SI": (r"\d{4}", "NNNN"), "LU": (r"\d{4}", "NNNN"),
    "RO": (r"\d{6}", "NNNNNN"), "IS": (r"\d{3}", "NNN"), "MT": (r"[A-Z]{3}\s?\d{4}", "AAA NNNN"),
    "CY": (r"\d{4}", "NNNN"), "LI": (r"\d{4}", "NNNN"), "BR": (r"\d{5}-?\d{3}", "NNNNN-NNN"),
    "MX": (r"\d{5}", "NNNNN"), "IN": (r"\d{6}", "NNNNNN"), "MY": (r"\d{5}", "NNNNN"),
}

STATE_REQUIRED = {"US", "CA", "AU", "BR", "MX", "IN", "MY"}
US_STATES = frozenset("AL AK AZ AR CA CO CT DE FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY DC PR VI GU AS MP AA AE AP".split())

US_ZIP_RANGES = {
    "AL": ((350, 369),), "AK": ((995, 999),), "AZ": ((850, 865),), "AR": ((716, 729), (755, 755)),
    "CA": ((900, 961),), "CO": ((800, 816),), "CT": ((60, 69),), "DE": ((197, 199),),
    "DC": ((200, 200), (202, 205)), "FL": ((320, 349),), "GA": ((300, 319), (398, 399)),
    "HI": ((967, 968),), "ID": ((832, 838),), "IL": ((600, 629),), "IN": ((460, 479),),
    "IA": ((500, 528),), "KS": ((660, 679),), "KY": ((400, 427),), "LA": ((700, 714),),
    "ME": ((39, 49),), "MD": ((206, 219),), "MA": ((10, 27), (55, 55)), "MI": ((480, 499),),
    "MN": ((550, 567),), "MS": ((386, 397),), "MO": ((630, 658),), "MT": ((590, 599),),
    "NE": ((680, 693),), "NV": ((889, 898),), "NH": ((30, 38),), "NJ": ((70, 89),),
    "NM": ((870, 884),), "NY": ((5, 5), (100, 149)), "NC": ((270, 289),), "ND": ((580, 588),),
    "OH": ((430, 459),), "OK": ((730, 749),), "OR": ((970, 979),), "PA": ((150, 196),),
    "RI": ((28, 29),), "SC": ((290, 299),), "SD": ((570, 577),), "TN": ((370, 385),),
    "TX": ((733, 733), (750, 799), (885, 885)), "UT": ((840, 847),), "VT": ((50, 59),),
    "VA": ((201, 201), (220, 246)), "WA": ((980, 994),), "WV": ((247, 268),),
    "WI": ((530, 549),), "WY": ((820, 831),), "PR": ((6, 9),), "VI": ((8, 8),),
    "GU": ((969, 969),), "AS": ((967, 967),), "MP": ((969, 969),),
    "AA": ((340, 340),), "AE": ((90, 98),), "AP": ((962, 966),),
}


def canonical_postcode(country: str, postal: str) -> str:
    value = postal.strip().upper()
    compact = re.sub(r"\s", "", value)
    if country in {"CZ", "SK", "SE", "GR"} and re.fullmatch(r"\d{5}", compact):
        return f"{compact[:3]} {compact[3:]}"
    if country == "NL" and re.fullmatch(r"\d{4}[A-Z]{2}", compact):
        return f"{compact[:4]} {compact[4:]}"
    if country == "PL" and re.fullmatch(r"\d{5}", value.replace("-", "")):
        digits = value.replace("-", "")
        return f"{digits[:2]}-{digits[2:]}"
    if country == "PT" and re.fullmatch(r"\d{7}", value.replace("-", "")):
        digits = value.replace("-", "")
        return f"{digits[:4]}-{digits[4:]}"
    if country in {"GB", "GG", "IM", "JE"}:
        match = re.fullmatch(PATTERNS["GB"][0], value)
        if match:
            return f"{match.group(1)} {match.group(2)}"
    if country == "IE" and re.fullmatch(PATTERNS["IE"][0], value):
        return f"{compact[:3]} {compact[3:]}"
    if country == "CA" and re.fullmatch(PATTERNS["CA"][0], value):
        return f"{compact[:3]} {compact[3:]}"
    if country == "MT" and re.fullmatch(PATTERNS["MT"][0], value):
        return f"{compact[:3]} {compact[3:]}"
    if country in {"LT", "LV"}:
        match = re.fullmatch(r"(?:[A-Z]{2}-?)?(\d{5})", value)
        if match:
            return f"{country}-{match.group(1)}"
    if country == "BR" and re.fullmatch(PATTERNS["BR"][0], value):
        digits = value.replace("-", "")
        return f"{digits[:5]}-{digits[5:]}"
    return value


def _us_zip_matches_state(postal: str, state: str) -> bool:
    zip5 = postal[:5]
    if not re.fullmatch(r"\d{5}", zip5) or state not in US_ZIP_RANGES:
        return True
    number = int(zip5)
    split_ranges = {
        "AR": ((75502, 75502),),
        "MA": ((5501, 5544),),
        "NY": ((501, 544), (6390, 6390)),
        "TX": ((73301, 73399), (88500, 88599)),
    }
    split_prefixes = {755, 55, 5, 63, 733, 885}
    prefix = int(zip5[:3])
    if prefix in split_prefixes:
        if any(low <= number <= high for low, high in split_ranges.get(state, ())):
            return True
        # These exceptional prefixes belong only to the states and exact
        # ranges above. Do not let an adjacent state's broad range claim them.
        if prefix in {755, 55, 5, 733, 885} or number == 6390:
            return False
    if state == "KY" and zip5 == "45275":
        return True
    return any(low <= prefix <= high for low, high in US_ZIP_RANGES[state])


def apply_postal_rules(address: dict[str, str], changes: list[Change]) -> list[Finding]:
    findings: list[Finding] = []
    required = (("recipient_name", "recipient"), ("address1", "street"), ("city", "city"), ("postal_code", "postal code"), ("country", "country"))
    for field, label in required:
        if not address.get(field):
            findings.append(Finding("BLOCK", f"missing_{field}", f"{label.capitalize()} is required for delivery.", 1))
    country = address.get("country", "")
    if country in STATE_REQUIRED and not address.get("state"):
        findings.append(Finding("BLOCK", "missing_state", f"State or province is required for {country} addresses.", 1))
    if findings:
        return findings

    postal = address["postal_code"].upper()
    if country in {"LT", "LV"}:
        valid = bool(re.fullmatch(r"(?:[A-Z]{2}-?)?\d{5}", postal))
        expected = f"optional {country}- prefix plus 5 digits"
    elif country in {"GG", "IM", "JE"}:
        pattern, expected = PATTERNS["GB"]
        valid = bool(re.fullmatch(pattern, postal))
    elif country in PATTERNS:
        pattern, expected = PATTERNS[country]
        valid = bool(re.fullmatch(pattern, postal))
    else:
        valid, expected = True, ""
    if not valid:
        findings.append(Finding("REVIEW", "postal_format_invalid", f"Postal code {postal} is not valid for {country}; expected {expected}.", 1))
        return findings

    formatted = canonical_postcode(country, postal)
    if formatted != address["postal_code"]:
        changes.append(Change("postal_code", address["postal_code"], formatted, "postal_format"))
        address["postal_code"] = formatted

    if country in {"GB", "GG", "IM", "JE"}:
        area = re.match(r"[A-Z]+", formatted).group(0)
        if area not in GB_AREAS:
            findings.append(Finding("REVIEW", "gb_postcode_area_invalid", f"Postcode area {area} does not exist in the UK postcode system.", 1))
    if country == "US":
        state = address["state"].upper()
        if state not in US_STATES:
            findings.append(Finding("REVIEW", "us_state_invalid", f"State code {address['state']} is not a valid US state or territory code.", 1))
        elif not _us_zip_matches_state(formatted, state):
            findings.append(Finding("REVIEW", "us_zip_state_mismatch", f"ZIP code {formatted} does not belong to {state}. Confirm the ZIP code or state.", 1))
    return findings
