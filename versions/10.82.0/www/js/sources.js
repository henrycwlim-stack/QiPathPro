/* QiPath Pro: the supporting sources and the user's key concerns, for the Convergence engine and Life Areas.
 *
 * BaZi, Zi Wei and Qimen are the three core systems: they read every area for a year and a month, and only they decide
 * whether a call is "All three", "Two of three" and so on (js/converge.js). The sources here add supporting votes at a
 * lower weight, each only where it has something specific to the person to say:
 *  - Qi Zheng Si Yu (natal, weight 0.6): the planets in the palace of each area (via js/combined.js).
 *  - He Luo Li Shu (year, weight 0.25): the current life period's line colours every area a little.
 *  - Feng Shui of the user's own primary home (natal 0.5, year 0.5): the facing water star and sitting mountain star
 *    against the current period, the house type, and the year's flying star at the front door and the bedroom.
 *  - Face and Palm readings the user saved (natal 0.3 each): the AI reading's sentences about each area, read for tone.
 * The weights are the app's own. A supporting source can move a score; it never makes or breaks agreement.
 *
 * Concerns. The readings a user saved or cast (Qimen Forecasts, Oracle questions, Yijing and Six Lines casts, Threat
 * checks, Manifestation plans) show what is on their mind. Each is matched to the areas it touches and weighted by how
 * recent it is (half-life about three months). The areas with the most weight are the key concerns: Life Areas puts
 * them first and reads them in more depth.
 */
(function (global) {
  'use strict';
  function safe(fn) { try { return fn(); } catch (e) { return null; } }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function r1(v) { return Math.round(v * 10) / 10; }
  function load(k, d) { try { var v = JSON.parse(global.localStorage.getItem(k)); return v === null || v === undefined ? d : v; } catch (e) { return d; } }

  var W = { qz: 0.6, hl: 0.25, fs: 0.5, face: 0.3, palm: 0.3 };
  var NAME = { qz: 'Qi Zheng', hl: 'He Luo', fs: 'Feng Shui', face: 'Face reading', palm: 'Palm reading' };

  // Words that point a question or a reading at each of the twelve areas.
  var WORDS = {
    career: /career|job|work|promot|business|project|launch|company|office|employ|recogni|leader|power|position|interview/i,
    education: /stud|exam|school|course|learn|educat|degree|certif|universit|scholar/i,
    spouse: /spouse|husband|wife|partner|love|romanc|relationship|dating|boyfriend|girlfriend|soulmate/i,
    marriage: /marri|wedding|divorc|engage/i,
    relatives: /family|parent|mother|father|mum|mom|dad|sibling|relative|brother|sister|in-law/i,
    children: /child|\bsons?\b|daughter|pregnan|baby|\bkids?\b|fertil/i,
    colleagues: /colleague|boss|team|staff|manager|cowork|superior|subordinat|client/i,
    health: /health|\billness|\bill\b|sick|surgery|doctor|hospital|\bheal|disease|\bpain|recover|cancer|treatment|medical/i,
    finance: /money|cash|income|salary|debt|loan|budget|sell|sale|collect|pay|financ|revenue|bonus|tax/i,
    wealth: /wealth|invest|stock|\bshares\b|propert|\bhouse|\bhome\b|\bflat\b|condo|asset|fortune|profit|crypto|\bland\b/i,
    legal: /legal|court|lawsuit|\bsue\b|dispute|litigat|contract|negotiat|police|claim|lawyer/i,
    travel: /travel|trip|mov(e|ing)|relocat|migrat|abroad|overseas|flight|visa|emigrat/i
  };
  // Qimen Forecast categories, Oracle topics and Manifestation goals.
  var TOPIC = { wealth: ['wealth', 'finance'], career: ['career', 'colleagues'], relationships: ['spouse', 'marriage'], health: ['health'],
    travel: ['travel'], education: ['education'], litigation: ['legal'], initiatives: ['career', 'finance'], lost: [],
    business: ['career', 'finance'], family: ['relatives', 'children'], prediction: [], diagnosis: [], pathway: ['career'], development: ['education', 'career'], survey: [],
    intuition: [], courage: ['career'], power: ['career', 'colleagues'], income: ['finance'], sell: ['finance'], collect: ['finance', 'legal'], release: [],
    protection: ['health', 'legal'], recognition: ['career'], love: ['spouse', 'marriage'], romance: ['spouse'], study: ['education'] };
  function areasOfText(t) { var out = []; Object.keys(WORDS).forEach(function (k) { if (WORDS[k].test(t || '')) out.push(k); }); return out; }

  /* ---------------- concerns from what the user asked ---------------- */
  function concerns(user, opts) {
    opts = opts || {};
    var now = opts.now ? opts.now.getTime() : Date.now(), items = [], R = global.QPRecords, Q = global.QPQimen;
    var age = function (d) { var t = d ? Date.parse(d) : NaN; return isNaN(t) ? 60 : Math.max(0, (now - t) / 86400000); };
    var add = function (kind, title, date, areas, w, worry) {
      areas = areas.filter(function (a, i) { return areas.indexOf(a) === i; });
      if (!areas.length) return;
      var d = age(date); if (d > 540) return;
      items.push({ kind: kind, title: title, date: date, areas: areas, w: r1(w * Math.pow(0.5, d / 90) * (worry ? 1.5 : 1) * 100) / 100, worry: !!worry });
    };
    var recs = R ? safe(function () { return R.all(user.id); }) || [] : [];
    recs.forEach(function (r) {
      var p = r.payload || {}, date = r.savedAt || (r.when && r.when.date), text = [r.title, r.subtitle, p.question, p.topic].join(' ');
      if (r.kind === 'forecast') {
        var sc = Q && p.scenarioId ? (Q.SCENARIOS || []).filter(function (s) { return s.id === p.scenarioId; })[0] : null;
        add('Qimen Forecast', p.question || r.title, date, (sc ? TOPIC[sc.cat] || [] : []).concat(areasOfText(p.question)), 1, typeof p.score === 'number' && p.score < 0);
      } else if (r.kind === 'yijing') add('Yijing', p.question || r.title, date, areasOfText(text), 0.8);
      else if (r.kind === 'chart' && p.type === 'liuyao') add('Six Lines', p.question || p.topic || r.title, date, areasOfText(text), 0.8, /unfav|bad|poor|hard/i.test(p.verdict || ''));
      else if (r.kind === 'counter') add('Threat check', r.title, date, areasOfText(text).concat(['legal']), 0.8, true);
      else if (r.kind === 'manifest') {
        var gl = (Q && Q.MANIFEST_GOALS || []).filter(function (g) { return text.indexOf(g.label) >= 0; })[0];
        add('Manifest', r.title, date, (gl ? TOPIC[gl.key] || [] : []).concat(areasOfText(p.goal || '')), 0.8);
      } else if (r.kind === 'coaching') add('Coaching', p.topic || r.title, date, areasOfText([p.topic, p.hope].join(' ')), 0.6);
    });
    load('qipath.oracle.readings', []).filter(function (x) { return !x.user || x.user === user.id; }).forEach(function (x) {
      add('Qimen Oracle', x.q, x.castAt ? new Date(x.castAt).toISOString().slice(0, 10) : null, (TOPIC[x.area] || []).concat(areasOfText(x.q)), 1, !!x.protect);
    });
    var by = {};
    items.forEach(function (it) { it.areas.forEach(function (a) {
      var o = by[a] = by[a] || { key: a, weight: 0, count: 0, worry: 0, items: [] };
      o.weight += it.w / it.areas.length * (it.areas.length > 1 ? 1.5 : 1); o.count++; if (it.worry) o.worry++; o.items.push(it);
    }); });
    var A = global.QPBazi ? global.QPBazi.AREAS : [], label = function (k) { return ((A.filter(function (x) { return x.key === k; })[0]) || { label: k }).label; };
    var list = Object.keys(by).map(function (k) { var o = by[k]; o.weight = r1(o.weight); o.label = label(k);
      o.items.sort(function (a, b) { return String(b.date || '').localeCompare(String(a.date || '')); }); return o; })
      .sort(function (a, b) { return b.weight - a.weight; });
    var top = list.filter(function (o) { return o.weight >= 0.4; }).slice(0, 3);
    return { items: items, list: list, top: top, keys: top.map(function (o) { return o.key; }), total: items.length };
  }

  /* ---------------- Qi Zheng and He Luo, through the Combined reading ---------------- */
  var qzCache = { stamp: null, qz: null };
  function qzChart(user) {
    var stamp = user.id + JSON.stringify(user.birth);
    if (qzCache.stamp === stamp) return qzCache.qz;
    if (!global.QP_PLANETS) return null;                       // the planetary tables load on demand; Life Areas loads them first
    qzCache = { stamp: stamp, qz: safe(function () { return global.QPQiZheng.chart(user.birth, user.pillars.hourBranch); }) };
    return qzCache.qz;
  }
  function combined(user, year) {
    var M = global.QPCombined; if (!M) return null;
    var qz = qzChart(user);
    return safe(function () { return M.compute(user, year, qz); });
  }

  /* ---------------- Feng Shui of the user's own home ---------------- */
  function home(user) {
    var P = global.QPProperty, FS = global.QPFengShui; if (!P || !FS) return null;
    var prop = safe(function () { return P.primary(user.id); });
    if (!prop || prop.facingDegrees === undefined || prop.facingDegrees === null) return null;
    var natal = safe(function () { return FS.natalChart(prop.period, prop.facingDegrees, prop.fiveMode || 'period'); });
    if (!natal) return null;
    var rooms = (prop.plan && prop.plan.rooms) || [], roomAt = function (re) { var r = rooms.filter(function (x) { return re.test(x.label || ''); })[0]; return r ? r.sector : null; };
    return { prop: prop, natal: natal, bed: roomAt(/bed|master|sleep/i), door: roomAt(/door|entr|foyer/i) };
  }
  var STAR_AREAS = { 8: [['wealth', 1], ['finance', 1], ['career', 0.5]], 9: [['spouse', 0.5], ['marriage', 0.5], ['career', 0.5]], 1: [['career', 0.5], ['travel', 0.5]],
    4: [['education', 1], ['spouse', 0.5]], 6: [['career', 0.5], ['colleagues', 0.5], ['finance', 0.5]],
    2: [['health', -1]], 5: [['health', -1], ['wealth', -0.5]], 3: [['legal', -1], ['colleagues', -0.5]], 7: [['finance', -0.5], ['legal', -0.5]] };
  function fsNatal(user) {
    var H = home(user), FS = global.QPFengShui; if (!H) return {};
    var per = FS.currentPeriod(), timely = ({ 9: [9, 1, 8], 8: [8, 9, 1], 7: [7, 8, 9], 6: [6, 7, 8] })[per] || [per], out = {};
    var put = function (k, v, why) { (out[k] = out[k] || []).push({ v: v, why: why }); };
    var layers = safe(function () { return FS.sectorLayers(H.natal, new Date().getFullYear()); }) || [];
    var face = layers.filter(function (l) { return l.isFacing; })[0], sit = layers.filter(function (l) { return l.isSitting; })[0];
    if (face) { var w = face.natalWater, good = timely.indexOf(w) >= 0; put('wealth', good ? 1 : -0.5, 'the facing water star is ' + w + (good ? ', timely in Period ' + per : ', out of season')); put('finance', good ? 1 : -0.5, 'the facing water star is ' + w); }
    if (sit) { var m = sit.natalMountain, ok = timely.indexOf(m) >= 0; put('health', ok ? 1 : -0.5, 'the sitting mountain star is ' + m + (ok ? ', timely' : ', out of season')); put('relatives', ok ? 0.5 : -0.5, 'the sitting mountain star is ' + m); }
    if (H.natal.type === '上山下水') { put('wealth', -1, 'the house is 上山下水 (stars reversed)'); put('health', -1, 'the house is 上山下水'); }
    if (H.natal.type === '旺山旺向') { put('wealth', 1, 'the house is 旺山旺向'); put('health', 1, 'the house is 旺山旺向'); }
    if (H.bed) { var b = layers.filter(function (l) { return l.dir === H.bed; })[0];
      if (b) { var bm = b.natalMountain; if (timely.indexOf(bm) >= 0) put('health', 0.5, 'the bedroom (' + H.bed + ') has timely mountain star ' + bm); if (bm === 2 || bm === 5) put('health', -0.5, 'the bedroom (' + H.bed + ') has mountain star ' + bm); } }
    var res = {}; Object.keys(out).forEach(function (k) { var l = out[k]; res[k] = { score: clamp(l.reduce(function (s, x) { return s + x.v; }, 0), -2, 2), why: l.map(function (x) { return x.why; }).join('; ') + ' (' + (H.prop.name || 'your home') + ')' }; });
    return res;
  }
  function fsYear(user, year) {
    var H = home(user), FS = global.QPFengShui; if (!H) return {};
    var layers = safe(function () { return FS.sectorLayers(H.natal, year); }) || [], out = {};
    var spots = [['front door', H.door ? layers.filter(function (l) { return l.dir === H.door; })[0] : layers.filter(function (l) { return l.isFacing; })[0]],
      ['bedroom', H.bed ? layers.filter(function (l) { return l.dir === H.bed; })[0] : layers.filter(function (l) { return l.isSitting; })[0]]];
    spots.forEach(function (s) {
      var L = s[1]; if (!L) return;
      (STAR_AREAS[L.annual] || []).forEach(function (p) { var o = out[p[0]] = out[p[0]] || { score: 0, why: [] }; o.score += p[1] * (s[0] === 'bedroom' && p[0] === 'health' ? 1.5 : 1); o.why.push(year + ' star ' + L.annual + ' at the ' + s[0] + ' (' + L.dir + ')'); });
      (L.afflictions || []).forEach(function (a) { if (a.en === 'Five Yellow' || a.en === 'Year Breaker' || a.en === 'Tai Sui') { var o = out.health = out.health || { score: 0, why: [] }; o.score -= 0.5; o.why.push(a.en + ' ' + a.cn + ' at the ' + s[0]); } });
    });
    var res = {}; Object.keys(out).forEach(function (k) { res[k] = { score: clamp(out[k].score, -2, 2), why: out[k].why.join('; ') }; });
    return res;
  }

  /* ---------------- Face and Palm: the saved AI reading, read for tone per area ---------------- */
  var GOOD = /strong|good|favou?rab|prosper|abundan|fortunat|success|support|blessed|smooth|wealthy|healthy|harmon|lucky|gain|rise/i;
  var BAD = /weak|caution|challeng|difficult|loss|problem|strain|risk|conflict|setback|delay|ill|hardship|obstacle|struggle|careful|tension/i;
  function physio(user, kind) {
    var R = global.QPRecords; if (!R) return {};
    var rec = (safe(function () { return R.all(user.id); }) || []).filter(function (r) { return r.payload && r.payload.type === kind && r.ai; })[0];
    if (!rec) return {};
    var ai = rec.ai, text = typeof ai === 'string' ? ai : safe(function () { return JSON.stringify(ai); }) || '';
    var sent = text.replace(/\\n/g, ' ').split(/(?<=[.!?])\s+|","/), out = {};
    Object.keys(WORDS).forEach(function (k) {
      var g = 0, b = 0, hits = [];
      sent.forEach(function (s) { if (!WORDS[k].test(s)) return; var pg = GOOD.test(s), pb = BAD.test(s); if (pg) g++; if (pb) b++; if ((pg || pb) && hits.length < 1) hits.push(s.replace(/["{}\[\]]/g, '').slice(0, 140)); });
      if (g + b) out[k] = { score: clamp((g - b) * 0.75, -2, 2), why: (g > b ? 'leans good' : g < b ? 'leans hard' : 'mixed') + (hits[0] ? ': "' + hits[0] + '"' : '') };
    });
    return out;
  }

  /* ---------------- what the engine uses ---------------- */
  /** Natal supporting votes per area: { key: [{ src, name, w, score, why }] }. */
  function natal(user) {
    var out = {}, push = function (k, src, score, why) { if (score === null || score === undefined || isNaN(score)) return; (out[k] = out[k] || []).push({ src: src, name: NAME[src], w: W[src], score: r1(score), why: why }); };
    var M = combined(user, new Date().getFullYear());
    if (M && M.usedQiZheng) M.areas.forEach(function (a) { if (WORDS[a.key] && a.per.qz) push(a.key, 'qz', a.per.qz.v, a.per.qz.why); });
    var F = fsNatal(user); Object.keys(F).forEach(function (k) { push(k, 'fs', F[k].score, F[k].why); });
    ['face', 'palm'].forEach(function (kind) { var P = physio(user, kind); Object.keys(P).forEach(function (k) { push(k, kind, P[k].score, P[k].why); }); });
    return out;
  }
  /** Year supporting votes per area. */
  var yCache = {};
  function year(user, y) {
    var key = stamp(user) + '|' + y; if (yCache[key]) return yCache[key];
    var out = {}, push = function (k, src, score, why) { (out[k] = out[k] || []).push({ src: src, name: NAME[src], w: W[src], score: r1(score), why: why }); };
    var F = fsYear(user, y); Object.keys(F).forEach(function (k) { push(k, 'fs', F[k].score, F[k].why); });
    var M = combined(user, y), lk = M ? M.areas.filter(function (a) { return a.key === 'luck'; })[0] : null;
    if (lk && lk.per.hl && lk.per.hl.v) Object.keys(WORDS).forEach(function (k) { push(k, 'hl', lk.per.hl.v, lk.per.hl.why); });
    return (yCache[key] = out);
  }
  /** A short stamp of everything the sources depend on, so caches refresh when the user adds a home or a reading. */
  function stamp(user) {
    var R = global.QPRecords, P = global.QPProperty, n = R ? (safe(function () { return R.all(user.id).length; }) || 0) : 0;
    var pr = P ? safe(function () { var p = P.primary(user.id); return p ? p.id + ':' + p.facingDegrees + ':' + ((p.plan && p.plan.rooms) || []).length : ''; }) : '';
    return user.id + '|' + n + '|' + pr + '|' + (qzChart(user) ? 'qz' : '');
  }
  /** What feeds the readings, and what the user could add. */
  function inventory(user) {
    var R = global.QPRecords, recs = R ? safe(function () { return R.all(user.id); }) || [] : [];
    var has = function (t) { return recs.some(function (r) { return r.payload && r.payload.type === t && r.ai; }); };
    var H = home(user), C = concerns(user), ev = global.QPConverge ? global.QPConverge.events(user.id).length : 0, ck = global.QPConverge ? global.QPConverge.checkins(user.id).length : 0;
    return [
      { name: 'BaZi', role: 'core', on: true, what: 'birth chart, luck pillar, year and month pillars' },
      { name: 'Zi Wei', role: 'core', on: true, what: 'birth chart, decade, year and month palaces, 化忌 collisions' },
      { name: 'Qimen', role: 'core', on: true, what: 'Destiny chart, year and month plates' },
      { name: 'Qi Zheng', role: 'support', on: !!qzChart(user), w: W.qz, what: 'planets in each area\'s palace', need: 'loads with the planetary tables (births 1900 to 2100)' },
      { name: 'He Luo', role: 'support', on: true, w: W.hl, what: 'the current life period, as a light tilt on every area' },
      { name: 'Feng Shui', role: 'support', on: !!H, w: W.fs, what: H ? 'your home "' + (H.prop.name || 'primary') + '"' + (H.bed ? ', bedroom in ' + H.bed : '') + (H.door ? ', door in ' + H.door : '') : '', need: 'add your home with its facing direction under Space › Property, and mark the bedroom and front door on the Floor Plan', k: { s: 'chart', k: 'property' } },
      { name: 'Face reading', role: 'support', on: has('face'), w: W.face, what: 'your saved face reading', need: 'read your face photo with AI and save it', k: { s: 'chart', k: 'face' } },
      { name: 'Palm reading', role: 'support', on: has('palm'), w: W.palm, what: 'your saved palm reading', need: 'read your palm photos with AI and save it', k: { s: 'chart', k: 'palm' } },
      { name: 'Your questions', role: 'focus', on: C.total > 0, what: C.total + ' saved reading' + (C.total === 1 ? '' : 's') + ' or question' + (C.total === 1 ? '' : 's') + ' (forecasts, casts, Oracle)', need: 'ask the Oracle or save a Forecast, Yijing or Six Lines cast', k: { s: 'consult', k: 'oracle' } },
      { name: 'Life events', role: 'calibration', on: ev > 0, what: ev + ' dated event' + (ev === 1 ? '' : 's'), need: 'add dated life events on Birth Time', k: { s: 'chart', k: 'rectify' } },
      { name: 'Month check-ins', role: 'calibration', on: ck > 0, what: ck + ' check-in' + (ck === 1 ? '' : 's'), need: 'say how past months went on Accuracy', k: { s: 'chart', k: 'converge' } }
    ];
  }

  global.QPSources = { W: W, NAME: NAME, WORDS: WORDS, TOPIC: TOPIC, areasOfText: areasOfText, concerns: concerns, natal: natal, year: year, stamp: stamp,
    inventory: inventory, combined: combined, qzChart: qzChart, home: home, fsNatal: fsNatal, fsYear: fsYear, physio: physio };
})(typeof window !== 'undefined' ? window : globalThis);
