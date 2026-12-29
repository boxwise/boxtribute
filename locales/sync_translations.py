#!/usr/bin/env python3
"""Sync i18next translation JSON files with per-language CSV files.

json-to-csv: writes locales/<lng>/<lng>.csv for each target language. Re-running merges:
    translator text already in the CSV is kept, while the English column and the set of
    identifiers are refreshed.
csv-to-json: reads <lng>.csv files and writes locales/<lng>/translation.json.
    Untranslated cells become empty strings; i18next falls back to English for them.
"""

from __future__ import annotations

import argparse
import csv
import json
import re
import subprocess
import sys
from pathlib import Path

LOCALES_DIR = Path(__file__).resolve().parent
REPO_ROOT = LOCALES_DIR.parent
SOURCE_LANG = "en"
TARGET_LANGS = ("de", "fr", "it")
LANGUAGE_NAMES = {"de": "Deutsch", "fr": "Francais", "it": "Italiano"}
IDENTIFIER_HEADER = "Identifier"
ENGLISH_HEADER = "English"
PLACEHOLDER_RE = re.compile(r"\{\{[^{}]+\}\}")
TRANS_TAG_RE = re.compile(r"</?\d+/?>")


def translation_path(lng: str) -> Path:
    return LOCALES_DIR / lng / "translation.json"


def csv_path(lng: str) -> Path:
    return LOCALES_DIR / lng / f"{lng}.csv"


def load_translations(path: Path) -> dict[str, str]:
    data: dict[str, str] = json.loads(path.read_text(encoding="utf-8"))
    return data


def read_csv_rows(path: Path) -> list[list[str]]:
    with path.open(encoding="utf-8", newline="") as file:
        return list(csv.reader(file))


def json_to_csv(lng: str) -> None:
    english = load_translations(translation_path(SOURCE_LANG))
    target = load_translations(translation_path(lng))

    existing: dict[str, str] = {}
    if csv_path(lng).exists():
        for row in read_csv_rows(csv_path(lng))[1:]:
            if len(row) >= 3 and row[0]:
                existing[row[0]] = row[2]

    identifiers = merge_identifiers(english, target)

    with csv_path(lng).open("w", encoding="utf-8", newline="") as file:
        writer = csv.writer(file)
        writer.writerow([IDENTIFIER_HEADER, ENGLISH_HEADER, LANGUAGE_NAMES[lng]])
        for identifier in identifiers:
            translation = existing.get(identifier) or target.get(identifier, "")
            writer.writerow([identifier, english.get(identifier, ""), translation])
    print(f"Wrote {csv_path(lng).relative_to(REPO_ROOT)} ({len(identifiers)} rows)")


def merge_identifiers(english: dict[str, str], target: dict[str, str]) -> list[str]:
    """English identifiers in order; target-only ones follow their predecessor."""
    identifiers = list(english)
    target_keys = list(target)
    for index, key in enumerate(target_keys):
        if key in english:
            continue
        anchor = next(
            (prev for prev in reversed(target_keys[:index]) if prev in identifiers),
            None,
        )
        identifiers.insert(identifiers.index(anchor) + 1 if anchor else 0, key)
    return identifiers


def check_entry(identifier: str, english: str, translation: str) -> list[str]:
    """Return warnings if a translation drops or invents placeholders or Trans tags."""
    if not translation:
        return []
    warnings = []
    for label, pattern in (
        ("placeholders", PLACEHOLDER_RE),
        ("Trans tags", TRANS_TAG_RE),
    ):
        if sorted(pattern.findall(english)) != sorted(pattern.findall(translation)):
            warnings.append(f"{identifier}: {label} differ from English")
    return warnings


def csv_to_json(path: Path) -> tuple[list[str], list[str]]:
    """Convert one CSV file.

    Returns (errors, warnings). The JSON is only written when there are no errors.
    """
    lng = path.stem
    if path.suffix != ".csv" or lng not in TARGET_LANGS:
        return [
            f"{path}: file name must be one of "
            f"{', '.join(f'{t}.csv' for t in TARGET_LANGS)}"
        ], []

    english = load_translations(translation_path(SOURCE_LANG))
    known = english.keys() | load_translations(translation_path(lng)).keys()
    rows = read_csv_rows(path)
    if (
        not rows
        or rows[0][:2] != [IDENTIFIER_HEADER, ENGLISH_HEADER]
        or len(rows[0]) != 3
    ):
        return [
            f"{path}: header must be "
            f"{IDENTIFIER_HEADER}, {ENGLISH_HEADER}, {LANGUAGE_NAMES[lng]}"
        ], []

    errors: list[str] = []
    warnings: list[str] = []
    translations: dict[str, str] = {}
    for line_number, row in enumerate(rows[1:], start=2):
        if not any(cell.strip() for cell in row):
            continue
        if len(row) != 3:
            errors.append(f"{path}:{line_number}: expected 3 columns, found {len(row)}")
            continue
        identifier, english_text, translation = row
        if not identifier:
            errors.append(f"{path}:{line_number}: empty identifier")
            continue
        if identifier not in known:
            warnings.append(
                f"{path}:{line_number}: {identifier} is not a known identifier; skipped"
            )
            continue
        if identifier in translations:
            errors.append(f"{path}:{line_number}: duplicate identifier {identifier}")
            continue
        if identifier in english:
            if english_text != english[identifier]:
                warnings.append(
                    f"{path}:{line_number}: English text of {identifier} changed; "
                    "re-run json-to-csv"
                )
            warnings.extend(check_entry(identifier, english[identifier], translation))
        translations[identifier] = translation

    missing = [key for key in english if key not in translations]
    if missing:
        warnings.append(
            f"{path}: {len(missing)} English identifiers are missing from the CSV"
        )
    if errors:
        return errors, warnings

    output = {identifier: text for identifier, text in translations.items()}
    translation_path(lng).write_text(
        json.dumps(output, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )
    print(f"Wrote {translation_path(lng).relative_to(REPO_ROOT)} ({len(output)} keys)")
    return [], warnings


def run_status() -> None:
    sys.stdout.flush()
    subprocess.run(["npx", "i18next-cli", "status"], cwd=REPO_ROOT, check=False)


def main(argv: list[str]) -> int:
    parser = argparse.ArgumentParser(
        description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter
    )
    subparsers = parser.add_subparsers(dest="command", required=True)

    export = subparsers.add_parser(
        "json-to-csv", help="export/merge CSV files from translation JSON"
    )
    export.add_argument(
        "--lang", choices=TARGET_LANGS, nargs="+", default=list(TARGET_LANGS)
    )

    importer = subparsers.add_parser(
        "csv-to-json", help="import CSV files into translation JSON"
    )
    importer.add_argument(
        "paths", type=Path, nargs="+", help="CSV files named de.csv, fr.csv or it.csv"
    )
    importer.add_argument(
        "--strict", action="store_true", help="fail on warnings as well as errors"
    )

    args = parser.parse_args(argv)
    if args.command == "json-to-csv":
        for lng in args.lang:
            json_to_csv(lng)
        return 0

    all_errors: list[str] = []
    all_warnings: list[str] = []
    for path in args.paths:
        errors, warnings = csv_to_json(path)
        all_errors.extend(errors)
        all_warnings.extend(warnings)
    for message in all_warnings:
        print(f"warning: {message}", file=sys.stderr)
    for message in all_errors:
        print(f"error: {message}", file=sys.stderr)
    if all_errors or (args.strict and all_warnings):
        print("No JSON files were written for the failing inputs.", file=sys.stderr)
        return 1
    run_status()
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
