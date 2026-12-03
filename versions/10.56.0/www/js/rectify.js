/* QiPath Pro: birth-time rectification (定時).
 * When the birth hour is unknown or uncertain, past life events can narrow it down. Each of the thirteen candidate
 * double-hours (early and late 子 counted apart) is cast in full and scored by how well it explains every event:
 *  - Zi Wei, the most hour-sensitive layer: the Life Palace, the decade (大限) sequence and where each palace sits all
 *    move with the hour. An event scores when the year's 化忌 (for hard events) or 化祿/權/科 (for good ones) lands in
 *    the palace the event belongs to, or its opposite; when the year's own palace (流年命宮) is that palace or in its
 *    三方四正; and when the decade running at the time is that palace.
 *  - BaZi: the hour pillar is the children and later-life palace, so a trigger on it counts for those events; and the
 *    hour changes the Day Master's strength and so whether the event year was favourable, which is checked against
 *    whether the event was a gain or a loss.
 * Scores are compared across candidates; the margin between the best and the next shows how sure the result is.
 * It needs several dated events of different kinds; five or more is a sensible minimum.
 */
(function (global) {
  'use strict';
  var C = global.QPCore, S = global.QPSystems, A = global.QPAstro;
  function mod(a, n) { return ((a % n) + n) % n; }

  // Event kinds: tone (+1 good, -1 hard, 0 either), Zi Wei palaces, BaZi palace.
  var EVENTS = {
    marriage:    { label: 'Marriage or engagement', tone: 1, zw: ['夫妻'], bz: 'Day' },
    romance:     { label: 'Started a serious relationship', tone: 1, zw: ['夫妻'], bz: 'Day' },
    breakup:     { label: 'Divorce or breakup', tone: -1, zw: ['夫妻'], bz: 'Day' },
    child:       { label: 'Birth of a child', tone: 1, zw: ['子女'], bz: 'Hour' },
    newjob:      { label: 'New job or promotion', tone: 1, zw: ['官禄'], bz: 'Month' },
    jobloss:     { label: 'Lost a job or career setback', tone: -1, zw: ['官禄'], bz: 'Month' },
    business:    { label: 'Started a business', tone: 1, zw: ['官禄', '财帛'], bz: 'Month' },
    windfall:    { label: 'Big financial gain', tone: 1, zw: ['财帛'], bz: 'Month' },
    loss:        { label: 'Big financial loss', tone: -1, zw: ['财帛'], bz: 'Month' },
    property:    { label: 'Bought property', tone: 1, zw: ['田宅'], bz: 'Year' },
    move:        { label: 'Moved home or country', tone: 0, zw: ['迁移', '田宅'], bz: 'Day' },
    study:       { label: 'Graduated or passed a major exam', tone: 1, zw: ['父母', '官禄'], bz: 'Year' },
    illness:     { label: 'Serious illness, surgery or accident', tone: -1, zw: ['疾厄'], bz: 'Day' },
    parentLoss:  { label: 'Death or serious illness of a parent', tone: -1, zw: ['父母'], bz: 'Year' }
  };
  var PAL_IDX = { Year: 0, Month: 1, Day: 2, Hour: 3 };
  var Z_CLEAR = 3.6, Z_LIKELY = 2.9;   // calibrated on fitted versus random event sets
  // Candidate double-hours: middle of each, early 子 (00:30) and late 子 (23:30) apart.
  var CANDIDATES = [[0, 30, '早子'], [2, 0, '丑'], [4, 0, '寅'], [6, 0, '卯'], [8, 0, '辰'], [10, 0, '巳'], [12, 0, '午'],
    [14, 0, '未'], [16, 0, '申'], [18, 0, '酉'], [20, 0, '戌'], [22, 0, '亥'], [23, 30, '晚子']];
  var RANGE = ['00:00–00:59', '01:00–02:59', '03:00–04:59', '05:00–06:59', '07:00–08:59', '09:00–10:59', '11:00–12:59',
    '13:00–14:59', '15:00–16:59', '17:00–18:59', '19:00–20:59', '21:00–22:59', '23:00–23:59'];

  function castFor(birth, gender, hour, min) {
    var b = {}; Object.keys(birth).forEach(function (k) { b[k] = birth[k]; }); b.hour = hour; b.min = min;
    var p = C.birthPillars(b), deep = global.QPBazi.analyse(p, gender);
    var z = S.zwds(A.toLunar(b.y, b.m, b.d), p.hourBranch, p.year.stem, p.year.branch);
    var dec = S.zwdsDecades(z, p.year.stem, gender);
    var where = {}; z.palaces.forEach(function (pl) { pl.stars.concat(pl.minors || []).forEach(function (s) { where[s] = pl.branch; }); });
    var byName = {}; z.palaces.forEach(function (pl) { byName[pl.name] = pl.branch; });
    return { b: b, p: p, deep: deep, z: z, dec: dec, where: where, byName: byName };
  }

  function scoreEvent(c, ev, birth) {
    var K = EVENTS[ev.kind]; if (!K) return { score: 0, why: [] };
    var dt = ev.date.split('-').map(Number), q = C.fourPillars(dt[0], dt[1], dt[2] || 15, 12, 0), yp = q.year;
    var score = 0, why = [];
    var targets = K.zw.map(function (n) { return c.byName[n]; }).filter(function (x) { return x !== undefined; });
    var inTarget = function (b, withOpp) { return targets.some(function (t) { return b === t || (withOpp && b === mod(t + 6, 12)); }); };
    // Zi Wei: the year's 四化.
    var hua = S.SIHUA[yp.stem], names = ['化祿', '化權', '化科', '化忌'];
    hua.forEach(function (star, k) {
      var b = c.where[star]; if (b === undefined) return;
      if (!inTarget(b, true)) return;
      var good = k < 3, w = k === 0 ? 2 : k === 3 ? 2 : 1.2;
      if (K.tone === 0 || (good && K.tone > 0) || (!good && K.tone < 0)) { score += w * (inTarget(b, false) ? 1 : 0.7); why.push('ZW ' + star + names[k] + ' in ' + c.z.palaces[b].name); }
      else score -= 0.3;
    });
    // Zi Wei: the year's own palace (流年命宮) falling on, or in the field of, the event palace.
    var yb = yp.branch;
    if (inTarget(yb, false)) { score += 1.5; why.push('ZW year palace on ' + c.z.palaces[yb].name); }
    else if (targets.some(function (t) { return yb === mod(t + 6, 12) || yb === mod(t + 4, 12) || yb === mod(t + 8, 12); })) { score += 0.6; why.push('ZW year palace in the field of ' + K.zw[0]); }
    // Zi Wei: the decade running at the time (nominal age = years since birth + 1).
    var age = dt[0] - birth.y + 1, d = c.dec.decades.filter(function (x) { return age >= x.from && age <= x.to; })[0];
    if (d && inTarget(d.branch, true)) { score += d.branch === targets[0] ? 1.2 : 0.6; why.push('ZW decade in ' + c.z.palaces[d.branch].name); }
    // BaZi: is the year favourable for this chart, and does it match the event's tone?
    var fav = c.deep.favourable, unf = c.deep.unfavourable, se = C.STEM_ELEM[yp.stem], be = C.STEM_ELEM[C.HIDDEN[yp.branch][0]];
    var good = (fav.indexOf(se) >= 0) + (fav.indexOf(be) >= 0) - (unf.indexOf(se) >= 0) - (unf.indexOf(be) >= 0);
    if (K.tone !== 0 && good !== 0) { var match = (good > 0) === (K.tone > 0); score += match ? 0.5 * Math.abs(good) : -0.3 * Math.abs(good); if (match) why.push('BaZi year ' + (good > 0 ? 'favourable' : 'unfavourable') + ' for this chart'); }
    // BaZi: triggers on the hour pillar (children and later life) from the year.
    var natal = [c.p.year, c.p.month, c.p.day, c.p.hour];
    var tr = global.QPBaziDyn ? global.QPBaziDyn.triggersOf(yp, natal, 'The year', c.p.day.stem).filter(function (t) { return t.palace === 'Hour'; }) : [];
    if (tr.length) { var w2 = K.bz === 'Hour' ? 1.5 : 0.4; score += w2 * Math.min(2, tr.length); why.push('BaZi ' + tr.map(function (t) { return t.cn; }).join(', ') + ' on the hour pillar'); }
    return { score: Math.round(score * 10) / 10, why: why };
  }

  /** Rank the candidate double-hours for these events. events: [{ date: 'YYYY-MM-DD', kind }]. */
  function rectify(birth, gender, events) {
    var evs = (events || []).filter(function (e) { return e && EVENTS[e.kind] && /^\d{4}-\d{2}(-\d{2})?$/.test(e.date); });
    var rows = CANDIDATES.map(function (cd, i) {
      var c = castFor(birth, gender, cd[0], cd[1]), per = evs.map(function (e) { return scoreEvent(c, e, birth); });
      var total = per.reduce(function (s, x) { return s + x.score; }, 0);
      return { i: i, branch: cd[2], range: RANGE[i], hour: cd[0], min: cd[1], hourPillar: c.p.hour.cn, dayPillar: c.p.day.cn,
        ming: c.z.palaces[c.z.ming].branchCn, ju: c.z.juCn, strong: c.deep.strong, total: Math.round(total * 10) / 10, per: per };
    });
    var ranked = rows.slice().sort(function (a, b) { return b.total - a.total; });
    var top = ranked[0], second = ranked[1], spread = ranked[0].total - ranked[ranked.length - 1].total || 1;
    var margin = top.total - second.total, rel = margin / spread;
    // How far the best time stands out from all thirteen: a z-score of its total against the others.
    var others = ranked.slice(1).map(function (x) { return x.total; }), mean = others.reduce(function (s, v) { return s + v; }, 0) / others.length;
    var sd = Math.sqrt(others.reduce(function (s, v) { return s + (v - mean) * (v - mean); }, 0) / others.length) || 1, z = (top.total - mean) / sd;
    var confidence = evs.length < 4 ? 'Too few events' : z >= Z_CLEAR && margin >= 1 ? 'Clear' : z >= Z_LIKELY ? 'Likely' : 'Uncertain';
    // The candidate containing the time currently on the profile.
    var curIdx = (function () { var h = birth.hour, m = birth.min || 0; if (h === 23) return 12; if (h === 0) return 0; return Math.floor((h + 1) / 2); })();
    return { events: evs.length, ranked: ranked, rows: rows, top: top, second: second, margin: Math.round(margin * 10) / 10,
      confidence: confidence, z: Math.round(z * 10) / 10, current: rows[curIdx], currentRank: ranked.indexOf(rows[curIdx]) + 1 };
  }

  global.QPRectify = { EVENTS: EVENTS, CANDIDATES: CANDIDATES, RANGE: RANGE, rectify: rectify, castFor: castFor, scoreEvent: scoreEvent };
})(typeof window !== 'undefined' ? window : globalThis);
