from __future__ import annotations

import argparse
import csv
import json
import sys
from pathlib import Path

from . import validate_address


def _parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(prog="addrcheck", description="Precision-first shipping address validation")
    sub = parser.add_subparsers(dest="command", required=True)
    validate = sub.add_parser("validate", help="validate and annotate a CSV")
    validate.add_argument("csv_file", type=Path)
    validate.add_argument("--tier", type=int, choices=(1, 3), default=1)
    validate.add_argument("--output", "-o", type=Path, help="output CSV; defaults to stdout")
    validate.add_argument("--explain", metavar="ROW_ID", help="print the validation trace for one row")
    return parser


def _read(path: Path):
    with path.open("r", encoding="utf-8-sig", newline="") as handle:
        yield from csv.DictReader(handle)


def run(argv=None) -> int:
    args = _parser().parse_args(argv)
    rows = list(_read(args.csv_file))
    results = [(row, validate_address(row, tier=args.tier)) for row in rows]
    if args.explain is not None:
        for row, result in results:
            row_id = str(row.get("ID", row.get("id", row.get("OrderID", ""))))
            if row_id == args.explain:
                print(json.dumps({"id": row_id, **result.as_dict()}, ensure_ascii=False, indent=2))
                return 0
        print(f"row ID {args.explain!r} was not found", file=sys.stderr)
        return 2
    fieldnames = list(rows[0].keys()) if rows else []
    cleaned_fields = ["recipient_name", "address1", "address2", "city", "postal_code", "state", "country"]
    output_fields = fieldnames + [field for field in cleaned_fields if field not in fieldnames] + ["disposition", "reason_code", "reason", "tags", "changes"]
    target = args.output.open("w", encoding="utf-8", newline="") if args.output else sys.stdout
    try:
        writer = csv.DictWriter(target, fieldnames=output_fields, extrasaction="ignore")
        writer.writeheader()
        for source, result in results:
            row = dict(source)
            row.update(result.cleaned)
            row.update(disposition=result.disposition, reason_code=result.reason_code, reason=result.reason, tags=";".join(result.tags), changes=json.dumps([item.__dict__ for item in result.changes], ensure_ascii=False))
            writer.writerow(row)
    finally:
        if args.output:
            target.close()
    return 0
