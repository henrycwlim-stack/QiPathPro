#!/usr/bin/env python3
"""World Events: the history test.

Do major world events cluster in Fire Horse (丙午) and Fire Goat (丁未) years, the "赤馬紅羊劫"? And does any year of
the 60-year cycle stand out, which is what "similar events every 60 years" would look like?

The events come from Wikidata, the open database behind Wikipedia, with no hand-picking: wars, revolutions,
rebellions and coups (by start), states and dynasties (by founding and by end), and earthquakes, eruptions, floods,
famines, epidemics and pandemics. "Major" is decided without looking at dates: an event counts when Wikipedia covers
it in at least 20 languages (10 and 40 are reported as checks). Run in GitHub Actions; writes data/history/events.csv
(Wikidata is CC0) and data/backtest/history.json.

Year labels before the Han dynasty are applied backwards, and nothing before 841 BC is precisely dated, so results
are reported by era. A date before 4 February belongs to the previous stem-branch year (the year pillar turns at
立春); a date known only to the year is taken as that year.
"""
import csv
import datetime as dt
import json
import math
import os
import re
import sys
import time
import urllib.parse
import urllib.request

ENDPOINT = "https://query.wikidata.org/sparql"
UA = "QiPathPro-HistoryTest/1.0 (https://github.com/henrycwlim-stack/QiPathPro; research use)"
OUT_CSV = os.path.join("data", "history", "events.csv")
OUT_JSON = os.path.join("data", "backtest", "history.json")
MIN_SITELINKS = 10          # fetched; the primary test uses 20, with 10 and 40 as checks
PRIMARY, CHECKS = 20, [10, 40]

STEMS = "甲乙丙丁戊己庚辛壬癸"
BRANCHES = "子丑寅卯辰巳午未申酉戌亥"
RED = {42, 43}              # 丙午 and 丁未 in the 60-year cycle (甲子 = 0)


def sparql(q, tries=3):
    body = urllib.parse.urlencode({"query": q, "format": "json"}).encode()
    last = None
    for i in range(tries):
        try:
            req = urllib.request.Request(ENDPOINT, data=body, headers={"User-Agent": UA, "Accept": "application/sparql-results+json",
                                                                         "Content-Type": "application/x-www-form-urlencoded"})
            with urllib.request.urlopen(req, timeout=300) as r:
                return json.loads(r.read().decode("utf-8"))["results"]["bindings"]
        except Exception as e:  # the public endpoint asks clients to back off and retry
            last = e
            time.sleep(20 * (i + 1))
    raise RuntimeError(str(last))


# Each group: (kind, category, classes, date property, follow one level of subclasses)
GROUPS = [
    ("war began", "war", ["Q198"], "P580", False),
    ("war began", "war", ["Q8465"], "P580", False),
    ("war began", "war", ["Q103495"], "P580", False),
    ("uprising began", "revolution", ["Q10931", "Q124734", "Q45382"], "P580", False),
    ("uprising", "revolution", ["Q10931", "Q124734", "Q45382"], "P585", False),
    ("state founded", "state", ["Q3024240", "Q164950"], "P571", False),
    ("state ended", "state", ["Q3024240", "Q164950"], "P576", False),
    ("disaster", "disaster", ["Q7944", "Q7692360", "Q8068", "Q168247", "Q44512", "Q12184"], "P585", False),
    ("disaster began", "disaster", ["Q7944", "Q7692360", "Q8068", "Q168247", "Q44512", "Q12184"], "P580", False),
    # Fires: anything that is an instance of fire (Q3196) or of a kind of fire (wildfire, conflagration, city fire, ...).
    ("fire", "fire", ["Q3196"], "P585", "all"),
    ("fire began", "fire", ["Q3196"], "P580", "all"),
]


def group_query(classes, prop, sub):
    vals = " ".join("wd:" + c for c in classes)
    if sub == "all":                       # the whole tree of kinds (fire → conflagration → urban fire → ...)
        cls = "?item wdt:P31 ?c . ?c wdt:P279* ?cls ."
    else:
        cls = "?item wdt:P31 ?c . ?c wdt:P279? ?cls ." if sub else "?item wdt:P31 ?cls . BIND(?cls AS ?c)"
    return f"""SELECT ?item ?itemLabel ?cls ?c ?cLabel ?sl ?t ?prec ?cont ?countryLabel ?icont WHERE {{
  VALUES ?cls {{ {vals} }}
  {cls}
  ?item wikibase:sitelinks ?sl . FILTER(?sl >= {MIN_SITELINKS})
  ?item p:{prop} ?st . ?st psv:{prop} ?v . ?v wikibase:timeValue ?t ; wikibase:timePrecision ?prec . FILTER(?prec >= 9)
  OPTIONAL {{ ?item wdt:P30 ?icont }}
  OPTIONAL {{ ?item wdt:P17 ?country . OPTIONAL {{ ?country wdt:P30 ?cont }} }}
  SERVICE wikibase:label {{ bd:serviceParam wikibase:language "en". }}
}}"""


def year_convention():
    """How the query service writes BC years: Julius Caesar died in 44 BC, which is -43 in astronomical numbering
    (1 BC = year 0) and -44 in historical numbering."""
    rows = sparql("SELECT ?d WHERE { wd:Q1048 wdt:P570 ?d }")
    y = int(re.match(r"^(-?\d+)", rows[0]["d"]["value"]).group(1))
    if y == -43:
        return "astronomical", 0
    if y == -44:
        return "historical", 1
    raise RuntimeError(f"Unexpected year for 44 BC: {y}")


def parse_time(s, prec, shift):
    m = re.match(r"^([+-]?\d+)-(\d\d)-(\d\d)", s)
    y, mo, d = int(m.group(1)), int(m.group(2)), int(m.group(3))
    if y < 0:
        y += shift                       # to astronomical numbering (1 BC = 0)
    return y, mo, d


def gz_index(ay):
    return (ay - 4) % 60


def gz_name(i):
    return STEMS[i % 10] + BRANCHES[i % 12]


def label_year(ay):
    return f"{ay} AD" if ay > 0 else f"{1 - ay} BC"


CHINA = re.compile(r"\b(China|Chinese|Taiping|Manchukuo)\b|^(Later |Northern |Southern |Eastern |Western |Former |Great )?"
                   r"(Qin|Han|Xin|Shu Han|Shu|Wu|Cao Wei|Wei|Jin|Song|Qi|Liang|Chen|Sui|Tang|Zhou|Liao|Western Xia|Xia|Yuan|Ming|Qing|Shang)"
                   r"( dynasty| state| Kingdom)?$")
EUROPE, NAMERICA, ASIA = "Q46", "Q49", "Q48"


def region_of(rec):
    names = [rec["label"]] + sorted(rec["countries"])
    if any(CHINA.search(n or "") for n in names):
        return "China"
    conts = rec["conts"]
    if EUROPE in conts or NAMERICA in conts:
        return "West"
    if conts:
        return "Other"
    return "Unknown"


def binom_sf(k, n, p):
    """P(X >= k) for X ~ Binomial(n, p), in log space for large n."""
    if k <= 0:
        return 1.0
    if k > n:
        return 0.0
    lp, lq = math.log(p), math.log1p(-p)
    terms = [math.lgamma(n + 1) - math.lgamma(j + 1) - math.lgamma(n - j + 1) + j * lp + (n - j) * lq for j in range(k, n + 1)]
    m = max(terms)
    return min(1.0, math.exp(m) * sum(math.exp(t - m) for t in terms))


def chi2_sf(x, k):
    """Upper tail of the chi-square distribution with k degrees of freedom (regularised gamma, series/continued fraction)."""
    a, x2 = k / 2.0, x / 2.0
    if x2 <= 0:
        return 1.0
    gln = math.lgamma(a)
    if x2 < a + 1:
        s, term, ap = 1.0 / a, 1.0 / a, a
        for _ in range(1000):
            ap += 1
            term *= x2 / ap
            s += term
            if abs(term) < abs(s) * 1e-12:
                break
        return max(0.0, 1.0 - s * math.exp(-x2 + a * math.log(x2) - gln))
    b, c, d = x2 + 1 - a, 1e300, 1.0 / (x2 + 1 - a)
    h = d
    for i in range(1, 1000):
        an = -i * (i - a)
        b += 2
        d = an * d + b
        d = 1e-300 if abs(d) < 1e-300 else d
        c = b + an / c
        c = 1e-300 if abs(c) < 1e-300 else c
        d = 1.0 / d
        dl = d * c
        h *= dl
        if abs(dl - 1) < 1e-12:
            break
    return min(1.0, math.exp(-x2 + a * math.log(x2) - gln) * h)


def round_year(ay):
    """A round-number year (ending in 00 or 50, BC or AD) before 1500: usually an estimate, not a recorded date."""
    hy = ay if ay > 0 else 1 - ay
    return ay < 1500 and hy % 50 == 0


def test(events, label):
    """The Red Sheep test and the any-year-of-the-cycle test. The unit is the year: a year with any major event counts
    once, because events bunch (1918 alone ends one empire after another), so counting events would treat one busy
    year as many independent hits. Events are reported alongside."""
    n = len(events)
    if n == 0:
        return {"label": label, "n": 0}
    ev = [0] * 60
    years = {}
    for e in events:
        ev[e["gz"]] += 1
        years[e["gzYear"]] = e["gz"]
    counts = [0] * 60
    for g in years.values():
        counts[g] += 1
    ny = len(years)
    k = counts[42] + counts[43]
    exp = ny * 2 / 60
    chi = sum((c - ny / 60) ** 2 / (ny / 60) for c in counts)
    p_each = [binom_sf(c, ny, 1 / 60) for c in counts]
    top = min(range(60), key=lambda i: p_each[i])
    kev = ev[42] + ev[43]
    return {"label": label, "n": n, "years": ny, "red": k, "expected": round(exp, 2), "ratio": round(k / exp, 3) if exp else None,
            "share": round(k / ny, 4), "p": round(binom_sf(k, ny, 2 / 60), 4),
            "redEvents": kev, "expectedEvents": round(n * 2 / 60, 2), "pEvents": round(binom_sf(kev, n, 2 / 60), 4),
            "chi2": round(chi, 2), "pUniform": round(chi2_sf(chi, 59), 4),
            "topYear": gz_name(top), "topCount": counts[top], "topExpected": round(ny / 60, 2),
            "pTop": round(min(1.0, 60 * p_each[top]), 4), "counts": counts}


# ---- 三元九運: the changes of Xuan Kong period, every 20 years at 立春 (Period 1 began 1864, Period 9 in 2024) ----
def hypergeom_sf(k, N, K, n):
    """P(X >= k) for X ~ Hypergeometric(population N, K successes, n drawn)."""
    def lc(a, b):
        return math.lgamma(a + 1) - math.lgamma(b + 1) - math.lgamma(a - b + 1)
    tot = lc(N, n)
    return min(1.0, sum(math.exp(lc(K, j) + lc(N - K, n - j) - tot) for j in range(max(k, 0), min(K, n) + 1)))


def period_test(events, label, first, last, step=20, anchor=1864, half=1):
    """Years within `half` of a period change (anchor + k*step) against all other years from `first` to `last`.
    Two measures: events per year (the size of what happened) and the share of years with any major event (robust to
    one busy year). The chance comparison shifts the changes by every other offset within the cycle, so the long rise
    in recorded events affects the real and shifted windows alike."""
    per = {}
    for e in events:
        y = e["gzYear"]
        if first <= y <= last:
            per[y] = per.get(y, 0) + 1
    years = list(range(first, last + 1))

    def stat(shift):
        win = set(y for y in years if (y - anchor - shift + half) % step <= 2 * half)
        a = [per.get(y, 0) for y in years if y in win]
        b = [per.get(y, 0) for y in years if y not in win]
        ka = sum(1 for v in a if v)
        kb = sum(1 for v in b if v)
        ra = sum(a) / len(a) if a else 0
        rb = sum(b) / len(b) if b else 0
        return ra, rb, ka, len(a), kb, len(b)
    ra, rb, ka, na, kb, nb = stat(0)
    shifted = [stat(s) for s in range(step)]
    ratio = lambda t: (t[0] / t[1]) if t[1] else 0
    share = lambda t: (t[2] / t[3]) if t[3] else 0
    p_rate = sum(1 for t in shifted if ratio(t) >= ratio(shifted[0]) - 1e-12) / step
    p_share = sum(1 for t in shifted if share(t) >= share(shifted[0]) - 1e-12) / step
    changes = [y for y in years if (y - anchor) % step == 0]
    detail = []
    for c in changes:
        ws = [y for y in range(c - half, c + half + 1) if first <= y <= last]
        evs = sorted([e for e in events if e["gzYear"] in ws], key=lambda e: -e["sl"])
        detail.append({"year": c, "events": len(evs), "top": [{"l": e["label"], "y": label_year(e["gzYear"]), "sl": e["sl"]} for e in evs[:4]]})
    return {"label": label, "first": label_year(first), "last": label_year(last), "changes": len(changes), "half": half,
            "winYears": na, "otherYears": nb, "rateWin": round(ra, 3), "rateOther": round(rb, 3), "ratio": round(ra / rb, 3) if rb else None,
            "pRate": round(p_rate, 3), "shareWin": round(ka / na, 3) if na else None, "shareOther": round(kb / nb, 3) if nb else None,
            "pShare": round(hypergeom_sf(ka, na + nb, ka + kb, na), 4), "pShareShift": round(p_share, 3),
            "shiftRatios": [round(ratio(t), 3) for t in shifted], "detail": detail}


def main():
    report = []
    try:
        conv, shift = year_convention()
        report.append(f"BC years from the query service use {conv} numbering")
    except Exception as e:
        print(f"Could not establish the BC year convention: {e}", file=sys.stderr)
        sys.exit(1)
    recs = {}
    for kind, cat, classes, prop, sub in GROUPS:
        try:
            rows = sparql(group_query(classes, prop, sub))
        except Exception as e:
            report.append(f"{kind} ({prop}): FAILED ({e})")
            continue
        per, kinds = {}, {}
        for r in rows:
            qid = r["item"]["value"].rsplit("/", 1)[1]
            ay, mo, d = parse_time(r["t"]["value"], int(r["prec"]["value"]), shift)
            prec = int(r["prec"]["value"])
            rec = recs.get((qid, kind))
            if rec is None:
                rec = recs[(qid, kind)] = {"qid": qid, "label": r.get("itemLabel", {}).get("value", qid), "kind": kind, "cat": cat,
                                           "sl": int(r["sl"]["value"]), "ay": ay, "mo": mo, "d": d, "prec": prec, "countries": set(), "conts": set()}
            elif (ay, mo, d) < (rec["ay"], rec["mo"], rec["d"]):
                rec.update({"ay": ay, "mo": mo, "d": d, "prec": prec})   # several values: keep the earliest
            if "countryLabel" in r:
                rec["countries"].add(r["countryLabel"]["value"])
            for f in ("cont", "icont"):
                if f in r:
                    rec["conts"].add(r[f]["value"].rsplit("/", 1)[1])
            cl = r["cls"]["value"].rsplit("/", 1)[1]
            per[cl] = per.get(cl, 0) + 1
            if cat == "fire":
                kl = r.get("cLabel", {}).get("value", "?")
                kinds[kl] = kinds.get(kl, 0) + 1
        report.append(f"{kind} ({prop}): {len(rows)} rows; by class {per}" + (f"; kinds {dict(sorted(kinds.items(), key=lambda x: -x[1])[:25])}" if kinds else ""))
        time.sleep(5)
    # Merge "uprising" and "uprising began", "disaster" and "disaster began": one event per item, its earliest date.
    merged = {}
    for (qid, kind), rec in recs.items():
        base = {"war began": "war began", "uprising began": "uprising", "uprising": "uprising", "state founded": "state founded",
                "state ended": "state ended", "disaster": "disaster", "disaster began": "disaster", "fire": "fire", "fire began": "fire"}[kind]
        k = (qid, base)
        if k not in merged or (rec["ay"], rec["mo"], rec["d"]) < (merged[k]["ay"], merged[k]["mo"], merged[k]["d"]):
            merged[k] = dict(rec, kind=base)
    events = []
    for rec in merged.values():
        ay = rec["ay"]
        # The year pillar turns at 立春 (about 4 February): earlier dates belong to the previous stem-branch year.
        if rec["prec"] >= 11 and (rec["mo"] == 1 or (rec["mo"] == 2 and rec["d"] < 4)):
            ay -= 1
        elif rec["prec"] == 10 and rec["mo"] == 1:
            ay -= 1
        if ay >= dt.date.today().year:     # the current year is not over (and 2026 is itself a 丙午 year)
            continue
        rec["gzYear"] = ay
        rec["gz"] = gz_index(ay)
        rec["region"] = region_of(rec)
        events.append(rec)
    events.sort(key=lambda e: (e["gzYear"], -e["sl"]))
    os.makedirs(os.path.dirname(OUT_CSV), exist_ok=True)
    with open(OUT_CSV, "w", newline="", encoding="utf-8") as f:
        w = csv.writer(f)
        w.writerow(["qid", "label", "kind", "category", "year", "stem_branch", "precision", "sitelinks", "region", "countries", "date"])
        for e in events:
            w.writerow([e["qid"], e["label"], e["kind"], e["cat"], label_year(e["gzYear"]), gz_name(e["gz"]), e["prec"], e["sl"], e["region"], "; ".join(sorted(e["countries"])),
                        f"{e['ay']:04d}-{e['mo']:02d}-{e['d']:02d}" if e["prec"] >= 11 and e["ay"] > 0 else ""])

    def pick(th, cat=None, region=None, era=None, noround=False):
        out = []
        for e in events:
            if noround and round_year(e["gzYear"]):
                continue
            if e["sl"] < th or (cat and e["cat"] != cat) or (region and e["region"] != region):
                continue
            y = e["gzYear"]
            if era == "pre841" and not y < -840:
                continue
            if era == "841bc-ad1" and not (-840 <= y <= 0):
                continue
            if era == "1-1500" and not (1 <= y <= 1500):
                continue
            if era == "1501-1900" and not (1501 <= y <= 1900):
                continue
            if era == "1901-" and not y >= 1901:
                continue
            out.append(e)
        return out

    tests = {"primary": test(pick(PRIMARY), f"All events, Wikipedia in {PRIMARY}+ languages")}
    tests["checks"] = [test(pick(th), f"All events, {th}+ languages") for th in CHECKS] + \
        [test(pick(PRIMARY, noround=True), "Without round-number years before 1500")]
    tests["byCategory"] = [test(pick(PRIMARY, cat=c), lab) for c, lab in
                           (("war", "Wars"), ("revolution", "Revolutions, rebellions and coups"), ("state", "States and dynasties founded or ended"), ("disaster", "Disasters and epidemics"), ("fire", "Fires"))]
    # Fires are few, so they are also tested at the 10-language threshold, and from 1500 on (older fires are rarely dated).
    tests["fires"] = [test(pick(PRIMARY, cat="fire"), f"Fires, {PRIMARY}+ languages"), test(pick(10, cat="fire"), "Fires, 10+ languages"),
                      test([e for e in pick(10, cat="fire") if e["gzYear"] >= 1500], "Fires since 1500, 10+ languages")]
    tests["byRegion"] = [test(pick(PRIMARY, region=r), lab) for r, lab in (("China", "China"), ("West", "Europe and North America"), ("Other", "Elsewhere"))]
    tests["byEra"] = [test(pick(PRIMARY, era=e), lab) for e, lab in
                      (("pre841", "Before 841 BC (no reliable dates)"), ("841bc-ad1", "841 BC to 1 BC"), ("1-1500", "AD 1 to 1500"), ("1501-1900", "1501 to 1900"), ("1901-", "1901 to today"))]
    tests["chinaStates"] = test(pick(PRIMARY, cat="state", region="China"), "Chinese states and dynasties founded or ended")

    # The changes of period: years within one of a change (the year before, of and after), and the change year alone.
    prim20 = pick(PRIMARY)
    tests["periods"] = [
        period_test(prim20, "Period 1 to Period 9 (1864 to 2024)", 1863, 2025),
        period_test(prim20, "Period 1 to Period 9, change year only", 1864, 2025, half=0),
        period_test(pick(10), "Period 1 to Period 9, 10+ languages", 1863, 2025),
        period_test(prim20, "Every change of period since AD 4", 3, 2025),
        period_test([e for e in prim20 if e["cat"] in ("war", "revolution")], "Wars and uprisings, every change since AD 4", 3, 2025),
        period_test([e for e in prim20 if e["cat"] in ("disaster", "fire")], "Disasters and fires, every change since AD 4", 3, 2025),
        # The latest years are the most heavily covered on Wikipedia, and the start of Period 9 (2024) sits in them.
        period_test([e for e in prim20 if e["cat"] in ("disaster", "fire")], "Disasters and fires, every change since AD 4, before 2023", 3, 2022),
        period_test(prim20, "Every change of period since AD 4, before 2023", 3, 2022),
        period_test(prim20, "Changes of 元 (every 180 years: 1864, 1684, 1504, ...)", 3, 2025, step=180),
    ]

    def brief(e):
        return {"q": e["qid"], "l": e["label"], "k": e["kind"], "y": label_year(e["gzYear"]), "gz": gz_name(e["gz"]), "sl": e["sl"], "r": e["region"]}
    prim = pick(PRIMARY)
    hits = sorted([e for e in prim if e["gz"] in RED], key=lambda e: -e["sl"])
    fire_all = sorted(pick(10, cat="fire"), key=lambda e: -e["sl"])
    biggest = sorted(prim, key=lambda e: -e["sl"])[:40]
    out = {"kind": "history", "generatedAt": dt.datetime.utcnow().isoformat() + "Z", "source": "Wikidata (CC0)", "report": report,
           "events": len(events), "primaryThreshold": PRIMARY, "tests": tests,
           "hits": [brief(e) for e in hits[:60]], "fireList": [brief(e) for e in fire_all[:80]], "biggest": [brief(e) for e in biggest],
           "notes": ["Events and the threshold for 'major' (Wikipedia articles in at least 20 languages) were fixed before any year was checked.",
                     "Stem-branch years before the Han dynasty are applied backwards, and nothing before 841 BC is precisely dated.",
                     "A date before 4 February belongs to the previous stem-branch year; a date known only to the year is taken as that year, so a few early-year events may sit one year late.",
                     "By chance, 2 years in every 60 (3.3%) are Fire Horse or Fire Goat years.",
                     "Changes of period (三元九運) fall every 20 years at 立春 from 1864; the window is the year before, of and after each change.",
                     "The unit is the year: a year with any major event counts once, because events bunch in busy years.",
                     "Old dates are often round-number estimates (1200 BC, 1500 BC), which fall on the same years of the cycle; a check leaves them out.",
                     "The current year is left out until it is over."]}
    os.makedirs(os.path.dirname(OUT_JSON), exist_ok=True)
    with open(OUT_JSON, "w", encoding="utf-8") as f:
        json.dump(out, f, ensure_ascii=False)
    print("\n".join(report))
    p = tests["primary"]
    print(f"{len(events)} events; primary: {p.get('red')} of {p.get('years')} years with events are 丙午/丁未, expected {p.get('expected')}, p {p.get('p')}; "
          f"any year of the cycle: chi2 p {p.get('pUniform')}, top {p.get('topYear')} p {p.get('pTop')}")


if __name__ == "__main__":
    main()
