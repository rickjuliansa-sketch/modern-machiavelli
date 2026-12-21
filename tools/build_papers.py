#!/usr/bin/env python3
"""Build papers.json for the Modern Machiavelli reading app.

Reads every weekly paper (YYYY-MM-DD_<slug>_v*.md), pulls out the title,
epigraph, one-line summary and research cut-off, and writes papers.json at
the repository root: one JSON array, one paper per line, newest first.
Run it after each new Tuesday paper, then commit and push papers.json.

Usage: python3 tools/build_papers.py [weekly_dir] [out_file]
  weekly_dir defaults to /mnt/project-files/papers/weekly
"""
import json
import pathlib
import re
import sys

REPO = pathlib.Path(__file__).resolve().parent.parent
WEEKLY = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else pathlib.Path("/mnt/project-files/papers/weekly")
OUT = pathlib.Path(sys.argv[2]) if len(sys.argv) > 2 else REPO / "papers.json"

NAME = re.compile(r"^(\d{4}-\d{2}-\d{2})_(.+?)_v(\d+)(?:_[A-Z]+)?\.md$")


def parse(path):
    m = NAME.match(path.name)
    date, slug, ver = m.group(1), m.group(2), int(m.group(3))
    lines = path.read_text(encoding="utf-8").splitlines()

    title, quote, quote_by, summary, cutoff, note = "", [], "", "", "", ""
    body_start = 0
    i = 0
    while i < len(lines):
        ln = lines[i].strip()
        if not title and ln.startswith("# "):
            title = ln[2:].strip()
        elif ln.startswith(">") and not summary:
            text = ln.lstrip("> ").strip()
            if text.startswith("—") or text.startswith("-- "):
                quote_by = text.lstrip("—- ").strip()
            elif text:
                quote.append(text)
        elif ln.startswith("**In one line:**"):
            summary = ln.replace("**In one line:**", "").strip()
        elif ln.startswith("*Modern Machiavelli weekly paper"):
            c = re.search(r"Research cut-off ([^.]+)\.", ln)
            cutoff = c.group(1).strip() if c else ""
            # Keep anything paper-specific (e.g. a legal-sensitivity warning).
            rest = re.sub(r"^\*Modern Machiavelli weekly paper[^.]*\.\s*", "", ln)
            rest = re.sub(r"Research cut-off [^.]+\.\s*", "", rest)
            rest = re.sub(r"Not for submission as Rick's writing\.\s*", "", rest)
            note = rest.rstrip("*").strip()
            body_start = i + 1
            break
        i += 1

    body = lines[body_start:]
    # Drop the journal "Publication path" box (not relevant to readers).
    for j, ln in enumerate(body):
        if ln.strip().startswith("> **Publication path"):
            k = j
            while k > 0 and body[k - 1].strip() in ("", "---"):
                k -= 1
            body = body[:k]
            break
    body = [l for l in body if not l.startswith("*Evidence tags:")]
    md = re.sub(r"^(\s*---\s*\n)+", "", "\n".join(body).strip() + "\n")
    main = md.split("\n## Sources")[0]
    words = len(re.findall(r"[A-Za-z0-9'’-]+", main))

    return {
        "id": date,
        "date": date,
        "slug": slug,
        "version": ver,
        "title": title,
        "quote": " ".join(quote),
        "quoteBy": quote_by,
        "summary": summary,
        "cutoff": cutoff,
        "note": note,
        "words": words,
        "body": md,
    }


SUMMARIES = REPO / "data" / "summaries.json"
FORECASTS = REPO / "data" / "forecasts.json"


def two_minute(md):
    """Parse an optional '## Two-minute summary' section written by the paper routine:
    first paragraph = bottom line, '- ' bullets = key points, a line starting 'Watch:' = what to watch,
    'Tags:', 'Region:', 'Countries:' lines = metadata (comma-separated)."""
    m = re.search(r"^## Two-minute summary\s*\n(.*?)(?=^## |\Z)", md, re.S | re.M)
    if not m:
        return None, md
    block, out = m.group(1), {"points": []}
    for ln in block.strip().splitlines():
        t = ln.strip()
        if t.startswith(("- ", "* ")):
            out["points"].append(t[2:].strip())
        elif t.lower().startswith("watch:"):
            out["watch"] = t[6:].strip()
        elif t.lower().startswith(("tags:", "region:", "countries:")):
            k, v = t.split(":", 1)
            vals = [x.strip() for x in v.split(",") if x.strip()]
            out[k.lower()] = vals if k.lower() != "region" else v.strip()
        elif t and "bluf" not in out:
            out["bluf"] = t
    return out, md[: m.start()] + md[m.end():]


def forecasts_from(d):
    fc = re.search(r"\*\*Forecast \(logged\):\*\*\s*(.+?)Probability (\d+)%", d["body"], re.S)
    if not fc:
        return None
    return {"id": "F-" + d["date"], "paper": d["date"], "q": fc.group(1).strip().rstrip("."),
            "p": int(fc.group(2)), "due": None, "dueText": "", "outcome": None, "resolved": None}


def main():
    latest = {}
    for p in sorted(WEEKLY.glob("*.md")):
        if NAME.match(p.name):
            d = parse(p)
            if d["date"] not in latest or d["version"] > latest[d["date"]]["version"]:
                latest[d["date"]] = d
    papers = sorted(latest.values(), key=lambda d: d["date"], reverse=True)
    sums = json.loads(SUMMARIES.read_text(encoding="utf-8")) if SUMMARIES.exists() else {}
    fcs = json.loads(FORECASTS.read_text(encoding="utf-8")) if FORECASTS.exists() else []
    known = {f["id"] for f in fcs}
    for d in papers:
        parsed, d["body"] = two_minute(d["body"])
        sm = parsed or sums.get(d["date"], {})
        d["summary"] = {k: sm.get(k) for k in ("bluf", "points", "watch", "note")}
        d["tags"] = sm.get("tags", [])
        d["region"] = sm.get("region", "")
        d["countries"] = sm.get("countries", [])
        f = forecasts_from(d)
        if f:
            d["forecast"] = f["id"]
            if f["id"] not in known:
                fcs.append(f)
                known.add(f["id"])
    FORECASTS.write_text(json.dumps(fcs, ensure_ascii=False, indent=1), encoding="utf-8")
    OUT.write_text(
        "[\n" + ",\n".join(json.dumps(d, ensure_ascii=False) for d in papers) + "\n]\n",
        encoding="utf-8",
    )
    print(f"Wrote {OUT} with {len(papers)} papers:")
    for d in papers:
        print(f"  {d['date']}  {d['words']:>5} words  {d['title'][:70]}")


if __name__ == "__main__":
    main()
