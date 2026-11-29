// Builds the site into dist/. `node build.mjs --serve` also rebuilds on change and serves it with live reload.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, statSync, watch, watchFile, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { dirname, extname, join } from "node:path";

const ROOT = import.meta.dirname;
const DIST = join(ROOT, "dist");
const STATIC = [".nojekyll", "CNAME", "404.html", "app-ads.txt", "robots.txt", "assets", "get", "privacy", "terms"];
const DEFAULT_LANG = "en";
const PORT = Number(process.env.PORT) || 4000;
// Lays the app's own wording (src/data/app-strings.json) over a locale: "countries.roadL", "features[passes].nav".
function withAppStrings(t, strings = {}) {
  for (const [key, value] of Object.entries(strings)) {
    const parts = key.split(".");
    let node = t;
    for (const part of parts.slice(0, -1)) {
      const item = part.match(/^(\w+)\[(\w+)\]$/);
      node = item ? node[item[1]].find((x) => x.id === item[2]) : (node[part] ??= {});
    }
    const last = parts.at(-1).match(/^(\w+)\[(\w+)\]$/);
    if (last) throw new Error(`App string key can't end in an array item: ${key}`);
    node[parts.at(-1)] = value;
  }
  return t;
}

const RELOAD = `<script>new EventSource("/__reload").onmessage = () => location.reload();</script>`;

// Builds into a temporary folder swapped in at the end, so a failed or concurrent build never leaves dist/ half-written.
async function build({ dev }) {
  const OUT = join(ROOT, `.dist-${process.pid}`);
  try {
    await buildInto(OUT, { dev });
  } catch (err) {
    rmSync(OUT, { recursive: true, force: true });
    throw err;
  }
  // Another build (the dev server's) may swap in its own dist/ between these two calls: retry.
  for (let attempt = 0; ; attempt++) {
    try {
      rmSync(DIST, { recursive: true, force: true });
      renameSync(OUT, DIST);
      return;
    } catch (err) {
      if (attempt >= 3) throw err;
    }
  }
}

async function buildInto(OUT, { dev }) {
  const { SITE } = await import("./src/site.mjs");
  const { home } = await import("./src/templates/home.mjs");
  const { country, countries } = await import("./src/templates/country.mjs");
  const { checked, countryIndex, countryView } = await import("./src/countries.mjs");

  const appStrings = JSON.parse(readFileSync(join(ROOT, "src/data/app-strings.json"), "utf8"));
  const cssVersion = createHash("sha1").update(readFileSync(join(ROOT, "assets/style.css"))).digest("hex").slice(0, 8);
  const locales = readdirSync(join(ROOT, "src/locales"))
    .filter((f) => f.endsWith(".json"))
    .map((f) => JSON.parse(readFileSync(join(ROOT, "src/locales", f), "utf8")))
    .map((t) => withAppStrings(t, appStrings[t.lang]))
    .map((t) => {
      const path = t.lang === DEFAULT_LANG ? "/" : `/${t.lang.toLowerCase()}/`;
      return { ...t, path, countriesPath: `${path}${t.countries.dir}/`, cssVersion };
    })
    .sort((a, b) => (a.lang === DEFAULT_LANG ? -1 : b.lang === DEFAULT_LANG ? 1 : a.lang.localeCompare(b.lang)));

  rmSync(OUT, { recursive: true, force: true });
  mkdirSync(OUT);
  for (const p of STATIC) {
    // A plain read and write: on macOS, cpSync's clone of a single file fires a change event on the
    // source, which the dev server's watcher took as an edit and rebuilt in a loop.
    if (statSync(join(ROOT, p)).isDirectory()) cpSync(join(ROOT, p), join(OUT, p), { recursive: true });
    else writeFileSync(join(OUT, p), readFileSync(join(ROOT, p)));
  }

  const write = (path, html) => {
    const file = join(OUT, path, "index.html");
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, dev ? html.replace("</body>", `${RELOAD}\n</body>`) : html);
  };

  const today = new Date();
  const index = countryIndex(locales);
  const indexPaths = Object.fromEntries(locales.map((l) => [l.lang, l.countriesPath]));
  const pages = [{ paths: Object.fromEntries(locales.map((l) => [l.lang, l.path])) }, { paths: indexPaths }];

  for (const t of locales) {
    write(t.path, home(t, locales));
    const month = new Intl.DateTimeFormat(t.lang, { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${checked}-01`));
    const introFile = join(ROOT, "src/content/intros", `${t.lang}.json`);
    const intros = existsSync(introFile) ? JSON.parse(readFileSync(introFile, "utf8")) : {};
    const views = index.codes.map((code) => countryView(code, t, index, today));
    for (const view of views) write(view.path, country(t, view, locales, month, intros[view.code]));
    write(t.countriesPath, countries(t, views, locales, indexPaths));
  }
  for (const code of index.codes) pages.push({ paths: Object.fromEntries(locales.map((l) => [l.lang, index.byLang[l.lang][code].path])) });

  const urls = pages.flatMap(({ paths }) => {
    const alternates = Object.entries(paths).map(([lang, p]) => `    <xhtml:link rel="alternate" hreflang="${lang}" href="${SITE}${p}"/>`)
      .concat(`    <xhtml:link rel="alternate" hreflang="x-default" href="${SITE}${paths[DEFAULT_LANG]}"/>`).join("\n");
    return Object.values(paths).map((p) => `  <url>\n    <loc>${SITE}${p}</loc>\n${alternates}\n  </url>`);
  });
  // No <lastmod>: every build would stamp today on all pages (and file dates reset on checkout), and Google
  // ignores a lastmod that is always new.
  for (const page of ["privacy", "terms"]) urls.push(`  <url>\n    <loc>${SITE}/${page}/</loc>\n  </url>`);
  writeFileSync(join(OUT, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${urls.join("\n")}
</urlset>
`);
  console.log(`Built ${urls.length} pages (${locales.map((l) => l.lang).join(", ")}) into dist/`);
}

if (!process.argv.includes("--serve")) {
  await build({ dev: process.argv.includes("--dev") });
} else {
  // Each rebuild runs in a fresh process, so edits to any imported module are picked up.
  const rebuildNow = () => execFileSync(process.execPath, [join(ROOT, "build.mjs"), "--dev"], { stdio: "inherit" });
  rebuildNow();

  const TYPES = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".svg": "image/svg+xml",
    ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".xml": "application/xml", ".txt": "text/plain" };
  const clients = new Set();

  createServer((req, res) => {
    const path = decodeURIComponent(new URL(req.url, "http://x").pathname);
    if (path === "/__reload") {
      res.writeHead(200, { "Content-Type": "text/event-stream", "Cache-Control": "no-cache" });
      clients.add(res);
      req.on("close", () => clients.delete(res));
      return;
    }
    let file = join(DIST, path);
    if (!file.startsWith(DIST)) return res.writeHead(403).end();
    if (existsSync(file) && statSync(file).isDirectory()) file = join(file, "index.html");
    const found = existsSync(file);
    res.writeHead(found ? 200 : 404, { "Content-Type": TYPES[extname(found ? file : ".html")] || "application/octet-stream" });
    res.end(readFileSync(found ? file : join(DIST, "404.html")));
  }).listen(PORT, () => console.log(`Serving http://localhost:${PORT}`));

  let timer;
  const rebuild = () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      try {
        rebuildNow();
        for (const c of clients) c.write("data: reload\n\n");
      } catch {
        // The child already printed the error; the last good build stays in dist/.
      }
    }, 150);
  };
  for (const p of ["src", "assets", "privacy", "terms"]) watch(join(ROOT, p), { recursive: true }, rebuild);
  // Watching a single file on macOS also fires when it's only read (each build reads it): compare modification times.
  watchFile(join(ROOT, "404.html"), { interval: 1000 }, (now, before) => { if (now.mtimeMs !== before.mtimeMs) rebuild(); });
}
