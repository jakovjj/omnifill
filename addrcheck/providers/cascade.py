from __future__ import annotations

import hashlib
import json
import os
from pathlib import Path

from ..types import ProviderEvidence
from .google import GoogleAddressValidationProvider, GoogleGeocodingProvider
from .http import GeopfProvider, OpenPlzProvider, PostcodesIoProvider
from .pgeocode_provider import PgeocodeProvider


class ProviderCascade:
    def __init__(self, cache_path: str | Path | None = None, session=None, google_api_key: str | None = None):
        self.cache_path = Path(cache_path or Path.home() / ".cache" / "addrcheck" / "providers.json")
        self.google_api_key = google_api_key or os.getenv("GOOGLE_ADDRESS_VALIDATION_API_KEY", "")
        if session is None:
            try:
                import requests
                session = requests.Session()
                session.headers["User-Agent"] = "Glare-Studios-Addrcheck/1.0 contact@omnifill.net"
            except ImportError:
                session = None
        self.session = session
        self.offline = PgeocodeProvider()
        try:
            self.cache = json.loads(self.cache_path.read_text(encoding="utf-8"))
        except (OSError, ValueError):
            self.cache = {}

    @staticmethod
    def _key(address):
        normalized = "|".join(address.get(field, "").casefold() for field in ("address1", "address2", "city", "state", "postal_code", "country"))
        return hashlib.sha256(normalized.encode()).hexdigest()

    def _save(self):
        try:
            self.cache_path.parent.mkdir(parents=True, exist_ok=True)
            self.cache_path.write_text(json.dumps(self.cache, ensure_ascii=False, indent=2), encoding="utf-8")
        except OSError:
            pass

    def confirm(self, address, tags) -> list[ProviderEvidence]:
        key = self._key(address)
        if key in self.cache:
            return [ProviderEvidence(**item) for item in self.cache[key]]
        evidence = [self.offline.confirm(address, tags)]
        if self.session:
            country = address["country"]
            routed = None
            if country == "GB":
                routed = PostcodesIoProvider(self.session).confirm(address, tags)
            elif country == "FR":
                routed = GeopfProvider(self.session).confirm(address, tags)
            elif country in {"DE", "AT", "CH", "LI"}:
                routed = OpenPlzProvider(self.session).confirm(address, tags)
            if routed:
                evidence.append(routed)
            needs_fallback = routed is None or routed.verdict == "INCONCLUSIVE"
            if self.google_api_key and needs_fallback:
                google = GoogleAddressValidationProvider(self.session, self.google_api_key) if country in {"US", "PR"} else GoogleGeocodingProvider(self.session, self.google_api_key)
                evidence.append(google.confirm(address, tags))
        self.cache[key] = [item.__dict__ for item in evidence]
        self._save()
        return evidence
