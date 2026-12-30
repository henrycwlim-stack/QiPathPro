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

  var ANIMAL_KEY = ['rat', 'ox', 'tiger', 'rabbit', 'dragon', 'snake', 'horse', 'goat', 'monkey', 'rooster', 'dog', 'pig'];
  var SIX_UNION = [1, 0, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2];
  var NOBLEMAN = { 0: [1, 7], 4: [1, 7], 6: [1, 7], 1: [0, 8], 5: [0, 8], 2: [11, 9], 3: [11, 9], 8: [3, 5], 9: [3, 5], 7: [6, 2] };
  var ELEM_WEAR = ['green and teal', 'red, coral and purple', 'yellow, ochre and beige', 'white, silver and gold', 'black, navy and blue'];
  // Short daily affirmations in the spirit of each element; the widget shows the one for the day's helpful element.
  var AFFIRM = [
    ['I grow a little every day, and today I choose to learn.', 'New ideas find room in me to take root.', 'I reach towards what lifts me, patient and steady.', 'Kindness and growth go hand in hand in all I do.'],
    ['My warmth lights the way for others and for me.', 'I share my enthusiasm, and it comes back multiplied.', 'Today I let myself be seen and celebrated.', 'Joy is my fuel; I spend it generously.'],
    ['I am steady, trusted and calm at the centre.', 'What I build with patience lasts.', 'I keep my promises, and they keep me.', 'I stand on solid ground; good things gather around me.'],
    ['I see clearly and choose with quiet confidence.', 'My word is fine and true, and doors open to it.', 'I let go of what is unfinished and keep what shines.', 'Calm resolve carries me through today.'],
    ['I flow around obstacles and find the open way.', 'Wisdom rises in me when I am still.', 'I listen deeply; the right answer comes.', 'Abundance moves towards me like water to the sea.']
  ];

  /* ---------- Colour theme from the favourable elements ----------
   * Three roles, each taken from a favourable element and chosen along the producing cycle (木→火→土→金→水→木) where the
   * favourable list allows: the background is the most favourable element; the rim is the element that produces it (its
   * "mother") if that is favourable, otherwise the next favourable one; the text is the element the background produces (its
   * "child") if favourable, otherwise the next one left. Colours follow the classical associations — Wood green, Fire red,
   * Earth ochre and gold, Metal white and silver, Water navy and black. Metal gives a light widget, the others dark ones.
   * Text that would fall below a 4.5:1 contrast with the background is darkened or lightened until it passes. */
  var ELEM_PAL = [
    { bg: ['#0E281C', '#1F4A35'], rim: ['#5FB37E', '#A6DDB5'], inkL: '#DDF2E2', inkD: '#1B4D33', light: false },
    { bg: ['#2C0E13', '#561C25'], rim: ['#E0644F', '#F4A38F'], inkL: '#FCE6DE', inkD: '#8A2219', light: false },
    { bg: ['#2A1F0F', '#55401B'], rim: ['#C9973A', '#EAC777'], inkL: '#F7EAC9', inkD: '#5E400E', light: false },
    { bg: ['#F8F5EF', '#E3DDD1'], rim: ['#A8A296', '#DCD5C6'], inkL: '#F1EEE8', inkD: '#30333A', light: true },
    { bg: ['#08121F', '#163150'], rim: ['#3F7CC0', '#8CB8E6'], inkL: '#DCEBFA', inkD: '#0E2B4C', light: false }
  ];
  function hexRgb(h) { return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]; }
  function rgbHex(c) { return '#' + c.map(function (v) { v = Math.max(0, Math.min(255, Math.round(v))); return (v < 16 ? '0' : '') + v.toString(16); }).join('').toUpperCase(); }
  function lum(h) { return hexRgb(h).map(function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); })
    .reduce(function (t, v, i) { return t + v * [0.2126, 0.7152, 0.0722][i]; }, 0); }
  function contrast(a, b) { var x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }
  function mixHex(a, b, t) { var p = hexRgb(a), q = hexRgb(b); return rgbHex(p.map(function (v, i) { return v + (q[i] - v) * t; })); }
  /** Move a colour towards black (on light backgrounds) or white (on dark ones) until it reaches the contrast asked for. */
  function readable(c, bg, need, light) {
    var t = 0, out = c;
    while (contrast(out, bg) < need && t < 1) { t += 0.05; out = mixHex(c, light ? '#000000' : '#FFFFFF', t); }
    return out;
  }
  function colourTheme(fav) {
    fav = (fav && fav.length ? fav : [2]).slice();
    var bgE = fav[0], mother = (bgE + 4) % 5, child = (bgE + 1) % 5;
    var inkE = fav.indexOf(child) >= 0 ? child : null, rimE = fav.indexOf(mother) >= 0 ? mother : null;
    var rest = fav.filter(function (e) { return e !== bgE && e !== inkE && e !== rimE; });
    if (rimE === null) rimE = rest.length ? rest.shift() : bgE;
    if (inkE === null) inkE = rest.length ? rest.shift() : bgE;
    var B = ELEM_PAL[bgE], R = ELEM_PAL[rimE], I = ELEM_PAL[inkE], light = B.light, mid = mixHex(B.bg[0], B.bg[1], 0.5);
    var ink = readable(light ? I.inkD : I.inkL, mid, 4.5, light);
    var accent = readable(light ? R.rim[0] : R.rim[1], mid, 3.2, light);
    return { light: light, bgE: bgE, rimE: rimE, inkE: inkE,
      roles: [C.ELEM[bgE] + ' background', C.ELEM[rimE] + ' rim', C.ELEM[inkE] + ' text'],
      bg1: B.bg[0], bg2: B.bg[1], glow: R.rim[0], rim1: R.rim[0], rim2: R.rim[1],
      ink: ink, ink2: mixHex(ink, mid, 0.3), accent: accent,
      good: readable(light ? '#2F6B40' : '#B9D8BE', mid, 4.5, light), bad: readable(light ? '#9C3A30' : '#E8B4AA', mid, 4.5, light),
      contrast: Math.round(contrast(ink, mid) * 10) / 10 };
  }

  /** The animals that boost this person: the year sign's 六合 and 三合 allies and the Day Master's Nobleman (天乙貴人) signs, best first. */
  function boostAnimals(user) {
    var p = user.pillars, yb = p.year.branch, db = p.day.branch, fav = user.deep.favourable || [], unf = user.deep.unfavourable || [];
    var c = {};
    function add(b, pts, role) { if (b === yb) return; if (!c[b]) c[b] = { b: b, pts: 0, roles: [] }; c[b].pts += pts; if (c[b].roles.indexOf(role) < 0) c[b].roles.push(role); }
    add(SIX_UNION[yb], 3.2, '六合 ally');
    (NOBLEMAN[p.day.stem] || []).forEach(function (b) { add(b, 3.1, '貴人 helper'); });
    [4, 8].forEach(function (k) { add((yb + k) % 12, 2, '三合 ally'); });
    [4, 8].forEach(function (k) { add((db + k) % 12, 1, '三合 day'); });
    Object.keys(c).forEach(function (k) {
      var x = c[k], e = C.BRANCH_ELEM[x.b];
      if (fav.indexOf(e) >= 0) x.pts += 2; if (unf.indexOf(e) >= 0) x.pts -= 3;
      if ((x.b + 6) % 12 === yb || (x.b + 6) % 12 === db) x.pts -= 4;
    });
    return Object.keys(c).map(function (k) { return c[k]; }).filter(function (x) { return x.pts > 1; })
      .sort(function (a, b) { return b.pts - a.pts; }).slice(0, 3).map(function (x) {
        return { b: x.b, key: ANIMAL_KEY[x.b], en: ZODIAC_EN[x.b], cn: C.BRANCHES[x.b], role: x.roles[0], elem: C.BRANCH_ELEM[x.b] };
      });
  }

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

  /* The named special days the Tong Shu prints in red or gold, worded for the widget. 天赦 first, the taboos by severity. */
  var SPECIAL = {
    '天赦': ['Heavenly Pardon day', 'the best day of the season: past faults are forgiven, good for fresh starts and amends', 1],
    '月破': ['Month Breaker day', 'the day clashes the month: nothing important today', -3],
    '歲破': ['Year Breaker day', 'the day clashes the year: nothing important today', -3],
    '楊公忌': ['Yang Gong Disaster day', 'avoid major starts, signings, moves and building work', -2],
    '受死': ['Receive Death day', 'avoid major starts; routine work only', -2],
    '往亡': ['Gone Never Return day', 'avoid travel, moving, taking up a post and weddings', -2],
    '四離': ['Four Separations day', 'eve of a solstice or equinox: avoid starts and gatherings', -2],
    '四絕': ['Four Extinctions day', 'eve of a new season: avoid starts and gatherings', -2],
    '十惡大敗': ['Ten Evils Great Loss day', 'avoid money ventures and new spending', -1],
    '四廢': ['Four Wastes day', 'the season\'s weakest day: little gets done', -1]
  };
  // 十惡大敗 as the Tong Shu applies it: only in certain months, by the year stem (month 1 = 寅). 丁壬 years have none.
  var SHI_E = { 0: { 3: '戊戌', 7: '癸亥', 10: '丙申', 11: '丁亥' }, 1: { 4: '壬申', 9: '乙巳' }, 2: { 3: '辛巳', 9: '庚辰', 10: '甲辰' }, 3: {}, 4: { 6: '己丑' } };
  function specialDays(al, dsx, fp) {
    var out = [], add = function (cn) { if (SPECIAL[cn] && !out.some(function (x) { return x.cn === cn; })) out.push({ cn: cn, en: SPECIAL[cn][0], note: SPECIAL[cn][1], w: SPECIAL[cn][2], good: SPECIAL[cn][2] > 0 }); };
    (al.stars || []).forEach(function (s) { if (/^天赦/.test(s.cn)) add('天赦'); });
    (al.flags || []).forEach(function (f) { add(f.cn); });
    ((dsx && dsx.bad) || []).forEach(function (x) { if (x.key === 'siFei') add('四廢'); });
    var mo = (fp.month.branch + 10) % 12 + 1;
    if (SHI_E[fp.year.stem % 5][mo] === fp.day.cn) add('十惡大敗');
    return out.sort(function (a, b) { return (b.w > 0) - (a.w > 0) || a.w - b.w; });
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
      var fav = user.deep.favourable || [], de = C.STEM_ELEM[fp.day.stem], ae = fav.indexOf(de) >= 0 ? de : fav[0];
      var affirm = AFFIRM[ae === undefined ? 2 : ae][(d + m) % 4];
      var dsx = global.QPDayStars ? global.QPDayStars.forDay(y, m, d) : { good: [], bad: [] };
      var mine = global.QPBazi && global.QPBazi.starsOnBranch ? global.QPBazi.starsOnBranch(user.pillars, fp.day.branch) : [];
      var starLine = mine.filter(function (x) { return x.tone !== 'caution'; }).slice(0, 2).map(function (x) { return 'Your ' + x.en; })
        .concat(dsx.good.filter(function (x) { return !/^天赦/.test(x.cn); }).slice(0, 2).map(function (x) { return x.cn + ' ' + x.en; }))
        .concat(dsx.bad.filter(function (x) { return x.tier === 2; }).map(function (x) { return x.cn.replace(/^三煞 /, '三煞 ') + ' — no building or moving'; }));
      var special = specialDays(al, dsx, fp);
      days.push({ date: iso, wd: WD[dt.getDay()], day: d, mon: m, affirm: affirm, dayElem: de, starLine: starLine.join(' · '),
        special: special, specialLine: special.map(function (x) { return (x.good ? '★ ' : '⚠ ') + x.cn + ' ' + x.en + ' — ' + x.note; }).join('\n'),
        specialTone: special.some(function (x) { return !x.good; }) ? (special.some(function (x) { return x.good; }) ? 'mixed' : 'bad') : special.length ? 'good' : '',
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
      name: user.name,
      colours: colourTheme(user.deep.favourable),
      theme: { elems: (user.deep.favourable || [2]).slice(0, 3), names: (user.deep.favourable || [2]).slice(0, 2).map(function (e) { return C.ELEM[e] + ' ' + C.ELEM_EN[e]; }),
        wear: (user.deep.favourable || [2]).slice(0, 2).map(function (e) { return ELEM_WEAR[e]; }).join('; ') },
      animals: boostAnimals(user),
      purposes: PURPOSES.map(function (p) { return { id: p.id, act: p.act, label: p.label, cn: p.cn }; }), days: days };
  }

  global.QPWidgetData = { build: build, lunar: lunar, boostAnimals: boostAnimals, colourTheme: colourTheme, PURPOSES: PURPOSES };
})(typeof window !== 'undefined' ? window : this);
