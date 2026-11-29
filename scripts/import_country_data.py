#!/usr/bin/env python3
"""Copies the public country facts from the app's assets into src/data/countries.json.

Only common facts are copied. The visa table and the vaccine and malaria details stay in the app:
the site invites visitors to the app for them instead.

Usage: python3 scripts/import_country_data.py [path/to/app/src/main/assets]"""
import json
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
ASSETS = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT.parent / "flight-manager/app/src/main/assets"
FIRST_HOLIDAY_YEAR = "2026"

facts = json.loads((ASSETS / "country_facts.json").read_text())
capitals = json.loads((ASSETS / "capital_names.json").read_text())
drinks = json.loads((ASSETS / "water_alcohol.json").read_text())["countries"]
# Only the slug of the CDC page is taken from the health data, to link to it.
cdc = {code: c["slug"] for code, c in json.loads((ASSETS / "country_health.json").read_text())["countries"].items() if c.get("slug")}

countries = {}
for code, c in sorted(facts["countries"].items()):
    if not c.get("un"):
        continue
    out = {k: c[k] for k in ("cont", "capital", "pop", "area", "call", "cur", "drive", "languages", "spoken", "sockets", "volts", "volts_alt", "sos", "weekend") if k in c}
    out["capital_names"] = {lang: names[code] for lang, names in capitals.items() if code in names}
    if code in drinks:
        water, alcohol, age, spirits = drinks[code]
        out["water"], out["alcohol"], out["drinking_age"], out["spirits_age"] = water, alcohol, age, spirits
    greeting = next((facts["greetings"][l] for l in c.get("languages", []) if l in facts["greetings"]), None)
    if greeting:
        out["greeting"] = greeting
    if code in cdc:
        out["cdc"] = cdc[code]
    holidays = ASSETS / "holidays" / f"{code}.json"
    if holidays.exists():
        h = json.loads(holidays.read_text())
        out["holidays"] = {"d": [d for d in h["d"] if d >= FIRST_HOLIDAY_YEAR], "n": [n[0] for n in h["n"]]}
    countries[code] = out

data = {"checked": drinks and json.loads((ASSETS / "water_alcohol.json").read_text())["checked"],
        "language_names": facts["language_names"], "countries": countries}
dest = ROOT / "src/data/countries.json"
dest.parent.mkdir(parents=True, exist_ok=True)
dest.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")) + "\n")
print(f"{len(countries)} countries written to {dest.relative_to(ROOT)} ({dest.stat().st_size // 1024} KB)")
