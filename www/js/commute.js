/* QiPath Pro: the Commute planner 出行 · 入門.
 * The classical use of the hour plate for a journey: leave in a two-hour slot whose palace in the direction you set out holds a good
 * door, deity and star; when the direct way is weak, borrow a better direction first (借方: a short first leg that way, then turn);
 * and enter the premises in a good slot from its best side, then sit with your back to the best sector. ES5.
 * Sector scores come from QPExec (the same stem pairs, doors, deities, stars and hazards as Strategic Execution).
 */
(function (global) {
  'use strict';
  var X = global.QPExec;
  var DIRS = [[1, 'North'], [8, 'Northeast'], [3, 'East'], [4, 'Southeast'], [9, 'South'], [2, 'Southwest'], [7, 'West'], [6, 'Northwest']];
  var NAME = {}; DIRS.forEach(function (d) { NAME[d[0]] = d[1]; });
  var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  var BR = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
  // Neighbours round the compass, for a gentle detour that still points roughly the right way.
  var RING = [1, 8, 3, 4, 9, 2, 7, 6];
  function near(n) { var i = RING.indexOf(n); return [RING[(i + 1) % 8], RING[(i + 7) % 8]]; }

  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function hm(min) { min = ((min % 1440) + 1440) % 1440; return pad(Math.floor(min / 60)) + ':' + pad(min % 60); }
  function toMin(s) { var m = String(s || '').match(/^(\d{1,2}):(\d{2})/); return m ? +m[1] * 60 + +m[2] : null; }
  function dayLabel(g) { var d = new Date(g.y, g.m - 1, g.d); return DOW[d.getDay()] + ' ' + g.d + ' ' + MON[g.m - 1]; }
  function addDays(g, k) { var d = new Date(g.y, g.m - 1, g.d + k, 12); return { y: d.getFullYear(), m: d.getMonth() + 1, d: d.getDate() }; }
  /** The two-hour slots (時辰, starting on odd hours) that overlap [a, b) minutes after midnight. */
  function slots(a, b) {
    var out = [];
    for (var s = -60; s < 1440; s += 120) {
      var lo = Math.max(a, s), hi = Math.min(b, s + 120);
      if (hi > lo) out.push({ start: s, end: s + 120, from: lo, to: hi, branch: BR[Math.floor(((s + 60 + 1440) % 1440) / 120)] });
    }
    return out;
  }
  function sectorOf(r, num) { return r.list.filter(function (x) { return x.num === num; })[0]; }
  function rate(x) { return !x ? 'none' : x.hazard ? 'avoid' : x.isVoid ? 'void' : x.score >= 2 ? 'good' : x.score >= 0.5 ? 'fair' : 'weak'; }
  function at(g, min) { return { y: g.y, m: g.m, d: g.d, hour: Math.floor(min / 60), min: min % 60 }; }

  /**
   * Plan one day.
   *   cfg  { office: palace number of the office from home, door: the way the home's front door faces (optional),
   *          leave: ['07:00', '09:00'], arrive: ['08:00', '09:00'], travel: minutes, sides: [palace numbers of the office's usable entrances] }
   *   day  { y, m, d }
   */
  function plan(cfg, day) {
    var off = +cfg.office, travel = Math.max(0, +cfg.travel || 0);
    var L0 = toMin(cfg.leave && cfg.leave[0]), L1 = toMin(cfg.leave && cfg.leave[1]), A0 = toMin(cfg.arrive && cfg.arrive[0]), A1 = toMin(cfg.arrive && cfg.arrive[1]);
    if (L0 === null || L1 === null || L1 <= L0) throw new Error('Set a leaving window, for example 07:00 to 08:30.');
    if (A0 === null || A1 === null || A1 <= A0) throw new Error('Set an arrival window, for example 08:00 to 09:00.');
    if (!NAME[off]) throw new Error('Choose which way the office lies from home.');
    var sides = (cfg.sides && cfg.sides.length ? cfg.sides : RING).map(Number);

    /* Leaving: each slot in the window, the direct way to the office, the front door, and the best way to borrow. */
    var deps = slots(L0, L1).map(function (sl) {
      var r = X.read(at(day, sl.from), 'travel'), direct = sectorOf(r, off), door = cfg.door ? sectorOf(r, +cfg.door) : null, best = r.best;
      var directOk = direct && direct.usable && direct.score >= 1;
      // Borrow: prefer a neighbour of the office direction (the detour stays short), then the best sector on the plate.
      var borrow = null;
      if (!directOk) {
        var cands = near(off).map(function (n) { return sectorOf(r, n); }).filter(function (x) { return x && x.usable && x.score >= 1; }).sort(function (a, b) { return b.score - a.score; });
        borrow = cands[0] || (best && best.num !== off ? best : null);
      }
      var score = !r.usableHour ? -5 : directOk ? direct.score : borrow ? borrow.score - (near(off).indexOf(borrow.num) >= 0 ? 0.5 : 1) : Math.min(direct ? direct.score : -2, 0) - 1;
      if (door && (door.hazard || door.score <= -2)) score -= 0.5;
      var first = directOk ? off : borrow ? borrow.num : null;
      var text = !r.usableHour ? (r.warnings[0] ? r.warnings[0].label + ': ' + r.warnings[0].text : 'This hour is not usable for setting out.') :
        directOk ? 'Go straight: the way to the office (' + NAME[off] + ') holds ' + direct.door + ' with ' + direct.deity + ' and rates ' + rate(direct) + '.' :
        borrow ? 'Borrow a direction: the direct way (' + NAME[off] + ') is ' + rate(direct) + ' (' + (direct ? direct.door : '') + '). Set off ' + borrow.dir + ' first, towards ' + borrow.door + ' with ' + borrow.deity +
          (near(off).indexOf(borrow.num) >= 0 ? ', for the first few hundred metres or to the end of the street, then turn for the office.' : '. Take a short first leg that way, round the block or to the next junction, then turn for the office.') :
        'No direction is clean in this slot, so the plate gives no help: leave in another slot if you can.';
      return { slot: sl, range: hm(sl.start) + '–' + hm(sl.end - 1), branch: sl.branch, leaveAt: hm(sl.from + (sl.from === sl.start ? 5 : 0)), latest: hm(sl.to - 1),
        r: r, direct: direct, door: door, borrow: borrow, first: first, firstDir: first ? NAME[first] : '', directOk: directOk, score: Math.round(score * 10) / 10, text: text,
        doorNote: door ? 'Your front door faces ' + door.dir + ': ' + door.door + ', rated ' + rate(door) + (door.hazard ? ' (a structure to avoid is there: once outside, turn off that line quickly).' : '.') : '' };
    });

    /* Arriving: each slot in the arrival window, the best of the usable entrances, and where to sit. */
    var arrs = slots(A0, A1).map(function (sl) {
      var r = X.read(at(day, sl.from), 'career');
      var ents = sides.map(function (n) { return sectorOf(r, n); }).filter(Boolean).sort(function (a, b) { return (b.usable - a.usable) || (b.score - a.score); });
      var ent = ents[0] && ents[0].usable ? ents[0] : null, seat = r.best;
      var score = !r.usableHour ? -5 : (ent ? ent.score : -2) + (seat ? 0.3 : 0);
      return { slot: sl, range: hm(sl.start) + '–' + hm(sl.end - 1), branch: sl.branch, r: r, entrance: ent, entrances: ents, seat: seat, score: Math.round(score * 10) / 10,
        text: !r.usableHour ? (r.warnings[0] ? r.warnings[0].label + ': ' + r.warnings[0].text : 'This hour is not usable.') :
          ent ? 'Enter from the ' + ent.dir + ' side: ' + ent.door + ' with ' + ent.deity + ', rated ' + rate(ent) + '.' : 'None of your entrances is clean in this slot; use the one you must, and do not linger at the door.' };
    });

    /* Pair them: the arrival must come after leaving plus travel. */
    var pairs = [];
    deps.forEach(function (dp) {
      arrs.forEach(function (ar) {
        // Leave as late in the good leaving slot as lets you reach the door when the good entry slot opens.
        var leave = Math.max(dp.slot.from, Math.min(dp.slot.to - 1, ar.slot.from - travel)), reach = leave + travel;
        var lo = Math.max(reach, ar.slot.from), hi = ar.slot.to;
        if (lo >= hi) return;
        var wait = ar.slot.from - reach; wait = wait > 5 ? wait : 0;
        pairs.push({ dep: dp, arr: ar, leaveAt: hm(leave), arriveAt: hm(lo), reachBy: hm(reach), wait: wait, score: Math.round((dp.score + ar.score - wait / 30) * 10) / 10 });
      });
    });
    pairs.sort(function (a, b) { return b.score - a.score; });
    var best = pairs[0] || null;
    return { day: day, label: dayLabel(day), cfg: cfg, deps: deps, arrs: arrs, pairs: pairs, best: best,
      note: !pairs.length ? 'Your leaving window plus ' + travel + ' minutes of travel cannot reach the arrival window. Widen one of them.' : '' };
  }

  /** The best plan for each of the next n days (n ≤ 14): the departure slot, the first direction, the entrance and the seat. */
  function week(cfg, from, n) {
    var out = [];
    for (var k = 0; k < (n || 7); k++) {
      var g = addDays(from, k), p;
      try { p = plan(cfg, g); } catch (e) { continue; }
      out.push({ day: g, label: p.label, best: p.best });
    }
    return out;
  }

  global.QPCommute = { DIRS: DIRS, NAME: NAME, plan: plan, week: week, slots: slots, rate: rate };
})(typeof window !== 'undefined' ? window : this);
