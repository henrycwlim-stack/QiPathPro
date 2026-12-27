/*
 * QiPath — 神煞 day stars of the Tong Shu.
 * The auxiliary stars an almanac prints under each day, beyond the officer, the duty spirit and the virtues (which live in
 * QPCore.almanacDay). Rules are the standard month-keyed tables of the 協紀辨方書 (1739, public domain): most stars fall on
 * a day branch, stem or pillar chosen by the month branch (the almanac month, so a 節 day already belongs to the new month),
 * and a few by the season. Each star says what it favours and what it spoils, in the app's activity keys, so date selection
 * can weigh it for the purpose in hand.
 *
 * Weighing follows the usual practitioner hierarchy:
 *   Tier 1  virtues and the Nobleman (天德 月德 and their combinations, 天赦; the personal Nobleman, 文昌, 驛馬, 祿 in
 *           QPSystems.scoreDay) — the safety nets. A virtue on the day halves the penalty of the Tier 3 bad stars.
 *   Tier 2  structural taboos (歲破 月破 in QPCore.almanacDay, 三煞 here) — a veto for the purposes they govern, which no
 *           virtue cancels. 五黃 is a direction, not a day: the screens warn against disturbing it when renovating.
 *   Tier 3  the granular stars below — they tilt a day, never make or break it.
 *
 * QPDayStars.forDay(y, m, d) -> { good, bad, all, virtue: bool, threeKillings: { cn, type } | null }
 * star: { key, cn, en, good, tier, weight, suits, spoils:[activity keys] or 'all', note }
 */
(function (global) {
  'use strict';
  var C = global.QPCore;
  function mod(a, n) { return ((a % n) + n) % n; }
  var B = C.BRANCHES, S = C.STEMS;
  // Season by month branch: 寅卯辰 spring, 巳午未 summer, 申酉戌 autumn, 亥子丑 winter.
  function season(mb) { return ['winter', 'winter', 'spring', 'spring', 'spring', 'summer', 'summer', 'summer', 'autumn', 'autumn', 'autumn', 'winter'][mb]; }
  // Month number counted from 寅 (寅 = 0 … 丑 = 11).
  function mi(mb) { return mod(mb - 2, 12); }
  // The 協紀 "paired" series: start branch in the 寅 month, then each month +1 alternating with +6.
  function paired(start, mb) { var k = mi(mb); return mod(start + Math.floor(k / 2) + (k % 2 ? 6 : 0), 12); }

  var MONEY = ['business', 'contract', 'finance', 'store', 'trade', 'invest', 'debt'];
  var JOINING = ['wedding', 'propose', 'betroth', 'meeting', 'coming'];
  var BUILDING = ['build', 'repair', 'bed', 'stove', 'demolish', 'water', 'channel', 'dyke', 'road', 'move'];
  var MOVING = ['travel', 'boat', 'move', 'coming', 'office'];

  var STARS = [
    // ---- good ----
    { key: 'tianEn', cn: '天恩', en: 'Heavenly Grace', good: true, weight: 5, suits: 'kindness, favours, asking for help, gatherings', test: function (c) {
      return ['甲子', '乙丑', '丙寅', '丁卯', '戊辰', '己卯', '庚辰', '辛巳', '壬午', '癸未', '己酉', '庚戌', '辛亥', '壬子', '癸丑'].indexOf(c.pillar) >= 0; } },
    { key: 'tianYuan', cn: '天願', en: 'Heaven\'s Wish', good: true, weight: 6, suits: 'weddings, launches, any major beginning', test: function (c) {
      return ['甲午', '甲戌', '乙酉', '丙子', '丁丑', '戊午', '甲寅', '丙辰', '辛卯', '戊辰', '甲子', '癸未'][mi(c.mb)] === c.pillar; } },
    { key: 'yueEn', cn: '月恩', en: 'Month\'s Grace', good: true, weight: 4, suits: 'starting work, moving in, celebrations', test: function (c) {
      return ['丙', '丁', '庚', '己', '戊', '辛', '壬', '癸', '庚', '乙', '甲', '辛'][mi(c.mb)] === c.stem; } },
    { key: 'muCang', cn: '母倉', en: 'Mother Granary', good: true, weight: 4, suits: 'taking in money and goods, planting, building up stores', test: function (c) {
      return { spring: [11, 0], summer: [2, 3], autumn: [4, 10, 1, 7], winter: [8, 9] }[season(c.mb)].indexOf(c.db) >= 0; } },
    { key: 'siXiang', cn: '四相', en: 'Four Ministers', good: true, weight: 3, suits: 'business, building, ceremonies', test: function (c) {
      return { spring: ['丙', '丁'], summer: ['戊', '己'], autumn: ['壬', '癸'], winter: ['甲', '乙'] }[season(c.mb)].indexOf(c.stem) >= 0; } },
    { key: 'shiDe', cn: '時德', en: 'Season\'s Virtue', good: true, weight: 3, suits: 'gatherings, celebrations, giving and receiving favours', test: function (c) {
      return { spring: 6, summer: 4, autumn: 0, winter: 2 }[season(c.mb)] === c.db; } },
    { key: 'tianXiDay', cn: '天喜', en: 'Heavenly Joy', good: true, weight: 4, suits: 'weddings, engagements, good news and celebrations', test: function (c) { return mod(c.mb + 8, 12) === c.db; } },
    { key: 'tianYiDay', cn: '天醫', en: 'Heavenly Doctor', good: true, weight: 4, suits: 'seeing a doctor, starting treatment, recovery, health routines', test: function (c) { return mod(c.mb - 1, 12) === c.db; } },
    { key: 'shengQi', cn: '生氣', en: 'Living Qi', good: true, weight: 3, suits: 'planting, starting projects, renovation, anything meant to grow', test: function (c) { return mod(c.mb - 2, 12) === c.db; } },
    { key: 'yiMaDay', cn: '驛馬', en: 'Travelling Horse', good: true, weight: 3, suits: 'travel, relocation, sending and receiving news', test: function (c) {
      return [2, 11, 8, 5][mod(c.mb, 4)] === c.db; } },
    { key: 'tianMa', cn: '天馬', en: 'Heavenly Horse', good: true, weight: 3, suits: 'travel, job applications, promotion', test: function (c) { return [6, 8, 10, 0, 2, 4][mi(c.mb) % 6] === c.db; } },
    { key: 'jieShen', cn: '解神', en: 'Dissolving Spirit', good: true, weight: 4, suits: 'settling disputes, lawsuits, apologising, clearing old troubles', test: function (c) {
      return [8, 8, 10, 10, 0, 0, 2, 2, 4, 4, 6, 6][mi(c.mb)] === c.db; } },
    { key: 'yiHou', cn: '益後', en: 'Benefit Descendants', good: true, weight: 3, suits: 'family matters, children, adoption, setting up for the long term', test: function (c) { return paired(0, c.mb) === c.db; } },
    { key: 'xuShi', cn: '續世', en: 'Continue the Line', good: true, weight: 3, suits: 'weddings, family, continuing a lineage or a tradition', test: function (c) { return paired(1, c.mb) === c.db; } },
    { key: 'yaoAn', cn: '要安', en: 'Secure Peace', good: true, weight: 3, suits: 'settling in, home, security and calm', test: function (c) { return paired(2, c.mb) === c.db; } },
    { key: 'yuYu', cn: '玉宇', en: 'Jade Hall', good: true, weight: 3, suits: 'building, decorating, moving into a home', test: function (c) { return paired(3, c.mb) === c.db; } },
    { key: 'jinTang', cn: '金堂', en: 'Golden Hall', good: true, weight: 3, suits: 'building, renovation, opening premises', test: function (c) { return paired(4, c.mb) === c.db; } },
    { key: 'jingAn', cn: '敬安', en: 'Respectful Peace', good: true, weight: 3, suits: 'meeting superiors, ceremonies, reconciliation', test: function (c) { return paired(7, c.mb) === c.db; } },
    { key: 'puHu', cn: '普護', en: 'Universal Protection', good: true, weight: 3, suits: 'prayer, blessings, medical care, protection', test: function (c) { return paired(8, c.mb) === c.db; } },
    { key: 'fuSheng', cn: '福生', en: 'Fortune Born', good: true, weight: 3, suits: 'prayer, blessings, asking for good fortune', test: function (c) { return paired(9, c.mb) === c.db; } },
    { key: 'shengXin', cn: '聖心', en: 'Sage\'s Heart', good: true, weight: 3, suits: 'prayer, ceremonies, study and reflection', test: function (c) { return paired(11, c.mb) === c.db; } },
    { key: 'tianFu', cn: '天富', en: 'Heavenly Fortune', good: true, weight: 4, suits: 'opening a shop, taking in stock and money, banking', test: function (c) { return mod(c.mb + 2, 12) === c.db; } },
    { key: 'wangRi', cn: '王日', en: 'King Day', good: true, weight: 3, suits: 'taking office, launching, important decisions', test: function (c) {
      return { spring: 2, summer: 5, autumn: 8, winter: 11 }[season(c.mb)] === c.db; } },
    { key: 'guanRi', cn: '官日', en: 'Officer Day', good: true, weight: 3, suits: 'job interviews, taking up a post, dealing with authorities', test: function (c) {
      return { spring: 3, summer: 6, autumn: 9, winter: 0 }[season(c.mb)] === c.db; } },
    { key: 'yinDe', cn: '陰德', en: 'Hidden Virtue', good: true, weight: 3, suits: 'charity, forgiveness, quiet help and settling grievances', test: function (c) { return mod(9 - 2 * mi(c.mb), 12) === c.db; } },
    { key: 'tianGui', cn: '天貴', en: 'Heavenly Noble', good: true, weight: 3, suits: 'meeting important people, seeking favour', test: function (c) {
      return { spring: '甲乙', summer: '丙丁', autumn: '庚辛', winter: '壬癸' }[season(c.mb)].indexOf(c.stem) >= 0; } },
    { key: 'sanHe', cn: '三合', en: 'Three Harmony', good: true, weight: 3, suits: 'partnerships, agreements, teamwork, gatherings', test: function (c) {
      return c.db !== c.mb && mod(c.db - c.mb, 4) === 0; } },
    { key: 'liuHe', cn: '六合', en: 'Six Harmony', good: true, weight: 3, suits: 'agreements, weddings, reconciliation', test: function (c) { return mod(13 - c.mb, 12) === c.db; } },
    // 天財: 辰 in the 寅 month, then forward through the six yang branches (辰午申戌子寅), twice a year.
    { key: 'tianCai', cn: '天財', en: 'Heavenly Wealth', good: true, weight: 4, suits: 'receiving funds, collecting payment, setting up a wealth activator', test: function (c) { return mod(4 + 2 * mi(c.mb), 12) === c.db; } },
    // 天乙貴人 of the year (歲貴): the year stem's Nobleman branches — the universal Nobleman day for everyone that year.
    { key: 'suiGui', cn: '天乙貴人', en: 'Heavenly Nobleman of the year', good: true, weight: 4, suits: 'asking for help, meeting decision-makers, institutional backing', test: function (c) {
      return ({ 0: [1, 7], 4: [1, 7], 6: [1, 7], 1: [0, 8], 5: [0, 8], 2: [11, 9], 3: [11, 9], 8: [5, 3], 9: [5, 3], 7: [6, 2] }[c.ys] || []).indexOf(c.db) >= 0; } },
    // ---- bad ----
    // 天狗 (協紀 vol. 4): 戌 in the 申 month, one branch forward each month — the 滿 branch.
    { key: 'tianGou', cn: '天狗', en: 'Sky Dog', good: false, weight: -4, spoils: ['wedding', 'propose', 'betroth', 'travel', 'boat', 'business', 'contract'], note: 'sudden loss and obstruction: avoid weddings, travel and launches', test: function (c) { return mod(c.mb + 2, 12) === c.db; } },
    // 刀砧 (folk Tong Shu star; the 協紀 calls it a later invention, so it carries little weight): spring 亥子, summer 寅卯, autumn 巳午, winter 申酉.
    { key: 'daoZhen', cn: '刀砧', en: 'Knife and Block', good: false, weight: -2, spoils: ['medical', 'hunt'], note: 'avoid surgery, acupuncture and cutting (a folk star)', test: function (c) {
      return { spring: [11, 0], summer: [2, 3], autumn: [5, 6], winter: [8, 9] }[season(c.mb)].indexOf(c.db) >= 0; } },
    // 天賊 (玉堂通書): 辰 in the 寅 month, one branch back each month.
    { key: 'tianZei', cn: '天賊', en: 'Heavenly Thief', good: false, weight: -4, spoils: ['store', 'trade', 'move', 'travel', 'boat', 'business', 'finance', 'invest'], note: 'unexpected loss: avoid opening vaults, dispatching goods, moving and big transactions', test: function (c) {
      return mod(4 - mi(c.mb), 12) === c.db; } },
    // 地賊 (玉堂通書): 辰 酉 寅 未 子 巳 戌 卯 申 丑 午 亥 from the 寅 month.
    { key: 'diZei', cn: '地賊', en: 'Earth Thief', good: false, weight: -4, spoils: ['build', 'repair', 'store', 'move', 'demolish'], note: 'loss and theft: avoid building, storing valuables and moving property', test: function (c) {
      return [4, 9, 2, 7, 0, 5, 10, 3, 8, 1, 6, 11][mi(c.mb)] === c.db; } },
    { key: 'tianHuo', cn: '天火', en: 'Heavenly Fire', good: false, weight: -4, spoils: ['build', 'repair', 'stove', 'bed'], note: 'avoid roofing, building and installing stoves', test: function (c) {
      return [0, 3, 6, 9][mi(c.mb) % 4] === c.db; } },
    { key: 'xueZhi', cn: '血支', en: 'Blood Branch', good: false, weight: -4, spoils: ['medical'], note: 'avoid surgery, injections and drawing blood', test: function (c) { return mod(1 + mi(c.mb), 12) === c.db; } },
    { key: 'xueJi', cn: '血忌', en: 'Blood Taboo', good: false, weight: -4, spoils: ['medical'], note: 'avoid surgery, injections and drawing blood', test: function (c) { return paired(1, c.mb) === c.db; } },
    { key: 'piMa', cn: '披麻', en: 'Mourning Hemp', good: false, weight: -4, spoils: ['wedding', 'propose', 'betroth', 'move'], note: 'avoid weddings and moving house', test: function (c) {
      return [0, 9, 6, 3][mi(c.mb) % 4] === c.db; } },
    { key: 'chongSang', cn: '重喪', en: 'Double Mourning', good: false, weight: -5, spoils: ['burial'], note: 'avoid funerals and burials', test: function (c) {
      return ['甲', '乙', '己', '丙', '丁', '己', '庚', '辛', '己', '壬', '癸', '己'][mi(c.mb)] === c.stem; } },
    { key: 'tianGang', cn: '天罡', en: 'Heaven\'s Ridge', good: false, weight: -6, spoils: 'all', note: 'a hard day: hold off on new beginnings', test: function (c) { return mod(5 + 7 * mi(c.mb), 12) === c.db; } },
    { key: 'heKui', cn: '河魁', en: 'River Chief', good: false, weight: -6, spoils: 'all', note: 'a hard day: hold off on new beginnings', test: function (c) { return mod(11 + 7 * mi(c.mb), 12) === c.db; } },
    { key: 'yueXing', cn: '月刑', en: 'Month Punishment', good: false, weight: -5, spoils: JOINING.concat(MONEY, ['lawsuit']), note: 'friction and penalties: avoid agreements and weddings', test: function (c) {
      return [3, 10, 5, 0, 4, 8, 6, 1, 2, 9, 7, 11][c.mb] === c.db; } },
    { key: 'yueYan', cn: '月厭', en: 'Month Loathing', good: false, weight: -5, spoils: JOINING.concat(MOVING), note: 'avoid weddings, travel and moving', test: function (c) { return mod(10 - mi(c.mb), 12) === c.db; } },
    { key: 'guiJi', cn: '歸忌', en: 'Return Taboo', good: false, weight: -4, spoils: ['travel', 'boat', 'move', 'coming'], note: 'avoid setting out, coming home and moving', test: function (c) {
      return [1, 2, 0][mi(c.mb) % 3] === c.db; } },
    { key: 'chongRi', cn: '重日', en: 'Double Day', good: false, weight: -3, spoils: ['burial', 'wedding'], note: 'what is done repeats: avoid funerals; good for things you want again', test: function (c) { return c.db === 5 || c.db === 11; } },
    { key: 'fuRi', cn: '復日', en: 'Repeat Day', good: false, weight: -3, spoils: ['burial', 'wedding', 'medical'], note: 'what is done repeats: avoid funerals and surgery', test: function (c) {
      return { 2: '甲庚', 8: '甲庚', 3: '乙辛', 9: '乙辛', 5: '丙壬', 11: '丙壬', 0: '丁癸', 6: '丁癸' }[c.mb] ? { 2: '甲庚', 8: '甲庚', 3: '乙辛', 9: '乙辛', 5: '丙壬', 11: '丙壬', 0: '丁癸', 6: '丁癸' }[c.mb].indexOf(c.stem) >= 0 : '戊己'.indexOf(c.stem) >= 0; } },
    { key: 'siFei', cn: '四廢', en: 'Four Wastes', good: false, weight: -8, spoils: 'all', note: 'the season\'s weakest day: little done now holds', test: function (c) {
      return { spring: ['庚申', '辛酉'], summer: ['壬子', '癸亥'], autumn: ['甲寅', '乙卯'], winter: ['丙午', '丁巳'] }[season(c.mb)].indexOf(c.pillar) >= 0; } },
    { key: 'baZhuan', cn: '八專', en: 'Eight Exclusives', good: false, weight: -3, spoils: JOINING, note: 'avoid weddings and partnerships', test: function (c) {
      return ['甲寅', '乙卯', '丁未', '己未', '庚申', '辛酉', '癸丑'].indexOf(c.pillar) >= 0; } }
  ];

  // 三煞 of the month: 劫煞, 災煞 and 歲煞 (月煞) on the three branches before the triad's first branch.
  // 寅午戌 month → 亥子丑; 申子辰 → 巳午未; 巳酉丑 → 寅卯辰; 亥卯未 → 申酉戌.
  var KILL_BASE = [5, 2, 11, 8];   // 劫煞 by triad (indexed by month branch mod 4: 子辰申 0, 丑巳酉 1, 寅午戌 2, 卯未亥 3)
  var KILL_NAMES = [['劫煞', 'Robbery Sha'], ['災煞', 'Calamity Sha'], ['歲煞', 'Year Sha']];
  var KILL_ACTS = BUILDING.concat(['burial', 'demolish', 'move']);

  function forDay(y, m, d) {
    var p = C.fourPillars(y, m, d, 12, 0), mb = C.almanacMonthBranch(y, m, d);
    var c = { mb: mb, db: p.day.branch, ds: p.day.stem, ys: p.year.stem, stem: S[p.day.stem], branch: B[p.day.branch], pillar: p.day.cn };
    var all = STARS.filter(function (s) { return s.test(c); }).map(function (s) {
      return { key: s.key, cn: s.cn, en: s.en, good: s.good, tier: 3, weight: s.weight, suits: s.suits || '', spoils: s.spoils || [], note: s.note || '' };
    });
    var alm = C.almanacDay(y, m, d);
    var virtue = alm.stars.some(function (st) { return /^(天德|月德|天赦)/.test(st.cn); });
    var k = mod(c.db - KILL_BASE[mod(mb, 4)], 12), tk = k <= 2 ? { cn: KILL_NAMES[k][0], en: KILL_NAMES[k][1], set: '三煞' } : null;
    if (tk) all.push({ key: 'sanSha', cn: '三煞 ' + tk.cn, en: 'Three Killings (' + tk.en + ')', good: false, tier: 2, weight: -12,
      spoils: KILL_ACTS, note: 'no building, renovation, demolition, moving or burial — a veto no virtue cancels' });
    return { good: all.filter(function (s) { return s.good; }), bad: all.filter(function (s) { return !s.good; }), all: all,
      virtue: virtue, threeKillings: tk };
  }

  /** The score change for one activity. Good stars add their weight; bad ones subtract when they spoil it, halved when a
      virtue star sits on the day (Tier 3 only); 三煞 vetoes the purposes it governs. */
  function scoreFor(ds, activity) {
    var pts = 0, why = [], veto = false;
    ds.good.forEach(function (s) { pts += s.weight; why.push(s.cn + ' ' + s.en); });
    ds.bad.forEach(function (s) {
      if (!(s.spoils === 'all' || s.spoils.indexOf(activity) >= 0)) return;
      if (s.tier === 2) { veto = true; pts -= 40; why.push(s.cn + ': ' + s.note); return; }
      var w = ds.virtue ? Math.round(s.weight / 2) : s.weight;
      pts += w; why.push(s.cn + ' ' + s.en + ': ' + s.note + (ds.virtue ? ' (softened by the day\'s virtue star)' : ''));
    });
    return { pts: pts, why: why, veto: veto };
  }

  global.QPDayStars = { forDay: forDay, scoreFor: scoreFor, STARS: STARS.map(function (s) { return { key: s.key, cn: s.cn, en: s.en, good: s.good }; }) };
})(typeof window !== 'undefined' ? window : this);
