// Backtest Lab runner. Loads the app's engines the same way tools/daily-forecast.js does and runs the parts of the
// pipeline that are too heavy for a phone. Run by .github/workflows/backtest.yml and backtest-live.yml.
//
//   node tools/backtest.js symbols                      # the instrument list for tools/market_data.py
//   node tools/backtest.js synthetic --data DIR          # random-walk test data with no real effects in it
//   node tools/backtest.js discovery --data DIR          # discovery period → data/backtest/discovery.json
//   node tools/backtest.js holdout --data DIR            # locked holdout for the current candidate list, once per list
//   node tools/backtest.js predict --market US|SG [--date YYYY-MM-DD]   # calls before the open → data/backtest/live/calls/
//   node tools/backtest.js score --data DIR              # scores closed sessions into data/backtest/live/ledger.json
//
// Options: --shifts N (shifted-calendar null, default 1000), --out DIR (default data/backtest).
// Price data is read from DIR as <id>_1d.csv and <id>_1h.csv and is never committed: only derived statistics are.
'use strict';
const fs = require('fs'), vm = require('vm'), path = require('path'), crypto = require('crypto');
const root = path.join(__dirname, '..'), jsDir = path.join(root, 'www', 'js');
global.window = globalThis;
global.localStorage = { getItem() { return null; }, setItem() {} };
for (const f of ['qpdata', 'structures', 'ephem-terms', 'astro', 'core', 'systems', 'fengshui', 'bazi', 'xiu', 'guidance', 'qmdj', 'zwfly', 'invest', 'backtest', 'mforecast', 'worldevents'])
  vm.runInThisContext(fs.readFileSync(path.join(jsDir, f + '.js'), 'utf8'), { filename: f });
const B = QPBacktest, A = QPAstro, F = QPMForecast, W = QPWorld;
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));

/* ---------------- arguments ---------------- */
const argv = process.argv.slice(2), mode = argv[0];
const opt = (name, dflt) => { const i = argv.indexOf('--' + name); return i >= 0 ? argv[i + 1] : dflt; };
const DATA = path.resolve(opt('data', path.join(root, '.cache', 'markets')));
const OUT = path.resolve(opt('out', path.join(root, 'data', 'backtest')));
const SHIFTS = +opt('shifts', 1000);
const mkdir = (d) => fs.mkdirSync(d, { recursive: true });
const writeJson = (f, o) => { mkdir(path.dirname(f)); fs.writeFileSync(f, JSON.stringify(o)); };
const readJson = (f, d) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { return d; } };
const log = (...a) => console.error(...a);
const r6 = (x) => (x === null || x === undefined || !isFinite(x) ? null : Math.round(x * 1e6) / 1e6);
const r3 = (x) => (x === null || x === undefined || !isFinite(x) ? null : Math.round(x * 1000) / 1000);
const zoneOf = (inst) => inst.tz;

/* ---------------- price data ---------------- */
function readCsv(file) {
  if (!fs.existsSync(file)) return null;
  const lines = fs.readFileSync(file, 'utf8').trim().split(/\r?\n/), head = lines.shift().split(',').map((s) => s.trim().toLowerCase());
  const ix = (n) => head.indexOf(n);
  const iT = ix('datetime') >= 0 ? ix('datetime') : ix('date'), iO = ix('open'), iH = ix('high'), iL = ix('low'), iC = ix('close');
  return lines.map((l) => { const c = l.split(','); return { t: c[iT], o: +c[iO], h: +c[iH], l: +c[iL], c: +c[iC] }; })
    .filter((b) => b.t && isFinite(b.c) && b.c > 0);
}
const lr = (a, b) => (a > 0 && b > 0 ? Math.log(b / a) : NaN);

// Daily rows with outcomes and calendar controls. idx: the index's rows by date, for excess returns.
function dailyRows(inst, bars, idxByDate) {
  const rows = [];
  for (let i = 1; i < bars.length; i++) {
    const b = bars[i], prev = bars[i - 1].c, date = b.t.slice(0, 10), dt = B.parseIso(date);
    const fwd = (n) => (i + n - 1 < bars.length ? lr(prev, bars[i + n - 1].c) : NaN);
    let lo = Infinity;
    for (let k = 0; k < 5 && i + k < bars.length; k++) lo = Math.min(lo, bars[i + k].c);
    const y = { ret: lr(prev, b.c), ret5: fwd(5), ret20: fwd(20), range: lr(b.l, b.h), dd5: i + 4 < bars.length ? lr(prev, lo) : NaN };
    y.absret = Math.abs(y.ret);
    if (idxByDate) {
      const ir = idxByDate[date];
      y.ex = ir ? y.ret - ir.ret : NaN;
      y.ex20 = ir ? y.ret20 - ir.ret20 : NaN;
    }
    rows.push({ date, dt, i, y, prevDate: bars[i - 1].t.slice(0, 10), nextDate: i + 1 < bars.length ? bars[i + 1].t.slice(0, 10) : null });
  }
  // calendar controls
  rows.forEach((r, k) => {
    const wd = new Date(Date.UTC(r.dt.y, r.dt.m - 1, r.dt.d)).getUTCDay();
    const gapDays = (a, b) => (Date.UTC(+b.slice(0, 4), +b.slice(5, 7) - 1, +b.slice(8, 10)) - Date.UTC(+a.slice(0, 4), +a.slice(5, 7) - 1, +a.slice(8, 10))) / 864e5;
    const nextGap = r.nextDate ? gapDays(r.date, r.nextDate) : 1, prevGap = gapDays(r.prevDate, r.date);
    const preHol = (wd === 5 ? nextGap > 3 : nextGap > 1) ? 1 : 0, postHol = (wd === 1 ? prevGap > 3 : prevGap > 1) ? 1 : 0;
    const lastOfMonth = !r.nextDate || r.nextDate.slice(5, 7) !== r.date.slice(5, 7);
    let tom = lastOfMonth ? 1 : 0;
    if (k >= 1 && (rows[k - 1].date.slice(5, 7) !== r.date.slice(5, 7) || (k >= 2 && rows[k - 2].date.slice(5, 7) !== r.date.slice(5, 7)) || (k >= 3 && rows[k - 3].date.slice(5, 7) !== r.date.slice(5, 7)))) tom = 1;
    const lun = A.toLunar(r.dt.y, r.dt.m, r.dt.d);
    const cny = (lun.month === 1 && lun.day <= 10) || (lun.month === 12 && lun.day >= 25) ? 1 : 0;
    const newMoon = lun.day <= 7 || lun.day >= 23 ? 1 : 0;
    const ctrl = [1, 2, 3, 4].map((d) => (wd === d ? 1 : 0));
    for (let m = 2; m <= 12; m++) ctrl.push(r.dt.m === m ? 1 : 0);
    ctrl.push(tom, preHol, postHol, cny, newMoon);
    r.ctrl = ctrl;
  });
  return rows;
}

// Hourly bars → two-hour blocks (double-hours) in exchange local time. A 60-minute bar belongs to the double-hour its
// start falls in; US bars start on the half hour, so one bar in two straddles a boundary (stated in the results).
function hourBlocks(bars) {
  const blocks = [], by = {};
  bars.forEach((b) => {
    const date = b.t.slice(0, 10), hh = +b.t.slice(11, 13), br = B.branchOfHour(hh), key = date + '|' + br;
    let blk = by[key];
    if (!blk) { blk = by[key] = { date, dt: B.parseIso(date), branch: br, o: b.o, h: b.h, l: b.l, c: b.c }; blocks.push(blk); }
    else { blk.h = Math.max(blk.h, b.h); blk.l = Math.min(blk.l, b.l); blk.c = b.c; }
  });
  blocks.forEach((k, i) => {
    k.y = { ret: lr(k.o, k.c), range: lr(k.l, k.h) };
    const p = blocks[i - 1];
    k.y.cont = p && p.date === k.date && p.y.ret !== 0 && isFinite(p.y.ret) ? k.y.ret * Math.sign(p.y.ret) : NaN;
    const wd = new Date(Date.UTC(k.dt.y, k.dt.m - 1, k.dt.d)).getUTCDay();
    k.ctrl = [6, 7, 8].map((b) => (k.branch === b ? 1 : 0)).concat([1, 2, 3, 4].map((d) => (wd === d ? 1 : 0)));
  });
  return blocks;
}

/* ---------------- features, cached ---------------- */
const mdCache = {};
function md(date, zone) { const k = date + '|' + zone; return mdCache[k] || (mdCache[k] = B.marketDay(B.parseIso(date), zone)); }

function loadSeries() {
  const S = {};
  const daily = {};
  B.INSTRUMENTS.forEach((ins) => { const b = readCsv(path.join(DATA, ins.id + '_1d.csv')); if (b && b.length > 30) daily[ins.id] = b; });
  // index first, so assets can use its returns
  const idxRows = {};
  B.INSTRUMENTS.filter((i) => i.role === 'index' && daily[i.id]).forEach((ins) => {
    const rows = dailyRows(ins, daily[ins.id], null).filter((r) => r.date >= B.PERIODS.start);
    idxRows[ins.id] = {};
    rows.forEach((r) => (idxRows[ins.id][r.date] = r.y));
    S[ins.id] = { ins, tf: '1d', rows };
  });
  B.INSTRUMENTS.filter((i) => i.role !== 'index' && daily[i.id]).forEach((ins) => {
    const rows = dailyRows(ins, daily[ins.id], idxRows[ins.index] || null).filter((r) => r.date >= B.PERIODS.start);
    S[ins.id] = { ins, tf: '1d', rows };
  });
  B.INSTRUMENTS.filter((i) => i.hourly).forEach((ins) => {
    const b = readCsv(path.join(DATA, ins.id + '_1h.csv'));
    if (b && b.length > 100) S[ins.id + ':1h'] = { ins, tf: '1h', rows: hourBlocks(b) };
  });
  return S;
}

function attachKeys(S) {
  let n = 0;
  Object.keys(S).forEach((id) => {
    const s = S[id], zone = zoneOf(s.ins);
    s.rows.forEach((r) => {
      if (s.tf === '1h') r.keys = B.hourBlockKeys(r.dt, r.branch, zone, s.ins);
      else {
        const m = md(r.date, zone);
        r.keys = s.ins.role === 'index' ? m.keys : B.assetDayKeys(m, s.ins);
      }
      if (++n % 5000 === 0) log('  features', n);
    });
  });
}

/* ---------------- one analysis: a series, an outcome, a set of rows ---------------- */
function analysis(rows, outcome, keysFilter) {
  rows = rows.filter((r) => isFinite(r.y[outcome]));
  if (rows.length < 200) return null;
  const D = new B.Design(rows.map((r) => r.ctrl)), y = rows.map((r) => r.y[outcome]), yr = D.resid(y);
  const idx = {};
  rows.forEach((r, i) => r.keys.forEach((k) => { if (!keysFilter || keysFilter(k)) (idx[k] = idx[k] || []).push(i); }));
  const sd = Math.sqrt(y.reduce((s, v) => s + v * v, 0) / y.length - Math.pow(y.reduce((s, v) => s + v, 0) / y.length, 2));
  return { rows, D, y, yr, idx, sd, N: rows.length, from: rows[0].date, to: rows[rows.length - 1].date };
}
function featureEffect(an, key, lag) {
  const ix = an.idx[key] || [];
  if (B.tooRare(ix.length, an.N) || an.N - ix.length < 30) return { nOn: ix.length, n: an.N, rare: true };
  const e = B.effect(an.D, an.yr, ix, an.y, lag);
  if (!e) return { nOn: ix.length, n: an.N, rare: true };
  e.p = B.twoSided(e.t);
  e.mde = B.mde(an.sd, ix.length, an.N);
  return e;
}
const pack = (e) => (!e ? null : e.rare ? { nOn: e.nOn, n: e.n, rare: 1 } :
  { n: e.n, nOn: e.nOn, b: r6(e.b), t: r3(e.t), p: r6(e.p), on: r6(e.meanOn), off: r6(e.meanOff), th: e.thirds, mde: r6(e.mde), pMax: e.pMax !== undefined ? r3(e.pMax) : undefined, ts: e.tS !== undefined ? r3(e.tS) : undefined });

// Cumulative curves for the Feature detail screen: monthly running sums of the outcome on signal days and on other
// days, the latter scaled to the same number of days.
function curve(an, key) {
  const on = {}, ix = an.idx[key] || [];
  ix.forEach((i) => (on[i] = 1));
  const ratio = ix.length / Math.max(1, an.N - ix.length), out = [];
  let a = 0, b = 0, last = null;
  an.rows.forEach((r, i) => {
    if (on[i]) a += an.y[i]; else b += an.y[i] * ratio;
    const m = r.date.slice(0, 7);
    if (m !== last && last !== null) out.push([last, r6(a), r6(b)]);
    last = m;
  });
  out.push([last, r6(a), r6(b)]);
  return out.filter((_, i, arr) => arr.length <= 180 || i % Math.ceil(arr.length / 180) === 0 || i === arr.length - 1);
}

/* ---------------- the series each test runs on ---------------- */
function groupsOf(S) {
  const has = (id) => !!S[id];
  const assets = (mk) => B.INSTRUMENTS.filter((i) => i.birth && i.market === mk && i.role !== 'tracker' && has(i.id)).map((i) => i.id);
  return {
    index: { US: has('GSPC') ? ['GSPC'] : [], SG: has('STI') ? ['STI'] : [] },
    indexSG: { SG: has('STI') ? ['STI'] : [] },
    hourly: { US: has('SPY:1h') ? ['SPY:1h'] : [], SG: has('ES3:1h') ? ['ES3:1h'] : [] },
    sector: { US: B.INSTRUMENTS.filter((i) => i.role === 'sector' && has(i.id)).map((i) => i.id) },
    asset: { US: assets('US'), SG: assets('SG') }
  };
}
const isMarketKey = (k) => /^(alm|bz|qp|qm\.d)\./.test(k) && k.indexOf('qm.d.ug.') !== 0;
const isAssetKey = (k) => /^(as|zw|sec)\./.test(k) || k.indexOf('qm.d.ug.') === 0;

// Rows inside a period. Hourly data is split at the midpoint of what is available.
function periodRows(s, period, hourSplit) {
  if (s.tf === '1h') return s.rows.filter((r) => (period === 'discovery' ? r.date < hourSplit : r.date >= hourSplit));
  return s.rows.filter((r) => (period === 'discovery' ? r.date <= B.PERIODS.discoveryEnd : r.date >= B.PERIODS.holdoutStart && r.date <= B.PERIODS.holdoutEnd));
}
function hourSplitOf(S) {
  const dates = [];
  Object.keys(S).filter((k) => S[k].tf === '1h').forEach((k) => S[k].rows.forEach((r) => dates.push(r.date)));
  dates.sort();
  return dates.length ? dates[Math.floor(dates.length / 2)] : '9999-12-31';
}

// Combine one feature across the series of a group: Stouffer z within each market, then across markets.
function combine(perSeries, mkOf) {
  const byMk = {};
  Object.keys(perSeries).forEach((sid) => { const e = perSeries[sid]; if (e && !e.rare && isFinite(e.t)) (byMk[mkOf(sid)] = byMk[mkOf(sid)] || []).push(e.t); });
  const mk = {};
  Object.keys(byMk).forEach((m) => (mk[m] = B.stouffer(byMk[m])));
  const zs = Object.keys(mk).map((m) => mk[m]);
  return { z: zs.length ? B.stouffer(zs) : NaN, mk };
}

/* ---------------- discovery ---------------- */
function discovery() {
  const t0 = Date.now(), S = loadSeries();
  if (!Object.keys(S).length) { log('No price data in', DATA); process.exit(1); }
  log('Series:', Object.keys(S).map((k) => k + ' ' + S[k].rows.length).join(', '));
  attachKeys(S);
  const G = groupsOf(S), hourSplit = hourSplitOf(S), mkOf = (sid) => S[sid].ins.market;
  const series = Object.keys(S).map((k) => ({ id: k, symbol: S[k].ins.symbol, name: S[k].ins.name, market: S[k].ins.market, tf: S[k].tf,
    n: S[k].rows.length, from: S[k].rows[0].date, to: S[k].rows[S[k].rows.length - 1].date }));

  const anCache = {};
  const an = (sid, outcome, filter, period) => {
    const k = sid + '|' + outcome + '|' + (period || 'discovery') + '|' + (filter ? filter.name : '');
    if (!(k in anCache)) anCache[k] = analysis(periodRows(S[sid], period || 'discovery', hourSplit), outcome, filter);
    return anCache[k];
  };

  /* confirmatory */
  const conf = B.HYPOTHESES.map((h) => {
    const grp = G[h.scope] || {}, per = {}, lag = (B.OUTCOMES[h.outcome] || {}).lag || 5;
    Object.keys(grp).forEach((mk) => grp[mk].forEach((sid) => { const a = an(sid, h.outcome, null); if (a) per[sid] = featureEffect(a, h.feature, lag); }));
    const c = combine(per, mkOf), p1 = isFinite(c.z) ? 1 - B.normCdf(h.expected * c.z) : null;
    const first = Object.keys(per)[0];
    return { id: h.id, feature: h.feature, outcome: h.outcome, expected: h.expected, z: r3(c.z), mk: c.mk, p1: r6(p1),
      series: Object.keys(per).reduce((o, sid) => ((o[sid] = pack(per[sid])), o), {}),
      curve: first && per[first] && !per[first].rare ? curve(an(first, h.outcome, null), h.feature) : null };
  });
  const tested = conf.filter((c) => c.p1 !== null);
  const holmP = B.holm(tested.map((c) => c.p1));
  tested.forEach((c, i) => { c.holm = r6(holmP[i]); c.pass = holmP[i] < 0.05; });
  conf.forEach((c) => { c.status = c.p1 === null ? 'rare' : c.pass ? 'candidate' : 'none'; });
  log('Confirmatory done', ((Date.now() - t0) / 1000).toFixed(0) + 's');

  /* exploratory */
  const marketFilter = function market(k) { return isMarketKey(k); };
  const assetFilter = function asset(k) { return isAssetKey(k); };
  const plans = [
    { group: 'daily', sets: G.index, outcomes: B.EXPLORE_OUTCOMES.daily, filter: marketFilter },
    { group: 'hourly', sets: G.hourly, outcomes: B.EXPLORE_OUTCOMES.hourly, filter: null },
    { group: 'asset', sets: G.asset, outcomes: B.EXPLORE_OUTCOMES.asset, filter: assetFilter }
  ];
  const feats = [], nulls = {};
  plans.forEach((pl) => pl.outcomes.forEach((o) => {
    const sids = [].concat(...Object.keys(pl.sets).map((mk) => pl.sets[mk]));
    const keys = {}, per = {};
    sids.forEach((sid) => {
      const a = an(sid, o, pl.filter);
      if (!a) return;
      per[sid] = {};
      Object.keys(a.idx).forEach((k) => { keys[k] = 1; per[sid][k] = featureEffect(a, k, (B.OUTCOMES[o] || {}).lag || 5); });
      // the shifted-calendar null, with the maximum across this series' testable features
      const testable = Object.keys(per[sid]).filter((k) => !per[sid][k].rare);
      if (SHIFTS > 0 && testable.length) {
        const nl = B.shiftNull(a.D, a.y, testable.map((k) => ({ idx: a.idx[k], xx: per[sid][k].xx })), SHIFTS, 7 + sids.indexOf(sid));
        testable.forEach((k, i) => { per[sid][k].pMax = nl.pMax[i]; per[sid][k].pShift = nl.p[i]; per[sid][k].tS = nl.tSimple[i]; });
        const mt = nl.maxT, bins = new Array(24).fill(0), hi = Math.max(6, mt[mt.length - 1] || 6);
        mt.forEach((v) => bins[Math.min(23, Math.floor(v / hi * 24))]++);
        nulls[sid + '|' + o] = { maxT95: r3(nl.maxT95), hi: r3(hi), bins, shifts: SHIFTS, features: testable.length };
      }
      log('  ' + pl.group + ' ' + sid + ' ' + o + ': ' + testable.length + ' testable features, ' + ((Date.now() - t0) / 1000).toFixed(0) + 's');
    });
    // Features that fall on exactly the same bars are one finding under two names (a 破 day is by definition a day
    // whose branch clashes the month's). Each later one is marked as an alias of the first.
    const sigOf = {}, firstA = sids.length ? an(sids[0], o, pl.filter) : null;
    Object.keys(keys).sort().forEach((k) => {
      const ps = {};
      sids.forEach((sid) => { if (per[sid] && per[sid][k]) ps[sid] = per[sid][k]; });
      const c = combine(ps, mkOf), sig = Object.keys(ps).filter((sid) => !ps[sid].rare);
      let alias = null;
      if (firstA && firstA.idx[k]) {
        const h = crypto.createHash('sha1').update(firstA.idx[k].join(',')).digest('hex');
        if (sigOf[h]) alias = sigOf[h]; else sigOf[h] = k;
      }
      feats.push({ k, o, g: pl.group, z: c.z, mk: c.mk, s: ps, rare: !sig.length, alias });
    });
  }));
  const testable = feats.filter((f) => !f.rare && isFinite(f.z) && !f.alias);
  const q = B.bh(testable.map((f) => B.twoSided(f.z)));
  testable.forEach((f, i) => {
    f.p = B.twoSided(f.z); f.q = q[i];
    const sign = Math.sign(f.z), mks = Object.keys(f.mk);
    const agree = mks.length < 2 || mks.every((m) => Math.sign(f.mk[m]) === sign);
    const thirdsOk = Object.keys(f.s).filter((sid) => !f.s[sid].rare).every((sid) => f.s[sid].thirds.filter((t) => t === sign).length >= 2);
    f.agree = agree; f.thirdsOk = thirdsOk;
    f.st = f.q < 0.10 && agree && thirdsOk ? 'candidate' : 'none';
  });
  feats.forEach((f) => { if (f.alias) f.st = 'alias'; else if (f.rare || !isFinite(f.z)) f.st = 'rare'; });
  const candidates = feats.filter((f) => f.st === 'candidate').sort((a, b) => a.q - b.q);
  log('Exploratory: ' + feats.length + ' feature tests, ' + testable.length + ' testable, ' + candidates.length + ' candidates');

  const curves = {};
  candidates.slice(0, 40).forEach((f) => {
    const sid = Object.keys(f.s).filter((s) => !f.s[s].rare)[0];
    const filter = f.g === 'daily' ? marketFilter : f.g === 'asset' ? assetFilter : null;
    curves[f.k + '|' + f.o] = { series: sid, points: curve(an(sid, f.o, filter), f.k) };
  });

  const out = {
    kind: 'discovery', featureVersion: B.VERSION, engine: pkg.version, generatedAt: new Date().toISOString(),
    synthetic: fs.existsSync(path.join(DATA, 'SYNTHETIC')), shifts: SHIFTS, periods: Object.assign({ hourSplit }, B.PERIODS), series,
    notes: ['US 60-minute bars start on the half hour, so one bar in two straddles a double-hour boundary; each bar is counted in the double-hour its start falls in.',
      'Asset birth charts use the first trading day at the opening time; dates marked unverified come from memory.',
      'Chai bu method, clock time (not true solar time), as the app is set by default.'],
    confirmatory: conf,
    exploratory: feats.map((f) => ({ k: f.k, o: f.o, g: f.g, z: r3(f.z), p: r6(f.p), q: r6(f.q), st: f.st, agree: f.agree, thirdsOk: f.thirdsOk, alias: f.alias || undefined,
      mk: Object.keys(f.mk).reduce((o, m) => ((o[m] = r3(f.mk[m])), o), {}),
      s: Object.keys(f.s).reduce((o, sid) => ((o[sid] = pack(f.s[sid])), o), {}) })),
    candidates: candidates.map((f) => f.k + '|' + f.o + '|' + f.g),
    curves, nulls,
    seconds: Math.round((Date.now() - t0) / 1000)
  };
  writeJson(path.join(OUT, 'discovery.json'), out);
  log('Wrote', path.join(OUT, 'discovery.json'), (fs.statSync(path.join(OUT, 'discovery.json')).size / 1024).toFixed(0) + ' KB in ' + out.seconds + 's');
}

/* ---------------- holdout: once per candidate list ---------------- */
function holdout() {
  const disc = readJson(path.join(OUT, 'discovery.json'), null);
  if (!disc) { log('Run discovery first.'); process.exit(1); }
  const list = { featureVersion: disc.featureVersion, hypotheses: B.HYPOTHESES.map((h) => h.id + ':' + h.feature + ':' + h.outcome + ':' + h.expected), candidates: disc.candidates.slice().sort() };
  const hash = crypto.createHash('sha256').update(JSON.stringify(list)).digest('hex').slice(0, 16);
  const file = path.join(OUT, 'holdout', hash + '.json');
  if (fs.existsSync(file)) { log('The holdout for this candidate list (' + hash + ') has already been run. It runs once per list.'); process.exit(2); }
  const S = loadSeries();
  attachKeys(S);
  const G = groupsOf(S), hourSplit = disc.periods.hourSplit || hourSplitOf(S), mkOf = (sid) => S[sid].ins.market;
  const marketFilter = (k) => isMarketKey(k), assetFilter = (k) => isAssetKey(k);
  const test = (feature, outcome, sets, filter, expected) => {
    const per = {};
    Object.keys(sets).forEach((mk) => sets[mk].forEach((sid) => {
      const a = analysis(periodRows(S[sid], 'holdout', hourSplit), outcome, filter);
      if (a) per[sid] = featureEffect(a, feature, (B.OUTCOMES[outcome] || {}).lag || 5);
    }));
    const c = combine(per, mkOf), mks = Object.keys(c.mk);
    const agree = mks.every((m) => Math.sign(c.mk[m]) === Math.sign(expected));
    const pass = isFinite(c.z) && expected * c.z >= 1.645 && agree;
    return { z: r3(c.z), mk: c.mk, agree, pass, series: Object.keys(per).reduce((o, sid) => ((o[sid] = pack(per[sid])), o), {}) };
  };
  const results = [];
  B.HYPOTHESES.forEach((h) => {
    const r = test(h.feature, h.outcome, G[h.scope] || {}, null, h.expected);
    results.push(Object.assign({ id: h.id, kind: 'hypothesis', feature: h.feature, outcome: h.outcome, expected: h.expected,
      discoveryPass: !!(disc.confirmatory.filter((c) => c.id === h.id)[0] || {}).pass }, r));
  });
  disc.candidates.forEach((c) => {
    const [k, o, g] = c.split('|'), f = disc.exploratory.filter((e) => e.k === k && e.o === o && e.g === g)[0];
    const expected = Math.sign(f.z), sets = g === 'daily' ? G.index : g === 'hourly' ? G.hourly : G.asset;
    const r = test(k, o, sets, g === 'daily' ? marketFilter : g === 'asset' ? assetFilter : null, expected);
    results.push(Object.assign({ id: c, kind: 'candidate', feature: k, outcome: o, group: g, expected, discoveryZ: f.z }, r));
  });
  // A rule is Held out when it passed discovery (Holm for hypotheses, FDR for candidates) and then the holdout.
  results.forEach((r) => { r.heldOut = r.pass && (r.kind === 'candidate' || r.discoveryPass); });
  const out = { kind: 'holdout', hash, list, featureVersion: disc.featureVersion, engine: pkg.version, generatedAt: new Date().toISOString(),
    synthetic: disc.synthetic, periods: Object.assign({ hourSplit }, B.PERIODS), results };
  writeJson(file, out);
  writeJson(path.join(OUT, 'holdout', 'latest.json'), { hash, generatedAt: out.generatedAt });
  // Freeze the rules that held out, for the live test. A frozen rule is never edited: a change is a new rule.
  results.filter((r) => r.heldOut).forEach((r) => {
    const id = (r.kind === 'hypothesis' ? r.id : 'R-' + crypto.createHash('sha1').update(r.id).digest('hex').slice(0, 8));
    const f = path.join(OUT, 'rules', id + '.json');
    if (!fs.existsSync(f)) writeJson(f, { id, kind: r.kind, feature: r.feature, outcome: r.outcome, group: r.group || null, expected: r.expected,
      holdoutZ: r.z, holdoutHash: hash, engine: pkg.version, featureVersion: disc.featureVersion, frozenAt: new Date().toISOString() });
  });
  log('Holdout ' + hash + ': ' + results.filter((r) => r.heldOut).length + ' held out of ' + results.length);
}

/* ---------------- live: rules, calls before the open, scoring after the close ---------------- */
function liveRules() {
  const rules = B.HYPOTHESES.map((h) => ({ id: h.id, kind: 'hypothesis', feature: h.feature, outcome: h.outcome, expected: h.expected, scope: h.scope }));
  const dir = path.join(OUT, 'rules');
  if (fs.existsSync(dir)) fs.readdirSync(dir).filter((f) => f.endsWith('.json')).forEach((f) => {
    const r = readJson(path.join(dir, f), null);
    if (!r) return;
    const h = rules.filter((x) => x.id === r.id)[0];
    if (h) { h.frozen = true; return; }
    rules.push({ id: r.id, kind: 'rule', feature: r.feature, outcome: r.outcome, expected: r.expected,
      scope: r.group === 'hourly' ? 'hourly' : r.group === 'asset' ? 'asset' : 'index', frozen: true });
  });
  B.PLACEBOS.forEach((p) => rules.push({ id: p, kind: 'placebo', feature: 'placebo.' + p, outcome: 'ret', expected: 1, scope: 'index' }));
  return rules;
}
function seriesFor(scope, market) {
  const m = (i) => i.market === market;
  if (scope === 'index') return B.INSTRUMENTS.filter((i) => i.role === 'index' && m(i)).map((i) => i.id);
  if (scope === 'indexSG') return market === 'SG' ? ['STI'] : [];
  if (scope === 'hourly') return B.INSTRUMENTS.filter((i) => i.hourly && m(i)).map((i) => i.id + ':1h');
  if (scope === 'sector') return B.INSTRUMENTS.filter((i) => i.role === 'sector' && m(i)).map((i) => i.id);
  if (scope === 'asset') return B.INSTRUMENTS.filter((i) => i.birth && i.role !== 'tracker' && m(i)).map((i) => i.id);
  return [];
}
const SESSION_BRANCHES = [5, 6, 7, 8];
const zoneOfGroup = (g) => (g === 'SG' ? 'Asia/Singapore' : g === 'GL' ? 'Asia/Singapore' : 'America/New_York');   // 巳 午 未 申: the double-hours both exchanges trade in

function localDate(zone) {
  const now = new Date(), off = B.tzOffset(zone, { y: now.getUTCFullYear(), m: now.getUTCMonth() + 1, d: now.getUTCDate() });
  const t = new Date(now.getTime() + off * 3600e3);
  return t.getUTCFullYear() + '-' + String(t.getUTCMonth() + 1).padStart(2, '0') + '-' + String(t.getUTCDate()).padStart(2, '0');
}

function predict() {
  const market = (opt('market', 'US') || 'US').toUpperCase(), zone = zoneOfGroup(market);
  forecastPredict(market);
  if (market === 'GL') return;
  const date = opt('date', localDate(zone)), dt = B.parseIso(date);
  const wd = new Date(Date.UTC(dt.y, dt.m - 1, dt.d)).getUTCDay();
  if (wd === 0 || wd === 6) { log('Weekend in', market, '— no session.'); return; }
  const file = path.join(OUT, 'live', 'calls', date + '-' + market + '.json');
  if (fs.existsSync(file)) { log('Calls for', date, market, 'already committed; they are never rewritten.'); return; }
  // A call written after the session opened is kept but marked late, and the scorer leaves it out: every scored call
  // must provably come before the open. (GitHub can delay scheduled jobs.)
  const off = B.tzOffset(zone, dt), openUtc = Date.UTC(dt.y, dt.m - 1, dt.d, 0, 0) + ((market === 'SG' ? 9 : 9.5) - off) * 3600e3;
  const late = Date.now() > openUtc;
  const mday = B.marketDay(dt, zone), calls = [];
  liveRules().forEach((r) => {
    seriesFor(r.scope, market).forEach((sid) => {
      const ins = B.inst(sid.split(':')[0]);
      if (r.kind === 'placebo') { calls.push({ rule: r.id, series: sid, on: B.placeboOn(r.id, date) ? 1 : 0 }); return; }
      if (r.scope === 'hourly') {
        SESSION_BRANCHES.forEach((br) => {
          const keys = B.hourBlockKeys(dt, br, zone, ins);
          calls.push({ rule: r.id, series: sid, block: br, on: keys.indexOf(r.feature) >= 0 ? 1 : 0 });
        });
        return;
      }
      const keys = ins.role === 'index' ? mday.keys : B.assetDayKeys(mday, ins);
      calls.push({ rule: r.id, series: sid, on: keys.indexOf(r.feature) >= 0 ? 1 : 0 });
    });
  });
  writeJson(file, { date, market, createdAt: new Date().toISOString(), late: late || undefined, engine: pkg.version, featureVersion: B.VERSION, calls });
  log('Committed', calls.length, 'calls for', date, market, '(' + calls.filter((c) => c.on).length + ' signals on)' + (late ? ' — LATE, after the open: not scored' : ''));
}

function score() {
  const callsDir = path.join(OUT, 'live', 'calls'), ledgerFile = path.join(OUT, 'live', 'ledger.json');
  const ledger = readJson(ledgerFile, { entries: [] }), have = {};
  ledger.entries.forEach((e) => (have[e[0] + '|' + e[1] + '|' + e[2] + '|' + (e[3] === null ? '' : e[3])] = 1));
  if (!fs.existsSync(callsDir)) { log('No calls yet.'); return; }
  const S = loadSeries(), outcomeAt = {};
  Object.keys(S).forEach((sid) => S[sid].rows.forEach((r) => (outcomeAt[sid + '|' + r.date + (S[sid].tf === '1h' ? '|' + r.branch : '')] = r.y)));
  const rules = liveRules().reduce((o, r) => ((o[r.id] = r), o), {});
  let added = 0;
  fs.readdirSync(callsDir).filter((f) => f.endsWith('.json')).sort().forEach((f) => {
    const c = readJson(path.join(callsDir, f), null);
    if (!c || (c.late && !process.env.BT_SCORE_LATE)) return;
    c.calls.forEach((k) => {
      const key = k.rule + '|' + c.date + '|' + k.series + '|' + (k.block === undefined ? '' : k.block);
      if (have[key]) return;
      const r = rules[k.rule], y = outcomeAt[k.series + '|' + c.date + (k.block !== undefined ? '|' + k.block : '')];
      if (!r || !y || !isFinite(y[r.outcome])) return;          // session not closed yet, or the forward window still open
      ledger.entries.push([k.rule, c.date, k.series, k.block === undefined ? null : k.block, k.on, r6(y[r.outcome])]);
      have[key] = 1; added++;
    });
  });
  // Summaries: on-signal vs other days, judged only at the checkpoints.
  const by = {};
  ledger.entries.forEach((e) => (by[e[0]] = by[e[0]] || []).push(e));
  ledger.rules = Object.keys(rules).map((id) => {
    const r = rules[id], es = by[id] || [], days = {};
    es.forEach((e) => (days[e[1]] = 1));
    const w = B.welch(es.filter((e) => e[4]).map((e) => e[5]), es.filter((e) => !e[4]).map((e) => e[5]));
    const n = Object.keys(days).length, z = w.z === null ? null : r.expected * w.z;
    const looks = B.CHECKPOINTS.filter((cp) => n >= cp).map((cp) => ({ at: cp, boundary: r3(B.boundary(cp)) }));
    let status = r.kind === 'placebo' ? 'placebo' : r.frozen ? 'live' : 'tracking';
    if (r.frozen && n >= 250) status = z !== null && z >= B.boundary(250) ? 'confirmed' : 'retired';
    else if (r.frozen && looks.length && z !== null && z >= looks[looks.length - 1].boundary) status = 'confirmed';
    return { id, kind: r.kind, feature: r.feature, outcome: r.outcome, expected: r.expected, frozen: !!r.frozen, days: n,
      nOn: w.nOn, nOff: w.nOff, meanOn: r6(w.meanOn), meanOff: r6(w.meanOff), z: r3(z), looks, status };
  });
  ledger.updatedAt = new Date().toISOString();
  writeJson(ledgerFile, ledger);
  log('Scored', added, 'new calls; ledger has', ledger.entries.length);
}


/* ================= Market Forecast: history, calls before the open, scoring ================= */
// Scoring, the same for history and live. A rising call is right when the session closes up, a falling call when it
// closes down, a choppy call when the move is smaller than the median move of the previous 250 sessions. The chance
// of being right by luck is the instrument's own share of up, down or smaller-than-median sessions over those 250. The hour call is right when the best double-hour beats the worst one; chance is 50%.
function fcDailyTable(bars) {
  const out = {}, rets = [];
  for (let i = 1; i < bars.length; i++) {
    const ret = lr(bars[i - 1].c, bars[i].c);
    if (!isFinite(ret)) continue;
    const prev = rets.slice(-250);
    if (prev.length >= 60) {
      const up = prev.filter((r) => r > 0).length / prev.length, abs = prev.map(Math.abs).sort((a, b) => a - b), med = abs[Math.floor(abs.length / 2)];
      // Chance for a choppy call is measured, not assumed: on markets that often close unchanged (Singapore shares with
      // their tick sizes), "a smaller move than the median" happens well away from 50% of the time.
      out[bars[i].t.slice(0, 10)] = { ret, pUp: up, pDown: prev.filter((r) => r < 0).length / prev.length, med, pChop: prev.filter((r) => Math.abs(r) < med).length / prev.length };
    }
    rets.push(ret);
  }
  return out;
}
function fcScoreDay(lean, row) {
  if (!row) return null;
  if (lean === 1) return { hit: row.ret > 0 ? 1 : 0, p: row.pUp };
  if (lean === -1) return { hit: row.ret < 0 ? 1 : 0, p: row.pDown };
  return { hit: Math.abs(row.ret) < row.med ? 1 : 0, p: row.pChop !== undefined ? row.pChop : 0.5 };
}
function fcBlocks(file) {
  const bars = readCsv(file), out = {};
  if (!bars) return out;
  hourBlocks(bars).forEach((k) => { out[k.date + '|' + k.branch] = k.y.ret; });
  return out;
}
function fcScoreHours(best, worst, flat, blocks, date) {
  if (flat || best === worst) return null;
  const a = blocks[date + '|' + best], b = blocks[date + '|' + worst];
  if (!isFinite(a) || !isFinite(b) || a === b) return null;
  return { hit: a > b ? 1 : 0, p: 0.5 };
}
function fcAcc() { return { n: 0, hits: 0, exp: 0, v: 0 }; }
function fcAdd(a, sc) { if (!sc) return; a.n++; a.hits += sc.hit; a.exp += sc.p; a.v += sc.p * (1 - sc.p); }
function fcOut(a) { return { n: a.n, hits: a.hits, rate: a.n ? r3(a.hits / a.n) : null, chance: a.n ? r3(a.exp / a.n) : null, z: a.v > 0 ? r3((a.hits - a.exp) / Math.sqrt(a.v)) : null }; }

function forecastHistory() {
  const t0 = Date.now(), daily = {}, blocks = {}, per = {};
  F.INSTRUMENTS.forEach((ins) => {
    const b = readCsv(path.join(DATA, ins.id + '_1d.csv'));
    if (b && b.length > 100) {
      daily[ins.id] = fcDailyTable(b.filter((x) => x.t >= '1989-06-01'));
      // For the history, chance is how often each outcome happened on all of this market's scored days, so a reading is
      // compared with what simply calling every day the same way would have scored. (Live scoring keeps the trailing
      // 250-session rates, which use no future data.)
      const rows = Object.keys(daily[ins.id]).filter((d) => d >= B.PERIODS.start).map((d) => daily[ins.id][d]);
      const fr = (f) => rows.filter(f).length / Math.max(1, rows.length);
      const base = { up: fr((r) => r.ret > 0), down: fr((r) => r.ret < 0), chop: fr((r) => Math.abs(r.ret) < r.med) };
      rows.forEach((r) => { r.pUp = base.up; r.pDown = base.down; r.pChop = base.chop; });
    }
    blocks[ins.id] = fcBlocks(path.join(DATA, ins.id + '_1h.csv'));
    per[ins.id] = { day: fcAcc(), by: { '1': fcAcc(), '0': fcAcc(), '-1': fcAcc() }, hours: fcAcc(), from: null, to: null };
  });
  // dates outer, instruments inner, so each day's plates are read once
  const dates = {}, clu = { all: {} };   // per-date sums of (hit - chance), for errors grouped by date
  Object.keys(daily).forEach((id) => Object.keys(daily[id]).forEach((d) => (dates[d] = 1)));
  const list = Object.keys(dates).filter((d) => d >= B.PERIODS.start).sort();
  list.forEach((date, k) => {
    const dt = B.parseIso(date);
    F.INSTRUMENTS.forEach((ins) => {
      const row = daily[ins.id] && daily[ins.id][date];
      if (!row) return;
      let l;
      try { l = F.lean(dt, ins); } catch (e) { return; }
      const sc = fcScoreDay(l.lean, row), P = per[ins.id];
      fcAdd(P.day, sc); fcAdd(P.by[String(l.lean)], sc);
      if (sc) { const r = sc.hit - sc.p; clu.all[date] = (clu.all[date] || 0) + r; const g = (clu[ins.group] = clu[ins.group] || {}); g[date] = (g[date] || 0) + r; }
      P.from = P.from || date; P.to = date;
      const hasHour = F.sessionBranches(ins).some((b) => blocks[ins.id][date + '|' + b] !== undefined);
      if (hasHour) { const h = F.hours(dt, ins); fcAdd(P.hours, fcScoreHours(h.best, h.worst, h.flat, blocks[ins.id], date)); }
    });
    if (k % 1000 === 0) log('  forecast history', date, ((Date.now() - t0) / 1000).toFixed(0) + 's');
  });
  const groups = {}, all = { day: fcAcc(), hours: fcAcc() };
  const merge = (a, b) => { a.n += b.n; a.hits += b.hits; a.exp += b.exp; a.v += b.v; };
  const instruments = {};
  F.INSTRUMENTS.forEach((ins) => {
    const P = per[ins.id];
    if (!P.day.n) return;
    instruments[ins.id] = { from: P.from, to: P.to, day: fcOut(P.day), hours: fcOut(P.hours), by: { '1': fcOut(P.by['1']), '0': fcOut(P.by['0']), '-1': fcOut(P.by['-1']) } };
    const g = groups[ins.group] = groups[ins.group] || { day: fcAcc(), hours: fcAcc() };
    merge(g.day, P.day); merge(g.hours, P.hours); merge(all.day, P.day); merge(all.hours, P.hours);
  });
  // Markets in one time zone share a day plate and move together, so group and overall totals are not independent
  // sessions: their z uses errors grouped by date.
  const zClu = (m) => { let a = 0, v = 0; Object.keys(m || {}).forEach((d) => { a += m[d]; v += m[d] * m[d]; }); return v > 0 ? r3(a / Math.sqrt(v)) : null; };
  const out = { kind: 'forecast-history', ruleVersion: F.RULE_VERSION, engine: pkg.version, generatedAt: new Date().toISOString(),
    synthetic: fs.existsSync(path.join(DATA, 'SYNTHETIC')), instruments,
    groups: Object.keys(groups).reduce((o, g) => ((o[g] = { day: Object.assign(fcOut(groups[g].day), { z: zClu(clu[g]), zIndependent: fcOut(groups[g].day).z }), hours: fcOut(groups[g].hours) }), o), {}),
    overall: { day: Object.assign(fcOut(all.day), { z: zClu(clu.all), zIndependent: fcOut(all.day).z }), hours: fcOut(all.hours) },
    notes: ['Chance for each call is how often that outcome happened on all of the market\'s scored days since 1990.',
      'The rule was fixed on 2026-12-12 (rule version 1) before any session was scored, and has not been tuned to this history.',
      'Hours are scored only where 60-minute bars exist (about the last two years). Each 60-minute bar counts in the double-hour its start falls in.',
      'Commodities and FX are read on Singapore time and scored on their daily bars as the data source dates them.',
      'Group and overall z-scores group the errors by date, because markets read from the same day plate move together.'] };
  writeJson(path.join(OUT, 'forecast', 'history.json'), out);
  log('Forecast history: ' + out.overall.day.n + ' sessions scored, right ' + out.overall.day.rate + ' vs chance ' + out.overall.day.chance + ' (z ' + out.overall.day.z + '), ' + ((Date.now() - t0) / 1000).toFixed(0) + 's');
}

function forecastPredict(group) {
  const zone = zoneOfGroup(group), date = opt('date', localDate(zone)), dt = B.parseIso(date);
  const wd = new Date(Date.UTC(dt.y, dt.m - 1, dt.d)).getUTCDay();
  if (wd === 0 || wd === 6) { log('Weekend: no forecast for', date, group); return; }
  const file = path.join(OUT, 'forecast', 'calls', date + '-' + group + '.json');
  if (fs.existsSync(file)) { log('Forecast calls for', date, group, 'already committed.'); return; }
  // The session opens 09:00 Singapore (SG), 09:30 New York (US), and for commodities and FX at 06:00 Singapore, when the
  // futures evening session and the FX day begin. A call written after that is marked late and never scored.
  const off = B.tzOffset(zone, dt), openLocal = group === 'US' ? 9.5 : group === 'SG' ? 9 : 6;
  const late = Date.now() > Date.UTC(dt.y, dt.m - 1, dt.d) + (openLocal - off) * 3600e3;
  const calls = F.INSTRUMENTS.filter((i) => F.callGroup(i) === group).map((ins) => {
    const f = F.forecast(dt, ins);
    return { id: ins.id, lean: f.lean.lean, best: f.hours.best, worst: f.hours.worst, flat: f.hours.flat ? 1 : 0 };
  });
  writeJson(file, { date, group, createdAt: new Date().toISOString(), late: late || undefined, ruleVersion: F.RULE_VERSION, engine: pkg.version, calls });
  log('Committed', calls.length, 'forecast calls for', date, group + (late ? ' — LATE, not scored' : ''));
}

function forecastScore() {
  const dir = path.join(OUT, 'forecast', 'calls'), file = path.join(OUT, 'forecast', 'ledger.json');
  if (!fs.existsSync(dir)) return;
  const L = readJson(file, { entries: [] }), have = {};
  L.entries.forEach((e) => (have[e[0] + '|' + e[1]] = e));
  const daily = {}, blocks = {};
  F.INSTRUMENTS.forEach((ins) => { const b = readCsv(path.join(DATA, ins.id + '_1d.csv')); daily[ins.id] = b ? fcDailyTable(b) : {}; blocks[ins.id] = fcBlocks(path.join(DATA, ins.id + '_1h.csv')); });
  let added = 0;
  fs.readdirSync(dir).filter((f) => f.endsWith('.json')).sort().forEach((f) => {
    const c = readJson(path.join(dir, f), null);
    if (!c || (c.late && !process.env.BT_SCORE_LATE)) return;
    c.calls.forEach((k) => {
      const key = c.date + '|' + k.id;
      const d = fcScoreDay(k.lean, (daily[k.id] || {})[c.date]);
      const h = fcScoreHours(k.best, k.worst, k.flat, blocks[k.id] || {}, c.date);
      const e = have[key];
      if (e) { if (e[5] === null && h) { e[5] = h.hit; added++; } return; }
      if (!d) return;                                   // the session has not closed, or the bar is not out yet
      const row = [c.date, k.id, k.lean, d.hit, r3(d.p), h ? h.hit : null];
      L.entries.push(row); have[key] = row; added++;
    });
  });
  const per = {}, all = { day: fcAcc(), hours: fcAcc() };
  L.entries.forEach((e) => {
    const P = per[e[1]] = per[e[1]] || { day: fcAcc(), hours: fcAcc(), from: e[0], to: e[0] };
    const sd = { hit: e[3], p: e[4] };
    fcAdd(P.day, sd); fcAdd(all.day, sd);
    if (e[5] !== null) { fcAdd(P.hours, { hit: e[5], p: 0.5 }); fcAdd(all.hours, { hit: e[5], p: 0.5 }); }
    if (e[0] < P.from) P.from = e[0]; if (e[0] > P.to) P.to = e[0];
  });
  L.instruments = Object.keys(per).reduce((o, id) => ((o[id] = { from: per[id].from, to: per[id].to, day: fcOut(per[id].day), hours: fcOut(per[id].hours) }), o), {});
  L.overall = { day: fcOut(all.day), hours: fcOut(all.hours) };
  L.updatedAt = new Date().toISOString();
  writeJson(file, L);
  log('Forecast: scored', added, 'new; ledger has', L.entries.length);
}


/* ================= World Events: did events move markets, and do the charts flag them? ================= */
function parseCsv(txt) {
  const rows = [];
  let row = [], cell = '', q = false;
  for (let i = 0; i < txt.length; i++) {
    const ch = txt[i];
    if (q) { if (ch === '"') { if (txt[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += ch; continue; }
    if (ch === '"') q = true;
    else if (ch === ',') { row.push(cell); cell = ''; }
    else if (ch === '\n') { row.push(cell.replace(/\r$/, '')); rows.push(row); row = []; cell = ''; }
    else cell += ch;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  const head = rows.shift() || [];
  return rows.filter((r) => r.length >= head.length && r[0]).map((r) => head.reduce((o, h, i) => ((o[h] = r[i]), o), {}));
}
const isoOf = (d) => d.toISOString().slice(0, 10);
const dayMs = (iso) => Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10));

// Daily returns with a trailing 250-session spread, so each move can be expressed as "how many normal days' moves".
function zTable(bars) {
  const out = [], rets = [];
  for (let i = 1; i < bars.length; i++) {
    const r = lr(bars[i - 1].c, bars[i].c);
    if (!isFinite(r)) continue;
    const prev = rets.slice(-250);
    if (prev.length >= 60) {
      const m = prev.reduce((a, b) => a + b, 0) / prev.length, sd = Math.sqrt(prev.reduce((a, b) => a + (b - m) * (b - m), 0) / (prev.length - 1));
      if (sd > 0) out.push({ date: bars[i].t.slice(0, 10), ret: r, sd });
    }
    rets.push(r);
  }
  out.forEach((x, i) => { const w = out.slice(i, i + 5); x.z0 = x.ret / x.sd; x.z5 = w.length === 5 ? w.reduce((a, b) => a + b.ret, 0) / (x.sd * Math.sqrt(5)) : NaN; });
  return out;
}
function firstOnOrAfter(tab, iso) {
  let lo = 0, hi = tab.length - 1, ans = -1;
  while (lo <= hi) { const mid = (lo + hi) >> 1; if (tab[mid].date >= iso) { ans = mid; hi = mid - 1; } else lo = mid + 1; }
  return ans >= 0 && dayMs(tab[ans].date) - dayMs(iso) <= 5 * 864e5 ? tab[ans] : null;
}

function worldEvents() {
  const t0 = Date.now(), catFile = opt('events', path.join(root, 'data', 'events', 'catalogue.csv'));
  let events = fs.existsSync(catFile) ? parseCsv(fs.readFileSync(catFile, 'utf8')) : [];
  if (!events.length && fs.existsSync(path.join(root, 'data', 'events', 'curated.csv')))
    events = parseCsv(fs.readFileSync(path.join(root, 'data', 'events', 'curated.csv'), 'utf8')).map((e) => ({ date: e.date, time_utc: '', countries: e.countries, category: e.category, title: e.title, severity: '', source: 'curated: ' + e.ref }));
  // market data
  const ids = {};
  W.COUNTRIES.concat([W.WORLD]).forEach((c) => c.markets.forEach((m) => (ids[m] = 1)));
  ids.VIX = 1; ids.CRUDE = 1;
  const tabs = {}, base = {};
  Object.keys(ids).forEach((id) => {
    const b = readCsv(path.join(DATA, id + '_1d.csv'));
    if (!b || b.length < 300) return;
    tabs[id] = zTable(b.filter((x) => x.t >= '1989-01-01'));
    const zs = tabs[id].filter((x) => x.date >= B.PERIODS.start).map((x) => Math.abs(x.z0));
    base[id] = { meanAbs: zs.reduce((a, b) => a + b, 0) / zs.length, share2: zs.filter((z) => z >= 2).length / zs.length };
  });
  // Market turmoil events, derived from prices: the first VIX close of 30 or more after 20 sessions below it, and crude
  // oil moves of 6% or more in a day. Used for the timing test only: their "market reaction" is themselves.
  if (tabs.VIX) {
    const v = readCsv(path.join(DATA, 'VIX_1d.csv')) || [];
    let below = 0;
    v.forEach((b) => { if (b.c >= 30 && below >= 20 && b.t >= B.PERIODS.start) events.push({ date: b.t.slice(0, 10), time_utc: '', countries: 'US;WORLD', category: 'markets', title: 'VIX closes at ' + b.c.toFixed(1) + ' (market fear spikes)', severity: b.c.toFixed(1), source: 'derived: VIX', derived: 1 }); below = b.c < 30 ? below + 1 : 0; });
  }
  if (tabs.CRUDE) tabs.CRUDE.forEach((x) => { if (Math.abs(x.ret) >= 0.06 && x.date >= B.PERIODS.start) events.push({ date: x.date, time_utc: '', countries: 'SA;RU;WORLD', category: 'markets', title: 'Crude oil moves ' + (x.ret * 100).toFixed(1) + '% in a day', severity: (Math.abs(x.ret) * 100).toFixed(1), source: 'derived: crude oil', derived: 1 }); });
  events = events.filter((e) => e.date >= B.PERIODS.start && W.CATEGORIES[e.category]);
  // each event's own date in each of its countries (UTC for the world)
  events.forEach((e, i) => {
    e.i = i; e.cs = String(e.countries || '').split(';').map((x) => x.trim()).filter((x) => W.country(x));
    const ms = e.time_utc ? dayMs(e.date) + (+e.time_utc.slice(0, 2) * 60 + +e.time_utc.slice(3, 5)) * 60e3 : null;
    e.local = {};
    e.cs.forEach((c) => { e.local[c] = ms === null ? e.date : B.iso(W.localDate(c, ms)); });
  });
  const lastDate = Object.keys(tabs).reduce((m, id) => (tabs[id].length && tabs[id][tabs[id].length - 1].date > m ? tabs[id][tabs[id].length - 1].date : m), '1990-01-01');
  const days = [];
  for (let t = dayMs(B.PERIODS.start); t <= dayMs(lastDate); t += 864e5) days.push(isoOf(new Date(t)));
  const N = days.length, dayIx = {};
  days.forEach((d, i) => (dayIx[d] = i));
  const discEnd = dayIx[B.PERIODS.discoveryEnd] + 1, holdA = dayIx[B.PERIODS.holdoutStart], holdB = (dayIx[B.PERIODS.holdoutEnd] || N - 1) + 1;
  log('World events:', events.length, 'events,', N, 'calendar days,', Object.keys(tabs).length, 'markets');

  /* 1. Did the events move markets? */
  const reactions = {};
  events.forEach((e) => {
    if (e.derived) return;
    const mk = {};
    e.cs.forEach((c) => W.country(c).markets.forEach((m) => { if (!tabs[m] || mk[m]) return; const x = firstOnOrAfter(tabs[m], e.local[c]); if (x) mk[m] = { z0: x.z0, z5: x.z5, date: x.date }; }));
    reactions[e.i] = mk;
  });
  const study = (filter) => {
    let n = 0, s = 0, big = 0, bs = 0, bb = 0;
    events.forEach((e) => { if (e.derived || !filter(e)) return; Object.keys(reactions[e.i] || {}).forEach((m) => { const z = Math.abs(reactions[e.i][m].z0); n++; s += z; if (z >= 2) big++; bs += base[m].meanAbs; bb += base[m].share2; }); });
    return n ? { n, meanAbs: r3(s / n), normal: r3(bs / n), ratio: r3(s / bs), share2: r3(big / n), normalShare2: r3(bb / n) } : { n: 0 };
  };
  const byCategory = {}, byCountry = {};
  Object.keys(W.CATEGORIES).forEach((c) => (byCategory[c] = study((e) => e.category === c)));
  W.COUNTRIES.concat([W.WORLD]).forEach((c) => (byCountry[c.id] = study((e) => e.cs.indexOf(c.id) >= 0)));
  byCategory.all = study(() => true);

  /* 2. Do the charts flag when events happen? and 3. how hard markets react? */
  const countries = {};
  let shiftsDone = 0;
  const allTests = [];
  W.COUNTRIES.concat([W.WORLD]).forEach((c) => {
    const flagList = W.flagsFor(c.id).map((f) => f.k), on = {};
    flagList.forEach((k) => (on[k] = new Uint8Array(N)));
    days.forEach((d, i) => { let fl = []; try { fl = W.flags(c.id, B.parseIso(d)); } catch (e) { fl = []; } fl.forEach((k) => { if (on[k]) on[k][i] = 1; }); });
    // aliases: flags on exactly the same days are one test
    const sig = {}, alias = {};
    flagList.forEach((k) => { const h = crypto.createHash('sha1').update(Buffer.from(on[k])).digest('hex'); if (sig[h]) alias[k] = sig[h]; else sig[h] = k; });
    const cats = ['all'].concat(Object.keys(W.CATEGORIES));
    const res = { id: c.id, name: c.name, chart: c.chart, hourKnown: c.hourKnown !== false, events: {}, flags: [], reaction: [] };
    cats.forEach((cat) => {
      const E = new Uint8Array(N);
      events.forEach((e) => { if ((cat === 'all' || e.category === cat) && e.local[c.id] && dayIx[e.local[c.id]] !== undefined) E[dayIx[e.local[c.id]]] = 1; });
      const span = (a, b) => { let t = 0; for (let i = a; i < b; i++) t += E[i]; return t; };
      res.events[cat] = { discovery: span(0, discEnd), holdout: span(holdA, holdB), total: span(0, N) };
      const test = (k, a, b, rot) => {
        let e1 = 0, n1 = 0, tot = 0;
        for (let i = a; i < b; i++) { const ev = rot ? E[a + ((i - a + rot) % (b - a))] : E[i]; tot += ev; if (on[k][i]) { n1++; e1 += ev; } }
        const n0 = b - a - n1, e0 = tot - e1;
        if (n1 < 30 || n0 < 30 || tot < 10) return null;
        const p = tot / (b - a), se = Math.sqrt(p * (1 - p) * (1 / n1 + 1 / n0)), r1 = e1 / n1, r0 = e0 / n0;
        return { e1, n1, e0, n0, rr: r0 > 0 ? r1 / r0 : null, z: se > 0 ? (r1 - r0) / se : 0 };
      };
      const testable = flagList.filter((k) => !alias[k]);
      const disc = {}, hold = {};
      testable.forEach((k) => { disc[k] = test(k, 0, discEnd, 0); hold[k] = test(k, holdA, holdB, 0); });
      // shifted-calendar null on discovery: rotate the event days against the calendar
      const live = testable.filter((k) => disc[k]);
      if (live.length && SHIFTS > 0) {
        const R = (() => { let s = 4242 + cats.indexOf(cat) * 31 + c.id.charCodeAt(0); return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; })();
        const beat = {}, beatMax = {};
        live.forEach((k) => { beat[k] = 0; beatMax[k] = 0; });
        const ns = Math.min(SHIFTS, 500);
        for (let j = 0; j < ns; j++) {
          // Flags repeat on fixed cycles (stems every 10 days, branches every 12, pillars every 60), so a slide by a
          // multiple of 10 or 12 days would line flagged days up with flagged days again and recreate any real effect.
          let rot = Math.floor(30 + R() * (discEnd - 60));
          while (rot % 10 === 0 || rot % 12 === 0) rot++;
          let mx = 0; const zs = {};
          live.forEach((k) => { const t = test(k, 0, discEnd, rot); zs[k] = t ? Math.abs(t.z) : 0; if (zs[k] > mx) mx = zs[k]; });
          live.forEach((k) => { if (zs[k] >= Math.abs(disc[k].z)) beat[k]++; if (mx >= Math.abs(disc[k].z)) beatMax[k]++; });
        }
        live.forEach((k) => { disc[k].pShift = (beat[k] + 1) / (ns + 1); disc[k].pMax = (beatMax[k] + 1) / (ns + 1); });
        shiftsDone += ns;
      }
      flagList.forEach((k) => {
        const d = disc[k], h = hold[k];
        const row = { k, cat, alias: alias[k] || undefined, days: on[k].reduce((a, b) => a + b, 0),
          disc: d ? { e1: d.e1, n1: d.n1, e0: d.e0, n0: d.n0, rr: r3(d.rr), z: r3(d.z), p: r6(B.twoSided(d.z)), pShift: r3(d.pShift), pMax: r3(d.pMax) } : null,
          hold: h ? { e1: h.e1, n1: h.n1, e0: h.e0, n0: h.n0, rr: r3(h.rr), z: r3(h.z) } : null };
        res.flags.push(row);
        if (d && !alias[k]) allTests.push(row);
      });
    });
    // 3. reaction size: mean |move| (in normal days' moves) of this country's events on flagged days vs other days
    flagList.filter((k) => !alias[k]).forEach((k) => {
      const a = [], b = [], ha = [], hb = [];
      events.forEach((e) => {
        const ix = e.local[c.id] !== undefined ? dayIx[e.local[c.id]] : undefined;
        if (e.derived || ix === undefined) return;
        const mk = reactions[e.i] || {}, zs = c.markets.filter((m) => mk[m]).map((m) => Math.abs(mk[m].z0));
        if (!zs.length) return;
        const v = zs.reduce((x, y) => x + y, 0) / zs.length;
        if (ix < discEnd) (on[k][ix] ? a : b).push(v);
        else if (ix >= holdA && ix < holdB) (on[k][ix] ? ha : hb).push(v);
      });
      const w = B.welch(a, b), wh = B.welch(ha, hb);
      // With few flagged events a normal approximation understates chance, so the p-value is a permutation test:
      // the flagged/unflagged labels are shuffled among the events 2,000 times.
      let pPerm = null;
      if (a.length >= 20 && b.length >= 20) {
        const all = a.concat(b), na = a.length, obs = Math.abs(w.meanOn - w.meanOff);
        let s2 = 99 + k.length * 7 + c.id.charCodeAt(0), cnt = 0;
        const R = () => { s2 ^= s2 << 13; s2 >>>= 0; s2 ^= s2 >>> 17; s2 ^= s2 << 5; s2 >>>= 0; return s2 / 4294967296; };
        const tot = all.reduce((x, y) => x + y, 0), arr = all.slice();
        for (let j = 0; j < 2000; j++) {
          for (let q = 0; q < na; q++) { const r = q + Math.floor(R() * (arr.length - q)); const tmp = arr[q]; arr[q] = arr[r]; arr[r] = tmp; }
          let sa = 0; for (let q = 0; q < na; q++) sa += arr[q];
          if (Math.abs(sa / na - (tot - sa) / (arr.length - na)) >= obs - 1e-12) cnt++;
        }
        pPerm = (cnt + 1) / 2001;
      }
      res.reaction.push({ k, nOn: a.length, nOff: b.length, meanOn: r3(w.meanOn), meanOff: r3(w.meanOff), z: r3(w.z), p: pPerm === null ? null : r6(pPerm),
        hold: { nOn: ha.length, nOff: hb.length, meanOn: r3(wh.meanOn), meanOff: r3(wh.meanOff), z: r3(wh.z) } });
    });
    countries[c.id] = res;
    log('  ' + c.id + ' done, ' + ((Date.now() - t0) / 1000).toFixed(0) + 's');
  });
  // Corrections across every timing test (Benjamini–Hochberg), then the holdout: a flag counts only if it passes
  // discovery after correction, beats the best of the shifted calendars, and holds in 2016–2025 in the same direction.
  const q = B.bh(allTests.map((t) => t.disc.p));
  allTests.forEach((t, i) => {
    t.q = r6(q[i]);
    const dir = Math.sign(t.disc.z);
    t.st = q[i] < 0.10 && (t.disc.pMax === null || t.disc.pMax === undefined || t.disc.pMax < 0.05) ? (t.hold && Math.sign(t.hold.z) === dir && Math.abs(t.hold.z) >= 1.645 ? 'held' : 'candidate') : 'none';
  });
  Object.keys(countries).forEach((id) => countries[id].flags.forEach((f) => { if (!f.disc) f.st = f.alias ? 'alias' : 'rare'; }));
  const rq = [], rtests = [];
  Object.keys(countries).forEach((id) => countries[id].reaction.forEach((r) => { if (r.p !== null) { rtests.push(r); rq.push(r.p); } }));
  const rqq = B.bh(rq);
  rtests.forEach((r, i) => {
    r.q = r6(rqq[i]);
    r.st = rqq[i] < 0.10 ? (r.hold && r.hold.z !== null && r.hold.nOn >= 10 && Math.sign(r.hold.z) === Math.sign(r.z) && Math.abs(r.hold.z) >= 1.645 ? 'held' : 'candidate') : 'none';
  });

  const evOut = events.map((e) => ({ d: e.date, t: e.time_utc || undefined, c: e.cs, cat: e.category, title: e.title, sev: e.severity || undefined, src: e.source, der: e.derived || undefined,
    r: e.derived ? undefined : Object.keys(reactions[e.i] || {}).reduce((o, m) => ((o[m] = r3(reactions[e.i][m].z0)), o), {}),
    f: e.cs.reduce((o, c) => { const ix = dayIx[e.local[c]]; if (ix === undefined) return o; let fl = []; try { fl = W.flags(c, B.parseIso(e.local[c])); } catch (er) { fl = []; } o[c] = fl; return o; }, {}) }));
  const counts = {};
  events.forEach((e) => { counts[e.category] = (counts[e.category] || 0) + 1; });
  const srcCounts = {};
  events.forEach((e) => { const s = String(e.source).split(':')[0]; srcCounts[s] = (srcCounts[s] || 0) + 1; });
  const out = { kind: 'world', flagVersion: W.FLAG_VERSION, engine: pkg.version, generatedAt: new Date().toISOString(),
    synthetic: fs.existsSync(path.join(DATA, 'SYNTHETIC')), periods: B.PERIODS, lastDate, counts, sources: srcCounts,
    sourcesReport: readJson(path.join(root, 'data', 'events', 'sources.json'), null),
    study: { byCategory, byCountry, base: Object.keys(base).reduce((o, m) => ((o[m] = { meanAbs: r3(base[m].meanAbs), share2: r3(base[m].share2) }), o), {}) },
    tests: { timing: allTests.length, timingCandidates: allTests.filter((t) => t.st === 'candidate').length, timingHeld: allTests.filter((t) => t.st === 'held').length,
      reaction: rtests.length, reactionCandidates: rtests.filter((r) => r.st === 'candidate').length, reactionHeld: rtests.filter((r) => r.st === 'held').length, shifts: shiftsDone },
    countries, events: evOut,
    notes: ['Events are dated by the day the world learned of them; earthquakes by their UTC time, converted to each country\'s date.',
      'Market moves are measured on the first trading day on or after the event, in multiples of that market\'s normal daily move over the previous 250 sessions.',
      'VIX spikes and crude-oil shocks are derived from prices, so they count in the timing test but not the market-reaction study.',
      'The chart flags were fixed on 2026-12-12 (flag version 1) before any event was matched to them. Country founding charts are conventions.'],
    seconds: Math.round((Date.now() - t0) / 1000) };
  writeJson(path.join(OUT, 'world.json'), out);
  log('World: ' + events.length + ' events; timing tests ' + out.tests.timing + ', candidates ' + out.tests.timingCandidates + ', held ' + out.tests.timingHeld +
    '; reaction tests ' + out.tests.reaction + ', candidates ' + out.tests.reactionCandidates + ', held ' + out.tests.reactionHeld + '; ' + out.seconds + 's, ' + (fs.statSync(path.join(OUT, 'world.json')).size / 1024).toFixed(0) + ' KB');
}

// Test data: random events with no link to any chart, for checking the pipeline finds nothing.
function syntheticEvents() {
  const R = (() => { let s = +(process.env.SYN_SEED || 7); return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; })();
  const lines = ['date,time_utc,countries,category,title,severity,source'], cats = Object.keys(W.CATEGORIES).filter((c) => c !== 'markets');
  for (let t = dayMs('1990-01-01'); t <= dayMs('2026-11-30'); t += 864e5) {
    W.COUNTRIES.forEach((c) => { if (R() < 0.012) lines.push([isoOf(new Date(t)), '', c.id + ';WORLD', cats[Math.floor(R() * cats.length)], 'Synthetic event', '', 'synthetic'].join(',')); });
  }
  const f = path.join(DATA, 'events.csv');
  fs.writeFileSync(f, lines.join('\n') + '\n');
  W.MARKETS.forEach((m) => {
    let c = 100; const out = ['Date,Open,High,Low,Close'];
    for (let t = dayMs('1989-12-01'); t <= dayMs('2026-11-30'); t += 864e5) { const d = new Date(t); if (d.getUTCDay() % 6 === 0) continue; const o = c; c *= Math.exp((R() - 0.5) * 0.035); out.push([isoOf(d), o.toFixed(4), (Math.max(o, c) * 1.002).toFixed(4), (Math.min(o, c) * 0.998).toFixed(4), c.toFixed(4)].join(',')); }
    fs.writeFileSync(path.join(DATA, m.id + '_1d.csv'), out.join('\n'));
  });
  log('Synthetic events written to', f, '(' + (lines.length - 1) + ' events)');
}

/* ---------------- synthetic data: a pipeline test with nothing real in it ---------------- */
function synthetic() {
  mkdir(DATA);
  fs.writeFileSync(path.join(DATA, 'SYNTHETIC'), 'random-walk test data\n');
  const R = (() => { let s = 99; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; })();
  const gauss = () => { let u = 0, v = 0; while (!u) u = R(); v = R(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
  const days = [];
  for (let t = Date.UTC(1989, 11, 1); t <= Date.UTC(2026, 10, 30); t += 864e5) { const d = new Date(t); if (d.getUTCDay() % 6) days.push(d.toISOString().slice(0, 10)); }
  const synthList = B.INSTRUMENTS.concat(F.INSTRUMENTS.filter((i) => !B.inst(i.id)).map((i) => Object.assign({ hourly: true, market: i.zone === 'America/New_York' ? 'US' : 'SG' }, i)));
  synthList.forEach((ins) => {
    let c = 100, lines = ['Date,Open,High,Low,Close'];
    days.forEach((d) => { const r = gauss() * 0.011, o = c; c = c * Math.exp(r); lines.push([d, o.toFixed(4), (Math.max(o, c) * 1.003).toFixed(4), (Math.min(o, c) * 0.997).toFixed(4), c.toFixed(4)].join(',')); });
    fs.writeFileSync(path.join(DATA, ins.id + '_1d.csv'), lines.join('\n'));
    if (ins.hourly) {
      let h = 100, hl = ['Datetime,Open,High,Low,Close'];
      const hours = ins.market === 'US' ? ['09:30', '10:30', '11:30', '12:30', '13:30', '14:30', '15:30'] : ['09:00', '10:00', '11:00', '13:00', '14:00', '15:00', '16:00'];
      days.filter((d) => d >= '2024-12-01').forEach((d) => hours.forEach((hh) => { const o = h; h = h * Math.exp(gauss() * 0.004); hl.push([d + ' ' + hh + ':00', o.toFixed(4), (Math.max(o, h) * 1.001).toFixed(4), (Math.min(o, h) * 0.999).toFixed(4), h.toFixed(4)].join(',')); }));
      fs.writeFileSync(path.join(DATA, ins.id + '_1h.csv'), hl.join('\n'));
    }
  });
  log('Synthetic data written to', DATA);
}

/* ---------------- dispatch ---------------- */
if (mode === 'symbols') {
  const daily = {}, hourly = {};
  B.INSTRUMENTS.filter((i) => i.daily).forEach((i) => (daily[i.id] = i.symbol));
  B.INSTRUMENTS.filter((i) => i.hourly).forEach((i) => (hourly[i.id] = i.symbol));
  F.INSTRUMENTS.forEach((i) => { daily[i.id] = daily[i.id] || i.symbol; hourly[i.id] = i.symbol + (i.global ? '@Asia/Singapore' : ''); });
  W.MARKETS.forEach((m) => { daily[m.id] = daily[m.id] || m.symbol; });
  console.log('DAILY=' + Object.keys(daily).map((k) => k + '=' + daily[k]).join(','));
  console.log('HOURLY=' + Object.keys(hourly).map((k) => k + '=' + hourly[k]).join(','));
} else if (mode === 'synthetic') synthetic();
else if (mode === 'discovery') discovery();
else if (mode === 'holdout') holdout();
else if (mode === 'predict') predict();
else if (mode === 'score') { score(); forecastScore(); }
else if (mode === 'forecast-history') forecastHistory();
else if (mode === 'world') worldEvents();
else if (mode === 'synthetic-events') syntheticEvents();
else { log('Usage: node tools/backtest.js symbols|synthetic|discovery|holdout|predict|score [--data DIR] [--out DIR] [--shifts N]'); process.exit(1); }
