/* QiPath Pro: Market Forecast (市運).
 *
 * The traditional reading for each market session: a leaning (rising, falling or choppy) from the Qimen day plate as
 * Invest (js/invest.js) reads it, nudged by where each instrument's ruling star sits and by its own Useful God where it
 * has a listing-day chart, plus the best and worst double-hours from the hour plates.
 *
 * These are readings, not predictions that have been shown to work. Every reading is committed to GitHub before the
 * session opens and scored after it closes (tools/backtest.js forecast / score), and the same fixed rule is scored on
 * every past session (forecast-history), so each reading is shown beside its own track record against chance. The rule
 * below was fixed on 2026-12-12 before any of it was scored; a change to it is a new RULE_VERSION and a new record.
 * Shared by the app (ES5) and the Node runner.
 */
(function (global) {
  'use strict';

  var RULE_VERSION = 1;
  var NY = 'America/New_York', SG = 'Asia/Singapore';

  // group: Indices, ETFs, Equities, Commodities, FX. zone: the exchange's clock for equities; commodities and FX trade
  // around the clock and are read on Singapore time. star: the ruling star from the Invest sector map. bt: the
  // Backtest Lab instrument whose listing-day chart (BaZi, Useful God) is used.
  var INSTRUMENTS = [
    { id: 'GSPC', symbol: '^GSPC', name: 'S&P 500', group: 'Indices', zone: NY },
    { id: 'NDX', symbol: '^NDX', name: 'Nasdaq 100', group: 'Indices', zone: NY },
    { id: 'STI', symbol: '^STI', name: 'Straits Times Index', group: 'Indices', zone: SG },
    { id: 'SPY', symbol: 'SPY', name: 'SPDR S&P 500 ETF', group: 'ETFs', zone: NY, bt: 'SPY' },
    { id: 'QQQ', symbol: 'QQQ', name: 'Invesco QQQ', group: 'ETFs', zone: NY, bt: 'QQQ' },
    { id: 'ES3', symbol: 'ES3.SI', name: 'SPDR STI ETF', group: 'ETFs', zone: SG, bt: 'ES3' },
    { id: 'XLK', symbol: 'XLK', name: 'Technology SPDR', group: 'ETFs', zone: NY, star: '天英', bt: 'XLK' },
    { id: 'XLF', symbol: 'XLF', name: 'Financials SPDR', group: 'ETFs', zone: NY, star: '天心', bt: 'XLF' },
    { id: 'XLE', symbol: 'XLE', name: 'Energy SPDR', group: 'ETFs', zone: NY, star: '天英', bt: 'XLE' },
    { id: 'XLV', symbol: 'XLV', name: 'Health Care SPDR', group: 'ETFs', zone: NY, star: '天心', bt: 'XLV' },
    { id: 'D05', symbol: 'D05.SI', name: 'DBS Group', group: 'Equities', zone: SG, star: '天心' },
    { id: 'O39', symbol: 'O39.SI', name: 'OCBC', group: 'Equities', zone: SG, star: '天心' },
    { id: 'U11', symbol: 'U11.SI', name: 'UOB', group: 'Equities', zone: SG, star: '天心' },
    { id: 'Z74', symbol: 'Z74.SI', name: 'Singtel', group: 'Equities', zone: SG, star: '天柱', bt: 'Z74' },
    { id: 'C38U', symbol: 'C38U.SI', name: 'CapitaLand Integrated Commercial Trust', group: 'Equities', zone: SG, star: '天芮', bt: 'C38U' },
    { id: 'AAPL', symbol: 'AAPL', name: 'Apple', group: 'Equities', zone: NY, star: '天英' },
    { id: 'MSFT', symbol: 'MSFT', name: 'Microsoft', group: 'Equities', zone: NY, star: '天英' },
    { id: 'NVDA', symbol: 'NVDA', name: 'Nvidia', group: 'Equities', zone: NY, star: '天英' },
    { id: 'GOLD', symbol: 'GC=F', name: 'Gold', group: 'Commodities', zone: SG, global: true, star: '天柱' },
    { id: 'SILVER', symbol: 'SI=F', name: 'Silver', group: 'Commodities', zone: SG, global: true, star: '天柱' },
    { id: 'COPPER', symbol: 'HG=F', name: 'Copper', group: 'Commodities', zone: SG, global: true, star: '天任' },
    { id: 'CRUDE', symbol: 'CL=F', name: 'Crude oil (WTI)', group: 'Commodities', zone: SG, global: true, star: '天英' },
    { id: 'USDSGD', symbol: 'SGD=X', name: 'USD/SGD', group: 'FX', zone: SG, global: true, star: '天禽' },
    { id: 'EURUSD', symbol: 'EURUSD=X', name: 'EUR/USD', group: 'FX', zone: SG, global: true, star: '天禽' },
    { id: 'USDJPY', symbol: 'JPY=X', name: 'USD/JPY', group: 'FX', zone: SG, global: true, star: '天禽' },
    { id: 'GBPUSD', symbol: 'GBPUSD=X', name: 'GBP/USD', group: 'FX', zone: SG, global: true, star: '天禽' },
    { id: 'AUDUSD', symbol: 'AUDUSD=X', name: 'AUD/USD', group: 'FX', zone: SG, global: true, star: '天禽' }
  ];
  var GROUPS = ['Indices', 'ETFs', 'Equities', 'Commodities', 'FX'];
  function inst(id) { for (var i = 0; i < INSTRUMENTS.length; i++) if (INSTRUMENTS[i].id === id) return INSTRUMENTS[i]; return null; }
  // Which live job commits the calls: SG before 09:00 Singapore, US before 09:30 New York, GL (commodities and FX)
  // the evening before, before the futures and FX day begins.
  function callGroup(ins) { return ins.global ? 'GL' : ins.zone === NY ? 'US' : 'SG'; }

  var STAR_ELEM = { '天蓬': 'water', '天芮': 'earth', '天冲': 'wood', '天辅': 'wood', '天禽': 'earth', '天心': 'metal', '天柱': 'metal', '天任': 'earth', '天英': 'fire' };
  var GOOD_YIELD = { HIGH_YIELD: 1, DIRECT: 1, ALIGNED: 1 };
  var LEAN = { '1': 'Rising', '0': 'Choppy', '-1': 'Falling' };
  var LEAN_CN = { '1': '升', '0': '盤', '-1': '跌' };
  var ALERT_PLAIN = {
    VALUE_TRAP: 'Capital (戊) sits in an empty palace: the classics read money here as a value trap.',
    FROZEN_CAPITAL: 'Capital (戊) is locked in its tomb: money is read as frozen.',
    CAPITAL_FLIGHT: 'Capital (戊) meets the blade (庚): money is read as fleeing.',
    SUPPRESSED_CAPITAL: 'The blade (庚) sits over capital (戊): money is read as held down.'
  };

  var cache = {};
  function bt() { return global.QPBacktest; }
  function plates(px, dt, zone, hour, style) {
    var key = px + dt.y + '-' + dt.m + '-' + dt.d + '|' + hour + '|' + zone;
    if (cache[key]) return cache[key];
    var B = bt(), tz = B.tzOffset(zone, dt);
    var r = B.withTz(tz, function () { return global.QPInvest.read(null, { y: dt.y, m: dt.m, d: dt.d, hour: hour, min: 0 }, { style: style }); });
    var n = 0; for (var k in cache) if (cache.hasOwnProperty(k)) n++;
    if (n > 4000) cache = {};
    return (cache[key] = r);
  }
  function palacesWithStar(chart, star) {
    var out = [];
    [1, 2, 3, 4, 6, 7, 8, 9].forEach(function (n) { var p = chart.palacesByNumber[n]; if (p && (p.starCn === star || p.star2Cn === star)) out.push(p); });
    return out;
  }

  /* The leaning for one instrument on one date (the exchange's date for equities, Singapore's for commodities and FX).
   *   base   +1 rising: the day plate's verdict is a favourable set-up, capital is secure and the yield is real
   *          -1 falling: capital is blocked (戊 void, in its tomb, or meeting 庚)
   *           0 choppy: anything else
   *   nudges, one step each: the ruling star in an empty palace (-1) or with the Life Gate 生门 (+1); the star dead
   *          (-1) or prosperous (+1) in the month; the asset's Useful God in an empty palace (-1) or with 生门 (+1).
   *   final  clamped to -1..+1. */
  function lean(dt, ins) {
    var S = global.QPSystems, B = bt();
    var r = plates('d', dt, ins.zone, 12, 'value'), ph = r.phases, ch = r.chart, reasons = [], nudges = [];
    var base = 0;
    if (ph.capital.status === 'BLOCKED') {
      base = -1;
      ph.capital.alerts.forEach(function (a) { reasons.push(ALERT_PLAIN[a.code] || a.text || a.code); });
      reasons.push('So the market as a whole reads as falling.');
    } else if (r.verdict === 'Favourable set-up' && ph.capital.status === 'SECURE' && GOOD_YIELD[ph.yield.status]) {
      base = 1;
      reasons.push('The day plate is a favourable set-up: capital (戊) is secure and the Life Gate (生门) brings real yield, so the market as a whole reads as rising.');
    } else {
      reasons.push(ph.yield.status === 'ZERO' ? 'The Life Gate (生门) is empty: profit is read as unreliable, so the market as a whole reads as choppy.'
        : ph.capital.status === 'CAUTION' ? 'Capital (戊) needs care and the set-up is mixed, so the market as a whole reads as choppy.'
          : 'Capital (戊) is secure but the yield is ' + String(ph.yield.status || 'mixed').toLowerCase().replace('_', ' ') + ', so the market as a whole reads as choppy.');
    }
    if (ins.star) {
      var sp = palacesWithStar(ch, ins.star);
      if (sp.some(function (p) { return p.isEmpty; })) nudges.push([-1, ins.star + ', the star that rules this market, sits in an empty palace.']);
      else if (sp.some(function (p) { return p.gate === '生门'; })) nudges.push([1, ins.star + ', the star that rules this market, sits with the Life Gate (生门).']);
      var se = S.starSeason(STAR_ELEM[ins.star], r.pillars.month.branch);
      if (se && se.key === 'prosperous') nudges.push([1, ins.star + ' is at its peak this month.']);
      if (se && se.key === 'dead') nudges.push([-1, ins.star + ' is out of season this month.']);
    }
    var bi = ins.bt ? B.inst(ins.bt) : null, a = bi ? B.assetChart(bi) : null;
    if (a) {
      var ug = global.QPQimen.findPalace(ch, 'stem', a.ugChar);
      if (ug && ug.isEmpty) nudges.push([-1, 'Its own Useful God (用神, ' + a.ugChar + ' from its listing-day chart) sits in an empty palace.']);
      else if (ug && ug.gate === '生门') nudges.push([1, 'Its own Useful God (用神, ' + a.ugChar + ') sits with the Life Gate (生门).']);
    }
    var sum = base; nudges.forEach(function (n) { sum += n[0]; reasons.push(n[1]); });
    var l = Math.max(-1, Math.min(1, sum));
    if (l !== base) reasons.push('So for this market the reading moves ' + (l > base ? 'up' : 'down') + ' to ' + LEAN[l].toLowerCase() + '.');
    return { lean: l, label: LEAN[l], cn: LEAN_CN[l], base: base, nudges: nudges, reasons: reasons, verdict: r.verdict,
      capital: ph.capital.status, yieldStatus: ph.yield.status, dayPillar: r.pillars.day.cn };
  }

  // The double-hours read for a session: the four the exchange trades in (巳 午 未 申), or 辰 to 亥 (07:00 to 23:00
  // Singapore) for commodities and FX. Each scores +1/-1 for secure/blocked capital, +1/-1 for real/empty yield, and
  // +1 for a strategy pattern at 60 or more. The best is the highest score, the worst the lowest (earliest on ties).
  function sessionBranches(ins) { return ins.global ? [4, 5, 6, 7, 8, 9, 10, 11] : [5, 6, 7, 8]; }
  function hours(dt, ins) {
    var blocks = sessionBranches(ins).map(function (b) {
      var r = plates('h', dt, ins.zone, bt().hourOfBranch(b), 'technical'), ph = r.phases, s = 0;
      s += ph.capital.status === 'SECURE' ? 1 : ph.capital.status === 'BLOCKED' ? -1 : 0;
      s += GOOD_YIELD[ph.yield.status] ? 1 : ph.yield.status === 'ZERO' ? -1 : 0;
      var top = 0; r.strategies.forEach(function (x) { if (x.score > top) top = x.score; });
      if (top >= 60) s += 1;
      return { branch: b, score: s, capital: ph.capital.status, yieldStatus: ph.yield.status, verdict: r.verdict, pillar: r.pillars.hour.cn };
    });
    var best = blocks[0], worst = blocks[0];
    blocks.forEach(function (x) { if (x.score > best.score) best = x; if (x.score < worst.score) worst = x; });
    return { blocks: blocks, best: best.branch, worst: worst.branch, flat: best.score === worst.score };
  }

  // Clock times of a double-hour, in the instrument's zone and in Singapore. US sessions open at 09:30.
  function clock(b, ins, dt) {
    var B = bt(), start = (2 * b + 23) % 24, end = (start + 2) % 24, pad = function (h, m) { return (h < 10 ? '0' : '') + h + ':' + (m || '00'); };
    var sm = '00';
    if (!ins.global && ins.zone === NY && b === 5) { sm = '30'; }
    var em = '00', endH = end;
    if (!ins.global && ins.zone === NY && b === 8) { endH = 16; }
    if (!ins.global && ins.zone === SG && b === 8) { endH = 17; }
    var local = pad(start, sm) + '–' + pad(endH, em);
    if (ins.zone === SG) return { local: local, sg: local };
    var diff = 8 - B.tzOffset(NY, dt), s2 = (start + diff) % 24, e2 = (endH + diff) % 24;
    return { local: local + ' New York', sg: pad(s2, sm) + '–' + pad(e2, em) };
  }

  function forecast(dt, ins) {
    var l = lean(dt, ins), h = hours(dt, ins);
    return { id: ins.id, date: bt().iso(dt), lean: l, hours: h, ruleVersion: RULE_VERSION };
  }

  global.QPMForecast = { RULE_VERSION: RULE_VERSION, INSTRUMENTS: INSTRUMENTS, GROUPS: GROUPS, inst: inst, callGroup: callGroup,
    LEAN: LEAN, LEAN_CN: LEAN_CN, lean: lean, hours: hours, sessionBranches: sessionBranches, clock: clock, forecast: forecast };
})(typeof window !== 'undefined' ? window : globalThis);
