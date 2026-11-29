import { escape as e } from "../site.mjs";
import { fill } from "../countries.mjs";
import { badge, breadcrumbs, faqPage, layout, playUrl } from "./layout.mjs";

const tile = (k, v, s = "", wide = false) => `
          <div class="fp-tile${wide ? " fp-tile-wide" : ""}"><div class="fp-tile-k">${e(k)}</div>${v ? `<div class="fp-tile-v">${v}</div>` : ""}${s ? `<div class="fp-tile-s">${s}</div>` : ""}</div>`;

// A personal answer lives in the app: say what it depends on, then invite there.
const invite = (t, c, depends, link) =>
  `${depends ? `${e(depends)} ` : ""}<a class="fp-invite" href="${e(playUrl(t, `country-${c.code.toLowerCase()}`))}">${e(link)} →</a>`;

export function country(t, c, locales, month, intro) {
  const s = t.countries;
  const name = c.name;
  const indexPath = `${t.path}${s.dir}/`;
  const alternates = locales.map((l) => ({ ...l, path: c.alternates[l.lang] }));

  const before = [
    tile(s.visa, e(s.visaV), invite(t, c, "", s.visaLink)),
    tile(s.health, "", [c.cdc && `<a href="${c.cdc}" rel="nofollow">${e(s.healthCdc)}</a>`, invite(t, c, "", s.healthLink)].filter(Boolean).join("")),
    tile(s.plugs, e(c.plugs), invite(t, c, s.plugsDepends, s.plugsLink)),
  ].join("");

  const there = [
    tile(s.currency, `${e(c.currencyName)} <span class="fp-tile-code">${c.currency}</span>`, invite(t, c, "", s.currencyLink)),
    tile(s.time, e(s.timeV), invite(t, c, "", s.timeLink)),
    tile(s.road, e(c.drive)),
    c.water && tile(s.water, e(c.water[0]), e(c.water[1])),
    c.mainSos && tile(s.emergency, e(c.mainSos), c.sos.map((x) => `${e(x.label)} <b>${e(x.number)}</b>`).join(" · ")),
    tile(s.language, e(c.languages), [c.spoken && e(fill(s.alsoSpoken, { list: c.spoken })), c.greeting && e(fill(s.hello, { word: c.greeting }))].filter(Boolean).join("<br>")),
    c.alcohol && tile(s.alcohol, e(c.alcohol[0]), e(c.alcohol[1])),
    c.weekend && tile(s.weekend, e(c.weekend)),
  ].filter(Boolean).join("");

  const about = [
    tile(s.capital, e(c.capital)),
    tile(s.population, e(c.population), e(fill(s.density, { n: c.density }))),
    tile(s.area, e(c.area)),
    tile(s.continent, e(c.continent)),
    tile(s.callingCode, e(c.callingCode)),
  ].join("");

  const holidays = c.holidays.length
    ? `<ul class="fp-holidays">${c.holidays.map((h) => `\n          <li><span>${e(h.date)}</span>${e(h.name)}</li>`).join("")}
        </ul>${t.lang === "en" ? "" : `\n        <p class="fp-note">${e(s.holidaysNote)}</p>`}`
    : `<p class="fp-note">${e(s.holidaysNone)}</p>`;

  const body = `
  <header class="fp-chero">
    <div class="fp-wrap">
      <nav class="fp-crumbs" aria-label="Breadcrumb"><a href="${t.path}">Flight Pass</a> › <a href="${indexPath}">${e(s.nav)}</a> › <span>${e(c.continent)}</span></nav>
      <span class="fp-eyebrow">${e(s.eyebrow)}</span>
      <h1><span class="fp-flag" aria-hidden="true">${c.flag}</span>${e(name)}</h1>
      ${intro ? `<p class="fp-intro">${e(intro)}</p>
      <p class="fp-checked">${e(fill(s.lead, { checked: month }))}</p>` : `<p>${e(fill(s.lead, { checked: month }))}</p>`}
    </div>
  </header>

  <main>
    <section class="fp-csection">
      <div class="fp-wrap">
        <h2>${e(s.before)}</h2>
        <div class="fp-tiles">${before}
        </div>
      </div>
    </section>

    <section class="fp-csection">
      <div class="fp-wrap">
        <h2>${e(s.there)}</h2>
        <div class="fp-tiles">${there}
        </div>
      </div>
    </section>

    <section class="fp-csection">
      <div class="fp-wrap">
        <h2>${e(fill(s.about, { name }))}</h2>
        <div class="fp-tiles">${about}
        </div>
      </div>
    </section>

    <section class="fp-csection">
      <div class="fp-wrap">
        <h2>${e(s.holidays)}</h2>
        ${holidays}
      </div>
    </section>

    <section class="fp-section fp-cta fp-ccta">
      <div class="fp-wrap">
        <img class="fp-icon" src="/assets/icon.svg" alt="" width="72" height="72" loading="lazy">
        <h2>${e(fill(s.ctaH2, { name }))}</h2>
        <p class="fp-lead">${e(fill(s.ctaLead, { name }))}</p>
        ${badge(t, `country-${c.code.toLowerCase()}`)}
      </div>
    </section>

    <section class="fp-section fp-alt">
      <div class="fp-wrap">
        <h2>${e(s.faqH2)}</h2>
        <div class="fp-faq">${c.faq.map((q) => `
          <details>
            <summary>${e(q.q)}</summary>
            <p>${q.a.split("\n").map(e).join("<br>")}</p>
          </details>`).join("")}
        </div>
      </div>
    </section>

    <section class="fp-section">
      <div class="fp-wrap">
        <h2>${e(fill(s.more, { continent: c.continent }))}</h2>
        <ul class="fp-country-list">${c.related.map((r) => `\n          <li><a href="${r.path}">${e(r.name)}</a></li>`).join("")}
        </ul>
        <p class="fp-more"><a href="${indexPath}">${e(s.all)} →</a></p>
      </div>
    </section>
  </main>
`;

  return layout(t, {
    path: c.path,
    alternates,
    title: fill(s.title, { name }),
    description: fill(s.description, { name }),
    graph: [
      breadcrumbs([["Flight Pass", t.path], [s.nav, indexPath], [name, c.path]]),
      faqPage(t.lang, c.faq),
    ],
    area: "countries",
    campaign: `country-${c.code.toLowerCase()}`,
    body,
  });
}

export function countries(t, views, locales, indexPaths) {
  const s = t.countries;
  const path = `${t.path}${s.dir}/`;
  const groups = Object.entries(s.continents).map(([cont, label]) => ({
    label,
    items: views.filter((v) => v.cont === cont).sort((a, b) => a.name.localeCompare(b.name, t.lang)),
  }));

  const body = `
  <header class="fp-chero">
    <div class="fp-wrap">
      <nav class="fp-crumbs" aria-label="Breadcrumb"><a href="${t.path}">Flight Pass</a> › <span>${e(s.nav)}</span></nav>
      <span class="fp-eyebrow">${e(s.indexEyebrow)}</span>
      <h1>${e(s.indexH1)}</h1>
      <p>${e(s.indexLead)}</p>
      ${badge(t, "countries", false)}
    </div>
  </header>

  <main>
    <div class="fp-wrap fp-search">
      <input type="search" id="fp-country-search" placeholder="${e(s.search)}" aria-label="${e(s.search)}" autocomplete="off" spellcheck="false" hidden>
      <p class="fp-note" id="fp-country-none" hidden>${e(s.searchNone)}</p>
    </div>${groups.map((g) => `
    <section class="fp-csection" data-group>
      <div class="fp-wrap">
        <h2>${e(g.label)} <span class="fp-count">${g.items.length}</span></h2>
        <ul class="fp-country-list">${g.items.map((v) => `\n          <li data-names="${e(`${v.name} ${v.english}`)}"><a href="${v.path}"><span aria-hidden="true">${v.flag}</span>${e(v.name)}</a></li>`).join("")}
        </ul>
      </div>
    </section>`).join("")}
  </main>
  <script>
  (function () {
    // Matches the local and English names, ignoring case and accents. Hidden until it works, so no-JS visitors see the full list.
    var input = document.getElementById("fp-country-search");
    var none = document.getElementById("fp-country-none");
    var plain = function (s) { return s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase(); };
    var items = [].slice.call(document.querySelectorAll("[data-names]")).map(function (li) { return [li, plain(li.getAttribute("data-names"))]; });
    var groups = document.querySelectorAll("[data-group]");
    input.hidden = false;
    input.addEventListener("input", function () {
      var q = plain(input.value.trim());
      items.forEach(function (x) { x[0].hidden = q && x[1].indexOf(q) < 0; });
      var any = false;
      [].forEach.call(groups, function (g) { var shown = g.querySelector("[data-names]:not([hidden])"); g.hidden = !shown; any = any || !!shown; });
      none.hidden = any;
    });
    input.addEventListener("keydown", function (ev) {
      if (ev.key !== "Enter") return;
      var first = document.querySelector("[data-names]:not([hidden]) a");
      if (first) location.href = first.href;
    });
  })();
  </script>
`;

  return layout(t, {
    path,
    alternates: locales.map((l) => ({ ...l, path: indexPaths[l.lang] })),
    title: s.indexTitle,
    description: s.indexDescription,
    graph: [breadcrumbs([["Flight Pass", t.path], [s.nav, path]])],
    area: "countries",
    campaign: "countries",
    body,
  });
}
