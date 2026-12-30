/*
 * QiPath — 財 Wealth: 正財 (Direct Wealth), 偏財 (Indirect Wealth) and 橫財 (windfall).
 *
 * Read the classical way from the natal chart and then period by period:
 *  - 正財: wealth of the opposite polarity to the Day Master. Salary, steady income, savings, assets you manage.
 *  - 偏財: wealth of the same polarity. Business, commission, trading, investment, side income, money that moves.
 *  - 橫財: unexpected money. Not a Ten God of its own; read from 偏財 that is exposed and rooted, Output feeding it
 *    (食神生財), the wealth vault (財庫) being clashed open, wealth riding the Sky Horse or the Nobleman, and a Day
 *    Master strong enough to hold it (身強任財). Rob Wealth (劫財) beside 偏財 is the classic "gained, then lost".
 *  - Capacity (身財): how much wealth the Day Master can carry. A weak Day Master facing heavy wealth (財多身弱)
 *    earns but does not keep; a strong one with thin wealth must create it through Output (食傷生財).
 * Periods (luck pillars, years, months) are scored for each kind of wealth, with the reasons. Every score is a
 * tendency in a traditional model, not a forecast of money.
 *
 * QPWealth.analyse(user, { year }) -> { natal, luck, years, months, year }
 */
(function (global) {
  'use strict';
  var C = global.QPCore;
  function mod(a, n) { return ((a % n) + n) % n; }
  function r1(x) { return Math.round(x * 10) / 10; }

  var SIX_CLASH = [6, 7, 8, 9, 10, 11, 0, 1, 2, 3, 4, 5];
  var SIX_UNION = { 0: 1, 1: 0, 2: 11, 11: 2, 3: 10, 10: 3, 4: 9, 9: 4, 5: 8, 8: 5, 6: 7, 7: 6 };
  var UNION_ELEM = { '0-1': 2, '2-11': 0, '3-10': 1, '4-9': 3, '5-8': 4, '6-7': 2 };
  var GRAVE = [7, 10, 10, 1, 4];   // 庫 of each element: Wood 未, Fire 戌, Earth 戌, Metal 丑, Water 辰
  var FRAMES = [{ set: [8, 0, 4], e: 4 }, { set: [11, 3, 7], e: 0 }, { set: [2, 6, 10], e: 1 }, { set: [5, 9, 1], e: 3 },
                { set: [11, 0, 1], e: 4 }, { set: [2, 3, 4], e: 0 }, { set: [5, 6, 7], e: 1 }, { set: [8, 9, 10], e: 3 }];
  var NOBLEMAN = { 0: [1, 7], 4: [1, 7], 6: [1, 7], 1: [0, 8], 5: [0, 8], 2: [11, 9], 3: [11, 9], 8: [3, 5], 9: [3, 5], 7: [6, 2] };
  var HORSE = { 8: 2, 0: 2, 4: 2, 2: 8, 6: 8, 10: 8, 5: 11, 9: 11, 1: 11, 11: 5, 3: 5, 7: 5 };   // 驛馬 by triad
  var HIDDEN_W = [1, 0.5, 0.3];
  var LABELS = ['Year', 'Month', 'Day', 'Hour'];
  var PLACE = {
    Year: 'from family, early life or a long-standing base', Month: 'through your career and main line of work',
    Day: 'close to you — a spouse, a partner or your own daily effort', Hour: 'later in life, through investments, children or projects you start'
  };

  function godKey(dm, stem) {
    var g = C.tenGod(dm, stem).cn;
    return { '正财': 'zheng', '偏财': 'pian', '食神': 'eat', '伤官': 'hurt', '比肩': 'peer', '劫财': 'rob',
      '正官': 'off', '七杀': 'kill', '正印': 'res', '偏印': 'res' }[g];
  }

  /* ---------------- the natal chart ---------------- */

  function natal(user) {
    var p = user.pillars, D = user.deep, dm = p.day.stem, de = C.STEM_ELEM[dm];
    var we = mod(de + 2, 5), pillars = [p.year, p.month, p.day, p.hour];
    var fol = D.following, followsFlow = !!(fol && (fol.elem === we || fol.elem === mod(de + 1, 5)));
    var w = { zheng: 0, pian: 0 }, visible = { zheng: [], pian: [] }, hidden = { zheng: [], pian: [] }, rooted = false;
    pillars.forEach(function (q, i) {
      if (i !== 2) {   // the Day stem is the self
        var k = godKey(dm, q.stem);
        if (k === 'zheng' || k === 'pian') { w[k] += 1.2; visible[k].push(LABELS[i]); }
      }
      C.HIDDEN[q.branch].forEach(function (h, hi) {
        var kh = godKey(dm, h);
        if (kh === 'zheng' || kh === 'pian') { w[kh] += HIDDEN_W[hi] * (i === 1 ? 1.3 : 1); if (hidden[kh].indexOf(LABELS[i]) < 0) hidden[kh].push(LABELS[i]); if (hi === 0) rooted = true; }
      });
    });
    var sh = D.shares, wealthShare = sh[we], selfShare = sh[de] + sh[mod(de - 1, 5)];
    var outShare = sh[mod(de + 1, 5)], peerShare = sh[de];
    var strong = !!D.strong;

    // Capacity: can the Day Master carry its wealth?
    var cap;
    if (followsFlow) cap = { key: 'flow', cn: fol.cn, title: 'Wealth flows through you', tone: 'good',
      plain: 'Your chart follows ' + C.ELEM_EN[fol.elem] + ' (' + fol.cn + '), so money is not something you have to hold against pressure: it comes from going with what you produce and trade.',
      todo: 'Earn through your output — skills, content, products, sales. Years that bring your own element or Resource back into the chart are the ones to be careful with money.' };
    else if (strong && wealthShare >= 15) cap = { key: 'both', cn: '身旺財旺', title: 'Strong enough to hold wealth', tone: 'good',
      plain: 'Your Day Master is strong and wealth is well represented (' + wealthShare + '%): the classic sign of someone who can both make and keep money.',
      todo: 'Take on responsibility for larger sums — property, a business, a portfolio. Your risk is complacency, not capacity.' };
    else if (strong) cap = { key: 'thin', cn: '身旺財弱', title: 'Strong, but wealth has to be created', tone: 'mixed',
      plain: 'You have energy to spare and little wealth in the chart (' + wealthShare + '%). Money does not arrive by itself; it comes from what you produce' + (outShare >= 12 ? ', and your chart has the Output to do it (食傷生財).' : '.'),
      todo: 'Turn effort into income: sell a skill, take commission, build something. Avoid lending to or sharing money with peers, who compete for the little wealth there is.' };
    else if (wealthShare >= 25) cap = { key: 'heavy', cn: '財多身弱', title: 'More money passes through than stays', tone: 'caution',
      plain: 'Wealth is heavy (' + wealthShare + '%) against a weak Day Master. You meet money and opportunity, but they tire you and slip away; big sums bring stress.',
      todo: 'Keep money in structures that hold it for you — forced savings, property, a trusted partner or adviser. Grow in steps you can manage; years that bring your own element or Resource are the ones to build in.' };
    else cap = { key: 'modest', cn: '身弱財輕', title: 'Steady, modest capacity', tone: 'mixed',
      plain: 'Both your Day Master and your wealth are on the lighter side. Wealth builds through steady work and patience rather than big moves.',
      todo: 'Choose low-maintenance savings and investments; build skills and support (Resource and peers) first, and money follows.' };

    var items = [], sources = [], leaks = [];
    var gods = {};
    pillars.forEach(function (q, i) {
      if (i !== 2) gods[godKey(dm, q.stem)] = (gods[godKey(dm, q.stem)] || 0) + 1;
      var km = godKey(dm, C.HIDDEN[q.branch][0]); gods[km] = (gods[km] || 0) + 0.6;
    });
    if ((gods.eat || 0) >= 1 && w.pian + w.zheng >= 0.8) sources.push({ cn: '食神生財', title: 'Your craft feeds your income', plain: 'Food God feeds Wealth: what you enjoy doing and do well turns into money with little strain.' });
    if ((gods.hurt || 0) >= 1 && w.pian + w.zheng >= 0.8) sources.push({ cn: '傷官生財', title: 'Deal-making and selling', plain: 'Hurting Officer feeds Wealth: ideas, persuasion and doing things your own way make money — business, sales, consulting.' });
    if ((gods.off || 0) + (gods.kill || 0) >= 1 && w.zheng + w.pian >= 0.8) sources.push({ cn: '財生官', title: 'Money and status rise together', plain: 'Wealth supports the Officer: income grows with rank and responsibility, and money spent wisely raises your standing.' });
    if (strong && peerShare >= 25 && !followsFlow) leaks.push({ cn: '比劫奪財', title: 'Peers share or drain your money', plain: 'Your own element is heavy (' + peerShare + '%): friends, siblings and partners compete for your wealth — loans, shared costs, guarantees, partnerships.' });
    if ((gods.rob || 0) >= 1 && visible.pian.length) leaks.push({ cn: '劫財見偏財', title: 'Gained, then lost', plain: 'Rob Wealth sits beside exposed Indirect Wealth: windfalls and quick gains tend to leave as fast as they come.' });
    if (cap.key === 'heavy') leaks.push({ cn: '財多身弱', title: 'Money outruns your strength', plain: 'Big sums tire you and slip away; manage less, but keep more.' });

    // The vault: present, and open or closed.
    var vb = GRAVE[we], vaultAt = [], vaultOpen = false;
    pillars.forEach(function (q, i) { if (q.branch === vb) vaultAt.push(LABELS[i]); });
    if (vaultAt.length) vaultOpen = pillars.some(function (q) { return q.branch === SIX_CLASH[vb]; });
    var vault = { branch: C.BRANCHES[vb], opener: C.BRANCHES[SIX_CLASH[vb]], at: vaultAt, open: vaultOpen,
      plain: vaultAt.length ? (vaultOpen
        ? 'Your wealth vault (財庫 ' + C.BRANCHES[vb] + ') sits in the ' + vaultAt.join(' and ') + ' pillar and is clashed open by ' + C.BRANCHES[SIX_CLASH[vb]] + ' in your own chart: money comes in in larger lumps, and goes out as freely.'
        : 'Your wealth vault (財庫 ' + C.BRANCHES[vb] + ') sits in the ' + vaultAt.join(' and ') + ' pillar: a natural store for savings and property. It is closed, so wealth accumulates quietly; years and months of ' + C.BRANCHES[SIX_CLASH[vb]] + ' clash it open and release it.')
        : 'Your chart has no wealth vault (' + C.BRANCHES[vb] + '): savings do not build themselves. Periods that bring ' + C.BRANCHES[vb] + ' are the ones to put money away.' };

    // 橫財: windfall propensity, 0 to 5.
    var wf = [], wfs = 0;
    if (visible.pian.length && rooted) { wfs += 1.5; wf.push('Indirect Wealth (偏財) shows in the ' + visible.pian.join(' and ') + ' stem and is rooted below'); }
    else if (visible.pian.length) { wfs += 0.8; wf.push('Indirect Wealth (偏財) shows in the ' + visible.pian.join(' and ') + ' stem, though thinly rooted'); }
    else if (hidden.pian.length) { wfs += 0.4; wf.push('Indirect Wealth (偏財) is hidden in the ' + hidden.pian.join(' and ') + ' branch'); }
    if ((gods.eat || 0) >= 1 && w.pian > 0.5) { wfs += 1; wf.push('Food God feeds it (食神生偏財)'); }
    if (vaultAt.length && vaultOpen) { wfs += 1; wf.push('the wealth vault is clashed open (沖開財庫)'); }
    else if (vaultAt.length) { wfs += 0.4; wf.push('a wealth vault (財庫) that periods can open'); }
    var horse = HORSE[p.year.branch], horse2 = HORSE[p.day.branch];
    [horse, horse2].forEach(function (hb, k) {
      if (k === 1 && hb === horse) return;
      pillars.forEach(function (q) { if (q.branch === hb && godKey(dm, C.HIDDEN[hb][0]) && ['zheng', 'pian'].indexOf(godKey(dm, C.HIDDEN[hb][0])) >= 0) { wfs += 0.8; wf.push('wealth rides the Sky Horse (馬帶財): money through travel and movement'); } });
    });
    (NOBLEMAN[dm] || []).forEach(function (nb) {
      pillars.forEach(function (q) { if (q.branch === nb && ['zheng', 'pian'].indexOf(godKey(dm, C.HIDDEN[nb][0])) >= 0) { wfs += 0.6; wf.push('wealth sits on your Nobleman (貴人帶財): help brings money'); } });
    });
    if (strong || followsFlow) { wfs += 0.5; wf.push(followsFlow ? 'the chart flows into wealth' : 'the Day Master is strong enough to hold a windfall (身強任財)'); }
    else if (cap.key === 'heavy') { wfs -= 0.5; wf.push('but a weak Day Master struggles to keep large sums (財多身弱)'); }
    if ((gods.rob || 0) >= 1 && visible.pian.length) { wfs -= 0.5; wf.push('Rob Wealth beside it: what comes fast tends to go fast'); }
    wfs = Math.max(0, Math.min(5, r1(wfs)));
    wf = wf.filter(function (x, i) { return wf.indexOf(x) === i; });

    function level(x) { return x >= 2.2 ? 'Strong' : x >= 1 ? 'Present' : x > 0.2 ? 'Light' : 'Absent'; }
    var zLev = level(w.zheng), pLev = level(w.pian);
    var zheng = { score: r1(w.zheng), level: zLev, visible: visible.zheng, hidden: hidden.zheng,
      plain: zLev === 'Absent' ? 'Direct Wealth is missing from your chart: a regular salary alone is unlikely to make you wealthy, and steady income needs deliberate structure.'
        : 'Direct Wealth is ' + zLev.toLowerCase() + ' in your chart' + (visible.zheng.length ? ', exposed in the ' + visible.zheng.join(' and ') + ' stem' : '') + (hidden.zheng.length ? ', held in the ' + hidden.zheng.join(' and ') + ' branch' : '') +
          '. It is earned money — salary, steady clients, savings, assets you manage — arriving ' + PLACE[(visible.zheng[0] || hidden.zheng[0])] + '.',
      todo: zLev === 'Strong' || zLev === 'Present' ? 'Salaried work, steady clients and disciplined saving suit you; build wealth by compounding, not by speculating.'
        : 'Pair your job with structure: automatic saving, a pay rise you negotiate rather than wait for, and a second steady stream.' };
    var pian = { score: r1(w.pian), level: pLev, visible: visible.pian, hidden: hidden.pian,
      plain: pLev === 'Absent' ? 'Indirect Wealth is missing: business, trading and speculation do not come naturally to your chart.'
        : 'Indirect Wealth is ' + pLev.toLowerCase() + ' in your chart' + (visible.pian.length ? ', exposed in the ' + visible.pian.join(' and ') + ' stem' : '') + (hidden.pian.length ? ', held in the ' + hidden.pian.join(' and ') + ' branch' : '') +
          '. It is money that moves — business, commission, trading, investments, side income — arriving ' + PLACE[(visible.pian[0] || hidden.pian[0])] + '.',
      todo: pLev === 'Strong' || pLev === 'Present' ? 'You can make money outside a salary: a side business, commission, investing. Set position limits before you start, not after.'
        : 'Keep investing simple and diversified; business ventures do better with a partner who has the flair you lack.' };
    var heng = { score: wfs, level: wfs >= 3.5 ? 'Marked' : wfs >= 2 ? 'Present' : wfs >= 1 ? 'Light' : 'Faint', why: wf,
      plain: (wfs >= 3.5 ? 'Your chart carries several classical windfall markers: unexpected money is part of your pattern.'
        : wfs >= 2 ? 'Your chart carries some windfall markers: occasional unexpected gains are part of your pattern.'
        : wfs >= 1 ? 'Few windfall markers: unexpected money is occasional and modest.'
        : 'Hardly any windfall markers: your money comes from effort, not luck.') + (wf.length ? ' (' + wf.join('; ') + '.)' : ''),
      todo: 'A windfall marker describes the shape of a life, not the odds of a ticket: lotteries and betting stay negative-sum whatever the chart. Treat unexpected money as capital to protect — put most of it away before spending any.' };

    // Ranked ways to make money.
    var ways = [
      { key: 'salary', label: 'Employment and salary', v: w.zheng + ((gods.off || 0) ? 0.5 : 0) + (cap.key === 'heavy' ? 0.5 : 0) },
      { key: 'business', label: 'Business, sales and commission', v: w.pian + ((gods.hurt || 0) + (gods.eat || 0)) * 0.6 - (cap.key === 'heavy' ? 0.8 : 0) },
      { key: 'invest', label: 'Investing and property', v: (w.zheng + w.pian) / 2 + (vaultAt.length ? 0.8 : 0) + (strong ? 0.4 : 0) },
      { key: 'skill', label: 'Selling a skill or craft (fees, content, teaching)', v: (gods.eat || 0) * 0.8 + (gods.hurt || 0) * 0.6 + (followsFlow ? 1 : 0) }
    ].sort(function (a, b) { return b.v - a.v; }).map(function (x) { return { key: x.key, label: x.label, score: r1(x.v) }; });

    return { dm: C.STEMS[dm], dmElem: de, wealthElem: we, wealthEn: C.ELEM_EN[we], wealthCn: C.ELEM[we],
      zhengStem: C.STEMS.filter(function (s, i) { return C.STEM_ELEM[i] === we && C.STEM_YIN[i] !== C.STEM_YIN[dm]; })[0],
      pianStem: C.STEMS.filter(function (s, i) { return C.STEM_ELEM[i] === we && C.STEM_YIN[i] === C.STEM_YIN[dm]; })[0],
      share: wealthShare, capacity: cap, zheng: zheng, pian: pian, heng: heng, vault: vault,
      sources: sources, leaks: leaks, ways: ways, followsFlow: followsFlow, strong: strong };
  }

  /* ---------------- one period pillar ---------------- */

  function rate(user, N, pl, ctx) {
    ctx = ctx || {};
    var p = user.pillars, D = user.deep, dm = p.day.stem, de = C.STEM_ELEM[dm], we = N.wealthElem;
    var z = 0, pi = 0, h = 0, why = [], warn = [];
    var ks = godKey(dm, pl.stem), kb = godKey(dm, C.HIDDEN[pl.branch][0]);
    var weak = !N.strong && !N.followsFlow;
    if (ks === 'zheng') { z += 1.5; why.push('正財 on the stem'); }
    if (ks === 'pian') { pi += 1.5; h += 1; why.push('偏財 on the stem'); }
    if (kb === 'zheng') { z += 1.2; why.push('正財 in the branch'); }
    if (kb === 'pian') { pi += 1.2; h += 0.6; why.push('偏財 in the branch'); }
    C.HIDDEN[pl.branch].slice(1).forEach(function (x) { var k = godKey(dm, x); if (k === 'zheng') z += 0.4; if (k === 'pian') pi += 0.4; });
    var brings = function (k) { return ks === k || kb === k; };
    var wealthArrives = z + pi > 0.5;
    if (brings('eat')) { pi += 0.8; z += 0.4; h += 0.5; why.push('食神 feeds wealth'); }
    if (brings('hurt')) { pi += 0.8; z += 0.2; why.push('傷官 feeds wealth through deals'); }
    if (brings('peer') || brings('rob')) {
      if (weak && N.share >= 18) { z += 0.5; pi += 0.5; why.push('比劫 gives you strength to carry wealth'); }
      else if (!weak && !N.followsFlow) { z -= 0.8; pi -= 1; h -= 0.5; warn.push(brings('rob') ? '劫財: money shared, lent or lost to others' : '比肩: others compete for your share'); }
      if (N.followsFlow) { z -= 0.6; pi -= 0.6; warn.push('your own element returns and breaks the flow (破格)'); }
    }
    if (brings('off') && (N.zheng.score + N.pian.score) >= 1) { z += 0.3; why.push('Officer: income through rank'); }
    if (brings('res') && N.strong && !wealthArrives) { z -= 0.3; pi -= 0.3; }
    if (wealthArrives && weak && !brings('peer') && !brings('rob') && !brings('res')) {
      z *= 0.6; pi *= 0.6; h *= 0.6; warn.push('財多身弱: opportunity arrives faster than you can hold it');
    }
    var fav = D.favourable || [], unf = D.unfavourable || [];
    [C.STEM_ELEM[pl.stem], C.BRANCH_ELEM[pl.branch]].forEach(function (e) {
      if (fav.indexOf(e) >= 0) { z += 0.3; pi += 0.3; h += 0.2; }
      if (unf.indexOf(e) >= 0) { z -= 0.3; pi -= 0.3; h -= 0.2; }
    });
    // The vault.
    var vb = GRAVE[we], natalB = [p.year.branch, p.month.branch, p.day.branch, p.hour.branch];
    if (natalB.indexOf(vb) >= 0 && pl.branch === SIX_CLASH[vb]) {
      h += 1.5; pi += 0.5; why.push('沖開財庫: the vault ' + C.BRANCHES[vb] + ' is clashed open');
      if (weak) warn.push('an opened vault lets money out as easily as in');
    } else if (pl.branch === vb) { z += 0.6; why.push('財庫 arrives: a time to store and buy property'); }
    // Wealth frames completed by this branch.
    FRAMES.forEach(function (f) {
      if (f.e !== we || f.set.indexOf(pl.branch) < 0) return;
      var have = f.set.filter(function (x) { return x !== pl.branch && natalB.indexOf(x) >= 0; });
      if (have.length === 2) { pi += 1; h += 0.8; z += 0.4; why.push('completes a ' + C.ELEM_EN[we] + ' wealth frame (財局)'); }
    });
    if (SIX_UNION[pl.branch] === p.day.branch) {
      var ue = UNION_ELEM[Math.min(pl.branch, p.day.branch) + '-' + Math.max(pl.branch, p.day.branch)];
      if (ue === we) { z += 0.5; why.push('combines with your Day branch into wealth'); }
    }
    if (pl.branch === SIX_CLASH[p.month.branch]) { z -= 0.7; warn.push('clashes your Month pillar: a change of job or income source'); }
    if ((NOBLEMAN[dm] || []).indexOf(pl.branch) >= 0 && wealthArrives) { h += 0.5; why.push('Nobleman brings the money'); }
    var hb = [HORSE[p.year.branch], HORSE[p.day.branch]];
    if (hb.indexOf(pl.branch) >= 0 && (kb === 'zheng' || kb === 'pian')) { pi += 0.4; h += 0.4; why.push('wealth on the Sky Horse: money through travel'); }
    if ((brings('rob')) && (ks === 'pian' || kb === 'pian' || N.pian.visible.length)) { h -= 0.6; warn.push('劫財 with 偏財: a gain that leaves again'); }
    return { pillar: pl.cn || (C.STEMS[pl.stem] + C.BRANCHES[pl.branch]), god: C.tenGod(dm, pl.stem).cn,
      zheng: r1(z), pian: r1(pi), heng: r1(h), why: why, warn: warn };
  }

  function mix(a, b, wb) {
    return { pillar: a.pillar, god: a.god, zheng: r1(a.zheng + wb * b.zheng), pian: r1(a.pian + wb * b.pian),
      heng: r1(a.heng + wb * Math.max(0, b.heng)), why: a.why, warn: a.warn };
  }
  function band(x) { return x >= 2 ? 'Strong' : x >= 0.8 ? 'Good' : x > -0.6 ? 'Quiet' : 'Weak'; }
  function stars(x) { return Math.max(1, Math.min(5, Math.round(3 + x * 0.9))); }
  function dress(o) {
    o.bands = { zheng: band(o.zheng), pian: band(o.pian), heng: o.heng >= 2 ? 'Window' : o.heng >= 1 ? 'Possible' : 'Closed' };
    o.stars = { zheng: stars(o.zheng), pian: stars(o.pian), heng: Math.max(1, Math.min(5, Math.round(1 + o.heng * 1.2))) };
    o.guard = o.warn.length > 0 && Math.max(o.zheng, o.pian) < 0.8;
    return o;
  }

  function yearPillar(y) {
    var A = global.QPAstro, t = A.termsForYear(y), g = A.jdToLocal ? A.jdToLocal(t[0].jd + 150) : A.jdToGreg(t[0].jd + 150);
    return C.fourPillars(g.y, g.m, g.d, 12, 0).year;
  }
  function iso(jd) { var A = global.QPAstro, g = A.jdToLocal ? A.jdToLocal(jd) : A.jdToGreg(jd);
    return g.y + '-' + (g.m < 10 ? '0' : '') + g.m + '-' + (g.d < 10 ? '0' : '') + g.d; }

  function monthsOf(user, N, year, yr) {
    var A = global.QPAstro, terms = A.termsForYear(year), nextL = A.termsForYear(year + 1)[0].jd, months = [];
    for (var k = 0; k < 12; k++) {
      var t0 = terms[k * 2], t1 = k < 11 ? terms[k * 2 + 2] : { jd: nextL };
      var g = A.jdToLocal ? A.jdToLocal(t0.jd + 0.6) : A.jdToGreg(t0.jd + 0.6);
      var mp = C.fourPillars(g.y, g.m, g.d, 12, 0).month;
      var mo = dress(mix(rate(user, N, mp), yr, 0.5));
      mo.start = iso(t0.jd + 0.6); mo.end = iso(t1.jd - 0.4); mo.term = t0.name;
      months.push(mo);
    }
    return months;
  }
  function analyse(user, opts) {
    opts = opts || {};
    var A = global.QPAstro, F = global.QPFib, N = natal(user);
    var nowY = opts.thisYear || new Date().getFullYear(), year = opts.year || nowY;
    var bf = F.bazi(user), luckList = bf.luck || [];
    var luck = luckList.map(function (l) {
      var r = dress(rate(user, N, l.pillar));
      r.start = l.start; r.end = l.end; r.from = l.from; r.to = l.to; r.current = l.current; return r;
    });
    function luckAt(isoDate) { return luckList.filter(function (x) { return x.start <= isoDate && isoDate < x.end; })[0]; }
    var years = [];
    for (var y = nowY - 1; y <= nowY + 5; y++) {
      var yp = yearPillar(y), lk = luckAt(y + '-08-01');
      var ry = rate(user, N, yp), rl = lk ? rate(user, N, lk.pillar) : null;
      var o = dress(rl ? mix(ry, rl, 0.4) : ry); o.year = y; o.luck = lk ? lk.pillar.cn : ''; o.current = y === nowY;
      years.push(o);
    }
    var yp0 = yearPillar(year), yr = rate(user, N, yp0), months = monthsOf(user, N, year, yr);
    // For the current year, look ahead twelve months from today instead of over the solar year.
    var days;
    if (opts.today && year === nowY) {
      var y1 = yearPillar(year + 1), yr1 = rate(user, N, y1), m1 = monthsOf(user, N, year + 1, yr1);
      var end = (+opts.today.slice(0, 4) + 1) + opts.today.slice(4);
      days = windfallDays(user, N, year, months, yr, true).concat(windfallDays(user, N, year + 1, m1, yr1, true))
        .filter(function (d) { return d.iso >= opts.today && d.iso < end; });
      rankDays(days);
    } else { days = windfallDays(user, N, year, months, yr); }
    var windows = windfallWindows(user, N, days, 8);
    var guardDays = days.filter(function (d) { return d.warn.length; }).sort(function (a, b) { return a.score - b.score; }).slice(0, 6)
      .sort(function (a, b) { return a.iso < b.iso ? -1 : 1; });
    var thisYear = years.filter(function (x) { return x.year === year; })[0] || dress(yr);
    return { natal: N, luck: luck, years: years, months: months, year: year, yearPillar: yp0.cn, yearRating: thisYear,
      best: { zheng: months.slice().sort(function (a, b) { return b.zheng - a.zheng; })[0],
              pian: months.slice().sort(function (a, b) { return b.pian - a.pian; })[0],
              heng: months.filter(function (m) { return m.heng >= 2; }).sort(function (a, b) { return b.heng - a.heng; }).slice(0, 3)
                .sort(function (a, b) { return a.start < b.start ? -1 : 1; }) },
      guard: months.filter(function (m) { return m.guard; }), windows: windows, ahead: !!(opts.today && year === nowY), guardDays: guardDays, days: days };
  }

  /* ---------------- 橫財 windows to the day ----------------
   * Every day of the solar year is scored for windfall: the day pillar read against the chart (rate), plus half its
   * month and a quarter of its year. Each day then gets an index: its percentile among all the days of that year
   * (100 = the strongest day). Windows are runs of days in the top 12%, joined across a one-day gap. Each window
   * carries its peak day, the two best hours of that day, and a likelihood band from the peak's index. The index is
   * relative to the person's own year — how strongly the classical windfall markers line up — not the odds of a win. */
  var HOURS = ['23:00–00:59', '01:00–02:59', '03:00–04:59', '05:00–06:59', '07:00–08:59', '09:00–10:59',
    '11:00–12:59', '13:00–14:59', '15:00–16:59', '17:00–18:59', '19:00–20:59', '21:00–22:59'];
  var WD = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  function rankDays(days) {
    var sorted = days.map(function (d) { return d.score; }).sort(function (a, b) { return a - b; });
    days.forEach(function (d) {
      var below = 0; while (below < sorted.length && sorted[below] < d.score) below++;
      var eq = 0; while (below + eq < sorted.length && sorted[below + eq] === d.score) eq++;
      d.index = Math.round((below + eq / 2) / sorted.length * 100);
    });
  }
  function windfallDays(user, N, year, monthList, yr, noRank) {
    var A = global.QPAstro, t0 = A.termsForYear(year)[0].jd, t1 = A.termsForYear(year + 1)[0].jd, days = [];
    for (var jd = Math.floor(t0 + 0.6) + 0.5; jd < t1 - 0.4; jd += 1) {
      var g = A.jdToLocal ? A.jdToLocal(jd) : A.jdToGreg(jd), fp = C.fourPillars(g.y, g.m, g.d, 12, 0);
      var isoD = g.y + '-' + (g.m < 10 ? '0' : '') + g.m + '-' + (g.d < 10 ? '0' : '') + g.d;
      var mo = monthList.filter(function (m) { return m.start <= isoD && isoD <= m.end; })[0] || monthList[0];
      var rd = rate(user, N, fp.day);
      var sc = rd.heng + 0.5 * mo.heng + 0.25 * Math.max(0, yr.heng) + 0.15 * rd.pian;
      days.push({ iso: isoD, y: g.y, m: g.m, d: g.d, wd: WD[new Date(Date.UTC(g.y, g.m - 1, g.d)).getUTCDay()], pillar: fp.day.cn,
        month: mo.pillar, score: r1(sc), dayHeng: rd.heng, why: rd.why, warn: rd.warn, mWhy: mo.why });
    }
    if (!noRank) rankDays(days);
    return days;
  }
  function bestHours(user, N, d) {
    var hs = [];
    for (var k = 0; k < 12; k++) {
      var hp = C.fourPillars(d.y, d.m, d.d, k === 0 ? 0 : 2 * k, 0).hour, r = rate(user, N, hp);
      hs.push({ branch: C.BRANCHES[hp.branch], pillar: hp.cn, range: HOURS[hp.branch], score: r.heng + 0.3 * r.pian, why: r.why });
    }
    return hs.sort(function (a, b) { return b.score - a.score; }).slice(0, 2);
  }
  function likelihood(ix) {
    return ix >= 99 ? { band: 'Very high', note: 'the strongest few days of your year' } : ix >= 96 ? { band: 'High', note: 'among the top 4% of your days' }
      : ix >= 92 ? { band: 'Moderate', note: 'among the top 8% of your days' } : { band: 'Mild', note: 'above your usual days' };
  }
  function windfallWindows(user, N, days, max) {
    var hot = days.map(function (d) { return d.index >= 88; }), out = [], i = 0;
    while (i < days.length) {
      if (!hot[i]) { i++; continue; }
      var j = i; while (j + 1 < days.length && (hot[j + 1] || (j + 2 < days.length && hot[j + 2] && !hot[j + 1] && days[j + 1].warn.length === 0))) j++;
      var run = days.slice(i, j + 1), peak = run.slice().sort(function (a, b) { return b.score - a.score; })[0];
      var why = peak.why.concat(peak.mWhy).filter(function (x, k, a) { return a.indexOf(x) === k; });
      var lk = likelihood(peak.index);
      out.push({ start: run[0].iso, end: run[run.length - 1].iso, days: run.length, peak: peak.iso, peakWd: peak.wd, peakPillar: peak.pillar,
        month: peak.month, index: peak.index, score: peak.score, likelihood: lk.band, likelihoodNote: lk.note, why: why,
        warn: peak.warn, hours: bestHours(user, N, peak),
        list: run.map(function (d) { return { iso: d.iso, wd: d.wd, pillar: d.pillar, index: d.index }; }) });
      i = j + 1;
    }
    return out.sort(function (a, b) { return b.score - a.score; }).slice(0, max || 8).sort(function (a, b) { return a.start < b.start ? -1 : 1; });
  }

  // Singapore Pools draw days inside a window: 4D on Wed, Sat and Sun; TOTO on Mon and Thu.
  function draws(x) {
    var d4 = x.list.filter(function (d) { return ['Wed', 'Sat', 'Sun'].indexOf(d.wd) >= 0; }).map(function (d) { return d.iso + ' ' + d.wd; });
    var dt = x.list.filter(function (d) { return ['Mon', 'Thu'].indexOf(d.wd) >= 0; }).map(function (d) { return d.iso + ' ' + d.wd; });
    return (d4.length ? '; 4D draws: ' + d4.join(', ') : '') + (dt.length ? '; TOTO draws: ' + dt.join(', ') : '');
  }
  /** A plain-text summary for the AI and for Ask. */
  function text(w, name) {
    var N = w.natal, L = [];
    L.push((name || 'The person') + ': Day Master ' + N.dm + ', wealth element ' + N.wealthEn + ' (' + N.share + '%). 正財 stem ' + N.zhengStem + ', 偏財 stem ' + N.pianStem + '.');
    L.push('Capacity: ' + N.capacity.cn + ' — ' + N.capacity.plain);
    L.push('正財 ' + N.zheng.level + ': ' + N.zheng.plain);
    L.push('偏財 ' + N.pian.level + ': ' + N.pian.plain);
    L.push('橫財 ' + N.heng.level + ' (' + N.heng.score + '/5): ' + N.heng.why.join('; '));
    L.push('Vault: ' + N.vault.plain);
    if (N.sources.length) L.push('Sources: ' + N.sources.map(function (s) { return s.cn + ' ' + s.title; }).join('; '));
    if (N.leaks.length) L.push('Leaks: ' + N.leaks.map(function (s) { return s.cn + ' ' + s.title; }).join('; '));
    L.push('Ways ranked: ' + N.ways.map(function (x) { return x.label; }).join(' > '));
    L.push('Luck pillars (正財/偏財/橫財): ' + w.luck.map(function (l) { return l.pillar + ' ' + l.start.slice(0, 4) + (l.current ? '*' : '') + ' ' + l.zheng + '/' + l.pian + '/' + l.heng; }).join(', '));
    L.push('Years: ' + w.years.map(function (y) { return y.year + ' ' + y.pillar + ' ' + y.zheng + '/' + y.pian + '/' + y.heng + (y.warn.length ? ' [' + y.warn.join('; ') + ']' : ''); }).join(', '));
    L.push('Months of ' + w.year + ': ' + w.months.map(function (m) { return m.pillar + ' ' + m.start + ' ' + m.zheng + '/' + m.pian + '/' + m.heng + (m.why.length ? ' (' + m.why.join('; ') + ')' : '') + (m.warn.length ? ' [' + m.warn.join('; ') + ']' : ''); }).join(' | '));
    L.push('橫財 windows of ' + w.year + ' (index = percentile of the person\'s own days, 100 strongest): ' + (w.windows || []).map(function (x) {
      return x.start + (x.end !== x.start ? ' to ' + x.end : '') + ', peak ' + x.peak + ' ' + x.peakWd + ' (' + x.peakPillar + ' day, index ' + x.index + ', ' + x.likelihood + '), best hours ' +
        x.hours.map(function (h) { return h.branch + ' ' + h.range; }).join(' and ') + draws(x) + (x.why.length ? '; ' + x.why.join('; ') : '') + (x.warn.length ? ' [' + x.warn.join('; ') + ']' : ''); }).join(' | '));
    L.push('Guard days: ' + (w.guardDays || []).map(function (d) { return d.iso + ' ' + d.pillar + ' (' + d.warn.join('; ') + ')'; }).join(', '));
    return L.join('\n');
  }

  global.QPWealth = { analyse: analyse, natal: natal, rate: rate, text: text, draws: draws };
})(typeof window !== 'undefined' ? window : this);
