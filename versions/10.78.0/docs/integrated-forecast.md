# Integrated Forecast — design and backtest

Strategy › Ask › Integrated Forecast. Engine: `www/js/iforecast.js`. Screen: `renderIForecast` in `www/js/app.js`.
Backtest: `tools/forecast_backtest.js`, results in `data/backtest/forecast.json`, Elo ratings in `data/forecast/elo.json`.
Based on "Integrated Forecast Module Architecture v2" (sequential hierarchical gating across eight tiers).

## Flow

1. **Ask.** The person types the question in their own words.
2. **Sharpen (Gen-AI).** The AI rewrites it precisely and fills in what it can for the 5 Ws and 1 H:
   - **Who:** the host (whoever holds the ground, or the asker) and the guest (the challenger, the counterparty or the matter).
   - **What:** what counts as success.
   - **When:** the date, the local time and UTC offset, and how far ahead to look.
   - **Where:** the venue, and each side's base, with coordinates.
   - **Why and how:** what is at stake and what can still be decided.

   It then asks up to four questions about whatever is still missing. The person answers, and it sharpens again until
   the question is ready. Without an AI key, the same 5W1H form is filled in by hand.
3. **Read.** Eight tiers each give a score from −2 to +2 for the host. A tier that cannot be computed honestly is
   left out, and the weights are renormalised over the rest. Tiers that cannot be computed:
   - BaZi, when there is no birth or founding date for either side;
   - Zi Wei, when the asker is not a party;
   - Xuan Kong, when there are no coordinates;
   - Liu Yao and Mei Hua, when there is no exact time.
4. **Answer (Gen-AI).** A plain-English answer in client or practitioner wording:
   - the five Ws and one H;
   - a timeline;
   - exact trigger days and hours;
   - the directions to use and to avoid;
   - the posture;
   - the main risk.

   For a sports contest, an Elo form check is shown next to it.
5. **Follow up.** Tap Who, What, When, Where, Why or How, or type a question. The AI answers from the same reading. It
   does not recompute.

## Tiers

| Tier | Method | Host against guest | Computed from |
|---|---|---|---|
| 1 | Taiyi 太乙 (金鏡 count) | the year and month host-guest lean (month 60%, year 40%) | date |
| 2 | Qi Zheng Si Yu 七政四餘 | real planets on the host's branch (the day) and the guest's branch (the hour, or the month) | date, planet tables 1900–2100 |
| 3 | BaZi 八字 | the event month and day against each party's favourable elements, and clashes | birth or founding date |
| 4 | Zi Wei 紫微 | the asker's flow-month palace for the question's area of life | the profile |
| 5 | Xuan Kong 玄空 | the year and month stars in each side's direction of travel to the venue | coordinates |
| 6 | Qi Men 奇門 | Day Stem palace against Hour Stem palace (Month Stem on a day plate): quality, element relation, voids | date and time |
| 7 | Liu Yao 六爻 (time-cast) | 世 against 應: seasonal strength, moving lines, voids, who controls whom | exact time |
| 8 | Mei Hua 梅花 (time-cast) | 體 against 用, with 互卦 and 變卦 as the middle and the end | exact time |

**Weights.** These are the document's (tiers 1–2 20%, 3–4 25%, 5–6 30%, 7–8 25%). Tuned weights replace them only if
they beat both the document's weights and the base rate on a holdout.

**C_net** = 50 + 25 × the weighted mean score:
- 65 or more: a clear favourite.
- 55 to 65: leans favourable.
- 45 to 55: a toss-up.
- 35 or less: high risk.

**Posture:** Aggressive Expansion, Selective Offense, Consolidation or Capital Preservation.

**Circuit breaker (Stage A):** when Taiyi and the party's own chart (BaZi or Zi Wei) are both at −1.5 or worse.

**Confluence (Ying Qi):** a branch named by two or more engines becomes a trigger. The app gives its days within the
horizon and its double-hour.

## Backtest (run 12 Dec 2026)

**Matches.**
- The host is the team listed first.
- Draws are left out of accuracy.
- Baselines: a coin flip, and a pre-match World Football Elo rating built from the same 49,000 results.

| Test | Symbolic confluence | Elo |
|---|---|---|
| 2,508 decided neutral-venue matches, major tournaments 1930–2026 (date-based tiers) | 49.6% (p 0.73) | 73.3% |
| 275 decided World Cup matches with kickoff times, 2010–2026 (all time-based tiers) | 49.8% (p 1.0) | 76.4% |

- **Single tiers:** no tier beat a coin flip. Qi Zheng came out slightly worse than chance on the day set (47.6%,
  p 0.04). That is expected about once in 20 tests, and it does not hold on the hour set.
- **Strong readings:** C_net of 65 or more (or 35 or less) did no better (48.9% and 47.1%).
- **Tuning:**
  - Logistic re-weighting was fitted to 2005 and judged from 2006 for the day set, and fitted to 2018 and judged on
    2022–2026 for the hour set.
  - In neither case did it beat the base rate. The first-listed team wins 56–60%.
  - Adding the tiers to Elo made Elo slightly worse.
  - So the document's weights are kept.
- **The 2026 final:** the time-based tiers gave C_net 55.5 for Spain, and pre-match Elo gave Spain 53%. Spain won 1–0
  after extra time.

**S&P 500, 1,523 months from 1900.** The tiers are read on the first of each month in New York time. The host is the
holders and the guest the sellers.
- **Direction:** the confluence called the next month's direction right 49.1% of the time. The market rose in 60% of
  months.
- **Favourable months:** they averaged +0.71% against +0.49% for unfavourable ones. Sliding the calendar against the
  returns makes a gap this size common (p 0.18).
- **Tuning:** fitted to 1979 and judged from 1980, it matched the base rate (64.5%) and did not beat it.

**Conclusion.** As built here, the eight tiers have not shown predictive power for matches or for monthly market
direction. The screen says so. It presents the reading as a traditional perspective and a planning aid, and points to
the Elo form check for likelihood.

The backtest reruns on GitHub (Backtest Lab › mode `forecast`, and with the first-Monday monthly refresh). Tuned
weights would switch on by themselves if a future run found ones that beat the holdout.
