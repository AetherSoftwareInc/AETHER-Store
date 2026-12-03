"""Erzeugt catalog.json für den AETHER Store.

Läuft als GitHub Action (mit GITHUB_TOKEN → 5.000 API-Abrufe/Std.) und sammelt
alle Repos, Releases, Assets (inkl. SHA256-Digest) und Screenshot-Listen des
Aether-Kontos ein. Der Store lädt dann nur diese eine Datei über
raw.githubusercontent.com – ohne API-Limit.

Neben den Rohdaten für ältere Launcher enthält die Datei aufbereitete
App-Einträge für den nativen Launcher.
"""
import json
import os
import re
import sys
import urllib.error
import urllib.request
from datetime import datetime, timezone

USER = os.environ.get("CATALOG_USER", "AetherSoftwareInc")
STORE_REPO = f"{USER}/AETHER-Store"
TOKEN = os.environ.get("GITHUB_TOKEN", "")
API = "https://api.github.com"


def get(path):
    req = urllib.request.Request(API + path, headers={
        "Accept": "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
        "User-Agent": "AETHER-Store-Catalog",
        **({"Authorization": f"Bearer {TOKEN}"} if TOKEN else {}),
    })
    try:
        with urllib.request.urlopen(req, timeout=30) as r:
            return json.load(r)
    except urllib.error.HTTPError as e:
        if e.code == 404:
            return None
        raise


def pick_release(r):
    keep = ("tag_name", "name", "body", "html_url", "published_at", "created_at", "prerelease", "draft")
    out = {k: r.get(k) for k in keep}
    out["assets"] = [{k: a.get(k) for k in ("name", "size", "browser_download_url", "digest", "download_count")}
                     for a in r.get("assets") or []]
    return out


def versioned_release(release):
    tag = release.get("tag_name") or ""
    version = tag.strip().lstrip("vV")
    published = release.get("published_at") or release.get("created_at") or ""
    if not re.search(r"\d", version):
        try:
            version = datetime.fromisoformat(published.replace("Z", "+00:00")).strftime("%Y.%m.%d.%H%M")
        except ValueError:
            version = "0.0.0"
    title = (release.get("name") or "").strip()
    body = (release.get("body") or "").strip()
    if title and title != tag:
        body = f"## {title}" + (f"\n\n{body}" if body else "")
    return version, published, body


def download_assets(release):
    return sorted(
        (a for a in release.get("assets", []) if a.get("browser_download_url")
         and (a.get("name") or "").lower().endswith((".exe", ".zip"))),
        key=lambda asset: asset["name"].lower(),
    )


def download_info(asset):
    algorithm, _, checksum = (asset.get("digest") or "").partition(":")
    return {
        "name": asset["name"], "url": asset["browser_download_url"],
        "sha256": checksum.strip().lower() if algorithm.lower() == "sha256" else "",
        "size_mb": round((asset.get("size") or 0) / 1048576, 1),
    }


# Anzeigenamen, die sich nicht aus dem Projektnamen ergeben
NAMES = {"aether-lastsignal": "Aether: Last Signal"}


def app_entries(repos):
    apps = []
    for repo in repos:
        if repo["name"].lower() == "aether-content":
            continue
        releases = [r for r in repo["releases"] if not r.get("draft")]
        stable = next((r for r in releases if not r.get("prerelease")), None)
        beta = next((r for r in releases if r.get("prerelease")), None)
        if beta and stable and (beta.get("published_at") or "") <= (stable.get("published_at") or ""):
            beta = None
        release = stable or beta
        if not release:
            continue
        key = repo["name"].strip().lower()
        name = NAMES.get(key) or " ".join(re.sub("[-_]+", " ", repo["name"]).split())
        topics = repo.get("topics") or []
        tab = "vault" if "vault" in key or any("vault" in t.lower() for t in topics) else (
            "spiele" if any(t.lower() in {"game", "games", "spiel", "spiele", "videogame"} for t in topics) else "aether"
        )
        version, date, changelog = versioned_release(release)
        windows, mac = [], {}
        for asset in download_assets(release):
            match = re.search(r"-mac(?:os)?(?:-(arm64|intel|x64|x86_64|universal))?\.zip$", asset["name"], re.I)
            if not match:
                windows.append(asset)
                continue
            arch = (match[1] or "universal").lower()
            mac.setdefault("intel" if arch in {"x64", "x86_64"} else arch, download_info(asset))
        beta_assets = download_assets(beta) if stable and beta else []
        chosen = windows or ([{"name": next(iter(mac.values()))["name"]}] if mac else [])
        for asset in chosen:
            stem, ext = asset["name"].rsplit(".", 1)
            info = download_info(asset) if windows else {"url": "", "sha256": "", "size_mb": 0}
            suffix = re.sub(r"[^a-z0-9]+", "-", stem.lower()).strip("-")
            row = {
                "id": f"{key}-{suffix}" if len(chosen) > 1 else key,
                "name": f"{name} ({stem})" if len(chosen) > 1 else name,
                "tab": tab, "beschreibung": (repo.get("description") or "").strip() or f"{name} aus dem Aether-Universum.",
                "version": version, "download_url": info["url"], "sha256": info["sha256"],
                "groesse_mb": info["size_mb"], "asset_name": asset["name"], "mac_assets": mac,
                "changelog": changelog, "published_at": date, "tag": release.get("tag_name") or "",
                "repo": repo["full_name"], "repo_url": repo.get("html_url") or "", "release_url": release.get("html_url") or "",
                "homepage": repo.get("homepage") or "", "language": repo.get("language") or "",
                "topics": topics, "stars": repo.get("stargazers_count") or 0, "downloads": asset.get("download_count") or 0,
                "icon_emoji": "🛡️" if tab == "vault" else "🎮" if tab == "spiele" else "📦",
                "shots": repo.get("screenshots") or [], "beta_only": stable is None,
                "prerelease": bool(release.get("prerelease")), "auto": True,
            }
            match = next((a for a in beta_assets if a["name"].lower().endswith("." + ext.lower())), None)
            if match:
                beta_version, beta_date, beta_changelog = versioned_release(beta)
                info = download_info(match)
                row.update(beta_version=beta_version, beta_url=info["url"], beta_sha256=info["sha256"],
                           beta_size=info["size_mb"], beta_changelog=beta_changelog, beta_published=beta_date)
            apps.append(row)
    return apps


def main():
    repos = []
    page = 1
    while True:
        batch = get(f"/users/{USER}/repos?per_page=100&page={page}&sort=pushed") or []
        repos += batch
        if len(batch) < 100:
            break
        page += 1

    out_repos, store_latest = [], None
    for repo in repos:
        if repo.get("private") or repo.get("archived"):
            continue
        full = repo["full_name"]
        releases = [pick_release(r) for r in (get(f"/repos/{full}/releases?per_page=10") or []) if not r.get("draft")]
        if full.lower() == STORE_REPO.lower():
            store_latest = next((r for r in releases if not r["prerelease"]), None)
            continue
        shots = get(f"/repos/{full}/contents/screenshots") or []
        out_repos.append({
            **{k: repo.get(k) for k in ("name", "full_name", "description", "html_url", "homepage", "language",
                                        "topics", "stargazers_count", "pushed_at")},
            "releases": releases,
            "screenshots": [{"name": s["name"], "sha": s["sha"], "download_url": s["download_url"]}
                            for s in shots if isinstance(s, dict) and s.get("type") == "file"
                            and s["name"].lower().endswith((".png", ".jpg", ".jpeg", ".webp", ".gif", ".mp4", ".webm"))],
        })

    ann = {}
    try:
        ann = json.load(open("announcements.json", encoding="utf-8"))
    except (OSError, ValueError):
        pass
    catalog = {
        "schema": 1,
        "coming_soon": [c for c in ann.get("coming_soon", []) if isinstance(c, dict) and c.get("id")],
        "news": [n for n in ann.get("news", []) if isinstance(n, dict) and n.get("title")],
        "generated_at": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "user": USER,
        "repos": out_repos,
        "apps": app_entries(out_repos),
        "store_latest": store_latest,
    }
    new = json.dumps(catalog, ensure_ascii=False, indent=1)
    # Nur schreiben, wenn sich inhaltlich etwas geändert hat (Zeitstempel ignorieren)
    try:
        old = json.load(open("catalog.json", encoding="utf-8"))
        old.pop("generated_at", None)
        cmp = dict(catalog); cmp.pop("generated_at")
        if old == cmp:
            print("Keine Änderungen.")
            return 0
    except (OSError, ValueError):
        pass
    with open("catalog.json", "w", encoding="utf-8") as fh:
        fh.write(new + "\n")
    print(f"catalog.json geschrieben: {len(out_repos)} Repos.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
