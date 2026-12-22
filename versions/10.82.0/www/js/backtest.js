/* QiPath Pro: Backtest Lab (回測).
 *
 * Tests whether Almanac, BaZi, Qimen and Zi Wei signals line up with US and Singapore equity returns, and tracks the
 * survivors on live data. This one file is shared by the app (WebView, so ES5 only) and the Node runner in
 * tools/backtest.js, so the phone and CI always compute the same features.
 *
 *   features   One row of yes/no features per bar, built by the app's own engines (QPQimen, QPInvest, QPCore,
 *              QPBazi, QPZwFly, QPGuide). Nothing here re-implements a reading.
 *   HYPOTHESES The 15 confirmatory rules, each with the direction the tradition expects, fixed before any data was run.
 *   stats      Regression on calendar controls (weekday, month, turn of month, holidays, Chinese New Year, lunar
 *              half-month), Newey–West errors, Holm and Benjamini–Hochberg corrections, a shifted-calendar null with
 *              the maximum across all features, and the smallest effect each test could detect.
 *
 * The honest framing matters here, as it does in the 4D and Toto ledger: a pattern found by searching thousands of
 * symbol combinations is expected by chance. A signal is only trusted after it survives discovery, an untouched
 * holdout, and a live test committed before the market opens. Not financial advice.
 */
(function (global) {
  'use strict';

  var VERSION = 1;                                // bump when feature definitions change: results from older versions are not comparable
  var REPO_RAW = 'https://raw.githubusercontent.com/henrycwlim-stack/QiPathPro/main/data/backtest/';
  var REPO_ACTIONS = 'https://github.com/henrycwlim-stack/QiPathPro/actions';

  var PERIODS = {
    start: '1990-01-01',
    discoveryEnd: '2015-12-31',
    holdoutStart: '2016-01-01',
    holdoutEnd: '2025-12-31'
  };

  /* ---------------- instruments ----------------
   * birth: the "birth" moment used for the asset's BaZi, Zi Wei and Useful God (用神): the first trading day at the
   * exchange opening time, exchange local clock. A QiPath convention, labelled as one in the results. The dates marked
   * verified:false come from memory and should be checked against the issuer before results on them are relied on. */
  var INSTRUMENTS = [
    { id: 'GSPC', symbol: '^GSPC', name: 'S&P 500 index', market: 'US', role: 'index', tz: 'America/New_York', daily: true },
    { id: 'STI', symbol: '^STI', name: 'Straits Times Index', market: 'SG', role: 'index', tz: 'Asia/Singapore', daily: true },
    { id: 'SPY', symbol: 'SPY', name: 'SPDR S&P 500 ETF', market: 'US', role: 'tracker', index: 'GSPC', tz: 'America/New_York', daily: true, hourly: true,
      birth: { y: 1993, m: 1, d: 29, hour: 9, min: 30 }, verified: false },
    { id: 'ES3', symbol: 'ES3.SI', name: 'SPDR Straits Times Index ETF', market: 'SG', role: 'tracker', index: 'STI', tz: 'Asia/Singapore', daily: true, hourly: true,
      birth: { y: 2002, m: 4, d: 11, hour: 9, min: 0 }, verified: false },
    { id: 'QQQ', symbol: 'QQQ', name: 'Invesco QQQ', market: 'US', role: 'asset', index: 'GSPC', tz: 'America/New_York', daily: true,
      birth: { y: 1999, m: 3, d: 10, hour: 9, min: 30 }, verified: false },
    { id: 'XLK', symbol: 'XLK', name: 'Technology Select Sector SPDR', market: 'US', role: 'sector', index: 'GSPC', star: '天英', tz: 'America/New_York', daily: true,
      birth: { y: 1998, m: 12, d: 22, hour: 9, min: 30 }, verified: false },
    { id: 'XLE', symbol: 'XLE', name: 'Energy Select Sector SPDR', market: 'US', role: 'sector', index: 'GSPC', star: '天英', tz: 'America/New_York', daily: true,
      birth: { y: 1998, m: 12, d: 22, hour: 9, min: 30 }, verified: false },
    { id: 'XLF', symbol: 'XLF', name: 'Financial Select Sector SPDR', market: 'US', role: 'sector', index: 'GSPC', star: '天心', tz: 'America/New_York', daily: true,
      birth: { y: 1998, m: 12, d: 22, hour: 9, min: 30 }, verified: false },
    { id: 'XLV', symbol: 'XLV', name: 'Health Care Select Sector SPDR', market: 'US', role: 'sector', index: 'GSPC', star: '天心', tz: 'America/New_York', daily: true,
      birth: { y: 1998, m: 12, d: 22, hour: 9, min: 30 }, verified: false },
    { id: 'XLI', symbol: 'XLI', name: 'Industrial Select Sector SPDR', market: 'US', role: 'sector', index: 'GSPC', star: '天任', tz: 'America/New_York', daily: true,
      birth: { y: 1998, m: 12, d: 22, hour: 9, min: 30 }, verified: false },
    { id: 'XLB', symbol: 'XLB', name: 'Materials Select Sector SPDR', market: 'US', role: 'sector', index: 'GSPC', star: '天任', tz: 'America/New_York', daily: true,
      birth: { y: 1998, m: 12, d: 22, hour: 9, min: 30 }, verified: false },
    { id: 'XLY', symbol: 'XLY', name: 'Consumer Discretionary Select Sector SPDR', market: 'US', role: 'sector', index: 'GSPC', star: '天冲', tz: 'America/New_York', daily: true,
      birth: { y: 1998, m: 12, d: 22, hour: 9, min: 30 }, verified: false },
    { id: 'XLU', symbol: 'XLU', name: 'Utilities Select Sector SPDR', market: 'US', role: 'sector', index: 'GSPC', star: '天辅', tz: 'America/New_York', daily: true,
      birth: { y: 1998, m: 12, d: 22, hour: 9, min: 30 }, verified: false },
    { id: 'XLRE', symbol: 'XLRE', name: 'Real Estate Select Sector SPDR', market: 'US', role: 'sector', index: 'GSPC', star: '天芮', tz: 'America/New_York', daily: true,
      birth: { y: 2015, m: 10, d: 8, hour: 9, min: 30 }, verified: false },
    { id: 'XLC', symbol: 'XLC', name: 'Communication Services Select Sector SPDR', market: 'US', role: 'sector', index: 'GSPC', star: '天柱', tz: 'America/New_York', daily: true,
      birth: { y: 2018, m: 6, d: 19, hour: 9, min: 30 }, verified: false },
    { id: 'Z74', symbol: 'Z74.SI', name: 'Singtel', market: 'SG', role: 'asset', index: 'STI', tz: 'Asia/Singapore', daily: true,
      birth: { y: 1993, m: 11, d: 1, hour: 9, min: 0 }, verified: false },
    { id: 'C38U', symbol: 'C38U.SI', name: 'CapitaLand Integrated Commercial Trust', market: 'SG', role: 'asset', index: 'STI', tz: 'Asia/Singapore', daily: true,
      birth: { y: 2002, m: 7, d: 17, hour: 9, min: 0 }, verified: false },
    { id: 'D05', symbol: 'D05.SI', name: 'DBS Group', market: 'SG', role: 'asset', index: 'STI', tz: 'Asia/Singapore', daily: true },
    { id: 'O39', symbol: 'O39.SI', name: 'OCBC', market: 'SG', role: 'asset', index: 'STI', tz: 'Asia/Singapore', daily: true },
    { id: 'U11', symbol: 'U11.SI', name: 'UOB', market: 'SG', role: 'asset', index: 'STI', tz: 'Asia/Singapore', daily: true }
  ];
  function inst(id) { for (var i = 0; i < INSTRUMENTS.length; i++) if (INSTRUMENTS[i].id === id) return INSTRUMENTS[i]; return null; }

  /* ---------------- time zones ---------------- */
  // UTC offset in hours for a date in an exchange's zone. New York follows US daylight time (second Sunday in March to
  // first Sunday in November since 2007; first Sunday in April to last Sunday in October before). Singapore is UTC+8.
  function nthSunday(y, m, n) { var d = new Date(Date.UTC(y, m - 1, 1)).getUTCDay(); return 1 + ((7 - d) % 7) + (n - 1) * 7; }
  function lastSunday(y, m) { var last = new Date(Date.UTC(y, m, 0)).getUTCDate(), d = new Date(Date.UTC(y, m - 1, last)).getUTCDay(); return last - d; }
  function tzOffset(zone, dt) {
    if (zone !== 'America/New_York') return 8;
    var y = dt.y, key = dt.m * 100 + dt.d, from, to;
    if (y >= 2007) { from = 300 + nthSunday(y, 3, 2); to = 1100 + nthSunday(y, 11, 1); }
    else { from = 400 + nthSunday(y, 4, 1); to = 1000 + lastSunday(y, 10); }
    return key >= from && key < to ? -4 : -5;
  }
  function withTz(tz, fn) {
    var A = global.QPAstro, old = A.getTimezone();
    A.setTimezone(tz);
    try { return fn(); } finally { A.setTimezone(old); }
  }

  /* ---------------- helpers ---------------- */
  var YI_ORDER = ['戊', '己', '庚', '辛', '壬', '癸'];   // the stem each 旬 of 甲 hides under
  function plateStemChar(sbIdx) {
    var C = global.QPCore, s = sbIdx % 10;
    return s === 0 ? YI_ORDER[Math.floor(sbIdx / 10)] : C.STEMS[s];
  }
  var LIU_HAI = [7, 6, 5, 4, 3, 2, 1, 0, 11, 10, 9, 8];   // 六害
  var STAR_ELEM = { '天蓬': 'water', '天芮': 'earth', '天冲': 'wood', '天辅': 'wood', '天禽': 'earth', '天心': 'metal', '天柱': 'metal', '天任': 'earth', '天英': 'fire' };
  var OUTER = [1, 2, 3, 4, 6, 7, 8, 9];
  function outer(chart) { return OUTER.map(function (n) { return chart.palacesByNumber[n]; }).filter(Boolean); }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function iso(dt) { return dt.y + '-' + pad2(dt.m) + '-' + pad2(dt.d); }
  function parseIso(s) { var p = String(s).split('-'); return { y: +p[0], m: +p[1], d: +p[2] }; }
  function hourOfBranch(b) { return (2 * b) % 24; }                // the clock hour in the middle of a double-hour
  function branchOfHour(h) { return Math.floor(((h + 1) % 24) / 2); }
  var BRANCH_CN = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];

  /* ---------------- one Qimen plate → features ---------------- */
  function plateKeys(px, chart, forms, style, monthBranch, out) {
    var I = global.QPInvest, S = global.QPSystems;
    var ph = I.phases(chart, style), add = function (k) { out.push(px + k); };
    ph.capital.alerts.forEach(function (a) {
      add({ VALUE_TRAP: 'wuVoid', FROZEN_CAPITAL: 'wuTomb', CAPITAL_FLIGHT: 'wuGeng', SUPPRESSED_CAPITAL: 'gengWu' }[a.code] || ('cap.' + a.code));
    });
    add('capital.' + ph.capital.status);
    add('yield.' + ph.yield.status);
    if (ph.yield.status === 'ZERO') add('lifeVoid');
    outer(chart).forEach(function (x) {
      var n = x.number || x.num;
      if (x.gate) add('door.' + x.gate + '@' + n);
      if (x.starCn) add('star.' + x.starCn + '@' + n);
      if (x.spirit) add('deity.' + x.spirit + '@' + n);
      if (x.isEmpty) add('void@' + n);
      if (x.isChief) add('chief@' + n);
      if (x.isEnvoy) add('envoy@' + n);
    });
    if (ph.wu) add('pairWu.' + (ph.wu.heavenStemCn || '') + '/' + (ph.wu.earthStemCn || ''));
    if (ph.life) add('pairLife.' + (ph.life.heavenStemCn || '') + '/' + (ph.life.earthStemCn || ''));
    if (chart.meta && chart.meta.fuYin) add('fuyin');
    if (chart.meta && chart.meta.fanYin) add('fanyin');
    (forms || []).forEach(function (f) { add('form.' + f.id); });
    I.strategies(chart, style, ph, { direction: 'long', trend: 'rising', horizon: 'long' }).forEach(function (s) { if (s.matched === 3) add('strat.' + s.key); });
    if (style === 'value') Object.keys(STAR_ELEM).forEach(function (star) {
      var st = S.starSeason(STAR_ELEM[star], monthBranch);
      if (st) add('season.' + star + '.' + st.key);
    });
    return ph;
  }

  // The Useful God (用神) of an asset on a plate: its day stem on the heaven plate, and how that palace stands to the
  // palace of the matter (the plate's own hour stem for an hour plate, the day stem for a day plate).
  function usefulGodKeys(px, chart, ugChar, matterChar, out) {
    var Q = global.QPQimen, ug = Q.findPalace(chart, 'stem', ugChar), mt = Q.findPalace(chart, 'stem', matterChar);
    if (!ug) return;
    out.push(px + 'ug.door.' + ug.gate, px + 'ug.star.' + ug.starCn, px + 'ug.deity.' + ug.spirit);
    if (ug.isEmpty) out.push(px + 'ug.void');
    if (mt) out.push(px + 'ug.rel.' + ((ug.number || ug.num) === (mt.number || mt.num) ? 'together' : Q.rel(ug.element, mt.element)));
  }

  /* ---------------- asset charts ---------------- */
  var assetCache = {};
  function assetChart(instrument) {
    if (!instrument || !instrument.birth) return null;
    if (assetCache[instrument.id]) return assetCache[instrument.id];
    var C = global.QPCore, A = global.QPAstro, S = global.QPSystems, B = global.QPBazi, b = instrument.birth;
    var tz = tzOffset(instrument.tz, b);
    var pillars = C.birthPillars({ y: b.y, m: b.m, d: b.d, hour: b.hour, min: b.min, tz: tz });
    var deep = B.analyse(pillars, 'M');
    var z = withTz(tz, function () { return S.zwds(A.toLunar(b.y, b.m, b.d), pillars.hourBranch, pillars.year.stem, pillars.year.branch); });
    var byBranch = {};
    z.palaces.forEach(function (p) { byBranch[p.branch] = p.name; });
    var where = {};
    z.palaces.forEach(function (p) { p.stars.concat(p.minors || []).forEach(function (s) { where[s] = p.branch; }); });
    return (assetCache[instrument.id] = { pillars: pillars, deep: deep, zwds: z, byBranch: byBranch, where: where,
      dm: pillars.day.stem, dayBranch: pillars.day.branch, ugChar: plateStemChar(pillars.day.i) });
  }

  /* ---------------- the market day: same for every instrument in one time zone ---------------- */
  // dt = { y, m, d }, zone = 'America/New_York' | 'Asia/Singapore'
  function marketDay(dt, zone) {
    var tz = tzOffset(zone, dt);
    return withTz(tz, function () {
      var C = global.QPCore, Q = global.QPQimen, G = global.QPGuide, A = global.QPAstro;
      var r = Q.chartFor('day', { y: dt.y, m: dt.m, d: dt.d, hour: 12, min: 0 }), p = r.pillars, keys = [];
      var mb = p.month.branch, db = p.day.branch;
      // Almanac 通勝
      var alm = C.almanacDay(dt.y, dt.m, dt.d), off = alm.officer, man = alm.mansion, duty = alm.duty, lun = A.toLunar(dt.y, dt.m, dt.d);
      keys.push('alm.officer.' + off.cn, 'alm.mansion.' + man.cn, 'alm.duty.' + duty.cn, duty.yellow ? 'alm.road.yellow' : 'alm.road.black',
        'alm.term.' + p.term.name, 'alm.lunarMonth.' + lun.month);
      var day = null;
      try { day = G.daily(dt, null); } catch (e) { day = null; }
      if (day) {
        ['开市', '交易', '纳财', '立券'].forEach(function (w) {
          if ((day.do || []).some(function (s) { return s.indexOf(w) >= 0; })) keys.push('alm.do.' + w);
          if ((day.avoid || []).some(function (s) { return s.indexOf(w) >= 0; })) keys.push('alm.avoid.' + w);
        });
        keys.push('qp.label.' + (day.score >= 68 ? 'strong' : day.score >= 45 ? 'workable' : 'lowkey'));
      }
      // BaZi of the day itself
      keys.push('bz.dstem.' + C.STEMS[p.day.stem], 'bz.dbranch.' + C.BRANCHES[db], 'bz.dpillar.' + p.day.cn);
      if (C.branchClash(mb) === db) keys.push('bz.clashMonth');
      if (C.branchHarm(mb) === db) keys.push('bz.unionMonth');
      if (LIU_HAI[mb] === db) keys.push('bz.harmMonth');
      if ((C.THREE_HARMONY[mb] || []).indexOf(db) >= 0 && mb !== db) keys.push('bz.trineMonth');
      if (C.branchClash(p.year.branch) === db) keys.push('bz.clashYear');
      // Qimen day plate (Host 主, value posture)
      var ph = plateKeys('qm.d.', r.chart, r.formations, 'value', mb, keys);
      return { keys: keys, chart: r.chart, pillars: p, phases: ph, lunar: lun, tz: tz, score: day ? day.score : null };
    });
  }

  // Features for one instrument on one day: the market day plus its asset chart and sector star.
  function assetDayKeys(md, instrument) {
    var C = global.QPCore, Z = global.QPZwFly, S = global.QPSystems, keys = [];
    var a = assetChart(instrument), p = md.pillars;
    if (a) {
      var tg = C.tenGod(a.dm, p.day.stem);
      keys.push('as.tg.' + tg.cn);
      if (C.branchClash(a.dayBranch) === p.day.branch) keys.push('as.clashDay');
      if (C.branchHarm(a.dayBranch) === p.day.branch) keys.push('as.unionDay');
      var el = C.STEM_ELEM[p.day.stem];
      if ((a.deep.favourable || []).indexOf(el) >= 0) keys.push('as.fav');
      if ((a.deep.unfavourable || []).indexOf(el) >= 0) keys.push('as.unfav');
      [['d', p.day.stem], ['m', p.month.stem], ['y', p.year.stem]].forEach(function (L) {
        var f = Z.flyFrom(a.zwds, L[1], a.where);
        if (f[0].to !== null && a.byBranch[f[0].to]) keys.push('zw.' + L[0] + '.lu.' + a.byBranch[f[0].to]);
        if (f[3].to !== null && a.byBranch[f[3].to]) keys.push('zw.' + L[0] + '.ji.' + a.byBranch[f[3].to]);
      });
      usefulGodKeys('qm.d.', md.chart, a.ugChar, plateStemChar(p.day.i), keys);
    }
    if (instrument && instrument.star) {
      var life = md.phases.life;
      if (life && [life.starCn, life.star2Cn].indexOf(instrument.star) >= 0) keys.push('sec.inLife');
      var st = S.starSeason(STAR_ELEM[instrument.star], p.month.branch);
      if (st) keys.push(st.key === 'prosperous' || st.key === 'strong' ? 'sec.season.good' : st.key === 'trapped' || st.key === 'dead' ? 'sec.season.bad' : 'sec.season.mid');
    }
    return keys;
  }

  // Features for a two-hour block (Guest 客, technical posture). branch = the double-hour's branch index.
  function hourBlockKeys(dt, branch, zone, instrument) {
    var tz = tzOffset(zone, dt);
    return withTz(tz, function () {
      var Q = global.QPQimen, keys = [];
      var r = Q.chartFor('hour', { y: dt.y, m: dt.m, d: dt.d, hour: hourOfBranch(branch), min: 0 });
      plateKeys('qm.h.', r.chart, r.formations, 'technical', r.pillars.month.branch, keys);
      var a = assetChart(instrument);
      if (a) usefulGodKeys('qm.h.', r.chart, a.ugChar, plateStemChar(r.pillars.hour.i), keys);
      return keys;
    });
  }

  /* ---------------- the confirmatory tier ----------------
   * Fixed before any data was run (QiPath 10.60.0). expected: +1 the tradition expects a higher outcome when the
   * feature is on, -1 lower. scope: which series the test runs on. */
  var HYPOTHESES = [
    { id: 'H1', feature: 'qm.d.wuVoid', outcome: 'ret5', expected: -1, scope: 'index', plate: 'Day plate',
      rule: '戊 in a void palace (value trap)', read: '5-day return is lower' },
    { id: 'H2', feature: 'qm.d.wuTomb', outcome: 'dd5', expected: -1, scope: 'index', plate: 'Day plate',
      rule: '戊 in its tomb (戌, Qian)', read: '5-day drawdown is deeper' },
    { id: 'H3', feature: 'qm.h.wuGeng', outcome: 'ret', expected: -1, scope: 'hourly', plate: 'Hour plate',
      rule: '戊 over 庚 (capital flight)', read: 'the two-hour block falls' },
    { id: 'H4', feature: 'qm.d.gengWu', outcome: 'ret', expected: -1, scope: 'index', plate: 'Day plate',
      rule: '庚 over 戊 (suppressed capital)', read: 'the day\'s return is lower' },
    { id: 'H5', feature: 'qm.d.lifeVoid', outcome: 'ret20', expected: -1, scope: 'index', plate: 'Day plate',
      rule: '生门 in a void palace (no real yield)', read: '20-day return is lower' },
    { id: 'H6', feature: 'qm.d.yield.HIGH_YIELD', outcome: 'ret20', expected: 1, scope: 'index', plate: 'Day plate',
      rule: 'The 生门 palace feeds the 戊 palace (high yield)', read: '20-day return is higher' },
    { id: 'H7', feature: 'qm.h.strat.momentum', outcome: 'cont', expected: 1, scope: 'hourly', plate: 'Hour plate',
      rule: 'Momentum pattern 伤门 · 九天 · 天冲 in one palace', read: 'the block continues the previous block\'s direction' },
    { id: 'H8', feature: 'sec.season.good', outcome: 'ex', expected: 1, scope: 'sector', plate: 'Month, star seasons',
      rule: 'The sector\'s star is Prosperous or Strong in the month', read: 'the sector beats the index' },
    { id: 'H9', feature: 'sec.inLife', outcome: 'ex20', expected: 1, scope: 'sector', plate: 'Day plate',
      rule: 'The sector\'s star sits in the 生门 palace', read: 'the sector beats the index over 20 days' },
    { id: 'H10', feature: 'alm.do.开市', outcome: 'ret', expected: 1, scope: 'indexSG', plate: 'Almanac',
      rule: '开市 (open for business) on the day\'s do list', read: 'the day\'s return is higher in Singapore' },
    { id: 'H11', feature: 'alm.officer.破', outcome: 'absret', expected: 1, scope: 'index', plate: 'Almanac',
      rule: '破 (Break) day officer', read: 'the day moves more' },
    { id: 'H12', feature: 'as.tg.劫财', outcome: 'ex', expected: -1, scope: 'asset', plate: 'BaZi, asset chart',
      rule: 'Rob Wealth 劫财 day for the asset\'s Day Master', read: 'the asset lags its index' },
    { id: 'H13', feature: 'zw.d.ji.财帛', outcome: 'ex', expected: -1, scope: 'asset', plate: 'Zi Wei, asset chart',
      rule: 'The day\'s 化忌 lands in the asset\'s Wealth palace 财帛', read: 'the asset lags its index' },
    { id: 'H14', feature: 'qm.h.fuyin', outcome: 'range', expected: -1, scope: 'hourly', plate: 'Hour plate',
      rule: '伏吟 plate (everything in its home palace)', read: 'the block\'s range is narrower' },
    { id: 'H15', feature: 'qp.label.strong', outcome: 'ret', expected: 1, scope: 'index', plate: 'QiPath daily verdict',
      rule: 'QiPath\'s daily verdict is "Strong day"', read: 'the day\'s return is higher' }
  ];

  var OUTCOMES = {
    ret: { label: 'Return of the bar', lag: 5 },
    ret5: { label: '5-day forward return', lag: 5 },
    ret20: { label: '20-day forward return', lag: 20 },
    absret: { label: 'Size of the move (absolute return)', lag: 5 },
    range: { label: 'High-low range', lag: 5 },
    dd5: { label: 'Worst 5-day drawdown', lag: 5 },
    cont: { label: 'Continuation of the previous block', lag: 3 },
    ex: { label: 'Return beyond the index', lag: 5 },
    ex20: { label: '20-day return beyond the index', lag: 20 }
  };
  var EXPLORE_OUTCOMES = { daily: ['ret', 'absret'], hourly: ['ret', 'range'], asset: ['ex'] };

  // Placebo rules for the live ledger: made-up day labels that fall on about 1 day in 9, so the screen can show what
  // chance looks like beside the real rules.
  var PLACEBOS = ['P1', 'P2', 'P3', 'P4', 'P5'];
  function placeboOn(id, dateIso) {
    var h = 2166136261, s = id + '|' + dateIso;
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = (h * 16777619) >>> 0; }
    return h % 9 === 0;
  }

  /* ================= statistics ================= */

  function normCdf(z) {
    var t = 1 / (1 + 0.2316419 * Math.abs(z)), d = 0.3989422804014327 * Math.exp(-z * z / 2);
    var p = d * t * (0.319381530 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))));
    return z > 0 ? 1 - p : p;
  }
  function twoSided(z) { return 2 * (1 - normCdf(Math.abs(z))); }

  function invert(M) {
    var n = M.length, A = M.map(function (r, i) { var row = r.slice(); for (var j = 0; j < n; j++) row.push(i === j ? 1 : 0); return row; });
    for (var c = 0; c < n; c++) {
      var piv = c;
      for (var r = c + 1; r < n; r++) if (Math.abs(A[r][c]) > Math.abs(A[piv][c])) piv = r;
      if (Math.abs(A[piv][c]) < 1e-12) { A[piv][c] = 1e-12; }
      var tmp = A[c]; A[c] = A[piv]; A[piv] = tmp;
      var v = A[c][c];
      for (var j2 = 0; j2 < 2 * n; j2++) A[c][j2] /= v;
      for (var r2 = 0; r2 < n; r2++) if (r2 !== c) {
        var f = A[r2][c];
        if (f) for (var j3 = 0; j3 < 2 * n; j3++) A[r2][j3] -= f * A[c][j3];
      }
    }
    return A.map(function (r) { return r.slice(n); });
  }

  // A design of calendar controls. rows[i].ctrl is an array of 0/1 dummies; an intercept is added here.
  function Design(ctrlRows) {
    var N = ctrlRows.length, k = (ctrlRows[0] || []).length + 1, X = [];
    for (var i = 0; i < N; i++) X.push([1].concat(ctrlRows[i]));
    // drop all-zero columns so the matrix stays invertible on short samples
    var keep = [];
    for (var c = 0; c < k; c++) { var any = false; for (var r = 0; r < N; r++) if (X[r][c]) { any = true; break; } if (any || c === 0) keep.push(c); }
    X = X.map(function (row) { return keep.map(function (c) { return row[c]; }); });
    k = keep.length;
    var XtX = [];
    for (var a = 0; a < k; a++) { XtX.push([]); for (var b = 0; b < k; b++) { var s = 0; for (var r3 = 0; r3 < N; r3++) s += X[r3][a] * X[r3][b]; XtX[a].push(s); } }
    var inv = invert(XtX);
    this.N = N; this.k = k; this.X = X; this.inv = inv;
  }
  Design.prototype.resid = function (v) {
    var X = this.X, N = this.N, k = this.k, Xv = [], i, a;
    for (a = 0; a < k; a++) Xv.push(0);
    for (i = 0; i < N; i++) for (a = 0; a < k; a++) Xv[a] += X[i][a] * v[i];
    var beta = this.inv.map(function (row) { var s = 0; for (var j = 0; j < k; j++) s += row[j] * Xv[j]; return s; });
    var out = new Array(N);
    for (i = 0; i < N; i++) { var f = 0; for (a = 0; a < k; a++) f += X[i][a] * beta[a]; out[i] = v[i] - f; }
    return out;
  };
  // Residual of a 0/1 feature given only the rows where it is on.
  Design.prototype.residIdx = function (idx) {
    var X = this.X, N = this.N, k = this.k, Xv = [], a, j;
    for (a = 0; a < k; a++) Xv.push(0);
    for (j = 0; j < idx.length; j++) for (a = 0; a < k; a++) Xv[a] += X[idx[j]][a];
    var beta = this.inv.map(function (row) { var s = 0; for (var q = 0; q < k; q++) s += row[q] * Xv[q]; return s; });
    var out = new Array(N);
    for (var i = 0; i < N; i++) { var f = 0; for (a = 0; a < k; a++) f += X[i][a] * beta[a]; out[i] = -f; }
    for (j = 0; j < idx.length; j++) out[idx[j]] += 1;
    return out;
  };

  // Effect of a feature on an outcome, controlling for the calendar. Returns b (difference in the outcome when the
  // feature is on), its Newey–West t, the raw means on and off, and the sign in each third of the sample.
  function effect(D, yr, idx, y, lag) {
    var N = D.N, xr = D.residIdx(idx), xx = 0, xy = 0, i;
    for (i = 0; i < N; i++) { xx += xr[i] * xr[i]; xy += xr[i] * yr[i]; }
    if (xx < 1e-9) return null;
    var b = xy / xx, u = new Array(N);
    for (i = 0; i < N; i++) u[i] = xr[i] * (yr[i] - b * xr[i]);
    var S = 0;
    for (i = 0; i < N; i++) S += u[i] * u[i];
    for (var l = 1; l <= lag; l++) {
      var w = 1 - l / (lag + 1), s = 0;
      for (i = l; i < N; i++) s += u[i] * u[i - l];
      S += 2 * w * s;
    }
    var se = Math.sqrt(Math.max(S, 1e-30)) / xx;
    var on = {}, sOn = 0, sAll = 0;
    for (i = 0; i < idx.length; i++) { on[idx[i]] = 1; sOn += y[idx[i]]; }
    for (i = 0; i < N; i++) sAll += y[i];
    var thirds = [0, 1, 2].map(function (t) {
      var lo = Math.floor(N * t / 3), hi = Math.floor(N * (t + 1) / 3), a = 0, c = 0;
      for (var q = lo; q < hi; q++) { a += xr[q] * yr[q]; c += xr[q] * xr[q]; }
      return c > 1e-9 ? (a / c > 0 ? 1 : a / c < 0 ? -1 : 0) : 0;
    });
    return { n: N, nOn: idx.length, b: b, se: se, t: b / se, meanOn: sOn / idx.length,
      meanOff: idx.length < N ? (sAll - sOn) / (N - idx.length) : null, thirds: thirds, xx: xx };
  }

  // Pseudo-random numbers with a fixed seed, so a run can be repeated exactly.
  function rng(seed) { var s = seed >>> 0 || 1; return function () { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }

  // The shifted-calendar null. The outcome series is rotated against the calendar; features and controls stay put.
  // For each shift, every feature's t is recomputed (simple errors, on both sides of the comparison) and the largest
  // |t| across all features is recorded. Returns per-feature p-values and the family-wise (max-|t|) p-values.
  function shiftNull(D, y, feats, shifts, seed) {
    var N = D.N, yr = D.resid(y), s2 = 0, i;
    for (i = 0; i < N; i++) s2 += yr[i] * yr[i];
    s2 /= Math.max(1, N - D.k - 1);
    var real = feats.map(function (f) { var s = 0; for (var j = 0; j < f.idx.length; j++) s += yr[f.idx[j]]; return Math.abs(s / Math.sqrt(s2 * f.xx)); });
    var beat = feats.map(function () { return 0; }), beatMax = feats.map(function () { return 0; }), maxT = [];
    var R = rng(seed || 12345), rot = new Array(N);
    for (var k = 0; k < shifts; k++) {
      var off = Math.floor(N * 0.1 + R() * N * 0.8);
      for (i = 0; i < N; i++) rot[i] = y[(i + off) % N];
      var u = D.resid(rot), m = 0, tk = new Array(feats.length);
      for (var f = 0; f < feats.length; f++) {
        var s = 0, ix = feats[f].idx;
        for (var j2 = 0; j2 < ix.length; j2++) s += u[ix[j2]];
        tk[f] = Math.abs(s / Math.sqrt(s2 * feats[f].xx));
        if (tk[f] > m) m = tk[f];
        if (tk[f] >= real[f]) beat[f]++;
      }
      maxT.push(m);
      for (var f2 = 0; f2 < feats.length; f2++) if (m >= real[f2]) beatMax[f2]++;
    }
    maxT.sort(function (a, b) { return a - b; });
    return { p: beat.map(function (c) { return (c + 1) / (shifts + 1); }), pMax: beatMax.map(function (c) { return (c + 1) / (shifts + 1); }),
      tSimple: real, maxT95: maxT[Math.floor(0.95 * (maxT.length - 1))] || null, maxT: maxT };
  }

  function holm(ps) {
    var m = ps.length, o = ps.map(function (p, i) { return [p, i]; }).sort(function (a, b) { return a[0] - b[0]; }), out = new Array(m), run = 0;
    o.forEach(function (e, r) { run = Math.max(run, Math.min(1, (m - r) * e[0])); out[e[1]] = run; });
    return out;
  }
  function bh(ps) {
    var m = ps.length, o = ps.map(function (p, i) { return [p, i]; }).sort(function (a, b) { return a[0] - b[0]; }), out = new Array(m), run = 1;
    for (var r = m - 1; r >= 0; r--) { run = Math.min(run, o[r][0] * m / (r + 1)); out[o[r][1]] = run; }
    return out;
  }
  // Stouffer's combination of z-scores from independent samples (US and SG, or several assets).
  function stouffer(zs) { var z = zs.filter(function (v) { return isFinite(v); }); return z.length ? z.reduce(function (a, b) { return a + b; }, 0) / Math.sqrt(z.length) : NaN; }

  // The smallest difference in means a test can detect with 80% power at 5% two-sided.
  function mde(sd, nOn, n) { return 2.8 * sd * Math.sqrt(1 / nOn + 1 / Math.max(1, n - nOn)); }

  // Too rare to test: under 1 bar in 100, or fewer than 30 bars.
  function tooRare(nOn, n) { return nOn < 30 || nOn / n < 0.01; }

  // The live checkpoints: an O'Brien–Fleming-style boundary, stricter at the early looks.
  var CHECKPOINTS = [63, 126, 250];
  function boundary(n) { return 1.96 * Math.sqrt(250 / n); }

  // Welch's comparison of outcome means on signal days vs other days.
  function welch(on, off) {
    var mean = function (a) { return a.reduce(function (s, v) { return s + v; }, 0) / a.length; };
    var vr = function (a, m) { return a.reduce(function (s, v) { return s + (v - m) * (v - m); }, 0) / Math.max(1, a.length - 1); };
    if (on.length < 2 || off.length < 2) return { nOn: on.length, nOff: off.length, diff: null, z: null };
    var m1 = mean(on), m2 = mean(off), se = Math.sqrt(vr(on, m1) / on.length + vr(off, m2) / off.length);
    return { nOn: on.length, nOff: off.length, meanOn: m1, meanOff: m2, diff: m1 - m2, z: se > 0 ? (m1 - m2) / se : null };
  }

  /* ---------------- personal mode: your own trade journal ----------------
   * rows: [{ date: 'YYYY-MM-DD', time: 'HH:MM' | '', r: number }] in Singapore time. user: the app's profile.
   * Splits R-multiples by the day's Ten God to the Day Master, the QiPath daily label, and the hour plate's capital
   * status, and compares each group with the rest. */
  function journal(rows, user) {
    var C = global.QPCore, G = global.QPGuide, I = global.QPInvest, groups = {};
    var put = function (k, r) { (groups[k] = groups[k] || []).push(r); };
    rows.forEach(function (row) {
      var dt = parseIso(row.date);
      if (!dt.y || !isFinite(row.r)) return;
      var hm = /^(\d{1,2}):(\d{2})$/.exec(row.time || ''), hour = hm ? +hm[1] : 12;
      var p = C.fourPillars(dt.y, dt.m, dt.d, hour, hm ? +hm[2] : 0);
      if (user && user.pillars) {
        var tg = C.tenGod(user.pillars.day.stem, p.day.stem);
        put('Day is ' + tg.en + ' ' + tg.cn + ' to you', row.r);
      }
      try { var d = G.daily(dt, user); put('QiPath day: ' + d.label, row.r); } catch (e) { /* skip */ }
      if (hm) {
        try {
          var rd = I.read(user, { y: dt.y, m: dt.m, d: dt.d, hour: hour, min: +hm[2] }, { style: 'technical' });
          put('Hour plate capital: ' + rd.phases.capital.status, row.r);
        } catch (e2) { /* skip */ }
      }
    });
    var all = rows.map(function (r) { return r.r; }).filter(isFinite);
    return Object.keys(groups).map(function (k) {
      var on = groups[k], off = [], seen = 0;
      // the rest = all trades minus this group's (by count of values)
      var pool = all.slice();
      on.forEach(function (v) { var i = pool.indexOf(v); if (i >= 0) { pool.splice(i, 1); seen++; } });
      off = pool;
      var w = welch(on, off);
      w.group = k;
      return w;
    }).sort(function (a, b) { return Math.abs(b.z || 0) - Math.abs(a.z || 0); });
  }

  /* ---------------- reading the results files ---------------- */
  function verdictOf(f) {
    if (f.live === 'confirmed') return 'Live-confirmed';
    if (f.holdout === 'pass') return 'Held out';
    if (f.status === 'candidate') return 'Candidate';
    if (f.status === 'rare') return 'Too rare to test';
    return 'No signal';
  }

  // Which tracked rules are on today, for the Today screen. rules: the live ledger's rule list.
  function today(rules, dt) {
    var out = [];
    ['America/New_York', 'Asia/Singapore'].forEach(function (zone) {
      var md = null;
      try { md = marketDay(dt, zone); } catch (e) { md = null; }
      if (!md) return;
      var on = {};
      md.keys.forEach(function (k) { on[k] = 1; });
      (rules || []).forEach(function (r) {
        if (r.feature.indexOf('qm.d.') !== 0 && r.feature.indexOf('alm.') !== 0 && r.feature.indexOf('bz.') !== 0 && r.feature.indexOf('qp.') !== 0) return;
        if (r.market && r.market !== (zone === 'Asia/Singapore' ? 'SG' : 'US')) return;
        if (on[r.feature]) out.push({ rule: r, market: zone === 'Asia/Singapore' ? 'SG' : 'US' });
      });
    });
    return out;
  }

  global.QPBacktest = {
    VERSION: VERSION, PERIODS: PERIODS, INSTRUMENTS: INSTRUMENTS, inst: inst, HYPOTHESES: HYPOTHESES, OUTCOMES: OUTCOMES,
    EXPLORE_OUTCOMES: EXPLORE_OUTCOMES, PLACEBOS: PLACEBOS, placeboOn: placeboOn, REPO_RAW: REPO_RAW, REPO_ACTIONS: REPO_ACTIONS,
    tzOffset: tzOffset, withTz: withTz, plateStemChar: plateStemChar, marketDay: marketDay, assetDayKeys: assetDayKeys, hourBlockKeys: hourBlockKeys, assetChart: assetChart,
    branchOfHour: branchOfHour, hourOfBranch: hourOfBranch, BRANCH_CN: BRANCH_CN, iso: iso, parseIso: parseIso,
    Design: Design, effect: effect, shiftNull: shiftNull, holm: holm, bh: bh, stouffer: stouffer, normCdf: normCdf, twoSided: twoSided,
    mde: mde, tooRare: tooRare, CHECKPOINTS: CHECKPOINTS, boundary: boundary, welch: welch, journal: journal, verdictOf: verdictOf, today: today
  };
})(typeof window !== 'undefined' ? window : globalThis);
