from __future__ import annotations

import re

from ..types import ProviderEvidence


IGNORED_UNCONFIRMED = {"subpremise", "premise", "room", "floor", "post_box"}


def _compact(value: str) -> str:
    return re.sub(r"[^A-Z0-9]", "", str(value or "").upper())


def _same_postcode(country: str, left: str, right: str) -> bool:
    first, second = _compact(left), _compact(right)
    if country in {"US", "PR"}:
        return first[:5] == second[:5]
    return first == second


class GoogleAddressValidationProvider:
    name = "google_address_validation"

    def __init__(self, session, api_key: str, timeout: float = 8):
        self.session, self.api_key, self.timeout = session, api_key, timeout

    def confirm(self, address, tags):
        body = {"address": {"regionCode": address["country"], "addressLines": [address["address1"], address.get("address2", "")], "locality": address["city"], "administrativeArea": address["state"], "postalCode": address["postal_code"]}}
        if address["country"] in {"US", "PR"}:
            body["enableUspsCass"] = True
        try:
            response = self.session.post("https://addressvalidation.googleapis.com/v1:validateAddress", params={"key": self.api_key}, json=body, timeout=self.timeout)
            response.raise_for_status()
            result = response.json().get("result", {})
        except Exception as exc:
            return ProviderEvidence(self.name, "INCONCLUSIVE", metadata={"unavailable": str(exc)})
        postal = result.get("address", {}).get("postalAddress", {})
        returned_postal, returned_country = postal.get("postalCode", ""), postal.get("regionCode", "")
        if returned_country and returned_country.upper() != address["country"]:
            return ProviderEvidence(self.name, "CONTRADICT", "provider_country_mismatch", f"Google resolved this address to {returned_country}, not {address['country']}. Confirm the country.", postcode=returned_postal, country=returned_country)
        if returned_postal and not _same_postcode(address["country"], returned_postal, address["postal_code"]):
            return ProviderEvidence(self.name, "CONTRADICT", "provider_postcode_mismatch", f"Google resolved this address to postcode {returned_postal}, not {address['postal_code']}. Confirm the postcode.", postcode=returned_postal, country=returned_country)
        usps = result.get("uspsData", {})
        if usps.get("dpvConfirmation") == "N" or usps.get("dpvNoStat") == "Y":
            return ProviderEvidence(self.name, "UNDELIVERABLE", "usps_undeliverable", "USPS marked this destination undeliverable. Confirm a different delivery address with the customer.", postcode=returned_postal, country=returned_country)
        components = result.get("address", {}).get("addressComponents", [])
        ignored = set(IGNORED_UNCONFIRMED)
        if "has_subpremise" in tags:
            ignored.add("street_number")
        unconfirmed = [c.get("componentType") for c in components if c.get("confirmationLevel") != "CONFIRMED" and c.get("componentType") not in ignored]
        verdict = result.get("verdict", {})
        if not unconfirmed and returned_postal and verdict.get("validationGranularity") in {"PREMISE", "SUB_PREMISE", "PREMISE_PROXIMITY"}:
            return ProviderEvidence(self.name, "CONFIRM", postcode=returned_postal, country=returned_country)
        return ProviderEvidence(self.name, "INCONCLUSIVE", metadata={"unconfirmed": unconfirmed})


class GoogleGeocodingProvider:
    name = "google_geocoding"

    def __init__(self, session, api_key: str, timeout: float = 8):
        self.session, self.api_key, self.timeout = session, api_key, timeout

    def confirm(self, address, tags):
        query = ", ".join(filter(None, (address["address1"], address.get("address2"), address["city"], address["state"], address["postal_code"], address["country"])))
        try:
            response = self.session.get("https://maps.googleapis.com/maps/api/geocode/json", params={"address": query, "key": self.api_key}, timeout=self.timeout)
            response.raise_for_status()
            data = response.json()
        except Exception as exc:
            return ProviderEvidence(self.name, "INCONCLUSIVE", metadata={"unavailable": str(exc)})
        if data.get("status") != "OK" or not data.get("results"):
            return ProviderEvidence(self.name, "INCONCLUSIVE", metadata={"status": data.get("status", "UNKNOWN")})
        components = data["results"][0].get("address_components", [])
        by_type = {kind: component for component in components for kind in component.get("types", [])}
        returned_postal = by_type.get("postal_code", {}).get("short_name", "")
        returned_country = by_type.get("country", {}).get("short_name", "")
        if returned_country and returned_country.upper() != address["country"]:
            return ProviderEvidence(self.name, "CONTRADICT", "provider_country_mismatch", f"Google resolved this address to {returned_country}, not {address['country']}. Confirm the country.", postcode=returned_postal, country=returned_country)
        if returned_postal and not _same_postcode(address["country"], returned_postal, address["postal_code"]):
            return ProviderEvidence(self.name, "CONTRADICT", "provider_postcode_mismatch", f"Google resolved this address to postcode {returned_postal}, not {address['postal_code']}. Confirm the postcode.", postcode=returned_postal, country=returned_country)
        location_type = data["results"][0].get("geometry", {}).get("location_type", "")
        if returned_postal and location_type in {"ROOFTOP", "RANGE_INTERPOLATED"}:
            return ProviderEvidence(self.name, "CONFIRM", postcode=returned_postal, country=returned_country, metadata={"location_type": location_type})
        return ProviderEvidence(self.name, "INCONCLUSIVE", postcode=returned_postal, country=returned_country, metadata={"location_type": location_type})
