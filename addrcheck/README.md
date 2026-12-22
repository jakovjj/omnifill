# addrcheck

`addrcheck` validates shipping addresses with a precision-first review queue. Tier 1
runs entirely offline. Tier 3 adds postcode and address-provider evidence, but an
unavailable provider or an inconclusive match never blocks shipping.

The required GeoNames country archives are bundled under `data/geonames/`. The
pgeocode adapter builds its local CSV cache from those archives, so it does not
download postcode data on first use. Set `ADDRCHECK_PGEOCODE_CACHE` to choose the
writeable cache directory.

The CSV command does not use Nominatim because its public endpoint forbids bulk
geocoding. `NominatimProvider` is available only for deliberate single-address
fallbacks and enforces the public endpoint's one-request-per-second limit.

Install the optional provider dependencies:

```bash
python3 -m pip install -r requirements-addrcheck.txt
```

Validate either documented CSV shape and write an annotated CSV:

```bash
python3 -m addrcheck validate orders.csv --tier 1 -o annotated.csv
python3 -m addrcheck validate orders.csv --tier 3 -o annotated.csv
```

Explain one row by its `ID`:

```bash
python3 -m addrcheck validate orders.csv --tier 1 --explain ORDER-123
```

The output includes cleaned address fields, `disposition`, `reason_code`, `reason`,
`tags`, and a JSON change log. Application code can call
`addrcheck.validate_address(mapping, tier=1)` without using CSV.
