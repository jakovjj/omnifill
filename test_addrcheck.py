from __future__ import annotations

import csv
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

from addrcheck import validate_address
from addrcheck.postal_rules import _us_zip_matches_state
from addrcheck.providers.pgeocode_provider import PgeocodeProvider
from addrcheck.types import ProviderEvidence


def address(line, city, postal, country, state=""):
    return {
        "ID": "test-1", "RecipientName": "Test Recipient", "Address1": line,
        "City": city, "PostalCode": postal, "State": state, "Country": country,
    }


class FakeProvider:
    def __init__(self, evidence):
        self.evidence = evidence

    def confirm(self, cleaned, tags):
        return self.evidence


class PositiveAcceptanceTests(unittest.TestCase):
    CASES = (
        (address("Vesnice 12", "Vesnice", "11000", "CZ"), "FIXED", "110 00", "village_descriptive_number"),
        (address("Vzorová 3/7", "Brno", "60200", "CZ"), "FIXED", "602 00", "dual_numbering"),
        (address("Voorbeeldlaan 9", "Utrecht", "3511CE", "NL"), "FIXED", "3511 CE", None),
        (address("Musterstr.15", "Bonn", "53111", "DE"), "FIXED", "53111", None),
        (address("Exempelby 12", "Stockholm", "11152", "SE"), "FIXED", "111 52", None),
        (address("3 Testowa 99", "Warszawa", "00-950", "PL"), "PASS", "00-950", "leading_digit_streetname"),
        (address("ul. Testowa 3/8", "Gdańsk", "80-831", "PL"), "PASS", "80-831", "dual_numbering"),
        (address("Oak House, Meadow Lane, Westville", "Norwich", "NR2 1NH", "GB"), "PASS", "NR2 1NH", "named_house"),
        (address("Flat 4, 12 Sample Crescent, Westminster", "London", "SW1A 2AA", "GB"), "PASS", "SW1A 2AA", "has_subpremise"),
        (address("500 S 1000 W", "Salt Lake City", "84101-1001", "US", "UT"), "PASS", "84101-1001", "us_grid_address"),
        (address("200 Example Rd Ste 7 PMB 25", "Indianapolis", "46204-1001", "US", "IN"), "PASS", "46204-1001", "private_mailbox"),
        (address("8 bis Rue Exemple", "Nantes", "44000", "FR"), "PASS", "44000", "has_subpremise"),
        (address("Minta köz 21", "Budapest", "1055", "HU"), "PASS", "1055", None),
    )

    def test_synthetic_addresses_pass_or_are_fixed(self):
        for source, expected, postal, tag in self.CASES:
            with self.subTest(line=source["Address1"]):
                result = validate_address(source)
                self.assertEqual(result.disposition, expected)
                self.assertEqual(result.cleaned["postal_code"], postal)
                self.assertEqual(result.cleaned["address1"], result.cleaned["address1"].encode().decode())
                if tag:
                    self.assertIn(tag, result.tags)

    def test_diacritics_are_preserved(self):
        result = validate_address(address("Vzorová 3/7", "Věsnice", "11000", "CZ"))
        self.assertEqual(result.cleaned["address1"], "Vzorová 3/7")
        self.assertEqual(result.cleaned["city"], "Věsnice")


class NegativeAcceptanceTests(unittest.TestCase):
    def test_zip_state_mismatch_is_review(self):
        result = validate_address(address("100 Example St", "Harrisburg", "90210", "US", "PA"))
        self.assertEqual((result.disposition, result.reason_code), ("REVIEW", "us_zip_state_mismatch"))

    def test_split_us_zip_ranges(self):
        self.assertTrue(_us_zip_matches_state("75502", "AR"))
        self.assertFalse(_us_zip_matches_state("75501", "AR"))
        self.assertTrue(_us_zip_matches_state("00501", "NY"))
        self.assertFalse(_us_zip_matches_state("00599", "NY"))
        self.assertTrue(_us_zip_matches_state("05544", "MA"))
        self.assertTrue(_us_zip_matches_state("06390", "NY"))
        self.assertFalse(_us_zip_matches_state("06390", "CT"))

    def test_missing_state_is_block(self):
        result = validate_address(address("100 Sample Ln", "Trenton", "08608", "US"))
        self.assertEqual((result.disposition, result.reason_code), ("BLOCK", "missing_state"))

    def test_bad_postal_formats_are_review(self):
        cases = (
            (address("Voorbeeldweg 9", "Rotterdam", "3011", "NL"), "postal_format_invalid"),
            (address("Musterweg 6", "Kassel", "3411", "DE"), "postal_format_invalid"),
            (address("7 Sample Drive", "Leeds", "QZ16 7DY", "GB"), "gb_postcode_area_invalid"),
            (address("2 Example Close", "Leeds", "LS1 1A", "GB"), "postal_format_invalid"),
        )
        for source, reason in cases:
            with self.subTest(postal=source["PostalCode"]):
                result = validate_address(source)
                self.assertEqual((result.disposition, result.reason_code), ("REVIEW", reason))

    def test_missing_house_number_outside_british_isles_is_review(self):
        result = validate_address(address("Musterstraße", "Saarbrücken", "66111", "DE"))
        self.assertEqual((result.disposition, result.reason_code), ("REVIEW", "house_number_missing"))

    def test_missing_city_is_block(self):
        result = validate_address(address("Testna 5a", "", "10000", "HR"))
        self.assertEqual((result.disposition, result.reason_code), ("BLOCK", "missing_city"))

    def test_postcode_city_contradiction_is_review(self):
        source = address("100 Demo Street", "Albany", "10001", "US", "NY")
        evidence = ProviderEvidence("pgeocode", "CONTRADICT", "postcode_city_mismatch", "Postal code 10001 is listed for New York, not Albany. Confirm the city or postal code.")
        result = validate_address(source, tier=3, provider=FakeProvider([evidence]))
        self.assertEqual((result.disposition, result.reason_code), ("REVIEW", "postcode_city_mismatch"))

    def test_inconclusive_external_result_always_ships(self):
        source = address("8 bis Rue Exemple", "Nantes", "44000", "FR")
        evidence = ProviderEvidence("test_geocoder", "INCONCLUSIVE", metadata={"reason": "no rooftop match"})
        result = validate_address(source, tier=3, provider=FakeProvider([evidence]))
        self.assertEqual(result.disposition, "PASS")


class CliTests(unittest.TestCase):
    def test_bundled_geonames_archive_materializes_offline(self):
        with tempfile.TemporaryDirectory() as directory:
            provider = PgeocodeProvider(cache_dir=directory)
            provider._prepare_dataset("US")
            data_path = Path(directory) / "US.txt"
            self.assertTrue(data_path.exists())
            with data_path.open(encoding="utf-8", newline="") as handle:
                albany = next(row for row in csv.DictReader(handle) if row["postal_code"] == "12207")
            self.assertEqual(albany["place_name"], "Albany")

    def test_cli_accepts_eu_shape_and_preserves_leading_zeroes(self):
        with tempfile.TemporaryDirectory() as directory:
            source = Path(directory) / "orders.csv"
            output = Path(directory) / "annotated.csv"
            with source.open("w", encoding="utf-8", newline="") as handle:
                writer = csv.DictWriter(handle, fieldnames=["ID", "RecipientName", "Address1", "City", "PostalCode", "Country", "EMail", "SKU", "Quantity", "PhoneNumber"])
                writer.writeheader()
                writer.writerow({"ID": "42", "RecipientName": "A", "Address1": "3 Testowa 99", "City": "Warszawa", "PostalCode": "00-950", "Country": "Polska"})
            completed = subprocess.run([sys.executable, "-m", "addrcheck", "validate", str(source), "--tier", "1", "-o", str(output)], check=False, text=True, capture_output=True)
            self.assertEqual(completed.returncode, 0, completed.stderr)
            with output.open(encoding="utf-8") as handle:
                row = next(csv.DictReader(handle))
            self.assertEqual(row["postal_code"], "00-950")
            self.assertEqual(row["country"], "PL")
            self.assertEqual(row["disposition"], "FIXED")


if __name__ == "__main__":
    unittest.main()
