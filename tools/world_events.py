#!/usr/bin/env python3
"""World Events catalogue.

Builds data/events/catalogue.csv from public sources, run in GitHub Actions (the app's WebView and this repo's
sandbox cannot reach them), and merges the hand-curated data/events/curated.csv.

  Earthquakes      USGS earthquake catalogue, magnitude 7.0 and above since 1990, tagged to a country from the
                   place name, and to the world
  Rate decisions   FRED daily series: the Fed funds target (DFEDTAR, then the upper bound DFEDTARU), the ECB deposit
                   facility rate (ECBDFR, for France); the Bank of England Bank Rate (IUDBEDR) from the Bank's own
                   database
  US data          With a FRED_API_KEY secret: CPI and payrolls from ALFRED, dated by their first release, with each
                   month's change taken within that release; kept when it was unusually far from the previous year's
                   median change (beyond the top-fifth cut-off of the previous five years)

Market turmoil (VIX spikes, oil shocks) is derived from market data in tools/backtest.js. Each event is dated by the
day the world learned of it, in UTC; a source that fails is skipped and reported, never guessed.

Columns: date,time_utc,countries,category,title,severity,source
"""
import csv
import datetime as dt
import io
import json
import os
import re
import sys
import urllib.request

OUT = os.path.join("data", "events", "catalogue.csv")
CURATED = os.path.join("data", "events", "curated.csv")
START = "1990-01-01"
UA = {"User-Agent": "QiPathPro-WorldEvents/1.0 (github.com/henrycwlim-stack/QiPathPro)"}


def get(url, timeout=60):
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return r.read().decode("utf-8", "replace")


US_STATES = ["alaska", "california", "hawaii", "oregon", "washington", "nevada", "idaho", "montana", "puerto rico",
             "guam", "northern mariana", "american samoa", "aleutian"]


def country_of(place):
    p = (place or "").lower()
    tags = []
    if "japan" in p or "izu islands" in p or "bonin islands" in p or "ryukyu" in p:
        tags.append("JP")
    if re.search(r"\bindia\b", p) or "andaman" in p or "nicobar" in p:
        tags.append("IN")
    if "russia" in p or "kuril" in p or "kamchatka" in p or "komandorsk" in p:
        tags.append("RU")
    if "saudi" in p:
        tags.append("SA")
    if "france" in p:
        tags.append("FR")
    if "united kingdom" in p:
        tags.append("UK")
    if any(s in p for s in US_STATES) or p.endswith(", ak") or p.endswith(", ca") or p.endswith(", hi"):
        tags.append("US")
    return tags


def usgs():
    end = dt.date.today().isoformat()
    url = ("https://earthquake.usgs.gov/fdsnws/event/1/query?format=csv&orderby=time-asc&minmagnitude=7"
           f"&starttime={START}&endtime={end}")
    rows = list(csv.DictReader(io.StringIO(get(url, 120))))
    out = []
    for r in rows:
        t = r.get("time", "")
        if len(t) < 16:
            continue
        mag = float(r.get("mag") or 0)
        out.append({"date": t[:10], "time_utc": t[11:16], "countries": ";".join(country_of(r.get("place")) + ["WORLD"]),
                    "category": "nature", "title": f"Magnitude {mag:.1f} earthquake, {r.get('place', '').strip()}",
                    "severity": f"{mag:.1f}", "source": "USGS"})
    return out


def fred_daily(series):
    txt = get(f"https://fred.stlouisfed.org/graph/fredgraph.csv?id={series}", 60)
    rows = []
    for r in csv.reader(io.StringIO(txt)):
        if len(r) < 2 or not re.match(r"\d{4}-\d{2}-\d{2}", r[0]):
            continue
        try:
            rows.append((r[0], float(r[1])))
        except ValueError:
            continue
    return rows


def changes(rows, label, countries, since=START, until="9999-12-31"):
    out, prev = [], None
    for d, v in rows:
        if prev is not None and v != prev and since <= d <= until:
            step = v - prev
            out.append({"date": d, "time_utc": "", "countries": countries, "category": "policy",
                        "title": f"{label} {'raised' if step > 0 else 'cut'} by {abs(step):.2f} points to {v:.2f}%",
                        "severity": f"{abs(step):.2f}", "source": "FRED"})
        prev = v
    return out


def fed():
    old = fred_daily("DFEDTAR")
    new = fred_daily("DFEDTARU")
    return changes(old, "Fed funds target", "US;WORLD", until="2008-12-15") + changes(new, "Fed funds target (upper bound)", "US;WORLD", since="2008-12-17")


def ecb():
    return changes(fred_daily("ECBDFR"), "ECB deposit facility rate", "FR")


def boe():
    url = ("https://www.bankofengland.co.uk/boeapps/database/_iadb-fromshowcolumns.asp?csv.x=yes&Datefrom=01/Jan/1990"
           "&Dateto=now&SeriesCodes=IUDBEDR&CSVF=TN&UsingCodes=Y&VPD=Y&VFD=N")
    txt = get(url, 60)
    rows = []
    for r in csv.reader(io.StringIO(txt)):
        if len(r) < 2:
            continue
        try:
            d = dt.datetime.strptime(r[0].strip(), "%d %b %Y").date().isoformat()
            rows.append((d, float(r[1])))
        except ValueError:
            continue
    rows.sort()
    return changes(rows, "Bank of England Bank Rate", "UK")


def alfred(series, label, key, pct):
    """Monthly changes as first published. Each month's change compares it with the previous month as both stood in
    that same release, so annual benchmark and seasonal revisions are not mistaken for a month's change."""
    url = (f"https://api.stlouisfed.org/fred/series/observations?series_id={series}&api_key={key}&file_type=json"
           "&output_type=1&realtime_start=1990-01-01&realtime_end=9999-12-31&limit=100000")
    obs = json.loads(get(url, 120)).get("observations", [])
    by = {}
    for o in obs:
        try:
            row = (o["realtime_start"], o["realtime_end"], float(o["value"]))  # "." marks a missing value
        except (ValueError, KeyError):
            continue
        by.setdefault(o["date"], []).append(row)
    months = sorted(by)
    ch = []
    for i in range(1, len(months)):
        t, prev = months[i], months[i - 1]
        first = min(by[t], key=lambda v: v[0])            # the first release of month t
        rel = first[0]
        # Only genuine first releases: published 20 to 100 days after the month began (the upper end allows for
        # releases delayed by government shutdowns). Months older than ALFRED's stored history show the date that
        # history begins (or the query's start) as their "first release", and are left out.
        lag = (dt.date.fromisoformat(rel) - dt.date.fromisoformat(t)).days
        if not 20 <= lag <= 100:
            continue
        same = [v for v in by[prev] if v[0] <= rel <= v[1]]  # month t-1 as it stood in that release
        if not same:
            continue
        a, b = same[0][2], first[2]
        if a == 0:
            continue
        ch.append((t, rel, (b / a - 1) * 100 if pct else b - a))
    # "Unusual" is measured against the median change of the previous 12 months, not the average: one extreme month
    # (April 2020's payrolls) would otherwise drag the average so far that every month after it looked unusual.
    med = lambda xs: sorted(xs)[len(xs) // 2]
    out = []
    for i in range(12, len(ch)):
        centre = med([c[2] for c in ch[i - 12:i]])
        dev = [abs(ch[j][2] - med([c[2] for c in ch[j - 12:j]])) for j in range(max(12, i - 60), i)]
        cut = sorted(dev)[int(len(dev) * 0.8)] if len(dev) >= 20 else None
        d = abs(ch[i][2] - centre)
        if cut is not None and d > cut and ch[i][1] >= START:
            out.append({"date": ch[i][1], "time_utc": "13:30", "countries": "US;WORLD", "category": "economy",
                        "title": f"{label} for {ch[i][0][:7]}: {ch[i][2]:+.2f}{'%' if pct else 'k'} as first published (unusually far from the past year's typical change)",
                        "severity": f"{d:.2f}", "source": "ALFRED"})
    return out


def curated():
    out = []
    with open(CURATED, encoding="utf-8") as f:
        for r in csv.DictReader(f):
            out.append({"date": r["date"], "time_utc": "", "countries": r["countries"], "category": r["category"],
                        "title": r["title"], "severity": "", "source": "curated: " + r["ref"]})
    return out


def main():
    events, report = [], []
    sources = [("USGS earthquakes", usgs), ("Fed rate decisions", fed), ("ECB rate decisions", ecb), ("Bank of England rate decisions", boe)]
    key = os.environ.get("FRED_API_KEY", "").strip()
    if key:
        sources.append(("US CPI releases", lambda: alfred("CPIAUCSL", "US CPI", key, True)))
        sources.append(("US payrolls releases", lambda: alfred("PAYEMS", "US payrolls", key, False)))
    else:
        report.append("US CPI and payrolls: skipped (add a FRED_API_KEY repository secret to include them)")
    for name, fn in sources:
        try:
            got = fn()
            events += got
            report.append(f"{name}: {len(got)}")
        except Exception as e:  # a source that fails is skipped and reported, never guessed
            report.append(f"{name}: FAILED ({e})")
    cur = curated()
    events += cur
    report.append(f"Curated: {len(cur)}")
    events.sort(key=lambda e: (e["date"], e["time_utc"], e["title"]))
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, "w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=["date", "time_utc", "countries", "category", "title", "severity", "source"])
        w.writeheader()
        w.writerows(events)
    with open(os.path.join("data", "events", "sources.json"), "w") as f:
        json.dump({"generatedAt": dt.datetime.utcnow().isoformat() + "Z", "report": report, "events": len(events)}, f, indent=1)
    print("\n".join(report))
    print(f"{len(events)} events written to {OUT}")
    if len(events) <= len(cur):
        print("Only the curated list was available.", file=sys.stderr)


if __name__ == "__main__":
    main()
