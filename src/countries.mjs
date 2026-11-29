import { readFileSync } from "node:fs";

const DATA = JSON.parse(readFileSync(new URL("./data/countries.json", import.meta.url), "utf8"));

// CLDR's names are written for lists and menus ("Congo - Kinshasa", "St. Lucia"): these read better in a heading.
const NAMES = {
  en: { CD: "DR Congo", CG: "Republic of the Congo", MM: "Myanmar", AG: "Antigua and Barbuda", BA: "Bosnia and Herzegovina",
    KN: "Saint Kitts and Nevis", LC: "Saint Lucia", ST: "São Tomé and Príncipe", TT: "Trinidad and Tobago",
    VC: "Saint Vincent and the Grenadines" },
  de: { CD: "Demokratische Republik Kongo", CG: "Republik Kongo" },
  fr: { CD: "République démocratique du Congo", CG: "République du Congo", MM: "Myanmar" },
  es: { MM: "Myanmar" },
  "pt-BR": { CD: "República Democrática do Congo", CG: "República do Congo", MM: "Mianmar" },
  it: { CD: "Repubblica Democratica del Congo", CG: "Repubblica del Congo", MM: "Myanmar" },
  nl: { CD: "Democratische Republiek Congo", CG: "Republiek Congo", MM: "Myanmar" },
  pl: { MM: "Mjanma" },
  tr: { CD: "Kongo Demokratik Cumhuriyeti", CG: "Kongo Cumhuriyeti", MM: "Myanmar" },
  ja: { CD: "コンゴ民主共和国", CG: "コンゴ共和国", MM: "ミャンマー" },
  hi: { CD: "कांगो लोकतांत्रिक गणराज्य", CG: "कांगो गणराज्य", MM: "म्यांमार" },
};

const SOS_ORDER = ["all", "police", "ambulance", "fire"];
const MAX_HOLIDAYS = 12;

const GERMAN_LETTERS = { ä: "ae", ö: "oe", ü: "ue", Ä: "ae", Ö: "oe", Ü: "ue" };
// Letters NFD doesn't split into a base letter and an accent.
const OTHER_LETTERS = { ß: "ss", ł: "l", Ł: "l", ı: "i", ø: "o", Ø: "o", æ: "ae", Æ: "ae", đ: "d", Đ: "d", œ: "oe", Œ: "oe" };
// Languages whose country names aren't in Latin letters get the English slug, so URLs stay readable.
const ENGLISH_SLUGS = new Set(["ja", "hi"]);

function slugify(name, lang) {
  if (lang === "de") name = name.replace(/[äöüÄÖÜ]/g, (c) => GERMAN_LETTERS[c]);
  name = name.replace(/[ßłŁıøØæÆđĐœŒ]/g, (c) => OTHER_LETTERS[c]);
  return name.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

const flag = (code) => String.fromCodePoint(...[...code].map((c) => 0x1f1a5 + c.charCodeAt(0)));

export const checked = DATA.checked;

/** Every country's names, slugs and paths in every locale, sorted by name per locale. */
export function countryIndex(locales) {
  const codes = Object.keys(DATA.countries);
  const english = new Intl.DisplayNames("en", { type: "region" });
  const byLang = {};
  for (const t of locales) {
    const regions = new Intl.DisplayNames(t.lang, { type: "region" });
    const base = `${t.path}${t.countries.dir}/`;
    byLang[t.lang] = Object.fromEntries(codes.map((code) => {
      const name = NAMES[t.lang]?.[code] || regions.of(code);
      const slug = ENGLISH_SLUGS.has(t.lang) ? slugify(NAMES.en[code] || english.of(code), "en") : slugify(name, t.lang);
      return [code, { code, name, english: NAMES.en[code] || english.of(code), slug, path: `${base}${slug}/` }];
    }));
    const slugs = Object.values(byLang[t.lang]).map((c) => c.slug);
    const dupes = slugs.filter((s, i) => slugs.indexOf(s) !== i);
    if (dupes.length) throw new Error(`Duplicate ${t.lang} country slugs: ${dupes.join(", ")}`);
  }
  return { codes, byLang };
}

const fill = (s, vars) => s.replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? `{${k}}`);

// Islamic religious holidays are left out: their dates follow the moon and are only estimated.
// National days that mention Islam (Iran's "Islamic Revolution Day") stay.
const ISLAMIC_HOLIDAY = /\b(Eid|Islamic New Year|Muharram|Ashura|Tasua|Prophet|Mawlid|Isra'|Mi'raj|Ramadan|Laylat al-Qadr|Night of Power|Arafah|Mid-Sha'ban|Mahdi|Imam (Ali|Ja'far)|Ali al-Rida|Fatima|Arbaeen|Quran|Jumu'atul-Wida|Embraced Islam|Magal of Touba|Hasan|Shaqq)\b/;

function holidays(c, lang, today) {
  if (!c.holidays) return [];
  const end = new Date(today);
  end.setFullYear(end.getFullYear() + 1);
  const from = today.toISOString().slice(0, 10);
  const to = end.toISOString().slice(0, 10);
  // "2026-03-20 2~": the holiday at index 2, its date estimated (lunar holidays); the names already say "(estimated)".
  const days = c.holidays.d.map((d) => d.split(" ")).map(([date, i]) => [date, parseInt(i, 10)])
    .filter(([date, i]) => date >= from && date < to && !ISLAMIC_HOLIDAY.test(c.holidays.n[i]));
  // Consecutive days of the same holiday (Songkran, 13 to 15 April) become one line.
  const groups = [];
  for (const [date, i] of days) {
    const last = groups.at(-1);
    const next = last && new Date(Date.parse(last.end) + 864e5).toISOString().slice(0, 10);
    if (last && last.i === i && next === date) last.end = date;
    else groups.push({ i, start: date, end: date });
  }
  const fmt = new Intl.DateTimeFormat(lang, { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  return groups.slice(0, MAX_HOLIDAYS).map((g) => ({
    date: g.start === g.end ? fmt.format(new Date(g.start)) : fmt.formatRange(new Date(g.start), new Date(g.end)),
    name: c.holidays.n[g.i],
  }));
}

/** Everything a country page shows, formatted for locale t. */
export function countryView(code, t, index, today) {
  const c = DATA.countries[code];
  const s = t.countries;
  const self = index.byLang[t.lang][code];
  const num = new Intl.NumberFormat(t.lang);
  const compact = new Intl.NumberFormat(t.lang, { notation: "compact", compactDisplay: "long", maximumFractionDigits: 1 });
  const languages = new Intl.DisplayNames(t.lang, { type: "language" });
  const langName = (l) => {
    let n;
    try { n = languages.of(l); } catch { n = l; }
    return n === l ? DATA.language_names[l] || l : n;
  };
  const list = new Intl.ListFormat(t.lang, { type: "conjunction" });
  const currency = new Intl.DisplayNames(t.lang, { type: "currency" }).of(c.cur);
  const currencyName = currency.charAt(0).toLocaleUpperCase(t.lang) + currency.slice(1);
  const name = self.name;
  const types = [...c.sockets].sort().join(", ");
  const volts = c.volts_alt ? `${c.volts}/${c.volts_alt}` : `${c.volts}`;
  const voltage = c.volts_alt ? fill(s.voltsMixed, { volts: c.volts, volts2: c.volts_alt }) : fill(s.voltsOne, { volts: c.volts });
  const plugs = `${fill(s.socketsType, { types })} · ${voltage}`;
  const sos = Object.entries(c.sos || {}).sort((a, b) => SOS_ORDER.indexOf(a[0]) - SOS_ORDER.indexOf(b[0])).map(([k, v]) => ({ label: s.sos[k], number: v }));
  const mainSos = c.sos && (c.sos.all || c.sos.police || Object.values(c.sos)[0]);

  const water = { s: [s.waterS, ""], v: [s.waterV, s.waterVDetail], u: [s.waterU, s.waterUDetail] }[c.water] || null;
  let alcohol = null;
  if (c.alcohol === "b") alcohol = [s.alcoholBanned, s.alcoholBannedDetail];
  else if (c.alcohol === "r") alcohol = [s.alcoholRestricted, s.alcoholRestrictedDetail];
  else if (c.alcohol === "l" && c.drinking_age === 0) alcohol = [s.alcoholNoAge, ""];
  else if (c.alcohol === "l" && c.drinking_age) alcohol = c.spirits_age
    ? [fill(s.alcoholFromBeer, { age: c.drinking_age }), fill(s.alcoholSpirits, { age: c.spirits_age })]
    : [fill(s.alcoholFrom, { age: c.drinking_age }), ""];

  const related = Object.entries(DATA.countries)
    .filter(([k, v]) => k !== code && v.cont === c.cont)
    .sort((a, b) => b[1].pop - a[1].pop)
    .slice(0, 12)
    .map(([k]) => index.byLang[t.lang][k]);

  const waterAnswer = water ? [water[0], water[1]].filter(Boolean).join(". ") + "." : null;
  const faq = [
    { q: fill(s.qVisa, { name }), a: fill(s.aVisa, { name }) },
    { q: fill(s.qPlugs, { name }), a: fill(s.aPlugs, { types, volts }) },
    waterAnswer && { q: fill(s.qWater, { name }), a: waterAnswer },
    { q: fill(s.qRoad, { name }), a: (c.drive === "L" ? s.roadL : s.roadR) + "." },
    sos.length && { q: fill(s.qSos, { name }), a: sos.map((x) => `${x.label}: ${x.number}`).join(" · ") + "." },
    { q: fill(s.qCurrency, { name }), a: fill(s.aCurrency, { currency: currencyName, code: c.cur }) },
  ].filter(Boolean);

  return {
    code, name, english: self.english, flag: flag(code), path: self.path, cont: c.cont,
    continent: s.continents[c.cont],
    capital: c.capital_names[t.lang] || c.capital,
    population: compact.format(c.pop),
    density: num.format(Math.round(c.pop / c.area)),
    area: fill(s.areaValue, { n: num.format(c.area) }),
    callingCode: `+${c.call}`,
    types, volts, plugs, currencyName, currency: c.cur,
    drive: c.drive === "L" ? s.roadL : s.roadR,
    water, alcohol, sos, mainSos,
    languages: list.format(c.languages.map(langName)),
    spoken: c.spoken?.length ? list.format(c.spoken.map(langName)) : null,
    greeting: c.greeting,
    weekend: c.weekend ? weekendDays(c.weekend, t.lang, s.weekendPair) : null,
    cdc: c.cdc ? `https://wwwnc.cdc.gov/travel/destinations/traveler/none/${c.cdc}` : null,
    holidays: holidays(c, t.lang, today),
    related, faq,
    alternates: Object.fromEntries(Object.entries(index.byLang).map(([lang, all]) => [lang, all[code].path])),
  };
}

// "fri-sat" -> "Friday and Saturday", in the app's wording; "sun-sun" is Sunday alone.
const WEEKDAY_DATES = { fri: "2024-01-05", sat: "2024-01-06", sun: "2024-01-07" };
function weekendDays(code, lang, pair) {
  const day = new Intl.DateTimeFormat(lang, { weekday: "long", timeZone: "UTC" });
  const name = (d) => day.format(new Date(WEEKDAY_DATES[d]));
  const [a, b] = code.split(/[-+]/);
  const text = a === b ? name(a) : fill(pair, { a: name(a), b: name(b) });
  return text.charAt(0).toLocaleUpperCase(lang) + text.slice(1);
}

export const continentOf = (code) => DATA.countries[code].cont;
export { fill };
