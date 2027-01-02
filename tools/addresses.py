# Addresses: the last thing done to the built site (deploy.yml runs it on _site, after the pages have been checked).
#
#   Moved pages. An address that was public once stays in use: search engines and assistants keep old copies for months,
#   and people keep links. Each line of moved.tsv (old address, tab, where its content is now) becomes a small page that
#   names the new one and goes there at once. Give a page another address, or take one away: add a line there.
#   Short addresses. yanjunchen.me/smart opens the essay in the reader's own language, for where a link cannot be
#   clicked and has to be typed. Each line of short.tsv becomes a small page that carries the title and the share card of
#   the page it opens, and tells it which short address the reader came by (assets/js/site.js counts that). It may also
#   lead to a file, or away from this site; a film without an essay has one by itself, under its own name. A shortening
#   service would do the same from an address that is not ours, and every link given out would end with it.
#   What a reader sends to somebody. A link to a game carries its tower or its rules behind the #, which no server gets to
#   see, so wherever it was pasted it showed the home page. A short address that leads to a game is therefore a page in
#   each language, with a title and a picture of that game to show (`cards` in _data/words.yml), which hands on what is
#   behind the #. Up to 2026-12-31 fourteen of seventeen visits to the games came from links that friends had sent.
#
#   python tools/addresses.py _site
import json
import re
import sys
from html import escape, unescape
from pathlib import Path

HERE = Path(__file__).parent
HOST = "https://yanjunchen.me"
PAGE = """<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Yanjun Chen 陈彦筠</title>
<link rel="canonical" href="{to}">
<meta http-equiv="refresh" content="0; url={to}">
</head>
<body>
<p>This page has moved to <a href="{to}">{to}</a>.</p>
<p>Yanjun Chen (陈彦筠), PhD candidate at The Hong Kong Polytechnic University, works on reinforcement learning environments for long-horizon agents: <a href="{host}/">homepage</a>, <a href="{host}/publications/">publications</a>, <a href="{host}/assets/pdf/cv.pdf">CV</a>.</p>
</body>
</html>
"""
# No referrer: a page that is opened from here is opened for the first time (assets/js/line.js asks).
SHORT = """<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light dark">
<meta name="referrer" content="no-referrer">
{card}
<link rel="canonical" href="{page}">
<script>
(function () {{
{go}
}})();
</script>
<noscript><meta http-equiv="refresh" content="0; url={to}"></noscript>
</head>
<body><p><a href="{to}">{to}</a></p></body>
</html>
"""
# The mark says where the reader came from: the site the link stood on, when the browser tells (the longest word of its name;
# three go by another one here), and the name of this address when it does not: it was typed, or opened from an app.
OURS = """  var to = {pages}, q = location.search, site = document.referrer.split("/")[2] || "";
  var by = site === location.host ? "" : site.split(".").slice(0, -1).sort(function (a, b) {{ return b.length - a.length; }})[0] || "";
  by = {{ t: "x", ycombinator: "hn", lnkd: "linkedin" }}[by] || by;
  if (!/[?&]ref=/.test(q)) q += (q ? "&" : "?") + "ref=" + (/^[a-z][a-z0-9-]{{0,15}}$/.test(by) ? by : "{name}");
  location.replace((to[(navigator.language || "").slice(0, 2).toLowerCase()] || to.en) + q + (location.hash || "{part}"));"""
# Nobody counts there, so it is counted on the way, by the rules of count.js: not at home, not for a robot, not for who opted out.
AWAY = """  try {{
    if (location.origin === "{host}" && !navigator.webdriver && localStorage.getItem("skipgc") !== "t")
      navigator.sendBeacon("https://battam1111.goatcounter.com/count?p=from-{name}&t=from-{name}&e=true");
  }} catch (e) {{}}
  location.replace("{to}");"""
# The page under a game. Nothing but a script leads on from it, and that only once somebody looks at it: what fetches a page
# to make a card of it stays here and finds the card.
CARD = """<!DOCTYPE html>
<html lang="{tongue}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light dark">
<meta name="referrer" content="no-referrer">
<title>{title} | Yanjun Chen</title>
<meta name="description" content="{text}">
<meta property="og:site_name" content="Yanjun Chen">
<meta property="og:type" content="website">
<meta property="og:title" content="{title}">
<meta property="og:url" content="{url}">
<meta property="og:description" content="{text}">
<meta property="og:image" content="{image}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="{title}">
<meta property="og:locale" content="{tongue}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="{title}">
<meta name="twitter:description" content="{text}">
<meta name="twitter:image" content="{image}">
<link rel="canonical" href="{page}">
<script>
(function () {{
  var to = {pages}, key = "{key}", q = location.search, h = location.hash.slice(1);
  if (!/[?&]ref=/.test(q)) q += (q ? "&" : "?") + "ref={name}";
  h = h.indexOf(key + "=") === 0 ? "#" + h : h ? "#" + key + "=" + h : "{bare}";
  requestAnimationFrame(function () {{ location.replace((to[(navigator.language || "").slice(0, 2).toLowerCase()] || to["{tongue}"]) + q + h); }});
}})();
</script>
</head>
<body><p><a href="{page}{bare}">{title}</a></p></body>
</html>
"""
TONGUES = ("en", "zh", "ja")


def rows(name):
    return [line.split("\t") for line in (HERE / name).read_text(encoding="utf-8").splitlines()
            if line.strip() and not line.startswith("#")]


def built(site, address):
    return site / (address.strip("/") + "/index.html" if address.endswith("/") and address != "/" else address.strip("/") or "index.html")


def spot(site, table, address, to):
    """The file for a new address, once it is sure that there is a page to lead to and that the address is free."""
    if to.startswith("/") and not built(site, to).exists():
        sys.exit(f"{table} sends {address} to {to}, and there is no such page")
    place = built(site, address)
    if place.exists():
        sys.exit(f"{table} gives {address} away, but the site still has a page there")
    place.parent.mkdir(parents=True, exist_ok=True)
    return place


def short(site, name, to):
    """The page behind a short address."""
    page, hash_, part = to.partition("#")
    if not (page.startswith("/") and page.endswith("/")):  # a file of ours, or somebody else's page
        full = escape(to if "://" in to else HOST + to)
        return SHORT.format(card="<title>Yanjun Chen 陈彦筠</title>", page=full, to=full, go=AWAY.format(host=HOST, name=name, to=to))
    pages = {"en": page} | {tongue: f"/{tongue}{page}" for tongue in ("zh", "ja") if built(site, f"/{tongue}{page}").exists()}
    head = built(site, page).read_text(encoding="utf-8").partition("</head>")[0]
    tags = re.findall(r'<title>[^<]+</title>|<meta (?:name="description"|name="twitter:|property="og:)[^>]*>', head)
    if sum("og:" in t for t in tags) < 5:
        sys.exit(f"short.tsv: no share card found on {page} for /{name}")
    return SHORT.format(card="\n".join(tags), page=escape(HOST + page), to=escape(HOST + to),
                        go=OURS.format(pages=json.dumps(pages), name=name, part=hash_ + part))


def cards(site):
    """What each game goes out as, in each language: the line of the home page carries the words for the title of the page."""
    found = {}
    for tongue in TONGUES:
        home = built(site, "/" if tongue == "en" else f"/{tongue}/").read_text(encoding="utf-8")
        words = re.search(r"""data-cards=(?:"([^"]*)"|'([^']*)')""", home) or sys.exit(f"the home page in {tongue} says nothing about the games (data-cards)")
        found[tongue] = json.loads(unescape(words[1] or words[2]))
    return found


def plays(site, name, to, said):
    """The pages under a game, one in each language: where each is, and what is in it. The one in English is also typed from
    a slide, so that one opens in the reader's own language, like every short address; the others were sent by somebody who
    was reading in that language."""
    page, _, key = to.partition("#")
    where = {t: ("" if t == "en" else f"/{t}") + page for t in TONGUES}
    for tongue in TONGUES:
        title, text = said[tongue][name]
        image = f"/assets/og/play-{name}.{tongue}.jpg"
        if not built(site, image).exists():
            sys.exit(f"/{name} has no picture in {tongue}: {image}")
        address = ("" if tongue == "en" else f"/{tongue}") + f"/{name}/"
        yield address, CARD.format(tongue=tongue, title=escape(title.replace("|", "")), text=escape(text), url=HOST + address, image=HOST + image, page=HOST + where[tongue],
                                   pages=json.dumps(where if tongue == "en" else {tongue: where[tongue]}), key=key, name=name, bare="" if name == "line" else "#" + key)


def main():
    site = Path(sys.argv[1])
    moved, brief = rows("moved.tsv"), rows("short.tsv")
    for film in re.split(r"^- slug: ", (HERE.parent / "_data" / "films.yml").read_text(encoding="utf-8"), flags=re.M)[1:]:
        slug, away = film.split()[0], re.search(r"^  href: (\S+)", film, re.M)
        if away:
            brief.append([slug, away[1]])
        elif not any(f"/{slug}/" in to for _, to in brief):
            sys.exit(f"short.tsv has no short address for the essay of {slug}")
    for old, new in moved:
        spot(site, "moved.tsv", old, new).write_text(PAGE.format(to=escape(HOST + new), host=HOST), encoding="utf-8", newline="\n")
    said = cards(site)
    for name in said["en"]:
        if not any(name == n and "#" in to for n, to in brief):
            sys.exit(f"words.yml has a card for {name}, and short.tsv no address that leads to it")
    for name, to in brief:
        if name in said["en"]:
            for address, html in plays(site, name, to, said):
                spot(site, "short.tsv", address, to.partition("#")[0]).write_text(html, encoding="utf-8", newline="\n")
        else:
            spot(site, "short.tsv", f"/{name}/", to.partition("#")[0]).write_text(short(site, name, to), encoding="utf-8", newline="\n")
    print(f"{len(moved)} old addresses lead to where their content is now, {len(brief)} short ones to their pages, {len(said['en'])} of them with a card in {len(TONGUES)} languages")


if __name__ == "__main__":
    main()
