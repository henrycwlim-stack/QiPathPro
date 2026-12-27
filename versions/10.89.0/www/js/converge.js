/* QiPath Pro: convergence across systems, calibrated on the user's own outcomes.
 *
 * Convergence. BaZi, Zi Wei and Qimen each already read the twelve life areas for a year (BaZi annual pillar, Zi Wei
 * 流年 palaces, Qimen year plate) and for a month (BaZi month pillar, Zi Wei 流月 by 斗君, Qimen month plate), on the
 * same -3..+3 scale with Strong at +1 and Weak at -1. For each area and period this module says whether the three point
 * the same way, and turns that into one confidence figure. A call is "strong" only when all three agree.
 *
 * Calibration. Two kinds of evidence say how well each system has read this person:
 *  - dated life events (the same list Destiny › Birth Time uses): a promotion, a breakup, an illness… Each is checked
 *    against what every system said for that area in that year and in that month;
 *  - month check-ins: for a month that has passed, the user says whether an area went better, as usual or worse.
 * A system that called the direction right gains weight, one that called it wrong loses it. Accuracy is balanced across
 * good and hard outcomes, so a system that is gloomy about everything does not earn trust from a run of hard events,
 * and every estimate is shrunk towards "no better than chance" until the evidence builds up.
 */
(function (global) {
  'use strict';
  var SYS = [['bz', 'BaZi'], ['zw', 'Zi Wei'], ['qm', 'Qimen']];
  // Each system's own centre, measured over 12 random charts (8,640 area-months, 4,320 area-years): Qimen's plate reads
  // sit about 0.4 below zero (Weak 35% of the time, Strong 17%), BaZi and Zi Wei are close to zero. Re-centring keeps
  // Qimen from tilting every period towards caution. Calls use the same ±1 thresholds as each system's own screens.
  // From 10.48, Zi Wei also carries the 化忌 collision cut, which moves its centre to about -0.15.
  var CENTRE = { bz: 0, zw: -0.15, qm: -0.4 };
  function callOf(x, sys) { var v = Math.round((x.score - CENTRE[sys]) * 10) / 10; return { score: v, dir: v >= 1 ? 1 : v <= -1 ? -1 : 0 }; }
  // Which areas each life-event kind speaks to (keys of QPBazi.AREAS). Moves (tone 0) say a year was eventful, not
  // whether it was good, so they are not used for calibration.
  var EVENT_AREAS = { marriage: ['marriage', 'spouse'], romance: ['spouse'], breakup: ['marriage', 'spouse'], child: ['children'],
    newjob: ['career'], jobloss: ['career'], business: ['career', 'finance'], windfall: ['finance', 'wealth'], loss: ['finance', 'wealth'],
    property: ['wealth'], study: ['education'], illness: ['health'], parentLoss: ['relatives'] };
  var MIN_TRIALS = 6;          // pieces of evidence (an event or a check-in, averaged over the systems); below this every weight stays at 1
  var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function r1(v) { return Math.round(v * 10) / 10; }
  function pad2(n) { return ('0' + n).slice(-2); }
  function safe(fn) { try { return fn(); } catch (e) { return null; } }
  function byKey(list) { var o = {}; (list || []).forEach(function (x) { o[x.key] = x; }); return o; }

  /* ---------------- each system's area readings for a year or a month (cached per user) ---------------- */
  var cache = { uid: null, stamp: null, y: {}, m: {} };
  function cacheFor(user) {
    var stamp = user.id + '|' + user.birth.y + '-' + user.birth.m + '-' + user.birth.d + ' ' + user.birth.hour + ':' + (user.birth.min || 0) + user.gender;
    if (cache.stamp !== stamp) cache = { stamp: stamp, y: {}, m: {} };
    return cache;
  }
  function yearReads(user, year) {
    var c = cacheFor(user);
    if (c.y[year]) return c.y[year];
    var B = global.QPBazi, F = global.QPFib, Q = global.QPQimen;
    return (c.y[year] = {
      bz: byKey(safe(function () { return B.areasYear(user, B.annualForecast(user, year)); })),
      zw: pressed(byKey(safe(function () { return F.zwdsAreasYear(user, F.zwdsAnnual(user, year)); })), collisionsFor(user, year), null),
      qm: byKey(safe(function () { return Q.areasYearPlate(user, year); }))
    });
  }
  /* 化忌 collisions (js/zwfly.js) on the natal palace an area leans on: a palace under 雙忌 or 忌沖忌 for the year lowers
     the Zi Wei call by half its severity (at most 1.5); in a month, the 流月忌 rejoining it lowers it by a further 0.75. */
  function collisionsFor(user, year) {
    var c = cacheFor(user); c.col = c.col || {};
    if (!(year in c.col)) c.col[year] = global.QPZwFly ? safe(function () { return global.QPZwFly.yearCollisions(user, year, { days: false }); }) : null;
    return c.col[year];
  }
  function pressed(reads, yc, lunarNum) {
    if (!yc) return reads;
    var mp = lunarNum ? global.QPZwFly.monthPressure(null, yc, lunarNum) : null, out = {};
    Object.keys(reads).forEach(function (k) {
      var x = reads[k], sev = yc.areaPressure[k] || 0, cut = sev >= 2 ? Math.min(1.5, sev / 2) : 0, note = [];
      if (cut) note.push('化忌 collision on the ' + global.QPZwFly.EN[global.QPZwFly.AREA_PALACE[k]] + ' palace this year');
      if (mp && mp[k] && cut) { cut += 0.75; note.push("the month's 化忌 rejoins it"); }
      if (!cut) { out[k] = x; return; }
      var sc = Math.round(Math.max(-3, x.score - cut) * 10) / 10;
      out[k] = { key: x.key, label: x.label, score: sc, level: sc >= 1 ? 'Strong' : sc <= -1 ? 'Weak' : 'Steady', plain: x.plain + ' ' + note.join(', and ') + '.' };
    });
    return out;
  }
  /** The month around the 20th of Gregorian month m (1-12): by then the BaZi month (from the 節 near the 6th) has begun. */
  function monthReads(user, y, m) {
    var c = cacheFor(user), key = y + '-' + pad2(m);
    if (c.m[key]) return c.m[key];
    var B = global.QPBazi, F = global.QPFib, Q = global.QPQimen, C = global.QPCore, A = global.QPAstro;
    var mp = C.fourPillars(y, m, 20, 12, 0).month, lun = A.toLunar(y, m, 20);
    var ly = lun.month >= 10 && m <= 4 ? y - 1 : y;
    return (c.m[key] = {
      pillar: mp.cn, lunar: (lun.leap ? '闰' : '') + lun.month + '月',
      bz: byKey(safe(function () { return B.areasMonth(user, mp); })),
      zw: pressed(byKey(safe(function () { return F.zwdsAreasMonth(user, ly, lun.month); })), collisionsFor(user, ly), lun.month),
      qm: byKey(safe(function () {
        var res = Q.chartFor('month', { y: y, m: m, d: 20, hour: 12, min: 0 });
        return Q.areasOnPlate(res, user, Q.natalSeat(res.chart, user).num, false);
      }))
    });
  }

  /* ---------------- calibration ---------------- */
  /** trials: [{ sys, area, tone: +1 | 0 | -1, dir: the system's call -1 | 0 | +1, src, when }]. Only decided trials count. */
  function trialsFrom(user, events, checkins) {
    var out = [], R = global.QPRectify, born = user.birth.y;
    (events || []).forEach(function (e) {
      var K = R && R.EVENTS[e.kind], areas = EVENT_AREAS[e.kind];
      if (!K || !areas || !K.tone) return;
      var d = String(e.date).split('-').map(Number); if (!d[0] || d[0] <= born) return;
      var yr = yearReads(user, d[0]), mo = d[1] ? monthReads(user, d[0], d[1]) : null;
      SYS.forEach(function (s) {
        var mine = [];
        areas.forEach(function (a) {
          [['year', yr], ['month', mo]].forEach(function (p) {
            var x = p[1] && p[1][s[0]][a]; if (!x) return;
            var dir = callOf(x, s[0]).dir; if (!dir) return;          // a system that said nothing is neither right nor wrong
            mine.push({ sys: s[0], area: a, tone: K.tone, dir: dir, src: 'event', scope: p[0], when: e.date, label: K.label });
          });
        });
        // One event is one piece of evidence per system, however many areas and scopes it touches.
        mine.forEach(function (t) { t.wt = 1 / mine.length; out.push(t); });
      });
    });
    (checkins || []).forEach(function (c) {
      var d = String(c.ym).split('-').map(Number), mo = monthReads(user, d[0], d[1]);
      SYS.forEach(function (s) {
        var x = mo[s[0]][c.area]; if (!x) return;
        var dir = callOf(x, s[0]).dir;
        if (!dir && c.result !== 0) return;                          // silent on an eventful month: no call made
        out.push({ sys: s[0], area: c.area, tone: c.result, dir: dir, src: 'checkin', scope: 'month', when: c.ym, wt: 1 });
      });
    });
    return out;
  }
  function hit(t) { return t.tone === 0 ? t.dir === 0 : t.dir === t.tone; }
  /** Balanced accuracy, shrunk towards 0.5 (chance) by k pseudo-trials. */
  function accuracy(ts, k, prior) {
    var groups = {}; ts.forEach(function (t) { (groups[t.tone] = groups[t.tone] || []).push(t); });
    var keys = Object.keys(groups); if (!keys.length) return { acc: prior, n: 0, hits: 0 };
    var sum = function (l) { return l.reduce(function (s, t) { return s + t.wt; }, 0); };
    var rates = keys.map(function (g) { var l = groups[g]; return (sum(l.filter(hit)) + k / keys.length * prior) / (sum(l) + k / keys.length); });
    return { acc: rates.reduce(function (s, v) { return s + v; }, 0) / rates.length, n: r1(sum(ts)), hits: r1(sum(ts.filter(hit))) };
  }
  function weightOf(acc) { return r1(clamp(2 * acc, 0.4, 1.8)); }

  /** Weights per system and per system+area from the evidence. */
  function calibrate(user, events, checkins) {
    var ts = trialsFrom(user, events, checkins), pieces = r1(ts.reduce(function (s, t) { return s + t.wt; }, 0) / SYS.length), on = pieces >= MIN_TRIALS, sys = {}, area = {};
    SYS.forEach(function (s) {
      var mine = ts.filter(function (t) { return t.sys === s[0]; }), a = accuracy(mine, 12, 0.5);
      sys[s[0]] = { name: s[1], n: a.n, hits: a.hits, acc: a.acc, w: on ? weightOf(a.acc) : 1 };
      area[s[0]] = {};
      var keys = mine.map(function (t) { return t.area; }).filter(function (k, i, l) { return l.indexOf(k) === i; });
      keys.forEach(function (k) {
        var b = accuracy(mine.filter(function (t) { return t.area === k; }), 8, a.acc);
        area[s[0]][k] = { n: b.n, hits: b.hits, acc: b.acc, w: on ? weightOf(b.acc) : sys[s[0]].w };
      });
    });
    var uniq = function (src) { return ts.filter(function (t) { return t.src === src; }).map(function (t) { return t.when + (src === 'event' ? t.label : t.area); }).filter(function (k, i, l) { return l.indexOf(k) === i; }).length; };
    return { on: on, trials: pieces, fromEvents: uniq('event'), fromCheckins: uniq('checkin'), sys: sys, area: area, need: Math.max(0, Math.ceil(MIN_TRIALS - pieces)),
      weight: function (s, k) { return !on ? 1 : (area[s][k] ? area[s][k].w : sys[s].w); } };
  }

  /* ---------------- convergence of one area in one period ---------------- */
  // ex: supporting votes for this area (js/sources.js): [{ name, w, score, why }]. They move the score, never the state.
  function converge(reads, key, cal, ex) {
    var per = {}, ups = [], downs = [], quiet = [], num = 0, den = 0, support = [];
    SYS.forEach(function (s) {
      var x = reads[s[0]][key]; if (!x) return;
      var k = callOf(x, s[0]), dir = k.dir, v = clamp(k.score / 2, -1, 1), w = cal ? cal.weight(s[0], key) : 1;
      per[s[0]] = { name: s[1], score: k.score, raw: x.score, dir: dir, w: w, plain: x.plain };
      (dir > 0 ? ups : dir < 0 ? downs : quiet).push(s[1]);
      num += w * (dir ? dir * (0.5 + 0.5 * Math.abs(v)) : v * 0.3); den += w;
    });
    (ex || []).forEach(function (x) { var v = clamp(x.score / 2, -1, 1); num += x.w * v * 0.8; den += x.w; support.push({ name: x.name, w: x.w, score: x.score, why: x.why }); });
    var c = den ? num / den : 0, n = Object.keys(per).length;
    var state = ups.length && downs.length ? 'Split'
      : ups.length === 3 || downs.length === 3 ? 'All three'
      : ups.length === 2 || downs.length === 2 ? 'Two of three'
      : ups.length || downs.length ? 'One system' : 'Quiet';
    var lean = state === 'Split' || state === 'Quiet' ? 0 : ups.length ? 1 : -1;
    var conf = Math.round(Math.abs(c) * 100) * (state === 'Split' ? 0.5 : 1);
    var call = state === 'All three' ? (lean > 0 ? 'Strong good' : 'Strong caution')
      : state === 'Two of three' ? (lean > 0 ? 'Leans good' : 'Leans caution')
      : state === 'Split' ? 'Systems split' : state === 'One system' ? 'Weak signal' : 'Quiet';
    return { key: key, per: per, n: n, state: state, lean: lean, score: r1(c * 3), confidence: Math.round(conf), call: call,
      strong: state === 'All three', ups: ups, downs: downs, quiet: quiet, support: support };
  }

  function areasOf(reads, cal, ex) {
    return global.QPBazi.AREAS.map(function (A0) {
      var r = converge(reads, A0.key, cal, ex ? ex[A0.key] : null); r.label = A0.label; r.cn = A0.cn; return r;
    });
  }
  /** Convergence for a year, all twelve areas. */
  function forYear(user, year, cal) {
    var S = global.QPSources, ex = S ? safe(function () { return S.year(user, year); }) : null;
    var areas = areasOf(yearReads(user, year), cal, ex);
    return { year: year, areas: areas, strong: areas.filter(function (a) { return a.strong; }), split: areas.filter(function (a) { return a.state === 'Split'; }),
      confidence: Math.round(areas.reduce(function (s, a) { return s + a.confidence; }, 0) / areas.length) };
  }
  /** Convergence for n months from (y, m). */
  function forMonths(user, y, m, n, cal) {
    var out = [];
    for (var i = 0; i < n; i++) {
      var mm = (m - 1 + i) % 12 + 1, yy = y + Math.floor((m - 1 + i) / 12), r = monthReads(user, yy, mm), areas = areasOf(r, cal);
      out.push({ y: yy, m: mm, ym: yy + '-' + pad2(mm), label: MON[mm - 1] + ' ' + yy, pillar: r.pillar, lunar: r.lunar, areas: areas,
        strong: areas.filter(function (a) { return a.strong; }), split: areas.filter(function (a) { return a.state === 'Split'; }),
        confidence: Math.round(areas.reduce(function (s, a) { return s + a.confidence; }, 0) / areas.length) });
    }
    return out;
  }

  /* ---------------- stored evidence ---------------- */
  function ckKey(uid) { return 'qipath.checkins.' + uid; }
  function evKey(uid) { return 'qipath.rectify.' + uid; }          // shared with Destiny › Birth Time
  function load(k) { try { return JSON.parse(global.localStorage.getItem(k) || '[]') || []; } catch (e) { return []; } }
  function store(k, v) { try { global.localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* storage blocked */ } }
  function checkins(uid) { return load(ckKey(uid)); }
  function setCheckin(uid, ym, area, result) {
    var l = checkins(uid).filter(function (c) { return !(c.ym === ym && c.area === area); });
    if (result !== null && result !== undefined) l.push({ ym: ym, area: area, result: result, at: new Date().toISOString().slice(0, 10) });
    store(ckKey(uid), l);
  }
  function events(uid) { return load(evKey(uid)); }
  function prefsKey(uid) { return 'qipath.calibrate.' + uid; }
  function useCalibration(uid, v) {
    if (v === undefined) { try { return global.localStorage.getItem(prefsKey(uid)) !== 'off'; } catch (e) { return true; } }
    try { global.localStorage.setItem(prefsKey(uid), v ? 'on' : 'off'); } catch (e) { /* storage blocked */ }
  }
  /** Everything the screen needs: calibration from stored evidence, then the year and months. */
  function build(user, opts) {
    opts = opts || {};
    var cal = calibrate(user, events(user.id), checkins(user.id)), use = cal.on && useCalibration(user.id), cw = use ? cal : null;
    var t = opts.now || new Date(), y = t.getFullYear(), m = t.getMonth() + 1;
    return { cal: cal, used: use,
      years: [forYear(user, y, cw), forYear(user, y + 1, cw)],
      months: forMonths(user, y, m, opts.months || 12, cw),
      past: forMonths(user, m > 6 ? y : y - 1, (m + 5) % 12 + 1, 6, null) };
  }

  global.QPConverge = { SYS: SYS, EVENT_AREAS: EVENT_AREAS, MIN_TRIALS: MIN_TRIALS, yearReads: yearReads, monthReads: monthReads,
    trialsFrom: trialsFrom, calibrate: calibrate, converge: converge, forYear: forYear, forMonths: forMonths, build: build,
    checkins: checkins, setCheckin: setCheckin, events: events, useCalibration: useCalibration };
})(typeof window !== 'undefined' ? window : globalThis);
