#!/usr/bin/env node
/* Taiyi history test: do the classical Taiyi year omens line up with major world events?
 *
 * Uses the Wikidata events of the World Events history test (data/history/events.csv, written by
 * tools/history_events.py) and the year chart of www/js/taiyi.js. Three tests, fixed before looking:
 *   1. ruler     years when the guest's eye covers or strikes 太乙 (掩, 擊)  → wars begun, uprisings, states ended
 *   2. noEarth   years when the host 算 lacks Earth (無地: units under five) → natural disasters
 *   3. guest     years whose host-against-guest reading leans to the guest  → uprisings
 * Statistic: events per flagged year ÷ events per other year, AD 1–2025, events with at least 20 Wikipedia
 * languages (10 and 40 as checks; 1800–2025 as a check). Null: the same comparison with the Taiyi calendar
 * shifted against history by every offset from 1 to 359 years except multiples of 72 (which would repeat
 * the same 局), so the omens keep their own spacing and the events keep their trend. p = share of shifts
 * scoring at least as high; three tests, so 0.05 / 3 is the bar. Writes data/backtest/taiyi.json.
 */
'use strict';
var fs = require('fs'), path = require('path');
global.window = globalThis;
require(path.join(__dirname, '..', 'www', 'js', 'taiyi.js'));
var T = globalThis.QPTaiyi;

var CSV = path.join('data', 'history', 'events.csv'), OUT = path.join('data', 'backtest', 'taiyi.json');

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
function yearOf(s) { var m = /^(\d+) (AD|BC)$/.exec(s || ''); return m ? (m[2] === 'AD' ? +m[1] : -m[1]) : null; }

var TESTS = [
  { id: 'ruler', label: 'The ruler under attack (掩 or 擊)', events: 'wars begun, uprisings and states ended', kinds: ['war began', 'uprising', 'state ended'],
    flag: function (ch) { return ch.forms.some(function (f) { return f.key === 'yan' || f.key === 'ji'; }); } },
  { id: 'noEarth', label: 'Host 算 lacks Earth (無地)', events: 'natural disasters', kinds: ['disaster'],
    flag: function (ch) { return ch.reading.H.flags.indexOf('無地') >= 0; } },
  { id: 'guest', label: 'The reading leans to the guest', events: 'uprisings', kinds: ['uprising'],
    flag: function (ch) { return ch.reading.lean === 'guest'; } }
];

function run(events, minLinks, y0, y1) {
  var counts = {};
  TESTS.forEach(function (t) { counts[t.id] = {}; });
  events.forEach(function (e) {
    var y = yearOf(e.year);
    if (y === null || y < y0 || y > y1 || +e.sitelinks < minLinks) return;
    TESTS.forEach(function (t) { if (t.kinds.indexOf(e.kind) >= 0) counts[t.id][y] = (counts[t.id][y] || 0) + 1; });
  });
  var charts = {};
  var chart = function (Y) { return charts[Y] || (charts[Y] = T.year(Y)); };
  return TESTS.map(function (t) {
    var stat = function (shift) {
      var fN = 0, fE = 0, oN = 0, oE = 0;
      for (var Y = y0; Y <= y1; Y++) {
        var e = counts[t.id][Y] || 0;
        if (t.flag(chart(Y + shift))) { fN++; fE += e; } else { oN++; oE += e; }
      }
      return { fN: fN, fE: fE, oN: oN, oE: oE, ratio: (oE / oN) > 0 ? (fE / fN) / (oE / oN) : null };
    };
    var obs = stat(0), ge = 0, n = 0;
    for (var s = 1; s < 360; s++) { if (s % 72 === 0) continue; var r = stat(s).ratio; n++; if (r !== null && obs.ratio !== null && r >= obs.ratio - 1e-12) ge++; }
    return { id: t.id, label: t.label, events: t.events, flaggedYears: obs.fN, flaggedEvents: obs.fE, otherYears: obs.oN, otherEvents: obs.oE,
      ratio: obs.ratio === null ? null : Math.round(obs.ratio * 1000) / 1000, p: Math.round((ge + 1) / (n + 1) * 1000) / 1000, shifts: n };
  });
}

function main() {
  if (!fs.existsSync(CSV)) { console.error('No ' + CSV + ': run tools/history_events.py first.'); process.exit(1); }
  var events = parseCsv(fs.readFileSync(CSV, 'utf8'));
  var primary = run(events, 20, 1, 2025);
  var out = {
    generatedAt: new Date().toISOString(), source: 'Wikidata via data/history/events.csv', events: events.length,
    method: 'Events per flagged year against events per other year; null = the Taiyi calendar shifted 1–359 years (not multiples of 72). Bar: p < 0.05 / 3.',
    primary: primary,
    checks: { links10: run(events, 10, 1, 2025), links40: run(events, 40, 1, 2025), modern: run(events, 20, 1800, 2025) },
    years: [1929, 1939, 1971, 2008, 2020].map(function (Y) {
      var ch = T.year(Y), n = { war: 0, uprising: 0, ended: 0, disaster: 0 };
      events.forEach(function (e) {
        if (yearOf(e.year) !== Y || +e.sitelinks < 20) return;
        if (e.kind === 'war began') n.war++; else if (e.kind === 'uprising') n.uprising++; else if (e.kind === 'state ended') n.ended++; else if (e.kind === 'disaster') n.disaster++;
      });
      return { year: Y, ju: ch.ju, forms: ch.forms.map(function (f) { return f.cn; }), home: ch.home, away: ch.away, lean: ch.reading.lean, events: n };
    })
  };
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, JSON.stringify(out, null, 1) + '\n');
  primary.forEach(function (r) { console.log(r.id, 'ratio', r.ratio, 'p', r.p, '(' + r.flaggedYears + ' flagged years)'); });
}
main();
