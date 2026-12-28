/* QiPath Pro: Health & Longevity.
 *
 * Two layers, kept apart on purpose.
 *
 * 1. The numbers (evidence based). The chance of reaching each age comes from a Gompertz–Makeham mortality curve fitted
 *    to the country's period life expectancy at birth for the person's sex, then conditioned on their current age, and
 *    scaled by their own risk factors. Each factor's hazard ratio is a rounded figure from large cohort studies and
 *    meta-analyses (smoking, body weight, activity, blood pressure, diabetes, alcohol, sleep, diet, heart disease,
 *    cancer, social connection, parental longevity). Ratios overlap, so their logs are summed at 85% weight, and the
 *    total is kept between 0.5 and 6. This is a population estimate: it says what happens on average to people with
 *    the same answers, not what will happen to one person. Its estimated date is the day the curve crosses 50%.
 *
 * 2. The chart reading (traditional). Constitution (the BaZi Day Master's strength and the balance of the five
 *    elements, the health area across BaZi, Zi Wei and Qimen Destiny) and the years that ask for more care
 *    (化忌 collisions on the Health and Life palaces, the health area in each year's agreement, the luck pillar and
 *    decade). It points to when to be more careful and which body systems to watch, by the traditional element
 *    correspondences. It is never turned into percentages: there is no evidence base to do that honestly.
 *
 * 3. The chart lifespan reading (寿元, lifespan() below): each system's natal tendency and critical passes (关口),
 *    combined into a chart date inside the window the survival curve allows. Traditional and unvalidated.
 */
(function (global) {
  'use strict';
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function r1(v) { return Math.round(v * 10) / 10; }
  function safe(fn) { try { return fn(); } catch (e) { return null; } }

  // Period life expectancy at birth (years), recent national statistics, rounded. [male, female].
  var COUNTRIES = {
    SG: ['Singapore', 81.1, 85.3], MY: ['Malaysia', 73.0, 77.7], HK: ['Hong Kong', 83.1, 88.0], CN: ['China', 75.9, 81.3],
    TW: ['Taiwan', 77.4, 84.0], ID: ['Indonesia', 69.9, 73.9], TH: ['Thailand', 72.4, 80.4], PH: ['Philippines', 69.3, 75.9],
    VN: ['Vietnam', 71.1, 76.4], JP: ['Japan', 81.1, 87.1], KR: ['South Korea', 79.9, 85.6], IN: ['India', 68.6, 71.4],
    AU: ['Australia', 81.1, 85.1], GB: ['United Kingdom', 78.8, 82.8], US: ['United States', 75.8, 81.1], CA: ['Canada', 79.5, 84.0],
    XX: ['World average', 70.8, 76.0]
  };
  var ZONE_COUNTRY = { 'Asia/Singapore': 'SG', 'Asia/Kuala_Lumpur': 'MY', 'Asia/Kuching': 'MY', 'Asia/Hong_Kong': 'HK', 'Asia/Shanghai': 'CN',
    'Asia/Taipei': 'TW', 'Asia/Jakarta': 'ID', 'Asia/Bangkok': 'TH', 'Asia/Manila': 'PH', 'Asia/Ho_Chi_Minh': 'VN', 'Asia/Tokyo': 'JP',
    'Asia/Seoul': 'KR', 'Asia/Kolkata': 'IN', 'Australia/Perth': 'AU', 'Australia/Sydney': 'AU', 'Europe/London': 'GB',
    'America/New_York': 'US', 'America/Los_Angeles': 'US', 'America/Vancouver': 'CA' };

  // Risk factors: options are [value, label, hazard ratio]. better: the option a person can move to, for "what to do".
  var RISKS = [
    { key: 'smoking', label: 'Smoking', opts: [['never', 'Never smoked', 1], ['quitlong', 'Quit 10 or more years ago', 1.1], ['quit', 'Quit less than 10 years ago', 1.35], ['current', 'Smoke now (any amount)', 2.2]],
      better: { current: 'quit' }, act: 'Stop smoking, with help: nicotine replacement or medication with counselling more than doubles the success rate. The risk keeps falling for 10–15 years after quitting.' },
    { key: 'weight', label: 'Body weight (BMI)', opts: [['normal', 'Healthy (BMI 18.5–24.9; for Asians 18.5–22.9)', 1], ['under', 'Underweight (below 18.5)', 1.5], ['over', 'Overweight (25–29.9; Asians 23–27.4)', 1.05], ['obese', 'Obese (30–34.9; Asians 27.5–32.4)', 1.4], ['severe', 'Severely obese (35+; Asians 32.5+)', 1.9]],
      better: { severe: 'obese', obese: 'over', under: 'normal' }, act: 'Lose 5–10% of your weight over six months to a year through diet and activity together; ask your doctor whether medication suits you. If underweight, have it checked: unplanned weight loss needs a doctor.' },
    { key: 'activity', label: 'Physical activity', opts: [['active', '150+ minutes a week of brisk activity', 1], ['some', 'Some, but less than 150 minutes', 1.15], ['inactive', 'Little or none', 1.35]],
      better: { inactive: 'active', some: 'active' }, act: 'Build to 150 minutes a week of brisk walking or similar (30 minutes, five days), plus strength work twice a week. Even 15 minutes a day cuts the risk noticeably.' },
    { key: 'bp', label: 'Blood pressure', opts: [['normal', 'Normal when last checked', 1], ['controlled', 'High, but treated and under control', 1.15], ['high', 'High and not under control', 1.5], ['unknown', 'Not checked in the last two years', 1.1]],
      better: { high: 'controlled', unknown: 'normal' }, act: 'Check it this month. If it is high, treatment and less salt bring the risk most of the way back; aim for under 130/80 unless your doctor says otherwise.' },
    { key: 'diabetes', label: 'Blood sugar', opts: [['no', 'Normal', 1], ['pre', 'Prediabetes', 1.15], ['controlled', 'Diabetes, well controlled', 1.4], ['poor', 'Diabetes, not well controlled', 2.0]],
      better: { pre: 'no', poor: 'controlled' }, act: 'Prediabetes can often be reversed: losing 5–7% of body weight and regular activity cut the chance of diabetes by more than half. With diabetes, work with your doctor towards your HbA1c target.' },
    { key: 'alcohol', label: 'Alcohol', opts: [['none', 'None or occasional', 1], ['moderate', 'Up to 1–2 drinks a day', 1.05], ['heavy', 'More than that, or binges', 1.45]],
      better: { heavy: 'moderate' }, act: 'Cut back to no more than one or two standard drinks a day, with alcohol-free days; ask for support if it is hard to do.' },
    { key: 'sleep', label: 'Sleep', opts: [['ok', '7–8 hours most nights', 1], ['short', 'Under 6 hours', 1.12], ['long', 'Over 9 hours', 1.3]],
      better: { short: 'ok' }, act: 'Keep a regular sleep window of 7–8 hours. Loud snoring or daytime sleepiness is worth a sleep-apnoea check. Long sleep is often a sign of something else, so mention it to your doctor.' },
    { key: 'diet', label: 'Diet', opts: [['good', 'Plenty of vegetables, fruit, whole grains, fish or beans', 0.95], ['avg', 'Mixed', 1], ['poor', 'Mostly processed, fried or sugary food', 1.15]],
      better: { poor: 'good', avg: 'good' }, act: 'Fill half the plate with vegetables, choose whole grains, swap sugary drinks for water or tea, and eat fish, beans or tofu more often than red or processed meat.' },
    { key: 'heart', label: 'Heart disease or stroke', opts: [['no', 'Never had one', 1], ['yes', 'Have had a heart attack, heart disease or stroke', 1.9]],
      act: 'Keep up the medicines and the check-ups, and join cardiac rehabilitation if offered: it lowers the risk of another event by about a quarter.' },
    { key: 'cancer', label: 'Cancer', opts: [['no', 'Never had it', 1], ['survivor', 'Treated, more than 5 years ago', 1.2], ['active', 'Diagnosed or treated in the last 5 years', 2.0]],
      act: 'Outlook depends heavily on the type and stage; your oncologist is the one to ask. Keep every follow-up appointment.' },
    { key: 'social', label: 'Social connection', opts: [['good', 'Regular contact with family or friends', 1], ['isolated', 'Mostly alone or lonely', 1.3]],
      better: { isolated: 'good' }, act: 'Loneliness carries a risk similar to light smoking. Schedule regular contact, join a group, class, or volunteer: something that meets every week.' },
    { key: 'family', label: 'Parents', opts: [['unknown', 'Neither of the below, or not known', 1], ['long', 'A parent lived past 90', 0.85], ['early', 'A parent died of heart disease before 60', 1.3]],
      act: 'You cannot change your parents, but early heart disease in the family makes blood pressure and cholesterol checks and treatment more valuable.' }
  ];
  var DEFAULTS = { smoking: 'never', weight: 'normal', activity: 'some', bp: 'unknown', diabetes: 'no', alcohol: 'none', sleep: 'ok', diet: 'avg', heart: 'no', cancer: 'no', social: 'good', family: 'unknown' };

  /* ---------------- the survival curve ---------------- */
  var A0 = 0.0004, C0 = 0.1, MAX_AGE = 115;
  function surv(b, x, hr, x0) {                 // P(alive at x | alive at x0), Makeham term plus a scaled Gompertz term
    return Math.exp(-A0 * (x - x0) - hr * (b / C0) * (Math.exp(C0 * x) - Math.exp(C0 * x0)));
  }
  function e0Of(b) { var e = 0; for (var x = 0; x < MAX_AGE; x += 0.25) e += 0.25 * surv(b, x + 0.125, 1, 0); return e; }
  var fitCache = {};
  /** The Gompertz level b that reproduces life expectancy at birth e0. */
  function fit(e0) {
    if (fitCache[e0]) return fitCache[e0];
    var lo = 1e-7, hi = 1e-2;
    for (var i = 0; i < 80; i++) { var mid = Math.sqrt(lo * hi); if (e0Of(mid) > e0) lo = mid; else hi = mid; }
    return (fitCache[e0] = Math.sqrt(lo * hi));
  }
  // The life table already averages over smokers, high blood pressure and the rest, so a person's ratios are taken
  // relative to a typical person: the default answers, times the extra risk smoking adds across the population
  // (more men smoke). With the default answers a person reads as the national average.
  var REF = { M: 1.15, F: 1.05 };
  function hazard(answers, sex) {
    var ln = 0, parts = [];
    RISKS.forEach(function (R) {
      var v = answers[R.key] || DEFAULTS[R.key], o = R.opts.filter(function (x) { return x[0] === v; })[0] || R.opts[0];
      if (o[2] !== 1) parts.push({ key: R.key, label: R.label, answer: o[1], hr: o[2] });
      ln += Math.log(o[2]);
    });
    var ref = Math.exp(0.85 * Math.log(1.15 * 1.1)) * (REF[sex] || 1.1);
    return { hr: Math.round(clamp(Math.exp(0.85 * ln) / ref, 0.4, 5) * 100) / 100, parts: parts };
  }
  var MILESTONES = [70, 75, 80, 85, 90, 95, 100];
  /** Chances of reaching each milestone, the average age reached, and the middle half of outcomes. */
  function outlook(e0, age, hr) {
    var b = fit(e0), out = { reach: {}, age: age, hr: hr };
    MILESTONES.forEach(function (m) { if (m > age) out.reach[m] = Math.round(surv(b, m, hr, age) * 100); });
    var e = 0, q75 = null, q50 = null, q25 = null;
    for (var x = age; x < MAX_AGE; x += 0.25) {
      var s = surv(b, x + 0.125, hr, age); e += 0.25 * s;
      if (q75 === null && s <= 0.75) q75 = x; if (q50 === null && s <= 0.5) q50 = x; if (q25 === null && s <= 0.25) q25 = x;
    }
    // Exact ages where survival crosses 75%, 50% and 25%, found by bisection (for the estimated dates).
    var cross = function (p) { var lo = age, hi = MAX_AGE; if (surv(b, hi, hr, age) > p) return hi;
      for (var i = 0; i < 40; i++) { var mid = (lo + hi) / 2; if (surv(b, mid, hr, age) > p) lo = mid; else hi = mid; } return lo; };
    out.ages = { early: cross(0.75), median: cross(0.5), late: cross(0.25) };
    out.expected = r1(age + e); out.median = Math.round(q50 || MAX_AGE); out.range = [Math.round(q75 || MAX_AGE), Math.round(q25 || MAX_AGE)];
    return out;
  }

  /** Full numbers for a person: base (average for their country, sex and age), their own, and what each change would add. */
  function numbers(user, answers, country, now) {
    answers = answers || {};
    var c = COUNTRIES[country] || COUNTRIES.XX, e0 = user.gender === 'M' ? c[1] : c[2];
    var t = now || new Date(), b = user.birth, age = r1((t - new Date(b.y, b.m - 1, b.d)) / (365.2425 * 86400000));
    var H = hazard(answers, user.gender), base = outlook(e0, age, 1), mine = outlook(e0, age, H.hr);
    var target = mine.reach[85] !== undefined ? 85 : mine.reach[90] !== undefined ? 90 : 95;
    var counters = [];
    var all = {}; Object.keys(answers).forEach(function (k) { all[k] = answers[k]; });
    RISKS.forEach(function (R) {
      var v = answers[R.key] || DEFAULTS[R.key];
      if (!R.better || !R.better[v]) return;
      var alt = {}; Object.keys(answers).forEach(function (k) { alt[k] = answers[k]; }); alt[R.key] = R.better[v]; all[R.key] = R.better[v];
      var o = outlook(e0, age, hazard(alt, user.gender).hr);
      counters.push({ key: R.key, label: R.label, from: (R.opts.filter(function (x) { return x[0] === v; })[0] || [])[1], to: (R.opts.filter(function (x) { return x[0] === R.better[v]; })[0] || [])[1],
        act: R.act, gain: (o.reach[target] || 0) - (mine.reach[target] || 0), years: r1(o.expected - mine.expected) });
    });
    counters.sort(function (a, b) { return b.gain - a.gain || b.years - a.years; });
    var best = counters.length ? outlook(e0, age, hazard(all, user.gender).hr) : null;
    var fixed = RISKS.filter(function (R) { return !R.better && (answers[R.key] || DEFAULTS[R.key]) !== R.opts[0][0]; }).map(function (R) { return { label: R.label, act: R.act }; });
    // Estimated dates: the day the survival curve from today crosses 50% (half of people with these answers live past
    // it), and the middle half either side. A statistical median, not a reading of the charts.
    var born = Date.UTC(b.y, b.m - 1, b.d);
    var dateAt = function (a) { var d = new Date(born + a * 365.2425 * 86400000); return { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate(), age: Math.floor(a) }; };
    var datesOf = function (o) { return o ? { median: dateAt(o.ages.median), early: dateAt(o.ages.early), late: dateAt(o.ages.late) } : null; };
    return { dates: datesOf(mine), baseDates: datesOf(base), allDates: datesOf(best), country: c[0], e0: e0, age: age, hr: H.hr, parts: H.parts, base: base, mine: mine, target: target, counters: counters, allChanges: best, fixed: fixed };
  }

  /* ---------------- the chart reading ---------------- */
  var ELEM = ['Wood', 'Fire', 'Earth', 'Metal', 'Water'];
  var ORGANS = ['liver, gallbladder, eyes, tendons and the nervous system', 'heart, circulation and blood pressure', 'stomach, spleen, digestion and blood sugar',
    'lungs, airways, skin and the large intestine', 'kidneys, bladder, bones, hearing and hormones'];
  var ELEM_CARE = ['regular sleep before 11 pm, stretching, less alcohol and fried food, time among trees and greenery', 'steady cardio, less salt, calm evenings, and blood pressure checks',
    'regular meals, less sugar and refined starch, warm cooked food, and blood sugar checks', 'clean air, no smoking, breathing exercise, and moisturising dry skin',
    'enough water, less salt, warmth for the lower back, weight-bearing exercise, and rest from overwork'];

  /** Constitution: how robust the birth charts read for health, and which systems to watch. */
  function constitution(user) {
    var D = user.deep || {}, st = D.strength || {}, sh = D.shares || [], L = global.QPLayers, notes = [];
    var P = L ? safe(function () { return L.promise(user).health; }) : null, hs = P ? P.score : 0;
    var dmEl = D.dayMasterElem, dm = ELEM[dmEl];
    var dmText = st.extreme ? 'Your Day Master (' + dm + ') is ' + st.extreme + ', so the chart is out of balance; tradition reads that as a constitution that runs hot or depleted and needs steady habits.'
      : st.strong ? 'Your Day Master (' + dm + ') is on the strong side and well rooted, which tradition reads as good stamina and resilience.'
      : 'Your Day Master (' + dm + ') is on the gentle side, which tradition reads as a constitution that recovers well with rest but does not like being pushed.';
    notes.push(dmText);
    var watch = [];
    sh.forEach(function (v, i) {
      if (v <= 8) watch.push({ el: ELEM[i], organs: ORGANS[i], care: ELEM_CARE[i], why: ELEM[i] + ' is scarce in your chart (' + v + '%)' });
      else if (v >= 35) watch.push({ el: ELEM[i], organs: ORGANS[i], care: ELEM_CARE[i], why: ELEM[i] + ' is excessive in your chart (' + v + '%)' });
    });
    (D.unfavourable || []).slice(0, 1).forEach(function (i) { if (!watch.some(function (w) { return w.el === ELEM[i]; })) watch.push({ el: ELEM[i], organs: ORGANS[i], care: ELEM_CARE[i], why: ELEM[i] + ' is your least helpful element' }); });
    var level = st.extreme === 'very weak' || hs <= -1 ? 'Delicate' : hs >= 1 && !st.extreme ? 'Robust' : 'Steady';
    if (P) notes.push('The health area of your birth charts reads ' + (hs > 0 ? '+' : '') + hs + ' (' + Object.keys(P.per).map(function (k) { return k + ' ' + P.per[k]; }).join(', ') + ').');
    var fav = (D.favourable || []).map(function (i) { return ELEM[i]; });
    return { level: level, score: hs, notes: notes, watch: watch, favourable: fav,
      support: fav.length ? 'Tradition strengthens a constitution through its favourable elements (' + (fav.length > 1 ? fav.slice(0, -1).join(', ') + ' and ' + fav[fav.length - 1] : fav[0]) + '): their colours, foods and activities, and the care listed under each body system above.' : '' };
  }

  /** Years that ask for more care, from now to age 95: each scored from the charts, with its reasons. */
  function vigilance(user, opts) {
    opts = opts || {};
    var V = global.QPConverge, Z = global.QPZwFly, L = global.QPLayers, y0 = opts.from || new Date().getFullYear(), born = user.pillars.solarYear;
    var to = born + (opts.toAge || 95) - 1, out = [];
    for (var y = y0; y <= to; y++) {
      var sc = 0, why = [];
      var yc = Z ? safe(function () { return Z.yearCollisions(user, y, { days: false }); }) : null;
      if (yc) {
        var hp = yc.palaces.filter(function (o) { return o.name === '疾厄'; })[0], lp = yc.palaces.filter(function (o) { return o.name === '命宫'; })[0];
        if (hp && hp.severity >= 1) { sc += Math.min(2, hp.severity / 1.5); why.push('化忌 ' + (hp.patterns.length ? hp.patterns.join(', ') + ' ' : '') + 'on the Zi Wei Health palace'); }
        if (lp && lp.severity >= 2) { sc += Math.min(1, lp.severity / 3); why.push('化忌 pressure on the Zi Wei Life palace'); }
      }
      var yr = V ? safe(function () { return V.yearReads(user, y); }) : null;
      if (yr) { var neg = ['bz', 'zw', 'qm'].filter(function (s) { return yr[s].health && yr[s].health.score <= -1; }); if (neg.length >= 2) { sc += 0.5 * neg.length; why.push(neg.length + ' of 3 systems read the year hard on health'); } }
      var ac = L ? safe(function () { return L.activation(user, y); }) : null;
      if (ac && ac.areas.health && ac.areas.health.score <= -1) { sc += Math.min(1.5, -ac.areas.health.score / 1.5); why.push('the luck period (' + [ac.luck ? 'pillar ' + ac.luck : '', ac.decade ? 'Zi Wei decade ' + ac.decade : ''].filter(Boolean).join(', ') + ') leans hard on health'); }
      out.push({ year: y, age: y - born + 1, score: r1(sc), level: sc >= 2.5 ? 'High watch' : sc >= 1.5 ? 'Watch' : '', why: why });
    }
    var flagged = out.filter(function (x) { return x.level; });
    var decades = [];
    out.forEach(function (x) { var d = Math.floor((x.age - 1) / 10) * 10; var g = decades.filter(function (q) { return q.from === d; })[0];
      if (!g) decades.push(g = { from: d, years: 0, watch: 0, high: 0 }); g.years++; if (x.level) g.watch++; if (x.level === 'High watch') g.high++; });
    return { years: out, flagged: flagged, decades: decades };
  }

  /* ---------------- the chart lifespan reading (寿元) ----------------
   * Each system reads, in its own traditional way, (a) how long-lived the birth chart is and (b) which years are the
   * critical passes (关口). The combined chart date is the strongest pass inside the window where the survival curve
   * says the end is plausible (from the 90% to the 10% crossing), weighted towards the age the natal tendency points
   * to; then the month and day in that year that hit the Day pillar and the Zi Wei Life and Health palaces hardest.
   *  BaZi: a rooted, balanced Day Master, a present Resource star (印, the classical 寿星) and a rooted useful element
   *    are long-lived; extremes and a clashed Day branch are not. Passes: the year or luck pillar 天克地冲 the Day
   *    pillar, 岁运并临 (year pillar = luck pillar), 伏吟 of the Day pillar, the Day Master's grave year (入墓), an
   *    unfavourable luck pillar, and the year's health reading.
   *  Zi Wei: natal health reading; passes are 化忌 pressure (雙忌, 忌沖忌, 三忌, with the 小限) on the 命宫, 疾厄 and
   *    福德 (the palace of 寿) palaces, and the year's health reading.
   *  Qimen: the Destiny chart's health reading; passes are years whose plate reads hard on health.
   * The weights are the app's own. There is no study showing that any of this predicts a lifespan.
   */
  var DM_GRAVE = [7, 10, 10, 1, 4];                              // by element: Wood 未, Fire 戌, Earth 戌, Metal 丑, Water 辰
  function stemClash(a, b) { return Math.abs(a - b) === 6 && Math.min(a, b) <= 3; }
  function brClash(a, b) { return (a - b + 12) % 12 === 6; }
  function tkdc(p, q) { return stemClash(p.stem, q.stem) && brClash(p.branch, q.branch); }   // 天克地冲

  function natalLongevity(user) {
    var D = user.deep || {}, st = D.strength || {}, sh = D.shares || [], P = user.pillars, dp = P.day;
    var L = global.QPLayers, pr = L ? safe(function () { return L.promise(user).health; }) : null, per = pr ? pr.per : {};
    var bz = 0, nb = [];
    if (st.extreme) { bz -= 1; nb.push('the Day Master is ' + st.extreme + ', out of balance (−1)'); }
    else { bz += 0.5; nb.push('the Day Master is not extreme (+0.5)'); }
    if (st.rooted >= 1) { bz += 0.5; nb.push('the Day Master has a root (+0.5)'); } else { bz -= 0.5; nb.push('the Day Master has no root (−0.5)'); }
    var res = (D.dayMasterElem + 4) % 5;
    if (sh[res] >= 10) { bz += 0.5; nb.push('the Resource star 印 (the classical 寿星) is present at ' + sh[res] + '% (+0.5)'); }
    else if (!sh[res]) { bz -= 0.5; nb.push('no Resource star 印 to protect the Day Master (−0.5)'); }
    var use = (D.favourable || [])[0];
    if (use !== undefined) { if (sh[use] >= 10) { bz += 0.5; nb.push('the useful element ' + ELEM[use] + ' is rooted (' + sh[use] + '%, +0.5)'); } else if (!sh[use]) { bz -= 0.5; nb.push('the useful element ' + ELEM[use] + ' is missing (−0.5)'); } }
    ['year', 'month', 'hour'].forEach(function (k) { if (P[k] && brClash(P[k].branch, dp.branch)) { bz -= 0.5; nb.push('the ' + k + ' branch clashes the Day branch (−0.5)'); } });
    if (per.BaZi !== undefined) { bz += per.BaZi / 2; nb.push('natal health reading ' + per.BaZi + ' (' + (per.BaZi >= 0 ? '+' : '') + r1(per.BaZi / 2) + ')'); }
    var zw = per['Zi Wei'] !== undefined ? per['Zi Wei'] : 0, qm = per.Qimen !== undefined ? per.Qimen : 0;
    var tilt = function (v) { return v >= 0.75 ? 'long-lived' : v <= -0.75 ? 'needs care' : 'average'; };
    var t = clamp((clamp(bz / 2, -1.5, 1.5) + zw / 1.5 + qm / 1.5) / 3, -1, 1);
    return { tendency: r1(t), label: t >= 0.35 ? 'Long-lived' : t <= -0.35 ? 'Needs care' : 'Average',
      bz: { score: r1(bz), label: tilt(bz / 1.5), notes: nb }, zw: { score: zw, label: tilt(zw) }, qm: { score: qm, label: tilt(qm) } };
  }

  function lifespan(user, N) {
    var C = global.QPCore, F = global.QPFib, V = global.QPConverge, Z = global.QPZwFly;
    var b = user.birth, born = user.pillars.solarYear, dp = user.pillars.day, dmEl = (user.deep || {}).dayMasterElem;
    var fitB = fit(N.e0), hr = N.hr, age = N.age;
    var cross = function (p) { var lo = age, hi = MAX_AGE; if (surv(fitB, hi, hr, age) > p) return hi;
      for (var i = 0; i < 40; i++) { var mid = (lo + hi) / 2; if (surv(fitB, mid, hr, age) > p) lo = mid; else hi = mid; } return lo; };
    var nat = natalLongevity(user);
    var a90 = cross(0.9), a10 = cross(0.1), target = cross(clamp(0.5 - 0.2 * nat.tendency, 0.2, 0.8)), sd = Math.max(3, (cross(0.25) - cross(0.75)) / 2);
    var bf = safe(function () { return F.bazi(user); }), luckOf = function (y) { var mid = y + '-07-01'; return bf ? bf.luck.filter(function (x) { return x.start <= mid && mid < x.end; })[0] : null; };
    var y0 = Math.max(new Date().getFullYear(), Math.floor(b.y + a90)), y1 = Math.ceil(b.y + a10), years = [];
    for (var y = y0; y <= y1; y++) {
      var yp = C.fourPillars(y, 6, 15, 12, 0).year, lk = luckOf(y), lp = lk ? lk.pillar : null, bz = 0, zw = 0, qm = 0, why = { bz: [], zw: [], qm: [] };
      if (tkdc(yp, dp)) { bz += 2; why.bz.push('year ' + yp.cn + ' 天克地冲 the Day pillar ' + dp.cn); }
      else if (brClash(yp.branch, dp.branch)) { bz += 0.5; why.bz.push('year branch clashes the Day branch'); }
      if (yp.i === dp.i) { bz += 1; why.bz.push('伏吟: the year repeats the Day pillar'); }
      if (lp && yp.i === lp.i) { bz += 1.5; why.bz.push('岁运并临: year and luck pillar are both ' + yp.cn); }
      if (lp && tkdc(lp, dp)) { bz += 1; why.bz.push('luck pillar ' + lp.cn + ' 天克地冲 the Day pillar'); }
      if (lk && lk.score < 0) { bz += 0.5; why.bz.push('unfavourable luck pillar ' + lp.cn); }
      if (dmEl !== undefined && yp.branch === DM_GRAVE[dmEl]) { bz += 0.5; why.bz.push('the Day Master enters its grave (入墓)'); }
      var yr = V ? safe(function () { return V.yearReads(user, y); }) : null;
      if (yr && yr.bz.health && yr.bz.health.score <= -1) { bz += 0.5; why.bz.push('the year reads hard on health'); }
      var yc = Z ? safe(function () { return Z.yearCollisions(user, y, { days: false }); }) : null;
      if (yc) [['命宫', 1, 'Life'], ['疾厄', 1, 'Health'], ['福德', 0.75, 'Fortune (寿)']].forEach(function (k) {
        var o = yc.palaces.filter(function (x) { return x.name === k[0]; })[0];
        if (o && o.severity >= 1) { zw += o.severity * k[1]; why.zw.push('化忌 ' + (o.patterns && o.patterns.length ? o.patterns.join(', ') + ' ' : '') + 'on the ' + k[2] + ' palace ' + k[0]); }
      });
      if (yr && yr.zw.health && yr.zw.health.score <= -1) { zw += 0.5; why.zw.push('the year reads hard on health'); }
      if (yr && yr.qm.health && yr.qm.health.score < 0) { qm += Math.min(2, -yr.qm.health.score * 0.75); why.qm.push('the year plate reads ' + yr.qm.health.score + ' on health'); }
      var n = { bz: Math.min(1, bz / 4), zw: Math.min(1, zw / 3), qm: Math.min(1, qm / 2) };
      var agree = n.bz >= 0.4 && n.zw >= 0.4 && n.qm >= 0.4, comb = (n.bz + n.zw + n.qm) / 3 + (agree ? 0.25 : 0);
      var a = y - b.y + 0.5, w = Math.exp(-Math.pow((a - target) / sd, 2) / 2);
      years.push({ year: y, age: y - b.y, bz: r1(n.bz * 10) / 10, zw: r1(n.zw * 10) / 10, qm: r1(n.qm * 10) / 10, combined: Math.round(comb * 100) / 100, agree: agree, weight: w, why: why, pillar: yp.cn, luck: lp ? lp.cn : null });
    }
    var pick = function (key) { return years.slice().sort(function (p, q) { return q[key] * (0.4 + 0.6 * q.weight) - p[key] * (0.4 + 0.6 * p.weight); })[0] || null; };
    var best = pick('combined'), sys = { bz: pick('bz'), zw: pick('zw'), qm: pick('qm') };
    var passes = years.filter(function (x) { return x.combined >= 0.4; }).sort(function (p, q) { return q.combined - p.combined; }).slice(0, 5).sort(function (p, q) { return p.year - q.year; });
    return { natal: nat, target: r1(target), window: { from: y0, to: y1 }, years: years, passes: passes, systems: sys, year: best, date: best ? dayIn(user, best.year) : null };
  }

  /** The day in a year that hits the Day pillar and the Zi Wei Life and Health palaces hardest. */
  function dayIn(user, year) {
    var C = global.QPCore, Z = global.QPZwFly, dp = user.pillars.day;
    var yc = Z ? safe(function () { return Z.yearCollisions(user, year); }) : null, zwDays = {}, zwMonths = [];
    if (yc) yc.months.forEach(function (m) {
      var h = m.hits.filter(function (x) { return x.name === '命宫' || x.name === '疾厄' || x.name === '福德'; });
      if (h.length) { zwMonths.push({ start: m.start, end: m.end, label: m.label, ji: m.jiName }); m.days.forEach(function (d) { zwDays[d.date] = 1; }); }
    });
    var best = null;
    for (var t = Date.UTC(year, 0, 1); t < Date.UTC(year + 1, 0, 1); t += 86400000) {
      var dt = new Date(t), y = dt.getUTCFullYear(), m = dt.getUTCMonth() + 1, d = dt.getUTCDate(), iso = y + '-' + ('0' + m).slice(-2) + '-' + ('0' + d).slice(-2);
      var q = C.fourPillars(y, m, d, 12, 0), sc = 0, why = [];
      if (tkdc(q.month, dp)) { sc += 2; why.push('month ' + q.month.cn + ' 天克地冲 the Day pillar'); } else if (brClash(q.month.branch, dp.branch)) { sc += 1; why.push('month branch clashes the Day branch'); }
      var zm = zwMonths.filter(function (x) { return x.start <= iso && iso <= x.end; })[0];
      if (zm) { sc += 1; why.push('Zi Wei lunar month ' + zm.label + ': 流月忌 rejoins a palace under pressure'); }
      if (tkdc(q.day, dp)) { sc += 1.5; why.push('day ' + q.day.cn + ' 天克地冲 the Day pillar'); } else if (brClash(q.day.branch, dp.branch)) { sc += 0.5; why.push('day branch clashes the Day branch'); }
      if (q.day.i === dp.i) { sc += 0.5; why.push('伏吟 day'); }
      if (zwDays[iso]) { sc += 1; why.push('流日忌 lands on a palace under pressure'); }
      if (!best || sc > best.score) best = { y: y, m: m, d: d, score: sc, why: why, dayPillar: q.day.cn, monthPillar: q.month.cn, age: Math.floor((Date.UTC(y, m - 1, d) - Date.UTC(user.birth.y, user.birth.m - 1, user.birth.d)) / (365.2425 * 86400000)) };
    }
    return best;
  }

  /* ---------------- screening by age and sex (general guidance; follow your own doctor and national programme) ---------------- */
  function screening(age, sex, answers) {
    answers = answers || {};
    var L = [];
    var add = function (when, what, how) { L.push({ when: when, what: what, how: how }); };
    add('every year', 'Blood pressure', 'at a clinic or pharmacy; more often if it is high');
    if (age >= 40) add('every 1–3 years', 'Blood sugar (HbA1c or fasting glucose) and cholesterol', 'a blood test at your doctor or a national health screening');
    if (age >= 45 && age <= 75) add('every year (stool test) or every 10 years (colonoscopy)', 'Bowel (colorectal) cancer', 'the stool test is free under many national programmes');
    if (sex === 'F' && age >= 25 && age <= 69) add('every 3–5 years', 'Cervical cancer (Pap or HPV test)', '');
    if (sex === 'F' && age >= 40 && age <= 74) add('every 1–2 years', 'Breast cancer (mammogram)', '');
    if (sex === 'M' && age >= 50 && age <= 69) add('discuss with your doctor', 'Prostate (PSA test)', 'benefits and harms are finely balanced, so decide together');
    if ((answers.smoking === 'current' || answers.smoking === 'quit') && age >= 50 && age <= 80) add('every year', 'Lung cancer (low-dose CT scan)', 'for current smokers and recent quitters with a long smoking history');
    if (sex === 'M' && age >= 65 && age <= 75 && answers.smoking && answers.smoking !== 'never') add('once', 'Abdominal aortic aneurysm (ultrasound)', 'for men who have ever smoked');
    if ((sex === 'F' && age >= 65) || (sex === 'M' && age >= 70)) add('every 2 years', 'Bone density', 'earlier with a fracture or long steroid use');
    if (age >= 40) add('every 1–2 years', 'Eyes (glaucoma and retina)', 'every year with diabetes');
    if (age >= 60) add('every few years', 'Hearing', '');
    if (age >= 50) add('as advised', 'Vaccines: flu every year; shingles from 50; pneumococcal from 65', '');
    return L;
  }

  global.QPLongevity = { COUNTRIES: COUNTRIES, ZONE_COUNTRY: ZONE_COUNTRY, RISKS: RISKS, DEFAULTS: DEFAULTS, MILESTONES: MILESTONES,
    fit: fit, outlook: outlook, hazard: hazard, numbers: numbers, constitution: constitution, vigilance: vigilance, screening: screening, natalLongevity: natalLongevity, lifespan: lifespan, dayIn: dayIn };
})(typeof window !== 'undefined' ? window : globalThis);
