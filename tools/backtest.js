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
for (const f of ['qpdata', 'structures', 'ephem-terms', 'astro', 'core', 'systems', 'fengshui', 'bazi', 'xiu', 'guidance', 'qmdj', 'zwfly', 'invest', 'backtest', 'mforecast'])
  vm.runInThisContext(fs.readFileSync(path.join(jsDir, f + '.js'), 'utf8'), { filename: f });
const B = QPBacktest, A = QPAstro, F = QPMForecast;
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
  console.log('DAILY=' + Object.keys(daily).map((k) => k + '=' + daily[k]).join(','));
  console.log('HOURLY=' + Object.keys(hourly).map((k) => k + '=' + hourly[k]).join(','));
} else if (mode === 'synthetic') synthetic();
else if (mode === 'discovery') discovery();
else if (mode === 'holdout') holdout();
else if (mode === 'predict') predict();
else if (mode === 'score') { score(); forecastScore(); }
else if (mode === 'forecast-history') forecastHistory();
else { log('Usage: node tools/backtest.js symbols|synthetic|discovery|holdout|predict|score [--data DIR] [--out DIR] [--shifts N]'); process.exit(1); }
