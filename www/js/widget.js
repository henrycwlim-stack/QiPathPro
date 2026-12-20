/*
 * QiPath — home-screen widget data.
 * The Android widget cannot run the app's JavaScript, so the app works out the next seven days whenever it opens and hands
 * the widget a compact JSON: the 農曆 date, the day's almanac rating and what it suits, the clash, the day's strongest Qimen
 * structure (with its manifestation-script link), and for every two-hour period the best seat for each purpose (with its
 * Strategic Execution link). The widget picks today's entry by the phone's date and the current hour by the phone's clock.
 *
 * QPWidgetData.build(user, { from: {y,m,d}, days: 7 }) -> object
 */
(function (global) {
  'use strict';
  var C = global.QPCore, A = global.QPAstro;
  var WD = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  var MON_CN = ['正', '二', '三', '四', '五', '六', '七', '八', '九', '十', '冬', '臘'];
  var NUM_CN = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十'];
  // The purposes the widget cycles through, in order, with the Strategic Execution activity behind each.
  var PURPOSES = [
    { id: 'wealth', act: 'wealth', label: 'Wealth', cn: '財富' },
    { id: 'career', act: 'career', label: 'Career', cn: '事業' },
    { id: 'business', act: 'business', label: 'Business', cn: '商業' },
    { id: 'negotiate', act: 'negotiate', label: 'Negotiation', cn: '談判' },
    { id: 'learning', act: 'study', label: 'Learning', cn: '學業' },
    { id: 'clarity', act: 'clarity', label: 'Clarity', cn: '清明' },
    { id: 'courage', act: 'courage', label: 'Courage', cn: '勇氣' },
    { id: 'forgive', act: 'forgive', label: 'Forgiveness', cn: '寬恕' },
    { id: 'health', act: 'health', label: 'Health', cn: '健康' },
    { id: 'love', act: 'love', label: 'Love', cn: '感情' },
    { id: 'travel', act: 'travel', label: 'Travel', cn: '出行' }
  ];
  // One sample time inside each two-hour period: late 子 at 23:30 of the same date, then 丑 to 亥.
  var SLOTS = [1, 3, 5, 7, 9, 11, 13, 15, 17, 19, 21, 23];
  var ZODIAC_EN = ['Rat', 'Ox', 'Tiger', 'Rabbit', 'Dragon', 'Snake', 'Horse', 'Goat', 'Monkey', 'Rooster', 'Dog', 'Pig'];

  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function isoOf(y, m, d) { return y + '-' + pad(m) + '-' + pad(d); }
  function lunarDay(n) { return n <= 10 ? '初' + NUM_CN[n] : n < 20 ? '十' + NUM_CN[n - 10] : n === 20 ? '二十' : n < 30 ? '廿' + NUM_CN[n - 20] : '三十'; }

  /** The 農曆 date: year name (changing at Chinese New Year), month and day in Chinese. */
  function lunar(y, m, d) {
    var L = A.toLunar(y, m, d);
    if (!L) return null;
    var ly = (m <= 2 && L.month >= 11) ? y - 1 : y, gz = ((ly - 4) % 60 + 60) % 60;
    return { year: C.STEMS[gz % 10] + C.BRANCHES[gz % 12] + '年', zodiac: ZODIAC_EN[gz % 12],
      month: (L.leap ? '閏' : '') + MON_CN[L.month - 1] + '月', day: lunarDay(L.day), text: (L.leap ? '閏' : '') + MON_CN[L.month - 1] + '月' + lunarDay(L.day) };
  }

  /** The day's rating from the almanac: officer, Yellow Path, virtue stars, special days, and the clash with the person. */
  function dayRating(al, user) {
    var good = al.stars.filter(function (s) { return s.good; }).length;
    var sev = al.flags.reduce(function (t, f) { return t + (f.sev || 0); }, 0);
    var score = al.officer.rank + (al.duty.yellow ? 1 : 0) + 0.7 * good - sev;
    var clashB = C.BRANCHES.indexOf(al.clash), yb = user.pillars.year.branch, db = user.pillars.day.branch;
    var you = clashB === yb ? 'your ' + ZODIAC_EN[yb] + ' year' : clashB === db ? 'your Day pillar' : '';
    if (you) score -= 1;
    var stars = Math.max(1, Math.min(5, Math.round(score)));
    var verdict = al.flags.some(function (f) { return f.sev >= 3; }) ? 'Avoid' : score >= 3.5 ? 'Best' : score >= 2.5 ? 'Good' : score >= 1.5 ? 'Fair' : 'Quiet';
    return { score: Math.round(score * 10) / 10, stars: stars, verdict: verdict, clashYou: you };
  }

  function build(user, opts) {
    opts = opts || {};
    var X = global.QPExec, Q = global.QPQimen, now = new Date();
    var f = opts.from || { y: now.getFullYear(), m: now.getMonth() + 1, d: now.getDate() }, n = opts.days || 7;
    var scan = null;
    try { scan = Q.structureScan({ y: f.y, m: f.m, d: f.d }, n, user.deep.favourable); } catch (e) { scan = null; }
    var acts = PURPOSES.map(function (p) { return p.act; });
    var days = [];
    for (var k = 0; k < n; k++) {
      var dt = new Date(f.y, f.m - 1, f.d + k), y = dt.getFullYear(), m = dt.getMonth() + 1, d = dt.getDate(), iso = isoOf(y, m, d);
      var al = C.almanacDay(y, m, d), fp = C.fourPillars(y, m, d, 12, 0), rt = dayRating(al, user), lu = lunar(y, m, d);
      var avoid = (al.officer.bad || []).slice(0, 2).concat(al.flags.map(function (x) { return x.cn + ' ' + x.en; }));
      var best = null;
      if (scan) {
        scan.all.filter(function (s) { return s.date === iso; }).forEach(function (s) { if (!best || s.score > best.score) best = s; });
      }
      var hours = SLOTS.map(function (h) {
        var when = { y: y, m: m, d: d, hour: h, min: 30 }, all = {};
        try { all = X.readAll(when, acts); } catch (e) { all = {}; }
        var any = all[acts[0]], p = {};
        PURPOSES.forEach(function (pp) {
          var r = all[pp.act], b = r && r.usableHour ? r.best : null;
          if (!b) return;
          var form = r.formations.filter(function (fm) { return fm.category === 'auspicious' && (fm.palaces || []).indexOf(b.num) >= 0; })[0];
          p[pp.id] = { dir: b.dir, num: b.num, score: b.score, door: b.door, deity: b.deity || '', form: form ? form.name : '', fid: form ? form.id : '' };
        });
        return { h: h, start: h === 23 ? 23 : h, branch: any ? C.BRANCHES[any.pillars.hour.branch] : '', pillar: any ? any.pillars.hour.cn : '',
          range: any ? any.pillars.hourRange : '', ok: !!(any && any.usableHour), warn: any && any.warnings.length ? any.warnings[0].label : '', p: p };
      });
      days.push({ date: iso, wd: WD[dt.getDay()], day: d, mon: m,
        lunar: lu ? lu.text : '', lunarYear: lu ? lu.year : '', zodiacYear: lu ? lu.zodiac : '',
        pillar: fp.day.cn, monthPillar: fp.month.cn, yearPillar: fp.year.cn,
        officer: al.officer.cn, officerEn: al.officer.en, duty: al.duty.cn, dutyEn: al.duty.en, yellow: !!al.duty.yellow,
        mansion: al.mansion.cn, stars: rt.stars, verdict: rt.verdict, score: rt.score,
        good: (al.officer.good || []).slice(0, 3), avoid: avoid.slice(0, 3),
        virtues: al.stars.filter(function (s) { return s.good; }).map(function (s) { return s.cn; }),
        clash: al.clash, clashZodiac: ZODIAC_EN[C.BRANCHES.indexOf(al.clash)], clashYou: rt.clashYou,
        wealthDir: al.wealth ? al.wealth.text : '', joyDir: al.joy ? al.joy.text : '',
        best: best ? { range: best.range, h: best.dt.hour, dir: best.palace.dir, num: best.palace.num,
          form: best.formations[0] ? best.formations[0].name : '', fid: best.formations[0] ? best.formations[0].id : '',
          summary: best.summary, gate: best.gate || '' } : null,
        hours: hours });
    }
    return { v: 1, built: now.getFullYear() + '-' + pad(now.getMonth() + 1) + '-' + pad(now.getDate()) + ' ' + pad(now.getHours()) + ':' + pad(now.getMinutes()),
      name: user.name, purposes: PURPOSES.map(function (p) { return { id: p.id, act: p.act, label: p.label, cn: p.cn }; }), days: days };
  }

  global.QPWidgetData = { build: build, lunar: lunar, PURPOSES: PURPOSES };
})(typeof window !== 'undefined' ? window : this);
