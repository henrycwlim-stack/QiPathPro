#!/usr/bin/env python3
"""Backtest Lab market data.

Downloads daily and 60-minute bars for the Backtest Lab instruments with yfinance, and writes one CSV per instrument
in exchange local time:

    <id>_1d.csv   Date,Open,High,Low,Close            (prices adjusted for splits and dividends)
    <id>_1h.csv   Datetime,Open,High,Low,Close        (last ~730 days, the free intraday limit; an ID=SYMBOL@Zone
                                                         pair is written in that zone's clock, used for commodities and FX)

The price data is written to a working folder and is not committed: Backtest Lab commits only the statistics it
derives. Run by .github/workflows/backtest.yml and backtest-live.yml; the instrument list comes from
`node tools/backtest.js symbols`.

    python tools/market_data.py --daily "GSPC=^GSPC,STI=^STI" --hourly "SPY=SPY" --out .cache/markets
    python tools/market_data.py ... --recent          # only the last few months, for scoring the live ledger
"""
import argparse
import os
import sys
import time


def pairs(s):
    out = []
    for item in (s or "").split(","):
        item = item.strip()
        if "=" in item:
            k, v = item.split("=", 1)
            out.append((k.strip(), v.strip()))
    return out


def fetch(yf, symbol, **kw):
    last = None
    for attempt in range(3):
        try:
            df = yf.Ticker(symbol).history(auto_adjust=True, actions=False, **kw)
            if df is not None and len(df):
                return df
            last = "no rows"
        except Exception as e:  # network hiccups and rate limits: wait and retry
            last = str(e)
        time.sleep(3 * (attempt + 1))
    print(f"  {symbol}: failed ({last})", file=sys.stderr)
    return None


def write(df, path, intraday, tz=None):
    if tz and intraday:
        df = df.tz_convert(tz)  # commodities and FX are read on Singapore time
    with open(path, "w") as f:
        f.write(("Datetime" if intraday else "Date") + ",Open,High,Low,Close\n")
        for ts, row in df.iterrows():
            # The index is already in the exchange's own time zone.
            t = ts.strftime("%Y-%m-%d %H:%M:%S") if intraday else ts.strftime("%Y-%m-%d")
            vals = [row.get("Open"), row.get("High"), row.get("Low"), row.get("Close")]
            if any(v is None or v != v for v in vals):
                continue
            f.write(t + "," + ",".join(f"{float(v):.6f}" for v in vals) + "\n")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--daily", default="")
    ap.add_argument("--hourly", default="")
    ap.add_argument("--start", default="1989-11-01")
    ap.add_argument("--out", default=".cache/markets")
    ap.add_argument("--recent", action="store_true", help="only recent months, for scoring live calls")
    a = ap.parse_args()

    import yfinance as yf

    os.makedirs(a.out, exist_ok=True)
    ok = 0
    for ident, sym in pairs(a.daily):
        df = fetch(yf, sym, period="6mo", interval="1d") if a.recent else fetch(yf, sym, start=a.start, interval="1d")
        if df is not None:
            write(df, os.path.join(a.out, f"{ident}_1d.csv"), False)
            print(f"  {ident} ({sym}) daily: {len(df)} bars, {df.index[0].date()} to {df.index[-1].date()}")
            ok += 1
        time.sleep(1)
    for ident, sym in pairs(a.hourly):
        sym, _, tz = sym.partition("@")  # ID=SYMBOL@Zone: write the bars in that zone's clock
        df = fetch(yf, sym, period="1mo" if a.recent else "730d", interval="60m")
        if df is not None:
            write(df, os.path.join(a.out, f"{ident}_1h.csv"), True, tz or None)
            print(f"  {ident} ({sym}) hourly: {len(df)} bars")
        time.sleep(1)
    if not ok:
        print("No daily data at all: the source may be unreachable from here.", file=sys.stderr)
        sys.exit(1)


if __name__ == "__main__":
    main()
