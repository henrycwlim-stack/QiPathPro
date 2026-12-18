/* QiPath Pro: the Minute Oracle board (Joey Yap style), decoded from his charts of Oct–Nov 2026.
 *
 * Solved rules:
 *  - Minute pillar: 4-minute steps that restart at :00, :24 and :48 of each clock hour. The first clock hour of a
 *    double-hour runs 子–巳, the second 午–亥, with stems from 五鼠遁 on the hour stem. (Joey's app labels every
 *    乙未 step as 己未; the hexagram is still that of the 乙未 slot, so the true pillar is shown here.)
 *  - Board, all from the minute branch: the twelve gods start with 天貴 on the minute branch; the horary stars start
 *    with 帥 on the branch set from 天貴's; 甲 flies into 天貴's palace and the stems run in Luo Shu order (the centre
 *    holds a stem and its 合 partner); 休 sits on the palace of 乙 and the doors follow the ring.
 *  - Centre hexagram: in Xian Tian numbers (乾1 兌2 離3 震4 巽5 坎6 艮7 坤8), each trigram is a fixed base for the
 *    minute pillar plus one offset for the double-hour on that day. Bases and offsets are solved from the log of real
 *    charts below; a double-hour with no logged chart needs one chart (Joey's hexagram) to set its offset.
 *  - Not solved: the rim (eight levels, SURVIVAL to DAO, each with its dot icon, and eight of the 28 mansions). Checked
 *    on 23 of Joey's boards, 13-20 Dec 2026: fixed for each 4-minute step (10:00-10:03 identical, the same on reopening),
 *    but no rule links it to the step, pillar, hexagram, day or a repeating cycle, so it reads as a scrambling formula.
 */
(function (global) {
  'use strict';
  var STEMS = '甲乙丙丁戊己庚辛壬癸', BR = '子丑寅卯辰巳午未申酉戌亥';
  var BR_PAL = [1, 8, 8, 3, 4, 4, 9, 2, 2, 7, 6, 6];
  var RING = [1, 8, 3, 4, 9, 2, 7, 6];
  var DOORS = [['休', 'Rest'], ['生', 'Life'], ['傷', 'Harm'], ['杜', 'Delusion'], ['景', 'Scenery'], ['死', 'Death'], ['驚', 'Fear'], ['開', 'Open']];
  var GODS = [['天貴', 'Eminence', 1], ['明輔', 'Guidance', 1], ['天刑', 'Discipline', 0], ['火神', 'Fervour', 0], ['金匱', 'Treasury', 1], ['寶光', 'Radiance', 1],
    ['天殺', 'Menace', 0], ['福神', 'Blessing', 1], ['鎮神', 'Anchor', 0], ['天獄', 'Confinement', 0], ['文昌', 'Erudition', 1], ['地獄', 'Ordeal', 0]];
  var HOR = [['帥', 'Marshal'], ['師', 'Master'], ['醫', 'Physician'], ['合', 'Accord'], ['空', 'Emptiness'], ['極', 'Axis'], ['破', 'Rupture'], ['罡', 'Dipper'],
    ['喜', 'Happiness'], ['魁', 'Champion'], ['河', 'River'], ['封', 'Seal']];
  var JIAN_FROM_GOD = [8, 10, 0, 2, 4, 6, 8, 10, 0, 2, 4, 6];
  var PALACE = { 1: ['N', '坎', 'Kan', 1, 'Water'], 2: ['SW', '坤', 'Kun', 2, 'Earth'], 3: ['E', '震', 'Zhen', 3, 'Wood'], 4: ['SE', '巽', 'Xun', 4, 'Wood'],
    6: ['NW', '乾', 'Qian', 6, 'Metal'], 7: ['W', '兌', 'Dui', 7, 'Metal'], 8: ['NE', '艮', 'Gen', 8, 'Earth'], 9: ['S', '離', 'Li', 9, 'Fire'] };

  // Trigrams in Xian Tian order (index 1..8, 坤 = 8). Lines bottom to top.
  var TRI = ['', '乾', '兌', '離', '震', '巽', '坎', '艮', '坤'];
  var TRI_LINES = { 乾: '111', 兌: '110', 離: '101', 震: '100', 巽: '011', 坎: '010', 艮: '001', 坤: '000' };
  var TRI_IMG = { 乾: '天', 兌: '澤', 離: '火', 震: '雷', 巽: '風', 坎: '水', 艮: '山', 坤: '地' };
  // name, English (Joey's wording where seen). Keyed upper+lower.
  var HEX = {
    乾乾: ['乾為天', 'Heaven'], 坤坤: ['坤為地', 'Earth'], 坎震: ['水雷屯', 'Beginning'], 艮坎: ['山水蒙', 'Bliss'], 坎乾: ['水天需', 'Waiting'],
    乾坎: ['天水訟', 'Conflict'], 坤坎: ['地水師', 'Officer'], 坎坤: ['水地比', 'Alliance'], 巽乾: ['風天小畜', 'Small Livestock'], 乾兌: ['天澤履', 'Tread'],
    坤乾: ['地天泰', 'Unity'], 乾坤: ['天地否', 'Stagnation'], 乾離: ['天火同人', 'Fellowship'], 離乾: ['火天大有', 'Great Reward'], 坤艮: ['地山謙', 'Humility'],
    震坤: ['雷地豫', 'Delight'], 兌震: ['澤雷隨', 'Following'], 艮巽: ['山風蠱', 'Poison'], 坤兌: ['地澤臨', 'Arriving'], 巽坤: ['風地觀', 'Observation'],
    離震: ['火雷噬嗑', 'Biting Through'], 艮離: ['山火賁', 'Beauty'], 艮坤: ['山地剝', 'Splitting Apart'], 坤震: ['地雷復', 'Returning'], 乾震: ['天雷無妄', 'Without Wrongdoing'],
    艮乾: ['山天大畜', 'Big Livestock'], 艮震: ['山雷頤', 'Nourish'], 兌巽: ['澤風大過', 'Great Exceeding'], 坎坎: ['坎為水', 'Water'], 離離: ['離為火', 'Fire'],
    兌艮: ['澤山咸', 'Influence'], 震巽: ['雷風恆', 'Consistency'], 乾艮: ['天山遯', 'Retreat'], 震乾: ['雷天大壯', 'Great Strength'], 離坤: ['火地晉', 'Advancement'],
    坤離: ['地火明夷', 'Dimming Light'], 巽離: ['風火家人', 'Family'], 離兌: ['火澤睽', 'Opposition'], 坎艮: ['水山蹇', 'Obstruction'], 震坎: ['雷水解', 'Relief'],
    艮兌: ['山澤損', 'Decreasing'], 巽震: ['風雷益', 'Increasing'], 兌乾: ['澤天夬', 'Breakthrough'], 乾巽: ['天風姤', 'Meeting'], 兌坤: ['澤地萃', 'Gathering'],
    坤巽: ['地風升', 'Ascending'], 兌坎: ['澤水困', 'Trap'], 坎巽: ['水風井', 'Well'], 兌離: ['澤火革', 'Reform'], 離巽: ['火風鼎', 'The Cauldron'],
    震震: ['震為雷', 'Thunder'], 艮艮: ['艮為山', 'Mountain'], 巽艮: ['風山漸', 'Gradual Progress'], 震兌: ['雷澤歸妹', 'Marrying Maiden'], 震離: ['雷火豐', 'Abundance'],
    離艮: ['火山旅', 'Travelling'], 巽巽: ['巽為風', 'Wind'], 兌兌: ['兌為澤', 'Marsh'], 巽坎: ['風水渙', 'Dispersing'], 坎兌: ['水澤節', 'Regulate'],
    巽兌: ['風澤中孚', 'Inner Truth'], 震艮: ['雷山小過', 'Lesser Exceeding'], 坎離: ['水火既濟', 'Accomplished'], 離坎: ['火水未濟', 'Not Yet Accomplished']
  };
  // What each hexagram says about the moment, and what to do: [theme, advice].
  var MEAN = {
    乾乾: ['strong, creative drive', 'Take the lead with steady effort, and stop short of overreaching.'],
    坤坤: ['receptive support', 'Follow a good lead, stay patient and be dependable rather than forcing.'],
    坎震: ['a messy beginning', 'Get help and organise before pushing. Early chaos is normal.'],
    艮坎: ['inexperience', 'Learn first. Ask someone who knows, and ask the question once.'],
    坎乾: ['timing not yet ripe', 'Prepare and wait calmly. Acting now would be premature.'],
    乾坎: ['dispute', 'Avoid a fight to the finish. Settle early or bring in a mediator.'],
    坤坎: ['discipline and leadership', 'Organise people well and act under proper authority.'],
    坎坤: ['joining together', 'Choose allies sincerely and join early rather than late.'],
    巽乾: ['small hold-ups', 'Move in small steps and persuade gently. Big moves stall now.'],
    乾兌: ['treading carefully', 'Mind your manners near power. Careful conduct keeps you safe.'],
    坤乾: ['harmony and flow', 'A good time to cooperate and move ahead. Keep the balance.'],
    乾坤: ['blockage', 'Hold back, conserve, and keep away from the wrong company.'],
    乾離: ['fellowship', 'Work openly with others towards a shared goal.'],
    離乾: ['plenty in hand', 'Share generously and stay modest about it.'],
    坤艮: ['humility', 'Keep a low profile. Modesty wins more than display.'],
    震坤: ['enthusiasm', 'Rally support while spirits are high, but do not get complacent.'],
    兌震: ['following', 'Adapt to the right lead and keep your integrity.'],
    艮巽: ['something spoiled', 'Repair what went wrong and take responsibility for it.'],
    坤兌: ['growth arriving', 'Act while the window is open. It will not stay open.'],
    巽坤: ['observation', 'Step back and study the situation before you act.'],
    離震: ['an obstacle to bite through', 'Be decisive and set clear rules.'],
    艮離: ['presentation', 'Polish how it looks, but substance matters more.'],
    艮坤: ['erosion', 'Do not start anything. Protect the foundations and wait it out.'],
    坤震: ['a turning point', 'Recover and restart small. Go back to basics.'],
    乾震: ['the unexpected', 'Act sincerely and without scheming. Plans may be upset.'],
    艮乾: ['building reserves', 'Hold back, accumulate and study. Strength is being stored.'],
    艮震: ['nourishment', 'Watch what you take in and what you say.'],
    兌巽: ['overload', 'Something is carrying too much. Act boldly to relieve the pressure.'],
    坎坎: ['repeated danger', 'Stay sincere and keep moving. Learn the pattern.'],
    離離: ['clarity', 'Rely on what is right and bring things into the light.'],
    兌艮: ['mutual attraction', 'Be open and receptive. Influence works both ways.'],
    震巽: ['endurance', 'Keep a steady course and stay committed.'],
    乾艮: ['retreat', 'Step back to keep your strength. It is not defeat.'],
    震乾: ['great strength', 'Use the power rightly and do not push recklessly.'],
    離坤: ['advancement', 'Good for promotion and being seen. Step forward.'],
    坤離: ['light dimmed', 'Keep your head down and protect yourself for now.'],
    巽離: ['roles at home or in the team', 'Set clear roles and put your own house in order.'],
    離兌: ['opposition', 'Only small matters succeed. Look for common ground.'],
    坎艮: ['obstruction', 'Turn back, seek help and rethink the route.'],
    震坎: ['release', 'Resolve it quickly, forgive and move on.'],
    艮兌: ['decrease', 'Cut the excess. A sacrifice now pays later.'],
    巽震: ['increase', 'Act and help others. Grow while things favour you.'],
    兌乾: ['breakthrough', 'Speak openly and act firmly, but fairly.'],
    乾巽: ['an unexpected encounter', 'Be careful what, and whom, you let in.'],
    兌坤: ['gathering', 'Bring people and resources together, and prepare.'],
    坤巽: ['a steady rise', 'Climb step by step and seek a mentor.'],
    兌坎: ['being hemmed in', 'Stay true. Words carry little weight now, so act instead.'],
    坎巽: ['a steady resource', 'Maintain and renew what keeps things running.'],
    兌離: ['change', 'The time is right for change. Line up support first.'],
    離巽: ['a new order', 'Refine and establish. Good for setting things up properly.'],
    震震: ['shock', 'Stay calm and let it wake you up.'],
    艮艮: ['stillness', 'Stop and reflect. Do not push.'],
    巽艮: ['gradual progress', 'Take the proper steps in order. Slow is fine.'],
    震兌: ['a junior position', 'Act within your limits and avoid rash moves.'],
    震離: ['a peak', 'Use the abundance now. It will not last.'],
    離艮: ['travelling', 'Be cautious and courteous. Arrangements are temporary.'],
    巽巽: ['gentle influence', 'Persist gently. Quiet influence gets through.'],
    兌兌: ['joy and talk', 'Talk it through and share, sincerely.'],
    巽坎: ['dispersal', 'Clear the blockage and bring people back together.'],
    坎兌: ['limits', 'Set boundaries and a budget. Moderation wins.'],
    巽兌: ['inner truth', 'Honesty earns the trust you need.'],
    震艮: ['small steps only', 'Stay low and careful. Small matters succeed, big ones do not.'],
    坎離: ['done', 'It is accomplished. Guard against complacency.'],
    離坎: ['nearly there', 'Finish carefully and do not rush the last step.']
  };
  var BY_SHORT = {};   // short name (e.g. 恆) -> key
  Object.keys(HEX).forEach(function (k) {
    var full = HEX[k][0], s = full.indexOf('為') === 1 ? full[0] : full.slice(2);
    BY_SHORT[s] = k; BY_SHORT[full] = k;
  });
  BY_SHORT['震'] = '震震'; BY_SHORT['艮'] = '艮艮'; BY_SHORT['坤'] = '坤坤'; BY_SHORT['乾'] = '乾乾'; BY_SHORT['坎'] = '坎坎'; BY_SHORT['離'] = '離離'; BY_SHORT['巽'] = '巽巽'; BY_SHORT['兌'] = '兌兌';

  // Real Joey Yap Oracle charts (clock time of the step, true minute pillar, hexagram).
  var LOG = ('2026-10-27 11:28 丁丑 師|' +
    // Henry's screenshots of Joey's board, 12 Dec 2026 (future dates; minute pillars all matched).
    '2026-12-13 10:04 己未 屯|2026-12-14 10:04 癸未 大壯|2026-12-15 10:04 丁未 漸|2026-12-16 10:00 庚午 遯|2026-12-16 10:04 辛未 隨|2026-12-16 10:24 庚午 遯|2026-12-16 10:48 庚午 遯|2026-12-16 23:00 戊子 豫|2026-12-16 23:12 辛卯 蒙|2026-12-16 23:24 戊子 豫|2026-12-16 23:48 戊子 豫|2026-12-17 00:00 戊子 萃|2026-12-20 00:24 庚子 兌|2026-12-20 00:47 乙巳 巽|2026-12-16 10:10 壬申 井|2026-12-16 16:53 丁未 遯|' +
    '2026-11-28 10:08 庚申 蒙|2026-11-28 11:00 甲子 井|2026-11-28 11:04 乙丑 恆|2026-11-28 11:08 丙寅 漸|2026-11-28 11:12 丁卯 家人|2026-11-28 11:16 戊辰 無妄|2026-11-28 11:20 己巳 隨|' +
    '2026-11-28 14:00 壬午 謙|2026-11-28 14:04 癸未 復|2026-11-28 14:08 甲申 大壯|2026-11-28 14:12 乙酉 坎|2026-11-28 14:16 丙戌 咸|2026-11-28 14:20 丁亥 既濟|' +
    '2026-11-28 15:00 戊子 節|2026-11-28 15:04 己丑 賁|2026-11-28 15:08 庚寅 坤|2026-11-28 15:12 辛卯 否|2026-11-28 15:16 壬辰 渙|2026-11-28 15:20 癸巳 蠱|' +
    '2026-11-28 16:00 甲午 旅|2026-11-28 16:04 乙未 頤|2026-11-28 16:08 丙申 復|2026-11-28 16:12 丁酉 困|2026-11-28 16:16 戊戌 既濟|2026-11-28 16:20 己亥 損|' +
    '2026-11-28 17:00 庚子 隨|2026-11-28 17:04 辛丑 鼎|2026-11-28 17:08 壬寅 損|2026-11-28 17:12 癸卯 比|2026-11-28 17:16 甲辰 家人|2026-11-28 17:20 乙巳 漸|' +
    '2026-11-29 08:00 庚午 晉|2026-11-29 08:04 辛未 恆|2026-11-29 08:08 壬申 師|2026-11-29 08:12 癸酉 蒙|2026-11-29 08:16 甲戌 頤|2026-11-29 08:20 乙亥 賁|' +
    '2026-11-29 09:00 丙子 頤|2026-11-29 09:04 丁丑 革|2026-11-29 09:08 戊寅 姤|2026-11-29 09:12 己卯 大過|2026-11-29 09:16 庚辰 蒙|' +
    '2026-11-29 10:00 壬午 復|2026-11-29 10:04 癸未 泰|2026-11-29 10:08 甲申 解|2026-11-29 10:12 乙酉 既濟|' +
    '2026-11-29 11:00 戊子 泰|2026-11-29 11:04 己丑 履|2026-11-29 11:08 庚寅 咸|2026-11-29 11:12 辛卯 旅|2026-11-29 11:16 壬辰 蠱|2026-11-29 11:20 癸巳 無妄|' +
    '2026-11-29 12:00 甲午 渙|2026-11-29 12:04 乙未 同人|2026-11-29 12:08 丙申 革|2026-11-29 12:12 丁酉 恆|2026-11-29 12:16 戊戌 臨|2026-11-29 12:20 己亥 乾|' +
    '2026-11-29 13:00 庚子 大過|2026-11-29 13:04 辛丑 未濟|2026-11-29 13:08 壬寅 賁|2026-11-29 13:12 癸卯 需|2026-11-29 13:16 甲辰 益|2026-11-29 13:20 乙巳 觀|' +
    '2026-11-29 14:00 丙午 歸妹|2026-11-29 14:04 丁未 解|2026-11-29 14:08 戊申 頤|2026-11-29 14:12 己酉 謙|2026-11-29 14:16 庚戌 困|2026-11-29 14:20 辛亥 晉|' +
    '2026-11-29 15:00 壬子 革|2026-11-29 15:04 癸丑 旅|2026-11-29 15:08 甲寅 泰|2026-11-29 15:12 乙卯 乾|2026-11-29 15:16 丙辰 損|2026-11-29 15:20 丁巳 蒙|' +
    '2026-11-29 16:00 戊午 晉|2026-11-29 16:04 己未 恆|2026-11-29 16:08 庚申 渙|2026-11-29 16:12 辛酉 蹇|2026-11-29 16:16 壬戌 隨|2026-11-29 16:20 癸亥 賁|' +
    '2026-11-29 18:20 乙亥 困|2026-11-29 19:12 己卯 賁|2026-11-29 19:16 庚辰 震|2026-11-29 19:20 辛巳 履|2026-11-29 20:04 癸未 漸|2026-11-29 20:08 甲申 無妄|' +
    '2026-11-29 21:00 戊子 艮|2026-11-29 21:04 己丑 坤|2026-11-29 21:08 庚寅 姤|2026-11-29 21:20 癸巳 臨|2026-11-29 22:00 甲午 震|2026-11-29 22:04 乙未 泰|' +
    '2026-11-29 22:56 丙申 乾|2026-11-29 23:00 庚子 益|2026-11-29 23:04 辛丑 井|2026-11-29 23:08 壬寅 兌|' +
    '2026-11-29 23:12 癸卯 否|2026-11-29 23:16 甲辰 明夷|2026-11-29 23:20 乙巳 謙|' +
    '2026-11-30 00:32 壬寅 觀|2026-11-30 00:36 癸卯 解|2026-11-30 00:40 甲辰 大有|2026-11-30 00:44 乙巳 鼎|' +
    '2026-11-30 00:48 庚子 臨|2026-11-30 00:52 辛丑 同人|' +
    // 30 Nov – 13 Dec 2026, with 庚戌 :16/:40 pairs that fix the 申酉戌-day rule in pillarsAt.
    '2026-11-30 06:36 乙酉 隨|2026-11-30 06:40 丙戌 井|2026-11-30 06:44 丁亥 夬|2026-11-30 06:48 壬午 恆|2026-11-30 06:52 癸未 歸妹|2026-11-30 06:56 甲申 謙|' +
    '2026-11-30 07:00 戊子 大有|2026-11-30 07:04 己丑 歸妹|2026-11-30 07:08 庚寅 漸|2026-11-30 07:20 癸巳 震|2026-11-30 08:00 甲午 師|2026-11-30 08:04 乙未 豐|' +
    '2026-11-30 08:08 丙申 家人|2026-11-30 08:12 丁酉 蠱|2026-11-30 08:16 戊戌 睽|2026-11-30 08:20 己亥 大壯|2026-11-30 09:00 庚子 巽|2026-11-30 09:04 辛丑 坎|' +
    '2026-11-30 09:12 癸卯 乾|2026-11-30 09:16 甲辰 復|2026-11-30 09:32 壬寅 革|2026-11-30 09:36 癸卯 乾|2026-11-30 10:08 戊申 隨|2026-11-30 10:12 己酉 旅|' +
    '2026-11-30 10:24 丙午 損|2026-11-30 10:44 辛亥 比|2026-11-30 11:12 乙卯 巽|2026-11-30 11:20 丁巳 睽|2026-11-30 11:56 甲寅 恆|2026-11-30 12:00 戊午 頤|' +
    '2026-11-30 12:04 己未 泰|2026-11-30 12:36 辛酉 革|2026-11-30 13:32 丙寅 解|2026-11-30 13:36 丁卯 歸妹|2026-11-30 13:48 甲子 益|2026-11-30 14:00 庚午 夬|' +
    '2026-11-30 14:04 辛未 未濟|2026-11-30 14:16 甲戌 井|2026-11-30 14:36 癸酉 蹇|2026-11-30 14:48 庚午 夬|2026-11-30 14:52 辛未 未濟|2026-11-30 14:56 壬申 艮|' +
    '2026-11-30 15:00 丙子 損|2026-11-30 15:04 丁丑 夬|2026-11-30 15:08 戊寅 同人|2026-11-30 15:12 己卯 革|2026-11-30 15:20 辛巳 歸妹|2026-11-30 17:52 己丑 旅|' +
    '2026-11-30 17:56 庚寅 震|2026-11-30 18:00 甲午 賁|2026-11-30 18:04 乙未 晉|2026-11-30 18:16 戊戌 咸|2026-11-30 18:20 己亥 未濟|2026-11-30 20:32 戊申 中孚|' +
    '2026-11-30 20:36 己酉 井|2026-11-30 20:44 辛亥 訟|2026-11-30 21:36 乙卯 否|2026-11-30 21:40 丙辰 大畜|2026-11-30 21:44 丁巳 蠱|2026-11-30 22:16 壬戌 革|' +
    '2026-11-30 22:20 癸亥 損|2026-11-30 22:48 戊午 旅|2026-11-30 22:52 己未 震|2026-11-30 22:56 庚申 巽|2026-11-30 23:00 甲子 履|2026-11-30 23:16 戊辰 大壯|' +
    '2026-11-30 23:20 己巳 小畜|2026-11-30 23:28 乙丑 損|2026-12-01 05:28 辛丑 頤|2026-12-01 06:16 庚戌 屯|2026-11-30 20:40 庚戌 謙|2026-12-01 06:40 庚戌 蹇|2026-12-01 20:16 甲戌 小過|2026-12-01 15:00 庚子 否|2026-12-01 15:28 辛丑 夬|2026-12-01 16:00 丙午 鼎|2026-12-01 16:16 庚戌 乾|2026-12-01 16:20 辛亥 革|2026-12-01 16:40 庚戌 無妄|' +
    '2026-12-01 20:40 甲戌 小過|2026-12-02 02:16 庚戌 小畜|2026-12-02 02:40 庚戌 益|2026-12-02 12:16 庚戌 睽|2026-12-02 12:40 庚戌 鼎|2026-12-02 22:16 庚戌 訟|' +
    '2026-12-02 22:40 庚戌 乾|2026-12-03 08:16 庚戌 豐|2026-12-03 08:40 庚戌 豐|2026-12-04 14:16 庚戌 巽|2026-12-04 14:40 庚戌 巽|2026-12-05 20:16 庚戌 乾|' +
    '2026-12-05 20:40 庚戌 乾|2026-12-06 06:16 庚戌 晉|2026-12-06 06:40 庚戌 晉|2026-12-07 12:16 庚戌 謙|2026-12-07 12:40 庚戌 謙|2026-12-10 10:16 庚戌 頤|' +
    '2026-12-10 10:40 庚戌 頤|2026-12-11 06:16 庚戌 復|2026-12-11 06:40 庚戌 復|2026-12-12 12:16 庚戌 震|2026-12-12 12:40 庚戌 小過|2026-12-13 08:16 庚戌 益|' +
    '2026-12-13 08:40 庚戌 漸|2026-12-06 10:16 甲戌 大壯|2026-12-06 10:40 甲戌 大壯|' +
    '2026-12-10 04:16 甲戌 小過|2026-12-10 04:40 甲戌 小過|2026-12-10 14:16 甲戌 明夷|2026-12-10 14:40 甲戌 明夷|2026-12-14 08:16 甲戌 噬嗑|2026-12-14 08:40 甲戌 噬嗑|' +
    '2026-12-14 18:16 甲戌 蹇|2026-12-14 18:40 甲戌 蹇').split('|');

  function idx60(s, b) { for (var i = 0; i < 60; i++) if (i % 10 === s && i % 12 === b) return i; return -1; }
  function name60(i) { return STEMS[i % 10] + BR[i % 12]; }

  /** The moment's pillars and minute pillar, read on the civil clock (no true solar time). */
  function pillarsAt(w) {
    var C = global.QPCore, p = C.fourPillars(w.y, w.m, w.d, w.hour, w.min, { lon: null });
    var hs = p.hour.stem === undefined ? STEMS.indexOf(p.hour.cn[0]) : p.hour.stem;
    var step = Math.floor((w.min % 24) / 4), first = w.hour % 2 === 1;
    var mb = step + (first ? 0 : 6), ms = ((hs % 5) * 2 + mb) % 10;
    var boardBranch = mb;
    // 00:00–00:59: Joey's board turns with the second-hour branch (午–亥), but his label and the hexagram run the
    // 子–巳 sequence again (checked 30 Nov 00:35 and 00:37).
    if (w.hour === 0) { mb = step; ms = ((hs % 5) * 2 + mb) % 10; }
    var mi = idx60(ms, mb), slot = mi;
    // 庚戌 in the :24–:47 block, on a 申, 酉 or 戌 day (the metal branches joined), runs on its own hexagram base:
    // the lower trigram moves up 3 (1 Dec 06:16 屯 but 06:40 蹇). Checked on 戊申 己酉 庚戌 庚申 辛酉 days (shift) and
    // 辛亥 壬子 癸丑 甲寅 乙卯 戊午 己未 days (no shift), 30 Nov–13 Dec 2026. Every other pillar repeats across the blocks.
    var dayBr = p.day.branch === undefined ? BR.indexOf(p.day.cn[1]) : p.day.branch;
    if (mi === idx60(6, 10) && Math.floor(w.min / 24) === 1 && dayBr >= 8 && dayBr <= 10) slot = 60;
    var start = new Date(w.y, w.m - 1, w.d, w.hour, Math.floor(w.min / 4) * 4);
    var end = new Date(start.getTime() + 4 * 60000);
    // The double-hour this moment belongs to. In the 子 hour, 23:xx and 00:xx each have their own hexagram offset
    // (30 Nov 2026 00:35 did not fit the 23:xx offset), so each clock hour gets its own key there.
    var dh = new Date(w.y, w.m - 1, w.d, w.hour - (first ? 0 : 1));
    var tag = '';
    if (w.hour === 23) { dh = new Date(w.y, w.m - 1, w.d + 1, 23); tag = ' 23h'; }
    if (w.hour === 0) { dh = new Date(w.y, w.m - 1, w.d, 0); tag = ' 00h'; }
    var key = dh.getFullYear() + '-' + ('0' + (dh.getMonth() + 1)).slice(-2) + '-' + ('0' + dh.getDate()).slice(-2) + ' ' + p.hour.cn + tag;
    return { p: p, minute: { i: slot, cn: name60(mi), alt: slot === 60, stem: ms, branch: mb, board: boardBranch, joey: mi === idx60(1, 7) ? '己未' : name60(mi) },
      step: step, first: first, stepStart: start, stepEnd: end, dhKey: key, hourStem: hs };
  }

  /** The board for a minute branch. */
  function board(mb) {
    var cells = {}, q = mb, jian = JIAN_FROM_GOD[q];
    RING.forEach(function (n) { cells[n] = { gods: [], hor: [], branches: [] }; });
    for (var b = 0; b < 12; b++) cells[BR_PAL[b]].branches.push(b);
    for (var i = 0; i < 12; i++) { var g = (q + i) % 12; cells[BR_PAL[g]].gods.push({ branch: g, cn: GODS[i][0], en: GODS[i][1], good: GODS[i][2] }); }
    for (i = 0; i < 12; i++) { var h = (jian + i) % 12; cells[BR_PAL[h]].hor.push({ branch: h, cn: HOR[i][0], en: HOR[i][1] }); }
    var startPal = BR_PAL[q], seq = [];
    for (i = 0; i < 9; i++) seq.push(((startPal - 1 + i) % 9) + 1);
    var pos5 = seq.indexOf(5), stems = {}, centre = null;
    for (var x = 0; x < 10 && !centre; x++) {
      var partner = (x + 5) % 10, list = [];
      for (var s = 0; s < 10; s++) if (s !== partner) list.push(s);
      if (list[pos5] !== x) continue;
      centre = [x, partner];
      seq.forEach(function (pal, k) { if (pal !== 5) stems[pal] = list[k]; });
    }
    var yiPal = +Object.keys(stems).filter(function (k) { return stems[k] === 1; })[0], shift = RING.indexOf(yiPal);
    RING.forEach(function (n, k) { var d = DOORS[(k - shift + 8) % 8]; cells[n].stem = stems[n]; cells[n].door = { cn: d[0], en: d[1] }; });
    return { cells: cells, centre: centre };
  }

  function triIndex(cn) { return TRI.indexOf(cn); }
  function hexOf(u, l) { var k = TRI[u] + TRI[l]; return { key: k, upper: TRI[u], lower: TRI[l], cn: HEX[k][0], en: HEX[k][1],
    lines: TRI_LINES[TRI[l]] + TRI_LINES[TRI[u]] }; }
  function wrap(n) { return ((n - 1) % 8 + 8) % 8 + 1; }   // trigram number 1..8
  function mod8(n) { return (n % 8 + 8) % 8; }             // offset 0..7

  function parseLog(lines) {
    var out = [];
    lines.forEach(function (row) {
      var a = row.trim().split(/\s+/); if (a.length < 4) return;
      var k = BY_SHORT[a[3]]; if (!k) return;
      var w = { y: +a[0].slice(0, 4), m: +a[0].slice(5, 7), d: +a[0].slice(8, 10), hour: +a[1].slice(0, 2), min: +a[1].slice(3, 5) };
      var at = pillarsAt(w);
      out.push({ w: w, pillar: a[2], minute: at.minute.i, ok: at.minute.cn === a[2], dh: at.dhKey,
        u: triIndex(k[0]), l: triIndex(k[1]), key: k });
    });
    return out;
  }

  /** Solve bases (per minute pillar) and offsets (per double-hour) from observations, by linking them into frames. */
  function solve(obs) {
    var adjP = {}, adjE = {};
    obs.forEach(function (o) { (adjP[o.minute] = adjP[o.minute] || []).push(o); (adjE[o.dh] = adjE[o.dh] || []).push(o); });
    var base = {}, off = {}, frameOfP = {}, frameOfE = {}, conflicts = [], nf = 0;
    Object.keys(adjE).forEach(function (e0) {
      if (frameOfE[e0] !== undefined) return;
      var f = nf++, queue = [['e', e0]]; frameOfE[e0] = f; off[e0] = [0, 0];
      while (queue.length) {
        var it = queue.shift();
        if (it[0] === 'e') {
          adjE[it[1]].forEach(function (o) {
            var b = [wrap(o.u - off[it[1]][0]), wrap(o.l - off[it[1]][1])];
            if (base[o.minute] === undefined) { base[o.minute] = b; frameOfP[o.minute] = f; queue.push(['p', o.minute]); }
            else if (base[o.minute][0] !== b[0] || base[o.minute][1] !== b[1]) conflicts.push(o);
          });
        } else {
          adjP[it[1]].forEach(function (o) {
            var e = [mod8(o.u - base[it[1]][0]), mod8(o.l - base[it[1]][1])];
            if (off[o.dh] === undefined) { off[o.dh] = e; frameOfE[o.dh] = f; queue.push(['e', o.dh]); }
            else if (off[o.dh][0] !== e[0] || off[o.dh][1] !== e[1]) conflicts.push(o);
          });
        }
      }
    });
    return { base: base, off: off, frameOfP: frameOfP, frameOfE: frameOfE, conflicts: conflicts, frames: nf };
  }

  var builtIn = null;
  function model(extra) {
    if (!builtIn) builtIn = parseLog(LOG);
    var obs = builtIn.concat(extra ? parseLog(extra) : []);
    var m = solve(obs); m.obs = obs; return m;
  }

  /** Predicted hexagram for a minute pillar in a double-hour, or null with the reason. */
  function predict(m, minuteIdx, dhKey) {
    var b = m.base[minuteIdx];
    if (!b) return { ok: false, why: 'nobase' };
    if (m.off[dhKey] === undefined || m.frameOfE[dhKey] !== m.frameOfP[minuteIdx]) return { ok: false, why: 'nooffset' };
    var o = m.off[dhKey];
    var h = hexOf(wrap(b[0] + o[0]), wrap(b[1] + o[1]));
    h.ok = true;
    h.seen = m.obs.filter(function (x) { return x.dh === dhKey && x.minute === minuteIdx; })[0] || null;
    return h;
  }

  /** The twelve steps of the double-hour containing w, with start times. */
  function stepsOf(at) {
    var s0 = at.stepStart, firstH = at.first ? s0.getHours() : s0.getHours() - 1, out = [];
    for (var half = 0; half < 2; half++) {
      var hr = (firstH + half + 24) % 24;
      var day = new Date(s0.getFullYear(), s0.getMonth(), s0.getDate() + (s0.getHours() === 0 && hr === 23 ? -1 : s0.getHours() === 23 && hr === 0 ? 1 : 0));
      for (var k = 0; k < 6; k++) {
        var mins = [k * 4, 24 + k * 4]; if (k < 3) mins.push(48 + k * 4);
        var a = pillarsAt({ y: day.getFullYear(), m: day.getMonth() + 1, d: day.getDate(), hour: hr, min: k * 4 });
        var b2 = a.minute.i === idx60(6, 10) ? pillarsAt({ y: day.getFullYear(), m: day.getMonth() + 1, d: day.getDate(), hour: hr, min: 24 + k * 4 }) : null;
        if (b2 && b2.minute.alt) {   // 庚戌 at :24–:47 on a 申酉戌 day has its own base, so it gets its own row
          out.push({ i: a.minute.i, cn: a.minute.cn, joey: a.minute.joey, hour: hr, mins: mins.filter(function (x) { return x < 24 || x >= 48; }), key: a.dhKey });
          out.push({ i: b2.minute.i, cn: b2.minute.cn + '′', joey: b2.minute.joey + '′', hour: hr, mins: [24 + k * 4], key: b2.dhKey });
          continue;
        }
        out.push({ i: a.minute.i, cn: a.minute.cn, joey: a.minute.joey, hour: hr, mins: mins, key: a.dhKey });
      }
    }
    return out;
  }


  /**
   * Check each of the user's records against all the other records (built-in charts plus the rest of the user's).
   * A record that does not fit says which one, what it shows, what the others give for that step, which half of the
   * hexagram differs, and the likely cause where one can be found (a neighbouring step or hour gives the recorded
   * hexagram, so the record is probably a step or an hour out; or the minute pillar written is not the one for that
   * time). Returns one entry per record that does not fit, oldest first.
   */
  var TRI_EN = { 乾: 'Heaven', 兌: 'Lake', 離: 'Fire', 震: 'Thunder', 巽: 'Wind', 坎: 'Water', 艮: 'Mountain', 坤: 'Earth' };
  function check(rows) {
    rows = rows || [];
    var out = [], pad = function (n) { return ('0' + n).slice(-2); };
    var stamp = function (d) { return pad(d.getHours()) + ':' + pad(d.getMinutes()); };
    var keep = [], flagged = {};
    rows.forEach(function (r, i) { if (parseLog([r]).length) keep.push(i); });
    var pick = function (ids) { return ids.map(function (i) { return rows[i]; }); };
    // Remove, one at a time, the record whose removal clears the most disagreement, until the rest agree. When two or
    // more records clear it equally (they only disagree with each other), all of them are flagged as a group.
    for (var guard = 0; guard < rows.length; guard++) {
      var cur = model(pick(keep)).conflicts.length;
      if (!cur) break;
      var best = cur, tied = [];
      keep.forEach(function (i) {
        var c = model(pick(keep.filter(function (j) { return j !== i; }))).conflicts.length;
        if (c < best) { best = c; tied = [i]; } else if (c === best && c < cur) tied.push(i);
      });
      if (!tied.length) break;
      tied.forEach(function (i) { flagged[i] = true; });
      keep = keep.filter(function (i) { return tied.indexOf(i) < 0; });
    }
    var m = model(pick(keep));
    rows.forEach(function (row, idx) {
      var me = parseLog([row])[0];
      if (!me) return;
      var at = pillarsAt(me.w);
      var rec = { key: me.key, cn: HEX[me.key][0], en: HEX[me.key][1], upper: me.key[0], lower: me.key[1] };
      var item = { index: idx, row: row, w: me.w, recorded: rec, pillar: me.pillar, pillarNow: at.minute.cn, pillarOk: me.ok, why: [] };
      if (!me.ok) item.why.push('pillar');
      if (flagged[idx]) {
        item.why.push('hexagram');
        var exp = predict(m, me.minute, me.dh);
        if (exp.ok && exp.key !== me.key) {
          item.expected = { key: exp.key, cn: exp.cn, en: exp.en, upper: exp.upper, lower: exp.lower };
          item.differs = exp.upper !== rec.upper && exp.lower !== rec.lower ? 'both' : exp.upper !== rec.upper ? 'upper' : 'lower';
        }
        // A record that fits the agreeing records on its own was set aside only because it clashes with another set-aside
        // record: those are its partners, and nothing on record says which of them is right.
        var clean = pick(keep), fits = function (extra) { return !model(clean.concat(extra)).conflicts.length; };
        item.partners = fits([row]) ? Object.keys(flagged).map(Number).filter(function (j) {
          return j !== idx && fits([rows[j]]) && !fits([row, rows[j]]);
        }).map(function (j) { return parseLog([rows[j]])[0].w; }) : [];
        // What the agreeing records rest on: the same double-hour and the same minute pillar.
        item.sameHour = m.obs.filter(function (o) { return o.dh === me.dh; }).map(function (o) { return o.w; });
        item.samePillar = m.obs.filter(function (o) { return o.minute === me.minute; }).map(function (o) { return o.w; });
        // A likely cause: a nearby step or hour gives exactly the recorded hexagram.
        var base = new Date(me.w.y, me.w.m - 1, me.w.d, me.w.hour, me.w.min);
        [-4, 4, -8, 8, -60, 60].some(function (dm) {
          var t = new Date(base.getTime() + dm * 60000);
          var w2 = { y: t.getFullYear(), m: t.getMonth() + 1, d: t.getDate(), hour: t.getHours(), min: t.getMinutes() };
          var a2 = pillarsAt(w2), p2 = predict(m, a2.minute.i, a2.dhKey);
          if (p2.ok && p2.key === me.key) {
            item.near = { minutes: dm, at: w2, label: stamp(a2.stepStart) + '–' + stamp(a2.stepEnd), pillar: a2.minute.cn };
            return true;
          }
          return false;
        });
      }
      if (item.why.length) out.push(item);
    });
    return out;
  }

  global.QPMinuteOracle = {
    STEMS: STEMS, BR: BR, PALACE: PALACE, RING: RING, HEX: HEX, MEAN: MEAN, TRI: TRI, TRI_IMG: TRI_IMG, LOG: LOG,
    pillarsAt: pillarsAt, board: board, model: model, predict: predict, check: check, TRI_EN: TRI_EN, stepsOf: stepsOf, hexOf: hexOf, parseLog: parseLog, BY_SHORT: BY_SHORT
  };
})(typeof window !== 'undefined' ? window : globalThis);
