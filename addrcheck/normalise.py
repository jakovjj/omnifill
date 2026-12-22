from __future__ import annotations

import re
import unicodedata
from collections.abc import Mapping

from .types import Change


ZERO_WIDTH = dict.fromkeys(map(ord, "\u200b\u200c\u200d\ufeff\u00ad"), None)

COUNTRY_ALIASES = {
    "AUSTRALIA": "AU", "AU": "AU", "AUSTRIA": "AT", "AT": "AT",
    "BELGIUM": "BE", "BELGIQUE": "BE", "BELGIË": "BE", "BE": "BE",
    "BULGARIA": "BG", "BG": "BG", "CROATIA": "HR", "HRVATSKA": "HR", "HR": "HR",
    "CYPRUS": "CY", "CY": "CY", "CZECHIA": "CZ", "CZECH REPUBLIC": "CZ", "ČESKO": "CZ", "CZ": "CZ",
    "DENMARK": "DK", "DANMARK": "DK", "DK": "DK", "ESTONIA": "EE", "EESTI": "EE", "EE": "EE",
    "FINLAND": "FI", "SUOMI": "FI", "FI": "FI", "FRANCE": "FR", "FR": "FR",
    "GERMANY": "DE", "DEUTSCHLAND": "DE", "DE": "DE", "GREECE": "GR", "HELLAS": "GR", "GR": "GR",
    "HUNGARY": "HU", "MAGYARORSZÁG": "HU", "HU": "HU", "ICELAND": "IS", "IS": "IS",
    "IRELAND": "IE", "IE": "IE", "ITALY": "IT", "ITALIA": "IT", "IT": "IT",
    "LATVIA": "LV", "LATVIJA": "LV", "LV": "LV", "LIECHTENSTEIN": "LI", "LI": "LI",
    "LITHUANIA": "LT", "LIETUVA": "LT", "LT": "LT", "LUXEMBOURG": "LU", "LU": "LU",
    "MALTA": "MT", "MT": "MT", "NETHERLANDS": "NL", "THE NETHERLANDS": "NL", "NEDERLAND": "NL", "NL": "NL",
    "NORWAY": "NO", "NORGE": "NO", "NO": "NO", "POLAND": "PL", "POLSKA": "PL", "PL": "PL",
    "PORTUGAL": "PT", "PT": "PT", "ROMANIA": "RO", "ROMÂNIA": "RO", "RO": "RO",
    "SLOVAKIA": "SK", "SLOVENSKO": "SK", "SK": "SK", "SLOVENIA": "SI", "SLOVENIJA": "SI", "SI": "SI",
    "SPAIN": "ES", "ESPAÑA": "ES", "ES": "ES", "SWEDEN": "SE", "SVERIGE": "SE", "SE": "SE",
    "SWITZERLAND": "CH", "SCHWEIZ": "CH", "SUISSE": "CH", "CH": "CH",
    "UNITED KINGDOM": "GB", "GREAT BRITAIN": "GB", "UK": "GB", "GB": "GB", "ENGLAND": "GB",
    "SCOTLAND": "GB", "WALES": "GB", "NORTHERN IRELAND": "GB",
    "ISLE OF MAN": "IM", "IM": "IM", "JERSEY": "JE", "JE": "JE", "GUERNSEY": "GG", "GY": "GG", "GG": "GG",
    "UNITED STATES": "US", "UNITED STATES OF AMERICA": "US", "USA": "US", "U.S.A.": "US", "US": "US",
    "CANADA": "CA", "CA": "CA", "BRAZIL": "BR", "BRASIL": "BR", "BR": "BR",
    "MEXICO": "MX", "MÉXICO": "MX", "MX": "MX", "INDIA": "IN", "IN": "IN", "MALAYSIA": "MY", "MY": "MY",
}

FIELD_ALIASES = {
    "id": ("id", "orderid", "order_id"),
    "recipient_name": ("recipientname", "recipient_name", "name", "shippingname", "shipping_name"),
    "address1": ("address1", "address_1", "addressline1", "address_line1", "street", "shippingaddress1"),
    "address2": ("address2", "address_2", "addressline2", "address_line2", "shippingaddress2"),
    "city": ("city", "locality", "shippingcity"),
    "postal_code": ("postalcode", "postal_code", "postcode", "zip", "zipcode", "shippingpostcode"),
    "state": ("state", "province", "region", "administrativearea", "shippingstate"),
    "country": ("country", "countrycode", "country_code", "shippingcountry"),
    "email": ("email", "emailaddress", "e_mail"),
    "sku": ("sku",), "quantity": ("quantity", "qty"), "phone": ("phonenumber", "phone", "telephone"),
}


def _key(value: object) -> str:
    return re.sub(r"[^a-z0-9_]", "", str(value).strip().lower())


def clean_text(value: object) -> str:
    text = unicodedata.normalize("NFC", "" if value is None else str(value))
    text = text.translate(ZERO_WIDTH).replace("\u00a0", " ")
    text = re.sub(r"\s+", " ", text).strip()
    return text.strip(" ,;")


def country_code(value: object) -> str:
    cleaned = clean_text(value)
    return COUNTRY_ALIASES.get(cleaned.upper(), cleaned.upper())


def _extract(row: Mapping[str, object], canonical: str) -> str:
    indexed = {_key(key): value for key, value in row.items()}
    for alias in FIELD_ALIASES[canonical]:
        if _key(alias) in indexed:
            return "" if indexed[_key(alias)] is None else str(indexed[_key(alias)])
    return ""


def _change(changes: list[Change], field: str, before: str, after: str, rule: str) -> str:
    if before != after:
        changes.append(Change(field, before, after, rule))
    return after


def repair_street(value: str, country: str, changes: list[Change]) -> str:
    current = value
    current = _change(changes, "address1", current, re.sub(r"(?<=\.)\s*(?=\d)", " ", current), "space_after_abbreviation")
    current = _change(changes, "address1", current, re.sub(r"(?<=[^\W\d_])(?=\d)", " ", current), "space_before_number")
    current = _change(changes, "address1", current, re.sub(r"\s*,\s*", ", ", current).strip(" ,"), "comma_spacing")
    current = _change(changes, "address1", current, re.sub(r"\s*/\s*", "/", current), "slash_spacing")
    if country in {"FR", "BE", "LU"}:
        current = _change(changes, "address1", current, re.sub(r"(?<=\d)\s+(Bis|Ter|Quater)\b", lambda m: " " + m.group(1).lower(), current, flags=re.I), "parcel_suffix_case")
    return current


def normalise_address(row: Mapping[str, object]) -> tuple[dict[str, str], list[Change]]:
    changes: list[Change] = []
    cleaned = {}
    for field in FIELD_ALIASES:
        raw = _extract(row, field)
        cleaned[field] = _change(changes, field, raw, clean_text(raw), "text_normalisation")
    raw_country = cleaned["country"]
    cleaned["country"] = country_code(raw_country)
    if cleaned["country"] != raw_country:
        changes.append(Change("country", raw_country, cleaned["country"], "country_alias"))
    cleaned["address1"] = repair_street(cleaned["address1"], cleaned["country"], changes)
    return cleaned, changes
