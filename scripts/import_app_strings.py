#!/usr/bin/env python3
"""Copies the app's own wording into src/data/app-strings.json, so the site says exactly what the app says.

The build lays these over src/locales/<lang>.json; a string the app hasn't translated keeps the site's own.

Usage: python3 scripts/import_app_strings.py [path/to/app/src/main/res]"""
import json
import pathlib
import re
import sys
import xml.etree.ElementTree as ET

ROOT = pathlib.Path(__file__).resolve().parent.parent
RES = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT.parent / "flight-manager/app/src/main/res"

FOLDERS = {"en": "values", "de": "values-de", "fr": "values-fr", "es": "values-es", "pt-BR": "values-pt-rBR",
           "it": "values-it", "nl": "values-nl", "pl": "values-pl", "tr": "values-tr", "ja": "values-ja", "hi": "values-hi"}

# Site key (dotted path into the locale file) -> (app string name, names for its %1$, %2$ arguments).
MAP = {
    "features[passes].nav": ("tab_passes", []),
    "features[world].nav": ("tab_world", []),
    "features[stats].nav": ("stats", []),
    "countries.before": ("guide_before_you_go", []),
    "countries.visa": ("entry_label_none", []),
    "countries.health": ("guide_health", []),
    "countries.plugs": ("good_to_know_sockets", []),
    "countries.socketsType": ("sockets_types", ["types"]),
    "countries.voltsOne": ("sockets_volts", ["volts"]),
    "countries.voltsMixed": ("sockets_volts_mixed", ["volts", "volts2"]),
    "countries.currency": ("guide_money", []),
    "countries.time": ("guide_time", []),
    "countries.road": ("good_to_know_road", []),
    "countries.roadL": ("good_to_know_drive_left", []),
    "countries.roadR": ("good_to_know_drive_right", []),
    "countries.water": ("guide_tap_water", []),
    "countries.waterS": ("guide_water_safe", []),
    "countries.waterV": ("guide_water_varies", []),
    "countries.waterVDetail": ("guide_water_varies_detail", []),
    "countries.waterU": ("guide_water_unsafe", []),
    "countries.waterUDetail": ("guide_water_unsafe_detail", []),
    "countries.sos.all": ("guide_emergency_all", []),
    "countries.sos.police": ("guide_police", []),
    "countries.sos.ambulance": ("guide_ambulance", []),
    "countries.sos.fire": ("guide_fire", []),
    "countries.language": ("good_to_know_language", []),
    "countries.alsoSpoken": ("good_to_know_also_spoken", ["list"]),
    "countries.alcohol": ("guide_alcohol", []),
    "countries.alcoholFrom": ("guide_alcohol_from", ["age"]),
    "countries.alcoholFromBeer": ("guide_alcohol_from_beer", ["age"]),
    "countries.alcoholSpirits": ("guide_alcohol_spirits", ["age"]),
    "countries.alcoholNoAge": ("guide_alcohol_no_age", []),
    "countries.alcoholRestricted": ("guide_alcohol_restricted", []),
    "countries.alcoholRestrictedDetail": ("guide_alcohol_restricted_detail", []),
    "countries.alcoholBanned": ("guide_alcohol_banned", []),
    "countries.alcoholBannedDetail": ("guide_alcohol_banned_detail", []),
    "countries.weekend": ("guide_weekend", []),
    "countries.weekendPair": ("guide_weekend_days", ["a", "b"]),
    "countries.population": ("guide_people", []),
    "countries.area": ("guide_area", []),
    "countries.areaValue": ("guide_area_km", ["n"]),
    "countries.densityLabel": ("guide_density", []),
    "countries.density": ("guide_density_value", ["n"]),
    "countries.callingCode": ("guide_calling_code", []),
    "countries.continents.EU": ("continent_europe", []),
    "countries.continents.AS": ("continent_asia", []),
    "countries.continents.AF": ("continent_africa", []),
    "countries.continents.NA": ("continent_north_america", []),
    "countries.continents.SA": ("continent_south_america", []),
    "countries.continents.OC": ("continent_oceania", []),
}


def read(folder):
    strings = {}
    for f in sorted((RES / folder).glob("strings*.xml")):
        for el in ET.parse(f).getroot().iter("string"):
            strings[el.get("name")] = "".join(el.itertext())
    return strings


def convert(text, args):
    # Android escapes and positional arguments -> the site's {named} placeholders.
    text = text.replace("\\'", "'").replace('\\"', '"').replace("\\n", "\n")
    text = re.sub(r"%(\d)\$[sd]", lambda m: "{%s}" % args[int(m.group(1)) - 1], text)
    return re.sub(r"%[sd]", lambda m: "{%s}" % args[0], text)


out = {}
for lang, folder in FOLDERS.items():
    strings = read(folder)
    out[lang] = {key: convert(strings[name], args) for key, (name, args) in MAP.items() if name in strings}
    missing = [name for name, _ in MAP.values() if name not in strings]
    print(f"{lang}: {len(out[lang])} strings" + (f", not translated in the app: {', '.join(missing)}" if missing else ""))

dest = ROOT / "src/data/app-strings.json"
dest.write_text(json.dumps(out, ensure_ascii=False, indent=2) + "\n")
