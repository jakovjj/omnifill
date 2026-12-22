from __future__ import annotations

import re
import time

from ..types import ProviderEvidence


def _compact(value: str) -> str:
    return re.sub(r"[^A-Z0-9]", "", str(value or "").upper())


class NominatimProvider:
    """Single-address OSM fallback. Do not use this provider for CSV batches."""

    name = "nominatim"
    _last_request_at = 0.0

    def __init__(self, session, timeout: float = 8):
        self.session, self.timeout = session, timeout

    def confirm(self, address, tags):
        elapsed = time.monotonic() - self.__class__._last_request_at
        if elapsed < 1.0:
            time.sleep(1.0 - elapsed)
        query = ", ".join(filter(None, (address["address1"], address.get("address2"), address["city"], address["state"], address["postal_code"], address["country"])))
        try:
            response = self.session.get(
                "https://nominatim.openstreetmap.org/search",
                params={"q": query, "format": "jsonv2", "addressdetails": 1, "limit": 1},
                timeout=self.timeout,
            )
            self.__class__._last_request_at = time.monotonic()
            response.raise_for_status()
            rows = response.json()
        except Exception as exc:
            return ProviderEvidence(self.name, "INCONCLUSIVE", metadata={"unavailable": str(exc)})
        if not rows:
            return ProviderEvidence(self.name, "INCONCLUSIVE", metadata={"lookup": "no match"})
        result = rows[0]
        returned = result.get("address", {})
        postcode = returned.get("postcode", "")
        country = str(returned.get("country_code", "")).upper()
        if country and country != address["country"]:
            return ProviderEvidence(self.name, "CONTRADICT", "provider_country_mismatch", f"OpenStreetMap resolved this address to {country}, not {address['country']}. Confirm the country.", postcode=postcode, country=country)
        if postcode and _compact(postcode) != _compact(address["postal_code"]):
            return ProviderEvidence(self.name, "CONTRADICT", "provider_postcode_mismatch", f"OpenStreetMap resolved this address to postcode {postcode}, not {address['postal_code']}. Confirm the postcode.", postcode=postcode, country=country)
        if result.get("type") in {"house", "building"} and postcode:
            return ProviderEvidence(self.name, "CONFIRM", postcode=postcode, country=country)
        return ProviderEvidence(self.name, "INCONCLUSIVE", postcode=postcode, country=country, metadata={"type": result.get("type")})
