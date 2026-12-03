/* Roadmap mit Abstimmung und Statusseite. Der Schlüssel ist der öffentliche (publishable) Schlüssel,
   den auch der Launcher mitliefert; was damit erlaubt ist, regeln die Rechte in der Datenbank. */
"use strict";
(() => {
const DB = "https://iivxbprcvjinorickucu.supabase.co", KEY = "sb_publishable_cYQvuBhTVzvaY3tLgdW4Vw_OxebwjUh";
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const de = () => !document.documentElement.lang.startsWith("en");
const say = (a, b) => (de() ? a : b);
const ls = { get: (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* */ } } };
const rpc = async (name, body) => {
  const r = await fetch(DB + "/rest/v1/rpc/" + name, { method: "POST", headers: { apikey: KEY, "Content-Type": "application/json" }, body: JSON.stringify(body || {}) });
  if (!r.ok) throw new Error(String(r.status));
  const text = await r.text();
  return text ? JSON.parse(text) : null;
};

/* ---------- Roadmap ---------- */
let items = [], votes = null;
const RANK = { done: 0, next: 1, plan: 2 };
function voter() {
  let id = ls.get("ae-voter");
  if (!id) { id = crypto.randomUUID(); ls.set("ae-voter", id); }
  return id;
}
const voted = () => (ls.get("ae-voted") || "").split(",").filter(Boolean);
function drawRoad() {
  const mine = voted();
  const card = (i) => {
    const [h, p] = de() ? i.de : i.en, done = mine.includes(i.id), n = votes?.[i.id] || 0;
    const vote = i.state === "plan" && votes ? `<p style="margin-top:14px"><button class="btn sm${done ? "" : " primary"}" type="button" data-vote="${esc(i.id)}"${done ? " disabled" : ""}>▲ ${done ? say("Abgestimmt", "Voted") : say("Will ich", "I want this")}</button> <span class="muted">${n} ${n === 1 ? say("Stimme", "vote") : say("Stimmen", "votes")}</span></p>` : "";
    return `<div class="card"><div class="tags" style="margin-bottom:10px"><span class="tag ${i.state === "plan" ? "soon" : "new"}">${i.state === "done" ? say("✓ Neu", "✓ New") : i.state === "next" ? say("Im nächsten Update", "Next update") : say("Geplant", "Planned")}</span></div><h3>${esc(i.emoji)} ${esc(h)}</h3><p>${esc(p)}</p>${vote}</div>`;
  };
  $("#road").innerHTML = [...items].sort((a, b) => (a.state === b.state ? (votes?.[b.id] || 0) - (votes?.[a.id] || 0) : RANK[a.state] - RANK[b.state])).map(card).join("");
  const note = $("#road-note");
  note.hidden = votes !== null;
  note.textContent = say("Die Abstimmung startet bald.", "Voting starts soon.");
}
async function loadRoad() {
  try { items = await (await fetch("roadmap.json", { cache: "no-cache" })).json(); }
  catch (e) { $("#road").innerHTML = `<p class="muted">${say("Die Roadmap konnte nicht geladen werden.", "Could not load the roadmap.")}</p>`; return; }
  try { votes = Object.fromEntries((await rpc("aether_roadmap_counts")).map((r) => [r.item, +r.votes])); } catch (e) { votes = null; }
  drawRoad();
}
document.addEventListener("click", async (e) => {
  const b = e.target.closest("[data-vote]");
  if (!b) return;
  b.disabled = true;
  try {
    await rpc("aether_roadmap_vote_add", { p_item: b.dataset.vote, p_voter: voter() });
    ls.set("ae-voted", [...new Set([...voted(), b.dataset.vote])].join(","));
    await loadRoad();
  } catch (err) {
    b.disabled = false;
    const note = $("#road-note");
    note.hidden = false;
    note.textContent = say("Abstimmen hat gerade nicht geklappt. Bitte versuch es später noch einmal.", "Voting failed. Please try again later.");
  }
});

/* ---------- Status ---------- */
let results = [];
const get = async (url, opt) => {
  const r = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(9000), ...opt });
  if (!r.ok) throw Object.assign(new Error(String(r.status)), { status: r.status });
  return r;
};
const day = (v) => new Date(v).toLocaleDateString(de() ? "de-DE" : "en-GB", { day: "numeric", month: "long", year: "numeric" });
const CHECKS = [
  { name: ["Website", "Website"], run: async () => { await get("roadmap.json"); return () => say("Erreichbar", "Reachable"); } },
  { name: ["App-Katalog", "App catalog"], run: async () => {
    const c = await (await get("https://raw.githubusercontent.com/AetherSoftwareInc/AETHER-Store/main/catalog.json")).json();
    return () => say("Stand: ", "Updated: ") + day(c.generated_at);
  } },
  { name: ["Launcher-Downloads", "Launcher downloads"], run: async () => {
    const r = await (await get("https://api.github.com/repos/AetherSoftwareInc/AETHER-Store/releases/latest")).json();
    return () => say("Aktuell: ", "Latest: ") + r.tag_name + " · " + day(r.published_at);
  } },
  { name: ["Aether-Konto (Anmeldung, Freunde, Party)", "Aether account (sign-in, friends, party)"], run: async () => {
    await get(DB + "/auth/v1/health", { headers: { apikey: KEY } });
    return () => say("Erreichbar", "Reachable");
  } },
];
function drawStatus() {
  $("#stat-list").innerHTML = results.map((r) => `<div class="card"><div class="tags" style="margin-bottom:10px"><span class="tag ${r.state === "ok" ? "new" : "soon"}">${r.state === "ok" ? say("✓ Läuft", "✓ Up") : r.state === "unknown" ? say("? Nicht prüfbar", "? Unknown") : say("✕ Nicht erreichbar", "✕ Down")}</span></div><h3>${esc(say(...r.name))}</h3><p>${r.info ? esc(r.info()) : say("Gerade keine Antwort.", "No response right now.")}</p></div>`).join("");
  const down = results.filter((r) => r.state === "down").length;
  $("#stat-sum").textContent = down ? say(`${down} Dienst(e) gerade nicht erreichbar`, `${down} service(s) unreachable`)
    : results.some((r) => r.state === "unknown") ? say("Keine Störung bekannt", "No known problems") : say("Alles läuft", "All systems running");
}
async function loadStatus() {
  $("#stat-sum").textContent = say("Wird geprüft …", "Checking …");
  results = await Promise.all(CHECKS.map(async (c) => {
    try { return { name: c.name, state: "ok", info: await c.run() }; }
    catch (e) { return { name: c.name, state: e.status === 403 || e.status === 429 ? "unknown" : "down" }; }  // GitHub begrenzt Abfragen pro Stunde
  }));
  drawStatus();
}

const page = document.body.dataset.page;
if (page === "roadmap") loadRoad();
if (page === "status") { loadStatus(); $("#stat-again").addEventListener("click", loadStatus); }
new MutationObserver(() => { if (page === "roadmap" && items.length) drawRoad(); if (page === "status" && results.length) drawStatus(); })
  .observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
})();
