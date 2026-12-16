/* QiPath Pro: World Events (天下事).
 *
 * Matches major world events (wars, disasters, policy and rate decisions, economic shocks, market turmoil) to market
 * moves, and to BaZi, Zi Wei and Qimen readings of the world and of eight countries. Three separate questions:
 *   1. Did the events move markets?            (an event study; no metaphysics)
 *   2. Do the charts flag when events happen?   (event rates on flagged days against other days)
 *   3. Do the charts flag how hard markets react? (the size of the move on flagged events against other events)
 * The flags below were fixed on 2026-12-12 (FLAG_VERSION 1), before any event was matched to them. Country "birth"
 * charts are conventions and several founding hours are not recorded; where the hour is unknown only the year, month
 * and day pillars are used and there is no Zi Wei chart. Shared by the app (ES5) and tools/backtest.js.
 */
(function (global) {
  'use strict';

  var FLAG_VERSION = 1;

  // tz: the fixed UTC offset used for the country's dates (daylight saving is ignored). markets: what its events are
  // measured on. hourKnown false: the founding hour is not documented, so the hour pillar and Zi Wei are not used.
  var COUNTRIES = [
    { id: 'US', name: 'United States', cn: '美國', tz: -5, birth: { y: 1776, m: 7, d: 4, hour: 17, min: 10, tz: -5 }, hourKnown: true,
      chart: 'Declaration of Independence, 4 July 1776, 17:10 Philadelphia (the Sibly chart, one of several conventions)',
      markets: ['GSPC', 'DXY', 'GOLD'] },
    { id: 'UK', name: 'United Kingdom', cn: '英國', tz: 0, birth: { y: 1801, m: 1, d: 1, hour: 0, min: 0, tz: 0 }, hourKnown: true,
      chart: 'Acts of Union, 1 January 1801, 00:00 London', markets: ['FTSE', 'GBPUSD'] },
    { id: 'FR', name: 'France', cn: '法國', tz: 1, birth: { y: 1958, m: 10, d: 4, hour: 12, min: 0, tz: 1 }, hourKnown: false,
      chart: 'Fifth Republic, 4 October 1958 (hour not recorded)', markets: ['CAC', 'EURUSD'] },
    { id: 'SA', name: 'Saudi Arabia', cn: '沙特', tz: 3, birth: { y: 1932, m: 9, d: 23, hour: 12, min: 0, tz: 3 }, hourKnown: false,
      chart: 'Unification, 23 September 1932 (hour not recorded)', markets: ['TASI', 'CRUDE'] },
    { id: 'JP', name: 'Japan', cn: '日本', tz: 9, birth: { y: 1947, m: 5, d: 3, hour: 12, min: 0, tz: 9 }, hourKnown: false,
      chart: 'Current constitution in force, 3 May 1947 (hour not recorded)', markets: ['N225', 'USDJPY'] },
    { id: 'IN', name: 'India', cn: '印度', tz: 5.5, birth: { y: 1947, m: 8, d: 15, hour: 0, min: 0, tz: 5.5 }, hourKnown: true,
      chart: 'Independence, 15 August 1947, 00:00 New Delhi', markets: ['SENSEX', 'USDINR'] },
    { id: 'RU', name: 'Russia', cn: '俄羅斯', tz: 3, birth: { y: 1991, m: 12, d: 25, hour: 12, min: 0, tz: 3 }, hourKnown: false,
      chart: 'Russian Federation, 25 December 1991 (hour not recorded)', markets: ['MOEX', 'USDRUB', 'CRUDE'] },
    { id: 'SG', name: 'Singapore', cn: '新加坡', tz: 8, birth: { y: 1965, m: 8, d: 9, hour: 12, min: 0, tz: 7.5 }, hourKnown: false,
      chart: 'Independence, 9 August 1965 (hour not recorded)', markets: ['STI', 'USDSGD'] }
  ];
  var WORLD = { id: 'WORLD', name: 'The world', cn: '天下', tz: 0, chart: 'No chart: the world plates on UTC dates', markets: ['GSPC', 'GOLD', 'CRUDE', 'VIX'] };
  function country(id) { if (id === 'WORLD') return WORLD; for (var i = 0; i < COUNTRIES.length; i++) if (COUNTRIES[i].id === id) return COUNTRIES[i]; return null; }

  // Markets that only World Events uses (the others come from Backtest Lab and Market Forecast).
  var MARKETS = [
    { id: 'FTSE', symbol: '^FTSE', name: 'FTSE 100' }, { id: 'CAC', symbol: '^FCHI', name: 'CAC 40' },
    { id: 'TASI', symbol: '^TASI.SR', name: 'Tadawul All Share' }, { id: 'N225', symbol: '^N225', name: 'Nikkei 225' },
    { id: 'SENSEX', symbol: '^BSESN', name: 'BSE Sensex' }, { id: 'MOEX', symbol: 'IMOEX.ME', name: 'MOEX Russia' },
    { id: 'USDINR', symbol: 'INR=X', name: 'USD/INR' }, { id: 'USDRUB', symbol: 'RUB=X', name: 'USD/RUB' },
    { id: 'DXY', symbol: 'DX-Y.NYB', name: 'US Dollar Index' }, { id: 'VIX', symbol: '^VIX', name: 'VIX (US volatility index)' }
  ];
  var MARKET_NAMES = { GSPC: 'S&P 500', STI: 'Straits Times Index', USDSGD: 'USD/SGD', USDJPY: 'USD/JPY', EURUSD: 'EUR/USD', GBPUSD: 'GBP/USD', GOLD: 'Gold', CRUDE: 'Crude oil (WTI)' };
  MARKETS.forEach(function (m) { MARKET_NAMES[m.id] = m.name; });

  var CATEGORIES = {
    nature: 'Natural disasters (earthquakes, eruptions, storms, floods, fires)',
    conflict: 'Wars, attacks and unrest',
    policy: 'Central-bank and government policy',
    economy: 'Economic shocks and data',
    markets: 'Market turmoil (volatility and oil shocks)'
  };

  /* ---------------- the flags, fixed before any matching ---------------- */
  var COUNTRY_FLAGS = [
    { k: 'bz.dayClash', plain: 'the day\'s branch clashes the country\'s day branch (冲)' },
    { k: 'bz.monthClash', plain: 'the month\'s branch clashes the country\'s day branch' },
    { k: 'bz.yearClash', plain: 'the year\'s branch clashes the country\'s day branch (太岁冲)' },
    { k: 'bz.day7k', plain: 'a Seven Killings (七杀) day for the country\'s chart: pressure and confrontation' },
    { k: 'bz.dayRob', plain: 'a Rob Wealth (劫财) day for the country\'s chart: loss and rivalry' },
    { k: 'bz.dayHurt', plain: 'a Hurting Officer (伤官) day for the country\'s chart: rebellion against authority' },
    { k: 'bz.month7k', plain: 'a Seven Killings (七杀) month for the country\'s chart' },
    { k: 'bz.year7k', plain: 'a Seven Killings (七杀) year for the country\'s chart' },
    { k: 'bz.dayFuyin', plain: 'the day repeats the country\'s own day pillar (伏吟)' },
    { k: 'bz.dayFanyin', plain: 'the day opposes the country\'s day pillar in both stem and branch (反吟, 天克地冲)' },
    { k: 'qm.d.ugVoid', plain: 'the country\'s Useful God (用神) sits in an empty palace on the day plate' },
    { k: 'qm.d.ugTiger', plain: 'the country\'s Useful God sits with White Tiger (白虎) on the day plate: injury and force' },
    { k: 'qm.d.ugDeath', plain: 'the country\'s Useful God sits with the Death Gate (死门) on the day plate' },
    { k: 'qm.d.ugGeng', plain: 'the country\'s Useful God meets 庚, the obstacle, on the day plate' },
    { k: 'qm.m.ugVoid', plain: 'the country\'s Useful God sits in an empty palace on the month plate' },
    { k: 'zw.d.ji.命宫', plain: 'the day\'s obstruction star (化忌) enters the country\'s Life palace', hour: true },
    { k: 'zw.d.ji.官禄', plain: 'the day\'s obstruction star (化忌) enters the country\'s Career (government) palace', hour: true },
    { k: 'zw.m.ji.官禄', plain: 'the month\'s obstruction star (化忌) enters the country\'s Career (government) palace', hour: true },
    { k: 'zw.y.ji.命宫', plain: 'the year\'s obstruction star (化忌) enters the country\'s Life palace', hour: true }
  ];
  var WORLD_FLAGS = [
    { k: 'w.qm.fuyin', plain: 'the world day plate is frozen (伏吟): stagnation' },
    { k: 'w.qm.fanyin', plain: 'the world day plate is reversed (反吟): sudden reversals' },
    { k: 'w.qm.wuGeng', plain: 'capital (戊) meets the obstacle (庚) on the world day plate' },
    { k: 'w.qm.wuVoid', plain: 'capital (戊) sits in an empty palace on the world day plate' },
    { k: 'w.qm.m.wuGeng', plain: 'capital (戊) meets the obstacle (庚) on the world month plate' },
    { k: 'w.alm.po', plain: 'an almanac Break day (破日): the day clashes the month' },
    { k: 'w.bz.suipo', plain: 'the day clashes the year\'s branch (歲破)' }
  ];
  function flagsFor(id) {
    if (id === 'WORLD') return WORLD_FLAGS;
    var c = country(id);
    return COUNTRY_FLAGS.filter(function (f) { return !f.hour || (c && c.hourKnown); });
  }
  var PLAIN = {};
  COUNTRY_FLAGS.concat(WORLD_FLAGS).forEach(function (f) { PLAIN[f.k] = f.plain; });

  /* ---------------- charts ---------------- */
  var YI = ['戊', '己', '庚', '辛', '壬', '癸'];
  function stemChar(sb) { var C = global.QPCore; return sb % 10 === 0 ? YI[Math.floor(sb / 10)] : C.STEMS[sb % 10]; }
  function stemClash(a, b) { return (a < 4 && b === a + 6) || (b < 4 && a === b + 6); }
  var charts = {};
  function chartOf(c) {
    if (charts[c.id]) return charts[c.id];
    var C = global.QPCore, A = global.QPAstro, S = global.QPSystems, b = c.birth;
    var p = C.birthPillars({ y: b.y, m: b.m, d: b.d, hour: b.hour, min: b.min, tz: b.tz }), z = null, byBranch = {}, where = {};
    if (c.hourKnown) {
      var B = global.QPBacktest;
      z = B.withTz(b.tz, function () { return S.zwds(A.toLunar(b.y, b.m, b.d), p.hourBranch, p.year.stem, p.year.branch); });
      z.palaces.forEach(function (pl) { byBranch[pl.branch] = pl.name; pl.stars.concat(pl.minors || []).forEach(function (s) { where[s] = pl.branch; }); });
    }
    return (charts[c.id] = { pillars: p, dm: p.day.stem, dayBranch: p.day.branch, daySb: p.day.i, ug: stemChar(p.day.i), zwds: z, byBranch: byBranch, where: where });
  }

  var plateCache = {};
  function plate(kind, dt, tz) {
    var k = kind + dt.y + '-' + dt.m + '-' + dt.d + '|' + tz;
    if (plateCache[k]) return plateCache[k];
    var n = 0; for (var q in plateCache) if (plateCache.hasOwnProperty(q)) n++;
    if (n > 3000) plateCache = {};
    var B = global.QPBacktest;
    return (plateCache[k] = B.withTz(tz, function () { return global.QPQimen.chartFor(kind, { y: dt.y, m: dt.m, d: dt.d, hour: 12, min: 0 }); }));
  }
  function ugFlags(px, chart, ch, out) {
    var u = global.QPQimen.findPalace(chart, 'stem', ch.ug);
    if (!u) return;
    if (u.isEmpty) out.push(px + 'ugVoid');
    if (u.spirit === '白虎') out.push(px + 'ugTiger');
    if (u.gate === '死门') out.push(px + 'ugDeath');
    if (u.heavenStemCn === '庚' || u.earthStemCn === '庚') out.push(px + 'ugGeng');
  }

  // The flags on for one country (or the world) on one date: dt is the country's own date (UTC for the world).
  function flags(id, dt) {
    var C = global.QPCore, out = [];
    if (id === 'WORLD') {
      var r = plate('day', dt, 0), ch = r.chart, p = r.pillars, ph = global.QPInvest.phases(ch, 'value');
      if (ch.meta && ch.meta.fuYin) out.push('w.qm.fuyin');
      if (ch.meta && ch.meta.fanYin) out.push('w.qm.fanyin');
      ph.capital.alerts.forEach(function (a) { if (a.code === 'CAPITAL_FLIGHT') out.push('w.qm.wuGeng'); if (a.code === 'VALUE_TRAP') out.push('w.qm.wuVoid'); });
      var rm = plate('month', dt, 0), phm = global.QPInvest.phases(rm.chart, 'value');
      phm.capital.alerts.forEach(function (a) { if (a.code === 'CAPITAL_FLIGHT') out.push('w.qm.m.wuGeng'); });
      if (C.branchClash(p.month.branch) === p.day.branch) out.push('w.alm.po');
      if (C.branchClash(p.year.branch) === p.day.branch) out.push('w.bz.suipo');
      return out;
    }
    var c = country(id), k = chartOf(c), rd = plate('day', dt, c.tz), pd = rd.pillars;
    if (C.branchClash(k.dayBranch) === pd.day.branch) out.push('bz.dayClash');
    if (C.branchClash(k.dayBranch) === pd.month.branch) out.push('bz.monthClash');
    if (C.branchClash(k.dayBranch) === pd.year.branch) out.push('bz.yearClash');
    var tg = function (s) { return C.tenGod(k.dm, s).cn; };
    if (tg(pd.day.stem) === '七杀') out.push('bz.day7k');
    if (tg(pd.day.stem) === '劫财') out.push('bz.dayRob');
    if (tg(pd.day.stem) === '伤官') out.push('bz.dayHurt');
    if (tg(pd.month.stem) === '七杀') out.push('bz.month7k');
    if (tg(pd.year.stem) === '七杀') out.push('bz.year7k');
    if (pd.day.i === k.daySb) out.push('bz.dayFuyin');
    if (stemClash(pd.day.stem, k.dm) && C.branchClash(k.dayBranch) === pd.day.branch) out.push('bz.dayFanyin');
    ugFlags('qm.d.', rd.chart, k, out);
    var mo = [];
    ugFlags('qm.m.', plate('month', dt, c.tz).chart, k, mo);
    if (mo.indexOf('qm.m.ugVoid') >= 0) out.push('qm.m.ugVoid');
    if (k.zwds) {
      var Z = global.QPZwFly;
      [['d', pd.day.stem], ['m', pd.month.stem], ['y', pd.year.stem]].forEach(function (L) {
        var f = Z.flyFrom(k.zwds, L[1], k.where), to = f[3].to, name = to !== null ? k.byBranch[to] : null;
        if (name) out.push('zw.' + L[0] + '.ji.' + name);
      });
    }
    var allowed = {};
    flagsFor(id).forEach(function (f) { allowed[f.k] = 1; });
    return out.filter(function (x) { return allowed[x]; });
  }

  // The country's own date for a UTC moment.
  function localDate(id, utcMs) {
    var c = country(id), d = new Date(utcMs + c.tz * 3600e3);
    return { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate() };
  }

  global.QPWorld = { FLAG_VERSION: FLAG_VERSION, COUNTRIES: COUNTRIES, WORLD: WORLD, country: country, MARKETS: MARKETS, MARKET_NAMES: MARKET_NAMES,
    CATEGORIES: CATEGORIES, COUNTRY_FLAGS: COUNTRY_FLAGS, WORLD_FLAGS: WORLD_FLAGS, flagsFor: flagsFor, PLAIN: PLAIN, flags: flags,
    chartOf: chartOf, localDate: localDate };
})(typeof window !== 'undefined' ? window : globalThis);
