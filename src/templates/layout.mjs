import { SITE, PLAY_ID, escape as e } from "../site.mjs";

export function playUrl(t, campaign) {
  const referrer = encodeURIComponent(`utm_source=flight-pass.app&utm_medium=landing&utm_campaign=${campaign}-${t.lang}`);
  return `https://play.google.com/store/apps/details?id=${PLAY_ID}&hl=${t.hl}&referrer=${referrer}`;
}

export const badge = (t, campaign, lazy = true) => `<a class="fp-badge" href="${e(playUrl(t, campaign))}">
          <img alt="${e(t.badgeAlt)}" src="${t.badge}" width="207" height="80"${lazy ? ' loading="lazy"' : ""}>
        </a>`;

export const ldJson = (graph) => JSON.stringify({ "@context": "https://schema.org", "@graph": graph }, null, 2).replace(/</g, "\\u003c");

export const breadcrumbs = (items) => ({
  "@type": "BreadcrumbList",
  itemListElement: items.map(([name, path], i) => ({ "@type": "ListItem", position: i + 1, name, item: SITE + path })),
});

export const faqPage = (lang, items) => ({
  "@type": "FAQPage",
  inLanguage: lang,
  mainEntity: items.map((q) => ({
    "@type": "Question",
    name: q.q,
    acceptedAnswer: { "@type": "Answer", text: q.a.replace(/<[^>]+>/g, "").replace(/\n/g, " ") },
  })),
});

// One header for every page: the home page's sections (linked back from other pages), then the country guides.
function nav(t, area) {
  const base = area === "home" ? "" : t.path;
  const sections = [...t.features.map((f) => [f.id, f.nav]), ["faq", t.faq.nav]]
    .map(([id, label]) => `<a href="${base}#${id}">${e(label)}</a>`).join("");
  const current = area === "countries" ? ' aria-current="page"' : "";
  return `${sections}<a class="fp-nav-page" href="${t.countriesPath}"${current}>${e(t.countries.nav)}</a>`;
}

const langLinks = (t, alternates) => alternates.map((a) =>
  `<a href="${a.path}" hreflang="${a.lang}" lang="${a.lang}"${a.lang === t.lang ? ' aria-current="page"' : ""}>${e(a.name)}</a>`).join("");

const GLOBE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 22q-2.1 0-3.9-.8t-3.2-2.1-2.1-3.2T2 12t.8-3.9 2.1-3.2 3.2-2.1T12 2t3.9.8 3.2 2.1 2.1 3.2T22 12t-.8 3.9-2.1 3.2-3.2 2.1T12 22m0-2.1q.6-.9 1.1-1.9t.8-2h-3.8q.3 1 .8 2t1.1 1.9m-2.6-.4q-.5-.8-.8-1.7t-.6-1.8H5.1q.7 1.3 1.8 2.2t2.5 1.3m5.2 0q1.4-.4 2.5-1.3t1.8-2.2h-2.9q-.2.9-.6 1.8t-.8 1.7M4.3 14h3.4q-.1-.5-.1-1v-2q0-.5.1-1H4.3q-.1.5-.2 1t-.1 1 .1 1 .2 1m5.4 0h4.6q.1-.5.1-1v-2q0-.5-.1-1H9.7q-.1.5-.1 1v2q0 .5.1 1m6.6 0h3.4q.1-.5.2-1t.1-1-.1-1-.2-1h-3.4q.1.5.1 1v2q0 .5-.1 1m-.4-6h2.9q-.7-1.3-1.8-2.2t-2.5-1.3q.5.8.8 1.7t.6 1.8m-5.7 0h3.8q-.3-1-.8-2T12 4.1q-.6.9-1.1 1.9t-.8 2m-5 0h2.9q.2-.9.6-1.8t.8-1.7q-1.4.4-2.5 1.3T5.1 8"/></svg>';

const langMenu = (t, alternates) => `<details class="fp-lang-menu">
        <summary aria-label="${e(t.foot.language)}">${GLOBE}<span>${e(t.name)}</span></summary>
        <div>${langLinks(t, alternates)}</div>
      </details>`;

// Offers the page in the browser's language when there is a version in it. Never redirects: crawlers would only see English.
function langBanner(t, alternates) {
  const base = (l) => l.slice(0, 2).toLowerCase();
  const banners = Object.fromEntries(alternates.filter((a) => a.lang !== t.lang).map((a) => [base(a.lang), { ...a.banner, path: a.path }]));
  return `<script>
  (function () {
    var banners = ${JSON.stringify(banners)};
    var links = document.querySelectorAll(".fp-langs a, .fp-lang-menu a");
    for (var i = 0; i < links.length; i++) links[i].addEventListener("click", function () {
      try { localStorage.setItem("fp-lang", this.getAttribute("hreflang")); } catch (e) {}
    });
    var menu = document.querySelector(".fp-lang-menu");
    document.addEventListener("click", function (ev) { if (menu && !menu.contains(ev.target)) menu.open = false; });
    document.addEventListener("keydown", function (ev) { if (ev.key === "Escape" && menu) menu.open = false; });
    var chosen; try { chosen = localStorage.getItem("fp-lang"); } catch (e) {}
    if (chosen) return;
    var langs = navigator.languages || [navigator.language];
    for (var j = 0; j < langs.length; j++) {
      var lang = (langs[j] || "").slice(0, 2).toLowerCase();
      if (lang === "${t.lang.slice(0, 2).toLowerCase()}") return;
      var b = banners[lang];
      if (!b) continue;
      var bar = document.createElement("div");
      bar.className = "fp-lang-banner";
      bar.lang = lang;
      bar.innerHTML = "<span></span><a></a><button type='button'>&times;</button>";
      bar.children[0].textContent = b.text;
      bar.children[1].textContent = b.action;
      bar.children[1].href = b.path;
      bar.children[2].setAttribute("aria-label", b.close);
      bar.children[1].onclick = function () { try { localStorage.setItem("fp-lang", lang); } catch (e) {} };
      bar.children[2].onclick = function () { try { localStorage.setItem("fp-lang", "${t.lang}"); } catch (e) {} bar.remove(); };
      document.body.appendChild(bar);
      return;
    }
  })();
  </script>`;
}

/**
 * page: { path, alternates: [{lang, path, name, banner, ogLocale}], title, description, ogTitle, ogDescription,
 *         graph (JSON-LD nodes), area: "home" | "countries", body, campaign }
 */
// The English preview is 1200×630; other languages use their Play feature graphic (1024×500).
const ogImage = (t) => t.lang === "en"
  ? { src: "/assets/og-image.jpg", width: 1200, height: 630 }
  : { src: `/assets/og/${t.lang.toLowerCase()}.jpg`, width: 1024, height: 500 };

export function layout(t, page) {
  const url = SITE + page.path;
  const og = ogImage(t);
  const xDefault = page.alternates.find((a) => a.lang === "en") || page.alternates[0];
  return `<!DOCTYPE html>
<html lang="${t.lang}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${e(page.title)}</title>
  <meta name="description" content="${e(page.description)}">
  <link rel="canonical" href="${url}">
${page.alternates.map((a) => `  <link rel="alternate" hreflang="${a.lang}" href="${SITE}${a.path}">`).join("\n")}
  <link rel="alternate" hreflang="x-default" href="${SITE}${xDefault.path}">
  <meta name="theme-color" content="#0B1426">
  <link rel="icon" href="/assets/icon.svg" type="image/svg+xml">
  <link rel="apple-touch-icon" href="/assets/apple-touch-icon.png">

  <meta property="og:type" content="website">
  <meta property="og:locale" content="${t.ogLocale}">
${page.alternates.filter((a) => a.lang !== t.lang).map((a) => `  <meta property="og:locale:alternate" content="${a.ogLocale}">`).join("\n")}
  <meta property="og:site_name" content="Flight Pass">
  <meta property="og:title" content="${e(page.ogTitle || page.title)}">
  <meta property="og:description" content="${e(page.ogDescription || page.description)}">
  <meta property="og:url" content="${url}">
  <meta property="og:image" content="${SITE}${og.src}">
  <meta property="og:image:type" content="image/jpeg">
  <meta property="og:image:width" content="${og.width}">
  <meta property="og:image:height" content="${og.height}">
  <meta property="og:image:alt" content="${e(t.meta.ogImageAlt)}">
  <meta name="twitter:card" content="summary_large_image">

  <link rel="preload" href="/assets/fonts/roboto-latin.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="/assets/style.css?v=${t.cssVersion}">

  <script type="application/ld+json">
${ldJson(page.graph)}
  </script>
</head>
<body>

  <div class="fp-bar">
    <div class="fp-wrap">
      <a class="fp-brand" href="${t.path}"><img src="/assets/icon.svg" alt="" width="36" height="36">Flight Pass</a>
      <nav aria-label="${e(t.navLabel)}">${nav(t, page.area)}</nav>
      ${langMenu(t, page.alternates)}
      <a class="fp-get" href="${e(playUrl(t, `${page.campaign}-bar`))}">${e(t.getApp)}</a>
    </div>
  </div>
${page.body}
  <footer class="fp-foot">
    <nav>
      <a href="${t.countriesPath}">${e(t.countries.nav)}</a>
      <a href="/privacy/">${e(t.foot.privacy)}</a>
      <a href="/terms/">${e(t.foot.terms)}</a>
      <a href="mailto:contact@flight-pass.app">${e(t.foot.contact)}</a>
    </nav>
    <div class="fp-langs" aria-label="${e(t.foot.language)}">${langLinks(t, page.alternates)}</div>
    <p>${e(t.foot.copyright)}</p>
  </footer>

  ${langBanner(t, page.alternates)}

</body>
</html>
`;
}
