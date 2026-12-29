/* QiPath Pro — Taiyi Shenshu 太乙神數: year (歲計) and month (月計) charts. ES5.
 *
 * Calculation follows 《太乙金鏡式經》 (Wang Ximing, Tang; Siku Quanshu text), 卷一:
 *   積年  上元甲子 to 唐開元十二年甲子 (724) = 1,937,281. This is the same chart, year for year, as the
 *         《太乙統宗寶鑑》 count 10,153,917 + AD year, because the two differ by an exact multiple of 360 and
 *         every year-count quantity below repeats within 360 years. Both are continuous counts from the
 *         上元; nothing is reset to 1984. 《太乙淘金歌》 uses 10,153,977 + AD year (12 局 earlier) and is
 *         offered as an option.
 *   太乙  積年 mod 360 mod 72 mod 24, ÷3: from palace 1, forward through 1 2 3 4 6 7 8 9 (never 5), three
 *         years each (理天, 理地, 理人).
 *   天目  (文昌, the host's eye) 積年 mod 360 mod 72 mod 18: from 武德 申, forward round the sixteen spirits,
 *         staying two years at 陰德 乾 and 大武 坤.
 *   計神  積年 mod 60: from 寅, backward through the twelve branches.
 *   始擊  (客目, the guest's eye) turn the dial so 計神 sits on 和德 艮; 始擊 is where 文昌 lands.
 *   定目  turn the dial so 合神 sits on 太歲; 定目 is where 文昌 lands.
 *   算    from the eye, add the palace numbers clockwise (乾1 離2 艮3 震4 兌6 坤7 坎8 巽9), stopping before
 *         太乙's palace; an eye on an in-between spirit (間辰) counts 1. Jinjing's own example: 太乙 in 9,
 *         天目 at 大義 亥 → 1 + 8 + 3 + 4 = 16.
 *   將    大將 = units digit of the 算 (10, 20, 30, 40 → 1, 2, 3, 4); 參將 = 大將 × 3, units digit.
 *   五福  its own count, 13,331 at 724: mod 225, 45 years in each of 乾 艮 巽 坤 中 (Jinjing's example:
 *         724 is the 11th year in 艮).
 *   大游  (積年 + 34) mod 288 (the same as the Jinjing 上元甲寅 count): 36 years a palace from 坤 7,
 *         7 8 9 1 2 3 4 6.
 *   四神, 天乙, 直符  積年 mod 36, three years a step through palaces 1–9 then 絳宮, 明堂, 玉堂; 四神 from 1,
 *         天乙 from 6, 直符 from 5. 地乙 (not in Jinjing) from 9, as in 統宗.
 *   直使  積年 mod 720 mod 240, ÷30: from 開門 through 開 休 生 傷 杜 景 死 驚 (Jinjing: 724 is 開門).
 *   月計  積月 = (積年 − 1) × 12 + months since the 天正 month (子月 = 1, so lunar month 1 = 3). Every rule
 *         above then runs on 積月, with the month branch as 太歲.
 * Checked against the classical 72-局 tables (主算 142/144, 客算 72/72, 文昌 144/144) and against dated
 * records: 《景祐太一福應集要》 22/22, 《太乙兵法元集》 44/53, 《太乙淘金歌》 59/68 on its own epoch. The misses
 * are almost all a 局 or 算 off by exactly ten in the old text.
 *
 * Reading follows 《太乙統宗寶鑑》: host (主, the incumbent, defender, the state) against guest (客, the
 * challenger, attacker, outside forces); the 算 classes (和, 純, 雜, 重), the three missing talents
 * (無天 under ten, 無地 units under five, 無人 a round ten), 杜塞 (a 將 in the centre), and the clashes
 * 掩 (guest's eye on 太乙), 擊 (beside it), 迫, 囚, 關, 格/對 (opposite) and 挾. The weighting that turns
 * these into a lean is this app's own; the classics list the conditions, not a score.
 */
(function (global) {
  'use strict';

  var R16 = ['子', '丑', '艮', '寅', '卯', '辰', '巽', '巳', '午', '未', '坤', '申', '酉', '戌', '乾', '亥'];
  var SPIRIT = { '子': '地主', '丑': '陽德', '艮': '和德', '寅': '呂申', '卯': '高叢', '辰': '太陽', '巽': '大炅', '巳': '大神',
    '午': '大威', '未': '天道', '坤': '大武', '申': '武德', '酉': '太簇', '戌': '陰主', '乾': '陰德', '亥': '大義' };
  var PAL = { '子': 8, '艮': 3, '卯': 4, '巽': 9, '午': 2, '坤': 7, '酉': 6, '乾': 1 };      // 太乙 nine-palace numbers
  var PAL_SP = { 1: '乾', 2: '午', 3: '艮', 4: '卯', 6: '酉', 7: '坤', 8: '子', 9: '巽' };
  var PAL_NAME = { 1: '乾', 2: '離', 3: '艮', 4: '震', 5: '中', 6: '兌', 7: '坤', 8: '坎', 9: '巽' };
  var PAL_DIR = { 1: 'NW', 2: 'S', 3: 'NE', 4: 'E', 5: 'Centre', 6: 'W', 7: 'SW', 8: 'N', 9: 'SE' };
  var BR = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
  var STEMS = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'];
  var TY_SEQ = [1, 2, 3, 4, 6, 7, 8, 9];
  var WC_SEQ = ['申', '酉', '戌', '乾', '乾', '亥', '子', '丑', '艮', '寅', '卯', '辰', '巽', '巳', '午', '未', '坤', '坤'];
  var YUAN = ['甲子', '丙子', '戊子', '庚子', '壬子'];
  var DOORS = ['開', '休', '生', '傷', '杜', '景', '死', '驚'];
  var DOOR_EN = { '開': 'Open', '休': 'Rest', '生': 'Life', '傷': 'Harm', '杜': 'Block', '景': 'Scenery', '死': 'Death', '驚': 'Fear' };
  var WALK12 = [1, 2, 3, 4, 5, 6, 7, 8, 9, '絳宮', '明堂', '玉堂'];
  var EPOCH = { jinjing: 1937281 - 724, tongzong: 10153917, taojin: 10153977 };
  var WUFU_724 = 13331;
  var LIU_HE = [1, 0, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2];   // 合神 of each branch

  // 算 classes of 《太乙統宗寶鑑》 (numbers not listed have no class name).
  var NUM_CLASS = { 1: '雜陰', 2: '純陰', 3: '純陽', 4: '雜陽', 6: '純陰', 7: '雜陰', 8: '雜陽', 9: '純陽', 11: '陰中重陽', 12: '下和',
    13: '雜重陽', 14: '上和', 16: '下和', 17: '陰中重陽', 18: '上和', 19: '雜重陽', 22: '純陰', 23: '次和', 24: '雜重陰', 26: '純陰',
    27: '下和', 28: '雜重陰', 29: '次和', 31: '雜重陽', 32: '次和', 33: '純陽', 34: '下和', 37: '雜重陽', 38: '下和', 39: '純陽' };

  function mod(a, n) { return ((a % n) + n) % n; }
  function idx(sp) { return R16.indexOf(sp); }
  function rot(pos, from, to) { return R16[mod(idx(pos) + idx(to) - idx(from), 16)]; }
  function palOfSpirit(sp) { return PAL[sp] || 0; }

  /** The 算 from an eye to 太乙. */
  function suan(eye, ty) {
    var target = PAL_SP[ty], i = idx(eye), s = 0;
    if (eye === target) return ty;
    for (var n = 0; n < 16; n++, i = (i + 1) % 16) {
      var sp = R16[i];
      if (sp === target) break;
      if (PAL[sp]) s += PAL[sp]; else if (n === 0) s += 1;
    }
    return s;
  }
  function general(s) { if (s < 10) return s; if (s % 10 === 0) return s / 10; return s % 10; }
  function deputy(g) { return (g * 3) % 10 || 5; }

  /** The three talents and the class of a 算. */
  function suanInfo(s) {
    var u = s % 10, flags = [];
    if (s < 10) flags.push('無天');
    if (u < 5) flags.push('無地');
    if (u === 0) flags.push('無人');
    var cls = NUM_CLASS[s] || '', he = /和/.test(cls), chong = /重|純/.test(cls) && !he;
    return { n: s, cls: cls, he: he, chong: chong, du: u === 5, full: s > 10 && u > 5, flags: flags, single: s < 10,
      parity: s < 10 ? (s % 2 ? '單陽' : '單陰') : '' };
  }

  /** One chart from an accumulated count A (積年 or 積月); branch index b of the period (子 = 0). */
  function chartFrom(A, opts) {
    opts = opts || {};
    var r360 = mod(A, 360) || 360, ju = mod(A, 72) || 72;
    var ty = TY_SEQ[Math.floor((mod(ju - 1, 24)) / 3)], tyYear = mod(ju - 1, 3);
    var wc = WC_SEQ[mod(ju - 1, 18)];
    var b = mod(A - 1, 12), tai = BR[b], he = BR[LIU_HE[b]];
    var js = BR[mod(2 - b, 12)];
    // 陰遁 (hour chart after the summer solstice): 太乙, 文昌 and 計神 turn half a circle. 太乙 runs 9 8 7 6 4 3 2 1,
    // 文昌 starts at 寅 and stays two steps at 巽 and 艮, 計神 counts back from 申. 始擊 still puts 計神 on 艮.
    if (opts.yin) { ty = 10 - ty; wc = R16[mod(idx(wc) + 8, 16)]; js = BR[mod(8 - b, 12)]; }
    var sf = rot(wc, js, '艮'), dm = rot(wc, he, tai);
    var home = suan(wc, ty), away = suan(sf, ty), set = suan(dm, ty);
    var G = { hg: general(home), ag: general(away), sg: general(set) };
    G.hv = deputy(G.hg); G.av = deputy(G.ag); G.sv = deputy(G.sg);
    var s36 = mod(A, 36) || 36, step = Math.floor((s36 - 1) / 3);
    var walk = function (start) { return WALK12[mod(WALK12.indexOf(start) + step, 12)]; };
    var d720 = mod(A, 720) % 240, door = DOORS[Math.floor(d720 / 30) % 8];
    var ch = {
      A: A, ji: Math.floor((r360 - 1) / 60) + 1, jiYear: mod(r360 - 1, 60) + 1, yuan: YUAN[Math.floor((r360 - 1) / 72)],
      ju: ju, dun: opts.yin ? '陰遁' : '陽遁', ty: ty, tyYear: tyYear, tyYearName: ['理天', '理地', '理人'][tyYear],
      wc: wc, js: js, tai: tai, he: he, sf: sf, dm: dm, home: home, away: away, set: set, gen: G,
      sishen: walk(1), tianyi: walk(6), zhifu: walk(5), diyi: walk(9), door: door,
      stemBranch: STEMS[mod(A - 1, 10)] + tai     // meaningful for the year count only
    };
    ch.forms = formations(ch);
    ch.reading = read(ch);
    return ch;
  }

  /** Clashes and formations between 太乙 and the eyes and generals. */
  function formations(ch) {
    var out = [], ty = ch.ty, tsp = PAL_SP[ty], ti = idx(tsp), G = ch.gen;
    var off = function (sp) { return mod(idx(sp) - ti, 16); };
    var palOff = function (p) { return p === 5 ? -1 : mod(idx(PAL_SP[p]) - ti, 16); };
    var add = function (key, cn, en, who, tone, text) { out.push({ key: key, cn: cn, en: en, who: who, tone: tone, text: text }); };
    // the guest's eye 始擊 against 太乙
    var o = off(ch.sf);
    if (o === 0) add('yan', '掩', 'Covering', 'guest', -3, 'The guest\'s eye 始擊 sits on 太乙\'s own palace: the challenger overshadows the ruler. Classed among the gravest omens for those in power.');
    else if (o === 1 || o === 15) add('ji', '辰擊', 'Strike (branch)', 'guest', -2, 'The guest\'s eye 始擊 strikes 太乙 from the next branch: open pressure on the ruler from outside.');
    else if (o === 2 || o === 14) add('ji', '宮擊', 'Strike (palace)', 'guest', -2, 'The guest\'s eye 始擊 strikes 太乙 from the next palace: open pressure on the ruler from outside.');
    else if (o === 8) add('chong', '衝', 'Opposition', 'guest', -1, 'The guest\'s eye 始擊 sits opposite 太乙: a direct confrontation.');
    // the host's eye 文昌 against 太乙
    var w = off(ch.wc);
    if (w === 0) add('qiu', '囚', 'Imprisoned (eye)', 'host', -2, 'The host\'s eye 文昌 sits in 太乙\'s palace: those around the ruler crowd him in.');
    else if (w === 1 || w === 15) add('po', (w === 1 ? '外' : '內') + '辰迫', 'Pressing (branch)', 'host', -1, 'The host\'s eye 文昌 presses on 太乙 from the next branch: strain between the ruler and his own side.');
    else if (w === 2 || w === 14) add('po', (w === 2 ? '外' : '內') + '宮迫', 'Pressing (palace)', 'host', -1, 'The host\'s eye 文昌 presses on 太乙 from the next palace: strain between the ruler and his own side.');
    // the generals
    [['host', '主', G.hg, G.hv], ['guest', '客', G.ag, G.av]].forEach(function (s) {
      var side = s[0], cn = s[1], big = s[2], dep = s[3];
      if (big === 5) add('du', cn + '將杜塞', (side === 'host' ? 'Host' : 'Guest') + ' generals blocked', side, -2, 'The ' + side + '\'s great general falls in the centre: shut in with no door, unable to move.');
      if (big === ty || dep === ty) add('qiu', cn + '囚', (side === 'host' ? 'Host' : 'Guest') + ' general imprisoned', side, -2, 'A ' + side + ' general sits in 太乙\'s palace: ' + (side === 'host' ? 'the ruler\'s own generals turn on him or are held fast.' : 'the challenger\'s forces are held fast.'));
      if (big !== 5 && palOff(big) === 8) add(side === 'host' ? 'dui' : 'ge', cn + (side === 'host' ? '對' : '格'), (side === 'host' ? 'Host' : 'Guest') + ' general opposite', side, -1, 'The ' + side + '\'s great general faces 太乙 from the opposite palace: ' + (side === 'host' ? 'defiance from within.' : 'the challenger blocks the ruler.'));
      var a = palOff(big), d = palOff(dep);
      if (big !== 5 && dep !== 5 && ((a === 2 && d === 14) || (a === 14 && d === 2))) add('jia', cn + '挾', (side === 'host' ? 'Host' : 'Guest') + ' flanks 太乙', side, -1, 'The ' + side + '\'s two generals flank 太乙 on both sides: the ' + side + ' holds the ruler between them.');
    });
    if (G.hg === G.ag && G.hg !== 5) add('guan', '關', 'Locked', 'both', -1, 'Host and guest great generals share a palace: the two sides are locked together, a stand-off.');
    return out;
  }

  /** Host against guest, as the 統宗 conditions lean. */
  function read(ch) {
    var H = suanInfo(ch.home), G = suanInfo(ch.away), S = suanInfo(ch.set), host = 0, guest = 0, why = [];
    var score = function (info, side) {
      var v = 0;
      if (info.he) { v += 2; why.push(side + ' 算 ' + info.n + ' is harmonious (' + info.cls + ')'); }
      else if (info.chong) { v -= 1; why.push(side + ' 算 ' + info.n + ' is unbalanced (' + info.cls + ')'); }
      if (info.du) { v -= 2; why.push(side + ' 算 ' + info.n + ' ends in five: its general is shut in the centre'); }
      if (info.single) { v -= 1; why.push(side + ' 算 ' + info.n + ' is a single figure (' + info.parity + ', 無天)'); }
      if (info.full) v += 1;
      return v;
    };
    host += score(H, 'Host'); guest += score(G, 'Guest');
    if (ch.home > ch.away) { host += 1; why.push('the host\'s 算 is the longer (' + ch.home + ' against ' + ch.away + ')'); }
    else if (ch.away > ch.home) { guest += 1; why.push('the guest\'s 算 is the longer (' + ch.away + ' against ' + ch.home + ')'); }
    if ([1, 8, 3, 4].indexOf(ch.ty) >= 0) { host += 1; why.push('太乙 is in an inner palace (' + PAL_NAME[ch.ty] + '), which helps the host'); }
    else { guest += 1; why.push('太乙 is in an outer palace (' + PAL_NAME[ch.ty] + '), which helps the guest'); }
    ch.forms.forEach(function (f) {
      if (f.key === 'yan' || f.key === 'ji' || f.key === 'chong') host += f.tone;          // guest's eye on the ruler hurts the host
      else if (f.who === 'host') host += f.tone; else if (f.who === 'guest') guest += f.tone;
    });
    var lean = host - guest >= 2 ? 'host' : guest - host >= 2 ? 'guest' : 'even';
    var grave = ch.forms.some(function (f) { return f.key === 'yan' || f.key === 'ji' || f.key === 'qiu' && f.who === 'host'; });
    var talents = {};
    [H, G, S].forEach(function (x) { x.flags.forEach(function (f) { talents[f] = (talents[f] || 0) + 1; }); });
    return { host: host, guest: guest, lean: lean, grave: grave, why: why, H: H, G: G, S: S, talents: talents };
  }

  /* ---------- counts ---------- */
  function accYear(Y, epoch) { return (EPOCH[epoch || 'jinjing']) + Y + (Y < 0 ? 1 : 0); }
  /** The lunar year a civil date belongs to (it turns at the lunar new year). */
  function lunarYearOf(y, m, d) {
    var L = global.QPAstro && global.QPAstro.toLunar(y, m, d);
    if (!L) return { y: y, month: m };
    return { y: (m <= 2 && L.month >= 10) ? y - 1 : y, month: L.month, leap: L.leap };
  }
  function wufu(Y) {
    var r = mod(WUFU_724 + (Y - 724), 225), q = Math.floor(r / 45);
    return { pal: [1, 3, 9, 7, 5][q], years: r % 45 };
  }
  function dayou(A) {
    var r = mod(A + 34, 288), q = Math.floor(r / 36);
    return { pal: [7, 8, 9, 1, 2, 3, 4, 6][q], years: r % 36 };
  }

  /** The year chart (歲計) for lunar year Y. */
  function year(Y, epoch) {
    var A = accYear(Y, epoch), ch = chartFrom(A);
    ch.kind = 'year'; ch.Y = Y; ch.epoch = epoch || 'jinjing';
    ch.wufu = wufu(Y); ch.dayou = dayou(A);
    return ch;
  }
  /** The month chart (月計) for lunar month mo (1–12) of lunar year Y. */
  function month(Y, mo, epoch) {
    var A = (accYear(Y, epoch) - 1) * 12 + 2 + mo, ch = chartFrom(A);
    ch.kind = 'month'; ch.Y = Y; ch.month = mo; ch.epoch = epoch || 'jinjing';
    return ch;
  }
  /* ---------- day (日計) and hour (時計) charts ----------
   * 《太乙金鏡式經》 gives 積日 707,501,061 for 梁天監三年六月八日 (甲申), which is 6 July 504 (Julian), JDN 1,905,331.
   * So 積日 = JDN + 705,595,730: mod 60 gives the day's stem-branch (甲子 = 1), and every rule of the year chart runs on it.
   * 時計 (《太乙統宗寶鑑》): 積時 = (積日 − 1) × 12 + the hour's number (子 = 1 … 亥 = 12; 23:00 is the next day's 子),
   * 陽遁 from the winter solstice, 陰遁 from the summer solstice. Checked against 國學居 (積時 8,496,684,660: 陰遁 12局,
   * 太乙 6, 主 35, 客 23, 定 8).
   */
  var DAY_OFFSET = 705595730;
  function jdnOf(y, m, d) {
    var a = Math.floor((14 - m) / 12), yy = y + 4800 - a, mm = m + 12 * a - 3;
    return d + Math.floor((153 * mm + 2) / 5) + 365 * yy + Math.floor(yy / 4) - Math.floor(yy / 100) + Math.floor(yy / 400) - 32045;
  }
  function accDay(y, m, d) { return jdnOf(y, m, d) + DAY_OFFSET; }
  function accHour(y, m, d, hour) { return (accDay(y, m, d) - 1) * 12 + Math.floor(((hour || 0) + 1) / 2) + 1; }
  /** True from the summer solstice to the winter solstice (the Sun's longitude 90°–270°), at the given local moment. */
  function isYin(y, m, d, hour, min) {
    var Ast = global.QPAstro;
    if (!Ast || !Ast.localToJD || !Ast.solarLongitude) {
      var doy = (Date.UTC(y, m - 1, d) - Date.UTC(y, 0, 1)) / 864e5;
      return doy >= 171 && doy < 355;
    }
    var lon = Ast.solarLongitude(Ast.localToJD(y, m, d, hour || 0, min || 0));
    return lon >= 90 && lon < 270;
  }
  /** The day chart (日計) for a civil date. */
  function day(y, m, d) {
    var ch = chartFrom(accDay(y, m, d));
    ch.kind = 'day'; ch.date = { y: y, m: m, d: d };
    return ch;
  }
  /** The hour chart (時計) for a local moment. */
  function hour(y, m, d, h, mi) {
    var yin = isYin(y, m, d, h, mi), ch = chartFrom(accHour(y, m, d, h), { yin: yin });
    ch.kind = 'hour'; ch.date = { y: y, m: m, d: d, hour: h, min: mi || 0 };
    return ch;
  }

  function forDate(y, m, d, epoch) {
    var L = lunarYearOf(y, m, d);
    return { lunar: L, year: year(L.y, epoch), month: month(L.y, L.month, epoch) };
  }

  global.QPTaiyi = {
    year: year, month: month, day: day, hour: hour, accDay: accDay, accHour: accHour, isYin: isYin, forDate: forDate, accYear: accYear, chartFrom: chartFrom, suan: suan, suanInfo: suanInfo,
    general: general, deputy: deputy, wufu: wufu, dayou: dayou, lunarYearOf: lunarYearOf,
    R16: R16, SPIRIT: SPIRIT, PAL: PAL, PAL_SP: PAL_SP, PAL_NAME: PAL_NAME, PAL_DIR: PAL_DIR, DOOR_EN: DOOR_EN, NUM_CLASS: NUM_CLASS
  };
})(typeof window !== 'undefined' ? window : globalThis);
