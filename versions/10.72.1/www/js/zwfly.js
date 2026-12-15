/* QiPath Pro: Zi Wei flying transformations (飛化) and 化忌 collisions.
 *
 * Flying transformations. Every palace has its own stem. That stem's 四化 (祿 權 科 忌) land on stars somewhere on the
 * board, so each palace "sends" prosperity and obstruction into other palaces. This shows how the life areas act on one
 * another: a palace that flies 化忌 into the Life Palace troubles you; one that flies 化祿 into it feeds you. Classical
 * flags read here: 自化 (a palace's own stem transforms a star in the same palace: the matter comes and goes, or leaks),
 * 忌入命 / 祿入命, and 忌沖 (化忌 landing in the opposite palace clashes it).
 *
 * Collisions. 化忌 arrives in layers: the birth year (生年忌), the decade palace's stem (大限忌), the year's stem
 * (流年忌), and within the year the month's stem (流月忌) and the day's stem (流日忌). When two layers' 化忌 land in the
 * same palace (雙忌, 忌疊忌) or one lands opposite another (忌沖忌), that palace is under the classic crisis marker for
 * the period. The 小限 (minor limit, one palace per year of age) landing on the same palace adds weight. Collisions are
 * then narrowed to the lunar months whose 流月忌 rejoins them, and to the days whose 流日忌 does.
 *
 * Severity is this app's own weighing: 雙忌 2, 忌沖忌 2.5, three 忌 3, a plain 忌沖 1, a plain 忌 in the palace 1,
 * +1 when the 小限 sits there, and a 化祿 from the same layers softens it by 0.5.
 */
(function (global) {
  'use strict';
  var S = global.QPSystems, C = global.QPCore;
  var HUA = ['化祿', '化權', '化科', '化忌'];
  var HUA_EN = ['Prosperity', 'Authority', 'Distinction', 'Obstruction'];
  var EN = { '命宫': 'Life', '兄弟': 'Siblings', '夫妻': 'Spouse', '子女': 'Children', '财帛': 'Wealth', '疾厄': 'Health', '迁移': 'Travel',
    '交友': 'Friends', '官禄': 'Career', '田宅': 'Property', '福德': 'Fortune', '父母': 'Parents' };
  var MEANS = { '命宫': 'yourself, your direction and drive', '兄弟': 'siblings, close peers and cash on hand', '夫妻': 'your partner and marriage',
    '子女': 'children, students and juniors', '财帛': 'income and money handling', '疾厄': 'health and the body', '迁移': 'travel, moves and how the outside world treats you',
    '交友': 'friends, staff and colleagues', '官禄': 'career and work', '田宅': 'home, property and family base', '福德': 'peace of mind and enjoyment', '父母': 'parents, bosses, documents and authority' };
  // The natal palace each life area leans on most (keys of QPBazi.AREAS).
  var AREA_PALACE = { career: '官禄', education: '父母', spouse: '夫妻', marriage: '夫妻', relatives: '兄弟', children: '子女',
    colleagues: '交友', health: '疾厄', finance: '财帛', wealth: '田宅', legal: '官禄', travel: '迁移' };
  // 小限 starts by the year branch's triad (寅午戌 at 辰, 申子辰 at 戌, 巳酉丑 at 未, 亥卯未 at 丑): men count clockwise,
  // women anticlockwise, one palace per nominal year of age.
  var XIAO_START = { 2: 4, 6: 4, 10: 4, 8: 10, 0: 10, 4: 10, 5: 7, 9: 7, 1: 7, 11: 1, 3: 1, 7: 1 };

  function mod(a, n) { return ((a % n) + n) % n; }
  function pad2(n) { return ('0' + n).slice(-2); }
  function whereOf(z) {
    var w = {}; z.palaces.forEach(function (p) { p.stars.concat(p.minors || []).forEach(function (s) { w[s] = p.branch; }); }); return w;
  }
  /** The four transformations a stem sends: [{ k: 0..3, hua, star, to: branch | null }]. */
  function flyFrom(z, stemIdx, where) {
    where = where || whereOf(z);
    return S.SIHUA[stemIdx].map(function (star, k) { return { k: k, hua: HUA[k], en: HUA_EN[k], star: star, to: where[star] === undefined ? null : where[star] }; });
  }
  function nameAt(z, b) { return b === null || b === undefined ? null : z.palaces[b].name; }

  /** The natal board's flying transformations, palace by palace. */
  function flying(z) {
    var where = whereOf(z), ming = z.ming;
    var rows = z.palaces.map(function (p) {
      var stem = C.STEMS.indexOf(p.stemCn), fl = flyFrom(z, stem, where), flags = [];
      fl.forEach(function (f) {
        if (f.to === p.branch) flags.push({ tag: '自化' + f.hua.slice(1), tone: f.k === 3 ? -1 : 1,
          text: f.k === 3 ? EN[p.name] + ' undoes itself (自化忌): in this area (' + MEANS[p.name] + '), what comes in tends to slip away again.'
            : EN[p.name] + ' feeds itself (自化' + f.hua.slice(1) + '): this area (' + MEANS[p.name] + ') brings its own ' + f.en.toLowerCase() + ', though it comes and goes.' });
      });
      var ji = fl[3], lu = fl[0];
      if (p.branch !== ming) {
        if (ji.to === ming) flags.push({ tag: '忌入命', tone: -1, text: EN[p.name] + ' flies 化忌 into your Life palace: ' + MEANS[p.name] + ' is a recurring source of worry or obligation for you.' });
        if (ji.to === mod(ming + 6, 12)) flags.push({ tag: '忌沖命', tone: -1, text: EN[p.name] + ' flies 化忌 opposite your Life palace and clashes it: trouble through ' + MEANS[p.name] + ' hits you directly.' });
        if (lu.to === ming) flags.push({ tag: '祿入命', tone: 1, text: EN[p.name] + ' flies 化祿 into your Life palace: ' + MEANS[p.name] + ' tends to bring you benefit.' });
      } else {
        if (ji.to !== null && ji.to !== ming) flags.push({ tag: '命忌出', tone: -1, text: 'Your Life palace flies 化忌 into ' + EN[nameAt(z, ji.to)] + ': you are attached to, and keep investing worry in, ' + MEANS[nameAt(z, ji.to)] + '.' });
        if (lu.to !== null && lu.to !== ming) flags.push({ tag: '命祿出', tone: 1, text: 'Your Life palace flies 化祿 into ' + EN[nameAt(z, lu.to)] + ': you give freely to ' + MEANS[nameAt(z, lu.to)] + ', and it is where your luck flows.' });
      }
      return { branch: p.branch, name: p.name, en: EN[p.name], stem: p.stemCn, isMing: p.branch === ming,
        fly: fl.map(function (f) { return { hua: f.hua, en: f.en, star: f.star, to: f.to, toName: nameAt(z, f.to), toEn: f.to === null ? 'off the board' : EN[nameAt(z, f.to)] }; }),
        flags: flags };
    });
    return { rows: rows, flags: rows.reduce(function (a, r) { return a.concat(r.flags.map(function (f) { f.from = r.en; return f; })); }, []) };
  }

  /** 小限 palace for a nominal age. */
  function xiaoXian(user, age) {
    var start = XIAO_START[user.pillars.year.branch];
    return mod(start + (user.gender === 'M' ? 1 : -1) * (age - 1), 12);
  }

  /** 化忌 layers for a year: birth, decade, year. Each { layer, cn, stem, ji, lu } with branches. */
  function layersFor(user, year) {
    var z = user.zwds, where = whereOf(z), F = global.QPFib, birthYear = user.pillars.solarYear, age = year - birthYear + 1;
    var dec = S.zwdsDecades(z, user.pillars.year.stem, user.gender).decades.filter(function (d) { return age >= d.from && age <= d.to; })[0] || null;
    var yStem = mod(year - 1984, 10), yBranch = mod(year - 1984, 12);
    var mk = function (layer, cn, stem) { var f = flyFrom(z, stem, where); return { layer: layer, cn: cn, stem: C.STEMS[stem], ji: f[3].to, jiStar: f[3].star, lu: f[0].to, luStar: f[0].star }; };
    var L = [mk('Birth', '生年', user.pillars.year.stem)];
    if (dec) L.push(mk('Decade', '大限', dec.stemIdx));
    L.push(mk('Year', '流年', yStem));
    return { layers: L, age: age, decade: dec, yearBranch: yBranch, xiao: xiaoXian(user, age) };
  }

  /** Score every palace for collisions among the given layers. */
  function collide(z, layers, xiao, extraNote) {
    var out = z.palaces.map(function (p) { return { branch: p.branch, name: p.name, en: EN[p.name], means: MEANS[p.name], severity: 0, notes: [], patterns: [] }; });
    var jis = layers.filter(function (l) { return l.ji !== null; });
    out.forEach(function (o) {
      var b = o.branch, opp = mod(b + 6, 12);
      var inHere = jis.filter(function (l) { return l.ji === b; }), across = jis.filter(function (l) { return l.ji === opp; });
      var named = function (l) { return l.cn + '忌 (' + l.jiStar + ')'; };
      if (inHere.length >= 3) { o.severity += 3; o.patterns.push('三忌'); o.notes.push('three 化忌 meet here: ' + inHere.map(named).join(', ')); }
      else if (inHere.length === 2) { o.severity += 2; o.patterns.push('雙忌'); o.notes.push('two 化忌 meet here (雙忌): ' + inHere.map(named).join(' and ')); }
      else if (inHere.length === 1) { o.severity += 1; o.notes.push(named(inHere[0]) + ' sits here'); }
      if (inHere.length && across.length) { o.severity += 2.5; o.patterns.push('忌沖忌'); o.notes.push('a 化忌 opposite clashes the 化忌 here (忌沖忌): ' + across.map(named).join(', ') + ' against ' + inHere.map(named).join(', ')); }
      else if (across.length) { o.severity += across.length >= 2 ? 2 : 1; o.patterns.push(across.length >= 2 ? '雙忌沖' : '忌沖'); o.notes.push((across.length >= 2 ? 'two 化忌 opposite clash this palace: ' : 'clashed by ') + across.map(named).join(' and ') + ' in the opposite palace'); }
      if (o.severity && xiao === b) { o.severity += 1; o.notes.push('the 小限 (this year of age) sits here too'); }
      var lus = layers.filter(function (l) { return l.lu === b; });
      if (o.severity && lus.length) { o.severity = Math.max(0, o.severity - 0.5 * lus.length); o.notes.push('softened by ' + lus.map(function (l) { return l.cn + '祿 (' + l.luStar + ')'; }).join(', ')); }
      o.severity = Math.round(o.severity * 10) / 10;
      o.level = o.severity >= 3.5 ? 'Crisis marker' : o.severity >= 2 ? 'Under pressure' : o.severity >= 1 ? 'Touched' : '';
    });
    return out;
  }

  /** A year's collisions, its months to watch and, for hot months, the days. */
  function yearCollisions(user, year, opts) {
    opts = opts || {};
    var z = user.zwds, where = whereOf(z), Ls = layersFor(user, year), pal = collide(z, Ls.layers, Ls.xiao);
    var hot = pal.filter(function (o) { return o.severity >= 2; }).sort(function (a, b) { return b.severity - a.severity; });
    // Months: the lunar months of this lunar year (from Zi Wei Periods), each with its own stem's 化忌.
    var months = [];
    var ann = global.QPFib ? global.QPFib.zwdsAnnual(user, year) : null;
    (ann ? ann.months : []).forEach(function (m) {
      var st = C.STEMS.indexOf(m.stem), f = flyFrom(z, st, where), ji = f[3].to, lu = f[0].to;
      var hits = hot.filter(function (o) { return ji === o.branch || ji === mod(o.branch + 6, 12); });
      var mo = { label: m.label, num: m.num, start: m.start, end: m.end, stem: m.stem, ji: ji, jiName: nameAt(z, ji), jiStar: f[3].star, lu: lu, luName: nameAt(z, lu),
        hits: hits.map(function (o) { return { name: o.name, en: o.en, how: ji === o.branch ? 'joins' : 'clashes' }; }), days: [] };
      if (hits.length && opts.days !== false) {
        // Days in this lunar month whose 流日忌 lands in the same palace (about one day in ten per palace).
        var d0 = m.start.split('-').map(Number), d1 = m.end.split('-').map(Number), t = Date.UTC(d0[0], d0[1] - 1, d0[2]), te = Date.UTC(d1[0], d1[1] - 1, d1[2]);
        for (; t <= te; t += 86400000) {
          var dt = new Date(t), dp = C.fourPillars(dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate(), 12, 0).day, dj = S.SIHUA[dp.stem][3], db = where[dj];
          if (db === undefined) continue;
          var dh = hits.filter(function (h) { var o = hot.filter(function (x) { return x.name === h.name; })[0]; return db === o.branch; });
          if (dh.length) mo.days.push({ date: dt.getUTCFullYear() + '-' + pad2(dt.getUTCMonth() + 1) + '-' + pad2(dt.getUTCDate()), pillar: dp.cn, star: dj, palaces: dh.map(function (h) { return h.en; }) });
        }
      }
      months.push(mo);
    });
    var areaPressure = {};
    Object.keys(AREA_PALACE).forEach(function (k) { var o = pal.filter(function (x) { return x.name === AREA_PALACE[k]; })[0]; areaPressure[k] = o ? o.severity : 0; });
    return { year: year, age: Ls.age, layers: Ls.layers, decade: Ls.decade ? { from: Ls.decade.from, to: Ls.decade.to, name: Ls.decade.palace.name, en: EN[Ls.decade.palace.name], stem: Ls.decade.palace.stemCn } : null,
      xiao: { branch: Ls.xiao, name: nameAt(z, Ls.xiao), en: EN[nameAt(z, Ls.xiao)] }, palaces: pal, hot: hot, months: months,
      watchMonths: months.filter(function (m) { return m.hits.length; }), areaPressure: areaPressure };
  }

  /** The pressure a month's 流月忌 adds to each area: 1 when it joins or clashes a palace already under year pressure. */
  function monthPressure(user, yc, lunarNum) {
    var m = yc.months.filter(function (x) { return x.num === lunarNum; })[0], out = {};
    Object.keys(AREA_PALACE).forEach(function (k) { out[k] = m && m.hits.some(function (h) { return h.name === AREA_PALACE[k]; }) ? 1 : 0; });
    return out;
  }

  global.QPZwFly = { HUA: HUA, EN: EN, MEANS: MEANS, AREA_PALACE: AREA_PALACE, flyFrom: flyFrom, flying: flying, xiaoXian: xiaoXian,
    layersFor: layersFor, collide: collide, yearCollisions: yearCollisions, monthPressure: monthPressure };
})(typeof window !== 'undefined' ? window : globalThis);
