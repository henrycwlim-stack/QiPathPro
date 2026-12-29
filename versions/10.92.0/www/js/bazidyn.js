/* QiPath Pro: the dynamic year reading (行運實盤).
 * The natal chart is read with the current luck pillar and the year pillar added, as practitioners do, instead of
 * scoring the year against a fixed natal verdict:
 *  - Stem combinations with the luck or year stem either transform (化) when the month supports the new element, or
 *    bind (合絆) the two stems so both work at half strength. The Day Master never transforms; a combination with it
 *    means the person is drawn in or committed.
 *  - Branch unions bind, frames completed by the luck or year branch add their element, and clashes shake the roots
 *    of both branches.
 *  - The Day Master's support share is recounted. If it crosses the line from weak to strong (or back), the year's
 *    favourable elements flip for that year.
 *  - Triggers (應期) against each natal pillar name the palace hit: 伏吟 (the same pillar returns), 天剋地沖 (stem and
 *    branch both clash), 歲運並臨 (year equals luck pillar), an opened storage branch (墓庫), and plain branch clashes
 *    and unions on the spouse palace. The same checks run on the twelve month pillars to find the peak months.
 */
(function (global) {
  'use strict';
  var C = global.QPCore;
  function mod(a, n) { return ((a % n) + n) % n; }
  function r2(x) { return Math.round(x * 100) / 100; }

  var STEM_UNION = { 0: 5, 5: 0, 1: 6, 6: 1, 2: 7, 7: 2, 3: 8, 8: 3, 4: 9, 9: 4 };
  var UNION_ELEM = { 0: 2, 5: 2, 1: 3, 6: 3, 2: 4, 7: 4, 3: 0, 8: 0, 4: 1, 9: 1 };   // 甲己土 乙庚金 丙辛水 丁壬木 戊癸火
  var STEM_CLASH = { 0: 6, 6: 0, 1: 7, 7: 1, 2: 8, 8: 2, 3: 9, 9: 3 };
  var SIX_CLASH = function (b) { return mod(b + 6, 12); };
  var SIX_UNION = { 0: 1, 1: 0, 2: 11, 11: 2, 3: 10, 10: 3, 4: 9, 9: 4, 5: 8, 8: 5, 6: 7, 7: 6 };
  var BUNION_ELEM = { 0: 2, 1: 2, 2: 0, 11: 0, 3: 1, 10: 1, 4: 3, 9: 3, 5: 4, 8: 4, 6: 2, 7: 2 };
  var FRAMES = [
    { set: [8, 0, 4], elem: 4, cn: '申子辰水局' }, { set: [11, 3, 7], elem: 0, cn: '亥卯未木局' },
    { set: [2, 6, 10], elem: 1, cn: '寅午戌火局' }, { set: [5, 9, 1], elem: 3, cn: '巳酉丑金局' },
    { set: [2, 3, 4], elem: 0, cn: '寅卯辰東方木' }, { set: [5, 6, 7], elem: 1, cn: '巳午未南方火' },
    { set: [8, 9, 10], elem: 3, cn: '申酉戌西方金' }, { set: [11, 0, 1], elem: 4, cn: '亥子丑北方水' }
  ];
  var STORAGE = { 4: 4, 10: 1, 1: 3, 7: 0 };   // 辰 water store, 戌 fire, 丑 metal, 未 wood
  var BRANCH_ELEM = [4, 2, 0, 0, 2, 1, 1, 2, 3, 3, 2, 4];
  var PALACE = [
    { key: 'Year', cn: '年柱', about: 'parents, elders, your roots and the wider network' },
    { key: 'Month', cn: '月柱', about: 'career, the workplace, siblings and peers' },
    { key: 'Day', cn: '日柱', about: 'yourself, your spouse and your home life' },
    { key: 'Hour', cn: '時柱', about: 'children, projects, staff and later life' }
  ];

  function pil(stem, branch) { return { stem: stem, branch: branch, cn: C.STEMS[stem] + C.BRANCHES[branch] }; }
  function fromCn(cn) { return pil(C.STEMS.indexOf(cn.charAt(0)), C.BRANCHES.indexOf(cn.charAt(1))); }

  // Element census in the same weighting as the natal analysis, for any list of { stem, branch, w } pillars.
  function census(list, stemW, branchW) {
    var counts = [0, 0, 0, 0, 0];
    list.forEach(function (q, i) {
      var sw = (stemW && stemW[i] !== undefined ? stemW[i] : 1) * q.w, bw = (branchW && branchW[i] !== undefined ? branchW[i] : 1) * q.w;
      counts[C.STEM_ELEM[q.stem]] += sw;
      C.HIDDEN[q.branch].forEach(function (h, hi) { counts[C.STEM_ELEM[h]] += bw * (hi === 0 ? 0.9 : hi === 1 ? 0.45 : 0.25); });
    });
    return counts;
  }
  function supportShare(counts, de) {
    var tot = counts.reduce(function (a, b) { return a + b; }, 0) || 1;
    return (counts[de] + counts[mod(de - 1, 5)]) / tot;
  }

  /** Triggers of pillar x (a luck, year or month pillar) against the natal pillars. */
  function triggersOf(x, natal, src, dm) {
    var out = [];
    natal.forEach(function (q, i) {
      var P = PALACE[i];
      if (x.stem === q.stem && x.branch === q.branch) {
        out.push({ kind: 'fuyin', cn: '伏吟', en: 'The ' + P.key + ' pillar returns', palace: P.key, weight: 3, src: src,
          text: src + ' repeats your ' + P.key + ' pillar ' + q.cn + ' (伏吟): matters of ' + P.about + ' come back round — the same issues, people or places, often with a heavier, stuck feel.' });
        return;
      }
      var sc = STEM_CLASH[x.stem] === q.stem, bc = SIX_CLASH(x.branch) === q.branch;
      if (sc && bc) out.push({ kind: 'tkdc', cn: '天剋地沖', en: 'Full clash on the ' + P.key + ' pillar', palace: P.key, weight: 3, src: src,
        text: src + ' ' + x.cn + ' clashes your ' + P.key + ' pillar ' + q.cn + ' in both stem and branch (天剋地沖, 反吟): the strongest sign of change for ' + P.about + ' — moves, breaks, reversals.' });
      else if (bc) {
        var store = STORAGE[q.branch];
        if (store !== undefined) {
          var hs = C.HIDDEN[q.branch].filter(function (h) { return C.STEM_ELEM[h] === store; })[0];
          var god = hs !== undefined ? C.tenGod(dm, hs) : null;
          out.push({ kind: 'store', cn: '沖開庫', en: 'Storage opened in the ' + P.key + ' pillar', palace: P.key, weight: 2, src: src,
            text: src + ' clashes open the ' + C.BRANCHES[q.branch] + ' storage in your ' + P.key + ' pillar, releasing its stored ' + C.ELEM_EN[store] + (god ? ' (' + god.cn + ' ' + god.en + ')' : '') + ': something held back in ' + P.about + ' is released — money, a role or a person can appear or leave.' });
        } else out.push({ kind: 'clash', cn: '沖', en: 'Clash on the ' + P.key + ' branch', palace: P.key, weight: i === 2 ? 2 : 1, src: src,
          text: src + ' clashes your ' + P.key + ' branch ' + C.BRANCHES[q.branch] + ': movement and friction around ' + P.about + '.' });
      } else if (sc) out.push({ kind: 'stemclash', cn: '天干相沖', en: 'Stem clash on the ' + P.key + ' pillar', palace: P.key, weight: 1, src: src,
        text: src + ' stem ' + C.STEMS[x.stem] + ' clashes your ' + P.key + ' stem ' + C.STEMS[q.stem] + ': open disagreement or pressure over ' + P.about + '.' });
      if (i === 2 && SIX_UNION[x.branch] === q.branch) out.push({ kind: 'spouseunion', cn: '合日支', en: 'Union with the spouse palace', palace: 'Day', weight: 1, src: src,
        text: src + ' branch ' + C.BRANCHES[x.branch] + ' combines with your Day branch ' + C.BRANCHES[q.branch] + ': a bond forms or tightens — a relationship, a partnership or a commitment at home.' });
    });
    return out;
  }

  /** The dynamic reading of one year (a solar year from 立春), with its peak months. */
  function dynamicYear(user, year) {
    var B = global.QPBazi, a = B.annualForecast(user, year), p = user.pillars, D = user.deep || B.analyse(p, user.gender);
    var dm = p.day.stem, de = C.STEM_ELEM[dm], mb = p.month.branch;
    var natal = [p.year, p.month, p.day, p.hour].map(function (q) { return pil(q.stem, q.branch); });
    var Y = pil(a.pillar.stem, a.pillar.branch), L = a.luck ? pil(a.luck.pillar.stem, a.luck.pillar.branch) : null;
    // 交運: the stem leads the first five years of a luck pillar and the branch the last five. Find the half in force
    // at mid-year, and any handover or stem-to-branch switch that falls inside this solar year.
    var timeline = [], half = null, halfFrom = null, halfTo = null, changes = [];
    try { timeline = global.QPFib.bazi(user).luck || []; } catch (e) { timeline = []; }
    var midIso = (a.months && a.months[6] ? a.months[6].start : year + '-08-01');
    timeline.forEach(function (x, k) {
      var midSwitch = x.marks && x.marks[1] ? x.marks[1].date : null;
      if (x.start <= midIso && midIso < x.end) {
        half = midSwitch && midIso >= midSwitch ? 'branch' : 'stem';
        halfFrom = half === 'stem' ? x.start : midSwitch; halfTo = half === 'stem' ? midSwitch : x.end;
      }
      if (x.start >= a.lichun && x.start <= a.ends && k > 0) changes.push({ kind: 'handover', date: x.start, from: timeline[k - 1].pillar.cn, to: x.pillar.cn,
        text: 'Your luck pillar changes on ' + x.start + ', from ' + timeline[k - 1].pillar.cn + ' to ' + x.pillar.cn + ' (交運). A new ten-year chapter starts; the months around the date often bring the turn.' });
      if (midSwitch && midSwitch >= a.lichun && midSwitch <= a.ends) changes.push({ kind: 'half', date: midSwitch, pillar: x.pillar.cn,
        text: 'On ' + midSwitch + ' your luck pillar ' + x.pillar.cn + ' passes from its stem ' + x.pillar.cn.charAt(0) + ' to its branch ' + x.pillar.cn.charAt(1) + ': the second five years of the decade begin, and the branch now sets the tone.' });
    });
    var list = natal.map(function (q, i) { return { stem: q.stem, branch: q.branch, w: i === 1 ? 1.3 : 1, tag: PALACE[i].key + ' pillar' }; });
    if (L) list.push({ stem: L.stem, branch: L.branch, w: 1, tag: 'luck pillar' });
    list.push({ stem: Y.stem, branch: Y.branch, w: 1, tag: 'this year' });
    var stemW = list.map(function () { return 1; }), branchW = list.map(function () { return 1; }), bonus = [0, 0, 0, 0, 0], notes = [];
    if (L && half) { var li = 4; stemW[li] = half === 'stem' ? 1 : 0.5; branchW[li] = half === 'stem' ? 0.5 : 1; }
    var monthElem = BRANCH_ELEM[mb];
    var outside = list.map(function (q, i) { return i >= 4; });

    // Stem combinations that involve the luck or year stem.
    for (var i = 0; i < list.length; i++) for (var j = i + 1; j < list.length; j++) {
      if (!outside[i] && !outside[j]) continue;
      var si = list[i].stem, sj = list[j].stem;
      if (STEM_UNION[si] !== sj) continue;
      var e = UNION_ELEM[si], pair = C.STEMS[si] + C.STEMS[sj] + '合' + C.ELEM[e];
      var dmInvolved = i === 2 || j === 2;
      var framed = FRAMES.some(function (f) { return f.elem === e && f.set.filter(function (b) { return list.some(function (q) { return q.branch === b; }); }).length === 3; });
      if (dmInvolved) {
        var other = i === 2 ? j : i; stemW[other] *= 0.5;
        notes.push({ tone: 'mixed', text: pair + ' (' + list[i].tag + ' with ' + list[j].tag + '): your Day Master is drawn into a combination. Expect to be pulled into a commitment, partnership or obligation; the ' + list[other].tag + ' stem works at half strength.' });
      } else if (monthElem === e || framed) {
        stemW[i] = 0; stemW[j] = 0; bonus[e] += 2 * Math.min(list[i].w, list[j].w);
        notes.push({ tone: 'shift', text: pair + ' (' + list[i].tag + ' with ' + list[j].tag + ') transforms into ' + C.ELEM_EN[e] + ', supported by ' + (monthElem === e ? 'the month' : 'a frame in the chart') + '. Both stems now count as ' + C.ELEM_EN[e] + '.' });
      } else {
        stemW[i] *= 0.5; stemW[j] *= 0.5;
        notes.push({ tone: 'mixed', text: pair + ' (' + list[i].tag + ' with ' + list[j].tag + ') binds without transforming: both stems are tied up and work at half strength this year.' });
      }
    }
    // Branch unions, frames and clashes that involve the luck or year branch.
    for (i = 0; i < list.length; i++) for (j = i + 1; j < list.length; j++) {
      if (!outside[i] && !outside[j]) continue;
      var bi = list[i].branch, bj = list[j].branch;
      if (SIX_UNION[bi] === bj) { branchW[i] *= 0.8; branchW[j] *= 0.8; bonus[BUNION_ELEM[bi]] += 0.6;
        notes.push({ tone: 'mixed', text: C.BRANCHES[bi] + C.BRANCHES[bj] + '合 (' + list[i].tag + ' with ' + list[j].tag + '): the two branches are tied together, adding some ' + C.ELEM_EN[BUNION_ELEM[bi]] + '.' }); }
      if (SIX_CLASH(bi) === bj) {
        branchW[i] *= 0.6; branchW[j] *= 0.6;
        var rootHit = [i, j].filter(function (k) { return k < 4 && C.HIDDEN[list[k].branch].some(function (h) { return C.STEM_ELEM[h] === de; }); });
        notes.push({ tone: rootHit.length ? 'bad' : 'mixed', text: C.BRANCHES[bi] + C.BRANCHES[bj] + '沖 (' + list[i].tag + ' with ' + list[j].tag + '): both branches are shaken' + (rootHit.length ? ', including a root of your Day Master in the ' + list[rootHit[0]].tag + ' pillar, so your footing is less secure.' : '.') });
      }
    }
    // Merge notes that differ only in which natal pillar carries the same branch.
    var merged = [], byKey = {};
    notes.forEach(function (n) {
      var m = /^(\S+) \((.+?) with (.+?)\)(.*)$/.exec(n.text);
      if (!m) { merged.push(n); return; }
      var k = m[1] + '|' + m[3] + '|' + m[4];
      if (byKey[k]) { byKey[k].with.push(m[2]); return; }
      byKey[k] = { tone: n.tone, head: m[1], with: [m[2]], other: m[3], tail: m[4] }; merged.push(byKey[k]);
    });
    notes = merged.map(function (n) { return n.head ? { tone: n.tone, text: n.head + ' (' + n.with.join(' and ') + ' with ' + n.other + ')' + n.tail } : n; });
    FRAMES.forEach(function (f) {
      var have = f.set.filter(function (b) { return list.some(function (q) { return q.branch === b; }); });
      var natalHave = f.set.filter(function (b) { return natal.some(function (q) { return q.branch === b; }); });
      if (have.length === 3 && natalHave.length < 3) {
        bonus[f.elem] += 1.5;
        notes.push({ tone: 'shift', text: f.cn + ' is completed by the ' + (L && f.set.indexOf(L.branch) >= 0 && natalHave.indexOf(L.branch) < 0 ? 'luck pillar' : 'year') + ': a strong surge of ' + C.ELEM_EN[f.elem] + ' (' + C.tenGod(dm, f.elem * 2).en + ' for you).' });
      }
    });

    var counts = census(list, stemW, branchW).map(function (v, k) { return v + bonus[k]; });
    var natalCounts = census(list.slice(0, 4));
    var s0 = supportShare(natalCounts, de), s1 = supportShare(counts, de), shift = s1 - s0;
    var natalStrong = D.strong, following = !!D.following;
    var dynStrong = natalStrong ? s1 >= 0.30 : s1 >= 0.52;
    var flipped = !following && dynStrong !== natalStrong;
    var res = mod(de - 1, 5), out = mod(de + 1, 5), wealth = mod(de + 2, 5), officer = mod(de + 3, 5);
    var fav = following ? D.favourable : flipped ? (dynStrong ? [out, wealth, officer] : [res, de]) : D.favourable;
    var unfav = following ? D.unfavourable : flipped ? (dynStrong ? [res, de] : [wealth, officer, out]) : D.unfavourable;
    var strengthText = following ? 'Your chart follows the dominant element, so strength is read by that structure, not recounted.'
      : flipped ? (dynStrong ? 'This year your Day Master moves from weak to strong. The usual advice inverts: this is a year to use your energy — output, money and responsibility suit you better than more support.'
                             : 'This year your Day Master moves from strong to weak. The usual advice inverts: lean on support, rest and allies rather than pushing harder.')
      : Math.abs(shift) >= 0.06 ? 'Your Day Master is ' + (shift > 0 ? 'better supported' : 'more stretched') + ' than at birth this year, but stays ' + (natalStrong ? 'strong' : 'weak') + '.'
      : 'Your Day Master\'s strength is close to its natal level this year.';

    // Triggers from the luck pillar, the year pillar, and the year meeting the luck pillar.
    var trig = [];
    if (L) trig = trig.concat(triggersOf(L, natal, 'The luck pillar', dm).map(function (t) {
      // A stem-only trigger matters most in the stem years, a branch trigger in the branch years.
      var stemOnly = t.kind === 'stemclash', branchOnly = t.kind === 'clash' || t.kind === 'store' || t.kind === 'spouseunion';
      if (half && ((half === 'stem' && branchOnly) || (half === 'branch' && stemOnly))) { t.weight = Math.max(0, t.weight - 1); t.text += ' It is muted now, while the ' + half + ' of your luck pillar leads.'; }
      return t;
    }));
    trig = trig.concat(triggersOf(Y, natal, 'The year', dm));
    if (L && L.stem === Y.stem && L.branch === Y.branch) trig.unshift({ kind: 'suiyun', cn: '歲運並臨', en: 'Year and luck pillar coincide', palace: null, weight: 4, src: 'The year',
      text: 'The year pillar ' + Y.cn + ' is the same as your luck pillar (歲運並臨): whatever the luck pillar brings is doubled this year — a decisive, eventful year, for better or worse.' });
    if (L && STEM_CLASH[L.stem] === Y.stem && SIX_CLASH(L.branch) === Y.branch) trig.unshift({ kind: 'tkdcLuck', cn: '歲運天剋地沖', en: 'Year clashes the luck pillar', palace: null, weight: 3, src: 'The year',
      text: 'The year ' + Y.cn + ' fully clashes your luck pillar ' + L.cn + ': the decade\'s direction is challenged this year — expect a turning point.' });
    trig.sort(function (x, y) { return y.weight - x.weight; });

    // The twelve months: the same triggers, marked as peaks when they hit a palace the year or luck pillar also hits.
    var hitPalaces = {}; trig.forEach(function (t) { if (t.palace) hitPalaces[t.palace] = Math.max(hitPalaces[t.palace] || 0, t.weight); });
    var months = (a.months || []).map(function (m) {
      var M = fromCn(m.pillar), mt = triggersOf(M, natal, 'This month', dm);
      if (SIX_CLASH(M.branch) === Y.branch) mt.push({ kind: 'clashyear', cn: '沖太歲', en: 'Month clashes the year', palace: null, weight: 1, src: 'This month', text: 'The month clashes the year branch: the year\'s themes come to a head.' });
      var score = mt.reduce(function (s, t) { return s + t.weight + (t.palace && hitPalaces[t.palace] ? 1 : 0); }, 0);
      return { pillar: m.pillar, start: m.start, end: m.end, term: m.term, triggers: mt, score: score,
        echoes: mt.filter(function (t) { return t.palace && hitPalaces[t.palace]; }).map(function (t) { return t.palace; }) };
    });
    var peaks = months.filter(function (m) { return m.score >= 2; }).sort(function (x, y) { return y.score - x.score; }).slice(0, 4)
      .sort(function (x, y) { return x.start < y.start ? -1 : 1; });

    var tot = counts.reduce(function (s, v) { return s + v; }, 0) || 1, ntot = natalCounts.reduce(function (s, v) { return s + v; }, 0) || 1;
    return {
      year: year, yearPillar: Y.cn, luckPillar: L ? L.cn : null, luckSpan: a.luck ? a.luck.start + ' → ' + a.luck.end : '',
      luckHalf: half, luckHalfFrom: halfFrom, luckHalfTo: halfTo, luckChanges: changes,
      natalShare: Math.round(s0 * 100), dynShare: Math.round(s1 * 100), shift: r2(shift),
      natalStrong: natalStrong, dynStrong: dynStrong, flipped: flipped, following: following, strengthText: strengthText,
      shares: counts.map(function (v) { return Math.round(v / tot * 100); }), natalShares: natalCounts.map(function (v) { return Math.round(v / ntot * 100); }),
      favourable: fav, unfavourable: unfav,
      favourableEn: fav.map(function (e) { return C.ELEM_EN[e]; }), unfavourableEn: unfav.map(function (e) { return C.ELEM_EN[e]; }),
      notes: notes, triggers: trig, months: months, peaks: peaks
    };
  }

  global.QPBaziDyn = { dynamicYear: dynamicYear, triggersOf: triggersOf, PALACE: PALACE };
})(typeof window !== 'undefined' ? window : globalThis);
