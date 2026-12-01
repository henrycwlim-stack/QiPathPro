/* QiPath Pro: the Qimen Planner.
 * Scans the hour charts ahead for ten manifesting protocols and for Seven Star path hours, ranked for the person: each
 * protocol leans on one of the app's manifestation goals (doors, stars, deities and stems that serve it), and an hour scores
 * higher when its best palace is one of the person's own destiny palaces (Chart › Qimen destiny), so the plan follows their
 * chart, not a generic one. Any proposal can be turned into a calendar event with an alert and a script.
 * The protocol names follow the themes of Joey Yap's QiMen Manifesting Academy; how each is read on the chart is QiPath's own.
 */
(function (global) {
  'use strict';
  var C = global.QPCore, S = global.QPSystems, A = global.QPAstro;
  var OUTER = [1, 2, 3, 4, 6, 7, 8, 9];

  // Each protocol: the manifestation goal that reads it, the destiny palace it leans on, and what the hour is for.
  var PROTOCOLS = [
    { key: 'cleansing', n: 1, label: 'Cleansing & Consecration', cn: '淨化', goal: 'release', life: 'subconscious', icon: '✧',
      what: 'Clear out what is finished and reset: tidy and cleanse the space, let go of old commitments, start clean.' },
    { key: 'spirituality', n: 2, label: 'Spirituality', cn: '靈性', goal: 'intuition', life: 'karmic', icon: '☯',
      what: 'Quiet practice and reflection on repeating patterns: meditation, journaling, acts of merit.' },
    { key: 'health', n: 3, label: 'Health', cn: '健康', goal: 'health', life: 'wellness', icon: '♡',
      what: 'Restore energy: rest, treatment, exercise, starting a better routine.' },
    { key: 'relationships', n: 4, label: 'Emotions & Relationships', cn: '情感', goal: 'relationships', life: 'relationships', icon: '☺',
      what: 'Mend and build connections: the honest talk, the date, the reconciliation.' },
    { key: 'support', n: 5, label: 'Support', cn: '貴人', goal: 'noble', life: 'destiny', icon: '✋',
      what: 'Ask for help from mentors, sponsors and allies, and build your team.' },
    { key: 'protection', n: 6, label: 'Protection', cn: '護身', goal: 'protection', life: 'risk', icon: '⛨',
      what: 'Safeguard what you have built: review risks, secure assets, set boundaries.' },
    { key: 'luck', n: 7, label: 'Luck', cn: '機運', goal: 'opportunity', life: 'destiny', icon: '☆',
      what: 'Put yourself in the way of opportunity: apply, pitch, show up where chances arise.' },
    { key: 'wisdom', n: 8, label: 'Wisdom', cn: '智慧', goal: 'wisdom', life: 'education', icon: '◉',
      what: 'Think, plan and decide: strategy sessions, study, big decisions.' },
    { key: 'wealth', n: 9, label: 'Wealth', cn: '財富', goal: 'wealth', life: 'wealth', icon: '¥',
      what: 'Money moves: sales, investments, negotiating pay, launching an offer.' },
    { key: 'visibility', n: 10, label: 'Visibility', cn: '聲名', goal: 'recognition', life: 'reputation', icon: '⌕',
      what: 'Be seen: publish, present, post, speak, meet the people who decide.' }
  ];
  function protocolOf(k) { return PROTOCOLS.filter(function (p) { return p.key === k; })[0] || null; }

  // The person's destiny palaces, by tag key: { key: { palace, dir, en, cn } }.
  function destinyTags(user) {
    var Q = global.QPQimen, out = {};
    try {
      var res = Q.chartFor('destiny', null, user.birth), dp = Q.destinyProfile(res, user), life = Q.lifePalaces(res.chart, dp, res.pillars);
      life.list.forEach(function (t) { if (!out[t.key]) out[t.key] = { palace: t.palace, dir: t.dir, en: t.en, cn: t.cn, name: t.name }; });
    } catch (e) { /* no birth data: plan without the destiny weighting */ }
    return out;
  }

  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function hourList(start, days, daytime) {
    var out = [], jd0 = A.gregToJD(start.y, start.m, start.d);
    for (var d = 0; d < days; d++) {
      var g = A.jdToGreg(jd0 + d), gy = g.y, gm = g.m, gd = Math.floor(g.d);
      for (var b = 0; b < 12; b++) {
        if (daytime && (b === 0 || b === 1 || b === 2)) continue;   // 23:00–04:59 left out
        var hh = b === 0 ? 23 : b * 2 - 1, bc = C.branchClock(gy, gm, gd, b), p = C.fourPillars(bc.y, bc.m, bc.d, bc.hour, bc.min);
        var range = C.clockRange(gy, gm, gd, b), m = /^(\d\d):(\d\d)–(\d\d):(\d\d)$/.exec(range) || [0, pad(hh), '00', pad((hh + 1) % 24), '59'];
        out.push({ y: gy, m: gm, d: gd, b: b, hour: hh, p: p, range: range, sh: +m[1], sm: +m[2], eh: +m[3], em: +m[4] });
      }
    }
    return out;
  }

  /**
   * Scan the hours from start for each chosen protocol and for the Seven Star path.
   * opts: { protocols: [keys], days, daytime, fav, per (proposals per protocol), stage ('activate' by default) }.
   */
  function scan(user, start, opts) {
    opts = opts || {};
    var Q = global.QPQimen, X = global.QPXiu, tags = destinyTags(user), stage = Q.stageOf(opts.stage || 'activate');
    var chosen = (opts.protocols && opts.protocols.length ? opts.protocols : PROTOCOLS.map(function (p) { return p.key; })).map(protocolOf).filter(Boolean);
    var per = opts.per || 3, now = Date.now(), byP = {}, seven = [];
    chosen.forEach(function (pr) { byP[pr.key] = []; });
    hourList(start, opts.days || 14, opts.daytime !== false).forEach(function (h) {
      var endMs = new Date(h.y, h.m - 1, h.d, h.eh, h.em).getTime() + (h.eh < h.sh ? 864e5 : 0);
      if (endMs < now) return;                                             // hours already gone
      if (S.disharmony(h.p.day.stem, h.p.hour.stem, h.p.hour.branch)) return;  // Five Disharmony hours are left out
      var chart = S.qimen(h.p), forms = S.formations(h.p, h.m);
      // Joey Yap's 7 Star levels for this double-hour, if the person entered them: { palaceNumber: 0..7 }, 0 = no star.
      var lv = opts.levels ? opts.levels(h.y, h.m, h.d, h.b) : null;
      chosen.forEach(function (pr) {
        var goal = Q.goalOf(pr.goal), best = null;
        OUTER.forEach(function (n) {
          var r = Q.manifestScore(chart, forms, n, goal, stage, opts.fav);
          if (!r) return;
          var bonus = 0, mine = [];
          var t = tags[pr.life];
          if (t && t.palace === n) { bonus += 2; mine.push('your ' + t.en + ' palace (' + t.cn + ')'); }
          if (tags.destiny && tags.destiny.palace === n && pr.life !== 'destiny') { bonus += 1; mine.push('your Destiny palace (命宮)'); }
          // A high 7 Star level means strong Deity backing; level 0 (no Dipper star) or a low level means more friction.
          if (lv && lv[n] !== undefined) { bonus += (lv[n] - 3.5) * 0.8; mine.unshift('Joey\'s 7 Star level ' + lv[n] + (lv[n] >= 5 ? ' (strong backing)' : lv[n] <= 2 ? ' (weak backing)' : '')); }
          var s = r.score + bonus;
          if (!best || s > best.s) best = { s: s, r: r, mine: mine };
        });
        if (!best || best.r.fit < 60) return;
        var good = forms.filter(function (f) { return f.category === 'auspicious' && (f.palaces || []).indexOf(best.r.num) >= 0; });
        byP[pr.key].push({ kind: 'protocol', protocol: pr.key, level: lv ? lv[best.r.num] : null, y: h.y, m: h.m, d: h.d, b: h.b, hour: h.hour, range: h.range, sh: h.sh, sm: h.sm, eh: h.eh, em: h.em,
          dayPillar: h.p.day.cn, hourPillar: h.p.hour.cn, num: best.r.num, back: best.r.back, face: best.r.face, door: best.r.palace.gate, star: best.r.palace.starCn,
          deity: best.r.palace.spirit, stem: best.r.palace.heavenStemCn, fit: best.r.fit, grade: best.r.grade, score: Math.round(best.s * 10) / 10,
          why: best.mine.concat(best.r.why), warn: best.r.warn, formations: good.map(function (f) { return { id: f.id, name: f.name, en: f.en || '' }; }) });
      });
      // Seven Star path: the Dipper route across this plate, with no void step and a calm plate.
      if (opts.seven !== false && X && X.sevenStars && !chart.meta.fanYin && !chart.meta.fuYin) {
        var sv = X.sevenStars(chart, forms, opts.fav);
        // Hostile structures touch most palaces of most hours, so they cost points rather than rule an hour out. At most one
        // step may be void, and the strongest step, where the intention is stated, must be clean.
        var isHostile = function (n) { return forms.some(function (f) { return f.category === 'hostile' && (f.palaces || []).indexOf(n) >= 0; }); };
        // With Joey's levels entered, the intention is stated at the clean step with the highest level instead.
        var strongest = sv.strongest, lvBonus = 0;
        if (lv) {
          var top = sv.steps.filter(function (x) { return x.num && x.num !== 5 && !x.isEmpty && !isHostile(x.num) && lv[x.num] !== undefined; })
            .sort(function (a, b) { return lv[b.num] - lv[a.num] || b.quality - a.quality; })[0];
          if (top) { strongest = top; lvBonus = (lv[top.num] - 3.5) * 0.6; }
        }
        if (sv.blocked <= 1 && strongest && !isHostile(strongest.num)) {
          var steps = sv.steps.filter(function (x) { return x.num && x.num !== 5; }), avg = steps.reduce(function (a, x) { return a + x.quality; }, 0) / Math.max(1, steps.length);
          var hostile = steps.filter(function (x) { return isHostile(x.num); }).length;
          seven.push({ kind: 'seven', y: h.y, m: h.m, d: h.d, b: h.b, hour: h.hour, range: h.range, sh: h.sh, sm: h.sm, eh: h.eh, em: h.em,
            dayPillar: h.p.day.cn, hourPillar: h.p.hour.cn, route: sv.steps, strongest: strongest, voidSteps: sv.blocked, hostileSteps: hostile,
            levels: lv || null, score: Math.round((avg - 1.5 * sv.blocked - 0.3 * hostile + lvBonus) * 10) / 10 });
        }
      }
    });
    // Best first; at most one proposal per day for each protocol, so the plan spreads out.
    var pick = function (list, n) {
      list.sort(function (a, b) { return b.score - a.score; });
      var seen = {}, out = [];
      list.forEach(function (x) { var k = x.y + '-' + x.m + '-' + x.d; if (out.length < n && !seen[k]) { seen[k] = 1; out.push(x); } });
      return out.sort(function (a, b) { return (a.y - b.y) || (a.m - b.m) || (a.d - b.d) || (a.sh - b.sh); });
    };
    var res = { tags: tags, stage: stage, protocols: chosen.map(function (pr) { return { protocol: pr, list: pick(byP[pr.key], per) }; }), seven: pick(seven, opts.sevenPer || 4) };
    return res;
  }

  /* ---------------- scripts and calendar events ---------------- */
  function scriptFor(prop, user) {
    var Q = global.QPQimen, pr = protocolOf(prop.protocol);
    if (prop.kind === 'seven') {
      var lines = ['Seven Star path · ' + prop.range + ' (' + prop.hourPillar + ' hour)', '',
        'Before the window: clear the space, switch off interruptions and settle your breathing.',
        'Walk or turn to each direction in order, pausing for three breaths at each, and hold your intention:'];
      prop.route.forEach(function (s) { lines.push(s.step + '. ' + s.dipper + ' (' + s.star + ') — ' + (s.dir || 'Centre') + (s.gate ? ', ' + s.gate : '')); });
      if (prop.strongest) lines.push('', 'End at the strongest step, ' + prop.strongest.dir + ' (' + prop.strongest.dipper + '), and state your intention there in one sentence.');
      lines.push('', 'Afterwards, take one concrete step toward the intention inside the same window.');
      return lines.join('\n');
    }
    var dt = { y: prop.y, m: prop.m, d: prop.d, hour: prop.hour, min: 30 }, plan = null;
    try { plan = Q.manifestPlan(dt, prop.num, prop.formations[0] || null, null, { goal: pr.goal, stage: 'activate' }); } catch (e) { plan = null; }
    var head = 'Protocol ' + pr.n + ' · ' + pr.label + ' · ' + prop.range + ' (' + prop.hourPillar + ' hour)\n' +
      'Sit with your back to ' + prop.back + ' and face ' + prop.face + ' (' + prop.door + ', ' + prop.star + ', ' + prop.deity + ').\n' +
      (prop.formations.length ? 'Formation: ' + prop.formations.map(function (f) { return f.name; }).join(', ') + '.\n' : '') + '\n';
    return head + (plan && plan.script ? plan.script : pr.what);
  }

  function eventFrom(prop, user, alertMin) {
    var pr = prop.kind === 'protocol' ? protocolOf(prop.protocol) : null;
    var start = new Date(prop.y, prop.m - 1, prop.d, prop.sh, prop.sm), end = new Date(prop.y, prop.m - 1, prop.d, prop.eh, prop.em);
    if (end <= start) end = new Date(end.getTime() + 864e5);
    return { id: 'ev' + start.getTime().toString(36) + (pr ? pr.key : 'seven'), kind: prop.kind, protocol: prop.protocol || null,
      title: pr ? 'Qimen ' + pr.label + ' (' + pr.cn + ')' : 'Seven Star path (七星)', start: start.getTime(), end: end.getTime(), range: prop.range,
      where: prop.kind === 'protocol' ? 'Back to ' + prop.back + ', facing ' + prop.face : 'Route: ' + prop.route.map(function (s) { return s.dir || 'Centre'; }).join(' → '),
      script: scriptFor(prop, user), alert: alertMin === undefined ? 15 : alertMin, created: Date.now() };
  }

  // iCalendar text for one or more events, with an alarm each. Times are floating local times, as the plan was cast.
  function icsEsc(s) { return String(s || '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n'); }
  function icsTime(ms) { var d = new Date(ms); return d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()) + 'T' + pad(d.getHours()) + pad(d.getMinutes()) + '00'; }
  function fold(line) { var out = [], s = line; while (s.length > 74) { out.push(s.slice(0, 74)); s = ' ' + s.slice(74); } out.push(s); return out.join('\r\n'); }
  function ics(events) {
    var stamp = new Date(), st = stamp.getUTCFullYear() + pad(stamp.getUTCMonth() + 1) + pad(stamp.getUTCDate()) + 'T' + pad(stamp.getUTCHours()) + pad(stamp.getUTCMinutes()) + '00Z';
    var L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//QiPath Pro//Qimen Planner//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH'];
    events.forEach(function (e) {
      L.push('BEGIN:VEVENT', 'UID:' + e.id + '@qipath.pro', 'DTSTAMP:' + st, 'DTSTART:' + icsTime(e.start), 'DTEND:' + icsTime(e.end),
        fold('SUMMARY:' + icsEsc(e.title)), fold('LOCATION:' + icsEsc(e.where)), fold('DESCRIPTION:' + icsEsc(e.script)));
      if (e.alert >= 0) L.push('BEGIN:VALARM', 'ACTION:DISPLAY', fold('DESCRIPTION:' + icsEsc(e.title + ' starts' + (e.alert ? ' in ' + e.alert + ' minutes' : ' now'))), 'TRIGGER:-PT' + (e.alert || 0) + 'M', 'END:VALARM');
      L.push('END:VEVENT');
    });
    L.push('END:VCALENDAR');
    return L.join('\r\n') + '\r\n';
  }

  global.QPPlanner2 = { PROTOCOLS: PROTOCOLS, protocolOf: protocolOf, destinyTags: destinyTags, scan: scan, scriptFor: scriptFor, eventFrom: eventFrom, ics: ics };
})(typeof window !== 'undefined' ? window : globalThis);
