/*
 * QiPath — 大六壬 Da Liu Ren, the third of the Three Oracles (三式).
 *
 * The chart for a moment:
 *  - 月將 (monthly general): the branch of the sun's sign, changing at each 中氣 — 雨水 亥, 春分 戌, 穀雨 酉, 小滿 申, 夏至 未,
 *    大暑 午, 處暑 巳, 秋分 辰, 霜降 卯, 小雪 寅, 冬至 丑, 大寒 子.
 *  - 天地盤: the heaven plate turns so that the monthly general sits over the hour branch of the earth plate (月將加時).
 *  - 四課 (Four Lessons): the day stem's lodging branch (寄宮: 甲寅 乙辰 丙戊巳 丁己未 庚申 辛戌 壬亥 癸丑) and the day branch,
 *    each with the heaven branch above it, and the heaven branch above that.
 *  - 三傳 (Three Transmissions) by the nine methods (九宗門), in order: 賊剋 (重審 / 元首), 比用 (知一), 涉害 (見機 察微 綴瑕),
 *    遙剋 (蒿矢 / 彈射), 昴星, 別責, 八專, with 伏吟 and 返吟 handled first. Normally the middle is the heaven branch above
 *    the initial and the final the one above the middle.
 *  - 十二天將 (Twelve Generals) from the day stem's Nobleman (晝 for 卯–申 hours, 夜 for 酉–寅), placed on the heaven plate,
 *    running forward when the Nobleman sits over 亥子丑寅卯辰 and backward over 巳午未申酉戌.
 *  - 旬空, 遁干 (the hidden stem of each branch in the day's decade) and 六親 (each branch's relation to the day stem).
 * Readings for each question are QiPath's own plain-English renderings of the classical meanings.
 *
 * QPDaLiuRen.cast({ y, m, d, hour, min }, opts) -> chart; QPDaLiuRen.read(chart, topic, { gender }) -> reading
 */
(function (global) {
  'use strict';
  var C = global.QPCore, A = global.QPAstro;
  var B = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
  var S = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'];
  function mod(a, n) { return ((a % n) + n) % n; }
  var BE = [4, 2, 0, 0, 2, 1, 1, 2, 3, 3, 2, 4];          // branch elements: 0 Wood 1 Fire 2 Earth 3 Metal 4 Water
  var SE = [0, 0, 1, 1, 2, 2, 3, 3, 4, 4];
  var LODGE = [2, 4, 5, 7, 5, 7, 8, 10, 11, 1];            // 寄宮 of each stem
  var GENERAL_NAMES = ['神后', '大吉', '功曹', '太衝', '天罡', '太乙', '勝光', '小吉', '傳送', '從魁', '河魁', '登明'];
  var JIANG = [
    { cn: '貴人', en: 'Nobleman', good: true, sense: 'help from someone senior, backing, a proper channel' },
    { cn: '螣蛇', en: 'Flying Serpent', good: false, sense: 'worry, strange turns, false alarms, anxiety' },
    { cn: '朱雀', en: 'Vermilion Bird', good: false, sense: 'news, documents and talk — and quarrels or gossip' },
    { cn: '六合', en: 'Six Harmony', good: true, sense: 'agreement, partnership, introductions, marriage' },
    { cn: '勾陳', en: 'Hook', good: false, sense: 'delay, entanglement, disputes, land and property' },
    { cn: '青龍', en: 'Green Dragon', good: true, sense: 'money, celebration, promotion, good fortune' },
    { cn: '天空', en: 'Void', good: false, sense: 'empty promises, deceit, things that come to nothing' },
    { cn: '白虎', en: 'White Tiger', good: false, sense: 'force, urgency, illness, accidents, loss' },
    { cn: '太常', en: 'Grand Constant', good: true, sense: 'food, gifts, ceremonies, steady rewards' },
    { cn: '玄武', en: 'Black Warrior', good: false, sense: 'hidden matters, theft, loss, deception' },
    { cn: '太陰', en: 'Great Yin', good: true, sense: 'quiet help, secrets kept, a woman\'s help' },
    { cn: '天后', en: 'Heavenly Empress', good: true, sense: 'kindness, favour, women, gentle support' }
  ];
  // Nobleman branches for 晝 (day) and 夜 (night) by day stem — the common 六壬 table (甲戊庚 丑未, 乙己 子申, 丙丁 亥酉,
  // 壬癸 巳卯, 辛 午寅).
  var NOBLE = { 0: [1, 7], 4: [1, 7], 6: [1, 7], 1: [0, 8], 5: [0, 8], 2: [11, 9], 3: [11, 9], 8: [5, 3], 9: [5, 3], 7: [6, 2] };
  var XING = [3, 10, 5, 0, 4, 8, 6, 1, 2, 9, 7, 11];       // 刑 of each branch (辰午酉亥 punish themselves)
  var HORSE = function (b) { return [2, 11, 8, 5][b % 4]; }; // 驛馬 of a branch's triad
  var REL = ['兄弟', '子孫', '妻財', '官鬼', '父母'];
  var REL_EN = { '兄弟': 'Siblings (peers, rivals)', '子孫': 'Offspring (relief, output, children)', '妻財': 'Wealth (money, spouse for a man)',
    '官鬼': 'Officer-Ghost (career, authority, illness, pressure)', '父母': 'Parents (documents, elders, home, study)' };
  function rel(dayStem, branch) { return REL[mod(BE[branch] - SE[dayStem], 5)]; }
  // 剋: a controls b?
  function ctrl(ea, eb) { return mod(eb - ea, 5) === 2; }
  function yang(b) { return b % 2 === 0; }

  /** The monthly general (月將) for a moment: 雨水 亥 … 大寒 子, changing at each 中氣. */
  function moonGeneral(y, m, d, h, mi) {
    var jd = A.localToJD(y, m, d, h, mi || 0), best = null;
    [y - 1, y].forEach(function (yy) {
      A.termsForYear(yy).forEach(function (t, k) {
        if (k % 2 === 1 && t.jd <= jd && (!best || t.jd > best.jd)) best = { jd: t.jd, k: k, name: t.name };
      });
    });
    var g = mod(11 - (best.k - 1) / 2, 12);
    return { branch: g, name: GENERAL_NAMES[g], since: best.name };
  }

  function cast(t, opts) {
    opts = opts || {};
    var h = t.hour === undefined ? 12 : t.hour, mi = t.min || 0;
    var fp = C.fourPillars(t.y, t.m, t.d, h, mi);
    var ds = opts.dayStem !== undefined ? opts.dayStem : fp.day.stem, db = opts.dayBranch !== undefined ? opts.dayBranch : fp.day.branch, hb = opts.hourBranch !== undefined ? opts.hourBranch : Math.floor(((h + 1) % 24) / 2);
    var mg = opts.general !== undefined ? { branch: opts.general, name: GENERAL_NAMES[opts.general], since: '' } : moonGeneral(t.y, t.m, t.d, h, mi);
    // heaven[e] = the heaven branch above earth branch e; earthOf[x] = the earth branch under heaven branch x.
    var heaven = [], earthOf = [];
    for (var e = 0; e < 12; e++) { heaven[e] = mod(e - hb + mg.branch, 12); earthOf[heaven[e]] = e; }
    var up = function (e) { return heaven[e]; };
    var lodge = LODGE[ds];
    var L = [
      { n: 1, lowerStem: ds, lower: lodge, upper: up(lodge) },
      null, { n: 3, lower: db, upper: up(db) }, null];
    L[1] = { n: 2, lower: L[0].upper, upper: up(L[0].upper) };
    L[3] = { n: 4, lower: L[2].upper, upper: up(L[2].upper) };
    L.forEach(function (x) {
      var le = x.lowerStem !== undefined ? SE[x.lowerStem] : BE[x.lower], ue = BE[x.upper];
      x.zei = ctrl(le, ue);        // 下賊上
      x.ke = ctrl(ue, le);         // 上剋下
      x.pos = x.lower;             // where the upper sits on the earth plate
    });
    var distinct = [], seenKey = {};
    // A lesson on the stem is the same lesson as one on the stem's lodging branch (戊 lodges in 巳: 午 over 戊 = 午 over 巳).
    // Keep the control relation from either copy (the stem's element on lesson 1, the branch's on the other).
    L.forEach(function (x) {
      var k = x.upper + '/' + x.lower;
      if (!seenKey[k]) { seenKey[k] = x; distinct.push(x); }
      else { seenKey[k].zei = seenKey[k].zei || x.zei; seenKey[k].ke = seenKey[k].ke || x.ke; }
    });
    var fuyin = mg.branch === hb, fanyin = mod(mg.branch - hb, 12) === 6, dayYang = ds % 2 === 0;
    var method = '', sub = '', init = null, mid = null, fin = null, note = '';

    function uniqByUpper(list) { var s = {}, o = []; list.forEach(function (x) { if (!s[x.upper]) { s[x.upper] = 1; o.push(x); } }); return o; }
    function normalChain(i) { return [i, up(i), up(up(i))]; }
    // 涉害 depth: walk the earth plate from where the upper sits to its own home, counting the branches and lodged stems there
    // that stand in the same relation to it as the lesson's lower (what it is controlled by, or what it controls).
    function depth(x) {
      var u = x.upper, isZei = x.zei, cnt = 0, p = x.pos;
      for (var step = 0; step < 12; step++) {
        var items = [BE[p]];
        for (var s = 0; s < 10; s++) if (LODGE[s] === p) items.push(SE[s]);
        items.forEach(function (el) { if (isZei ? ctrl(el, BE[u]) : ctrl(BE[u], el)) cnt++; });
        if (p === u) break;
        p = mod(p + 1, 12);
      }
      return cnt;
    }
    // From several candidates: 比用 (same polarity as the day stem), then 涉害 (deepest), then 孟 / 仲 ground, then 綴瑕.
    function choose(cands, kind) {
      cands = uniqByUpper(cands);
      if (cands.length === 1) return { x: cands[0], method: kind, sub: '' };
      var bi = cands.filter(function (c) { return yang(c.upper) === dayYang; });
      if (bi.length === 1) return { x: bi[0], method: '比用', sub: '知一' };
      var pool = bi.length ? bi : cands;
      var dd = pool.map(depth), mx = Math.max.apply(null, dd), deep = pool.filter(function (c, i) { return dd[i] === mx; });
      if (deep.length === 1) return { x: deep[0], method: '涉害', sub: '涉害' };
      var meng = deep.filter(function (c) { return [2, 5, 8, 11].indexOf(c.pos) >= 0; });
      if (meng.length === 1) return { x: meng[0], method: '涉害', sub: '見機' };
      var zhong = deep.filter(function (c) { return [0, 3, 6, 9].indexOf(c.pos) >= 0; });
      if (!meng.length && zhong.length === 1) return { x: zhong[0], method: '涉害', sub: '察微' };
      return { x: dayYang ? L[0] : L[2], method: '涉害', sub: '綴瑕', ignore: true };
    }
    function byKe() {
      var zei = distinct.filter(function (x) { return x.zei; }), ke = distinct.filter(function (x) { return x.ke; });
      if (zei.length) { var r = choose(zei, '賊剋'); if (r.method === '賊剋') r.sub = '重審'; return r; }
      if (ke.length) { var r2 = choose(ke, '賊剋'); if (r2.method === '賊剋') r2.sub = '元首'; return r2; }
      return null;
    }

    if (fuyin) {
      method = '伏吟';
      var kk = byKe();
      if (kk && !kk.ignore) { init = kk.x.upper; sub = '有剋'; }
      else { init = dayYang ? L[0].upper : L[2].upper; sub = dayYang ? '自任' : '自信'; }
      var x1 = XING[init];
      // 杜傳: a self-punishing initial passes to whichever of 干上 and 支上 it is not.
      if (x1 === init) { mid = init === L[0].upper ? L[2].upper : L[0].upper; sub += ' 杜傳'; } else mid = x1;
      var x2 = XING[mid];
      fin = (x2 === mid || x2 === init) ? mod(mid + 6, 12) : x2;
    } else if (fanyin) {
      method = '返吟';
      var kf = byKe();
      if (kf) { init = kf.x.upper; sub = kf.sub || ''; var ch = normalChain(init); mid = ch[1]; fin = ch[2]; }
      else { init = HORSE(db); mid = L[2].upper; fin = L[0].upper; sub = '無依'; }
    } else {
      var k = byKe();
      if (k) {
        init = k.x.upper; method = k.method; sub = k.sub;
        var c1 = normalChain(init); mid = c1[1]; fin = c1[2];
      } else {
        // 遙剋: uppers of lessons 2–4 that control the day stem (蒿矢), else those the day stem controls (彈射).
        var rest = distinct.filter(function (x) { return x.n !== 1; });
        var shen = rest.filter(function (x) { return ctrl(BE[x.upper], SE[ds]); }), ri = rest.filter(function (x) { return ctrl(SE[ds], BE[x.upper]); });
        var yk = shen.length ? shen : ri;
        if (yk.length) {
          var cy = choose(yk, '遙剋');
          init = cy.x.upper; method = '遙剋'; sub = shen.length ? '蒿矢' : '彈射';
          var c2 = normalChain(init); mid = c2[1]; fin = c2[2];
        } else if (distinct.length === 4) {
          method = '昴星';
          if (dayYang) { init = up(9); mid = L[2].upper; fin = L[0].upper; sub = '虎視'; }
          else { init = earthOf[9]; mid = L[0].upper; fin = L[2].upper; sub = '冬蛇掩目'; }
        } else if (LODGE[ds] === db) {
          method = '八專';
          init = dayYang ? mod(L[0].upper + 2, 12) : mod(L[3].upper - 2, 12);
          mid = L[0].upper; fin = L[0].upper;
        } else {
          method = '別責';
          if (dayYang) { var heStem = mod(ds + 5, 10); init = up(LODGE[heStem]); }
          else init = mod(db + 4, 12);
          mid = L[0].upper; fin = L[0].upper;
        }
      }
    }
    // Generals.
    var night = [9, 10, 11, 0, 1, 2].indexOf(hb) >= 0, nb = NOBLE[ds][night ? 1 : 0];
    var nPos = earthOf[nb], fwd = [11, 0, 1, 2, 3, 4].indexOf(nPos) >= 0;
    var genOf = function (x) { return mod(fwd ? x - nb : nb - x, 12); };
    var xun = mod(db - ds, 12), kong = [mod(xun + 10, 12), mod(xun + 11, 12)];
    var dun = function (b) { var i = mod(b - xun, 12); return i < 10 ? S[i] : ''; };
    var info = function (b) {
      return { b: b, cn: B[b], general: JIANG[genOf(b)], rel: rel(ds, b), dun: dun(b), kong: kong.indexOf(b) >= 0, earth: earthOf[b] };
    };
    var trans = [init, mid, fin].map(info);
    trans[0].label = '初傳 Beginning'; trans[1].label = '中傳 Development'; trans[2].label = '末傳 Outcome';
    return {
      when: { y: t.y, m: t.m, d: t.d, hour: h, min: mi }, pillars: fp, dayStem: ds, dayBranch: db, hourBranch: hb, night: night,
      general: mg, heaven: heaven, earthOf: earthOf, fuyin: fuyin, fanyin: fanyin,
      lessons: L.map(function (x) {
        return { n: x.n, upper: B[x.upper], lower: x.lowerStem !== undefined ? S[x.lowerStem] : B[x.lower], upperB: x.upper,
          general: JIANG[genOf(x.upper)], rel: x.zei ? '下賊上' : x.ke ? '上剋下' : '' };
      }),
      method: method, sub: sub, name: methodName(method, sub), transmissions: trans,
      plate: B.map(function (b, e) { return { earth: e, heaven: heaven[e], general: JIANG[genOf(heaven[e])] }; }),
      nobleman: { branch: nb, forward: fwd }, kong: kong.map(function (x) { return B[x]; }), horse: B[HORSE(db)]
    };
  }

  var METHOD_INFO = {
    '元首': ['Leader', 'A straightforward chart: the higher party moves first and things follow their proper order. Act openly and directly.'],
    '重審': ['Re-examination', 'Resistance comes from below or from the other side. Things reverse before they settle — review carefully and go step by step.'],
    '知一': ['Know the One', 'Several similar choices or people: pick the one that matches you. Partnership and one trusted ally decide it.'],
    '涉害': ['Wading through Harm', 'A hard, tangled matter with delays. Persistence wins, but expect to work through obstacles.'],
    '見機': ['Seize the Moment', 'A hard matter where acting early and decisively is the way through.'],
    '察微': ['Observe the Subtle', 'A hard matter where details decide it — watch closely before moving.'],
    '綴瑕': ['Mend the Flaw', 'A tangled matter with a weak link: fix the weak point before going on.'],
    '蒿矢': ['Reed Arrow', 'A threat or pressure from afar that has little force; it worries more than it harms.'],
    '彈射': ['Pellet Shot', 'You act at a distance with limited reach; effort is real but results are modest.'],
    '虎視': ['Tiger\'s Gaze', 'Waiting and watching: hold back, there is risk in moving rashly.'],
    '冬蛇掩目': ['Winter Snake Hides Its Eyes', 'Things are hidden and unclear. Do not commit until it comes into the open.'],
    '別責': ['Borrowed Responsibility', 'The matter is incomplete and depends on others; help must be borrowed.'],
    '八專': ['Eight Exclusives', 'Single-minded and one-sided: private matters, lack of distance; keep boundaries clear.'],
    '伏吟': ['Hidden Groan', 'Stillness: things do not move yet. Wait, prepare, and let it ripen.'],
    '返吟': ['Reversal', 'Back-and-forth: plans change, people come and go, what leaves returns.']
  };
  function methodName(method, sub) {
    var key = METHOD_INFO[sub] ? sub : METHOD_INFO[method] ? method : (sub && METHOD_INFO[sub.split(' ')[0]] ? sub.split(' ')[0] : method);
    var mi = METHOD_INFO[key] || ['', ''];
    return { cn: (method === sub || !sub ? method : method + ' · ' + sub), key: key, en: mi[0], sense: mi[1] };
  }

  var TOPICS = [
    { id: 'general', label: 'Overall', use: null },
    { id: 'wealth', label: 'Money and deals', use: '妻財' },
    { id: 'career', label: 'Career, job or promotion', use: '官鬼' },
    { id: 'study', label: 'Exam, documents or a contract', use: '父母' },
    { id: 'love', label: 'Love or marriage', use: 'love' },
    { id: 'health', label: 'Health', use: 'health' },
    { id: 'lawsuit', label: 'A dispute or legal matter', use: '官鬼' },
    { id: 'travel', label: 'A trip or a move', use: 'travel' },
    { id: 'lost', label: 'Something lost', use: '妻財' },
    { id: 'waiting', label: 'News or a person I\'m waiting for', use: 'waiting' }
  ];

  /** A plain-English reading for a question type. */
  function read(ch, topic, opts) {
    opts = opts || {};
    var T = ch.transmissions, pts = 0, lines = [];
    var base = { '元首': 2, '知一': 1, '重審': 0, '涉害': -1, '見機': -0.5, '察微': -0.5, '綴瑕': -1, '蒿矢': -0.5, '彈射': -0.5, '虎視': -1,
      '冬蛇掩目': -1, '別責': -0.5, '八專': 0, '伏吟': -0.5, '返吟': -0.5 }[ch.name.key] || 0;
    pts += base;
    lines.push(ch.name.cn + ' (' + ch.name.en + '): ' + ch.name.sense);
    var useRel = null, t = TOPICS.filter(function (x) { return x.id === topic; })[0] || TOPICS[0];
    if (t.use === 'love') useRel = opts.gender === 'F' ? '官鬼' : '妻財';
    else if (t.use === 'health') useRel = '官鬼';
    else if (t.use && t.use.length === 2) useRel = t.use;
    if (useRel) {
      var hit = T.filter(function (x) { return x.rel === useRel; });
      if (topic === 'health') {
        var cure = T.some(function (x) { return x.rel === '子孫'; });
        if (hit.length && !hit.every(function (x) { return x.kong; })) { pts -= 1; lines.push('The illness sign (官鬼) is active in the transmissions: take it seriously and get it checked.'); }
        if (cure) { pts += 1; lines.push('The relief sign (子孫) appears: treatment and rest help.'); }
      } else if (hit.length) {
        var live = hit.filter(function (x) { return !x.kong; });
        if (live.length) { pts += 1.5; lines.push('What you ask about (' + useRel + ', ' + REL_EN[useRel] + ') appears in the transmissions at ' + live.map(function (x) { return x.label.split(' ')[0]; }).join(' and ') + ': it is really in play.'); }
        else { pts -= 1; lines.push('What you ask about (' + useRel + ') appears but falls in the void (空亡): promising on paper, empty in fact — for now.'); }
      } else { pts -= 0.5; lines.push('What you ask about (' + useRel + ') does not appear in the transmissions: it is not yet within reach.'); }
    }
    if (topic === 'travel') {
      if (T.some(function (x) { return x.cn === ch.horse; })) { pts += 1; lines.push('The Travelling Horse (' + ch.horse + ') moves in the transmissions: the trip or move goes ahead.'); }
    }
    if (topic === 'lost' && T.some(function (x) { return x.general.cn === '玄武'; })) { pts -= 1; lines.push('玄武 (theft, hiding) sits on a transmission: it may have been taken.'); }
    // Generals on the beginning and outcome.
    [0, 2].forEach(function (i) {
      var g = T[i].general;
      pts += g.good ? 0.7 : -0.7;
      lines.push((i === 0 ? 'It begins' : 'It ends') + ' under ' + g.cn + ' ' + g.en + ': ' + g.sense + '.');
    });
    // The outcome against the asker (the day stem).
    var fe = BE[T[2].b], de = SE[ch.dayStem];
    if (mod(de - fe, 5) === 1) { pts += 1; lines.push('The outcome (' + T[2].cn + ') supports you (it produces your Day stem).'); }
    else if (ctrl(fe, de)) { pts -= 1; lines.push('The outcome (' + T[2].cn + ') presses on you (it controls your Day stem): expect pressure at the end.'); }
    else if (ctrl(de, fe)) { pts += 0.5; lines.push('You control the outcome (' + T[2].cn + '): with effort, it is yours to take.'); }
    if (T[2].kong) { pts -= 0.7; lines.push('The outcome falls in the void (空亡): the end may not come as promised — or comes after the void is filled.'); }
    if (T[0].kong) lines.push('The beginning falls in the void: what started it is weaker than it looks.');
    var verdict = pts >= 2 ? 'Favourable' : pts >= 0.5 ? 'Leaning favourable' : pts > -1 ? 'Mixed' : 'Difficult';
    var timing = 'Watch the ' + T[2].cn + ' day or month for the outcome' + (T[2].kong ? ', once its void is filled' : '') + '.';
    return { verdict: verdict, score: Math.round(pts * 10) / 10, lines: lines, timing: timing, use: useRel };
  }

  global.QPDaLiuRen = { cast: cast, read: read, moonGeneral: moonGeneral, TOPICS: TOPICS, JIANG: JIANG, B: B, S: S, GENERAL_NAMES: GENERAL_NAMES, REL_EN: REL_EN };
})(typeof window !== 'undefined' ? window : this);
