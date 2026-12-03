/*
 * QiPath Pro: Together synastry (合盤) — BaZi, Zi Wei and Qimen read across two charts.
 *
 *  Module A  BaZi elemental and potency engine: the Day-branch (spouse palace) relation, cross-pillar resonance,
 *            Water–Fire balance (水火既济) from element shares and season, and the sensual symbolic stars
 *            (Peach Blossom 桃花, the Bathing phase 沐浴, Red Phoenix 紅鸞 and Celestial Joy 天喜) across the charts.
 *  Module B  Zi Wei bedroom and psychological engine: Life, Spouse and Children palaces, and the birth-year four
 *            transformations (四化) with where they land, read for pleasure, control, grace and sore points.
 *  Module C  Qimen encounter engine: the natal Day-stem relation, and a live hour-chart gate for a chosen moment
 *            (the Harmony 六合 palace, the Kan palace, the doors, void 空亡 and tomb 入墓) giving Go, Caution or Defer.
 *  Composite scores (0–100), conflict flags, the somatic playbook (Module D) for each partner, shared techniques,
 *  and the two years ahead month by month.
 *
 * Every finding is { h, c, p, tone }: a plain-English client line and a practitioner note, as in js/insights.js.
 * The intimacy parts are produced only when the caller asks (adults, partners, opt-in); the app enforces that.
 * Acupoint locations follow standard TCM references; touch, not needling. Daoist sexual practice is traditional:
 * where modern evidence exists (pelvic-floor training, clitoral stimulation, slow breathing) the text says so, and
 * where it does not (retaining semen to conserve essence) it says that too.
 */
(function (global) {
  'use strict';
  var C = global.QPCore;
  function mod(a, n) { return ((a % n) + n) % n; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function r1(x) { return Math.round(x * 10) / 10; }
  function list(a) { a = (a || []).filter(Boolean); return a.length < 2 ? (a[0] || '') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]; }
  function cap(t) { return t ? t.charAt(0).toUpperCase() + t.slice(1) : t; }
  function item(h, c, p, tone) { return { h: h, c: [].concat(c || []).filter(Boolean), p: [].concat(p || []).filter(Boolean), tone: tone || '' }; }
  function safe(f, d) { try { var v = f(); return v == null ? d : v; } catch (e) { return d; } }

  var EL = ['Wood', 'Fire', 'Earth', 'Metal', 'Water'], ELC = ['木', '火', '土', '金', '水'];
  var PIN = ['Zi', 'Chou', 'Yin', 'Mao', 'Chen', 'Si', 'Wu', 'Wei', 'Shen', 'You', 'Xu', 'Hai'];
  var SPIN = ['Jia', 'Yi', 'Bing', 'Ding', 'Wu', 'Ji', 'Geng', 'Xin', 'Ren', 'Gui'];
  function bn(b) { return C.BRANCHES[b] + ' ' + PIN[b]; }
  function sn(s) { return C.STEMS[s] + ' ' + SPIN[s]; }
  var PIL = ['year', 'month', 'day', 'hour'], PLBL = { year: 'Year', month: 'Month', day: 'Day', hour: 'Hour' }, PW = { year: 1, month: 2, day: 3, hour: 1.5 };
  var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  function md(s) { var d = String(s || '').split('-'); return d.length === 3 ? MON[+d[1] - 1] + ' ' + (+d[2]) : s; }

  /* ---------------- branch relations ---------------- */
  var UNION = { 0: 1, 1: 0, 2: 11, 11: 2, 3: 10, 10: 3, 4: 9, 9: 4, 5: 8, 8: 5, 6: 7, 7: 6 };
  var UNION_EL = { '0-1': 2, '2-11': 0, '3-10': 1, '4-9': 3, '5-8': 4, '6-7': 1 };
  var TRIADS = [[[8, 0, 4], 4], [[11, 3, 7], 0], [[2, 6, 10], 1], [[5, 9, 1], 3]];
  var HARM = { 0: 7, 7: 0, 1: 6, 6: 1, 2: 5, 5: 2, 3: 4, 4: 3, 8: 11, 11: 8, 9: 10, 10: 9 };
  var DESTR = { 0: 9, 9: 0, 1: 4, 4: 1, 2: 11, 11: 2, 3: 6, 6: 3, 5: 8, 8: 5, 7: 10, 10: 7 };
  var PUNISH = [[2, 5, 8], [1, 10, 7], [0, 3]], SELF_P = [4, 6, 9, 11];
  var KIND = {
    union: { cn: '六合', en: 'Six Combination (Liu He)', mag: 3, harm: 2 }, triad: { cn: '三合', en: 'Three Harmony (San He)', mag: 2, harm: 1.5 },
    mirror: { cn: '同支', en: 'mirror (same branch)', mag: 1, harm: 0.5 }, clash: { cn: '沖', en: 'Clash (Chong)', mag: 1, harm: -3 },
    harm: { cn: '害', en: 'Harm (Hai)', mag: -1, harm: -2 }, punish: { cn: '刑', en: 'Punishment (Xing)', mag: 0, harm: -1.5 },
    destruction: { cn: '破', en: 'Destruction (Po)', mag: 0, harm: -1 }
  };
  function rels(x, y) {
    var out = [];
    if (x === y) { out.push('mirror'); if (SELF_P.indexOf(x) >= 0) out.push('punish'); return out; }
    if (UNION[x] === y) out.push('union');
    if (TRIADS.some(function (t) { return t[0].indexOf(x) >= 0 && t[0].indexOf(y) >= 0; })) out.push('triad');
    if (mod(x + 6, 12) === y) out.push('clash');
    if (HARM[x] === y) out.push('harm');
    if (PUNISH.some(function (g) { return g.indexOf(x) >= 0 && g.indexOf(y) >= 0; })) out.push('punish');
    if (DESTR[x] === y) out.push('destruction');
    return out;
  }
  function relName(k, x, y) { var K = KIND[k]; return C.BRANCHES[x] + C.BRANCHES[y] + ' ' + K.cn + ' ' + K.en; }
  function unionEl(x, y) { var k = Math.min(x, y) + '-' + Math.max(x, y); return UNION_EL[k]; }
  var STEM_UNION = { 0: 5, 5: 0, 1: 6, 6: 1, 2: 7, 7: 2, 3: 8, 8: 3, 4: 9, 9: 4 };
  function stemRel(a, b) {
    var ea = C.STEM_ELEM[a], eb = C.STEM_ELEM[b];
    if (STEM_UNION[a] === b) return 'combine';
    if (ea === eb) return 'same';
    if (C.produces(eb, ea)) return 'fedBy';
    if (C.produces(ea, eb)) return 'feeds';
    if (C.controls(ea, eb)) return 'controls';
    return 'controlledBy';
  }
  function season(b) { return [2, 3, 4].indexOf(b) >= 0 ? 'Spring' : [5, 6, 7].indexOf(b) >= 0 ? 'Summer' : [8, 9, 10].indexOf(b) >= 0 ? 'Autumn' : 'Winter'; }
  function gname(x) { return x.name || (x.gender === 'M' ? 'Partner A' : 'Partner B'); }

  /* ================= Module A: BaZi elemental and potency ================= */
  function charsOf(x, e) {
    var p = x.pillars, out = [], hid = [];
    PIL.forEach(function (k) {
      if (C.STEM_ELEM[p[k].stem] === e) out.push(C.STEMS[p[k].stem] + ' (' + PLBL[k] + ' stem)');
      if (C.BRANCH_ELEM[p[k].branch] === e) out.push(C.BRANCHES[p[k].branch] + ' (' + PLBL[k] + ' branch)');
      (C.HIDDEN[p[k].branch] || []).slice(1).forEach(function (s) { if (C.STEM_ELEM[s] === e) hid.push('hidden ' + C.STEMS[s] + ' in ' + C.BRANCHES[p[k].branch]); });
    });
    return { visible: out, hidden: hid };
  }
  function potency(x) {
    var D = x.deep, sh = D.shares, dm = x.pillars.day.stem, de = D.dayMasterElem, mb = x.pillars.month.branch, sea = season(mb);
    var water = sh[4], fire = sh[1], wood = sh[0];
    var stamina = water >= 25 || (D.strong && water >= 15) ? 'high' : water < 10 ? 'low' : 'moderate';
    var spark = fire >= 22 || fire + wood >= 45 ? 'fast' : fire < 12 && wood < 20 ? 'slow' : 'steady';
    var state = '';
    if (de === 1 && (water >= 30 || ((sea === 'Autumn' || sea === 'Winter') && fire < 20))) state = 'cooled';
    else if (de === 1 && fire >= 30 && water < 10) state = 'blazing';
    else if (de === 0 && water < 10 && fire >= 15) state = 'dry';
    else if (de === 4 && water >= 35) state = 'flooded';
    else if (de === 4 && fire >= 25) state = 'warmed';
    var wc = charsOf(x, 4), fc = charsOf(x, 1), oc = charsOf(x, 0);
    return { x: x, name: gname(x), dm: dm, de: de, strong: D.strong, sh: sh, water: water, fire: fire, wood: wood, season: sea, mb: mb, stamina: stamina, spark: spark, state: state, wc: wc, fc: fc, oc: oc };
  }
  function potencyLine(P) {
    var who = P.name, dmTxt = sn(P.dm) + ' ' + EL[P.de];
    var st = { cooled: dmTxt + ' Day Master, cooled by Water', blazing: dmTxt + ' Day Master, burning hot', dry: dmTxt + ' Day Master, short of Water', flooded: dmTxt + ' Day Master, over-full of Water', warmed: dmTxt + ' Day Master, warmed by Fire' }[P.state] || dmTxt + ' Day Master';
    var c = who + ' (' + st + ', born in ' + P.season + ', ' + bn(P.mb) + ' month): ';
    c += P.stamina === 'high' ? 'Water — stamina and physical staying power (精 Jing) — is strong: high endurance and a steady libido. '
      : P.stamina === 'low' ? 'Water is scarce, so energy can run out faster and the body may need a longer, warmer build-up for full readiness (including lubrication). '
      : 'Water is moderate: reasonable stamina when rested. ';
    c += P.spark === 'fast' ? 'Fire and Wood are high: quick to ignite emotionally and through the senses.'
      : P.spark === 'slow' ? 'Fire is low: arousal builds slowly and benefits from warmth, visual cues and active stimulation from the partner.'
      : 'Fire is moderate: arousal builds at a steady pace.';
    if (P.state === 'cooled') c += ' The Day Master itself is cooled, so warmth and active ignition from the partner matter more than usual.';
    if (P.state === 'blazing' || P.state === 'dry') c += ' The chart runs hot and dry, so it can burn out: pace and cooling matter.';
    var p = who + ': Water ' + P.water + '% (' + (P.wc.visible.concat(P.wc.hidden).join(', ') || 'none') + '); Fire ' + P.fire + '% (' + (P.fc.visible.concat(P.fc.hidden).join(', ') || 'none') + '); Wood ' + P.wood + '% (' +
      (P.oc.visible.join(', ') || 'none') + '). Day Master ' + (P.strong ? 'strong' : 'weak') + '. Stamina read from Water and strength; arousal speed from Fire and Wood.';
    return { c: c, p: p };
  }
  function shensha(x, y) {
    var B = global.QPBazi, p = x.pillars, q = y.pillars, own = PIL.map(function (k) { return p[k].branch; }), oth = PIL.map(function (k) { return q[k].branch; });
    var peach = [B.PEACH[B.triadKey(p.year.branch)], B.PEACH[B.triadKey(p.day.branch)]].filter(function (v, i, a) { return a.indexOf(v) === i; });
    var zheng = own.filter(function (b, i) { return [0, 3, 6, 9].indexOf(b) >= 0 && own.indexOf(b) === i; });
    var muyu = null; for (var b = 0; b < 12; b++) if (B.stageOf(p.day.stem, b).cn === '沐浴') muyu = b;
    var hl = mod(3 - p.year.branch, 12), tx = mod(hl + 6, 12);
    function where(arr, br) { return PIL.filter(function (k, i) { return arr[i] === br; }).map(function (k) { return PLBL[k]; }); }
    return {
      peach: peach, peachOwn: peach.filter(function (b) { return own.indexOf(b) >= 0; }), peachInOther: peach.filter(function (b) { return oth.indexOf(b) >= 0; }).map(function (b) { return { b: b, at: where(oth, b) }; }),
      zheng: zheng, muyu: muyu, muyuOwn: where(own, muyu), muyuOther: where(oth, muyu), hl: hl, tx: tx,
      romanceOther: [[hl, '紅鸞 Red Phoenix'], [tx, '天喜 Celestial Joy']].filter(function (r) { return oth.indexOf(r[0]) >= 0; }).map(function (r) { return r[1] + ' ' + C.BRANCHES[r[0]] + ' (' + where(oth, r[0]).join(', ') + ')'; })
    };
  }
  function moduleA(a, b) {
    var pa = a.pillars, pb = b.pillars, A = gname(a), Bn = gname(b), items = [], mag = 0, harmony = 0;
    // (1) Day pillar synastry
    var dr = rels(pa.day.branch, pb.day.branch);
    dr.forEach(function (k) { mag += KIND[k].mag * 3; harmony += KIND[k].harm * 3; });
    var dline = dr.length ? dr.map(function (k) { return relName(k, pa.day.branch, pb.day.branch); }).join(' + ') : 'no classical relation';
    var dc = dr.indexOf('union') >= 0 ? bn(pa.day.branch) + ' + ' + bn(pb.day.branch) + ' is a Six Combination (六合): your spouse palaces bind directly. This is the classic high-magnetism pairing — a natural bodily rhythm, strong comfort with each other\'s touch and instinctive closeness in bed.'
      : dr.indexOf('triad') >= 0 ? 'Your spouse palaces (' + bn(pa.day.branch) + ', ' + bn(pb.day.branch) + ') belong to the same Three Harmony frame: you work as a team in daily life and in bed, with easy, cooperative chemistry.'
      : dr.indexOf('clash') >= 0 ? 'Your spouse palaces clash (' + bn(pa.day.branch) + ' against ' + bn(pb.day.branch) + '): strong physical heat that is often strongest after friction, but it swings. Expect intensity, not steadiness.'
      : dr.indexOf('harm') >= 0 ? 'Your spouse palaces harm each other (' + bn(pa.day.branch) + '–' + bn(pb.day.branch) + '): small unspoken mismatches in what each of you wants build up quietly.'
      : dr.indexOf('mirror') >= 0 ? 'You share the same spouse-palace branch (' + bn(pa.day.branch) + '): very similar rhythms and habits — comfortable, sometimes too familiar.'
      : 'Your spouse palaces (' + bn(pa.day.branch) + ', ' + bn(pb.day.branch) + ') neither bind nor clash: chemistry here is built through the other pillars and through what you do.';
    if (dr.indexOf('punish') >= 0 && dr.indexOf('union') >= 0) dc += ' The same pair also carries a Punishment (刑), so the bond is strong but can turn possessive.';
    items.push(item('Day pillar synastry — the spouse palace (日支)', dc, ['Day branches: ' + A + ' ' + bn(pa.day.branch) + ', ' + Bn + ' ' + bn(pb.day.branch) + ' → ' + dline + '.' +
      (dr.indexOf('union') >= 0 ? ' The combination transforms towards ' + EL[unionEl(pa.day.branch, pb.day.branch)] + '.' : '') + ' The Day branch is the spouse palace and the body in intimacy; it carries triple weight in the scores.'],
      dr.indexOf('union') >= 0 || dr.indexOf('triad') >= 0 ? 'good' : dr.indexOf('clash') >= 0 || dr.indexOf('harm') >= 0 ? 'caution' : ''));
    // Cross-pillar resonance
    var cross = [], hasClash = false;
    PIL.forEach(function (ka) {
      PIL.forEach(function (kb) {
        if (ka === 'day' && kb === 'day') return;
        var r = rels(pa[ka].branch, pb[kb].branch).filter(function (k) { return k !== 'destruction'; });
        r.forEach(function (k) {
          var w = (PW[ka] + PW[kb]) / 4;
          mag += KIND[k].mag * w * 0.6; harmony += KIND[k].harm * w * 0.6;
          if (k === 'clash' && (ka === 'day' || kb === 'day')) hasClash = true;
          cross.push({ ka: ka, kb: kb, k: k, line: A + '\'s ' + PLBL[ka] + ' ' + bn(pa[ka].branch) + ' × ' + Bn + '\'s ' + PLBL[kb] + ' ' + bn(pb[kb].branch) + ': ' + KIND[k].cn + ' ' + KIND[k].en });
        });
      });
    });
    // A partner's own internal combination whose branch the other also holds reinforces the link.
    var inner = [];
    [[a, b, A, Bn], [b, a, Bn, A]].forEach(function (t) {
      var p = t[0].pillars, q = t[1].pillars, qs = PIL.map(function (k) { return q[k].branch; });
      PIL.forEach(function (k1, i) { PIL.slice(i + 1).forEach(function (k2) {
        if (UNION[p[k1].branch] !== p[k2].branch) return;
        [k1, k2].forEach(function (k) { var j = qs.indexOf(p[k].branch); if (j >= 0) inner.push(t[2] + '\'s ' + PLBL[k1] + ' ' + bn(p[k1].branch) + ' combines with their own ' + PLBL[k2] + ' ' + bn(p[k2].branch) + ', and ' + bn(p[k].branch) + ' resonates with ' + t[3] + '\'s ' + PLBL[PIL[j]] + ' branch'); });
      }); });
    });
    mag += inner.length * 0.8;
    var good = cross.filter(function (x) { return ['union', 'triad', 'mirror'].indexOf(x.k) >= 0; }), bad = cross.filter(function (x) { return ['clash', 'harm', 'punish'].indexOf(x.k) >= 0; });
    items.push(item('Cross-pillar resonance', [good.length ? 'Physical chemistry is reinforced across ' + good.length + ' other pillar link' + (good.length > 1 ? 's' : '') + ': ' + good.slice(0, 3).map(function (x) { return x.line.split(': ')[0].replace(/ × /, ' with ') + ' (' + KIND[x.k].en.split(' (')[0].toLowerCase() + ')'; }).join('; ') + '.' : 'Few links between your other pillars: the bond rests mainly on the spouse palaces.',
        inner.length ? cap(inner[0]) + '.' : '',
        bad.length ? (hasClash ? 'There is a clash touching a Day pillar: ' : 'Points of friction: ') + bad.slice(0, 2).map(function (x) { return x.line.split(': ')[0].replace(/ × /, ' against '); }).join('; ') + '.' : 'No clash touches either spouse palace.'],
      cross.map(function (x) { return x.line; }).concat(inner), bad.length > good.length ? 'caution' : good.length ? 'good' : ''));
    // (2) Potency and arousal balance
    var PA = potency(a), PB = potency(b), la = potencyLine(PA), lb = potencyLine(PB);
    var wet = function (P) { return P.water >= 22; }, hot = function (P) { return P.fire + P.wood >= 40; };
    var comp = (wet(PA) && hot(PB) && PB.water < 15) || (wet(PB) && hot(PA) && PA.water < 15) ? 'complement' : hot(PA) && hot(PB) && PA.water < 15 && PB.water < 15 ? 'hot'
      : wet(PA) && wet(PB) && PA.fire < 15 && PB.fire < 15 ? 'cold' : 'mixed';
    var feeds = [];
    [[PA, PB], [PB, PA]].forEach(function (t) {
      var x = t[0], y = t[1], top = x.sh.indexOf(Math.max.apply(null, x.sh));
      [0, 1, 2, 3, 4].filter(function (e) { return x.sh[e] >= 22 && C.produces(e, y.de); }).forEach(function (e) { feeds.push(x.name + '\'s ' + EL[e] + ' (' + x.sh[e] + '%) feeds ' + y.name + '\'s ' + EL[y.de] + ' Day Master'); });
      if (x.sh[top] >= 25 && C.controls(top, y.de)) feeds.push(x.name + '\'s dominant ' + EL[top] + ' presses on ' + y.name + '\'s ' + EL[y.de] + ' Day Master');
    });
    var verdict = comp === 'complement' ? 'Textbook Water–Fire complementarity (水火既济, Shui Huo Ji Ji): one of you supplies stamina, the other supplies spark, and each steadies what the other lacks.'
      : comp === 'hot' ? 'You both run hot and dry: fast, fiery chemistry that can burn out. Build in Water — rest, slowness, hydration, cooler settings.'
      : comp === 'cold' ? 'You both run cool and deep: strong staying power but slow ignition. Bring in Fire — warmth, light, novelty, play.'
      : 'Partly complementary: neither a perfect Water–Fire match nor a mismatch.';
    items.push(item('Potency and arousal balance (水火既济)', [la.c, lb.c, 'Synergy verdict: ' + verdict + (feeds.length ? ' ' + cap(feeds.filter(function (f) { return /feeds/.test(f); }).slice(0, 2).join('; ')) + '.' : '')],
      [la.p, lb.p, 'Complementarity test: Water ≥ 22% on one side and Fire + Wood ≥ 40% with Water < 15% on the other. Result: ' + comp + '.'].concat(feeds), comp === 'complement' ? 'good' : comp === 'mixed' ? '' : 'caution'));
    // (3) Sensual symbolic stars
    var sa = shensha(a, b), sb = shensha(b, a), ssC = [], ssP = [];
    [[sa, A, Bn, a], [sb, Bn, A, b]].forEach(function (t) {
      var s = t[0];
      var peachTxt = s.peachOwn.length ? t[1] + ' holds their own Peach Blossom (' + s.peachOwn.map(bn).join(', ') + ')' : s.zheng.length ? t[1] + ' carries Peach-Blossom branches (' + s.zheng.map(bn).join(', ') + ')' : '';
      if (peachTxt) ssC.push(peachTxt + ': natural physical allure.');
      if (s.peachInOther.length) ssC.push(t[2] + '\'s chart holds ' + t[1] + '\'s Peach Blossom (' + s.peachInOther.map(function (x) { return bn(x.b) + ' in the ' + x.at.join(' and ') + ' pillar'; }).join('; ') + '): ' + t[2] + ' sets off ' + t[1] + '\'s attraction.');
      if (s.muyuOwn.length) ssC.push(t[1] + '\'s Day Master sits in the Bathing phase (沐浴) in their own ' + s.muyuOwn.join(' and ') + ' branch: high innate tactile sensitivity and responsiveness to touch.');
      if (s.muyuOther.length) ssC.push(t[1] + '\'s Day Master enters its Bathing phase at ' + bn(s.muyu) + ' — ' + t[2] + '\'s ' + s.muyuOther.join(' and ') + ' branch — so ' + t[2] + ' naturally lowers ' + t[1] + '\'s inhibitions.');
      if (s.romanceOther.length) ssC.push(t[2] + ' carries ' + t[1] + '\'s romance star (' + s.romanceOther.join('; ') + ').');
      ssP.push(t[1] + ': Peach Blossom by year and day frame = ' + s.peach.map(bn).join(', ') + (s.peachOwn.length ? ' (present in own chart)' : ' (not in own chart)') + '; 子午卯酉 "四正桃花" branches held: ' + (s.zheng.map(bn).join(', ') || 'none') +
        '. Bathing 沐浴 of ' + sn(t[3].pillars.day.stem) + ' is ' + bn(s.muyu) + ': own ' + (s.muyuOwn.join(', ') || 'none') + ', partner ' + (s.muyuOther.join(', ') || 'none') + '. 紅鸞 ' + C.BRANCHES[s.hl] + ', 天喜 ' + C.BRANCHES[s.tx] + ' (from the year branch).');
      mag += (s.peachOwn.length ? 0.8 : s.zheng.length ? 0.4 : 0) + s.peachInOther.length * 1.2 + (s.muyuOwn.length ? 0.6 : 0) + (s.muyuOther.length ? 1.2 : 0) + s.romanceOther.length * 0.8;
    });
    ssP.push('Schools differ on Peach Blossom: the classical star is the branch after the year or day frame (申子辰→酉, 寅午戌→卯, 巳酉丑→午, 亥卯未→子); some practitioners also read any 子午卯酉 in the chart as Peach-Blossom energy. Both are shown and labelled.');
    items.push(item('Sensual symbolic stars (神煞)', ssC.length ? ssC : ['No sensual symbolic star links your charts: attraction grows from familiarity more than instant spark.'], ssP, ssC.length >= 3 ? 'good' : ''));
    var stemR = stemRel(pa.day.stem, pb.day.stem);
    if (stemR === 'combine') mag += 2;
    return { items: items, mag: mag, harmony: harmony, dayRel: dr, cross: cross, PA: PA, PB: PB, comp: comp, sa: sa, sb: sb, hasClash: hasClash };
  }

  /* ================= Module B: Zi Wei bedroom and psychological ================= */
  var BED = {
    '紫微': ['takes the lead and sets the tone; dignity and admiration matter', 'pride: criticism in bed lands hard'],
    '天机': ['a curious, inventive mind that enjoys variety and talk', 'over-thinking; the mind wanders mid-way'],
    '太阳': ['generous and warm, gives pleasure openly', 'gives too much, then feels unappreciated'],
    '武曲': ['physical, decisive, with strong endurance', 'mental rigidity and performance pressure when stressed'],
    '天同': ['comfort, play and sensual ease; enjoys being pampered', 'sulking or low energy blocks desire'],
    '廉贞': ['intense passion and erotic charge', 'jealousy and emotional storms spill into bed'],
    '天府': ['steady and generous, enjoys comfort and plenty', 'possessiveness and routine'],
    '太阴': ['tender, sensual and atmospheric — soft light, night-time, unhurried', 'moodiness; feeling unloved leads to withdrawal'],
    '贪狼': ['strong desire, charm and an appetite for variety', 'restlessness and temptation'],
    '巨门': ['words and voice drive arousal: deep talk, reassurance, dirty talk', 'unspoken tension or harsh words shut desire down'],
    '天相': ['considerate and attentive to the partner\'s pleasure', 'people-pleasing; hides their own needs'],
    '天梁': ['protective, caring and patient', 'parenting the partner; can lecture'],
    '七杀': ['bold, intense and physically demanding', 'impatience and roughness'],
    '破军': ['adventurous, breaks routine, experimental', 'all-or-nothing; quickly bored'],
    '左辅': ['an attentive, supportive helper', 'over-reliance on the partner'], '右弼': ['gentle support and flexibility', 'indecision'],
    '文昌': ['refined romance: words, notes, courtship', 'formality that cools things'], '文曲': ['artful seduction, music and charm', 'mixed signals and emotional confusion']
  };
  var HUA_N = ['化祿 Hua Lu', '化權 Hua Quan', '化科 Hua Ke', '化忌 Hua Ji'];
  var LEAD_STARS = ['紫微', '七杀', '破军', '武曲', '贪狼', '廉贞'], RECV_STARS = ['太阴', '天同', '天相', '天梁', '天府'];
  function zwOf(x) {
    var pal = x.zwds && x.zwds.palaces || [], S = global.QPSystems;
    function find(nm) { return pal.filter(function (p) { return p.name === nm; })[0]; }
    function starAt(st) { return pal.filter(function (p) { return p.stars.indexOf(st) >= 0 || (p.minors || []).indexOf(st) >= 0; })[0]; }
    var ming = pal.filter(function (p) { return p.isMing; })[0], kids = find('子女'), sp = find('夫妻'), ys = x.pillars.year.stem;
    var hua = (S.SIHUA[ys] || []).map(function (st, i) { var at = starAt(st); return { i: i, star: st, at: at }; });
    var lead = (C.STEM_YIN[x.pillars.day.stem] === 0 ? 0.5 : -0.3);
    (ming ? ming.stars : []).forEach(function (s) { if (LEAD_STARS.indexOf(s) >= 0) lead += 0.7; if (RECV_STARS.indexOf(s) >= 0) lead -= 0.6; });
    hua.forEach(function (h) { if (h.i === 1 && LEAD_STARS.indexOf(h.star) >= 0) lead += 0.8; if ((h.i === 0 || h.i === 1) && RECV_STARS.indexOf(h.star) >= 0) lead -= 0.6; });
    return { x: x, ming: ming, kids: kids, sp: sp, ys: ys, hua: hua, lead: lead, ji: hua[3] };
  }
  function palLine(p) { return p ? 'in ' + p.branchCn + ' ' + PIN[p.branch] + (p.stars.length ? ' (' + p.stars.join(' ') + ')' : ' (no main star)') : '—'; }
  function moduleB(a, b) {
    var za = zwOf(a), zb = zwOf(b), A = gname(a), Bn = gname(b), items = [], style = 0, flags = [];
    items.push(item('Palace axes', [A + '\'s Life palace sits in ' + (za.ming ? PIN[za.ming.branch] + ' (' + za.ming.branchCn + ')' : '—') + ', with the Children palace — the bedroom and intercourse — in ' + (za.kids ? PIN[za.kids.branch] + ' (' + za.kids.branchCn + ')' : '—') + '. ' +
        Bn + '\'s Life palace sits in ' + (zb.ming ? PIN[zb.ming.branch] + ' (' + zb.ming.branchCn + ')' : '—') + ', Children palace in ' + (zb.kids ? PIN[zb.kids.branch] + ' (' + zb.kids.branchCn + ')' : '—') + '.',
        [za, zb].map(function (z) { var st = z.kids && z.kids.stars.length ? z.kids.stars : z.ming ? z.ming.stars : []; return st.length ? gname(z.x) + ' in bed: ' + st.map(function (s) { return BED[s] ? BED[s][0] : s; }).join('; ') + '.' : ''; }).join(' ')],
      [za, zb].map(function (z) { return gname(z.x) + ': 命宫 ' + palLine(z.ming) + '; 夫妻 ' + palLine(z.sp) + '; 子女 ' + palLine(z.kids) + (z.kids && z.kids.minors && z.kids.minors.length ? ' + ' + z.kids.minors.join(' ') : '') + '.'; })));
    [[za, A], [zb, Bn]].forEach(function (t) {
      var z = t[0], nm = t[1];
      var c = z.hua.map(function (h) {
        var b0 = BED[h.star] ? BED[h.star] : [h.star, h.star];
        return h.i === 0 ? 'pleasure flows through ' + b0[0] : h.i === 1 ? 'control and endurance come through ' + b0[0] : h.i === 2 ? 'grace shows as ' + b0[0] : 'the sore point is ' + b0[1];
      });
      var hot = z.hua.filter(function (h) { return h.at && ['子女', '夫妻', '命宫', '疾厄', '福德'].indexOf(h.at.name) >= 0; });
      if (z.ji && ['巨门', '天机', '文曲', '文昌'].indexOf(z.ji.star) >= 0) flags.push({ who: nm, k: 'mind', t: nm + ' carries ' + z.ji.star + ' 化忌: words and unresolved tension outside the bedroom directly block arousal.' });
      if (z.ji && ['武曲', '紫微', '七杀'].indexOf(z.ji.star) >= 0) flags.push({ who: nm, k: 'rigid', t: nm + ' carries ' + z.ji.star + ' 化忌: under stress, performance rigidity or over-control.' });
      if (z.ji && ['太阴', '天同', '廉贞', '贪狼'].indexOf(z.ji.star) >= 0) flags.push({ who: nm, k: 'heart', t: nm + ' carries ' + z.ji.star + ' 化忌: feelings run the body — hurt or jealousy shuts intimacy down.' });
      items.push(item(nm + ' — birth-year four transformations (' + C.STEMS[z.ys] + ' ' + SPIN[z.ys] + ' year)', [cap(nm + ': ' + c.join('; ') + '.')],
        z.hua.map(function (h) { return h.star + ' ' + HUA_N[h.i] + ' → lands in ' + (h.at ? h.at.name + ' (' + h.at.branchCn + ')' : 'an unplaced palace'); }).concat(hot.length ? ['Transformations touching the intimacy palaces (Children, Spouse, Life, Health, Fortune): ' + hot.map(function (h) { return h.star + ' ' + HUA_N[h.i].split(' ')[0] + ' in ' + h.at.name; }).join('; ') + '.'] : [])));
    });
    var la = za.lead, lb = zb.lead, pace;
    if (la - lb >= 0.6 || lb - la >= 0.6) { style += 10; pace = (la > lb ? A : Bn) + ' tends to lead and ' + (la > lb ? Bn : A) + ' to receive: a complementary dynamic.'; }
    else if (la > 0.3 && lb > 0.3) { style -= 5; pace = 'You both like to lead: take turns and say whose night it is.'; }
    else if (la < 0 && lb < 0) { style -= 8; pace = 'You both prefer to receive: decide in advance who initiates, or intimacy waits for an invitation neither gives.'; }
    else { pace = 'You switch between leading and receiving; there is no fixed pattern.'; }
    flags.forEach(function () { style -= 5; });
    [za, zb].forEach(function (z) { z.hua.forEach(function (h) { if (h.i === 0 && ['太阴', '天同', '贪狼', '廉贞', '太阳'].indexOf(h.star) >= 0) style += 4; }); });
    var rigidA = flags.filter(function (f) { return f.k === 'rigid'; })[0], mindB = flags.filter(function (f) { return f.k === 'mind' || f.k === 'heart'; })[0];
    items.push(item('Pacing alignment', [pace, rigidA && mindB ? rigidA.who + '\'s steady, controlled endurance pairs well with ' + mindB.who + '\'s pleasure-focused style, provided ' + rigidA.who + ' stays emotionally vocal and avoids mechanical or rushed pacing.' : ''].concat(flags.map(function (f) { return f.t; })),
      ['Lead score (yang Day Master +0.5, yin −0.3; 紫微 七杀 破军 武曲 贪狼 廉贞 in Life +0.7, 太阴 天同 天相 天梁 天府 −0.6; Hua Quan on a lead star +0.8; Lu/Quan on a receiving star −0.6): ' + A + ' ' + r1(la) + ', ' + Bn + ' ' + r1(lb) + '.'], flags.length ? 'caution' : 'good'));
    return { items: items, za: za, zb: zb, style: style, flags: flags };
  }

  /* ================= Module C: Qimen encounter ================= */
  var TOMB = { '乙': 6, '丙': 6, '戊': 6, '丁': 8, '己': 8, '庚': 8, '辛': 4, '壬': 4, '癸': 2, '甲': 2 };
  var DOOR_Q = { '休门': 2, '生门': 2, '开门': 1, '景门': 1.5, '杜门': -1, '伤门': -2, '惊门': -2, '死门': -2.5 };
  var DEITY_Q = { '六合': 2, '太阴': 1.5, '九地': 0.5, '值符': 1, '九天': 0.5, '腾蛇': -1.5, '玄武': -1.5, '白虎': -2 };
  function moduleC(a, b) {
    var pa = a.pillars, pb = b.pillars, A = gname(a), Bn = gname(b), r = stemRel(pb.day.stem, pa.day.stem), items = [], score = 0;
    var txt = { combine: 'Your Day stems combine (' + C.STEMS[pa.day.stem] + C.STEMS[pb.day.stem] + ' 五合): the strongest natal bond — magnetic, almost fated pull.',
      same: 'You share the same Day-stem element: easy understanding, with a risk of competing.',
      feeds: Bn + '\'s Day stem (' + sn(pb.day.stem) + ') directly produces ' + A + '\'s (' + sn(pa.day.stem) + '): a productive cycle — low resistance and natural physical receptivity, with ' + Bn + ' as the giver of warmth.',
      fedBy: A + '\'s Day stem (' + sn(pa.day.stem) + ') produces ' + Bn + '\'s (' + sn(pb.day.stem) + '): a productive cycle — low resistance and natural receptivity, with ' + A + ' as the nourishing giver.',
      controls: Bn + '\'s Day stem (' + sn(pb.day.stem) + ') controls ' + A + '\'s (' + sn(pa.day.stem) + '): attraction with an edge of pressure; ' + A + ' may feel managed.',
      controlledBy: A + '\'s Day stem (' + sn(pa.day.stem) + ') controls ' + Bn + '\'s (' + sn(pb.day.stem) + '): attraction with an edge of pressure; ' + Bn + ' may feel managed.' }[r];
    score = { combine: 3, same: 1, feeds: 2, fedBy: 2, controls: -1, controlledBy: -1 }[r];
    var dA = safe(function () { var Q = global.QPQimen, res = Q.chartFor('destiny', null, a.birth); return Q.destinyProfile(res, a); }, null);
    var dB = safe(function () { var Q = global.QPQimen, res = Q.chartFor('destiny', null, b.birth); return Q.destinyProfile(res, b); }, null);
    items.push(item('Natal stem relationship', [txt],
      ['Day stems ' + sn(pa.day.stem) + ' (' + A + ') and ' + sn(pb.day.stem) + ' (' + Bn + '): ' + r + ' (from ' + Bn + ' to ' + A + '). In Qimen relationship work the two Day stems stand for the two people; a producing cycle reads as receptivity, control as pressure, 五合 as union.',
       dA && dB ? 'Qimen Destiny: ' + A + '\'s Day stem in palace ' + dA.destiny.palace + ' ' + dA.destiny.name + ' (' + dA.destiny.door + ', ' + dA.destiny.guardian + '); ' + Bn + '\'s in palace ' + dB.destiny.palace + ' ' + dB.destiny.name + ' (' + dB.destiny.door + ', ' + dB.destiny.guardian + ').' : ''], score > 0 ? 'good' : score < 0 ? 'caution' : ''));
    return { items: items, rel: r, score: score };
  }
  /** Live hour-chart gate for a moment: Go, Caution or Defer, with every factor. */
  function gate(a, b, when) {
    var Q = global.QPQimen, res = Q.chartFor('hour', when), P = res.chart.palacesByNumber, rd = Q.romancePlate(a, b, 'hour', when);
    var A = gname(a), Bn = gname(b), f = [], s = 50 + 6 * (rd.attraction + rd.desire + rd.intimacy) / 3;
    var lh = [1, 2, 3, 4, 6, 7, 8, 9].filter(function (n) { return P[n].spirit === '六合'; })[0];
    function look(n, label) {
      var p = P[n]; if (!p) return;
      var dq = DOOR_Q[p.gate] || 0, sq = DEITY_Q[p.spirit] || 0; s += (dq + sq) * 2.5;
      f.push(label + ': palace ' + n + ' ' + p.name + ' (' + p.dir + ') — ' + p.gate + ', ' + p.spirit + ', star ' + p.starCn + (p.isEmpty ? ', void 空亡' : '') + '.');
      if (p.isEmpty) s -= 8;
    }
    if (lh) look(lh, 'Harmony 六合 palace (the union)');
    look(1, 'Kan 坎 palace (the bedroom, Water, the body)');
    [[rd.seats.a.num, A, a], [rd.seats.b.num, Bn, b]].forEach(function (t) {
      var p = P[t[0]], st = C.STEMS[t[2].pillars.day.stem];
      look(t[0], t[1] + '\'s seat (Day stem ' + st + ')');
      if (TOMB[st] === t[0] && t[2].pillars.day.stem !== 0) { s -= 8; f.push(t[1] + '\'s Day stem is in its tomb (入墓) this hour: tired, closed off or distracted.'); }
    });
    var hb = res.pillars.hour ? res.pillars.hour.branch : null;
    if (hb !== null && hb !== undefined) {
      [[a, A], [b, Bn]].forEach(function (t) { var d = t[0].pillars.day.branch; if (mod(hb + 6, 12) === d) { s -= 6; f.push('The hour branch ' + C.BRANCHES[hb] + ' clashes ' + t[1] + '\'s Day branch.'); } if (UNION[hb] === d) { s += 4; f.push('The hour branch ' + C.BRANCHES[hb] + ' combines with ' + t[1] + '\'s Day branch.'); } });
    }
    (rd.warnings || []).forEach(function (w) { f.push(w + '.'); });
    s = Math.round(clamp(s, 5, 98));
    var v = s >= 65 ? 'Go' : s >= 45 ? 'Caution' : 'Defer';
    return { score: s, verdict: v, factors: f, read: rd, hourRange: res.pillars.hourRange, pillars: res.pillars,
      plain: v === 'Go' ? 'A good hour for the two of you: the union palace and your seats are supported. Make the time.'
        : v === 'Caution' ? 'A mixed hour: fine for closeness and talk; keep expectations light and the pace gentle.'
        : 'Not a good hour: tiredness, distraction or friction is marked. Defer, or keep it to affection without expectations.' };
  }

  /* ================= Composite scores and flags ================= */
  function composite(MA, MB, MC, drive) {
    var magnetism = Math.round(clamp(52 + MA.mag * 2.3 + MC.score * 2.5, 10, 97));
    var c = MA.comp === 'complement' ? 26 : MA.comp === 'mixed' ? 10 : MA.comp === 'hot' ? 0 : 2;
    var libido = Math.round(clamp(55 + c - 7 * Math.abs(drive[0] - drive[1]) + (MA.PA.stamina === 'high' || MA.PB.stamina === 'high' ? 5 : 0) - (MA.PA.stamina === 'low' && MA.PB.stamina === 'low' ? 8 : 0), 10, 98));
    var style = Math.round(clamp(70 + MB.style + (MA.PA.spark !== MA.PB.spark ? -2 : 3), 10, 98));
    var harmony = Math.round(clamp(60 + MA.harmony * 2.2 + MC.score * 2 - MB.flags.length * 2, 10, 98));
    return { magnetism: magnetism, libido: libido, style: style, harmony: harmony };
  }
  function driveOf(x) {
    var D = x.deep, sh = D.shares, p = x.pillars, dm = p.day.stem, g = {};
    [p.year.stem, p.month.stem, p.hour.stem].concat(PIL.map(function (k) { return C.HIDDEN[p[k].branch][0]; })).forEach(function (s) { var k = C.tenGod(dm, s).cn; g[k] = (g[k] || 0) + 1; });
    var peach = D.stars.some(function (s) { return s.key === 'peach'; });
    var v = sh[1] / 10 + (peach ? 1 : 0) + ((g['食神'] || 0) + (g['伤官'] || 0)) * 0.5 + (D.strong ? 0.5 : -0.5);
    return v >= 3.5 ? 2 : v >= 2 ? 1 : 0;
  }

  /* ================= Module D: somatic playbook and techniques ================= */
  var POINTS = {
    TE17: ['Earlobes and Yifeng (TE17)', 'the hollow just behind each earlobe, between the jaw and the bone behind the ear', 'slow warm breath, light kissing and soft words close to the ear', 'calms an over-busy mind and sets off a parasympathetic shiver — it disarms mental tension first'],
    LR9: ['Inner thighs — Yinbao (LR9) and Ququan (LR8)', 'the inner thigh, a hand-width above the knee, up to the inner end of the knee crease', 'feather-light upward strokes from the knee toward the groin, slower each time', 'the Liver channel runs up the inner thigh and encircles the genitals; teasing here builds genital sensitivity faster than direct touch'],
    CV6: ['Lower abdomen — Qihai (CV6) and Guanyuan (CV4)', 'two finger-widths (Qihai) and four finger-widths (Guanyuan) below the navel', 'a warm palm, firm slow circles, then still pressure while you both breathe', 'draws warmth and blood flow into the pelvis and supports natural lubrication and erection'],
    SP6: ['Inner ankles — Sanyinjiao (SP6)', 'four finger-widths above the inner ankle bone, just behind the shin bone', 'firm thumb circles on both legs, then long strokes up the inner calf', 'the meeting point of the Spleen, Liver and Kidney channels: relaxes the pelvis and tunes up sexual responsiveness (avoid firm pressure in pregnancy)'],
    LIPS: ['Lips and tongue — the Magpie Bridge (搭鵲橋)', 'the mouth', 'deep, unhurried kissing; the tongue touching the roof of the mouth links the Conception and Governing vessels', 'lifts Heart Fire quickly — the fastest way to warm a cool chart'],
    CV17: ['Chest — Danzhong (CV17) and the nipples (Ruzhong ST17)', 'the centre of the breastbone level with the nipples, and the nipples themselves', 'firm slow circles with the palm on the breastbone, then mouth and fingertips on the nipples', 'opens the chest and the Heart–Kidney axis; for many people the nipples are directly wired to genital arousal'],
    GV4: ['Lower back and sacrum — Mingmen (GV4), Shenshu (BL23) and Baliao (BL31–34)', 'the spine level with the navel and two finger-widths either side, then the four pairs of dimples on the sacrum', 'warm palms, firm kneading, then thumb pressure down the sacral dimples', 'stokes Mingmen (the "Gate of Life" fire): pelvic blood flow, erection quality and endurance'],
    KI1: ['Soles — Yongquan (KI1)', 'the hollow in the front third of the sole', 'warm hands, firm thumb pressure, slow foot massage', 'grounds and warms the Kidneys; good for a tired or anxious partner'],
    PC8: ['Palms — Laogong (PC8)', 'the centre of the palm', 'palm-to-palm holding, slow thumb circles, kissing the palms', 'the Pericardium channel guards the Heart: closeness and trust before arousal'],
    LU1: ['Upper chest and back — Zhongfu (LU1) and Feishu (BL13)', 'below the outer collarbone, and between the shoulder blades', 'feather-light fingertips and breath on the skin; long slow strokes down the back', 'Metal rules the skin: heightens skin sensitivity and deepens the breath'],
    CV12: ['Belly — Zhongwan (CV12)', 'halfway between the navel and the bottom of the breastbone', 'a warm still palm, then slow circles', 'settles the stomach and worry; Earth types relax into touch from here']
  };
  function pts(keys) { return keys.map(function (k) { var p = POINTS[k]; return p[0] + ' — where: ' + p[1] + '. How: ' + p[2] + '. Why: ' + p[3] + '.'; }); }
  function pointsFor(rcv, zr) {
    var P = rcv, keys = [];
    if (zr.ji && ['巨门', '天机', '文曲', '文昌'].indexOf(zr.ji.star) >= 0) keys.push('TE17');
    if (P.de === 0) keys.push('LR9'); if (P.de === 1) keys.push('LIPS', 'CV17'); if (P.de === 2) keys.push('CV12', 'SP6'); if (P.de === 3) keys.push('LU1'); if (P.de === 4) keys.push('GV4', 'KI1');
    if (P.stamina === 'low' || P.water < 12) keys.push('CV6', 'SP6');
    if (P.spark === 'slow' || P.state === 'cooled') keys.push('LIPS', 'CV17', 'GV4');
    if (P.x.gender === 'M') keys.push('GV4'); else keys.push('LR9', 'CV6');
    if (!keys.length) keys.push('PC8');
    return keys.filter(function (k, i) { return keys.indexOf(k) === i; }).slice(0, 4);
  }
  function trigger(P, z) {
    return P.stamina === 'low' && P.spark === 'fast' ? P.name + ' has high Fire and Wood (fast sensory response) but low Water: they ignite quickly and need a sustained warm-up for full physical readiness.'
      : P.state === 'cooled' || P.spark === 'slow' ? P.name + ' has ' + (P.stamina === 'high' ? 'abundant Water (strong stamina) but ' : '') + 'a cooler Fire: they benefit from active warmth and visual and tactile ignition.'
      : P.stamina === 'high' ? P.name + ' has strong stamina; arousal builds steadily and lasts.' : P.name + ' warms at a steady pace; consistency matters more than intensity.';
  }
  function anatomy(x) { return x.gender === 'M' ? 'penis' : 'vulva'; }
  function guide(g, r, Pg, Pr, zg, zr, MA) {
    var G = gname(g), R = gname(r), rv = anatomy(r) === 'vulva', gp = anatomy(g) === 'penis', st = [];
    var fav = r.deep.favourable[0], RM = safe(function () { return global.QPQimen.ELEMENT_REMEDY[fav]; }, null);
    st.push('1. Atmosphere — ' + (RM ? 'set it in ' + R + '\'s supporting element, ' + EL[fav] + ': ' + RM.colours + '; ' + RM.objects + '; scents of ' + RM.scents + '.' : 'warm, low light, a clean room, phones away.') + ' Warm the room; cold slows ' + (Pr.water < 12 ? 'lubrication and ' : '') + 'arousal.');
    st.push('2. Verbal warmth — ' + (zr.ji && zr.ji.star === '巨门' ? R + '\'s arousal runs through words: clear the air of anything unresolved first, then reassure, praise and describe what you want, close to the ear. ' : '') + (RM ? 'Words that reach ' + R + ': ' + RM.words + '. Avoid ' + RM.weakWords + '.' : ''));
    st.push('3. Meridian warm-up — ' + pointsFor(Pr, zr).map(function (k) { return POINTS[k][0]; }).join('; ') + ' (details below). Ten minutes or more before any genital touch' + (Pr.stamina === 'low' ? ', longer for ' + R : '') + '.');
    st.push('4. Pelvic warmth and ' + (rv ? 'lubrication' : 'erection') + ' — a warm palm on Qihai/Guanyuan below the navel and on the sacrum, slow inner-thigh strokes; ' +
      (rv ? 'wait until ' + R + ' is clearly wet and swollen before penetration, and use a water- or silicone-based lubricant without hesitation — ' + (Pr.water < 12 ? 'low Water makes this more important, not a sign of low desire.' : 'more glide means more pleasure.') : 'steady touch to the shaft and frenulum with lubricant, plus Mingmen and sacral warmth, supports a firmer, longer erection.'));
    if (rv) st.push('5. Consistent clitoral stimulation — start indirectly (around the hood and the sides) with a lubricated fingertip or the flat of the tongue; when ' + R + ' responds, keep the same rhythm, pressure and spot. The most common mistake is changing what is working. Build pressure gradually; most women need clitoral stimulation to climax, and many need it during penetration too — use a hand, a toy or the coital alignment technique.');
    else st.push('5. Consistent stimulation — a lubricated hand with a steady, unhurried rhythm; vary speed only when ' + R + ' asks, and slow down near the edge so the build-up lasts. The frenulum (underside, below the head) and the perineum respond most.');
    var het = gp !== (anatomy(r) === 'penis'), vp = het ? (rv ? r : g) : null, pp = het ? (rv ? g : r) : null, VP = vp ? gname(vp) : '', PP = pp ? gname(pp) : '';
    var Pv = vp === r ? Pr : Pg, Pp = pp === r ? Pr : Pg;
    if (het && rv) st.push('6. Pacing during penetrative intercourse — enter slowly, only once ' + R + ' is fully aroused; start shallow, ' + (Pg.stamina === 'high' ? 'using ' + G + '\'s natural stamina for a long, slow rhythm (nine shallow, one deep)' : 'with short, easy strokes and pauses') + ', and let ' + R + ' set the depth. When ' + G + ' nears the edge, stop, breathe and use Huiyin control rather than racing to the finish.');
    else if (het) st.push('6. Pacing during intercourse — take ' + R + ' inside only when you are both ready; on top or spooning, set a slow rhythm with shallow movements and pelvic-floor squeezes. ' + (Pr.spark === 'slow' ? R + ' warms slowly: keep the build-up long and visual, and let your own pleasure show — it fires a cooler chart. ' : '') + 'When ' + R + ' calls 7 or 8, hold still together until it settles, then build again; ' + (Pg.stamina === 'low' ? 'switch to a less effortful position when you tire.' : 'this is how the session lasts.'));
    else st.push('6. Pacing — with fingers or toys, start slow and shallow, let ' + R + ' set depth and speed, and pause near the edge to let the build-up last.');
    var pos = [];
    if (het) {
      pos.push('the coital alignment technique (CAT) for steady clitoral contact for ' + VP);
      pos.push('elevated missionary (a pillow under ' + VP + '\'s hips) for front-wall contact and eye contact');
      if (Pv.stamina === 'low' || Pp.stamina === 'low' || !vp.deep.strong || !pp.deep.strong) pos.push('side-by-side spooning on tired evenings');
      pos.push(VP + ' on top whenever ' + VP + ' wants to control depth and pace' + (Pp.spark === 'slow' ? ' — it also gives ' + PP + ' the visual ignition a cooler chart needs' : ''));
      if (Pv.spark === 'fast') pos.push('Phoenix Soars late in the session, when ' + VP + ' is fully aroused');
    } else pos.push('whatever lets the receiving partner control depth and pace; spooning on tired evenings');
    st.push('7. Positions — ' + list(pos) + '.');
    st.push('8. Climax — ' + (Pr.spark === 'fast' && Pg.stamina === 'high' ? R + ' ignites fast and ' + G + ' lasts: let ' + R + ' climax first (hands or mouth), then build together; ' : Pg.spark === 'fast' ? G + ' tends to arrive first: ' : '') +
      'use the arousal scale (call out 7, 8, 9), slow breathing and Huiyin control to meet near the top, and keep the stimulation that is working going through ' + R + '\'s climax. Hold still and close afterwards — the afterglow is part of it, especially for ' + R + '.');
    var watch = [];
    if (zr.ji && zr.ji.star === '巨门') watch.push('do not skip the talk: unresolved friction or a careless word cuts ' + R + '\'s responsiveness sharply');
    if (Pr.water < 12) watch.push('do not rush: ' + R + '\'s low Water means readiness lags desire');
    if (zg.ji && ['武曲', '紫微', '七杀'].indexOf(zg.ji.star) >= 0) watch.push(G + ' should drop any sense of performing: mechanical, goal-driven pacing kills the mood');
    if (Pr.state === 'blazing' || MA.comp === 'hot') watch.push('fast and hot can turn into irritation: keep water by the bed and slow down halfway');
    if (Pr.strong === false) watch.push(R + ' tires sooner: earlier in the evening, rested, and with breaks');
    watch.push('stop at any pain, and talk about it outside the bedroom');
    st.push('Key watch-outs — ' + cap(watch.join('; ')) + '.');
    return { steps: st, points: pts(pointsFor(Pr, zr)) };
  }
  var TECH = [
    ['Coital alignment technique (CAT)', 'With the penetrating partner on top, they shift their body forward and upward by a few inches so that the base of the penis presses against the clitoris rather than the shaft moving in and out. Instead of thrusting, the two of you rock: the receiving partner pushes up on the up-stroke, the top partner presses down on the down-stroke, in a slow, steady rhythm without speeding up near climax. It trades depth for constant clitoral contact.', 'Small studies (Eichel 1988; Pierce 2000) found more women reaching orgasm during intercourse with CAT; it takes a few tries to learn.'],
    ['Elevated missionary', 'A firm pillow under the receiving partner\'s hips tilts the pelvis so the penis angles against the front wall of the vagina (the G-area) and reaches deeper with less effort. Good for eye contact, kissing and talking. Add a hand on the clitoris.', 'Angle, not force: if anything aches, lower the pillow.'],
    ['Phoenix Soars (鳳翔)', 'One of the classical positions in the Daoist texts: the receiving partner lies back and lifts their legs (held up or resting on the partner\'s shoulders); the penetrating partner kneels upright, holding the hips or thighs. Deep, intense and very visual — best late in a session when the receiving partner is fully aroused.', 'Depth can bump the cervix: let the receiving partner guide how far, and lower the legs if it aches.'],
    ['Side-by-side spooning', 'Both lie on their sides, the penetrating partner behind. Low effort, slow and close: ideal on tired days or for a partner with lower stamina. One hand stays free for the clitoris or chest; the neck and ears (Yifeng) are right there for kisses and words.', 'Shallow depth; easy to keep going for a long time.'],
    ['Partner on top', 'The receiving partner sits astride, controlling depth, angle and speed — the most reliable way for a faster-igniting or lower-Water partner to pace their own arousal and comfort.', 'Lean forward for clitoral contact, sit upright for depth.'],
    ['Nine shallow, one deep (九淺一深)', 'From the Su Nü Jing: nine shallow strokes (just past the entrance, where most nerve endings are) and then one slow, full, deep stroke; then eight and two, seven and three, and so on to one and nine, before starting again. Shallow strokes keep the receiving partner\'s arousal climbing and the penetrating partner\'s arousal in check; the deep strokes give fullness. Use the counts loosely — the point is variation and control, not arithmetic.', 'It works mainly because it slows the penetrating partner and varies sensation; there is no evidence for the traditional claims about energy.'],
    ['Synchronising for mutual climax', 'Agree an arousal scale of 1 to 10 and say the numbers. The partner who arrives faster slows, pauses or switches to hands when they reach 7; the slower partner gets more of what works. When the slower partner reaches 8 or 9, the faster one lets go. Often the receiving partner climaxing first (by hand or mouth) and then again together works best. Simultaneous climax is a bonus, not the measure of good sex.', ''],
    ['Daoist breathing', 'Slow abdominal breathing — about five or six breaths a minute, breathing into the belly. Lie together and match breaths for a few minutes before you start; during intercourse, exhale on the deep strokes. In the Daoist "microcosmic orbit", on each inhale you imagine the warmth rising from the perineum up the spine, and on the exhale flowing down the front of the body.', 'Slow breathing lowers the stress response, which helps delay ejaculation and helps arousal build; the energy imagery is traditional.'],
    ['Huiyin (perineum) control for stamina and deeper climax', 'Huiyin (CV1) is the perineum; the muscle beneath it is the pelvic floor. Find it by briefly stopping the flow of urine once (not as a habit). Train it daily: ten squeezes held three to five seconds, three times a day, plus a few long holds. During sex, when the penetrating partner nears the point of no return (about 7–8), stop moving, exhale slowly, press the tongue to the roof of the mouth and squeeze the pelvic floor for 10–15 seconds until the urge fades, then continue. For the receiving partner, rhythmic squeezes during penetration intensify sensation and can bring a stronger, deeper climax.', 'Evidence: pelvic-floor training improves erectile function and helps premature ejaculation in clinical studies, and is linked with stronger orgasms in women. The Daoist idea that never ejaculating conserves life essence is not supported; pressing hard on the perineum to block ejaculation pushes semen into the bladder (retrograde ejaculation) — harmless occasionally, not a routine. Never hold your breath for long.']
  ];

  /* ================= The years ahead ================= */
  var YEAR_HUA = function (ys) { return global.QPSystems.SIHUA[ys] || []; };
  function yearAhead(a, b, y, MA, MB) {
    var B = global.QPBazi, fa = B.annualForecast(a, y), fb = B.annualForecast(b, y), yb = fa.pillar.branch, ys = fa.pillar.stem, A = gname(a), Bn = gname(b);
    var ye = [C.STEM_ELEM[ys], C.BRANCH_ELEM[yb]], c = [], p = [], counter = [], tone = 0;
    [[a, A, MA.PA, MB.za], [b, Bn, MA.PB, MB.zb]].forEach(function (t) {
      var x = t[0], nm = t[1], P = t[2], z = t[3], d = x.pillars.day.branch, rr = rels(yb, d);
      if (rr.indexOf('clash') >= 0) { tone -= 2; c.push('The ' + C.ZODIAC[yb] + ' year clashes ' + nm + '\'s spouse palace (' + C.BRANCHES[yb] + C.BRANCHES[d] + ' 沖): restlessness, moves or friction at home — and strong but volatile physical heat.'); counter.push('For ' + nm + ': give the clash an outlet — travel together, rearrange the bedroom, start something new as a couple — rather than letting it turn into fights.'); }
      if (rr.indexOf('harm') >= 0) { tone -= 1; c.push('The year harms ' + nm + '\'s spouse palace (' + C.BRANCHES[yb] + C.BRANCHES[d] + ' 害): small hurts and misread signals.'); counter.push('For ' + nm + ': say things plainly; a weekly check-in stops small hurts from piling up.'); }
      if (rr.indexOf('union') >= 0 || rr.indexOf('triad') >= 0) { tone += 1.5; c.push('The year binds ' + nm + '\'s spouse palace (' + C.BRANCHES[yb] + C.BRANCHES[d] + '): warmth and commitment come more easily.'); }
      if (ye.indexOf(1) >= 0) {
        if (P.state === 'cooled' || P.spark === 'slow') { tone += 0.5; c.push('The year\'s Fire warms ' + nm + '\'s cooler chart: arousal and confidence rise.'); }
        else if (P.water < 12 && P.fire + P.wood >= 40) { tone -= 0.5; c.push('The year\'s Fire adds heat to ' + nm + '\'s already hot, dry chart: irritability, fatigue and dryness — passion flares and burns out faster.'); counter.push('For ' + nm + ': add Water — sleep, hydration, cool blue and black tones, swimming or baths together, slower nights.'); }
      }
      if (ye.indexOf(4) >= 0 && P.water < 12) { tone += 0.5; c.push('The year\'s Water nourishes ' + nm + '\'s low Water: more stamina and easier physical readiness.'); }
      var hz = YEAR_HUA(ys).map(function (st, i) { var at = (x.zwds.palaces || []).filter(function (q) { return q.stars.indexOf(st) >= 0 || (q.minors || []).indexOf(st) >= 0; })[0]; return { st: st, i: i, at: at }; });
      hz.forEach(function (h) {
        if (!h.at) return;
        var hot = ['夫妻', '子女', '命宫', '福德', '疾厄'].indexOf(h.at.name) >= 0;
        if (h.i === 3 && hot) { tone -= 1; c.push('Zi Wei: the year\'s ' + h.st + ' 化忌 falls in ' + nm + '\'s ' + h.at.nameEn + ' palace — ' + (BED[h.st] ? BED[h.st][1] : 'a sore point') + ' this year.'); counter.push('For ' + nm + ': ' + (h.st === '巨门' ? 'talk before touch; settle disagreements the same day.' : h.st === '廉贞' ? 'no jealousy games; reassure often.' : 'keep the pressure off and stay kind.')); }
        if (h.i === 0 && hot) { tone += 1; c.push('Zi Wei: the year\'s ' + h.st + ' 化祿 lights ' + nm + '\'s ' + h.at.nameEn + ' palace — pleasure and sweetness flow there.'); }
        if (h.i === 3 && z.ji && z.ji.star === h.st) { tone -= 1; c.push('Double 化忌 for ' + nm + ': the year\'s ' + h.st + ' Ji repeats their birth-year Ji — that sore point is doubly sensitive this year.'); }
      });
      p.push(nm + ': year branch ' + C.BRANCHES[yb] + ' vs Day ' + C.BRANCHES[d] + ' → ' + (rr.map(function (k) { return KIND[k].cn; }).join(' ') || 'none') + '; Water ' + P.water + '%, Fire ' + P.fire + '%; year 四化 ' + hz.map(function (h) { return h.st + HUA_N[h.i].slice(0, 2) + '→' + (h.at ? h.at.name : '—'); }).join(', ') + '.');
    });
    var love = [];
    [[a, MA.sa], [b, MA.sb]].forEach(function (t) { love = love.concat(t[1].peach, [t[1].hl, t[1].tx]); });
    var months = fa.months.map(function (m, k) {
      var mb = C.BRANCHES.indexOf(m.pillar.charAt(1)), n = fb.months[k], s = (m.score + n.score) / 2, why = [], heat = 0;
      [[a, A], [b, Bn]].forEach(function (t) {
        var d = t[0].pillars.day.branch;
        if (mod(mb + 6, 12) === d) { s -= 2; why.push('clashes ' + t[1] + '\'s spouse palace'); }
        if (UNION[mb] === d) { s += 1.5; heat += 1; why.push('binds ' + t[1] + '\'s spouse palace'); }
        if (HARM[mb] === d) { s -= 1; why.push('harms ' + t[1] + '\'s spouse palace'); }
      });
      if (love.indexOf(mb) >= 0) { s += 1; heat += 1.5; why.push('a Peach-Blossom or romance-star month'); }
      if ([5, 6].indexOf(mb) >= 0) { heat += 1; if (MA.PA.water < 12 || MA.PB.water < 12) { s -= 0.5; why.push('peak Fire: passion high, tempers short'); } else why.push('peak Fire: passion high'); }
      if ([11, 0].indexOf(mb) >= 0 && (MA.PA.water < 12 || MA.PB.water < 12)) { s += 0.5; why.push('Water month nourishes the drier chart'); }
      return { pillar: m.pillar, start: m.start, end: m.end, s: r1(s), heat: heat, why: why, a: m.score, b: n.score };
    });
    var best = months.slice().sort(function (x, z) { return z.s - x.s; }).slice(0, 3), care = months.slice().sort(function (x, z) { return x.s - z.s; }).slice(0, 3), charged = months.slice().sort(function (x, z) { return z.heat - x.heat || z.s - x.s; }).filter(function (m) { return m.heat > 0; }).slice(0, 3);
    var avg = months.reduce(function (t, m) { return t + m.s; }, 0) / months.length;
    function ml(m) { return md(m.start) + '–' + md(m.end) + ' (' + m.pillar + ')' + ': ' + (m.why.length ? m.why.join('; ') : (m.s > avg ? 'both annual forecasts run high' : m.s < avg ? 'both annual forecasts run low — tiredness and pressure from outside' : 'an even month')); }
    return { y: y, pillar: fa.pillarCn || (C.STEMS[ys] + C.BRANCHES[yb]), name: SPIN[ys] + ' ' + PIN[yb] + ' (' + EL[C.STEM_ELEM[ys]] + ' ' + C.ZODIAC[yb] + ')', tone: tone, c: c, p: p, counter: counter,
      best: best.map(ml), care: care.map(ml), charged: charged.map(ml), months: months };
  }

  /* ================= the reading ================= */
  function read(a, b, opts) {
    opts = opts || {};
    var MA = moduleA(a, b), MB = moduleB(a, b), MC = moduleC(a, b), drive = [driveOf(a), driveOf(b)];
    var S = composite(MA, MB, MC, drive), A = gname(a), Bn = gname(b), intimate = !!opts.intimacy;
    var flags = MB.flags.map(function (f) { return f.t; });
    if (MA.PB.water < 12 || MA.PA.water < 12) flags.push((MA.PB.water < 12 ? Bn : A) + ' has low natal Water: skipping foreplay or emotional disconnection sharply drops physical responsiveness. Prioritise verbal and sensory warm-up before vigorous intercourse.');
    if (MA.hasClash) flags.push('A clash touches a spouse palace: chemistry is strong but volatile — make up properly after arguments rather than using sex to skip the conversation.');
    var scores = [
      { k: 'Physical magnetism', v: S.magnetism, why: (MA.dayRel.length ? MA.dayRel.map(function (k) { return KIND[k].cn; }).join(' ') + ' in the spouse palaces' : 'neutral spouse palaces') + '; ' + MA.cross.filter(function (x) { return ['union', 'triad', 'mirror'].indexOf(x.k) >= 0; }).length + ' supporting cross-pillar links; Peach Blossom and Bathing activations; Day stems ' + MC.rel + '.' },
      { k: 'Libido and potency sync', v: S.libido, why: 'Water–Fire balance: ' + MA.comp + '; stamina ' + MA.PA.stamina + ' / ' + MA.PB.stamina + '; drive levels ' + drive.join(' / ') + ' (0 gentle, 2 high).' },
      { k: 'Bedroom style alignment', v: S.style, why: 'lead/receive balance and pacing; ' + (MB.flags.length ? MB.flags.length + ' Zi Wei sensitivity flag' + (MB.flags.length > 1 ? 's' : '') : 'no Zi Wei sensitivity flags') + '.' },
      { k: 'Day-to-day harmony', v: S.harmony, why: 'branch combinations against clashes, harms and punishments across all pillars, and the Day-stem relation.' }
    ];
    if (!intimate) scores = scores.filter(function (s) { return s.k === 'Day-to-day harmony'; });
    var out = { a: A, b: Bn, scores: scores, flags: flags, A: MA.items, B: MB.items, C: MC.items, MA: MA, MB: MB, MC: MC, intimate: intimate };
    if (intimate) {
      var ga = guide(a, b, MA.PA, MA.PB, MB.za, MB.zb, MA), gb = guide(b, a, MA.PB, MA.PA, MB.zb, MB.za, MA);
      out.D = [
        item('For ' + A + ': to ignite ' + Bn, ['Primary trigger: ' + trigger(MA.PB, MB.zb), 'Touch points and techniques:'].concat(ga.points), ['Points chosen from ' + Bn + '\'s Day Master element (' + EL[MA.PB.de] + '), Water ' + MA.PB.water + '%, Fire ' + MA.PB.fire + '%' + (MB.zb.ji ? ', birth-year 化忌 on ' + MB.zb.ji.star : '') + ', and anatomy.']),
        item('For ' + Bn + ': to ignite ' + A, ['Primary trigger: ' + trigger(MA.PA, MB.za), 'Touch points and techniques:'].concat(gb.points), ['Points chosen from ' + A + '\'s Day Master element (' + EL[MA.PA.de] + '), Water ' + MA.PA.water + '%, Fire ' + MA.PA.fire + '%' + (MB.za.ji ? ', birth-year 化忌 on ' + MB.za.ji.star : '') + ', and anatomy.'])
      ];
      out.deep = [item('How ' + A + ' brings ' + Bn + ' to a deep climax', ga.steps, ['Sequence built from ' + Bn + '\'s potency profile (' + MA.PB.stamina + ' stamina, ' + MA.PB.spark + ' spark), their Zi Wei sensitivities and ' + A + '\'s own pace.']),
        item('How ' + Bn + ' brings ' + A + ' to a deep climax', gb.steps, ['Sequence built from ' + A + '\'s potency profile (' + MA.PA.stamina + ' stamina, ' + MA.PA.spark + ' spark), their Zi Wei sensitivities and ' + Bn + '\'s own pace.'])];
      out.tech = TECH.map(function (t) { return item(t[0], [t[1]], t[2] ? [t[2]] : []); });
    }
    var y0 = opts.year || new Date().getFullYear();
    out.years = [y0, y0 + 1].map(function (y) {
      var Y = safe(function () { return yearAhead(a, b, y, MA, MB); }, null);
      if (!Y) return null;
      var playbook = [];
      if (Y.best.length) playbook.push('Plan your best nights, trips and important talks in: ' + Y.best.map(function (m) { return m.split(':')[0]; }).join('; ') + '.');
      if (Y.charged.length && intimate) playbook.push('Most charged months for intimacy: ' + Y.charged.map(function (m) { return m.split(':')[0]; }).join('; ') + ' — set time aside, and slow down if tempers run hot.');
      if (Y.care.length) playbook.push('Handle with care: ' + Y.care.map(function (m) { return m.split(':')[0]; }).join('; ') + ' — no big decisions in anger; more affection, less pressure.');
      return { y: Y.y, title: Y.y + ' — ' + Y.pillar + ' ' + Y.name, items: [
        item('How the year meets your charts', Y.c.length ? Y.c : ['The year neither clashes nor binds your spouse palaces: an even year, shaped by what you do.'], Y.p, Y.tone >= 1 ? 'good' : Y.tone <= -1.5 ? 'caution' : ''),
        item('Countermeasures and playbook', Y.counter.concat(playbook), ['Month scores: the mean of both annual forecasts, ± spouse-palace clash, combination and harm, romance-star and Peach-Blossom months, and Fire or Water months against the drier or hotter chart.']),
        item('Best months for harmony', Y.best, Y.months.map(function (m) { return m.pillar + ' ' + md(m.start) + ': ' + m.s + ' (' + A + ' ' + m.a + ', ' + Bn + ' ' + m.b + ')'; }), 'good')
      ].concat(intimate && Y.charged.length ? [item('Most sensitive months for intimacy', Y.charged, ['Charge = spouse-palace combination, romance or Peach-Blossom branch, and peak-Fire months.'])] : [])
        .concat([item('Months to handle with care', Y.care, [], 'caution')]) };
    }).filter(Boolean);
    return out;
  }

  global.QPTogether = { read: read, gate: gate, rels: rels, potency: potency, moduleA: moduleA, moduleB: moduleB, moduleC: moduleC, TECH: TECH, POINTS: POINTS };
})(typeof window !== 'undefined' ? window : globalThis);
