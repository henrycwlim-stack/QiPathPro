/* QiPath Pro: Qimen event timing (應期).
 * After an Oracle reading says what is likely, this estimates when. The classical timing keys, read from the palace of
 * the useful god (用神: the topic's main symbol) and the matter (the Hour Stem):
 *  - Void (空亡): a matter in a void palace is promised but hollow. It arrives when the void branch is filled (填實:
 *    a day or month of that branch) or clashed (沖空: the branch opposite).
 *  - Travelling Horse (驛馬, from the hour branch): movement. In the useful palace it makes the matter fast; it lands on
 *    the Horse's branch, or the day that clashes it (沖馬).
 *  - Grave (入墓): a stem in its grave is shut in until the grave branch is clashed open (沖墓).
 *  - The useful palace's own branches, and their six-union partners: the plain 應 day or month.
 *  - The matter's stem: a day with the same stem.
 * Speed sets the horizon. 反吟 or the Horse in the useful palace: days (30-day window). 伏吟, a void useful palace or a
 * stem in its grave: months (a year). Otherwise weeks (90 days). These weights are the app's own; schools differ.
 */
(function (global) {
  'use strict';
  var C = global.QPCore, S = global.QPSystems;
  var PAL_BRANCHES = { 1: [0], 2: [7, 8], 3: [3], 4: [4, 5], 5: [7, 8], 6: [10, 11], 7: [9], 8: [1, 2], 9: [6] };   // the centre lodges in 坤
  var YI = ['戊', '己', '庚', '辛', '壬', '癸'];
  var GRAVE = [7, 7, 10, 10, 10, 10, 1, 1, 4, 4];            // 甲乙 未, 丙丁 戊己 戌, 庚辛 丑, 壬癸 辰
  var UNION = [1, 0, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2];         // 子丑 寅亥 卯戌 辰酉 巳申 午未
  var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var DAYW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  function mod(a, n) { return ((a % n) + n) % n; }
  function B(b) { return C.BRANCHES[b]; }
  function stemOf(q) { return q.stem === 0 ? YI[Math.floor((q.i - q.i % 10) / 10) % 6] : C.STEMS[q.stem]; }

  /** r: a QPOracle.cast result. opts.from: { y, m, d } to start counting from (default the casting day). */
  function timing(r, opts) {
    opts = opts || {};
    var ch = r.chart, P = ch.palacesByNumber, p = r.p, main = r.symbols && r.symbols[0];
    var useful = main ? main.num : r.matter, matter = r.matter, voids = (ch.voidBranches || []).map(function (c) { return C.BRANCHES.indexOf(c); });
    var palaces = [useful].concat(matter !== useful ? [matter] : []);
    var keys = [], why = [];
    var add = function (br, w, tag, text, kind) { keys.push({ br: mod(br, 12), w: w, tag: tag, text: text, kind: kind }); };
    // Void: filled or clashed.
    var voidIn = function (n) { return PAL_BRANCHES[n].filter(function (b) { return voids.indexOf(b) >= 0; }); };
    var usefulVoid = voidIn(useful);
    palaces.forEach(function (n, i) {
      voidIn(n).forEach(function (v) {
        var who = i === 0 ? (main ? main.name : 'the matter') : 'the matter (Hour Stem)';
        add(v, 3, '填實 ' + B(v), 'the void ' + B(v) + ' is filled, so ' + who + ' becomes real', 'void');
        add(v + 6, 2.5, '沖空 ' + B(mod(v + 6, 12)), 'the void ' + B(v) + ' is clashed awake', 'void');
      });
    });
    // Travelling Horse from the hour.
    var hp = S.horsePalace(p.hour.branch), hb = S.horseOf(p.hour.branch).branch, horseHere = palaces.indexOf(hp) >= 0;
    add(hb, horseHere ? 2 : 0.75, '馬 ' + B(hb), 'the Travelling Horse (' + B(hb) + ') moves' + (horseHere ? ' through the matter\'s own palace' : ''), 'horse');
    add(hb + 6, horseHere ? 1.5 : 0.5, '沖馬 ' + B(mod(hb + 6, 12)), 'the Horse is clashed into motion', 'horse');
    // Graves: the matter's stem or the useful stem shut in.
    var graved = (r.graves || []).filter(function (g) { return palaces.indexOf(g.num) >= 0; });
    graved.forEach(function (g) {
      var gb = GRAVE[C.STEMS.indexOf(g.stem)];
      add(gb + 6, 2.5, '沖墓 ' + B(mod(gb + 6, 12)), g.stem + ' is let out of its grave (' + B(gb) + ' clashed)', 'grave');
    });
    // The palace's own branches and their unions.
    palaces.forEach(function (n, i) {
      PAL_BRANCHES[n].forEach(function (b) {
        if (usefulVoid.indexOf(b) >= 0 && i === 0) return;
        add(b, i === 0 ? 1.5 : 1, '應 ' + B(b), 'the branch of the palace holding ' + (i === 0 && main ? main.name : 'the matter') + ' (' + P[n].dir + ') comes round', 'palace');
        add(UNION[b], i === 0 ? 0.75 : 0.5, '合 ' + B(UNION[b]), B(UNION[b]) + ' combines with that palace\'s ' + B(b), 'palace');
      });
    });
    var mStem = stemOf(p.hour);

    // Speed.
    var fast = ch.meta && ch.meta.fanYin || horseHere, slow = (ch.meta && ch.meta.fuYin) || usefulVoid.length || graved.length;
    var speed = fast && !slow ? 'fast' : slow && !fast ? 'slow' : 'medium';
    var horizon = speed === 'fast' ? 30 : speed === 'slow' ? 365 : 90;
    if (fast) why.push(ch.meta && ch.meta.fanYin ? 'The stars stand opposite their homes (反吟): things move and reverse quickly.' : 'The Travelling Horse sits in the matter\'s palace: it moves quickly.');
    if (ch.meta && ch.meta.fuYin) why.push('Every star is at home (伏吟): things are slow and stuck, so count in months.');
    if (usefulVoid.length) why.push((main ? main.name.charAt(0).toUpperCase() + main.name.slice(1) : 'The matter') + ' is void (' + usefulVoid.map(B).join('') + '): nothing solid until the void is filled or clashed.');
    if (graved.length) why.push(graved.map(function (g) { return g.stem; }).join(', ') + ' in the grave: it waits until the grave is clashed open.');
    if (!why.length) why.push('No sign of special speed, so count in weeks.');

    // Score every day in the window; month branches add a little, so slow matters cluster on the right months.
    var f = opts.from || { y: r.when.y, m: r.when.m, d: r.when.d }, t0 = Date.UTC(f.y, f.m - 1, f.d), days = [];
    for (var k = 1; k <= horizon; k++) {
      var dt = new Date(t0 + k * 86400000), y = dt.getUTCFullYear(), m = dt.getUTCMonth() + 1, d = dt.getUTCDate();
      var q = C.fourPillars(y, m, d, 12, 0), sc = 0, hits = [];
      keys.forEach(function (x) {
        if (q.day.branch === x.br) { sc += x.w; hits.push(x); }
        if (speed !== 'fast' && q.month.branch === x.br) sc += x.w * (speed === 'slow' ? 0.6 : 0.3);
      });
      if (stemOf(q.day) === mStem) { sc += 0.75; hits.push({ tag: '干 ' + mStem, text: 'a ' + mStem + ' day, the matter\'s own stem', kind: 'stem' }); }
      if (!hits.length) continue;
      days.push({ date: y + '-' + ('0' + m).slice(-2) + '-' + ('0' + d).slice(-2), label: DAYW[dt.getUTCDay()] + ' ' + d + ' ' + MON[m - 1] + ' ' + y,
        dayPillar: q.day.cn, monthPillar: q.month.cn, score: Math.round(sc * 10) / 10, hits: hits, k: k });
    }
    // The strongest days, at least five days apart, then in date order.
    var picked = [];
    days.slice().sort(function (a, b) { return b.score - a.score || a.k - b.k; }).forEach(function (x) {
      if (picked.length < 3 && picked.every(function (y) { return Math.abs(y.k - x.k) >= 5; })) picked.push(x);
    });
    picked.sort(function (a, b) { return a.k - b.k; });
    var top = picked.length ? Math.max.apply(null, picked.map(function (x) { return x.score; })) : 0;
    var earliest = days.filter(function (x) { return x.score >= top * 0.6; })[0] || null;
    if (earliest && picked.length && earliest.k >= picked[0].k) earliest = null;          // nothing earlier worth naming
    // The period the strongest days fall in: from the first to the last of them when they share a month pillar.
    var period = null;
    if (picked.length) {
      var best = picked.slice().sort(function (a, b) { return b.score - a.score; })[0], same = picked.filter(function (x) { return x.monthPillar === best.monthPillar; });
      period = { monthPillar: best.monthPillar, from: same[0].label.replace(/^\w+ /, ''), to: same[same.length - 1].label.replace(/^\w+ /, ''), days: same.length };
    }
    var reasons = function (x) { var seen = {}; return x.hits.filter(function (h) { if (seen[h.text]) return false; seen[h.text] = 1; return true; }).map(function (h) { return h.text; }); };
    picked.forEach(function (x) { x.reasons = reasons(x); }); if (earliest) earliest.reasons = reasons(earliest);
    return { speed: speed, horizon: horizon, why: why, keys: keys, windows: picked, earliest: earliest, period: period, matterStem: mStem,
      speedText: { fast: 'Fast: within days to a few weeks', medium: 'Weeks: within about three months', slow: 'Slow: months, up to a year' }[speed] };
  }

  global.QPYingQi = { timing: timing, PAL_BRANCHES: PAL_BRANCHES };
})(typeof window !== 'undefined' ? window : globalThis);
