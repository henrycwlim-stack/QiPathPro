#!/usr/bin/env node
/* Integrated Forecast against history: do major world events fall on days the forecast reads as bad for the
 * established order?
 *
 * Uses the Wikidata events of the history test (data/history/events.csv, which keeps the exact date when Wikidata
 * gives the day) from 1900 to 2025 (the planet tables start in 1900), events covered in at least 20 languages.
 * Each day is read with the date-based tiers of the Integrated Forecast (Taiyi, Qi Zheng Si Yu, the Qi Men day
 * plate), host = the established order, guest = the challenger, at noon UTC. Three tests, fixed before looking:
 *   1. conflict   wars begun, uprisings and states ended: is the mean C_net on their days lower than usual?
 *   2. disaster   natural disasters and great fires: the same.
 *   3. adverse    all of these together: do more of their days read 45 or below ("leans against" or worse)?
 * Null: the same events moved by every offset from 1 to 365 days, forwards and back (730 shifts), so the events keep
 * their seasons, years and spacing. p = the share of shifts doing at least as well. Bar: 0.05 / 3.
 * Writes data/backtest/iforecast_history.json.
 */
'use strict';
var fs = require('fs'), path = require('path'), vm = require('vm');
global.window = globalThis; global.localStorage = { getItem: function () { return null; }, setItem: function () {} };
var JS = path.join(__dirname, '..', 'www', 'js');
['qpdata', 'structures', 'ephem-terms', 'astro', 'core', 'systems', 'fengshui', 'bazi', 'xiu', 'guidance', 'qmdj', 'liuyao', 'fibonacci', 'taiyi', 'ephem-planets', 'ephem', 'qizheng', 'iforecast']
  .forEach(function (f) { vm.runInThisContext(fs.readFileSync(path.join(JS, f + '.js'), 'utf8'), { filename: f }); });
var F = globalThis.QPIForecast, A = globalThis.QPAstro;
var CSV = path.join('data', 'history', 'events.csv'), OUT = path.join('data', 'backtest', 'iforecast_history.json');
var Y0 = 1900, Y1 = 2025, PAD = 400;

function parseCsv(text) {
  var rows = [], row = [], cell = '', q = false;
  for (var i = 0; i < text.length; i++) {
    var ch = text[i];
    if (q) { if (ch === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += ch; }
    else if (ch === '"') q = true; else if (ch === ',') { row.push(cell); cell = ''; }
    else if (ch === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; } else if (ch !== '\r') cell += ch;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  var head = rows.shift();
  return rows.filter(function (r) { return r.length === head.length; }).map(function (r) { var o = {}; head.forEach(function (h, j) { o[h] = r[j]; }); return o; });
}
function r3(x) { return Math.round(x * 1000) / 1000; }

function main() {
  if (!fs.existsSync(CSV)) { console.error('No ' + CSV); process.exit(1); }
  var ev = parseCsv(fs.readFileSync(CSV, 'utf8'));
  if (!('date' in (ev[0] || {}))) { console.error('events.csv has no date column: rerun tools/history_events.py'); process.exit(1); }
  var GROUP = { 'war began': 'conflict', 'uprising': 'conflict', 'state ended': 'conflict', 'disaster': 'disaster', 'fire': 'disaster' };
  var jd0 = A.civilJDN(Y0, 1, 1) - PAD, jd1 = A.civilJDN(Y1, 12, 31) + PAD;
  var events = ev.filter(function (e) { return e.date && GROUP[e.kind] && +e.sitelinks >= 20; }).map(function (e) {
    var d = e.date.split('-').map(Number); return { label: e.label, kind: e.kind, group: GROUP[e.kind], y: d[0], jd: A.civilJDN(d[0], d[1], d[2]) };
  }).filter(function (e) { return e.y >= Y0 && e.y <= Y1; });
  // read every day once
  var cnet = {}, tier = { 1: {}, 2: {}, 6: {} }, all = [];
  for (var jd = jd0; jd <= jd1; jd++) {
    var g = A.jdToGreg(jd), r = F.run({ kind: 'contest', host: { name: 'The established order' }, guest: { name: 'The challenger' },
      when: { y: g.y, m: g.m, d: Math.floor(g.d), hour: 12, min: 0, tz: 0, timeKnown: false } }, null, { only: [1, 2, 6] });
    cnet[jd] = r.cnet; r.tiers.forEach(function (t) { tier[t.id][jd] = t.on ? t.score : 0; });
    if (jd >= jd0 + PAD && jd <= jd1 - PAD) all.push(r.cnet);
  }
  var mean = function (a) { return a.reduce(function (s, x) { return s + x; }, 0) / a.length; };
  var stat = function (list, shift, f) { return mean(list.map(function (e) { return f(e.jd + shift); })); };
  var test = function (id, label, list, f, better) {
    var obs = stat(list, 0, f), ge = 0, n = 0, nulls = [];
    for (var s = -365; s <= 365; s++) { if (!s) continue; var v = stat(list, s, f); nulls.push(v); n++; if (better(v, obs)) ge++; }
    return { id: id, label: label, events: list.length, observed: r3(obs), shiftedMean: r3(mean(nulls)), p: r3((ge + 1) / (n + 1)), shifts: n };
  };
  var lower = function (v, obs) { return v <= obs; }, higher = function (v, obs) { return v >= obs; };
  var conflict = events.filter(function (e) { return e.group === 'conflict'; }), disaster = events.filter(function (e) { return e.group === 'disaster'; });
  var C = function (jd) { return cnet[jd]; }, ADV = function (jd) { return cnet[jd] <= 45 ? 1 : 0; };
  var primary = [
    test('conflict', 'Wars begun, uprisings and states ended: mean C_net on the day', conflict, C, lower),
    test('disaster', 'Natural disasters and great fires: mean C_net on the day', disaster, C, lower),
    test('adverse', 'All of these: share of days reading 45 or below', events, ADV, higher)
  ];
  var tiers = [1, 2, 6].map(function (id) {
    return test('tier' + id, 'Tier ' + id + ' score on conflict days', conflict, function (jd) { return tier[id][jd]; }, lower);
  });
  var byKind = ['war began', 'uprising', 'state ended', 'disaster', 'fire'].map(function (k) {
    var l = events.filter(function (e) { return e.kind === k; }); return l.length >= 20 ? test(k, k, l, C, lower) : { id: k, label: k, events: l.length };
  });
  var out = { generatedAt: new Date().toISOString(), span: Y0 + '–' + Y1, daysRead: all.length, allDaysMean: r3(mean(all)),
    allDaysAdverse: r3(all.filter(function (c) { return c <= 45; }).length / all.length),
    method: 'Date-based tiers (Taiyi, Qi Zheng Si Yu, Qi Men day plate) at noon UTC; host = the established order. Null: the events moved ±1–365 days. Bar: p < 0.05 / 3.',
    primary: primary, tiers: tiers, byKind: byKind,
    lowest: events.map(function (e) { return { label: e.label, kind: e.kind, date: A.jdToGreg(e.jd), cnet: cnet[e.jd] }; }).sort(function (a, b) { return a.cnet - b.cnet; }).slice(0, 8)
      .map(function (x) { return { label: x.label, kind: x.kind, date: x.date.y + '-' + x.date.m + '-' + Math.floor(x.date.d), cnet: x.cnet }; }) };
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, JSON.stringify(out, null, 1) + '\n');
  primary.concat(byKind).forEach(function (t) { console.log(t.id, t.events, 'obs', t.observed, 'shifted', t.shiftedMean, 'p', t.p); });
}
main();
