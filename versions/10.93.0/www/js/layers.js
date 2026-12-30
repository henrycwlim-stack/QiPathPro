/* QiPath Pro: promise, activation, trigger (命 · 運 · 歲).
 * The practitioner's rule for calling an event: it needs all three layers.
 *  - Promise: the birth charts allow it. The natal reading of the area (BaZi, Zi Wei and Qimen Destiny averaged).
 *  - Activation: the current period switches it on. The BaZi luck pillar and the Zi Wei decade (大限), each read for the
 *    area as if it were its own chart, averaged.
 *  - Trigger: the year, then the month, sets it off. The Convergence call for the area (BaZi, Zi Wei and Qimen together,
 *    with the user's calibration weights).
 * A year or month trigger is "predicted" when promise and activation both stand behind it, "possible" when neither is
 * against it, and "discounted" when the natal chart or the period works against it. Discounting a trigger with nothing
 * behind it is what cuts false alarms most.
 * All three layers use the same -3..+3 area scale. Thresholds: the promise denies a direction at -1 or below, supports
 * it at +0.5 or above; the activation likewise supports it at +0.5 and opposes it at -1. A call from one system alone
 * is never more than possible. These thresholds are the app's own.
 */
(function (global) {
  'use strict';
  function safe(fn) { try { return fn(); } catch (e) { return null; } }
  function byKey(list) { var o = {}; (list || []).forEach(function (x) { o[x.key] = x; }); return o; }
  function r1(v) { return Math.round(v * 10) / 10; }
  function mean(a) { return a.length ? a.reduce(function (s, v) { return s + v; }, 0) / a.length : 0; }

  var cache = { stamp: null, promise: null, act: {} };
  function stampOf(user) { return user.id + '|' + JSON.stringify(user.birth) + user.gender + (global.QPSources ? '|' + global.QPSources.stamp(user) : ''); }

  /** Natal promise per area: { key: { score, per: { BaZi, Zi Wei, Qimen } } }. */
  function promise(user) {
    if (cache.stamp !== stampOf(user)) cache = { stamp: stampOf(user), promise: null, act: {} };
    if (cache.promise) return cache.promise;
    var B = global.QPBazi, F = global.QPFib, Q = global.QPQimen;
    var src = [['BaZi', byKey(safe(function () { return B.areasNatal(user); }))], ['Zi Wei', byKey(safe(function () { return F.zwdsAreasNatal(user); }))],
      ['Qimen', byKey(safe(function () { return Q.areasDestiny(Q.chartFor('destiny', null, user.birth), user); }))]];
    // Supporting sources (Qi Zheng, Feng Shui of the home, Face and Palm readings) join at their own lower weights.
    var ex = global.QPSources ? safe(function () { return global.QPSources.natal(user); }) || {} : {};
    var out = {};
    B.AREAS.forEach(function (A) {
      var per = {}, num = 0, den = 0, support = [];
      src.forEach(function (s) { var x = s[1][A.key]; if (x) { per[s[0]] = x.score; num += x.score; den += 1; } });
      (ex[A.key] || []).forEach(function (x) { num += x.w * x.score; den += x.w; support.push(x); });
      out[A.key] = { score: r1(den ? num / den : 0), per: per, support: support };
    });
    return (cache.promise = out);
  }

  /** Activation for the year: the luck pillar governing mid-year and the Zi Wei decade, per area. */
  function activation(user, year) {
    promise(user);
    if (cache.act[year]) return cache.act[year];
    var B = global.QPBazi, F = global.QPFib, bf = safe(function () { return F.bazi(user); }), mid = year + '-07-01';
    var luck = bf ? bf.luck.filter(function (x) { return x.start <= mid && mid < x.end; })[0] : null;
    var bz = luck ? byKey(safe(function () { return B.areasMonth(user, luck.pillar); })) : {};
    var zw = byKey(safe(function () { return F.zwdsAreasDecade(user, year); }));
    var out = { luck: luck ? luck.pillar.cn : null, decade: null };
    var dec = safe(function () { var age = year - user.pillars.solarYear + 1;
      return global.QPSystems.zwdsDecades(user.zwds, user.pillars.year.stem, user.gender).decades.filter(function (x) { return age >= x.from && age <= x.to; })[0]; });
    if (dec) out.decade = dec.palace.name + ' ' + dec.palace.stemCn + dec.palace.branchCn;
    out.areas = {};
    B.AREAS.forEach(function (A) {
      var per = {}, v = [];
      if (bz[A.key]) { per.BaZi = bz[A.key].score; v.push(bz[A.key].score); }
      if (zw[A.key]) { per['Zi Wei'] = zw[A.key].score; v.push(zw[A.key].score); }
      out.areas[A.key] = { score: r1(mean(v)), per: per };
    });
    return (cache.act[year] = out);
  }

  /** Judge one trigger (a Convergence area entry) against the promise and activation behind it. */
  function judge(trig, P, Ac, yearTrig) {
    var d = trig.lean;
    if (!d) return null;
    var p = d * P.score, a = d * Ac.score;
    if (yearTrig && yearTrig.lean === -d) return { status: 'Discounted', d: d, why: ['the year leans the other way'], p: P.score, a: Ac.score };
    var why = [], status;
    var pDeny = p <= -1, pOk = p >= 0.5, aOk = a >= 0.5, aOpp = a <= -1;
    var lean = function (v) { return (v > 0 ? 'leans good' : 'leans hard') + ' here (' + (v > 0 ? '+' : '') + v + ')'; };
    if (pDeny) why.push('the birth chart ' + lean(P.score) + ', against this call');
    if (aOpp) why.push('the current luck period ' + lean(Ac.score) + ', against this call');
    if (pDeny || aOpp) status = 'Discounted';
    else if (pOk && aOk) { status = 'Predicted'; why.push('the birth chart allows it and the period switches it on'); }
    else { status = 'Possible'; why.push(!pOk && !aOk ? 'neither the birth chart nor the period is strongly behind it' : !pOk ? 'the period switches it on, but the birth chart is neutral' : 'the birth chart allows it, but the period is neutral'); }
    return { status: status, d: d, why: why, p: P.score, a: Ac.score };
  }

  /** Layered calls for a Convergence build (QPConverge.build): each year and month area with a lean gets a status. */
  function apply(user, B) {
    var P = promise(user), out = { promise: P, years: [], months: [] };
    B.years.forEach(function (Y) {
      var Ac = activation(user, Y.year);
      out.years.push({ year: Y.year, luck: Ac.luck, decade: Ac.decade, activation: Ac.areas,
        calls: Y.areas.map(function (a) { var j = judge(a, P[a.key], Ac.areas[a.key], null); if (!j) return null;
          if (j.status === 'Predicted' && !(a.state === 'All three' || a.state === 'Two of three')) { j.status = 'Possible'; j.why = ['the birth chart and the period are behind it, but only one system calls it']; }
          return Object.assign({ key: a.key, label: a.label, state: a.state, confidence: a.confidence }, j); }).filter(Boolean) });
    });
    B.months.forEach(function (M) {
      var Ac = activation(user, M.y), Y = B.years.filter(function (y) { return y.year === M.y; })[0] || null;
      out.months.push({ ym: M.ym, label: M.label, pillar: M.pillar,
        calls: M.areas.map(function (a) {
          var yt = Y ? Y.areas.filter(function (x) { return x.key === a.key; })[0] : null;
          var j = judge(a, P[a.key], Ac.areas[a.key], yt); if (!j) return null;
          if (j.status === 'Predicted' && !(a.state === 'All three' || a.state === 'Two of three')) { j.status = 'Possible'; j.why = ['the birth chart and the period are behind it, but only one system calls it']; }   // one system alone is not a trigger
          if (j.status === 'Predicted' && yt && yt.lean === j.d) j.why.push('the year points the same way');
          return Object.assign({ key: a.key, label: a.label, state: a.state, confidence: a.confidence }, j);
        }).filter(Boolean) });
    });
    var count = function (l, s) { return l.reduce(function (n, x) { return n + x.calls.filter(function (c) { return c.status === s; }).length; }, 0); };
    out.summary = { predicted: count(out.months, 'Predicted'), possible: count(out.months, 'Possible'), discounted: count(out.months, 'Discounted') };
    return out;
  }

  global.QPLayers = { promise: promise, activation: activation, judge: judge, apply: apply };
})(typeof window !== 'undefined' ? window : globalThis);
