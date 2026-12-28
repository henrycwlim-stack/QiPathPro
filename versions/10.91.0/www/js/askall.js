/* QiPath Pro: the Combined Oracle 合參.
 * One question, one moment, read by every school that answers questions, then merged into Who, What, When, Where,
 * Why and How. ES5.
 *   奇門 Qimen Oracle   the situation, the people's seats and the directions (QPOracle)
 *   六壬 Da Liu Ren     how it unfolds (三傳), who is involved (天將 and 六親) and the timing branches (QPDaLiuRen)
 *   太乙 Taiyi          does the moment favour the one who moves (客) or the one who holds (主)? Year and month
 *                       charts as the background, the day (日計) and hour (時計) charts for the moment (QPTaiyi)
 *   八字 BaZi day       today and each candidate day against the asker's own chart (QPSystems.scoreDay)
 *   小六壬 Liu Ren       the quick palm count for the hour (QPLiuRen)
 * Each school gives a vote from −2 to +2. The weighted mean is the verdict, and how many schools agree on its sign
 * is the confidence.
 */
(function (global) {
  'use strict';
  var C = global.QPCore, S = global.QPSystems, A = global.QPAstro;
  var B = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
  var ANIMAL = ['Rat', 'Ox', 'Tiger', 'Rabbit', 'Dragon', 'Snake', 'Horse', 'Goat', 'Monkey', 'Rooster', 'Dog', 'Pig'];
  var BDIR = ['north', 'north-north-east', 'east-north-east', 'east', 'east-south-east', 'south-south-east',
    'south', 'south-south-west', 'west-south-west', 'west', 'west-north-west', 'north-north-west'];
  var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  var HOURS = ['23:00–01:00', '01:00–03:00', '03:00–05:00', '05:00–07:00', '07:00–09:00', '09:00–11:00',
    '11:00–13:00', '13:00–15:00', '15:00–17:00', '17:00–19:00', '19:00–21:00', '21:00–23:00'];

  // Oracle area → Da Liu Ren question type and the Tong Shu activity used to score days.
  var MAP = {
    career: ['career', 'seekpost'], business: ['wealth', 'business'], money: ['wealth', 'finance'], property: ['wealth', 'contract'],
    relationships: ['love', 'propose'], family: ['general', 'meeting'], health: ['health', 'medical'], legal: ['lawsuit', 'petition'],
    contracts: ['study', 'contract'], exams: ['study', 'study'], travel: ['travel', 'travel'], competition: ['lawsuit', 'petition']
  };
  // Who each of the six relations stands for, by question area where it matters.
  var REL_WHO = {
    '父母': 'an elder or mentor, a parent, a landlord or the one who issues documents',
    '兄弟': 'a peer: a colleague at your level, a sibling, a friend or a competitor',
    '子孫': 'someone junior: a subordinate, a client you serve, a student or a child',
    '妻財': 'the one who holds the money: a client who pays, a buyer, an investor (for a man, also his wife or partner)',
    '官鬼': 'someone with authority over you: a boss, an official, an examiner or judge (for a woman, also her husband or partner); or an opponent'
  };
  function relWho(rel, gender) {
    var t = REL_WHO[rel] || '';
    if (gender === 'M') t = t.replace(' (for a woman, also her husband or partner)', '').replace('(for a man, also his wife or partner)', '(also your wife or partner)');
    else if (gender === 'F') t = t.replace(' (for a man, also his wife or partner)', '').replace('(for a woman, also her husband or partner)', '(also your husband or partner)');
    return t;
  }
  var XIAO_T = { career: 'career', business: 'wealth', money: 'wealth', property: 'wealth', relationships: 'love', family: 'general', health: 'health',
    legal: 'dispute', contracts: 'career', exams: 'career', travel: 'travel', competition: 'dispute' };
  var WEIGHT = { qimen: 1, liuren: 1, bazi: 0.6, taiyi: 0.6, xiao: 0.3 };
  var SCHOOL = { qimen: '奇門 Qimen', liuren: '六壬 Da Liu Ren', bazi: '八字 Your chart', taiyi: '太乙 Taiyi', xiao: '小六壬 Liu Ren' };

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function r1(v) { return Math.round(v * 10) / 10; }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function cap(s) { return s ? s.charAt(0).toUpperCase() + s.slice(1) : s; }
  function addDays(w, k) { var d = new Date(w.y, w.m - 1, w.d + k, 12); return { y: d.getFullYear(), m: d.getMonth() + 1, d: d.getDate() }; }
  function dayLabel(g) { var d = new Date(g.y, g.m - 1, g.d); return DOW[d.getDay()] + ' ' + g.d + ' ' + MON[g.m - 1] + ' ' + g.y; }
  function dayPillar(g) { return C.fourPillars(g.y, g.m, g.d, 12, 0).day; }
  function safe(fn) { try { return fn(); } catch (e) { return null; } }

  /** The next date (from today, up to 60 days) whose day branch is b. */
  function nextDayOf(when, b, from) {
    for (var k = from || 0; k < 60; k++) { var g = addDays(when, k); if (dayPillar(g).branch === b) return g; }
    return null;
  }
  /** The first date the void of today's xun is filled: the start of the next ten-day xun. */
  function voidFilled(when) {
    var i = dayPillar(when).i, left = 10 - (i % 10);
    return addDays(when, left);
  }
  /** The next solar month (from the month after this one) whose month branch is b. */
  function nextMonthOf(when, b) {
    var last = null;
    for (var k = 0; k < 400; k += 3) {
      var g = addDays(when, k), mb = C.fourPillars(g.y, g.m, g.d, 12, 0).month.branch;
      if (mb === b && last !== null && last !== b) {
        for (var j = k - 2; j <= k; j++) { var h = addDays(when, j); if (C.fourPillars(h.y, h.m, h.d, 12, 0).month.branch === b) return h; }
        return g;
      }
      last = mb;
    }
    return null;
  }

  function voteOf(key, v, label, detail) { return { key: key, school: SCHOOL[key], weight: WEIGHT[key], vote: r1(clamp(v, -2, 2)), label: label, detail: detail || '' }; }

  /**
   * Read a question with every school.
   *   user   the active profile (gender, chart, favourable elements)
   *   q      the question in the asker's words
   *   area   an Oracle area (career, business, money, …)
   *   when   {y, m, d, hour, min}, the moment of asking
   *   opts   { role: 'move' | 'hold' | 'ask', horizon: days to scan for windows (default 30) }
   */
  function read(user, q, area, when, opts) {
    opts = opts || {};
    var O = global.QPOracle, D = global.QPDaLiuRen, T = global.QPTaiyi, L = global.QPLiuRen;
    area = MAP[area] ? area : 'career';
    var map = MAP[area], role = opts.role || 'move', gender = user && user.gender;
    var votes = [], who = [], what = [], whenL = [], where = [], why = [], how = [], warn = [];
    var tag = function (k, s) { return { school: k, text: s }; };

    /* ---- 奇門 Qimen Oracle ---- */
    var qm = safe(function () { return O.cast(user, area, when); });
    if (qm) {
      votes.push(voteOf('qimen', qm.score / 1.5, qm.verdict, qm.clarity));
      what.push(tag('qimen', qm.what[0]));
      if (qm.what[1]) what.push(tag('qimen', qm.what[1]));
      qm.symbols.forEach(function (s) {
        who.push(tag('qimen', cap(s.meaning) + ' (' + s.name + ') is in the ' + s.dir + (s.value > 0.4 ? ' and is on your side.' : s.value < -0.4 ? ' and works against you for now.' : ' and is neutral.')));
      });
      var helpers = qm.symbols.filter(function (s) { return s.value > 0.4; }).sort(function (a, b) { return b.value - a.value; });
      if (helpers[0]) where.push(tag('qimen', 'Go to, sit facing or approach from the ' + helpers[0].dir + ': ' + helpers[0].meaning + ' is there.'));
      qm.todo.forEach(function (t) { if (/direction now/.test(t)) where.push(tag('qimen', t)); else if (!/^If you can wait/.test(t)) how.push(tag('qimen', 'Right now: ' + t.charAt(0).toLowerCase() + t.slice(1))); });
      why.push(tag('qimen', qm.why.slice(0, 3).join(' ')));
      if (qm.better) whenL.push(tag('qimen', 'Within the next 24 hours the Qimen plate reads best at ' + qm.better.label + ' (' + qm.better.verdict.toLowerCase() + ').'));
      if (qm.disharmony) warn.push(tag('qimen', 'The hour of asking is in disharmony with the day (五不遇時): do not act on this hour itself.'));
      if (qm.note) warn.push(tag('qimen', qm.note));
    }

    /* ---- 六壬 Da Liu Ren ---- */
    var lr = safe(function () { return D.cast(when); }), lrr = lr && safe(function () { return D.read(lr, map[0], { gender: gender }); });
    if (lr && lrr) {
      votes.push(voteOf('liuren', lrr.score / 1.2, lrr.verdict, lr.name.cn));
      var Tm = lr.transmissions;
      what.push(tag('liuren', 'The lesson is ' + lr.name.cn + ' (' + lr.name.en + '): ' + lr.name.sense));
      how.push(tag('liuren', 'How it unfolds: it starts with ' + Tm[0].cn + ' under ' + Tm[0].general.cn + ' (' + Tm[0].general.sense + '), develops through ' + Tm[1].cn + ' under ' + Tm[1].general.cn +
        ' (' + Tm[1].general.sense + '), and ends with ' + Tm[2].cn + ' under ' + Tm[2].general.cn + ' (' + Tm[2].general.sense + ').'));
      // Who: the use god, the helpers and the obstacles, with the zodiac sign the branch points to.
      var use = lrr.use;
      if (use) {
        var useT = Tm.filter(function (x) { return x.rel === use; })[0];
        if (useT) who.push(tag('liuren', 'The key person or thing (' + use + ') shows as ' + relWho(use, gender) + '. It sits on ' + useT.cn + ': look for someone born in a ' + ANIMAL[useT.b] + ' year, or linked to the ' + BDIR[useT.b] + (useT.kong ? '. It is void for now, so they are not yet committed.' : '.')));
      }
      Tm.forEach(function (x, i) {
        var stage = ['at the start', 'in the middle', 'at the end'][i];
        if (x.general.cn === '貴人' || x.general.cn === '青龍' || x.general.cn === '六合' || x.general.cn === '天后' || x.general.cn === '太陰') {
          who.push(tag('liuren', 'Helper ' + stage + ': ' + x.general.cn + ' ' + x.general.en + ' (' + x.general.sense + '), ' + relWho(x.rel, gender).split(':')[0] + '. Sign: ' + ANIMAL[x.b] + ' (' + x.cn + ').'));
        } else if (!x.general.good) {
          who.push(tag('liuren', 'Watch ' + stage + ': ' + x.general.cn + ' ' + x.general.en + ' (' + x.general.sense + '), ' + relWho(x.rel, gender).split(':')[0] + '. Sign: ' + ANIMAL[x.b] + ' (' + x.cn + ').'));
        }
      });
      var useB = use && Tm.filter(function (x) { return x.rel === use && !x.kong; })[0];
      if (useB) where.push(tag('liuren', 'What you seek lies to the ' + BDIR[useB.b] + ' (' + useB.cn + ').'));
      if (lr.horse && Tm.some(function (x) { return x.cn === lr.horse; })) where.push(tag('liuren', 'The Travelling Horse (' + lr.horse + ') moves: the answer may come from away, or need a trip.'));
      lrr.lines.slice(1).forEach(function (l) { if (!/^It (begins|ends) under/.test(l)) why.push(tag('liuren', l)); });
      // When: the outcome branch as a day and a month; a void outcome waits for the void to fill.
      var out = Tm[2], from = 0;
      if (out.kong) { var vf = voidFilled(when); from = Math.round((new Date(vf.y, vf.m - 1, vf.d) - new Date(when.y, when.m - 1, when.d)) / 864e5); }
      var od = nextDayOf(when, out.b, from), om = nextMonthOf(when, out.b);
      if (od) whenL.push(tag('liuren', 'Outcome day: ' + dayLabel(od) + ' (the next ' + out.cn + ' day' + (out.kong ? ', after the void is filled' : '') + ').' +
        (om ? ' If it runs longer, the ' + out.cn + ' month from ' + dayLabel(om) + '.' : '')));
      if (useB && useB !== out) { var ud = nextDayOf(when, useB.b, 0); if (ud) whenL.push(tag('liuren', 'The key person or thing (' + use + ') is most active ' + (ud.y === when.y && ud.m === when.m && ud.d === when.d ? 'today, ' : 'on ') + dayLabel(ud) + ' (' + useB.cn + ' day).')); }
    }

    /* ---- 太乙 Taiyi: year and month as the backdrop, the day and hour charts for the moment ---- */
    var side = role === 'move' ? 'guest' : role === 'hold' ? 'host' : null;
    var ty = safe(function () { return T.forDate(when.y, when.m, when.d); });
    var tyDay = T.day ? safe(function () { return T.day(when.y, when.m, when.d); }) : null;
    var tyHour = T.hour ? safe(function () { return T.hour(when.y, when.m, when.d, when.hour, when.min); }) : null;
    if (ty) {
      var LEAN_W = { year: 0.4, month: 0.6, day: 1, hour: 1.4 }, tv = 0, tline = [];
      [['lunar year', 'year', ty.year], ['lunar month', 'month', ty.month], ['day chart (日計)', 'day', tyDay], ['hour chart (時計, ' + (tyHour ? tyHour.dun : '') + ')', 'hour', tyHour]].forEach(function (x) {
        var ln = x[2] && x[2].reading && x[2].reading.lean;
        if (!ln) return;
        tline.push('the ' + x[0] + ' favours ' + (ln === 'even' ? 'neither side' : ln === 'guest' ? 'the one who moves first (客)' : 'the one who holds and waits (主)'));
        if (side && ln !== 'even') tv += (ln === side ? 1 : -1) * LEAN_W[x[1]];
      });
      if (tline.length) {
        var tvote = side ? tv / 1.2 : 0;
        votes.push(voteOf('taiyi', tvote, side ? (tvote > 0.3 ? 'Backs your stance' : tvote < -0.3 ? 'Against your stance' : 'Neutral') : 'Background only', tline.join('; ')));
        why.push(tag('taiyi', cap(tline.join('; ')) + '.' + (side ? ' You are ' + (side === 'guest' ? 'making the move' : 'holding your ground') + ', so on balance this ' + (tvote > 0.3 ? 'works with you.' : tvote < -0.3 ? 'works against you.' : 'is neutral.') : '')));
        if (tyHour && tyHour.reading.grave) warn.push(tag('taiyi', 'In the hour chart 太乙 itself is ' + tyHour.forms.filter(function (f) { return f.key === 'yan' || f.key === 'ji' || f.key === 'qiu'; }).map(function (f) { return f.cn; }).join(' and ') + ': whoever holds authority right now is under pressure.'));
        if (side === 'guest' && tvote < -0.3) how.push(tag('taiyi', 'Taiyi favours the defender now: prepare fully and let the other side show their hand before you push, or move in a window where the hour chart favours the guest.'));
        if (side === 'host' && tvote < -0.3) how.push(tag('taiyi', 'Taiyi favours whoever moves first now: do not simply wait it out, take the initiative.'));
      }
    }

    /* ---- 八字 BaZi: today and the best days ahead for this person ---- */
    var act = map[1], today = safe(function () { return S.scoreDay(when.y, when.m, when.d, act, user); });
    if (today) {
      votes.push(voteOf('bazi', (today.score - 50) / 20, today.score >= 65 ? 'Good day for you' : today.score >= 45 ? 'Ordinary day' : 'Weak day for you', 'Day score ' + today.score + '/100'));
      why.push(tag('bazi', 'Today scores ' + today.score + '/100 for this kind of matter for you' + (today.reasons.length ? ': ' + today.reasons.slice(0, 3).join('; ') : '') + '.'));
    }

    /* ---- 小六壬 the palm ---- */
    var xl = safe(function () { return L.cast(when); });
    if (xl) {
      var XI = xl.info || {}, xt = XIAO_T[area] || 'general', xr = xl.reading ? xl.reading(xt) : XI.gist;
      var xv = { 'Very good': 1.5, 'Good': 1, 'Slow': -0.5, 'Difficult': -1.5 }[XI.luck];
      if (xv === undefined) xv = XI.tone === 'good' ? 1 : XI.tone === 'bad' ? -1.5 : -0.5;
      votes.push(voteOf('xiao', xv, xl.cn + ' ' + xl.en, xr));
      what.push(tag('xiao', xl.cn + ' ' + xl.en + ': ' + xr));
      if (XI.dir && XI.tone !== 'bad') where.push(tag('xiao', 'The palm points ' + XI.dir.toLowerCase() + ' (' + xl.cn + ').'));
    }

    /* ---- Windows: the next days scored for this person, then the best two-hour slot on the plate ---- */
    var horizon = opts.horizon || 30, outB = lr ? lr.transmissions[2].b : -1, useBr = lr && lrr && lrr.use ? lr.transmissions.filter(function (x) { return x.rel === lrr.use && !x.kong; }).map(function (x) { return x.b; }) : [];
    var days = [];
    for (var k = 0; k < horizon; k++) {
      var g = addDays(when, k), sd = safe(function () { return S.scoreDay(g.y, g.m, g.d, act, user); });
      if (!sd) continue;
      var pb = sd.pillar.branch, bonus = (pb === outB ? 6 : 0) + (useBr.indexOf(pb) >= 0 ? 6 : 0);
      days.push({ g: g, sd: sd, rank: sd.score + bonus, lrHit: bonus > 0 });
    }
    days.sort(function (a, b) { return b.rank - a.rank; });
    var windows = [];
    days.slice(0, 6).forEach(function (x) {
      var best = null;
      for (var h = 7; h <= 21; h += 2) {
        var w = { y: x.g.y, m: x.g.m, d: x.g.d, hour: h, min: 0 };
        if (x.g.y === when.y && x.g.m === when.m && x.g.d === when.d && h < when.hour) continue;
        var o = safe(function () { return O.cast(user, area, w); });
        if (!o || o.disharmony) continue;
        var th = T.hour ? safe(function () { return T.hour(w.y, w.m, w.d, h, 0); }) : null, tl = th && th.reading.lean;
        var tb = side && tl && tl !== 'even' ? (tl === side ? 0.75 : -0.75) : 0;
        if (!best || o.score + tb > best.o.score + best.tb) best = { o: o, h: h, tb: tb, tl: tl };
      }
      if (!best) return;
      var hb = Math.floor(((best.h + 1) % 24) / 2), pa = best.o.chart.palacesByNumber[best.o.seat];
      var helper = best.o.symbols.filter(function (s) { return s.value > 0.4; }).sort(function (a, b) { return b.value - a.value; })[0];
      windows.push({
        date: x.g, label: dayLabel(x.g), pillar: x.sd.pillar.cn, dayScore: x.sd.score, hour: HOURS[hb], hourBranch: B[hb], qimen: best.o.verdict, qimenScore: best.o.score,
        dir: helper ? helper.dir : (pa && pa.dir) || '', lrHit: x.lrHit, taiyi: best.tl ? (best.tb > 0 ? 'with you' : best.tb < 0 ? 'with the other side' : best.tl === 'even' ? 'even' : 'background') : '', officer: x.sd.officer && (x.sd.officer.cn || x.sd.officer.name || ''),
        total: r1(x.sd.score / 10 + best.o.score * 2 + (x.lrHit ? 2 : 0) + best.tb * 2)
      });
    });
    windows.sort(function (a, b) { return b.total - a.total; });
    windows = windows.slice(0, 3);
    windows.forEach(function (w, i) {
      whenL.unshift(tag('all', (i === 0 ? 'Best window: ' : 'Also good: ') + w.label + ', ' + w.hour + ' (' + w.hourBranch + ' hour), facing or going ' + w.dir + '. Your day ' + w.dayScore + '/100, Qimen ' + w.qimen.toLowerCase() + (w.lrHit ? ', a Da Liu Ren timing day' : '') + (w.taiyi ? ', Taiyi hour chart ' + w.taiyi : '') + '.'));
    });
    // Keep the best window first, then the school-specific timing lines.
    var wl = whenL.filter(function (x) { return x.school === 'all'; }).reverse(), rest = whenL.filter(function (x) { return x.school !== 'all'; });
    whenL = wl.concat(rest);
    if (windows[0]) how.unshift(tag('all', 'Make your main move in the best window (' + windows[0].label + ', ' + windows[0].hour + ') and face or set out ' + windows[0].dir + '.'));

    /* ---- The combined verdict ---- */
    var wsum = 0, vsum = 0, pos = 0, neg = 0;
    votes.forEach(function (v) { wsum += v.weight; vsum += v.weight * v.vote; if (v.vote >= 0.4) pos++; else if (v.vote <= -0.4) neg++; });
    var score = wsum ? vsum / wsum : 0;
    var verdict = score >= 1 ? 'Favourable' : score >= 0.35 ? 'Leaning favourable' : score > -0.35 ? 'Mixed' : score > -1 ? 'Leaning against' : 'Unfavourable';
    var agree = score >= 0 ? pos : neg, conf = votes.length ? agree / votes.length : 0;
    var confidence = conf >= 0.8 ? 'High' : conf >= 0.6 ? 'Good' : conf >= 0.4 ? 'Moderate' : 'Low';
    var core = (qm && lrr) ? ((qm.score > 0.75) === (lrr.score >= 0.5) ? 'Qimen and Da Liu Ren agree.' : 'Qimen and Da Liu Ren disagree, so treat the answer as conditional and lean on the timing.') : '';

    var answer = verdict === 'Favourable' ? 'Yes, the schools point the same way: this can go your way.' :
      verdict === 'Leaning favourable' ? 'Likely, if you play it well and pick your moment.' :
      verdict === 'Mixed' ? 'Not settled yet: the outcome depends on what you do and when.' :
      verdict === 'Leaning against' ? 'Unlikely as things stand: change the approach or the timing.' : 'Not now: the signs are against it. Protect what you have and wait for a better window.';

    return {
      q: q, area: area, when: when, role: role, verdict: verdict, score: r1(score), confidence: confidence, agree: agree, of: votes.length, core: core, answer: answer,
      votes: votes, who: who, what: what, when5: whenL, where: where, why: why, how: how, warn: warn, windows: windows,
      qimen: qm, liuren: lr, liurenRead: lrr, taiyi: ty, taiyiDay: tyDay, taiyiHour: tyHour, today: today, xiao: xl, act: act, lrTopic: map[0]
    };
  }

  global.QPAskAll = { read: read, MAP: MAP, SCHOOL: SCHOOL, WEIGHT: WEIGHT, REL_WHO: REL_WHO, ANIMAL: ANIMAL, BDIR: BDIR };
})(typeof window !== 'undefined' ? window : this);
