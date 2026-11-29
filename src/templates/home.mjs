import { SITE, PLAY_ID, escape as e } from "../site.mjs";
import { badge, faqPage, layout } from "./layout.mjs";

const LOCK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 22q-.8 0-1.4-.6T4 20V10q0-.8.6-1.4T6 8h1V6q0-2.1 1.5-3.5T12 1t3.5 1.5T17 6v2h1q.8 0 1.4.6T20 10v10q0 .8-.6 1.4T18 22zm6-5q.8 0 1.4-.6T14 15t-.6-1.4T12 13t-1.4.6T10 15t.6 1.4 1.4.6M9 8h6V6q0-1.3-.9-2.1T12 3t-2.1.9T9 6z"/></svg>';

const shot = (t, name) => `/assets/screens/${t.screens}/${name}.webp`;

function feature(t, f) {
  const float = f.float ? `\n          <img class="fp-float" src="${shot(t, f.float)}" width="502" loading="lazy" alt="${e(f.floatAlt)}">` : "";
  const more = f.id === "guides" ? `\n          <p class="fp-more"><a class="fp-button" href="${t.countriesPath}">${e(t.countries.browse)} →</a></p>` : "";
  return `
    <section class="fp-feature" id="${f.id}">
      <div class="fp-wrap">
        <div class="fp-feature-text">
          <span class="fp-tag">${e(f.tag)}</span>
          <h2>${e(f.h2)}</h2>
          <p>${f.text}</p>
          <ul class="fp-points">${f.points.map((p) => `\n            <li>${e(p)}</li>`).join("")}
          </ul>${more}
        </div>
        <div class="fp-feature-media">
          <div class="fp-phone"><img src="${shot(t, f.shot)}" width="540" height="1080" loading="lazy" alt="${e(f.alt)}"></div>${float}
        </div>
      </div>
    </section>`;
}

export function home(t, locales) {
  const graph = [
    {
      "@type": "MobileApplication",
      "@id": `${SITE}/#app`,
      name: "Flight Pass",
      alternateName: t.meta.appAlternateName,
      description: t.meta.description,
      url: SITE + t.path,
      inLanguage: t.lang,
      operatingSystem: "Android",
      applicationCategory: "TravelApplication",
      installUrl: `https://play.google.com/store/apps/details?id=${PLAY_ID}`,
      image: `${SITE}/assets/icon-512.png`,
      screenshot: t.features.map((f) => SITE + shot(t, f.shot)),
      offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
      publisher: { "@id": `${SITE}/#org` },
    },
    {
      "@type": "Organization",
      "@id": `${SITE}/#org`,
      name: "Studio Bridoux AB",
      url: `${SITE}/`,
      logo: `${SITE}/assets/icon-512.png`,
      email: "contact@flight-pass.app",
    },
    { "@type": "WebSite", "@id": `${SITE}/#website`, name: "Flight Pass", url: `${SITE}/`, inLanguage: t.lang, publisher: { "@id": `${SITE}/#org` } },
    faqPage(t.lang, t.faq.items),
  ];

  const body = `
  <header class="fp-hero">
    <div class="fp-wrap">
      <div class="fp-hero-text">
        <span class="fp-eyebrow">${e(t.hero.eyebrow)}</span>
        <h1>${t.hero.h1.split("\n").map(e).join("<br>")}<span class="fp-accent">${e(t.hero.accent)}</span></h1>
        <p>${e(t.hero.text)}</p>
        ${badge(t, "hero", false)}
        <ul class="fp-chips">${t.hero.chips.map((c) => `<li>${e(c)}</li>`).join("")}</ul>
      </div>
      <div class="fp-hero-phones">
        <div class="fp-phone"><img src="${shot(t, "home")}" width="540" height="1080" fetchpriority="high" alt="${e(t.hero.altHome)}"></div>
        <div class="fp-phone"><img src="${shot(t, "world")}" width="540" height="1080" alt="${e(t.hero.altWorld)}"></div>
      </div>
    </div>
  </header>

  <main>
    <div class="fp-features">${t.features.map((f) => feature(t, f)).join("\n")}
    </div>

    <section class="fp-section">
      <div class="fp-wrap">
        <h2>${e(t.steps.h2)}</h2>
        <p class="fp-lead">${e(t.steps.lead)}</p>
        <ol class="fp-steps">${t.steps.items.map((s) => `
          <li>
            <h3>${e(s.h3)}</h3>
            <p>${e(s.p)}</p>
          </li>`).join("")}
        </ol>
      </div>
    </section>

    <section class="fp-section fp-alt" id="faq">
      <div class="fp-wrap">
        <h2>${e(t.faq.h2)}</h2>
        <div class="fp-faq">${t.faq.items.map((q) => `
          <details>
            <summary>${e(q.q)}</summary>
            <p>${q.a}</p>
          </details>`).join("")}
        </div>
      </div>
    </section>

    <section class="fp-section">
      <div class="fp-wrap">
        <div class="fp-private">
          ${LOCK}
          <div>
            <h2>${e(t.private.h2)}</h2>
            <p>${t.private.text}</p>
          </div>
        </div>
      </div>
    </section>

    <section class="fp-section fp-cta">
      <div class="fp-wrap">
        <img class="fp-icon" src="/assets/icon.svg" alt="" width="72" height="72" loading="lazy">
        <h2>${e(t.cta.h2)}</h2>
        <p class="fp-lead">${e(t.cta.lead)}</p>
        ${badge(t, "footer")}
      </div>
    </section>
  </main>
`;

  return layout(t, {
    path: t.path,
    alternates: locales.map((l) => ({ ...l, path: l.path })),
    title: t.meta.title,
    description: t.meta.description,
    ogTitle: t.meta.ogTitle,
    ogDescription: t.meta.ogDescription,
    graph,
    area: "home",
    campaign: "home",
    body,
  });
}
