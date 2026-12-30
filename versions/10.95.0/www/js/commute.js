/* QiPath Pro: the Commute planner 出行 · 入門.
 * The classical use of the hour plate for a journey: leave in a two-hour slot whose palace in the direction you set out holds a good
 * door, deity and star; when the direct way is weak, borrow a better direction first (借方: a short first leg that way, then turn);
 * and enter the premises in a good slot from its best side, then sit with your back to the best sector. ES5.
 * Sector scores come from QPExec (the same stem pairs, doors, deities, stars and hazards as Strategic Execution). With the minute
 * chart on, the hour plate still picks the slot, the first direction and the entrance; the Minute Oracle board (4-minute steps)
 * then picks the exact step to walk out (its door and gods in the first direction) and the step to walk in (in the entrance's palace).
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

  /* The minute chart (QPMinuteOracle, 4-minute steps): the door and the gods in one palace at one moment.
   * Doors for setting out follow the Travel list (開 休 生 good; 傷 驚 死 bad; 景 杜 mild). Each good god adds one, each harsh one takes one. */
  var MDOOR = { '開': 2, '休': 2, '生': 2, '景': 0.5, '杜': -0.5, '傷': -1.5, '驚': -2, '死': -2 };
  function minuteAt(g, min, num) {
    var MO = global.QPMinuteOracle; if (!MO || !num) return null;
    var w = at(g, min), pa = MO.pillarsAt(w), bd = MO.board(pa.minute.board), cell = bd.cells[num];
    if (!cell) return null;
    var gs = cell.gods.reduce(function (t, x) { return t + (x.good ? 1 : -1); }, 0), sc = (MDOOR[cell.door.cn] || 0) + gs;
    var st = pa.stepStart.getHours() * 60 + pa.stepStart.getMinutes();
    return { score: sc, from: st, range: hm(st) + '–' + hm(st + 3), door: cell.door.cn + ' ' + cell.door.en, gods: cell.gods.map(function (x) { return x.cn + ' ' + x.en; }),
      good: sc >= 2, pillar: pa.minute.cn, rate: sc >= 3 ? 'good' : sc >= 1 ? 'fair' : sc > -1 ? 'weak' : 'avoid' };
  }
  /** The best 4-minute step in [a, b) for palace num; ties go to the one nearest the preferred minute. */
  function bestStep(g, a, b, num, prefer) {
    var best = null;
    for (var t = Math.ceil(a / 4) * 4; t < b; t += 4) {
      var x = minuteAt(g, t, num); if (!x) return null;
      var key = x.score - Math.abs(t - prefer) / 60;
      if (!best || key > best.key) { best = x; best.key = key; best.at = Math.max(t, a); }
    }
    return best;
  }

  /**
   * Plan one day.
   *   cfg  { office: palace number of the office from home, door: the way the home's front door faces (optional),
   *          leave: ['07:00', '09:00'], arrive: ['08:00', '09:00'], travel: minutes, sides: [palace numbers of the office's usable entrances] }
   *   day  { y, m, d }
   */
  function plan(cfg, day) {
    var off = +cfg.office, travel = Math.max(0, +cfg.travel || 0), useMinute = cfg.minute !== false && !!global.QPMinuteOracle;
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
        var pr = { dep: dp, arr: ar, leaveAt: hm(leave), arriveAt: hm(lo), reachBy: hm(reach), wait: wait, score: Math.round((dp.score + ar.score - wait / 30) * 10) / 10 };
        if (useMinute && dp.first) {
          // Step out on the best minute step for the first direction, keeping the arrival inside the entry slot.
          // Search no earlier than would leave you more than about ten minutes outside the door.
          var a1 = Math.min(dp.slot.to, ar.slot.to - travel), a0 = Math.max(dp.slot.from, Math.min(a1 - 4, ar.slot.from - travel - 12));
          var out = a1 > a0 ? bestStep(day, a0, a1, dp.first, leave) : null;
          if (out) {
            var rch = out.at + travel, inFrom = Math.max(rch, ar.slot.from);
            // Walk in on a good minute step for the entrance, waiting up to a quarter of an hour for one.
            var inn = ar.entrance ? bestStep(day, inFrom, Math.min(ar.slot.to, inFrom + 16), ar.entrance.num, inFrom) : null;
            var w2 = (inn ? inn.at : inFrom) - rch; w2 = w2 > 5 ? w2 : 0;
            pr.minute = { out: out, inn: inn };
            pr.leaveAt = hm(out.at); pr.reachBy = hm(rch); pr.arriveAt = hm(inn ? inn.at : inFrom); pr.wait = w2;
            pr.score = Math.round((dp.score + ar.score + out.score / 2 + (inn ? inn.score / 2 : 0) - w2 / 30) * 10) / 10;
          }
        }
        pairs.push(pr);
      });
    });
    pairs.sort(function (a, b) { return b.score - a.score; });
    var best = pairs[0] || null;
    return { day: day, label: dayLabel(day), cfg: cfg, deps: deps, arrs: arrs, pairs: pairs, best: best, minute: useMinute,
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

  global.QPCommute = { DIRS: DIRS, NAME: NAME, plan: plan, week: week, slots: slots, rate: rate, minuteAt: minuteAt };
})(typeof window !== 'undefined' ? window : this);
