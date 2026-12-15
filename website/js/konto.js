/* Anmelden mit dem Aether-Konto (dasselbe wie im Launcher). Der Schlüssel ist der öffentliche
   (publishable) Schlüssel. Das Passwort wird nur an den Kontodienst geschickt und nie gespeichert. */
"use strict";
(() => {
const DB = "https://iivxbprcvjinorickucu.supabase.co", KEY = "sb_publishable_cYQvuBhTVzvaY3tLgdW4Vw_OxebwjUh", STORE = "aether-konto";
const $ = (s) => document.querySelector(s);
const say = (a, b) => (document.documentElement.lang.startsWith("en") ? b : a);
const load = () => { try { return JSON.parse(localStorage.getItem(STORE)); } catch (e) { return null; } };
const keep = (v) => { try { v ? localStorage.setItem(STORE, JSON.stringify(v)) : localStorage.removeItem(STORE); } catch (e) { /* */ } };

async function auth(path, body, token) {
  const headers = { apikey: KEY, "Content-Type": "application/json" };
  if (token) headers.Authorization = "Bearer " + token;
  const r = await fetch(DB + "/auth/v1/" + path, { method: "POST", headers, body: JSON.stringify(body || {}) });
  const data = await r.json().catch(() => ({}));
  if (r.ok) return data;
  const m = String(data.msg || data.error_description || data.message || "").toLowerCase();
  if (m.includes("invalid login")) throw new Error(say("E-Mail oder Passwort ist falsch.", "Wrong email or password."));
  if (m.includes("not confirmed")) throw new Error(say("Bitte bestätige zuerst deine E-Mail-Adresse.", "Please confirm your email first."));
  if (r.status === 429) throw new Error(say("Zu viele Versuche. Bitte warte kurz.", "Too many attempts. Please wait."));
  if (m.includes("password")) throw new Error(say("Das Passwort ist zu kurz oder zu einfach.", "That password is too short or too simple."));
  throw new Error(say("Das hat nicht geklappt. Bitte später erneut versuchen.", "That did not work. Please try again later."));
}

let message = "";
function draw() {
  const box = $("#konto");
  if (!box) return;
  const me = load();
  document.title = say("Konto", "Account") + " – Aether";
  if (me) {
    box.innerHTML = `<h1>${say("Angemeldet", "Signed in")}</h1><p class="muted" id="k-mail"></p>
      <p>${say("Mit diesem Konto meldest du dich auch im Aether Launcher an.", "Use this account in Aether Launcher too.")}</p>
      <button class="btn big" id="k-out" type="button">${say("Abmelden", "Sign out")}</button>`;
    $("#k-mail").textContent = me.email;
    $("#k-out").onclick = async () => { keep(null); message = ""; draw(); try { await auth("logout?scope=local", {}, me.at); } catch (e) { /* lokal ist schon abgemeldet */ } };
    return;
  }
  box.innerHTML = `<h1>${say("Anmelden", "Sign in")}</h1>
    <p class="muted">${say("Dasselbe Konto wie im Aether Launcher.", "The same account as in Aether Launcher.")}</p>
    <form id="k-form">
      <label>${say("E-Mail", "Email")}<input id="k-email" type="email" autocomplete="email" required></label>
      <label>${say("Passwort", "Password")}<input id="k-pass" type="password" autocomplete="current-password" minlength="6" required></label>
      <p id="k-msg" role="status"></p>
      <button class="btn primary big" type="submit" value="in">${say("Anmelden", "Sign in")}</button>
      <button class="btn big" type="submit" value="up">${say("Konto erstellen", "Create account")}</button>
      <button class="k-link" id="k-reset" type="button">${say("Passwort vergessen?", "Forgot password?")}</button>
    </form>
    <p class="fine muted">${say("Deine Anmeldung bleibt in diesem Browser gespeichert, bis du dich abmeldest.", "You stay signed in on this browser until you sign out.")} <a href="legal.html#datenschutz">${say("Datenschutz", "Privacy")}</a></p>`;
  const note = (t) => { $("#k-msg").textContent = t; };
  note(message);
  $("#k-form").onsubmit = async (e) => {
    e.preventDefault();
    const up = e.submitter && e.submitter.value === "up";
    const email = $("#k-email").value.trim(), password = $("#k-pass").value;
    const buttons = box.querySelectorAll("button");
    buttons.forEach((b) => { b.disabled = true; });
    note(say("Einen Moment …", "One moment …"));
    try {
      const d = await auth(up ? "signup" : "token?grant_type=password", { email, password });
      if (!d.access_token) { note(say("Fast fertig: Bitte bestätige die E-Mail, die wir dir geschickt haben.", "Almost done: please confirm the email we sent you.")); }
      else { keep({ email: d.user.email, at: d.access_token, rt: d.refresh_token }); message = ""; draw(); return; }
    } catch (err) { note(err.message); }
    buttons.forEach((b) => { b.disabled = false; });
  };
  $("#k-reset").onclick = async () => {
    const email = $("#k-email").value.trim();
    if (!email) return note(say("Gib oben zuerst deine E-Mail ein.", "Enter your email above first."));
    try { await auth("recover", { email }); note(say("Wenn es das Konto gibt, kommt gleich eine E-Mail.", "If the account exists, an email is on its way.")); }
    catch (err) { note(err.message); }
  };
}
draw();
new MutationObserver(draw).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
})();
