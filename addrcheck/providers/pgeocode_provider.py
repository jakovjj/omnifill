from __future__ import annotations

import math
import csv
import os
import re
import tempfile
from pathlib import Path
from zipfile import ZipFile

from ..types import ProviderEvidence


def _fold(value: object) -> str:
    import unicodedata
    text = unicodedata.normalize("NFKD", str(value or ""))
    return "".join(char for char in text if not unicodedata.combining(char)).casefold().strip()


class PgeocodeProvider:
    name = "pgeocode"

    def __init__(self, cache_dir: str | Path | None = None):
        self._clients = {}
        configured = os.getenv("ADDRCHECK_PGEOCODE_CACHE")
        self.cache_dir = Path(cache_dir or configured or Path.home() / ".cache" / "addrcheck" / "pgeocode")

    def _prepare_dataset(self, country: str) -> None:
        target = self.cache_dir / f"{country.upper()}.txt"
        if target.exists():
            return
        archive = Path(__file__).parents[1] / "data" / "geonames" / f"{country.upper()}.zip"
        if not archive.exists():
            return
        self.cache_dir.mkdir(parents=True, exist_ok=True)
        fields = (
            "country_code", "postal_code", "place_name", "state_name", "state_code",
            "county_name", "county_code", "community_name", "community_code",
            "latitude", "longitude", "accuracy",
        )
        descriptor, temporary_name = tempfile.mkstemp(prefix=f"{country.upper()}-", suffix=".txt", dir=self.cache_dir)
        try:
            with os.fdopen(descriptor, "w", encoding="utf-8", newline="") as output, ZipFile(archive) as bundle:
                member = next(name for name in bundle.namelist() if name.upper().endswith(f"/{country.upper()}.TXT") or name.upper() == f"{country.upper()}.TXT")
                writer = csv.writer(output)
                writer.writerow(fields)
                with bundle.open(member) as source:
                    for raw_line in source:
                        row = raw_line.decode("utf-8").rstrip("\r\n").split("\t")
                        writer.writerow((row + [""] * len(fields))[:len(fields)])
            os.replace(temporary_name, target)
        finally:
            try:
                os.unlink(temporary_name)
            except FileNotFoundError:
                pass

    def confirm(self, address: dict[str, str], tags: list[str]) -> ProviderEvidence:
        try:
            import pgeocode
        except ImportError:
            return ProviderEvidence(self.name, "INCONCLUSIVE", metadata={"unavailable": "pgeocode is not installed"})
        country = address["country"]
        postal = re.sub(r"^(?:LT|LV)-", "", address["postal_code"], flags=re.I)
        if country == "US":
            postal = postal[:5]
        try:
            self._prepare_dataset(country)
            pgeocode.STORAGE_DIR = str(self.cache_dir)
            client = self._clients.setdefault(country, pgeocode.Nominatim(country.lower()))
            row = client.query_postal_code(postal)
        except Exception as exc:
            return ProviderEvidence(self.name, "INCONCLUSIVE", metadata={"unavailable": str(exc)})
        place = getattr(row, "place_name", "")
        if not place or (isinstance(place, float) and math.isnan(place)):
            try:
                city_rows = client.query_location(address["city"], top_k=20)
                exact_postcodes = {
                    str(candidate.get("postal_code", "")).strip()
                    for _, candidate in city_rows.iterrows()
                    if _fold(candidate.get("place_name", "")) == _fold(address["city"])
                    and str(candidate.get("postal_code", "")).strip()
                }
            except Exception:
                exact_postcodes = set()
            if len(exact_postcodes) == 1:
                expected = next(iter(exact_postcodes))
                return ProviderEvidence(
                    self.name, "CONTRADICT", "postcode_city_mismatch",
                    f"{address['city']} is listed with postal code {expected}, not {address['postal_code']}. Confirm the city or postal code.",
                    postcode=expected, country=country, city=address["city"],
                )
            return ProviderEvidence(self.name, "INCONCLUSIVE", metadata={"lookup": "postcode not found"})
        cities = [part.strip() for part in str(place).split(",") if part.strip()]
        wanted = _fold(address["city"])
        if wanted and not any(wanted == _fold(city) for city in cities):
            return ProviderEvidence(
                self.name, "CONTRADICT", "postcode_city_mismatch",
                f"Postal code {address['postal_code']} is listed for {', '.join(cities)}, not {address['city']}. Confirm the city or postal code.",
                postcode=address["postal_code"], country=country, city=str(place),
            )
        return ProviderEvidence(self.name, "CONFIRM", postcode=address["postal_code"], country=country, city=str(place))
