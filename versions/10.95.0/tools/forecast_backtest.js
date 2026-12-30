#!/usr/bin/env node
/* Integrated Forecast backtest: tournaments and market regimes.
 *
 *   node tools/forecast_backtest.js --data <dir>
 * <dir> holds results.csv and shootouts.csv (github.com/martj42/international_results, CC0), wc2010.json … wc2026.json
 * (github.com/openfootball/worldcup.json, public domain) and sp500.csv (github.com/datasets/s-and-p-500, ODC-PDDL).
 * Writes data/backtest/forecast.json (results and tuned weights) and data/forecast/elo.json (current team ratings).
 *
 * Tournaments. Host = the team listed first (FIFA's designated home side), guest = the other. Day-level set: every
 * match at a neutral venue in the major senior tournaments from 1930, read with the tiers that need only a date
 * (Taiyi, Qi Zheng, the Qi Men day plate). Hour-level set: the World Cups with kickoff times (2010–2026), read with
 * every time-based tier at the venue's local time. BaZi, Zi Wei and Xuan Kong need birth data or bases the teams do
 * not have, so they are not tested here. A prediction is the sign of the tier score (or of C_net − 50); draws are
 * left out of accuracy. Baselines: a coin flip and a pre-match Elo rating (World Football Elo rules) from the same
 * results. Tuning: a logistic regression on the tier scores, fitted on the earlier matches and judged only on the
 * later ones (day level: to 2005 / 2006 on; hour level: 2010–2018 / 2022–2026). The app uses tuned weights only if
 * they beat the document's weights on the holdout.
 *
 * Markets. S&P 500 month by month from 1900: the tiers read on the first of each month (New York time), host = the
 * holders, guest = the sellers. Outcome: the next month's price change. Null: the score series slid against the
 * returns by every offset from 12 months to the series length less 12. Tuned on 1900–1979, judged on 1980 on.
 */
'use strict';
var fs = require('fs'), path = require('path'), vm = require('vm');
global.window = globalThis; global.localStorage = { getItem: function () { return null; }, setItem: function () {} };
var JS = path.join(__dirname, '..', 'www', 'js');
['qpdata', 'structures', 'ephem-terms', 'astro', 'core', 'systems', 'fengshui', 'bazi', 'xiu', 'guidance', 'qmdj', 'liuyao', 'fibonacci', 'taiyi', 'ephem-planets', 'ephem', 'qizheng', 'iforecast']
  .forEach(function (f) { vm.runInThisContext(fs.readFileSync(path.join(JS, f + '.js'), 'utf8'), { filename: f }); });
var F = globalThis.QPIForecast;

var arg = function (k, d) { var i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
var DATA = arg('--data', '.cache/forecast'), OUT = path.join('data', 'backtest', 'forecast.json'), ELO_OUT = path.join('data', 'forecast', 'elo.json');

function csv(file) {
  var t = fs.readFileSync(file, 'utf8').split(/\r?\n/).filter(Boolean), head = t.shift().split(',');
  return t.map(function (l) { var c = l.split(','), o = {}; head.forEach(function (h, i) { o[h] = c[i]; }); return o; });
}
function binomP(k, n) {           // two-sided, normal approximation with continuity correction
  if (!n) return 1;
  var z = (Math.abs(k - n / 2) - 0.5) / Math.sqrt(n / 4);
  return Math.round(Math.min(1, 2 * (1 - phi(Math.max(0, z)))) * 1000) / 1000;
}
function phi(z) { var t = 1 / (1 + 0.2316419 * z), d = 0.3989423 * Math.exp(-z * z / 2); return 1 - d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274)))); }
function r3(x) { return Math.round(x * 1000) / 1000; }

/* ---------- Elo (World Football Elo rules) ---------- */
function kOf(t) {
  if (t === 'FIFA World Cup') return 60;
  if (/^(UEFA Euro|Copa América|African Cup of Nations|AFC Asian Cup|Gold Cup|Confederations Cup|OFC Nations Cup)$/.test(t)) return 50;
  if (/qualification|Nations League/.test(t)) return 40;
  if (t === 'Friendly') return 20;
  return 30;
}
function eloRun(rows) {
  var R = {}, pre = [];
  rows.forEach(function (r) {
    var h = r.home_team, a = r.away_team, hs = +r.home_score, as = +r.away_score;
    if (!isFinite(hs) || !isFinite(as)) { pre.push(null); return; }
    var rh = R[h] || 1500, ra = R[a] || 1500, adv = r.neutral === 'TRUE' ? 0 : 100;
    var we = 1 / (Math.pow(10, -(rh + adv - ra) / 400) + 1);
    pre.push({ h: rh, a: ra, p: 1 / (Math.pow(10, -(rh - ra) / 400) + 1) });
    var w = hs > as ? 1 : hs === as ? 0.5 : 0, n = Math.abs(hs - as), g = n <= 1 ? 1 : n === 2 ? 1.5 : (11 + n) / 8, d = kOf(r.tournament) * g * (w - we);
    R[h] = rh + d; R[a] = ra - d;
  });
  return { ratings: R, pre: pre };
}

/* ---------- team names: openfootball to martj42 ---------- */
var ALIAS = { 'USA': 'United States', 'Korea Republic': 'South Korea', 'South Korea': 'South Korea', 'IR Iran': 'Iran', "Côte d'Ivoire": 'Ivory Coast', 'Ivory Coast': 'Ivory Coast',
  'Bosnia-Herzegovina': 'Bosnia and Herzegovina', 'Czech Republic': 'Czech Republic', 'Czechia': 'Czech Republic', 'Korea DPR': 'North Korea', 'North Korea': 'North Korea',
  'China PR': 'China PR', 'Cape Verde': 'Cape Verde', 'Cabo Verde': 'Cape Verde', 'Curaçao': 'Curaçao', 'DR Congo': 'DR Congo', 'Türkiye': 'Turkey', 'Turkey': 'Turkey' };
function norm(n) { return ALIAS[n] || n; }
function offsetOf(year, time) { var m = /UTC([+-]\d+)/.exec(time || ''); return m ? +m[1] : year === 2010 ? 2 : year === 2022 ? 3 : null; }

/* ---------- logistic regression (plain gradient descent, light L2) ---------- */
function fitLogit(X, y, iters) {
  var k = X[0].length, w = new Array(k + 1).fill(0), lr = 0.05, lam = 0.01;
  for (var it = 0; it < (iters || 3000); it++) {
    var g = new Array(k + 1).fill(0);
    for (var i = 0; i < X.length; i++) {
      var z = w[k]; for (var j = 0; j < k; j++) z += w[j] * X[i][j];
      var e = 1 / (1 + Math.exp(-z)) - y[i];
      for (j = 0; j < k; j++) g[j] += e * X[i][j]; g[k] += e;
    }
    for (j = 0; j <= k; j++) w[j] -= lr * (g[j] / X.length + (j < k ? lam * w[j] : 0));
  }
  return w;
}
function predict(w, x) { var k = x.length, z = w[k]; for (var j = 0; j < k; j++) z += w[j] * x[j]; return 1 / (1 + Math.exp(-z)); }
function evalProbs(ps, y) {
  var hit = 0, ll = 0;
  ps.forEach(function (p, i) { if ((p > 0.5 ? 1 : 0) === y[i]) hit++; var q = Math.min(0.999, Math.max(0.001, p)); ll -= y[i] ? Math.log(q) : Math.log(1 - q); });
  return { n: y.length, accuracy: r3(hit / y.length), logLoss: r3(ll / y.length), p: binomP(hit, y.length) };
}

/* ---------- read one match ---------- */
function readMatch(m, timeKnown) {
  var spec = { kind: 'contest', host: { name: m.host }, guest: { name: m.guest }, when: { y: m.y, m: m.m, d: m.d, hour: m.hour || 12, min: m.min || 0, tz: m.tz, timeKnown: timeKnown } };
  var r = F.run(spec, null, { only: timeKnown ? [1, 2, 6, 7, 8] : [1, 2, 6] });
  var s = {}; r.tiers.forEach(function (t) { s[t.id] = t.on ? t.score : null; });
  return { scores: s, cnet: r.cnet };
}

function tierStats(rows, ids) {
  var out = {};
  ids.concat(['cnet']).forEach(function (id) {
    var n = 0, hit = 0, strongN = 0, strongHit = 0;
    rows.forEach(function (r) {
      if (r.y01 === null) return;
      var v = id === 'cnet' ? r.cnet - 50 : r.scores[id];
      if (v === null || v === undefined || v === 0) return;
      n++; if ((v > 0 ? 1 : 0) === r.y01) hit++;
      var strong = id === 'cnet' ? Math.abs(v) >= 15 : Math.abs(v) >= 1;
      if (strong) { strongN++; if ((v > 0 ? 1 : 0) === r.y01) strongHit++; }
    });
    out[id] = { n: n, accuracy: n ? r3(hit / n) : null, p: binomP(hit, n), strongN: strongN, strongAccuracy: strongN ? r3(strongHit / strongN) : null, strongP: binomP(strongHit, strongN) };
  });
  return out;
}
function eloStats(rows) {
  var n = 0, hit = 0;
  rows.forEach(function (r) { if (r.y01 === null || !r.elo) return; n++; if ((r.elo.p > 0.5 ? 1 : 0) === r.y01) hit++; });
  return { n: n, accuracy: n ? r3(hit / n) : null, p: binomP(hit, n) };
}
function tune(rows, ids, splitYear) {
  var use = rows.filter(function (r) { return r.y01 !== null && r.elo; });
  var X = function (r) { return ids.map(function (id) { return r.scores[id] || 0; }); };
  var tr = use.filter(function (r) { return r.y < splitYear; }), te = use.filter(function (r) { return r.y >= splitYear; });
  if (tr.length < 30 || te.length < 20) return null;
  var w = fitLogit(tr.map(X), tr.map(function (r) { return r.y01; }));
  var docW = F.DOC_WEIGHTS, yte = te.map(function (r) { return r.y01; });
  var docP = te.map(function (r) { return 1 / (1 + Math.exp(-(r.cnet - 50) / 12.5)); });
  var tunedP = te.map(function (r) { return predict(w, X(r)); });
  var eloP = te.map(function (r) { return r.elo.p; });
  // Does the symbolic score add anything to Elo? Fit Elo alone and Elo + symbolic tiers on the training set.
  var lg = function (p) { p = Math.min(0.999, Math.max(0.001, p)); return Math.log(p / (1 - p)); };
  var we = fitLogit(tr.map(function (r) { return [lg(r.elo.p)]; }), tr.map(function (r) { return r.y01; }));
  var wb = fitLogit(tr.map(function (r) { return [lg(r.elo.p)].concat(X(r)); }), tr.map(function (r) { return r.y01; }));
  var eloOnly = te.map(function (r) { return predict(we, [lg(r.elo.p)]); }), both = te.map(function (r) { return predict(wb, [lg(r.elo.p)].concat(X(r))); });
  var weights = {}; ids.forEach(function (id, i) { weights[id] = r3(w[i]); });
  // The base rate alone (the first-listed team wins more often): the tuned tiers must beat this, not just a coin.
  var rate = tr.reduce(function (s0, r) { return s0 + r.y01; }, 0) / tr.length, baseE = evalProbs(te.map(function () { return rate; }), yte);
  var dE = evalProbs(docP, yte), tE = evalProbs(tunedP, yte);
  return { train: tr.length, holdout: te.length, split: splitYear, coefficients: weights,
    holdoutBaseRate: baseE, trainBaseRate: r3(rate), holdoutDoc: dE, holdoutTuned: tE, holdoutCoin: { accuracy: 0.5, logLoss: r3(Math.log(2)) }, holdoutElo: evalProbs(eloP, yte),
    holdoutEloRefit: evalProbs(eloOnly, yte), holdoutEloPlusSymbolic: evalProbs(both, yte),
    tunedBeatsDoc: tE.logLoss < dE.logLoss && tE.accuracy >= dE.accuracy, tunedBeatsBase: tE.logLoss < baseE.logLoss - 0.005,
    symbolicAddsToElo: evalProbs(both, yte).logLoss < evalProbs(eloOnly, yte).logLoss - 0.005 };
}

function tournaments() {
  var rows = csv(path.join(DATA, 'results.csv')), so = {};
  csv(path.join(DATA, 'shootouts.csv')).forEach(function (s) { so[s.date + '|' + s.home_team + '|' + s.away_team] = s.winner; });
  var E = eloRun(rows);
  var MAJOR = /^(FIFA World Cup|UEFA Euro|Copa América|African Cup of Nations|AFC Asian Cup|Gold Cup|Confederations Cup|UEFA Nations League|CONCACAF Nations League|OFC Nations Cup)$/;
  var byKey = {};
  rows.forEach(function (r, i) { r.elo = E.pre[i]; byKey[r.date + '|' + r.home_team + '|' + r.away_team] = r; byKey[r.date + '|' + r.away_team + '|' + r.home_team] = r; });
  var outcome = function (r, host) {
    var hs = +r.home_score, as = +r.away_score, flip = r.home_team !== host;
    if (flip) { var t = hs; hs = as; as = t; }
    return { y01: hs > as ? 1 : hs < as ? 0 : null, draw: hs === as, adv: hs > as ? 1 : hs < as ? 0 : (so[r.date + '|' + r.home_team + '|' + r.away_team] ? (so[r.date + '|' + r.home_team + '|' + r.away_team] === host ? 1 : 0) : null) };
  };
  // day level
  var day = [];
  rows.forEach(function (r) {
    if (!MAJOR.test(r.tournament) || r.neutral !== 'TRUE' || r.date < '1930' || !r.elo || !isFinite(+r.home_score)) return;
    var dt = r.date.split('-').map(Number), o = outcome(r, r.home_team), rd = readMatch({ y: dt[0], m: dt[1], d: dt[2], host: r.home_team, guest: r.away_team, tz: null }, false);
    day.push({ y: dt[0], date: r.date, host: r.home_team, guest: r.away_team, tournament: r.tournament, y01: o.y01, adv: o.adv, elo: r.elo, scores: rd.scores, cnet: rd.cnet });
  });
  // hour level: the World Cups with kickoff times
  var hour = [], miss = 0;
  [2010, 2014, 2018, 2022, 2026].forEach(function (yr) {
    var f = path.join(DATA, 'wc' + yr + '.json'); if (!fs.existsSync(f)) return;
    JSON.parse(fs.readFileSync(f, 'utf8')).matches.forEach(function (m) {
      if (!m.time) return;
      var h = norm(m.team1), g = norm(m.team2), r = byKey[m.date + '|' + h + '|' + g];
      if (!r) { miss++; return; }
      var dt = m.date.split('-').map(Number), tm = m.time.split(' ')[0].split(':').map(Number), tz = offsetOf(yr, m.time);
      var o = outcome(r, h), eloH = r.home_team === h ? r.elo : { h: r.elo.a, a: r.elo.h, p: 1 - r.elo.p };
      var rd = readMatch({ y: dt[0], m: dt[1], d: dt[2], hour: tm[0], min: tm[1], host: h, guest: g, tz: tz }, true);
      hour.push({ y: dt[0], date: m.date, time: m.time, host: h, guest: g, round: m.round, y01: o.y01, adv: o.adv, elo: eloH, scores: rd.scores, cnet: rd.cnet });
    });
  });
  var ratings = Object.keys(E.ratings).map(function (k) { return [k, Math.round(E.ratings[k])]; }).sort(function (a, b) { return b[1] - a[1]; });
  var final = hour.filter(function (r) { return r.date === '2026-07-19'; })[0];
  return {
    day: { n: day.length, decisive: day.filter(function (r) { return r.y01 !== null; }).length, tiers: tierStats(day, [1, 2, 6]), elo: eloStats(day), tuning: tune(day, [1, 2, 6], 2006) },
    hour: { n: hour.length, unmatched: miss, decisive: hour.filter(function (r) { return r.y01 !== null; }).length, tiers: tierStats(hour, [1, 2, 6, 7, 8]), elo: eloStats(hour), tuning: tune(hour, [1, 2, 6, 7, 8], 2022),
      final2026: final ? { cnet: final.cnet, scores: final.scores, eloP: r3(final.elo.p), result: 'Spain 1–0 Argentina (a.e.t.)' } : null },
    ratings: ratings, asOf: rows[rows.length - 1].date
  };
}

function markets() {
  var sp = csv(path.join(DATA, 'sp500.csv')).filter(function (r) { return r.Date >= '1900' && +r.SP500 > 0; });
  var rows = [];
  for (var i = 0; i + 1 < sp.length; i++) {
    var dt = sp[i].Date.split('-').map(Number), ret = +sp[i + 1].SP500 / +sp[i].SP500 - 1;
    var spec = { kind: 'market', host: { name: 'Holders' }, guest: { name: 'Sellers' }, when: { y: dt[0], m: dt[1], d: 1, hour: 10, min: 0, tz: -5, timeKnown: false } };
    var r = F.run(spec, null, { only: [1, 2, 6] }), s = {}; r.tiers.forEach(function (t) { s[t.id] = t.on ? t.score : null; });
    rows.push({ y: dt[0], date: sp[i].Date, ret: ret, up: ret > 0 ? 1 : 0, scores: s, cnet: r.cnet });
  }
  var mean = function (a) { return a.length ? a.reduce(function (s, x) { return s + x; }, 0) / a.length : null; };
  var spread = function (sc, rets) {
    var hi = [], lo = [];
    sc.forEach(function (c, i) { if (c >= 55) hi.push(rets[i]); else if (c <= 45) lo.push(rets[i]); });
    return { hiN: hi.length, loN: lo.length, hiMean: hi.length ? mean(hi) : null, loMean: lo.length ? mean(lo) : null, diff: hi.length && lo.length ? mean(hi) - mean(lo) : null };
  };
  var sc = rows.map(function (r) { return r.cnet; }), rets = rows.map(function (r) { return r.ret; }), obs = spread(sc, rets), ge = 0, n = 0;
  for (var sh = 12; sh < rows.length - 12; sh += 1) {
    var s2 = sc.slice(sh).concat(sc.slice(0, sh)), d = spread(s2, rets).diff;
    if (d === null || obs.diff === null) continue; n++; if (d >= obs.diff) ge++;
  }
  var base = mean(rows.map(function (r) { return r.up; }));
  var tierAcc = {};
  [1, 2, 6, 'cnet'].forEach(function (id) {
    var k = 0, hit = 0;
    rows.forEach(function (r) { var v = id === 'cnet' ? r.cnet - 50 : r.scores[id]; if (v === null || v === 0) return; k++; if ((v > 0 ? 1 : 0) === r.up) hit++; });
    tierAcc[id] = { n: k, accuracy: k ? r3(hit / k) : null };
  });
  // tuning: linear fit of next-month return on tier scores, 1900–1979; judged 1980 on by the correlation of fit and outcome
  var ids = [1, 2, 6], tr = rows.filter(function (r) { return r.y < 1980; }), te = rows.filter(function (r) { return r.y >= 1980; });
  var Xr = function (r) { return ids.map(function (id) { return r.scores[id] || 0; }); };
  var wl = fitLogit(tr.map(Xr), tr.map(function (r) { return r.up; }));
  var pr = te.map(function (r) { return predict(wl, Xr(r)); }), up = te.map(function (r) { return r.up; });
  var hold = evalProbs(pr, up), baseHold = mean(up);
  return { months: rows.length, from: rows[0].date, to: rows[rows.length - 1].date, upShare: r3(base), tiers: tierAcc,
    spread: { hiN: obs.hiN, loN: obs.loN, hiMean: obs.hiMean === null ? null : r3(obs.hiMean * 100), loMean: obs.loMean === null ? null : r3(obs.loMean * 100), diffPct: obs.diff === null ? null : r3(obs.diff * 100), p: r3((ge + 1) / (n + 1)) },
    tuning: { train: tr.length, holdout: te.length, coefficients: { 1: r3(wl[0]), 2: r3(wl[1]), 6: r3(wl[2]) }, holdoutAccuracy: hold.accuracy, holdoutBaseRate: r3(Math.max(baseHold, 1 - baseHold)), holdoutLogLoss: hold.logLoss } };
}

function main() {
  var t = tournaments(), m = markets();
  var tuned = null;
  if (t.hour.tuning && t.hour.tuning.tunedBeatsDoc && t.hour.tuning.tunedBeatsBase) tuned = { source: 'hour-level World Cup holdout', coefficients: t.hour.tuning.coefficients };
  var out = { generatedAt: new Date().toISOString(), method: 'See tools/forecast_backtest.js. Host = first-listed team; draws left out of accuracy; baselines a coin flip and pre-match Elo.',
    tournaments: { day: t.day, hour: t.hour, eloAsOf: t.asOf }, markets: m, tunedWeights: tuned };
  fs.mkdirSync(path.dirname(OUT), { recursive: true }); fs.writeFileSync(OUT, JSON.stringify(out, null, 1) + '\n');
  fs.mkdirSync(path.dirname(ELO_OUT), { recursive: true });
  fs.writeFileSync(ELO_OUT, JSON.stringify({ asOf: t.asOf, note: 'World Football Elo rules from github.com/martj42/international_results (CC0).', ratings: t.ratings }) + '\n');
  console.log('day', JSON.stringify(t.day.tiers), 'elo', JSON.stringify(t.day.elo));
  console.log('hour', JSON.stringify(t.hour.tiers), 'elo', JSON.stringify(t.hour.elo), 'unmatched', t.hour.unmatched);
  console.log('tune day', JSON.stringify(t.day.tuning)); console.log('tune hour', JSON.stringify(t.hour.tuning));
  console.log('final', JSON.stringify(t.hour.final2026));
  console.log('markets', JSON.stringify(m));
}
main();
