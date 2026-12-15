"""Erzeugt die statischen Seiten der Aether-Website (Ordner website/).

Texte stehen in website/js/i18n.js (Deutsch + Englisch), Daten kommen zur Laufzeit aus catalog.json.
Aufruf:  python tools/gen_website.py [ausgabeordner]
"""
import hashlib
import os
import sys

OUT = sys.argv[1] if len(sys.argv) > 1 else "website"
SITE = "https://aethersoftwareinc.github.io/AETHER-Store/"
DLB = "https://github.com/AetherSoftwareInc/AETHER-Store/releases/latest/download/"
SRC = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "website")


def stamp(rel):
    """Kurzer Stempel aus dem Dateiinhalt: nach einer Änderung lädt der Browser die Datei neu statt die alte aus dem Speicher zu nehmen."""
    try:
        return rel + "?v=" + hashlib.md5(open(os.path.join(SRC, rel), "rb").read().replace(b"\r\n", b"\n")).hexdigest()[:8]
    except OSError:
        return rel


def page(name, page_id, title_key, body, desc="Aether – Spiele, Apps und Freunde an einem Ort. Der kostenlose Aether Launcher für Windows und Mac.", script=""):
    tk = ' data-title="%s"' % title_key if title_key else ""
    html = """<!doctype html>
<html lang="de">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Aether</title>
<meta name="description" content="%(desc)s">
<meta name="theme-color" content="#070c1d">
<meta property="og:type" content="website"><meta property="og:title" content="Aether"><meta property="og:description" content="%(desc)s"><meta property="og:image" content="%(site)simg/og.png"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:image" content="%(site)simg/og.png">
<link rel="icon" type="image/png" sizes="64x64" href="img/favicon-64.png">
<link rel="apple-touch-icon" href="img/icon.png">
<link rel="stylesheet" href="%(css)s">
</head>
<body data-page="%(pid)s"%(tk)s>
<div id="chrome-top"></div>
<main id="main">
%(body)s
</main>
<div id="chrome-bottom"></div>
<script src="%(i18n)s"></script>
<script src="%(js)s"></script>%(extra)s
</body>
</html>
""" % {"desc": desc, "site": SITE, "pid": page_id, "tk": tk, "body": body,
         "css": stamp("css/site.css"), "i18n": stamp("js/i18n.js"), "js": stamp("js/site.js"),
         "extra": '\n<script src="%s"></script>' % stamp("js/" + script) if script else ""}
    os.makedirs(OUT, exist_ok=True)
    open(os.path.join(OUT, name), "w", encoding="utf-8", newline="\n").write(html)


def px(name):
    return '<span class="px" data-pix="%s"></span>' % name


def head(key_h, key_p, extra=""):
    return ('<div class="page-head"><div class="wrap rv"><h1 data-i18n="%s"></h1>'
            '<p class="muted" style="max-width:640px;font-size:1.1rem" data-i18n="%s"></p>%s</div></div>') % (key_h, key_p, extra)


def cards(items, cls="g3"):
    out = '<div class="grid %s">' % cls
    for i, (ic, k) in enumerate(items):
        out += ('<div class="card hov rv" style="--d:%ss"><span class="big-ic">%s</span>'
                '<h3 data-i18n="%s.h"></h3><p data-i18n="%s.p"></p></div>') % (round(i * .05, 2), px(ic), k, k)
    return out + "</div>"


def steps(k, n):
    return '<ol class="steps">' + "".join('<li data-i18n="inst.%s%d"></li>' % (k, i) for i in range(1, n + 1)) + "</ol>"


def block(h, p):
    return '<h2 data-i18n="%s"></h2><p data-i18n-html="%s"></p>' % (h, p)


# ---------------- Startseite ----------------
def check(i):
    return '<span class="trust-i">%s<span data-i18n="trust.%d"></span></span>' % (px("check"), i)


SHOTS = [("entdecken", "shots.1"), ("apps", "shots.2"), ("bibliothek", "shots.3"), ("controller", "shots.4")]
HOME_HTML = """
<section class="hero"><div class="wrap">
  <div class="hero-text">
    <h1><span data-i18n="hero.a"></span> <em data-i18n="hero.b"></em></h1>
    <p class="lead" data-i18n="home.lead2"></p>
    <div class="row">
      <a class="btn primary big" href="@@DLB@@Aether-Launcher-Setup.exe">@@P1@@<span data-i18n="home.btn.win"></span></a>
      <a class="btn big" href="@@DLB@@Aether-Launcher-mac-arm64.dmg">@@P2@@<span data-i18n="home.btn.mac"></span></a>
    </div>
    <p class="fine"><a href="@@DLB@@Aether-Launcher-mac-intel.dmg" data-i18n="home.intel"></a></p>
    <p class="fine muted" id="hero-meta"></p>
  </div>
  <figure class="win hero-win"><img src="img/shots/launcher-entdecken.webp" alt="Aether Launcher" width="1440" height="900"></figure>
</div></section>

<section class="wr-sec"><div class="wrap">
  <div class="wr-announce">
    <div class="wr-an-text"><span class="wr-an-kicker"><i></i><span id="wr-kicker" data-i18n="wr.kicker"></span></span><h2><span data-i18n="wr.h"></span> <span id="wr-year"></span></h2>
      <p id="wr-p" data-i18n="wr.p"></p></div>
    <div class="wr-timer" id="wr-timer" role="timer"><div><b data-part="d">0</b><small data-i18n="wr.t.d"></small></div><div><b data-part="h">0</b><small data-i18n="wr.t.h"></small></div><div><b data-part="m">0</b><small data-i18n="wr.t.m"></small></div><div><b data-part="s">0</b><small data-i18n="wr.t.s"></small></div></div>
    <div class="wr-an-actions"><a class="wr-an-btn" href="aether-launcher://rueckblick" data-i18n="wr.open"></a><span class="wr-an-note" data-i18n-html="wr.note"></span></div>
  </div>
</div></section>

<section class="feat"><div class="wrap"><div class="feat-text"><h2 data-i18n="short.apps.h"></h2><p data-i18n="short.apps.p"></p></div><figure class="win"><img src="img/shots/launcher-apps.webp" alt="Aether Launcher" width="1440" height="900" loading="lazy"></figure></div></section>
<section class="feat flip"><div class="wrap"><div class="feat-text"><h2 data-i18n="short.controller.h"></h2><p data-i18n="short.controller.p"></p></div><figure class="win"><img src="img/shots/launcher-controller.webp" alt="Aether Launcher" width="1440" height="900" loading="lazy"></figure></div></section>
<section class="ls-sec"><div class="wrap">
  <img src="img/shots/lastsignal.webp" alt="Aether: Last Signal" width="1400" height="788">
  <div class="ls-row">
    <div><h2>Aether: Last Signal</h2><p data-i18n="ls.p"></p></div>
    <div class="row">
      <a class="btn primary big" href="https://aethersoftwareinc.github.io/AETHER-LastSignal-Web/" data-i18n="ls.play"></a>
      <a class="btn big" href="app.html?id=aether-lastsignal" data-i18n="ls.get"></a>
    </div>
  </div>
</div></section>

<section class="feat flip"><div class="wrap"><div class="feat-text"><h2 data-i18n="short.lib.h"></h2><p data-i18n="short.lib.p"></p></div><figure class="win"><img src="img/shots/launcher-bibliothek.webp" alt="Aether Launcher" width="1440" height="900" loading="lazy"></figure></div></section>
"""
tabs = "".join('<button type="button" role="tab" class="%s" data-shot="%s" data-i18n="%s"></button>' % ("on" if i == 0 else "", n, k) for i, (n, k) in enumerate(SHOTS))
imgs = "".join('<img class="shot%s" id="shot-%s" src="img/shots/launcher-%s.webp" alt="Aether Launcher" width="1440" height="900"%s>' % (" on" if i == 0 else "", n, n, "" if i == 0 else ' loading="lazy"') for i, (n, k) in enumerate(SHOTS))
HOME_HTML = (HOME_HTML.replace("@@DLB@@", DLB).replace("@@P1@@", px("apps")).replace("@@P2@@", px("apple"))
    .replace("@@TRUST@@", "".join(check(i) for i in range(1, 5))).replace("@@TABS@@", tabs).replace("@@IMGS@@", imgs)
    .replace("@@WHY@@", cards([("apps", "short.apps"), ("smile", "short.friends"), ("bolt", "short.fair"), ("dpad", "short.controller")], "g4")))
page("index.html", "home", "", HOME_HTML)

# ---------------- Apps ----------------
apps = head("apps.h", "apps.p") + """
<div class="storebar"><div class="wrap"><div class="toolbar"><input class="search" id="q" type="search" data-i18n-ph="apps.search" autocomplete="off"><div class="chips" id="chips"></div></div></div></div>
<section style="padding-top:34px"><div class="wrap">
  <div class="grid g3" id="grid"><div class="skel"></div><div class="skel"></div><div class="skel"></div></div>
</div></section>
<section class="alt" id="soon" hidden><div class="wrap"><div class="sec-head rv"><h2 data-i18n="apps.soon.h"></h2></div><div class="grid g3" id="soon-list"></div></div></section>
"""
page("apps.html", "apps", "nav.apps", apps)

# ---------------- App-Detail ----------------
app = """<div class="page-head"><div class="wrap"><div class="crumbs"><a href="apps.html" data-i18n="app.back"></a></div></div></div>
<section style="padding-top:30px"><div class="wrap" id="detail"><div class="skel" style="min-height:320px"></div></div></section>"""
page("app.html", "app", "", app)

# ---------------- Launcher ----------------
faq = "".join('<details><summary data-i18n="faq.%d.q"></summary><p data-i18n-html="faq.%d.a"></p></details>' % (i, i) for i in range(1, 5))
gal = "".join('<figure class="gfig"><img class="gimg" src="img/shots/launcher-%s.webp" alt="Aether Launcher" loading="lazy"><figcaption data-i18n="%s"></figcaption></figure>' % (n, k) for n, k in SHOTS)
launcher = head("dl.h", "dl.p", '<p class="muted" id="dl-version" style="margin-top:8px"></p>') + """
<section id="download" style="padding-top:40px"><div class="wrap"><div class="dl">
  <div class="card"><span class="big-ic">%(i1)s</span><h3 data-i18n="dl.win"></h3><p data-i18n="dl.win.d"></p><p style="margin-top:20px"><a class="btn primary big" href="%(d)sAether-Launcher-Setup.exe" data-i18n="dl.win.b"></a></p></div>
  <div class="card"><span class="big-ic">%(i2)s</span><h3 data-i18n="dl.macarm"></h3><p data-i18n="dl.macarm.d"></p><p style="margin-top:20px"><a class="btn primary big" href="%(d)sAether-Launcher-mac-arm64.dmg" data-i18n="dl.mac.b"></a></p></div>
  <div class="card"><span class="big-ic">%(i2)s</span><h3 data-i18n="dl.macintel"></h3><p data-i18n="dl.macintel.d"></p><p style="margin-top:20px"><a class="btn big" href="%(d)sAether-Launcher-mac-intel.dmg" data-i18n="dl.mac.b"></a></p></div>
</div>
<p class="fine" style="margin-top:22px"><a href="https://github.com/AetherSoftwareInc/AETHER-Store/releases" target="_blank" rel="noopener" data-i18n="dl.notes"></a> · <a href="https://github.com/AetherSoftwareInc/AETHER-Store/releases" target="_blank" rel="noopener" data-i18n="dl.all"></a></p>
<div class="trust" style="justify-content:flex-start;margin-top:18px">%(trust)s</div></div></section>

<section id="handy" style="padding-top:20px"><div class="wrap">
  <div class="sec-head"><h2 data-i18n="ph.h"></h2><p data-i18n="ph.p"></p></div>
  <div class="phone-card">
    <div class="card"><h3 data-i18n="ph.and.h"></h3><p data-i18n="ph.and.p"></p><a class="btn primary" href="https://github.com/AetherSoftwareInc/AETHER-Store/releases/download/controller-app/Aether-Controller.apk" data-i18n="ph.and.b"></a></div>
    <div class="card"><h3 data-i18n="ph.ios.h"></h3><p data-i18n="ph.ios.p"></p></div>
  </div>
</div></section>

<section class="alt" id="screens"><div class="wrap">
  <div class="sec-head"><h2 data-i18n="shots.h"></h2><p class="fine muted" data-i18n="shots.note"></p></div>
  <div class="gal">%(gal)s</div>
</div></section>

<section id="features"><div class="wrap">
  <div class="sec-head"><h2 data-i18n="ft.h"></h2></div>
  %(cards)s
</div></section>

<section class="alt" id="install"><div class="wrap">
  <div class="sec-head"><h2 data-i18n="inst.h"></h2></div>
  <div class="tabs"><button type="button" class="on" data-tab="win" data-i18n="inst.win"></button><button type="button" data-tab="mac" data-i18n="inst.mac"></button></div>
  <div class="pane" id="pane-win">%(sw)s</div>
  <div class="pane" id="pane-mac" hidden>%(sm)s</div>
</div></section>

<section id="help"><div class="wrap">
  <div class="sec-head"><h2 data-i18n="faq.h"></h2></div>
  <div style="max-width:820px">%(faq)s</div>
</div></section>
""" % {"d": DLB, "faq": faq, "sw": steps("w", 4), "sm": steps("m", 4), "i1": px("apps"), "i2": px("apple"), "gal": gal,
       "trust": "".join(check(i) for i in range(1, 5)),
       "cards": cards([("apps", "ft.1"), ("smile", "ft.2"), ("bolt", "ft.5"), ("shield", "ft.8"), ("dpad", "ft.9")], "g4")}
page("launcher.html", "launcher", "nav.launcher", launcher)

# ---------------- Party ----------------
party = head("party.h", "party.p", '<p style="margin-top:14px"><span class="tag soon" data-i18n="party.state"></span></p>') + """
<section style="padding-top:40px"><div class="wrap">
  %s
</div></section>
""" % cards([("house", "party.1"), ("globe", "party.3"), ("mic", "party.4"), ("shield", "party.5")], "g4")
page("party.html", "party", "nav.party", party)

# ---------------- Bilder (Download-Galerie aus dem GitHub-Ordner "bilder") ----------------
images = head("img.h", "img.p", '<p class="fine muted" style="margin-top:10px" data-i18n="img.note"></p>') + """
<div class="storebar"><div class="wrap"><div class="chips" id="chips"></div></div></div>
<section style="padding-top:34px"><div class="wrap">
  <div class="imggrid" id="imggrid"><div class="skel"></div><div class="skel"></div><div class="skel"></div></div>
  <div class="notice" style="margin-top:44px"><h3 data-i18n="img.team.h" style="margin-bottom:8px"></h3><p data-i18n="img.team.p"></p>
    <a class="btn sm" href="https://github.com/AetherSoftwareInc/AETHER-Store/tree/main/bilder" target="_blank" rel="noopener" data-i18n="img.open"></a></div>
</div></section>
"""
page("bilder.html", "bilder", "nav.images", images)

# ---------------- News ----------------
news = head("news.h", "news.p") + """
<section style="padding-top:36px"><div class="wrap"><div class="chips" id="chips" style="margin-bottom:24px"></div><div class="feed" id="feed"><div class="skel"></div></div></div></section>"""
page("news.html", "news", "nav.news", news)

# ---------------- Roadmap und Status ----------------
roadmap = head("road.h", "road.p") + """
<section style="padding-top:36px"><div class="wrap">
  <p class="notice" id="road-note" role="status" hidden></p>
  <div class="grid g3" id="road"><div class="skel"></div></div>
</div></section>"""
page("roadmap.html", "roadmap", "nav.roadmap", roadmap, script="live.js")

status = head("stat.h", "stat.p") + """
<section style="padding-top:36px"><div class="wrap">
  <h2 id="stat-sum" role="status"></h2>
  <div class="grid g2" id="stat-list"><div class="skel"></div></div>
  <p style="margin-top:22px"><button class="btn sm" type="button" id="stat-again" data-i18n="stat.again"></button></p>
</div></section>"""
page("status.html", "status", "nav.status", status, script="live.js")

# ---------------- Über uns ----------------
vals = "".join('<div class="card"><h3 data-i18n="about.val.%d"></h3><p data-i18n="about.val.%dp"></p></div>' % (i, i) for i in range(1, 5))
about = head("about.h", "about.p") + """
<section style="padding-top:40px"><div class="wrap">
  <div class="sec-head"><h2 data-i18n="about.mission.h"></h2><p data-i18n="about.mission.p"></p></div>
  <div class="grid g4">%(vals)s</div>
</div></section>
<section class="alt" id="contact"><div class="wrap">
  <div class="cta-band"><h2 data-i18n="contact.h"></h2><p data-i18n="contact.p"></p>
    <div class="row" style="justify-content:center"><a class="btn big" href="mailto:aethersoftwareinc@gmail.com" data-i18n="contact.mail"></a></div></div>
</div></section>
""" % {"vals": vals}
page("about.html", "about", "nav.about", about)

# ---------------- Rechtliches ----------------
imp = block("legal.imp.1", "legal.imp.p") + block("legal.imp.2", "legal.imp.2p") + block("legal.imp.3", "legal.imp.3p")
pr = "".join(block("legal.pr.%d" % i, "legal.pr.%dp" % i) for i in range(1, 7)) + block("legal.web.h", "legal.web.p")
sec = "".join(block("legal.sec.%d" % i, "legal.sec.%dp" % i) for i in range(1, 4))
legal = head("legal.h", "ftr.about") + """
<section style="padding-top:36px"><div class="wrap legal">
  <div class="tabs"><button type="button" data-tab="impressum" data-i18n="legal.impressum"></button><button type="button" data-tab="datenschutz" data-i18n="legal.privacy"></button><button type="button" data-tab="sicherheit" data-i18n="legal.security"></button></div>
  <div class="pane" id="pane-impressum">%s</div>
  <div class="pane" id="pane-datenschutz" hidden>%s</div>
  <div class="pane" id="pane-sicherheit" hidden>%s</div>
</div></section>""" % (imp, pr, sec)
page("legal.html", "legal", "legal.h", legal)

# ---------------- Konto ----------------
page("konto.html", "konto", "", '<section class="konto-sec"><div class="wrap"><div class="card konto" id="konto"></div></div></section>', script="konto.js")

# ---------------- 404 ----------------
nf = """<section style="min-height:60vh;display:grid;place-items:center;text-align:center"><div class="wrap"><h1 class="accent" data-i18n="e404.h"></h1><p class="muted" data-i18n="e404.p"></p><a class="btn primary big" href="index.html" data-i18n="e404.b"></a></div></section>"""
page("404.html", "e404", "e404.h", nf)
print("ok", sorted(os.listdir(OUT)))
