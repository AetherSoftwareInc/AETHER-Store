/* Aether Website – einfaches Menü, Sprache, Pixel-Symbole, Katalog-Daten */
"use strict";
(() => {
const ORG = "AetherSoftwareInc", STORE = `https://github.com/${ORG}/AETHER-Store`;
const RAW = `https://raw.githubusercontent.com/${ORG}/AETHER-Store/main/`;
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const page = document.body.dataset.page || "home";
const ls = { get: (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* */ } } };
let lang = ls.get("ae-lang") || ((navigator.language || "de").toLowerCase().startsWith("de") ? "de" : "en");
if (!I18N[lang]) lang = "de";
let CAT = null, appTitle = "";

const t = (k, v) => { let s = (I18N[lang][k] ?? I18N.de[k] ?? k); if (v) for (const x in v) s = s.replace(`{${x}}`, v[x]); return s; };
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const fmt = (n) => Number(n || 0).toLocaleString(lang === "de" ? "de-DE" : "en-US");
const ago = (ts) => { const s = (Date.now() - new Date(ts).getTime()) / 1000; if (!(s >= 0)) return ""; if (s < 120) return t("ago.now"); if (s < 3600) return t("ago.min", { n: Math.floor(s / 60) }); if (s < 86400) return t("ago.h", { n: Math.floor(s / 3600) }); if (s < 86400 * 60) return t("ago.d", { n: Math.floor(s / 86400) }); return t("ago.mo", { n: Math.floor(s / 2592000) }); };
const dateStr = (ts) => new Date(ts).toLocaleDateString(lang === "de" ? "de-DE" : "en-GB", { day: "numeric", month: "short", year: "numeric" });
const fixUrl = (u) => String(u || "").replace("/pralle7747-max/", `/${ORG}/`);

/* ---------- Pixel-Symbole (8×8, selbst gezeichnet) ---------- */
const PIX = {
  apps: ["###.###.", "###.###.", "###.###.", "........", "###.###.", "###.###.", "###.###.", "........"],
  smile: ["..####..", ".#....#.", "#.#..#.#", "#......#", "#.#..#.#", "#..##..#", ".#....#.", "..####.."],
  bolt: [".....##.", "....##..", "...##...", "..#####.", "....##..", "...##...", "..##....", ".##....."],
  shield: [".######.", "########", "########", "########", "########", ".######.", "..####..", "...##..."],
  star: ["...##...", "...##...", "########", ".######.", "..####..", ".######.", ".##..##.", ".#....#."],
  dpad: ["...##...", "...##...", "...##...", "########", "########", "...##...", "...##...", "...##..."],
  clip: ["..####..", ".######.", "########", "########", "########", "########", ".######.", "..####.."],
  monitor: ["########", "#......#", "#......#", "#......#", "########", "...##...", "..####..", "..####.."],
  car: ["........", "..####..", ".#.##.#.", "########", "########", "##....##", ".#....#.", "........"],
  tower: ["...##...", "..#..#..", ".#.##.#.", "...##...", "..####..", "..#..#..", ".#....#.", "########"],
  box: ["########", "#......#", "#.####.#", "#.####.#", "#.####.#", "#.####.#", "#......#", "########"],
  house: ["...##...", "..####..", ".######.", "########", ".#....#.", ".#.##.#.", ".#.##.#.", ".######."],
  globe: ["..####..", ".#.##.#.", "#..##..#", "########", "#..##..#", "#..##..#", ".#.##.#.", "..####.."],
  mic: ["...##...", "..####..", "..####..", "..####..", ".#.##.#.", "..#..#..", "...##...", "..####.."],
  bell: ["...##...", "..####..", "..####..", ".######.", ".######.", "########", "........", "...##..."],
  book: [".######.", "#.#....#", "#.#.##.#", "#.#....#", "#.#.##.#", "#.#....#", "#.######", ".#######"],
  apple: ["....##..", "...##...", ".######.", "########", "########", "########", ".######.", "..#..#.."],
  plus: ["...##...", "...##...", "...##...", "########", "########", "...##...", "...##...", "...##..."],
  check: ["........", "......##", ".....##.", "##..##..", ".####...", "..##....", "........", "........"],
};
function pix(name) {
  const rows = PIX[name] || PIX.box; let r = "";
  rows.forEach((row, y) => { for (const m of row.matchAll(/#+/g)) r += `<rect x="${m.index}" y="${y}" width="${m[0].length}" height="1"/>`; });
  return `<svg viewBox="0 0 8 8" shape-rendering="crispEdges" fill="currentColor" aria-hidden="true">${r}</svg>`;
}
const fillPix = (root = document) => $$("[data-pix]", root).forEach((e) => { if (!e.firstChild) e.innerHTML = pix(e.dataset.pix); });
const PALETTE = ["#8a3cff", "#3b8cff", "#22b86f", "#ff6a3d", "#e0489a", "#d9a41a"];
const hash = (x) => [...String(x)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
const colorOf = (id) => PALETTE[hash(id) % PALETTE.length];
const PIX_FOR = { "aether-replay": "clip", "aether-rig": "monitor", "aether-focus": "car", "aether-last-signal": "tower", "aether-lastsignal": "tower", "vault-password-manager": "shield", "aether-os": "monitor" };

/* Markdown (klein, sicher: erst escapen) */
function md(src) {
  const lines = esc(src || "").split(/\r?\n/); let out = "", list = false;
  const inl = (s) => s.replace(/`([^`]+)`/g, "<code>$1</code>").replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>").replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');
  for (const raw of lines) {
    const l = raw.trim(); let m;
    if ((m = l.match(/^[-*]\s+(.*)/))) { if (!list) { out += "<ul>"; list = true; } out += `<li>${inl(m[1])}</li>`; continue; }
    if (list) { out += "</ul>"; list = false; }
    if ((m = l.match(/^#{1,4}\s+(.*)/))) out += `<h4>${inl(m[1])}</h4>`; else if (l) out += `<p>${inl(l)}</p>`;
  }
  return out + (list ? "</ul>" : "");
}

/* ---------- Kopf & Fuß: einfaches, flaches Menü ---------- */
const NAV = [["nav.apps", "apps.html", ["apps", "app"]], ["nav.launcher", "launcher.html", ["launcher"]], ["nav.party", "party.html", ["party"]], ["nav.news", "news.html", ["news"]], ["nav.images", "bilder.html", ["bilder"]], ["nav.roadmap", "roadmap.html", ["roadmap"]], ["nav.status", "status.html", ["status"]], ["nav.about", "about.html", ["about"]]];
function buildChrome() {
  $("#chrome-top").innerHTML = `<a class="skip" href="#main" data-i18n="skip"></a>
  <a class="newsbar" id="newsbar" href="news.html" hidden><b></b><span></span></a>
  <header class="hdr" id="hdr"><div class="wrap">
    <a class="brand" href="index.html" aria-label="Aether Software"><img src="img/mark.png" alt=""><span>Aether Software</span></a>
    <nav class="nav" id="nav" aria-label="Menu">${NAV.map(([k, h, on]) => `<a href="${h}" class="${on.includes(page) ? "on" : ""}" data-i18n="${k}"></a>`).join("")}</nav>
    <div class="tools">
      <a class="chipbtn konto-link" href="konto.html" aria-label="Konto"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 5-6 8-6s6.500 2 8 6"/></svg></a>
      <button class="chipbtn" id="lang" type="button" title="Language" aria-label="Language">DE / EN</button>
      <a class="btn primary sm" href="launcher.html#download" data-i18n="cta.download"></a>
      <button class="burger" id="burger" type="button" aria-label="Menu" aria-expanded="false"><span></span></button>
    </div></div></header>`;
  $("#chrome-bottom").innerHTML = `<footer class="ftr"><div class="wrap"><div class="cols">
    <div><a class="brand" href="index.html"><img src="img/mark.png" alt=""><span>Aether Software</span></a><p data-i18n="ftr.about"></p></div>
    <div><h4 data-i18n="ftr.explore"></h4><a href="apps.html" data-i18n="nav.apps"></a><a href="party.html" data-i18n="nav.party"></a><a href="news.html" data-i18n="nav.news"></a><a href="bilder.html" data-i18n="nav.images"></a><a href="roadmap.html" data-i18n="nav.roadmap"></a><a href="status.html" data-i18n="nav.status"></a><a href="about.html" data-i18n="nav.about"></a></div>
    <div><h4 data-i18n="ftr.launcher"></h4><a href="launcher.html#download" data-i18n="nav.download"></a><a href="launcher.html#help" data-i18n="nav.help"></a><a href="${STORE}/releases" target="_blank" rel="noopener">GitHub</a></div>
    <div><h4 data-i18n="ftr.legal"></h4><a href="legal.html#impressum" data-i18n="ftr.impressum"></a><a href="legal.html#datenschutz" data-i18n="ftr.privacy"></a><a href="legal.html#sicherheit" data-i18n="ftr.security"></a><a href="mailto:aethersoftwareinc@gmail.com">aethersoftwareinc@gmail.com</a></div>
  </div><div class="copy"><span data-i18n="ftr.copy"></span><span id="ftr-ver"></span></div></div></footer><div class="lightbox" id="lb"><img alt=""></div>`;
  const hdr = $("#hdr");
  $("#burger").addEventListener("click", () => { const o = hdr.classList.toggle("open"); $("#burger").setAttribute("aria-expanded", String(o)); document.body.style.overflow = o ? "hidden" : ""; });
  $("#lang").addEventListener("click", () => { lang = lang === "de" ? "en" : "de"; ls.set("ae-lang", lang); renderPage(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") { hdr.classList.remove("open"); document.body.style.overflow = ""; $("#lb").classList.remove("open"); } });
  $$("a", $("#nav")).forEach((a) => a.addEventListener("click", () => { hdr.classList.remove("open"); document.body.style.overflow = ""; }));
  $("#lb").addEventListener("click", () => $("#lb").classList.remove("open"));
}

/* ---------- Banner mit dem Neuesten ----------
   Text steht in banner.json. Erscheint eine neuere Launcher-Version, zeigt das Banner von selbst diese an. */
let BANNER = null;
const verNum = (v) => String(v || "").replace(/^v/i, "").split(".").slice(0, 3).reduce((n, x) => n * 1000 + (parseInt(x, 10) || 0), 0);
function drawBanner() {
  const bar = $("#newsbar");
  if (!bar || !BANNER) return;
  const latest = CAT && CAT.store_latest ? CAT.store_latest.tag_name : "";
  const newer = latest && verNum(latest) > verNum(BANNER.version);
  const soon = latest && verNum(latest) < verNum(BANNER.version);
  const short = String(BANNER.version).replace(/^v/i, "");
  $("b", bar).textContent = newer ? t("banner.new") : (BANNER.label && BANNER.label[lang]) || t(soon ? "banner.soon" : "banner.in", { v: short });
  $("span", bar).textContent = newer ? t("banner.out", { v: latest.replace(/^v/i, "") }) : BANNER[lang] || BANNER.de;
  bar.href = newer ? "news.html" : soon ? "roadmap.html" : BANNER.link || "news.html";
  bar.hidden = false;
}

/* ---------- Ankündigung Jahresrückblick: derselbe Timer wie im Launcher ---------- */
let wrOut = null;
function wrTick() {
  const box = $("#wr-timer"); if (!box) return;
  const now = new Date(), out = now.getMonth() === 0 || (now.getMonth() === 11 && now.getDate() === 31);
  if (out !== wrOut) {
    const first = wrOut === null; wrOut = out;
    $("#wr-kicker").dataset.i18n = out ? "wr.kicker.out" : "wr.kicker";
    $("#wr-p").dataset.i18n = out ? "wr.p.out" : "wr.p";
    $("#wr-year").textContent = now.getMonth() === 0 ? now.getFullYear() - 1 : now.getFullYear();
    box.hidden = out;
    if (!first) applyLang();
  }
  if (out) return;
  const s = Math.max(0, Math.floor((new Date(now.getFullYear(), 11, 31) - now) / 1000)), two = (n) => String(n).padStart(2, "0");
  const text = { d: String(Math.floor(s / 86400)), h: two(Math.floor(s / 3600) % 24), m: two(Math.floor(s / 60) % 60), s: two(s % 60) };
  for (const key of Object.keys(text)) {
    const part = $(`[data-part="${key}"]`, box);
    if (!part || part.textContent === text[key]) continue;
    part.textContent = text[key];
    part.classList.remove("tick"); void part.offsetWidth; part.classList.add("tick");
  }
}

/* ---------- Sprache ---------- */
function applyLang() {
  wrTick();
  document.documentElement.lang = lang;
  $$("[data-i18n]").forEach((e) => { e.textContent = t(e.dataset.i18n); });
  $$("[data-i18n-html]").forEach((e) => { e.innerHTML = t(e.dataset.i18nHtml); });
  $$("[data-i18n-ph]").forEach((e) => { e.placeholder = t(e.dataset.i18nPh); });
  const key = document.body.dataset.title;
  document.title = appTitle ? `${appTitle} – Aether` : key ? `${t(key)} – Aether` : t("site.title");
  const sl = CAT && CAT.store_latest;
  const v = $("#ftr-ver"); if (v && sl) v.textContent = "Aether Launcher " + sl.tag_name;
  const m = $("#hero-meta"); if (m) m.textContent = (sl ? sl.tag_name + " · " : "") + t("home.meta");
  drawBanner();
  fillPix();
}

/* ---------- Katalog ---------- */
async function loadCatalog() {
  for (const u of [RAW + "catalog.json", "catalog.json"]) {
    try { const r = await fetch(u, { cache: "no-cache" }); if (r.ok) return await r.json(); } catch (e) { /* nächster Versuch */ }
  }
  return null;
}
const apps = () => (CAT && CAT.apps || []).filter((a) => !a.beta_only);
const isGame = (a) => a.tab === "spiele" || (a.topics || []).some((x) => /game|spiel/i.test(x));
const hasWin = (a) => !!a.download_url;
const hasMac = (a) => !!(a.mac_assets && Object.keys(a.mac_assets).length);
const shortDesc = (s) => String(s || "").split(/(?<=[.!?])\s/)[0].slice(0, 170);
const pixOf = (a) => PIX_FOR[a.id] || (isGame(a) ? "dpad" : "box");
const tileOf = (a) => `<div class="tile" style="--c:${colorOf(a.id)}"><span class="px" data-pix="${pixOf(a)}"></span></div>`;
const tagsOf = (a) => `<div class="tags">${hasWin(a) ? '<span class="tag win">Windows</span>' : ""}${hasMac(a) ? '<span class="tag mac">Mac</span>' : ""}${isGame(a) ? `<span class="tag">${t("f.games")}</span>` : ""}${a.prerelease ? '<span class="tag soon">Beta</span>' : ""}</div>`;
const appCard = (a) => `<a class="card app" href="app.html?id=${encodeURIComponent(a.id)}"><div class="top">${tileOf(a)}<div><h3>${esc(a.name)}</h3><span class="ver">v${esc(a.version)}</span></div></div><p class="desc">${esc(shortDesc(a.beschreibung))}</p>${tagsOf(a)}</a>`;
const soonCard = (s) => `<div class="card app"><div class="top"><div class="tile" style="--c:${colorOf(s.id)}"><span class="px" data-pix="${PIX_FOR[s.id] || "tower"}"></span></div><div><h3>${esc(s.name)}</h3><span class="ver">${esc(s.eta || "")}</span></div></div><p class="desc">${esc(shortDesc(s.beschreibung))}</p><div class="tags"><span class="tag soon">${t("nav.soon")}</span></div></div>`;

function newsItems() {
  const out = [];
  if (!CAT) return out;
  for (const r of CAT.repos || []) for (const rel of r.releases || []) {
    if (rel.draft) continue;
    const app = (CAT.apps || []).find((a) => a.repo === r.full_name);
    out.push({ app: app ? app.name : r.name, title: rel.name || rel.tag_name, body: rel.body, ts: rel.published_at || rel.created_at, url: rel.html_url });
  }
  const sl = CAT.store_latest; if (sl) out.push({ app: "Launcher", title: sl.name || sl.tag_name, body: sl.body, ts: sl.published_at, url: sl.html_url || `${STORE}/releases`, launcher: true });
  for (const n of CAT.news || []) out.push({ app: "Aether", title: n.title, body: n.body, ts: n.ts });
  return out.filter((x) => x.ts).sort((a, b) => new Date(b.ts) - new Date(a.ts));
}
const post = (n) => `<article class="post"><header><span class="tag ${n.launcher ? "new" : ""}">${esc(n.app)}</span><b>${esc(n.title)}</b><time datetime="${esc(new Date(n.ts).toISOString())}">${dateStr(n.ts)} · ${ago(n.ts)}</time></header>${n.body ? `<div class="md">${md(String(n.body).split("\n").slice(0, 6).join("\n"))}</div>` : ""}${n.url ? `<a href="${esc(n.url)}" target="_blank" rel="noopener" class="muted">GitHub</a>` : ""}</article>`;

/* ---------- Seiten ---------- */
const R = {
  apps() {
    const q = new URLSearchParams(location.search); let filter = q.get("f") || "all", term = "";
    const render = () => {
      const f = { all: () => true, win: hasWin, mac: hasMac, games: isGame }[filter] || (() => true);
      const rows = apps().filter(f).filter((a) => !term || (a.name + " " + a.beschreibung).toLowerCase().includes(term));
      $("#grid").innerHTML = rows.length ? rows.map(appCard).join("") : `<p class="muted">${CAT ? t("apps.empty") : t("err.load")}</p>`;
      $$("#chips .chip").forEach((c) => c.classList.toggle("on", c.dataset.f === filter));
      fillPix();
    };
    $("#chips").innerHTML = ["all", "win", "mac", "games"].map((k) => `<button class="chip" type="button" data-f="${k}">${t("f." + k)}</button>`).join("");
    $$("#chips .chip").forEach((c) => c.addEventListener("click", () => { filter = c.dataset.f; render(); }));
    $("#q").oninput = (e) => { term = e.target.value.trim().toLowerCase(); render(); };
    render();
    const soon = (CAT && CAT.coming_soon) || []; $("#soon-list").innerHTML = soon.map(soonCard).join(""); $("#soon").hidden = !soon.length;
  },
  app() {
    const id = new URLSearchParams(location.search).get("id"), a = apps().find((x) => x.id === id), box = $("#detail");
    if (!a) { box.innerHTML = `<p class="muted">${CAT ? t("app.notfound") : t("err.load")}</p>`; appTitle = "Aether"; return; }
    appTitle = a.name;
    const btns = [hasWin(a) ? `<a class="btn primary big" href="${esc(a.download_url)}">${t("app.win")}</a>` : "", ...Object.entries(a.mac_assets || {}).map(([k, v]) => `<a class="btn big" href="${esc(v.url)}">${t(k === "arm64" ? "app.macarm" : k === "universal" ? "app.macall" : "app.macintel")}</a>`)].join("");
    const shots = (a.shots || []).filter((s) => s.download_url).map((s) => `<img src="${esc(fixUrl(s.download_url))}" alt="${esc(a.name)}" loading="lazy" data-lb>`).join("");
    const web = a.id === "aether-lastsignal" ? `<a class="btn primary big" href="https://aethersoftwareinc.github.io/AETHER-LastSignal-Web/">${t("ls.play")}</a>` : "";
    box.innerHTML = `<div class="detail"><div>
      <div class="row" style="align-items:center;margin-bottom:18px">${tileOf(a)}<div><h1 style="font-size:clamp(1.8rem,4vw,2.6rem);margin:0 0 6px">${esc(a.name)}</h1>${tagsOf(a)}</div></div>
      <p class="muted" style="font-size:1.1rem">${esc(a.beschreibung)}</p>
      ${shots ? `<div class="shots" style="margin-top:22px">${shots}</div>` : ""}
      ${a.changelog ? `<h3 style="margin-top:26px">${t("app.changes")}</h3><div class="card md">${md(a.changelog)}</div>` : ""}
    </div><aside class="side"><div class="card"><div class="row" style="flex-direction:column">${web}${btns}</div>
      <dl class="kv" style="margin-top:16px"><dt>${t("app.version")}</dt><dd>${esc(a.version)}</dd><dt>${t("app.size")}</dt><dd>${a.groesse_mb ? esc(a.groesse_mb) + " MB" : "–"}</dd><dt>${t("app.updated")}</dt><dd>${a.published_at ? dateStr(a.published_at) : "–"}</dd></dl></div></aside></div>`;
    $$("[data-lb]", box).forEach((im) => im.addEventListener("click", () => { $("#lb img").src = im.src; $("#lb").classList.add("open"); }));
    fillPix(box);
  },
  launcher() {
    const v = CAT && CAT.store_latest ? CAT.store_latest.tag_name : ""; const vi = $("#dl-version"); if (vi) vi.textContent = v ? `${t("dl.version")}: ${v}` : "";
    $$("[data-tab]").forEach((b) => (b.onclick = () => { $$("[data-tab]").forEach((x) => x.classList.toggle("on", x === b)); $$(".pane").forEach((p) => (p.hidden = p.id !== "pane-" + b.dataset.tab)); }));
  },
  news() {
    const all = newsItems(); let f = "all"; const sources = ["all", ...new Set(all.map((n) => n.app))];
    const render = () => {
      $("#chips").innerHTML = sources.map((s) => `<button class="chip ${s === f ? "on" : ""}" type="button" data-f="${esc(s)}">${s === "all" ? t("news.all") : esc(s)}</button>`).join("");
      $$("#chips .chip").forEach((c) => c.addEventListener("click", () => { f = c.dataset.f; render(); }));
      const rows = all.filter((n) => f === "all" || n.app === f);
      $("#feed").innerHTML = rows.length ? rows.slice(0, 40).map(post).join("") : `<p class="muted">${CAT ? t("news.empty") : t("err.load")}</p>`;
    };
    render();
  },
  async bilder() {
    const grid = $("#imggrid"), chips = $("#chips");
    if (!R._imgs) {
      const API = `https://api.github.com/repos/${ORG}/AETHER-Store/contents/`, ext = /\.(png|jpe?g|webp|gif|svg|avif)$/i;
      const list = async (path) => { const r = await fetch(API + path + "?ref=main"); if (!r.ok) throw new Error(r.status); return r.json(); };
      R._imgs = (async () => {
        const items = [];
        for (const e of await list("bilder")) {
          if (e.type === "file" && ext.test(e.name)) items.push({ cat: "other", name: e.name, size: e.size, url: e.download_url });
          else if (e.type === "dir") for (const f of await list(e.path)) if (f.type === "file" && ext.test(f.name)) items.push({ cat: e.name.toLowerCase(), name: f.name, size: f.size, url: f.download_url });
        }
        return items;
      })().catch(() => null);
    }
    const items = await R._imgs; let cat = "all";
    const catName = (c) => (t("img.cat." + c) !== "img.cat." + c ? t("img.cat." + c) : c.replace(/[-_]+/g, " "));
    const kb = (n) => (n > 1048576 ? (n / 1048576).toFixed(1) + " MB" : Math.max(1, Math.round(n / 1024)) + " KB");
    const render = () => {
      if (!items) { grid.innerHTML = `<p class="muted">${t("img.err")}</p>`; chips.innerHTML = ""; return; }
      const cats = ["all", ...new Set(items.map((i) => i.cat))];
      chips.innerHTML = cats.map((c) => `<button class="chip ${c === cat ? "on" : ""}" type="button" data-c="${esc(c)}">${c === "all" ? t("img.all") : esc(catName(c))}</button>`).join("");
      $$("#chips .chip").forEach((b) => b.addEventListener("click", () => { cat = b.dataset.c; render(); }));
      const rows = items.filter((i) => cat === "all" || i.cat === cat);
      grid.innerHTML = rows.length ? rows.map((i) => `<figure class="icard"><button class="ithumb" type="button" data-prev="${esc(i.url)}" aria-label="${esc(i.name)}"><img src="${esc(i.url)}" alt="${esc(i.name)}" loading="lazy"></button><figcaption><b>${esc(i.name)}</b><small>${esc(catName(i.cat))} · ${kb(i.size)}</small><button class="btn sm" type="button" data-dl="${esc(i.url)}" data-name="${esc(i.name)}">${t("img.dl")}</button></figcaption></figure>`).join("") : `<p class="muted">${t("img.empty")}</p>`;
    };
    render();
  },
  legal() {
    const show =() => { const h = (location.hash || "#impressum").slice(1); $$(".pane").forEach((p) => (p.hidden = p.id !== "pane-" + h)); $$("[data-tab]").forEach((b) => b.classList.toggle("on", b.dataset.tab === h)); };
    $$("[data-tab]").forEach((b) => (b.onclick = () => { location.hash = b.dataset.tab; }));
    addEventListener("hashchange", show); show();
  },
};
function renderPage() { if (R[page]) { try { R[page](); } catch (e) { console.error(e); } } applyLang(); }

/* ---------- Klicks: Screenshot-Wechsel, Vorschau, Bilder-Download ---------- */
document.addEventListener("click", async (e) => {
  const sb = e.target.closest("[data-shot]");
  if (sb) { $$("[data-shot]").forEach((x) => x.classList.toggle("on", x === sb)); $$(".frame .shot").forEach((i) => i.classList.toggle("on", i.id === "shot-" + sb.dataset.shot)); return; }
  const g = e.target.closest(".gimg, [data-prev]");
  if (g) { $("#lb img").src = g.dataset.prev || g.src; $("#lb").classList.add("open"); return; }
  const d = e.target.closest("[data-dl]");
  if (d) {
    try {
      const r = await fetch(d.dataset.dl); const b = await r.blob(); const a = document.createElement("a");
      a.href = URL.createObjectURL(b); a.download = d.dataset.name || "aether.png"; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    } catch (err) { window.open(d.dataset.dl, "_blank", "noopener"); }
  }
});

/* ---------- Start ---------- */
buildChrome(); applyLang();
if ($("#wr-timer")) setInterval(wrTick, 1000);
loadCatalog().then((c) => { CAT = c; renderPage(); });
fetch("banner.json", { cache: "no-cache" }).then((r) => (r.ok ? r.json() : null)).then((b) => { BANNER = b; drawBanner(); }).catch(() => { /* ohne Banner */ });
if (!["apps", "app", "news", "launcher"].includes(page)) renderPage();
})();

/* ---------- Effekte: Magnet-Knöpfe, schmales Menü ---------- */
(() => {
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  addEventListener("scroll", () => document.body.classList.toggle("scrolled", scrollY > 30), { passive: true });
  if (calm) return;
  let magnet = null;
  addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse") return;
    const card = e.target.closest?.(".card, .dcard, .icard, .post");
    if (card) { const r = card.getBoundingClientRect(); card.style.setProperty("--mx", e.clientX - r.left + "px"); card.style.setProperty("--my", e.clientY - r.top + "px"); }
    const btn = e.target.closest?.(".btn.big, .wr-an-btn");
    if (magnet && magnet !== btn) magnet.style.translate = "";
    magnet = btn;
    if (btn) { const r = btn.getBoundingClientRect(); btn.style.translate = `${(e.clientX - r.left - r.width / 2) * .18}px ${(e.clientY - r.top - r.height / 2) * .3}px`; }
  }, { passive: true });
})();

/* ---------- Effekte aus den Videos: Schein hinter der Maus, Ring als Zeiger, sanftes Einblenden ---------- */
(() => {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  if (matchMedia("(pointer: fine)").matches) {
    const glow = document.createElement("div"), ring = document.createElement("div");
    glow.className = "cur-glow"; ring.className = "cur-ring";
    document.body.append(glow, ring);
    let x = -999, y = -999, gx = x, gy = y, running = false;
    const step = () => {
      gx += (x - gx) * .12; gy += (y - gy) * .12;
      glow.style.transform = `translate(${gx}px, ${gy}px)`;
      running = Math.abs(x - gx) + Math.abs(y - gy) > .5;
      if (running) requestAnimationFrame(step);
    };
    addEventListener("pointermove", (e) => {
      if (e.pointerType !== "mouse") return;
      x = e.clientX; y = e.clientY;
      if (gx < -900) { gx = x; gy = y; }
      document.body.classList.add("cur-on");
      ring.style.transform = `translate(${x}px, ${y}px)`;
      ring.classList.toggle("big", !!e.target.closest?.("a, button, input, label"));
      if (!running) { running = true; requestAnimationFrame(step); }
    }, { passive: true });
    document.documentElement.addEventListener("pointerleave", () => document.body.classList.remove("cur-on"));
  }
  if (!("IntersectionObserver" in window)) return;
  const seen = new IntersectionObserver((list) => list.forEach((i) => { if (i.isIntersecting) { i.target.classList.add("in"); seen.unobserve(i.target); } }), { rootMargin: "0px 0px -8% 0px" });
  document.querySelectorAll(".feat > .wrap, .ls-sec > .wrap").forEach((el) => { el.classList.add("rv"); seen.observe(el); });
})();
