#!/usr/bin/env python3
"""Turns the app's raw fastlane screenshots (flight-manager/fastlane/screenshots/raw/<locale>/)
into the WebP files the site uses, in assets/screens/<lang>/.

Usage: python3 scripts/import_screens.py [path/to/fastlane/screenshots/raw]
Re-run it whenever the screenshots are retaken."""
import pathlib
import sys

from PIL import Image, ImageDraw, ImageFilter

ROOT = pathlib.Path(__file__).resolve().parent.parent
RAW = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT.parent / "flight-manager/fastlane/screenshots/raw"
# Site language -> fastlane locale.
LOCALES = {"en": "en-US", "de": "de-DE", "fr": "fr-FR", "es": "es-ES", "pt-br": "pt-BR", "it": "it-IT",
           "nl": "nl-NL", "pl": "pl-PL", "tr": "tr-TR", "ja": "ja-JP", "hi": "hi-IN"}
# Site name -> fastlane screenshot name (files are <name>_<timestamp>.png; the newest wins).
NAMES = {"pass": "01_pass_detail", "delayed": "02_pass_delayed", "launcher": "03_notification_home",
         "notif_imminent": "03_notif_imminent_card", "notif_airborne": "03_notif_airborne_card",
         "notif_belt": "03_notif_belt_card", "notif_welcome": "03_notif_welcome_card",
         "world": "04_world", "home": "05_home", "stats": "06_stats", "guide": "08_guide"}
OUT = ROOT / "assets/screens"
# The Play feature graphic of each language doubles as its link preview; English keeps assets/og-image.jpg.
METADATA = RAW.parent.parent / "metadata" / "android"
OG = ROOT / "assets/og"
WIDTH = 540
SCREENS = ["home", "pass", "delayed", "world", "guide", "stats"]
CARD_RADIUS = 62


def rounded(card):
    # The captures include the notification shade's colour in their corners.
    mask = Image.new("L", card.size, 0)
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, card.width - 1, card.height - 1], CARD_RADIUS, fill=255)
    out = card.copy()
    out.putalpha(mask)
    return out


def shot(src, name):
    found = sorted(src.glob(f"{NAMES[name]}_[0-9]*.png"))
    if not found:
        raise SystemExit(f"{src}: no {NAMES[name]} screenshot")
    return Image.open(found[-1])


def notifications(src):
    base = shot(src, "launcher").convert("RGBA")
    w, h = base.size
    # Darken the wallpaper the way the notification shade does, so the cards read as the subject.
    scrim = Image.new("RGBA", base.size)
    d = ImageDraw.Draw(scrim)
    for y in range(h):
        d.line([(0, y), (w, y)], fill=(8, 10, 20, int(150 * min(1, 0.55 + y / h))))
    img = Image.alpha_composite(base, scrim)
    y = 340
    for name in ("notif_imminent", "notif_airborne", "notif_belt"):
        card = rounded(shot(src, name).convert("RGBA"))
        x = (w - card.width) // 2
        shadow = Image.new("RGBA", (card.width + 80, card.height + 80))
        ImageDraw.Draw(shadow).rounded_rectangle([40, 52, 40 + card.width, 52 + card.height], CARD_RADIUS, fill=(0, 0, 0, 120))
        img.alpha_composite(shadow.filter(ImageFilter.GaussianBlur(22)), (x - 40, y - 40))
        img.alpha_composite(card, (x, y))
        y += card.height + 28
    return img


def save(img, path, width=WIDTH):
    img = img.resize((width, round(img.height * width / img.width)), Image.LANCZOS)
    img.save(path, "WEBP", quality=82, method=6)


for lang, locale in LOCALES.items():
    src = RAW / locale / "images" / "phoneScreenshots"
    out = OUT / lang
    out.mkdir(parents=True, exist_ok=True)
    for name in SCREENS:
        save(shot(src, name).convert("RGB"), out / f"{name}.webp")
    save(notifications(src).convert("RGB"), out / "notifications.webp")
    save(rounded(shot(src, "notif_welcome").convert("RGBA")), out / "welcome.webp", width=502)
    if lang != "en":
        OG.mkdir(exist_ok=True)
        Image.open(METADATA / locale / "images" / "featureGraphic.png").convert("RGB").save(OG / f"{lang}.jpg", quality=85, optimize=True)
    print(f"{lang}: {len(SCREENS) + 2} images from {locale}")
