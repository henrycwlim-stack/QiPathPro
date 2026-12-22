/*
 * QiPath Pro: Insights reports (洞見) — Destiny, Affinity and Compatibility, each written for two readers.
 *
 * Every finding is an item { h, tone, c, p }:
 *   c  the client view: plain English, direct, no jargon;
 *   p  the practitioner view: the stems, branches, ten gods, symbolic stars, Zi Wei palaces and stars, Qimen doors,
 *      stars and deities, pillars, clashes and combinations the finding was read from, and how they were weighed.
 * Sections are { key, title, cn, intro, items }. The app shows the client lines alone, or both; the PDFs do the same.
 *
 * Sources: the BaZi chart and its deep analysis (user.deep, QPBaziPlus), the luck pillars, the Zi Wei board and its
 * decades, the Qimen Destiny chart, the Convergence engine (BaZi, Zi Wei and Qimen year reads with the user's
 * calibration and the supporting sources), Life Areas, Health & Longevity, and the life events the user entered under
 * Calibrate › Birth Time. Past years are re-read with the same engine that reads the future, so the past patterns are
 * a check on the method as much as a story: where they do not match what happened, the user is told to trust events.
 */
(function (global) {
  'use strict';
  var C = global.QPCore;
  function safe(f, d) { try { var v = f(); return v == null ? d : v; } catch (e) { return d; } }
  function mod(a, n) { return ((a % n) + n) % n; }
  function r1(x) { return Math.round(x * 10) / 10; }
  function list(a) { a = (a || []).filter(Boolean); return a.length < 2 ? (a[0] || '') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]; }
  function cap(t) { return t ? t.charAt(0).toUpperCase() + t.slice(1) : t; }
  function uniq(a) { return a.filter(function (v, i) { return a.indexOf(v) === i; }); }
  function item(h, c, p, tone) { return { h: h, c: [].concat(c || []).filter(Boolean), p: [].concat(p || []).filter(Boolean), tone: tone || '' }; }
  function aOr(w) { return (/^[AEIOU]/.test(w) ? 'an ' : 'a ') + w; }
  function nowYear() { return new Date().getFullYear(); }
  function ageIn(user, y) { return y - user.birth.y; }

  /* ---------------- reference tables ---------------- */
  // The five elements, index 0 Wood … 4 Water, as the app numbers them.
  var EL = [
    { en: 'Wood', cn: '木', colours: 'greens and teals', dir: 'East', act: 'learning, walks among trees, plants at home, stretching, starting things', work: 'education, publishing, design, health and wellness, environment, consulting',
      body: 'liver, tendons and eyes', trait: 'growth, kindness and planning', excess: 'impatience, over-committing and flashes of anger', spot: 'the neck, the sides of the body and the scalp',
      touch: 'playful movement, stretching together, firm massage along the sides and shoulders', effect: 'loosens tension and frees stuck energy (Liver qi moving)', season: 'spring' },
    { en: 'Fire', cn: '火', colours: 'reds, oranges and purples', dir: 'South', act: 'sunlight, cardio, socialising, warm light, being seen, performing', work: 'media, marketing, entertainment, energy, electronics, beauty, hospitality',
      body: 'heart and circulation', trait: 'warmth, visibility and passion', excess: 'burnout, rashness and anxiety', spot: 'the lips, chest, inner arms and palms',
      touch: 'kissing, eye contact, warm words and praise, a warm room', effect: 'raises the heart rate and flushes the skin; joy and excitement (Heart Fire rising)', season: 'summer' },
    { en: 'Earth', cn: '土', colours: 'yellows, beiges and browns', dir: 'the centre, North-east and South-west', act: 'routine, cooking, gardening, pottery, steady walks, a tidy home', work: 'property, construction, agriculture, insurance, HR, administration, care work',
      body: 'stomach, spleen and digestion', trait: 'stability, trust and care', excess: 'worry, stagnation and stubbornness', spot: 'the belly, waist and inner thighs',
      touch: 'slow full-body massage, warmth on the belly, a comfortable unhurried setting', effect: 'settles and comforts; arousal builds steadily (Spleen-Stomach nourished)', season: 'the turn of each season' },
    { en: 'Metal', cn: '金', colours: 'whites, greys, golds and silvers', dir: 'West and North-west', act: 'decluttering, breathwork, structure, precise crafts, finance', work: 'finance, law, engineering, IT, machinery, quality and compliance, jewellery',
      body: 'lungs and skin', trait: 'decisiveness, standards and justice', excess: 'rigidity, criticism and grief held in', spot: 'the skin itself — the back, the nape and the forearms',
      touch: 'feather-light fingertip touch, breath on the skin, a clean, crisp, uncluttered room', effect: 'heightens skin sensitivity and deepens the breath (Lung qi opening)', season: 'autumn' },
    { en: 'Water', cn: '水', colours: 'blacks, navies and blues', dir: 'North', act: 'rest, swimming, travel, reading, reflection, a water feature', work: 'trade, logistics, travel, communication, research, beverages, counselling',
      body: 'kidneys, bladder, ears and bones', trait: 'wisdom, adaptability and depth', excess: 'fear, drifting and over-thinking', spot: 'the lower back, ears, inner ankles and feet',
      touch: 'slow sustained pressure on the lower back and feet, dim light, the sound of water, no rush', effect: 'calms the nerves and deepens arousal (Kidney essence, 精, conserved)', season: 'winter' }
  ];
  // The fourteen Zi Wei main stars: how they show in the self, in love, and in looks (the 夫妻 palace describes the partner).
  var ZWS = {
    '紫微': ['a natural centre of gravity: dignified, wants to lead, dislikes being managed', 'wants a partner they can be proud of, and needs respect', 'composed and well-groomed, with a presence that fills a room'],
    '天机': ['a quick strategist: curious, restless mind, a good planner who can over-think', 'love starts in conversation; needs a mentally lively partner', 'slim and animated, with alert, quick eyes'],
    '太阳': ['generous and outgoing, gives energy to others and needs to be seen', 'warm and giving, and can give more than they get', 'an open, bright face; broad-shouldered or full-faced'],
    '武曲': ['decisive, money-minded and tough; acts rather than talks', 'shows love by providing; can be blunt', 'firm features, a strong jaw, a compact sturdy build'],
    '天同': ['easy-going, kind, seeks comfort and harmony', 'affectionate and playful, avoids conflict', 'a soft or round face, youthful and pleasant'],
    '廉贞': ['intense, principled and complex; drawn to reform and to passion', 'passionate and loyal but intense; jealousy is a risk', 'striking, sharp features and a magnetic look'],
    '天府': ['steady and prudent, a keeper of resources', 'reliable, wants security and comfort', 'a full face, gentle and well kept, a solid build'],
    '太阴': ['sensitive, refined and private, careful with money', 'tender and romantic, needs emotional security', 'fair, soft and refined, with gentle eyes'],
    '贪狼': ['many talents and appetites: social, charming, wants experience', 'charismatic and flirtatious, strong desire, needs variety', 'attractive, expressive and stylish'],
    '巨门': ['analytical, sceptical and persuasive; speaks their mind', 'needs honest talk, and words can wound', 'a notable voice or mouth, a serious expression'],
    '天相': ['a fair-minded helper, diplomatic, likes order and appearances', 'considerate and loyal, values propriety', 'neat, well dressed, pleasant and approachable'],
    '天梁': ['a protective elder: principled, a natural adviser', 'protective, can parent the partner; an age gap is common', 'mature, calm and dignified; may look older than they are'],
    '七杀': ['bold, independent and decisive; thrives on challenge', 'intense and direct, needs freedom and a strong partner', 'strong, sharp-eyed and athletic, a commanding look'],
    '破军': ['a pioneer who breaks and rebuilds; restless and daring', 'all-or-nothing; relationships go through big changes', 'a bold style, energetic and unconventional']
  };
  var ZW_HARSH = { '擎羊': 'Ram (擎羊), sharp conflict', '陀罗': 'Spinning Top (陀罗), delays and drag', '火星': 'Fire Star (火星), sudden flare-ups', '铃星': 'Bell Star (铃星), lingering worry',
    '地空': 'Void (地空), things that evaporate', '地劫': 'Robbery (地劫), losses', '化忌': 'Jealousy transform (化忌), obsession and obstruction' };
  var ZW_KIND = { '左辅': 'Left Assistant (左辅), support', '右弼': 'Right Assistant (右弼), support', '文昌': 'Literary Star (文昌), refinement', '文曲': 'Arts Star (文曲), charm and talent',
    '天魁': 'Noble (天魁), help from above', '天钺': 'Noble (天钺), quiet help', '红鸾': 'Red Phoenix (红鸾), romance', '天喜': 'Celestial Joy (天喜), happy events', '禄存': 'Prosperity (禄存), resources' };
  var DOOR = { '开': ['Open Door (开门)', 'openings, career and public life'], '休': ['Rest Door (休门)', 'rest, recovery and good relations'], '生': ['Life Door (生门)', 'growth, wealth and property'],
    '伤': ['Harm Door (伤门)', 'competition, effort and injury'], '杜': ['Delusion Door (杜门)', 'hiding, technical skill and blocks'], '景': ['Scenery Door (景门)', 'visibility, image and documents'],
    '死': ['Death Door (死门)', 'endings, stagnation, land and old matters'], '惊': ['Fear Door (惊门)', 'alarm, disputes and speech'] };
  var DEITY = { '值符': 'Chief (值符): authority and backing', '腾蛇': 'Serpent (腾蛇): anxiety, illusion and twists', '太阴': 'Moon (太阴): hidden help and careful planning', '六合': 'Harmony (六合): partnership and union',
    '白虎': 'Tiger (白虎): force, pressure and injury', '玄武': 'Tortoise (玄武): cunning, secrets and loss', '九地': 'Earth (九地): patience and staying power', '九天': 'Heaven (九天): ambition and expansion' };
  // Macro events (global, and East and South-east Asia), with the direction they pushed most lives.
  var MACRO = [
    [1973, -1, 'World', 'the first oil shock and a global recession'], [1979, -1, 'World', 'the second oil shock'],
    [1985, -1, 'Asia', 'the mid-1980s recession in South-east Asia'], [1987, -1, 'World', 'the Black Monday crash'],
    [1991, -1, 'World', 'the Gulf War and early-1990s recession'], [1993, 1, 'Asia', 'the Asian Tiger boom'],
    [1997, -1, 'Asia', 'the Asian Financial Crisis'], [1998, -1, 'Asia', 'the Asian crisis at its deepest'],
    [1999, 1, 'World', 'the dot-com boom'], [2001, -1, 'World', 'the dot-com bust and 9/11'],
    [2003, -1, 'Asia', 'SARS'], [2006, 1, 'World', 'the mid-2000s China and commodities boom'],
    [2008, -1, 'World', 'the Global Financial Crisis'], [2009, -1, 'World', 'the Great Recession'],
    [2010, 1, 'World', 'the post-crisis recovery'], [2015, -1, 'Asia', 'the China stock crash and commodity slump'],
    [2020, -1, 'World', 'the COVID-19 pandemic'], [2021, 1, 'World', 'the stimulus and asset boom'],
    [2022, -1, 'World', 'the inflation and interest-rate shock'], [2024, 1, 'World', 'the AI investment boom']
  ];
  var PERIODS = [[7, 1984, 2003, 3, 'Period 7 (七運, Metal)'], [8, 2004, 2023, 2, 'Period 8 (八運, Earth)'], [9, 2024, 2043, 1, 'Period 9 (九運, Fire)'], [1, 2044, 2063, 4, 'Period 1 (一運, Water)']];

  /* ---------------- shared reading ---------------- */
  function luckOf(user) {
    var L = user.luck && user.luck.pillars ? user.luck.pillars : null;
    var F = safe(function () { return global.QPFib.bazi(user).luck; }, []);
    return (F && F.length ? F : (L || []).map(function (x) { return { pillar: x.pillar, from: x.from, to: x.to, score: 0, notes: [] }; }));
  }
  function decadesOf(user) { return safe(function () { return global.QPSystems.zwdsDecades(user.zwds, user.pillars.year.stem, user.gender).decades; }, []); }
  function qimenOf(user) {
    return safe(function () {
      var Q = global.QPQimen, res = Q.chartFor('destiny', null, user.birth), dp = Q.destinyProfile(res, user);
      var lp = safe(function () { return Q.lifePalaces(res.chart, dp, res.pillars).list; }, []);
      return { res: res, dp: dp, lp: lp, at: function (n) { return res.chart.palacesByNumber ? res.chart.palacesByNumber[n] : null; } };
    }, null);
  }
  function qmPalaceLine(Q, n) {
    var p = Q && Q.at(n); if (!p) return '';
    var d = p.door && DOOR[p.door.char], dei = p.deity && DEITY[p.deity.char];
    return 'palace ' + n + ' ' + (p.name || '') + ' (' + (p.dir || '') + '): ' + (d ? d[0] : '') + (p.star ? ', star ' + p.star.char : '') + (dei ? ', deity ' + dei.split(':')[0] : '') +
      (p.heavenStem ? ', heaven stem ' + p.heavenStem.char : '') + (p.earthStem ? ' over earth stem ' + p.earthStem.char : '') + (p.isEmpty ? ', void (空亡)' : '');
  }
  function zwPalace(user, name) { return (user.zwds && user.zwds.palaces || []).filter(function (p) { return p.name === name; })[0]; }
  function zwLine(p) {
    if (!p) return '';
    var st = p.stars.length ? p.stars.map(function (s, i) { return s + ' ' + (p.starsEn[i] || '') + (p.bright && p.bright[i] ? ' (' + p.bright[i] + ')' : ''); }).join(', ') : 'no main star (borrows from the opposite palace)';
    return p.name + ' ' + p.nameEn + ' palace in ' + p.stemCn + p.branchCn + ': ' + st + (p.minors && p.minors.length ? '; minor stars ' + p.minors.join(' ') : '');
  }
  function zwStarsOf(p, opp) { return p && p.stars.length ? p.stars : opp ? opp.stars : []; }
  function opposite(user, p) { return p ? (user.zwds.palaces || []).filter(function (q) { return q.branch === mod(p.branch + 6, 12); })[0] : null; }
  function yearScore(user, y, cal) {
    return safe(function () {
      var f = global.QPConverge.forYear(user, y, cal), by = {};
      f.areas.forEach(function (a) { by[a.key] = a; });
      var core = ['career', 'wealth', 'health', 'spouse', 'relatives', 'colleagues'].map(function (k) { return by[k] ? by[k].score : 0; });
      return { y: y, age: ageIn(user, y), score: r1(core.reduce(function (s, v) { return s + v; }, 0) / core.length), by: by, f: f };
    }, { y: y, age: ageIn(user, y), score: 0, by: {}, f: null });
  }
  function calOf(user) { return safe(function () { return global.QPConverge.build(user).cal; }, null); }
  function events(user) { try { return JSON.parse(localStorage.getItem('qipath.rectify.' + user.id) || '[]') || []; } catch (e) { return []; } }
  function levelWord(s) { return s >= 1.2 ? 'a high tide' : s >= 0.4 ? 'a good year' : s <= -1.2 ? 'a low ebb' : s <= -0.4 ? 'a harder year' : 'an even year'; }
  function godsSorted(A) { return (A.profile && A.profile.gods || []).filter(function (g) { return g.present; }).sort(function (a, b) { return b.pct - a.pct; }); }
  function spouseElem(user) { var de = user.deep.dayMasterElem; return user.gender === 'M' ? mod(de + 2, 5) : mod(de + 3, 5); }
  function relLines(D) {
    var R = D.relations || {}, out = [];
    ['clashes', 'harms', 'punishments', 'destructions', 'unions', 'frames', 'stemUnions', 'stemClashes'].forEach(function (k) {
      (R[k] || []).forEach(function (x) { out.push({ kind: k, line: (x.pair || '') + ' ' + (x.cn || '') + ' ' + (x.en || ''), note: x.note || '' }); });
    });
    return out;
  }
  function triadOf(b) { return [mod(b + 4, 12), mod(b + 8, 12)]; }
  function harmOf(b) { return safe(function () { var m = { 0: 7, 7: 0, 1: 6, 6: 1, 2: 5, 5: 2, 3: 4, 4: 3, 8: 11, 11: 8, 9: 10, 10: 9 }; return m[b]; }, null); }

  function base(user) {
    var y = nowYear(), A = safe(function () { return global.QPBaziPlus.all(user, y); }, {}), D = user.deep;
    return { y: y, A: A, D: D, p: user.pillars, luck: luckOf(user), dec: decadesOf(user), Q: qimenOf(user), cal: calOf(user), ev: events(user) };
  }
  // One scan of the years, birth + 6 to now + 10, shared by Destiny and Affinity.
  var scanCache = {};
  function scan(user, cal) {
    var key = user.id + '|' + user.birth.y + user.birth.m + user.birth.d + user.birth.hour + user.gender + '|' + nowYear() + '|' + safe(function () { return global.QPSources.stamp(user); }, '');
    if (scanCache.key === key) return scanCache.v;
    var out = [];
    for (var y = user.birth.y + 6; y <= nowYear() + 10; y++) out.push(yearScore(user, y, cal));
    scanCache = { key: key, v: out };
    return out;
  }

  /* ================================================================== DESTINY ================================================================== */
  function destiny(user) {
    var B = base(user), A = B.A, D = B.D, p = B.p, y = B.y, sections = [];
    var gods = godsSorted(A), fav = D.favourable || [], unf = D.unfavourable || [];
    var ming = (user.zwds.palaces || []).filter(function (q) { return q.isMing; })[0], mingOpp = opposite(user, ming), mingStars = zwStarsOf(ming, mingOpp);
    var years = scan(user, B.cal), past = years.filter(function (r) { return r.y < y; }), future = years.filter(function (r) { return r.y >= y; });
    var Q = B.Q, dp = Q && Q.dp;

    /* 1. The foundation */
    var f = [];
    f.push(item('Who you are at the core',
      [A.day && A.day.nature, A.day && A.day.image, ming ? 'In Zi Wei terms you are ' + list(mingStars.map(function (s) { return ZWS[s] ? ZWS[s][0] : s; })) + '.' : ''],
      ['Day Master ' + C.STEMS[p.day.stem] + ' (' + D.dayMasterEn + '), sitting on ' + C.BRANCHES[p.day.branch] + ' — the Day pillar ' + (A.day ? A.day.cn + ', Nayin ' + A.day.nayin : '') + '.' +
        (A.day && A.day.stageText ? ' Twelve-stage position: ' + A.day.stage + '. ' + A.day.stageText : ''),
       'Strength: ' + (D.strength ? D.strength.verdict + ' (score ' + D.strength.score + ', born in the ' + D.strength.season.cn + ' ' + D.strength.season.en + ' stage of its season)' : '') + ' — ' + (D.strong ? 'a strong' : 'a weak') + ' Day Master' + (typeof D.diagnosis === 'string' ? '. ' + D.diagnosis : D.diagnosis && D.diagnosis.text ? '. ' + D.diagnosis.text : '') + '.',
       ming ? 'Zi Wei Life palace (命宫): ' + zwLine(ming) + (ming.stars.length ? '' : '; read through the opposite palace: ' + zwLine(mingOpp)) + '.' : '',
       dp ? 'Qimen Destiny: Day stem ' + dp.destiny.lifeStem + ' sits in palace ' + dp.destiny.palace + ' ' + dp.destiny.name + ' (' + dp.destiny.dir + ') with the ' + (dp.destiny.doorEn || '') + ' door ' + dp.destiny.door + ', star ' + dp.destiny.star + ' (' + dp.destiny.starEn + ') and deity ' + dp.destiny.guardian + '; door strength ' + (dp.destiny.doorStrength ? dp.destiny.doorStrength.cn + ' ' + dp.destiny.doorStrength.en : '') + '.' : '']));
    var gifts = gods.slice(0, 3).map(function (g) { return g.gift; });
    var goodStars = (D.stars || []).filter(function (s) { return s.tone === 'good'; });
    f.push(item('Strengths and gifts',
      ['Your natural gifts: ' + list(gifts) + '.', goodStars.length ? 'You also have ' + list(goodStars.slice(0, 3).map(function (s) { return s.note.split('.')[0].toLowerCase(); })) + '.' : '',
       A.structures && A.structures.groups && A.structures.groups[0] ? A.structures.groups[0].nature + ' ' + A.structures.groups[0].atWork : ''],
      ['Strongest ten gods by weight: ' + gods.slice(0, 4).map(function (g) { return g.cn + ' ' + g.en + ' ' + g.pct + '% (' + g.where.join(', ') + ')'; }).join('; ') + '.',
       goodStars.length ? 'Auspicious symbolic stars (神煞): ' + goodStars.map(function (s) { return s.cn + ' ' + s.en + ' in the ' + s.at.join(' and ') + ' pillar' + (s.at.length > 1 ? 's' : ''); }).join('; ') + '.' : '',
       A.structures && A.structures.groups ? 'Ten-god groups: ' + A.structures.groups.slice(0, 3).map(function (g) { return g.cn + ' ' + g.en + ' ' + g.share + '%'; }).join(', ') + '; the leading group sets the working style.' : ''], 'good'));
    var badStars = (D.stars || []).filter(function (s) { return s.tone !== 'good'; }), rels = relLines(D).filter(function (r) { return /clash|harm|punish|destruct/.test(r.kind); });
    var heavy = D.shares ? D.shares.indexOf(Math.max.apply(null, D.shares)) : 0;
    f.push(item('Blind spots',
      [gods.slice(0, 2).map(function (g) { return cap(g.watch); }).join('. ') + '.',
       unf.indexOf(heavy) >= 0 ? 'Your chart carries a lot of ' + EL[heavy].en + ', which does not help you: when it runs too high you can slip into ' + EL[heavy].excess + '.' : '',
       rels.length ? 'There is inner friction in your chart: ' + rels.slice(0, 2).map(function (r) { return r.note.split('.')[0].toLowerCase(); }).join('; ') + '.' : '',
       badStars.length ? cap(badStars[0].note) : ''],
      ['Watch-points of the leading gods: ' + gods.slice(0, 3).map(function (g) { return g.en + ' — ' + g.watch; }).join('; ') + '.',
       'Element shares (Wood, Fire, Earth, Metal, Water): ' + (D.shares || []).join('%, ') + '%. Unfavourable elements: ' + unf.map(function (e) { return EL[e].en + ' ' + EL[e].cn; }).join(', ') + '.',
       rels.length ? 'Natal relations: ' + rels.map(function (r) { return r.line; }).join('; ') + '.' : 'No natal clashes, harms, punishments or destructions.',
       badStars.length ? 'Challenging stars: ' + badStars.map(function (s) { return s.cn + ' ' + s.en + ' (' + s.at.join(', ') + ')'; }).join('; ') + '.' : '',
       ming && ming.minors ? 'Harsh minors in or opposite the Life palace: ' + (ming.minors.concat(mingOpp ? mingOpp.minors : []).filter(function (m) { return ZW_HARSH[m]; }).map(function (m) { return ZW_HARSH[m]; }).join('; ') || 'none') + '.' : ''], 'caution'));
    var focus = A.useful && A.useful.focus;
    f.push(item('Your life manual',
      ['What works for you: ' + list(fav.slice(0, 2).map(function (e) { return EL[e].trait; })) + '. Bring in ' + list(fav.slice(0, 2).map(function (e) { return EL[e].colours; })) + ', face ' + list(fav.slice(0, 2).map(function (e) { return EL[e].dir; })) + ' when you can, and make room for ' + EL[fav[0]].act + '.',
       focus ? 'Your best lever is ' + focus.gift + '. Work that uses it: ' + focus.work + '.' : '',
       'Fields that suit your elements: ' + EL[fav[0]].work + '.',
       unf.length ? 'Go lighter on ' + list(unf.map(function (e) { return EL[e].en; })) + ': too much of it shows as ' + EL[unf[0]].excess + '.' : '',
       dp && dp.lifeGua ? 'Your best direction to sit, sleep or work facing is ' + dp.lifeGua.best + '.' : ''],
      ['Useful god (用神) analysis: favourable ' + fav.map(function (e) { return EL[e].en + ' ' + EL[e].cn; }).join(', ') + '; unfavourable ' + unf.map(function (e) { return EL[e].en + ' ' + EL[e].cn; }).join(', ') + (D.tiaoHou && D.tiaoHou.raw ? '; climate adjustment (調候) calls for ' + D.tiaoHou.raw + (D.tiaoHou.satisfied ? ', present in the chart' : ', not fully present') : '') + '.',
       focus ? 'The useful ten god in focus: ' + focus.cn + ' ' + focus.en + ' at ' + focus.pct + '% (' + focus.where.join(', ') + ').' : '',
       dp && dp.lifeGua ? 'Life Gua ' + dp.lifeGua.num + ' ' + dp.lifeGua.cn + ' (' + dp.lifeGua.group + ' group): good ' + dp.lifeGua.good.join(', ') + '; avoid ' + dp.lifeGua.avoid.join(', ') + '.' : '',
       dp && dp.lifeStar ? 'Nine Star Ki life star: ' + dp.lifeStar.en + '.' : '']));
    sections.push({ key: 'foundation', title: 'The foundation', cn: '根基', intro: 'Who you are underneath the circumstances: what you are good at, where you trip yourself up, and how to run your life with your nature rather than against it.', items: f });

    /* 2. Patterns from your past */
    var pp = [], sorted = past.slice().sort(function (a, b) { return b.score - a.score; });
    var highs = sorted.slice(0, 4).sort(function (a, b) { return a.y - b.y; }), lows = sorted.slice(-4).sort(function (a, b) { return a.y - b.y; });
    function yrLine(r) { var best = topAreas(r, 1)[0], worst = topAreas(r, -1)[0]; return r.y + ' (age ' + r.age + ')' + (r.score > 0 && best ? ', strongest in ' + best.label.toLowerCase() : r.score < 0 && worst ? ', hardest on ' + worst.label.toLowerCase() : ''); }
    function sysLine(r, dir) { var a = topAreas(r, dir || (r.score >= 0 ? 1 : -1))[0]; if (!a) return r.y + ': score ' + r.score; return r.y + ' score ' + r.score + '; ' + a.label + ' ' + a.call + ' (' + Object.keys(a.per).map(function (k) { return a.per[k].name + ' ' + a.per[k].score; }).join(', ') + ')'; }
    pp.push(item('High tides', ['The years your charts mark as your strongest so far: ' + highs.map(yrLine).join('; ') + '.', 'If these match the years things opened up for you, the readings are tuned to you. If they do not, tell the app what really happened (Calibrate › Birth Time) and it will re-weight the systems.'],
      ['Each year is the Convergence engine re-run on the past: BaZi annual pillar against the natal chart and running luck pillar, the Zi Wei flowing year (流年) palace and its four transformations, and the Qimen year plate, re-centred and weighted by your calibration. The score is the mean of career, wealth, health, partner, family and colleagues.', highs.map(function (r) { return sysLine(r, 1); }).join('. ') + '.'], 'good'));
    pp.push(item('Low ebbs', ['The years your charts mark as hardest: ' + lows.map(yrLine).join('; ') + '.', 'A low ebb is not a punishment; it is a stretch where pushing costs more than usual. What you learned then is usually what the next high tide used.'],
      [lows.map(function (r) { return sysLine(r, -1); }).join('. ') + '.'], 'caution'));
    var pivots = [];
    B.luck.forEach(function (l, i) { if (i && l.from + user.birth.y <= y) pivots.push({ y: Math.round(user.birth.y + l.from), what: 'BaZi luck pillar changes to ' + l.pillar.cn + (l.god ? ' (' + l.god.en + ')' : ''), sc: l.score }); });
    B.dec.forEach(function (d, i) { if (i && d.from + user.birth.y <= y) pivots.push({ y: user.birth.y + d.from - 1, what: 'Zi Wei decade moves to the ' + d.palace.nameEn + ' palace (' + d.palace.name + ' ' + d.palace.stemCn + d.palace.branchCn + ')', sc: 0 }); });
    pivots.sort(function (a, b) { return a.y - b.y; });
    pp.push(item('Pivot points', ['Your life changed gear around these ages: ' + uniq(pivots.map(function (v) { return 'age ' + (v.y - user.birth.y); })).join(', ') + '. These are when the backdrop of your life changed — new people, new priorities, a new kind of luck.'],
      pivots.map(function (v) { return v.y + ' (age ' + (v.y - user.birth.y) + '): ' + v.what + (v.sc ? ', luck score ' + v.sc : '') + '.'; })));
    var clashYrs = past.filter(function (r) { return mod(r.y - 4, 12) === mod(p.day.branch + 6, 12); }).map(function (r) { return r; });
    var combYrs = past.filter(function (r) { var b = mod(r.y - 4, 12); return b === global.QPBazi.SIX_UNION[p.day.branch]; });
    var avg = function (a) { return a.length ? r1(a.reduce(function (s, r) { return s + r.score; }, 0) / a.length) : 0; };
    var allAvg = avg(past);
    pp.push(item('Patterns that repeat',
      ['Every twelve years the ' + C.ZODIAC[mod(p.day.branch + 6, 12)] + ' year clashes your own sign of the self (' + clashYrs.map(function (r) { return r.y; }).join(', ') + '). ' +
        (avg(clashYrs) < allAvg - 0.2 ? 'In your charts these years ran harder than your average: expect moves, shake-ups or relationship strain in them.' : 'In your charts these years were more about change than damage: moves, new starts, things shaken loose.'),
       combYrs.length ? 'The ' + C.ZODIAC[global.QPBazi.SIX_UNION[p.day.branch]] + ' years (' + combYrs.map(function (r) { return r.y; }).join(', ') + ') bind to your self-sign: years of new bonds, commitments and agreements.' : ''],
      ['Annual branch ' + C.BRANCHES[mod(p.day.branch + 6, 12)] + ' clashes the Day branch ' + C.BRANCHES[p.day.branch] + ' (日支 六冲, the spouse palace and the self): mean score ' + avg(clashYrs) + ' against ' + allAvg + ' overall.',
       'Annual branch ' + C.BRANCHES[global.QPBazi.SIX_UNION[p.day.branch]] + ' combines with it (六合): mean ' + avg(combYrs) + '.']));
    if (B.ev.length) {
      var R = global.QPRectify, hits = 0, ev = B.ev.map(function (e) {
        var yy = +String(e.date).slice(0, 4), r = years.filter(function (x) { return x.y === yy; })[0], t = R && R.EVENTS[e.kind] ? R.EVENTS[e.kind].tone : 0;
        var ok = r && t ? (t > 0 ? r.score >= 0 : r.score <= 0) : null; if (ok) hits++;
        return { e: e, r: r, t: t, ok: ok, label: R && R.EVENTS[e.kind] ? R.EVENTS[e.kind].label : e.kind };
      }), judged = ev.filter(function (x) { return x.ok !== null; }).length;
      pp.push(item('Checked against your real events', ['You entered ' + B.ev.length + ' life event' + (B.ev.length > 1 ? 's' : '') + '. In ' + hits + ' of ' + judged + ' the year\'s reading pointed the same way as what happened' +
          (judged ? (hits / judged >= 0.65 ? ' — a good match, so lean on the timing in this report.' : hits / judged >= 0.45 ? ' — about what chance would give, so treat the timing here as a guide, not a schedule.' : ' — below chance, so your birth time may be off; run Calibrate › Birth Time.') : '.')],
        ev.map(function (x) { return x.e.date + ' ' + x.label + ': year score ' + (x.r ? x.r.score : 'n/a') + (x.ok === null ? '' : x.ok ? ' — matches' : ' — does not match'); })));
    }
    sections.push({ key: 'past', title: 'Patterns from your past', cn: '往事', intro: 'Your past years re-read with the same engine that reads your future. Use it as a test: the closer it matches your memory, the more weight the forecast deserves.', items: pp });

    /* 3. Major life cycles */
    var cy = [], lnow = B.luck.filter(function (l) { return ageIn(user, y) >= l.from && ageIn(user, y) < l.to; })[0];
    cy.push(item('Your life phases (ten-year luck)', B.luck.map(function (l) {
        var s = l.score >= 1.5 ? 'a supportive decade' : l.score >= 0.5 ? 'a decent decade' : l.score <= -2 ? 'a demanding decade' : l.score <= -0.5 ? 'a decade of effort' : 'a mixed decade';
        return 'Ages ' + Math.round(l.from) + '–' + Math.round(l.to) + ' (' + Math.round(user.birth.y + l.from) + '–' + Math.round(user.birth.y + l.to) + '): ' + s + (l.god ? ', themed by ' + godTheme(l.god.en) : '') + (l === lnow ? ' ← you are here' : '') + '.';
      }),
      B.luck.map(function (l) { return l.pillar.cn + ' ' + Math.round(l.from) + '–' + Math.round(l.to) + ': score ' + l.score + (l.god ? ', ' + l.god.en : '') + (l.notes && l.notes.length ? ' — ' + l.notes.join('; ') : ''); })
        .concat(['Luck runs ' + (user.luck && user.luck.forward ? 'forward' : 'backward') + ' from age ' + (user.luck && user.luck.startAge) + ' (yang/yin year stem against gender).'])));
    var dnow = B.dec.filter(function (d) { return ageIn(user, y) + 1 >= d.from && ageIn(user, y) + 1 <= d.to; })[0];
    cy.push(item('Karmic shifts (Zi Wei decades)', B.dec.slice(0, 9).map(function (d) {
        return 'Ages ' + d.from + '–' + d.to + ': the ' + d.palace.nameEn + ' decade' + (d.palace.stars.length ? ' (' + d.palace.stars.map(function (s) { return ZWS[s] ? ZWS[s][0].split(':')[0] : s; }).join('; ') + ')' : '') + (d === dnow ? ' ← you are here' : '') + '.';
      }), B.dec.slice(0, 9).map(function (d) { return d.from + '–' + d.to + ' 大限 ' + d.palace.name + ' ' + d.palace.stemCn + d.palace.branchCn + ': ' + (d.palace.stars.join(' ') || '(empty)') + (d.palace.minors && d.palace.minors.length ? ' + ' + d.palace.minors.join(' ') : '') + '; the decade stem ' + d.palace.stemCn + ' sets its four transformations.'; })));
    var CO = global.QPCountry ? global.QPCountry.of(user) : { code: 'OTHER', name: '', region: user.birth.tz >= 5 && user.birth.tz <= 10 ? 'Asia' : '' };
    var natl = global.QPCountry ? global.QPCountry.events(CO.code).map(function (e) { return [e.y, e.dir, CO.name, e.what]; }) : [];
    var macroRows = MACRO.filter(function (m) { return m[2] === 'World' || (m[2] === 'Asia' && CO.region === 'Asia'); }).concat(natl)
      .filter(function (m) { return m[0] >= user.birth.y + 16 && m[0] < y; }).sort(function (a, b) { return a[0] - b[0]; });
    var match = 0, rowsM = macroRows.map(function (m) {
      var r = years.filter(function (x) { return x.y === m[0]; })[0], s = r ? r.score : 0, same = m[1] < 0 ? s <= -0.3 : s >= 0.3, against = m[1] < 0 ? s >= 0.4 : s <= -0.4;
      if (same) match++;
      return { m: m, s: s, same: same, against: against };
    });
    var cur = PERIODS.filter(function (q) { return y >= q[1] && y <= q[2]; })[0], nextP = PERIODS[PERIODS.indexOf(cur) + 1];
    cy.push(item('Macro trends and you',
      [macroRows.length ? 'Of ' + macroRows.length + ' big world' + (CO.region === 'Asia' ? ', Asian' : '') + (natl.length ? (CO.region === 'Asia' ? ' and ' : ' and ') + CO.name : '') + ' turning points in your adult life, your own chart moved with the world in ' + match + '. ' +
          (match / macroRows.length >= 0.55 ? 'You are someone who rides the wider tide: watch the economy, because your luck tends to move with it.' : match / macroRows.length >= 0.35 ? 'Your fortunes are partly tied to the wider economy, partly your own.' : 'Your fortunes run largely on their own clock: you can do well in bad times and need care in good ones.') : '',
       rowsM.filter(function (x) { return x.against; }).length ? 'Years you went against the tide: ' + rowsM.filter(function (x) { return x.against; }).map(function (x) { return x.m[0] + ' (' + x.m[3] + ', your chart read ' + (x.s > 0 ? 'well' : 'hard') + ')'; }).join('; ') + '.' : '',
       cur ? 'The 20-year Feng Shui cycle: we are in ' + cur[4].split(' (')[0] + ' (' + cur[1] + '–' + cur[2] + '), an era of ' + EL[cur[3]].en + ' — ' + EL[cur[3]].work.split(',').slice(0, 3).join(',') + '. ' +
          (fav.indexOf(cur[3]) >= 0 ? 'That element is good for you: this era is on your side.' : unf.indexOf(cur[3]) >= 0 ? 'That element is not one you need, so this era asks you to work with it rather than ride it.' : 'That element is neutral for you.') : '',
       natl.length ? 'National events are for ' + CO.name + (CO.source === 'profile' ? '' : ' (inferred; set your country in Profile › Where you live)') + '. Add personal turning points as life events under Calibrate › Birth Time.'
         : 'Set the country you live in under Profile › Where you live to add its national turning points here.'],
      rowsM.map(function (x) { return x.m[0] + ' ' + x.m[2] + ' — ' + x.m[3] + ' (' + (x.m[1] > 0 ? 'boom' : 'crisis') + '): your year score ' + x.s + (x.same ? ', moved with it' : x.against ? ', moved against it' : ', neutral'); })
        .concat(PERIODS.map(function (q) { return q[4] + ' ' + q[1] + '–' + q[2] + ': ruling element ' + EL[q[3]].en + ' — ' + (fav.indexOf(q[3]) >= 0 ? 'favourable' : unf.indexOf(q[3]) >= 0 ? 'unfavourable' : 'neutral') + ' for this chart.'; }))
        .concat(['Correlation is counted only as direction: a crisis year matches when the year score is −0.3 or lower, a boom year when it is +0.3 or higher. With a third of years reading even, chance alone matches about a third.'])));
    sections.push({ key: 'cycles', title: 'Major life cycles', cn: '大運', intro: 'The long seasons of your life, and how your personal cycle has lined up with the wider world.', items: cy });

    /* 4. Where you are now */
    var nowR = years.filter(function (r) { return r.y === y; })[0] || yearScore(user, y, B.cal), nw = [];
    var up = topAreas(nowR, 1).slice(0, 3), dn = topAreas(nowR, -1).filter(function (a) { return a.score < 0; }).slice(0, 3);
    nw.push(item('The current vibe', [y + ' is ' + levelWord(nowR.score) + ' for you' + (A.year ? ': ' + A.year.theme : '') + '.', lnow ? 'It sits inside ' + (lnow.score >= 0.5 ? 'a supportive' : lnow.score <= -0.5 ? 'a demanding' : 'a mixed') + ' ten-year stretch (ages ' + Math.round(lnow.from) + '–' + Math.round(lnow.to) + ').' : '',
        up.length ? 'Working for you this year: ' + list(up.map(function (a) { return a.label.toLowerCase(); })) + '.' : ''],
      [A.year ? 'Year pillar ' + A.year.pillar + ': stem god ' + A.year.godEn + ', branch god ' + A.year.branchGod + (A.year.favourable ? ' (favourable element)' : ' (unfavourable element)') + '. Links to the natal chart: ' + (A.year.links || []).map(function (l) { return l.cn + ' ' + l.en + ' with ' + l.with; }).join('; ') + '.' : '',
       lnow ? 'Running luck pillar ' + lnow.pillar.cn + ' (score ' + lnow.score + ').' : '', dnow ? 'Zi Wei decade: ' + zwLine(dnow.palace) + '.' : '',
       'Convergence ' + y + ': ' + (nowR.f ? nowR.f.areas.map(function (a) { return a.label + ' ' + a.call + ' (' + a.score + ')'; }).join('; ') : '') + '.']));
    var vig = safe(function () { return global.QPLongevity.vigilance(user).years.filter(function (v) { return v.year === y; })[0]; }, null);
    nw.push(item('Key blockages', [dn.length ? 'Where the year pushes back: ' + dn.map(function (a) { return a.label.toLowerCase() + ' (' + (a.state === 'All three' ? 'all three systems agree' : a.state === 'Two of three' ? 'two of three systems agree' : 'one system') + ')'; }).join('; ') + '.' : 'No area is under heavy pressure this year.',
        vig && /watch/i.test(vig.level) ? 'Health needs attention this year: ' + vig.why[0] + '.' : ''],
      dn.map(function (a) { return a.label + ': ' + Object.keys(a.per).map(function (k) { return a.per[k].name + ' ' + a.per[k].score + ' — ' + a.per[k].plain; }).join(' | '); }), 'caution'));
    var months = safe(function () { var t = new Date(); return global.QPConverge.forMonths(user, t.getFullYear(), t.getMonth() + 1, 6, B.cal); }, []);
    var bestM = months.slice().sort(function (a, b) { return mScore(b) - mScore(a); }).slice(0, 2), hardM = months.slice().sort(function (a, b) { return mScore(a) - mScore(b); })[0];
    nw.push(item('Your next moves', [up[0] ? 'Push hardest on ' + up[0].label.toLowerCase() + ': ' + bestPlain(up[0]) : '',
        bestM.length ? 'Best months to act in the next six: ' + bestM.map(function (m) { return m.label; }).join(' and ') + '. Go carefully in ' + (hardM ? hardM.label : '') + '.' : '',
        dn[0] ? 'For ' + dn[0].label.toLowerCase() + ', plan rather than push: use Strategy › Date Selection to pick your moments.' : ''],
      months.map(function (m) { return m.label + ' (' + (m.pillar || '') + '): mean ' + r1(mScore(m)) + (m.strong.length ? '; all-three agreement on ' + m.strong.map(function (a) { return a.label + ' ' + (a.lean > 0 ? '+' : '−'); }).join(', ') : ''); })));
    sections.push({ key: 'now', title: 'Where you are now', cn: '當下', items: nw });

    /* 5. Life landscape */
    var LA = safe(function () { return global.QPLifeAreas.compute(user, y); }, null), land = [];
    [['career', 'Career'], ['wealth', 'Wealth'], ['relatives', 'Family'], ['health', 'Health'], ['spouse', 'Relationships']].forEach(function (k) {
      var a = LA && LA.areas.filter(function (x) { return x.key === k[0]; })[0], pr = safe(function () { return global.QPLayers.promise(user)[k[0]]; }, null);
      if (!a) return;
      land.push(item(k[1], [a.lifeLine, a.yearLine, k[0] === 'career' && A.structures && A.structures.groups[0] ? A.structures.groups[0].atWork : '', k[0] === 'relatives' && A.family ? A.family.slice(0, 3).map(function (fm) { return fm.who + ': ' + fm.text; }).join(' ') : ''],
        [pr ? 'Lifelong promise ' + pr.score + ' (' + Object.keys(pr.per).map(function (s) { return s + ' ' + pr.per[s]; }).join(', ') + (pr.support && pr.support.length ? '; supporting ' + pr.support.map(function (s) { return s.name + ' ' + s.score; }).join(', ') : '') + ').' : '',
         'Life level ' + a.life + ' (' + a.lifeScore + '); ' + y + ' ' + a.year + ' (' + a.yearScore + '). ' + (a.lifeAgree || ''),
         nowR.by[k[0]] ? 'This year by system: ' + Object.keys(nowR.by[k[0]].per).map(function (s) { var q = nowR.by[k[0]].per[s]; return q.name + ' ' + q.score + ' — ' + q.plain; }).join(' | ') : '',
         k[0] === 'relatives' && A.family ? A.family.map(function (fm) { return fm.who + ' ' + fm.cn + ': ' + fm.gods + ' ' + fm.pct + '%, ' + fm.presence + ', ' + fm.tone + ' (' + fm.palace + ')'; }).join('; ') : ''],
        a.lifeScore >= 0.5 ? 'good' : a.lifeScore <= -0.8 ? 'caution' : ''));
    });
    sections.push({ key: 'landscape', title: 'Your life landscape', cn: '人生版圖', items: land });

    /* 6. Pivotal moments */
    var pv = [];
    function peaks(key, n, dir) {
      return years.filter(function (r) { return r.by[key] && r.age >= 18; }).sort(function (a, b) { return dir * (b.by[key].score - a.by[key].score); }).slice(0, n).sort(function (a, b) { return a.y - b.y; });
    }
    [['career', 'Career shifts', 'the years your career most likely moved — up, or sideways into something new', 1],
     ['wealth', 'Windfalls', 'the strongest money years: raises, deals, gains', 1],
     ['spouse', 'Marriage and engagements', 'the years most open to commitment: meeting, engaging, marrying, deepening', 1],
     ['health', 'Vitality', 'the years your body most needs care (check-ups, rest, no heroics)', -1]].forEach(function (k) {
      var pk = peaks(k[0], 5, k[3]);
      pv.push(item(k[1], [cap(k[2]) + ': ' + pk.map(function (r) { return r.y + ' (age ' + r.age + ')' + (r.y > y ? ' — ahead' : r.y === y ? ' — now' : ''); }).join(', ') + '.'],
        pk.map(function (r) { var a = r.by[k[0]]; return r.y + ': ' + a.call + ' ' + a.score + ' (' + Object.keys(a.per).map(function (s) { return a.per[s].name + ' ' + a.per[s].score; }).join(', ') + ')'; }), k[3] < 0 ? 'caution' : 'good'));
    });
    sections.push({ key: 'pivotal', title: 'Pivotal moments', cn: '轉捩點', intro: 'From age 18 to ten years ahead, the years each part of life is most likely to turn.', items: pv });

    /* 7. The next ten years */
    var tn = [], ten = future.slice(0, 10);
    tn.push(item('Year by year', ten.map(function (r) { var b = topAreas(r, 1)[0], w = topAreas(r, -1)[0]; return r.y + ' (age ' + r.age + '): ' + levelWord(r.score) + (b && b.score > 0.3 ? '; best for ' + b.label.toLowerCase() : '') + (w && w.score < -0.3 ? '; careful with ' + w.label.toLowerCase() : '') + '.'; }),
      ten.map(function (r) { return r.y + ' ' + safe(function () { var s = global.QPBazi.annualForecast(user, r.y); return s.pillarCn || ''; }, '') + ': ' + r.score + ' — ' + (r.f ? r.f.strong.map(function (a) { return a.label + (a.lean > 0 ? ' ▲' : ' ▼'); }).join(', ') || 'no all-three calls' : ''); })));
    var tPk = ten.slice().sort(function (a, b) { return b.score - a.score; }).slice(0, 3).sort(function (a, b) { return a.y - b.y; });
    var tLo = ten.slice().sort(function (a, b) { return a.score - b.score; }).slice(0, 2).sort(function (a, b) { return a.y - b.y; });
    tn.push(item('Peak windows', ['Your strongest windows in the next decade: ' + tPk.map(function (r) { return r.y; }).join(', ') + '. Time big launches, moves and commitments for these.'], tPk.map(function (r) { return sysLine(r, 1); }), 'good'));
    tn.push(item('True north', ['The direction that keeps paying off for you: ' + (focus ? focus.gift : EL[fav[0]].trait) + ', in ' + EL[fav[0]].work.split(',').slice(0, 3).join(',') + '. ' + (ming && mingStars[0] && ZWS[mingStars[0]] ? 'Your Zi Wei nature — ' + ZWS[mingStars[0]][0] + ' — is the engine; build a life that uses it daily.' : '')],
      ['Useful god ' + (focus ? focus.cn + ' ' + focus.en : '') + ', favourable element ' + EL[fav[0]].en + ', Life palace ' + (mingStars.join(' ') || '') + (dp ? ', Qimen Destiny door ' + dp.destiny.door : '') + '.']));
    var vg = safe(function () { return global.QPLongevity.vigilance(user).years.filter(function (v) { return v.year >= y && v.year < y + 10 && /watch/i.test(v.level); }); }, []);
    tn.push(item('Threats', ['Hardest stretches ahead: ' + tLo.map(function (r) { var w = topAreas(r, -1)[0]; return r.y + (w ? ' (' + w.label.toLowerCase() + ')' : ''); }).join(', ') + '. Build buffers before them: savings, rest, allies.',
        vg.length ? 'Health watch years: ' + vg.map(function (v) { return v.year; }).join(', ') + '.' : ''],
      tLo.map(function (r) { return sysLine(r, -1); }).concat(vg.map(function (v) { return v.year + ' ' + v.level + ': ' + v.why.join('; '); })), 'caution'));
    var weak = LA ? LA.areas.filter(function (a) { return a.lifeScore <= -0.8; }) : [];
    tn.push(item('Vulnerabilities', [weak.length ? 'Lifelong soft spots — areas that never come easily, so protect them deliberately: ' + list(weak.map(function (a) { return a.label.toLowerCase(); })) + '.' : 'No area is weak across all your charts; your soft spots are timing, not structure.'],
      weak.map(function (a) { return a.label + ' life ' + a.lifeScore + ': ' + (a.lifeAgree || ''); }), 'caution'));
    sections.push({ key: 'ten', title: 'The next ten years', cn: '十年', items: tn });

    /* 8. A way forward */
    var wf = [];
    wf.push(item('Cleansing and attunement', ['Cleanse: cut back what feeds ' + list(unf.map(function (e) { return EL[e].en; })) + ' — in practice, ' + unf.map(function (e) { return EL[e].excess; }).join('; ') + '. Clear clutter in the ' + list(unf.map(function (e) { return EL[e].dir; })) + ' of your home.',
        'Attune: wear and live with ' + EL[fav[0]].colours + ', spend time on ' + EL[fav[0]].act + ', and rest or work facing ' + EL[fav[0]].dir + (dp && dp.lifeGua ? ' (or ' + dp.lifeGua.best + ')' : '') + '.'],
      ['Reduce the unfavourable ' + unf.map(function (e) { return EL[e].en + ' ' + EL[e].cn; }).join(', ') + '; strengthen the useful ' + fav.map(function (e) { return EL[e].en + ' ' + EL[e].cn; }).join(', ') + '. Colours, directions and activities follow the five-element correspondences; directions also follow the Eight Mansions Life Gua.']));
    var sup = gods.slice(0, 2).map(function (g) { return g.gift; }).concat(mingStars.slice(0, 1).map(function (s) { return ZWS[s] ? ZWS[s][0].split(':')[0] : ''; }));
    wf.push(item('Your superpowers', ['Use these on purpose: ' + list(sup) + '.' + (goodStars[0] ? ' ' + goodStars[0].use : '')],
      [gods.slice(0, 2).map(function (g) { return g.cn + ' ' + g.en; }).join(', ') + (mingStars[0] ? '; Life palace ' + mingStars.join(' ') : '') + (goodStars[0] ? '; ' + goodStars[0].cn : '') + '.'], 'good'));
    var three = months.slice(0, 3);
    wf.push(item('Your 90-day roadmap', three.map(function (m, i) {
        var g = m.areas.slice().sort(function (a, b) { return b.score - a.score; })[0], b2 = m.areas.slice().sort(function (a, b) { return a.score - b.score; })[0];
        return ['Days 1–30', 'Days 31–60', 'Days 61–90'][i] + ' (' + m.label + '): move on ' + g.label.toLowerCase() + (b2.score < -0.5 ? '; hold back on ' + b2.label.toLowerCase() : '') + '.';
      }).concat([up[0] ? 'Every week: one concrete step on ' + up[0].label.toLowerCase() + ', and one thing that restores you (' + EL[fav[0]].act.split(',')[0] + ').' : '']),
      three.map(function (m) { return m.label + ' ' + (m.pillar || '') + ': ' + m.areas.map(function (a) { return a.label + ' ' + a.score; }).join(', '); })));
    sections.push({ key: 'forward', title: 'A way forward', cn: '前路', items: wf });

    return { kind: 'destiny', title: 'Destiny Insights', cn: '命運洞見', name: user.name, sections: sections };
  }
  function topAreas(r, dir) {
    if (!r || !r.f) return [];
    return r.f.areas.slice().sort(function (a, b) { return dir * (b.score - a.score); });
  }
  function bestPlain(a) {
    var ks = Object.keys(a.per).sort(function (x, y) { return a.per[y].score - a.per[x].score; }), q = ks.length ? a.per[ks[0]] : null;
    return q && q.score > 0 && q.plain ? q.plain + ' (' + q.name + ')' : 'the systems lean behind it.';
  }
  function mScore(m) { return m.areas.reduce(function (s, a) { return s + a.score; }, 0) / (m.areas.length || 1); }
  function godTheme(en) {
    return ({ 'Friend': 'self-reliance and peers', 'Rob Wealth': 'competition and bold moves', 'Eating God': 'creativity and enjoyment', 'Hurting Officer': 'self-expression and breaking rules',
      'Indirect Wealth': 'opportunity and deals', 'Direct Wealth': 'steady earning and responsibility', 'Seven Killings': 'pressure and power', 'Direct Officer': 'status, duty and structure',
      'Indirect Resource': 'unusual learning and solitude', 'Direct Resource': 'support, study and protection' })[en] || en;
  }

  /* ================================================================== AFFINITY ================================================================== */
  function affinity(user) {
    var B = base(user), A = B.A, D = B.D, p = B.p, y = B.y, sections = [], QB = global.QPBazi;
    var fav = D.favourable || [], unf = D.unfavourable || [];
    var sp = zwPalace(user, '夫妻'), spOpp = opposite(user, sp), spStars = zwStarsOf(sp, spOpp);
    var se = spouseElem(user), seShare = D.shares ? D.shares[se] : 0, seFav = fav.indexOf(se) >= 0;
    var peach = (D.stars || []).filter(function (s) { return s.key === 'peach'; })[0];
    var solitary = (D.stars || []).filter(function (s) { return s.key === 'lonely' || s.key === 'widow'; });
    var dayHid = C.HIDDEN[p.day.branch] || [], dayGods = dayHid.map(function (s) { return C.tenGod(p.day.stem, s); });
    var Q = B.Q, rel = Q && Q.lp.filter(function (x) { return x.key === 'relationships'; })[0];
    var years = scan(user, B.cal), hl = (3 - p.year.branch + 12) % 12, tx = (hl + 6) % 12;
    var pk = uniq([QB.PEACH[QB.triadKey(p.year.branch)], QB.PEACH[QB.triadKey(p.day.branch)]]);
    var union = QB.SIX_UNION[p.day.branch], clash = mod(p.day.branch + 6, 12), harm = harmOf(p.day.branch);
    function brOf(yy) { return mod(yy - 4, 12); }
    function markers(yy) {
      var b = brOf(yy), m = [];
      if (pk.indexOf(b) >= 0) m.push('Peach Blossom');
      if (b === hl || b === tx) m.push(b === hl ? 'Red Phoenix' : 'Celestial Joy');
      if (b === union) m.push('binds your partner palace');
      if (b === clash) m.push('clashes your partner palace');
      return m;
    }
    var mLabel = user.gender === 'M' ? 'Wealth star (財星, the element you control)' : 'Officer star (官星, the element that controls you)';

    /* 1. How you love */
    var hl1 = [];
    hl1.push(item('How you love', [A.day && A.day.spouse ? cap(A.day.spouse.replace(/^Your partner palace holds[^:]*:\s*/, '')) : '',
        spStars.length ? 'Your love style in Zi Wei terms: ' + list(spStars.map(function (s) { return ZWS[s] ? ZWS[s][1] : s; })) + '.' : '',
        peach ? 'You carry Peach Blossom: you draw attention easily, and romance matters to you.' : 'You are not a natural flirt; attraction grows from familiarity and trust.',
        solitary.length ? 'Part of you stays independent even in love; you open up slowly and need space.' : ''],
      ['Spouse palace: Day branch ' + C.BRANCHES[p.day.branch] + ' holding ' + dayHid.map(function (s, i) { return C.STEMS[s] + ' ' + dayGods[i].en; }).join(', ') + '.',
       'Spouse star for a ' + (user.gender === 'M' ? 'man' : 'woman') + ': the ' + mLabel + ' = ' + EL[se].en + ' ' + EL[se].cn + ', ' + seShare + '% of the chart, ' + (seFav ? 'favourable' : unf.indexOf(se) >= 0 ? 'unfavourable' : 'neutral') + '.',
       sp ? 'Zi Wei: ' + zwLine(sp) + (sp.stars.length ? '' : '; borrowing ' + zwLine(spOpp)) + '.' : '',
       peach ? 'Peach Blossom 桃花 in the ' + peach.at.join(' and ') + ' pillar.' : 'No natal Peach Blossom.',
       solitary.length ? 'Solitary stars: ' + solitary.map(function (s) { return s.cn + ' ' + s.en + ' (' + s.at.join(', ') + ')'; }).join('; ') + '.' : '',
       rel ? 'Qimen Destiny relationship palace (六合 Harmony): ' + qmPalaceLine(Q, rel.palace) + '.' : '']));
    sections.push({ key: 'love', title: 'How you love', cn: '愛的方式', items: hl1 });

    /* 2. Patterns from past relationships */
    var past = years.filter(function (r) { return r.y < y && r.age >= 15; }), pr = [];
    var sps = function (r) { return r.by.spouse ? r.by.spouse.score : 0; };
    var warm = past.filter(function (r) { return sps(r) >= 1 || (sps(r) > -0.5 && markers(r.y).some(function (m) { return !/clash/.test(m); })); });
    var hard = past.filter(function (r) { return warm.indexOf(r) < 0 && (sps(r) <= -1 || markers(r.y).some(function (m) { return /clash/.test(m); })); });
    pr.push(item('When love found you', ['Years your charts open for love and romance: ' + warm.slice(-8).map(function (r) { return r.y + ' (age ' + r.age + ')'; }).join(', ') + '. Look back: did your important relationships start, deepen or commit around these years?'],
      warm.slice(-8).map(function (r) { return r.y + ' ' + C.BRANCHES[brOf(r.y)] + ': ' + (markers(r.y).join(', ') || '—') + (r.by.spouse ? '; spouse area ' + r.by.spouse.score : ''); }), 'good'));
    pr.push(item('When love was tested', ['Years of strain, separation or big change in relationships: ' + hard.slice(-8).map(function (r) { return r.y + ' (age ' + r.age + ')'; }).join(', ') + '.',
        'The pattern to notice: in ' + C.ZODIAC[clash] + ' years your partner palace is clashed, so home and relationship move — new homes, separations, or a bond that has to change shape.'],
      hard.slice(-8).map(function (r) { return r.y + ' ' + C.BRANCHES[brOf(r.y)] + ': ' + (markers(r.y).join(', ') || '—') + (r.by.spouse ? '; spouse area ' + r.by.spouse.score + ' (' + Object.keys(r.by.spouse.per).map(function (s) { return r.by.spouse.per[s].name + ' ' + r.by.spouse.per[s].score; }).join(', ') + ')' : ''); }), 'caution'));
    var relEv = B.ev.filter(function (e) { return /marriage|romance|breakup/.test(e.kind); });
    if (relEv.length) pr.push(item('Your own relationship events', relEv.map(function (e) { var mk = markers(+String(e.date).slice(0, 4)); return e.date + ' ' + e.kind + (mk.length ? ': ' + mk.join(', ') : ': no classical marker that year'); }), ['Checked against the Peach Blossom (' + pk.map(function (b) { return C.BRANCHES[b]; }).join('') + '), Red Phoenix ' + C.BRANCHES[hl] + ', Celestial Joy ' + C.BRANCHES[tx] + ', binding ' + C.BRANCHES[union] + ' and clashing ' + C.BRANCHES[clash] + ' years.']));
    pr.push(item('The pattern underneath', [solitary.length ? 'You tend to hold something back, so partners can feel shut out even when you care.' : '',
        unf.indexOf(se) >= 0 ? 'The kind of partner you are drawn to is not always the kind that is good for you: attraction runs ahead of fit.' : seShare < 12 ? 'Partners come later or less often for you; when one does, the bond tends to be chosen, not stumbled into.' : 'You attract partners readily; the work is choosing well rather than finding.',
        dayGods[0] && /Seven Killings|Hurting Officer|Rob Wealth/.test(dayGods[0].en) ? 'Your partner palace carries a sharp edge (' + dayGods[0].en + '): you can test, provoke or compete with the person closest to you.' : ''],
      ['Spouse star ' + EL[se].en + ' ' + seShare + '% (' + (seFav ? 'favourable' : unf.indexOf(se) >= 0 ? 'unfavourable' : 'neutral') + '); Day-branch main qi ' + (dayGods[0] ? dayGods[0].cn + ' ' + dayGods[0].en : '') + '.']));
    sections.push({ key: 'pastlove', title: 'Patterns from past relationships', cn: '情史', items: pr });

    /* 3. Current energy and next steps */
    var nowR = years.filter(function (r) { return r.y === y; })[0], ce = [], sa = nowR && nowR.by.spouse;
    var months = safe(function () { var t = new Date(); return global.QPConverge.forMonths(user, t.getFullYear(), t.getMonth() + 1, 12, B.cal); }, []);
    var lm = months.map(function (m) { return { m: m, s: (m.areas.filter(function (a) { return a.key === 'spouse'; })[0] || {}).score || 0 }; }).sort(function (a, b) { return b.s - a.s; });
    ce.push(item('Your love energy now', [sa ? y + ' reads ' + (sa.score >= 1 ? 'warm for love' : sa.score <= -1 ? 'heavy for love' : 'quiet for love') + (markers(y).length ? ', with ' + markers(y).join(' and ') + ' active' : '') + '.' : '',
        lm.length ? 'Your warmest months in the next year: ' + lm.slice(0, 3).map(function (x) { return x.m.label; }).join(', ') + '. Coolest: ' + lm.slice(-2).map(function (x) { return x.m.label; }).join(', ') + '.' : '',
        sa && sa.score >= 1 ? 'Next step: say yes — go out, be introduced, have the conversation you have been putting off.' : sa && sa.score <= -1 ? 'Next step: no big relationship decisions in anger; repair before you judge.' : 'Next step: invest in the bond you have, or in becoming the person you want to meet.'],
      [sa ? 'Convergence spouse area ' + y + ': ' + sa.call + ' ' + sa.score + ' — ' + Object.keys(sa.per).map(function (s) { return sa.per[s].name + ' ' + sa.per[s].score + ': ' + sa.per[s].plain; }).join(' | ') : '',
       'Year branch ' + C.BRANCHES[brOf(y)] + ': ' + (markers(y).join(', ') || 'no romance marker') + '.']));
    sections.push({ key: 'lovenow', title: 'Current energy and next steps', cn: '當下情緣', items: ce });

    /* 4. Who truly suits you */
    var ws = [];
    ws.push(item('Personality', ['The partner who is good for you brings ' + list(fav.slice(0, 2).map(function (e) { return EL[e].trait; })) + '. Someone strong in ' + EL[fav[0]].en + ' steadies you; someone heavy in ' + list(unf.map(function (e) { return EL[e].en; })) + ' wears you out.',
        spStars.length ? 'Zi Wei describes them as ' + list(spStars.map(function (s) { return ZWS[s] ? ZWS[s][0].split(':')[0] : s; })) + '.' : ''],
      ['Favourable elements ' + fav.map(function (e) { return EL[e].en; }).join(', ') + ' — a partner whose Day Master or dominant element supplies them is supportive (用神互補). Spouse palace stars: ' + (spStars.join(' ') || 'none') + '.']));
    ws.push(item('Looks', [spStars.length ? 'The partner your chart pictures: ' + list(spStars.map(function (s) { return ZWS[s] ? ZWS[s][2] : ''; })) + '.' : 'Your chart does not fix a look; character matters more than type for you.',
        sp && sp.minors.indexOf('文曲') >= 0 ? 'Often artistic, well-spoken or graceful.' : '', sp && (sp.minors.indexOf('红鸾') >= 0 || sp.minors.indexOf('天喜') >= 0) ? 'Attractive and warm, with a youthful air.' : ''],
      ['Read from the main stars of the Zi Wei Spouse palace (夫妻宫)' + (sp && !sp.stars.length ? ', borrowed from the opposite palace as it is empty' : '') + '; minors ' + (sp ? sp.minors.join(' ') || 'none' : '') + '.']));
    ws.push(item('Life path', ['They are likely to work in, or be drawn to, ' + EL[se].work.split(',').slice(0, 3).join(',') + '.', 'Signs that tend to fit you: ' + list([union].concat(triadOf(p.day.branch)).map(function (b) { return C.ZODIAC[b]; })) + '. Signs that tend to clash: ' + C.ZODIAC[clash] + (harm != null ? ' and ' + C.ZODIAC[harm] : '') + '.'],
      ['Spouse-star element ' + EL[se].en + ' gives the partner\'s field; compatible branches: six-harmony ' + C.BRANCHES[union] + ', three-harmony ' + triadOf(p.day.branch).map(function (b) { return C.BRANCHES[b]; }).join('') + '; clash ' + C.BRANCHES[clash] + (harm != null ? ', harm ' + C.BRANCHES[harm] : '') + ' (with your Day branch ' + C.BRANCHES[p.day.branch] + ').']));
    sections.push({ key: 'suits', title: 'Who truly suits you', cn: '良配', items: ws });

    /* 5. Connection truth */
    var ct = [], soulStem = QB.STEM_UNION[p.day.stem];
    ct.push(item('Soul mate', ['The deepest natural bond for you is with someone whose core is ' + (C.STEM_YIN[soulStem] ? 'yin ' : 'yang ') + EL[C.STEM_ELEM[soulStem]].en + ' — they feel familiar from the start — and especially if they are born in ' + aOr(C.ZODIAC[union]) + ' year or on ' + aOr(C.ZODIAC[union]) + ' day.'],
      ['Heavenly-stem combination 天干五合: ' + C.STEMS[p.day.stem] + C.STEMS[soulStem] + ' (a ' + C.STEMS[soulStem] + ' Day Master partner). Six-harmony branch to the spouse palace: ' + C.BRANCHES[p.day.branch] + C.BRANCHES[union] + ' 六合.'], 'good'));
    ct.push(item('Painful life lesson', [cap(spStars.length && ZWS[spStars[0]] ? 'love teaches you through a partner who is ' + ZWS[spStars[0]][1] + '.' : 'love teaches you patience: the right bond takes longer than you want.'),
        'The connection that hurts most is with someone who clashes your core (' + C.ZODIAC[clash] + ' energy): intense, magnetic and unstable. The lesson is to stop mistaking intensity for closeness.',
        sp && sp.minors.some(function (m) { return ZW_HARSH[m]; }) ? 'Your partner palace carries ' + sp.minors.filter(function (m) { return ZW_HARSH[m]; }).map(function (m) { return ZW_HARSH[m].split(', ')[1]; }).join(' and ') + ': in love, expect to learn about that the hard way, once.' : ''],
      ['Clash branch ' + C.BRANCHES[clash] + ' on the Day branch; harsh minors in the Spouse palace: ' + (sp ? sp.minors.filter(function (m) { return ZW_HARSH[m]; }).join(' ') || 'none' : '') + '.'], 'caution'));
    ct.push(item('Toxic drain', ['People heavy in ' + list(unf.map(function (e) { return EL[e].en; })) + ' — ' + unf.map(function (e) { return EL[e].excess; }).join('; ') + ' — drain you, however attractive they are.',
        user.gender === 'M' && (D.shares[mod(D.dayMasterElem, 5)] > 30) ? 'Watch partners who compete with you or with whom money becomes a fight.' : '',
        'Red flags for you: someone who makes you smaller to feel bigger, or whose moods run your days.'],
      ['Unfavourable elements ' + unf.map(function (e) { return EL[e].en + ' ' + EL[e].cn; }).join(', ') + '; a partner whose chart is dominated by these adds to the imbalance (忌神).'], 'caution'));
    sections.push({ key: 'truth', title: 'Connection truth', cn: '緣份真相', items: ct });

    /* 6. Love timeline */
    var fut = years.filter(function (r) { return r.y >= y; }).slice(0, 10);
    sections.push({ key: 'timeline', title: 'Love timeline', cn: '姻緣時間', items: [item('The next ten years', fut.map(function (r) {
        var s = r.by.spouse ? r.by.spouse.score : 0, mk = markers(r.y);
        return r.y + ' (age ' + r.age + '): ' + (s >= 1 || mk.some(function (m) { return /Peach|Phoenix|Joy|binds/.test(m); }) && s > -0.5 ? 'open for love' : s <= -1 || mk.some(function (m) { return /clash/.test(m); }) ? 'a testing year' : 'steady') + '.';
      }), fut.map(function (r) { return r.y + ' ' + C.BRANCHES[brOf(r.y)] + ': spouse ' + (r.by.spouse ? r.by.spouse.score : 0) + (markers(r.y).length ? ', ' + markers(r.y).join(', ') : ''); }))] });

    /* 7. A way forward */
    sections.push({ key: 'lovefwd', title: 'A way forward', cn: '前路', items: [
      item('Healing', ['Make peace with the pattern from your past: ' + (solitary.length ? 'let people in before you are sure of them' : 'choose with your head as well as your heart') + '.', 'Ground yourself in ' + EL[fav[0]].act.split(',').slice(0, 2).join(' and ') + ' — it restores the part of you that love drained.'],
        ['Healing follows the favourable element ' + EL[fav[0]].en + '.']),
      item('Manifest real love', ['Be where your kind of partner is: places tied to ' + EL[se].work.split(',').slice(0, 2).join(' and ') + '.', 'Your warmest windows: ' + fut.filter(function (r) { return markers(r.y).some(function (m) { return /Peach|Phoenix|Joy|binds/.test(m); }); }).map(function (r) { return r.y; }).slice(0, 4).join(', ') + '. Use Strategy › Manifest with the "love" goal in those years.'],
        ['Spouse-star element ' + EL[se].en + ' points to where partners appear; romance-marker years ' + pk.map(function (b) { return C.BRANCHES[b]; }).join('') + ' 桃花, ' + C.BRANCHES[hl] + ' 紅鸞, ' + C.BRANCHES[tx] + ' 天喜, ' + C.BRANCHES[union] + ' 六合.'], 'good'),
      item('Walk away for good', ['Walk away when the same hurt repeats three times, when you feel smaller around them, or when your health, money or friendships pay for the relationship.', 'Best years to close a chapter cleanly: ' + fut.filter(function (r) { return brOf(r.y) === clash; }).map(function (r) { return r.y; }).join(', ') + ' (clash years bring change whether you choose it or not; choosing it is kinder to you).'],
        ['Clash years ' + C.BRANCHES[clash] + ' move the spouse palace; endings initiated then tend to stick.'], 'caution')] });

    return { kind: 'affinity', title: 'Affinity Insights', cn: '情緣洞見', name: user.name, sections: sections };
  }

  /* ================================================================== COMPATIBILITY ================================================================== */
  var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  function monLabel(m) {
    var d = String(m.start || '').split('-');
    return d.length === 3 ? MON[+d[1] - 1] + ' ' + +d[2] + ' to ' + MON[+String(m.end).split('-')[1] - 1] + ' ' + +String(m.end).split('-')[2] + ' (' + m.pillar + ')' : m.pillar;
  }
  function ageNow(b) { var t = new Date(); return t.getFullYear() - b.y - ((t.getMonth() + 1 < b.m || (t.getMonth() + 1 === b.m && t.getDate() < b.d)) ? 1 : 0); }
  function godCount(x) {
    var p = x.pillars, dm = p.day.stem, g = {};
    [p.year.stem, p.month.stem, p.hour.stem].concat([p.year, p.month, p.day, p.hour].map(function (q) { return C.HIDDEN[q.branch][0]; }))
      .forEach(function (s) { var k = C.tenGod(dm, s).cn; g[k] = (g[k] || 0) + 1; });
    return function (k) { return g[k] || g[k.replace('财', '財')] || 0; };
  }
  function body(x) {
    var D = x.deep, g = godCount(x), sh = D.shares, peach = D.stars.some(function (s) { return s.key === 'peach'; });
    var mingP = (x.zwds && x.zwds.palaces || []).filter(function (q) { return q.isMing; })[0], ms = mingP ? mingP.stars.concat(mingP.minors || []) : [];
    var top = sh.indexOf(Math.max.apply(null, sh)), yang = C.STEM_YIN[x.pillars.day.stem] === 0;
    function lv(v, a, b) { return v >= b ? 'high' : v >= a ? 'moderate' : 'low'; }
    var o = {
      g: g, name: x.name, gender: x.gender, top: top, el: EL[top],
      drive: sh[1] / 10 + (peach ? 1 : 0) + (g('食神') + g('伤官')) * 0.5 + (D.strong ? 0.5 : -0.5),
      water: sh[4], fire: sh[1], metal: sh[3], wood: sh[0], earth: sh[2], maxShare: Math.max.apply(null, sh), strong: D.strong,
      lonely: D.stars.some(function (s) { return s.key === 'lonely' || s.key === 'widow'; }),
      sensual: sh[4] / 10 + sh[3] / 15 + (peach ? 1 : 0) + (ms.indexOf('贪狼') >= 0 ? 1 : 0),
      nudity: sh[1] / 10 + g('伤官') + (peach ? 1 : 0) - g('正官') - g('正印') * 0.5,
      touch: (sh[4] + sh[0]) / 15 + (ms.indexOf('天同') >= 0 || ms.indexOf('太阴') >= 0 ? 1 : 0),
      allure: (peach ? 1.5 : 0) + (ms.indexOf('贪狼') >= 0 || ms.indexOf('廉贞') >= 0 ? 1.5 : 0) + (ms.indexOf('红鸾') >= 0 || ms.indexOf('天喜') >= 0 || ms.indexOf('文曲') >= 0 ? 1 : 0) + sh[1] / 20,
      initiate: (yang ? 1 : -0.5) + 0.5 * (g('比肩') + g('劫财') + g('伤官')) - 0.5 * (g('正印') + g('偏印') + g('正官')),
      bond: sh[4] / 10 + g('正印') * 0.7 + g('食神') * 0.5 - (D.stars.some(function (s) { return s.key === 'lonely' || s.key === 'widow'; }) ? 1 : 0),
      adventure: g('伤官') + g('偏印') * 0.7 + (ms.indexOf('贪狼') >= 0 || ms.indexOf('破军') >= 0 ? 1 : 0) + (sh[0] + sh[1]) / 30,
      intensity: sh[1] / 10 + g('七杀') + (ms.indexOf('廉贞') >= 0 || ms.indexOf('七杀') >= 0 ? 1 : 0),
      dominant: g('七杀') + g('劫财') * 0.7 + (yang ? 0.5 : 0) + (D.strong ? 0.5 : 0),
      gentle: g('食神') + g('正印') * 0.7 + (sh[4] + sh[2]) / 25 + (ms.indexOf('天同') >= 0 || ms.indexOf('太阴') >= 0 ? 1 : 0),
      slow: top === 2 || top === 3 || top === 4,
      obsess: g('劫财') * 0.7 + (peach ? 0.7 : 0) + (ms.indexOf('廉贞') >= 0 ? 1 : 0) + (Math.max.apply(null, sh) >= 40 ? 1 : 0),
      stress: (D.strong ? 0 : 1) + g('正官') * 0.5 + g('七杀') * 0.5 + (sh[1] < 10 ? 0.5 : 0),
      peach: peach, ms: ms, yang: yang
    };
    o.lv = { drive: lv(o.drive, 2, 3.5), sensual: lv(o.sensual, 2, 3.5), nudity: lv(o.nudity, 1, 2.5), touch: lv(o.touch, 2, 3.5), allure: lv(o.allure, 1, 2.5), initiate: lv(o.initiate, 0, 1),
      bond: lv(o.bond, 1.5, 3), adventure: lv(o.adventure, 1, 2.2), intensity: lv(o.intensity, 2, 3.5), dominant: lv(o.dominant, 1, 2), gentle: lv(o.gentle, 1.5, 2.8), obsess: lv(o.obsess, 1.2, 2.2), stress: lv(o.stress, 1, 2) };
    return o;
  }
  function why(o, k) {
    function n(c) { return c + '×' + o.g(c); }
    return ({ drive: 'Fire ' + o.fire + '%' + (o.peach ? ', Peach Blossom' : '') + ', ' + n('食神') + ' ' + n('伤官') + ', Day Master ' + (o.strong ? 'strong' : 'weak'),
      sensual: 'Water ' + o.water + '%, Metal ' + o.metal + '% (skin)' + (o.peach ? ', Peach Blossom' : '') + (o.ms.indexOf('贪狼') >= 0 ? ', 贪狼 in the Life palace' : ''),
      nudity: 'Fire ' + o.fire + '%, ' + n('伤官') + (o.peach ? ', Peach Blossom' : '') + ' against ' + n('正官') + ' ' + n('正印') + ' (propriety)',
      touch: 'Water and Wood shares' + (o.ms.indexOf('天同') >= 0 || o.ms.indexOf('太阴') >= 0 ? ', 天同/太阴 in the Life palace' : ''),
      allure: (o.peach ? 'Peach Blossom 咸池; ' : '') + 'Life-palace stars ' + (o.ms.join(' ') || 'none') + '; Fire ' + o.fire + '%',
      initiate: (o.yang ? 'yang' : 'yin') + ' Day Master; raised by ' + n('比肩') + ' ' + n('劫财') + ' ' + n('伤官') + ', lowered by ' + n('正印') + ' ' + n('偏印') + ' ' + n('正官'),
      bond: 'Water ' + o.water + '%, ' + n('正印') + ' ' + n('食神') + (o.lonely ? ', solitary star 孤辰/寡宿 present' : ''),
      adventure: n('伤官') + ' ' + n('偏印') + (o.ms.indexOf('贪狼') >= 0 || o.ms.indexOf('破军') >= 0 ? ', 贪狼/破军 in the Life palace' : '') + ', Wood+Fire ' + (o.wood + o.fire) + '%',
      intensity: 'Fire ' + o.fire + '%, ' + n('七杀') + (o.ms.indexOf('廉贞') >= 0 || o.ms.indexOf('七杀') >= 0 ? ', 廉贞/七杀 in the Life palace' : ''),
      dominant: n('七杀') + ' ' + n('劫财') + ', ' + (o.yang ? 'yang' : 'yin') + ' Day Master, ' + (o.strong ? 'strong' : 'weak') + ' chart',
      gentle: n('食神') + ' ' + n('正印') + ', Water+Earth ' + (o.water + o.earth) + '%' + (o.ms.indexOf('天同') >= 0 || o.ms.indexOf('太阴') >= 0 ? ', 天同/太阴 in the Life palace' : ''),
      obsess: n('劫财') + (o.peach ? ', Peach Blossom' : '') + (o.ms.indexOf('廉贞') >= 0 ? ', 廉贞' : '') + ', strongest element ' + o.maxShare + '%',
      stress: (o.strong ? 'strong' : 'weak') + ' Day Master, ' + n('正官') + ' ' + n('七杀') + ', Fire ' + o.fire + '%' })[k];
  }
  function compatibility(a, b, opts) {
    opts = opts || {};
    var QB = global.QPBazi, r = QB.compatibility(a, b, { type: opts.type || 'partner', intimacy: !!opts.intimacy, year: nowYear() }), sections = [];
    var A = a.deep, Bd = b.deep;
    var sameEl = [0, 1, 2, 3, 4].filter(function (e) { return A.shares[e] >= 22 && Bd.shares[e] >= 22; });
    var diffEl = [0, 1, 2, 3, 4].filter(function (e) { return Math.abs(A.shares[e] - Bd.shares[e]) >= 18; });
    var spA = zwPalace(a, '夫妻'), spB = zwPalace(b, '夫妻'), mA = (a.zwds.palaces || []).filter(function (q) { return q.isMing; })[0], mB = (b.zwds.palaces || []).filter(function (q) { return q.isMing; })[0];
    var fitA = spA && mB && spA.stars.some(function (s) { return mB.stars.indexOf(s) >= 0; }), fitB = spB && mA && spB.stars.some(function (s) { return mA.stars.indexOf(s) >= 0; });
    function tagItem(x) { return item(x.title, [x.plain, x.todo ? 'What helps: ' + x.todo : ''], [x.cn || ''], x.tone === 'good' ? 'good' : x.tone === 'caution' ? 'caution' : ''); }

    /* Relationship report */
    var rr = [item('The overall picture: ' + r.band, [r.summary], ['Score ' + r.score + ' from the Day Masters, useful-god supply both ways, Day and Year branch relations, mutual ten gods and attraction markers.'], r.score >= 5 ? 'good' : r.score < 1 ? 'caution' : '')];
    rr.push(item('Similarities', [sameEl.length ? 'You share a lot of ' + list(sameEl.map(function (e) { return EL[e].en; })) + ': ' + list(sameEl.map(function (e) { return EL[e].trait; })) + '. That is easy common ground.' : 'Your charts are built differently; you will rarely feel "the same", so understanding has to be learned.',
        fitA || fitB ? (fitA ? b.name + ' matches the partner ' + a.name + '\'s Zi Wei chart describes. ' : '') + (fitB ? a.name + ' matches the partner ' + b.name + '\'s Zi Wei chart describes.' : '') : ''],
      ['Element shares ' + a.name + ' ' + A.shares.join('/') + ' vs ' + b.name + ' ' + Bd.shares.join('/') + ' (Wood/Fire/Earth/Metal/Water).',
       'Zi Wei: ' + a.name + ' Life ' + (mA ? mA.stars.join(' ') || '(empty)' : '') + ', Spouse ' + (spA ? spA.stars.join(' ') || '(empty)' : '') + '; ' + b.name + ' Life ' + (mB ? mB.stars.join(' ') || '(empty)' : '') + ', Spouse ' + (spB ? spB.stars.join(' ') || '(empty)' : '') + '. A match is the partner\'s Life-palace star appearing in one\'s Spouse palace.'], 'good'));
    rr.push(item('Differences', [diffEl.length ? diffEl.map(function (e) { var hi = A.shares[e] > Bd.shares[e] ? a : b; return hi.name + ' has far more ' + EL[e].en + ' (' + EL[e].trait + ')'; }).join('; ') + '. Differences complement when respected and grate when judged.' : 'No big element gaps between you.'],
      diffEl.map(function (e) { return EL[e].en + ': ' + A.shares[e] + '% vs ' + Bd.shares[e] + '%'; })));
    r.items.forEach(function (x) { rr.push(tagItem(x)); });
    var between = r.items.filter(function (x) { return x.tone === 'caution'; });
    rr.push(item('What will come between you', between.length ? between.map(function (x) { return x.plain; }) : ['Nothing structural in the charts; your risks are ordinary ones — time, stress and taking each other for granted.'], between.map(function (x) { return x.title + ': ' + (x.cn || ''); }), 'caution'));
    rr.push(item('A better way to connect', r.steps, ['Steps are the counter-measure to each caution first, then the strongest positives to lean on.'], 'good'));
    sections.push({ key: 'report', title: 'Relationship report', cn: '合婚', items: rr });

    /* Friction, needs, repair */
    var fr = [], ctrl = C.controls(A.dayMasterElem, Bd.dayMasterElem) ? [a, b] : C.controls(Bd.dayMasterElem, A.dayMasterElem) ? [b, a] : null;
    fr.push(item('Friction and pressure', [ctrl ? ctrl[0].name + ' presses on ' + ctrl[1].name + ' by nature: advice lands as criticism, and plans as orders. Under stress this is where the fights start.' : 'Neither of you naturally overpowers the other; friction comes from circumstance more than nature.',
        r.timing && r.timing.months ? 'Harder months this year: ' + r.timing.months.filter(function (m) { return m.hard; }).map(monLabel).join(', ') + '.' : ''],
      [ctrl ? EL[ctrl[0].deep.dayMasterElem].en + ' controls ' + EL[ctrl[1].deep.dayMasterElem].en + ' (相剋) between the Day Masters.' : 'No control cycle between the Day Masters.']));
    var cp = [a, b].map(function (x) { var g = godCount(x); return { x: x, sharp: g('七杀') + g('伤官') + g('劫财'), soft: g('正印') + g('食神') }; });
    fr.push(item('Conflict patterns', cp.map(function (c) { return c.x.name + (c.sharp >= 2 ? ' fights hot and fast — says things in the moment and is over it sooner.' : c.soft >= 2 ? ' goes quiet when hurt and needs to be drawn out gently.' : ' argues it out and wants a fair resolution; neither explodes nor goes silent for long.'); }),
      cp.map(function (c) { return c.x.name + ': sharp gods (七殺 傷官 劫財) ' + c.sharp + ', soft gods (正印 食神) ' + c.soft; })));
    fr.push(item('Needs', [a, b].map(function (x) { return x.name + ' needs ' + EL[x.deep.favourable[0]].trait + ' — in practice, ' + EL[x.deep.favourable[0]].act.split(',').slice(0, 2).map(function (t) { return t.trim(); }).join(' and ') + '.'; }),
      [a, b].map(function (x) { return x.name + ' favourable ' + x.deep.favourable.map(function (e) { return EL[e].en; }).join(', '); })));
    fr.push(item('Boundaries', [a, b].map(function (x) { return x.name + ': ' + (x.deep.strong ? 'respect their independence; do not try to manage them.' : 'protect their energy; do not pile your stress onto them.') + (x.deep.stars.some(function (s) { return s.key === 'lonely' || s.key === 'widow'; }) ? ' Give them real time alone.' : ''); }),
      [a, b].map(function (x) { return x.name + ' Day Master ' + (x.deep.strong ? 'strong' : 'weak') + (x.deep.stars.some(function (s) { return s.key === 'lonely' || s.key === 'widow'; }) ? ', solitary star' : ''); })));
    fr.push(item('Relationship repair', ['Repair in the elements you both need: ' + list(uniq([a.deep.favourable[0], b.deep.favourable[0]]).map(function (e) { return EL[e].act.split(',')[0]; })) + ' together. Talk after you have both cooled, never on the day of a clash month.',
        r.timing && r.timing.months ? 'Best months to make up and plan: ' + r.timing.months.filter(function (m) { return m.both; }).map(monLabel).join(', ') + '.' : ''], ['Joint best months: the top three on both annual forecasts together.'], 'good'));
    var nour = r.items.filter(function (x) { return x.tone === 'good'; }), drain = r.items.filter(function (x) { return x.tone === 'caution'; });
    fr.push(item('What nourishes the relationship', nour.length ? nour.map(function (x) { return x.title + ': ' + x.plain; }) : ['Shared projects and routines you build on purpose.'], nour.map(function (x) { return x.cn || ''; }), 'good'));
    fr.push(item('What drains it', drain.length ? drain.map(function (x) { return x.title + ': ' + x.plain; }) : ['Neglect more than conflict.'], drain.map(function (x) { return x.cn || ''; }), 'caution'));
    sections.push({ key: 'friction', title: 'Friction, needs and repair', cn: '相處', items: fr });

    /* Intimacy (opt-in, adults) */
    var adults = ageNow(a.birth) >= 18 && ageNow(b.birth) >= 18;
    if (opts.intimacy && adults) {
      var X = body(a), Y = body(b), it = [];
      function both(k, label, words) {
        return item(label, [X.name + ': ' + words[X.lv[k]] + '.', Y.name + ': ' + words[Y.lv[k]] + '.'], [X.name + ' ' + r1(X[k]) + ' (' + why(X, k) + ').', Y.name + ' ' + r1(Y[k]) + ' (' + why(Y, k) + ').']);
      }
      var chem = r.sexual ? r.sexual.chemistry : 'n/a';
      it.push(item('Chemistry', [r.sexual ? r.sexual.items[0].plain : '', r.natal ? 'Attraction ' + r.natal.attraction.level + ', desire ' + r.natal.desire.level + ', intimacy ' + r.natal.intimacy.level + ' on a −2 to +2 scale.' : ''],
        [r.natal ? 'Attraction: ' + r.natal.attraction.why + '. Desire: ' + r.natal.desire.why + '. Intimacy: ' + r.natal.intimacy.why + '.' : '', 'Chemistry band: ' + chem + '.'], chem === 'Strong' ? 'good' : chem === 'Needs building' ? 'caution' : ''));
      it.push(both('drive', 'Libido', { high: 'a high libido — wants sex often and feels its absence quickly', moderate: 'a steady libido that rises with closeness', low: 'desire comes when mood and connection are right, not on its own' }));
      var gap = { low: 0, moderate: 1, high: 2 }, dg = gap[X.lv.drive] - gap[Y.lv.drive];
      it.push(item('Mismatched libidos and frequency', [dg === 0 ? 'Your libidos are similar, so frequency is unlikely to become a fight; most couples like you settle at a rhythm both enjoy without negotiating it.' : (dg > 0 ? X : Y).name + ' wants sex more often. Agree a baseline rhythm and treat more as a bonus; closeness without sex still counts.'],
        ['Drive ' + r1(X.drive) + ' vs ' + r1(Y.drive) + '.'], Math.abs(dg) > 1 ? 'caution' : ''));
      it.push(item('Arousal and pace', [X.name + (X.slow ? ' warms up slowly and needs extended foreplay' : ' warms up fast') + '; ' + Y.name + (Y.slow ? ' warms up slowly and needs extended foreplay' : ' warms up fast') + '.', X.slow !== Y.slow ? 'Start at the slower partner\'s pace; let the faster one take over once both are relaxed.' : X.slow ? 'Give it time: long foreplay suits you both.' : 'Keep spontaneity, and add new ideas before routine sets in.'],
        [X.name + ' leading element ' + X.el.en + ', ' + Y.name + ' ' + Y.el.en + ' (Wood/Fire fast, Earth/Metal/Water slow).']));
      it.push(item('Physical response: lubrication, erection and stamina', [X, Y].map(function (o) {
          return o.name + ': ' + (o.water < 10 ? 'Water, the element of fluids and kidney energy, is low, so physical arousal can lag desire — more time, warmth and a lubricant are normal and help' + (o.gender === 'M' ? '; erections can be affected by tiredness and stress' : '') : 'Water is adequate, so the body usually follows desire without much help') + '. ' + (o.strong ? 'Good stamina.' : 'Tires more easily: earlier in the evening, rested, without pressure to perform.');
        }).concat(['Any persistent difficulty with arousal, erection, dryness, pain or climax is common and treatable: see a doctor, as it can be an early sign of other health issues.']),
        [X, Y].map(function (o) { return o.name + ': Water 水 ' + o.water + '% (腎 Kidney: fluids, essence, sexual vitality); Day Master ' + (o.strong ? 'strong' : 'weak') + ' (stamina).'; })));
      it.push(item('Climax and release', [X, Y].map(function (o) { return o.name + ': ' + (o.fire >= 22 || o.lv.adventure === 'high' ? 'releases freely and expressively' : o.metal >= 25 || o.top === 2 ? 'holds control; release needs complete trust and no hurry' : 'needs to feel relaxed and unobserved to let go') + '.'; }),
        [X, Y].map(function (o) { return o.name + ': Fire ' + o.fire + '%, Metal ' + o.metal + '%, output stars.'; })));
      it.push(both('sensual', 'Sensual awareness and tactile sensitivity', { high: 'highly sensual — notices texture, scent and touch and is easily stirred by them', moderate: 'responds well to touch once relaxed', low: 'more mental than tactile; words and mood matter more than touch' }));
      it.push(both('touch', 'Responsiveness to touch', { high: 'very responsive; affectionate touch through the day keeps desire alive', moderate: 'responsive when the mood is set', low: 'touch alone does not do it; connection comes first' }));
      it.push(both('nudity', 'Comfort with nudity', { high: 'comfortable and uninhibited', moderate: 'comfortable with trust and the right setting', low: 'modest; prefers low light and needs time and reassurance' }));
      it.push(both('allure', 'Physical allure', { high: 'strong physical magnetism; draws attention without trying', moderate: 'attractive in a quieter, growing way', low: 'allure comes through personality more than first impression' }));
      it.push(both('initiate', 'Romantic and sexual initiation', { high: 'initiates directly', moderate: 'initiates sometimes, depending on mood', low: 'waits to be invited and courted' }));
      it.push(both('bond', 'Emotional bonding', { high: 'sex and emotional closeness are one thing; needs to feel loved to want it', moderate: 'bonds through sex over time', low: 'can separate sex from feelings; bonding comes through other channels' }));
      it.push(item('Partner expectations', [X, Y].map(function (o, i) { var other = i ? X : Y; return o.name + ' expects ' + (o.lv.bond === 'high' ? 'tenderness and reassurance' : o.lv.intensity === 'high' ? 'passion and to be wanted' : 'reliability and ease') + '; ' + other.name + ' delivers ' + (other.lv.gentle === 'high' ? 'tenderness' : other.lv.intensity === 'high' ? 'passion' : 'steadiness') + '.'; }),
        ['Expectation from bonding/intensity levels; delivery from gentle/intensity levels.']));
      it.push(both('adventure', 'Adventurousness and openness to experimentation', { high: 'curious and experimental; routine kills desire', moderate: 'open to new things when trust is there', low: 'prefers the familiar; introduce novelty gently and by agreement' }));
      it.push(both('intensity', 'Intense passion and eroticism', { high: 'intense, erotic and strongly aroused', moderate: 'passionate in waves', low: 'warm rather than fiery' }));
      it.push(both('dominant', 'Dominant, physically demanding sex', { high: 'enjoys taking charge and a physically demanding pace', moderate: 'can lead firmly when invited to', low: 'not drawn to dominance; prefers to be led or to meet as equals' }));
      it.push(both('gentle', 'Gentle, affectionate, extended foreplay', { high: 'loves slow, gentle, affectionate sex and long foreplay', moderate: 'enjoys gentleness as part of the mix', low: 'prefers directness to a long build-up' }));
      it.push(both('obsess', 'Obsessive desire', { high: 'can become fixated on a partner or on sex itself; keep perspective and balance', moderate: 'strong wanting at times, kept in check', low: 'no tendency to obsession' }));
      it.push(both('stress', 'Performance stress', { high: 'prone to performance pressure; remove goals and take climax off the agenda now and then', moderate: 'some pressure when tired or judged', low: 'relaxed about performance' }));
      it.push(item('Precise arousal points', [X, Y].map(function (o) {
          return o.name + ' (' + o.el.en + '): most responsive at ' + o.el.spot + '. What works: ' + o.el.touch + '. Effect: ' + o.el.effect + '.';
        }).concat(['These follow the five-element body map of Chinese medicine; treat them as a starting point to explore together and ask, not a rule.']),
        [X, Y].map(function (o) { return o.name + ': leading element ' + o.el.en + ' ' + o.el.cn + ' (' + o.el.body + '); points follow the organ-meridian correspondences of that element.'; })));
      if (r.sexual && r.sexual.counter.length) it.push(item('If it needs building', r.sexual.counter, ['Counter-measures given when chemistry is below Good or libidos differ.']));
      sections.push({ key: 'intimacy', title: 'Intimacy', cn: '親密', adult: true, intro: 'Adults only. Frank but not graphic. Charts describe tendencies, not rules: consent, communication and health come first.', items: it });
    } else if (opts.intimacy && !adults) {
      sections.push({ key: 'intimacy', title: 'Intimacy', cn: '親密', items: [item('Not shown', ['The intimacy reading is only made when both people are 18 or over.'], [])] });
    }
    return { kind: 'compat', title: 'Compatibility', cn: '合盤', name: a.name + ' & ' + b.name, sections: sections, raw: r };
  }

  global.QPInsights = { destiny: destiny, affinity: affinity, compatibility: compatibility, EL: EL, ZWS: ZWS };
})(typeof window !== 'undefined' ? window : globalThis);
