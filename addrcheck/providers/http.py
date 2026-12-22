from __future__ import annotations

import re
from urllib.parse import quote

from ..types import ProviderEvidence


def _compact_postcode(value: str) -> str:
    return re.sub(r"[^A-Z0-9]", "", value.upper())


class PostcodesIoProvider:
    name = "postcodes.io"

    def __init__(self, session, timeout: float = 5):
        self.session, self.timeout = session, timeout

    def confirm(self, address, tags):
        try:
            response = self.session.get(f"https://api.postcodes.io/postcodes/{quote(address['postal_code'])}", timeout=self.timeout)
            data = response.json()
        except Exception as exc:
            return ProviderEvidence(self.name, "INCONCLUSIVE", metadata={"unavailable": str(exc)})
        if response.status_code == 404:
            return ProviderEvidence(self.name, "CONTRADICT", "postcode_not_found", f"UK postcode {address['postal_code']} was not found. Confirm the postcode.")
        if not response.ok or not data.get("result"):
            return ProviderEvidence(self.name, "INCONCLUSIVE", metadata={"status": response.status_code})
        returned = data["result"].get("postcode", "")
        if returned and _compact_postcode(returned) != _compact_postcode(address["postal_code"]):
            return ProviderEvidence(self.name, "CONTRADICT", "provider_postcode_mismatch", f"The postcode provider resolved this address to {returned}, not {address['postal_code']}. Confirm the postcode.", postcode=returned, country="GB")
        return ProviderEvidence(self.name, "CONFIRM", postcode=returned, country="GB")


class GeopfProvider:
    name = "data.geopf.fr"

    def __init__(self, session, timeout: float = 5):
        self.session, self.timeout = session, timeout

    def confirm(self, address, tags):
        query = ", ".join(filter(None, (address["address1"], address["city"], address["postal_code"], "France")))
        try:
            response = self.session.get("https://data.geopf.fr/geocodage/search/", params={"q": query, "limit": 1}, timeout=self.timeout)
            response.raise_for_status()
            features = response.json().get("features", [])
        except Exception as exc:
            return ProviderEvidence(self.name, "INCONCLUSIVE", metadata={"unavailable": str(exc)})
        if not features:
            return ProviderEvidence(self.name, "INCONCLUSIVE", metadata={"lookup": "no match"})
        props = features[0].get("properties", {})
        returned = str(props.get("postcode", ""))
        if returned and _compact_postcode(returned) != _compact_postcode(address["postal_code"]):
            return ProviderEvidence(self.name, "CONTRADICT", "provider_postcode_mismatch", f"The French address result uses postcode {returned}, not {address['postal_code']}. Confirm the postcode.", postcode=returned, country="FR", metadata={"score": props.get("score")})
        return ProviderEvidence(self.name, "CONFIRM", postcode=returned, country="FR", metadata={"score": props.get("score")})


class OpenPlzProvider:
    name = "openplz"
    PATHS = {"DE": "de", "AT": "at", "CH": "ch", "LI": "li"}

    def __init__(self, session, timeout: float = 5):
        self.session, self.timeout = session, timeout

    def confirm(self, address, tags):
        path = self.PATHS[address["country"]]
        try:
            response = self.session.get(f"https://openplzapi.org/{path}/Localities", params={"postalCode": address["postal_code"]}, timeout=self.timeout)
            response.raise_for_status()
            rows = response.json()
        except Exception as exc:
            return ProviderEvidence(self.name, "INCONCLUSIVE", metadata={"unavailable": str(exc)})
        if not rows:
            return ProviderEvidence(self.name, "CONTRADICT", "postcode_not_found", f"Postal code {address['postal_code']} was not found for {address['country']}. Confirm the postcode.")
        names = [str(row.get("name", "")) for row in rows if row.get("name")]
        return ProviderEvidence(self.name, "CONFIRM", postcode=address["postal_code"], country=address["country"], city=", ".join(names))
