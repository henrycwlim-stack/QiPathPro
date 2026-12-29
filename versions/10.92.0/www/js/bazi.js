/* QiPath Pro — Bazi depth engine.
 *
 * Implements the analytical frame of 滴天髓 (Di Tian Sui) together with the 調候 table
 * from 窮通寶鑑, the branch relations (刑冲合害會), the common 神煞, and a reading of the
 * five elements across the ordinary domains of a life.
 *
 * A caution kept in the code because it belongs in the reading too: these are interpretive
 * traditions with real internal logic, not predictive machinery. The engine reports what the
 * chart contains and what the classics say about that configuration. It does not claim to
 * know what will happen.
 */
(function (global) {
  'use strict';
  var C = global.QPCore;
  var mod = function (n, m) { return ((n % m) + m) % m; };

  /* ================= 十二長生 — the twelve stages ================= */

  var STAGES = ['長生','沐浴','冠帶','臨官','帝旺','衰','病','死','墓','絕','胎','養'];
  var STAGES_EN = ['Growth','Bathing','Capping','Office','Peak','Decline','Sickness',
                   'Death','Tomb','Extinction','Conception','Nurture'];
  // Strength each stage lends the stem sitting on it.
  var STAGE_POWER = [0.75, 0.35, 0.65, 1.00, 1.00, 0.45, 0.25, 0.15, 0.30, 0.10, 0.25, 0.45];
  // 長生 branch for each stem; yin stems run backwards through the cycle.
  var BIRTH_BRANCH = { 0:11, 1:6, 2:2, 3:9, 4:2, 5:9, 6:5, 7:0, 8:8, 9:3 };

  function stageOf(stem, branch) {
    var start = BIRTH_BRANCH[stem];
    var yin = C.STEM_YIN[stem] === 1;
    var i = yin ? mod(start - branch, 12) : mod(branch - start, 12);
    return { i: i, cn: STAGES[i], en: STAGES_EN[i], power: STAGE_POWER[i] };
  }

  /* ================= 調候 — climatic regulation (窮通寶鑑) ================= */
  /* Indexed [day master stem][month branch]. The first entry is the primary regulating
     god, the rest support it. This is what stops a technically balanced chart from being
     read as healthy when it is in fact frozen or parched. */
  var TIAO_HOU = {
    0: { 2:'丙癸', 3:'庚丙丁戊己', 4:'庚丁壬', 5:'癸丁庚', 6:'癸丁庚', 7:'癸丁庚',
         8:'庚丁壬', 9:'庚丁丙', 10:'庚甲丁壬癸', 11:'庚丁丙戊', 0:'丁庚丙', 1:'丁庚丙' },
    1: { 2:'丙癸', 3:'丙癸', 4:'癸丙戊', 5:'癸', 6:'癸丙', 7:'癸丙',
         8:'丙癸己', 9:'癸丙丁', 10:'癸辛', 11:'丙戊', 0:'丙', 1:'丙' },
    2: { 2:'壬庚', 3:'壬己', 4:'壬甲', 5:'壬庚癸', 6:'壬庚', 7:'壬庚',
         8:'壬戊', 9:'壬癸', 10:'甲壬', 11:'甲戊庚壬', 0:'壬戊己', 1:'壬甲' },
    3: { 2:'甲庚', 3:'庚甲', 4:'甲庚', 5:'甲庚', 6:'壬庚癸', 7:'甲壬庚',
         8:'甲丙庚戊', 9:'甲丙戊庚', 10:'甲庚戊', 11:'甲庚', 0:'甲庚', 1:'甲庚' },
    4: { 2:'丙甲癸', 3:'丙甲癸', 4:'甲丙癸', 5:'甲丙癸', 6:'壬甲丙', 7:'癸丙甲',
         8:'丙癸甲', 9:'丙癸', 10:'甲丙癸', 11:'甲丙', 0:'丙甲', 1:'丙甲' },
    5: { 2:'丙庚甲', 3:'甲癸丙', 4:'丙癸甲', 5:'癸丙', 6:'癸丙', 7:'癸丙',
         8:'丙癸', 9:'丙癸', 10:'甲丙癸', 11:'丙甲戊', 0:'丙甲戊', 1:'丙甲戊' },
    6: { 2:'戊甲丙丁', 3:'丁甲庚丙', 4:'甲丁壬癸', 5:'壬戊丙丁', 6:'壬癸', 7:'丁甲',
         8:'丁甲', 9:'丁甲丙', 10:'甲壬', 11:'丁丙', 0:'丁甲丙', 1:'丙丁甲' },
    7: { 2:'己壬庚', 3:'壬甲', 4:'壬甲', 5:'壬甲癸', 6:'壬己癸', 7:'壬庚甲',
         8:'壬甲戊', 9:'壬甲', 10:'壬甲', 11:'壬丙', 0:'丙戊壬甲', 1:'丙壬戊己' },
    8: { 2:'庚丙戊', 3:'戊辛庚', 4:'甲庚', 5:'壬辛庚癸', 6:'癸庚辛', 7:'辛甲',
         8:'戊丁', 9:'甲庚', 10:'甲丙', 11:'戊庚丙', 0:'戊丙', 1:'丙丁甲' },
    9: { 2:'辛丙', 3:'庚辛', 4:'丙辛甲', 5:'辛', 6:'庚壬癸', 7:'庚辛壬癸',
         8:'丁', 9:'辛丙', 10:'辛甲壬癸', 11:'庚辛戊丁', 0:'丙辛', 1:'丙丁' }
  };

  // Seasonal character of each month branch, which the regulating god is meant to correct.
  var CLIMATE = {
    2:['cold easing','Spring begins while the ground is still cold'],
    3:['temperate','Wood is at full strength and needs cutting or warming'],
    4:['damp','Earth is wet and heavy; drainage matters'],
    5:['warming','Fire rises; moisture is the check'],
    6:['hot','Peak Fire; water is the necessity'],
    7:['hot and damp','Scorched Earth; both water and ventilation are needed'],
    8:['drying','Metal begins; Fire tempers it'],
    9:['crisp','Metal at full strength; Fire refines, Water cleans'],
    10:['dry','Earth is parched; moisture is the necessity'],
    11:['cold beginning','Water rises; warmth is the necessity'],
    0:['cold','Deep winter; Fire is the necessity above all'],
    1:['frozen','Frozen Earth; Fire thaws before anything else can work']
  };

  /* ================= branch relations ================= */

  var SIX_CLASH = [6,7,8,9,10,11,0,1,2,3,4,5];         // 六冲, index = branch
  var SIX_HARM  = [7,6,5,4,3,2,1,0,11,10,9,8];         // 六害 (穿)
  var SIX_DESTRUCTION = [9,4,11,6,1,8,3,10,5,0,7,2];   // 六破: 子酉 午卯 巳申 寅亥 辰丑 戌未

  // The Four Harms (四害): what each does, and what each pillar governs, for the notes.
  var HARM_KIND = {
    clash:       { cn: '沖', en: 'Clash', note: 'Head-on collision — sudden change, movement, breaks and confrontation; also the force that breaks a deadlock.' },
    punishment:  { cn: '刑', en: 'Punishment', note: 'Prolonged entanglement — disputes, legal or compliance trouble, self-sabotage.' },
    destruction: { cn: '破', en: 'Destruction', note: 'Fracture from the inside — broken promises, structures that fail, sudden severances.' },
    harm:        { cn: '害', en: 'Harm', note: 'Undermining — hidden opposition, jealousy, office politics and quiet betrayal.' }
  };
  var PILLAR_DOMAIN = { Year: 'family, elders and roots', Month: 'career, parents and the working environment',
                        Day: 'yourself and your spouse', Hour: 'children, projects and later life' };
  var SIX_UNION = {0:1,1:0,2:11,11:2,3:10,10:3,4:9,9:4,5:8,8:5,6:7,7:6}; // 六合
  var UNION_ELEM = {'0-1':2,'2-11':0,'3-10':1,'4-9':3,'5-8':4,'6-7':2};  // resulting element

  var THREE_UNION = [                                   // 三合局
    { set:[8,0,4],  elem:4, cn:'申子辰水局', en:'Water frame' },
    { set:[11,3,7], elem:0, cn:'亥卯未木局', en:'Wood frame' },
    { set:[2,6,10], elem:1, cn:'寅午戌火局', en:'Fire frame' },
    { set:[5,9,1],  elem:3, cn:'巳酉丑金局', en:'Metal frame' }
  ];
  var THREE_MEET = [                                    // 三會方
    { set:[2,3,4],  elem:0, cn:'寅卯辰東方木', en:'Eastern Wood' },
    { set:[5,6,7],  elem:1, cn:'巳午未南方火', en:'Southern Fire' },
    { set:[8,9,10], elem:3, cn:'申酉戌西方金', en:'Western Metal' },
    { set:[11,0,1], elem:4, cn:'亥子丑北方水', en:'Northern Water' }
  ];

  var PUNISH_GROUPS = [
    { set:[2,5,8], cn:'寅巳申 無恩之刑', en:'Punishment of ingratitude',
      note:'Favours and effort go unreturned; partnerships sour over who owed whom.' },
    { set:[1,10,7], cn:'丑戌未 恃勢之刑', en:'Punishment of relying on power',
      note:'Overreach through position or leverage; the ground gives way under the weight.' },
    { set:[0,3], cn:'子卯 無禮之刑', en:'Punishment of discourtesy',
      note:'Friction over manners and respect; small rudeness costs more than it should.' }
  ];
  var SELF_PUNISH = [4,6,9,11];                         // 辰午酉亥 自刑

  var STEM_UNION = {0:5,5:0,1:6,6:1,2:7,7:2,3:8,8:3,4:9,9:4};  // 天干五合
  var STEM_UNION_ELEM = {'0-5':2,'1-6':3,'2-7':4,'3-8':0,'4-9':1};
  var STEM_CLASH = {0:6,6:0,1:7,7:1,2:8,8:2,3:9,9:3};          // 天干相冲

  /* ================= 神煞 — the stars ================= */

  var NOBLEMAN = { 0:[1,7], 4:[1,7], 6:[1,7], 1:[0,8], 5:[0,8],
                   2:[11,9], 3:[11,9], 8:[3,5], 9:[3,5], 7:[6,2] };
  var ACADEMIC = { 0:5, 1:6, 2:8, 4:8, 3:9, 5:9, 6:11, 7:0, 8:2, 9:3 };  // 文昌
  var PROSPERITY = { 0:2, 1:3, 2:5, 4:5, 3:6, 5:6, 6:8, 7:9, 8:11, 9:0 }; // 祿神
  var BLADE = { 0:3, 2:6, 4:6, 6:9, 8:0 };                                 // 羊刃, yang stems
  var GOLDEN_CART = { 0:4, 1:5, 2:7, 4:7, 3:8, 5:8, 6:10, 7:11, 8:1, 9:2 };// 金輿
  var HEAVEN_VIRTUE = { 2:'丁', 3:'申', 4:'壬', 5:'辛', 6:'亥', 7:'甲',
                        8:'癸', 9:'寅', 10:'丙', 11:'乙', 0:'巳', 1:'庚' };
  var MONTH_VIRTUE = { 2:'丙',6:'丙',10:'丙', 8:'壬',0:'壬',4:'壬',
                       11:'甲',3:'甲',7:'甲', 5:'庚',9:'庚',1:'庚' };


  // More stars, from the classical tables.
  var HV_COMBO = { 2:'壬', 4:'丁', 5:'丙', 7:'己', 8:'戊', 10:'辛', 11:'庚', 1:'乙' };  // 天德合, by month branch (none in 子卯午酉 months, where 天德 is a corner branch)
  var MV_COMBO = { fire:'辛', water:'丁', wood:'己', metal:'乙' };                                                // 月德合, by the month's triad
  var GUO_YIN  = { 0:10, 1:11, 2:1, 3:2, 4:1, 5:2, 6:4, 7:5, 8:7, 9:8 };                                         // 國印, by day stem
  var XUE_TANG = { 0:11, 1:6, 2:2, 3:9, 4:2, 5:9, 6:5, 7:0, 8:8, 9:3 };                                          // 學堂: the day stem's 長生
  var FU_XING  = { 0:[2,0], 2:[2,0], 1:[3,1], 9:[3,1], 4:[8], 5:[7], 3:[11], 6:[6], 7:[5], 8:[4] };            // 福星貴人
  var HONG_YAN = { 0:6, 1:8, 2:2, 3:7, 4:4, 5:4, 6:10, 7:9, 8:0, 9:8 };                                          // 紅艷, by day stem
  var ZAI_SHA  = { water:6, fire:0, metal:3, wood:9 };                                                           // 災煞
  var KUI_GANG = ['庚辰', '庚戌', '壬辰', '戊戌'];
  var JIN_SHEN = ['乙丑', '己巳', '癸酉'];
  var YIN_YANG_CHA = ['丙子', '丁丑', '戊寅', '辛卯', '壬辰', '癸巳', '丙午', '丁未', '戊申', '辛酉', '壬戌', '癸亥'];
  var SHI_E = ['甲辰', '乙巳', '丙申', '丁亥', '戊戌', '己丑', '庚辰', '辛巳', '壬申', '癸亥'];
  var GU_LUAN = ['乙巳', '丁巳', '辛亥', '戊申', '甲寅', '壬子', '丙午', '戊午'];
  var TIAN_SHE = { spring: '戊寅', summer: '甲午', autumn: '戊申', winter: '甲子' };                          // 天赦, by season of the month
  function seasonOf(mb) { return [2, 3, 4].indexOf(mb) >= 0 ? 'spring' : [5, 6, 7].indexOf(mb) >= 0 ? 'summer' : [8, 9, 10].indexOf(mb) >= 0 ? 'autumn' : 'winter'; }

  function triadKey(b) {
    if ([8,0,4].indexOf(b) >= 0) return 'water';
    if ([2,6,10].indexOf(b) >= 0) return 'fire';
    if ([5,9,1].indexOf(b) >= 0) return 'metal';
    return 'wood';
  }
  // 太極貴人 by day stem: 甲乙 子午, 丙丁 卯酉, 戊己 辰戌丑未, 庚辛 寅亥, 壬癸 巳申.
  var TAIJI = { 0:[0,6], 1:[0,6], 2:[3,9], 3:[3,9], 4:[4,10,1,7], 5:[4,10,1,7],
                6:[2,11], 7:[2,11], 8:[5,8], 9:[5,8] };
  var PEACH   = { water:9, fire:3, metal:6, wood:0 };   // 桃花 / 咸池
  var HORSE   = { water:2, fire:8, metal:11, wood:5 };  // 驛馬
  var CANOPY  = { water:4, fire:10, metal:1, wood:7 };  // 華蓋
  var GENERAL = { water:0, fire:6, metal:9, wood:3 };   // 將星
  var ROBBERY = { water:5, fire:11, metal:2, wood:8 };  // 劫煞
  var LOSS    = { water:11, fire:5, metal:8, wood:2 };  // 亡神
  var LONELY  = { 11:[2,10], 0:[2,10], 1:[2,10], 2:[5,1], 3:[5,1], 4:[5,1],
                  5:[8,4], 6:[8,4], 7:[8,4], 8:[11,7], 9:[11,7], 10:[11,7] }; // 孤辰,寡宿

  var STAR_META = {
    nobleman:   { cn:'天乙貴人', en:'Heavenly Nobleman', tone:'good',
      note:'Help arrives through people. Difficulties tend to resolve through an intermediary rather than through force.' },
    academic:   { cn:'文昌貴人', en:'Academic Star', tone:'good',
      note:'Study, writing and examination come more easily. Favours qualifications and intellectual work.' },
    prosperity: { cn:'祿神', en:'Prosperity Star', tone:'good',
      note:'A steady seat for the day master — self-sufficiency, and income that comes from one\u2019s own capability.' },
    heavenVirtue:{ cn:'天德貴人', en:'Heavenly Virtue', tone:'good',
      note:'Protection in adversity; harm is softened rather than avoided.' },
    monthVirtue:{ cn:'月德貴人', en:'Monthly Virtue', tone:'good',
      note:'Quiet protection and good standing; supports reputation.' },
    goldenCart: { cn:'金輿', en:'Golden Carriage', tone:'good',
      note:'Comfort through marriage or partnership; material ease arriving with another person.' },
    general:    { cn:'將星', en:'General Star', tone:'good',
      note:'Command and organising ability. Suits leading rather than assisting.' },
    peach:      { cn:'桃花', en:'Peach Blossom', tone:'mixed',
      note:'Attractiveness and social magnetism. Helps public-facing work; complicates commitment when other markers agree.' },
    horse:      { cn:'驛馬', en:'Travelling Horse', tone:'mixed',
      note:'Movement — relocation, travel, changes of post. Restless when the chart is otherwise unsettled.' },
    canopy:     { cn:'華蓋', en:'Canopy Star', tone:'mixed',
      note:'Solitary talent: art, research, philosophy, faith. Can read as detachment from ordinary company.' },
    blade:      { cn:'羊刃', en:'Goat Blade', tone:'caution',
      note:'Sharp force. Decisive and capable under pressure; prone to injury or overreach when the day master is already strong.' },
    robbery:    { cn:'劫煞', en:'Robbery Star', tone:'caution',
      note:'Loss through others or through haste. Guard assets and agreements.' },
    loss:       { cn:'亡神', en:'Loss Spirit', tone:'caution',
      note:'Things slip away quietly — attention, money, opportunity. Rewards carefulness.' },
    lonely:     { cn:'孤辰', en:'Solitary Star', tone:'caution',
      note:'A tendency to stand apart. Not misfortune, but company must be chosen deliberately.' },
    widow:      { cn:'寡宿', en:'Widow Star', tone:'caution',
      note:'Emotional self-containment; closeness takes longer to build.' },
    heavenVirtueCombo: { cn:'天德合', en:'Heavenly Virtue Combination', tone:'good',
      note:'A softer echo of Heavenly Virtue: trouble tends to ease, and goodwill comes back to you.' },
    monthVirtueCombo: { cn:'月德合', en:'Monthly Virtue Combination', tone:'good',
      note:'A softer echo of Monthly Virtue: a calm temper and a good name that protect you in disputes.' },
    guoYin:     { cn:'國印貴人', en:'National Seal', tone:'good',
      note:'Trust from institutions: suits positions of responsibility, official roles and anything that needs a seal of approval.' },
    tianYi:     { cn:'天醫', en:'Heavenly Doctor', tone:'good',
      note:'An affinity with healing, care and helping others recover; good for health, therapy and counselling work.' },
    xueTang:    { cn:'學堂', en:'Study Hall', tone:'good',
      note:'A natural home for learning: knowledge sticks, and teaching or research suits you.' },
    fuXing:     { cn:'福星貴人', en:'Fortune Star', tone:'good',
      note:'A contented nature and enough of what you need; small blessings arrive steadily.' },
    tianShe:    { cn:'天赦', en:'Heavenly Pardon', tone:'good',
      note:'Mistakes are forgiven and fresh starts come easily; a strong protective sign.' },
    kuiGang:    { cn:'魁罡', en:'Kui Gang', tone:'mixed',
      note:'A commanding, decisive and uncompromising nature. Excellent for leadership; relationships need deliberate warmth.' },
    jinShen:    { cn:'金神', en:'Golden Spirit', tone:'mixed',
      note:'Toughness and a strong will. Brings out the best in hard conditions; Fire in the chart refines it.' },
    hongYan:    { cn:'紅艷', en:'Red Flirt', tone:'mixed',
      note:'Charm and romantic appeal. Good for presence and the arts; keep clear boundaries in close relationships.' },
    hongLuan:   { cn:'紅鸞', en:'Red Phoenix (romance)', tone:'good',
      note:'Romance, courtship and celebrations; a sign of marriage when it is activated by a year or luck pillar.' },
    tianXi:     { cn:'天喜', en:'Heavenly Happiness', tone:'good',
      note:'Joyful news and celebrations: weddings, births and good announcements.' },
    zaiSha:     { cn:'災煞', en:'Calamity Star', tone:'caution',
      note:'Sudden upsets and accidents of haste. Slow down, check safety and keep things insured.' },
    tianLuo:    { cn:'天羅', en:'Heaven\u2019s Net', tone:'caution',
      note:'Feeling held back by circumstances. Patience and staying within the rules help you through.' },
    diWang:     { cn:'地網', en:'Earth\u2019s Net', tone:'caution',
      note:'Feeling tangled in obligations. Keep your affairs clear and avoid grey areas.' },
    yinYangCha: { cn:'陰陽差錯', en:'Yin-Yang Mismatch', tone:'caution',
      note:'Relationships and family ties can be out of step. Talk early and agree expectations clearly.' },
    shiE:       { cn:'十惡大敗', en:'Ten Evils (Great Loss)', tone:'caution',
      note:'Savings can drain easily. Build reserves, avoid lending and speculation, and money holds.' },
    guLuan:     { cn:'孤鸞', en:'Lonely Phoenix', tone:'caution',
      note:'Partnership takes more effort or comes later. Invest in shared time and choose a partner patiently.' }
  };


  // How to work with each star: a short, practical line.
  var STAR_USE = {
    nobleman: 'Ask for help and introductions; work through mentors and intermediaries.',
    academic: 'Invest in qualifications, writing and study; sit exams when it is activated.',
    prosperity: 'Build income from your own skills; self-employment suits you.',
    heavenVirtue: 'Act with integrity; it is what keeps the protection working.',
    monthVirtue: 'Keep your reputation clean; settle disputes by mediation.',
    goldenCart: 'Partnerships and marriage bring comfort; choose partners well.',
    general: 'Take the lead and organise others.',
    peach: 'Use charm in public-facing work; be clear about commitment.',
    horse: 'Use travel and moves for opportunity; settle the chart with a stable base.',
    canopy: 'Make time for study, art or spiritual practice; keep a few close friends.',
    blade: 'Channel the drive into sport, surgery-like precision or competition; avoid recklessness.',
    robbery: 'Guard assets and contracts; avoid lending and haste.',
    loss: 'Keep track of money and attention; double-check details.',
    lonely: 'Choose your company deliberately and stay in touch.',
    widow: 'Give closeness time; say what you feel.',
    heavenVirtueCombo: 'Return goodwill; it multiplies for you.',
    monthVirtueCombo: 'Stay calm in conflict; your good name does the work.',
    guoYin: 'Aim for roles with authority, signatures or official trust.',
    tianYi: 'Healing, care and counselling suit you, as a career or a calling.',
    xueTang: 'Keep learning all your life; teaching suits you.',
    fuXing: 'Appreciate what you have; contentment draws more.',
    tianShe: 'Start again without fear after a setback.',
    kuiGang: 'Lead with decisiveness; soften your tone at home.',
    jinShen: 'Take on hard challenges; warmth and passion (Fire) bring out the best in it.',
    hongYan: 'Use your appeal in presentation and the arts; keep boundaries clear.',
    hongLuan: 'A good sign for romance and weddings when activated.',
    tianXi: 'Celebrate and share good news; good timing for happy events.',
    zaiSha: 'Slow down, drive and travel carefully, and keep insurance up to date.',
    tianLuo: 'Be patient with delays and follow procedures.',
    diWang: 'Keep paperwork clean and stay away from grey areas.',
    yinYangCha: 'Talk about expectations in relationships early and often.',
    shiE: 'Save first and spend later; avoid lending and speculation.',
    guLuan: 'Invest in your relationship deliberately; marry when ready, not when pressed.'
  };

  function findStars(p, gender) {
    var out = [];
    var branches = [p.year.branch, p.month.branch, p.day.branch, p.hour.branch];
    var labels = ['Year','Month','Day','Hour'];
    var pillars = [p.year, p.month, p.day, p.hour];
    var dm = p.day.stem;

    function add(key, at) {
      var m = STAR_META[key];
      var e = out.filter(function (x) { return x.key === key; })[0];
      if (e) { if (e.at.indexOf(at) < 0) e.at.push(at); return; }
      out.push({ key: key, cn: m.cn, en: m.en, tone: m.tone, note: m.note, use: STAR_USE[key] || '', at: [at] });
    }

    branchHits(p, branches).forEach(function (h) { add(h.key, labels[h.i]); });

    // Virtue stars sit on the month branch and may appear as a stem or a branch.
    var hv = HEAVEN_VIRTUE[p.month.branch], mv = MONTH_VIRTUE[p.month.branch];
    var hvc = HV_COMBO[p.month.branch], mvc = MV_COMBO[triadKey(p.month.branch)];
    pillars.forEach(function (q, i) {
      if (C.STEMS[q.stem] === hv || C.BRANCHES[q.branch] === hv) add('heavenVirtue', labels[i]);
      if (C.STEMS[q.stem] === mv) add('monthVirtue', labels[i]);
      if (C.STEMS[q.stem] === hvc || C.BRANCHES[q.branch] === hvc) add('heavenVirtueCombo', labels[i]);
      if (C.STEMS[q.stem] === mvc) add('monthVirtueCombo', labels[i]);
    });

    // Stars of the day pillar itself (and 金神 also on the hour).
    var dp = C.STEMS[p.day.stem] + C.BRANCHES[p.day.branch], hp = C.STEMS[p.hour.stem] + C.BRANCHES[p.hour.branch];
    if (KUI_GANG.indexOf(dp) >= 0) add('kuiGang', 'Day');
    if (JIN_SHEN.indexOf(dp) >= 0) add('jinShen', 'Day');
    if (JIN_SHEN.indexOf(hp) >= 0) add('jinShen', 'Hour');
    if (YIN_YANG_CHA.indexOf(dp) >= 0) add('yinYangCha', 'Day');
    if (SHI_E.indexOf(dp) >= 0) add('shiE', 'Day');
    if (GU_LUAN.indexOf(dp) >= 0) add('guLuan', 'Day');
    if (TIAN_SHE[seasonOf(p.month.branch)] === dp) add('tianShe', 'Day');

    // 天羅 (戌 with 亥) and 地網 (辰 with 巳) when both branches stand in the chart.
    var has = function (b) { return branches.indexOf(b) >= 0; };
    if (has(10) && has(11)) branches.forEach(function (b, i) { if (b === 10 || b === 11) add('tianLuo', labels[i]); });
    if (has(4) && has(5)) branches.forEach(function (b, i) { if (b === 4 || b === 5) add('diWang', labels[i]); });

    var order = { good: 0, mixed: 1, caution: 2 };
    out.sort(function (a, b) { return order[a.tone] - order[b.tone]; });
    void gender;
    return out;
  }

  /** The branch-based stars a set of branches carries, read from this chart's day stem, year stem and year/day triads. */
  function branchHits(p, branches) {
    var out = [], dm = p.day.stem, ys = p.year.stem;
    var put = function (key, i) { if (!out.some(function (h) { return h.key === key && h.i === i; })) out.push({ key: key, i: i }); };
    var lw = LONELY[p.year.branch] || [], rs = romanceStars(p.year.branch);
    branches.forEach(function (b, i) {
      if ((NOBLEMAN[dm] || []).indexOf(b) >= 0 || (NOBLEMAN[ys] || []).indexOf(b) >= 0) put('nobleman', i);
      if (ACADEMIC[dm] === b) put('academic', i);
      if (PROSPERITY[dm] === b) put('prosperity', i);
      if (BLADE[dm] === b) put('blade', i);
      if (GOLDEN_CART[dm] === b) put('goldenCart', i);
      if (GUO_YIN[dm] === b) put('guoYin', i);
      if (XUE_TANG[dm] === b) put('xueTang', i);
      if ((FU_XING[dm] || []).indexOf(b) >= 0) put('fuXing', i);
      if (HONG_YAN[dm] === b) put('hongYan', i);
      if ((p.month.branch + 11) % 12 === b && b !== p.month.branch) put('tianYi', i);
      if (lw[0] === b) put('lonely', i);
      if (lw[1] === b) put('widow', i);
      if (rs.hongLuan === b) put('hongLuan', i);
      if (rs.tianXi === b) put('tianXi', i);
      // Triad-based stars are taken from the year and day branches, as is usual.
      [p.year.branch, p.day.branch].forEach(function (base) {
        var k = triadKey(base);
        if (PEACH[k] === b) put('peach', i);
        if (HORSE[k] === b) put('horse', i);
        if (CANOPY[k] === b) put('canopy', i);
        if (GENERAL[k] === b) put('general', i);
        if (ROBBERY[k] === b) put('robbery', i);
        if (LOSS[k] === b) put('loss', i);
        if (ZAI_SHA[k] === b) put('zaiSha', i);
      });
    });
    return out;
  }

  /** The stars one incoming branch (a luck pillar, year, month or day) switches on for this chart. */
  function starsOnBranch(p, b) {
    return branchHits(p, [b]).map(function (h) { var m = STAR_META[h.key]; return { key: h.key, cn: m.cn, en: m.en, tone: m.tone, note: m.note, use: STAR_USE[h.key] || '' }; });
  }
  /* ---------- Personal stars: where each star sits for this chart, and when it switches on ----------
   * A star sits on a branch (or, for the virtues, a stem) worked out from the person's own Day Master, year and day branches
   * and month. It is active when it stands in the natal chart, and it switches on whenever a luck pillar, year, month or day
   * brings that branch. Grouped by what the star is for, in QiPath's own words. */
  var PSTAR_GROUPS = [
    { id: 'help', label: 'Help and protection', keys: ['nobleman', 'heavenVirtue', 'monthVirtue', 'heavenVirtueCombo', 'monthVirtueCombo', 'fuXing', 'tianYi', 'guoYin'] },
    { id: 'mind', label: 'Learning and insight', keys: ['academic', 'xueTang', 'canopy'] },
    { id: 'wealth', label: 'Wealth and standing', keys: ['prosperity', 'goldenCart', 'general'] },
    { id: 'people', label: 'Love and connection', keys: ['peach', 'hongLuan', 'tianXi', 'hongYan'] },
    { id: 'move', label: 'Movement and change', keys: ['horse'] },
    { id: 'care', label: 'Handle with care', keys: ['blade', 'robbery', 'loss', 'zaiSha', 'lonely', 'widow'] }
  ];
  function personalStars(user, opts) {
    opts = opts || {};
    var p = user.pillars, today = opts.from || null, days = opts.days || 45, natal = findStars(p, user.gender);
    var labels = ['Year', 'Month', 'Day', 'Hour'], pillars = [p.year, p.month, p.day, p.hour];
    // Branch sites from the same rules the natal reading uses.
    var sites = {};
    for (var b = 0; b < 12; b++) branchHits(p, [b]).forEach(function (h) { (sites[h.key] = sites[h.key] || { branches: [], stems: [] }).branches.push(b); });
    var vt = { heavenVirtue: HEAVEN_VIRTUE[p.month.branch], monthVirtue: MONTH_VIRTUE[p.month.branch],
      heavenVirtueCombo: HV_COMBO[p.month.branch], monthVirtueCombo: MV_COMBO[triadKey(p.month.branch)] };
    Object.keys(vt).forEach(function (k) {
      var ch = vt[k]; if (!ch) return;
      var si = C.STEMS.indexOf(ch), bi = C.BRANCHES.indexOf(ch);
      sites[k] = { branches: bi >= 0 ? [bi] : [], stems: si >= 0 ? [si] : [] };
    });
    // Upcoming days, the months of this and next year, the next twelve years, and the current luck pillar.
    var start = today ? new Date(today.y, today.m - 1, today.d) : new Date(), dayList = [];
    for (var k = 0; k < days; k++) {
      var dt = new Date(start.getFullYear(), start.getMonth(), start.getDate() + k), fp = C.fourPillars(dt.getFullYear(), dt.getMonth() + 1, dt.getDate(), 12, 0);
      dayList.push({ iso: dt.getFullYear() + '-' + ('0' + (dt.getMonth() + 1)).slice(-2) + '-' + ('0' + dt.getDate()).slice(-2), wd: dt.getDay(), stem: fp.day.stem, branch: fp.day.branch, cn: fp.day.cn });
    }
    var y0 = start.getFullYear(), age = y0 - user.birth.y, lp = null;
    (user.luck && user.luck.pillars || []).forEach(function (l) { if (age >= l.from && age < l.to) lp = l; });
    var months = [];
    if (global.QPAstro) [y0, y0 + 1].forEach(function (yy) {
      var t = global.QPAstro.termsForYear(yy);
      for (var i = 0; i < 12; i++) {
        var g = global.QPAstro.jdToLocal ? global.QPAstro.jdToLocal(t[i * 2].jd + 0.6) : global.QPAstro.jdToGreg(t[i * 2].jd + 0.6);
        var mp = C.fourPillars(g.y, g.m, g.d, 12, 0).month;
        months.push({ label: mp.cn + ' (from ' + g.d + ' ' + ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][g.m - 1] + ' ' + g.y + ')',
          y: g.y, m: g.m, d: g.d, stem: mp.stem, branch: mp.branch });
      }
    });
    var nowIso = dayList[0].iso;
    var out = [];
    PSTAR_GROUPS.forEach(function (g) {
      g.keys.forEach(function (key) {
        var st = sites[key], meta = STAR_META[key];
        if (!st || !meta) return;
        var hit = function (o) { return st.branches.indexOf(o.branch) >= 0 || st.stems.indexOf(o.stem) >= 0; };
        var nat = natal.filter(function (x) { return x.key === key; })[0];
        var yrs = [];
        for (var yy = y0; yy < y0 + 12; yy++) { var yb = ((yy - 1984) % 12 + 12) % 12, ys = ((yy - 1984) % 10 + 10) % 10; if (hit({ branch: yb, stem: ys })) yrs.push(yy); }
        out.push({ key: key, group: g.id, groupLabel: g.label, cn: meta.cn, en: meta.en, tone: meta.tone, note: meta.note, use: STAR_USE[key] || '',
          on: st.branches.map(function (x) { return C.BRANCHES[x]; }).concat(st.stems.map(function (x) { return C.STEMS[x]; })),
          animals: st.branches.map(function (x) { return C.ZODIAC ? C.ZODIAC[x] : ''; }),
          natal: nat ? nat.at : [], days: dayList.filter(hit).slice(0, 8), months: months.filter(hit).slice(0, 3), years: yrs.slice(0, 3),
          luck: lp && hit(lp.pillar) ? lp.pillar.cn + ' (ages ' + lp.from + '–' + lp.to + ')' : '' });
      });
    });
    var todayHits = out.filter(function (x) { return x.days.length && x.days[0].iso === nowIso; });
    void labels; void pillars;
    return { groups: PSTAR_GROUPS.map(function (g) { return { id: g.id, label: g.label }; }), stars: out, today: todayHits, from: nowIso };
  }

  /** The stars the current luck pillar and a given year switch on for this chart. */
  function activeStars(user, year) {
    var p = user.pillars, out = [], age = year - user.birth.y, lp = null;
    (user.luck && user.luck.pillars || []).forEach(function (l) { if (age >= l.from && age < l.to) lp = l; });
    var yb = ((year - 1984) % 12 + 12) % 12;
    var src = [];
    if (lp) src.push({ label: 'Luck pillar ' + lp.pillar.cn + ' (ages ' + lp.from + '–' + lp.to + ')', b: lp.pillar.branch });
    src.push({ label: year + ' (' + C.BRANCHES[yb] + ' year)', b: yb });
    src.forEach(function (s) {
      branchHits(p, [s.b]).forEach(function (h) {
        var m = STAR_META[h.key];
        out.push({ key: h.key, cn: m.cn, en: m.en, tone: m.tone, note: m.note, use: STAR_USE[h.key] || '', via: s.label });
      });
    });
    return out;
  }

  /* ================= the Four Harms against an incoming pillar ================= */

  /**
   * Which of the Four Harms an incoming branch (a luck pillar, a year) makes with each natal
   * pillar. A clash is softened when the incoming branch also combines with another natal branch
   * (貪合忘沖, greed for combination forgets the clash).
   */
  function fourHarms(p, branch) {
    var pil = [p.year, p.month, p.day, p.hour], labels = ['Year', 'Month', 'Day', 'Hour'];
    var br = pil.map(function (q) { return q.branch; }), hits = [];
    var unionWith = br.map(function (b, i) { return SIX_UNION[branch] === b ? labels[i] : null; }).filter(Boolean);
    br.forEach(function (b, i) {
      var kinds = [];
      if (SIX_CLASH[branch] === b) kinds.push('clash');
      var pun = PUNISH_GROUPS.some(function (g) { return branch !== b && g.set.indexOf(branch) >= 0 && g.set.indexOf(b) >= 0; }) ||
                (branch === b && SELF_PUNISH.indexOf(b) >= 0);
      if (pun) kinds.push('punishment');
      if (SIX_DESTRUCTION[branch] === b) kinds.push('destruction');
      if (SIX_HARM[branch] === b) kinds.push('harm');
      kinds.forEach(function (k) {
        var soft = k === 'clash' && unionWith.some(function (u) { return u !== labels[i]; });
        hits.push({ kind: k, cn: C.BRANCHES[branch] + C.BRANCHES[b] + ' ' + HARM_KIND[k].cn, en: HARM_KIND[k].en,
          pillar: labels[i], softened: soft,
          note: HARM_KIND[k].note + ' It touches the ' + labels[i] + ' pillar: ' + PILLAR_DOMAIN[labels[i]] + '.' +
            (soft ? ' Softened: the incoming branch also combines with the ' + unionWith.join(' and ') +
              ' pillar (貪合忘沖), which distracts the clash.' : '') });
      });
    });
    return hits;
  }

  /** The Four Harms from the current luck pillar, this year and next year. */
  function timingHarms(user, today) {
    var t = today || new Date(), out = [];
    var bf = global.QPFib ? global.QPFib.bazi(user) : null, cur = bf && bf.current;
    if (cur) out.push({ label: 'Luck pillar ' + cur.pillar.cn + ' (' + cur.start.slice(0, 4) + '–' + cur.end.slice(0, 4) + ')',
      pillar: cur.pillar.cn, hits: fourHarms(user.pillars, cur.pillar.branch) });
    [t.getFullYear(), t.getFullYear() + 1].forEach(function (y) {
      var yp = C.fourPillars(y, 6, 1, 12, 0).year;
      out.push({ label: y + ' ' + yp.cn + ' year', pillar: yp.cn, hits: fourHarms(user.pillars, yp.branch) });
    });
    return out;
  }

  /* ================= personalised annual forecast ================= */

  var ORGANS = ['liver, gallbladder, tendons and eyes', 'heart, small intestine and circulation',
                'stomach, spleen and digestion', 'lungs, large intestine and skin', 'kidneys, bladder, bones and ears'];
  function round1(x) { return Math.round(x * 10) / 10; }
  function verdictOf(x) { return x >= 3 ? 'Expansive' : x >= 1 ? 'Supportive' : x > -1 ? 'Mixed' : x > -3 ? 'Testing' : 'Adverse'; }
  function isoJD(jd) { var A = global.QPAstro, g = A.jdToLocal ? A.jdToLocal(jd) : A.jdToGreg(jd);
    return g.y + '-' + (g.m < 10 ? '0' : '') + g.m + '-' + (g.d < 10 ? '0' : '') + Math.floor(g.d); }
  function dateJD(jd) { var A = global.QPAstro, g = A.jdToLocal ? A.jdToLocal(jd) : A.jdToGreg(jd); return { y: g.y, m: g.m, d: Math.floor(g.d) }; }

  /** The personal stars a passing year or month branch switches on. */
  function branchStars(p, b) {
    var dm = p.day.stem, tri = triadKey(p.day.branch), stars = [];
    if ((NOBLEMAN[dm] || []).indexOf(b) >= 0) stars.push({ cn: '天乙貴人', en: 'Noble People', note: 'help from people with standing' });
    if (ACADEMIC[dm] === b) stars.push({ cn: '文昌', en: 'Intelligence Star', note: 'study, exams and writing go well' });
    if ((TAIJI[dm] || []).indexOf(b) >= 0) stars.push({ cn: '太極貴人', en: 'Taiji Nobleman', note: 'insight and spiritual interests' });
    if (PEACH[tri] === b) stars.push({ cn: '桃花', en: 'Peach Blossom', note: 'attraction, romance and popularity' });
    if (HORSE[tri] === b) stars.push({ cn: '驛馬', en: 'Sky Horse', note: 'travel, relocation and change of post' });
    return stars;
  }
  /**
   * A personalised forecast for one solar year (立春 to 立春): the year pillar and its ten gods,
   * the luck pillar it runs under, Tai Sui, the Four Harms and combinations against the natal
   * pillars, the stars it activates, domain scores and the twelve solar months.
   */
  /* ---------------- Nayin 納音: the sound element of each pillar ---------------- */
  var NAYIN_INFO = {
    '海中金': ['Gold in the Sea', 'Hidden value. Your ability may take time to be noticed, and it surfaces when the right person or moment draws it out.', 'Do not wait to be discovered; find one way to make your work visible.'],
    '炉中火': ['Furnace Fire', 'Concentrated, working heat. You transform raw material and do best with a clear task to apply yourself to.', 'A furnace needs fuel and a purpose, so guard against burning out on low-value work.'],
    '大林木': ['Great Forest Wood', 'Broad and sheltering. You grow large over time, and people gather around you.', 'A forest needs space, so avoid spreading yourself across too many roles.'],
    '路旁土': ['Roadside Earth', 'Useful and accessible. You serve many people, and your work carries others forward.', 'Roads get walked on, so make sure your help is valued and set limits.'],
    '剑锋金': ['Sword Edge Metal', 'Sharp, decisive and exacting. You cut through confusion and rise under testing.', 'An edge can wound, so choose when to be sharp and when to keep it sheathed.'],
    '山头火': ['Mountaintop Fire', 'Seen from far away. You have reach and presence, and can inspire people at a distance.', 'Wildfire spreads fast, so keep enthusiasm under control and finish what you light.'],
    '涧下水': ['Stream Water', 'Clear, quick and quietly persistent. You find a way around obstacles rather than through them.', 'A small stream can run dry, so build reserves of energy and money.'],
    '城头土': ['City Wall Earth', 'Protective and solid. You guard people and institutions, and are relied on for stability.', 'Walls can shut people out, so stay open to change and to new people.'],
    '白蜡金': ['White Wax Metal', 'Soft, refined and still taking shape. You mature with polish, education and good influences.', 'Early pressure can bend you, so choose your mentors and surroundings carefully.'],
    '杨柳木': ['Willow Wood', 'Graceful and flexible. You bend without breaking, and adapt well to people.', 'Too much bending loses direction, so hold on to a few firm commitments.'],
    '泉中水': ['Spring Water', 'A clean source that renews itself. You have steady inner resources, and others come to drink from them.', 'A spring is easily muddied, so protect your peace and your reputation.'],
    '屋上土': ['Rooftop Earth', 'Shelter for those below. You provide for and protect a household or team.', 'A roof carries weight unseen, so ask for support before you are overloaded.'],
    '霹雳火': ['Thunderbolt Fire', 'Sudden, powerful and hard to ignore. You act in bursts and can change a situation at a stroke.', 'Lightning does not last, so pace yourself and manage your temper.'],
    '松柏木': ['Pine and Cypress Wood', 'Enduring and upright. You stand firm through hard seasons and grow stronger with age.', 'Evergreens resist bending, so make room for compromise.'],
    '长流水': ['Long Flowing Water', 'Far-reaching and steady. You go the distance, and your influence builds over a long course.', 'Rivers follow their channel, so choose your direction before momentum chooses for you.'],
    '砂中金': ['Gold in the Sand', 'Value that must be sifted out. You reach your worth through effort and being tested.', 'Do not sell yourself short early on; patience and refining pay.'],
    '山下火': ['Fire at the Foot of the Mountain', 'A warm, steady light in a limited space. You comfort and guide those nearby.', 'Your reach grows when you stop staying small, so step into a larger room when you can.'],
    '平地木': ['Flatland Wood', 'Open and exposed, growing where everyone can see. You make steady progress with the right support and pruning.', 'Without guidance growth wanders, so welcome structure and feedback.'],
    '壁上土': ['Wall Earth', 'Dependable support that holds things up. You often work behind the scenes and need something firm to attach to.', 'Do not rely on one person or organisation alone; build your own footing.'],
    '金箔金': ['Gold Leaf Metal', 'Fine and elegant, adding beauty to what it covers. You raise the value of the things you touch.', 'Gold leaf is thin, so look for substance and backing behind the appearance.'],
    '覆灯火': ['Lamp Fire', 'A small flame that lights the dark. You give insight and steady help, especially when others are lost.', 'A lamp needs shielding from wind, so protect your health and your focus.'],
    '天河水': ['Heavenly River Water', 'Rain from above that nourishes all it falls on. You are generous and broad-minded, and tend to help widely.', 'Rain is out of your hands, so ground big visions in practical steps.'],
    '大驿土': ['Great Post Road Earth', 'A highway linking far places. You connect people, and travel and movement suit you.', 'Constant motion wears you down, so keep a home base.'],
    '钗钏金': ['Hairpin and Bracelet Metal', 'Crafted and refined. You have taste, charm and an eye for detail, and you are valued up close.', 'Ornaments depend on who wears them, so build value that is your own.'],
    '桑柘木': ['Mulberry Wood', 'Practical and productive, feeding what comes after it. You make things useful, and are good at sustaining others.', 'Being useful can become being used, so ask for fair return.'],
    '大溪水': ['Great Stream Water', 'Lively and fast-moving, gathering strength as it goes. You are quick to act and carry others along.', 'Fast water can overflow, so plan before you rush.'],
    '沙中土': ['Sandy Earth', 'Loose, fertile ground shaped by water. You are adaptable, and do well when you settle and build.', 'Sand shifts, so make your plans firm and finish them.'],
    '天上火': ['Sky Fire', 'The light of the sun, seen by everyone. You have warmth, visibility and natural authority.', 'The sun shines on all, so remember to give attention to those closest to you.'],
    '石榴木': ['Pomegranate Wood', 'Hardy, late-fruiting and full of seeds. You flourish later and do well in tough conditions.', 'Results may come later than for others, so do not give up early.'],
    '大海水': ['Great Sea Water', 'Vast, deep and accepting. You take in a great deal and can hold your own among big forces.', 'Depth can become distance, so let people know what you are thinking.']
  };
  // Sayings that a controlling element helps instead of harms: this Nayin is refined by what would control it. Unverified: 三命通會 論納音取象 does not state this rule.
  var NAYIN_REFINED = ['霹雳火', '天上火', '山下火', '天河水', '大海水', '路旁土', '大驿土', '沙中土', '砂中金', '剑锋金', '平地木'];
  var NAYIN_REL = {
    same: { v: 1, label: 'Same element', text: 'an ally that strengthens you, though it can also compete' },
    support: { v: 2, label: 'Supports you', text: 'it feeds you, bringing help and resources' },
    gives: { v: -0.5, label: 'You feed it', text: 'it draws on you, so you give more than you receive' },
    manage: { v: 0.5, label: 'You control it', text: 'you can shape it, and it pays off with effort' },
    pressure: { v: -2, label: 'Controls you', text: 'it presses on you, bringing friction and demands' },
    refined: { v: 1.5, label: 'Refines you (unverified)', text: 'normally a pressure, but a traditional saying holds that this element improves your Nayin. This exception has not been confirmed in a classical text' }
  };
  function nayinElem(name) { return '木火土金水'.indexOf(name.charAt(2)); }
  function nayinRelation(self, other) {
    var a = nayinElem(self), b = nayinElem(other);
    if (a === b) return 'same';
    if (C.produces(b, a)) return 'support';
    if (C.produces(a, b)) return 'gives';
    if (C.controls(a, b)) return 'manage';
    return NAYIN_REFINED.indexOf(self) >= 0 ? 'refined' : 'pressure';
  }
  function nayinItem(name) {
    var x = NAYIN_INFO[name], e = nayinElem(name);
    return { cn: name, en: x[0], plain: x[1], care: x[2], elem: e, elemEn: C.ELEM_EN[e] };
  }
  var NAYIN_STAGES = [['Year', 'Early years'], ['Month', 'Youth and building a career'], ['Day', 'Prime of life and partnership'], ['Hour', 'Later life and legacy']];
  var NAYIN_LINK = {
    same: [1, 'Continuous', 'the same element carries straight through'],
    feeds: [2, 'Flows forward', 'this stage naturally feeds the next'],
    returns: [1, 'Draws on the past', 'the next stage supports what came before, so it takes a conscious step forward'],
    bends: [-1, 'Reshaped', 'this stage shapes and limits what follows'],
    breaks: [-1, 'A break', 'the next stage overrides what came before, so expect a real turning point']
  };
  /**
   * Nayin assessment. A macro-diagnostic only, kept apart from Day Master strength and the Ten Gods: nothing here reads them and
   * nothing there reads this. The Year Nayin is the life sound (年命), read for structural harmony across the life stages from Year to
   * Hour, for constitutional resilience, and for the ten-year macro phases. Yearly and shorter timing stay with the main analysis.
   */
  function nayinAssessment(user, today) {
    var p = user.pillars, life = p.year.nayin, pil = { Year: p.year, Month: p.month, Day: p.day, Hour: p.hour };
    var withRel = function (label, area, q) {
      var it = nayinItem(q.nayin), r = nayinRelation(life, q.nayin), R = NAYIN_REL[r];
      it.pillar = label; it.area = area; it.ganzhi = q.cn; it.rel = r; it.relLabel = R.label; it.relText = R.text; it.value = R.v;
      return it;
    };
    var others = [withRel('Month', 'career and parents', p.month), withRel('Day', 'yourself and your partner', p.day), withRel('Hour', 'children and later life', p.hour)];
    var total = others.reduce(function (t, x) { return t + x.value; }, 0);
    var verdict = total >= 2 ? 'Well supported' : total <= -2 ? 'Under pressure' : 'Mixed';
    var counts = [0, 0, 0, 0, 0];
    [p.year, p.month, p.day, p.hour].forEach(function (q) { counts[nayinElem(q.nayin)]++; });
    var missing = counts.map(function (n, i) { return n ? -1 : i; }).filter(function (i) { return i >= 0; }).map(function (i) { return C.ELEM_EN[i]; });

    // Structural harmony: each life stage against the one before it, Year down to Hour.
    var links = [], flow = 0;
    for (var i = 0; i < 3; i++) {
      var A0 = nayinItem(pil[NAYIN_STAGES[i][0]].nayin), B0 = nayinItem(pil[NAYIN_STAGES[i + 1][0]].nayin);
      var k = A0.elem === B0.elem ? 'same' : C.produces(A0.elem, B0.elem) ? 'feeds' : C.produces(B0.elem, A0.elem) ? 'returns' : C.controls(A0.elem, B0.elem) ? 'bends' : 'breaks';
      flow += NAYIN_LINK[k][0];
      links.push({ from: NAYIN_STAGES[i][0], to: NAYIN_STAGES[i + 1][0], fromStage: NAYIN_STAGES[i][1], toStage: NAYIN_STAGES[i + 1][1], fromCn: A0.cn, toCn: B0.cn, kind: k, label: NAYIN_LINK[k][1], text: NAYIN_LINK[k][2], value: NAYIN_LINK[k][0] });
    }
    var harmony = flow >= 3 ? 'Smooth' : flow >= 1 ? 'Mostly smooth' : flow > -1 ? 'Uneven' : 'Marked by turning points';

    // Constitutional resilience: how much the structure backs the life sound, and how many elements it can call on.
    var distinct = counts.filter(function (n) { return n; }).length;
    var backing = others.filter(function (x) { return x.value >= 1; }).length, pressing = others.filter(function (x) { return x.rel === 'pressure'; }).length;
    var rs = backing - pressing * 1.5 + (distinct >= 4 ? 1 : distinct >= 3 ? 0.5 : 0) + (flow >= 1 ? 0.5 : flow <= -1 ? -0.5 : 0);
    var resilience = rs >= 2 ? 'Robust' : rs >= 0.75 ? 'Steady' : 'Delicate';
    var resText = { Robust: 'Your structure backs itself up. You tend to recover from setbacks on your own reserves.',
      Steady: 'You have reasonable reserves. You recover well, provided you do not run them down for long.',
      Delicate: 'Your structure has less in reserve, so setbacks can take longer to recover from. Regular rest and a dependable support network matter more for you.' }[resilience];

    // Macro phases: every ten-year luck pillar against the life sound.
    var t = today || (function () { var d = new Date(); return { y: d.getFullYear(), m: d.getMonth() + 1, d: d.getDate() }; })();
    var phases = [];
    try {
      phases = global.QPFib.bazi(user, { today: t }).luck.map(function (l) {
        var it = withRel('Age ' + Math.floor(l.from) + ' to ' + Math.floor(l.to), 'this decade', l.pillar);
        it.current = !!l.current; it.from = l.from; it.to = l.to;
        return it;
      });
    } catch (err) { phases = []; }
    var ranked = phases.slice().sort(function (x, y) { return y.value - x.value; });
    var current = phases.filter(function (x) { return x.current; })[0] || null;

    var main = nayinItem(life), feed = (main.elem + 4) % 5, self = nayinItem(p.day.nayin), dialogue = nayinDialogue(main, self);
    var summary = 'Your life sound is ' + main.en + ' (' + life + '), a ' + main.elemEn + ' Nayin. ' + main.plain + ' Across your other pillars it is ' +
      (verdict === 'Mixed' ? 'given mixed support' : verdict.toLowerCase()) + ', your life stages are ' + harmony.toLowerCase() + ', and your resilience is ' + resilience.toLowerCase() + '.';
    var selfText = 'Your self sound is ' + self.en + ' (' + self.cn + '), a ' + self.elemEn + ' Nayin. ' + self.plain;
    return { life: main, day: nayinItem(p.day.nayin), others: others, verdict: verdict, score: Math.round(total * 10) / 10, counts: counts, missing: missing,
      links: links, harmony: harmony, resilience: resilience, resilienceText: resText, phases: phases, current: current, bestPhase: ranked[0] || null, hardestPhase: ranked[ranked.length - 1] || null,
      summary: summary, support: C.ELEM_EN[feed], self: self, selfText: selfText, dialogue: dialogue,
      advice: 'To feed your life sound, bring in ' + C.ELEM_EN[feed] + ', the element that produces ' + main.elemEn + '. ' + main.care };
  }
  /** The Year Nayin is where you came from and the container; the Day Nayin is who you are inside it. */
  function nayinDialogue(year, day) {
    if (year.elem === day.elem) return { kind: 'same', label: 'Aligned', value: 1, text: 'Your background and your identity share an element, so you tend to feel at home in where you came from.' };
    if (C.produces(year.elem, day.elem)) return { kind: 'feeds', label: 'Supported by your roots', value: 2, text: 'Your background feeds who you are, which points to peace and alignment between the two.' };
    if (C.produces(day.elem, year.elem)) return { kind: 'gives', label: 'Giving back to your roots', value: 1, text: 'You support where you came from. The two are in harmony, though you may feel responsible for family or legacy.' };
    return { kind: 'friction', label: 'Against the grain', value: -2, text: C.controls(year.elem, day.elem) ?
      'Your background presses on your identity, which can feel like lifelong inner friction or having to prove yourself.' :
      'Your identity pushes against your background, so you are likely to carve your own path rather than follow the one laid out.' };
  }
  /** Traditional matching between two people: Year Nayin for foundations, Day Nayin for the intimate bond. Never part of the compatibility score. */
  function nayinMatch(a, b) {
    var pair = function (label, area, x, y) {
      var X = nayinItem(x), Y = nayinItem(y), same = X.elem === Y.elem, gen = C.produces(X.elem, Y.elem) || C.produces(Y.elem, X.elem);
      var tone = same ? 'Same element' : gen ? 'Harmonious' : 'Friction';
      return { label: label, area: area, a: X, b: Y, tone: tone, value: same ? 1 : gen ? 2 : -1,
        text: same ? 'You share a frequency, which feels familiar, but you may also compete.' : gen ? 'One naturally feeds the other, so this level of your bond tends to flow.' : 'One controls the other, so this level of your bond needs more patience.' };
    };
    return [pair('Year Nayin', 'your foundations and backgrounds', a.pillars.year.nayin, b.pillars.year.nayin), pair('Day Nayin', 'your inner life and intimate bond', a.pillars.day.nayin, b.pillars.day.nayin)];
  }
  function nayinText(user) {
    var n = nayinAssessment(user), line = function (x) { return x.pillar + ' ' + x.ganzhi + ' ' + x.cn + ' (' + x.en + ', ' + x.elemEn + '): ' + x.relLabel; };
    return 'Nayin (納音) macro-diagnostic. Life sound, the Year Nayin, for background, life structure and long phases: ' + n.life.cn + ' (' + n.life.en + ', ' + n.life.elemEn + '). Self sound, the Day Nayin, for temperament and inner constitution: ' + n.self.cn + ' (' + n.self.en + ', ' + n.self.elemEn + '). Between them: ' + n.dialogue.label + '. Against the life sound: ' + n.others.map(line).join('; ') +
      '. Structural harmony from Year to Hour: ' + n.harmony + ' (' + n.links.map(function (l) { return l.fromCn + ' to ' + l.toCn + ' ' + l.label; }).join('; ') + '). Constitutional resilience: ' + n.resilience +
      '. Macro phases: ' + n.phases.map(function (x) { return x.pillar + ' ' + x.cn + ' ' + x.relLabel + (x.current ? ' (now)' : ''); }).join('; ') + '.';
  }

  function annualForecast(user, year) {
    var A = global.QPAstro, F = global.QPFib, p = user.pillars, D = user.deep || analyse(p, user.gender);
    var dm = p.day.stem, natal = [p.year, p.month, p.day, p.hour], labels = ['Year', 'Month', 'Day', 'Hour'];
    var terms = A.termsForYear(year), lichun = terms[0].jd, nextLichun = A.termsForYear(year + 1)[0].jd;
    var mid = dateJD(lichun + 150), yp = C.fourPillars(mid.y, mid.m, mid.d, 12, 0).year;
    var fav = D.favourable, unf = D.unfavourable;

    // Ten gods of the year: the stem, and every hidden stem in the branch (main qi first).
    var stemGod = C.tenGod(dm, yp.stem);
    var hidden = C.HIDDEN[yp.branch].map(function (h) { return { stem: C.STEMS[h], god: C.tenGod(dm, h) }; });

    // The luck pillar that governs the middle of the year.
    var bf = F.bazi(user), midIso = mid.y + '-' + (mid.m < 10 ? '0' : '') + mid.m + '-' + (mid.d < 10 ? '0' : '') + mid.d;
    var luck = bf.luck.filter(function (x) { return x.start <= midIso && midIso < x.end; })[0] || null;

    // Score: 0.618 x year pillar + 0.382 x luck pillar, as in the Fibonacci timeline.
    var ys = F.scorePillar(yp, user), ls = luck ? F.scorePillar(luck.pillar, user) : { score: 0, notes: [] };
    var score = round1(0.618 * ys.score + 0.382 * ls.score);

    // Tai Sui and the Four Harms against the natal pillars.
    var harms = fourHarms(p, yp.branch);
    var tsKinds = harms.filter(function (h) { return h.pillar === 'Year'; }).map(function (h) { return h.kind; });
    var taiSui = yp.branch === p.year.branch ? { cn: '值太歲', en: 'Your own Tai Sui year', note: 'The year of your own sign: keep commitments modest and expect more scrutiny than usual.' }
      : tsKinds.indexOf('clash') >= 0 ? { cn: '沖太歲', en: 'Clashing Tai Sui', note: 'The year clashes your sign: movement, change and upheaval; plan moves rather than resist them.' }
      : tsKinds.indexOf('punishment') >= 0 ? { cn: '刑太歲', en: 'Punishing Tai Sui', note: 'Friction that drags on — disputes, paperwork and self-made trouble.' }
      : tsKinds.indexOf('destruction') >= 0 ? { cn: '破太歲', en: 'Breaking Tai Sui', note: 'Agreements and plans that crack from inside; check commitments twice.' }
      : tsKinds.indexOf('harm') >= 0 ? { cn: '害太歲', en: 'Harming Tai Sui', note: 'Quiet undermining — watch for people working against you out of sight.' }
      : SIX_UNION[yp.branch] === p.year.branch ? { cn: '合太歲', en: 'Combining with Tai Sui', note: 'The year combines with your sign: support and goodwill come more easily.' }
      : null;

    // Combinations: six unions, frames completed by the year branch, and the year stem with the Day Master.
    var unions = [];
    natal.forEach(function (q, i) {
      if (SIX_UNION[yp.branch] === q.branch) unions.push(C.BRANCHES[yp.branch] + C.BRANCHES[q.branch] + ' 合 with the ' + labels[i] + ' pillar');
    });
    THREE_UNION.concat(THREE_MEET).forEach(function (g) {
      if (g.set.indexOf(yp.branch) < 0) return;
      var have = g.set.filter(function (x) { return x !== yp.branch && natal.some(function (q) { return q.branch === x; }); });
      if (have.length === 2) unions.push(g.cn + ' completed by the year (' + C.ELEM_EN[g.elem] + ' ' + (fav.indexOf(g.elem) >= 0 ? 'favourable' : unf.indexOf(g.elem) >= 0 ? 'unfavourable' : 'neutral') + ')');
    });
    if (STEM_UNION[yp.stem] === dm) unions.push(C.STEMS[yp.stem] + C.STEMS[dm] + ' — the year stem combines with your Day Master');

    // Stars switched on by the year branch.
    var stars = branchStars(p, yp.branch);

    // Domains: simple, explicit rules so the AI and the person can see why.
    var g = stemGod.i, gb = hidden[0].god.i;
    var has = function (set) { return set.indexOf(g) >= 0 || set.indexOf(gb) >= 0; };
    var elemOf = function (godSet) { return C.STEM_ELEM[[yp.stem].concat(C.HIDDEN[yp.branch]).filter(function (s) {
      return godSet.indexOf(C.tenGod(dm, s).i) >= 0; })[0]]; };
    var onPillar = function (lab) { return harms.filter(function (h) { return h.pillar === lab && !h.softened; }); };
    function dom(key, label) { return { key: key, label: label, score: 0, why: [] }; }
    var career = dom('career', 'Career'), wealth = dom('wealth', 'Wealth'), love = dom('relationships', 'Relationships'),
        health = dom('health', 'Health'), study = dom('study', 'Study and growth');
    function add(d, v, why) { d.score += v; d.why.push(why); }

    if (has([6, 7])) { var oe = elemOf([6, 7]); add(career, fav.indexOf(oe) >= 0 ? 1.5 : unf.indexOf(oe) >= 0 ? -0.5 : 0.5,
      'Officer/Killing (官殺) arrives — authority, promotion or pressure from above' + (fav.indexOf(oe) >= 0 ? ', and it is favourable' : unf.indexOf(oe) >= 0 ? ', but it is unfavourable' : '')); }
    if (has([3])) add(career, -0.5, 'Hurting Officer (傷官) — sharp ideas, friction with superiors');
    if (has([2])) add(career, 0.5, 'Eating God (食神) — output and creative work are rewarded');
    onPillar('Month').forEach(function (h) { add(career, h.kind === 'clash' ? -1 : -0.5, h.cn + ' on the Month pillar — change or strain in work'); });
    if (stars.some(function (s) { return s.en === 'Noble People'; })) add(career, 1, 'Noble People help this year');

    if (has([4, 5])) { var we = elemOf([4, 5]); add(wealth, fav.indexOf(we) >= 0 ? 1.5 : D.strong ? 1 : -0.5,
      'Wealth star (財) arrives' + (fav.indexOf(we) >= 0 ? ' and is favourable' : D.strong ? ' and a strong Day Master can hold it' : ' but a weak Day Master struggles to hold it')); }
    if (has([1])) add(wealth, -1, 'Rob Wealth (劫財) — money goes out through others; avoid guarantees and loans');
    if (has([2, 3]) && D.strong) add(wealth, 0.5, 'output feeds wealth');

    var spouseGods = user.gender === 'M' ? [4, 5] : [6, 7];
    if (has(spouseGods)) add(love, 1, 'the spouse star (' + (user.gender === 'M' ? '財' : '官') + ') appears');
    if (stars.some(function (s) { return s.en === 'Peach Blossom'; })) add(love, 1, 'Peach Blossom is active');
    if (SIX_UNION[yp.branch] === p.day.branch) add(love, 1.5, 'the year combines with your spouse palace');
    onPillar('Day').forEach(function (h) { add(love, h.kind === 'clash' ? -1.5 : -1, h.cn + ' on the spouse palace'); add(health, -0.5, h.cn + ' on the Day pillar'); });

    [yp.stem].forEach(function (s) { var e = C.STEM_ELEM[s]; if (unf.indexOf(e) >= 0) add(health, -1, C.ELEM_EN[e] + ' (unfavourable) in the year stem'); if (fav.indexOf(e) >= 0) add(health, 0.5, C.ELEM_EN[e] + ' (favourable) in the year stem'); });
    var be = C.BRANCH_ELEM[yp.branch]; if (unf.indexOf(be) >= 0) add(health, -1, C.ELEM_EN[be] + ' (unfavourable) in the year branch');
    var stressed = [yp.stem].map(function (s) { return C.STEM_ELEM[s]; }).concat([be]).filter(function (e) { return unf.indexOf(e) >= 0; })[0];
    var watchElem = stressed !== undefined ? stressed : D.dayMasterElem;

    if (has([8, 9])) { var re = elemOf([8, 9]); add(study, fav.indexOf(re) >= 0 ? 1.5 : 0.5, 'Resource (印) arrives — learning, mentors and qualifications'); }
    if (stars.some(function (s) { return s.en === 'Intelligence Star'; })) add(study, 1.5, 'the Intelligence Star is active');

    var domains = [career, wealth, love, health, study].map(function (d) {
      d.score = round1(Math.max(-3, Math.min(3, d.score)));
      if (!d.why.length) d.why.push('no strong signal this year');
      return d;
    });

    // The twelve solar months of the year, each from the 節 that opens it.
    var months = [];
    for (var k = 0; k < 12; k++) {
      var t0 = terms[k * 2], t1 = k < 11 ? terms[k * 2 + 2] : { jd: nextLichun };
      var md = dateJD(t0.jd + 0.6), mp = C.fourPillars(md.y, md.m, md.d, 12, 0).month;
      var ms = F.scorePillar(mp, user), mh = fourHarms(p, mp.branch).filter(function (h) { return !h.softened; });
      months.push({ k: k, pillar: mp.cn, start: isoJD(t0.jd + 0.6), end: isoJD(t1.jd - 0.4), term: t0.name,
        god: C.tenGod(dm, mp.stem), score: round1(0.618 * ms.score + 0.382 * ys.score),
        notes: ms.notes.concat(mh.map(function (h) { return h.cn + ' on the ' + h.pillar + ' pillar'; })) });
    }
    var ranked = months.slice().sort(function (a, b) { return b.score - a.score; });

    // The same twelve solar months on the Qimen month plates: where the person's Day Stem sits each
    // month. Both series start at 立春, so they pair month for month (checked by the month pillar).
    var qimenYear = null;
    try {
      var qa = global.QPQimen.qimenAnnual(user, year);
      months.forEach(function (m, k) {
        var q = qa.months[k];
        if (!q || q.pillar !== m.pillar) return;
        m.qimen = { seat: q.seat, dir: q.dir, gate: q.gate, star: q.star, deity: q.deity, score: q.score, why: q.why };
        var b = m.score, s = q.score;
        m.agree = b >= 1 && s >= 1 ? 'both favour' : b <= -1 && s <= -1 ? 'both caution'
          : (b >= 1 && s <= -1) || (b <= -1 && s >= 1) ? 'they disagree' : 'mixed';
      });
      qimenYear = { seat: qa.seat.num, dir: qa.seat.dir, gate: qa.seat.gate, star: qa.seat.star, deity: qa.seat.deity,
        seatScore: qa.seat.score, score: qa.score, verdict: qa.verdict,
        bestDirs: qa.bestDirs.map(function (d) { return d.dir; }), worstDirs: qa.worstDirs.map(function (d) { return d.dir; }) };
    } catch (e) { qimenYear = null; }

    return {
      qimenYear: qimenYear,
      year: year, pillar: yp, pillarCn: yp.cn, nayin: C.NAYIN ? C.NAYIN[C.sbIndex ? C.sbIndex(yp.stem, yp.branch) : 0] : '',
      zodiac: C.ZODIAC ? C.ZODIAC[yp.branch] : '', lichun: isoJD(lichun), ends: isoJD(nextLichun - 1),
      stemGod: stemGod, hidden: hidden, luck: luck, score: score, yearScore: ys.score, luckScore: ls.score,
      verdict: verdictOf(score), notes: ys.notes, taiSui: taiSui, harms: harms, unions: unions, stars: stars,
      domains: domains, healthWatch: { elem: C.ELEM_EN[watchElem], organs: ORGANS[watchElem] },
      months: months, best: ranked.slice(0, 3), worst: ranked.slice(-2).reverse()
    };
  }

  /* ================= relations present in the chart ================= */

  function findRelations(p) {
    var pil = [p.year, p.month, p.day, p.hour];
    var labels = ['Year','Month','Day','Hour'];
    var br = pil.map(function (q) { return q.branch; });
    var out = { clashes: [], harms: [], destructions: [], unions: [], punishments: [], frames: [],
                stemUnions: [], stemClashes: [] };

    for (var i = 0; i < 4; i++) {
      for (var j = i + 1; j < 4; j++) {
        var a = br[i], b = br[j];
        if (SIX_CLASH[a] === b) {
          out.clashes.push({ pair: labels[i] + '–' + labels[j],
            cn: C.BRANCHES[a] + C.BRANCHES[b] + ' 沖', en: 'Clash',
            note: clashNote(labels[i], labels[j]) });
        }
        if (SIX_HARM[a] === b) {
          out.harms.push({ pair: labels[i] + '–' + labels[j],
            cn: C.BRANCHES[a] + C.BRANCHES[b] + ' 害', en: 'Harm',
            note: 'A quieter friction than a clash — resentment, small betrayals, wear rather than rupture.' });
        }
        if (SIX_DESTRUCTION[a] === b) {
          out.destructions.push({ pair: labels[i] + '–' + labels[j],
            cn: C.BRANCHES[a] + C.BRANCHES[b] + ' 破', en: 'Destruction',
            note: 'Fracture from the inside between ' + PILLAR_DOMAIN[labels[i]] + ' and ' + PILLAR_DOMAIN[labels[j]] +
              ' — agreements that do not hold and structures that crack under load.' +
              (SIX_UNION[a] === b ? ' The same pair is also a Six Union: the bond holds on the surface while it weakens underneath.' : '') });
        }
        if (SIX_UNION[a] === b) {
          var ke = [Math.min(a, b), Math.max(a, b)].join('-');
          var el = UNION_ELEM[ke];
          out.unions.push({ pair: labels[i] + '–' + labels[j],
            cn: C.BRANCHES[a] + C.BRANCHES[b] + ' 合', en: 'Six Union',
            elem: el, elemCn: el !== undefined ? C.ELEM[el] : '',
            note: 'These two pillars bind. Matters of both are entangled — helpful when the bound element is favourable, sticky when it is not.' });
        }
        if (a === b && SELF_PUNISH.indexOf(a) >= 0) {
          out.punishments.push({ pair: labels[i] + '–' + labels[j],
            cn: C.BRANCHES[a] + C.BRANCHES[b] + ' 自刑', en: 'Self-punishment',
            note: 'Self-inflicted difficulty: repeating a pattern that is known to be costly.' });
        }
        var sa = pil[i].stem, sb = pil[j].stem;
        if (STEM_UNION[sa] === sb) {
          var sk = [Math.min(sa, sb), Math.max(sa, sb)].join('-');
          out.stemUnions.push({ pair: labels[i] + '–' + labels[j],
            cn: C.STEMS[sa] + C.STEMS[sb] + ' 合', en: 'Stem union',
            elem: STEM_UNION_ELEM[sk], elemCn: C.ELEM[STEM_UNION_ELEM[sk]],
            note: 'The two stems are drawn to each other; each is less freely available for its own work.' });
        }
        if (STEM_CLASH[sa] === sb) {
          out.stemClashes.push({ pair: labels[i] + '–' + labels[j],
            cn: C.STEMS[sa] + C.STEMS[sb] + ' 沖', en: 'Stem clash',
            note: 'Open opposition at the visible level of the chart — argument rather than undercurrent.' });
        }
      }
    }

    PUNISH_GROUPS.forEach(function (g) {
      var hit = g.set.filter(function (x) { return br.indexOf(x) >= 0; });
      if (hit.length >= (g.set.length === 2 ? 2 : 2)) {
        out.punishments.push({
          pair: hit.map(function (x) { return labels[br.indexOf(x)]; }).join('–'),
          cn: g.cn, en: g.en, full: hit.length === g.set.length,
          note: g.note + (hit.length === g.set.length
            ? ' All three branches are present, so this reads strongly.'
            : ' Two of three are present — partial, and activated when the third appears in a luck pillar or year.') });
      }
    });

    THREE_UNION.concat(THREE_MEET).forEach(function (g) {
      var hit = g.set.filter(function (x) { return br.indexOf(x) >= 0; });
      if (hit.length >= 2) {
        out.frames.push({ cn: g.cn, en: g.en, elem: g.elem, elemCn: C.ELEM[g.elem],
          complete: hit.length === 3,
          at: hit.map(function (x) { return labels[br.indexOf(x)]; }),
          note: hit.length === 3
            ? 'Complete. The chart leans heavily toward ' + C.ELEM_EN[g.elem] + '; treat that element as dominant.'
            : 'Half frame. It pulls toward ' + C.ELEM_EN[g.elem] + ' and completes when the third branch arrives.' });
      }
    });
    return out;
  }

  function clashNote(a, b) {
    var k = a + '–' + b;
    var m = {
      'Year–Month': 'Early environment and upbringing were unsettled; a break from family or origin.',
      'Year–Day':   'Tension between origin and self; distance from family, literal or emotional.',
      'Year–Hour':  'Difference in outlook between the older and younger generation.',
      'Month–Day':  'Career and home pull against each other; the parents\u2019 palace clashes the spouse palace.',
      'Month–Hour': 'Work and children, or work and later life, compete for the same energy.',
      'Day–Hour':   'Strain in the marriage or with children; the domestic sphere does not settle easily.'
    };
    return m[k] || 'Two pillars oppose each other; the matters they govern do not sit quietly together.';
  }

  /* ================= strength, 滴天髓 style ================= */

  /**
   * 得令 (season), 得地 (root), 得勢 (allies) assessed separately, as the classic does,
   * rather than collapsed into one count. A chart can be weak by season and strong by
   * root, and the reading differs.
   */
  function assessStrength(p) {
    var dm = p.day.stem, de = C.STEM_ELEM[dm];
    var mb = p.month.branch;

    var season = stageOf(dm, mb);
    var commanding = season.power >= 0.65;

    // Root: does the day master appear in the hidden stems of any branch?
    var roots = [];
    [p.year, p.month, p.day, p.hour].forEach(function (q, i) {
      var lab = ['Year','Month','Day','Hour'][i];
      C.HIDDEN[q.branch].forEach(function (h, hi) {
        if (C.STEM_ELEM[h] === de) {
          roots.push({ at: lab, branch: C.BRANCHES[q.branch], stem: C.STEMS[h],
                       main: hi === 0, weight: hi === 0 ? 1.0 : 0.4 });
        }
      });
    });
    var rooted = roots.reduce(function (a, r) { return a + r.weight; }, 0);

    // Allies: visible stems of the same or producing element.
    var res = mod(de - 1, 5);
    var allies = 0, allyList = [];
    [p.year, p.month, p.hour].forEach(function (q, i) {
      var e = C.STEM_ELEM[q.stem];
      if (e === de || e === res) {
        allies += 1;
        allyList.push(['Year','Month','Hour'][i] + ' ' + C.STEMS[q.stem]);
      }
    });

    var score = season.power * 3 + rooted * 1.6 + allies * 0.8;
    var strong = score >= 3.0;
    var extreme = score >= 6.2 ? 'very strong' : score <= 1.2 ? 'very weak' : null;

    return {
      season: season, commanding: commanding,
      roots: roots, rooted: Math.round(rooted * 10) / 10,
      allies: allies, allyList: allyList,
      score: Math.round(score * 10) / 10, strong: strong, extreme: extreme,
      verdict: (commanding ? '得令' : '失令') + ' · ' + (rooted > 0 ? '得地' : '無根') +
               ' · ' + (allies > 0 ? '得勢' : '無助')
    };
  }

  /* ================= 從格 — following structures ================= */

  function checkFollowing(p, strength, counts) {
    if (strength.rooted > 0.4 || strength.commanding) return null;
    var de = C.STEM_ELEM[p.day.stem];
    var total = counts.reduce(function (a, b) { return a + b; }, 0) || 1;
    var res = mod(de - 1, 5), out = mod(de + 1, 5),
        wealth = mod(de + 2, 5), officer = mod(de + 3, 5);
    var selfShare = (counts[de] + counts[res]) / total;
    if (selfShare > 0.22) return null;
    var dom = [
      { e: out, cn: '從兒格', en: 'Following the Output', share: counts[out] / total,
        note: 'The chart abandons self-assertion and flows into what it produces — creativity, craft, teaching, children.' },
      { e: wealth, cn: '從財格', en: 'Following Wealth', share: counts[wealth] / total,
        note: 'The chart yields to the wealth element. Money and material matters set the direction of the life.' },
      { e: officer, cn: '從殺格', en: 'Following the Officer', share: counts[officer] / total,
        note: 'The chart yields to authority. Advancement comes through structure, service and accepting external order.' }
    ].sort(function (a, b) { return b.share - a.share; })[0];
    if (dom.share < 0.38) return null;
    return { cn: dom.cn, en: dom.en, elem: dom.e, elemCn: C.ELEM[dom.e],
             elemEn: C.ELEM_EN[dom.e], share: Math.round(dom.share * 100), note: dom.note,
             caution: 'A following structure inverts the usual advice: the element that would ' +
               'normally be a threat becomes the one to support. Treat this reading as provisional ' +
               'until checked against lived experience.' };
  }

  /* ================= 病藥 and 通關 ================= */

  function diagnose(counts, de, strength) {
    var total = counts.reduce(function (a, b) { return a + b; }, 0) || 1;
    var share = counts.map(function (v) { return v / total; });
    var out = { disease: null, cure: null, bridge: null };

    var maxI = 0, minI = 0;
    share.forEach(function (v, i) {
      if (v > share[maxI]) maxI = i;
      if (v < share[minI]) minI = i;
    });

    if (share[maxI] > 0.39) {
      var drain = mod(maxI + 1, 5), control = mod(maxI + 3, 5);
      // 母慈滅子: an over-abundant resource smothers rather than nourishes.
      var smother = (maxI === mod(de - 1, 5)) && share[maxI] > 0.45;
      out.disease = {
        elem: maxI, elemCn: C.ELEM[maxI], elemEn: C.ELEM_EN[maxI],
        share: Math.round(share[maxI] * 100),
        cn: smother ? '母慈滅子' : '偏枯',
        en: smother ? 'The over-kind mother smothers the child' : 'Excess of one element',
        note: smother
          ? 'Support has become suffocation. Too much of what feeds you leaves nothing to be done with it — ' +
            'the remedy is an outlet, not more help.'
          : C.ELEM_EN[maxI] + ' dominates the chart. What is over-supplied stops being useful and starts being a burden.'
      };
      out.cure = {
        primary: smother ? mod(de + 1, 5) : drain,
        secondary: control,
        primaryCn: C.ELEM[smother ? mod(de + 1, 5) : drain],
        secondaryCn: C.ELEM[control],
        note: smother
          ? 'Give it somewhere to go: the element the day master produces is the release.'
          : 'Two remedies: drain the excess into what it produces, or control it directly. Draining is gentler and usually holds better.'
      };
    }

    // 通關: two strong elements in a controlling relationship, with the mediator absent.
    for (var a = 0; a < 5; a++) {
      var b = mod(a + 2, 5);
      if (share[a] > 0.26 && share[b] > 0.26) {
        var mid = mod(a + 1, 5);
        if (share[mid] < 0.12) {
          out.bridge = {
            from: a, to: b, via: mid,
            fromCn: C.ELEM[a], toCn: C.ELEM[b], viaCn: C.ELEM[mid],
            fromEn: C.ELEM_EN[a], toEn: C.ELEM_EN[b], viaEn: C.ELEM_EN[mid],
            note: C.ELEM_EN[a] + ' and ' + C.ELEM_EN[b] + ' are both strong and locked against ' +
              'each other, with almost no ' + C.ELEM_EN[mid] + ' between them. ' + C.ELEM_EN[mid] +
              ' is the bridge (通關): it converts the conflict into a chain instead of a standoff, ' +
              'and is worth more here than any amount of extra support.'
          };
          break;
        }
      }
    }
    void strength;
    return out;
  }

  /* ================= domain analysis ================= */

  var DOMAIN_DEF = [
    { key:'career', label:'Career and standing', cn:'事業',
      gods:['officer','output'], palace:'Month' },
    { key:'wealth', label:'Wealth and money', cn:'財帛',
      gods:['wealth','output'], palace:'Month' },
    { key:'relationships', label:'Relationships and marriage', cn:'婚姻',
      gods:['spouse'], palace:'Day' },
    { key:'health', label:'Health and vitality', cn:'健康',
      gods:['self'], palace:'Day' },
    { key:'education', label:'Education and learning', cn:'學業',
      gods:['resource','output'], palace:'Year' },
    { key:'family', label:'Family and origin', cn:'家庭',
      gods:['resource','peer'], palace:'Year' },
    { key:'children', label:'Children and legacy', cn:'子女',
      gods:['output'], palace:'Hour' }
  ];

  function analyseDomains(p, counts, strength, gender, stars, rel) {
    var de = C.STEM_ELEM[p.day.stem];
    var total = counts.reduce(function (a, b) { return a + b; }, 0) || 1;
    var idx = {
      peer: de, resource: mod(de - 1, 5), output: mod(de + 1, 5),
      wealth: mod(de + 2, 5), officer: mod(de + 3, 5)
    };
    var share = {};
    Object.keys(idx).forEach(function (k) { share[k] = counts[idx[k]] / total; });
    var strong = strength.strong;

    function level(v) { return v > 0.30 ? 'abundant' : v > 0.16 ? 'present' : v > 0.06 ? 'thin' : 'absent'; }
    function starsFor(keys) {
      return stars.filter(function (s) { return keys.indexOf(s.key) >= 0; });
    }
    var clashOn = {};
    rel.clashes.concat(rel.punishments).forEach(function (c) {
      (c.pair || '').split('–').forEach(function (x) { clashOn[x] = true; });
    });

    return DOMAIN_DEF.map(function (d) {
      var text = [], score = 50, relevant = [];

      if (d.key === 'career') {
        var o = share.officer, u = share.output;
        relevant = starsFor(['nobleman','general','prosperity','monthVirtue','canopy']);
        text.push('Career is read from the Officer element (' + C.ELEM_EN[idx.officer] +
          ', ' + level(o) + ') and the Output element (' + C.ELEM_EN[idx.output] + ', ' + level(u) + ').');
        if (o > 0.22 && strong) { score += 18;
          text.push('Structure and authority are well represented and you have the strength to carry them — this suits formal organisations, professional standing and roles with defined responsibility.'); }
        else if (o > 0.22 && !strong) { score -= 12;
          text.push('Authority outweighs the day master. Responsibility tends to arrive before capacity is ready; growth comes from building support before accepting more of it.'); }
        else if (u > 0.22) { score += 12;
          text.push('Output dominates over Officer. This is the self-directed pattern — craft, creation, teaching, independent practice — rather than the institutional one.'); }
        else { text.push('Neither Officer nor Output is prominent. Direction is not fixed by the chart, so it will be set by circumstance and choice; that is freedom as much as drift.'); }
        if (clashOn.Month) { score -= 8; text.push('The Month pillar is disturbed, which in this reading points to instability in occupation or workplace rather than in ability.'); }
      }

      else if (d.key === 'wealth') {
        var w = share.wealth;
        relevant = starsFor(['goldenCart','prosperity','robbery','loss','peach']);
        text.push('Wealth is read from ' + C.ELEM_EN[idx.wealth] + ' (' + level(w) +
          ') and from the Output that generates it (' + C.ELEM_EN[idx.output] + ', ' + level(share.output) + ').');
        if (w > 0.20 && strong) { score += 20;
          text.push('A strong day master with visible wealth can hold it. Earning and keeping are both supported.'); }
        else if (w > 0.28 && !strong) { score -= 15;
          text.push('Wealth is abundant but the day master is not strong enough to command it. The classical caution is 財多身弱 — money passes through rather than accumulating, and overextension is the risk to watch.'); }
        else if (w < 0.10) { score -= 6;
          text.push('The wealth element is thin. Income tends to follow effort directly rather than compounding; systems and salaried structure suit better than speculation.'); }
        if (share.output > 0.20 && w > 0.12) { score += 10;
          text.push('Output feeds Wealth here (食神生財), the most workable earning pattern in the classics: make something, then let it pay.'); }
        if (share.peer > 0.34) { score -= 10;
          text.push('Peers are heavy, which competes for the same wealth — partnership terms and shared money need to be explicit.'); }
      }

      else if (d.key === 'relationships') {
        var spouseElem = gender === 'M' ? idx.wealth : idx.officer;
        var spouseName = gender === 'M' ? 'Wealth' : 'Officer';
        var sShare = gender === 'M' ? share.wealth : share.officer;
        relevant = starsFor(['peach','goldenCart','lonely','widow','nobleman']);
        text.push('The spouse palace is the Day branch (' + C.BRANCHES[p.day.branch] +
          '), and the spouse star for a ' + (gender === 'M' ? 'man' : 'woman') + ' is the ' +
          spouseName + ' element, ' + C.ELEM_EN[spouseElem] + ' (' + level(sShare) + ').');
        if (sShare > 0.16 && sShare < 0.34) { score += 15;
          text.push('The spouse star is present in workable measure — relationships have material to work with without dominating the chart.'); }
        else if (sShare >= 0.34) { score -= 8;
          text.push('The spouse star is over-abundant. Relationships take up a disproportionate share of attention, and choosing carefully matters more than usual.'); }
        else { score -= 8;
          text.push('The spouse star is thin. Partnership is built deliberately rather than falling into place; this is not an absence of prospects, it is an absence of automatic ones.'); }
        if (clashOn.Day) { score -= 14;
          text.push('The Day pillar is clashed or punished. The classics read this as friction in the marriage palace — the remedy in practice is deliberate communication, not fatalism.'); }
        rel.unions.forEach(function (u) {
          if (u.pair.indexOf('Day') >= 0) { score += 8;
            text.push('A Six Union touches the Day pillar (' + u.cn + '), which softens the palace and favours binding commitments.'); }
        });
      }

      else if (d.key === 'health') {
        relevant = starsFor(['blade','heavenVirtue','monthVirtue']);
        var weakest = 0;
        for (var i = 1; i < 5; i++) if (counts[i] < counts[weakest]) weakest = i;
        var ORGAN = { 0:'liver and gallbladder, tendons, eyes',
                      1:'heart and small intestine, circulation',
                      2:'spleen and stomach, digestion',
                      3:'lungs and large intestine, skin',
                      4:'kidneys and bladder, bones, ears' };
        text.push('The scarcest element is ' + C.ELEM_EN[weakest] + ', traditionally associated with the ' +
          ORGAN[weakest] + '. In this frame a scarce element marks where the system is least resilient, not a diagnosis.');
        if (strength.extreme) { score -= 12;
          text.push('The day master is ' + strength.extreme + ', and the classics treat either extreme as harder on the constitution than a middling chart. Regularity of sleep, food and exercise does more here than any adjustment of surroundings.'); }
        else { score += 10; text.push('The day master sits near the middle, which is the condition the classics call 中和 — the most forgiving configuration.'); }
        if (clashOn.Day) { score -= 8; text.push('The Day pillar is disturbed, which is read as bearing on the body and on rest.'); }
        text.push('Nothing here is medical advice. Take symptoms to a doctor; use this only as a prompt about habits.');
      }

      else if (d.key === 'education') {
        var r = share.resource;
        relevant = starsFor(['academic','nobleman','canopy']);
        text.push('Learning is read from the Resource element (' + C.ELEM_EN[idx.resource] +
          ', ' + level(r) + ') with Output as the means of expressing it.');
        if (r > 0.20) { score += 18;
          text.push('Resource is well represented — study comes naturally, and formal qualification suits this chart.'); }
        else if (r < 0.10) { score -= 8;
          text.push('Resource is thin. Learning sticks better through doing than through reading; apprenticeship suits better than lecture.'); }
        if (share.output > 0.24 && r > 0.14) { score += 12;
          text.push('Output with Resource behind it (傷官配印) is the classic scholar-craftsman pattern: original work that is nonetheless disciplined.'); }
        if (starsFor(['academic']).length) { score += 10;
          text.push('The Academic Star is present, which the tradition ties directly to examinations and written work.'); }
      }

      else if (d.key === 'family') {
        relevant = starsFor(['nobleman','lonely','widow','heavenVirtue']);
        text.push('Origin and family are read chiefly from the Year pillar (' + p.year.cn +
          ') and the Resource element, ' + C.ELEM_EN[idx.resource] + ' (' + level(share.resource) + ').');
        if (clashOn.Year) { score -= 12;
          text.push('The Year pillar is clashed or punished — distance from the family of origin, whether by geography or by temperament.'); }
        else { score += 8; text.push('The Year pillar is undisturbed, which reads as a settled base to have come from.'); }
        if (share.peer > 0.30) text.push('Peers are strong: siblings, cousins and chosen family carry real weight in this chart.');
      }

      else {
        relevant = starsFor(['canopy','academic','peach']);
        text.push('Children and later life are read from the Hour pillar (' + p.hour.cn +
          ') and the Output element, ' + C.ELEM_EN[idx.output] + ' (' + level(share.output) + ').');
        if (share.output > 0.20) { score += 14;
          text.push('Output is well represented — a productive later life, whether through children, students or work that outlasts you.'); }
        else if (share.output < 0.08) { score -= 6;
          text.push('Output is thin, which the classics read as fewer descendants or a legacy carried through work rather than family.'); }
        if (clashOn.Hour) { score -= 10;
          text.push('The Hour pillar is disturbed, pointing to strain with children or an unsettled later period.'); }
      }

      score = Math.max(5, Math.min(95, score));
      return { key: d.key, label: d.label, cn: d.cn, score: score,
               band: score >= 68 ? 'Supported' : score >= 45 ? 'Workable' : 'Needs care',
               text: text, stars: relevant };
    });
  }

  /* ================= entry point ================= */

  /* ================= 人元司令 — the hidden stem in command of the birth month =================
   * Each month branch hands its thirty days in turn to its hidden stems. The stem ruling on the birth day is the
   * month's true commander: it weighs most in the month's element count and decides the structure when nothing in
   * the month branch shows on a stem. Day spans after the month's solar term (節), as in 子平真詮.
   */
  var COMMAND = {
    0: [[8, 10], [9, 20]],                 // 子 壬10 癸20
    1: [[9, 9], [7, 3], [5, 18]],          // 丑 癸9 辛3 己18
    2: [[4, 7], [2, 7], [0, 16]],          // 寅 戊7 丙7 甲16
    3: [[0, 10], [1, 20]],                 // 卯 甲10 乙20
    4: [[1, 9], [9, 3], [4, 18]],          // 辰 乙9 癸3 戊18
    5: [[4, 5], [6, 9], [2, 16]],          // 巳 戊5 庚9 丙16
    6: [[2, 10], [5, 9], [3, 11]],         // 午 丙10 己9 丁11
    7: [[3, 9], [1, 3], [5, 18]],          // 未 丁9 乙3 己18
    8: [[4, 7], [8, 7], [6, 16]],          // 申 戊7 壬7 庚16
    9: [[6, 10], [7, 20]],                 // 酉 庚10 辛20
    10: [[7, 9], [3, 3], [4, 18]],         // 戌 辛9 丁3 戊18
    11: [[4, 7], [0, 5], [8, 18]]          // 亥 戊7 甲5 壬18
  };
  function monthCommander(p) {
    if (!p || !p.term || p.dayJDN === undefined) return null;
    var A = global.QPAstro, jie = p.term.jd;
    if (p.termIndex % 2 === 1) {             // a 中氣 term: step back to the 節 that opened the month
      jie = p.term.jd - 15.2;
      try {
        var yrs = [p.solarYear - 1, p.solarYear, p.solarYear + 1], best = null;
        yrs.forEach(function (y) { A.termsForYear(y).forEach(function (t) { if (t.index === p.termIndex - 1 && t.jd < p.term.jd && (!best || t.jd > best)) best = t.jd; }); });
        if (best) jie = best;
      } catch (e) { /* keep the estimate */ }
    }
    var day = Math.max(0, Math.floor(p.dayJDN - jie + 0.5)), mb = p.month.branch, spans = COMMAND[mb], acc = 0, pick = spans[spans.length - 1];
    for (var i = 0; i < spans.length; i++) { acc += spans[i][1]; if (day < acc) { pick = spans[i]; break; } }
    var from = 0; for (i = 0; i < spans.length && spans[i] !== pick; i++) from += spans[i][1];
    var main = C.HIDDEN[mb][0];
    return { stem: pick[0], stemCn: C.STEMS[pick[0]], elem: C.STEM_ELEM[pick[0]], day: day + 1, from: from + 1, to: from + pick[1],
      isMain: pick[0] === main, mainCn: C.STEMS[main],
      spans: spans.map(function (x) { return C.STEMS[x[0]] + x[1]; }).join(' ') };
  }

  function analyse(p, gender) {
    var dm = p.day.stem, de = C.STEM_ELEM[dm];

    // Weighted element census: visible stems full weight, hidden stems by position,
    // each branch's contribution scaled by the day master's stage in it.
    var counts = [0,0,0,0,0];
    [p.year, p.month, p.day, p.hour].forEach(function (q, i) {
      var w = i === 1 ? 1.3 : 1.0;              // the month commands the chart
      counts[C.STEM_ELEM[q.stem]] += w;
      C.HIDDEN[q.branch].forEach(function (h, hi) {
        counts[C.STEM_ELEM[h]] += w * (hi === 0 ? 0.9 : hi === 1 ? 0.45 : 0.25);
      });
    });

    var strength = assessStrength(p);
    // 人元司令: the commanding hidden stem takes the main-qi weight in the month; when it is not the main qi, the
    // strength reading shifts with how it treats the Day Master.
    var cmd = monthCommander(p);
    if (cmd) {
      var mh = C.HIDDEN[p.month.branch], baseW = [0.9, 0.45, 0.25], order = [cmd.stem].concat(mh.filter(function (h) { return h !== cmd.stem; }));
      mh.forEach(function (h, hi) { counts[C.STEM_ELEM[h]] -= 1.3 * baseW[hi]; });
      order.forEach(function (h, k) { counts[C.STEM_ELEM[h]] += 1.3 * baseW[k]; });
      cmd.effect = 0;
      if (!cmd.isMain) {
        var ce = cmd.elem, resE = mod(de - 1, 5);
        cmd.effect = ce === de ? 0.6 : ce === resE ? 0.4 : mod(ce + 2, 5) === de ? -0.4 : mod(de + 2, 5) === ce ? -0.2 : -0.1;
        strength.score = Math.round((strength.score + cmd.effect) * 10) / 10;
        strength.strong = strength.score >= 3.0;
        strength.extreme = strength.score >= 6.2 ? 'very strong' : strength.score <= 1.2 ? 'very weak' : null;
      }
      strength.commander = cmd;
    }
    var following = checkFollowing(p, strength, counts);
    var diag = diagnose(counts, de, strength);
    var stars = findStars(p, gender);
    var rel = findRelations(p);

    // 調候 — the climatic regulator for this day master in this month.
    var th = (TIAO_HOU[dm] || {})[p.month.branch] || '';
    var thStems = th.split('').map(function (ch) { return C.STEMS.indexOf(ch); })
                    .filter(function (x) { return x >= 0; });
    var thPresent = thStems.filter(function (s) {
      var visible = [p.year.stem, p.month.stem, p.day.stem, p.hour.stem].indexOf(s) >= 0;
      var hidden = [p.year.branch, p.month.branch, p.day.branch, p.hour.branch]
        .some(function (b) { return C.HIDDEN[b].indexOf(s) >= 0; });
      return visible || hidden;
    });
    var climate = CLIMATE[p.month.branch] || ['', ''];

    // Favourable elements: strength first, then adjusted by the regulator and the cure.
    var res = mod(de - 1, 5), out = mod(de + 1, 5),
        wealth = mod(de + 2, 5), officer = mod(de + 3, 5);
    var fav, unfav;
    if (following) {
      // A following chart (從格) goes with the dominant element: favour it and the element that
      // produces it; the Day Master's own element and its resource fight the flow.
      fav = [following.elem, mod(following.elem + 4, 5)];
      unfav = [de, res];
    } else if (strength.strong) {
      fav = [out, wealth, officer]; unfav = [res, de];
    } else {
      fav = [res, de]; unfav = [wealth, officer, out];
    }
    if (diag.bridge && fav.indexOf(diag.bridge.via) < 0) fav = [diag.bridge.via].concat(fav);
    var thElems = thStems.map(function (s) { return C.STEM_ELEM[s]; });
    if (thElems.length && fav.indexOf(thElems[0]) < 0 && unfav.indexOf(thElems[0]) < 0) {
      fav = fav.concat([thElems[0]]);
    }
    fav = fav.filter(function (v, i, a) { return a.indexOf(v) === i; });
    unfav = unfav.filter(function (v, i, a) { return a.indexOf(v) === i && fav.indexOf(v) < 0; });   // never both

    var domains = analyseDomains(p, counts, strength, gender, stars, rel);

    var total = counts.reduce(function (a, b) { return a + b; }, 0) || 1;
    return {
      dayMaster: dm, dayMasterElem: de,
      dayMasterCn: C.STEMS[dm] + C.ELEM[de],
      dayMasterEn: C.STEMS_EN[dm] + ' ' + C.ELEM_EN[de],
      counts: counts.map(function (v) { return Math.round(v * 10) / 10; }),
      shares: counts.map(function (v) { return Math.round(v / total * 100); }),
      strength: strength, strong: strength.strong,
      following: following, diagnosis: diag,
      tiaoHou: { raw: th, stems: thStems.map(function (s) { return C.STEMS[s]; }),
                 present: thPresent.map(function (s) { return C.STEMS[s]; }),
                 satisfied: thPresent.length > 0,
                 climate: climate[0], climateNote: climate[1],
                 elems: thElems, elemsCn: thElems.map(function (e) { return C.ELEM[e]; }) },
      favourable: fav, unfavourable: unfav,
      favourableCn: fav.map(function (e) { return C.ELEM[e]; }),
      favourableEn: fav.map(function (e) { return C.ELEM_EN[e]; }),
      stars: stars, relations: rel, domains: domains, commander: cmd,
      stages: ['Year','Month','Day','Hour'].map(function (lab, i) {
        var q = [p.year, p.month, p.day, p.hour][i];
        var st = stageOf(dm, q.branch);
        return { pillar: lab, branch: C.BRANCHES[q.branch], cn: st.cn, en: st.en, power: st.power };
      }),
      voids: C.voidBranches(p.day.i).map(function (b) { return C.BRANCHES[b]; })
    };
  }

  /* ================= twelve life areas ================= */

  /*
   * The same twelve areas are read by every system (Bazi natal and annual, Relations, Together, Zi Wei, Qimen Destiny):
   * each gets a score (-3..+3), a level (Strong / Steady / Weak), what it means in plain words, what to do, and the
   * chart signals behind it. Each system supplies its own signals; the advice per area and level is shared here.
   */
  var AREAS = [
    { key: 'career', label: 'Career', cn: '事業' }, { key: 'education', label: 'Education', cn: '學業' },
    { key: 'spouse', label: 'Relationship with spouse', cn: '夫妻' }, { key: 'relatives', label: 'Relatives', cn: '六親' },
    { key: 'children', label: 'Children', cn: '子女' }, { key: 'colleagues', label: 'Colleagues and bosses', cn: '同事上司' },
    { key: 'marriage', label: 'Marriage', cn: '婚姻' }, { key: 'health', label: 'Health', cn: '健康' },
    { key: 'finance', label: 'Finance (cash flow)', cn: '財務' }, { key: 'wealth', label: 'Wealth (assets)', cn: '財富' },
    { key: 'legal', label: 'Legal matters', cn: '官非' }, { key: 'travel', label: 'Travel and moves', cn: '出行' }
  ];
  var AREA_ADVICE = {
    career: { Strong: 'Push forward: ask for the promotion, take on visible responsibility, launch the project.',
              Steady: 'Build quietly: deliver reliably, widen your skills and relationships, and keep options open.',
              Weak: 'Protect your position: avoid risky job moves, document your work, and let others lead the high-stakes calls.' },
    education: { Strong: 'Study, sit exams, take the course or certification now; mentors and learning come easily.',
                 Steady: 'Keep learning steadily; short courses and practical skills pay off more than big commitments.',
                 Weak: 'Learning feels harder: break it into small steps, find a tutor or mentor, and avoid cramming.' },
    spouse: { Strong: 'Closeness comes easily: plan time together and share decisions.',
              Steady: 'Keep up the small things — time, attention, listening — and talk early about anything that bothers you.',
              Weak: 'Expect friction: give each other space, avoid big rows over small things, and talk issues through calmly.' },
    relatives: { Strong: 'Family is a source of support: ask for help, and spend time with parents, elders and siblings.',
                 Steady: 'Keep family ties warm with regular contact; nothing pressing.',
                 Weak: 'Family matters need care: keep money and family separate, avoid taking sides, and check on elders\' health.' },
    children: { Strong: 'Good for children — conceiving, their schooling, or time together; their progress brings joy.',
                Steady: 'Ordinary: stay involved and keep routines steady.',
                Weak: 'Children need more attention: watch their health and schooling, and keep patience with friction.' },
    colleagues: { Strong: 'Colleagues support you and bosses notice you: collaborate, and ask seniors for backing.',
                  Steady: 'Working relationships are workable: be reliable, credit others, and avoid office politics.',
                  Weak: 'Expect rivalry or friction with bosses: put agreements in writing, avoid gossip, and do not challenge authority openly.' },
    marriage: { Strong: 'A favourable time for commitment — engagement, marriage, or renewing your bond.',
                Steady: 'Stable: no strong push either way; keep investing in the relationship.',
                Weak: 'Marriage is under strain or not well timed: postpone big commitments, and deal with problems early, with help if needed.' },
    health: { Strong: 'Good vitality: a good time to build fitness and good habits.',
              Steady: 'Ordinary health: keep sleep, diet and exercise regular.',
              Weak: 'Look after your health: rest more, avoid overwork and risky activities, and see a doctor about anything that persists.' },
    finance: { Strong: 'Income flows: a good time to earn, sell or ask for a raise; still keep a budget.',
               Steady: 'Cash flow is steady: spend within your means and save regularly.',
               Weak: 'Money leaks: avoid lending, guaranteeing loans or impulse spending, and check bills and contracts twice.' },
    wealth: { Strong: 'Assets can grow: invest carefully, build savings, consider property.',
              Steady: 'Hold and accumulate: steady saving beats speculation.',
              Weak: 'Protect what you have: no speculation or big purchases, diversify, and keep an emergency fund.' },
    legal: { Strong: 'Little legal risk, and authorities tend to be on your side; a good time to settle paperwork.',
             Steady: 'Normal: keep contracts and records in order.',
             Weak: 'Legal exposure: read contracts carefully, avoid disputes and grey areas, keep records, and get advice early.' },
    travel: { Strong: 'Good for travel, relocation or a change of post; movement brings opportunity.',
              Steady: 'Travel as needed; no strong signal either way.',
              Weak: 'Travel brings hassle: allow extra time, check documents and insurance, and postpone non-essential moves.' }
  };
  // The same areas read as a lifelong pattern (birth charts), rather than a period.
  var AREA_ADVICE_NATAL = {
    career: { Strong: 'Aim high: roles with responsibility and visibility suit you; build your reputation steadily.',
              Steady: 'Your path is set more by choices than by the chart: pick work that uses your strengths and keep developing them.',
              Weak: 'Careers with less politics and more autonomy suit you; build skills and allies before taking on heavy responsibility.' },
    education: { Strong: 'Keep studying throughout life — qualifications and mentors pay off for you.',
                 Steady: 'Learn practically: courses tied to real work suit you better than long theory.',
                 Weak: 'Learn by doing; seek patient teachers, and do not judge yourself by exams.' },
    spouse: { Strong: 'Partnership comes naturally; choose someone who shares your daily rhythm and keep investing in it.',
              Steady: 'A good relationship is built rather than given: communicate early and keep shared time sacred.',
              Weak: 'Relationships need more care: give each other space, choose a partner patiently, and talk through friction.' },
    relatives: { Strong: 'Family is a lifelong support: stay close, and repay it.',
                 Steady: 'Family ties are what you make of them; keep regular contact.',
                 Weak: 'Set clear boundaries with family, especially over money, and keep relations courteous.' },
    children: { Strong: 'Children are a source of joy and support; involvement pays off.',
                Steady: 'An ordinary pattern with children: stay involved and patient.',
                Weak: 'Children may come later or need extra care; patience and attention help.' },
    colleagues: { Strong: 'You work well with others and seniors back you; build your network.',
                  Steady: 'Be reliable and fair; working relationships stay workable.',
                  Weak: 'You clash easily with authority or rivals: choose bosses carefully, document agreements, and pick your battles.' },
    marriage: { Strong: 'Marriage suits you and tends to be supportive; commit when the timing is right.',
                Steady: 'Marriage is what you build; neither helped nor hindered by the chart.',
                Weak: 'Marry later or more deliberately, and work on the relationship continuously; counselling is a strength, not a failure.' },
    health: { Strong: 'A sound constitution; keep good habits to protect it.',
              Steady: 'Average resilience: regular sleep, diet and exercise keep you well.',
              Weak: 'Know your weak spots and check them regularly; prevention matters more for you than for most.' },
    finance: { Strong: 'You earn well from your own efforts; keep a budget so income turns into savings.',
               Steady: 'Income follows effort; steady work and regular saving suit you.',
               Weak: 'Money slips away easily: automate saving, avoid lending and guarantees, and keep finances separate from friends.' },
    wealth: { Strong: 'You can build lasting wealth; property and long-term investing suit you.',
              Steady: 'Wealth builds through patience and saving rather than windfalls.',
              Weak: 'Protect rather than chase wealth: avoid speculation, diversify and keep reserves.' },
    legal: { Strong: 'Protection and goodwill tend to arrive when trouble does.',
             Steady: 'Ordinary exposure: keep paperwork in order.',
             Weak: 'You are prone to disputes or friction with authority: read contracts carefully, stay within rules, and settle early.' },
    travel: { Strong: 'Travel, relocation and working away suit you and bring opportunity.',
              Steady: 'Travel as life requires; no strong pull either way.',
              Weak: 'You do better staying rooted; plan moves carefully.' }
  };
  function areaLevel(score) { return score >= 1 ? 'Strong' : score <= -1 ? 'Weak' : 'Steady'; }
  /**
   * Build the twelve area results from per-area signal lists: sig[key] = [{ v: number, plain: '…', tech: '…' }].
   * extra[key] adds a sentence to the advice; natal picks the lifelong wording.
   */
  function areaResults(sig, extra, natal) {
    return AREAS.map(function (A0) {
      var s = sig[A0.key] || [], score = s.reduce(function (t, x) { return t + x.v; }, 0);
      score = Math.round(Math.max(-3, Math.min(3, score)) * 10) / 10;
      var level = areaLevel(score);
      var seen = {}, lead = s.slice().sort(function (x, y) { return Math.abs(y.v) - Math.abs(x.v); })
        .filter(function (x) { if (!x.plain || seen[x.plain]) return false; seen[x.plain] = 1; return true; }).slice(0, 3);
      var plain = lead.length ? lead.map(function (x) { return x.plain.charAt(0).toUpperCase() + x.plain.slice(1); }).join('. ') + '.'
        : 'No strong signal in the chart for this area.';
      var more = extra && extra[A0.key] ? ' ' + extra[A0.key] : '';
      return { key: A0.key, label: A0.label, cn: A0.cn, score: score, level: level, plain: plain,
               todo: (natal ? AREA_ADVICE_NATAL : AREA_ADVICE)[A0.key][level] + more, signals: s.map(function (x) { return x.tech; }).filter(Boolean) };
    });
  }
  var GOD_GROUP = { peer: [0, 1], output: [2, 3], wealth: [4, 5], officer: [6, 7], resource: [8, 9] };
  var GRAVE = [7, 10, 10, 1, 4];   // tomb (庫) branch of each element: Wood 未, Fire 戌, Earth 戌, Metal 丑, Water 辰

  /** The birth chart's twelve areas. */
  function areasNatal(user) {
    var D = user.deep || analyse(user.pillars, user.gender), p = user.pillars, de = D.dayMasterElem, sh = D.shares;
    var el = { peer: de, resource: mod(de - 1, 5), output: mod(de + 1, 5), wealth: mod(de + 2, 5), officer: mod(de + 3, 5) };
    var s = {}, S0 = function (k, v, plain, tech) { (s[k] = s[k] || []).push({ v: v, plain: plain, tech: tech }); };
    var fav = D.favourable, unf = D.unfavourable, strong = D.strong, rel = D.relations;
    var star = function (k) { return D.stars.some(function (x) { return x.key === k; }); };
    var on = function (pil, list) { return list.filter(function (c) { return (c.pair || '').indexOf(pil) >= 0 || (c.at || []).indexOf(pil) >= 0; }); };
    var spouseEl = user.gender === 'M' ? el.wealth : el.officer, childEl = user.gender === 'M' ? el.officer : el.output;
    var stems = [p.year.stem, p.month.stem, p.hour.stem];
    var godsVisible = stems.map(function (x) { return C.tenGod(p.day.stem, x).i; });

    // Career: Officer (structure, authority) and Output (independent work).
    if (sh[el.officer] >= 20) S0('career', strong ? 1.5 : -1, strong ? 'structure and authority suit you — formal roles and responsibility' : 'responsibility tends to arrive before you have the capacity for it',
      'Officer ' + C.ELEM_EN[el.officer] + ' ' + sh[el.officer] + '%, Day Master ' + (strong ? 'strong' : 'weak'));
    if (sh[el.output] >= 20) S0('career', 1, 'a self-directed, creative or independent path suits you', 'Output ' + C.ELEM_EN[el.output] + ' ' + sh[el.output] + '%');
    if (fav.indexOf(el.officer) >= 0) S0('career', 0.5, 'authority and employers tend to help you', 'Officer element favourable');
    if (on('Month', rel.clashes.concat(rel.punishments)).length) S0('career', -1, 'work tends to change or be unsettled', 'clash or punishment on the Month pillar');
    if (star('nobleman') || star('general')) S0('career', 0.5, 'help from people with standing', 'Nobleman or General star');
    // Education: Resource, the Academic star, Output for expression.
    if (sh[el.resource] >= 18) S0('education', 1, 'learning and mentors come naturally', 'Resource ' + C.ELEM_EN[el.resource] + ' ' + sh[el.resource] + '%');
    else if (sh[el.resource] < 8) S0('education', -1, 'you learn better by doing than by formal study', 'Resource thin (' + sh[el.resource] + '%)');
    if (star('academic')) S0('education', 1, 'study, exams and writing come easily', 'Academic Star 文昌');
    if (sh[el.output] >= 18) S0('education', 0.5, 'good at expressing what you learn — writing, teaching', 'Output strong');
    // Spouse and marriage: the spouse star and the spouse palace (day branch).
    var ss = sh[spouseEl];
    if (ss < 6) { S0('spouse', -1, 'the partner element is faint, so relationships take more effort', 'spouse star ' + C.ELEM_EN[spouseEl] + ' ' + ss + '%'); S0('marriage', -1, 'marriage tends to come later or needs deliberate effort', 'spouse star thin'); }
    else if (ss <= 30) S0('spouse', 0.5, 'a partner fits naturally into your life', 'spouse star ' + C.ELEM_EN[spouseEl] + ' ' + ss + '%');
    else if (!strong) S0('spouse', -0.5, 'a partner can dominate your energy; keep your own footing', 'spouse star heavy, Day Master weak');
    var dayRel = on('Day', rel.clashes.concat(rel.punishments, rel.harms));
    if (dayRel.length) { S0('spouse', -1.5, 'friction at home — different routines and a need for space', dayRel.map(function (c) { return c.cn; }).join(', ') + ' on the spouse palace');
      S0('marriage', -1, 'marriage needs steady work to stay stable', 'spouse palace clashed or punished'); S0('health', -0.5, '', 'Day pillar disturbed'); }
    if (on('Day', rel.unions).length) { S0('spouse', 1, 'a natural bond with your partner', 'Six Union on the spouse palace'); S0('marriage', 0.5, 'commitment comes easily', 'spouse palace combined'); }
    var spouseGods = user.gender === 'M' ? [4, 5] : [6, 7];
    if (spouseGods.every(function (gi) { return godsVisible.indexOf(gi) >= 0; })) S0('marriage', -1, 'more than one serious relationship is possible — be clear about commitment', 'both 正 and 偏 spouse stars visible');
    if (star('goldenCart')) S0('marriage', 1, 'marriage brings comfort and support', 'Golden Carriage 金輿');
    if (star('lonely') || star('widow')) S0('spouse', -0.5, 'you need time before opening up', 'Solitary/Widow star');
    if (fav.indexOf(spouseEl) >= 0) S0('marriage', 0.5, 'a partner is good for you', 'spouse element favourable');
    // Relatives: Peers (siblings), Resource (parents), the Year pillar.
    if (sh[el.peer] >= 25) S0('relatives', strong ? -0.5 : 1, strong ? 'siblings and peers can compete with you' : 'siblings and peers support you', 'Peers ' + sh[el.peer] + '%, Day Master ' + (strong ? 'strong' : 'weak'));
    if (fav.indexOf(el.resource) >= 0) S0('relatives', 0.5, 'parents and elders support you', 'Resource element favourable');
    if (on('Year', rel.clashes.concat(rel.punishments)).length) { S0('relatives', -1, 'distance or friction with family and elders', 'clash or punishment on the Year pillar'); S0('travel', 0.5, 'you may live away from where you grew up', 'Year pillar clashed'); }
    // Children: the children element and the Hour pillar.
    if (sh[childEl] < 6) S0('children', -1, 'children may come later or need more effort', 'children element ' + C.ELEM_EN[childEl] + ' ' + sh[childEl] + '%');
    else if (sh[childEl] <= 30) S0('children', 0.5, 'children are a natural part of your life', 'children element present');
    if (on('Hour', rel.clashes.concat(rel.punishments)).length) S0('children', -1, 'more friction or worry around children', 'Hour pillar clashed');
    if (fav.indexOf(childEl) >= 0) S0('children', 0.5, 'children bring support and joy', 'children element favourable');
    // Colleagues and bosses: Peers (colleagues) and Officer (bosses), with 傷官 against 官 (friction with superiors).
    if (sh[el.peer] >= 20) S0('colleagues', strong ? -1 : 1, strong ? 'colleagues tend to compete with you' : 'colleagues back you up', 'Peers ' + sh[el.peer] + '%');
    if (fav.indexOf(el.officer) >= 0 && strong) S0('colleagues', 1, 'bosses value you', 'Officer favourable, Day Master strong');
    if (godsVisible.indexOf(3) >= 0 && sh[el.officer] >= 10) { S0('colleagues', -1, 'friction with bosses — you see their faults clearly', '傷官見官: Hurting Officer with Officer'); S0('legal', -1, 'clashes with authority can turn formal', '傷官見官'); }
    // Health: balance, a missing element, the Day pillar.
    var mx = Math.max.apply(null, sh), mn = Math.min.apply(null, sh), weakEl = sh.indexOf(mn);
    if (mx >= 40) S0('health', -1, 'one element dominates, which strains its organs', C.ELEM_EN[sh.indexOf(mx)] + ' ' + mx + '%');
    if (mn < 5) S0('health', -1, 'watch the ' + ORGANS[weakEl], C.ELEM_EN[weakEl] + ' missing (' + mn + '%)');
    if (mx < 35 && mn >= 8) S0('health', 1, 'the elements are fairly balanced', 'balanced shares');
    // Finance: Output feeding Wealth; Rob Wealth leaks.
    if (sh[el.output] >= 15 && sh[el.wealth] >= 12) S0('finance', 1, 'what you produce turns into income', '食神生財: Output feeds Wealth');
    if (sh[el.peer] >= 30 && strong) S0('finance', -1, 'money goes out through others — loans, shared costs', 'Rob Wealth heavy');
    if (star('robbery') || star('loss')) S0('finance', -0.5, 'money can slip away through haste', 'Robbery/Loss star');
    if (fav.indexOf(el.wealth) >= 0) S0('finance', 0.5, 'earning suits you', 'Wealth element favourable');
    // Wealth: holding money — strength against the wealth element, and the wealth storage (財庫).
    if (sh[el.wealth] >= 18 && strong) S0('wealth', 1.5, 'you can hold and build wealth', 'Wealth ' + sh[el.wealth] + '%, Day Master strong');
    if (sh[el.wealth] >= 28 && !strong) S0('wealth', -1.5, 'money passes through rather than accumulating', '財多身弱: wealth heavy, Day Master weak');
    if (sh[el.wealth] < 8) S0('wealth', -0.5, 'wealth builds slowly through steady saving', 'Wealth thin');
    if ([p.year, p.month, p.day, p.hour].some(function (x) { return x.branch === GRAVE[el.wealth]; })) S0('wealth', 1, 'you have a natural store for savings and property', '財庫 wealth storage ' + C.BRANCHES[GRAVE[el.wealth]]);
    if (star('goldenCart') || star('prosperity')) S0('wealth', 0.5, 'material comfort is supported', 'Golden Carriage or Prosperity star');
    // Legal: heavy Seven Killings on a weak Day Master, punishments, protective stars.
    if (sh[el.officer] >= 25 && !strong) S0('legal', -1, 'pressure from authority and rules weighs on you', 'Officer/Killing heavy, Day Master weak');
    if (rel.punishments.length) S0('legal', -1, 'disputes tend to drag on', rel.punishments.map(function (x) { return x.cn; }).join(', '));
    if (star('blade')) S0('legal', -0.5, 'a sharp streak can provoke conflict', 'Goat Blade 羊刃');
    if (star('nobleman') || star('heavenVirtue') || star('monthVirtue')) S0('legal', 1, 'help or protection arrives when trouble does', 'Nobleman or Virtue star');
    // Travel: the Sky Horse, Water, an unsettled Month or Year pillar.
    if (star('horse')) S0('travel', 1.5, 'travel, relocation and change suit you', 'Sky Horse 驛馬');
    if (sh[4] >= 25) S0('travel', 0.5, 'restless and mobile by nature', 'Water ' + sh[4] + '%');
    return areaResults(s, null, true);
  }

  /*
   * The areas the natal relations touch. Each pillar governs areas of life (Year: family and origin; Month: work and the
   * workplace; Day: the self, spouse and marriage; Hour: children and later wealth); a clash, punishment, harm or
   * destruction between pillars strains those areas, a union steadies them. What the current luck pillar and the
   * coming years set off against each pillar is added with less weight.
   */
  var PILLAR_AREAS = { Year: ['relatives', 'travel'], Month: ['career', 'colleagues'], Day: ['spouse', 'marriage', 'health'], Hour: ['children', 'wealth'] };
  var REL_KIND = {
    clashes: [-1.5, 'sudden change or opposition'], punishments: [-1, 'friction that keeps coming back'], harms: [-1, 'quiet undermining'],
    destructions: [-0.5, 'cracks from the inside'], unions: [1, 'a bond that steadies it'], stemClashes: [-1, 'opposing pulls'], stemUnions: [0.5, 'a bond that steadies it']
  };
  function areasRelations(user) {
    var D = user.deep || analyse(user.pillars, user.gender), rel = D.relations;
    var s = {}, S0 = function (k, v, plain, tech) { (s[k] = s[k] || []).push({ v: v, plain: plain, tech: tech }); };
    Object.keys(REL_KIND).forEach(function (list) {
      (rel[list] || []).forEach(function (r) {
        var pils = r.pair ? r.pair.split('–') : (r.at || []);
        pils.forEach(function (pil) {
          (PILLAR_AREAS[pil] || []).forEach(function (k) {
            S0(k, REL_KIND[list][0], REL_KIND[list][1] + ' (' + (r.pair || pils.join(', ')) + ' pillars)', r.cn + ' on the ' + pil + ' pillar');
          });
        });
        if (list === 'punishments') S0('legal', -1, 'disputes tend to drag on', r.cn);
      });
    });
    // Timing: what the luck pillar and the coming years set off against the natal pillars.
    var when = {};   // area → period label → the harms it sets off
    timingHarms(user).forEach(function (t) {
      var luck = /^Luck/.test(t.label);
      t.hits.filter(function (h) { return !h.softened; }).forEach(function (h) {
        var areas = (PILLAR_AREAS[h.pillar] || []).concat(h.kind === 'punishment' ? ['legal'] : []);
        areas.forEach(function (k) {
          S0(k, -0.5, luck ? 'your current luck pillar strains this area' : 'the coming years strain this area', t.label + ': ' + h.cn + ' on the ' + h.pillar + ' pillar');
          when[k] = when[k] || {}; (when[k][t.label] = when[k][t.label] || []).push(h.cn);
        });
      });
    });
    var extra = {};
    Object.keys(when).forEach(function (k) {
      extra[k] = 'Set off in timing: ' + Object.keys(when[k]).map(function (lab) { return lab + ' (' + when[k][lab].join(', ') + ')'; }).join('; ') + '.';
    });
    return areaResults(s, extra, true);
  }

  /** How a partner's chart bears on each of your twelve areas: the elements they bring, and how your charts link. */
  function areasTogether(user, other) {
    var D = user.deep, O = other.deep, p = user.pillars, q = other.pillars, de = D.dayMasterElem, os = O.shares, nm = other.name;
    var el = { peer: de, resource: mod(de - 1, 5), output: mod(de + 1, 5), wealth: mod(de + 2, 5), officer: mod(de + 3, 5) };
    var fav = D.favourable, unf = D.unfavourable;
    var s = {}, S0 = function (k, v, plain, tech) { (s[k] = s[k] || []).push({ v: v, plain: plain, tech: tech }); };
    var rich = function (e) { return os[e] >= 22; }, pct = function (e) { return C.ELEM_EN[e] + ' ' + os[e] + '% in ' + nm + '\'s chart'; };
    if (rich(el.officer)) S0('career', fav.indexOf(el.officer) >= 0 ? 1.5 : unf.indexOf(el.officer) >= 0 ? -1 : 0.5,
      fav.indexOf(el.officer) >= 0 ? nm + ' strengthens your standing and ambition' : unf.indexOf(el.officer) >= 0 ? nm + ' can add pressure to your working life' : nm + ' supports your sense of direction', pct(el.officer));
    if (rich(el.output)) S0('career', 0.5, nm + ' encourages your creative and independent work', pct(el.output));
    if (rich(el.resource)) S0('education', fav.indexOf(el.resource) >= 0 ? 1.5 : 0.5, nm + ' encourages your learning and growth', pct(el.resource));
    var dl = branchLink(p.day.branch, q.day.branch), yl = branchLink(p.year.branch, q.year.branch);
    var LV = { union: 1.5, triad: 1, same: 0.5, clash: -1.5, harm: -1, punish: -1, destruction: -0.5 };
    if (dl) { S0('spouse', LV[dl.kind], dl.kind === 'union' || dl.kind === 'triad' ? 'daily life together fits easily' : dl.kind === 'same' ? 'very similar habits' : 'daily life together brings friction', 'spouse palaces ' + dl.cn);
      S0('marriage', LV[dl.kind] * 0.7, dl.kind === 'union' || dl.kind === 'triad' ? 'a steady base for marriage' : dl.kind === 'same' ? '' : 'marriage needs deliberate care', 'spouse palaces ' + dl.cn); }
    var spouseEl = user.gender === 'M' ? el.wealth : el.officer;
    if (O.dayMasterElem === spouseEl) S0('marriage', 1.5, nm + ' is your classical spouse star — a textbook match', nm + '\'s Day Master is ' + C.ELEM_EN[spouseEl]);
    var hl = mod(3 - p.year.branch, 12);
    if (q.day.branch === hl || q.day.branch === mod(hl + 6, 12)) S0('marriage', 1, 'a romance star links your charts', '紅鸞/天喜 on ' + nm + '\'s day branch');
    if (yl && yl.kind !== 'same') S0('relatives', LV[yl.kind], LV[yl.kind] > 0 ? 'your families tend to get on' : 'your families may not mix easily', 'year branches ' + yl.cn);
    var childEl = user.gender === 'M' ? el.officer : el.output;
    if (rich(childEl)) S0('children', 1, nm + ' supports having and raising children', pct(childEl));
    if (rich(el.peer)) S0('colleagues', D.strong ? -0.5 : 1, D.strong ? nm + ' can be competitive alongside you' : nm + ' brings allies and backing', pct(el.peer));
    var hFav = fav.filter(rich), hUnf = unf.filter(rich);
    if (hFav.length) S0('health', 1, nm + ' brings the elements that steady your health', hFav.map(pct).join(', '));
    if (hUnf.length) S0('health', -1, 'long stretches together can tire you', hUnf.map(pct).join(', ') + ' (unfavourable to you)');
    if (rich(el.wealth)) { S0('finance', D.strong ? 1.5 : -0.5, D.strong ? nm + ' brings money opportunities you can hold' : 'money flows around ' + nm + ' faster than you can hold it', pct(el.wealth));
      S0('wealth', D.strong ? 1 : -0.5, D.strong ? 'together you can build assets' : 'keep some finances separate', pct(el.wealth)); }
    if (rich(el.peer) && D.strong) { S0('finance', -1, 'shared spending can drain you', pct(el.peer) + ' (Rob Wealth to you)'); S0('wealth', -0.5, 'agree clearly on shared money', 'Rob Wealth'); }
    if ((dl && dl.kind === 'punish') || (yl && yl.kind === 'punish')) S0('legal', -1, 'disputes between you can harden — settle them early', 'punishment between your charts');
    if (rich(el.officer) && !D.strong) S0('legal', -0.5, 'pressure from rules and obligations', pct(el.officer));
    var horse = HORSE[triadKey(p.year.branch)], oBr = [q.year.branch, q.month.branch, q.day.branch, q.hour.branch];
    if (oBr.indexOf(horse) >= 0) S0('travel', 1.5, 'you travel and move well together', nm + ' carries your Sky Horse ' + C.BRANCHES[horse]);
    return areaResults(s, null, true);
  }

  /** One year's twelve areas, from the annual forecast `a` (annualForecast). Adds the best months for each area. */
  function areasYear(user, a) {
    var D = user.deep || analyse(user.pillars, user.gender), p = user.pillars, dm = p.day.stem, fav = D.favourable, unf = D.unfavourable;
    var yp = a.pillar, g = a.stemGod.i, gb = a.hidden[0].god.i;
    var has = function (set) { return set.indexOf(g) >= 0 || set.indexOf(gb) >= 0; };
    var elemOf = function (set) { return C.STEM_ELEM[[yp.stem].concat(C.HIDDEN[yp.branch]).filter(function (x) { return set.indexOf(C.tenGod(dm, x).i) >= 0; })[0]]; };
    var onP = function (lab, kinds) { return a.harms.filter(function (h) { return h.pillar === lab && !h.softened && (!kinds || kinds.indexOf(h.kind) >= 0); }); };
    var starOn = function (en) { return a.stars.some(function (x) { return x.en === en; }); };
    var s = {}, S0 = function (k, v, plain, tech) { (s[k] = s[k] || []).push({ v: v, plain: plain, tech: tech }); };
    var M = user.gender === 'M', spouseG = M ? [4, 5] : [6, 7], childG = M ? [6, 7] : [2, 3];
    var hl = mod(3 - p.year.branch, 12), tx = mod(hl + 6, 12), taiSuiClash = SIX_CLASH[yp.branch] === p.year.branch;

    if (has([6, 7])) { var oe = elemOf([6, 7]); S0('career', fav.indexOf(oe) >= 0 ? 1.5 : unf.indexOf(oe) >= 0 ? -0.5 : 0.5, 'authority and recognition come your way' + (unf.indexOf(oe) >= 0 ? ', but with pressure' : ''), 'Officer/Killing arrives' + (fav.indexOf(oe) >= 0 ? ' (favourable)' : '')); }
    if (has([3])) S0('career', -0.5, 'sharp ideas, but friction with superiors', 'Hurting Officer arrives');
    if (has([2])) S0('career', 0.5, 'your output and creative work are rewarded', 'Eating God arrives');
    onP('Month').forEach(function (h) { S0('career', h.kind === 'clash' ? -1 : -0.5, 'change or strain at work', h.cn + ' on the Month pillar'); S0('colleagues', -0.5, 'friction in the workplace', h.cn + ' on the Month pillar'); });
    if (starOn('Noble People')) { S0('career', 1, 'influential people help you', 'Noble People active'); S0('legal', 1, 'help arrives if trouble does', 'Noble People active'); S0('colleagues', 0.5, 'seniors back you', 'Noble People active'); }

    if (has([8, 9])) { var re = elemOf([8, 9]); S0('education', fav.indexOf(re) >= 0 ? 1.5 : 0.5, 'learning, mentors and qualifications are supported', 'Resource arrives'); S0('relatives', 0.5, 'support from parents and elders', 'Resource arrives'); }
    if (starOn('Intelligence Star')) S0('education', 1.5, 'study, exams and writing go well', 'Intelligence Star 文昌 active');
    if (has([2, 3])) S0('education', 0.5, 'a good year to express and share what you know', 'Output arrives');

    if (has(spouseG)) { S0('spouse', 1, 'your partner plays a bigger part in your life', 'spouse star arrives'); S0('marriage', 1, 'commitment is in the air', 'spouse star arrives'); }
    if (starOn('Peach Blossom')) { S0('spouse', 0.5, 'attraction and romance are heightened', 'Peach Blossom active'); S0('marriage', 0.5, 'romance supports commitment', 'Peach Blossom active'); }
    if (yp.branch === hl || yp.branch === tx) S0('marriage', 1.5, 'a classic year for engagement, marriage or a happy event', (yp.branch === hl ? '紅鸞' : '天喜') + ' year');
    if (SIX_UNION[yp.branch] === p.day.branch) { S0('spouse', 1.5, 'the year draws you and your partner closer', 'the year combines with the spouse palace'); S0('marriage', 1, 'the bond strengthens', 'spouse palace combined'); }
    onP('Day').forEach(function (h) { S0('spouse', h.kind === 'clash' ? -1.5 : -1, 'friction at home', h.cn + ' on the spouse palace'); S0('marriage', h.kind === 'clash' ? -1.5 : -1, 'the marriage is tested', h.cn + ' on the spouse palace'); S0('health', -0.5, 'strain on your own wellbeing', h.cn + ' on the Day pillar'); });
    if (!M && has([3])) S0('marriage', -1, 'sharp words can strain the marriage', 'Hurting Officer in a woman\'s chart');
    if (M && has([1])) S0('marriage', -1, 'rivals or money strain can unsettle the marriage', 'Rob Wealth in a man\'s chart');

    onP('Year').forEach(function (h) { S0('relatives', -1, 'family or elders need attention', h.cn + ' on the Year pillar'); });
    if (taiSuiClash) { S0('relatives', -0.5, 'unsettled family matters', 'the year clashes your Tai Sui'); S0('legal', -0.5, 'a year to stay clear of disputes', 'clash with Tai Sui'); S0('travel', 0.5, 'change and movement', 'clash with Tai Sui'); }
    if (has([0, 1])) { S0('relatives', D.strong ? -0.5 : 0.5, D.strong ? 'siblings may compete or need help' : 'siblings and peers help', 'Peers arrive'); S0('colleagues', D.strong ? -1 : 1, D.strong ? 'competition from colleagues' : 'colleagues support you', 'Peers arrive'); }

    if (has(childG)) S0('children', 1, 'children bring news or joy — a good year for them, or to have them', 'children star arrives');
    onP('Hour').forEach(function (h) { S0('children', -1, 'children need more attention', h.cn + ' on the Hour pillar'); });

    if (has([6, 7]) && fav.indexOf(elemOf([6, 7])) >= 0 && D.strong) S0('colleagues', 1, 'bosses notice and reward you', 'favourable Officer, strong Day Master');
    if (has([3]) && D.shares[mod(D.dayMasterElem + 3, 5)] >= 10) { S0('colleagues', -1, 'friction with bosses', '傷官見官 this year'); S0('legal', -1.5, 'clashes with authority can turn formal', '傷官見官 this year'); }

    var stressed = [C.STEM_ELEM[yp.stem], C.BRANCH_ELEM[yp.branch]].filter(function (e) { return unf.indexOf(e) >= 0; });
    if (stressed.length) S0('health', -1, 'watch the ' + ORGANS[stressed[0]], C.ELEM_EN[stressed[0]] + ' (unfavourable) in the year');
    if (fav.indexOf(C.STEM_ELEM[yp.stem]) >= 0) S0('health', 0.5, 'good energy this year', 'favourable year stem');

    if (has([4, 5])) { var we = elemOf([4, 5]); S0('finance', fav.indexOf(we) >= 0 ? 1.5 : D.strong ? 1 : -0.5, 'income and opportunities' + (D.strong || fav.indexOf(we) >= 0 ? '' : ', though harder to hold'), 'Wealth star arrives');
      S0('wealth', D.strong ? 1 : -0.5, D.strong ? 'savings and assets can grow' : 'money comes but is hard to keep', 'Wealth arrives, Day Master ' + (D.strong ? 'strong' : 'weak')); }
    if (has([1])) { S0('finance', -1, 'money goes out through others — avoid lending and guarantees', 'Rob Wealth arrives'); S0('wealth', -1, 'protect your assets', 'Rob Wealth arrives'); }
    if (yp.branch === GRAVE[mod(D.dayMasterElem + 2, 5)]) S0('wealth', 1, 'a year to build savings or property', 'the year is your wealth storage 財庫');

    if (has([6]) && unf.indexOf(elemOf([6])) >= 0) S0('legal', -1.5, 'pressure from officials or rivals', 'unfavourable Seven Killings');
    onP('Year', ['punishment']).concat(onP('Month', ['punishment']), onP('Day', ['punishment']), onP('Hour', ['punishment'])).forEach(function (h) { S0('legal', -1, 'disputes can drag on', h.cn + ' punishment on the ' + h.pillar + ' pillar'); });

    if (starOn('Sky Horse')) S0('travel', 1.5, 'travel, relocation or a change of post', 'Sky Horse active');
    if (onP('Month', ['clash']).length || onP('Year', ['clash']).length) S0('travel', 0.5, 'a move or change of base is likely', 'clash on the Month or Year pillar');

    // The best months for each area: months whose own ten god serves it, and that score well overall.
    var AREA_GODS = { career: [6, 7, 2], education: [8, 9], spouse: spouseG, marriage: spouseG, relatives: [8, 9], children: childG,
      colleagues: [0, 1, 6, 7], finance: [4, 5, 2], wealth: [4, 5] };
    var extra = {};
    Object.keys(AREA_GODS).forEach(function (k) {
      var ms = a.months.filter(function (m) { return AREA_GODS[k].indexOf(m.god.i) >= 0 && m.score >= 0; })
        .sort(function (x, y) { return y.score - x.score; }).slice(0, 2);
      if (ms.length) extra[k] = 'Best months for this: ' + ms.map(function (m) { return m.pillar + ' (' + m.start.slice(5) + ' → ' + m.end.slice(5) + ')'; }).join(', ') + '.';
    });
    return areaResults(s, extra);
  }

  /* ================= 合婚 — two charts together ================= */

  /*
   * Compatibility of two people, read the classical way: the two Day Masters, whether each chart supplies
   * the other's favourable elements, the day branches (the spouse palace) and year branches, Peach Blossom
   * and the romance stars (紅鸞 天喜) across the charts, and the spouse star. Every finding carries what it
   * means in everyday words and what to do, because the person reading it is rarely a practitioner.
   * opts: { type: 'partner'|'family'|'friend'|'business'|'colleague'|'manager'|'hod'|'report'|'investor'|'advisor',
   *         intimacy: bool, year }. For the work and money roles, person a is the user and person b the other.
   */
  /* ---------- roles: work and money relationships ----------
   * The working relationship is read from the two Day Masters as Ten Gods of each other (who directs, who supports,
   * who competes), whether the other person is the user's Nobleman (天乙貴人), and, for money roles, whether they
   * share or drain the user's Wealth (比劫奪財). Each rule is a classical reading put in office terms. */
  var ROLE = {
    colleague: 'colleagues', manager: 'you and your reporting manager', hod: 'you and your head of department',
    report: 'you and someone who reports to you', investor: 'investment partners', advisor: 'you and your financial adviser'
  };
  var GOD_GROUP = { '比肩': 'peer', '劫财': 'rival', '食神': 'output', '伤官': 'output2', '偏财': 'wealth', '正财': 'wealth',
    '七杀': 'pressure', '正官': 'officer', '偏印': 'resource', '正印': 'resource' };
  // [score, tone, what it means, what to do]: b's Day Master as a Ten God of a's, by role.
  var ROLE_GOD = {
    manager: {
      officer: [2, 'good', 'You experience {b} as a fair, structured boss you can respect (正官): clear rules, clear expectations.', 'Work to their structure: agree goals in writing and report progress before you are asked.'],
      pressure: [0, 'mixed', '{b} is a demanding boss to you (七殺): high standards, quick to push. It sharpens you when you are well supported, and wears you down when you are not.', 'Ask early for priorities and deadlines in writing, and push back on volume with facts, not feelings.'],
      resource: [2, 'good', '{b} is a natural mentor to you (印): they protect, teach and vouch for you.', 'Ask for their guidance openly and credit them; mentors like to see their advice used.'],
      peer: [0, 'mixed', '{b} treats you more as an equal than a subordinate (比肩): easy rapport, blurred lines of authority.', 'Respect the hierarchy in public even when it is relaxed in private.'],
      rival: [-1, 'caution', '{b} sits as a rival to you (劫財): they can compete with you or take credit for your work.', 'Keep a written trail of your contributions and share results with the wider team, not only with them.'],
      output: [0, 'mixed', 'You find {b} easy to deal with (食神), and you may come across as the more capable one.', 'Make them look good; it costs you little and builds trust.'],
      output2: [-1, 'caution', 'Your work feeds {b} (傷官): you produce the ideas and they take them up the line. It can also turn into you questioning their decisions.', 'Raise disagreements privately and in writing, and make sure your name stays on your work.'],
      wealth: [-1, 'caution', 'Your chart controls {b}\'s (財): you may find it hard to accept their authority, and they may sense it.', 'Show deference on their decisions; influence them through data and timing rather than direct challenge.']
    },
    report: {
      wealth: [1, 'good', 'You direct {b} naturally (財): they take your lead and carry out plans.', 'Give clear briefs and recognise the delivery.'],
      output: [1, 'good', '{b} turns your ideas into results (食神): an easy, productive working relationship.', 'Delegate whole tasks and let them run with them.'],
      output2: [0, 'mixed', '{b} is capable and outspoken (傷官): good ideas, less patience with process.', 'Channel their ideas into proposals, and keep process rules explicit.'],
      resource: [1, 'good', '{b} supports and advises you (印): a dependable right hand.', 'Use them as a sounding board, and protect their time.'],
      officer: [-1, 'caution', '{b} tends to check and correct you (正官): useful rigour, but the roles can feel reversed.', 'Invite their checks openly; make the final call yours and explain it.'],
      pressure: [-1, 'caution', '{b} can challenge your authority (七殺).', 'Set clear boundaries early and deal with challenges promptly and privately.'],
      peer: [0, 'mixed', '{b} works with you as an equal (比肩).', 'Treat them as a partner on their area, and agree decision rights.'],
      rival: [-1, 'caution', '{b} is ambitious towards your role (劫財).', 'Give them a visible stretch goal of their own so ambition works for the team.']
    },
    colleague: {
      peer: [1, 'good', 'You and {b} are on the same wavelength (比肩): easy cooperation, mild competition.', 'Split work by strengths so you complement rather than duplicate.'],
      rival: [-1, 'caution', 'You and {b} compete for the same recognition (劫財).', 'Agree who owns what up front, and credit each other publicly.'],
      output: [1, 'good', 'You enjoy working with {b} (食神); ideas flow between you.', 'Pair up on creative or client work.'],
      output2: [0, 'mixed', 'You bring out {b}\'s sharp, critical side, or they bring out yours (傷官).', 'Keep critique about the work, never the person.'],
      wealth: [0, 'mixed', 'You tend to lead and {b} tends to follow (財).', 'Lead with requests, not instructions; you are not their manager.'],
      officer: [0, 'mixed', '{b} keeps you disciplined (正官): reliable, by the book.', 'Use them as your checker on detail.'],
      pressure: [-1, 'caution', '{b} puts pressure on you (七殺): deadlines, criticism, tension.', 'Agree hand-offs and dates in writing; escalate early rather than argue.'],
      resource: [1, 'good', '{b} supports and helps you (印): a colleague who has your back.', 'Return the help; it keeps the support flowing.']
    },
    investor: {
      peer: [-1, 'mixed', 'You and {b} want the same things from money (比肩): you agree easily, but can pile into the same risks.', 'Write down each partner\'s share, limits and exit before investing; appoint one of you as the sceptic.'],
      rival: [-2, 'caution', '{b} sits as Rob Wealth to you (劫財): the classic sign of a partner who shares in, or drains, your money (比劫奪財).', 'Keep money in a joint structure with two signatures, never personal loans or guarantees; agree how profits and losses split in writing.'],
      output: [1, 'good', '{b}\'s energy turns into results that feed your wealth (食神生財).', 'Let them source and run the venture while you hold the money controls.'],
      output2: [1, 'mixed', '{b} is a deal-maker who generates wealth for you (傷官生財), with a taste for bending rules.', 'Back their deals, but insist on proper documentation and compliance.'],
      wealth: [1, 'mixed', '{b} carries wealth energy for you (財): they bring opportunities, and you tend to control the money.', 'Make sure they are fairly rewarded, or they will take their deals elsewhere.'],
      officer: [1, 'good', '{b} brings discipline to the money (正官): budgets, controls, risk limits.', 'Give them the risk-control role.'],
      pressure: [-1, 'caution', '{b} pushes hard and fast on money (七殺).', 'Agree limits and cooling-off periods before any big commitment.'],
      resource: [0, 'mixed', '{b} is protective and conservative with you (印): safe, sometimes too slow.', 'Use them as the second opinion before you commit.']
    },
    advisor: {
      resource: [2, 'good', '{b} is protective of your interests (印): advice that looks after you first.', 'Still compare fees and get every recommendation in writing.'],
      officer: [1, 'good', '{b} is disciplined and rule-bound with your money (正官).', 'Good for long-term plans; check they also understand your goals, not only the rules.'],
      pressure: [-1, 'caution', '{b} can be pushy with you (七殺): high-pressure recommendations.', 'Never decide in the meeting; take 48 hours and a second opinion on any product.'],
      rival: [-2, 'caution', '{b} sits as Rob Wealth to you (劫財): money tends to flow away through them — fees, churn, products that suit them more than you.', 'Ask for every fee and commission in writing, avoid products you do not fully understand, and keep the right to move your money freely.'],
      peer: [0, 'mixed', '{b} thinks like you (比肩): comfortable, but may simply confirm your own biases.', 'Ask them to argue the opposite case before you invest.'],
      output: [0, 'mixed', 'You find {b} easy to talk to (食神); you may end up steering them.', 'Let them challenge you; an adviser who agrees with everything is not advising.'],
      output2: [-1, 'caution', '{b} is clever and persuasive (傷官), but can bend rules or oversell.', 'Check their licence and the product\'s fact sheet; read the fine print yourself.'],
      wealth: [-1, 'caution', 'You control {b} (財): they may tell you what you want to hear.', 'Ask what they would advise someone more cautious, and why.']
    }
  };
  ROLE_GOD.hod = ROLE_GOD.manager;
  // How b sees a: for a boss, whether they naturally direct you or feel challenged by you.
  var ROLE_BACK = {
    manager: { wealth: [1, '{b} naturally sees you as someone to deploy and rely on.'], output: [1, '{b} sees you as someone who delivers their plans.'],
      output2: [0, '{b} sees you as capable, with ideas of your own.'], officer: [-1, '{b} may feel checked or challenged by you.'], pressure: [-1, '{b} may feel challenged by you.'],
      resource: [1, '{b} leans on you for support and advice.'], peer: [0, '{b} sees you as an equal.'], rival: [-1, '{b} may see you as competition.'] },
    report: { officer: [1, '{b} sees you as a fair authority.'], pressure: [0, '{b} finds you demanding.'], resource: [1, '{b} sees you as a mentor.'],
      peer: [0, '{b} sees you as an equal.'], rival: [-1, '{b} sees you as competition.'], wealth: [-1, '{b} may not fully accept your authority.'],
      output: [0, '{b} finds you easy-going.'], output2: [0, '{b} sees you as the one with ideas.'] }
  };
  ROLE_BACK.hod = ROLE_BACK.manager;

  /** The role reading for a work or money relationship: items plus a score to add. a = the user. */
  function roleLens(a, b, type) {
    var out = { items: [], score: 0 };
    if (!ROLE[type]) return out;
    var pa = a.pillars, pb = b.pillars, gA = C.tenGod(pa.day.stem, pb.day.stem).cn, gB = C.tenGod(pb.day.stem, pa.day.stem).cn;
    var r = ROLE_GOD[type][GOD_GROUP[gA]];
    if (r) {
      var back = ROLE_BACK[type] && ROLE_BACK[type][GOD_GROUP[gB]];
      out.score += r[0] + (back ? back[0] : 0);
      out.items.push({ title: { manager: 'Working for them', hod: 'Working under them', report: 'Leading them', colleague: 'Working side by side',
          investor: 'Money between you', advisor: 'Whose interest their advice serves' }[type],
        cn: gA + (back ? ' · ' + gB : ''), tone: r[1], plain: r[2].replace(/\{b\}/g, b.name) + (back ? ' ' + back[1].replace(/\{b\}/g, b.name) : ''), todo: r[3] });
    }
    // Nobleman (天乙貴人): the other person's year or day branch is one of the user's Nobleman branches, and the reverse.
    var nobA = NOBLEMAN[pa.day.stem] || [], nobB = NOBLEMAN[pb.day.stem] || [];
    var helpsA = [pb.year.branch, pb.day.branch].some(function (x) { return nobA.indexOf(x) >= 0; });
    var helpsB = [pa.year.branch, pa.day.branch].some(function (x) { return nobB.indexOf(x) >= 0; });
    if (helpsA || helpsB) {
      out.score += (helpsA ? 2 : 0) + (helpsB ? 1 : 0);
      out.items.push({ title: 'A helpful person', cn: '天乙貴人', tone: 'good',
        plain: helpsA && helpsB ? 'You are each other\'s Nobleman (天乙貴人): you tend to help and open doors for each other.'
          : helpsA ? b.name + ' is your Nobleman (天乙貴人): someone who tends to help you, open doors or speak up for you.'
          : 'You are ' + b.name + '\'s Nobleman (天乙貴人): you tend to be the one who helps them.',
        todo: helpsA ? 'Keep them informed of what you are working on; help from a Nobleman comes when they know what you need.' : 'Your support for them builds goodwill you can draw on later.' });
    }
    // Hidden opposition: harm (害) between day or year branches is the classic sign of office politics.
    var harmed = ['year', 'day'].filter(function (k) { var l = branchLink(pa[k].branch, pb[k].branch); return l && l.kind === 'harm'; });
    if (harmed.length && (type === 'colleague' || type === 'manager' || type === 'hod' || type === 'report')) {
      out.score -= 1;
      out.items.push({ title: 'Office politics', cn: '六害', tone: 'caution', plain: 'Your ' + harmed.join(' and ') + ' branches harm each other (害): misunderstandings and third parties can come between you.',
        todo: 'Deal with ' + b.name + ' directly rather than through others, and confirm important points by email.' });
    }
    // Money roles: does the other chart carry your Wealth element, or crowd it with your own element?
    if (type === 'investor' || type === 'advisor') {
      var de = a.deep.dayMasterElem, wealthE = mod(de + 2, 5), w = b.deep.shares[wealthE], same = b.deep.shares[de];
      var weakNeeds = (a.deep.favourable || []).indexOf(de) >= 0;
      if (w >= 25) { out.score += 1; out.items.push({ title: 'Wealth energy', cn: '財星 ' + C.ELEM_EN[wealthE], tone: 'good',
        plain: b.name + '\'s chart is rich in your Wealth element (' + C.ELEM_EN[wealthE] + ', ' + Math.round(w) + '%).', todo: 'A good sign for money matters between you; keep the terms clear all the same.' }); }
      if (same >= 30 && !weakNeeds) { out.score -= 1; out.items.push({ title: 'Competing for the same pot', cn: '比劫 ' + C.ELEM_EN[de], tone: 'caution',
        plain: b.name + '\'s chart is heavy in your own element (' + C.ELEM_EN[de] + ', ' + Math.round(same) + '%), which classically competes for your wealth.', todo: 'Separate your money from theirs, and decide in advance who carries which risk.' }); }
    }
    return out;
  }

  /**
   * A group of two or more people: every pair scored for the chosen role, the formations the group's branches
   * complete together (三合 frames), clashes inside the group, the group's combined elements, and who connects best.
   * people: [{ name, pillars, deep, gender }, ...]; opts.type as for compatibility.
   */
  var FRAMES = [{ b: [8, 0, 4], cn: '申子辰 水局', e: 4 }, { b: [11, 3, 7], cn: '亥卯未 木局', e: 0 }, { b: [2, 6, 10], cn: '寅午戌 火局', e: 1 }, { b: [5, 9, 1], cn: '巳酉丑 金局', e: 3 }];
  function group(people, opts) {
    opts = opts || {}; var type = opts.type || 'colleague', n = people.length, pairs = [], i, j;
    for (i = 0; i < n; i++) for (j = i + 1; j < n; j++) {
      var r = compatibility(people[i], people[j], { type: type });
      pairs.push({ a: i, b: j, score: r.score, band: r.band });
    }
    var tot = people.map(function (x, k) { return pairs.reduce(function (s, p) { return s + (p.a === k || p.b === k ? p.score : 0); }, 0) / Math.max(1, n - 1); });
    var frames = FRAMES.map(function (f) {
      var who = f.b.map(function (br) { return people.map(function (x, k) { return [x.pillars.year.branch, x.pillars.day.branch].indexOf(br) >= 0 ? k : -1; }).filter(function (k) { return k >= 0; }); });
      var complete = who.every(function (w) { return w.length; });
      var members = {}; who.forEach(function (w) { w.forEach(function (k) { members[k] = 1; }); });
      return complete && Object.keys(members).length >= 2 ? { cn: f.cn, elem: f.e, elemEn: C.ELEM_EN[f.e], members: Object.keys(members).map(Number) } : null;
    }).filter(Boolean);
    var clashes = [];
    for (i = 0; i < n; i++) for (j = i + 1; j < n; j++) ['year', 'day'].forEach(function (k) {
      var l = branchLink(people[i].pillars[k].branch, people[j].pillars[k].branch);
      if (l && (l.kind === 'clash' || l.kind === 'harm')) clashes.push({ a: i, b: j, kind: l.kind, cn: l.cn, pillar: k });
    });
    var shares = [0, 1, 2, 3, 4].map(function (e) { return people.reduce(function (s, x) { return s + x.deep.shares[e]; }, 0) / n; });
    var order = shares.map(function (v, e) { return e; }).sort(function (x, y) { return shares[y] - shares[x]; });
    // Who in the group is fed by it: the average share of each person's favourable elements across everyone else.
    var fed = people.map(function (x, k) {
      var others = people.filter(function (y, m) { return m !== k; });
      return Math.round(others.reduce(function (s, y) { return s + avgShare(y.deep, x.deep.favourable) - avgShare(y.deep, x.deep.unfavourable || []); }, 0) / Math.max(1, others.length));
    });
    var connector = tot.indexOf(Math.max.apply(null, tot));
    var sorted = pairs.slice().sort(function (x, y) { return y.score - x.score; });
    return { type: type, people: people.map(function (x) { return x.name; }), pairs: pairs, avg: tot, connector: connector,
      best: sorted.slice(0, 2), worst: sorted.slice(-2).reverse().filter(function (p) { return p.score < 1; }),
      frames: frames, clashes: clashes, shares: shares, strongest: order[0], weakest: order[4], fed: fed };
  }

  var ELEM_PLAIN = ['growth, plans and encouragement', 'warmth, enthusiasm and affection',
    'stability, reliability and patience', 'structure, decisiveness and keeping promises',
    'calm, adaptability and emotional depth'];
  // Everyday shared activities that bring an element into a relationship.
  var ELEM_ACT = ['time outdoors among trees and greenery, learning something new together',
    'sunshine, lively outings with friends, warm lighting and colours at home',
    'cooking and eating at home together, gardening, keeping steady shared routines',
    'tidying and planning together, music, clear agreements kept on both sides',
    'walks by water, quiet unhurried conversation, rest and good sleep'];
  var GOD_PLAIN = {
    '比肩': 'an equal and companion — easy understanding, side by side',
    '劫财': 'a lively equal — stimulating, sometimes competitive',
    '食神': 'someone you enjoy and relax with — easy, playful company',
    '伤官': 'someone who brings out your expressive, unconventional side',
    '偏财': 'someone exciting and generous, a little unpredictable',
    '正财': 'someone steady and loyal whom you care for and provide for',
    '七杀': 'someone intense and magnetic who challenges you',
    '正官': 'someone dependable who brings structure and respect',
    '偏印': 'an unconventional, thoughtful influence — deep but at times distant',
    '正印': 'a nurturing, protective presence who looks after you'
  };
  // 紅鸞 counts back from 卯 by the year branch; 天喜 sits opposite it.
  /** The twelve areas for one solar month: the month pillar read the way areasYear reads a year pillar. */
  function areasMonth(user, mp) {
    var p = user.pillars, dm = p.day.stem;
    var a = { pillar: mp, stemGod: C.tenGod(dm, mp.stem), months: [],
      hidden: C.HIDDEN[mp.branch].map(function (h) { return { stem: C.STEMS[h], god: C.tenGod(dm, h) }; }),
      harms: fourHarms(p, mp.branch), stars: branchStars(p, mp.branch) };
    return areasYear(user, a).map(function (x) {
      x.plain = x.plain.replace(/\byear\b/g, 'month').replace(/\bYear\b/g, 'Month');
      return x;
    });
  }

  function romanceStars(yb) { var hl = mod(3 - yb, 12); return { hongLuan: hl, tianXi: mod(hl + 6, 12) }; }
  function peachOf(p) {
    return [PEACH[triadKey(p.year.branch)], PEACH[triadKey(p.day.branch)]].filter(function (v, i, a) { return a.indexOf(v) === i; });
  }
  // How two branches relate: the strongest single relation, best first, then the frictions.
  function branchLink(x, y) {
    if (SIX_UNION[x] === y) return { kind: 'union', cn: C.BRANCHES[x] + C.BRANCHES[y] + ' 六合' };
    if (x !== y && THREE_HARMONY_SET(x).indexOf(y) >= 0) return { kind: 'triad', cn: C.BRANCHES[x] + C.BRANCHES[y] + ' 三合' };
    if (SIX_CLASH[x] === y) return { kind: 'clash', cn: C.BRANCHES[x] + C.BRANCHES[y] + ' 沖' };
    if (SIX_HARM[x] === y) return { kind: 'harm', cn: C.BRANCHES[x] + C.BRANCHES[y] + ' 害' };
    if ((x === y && SELF_PUNISH.indexOf(x) >= 0) ||
        (x !== y && PUNISH_GROUPS.some(function (g) { return g.set.indexOf(x) >= 0 && g.set.indexOf(y) >= 0; }))) {
      return { kind: 'punish', cn: C.BRANCHES[x] + C.BRANCHES[y] + ' 刑' };
    }
    if (SIX_DESTRUCTION[x] === y) return { kind: 'destruction', cn: C.BRANCHES[x] + C.BRANCHES[y] + ' 破' };
    if (x === y) return { kind: 'same', cn: C.BRANCHES[x] + C.BRANCHES[y] };
    return null;
  }
  function THREE_HARMONY_SET(b) {
    var t = THREE_UNION.filter(function (u) { return u.set.indexOf(b) >= 0; })[0];
    return t ? t.set : [];
  }
  // Average share of a set of elements in a chart, in percent.
  function avgShare(D, elems) {
    if (!elems.length) return 0;
    return elems.reduce(function (s, e) { return s + D.shares[e]; }, 0) / elems.length;
  }

  /*
   * One person's desire and intimacy, read from the chart: drive (Fire, Peach Blossom, the output gods 食神/伤官 and the
   * Day Master's strength for stamina), who initiates (a yang Day Master leads, a yin one responds), pace (the dominant
   * element), what arouses and what cools them, the touch and setting that suit them, and their best hours of the day
   * (the double-hours of their favourable elements, kept to morning and evening). Frank and specific, never graphic.
   */
  var DESIRE_ELEM = [
    { pace: 'quick to warm and keen on spontaneity; build-up can be short but should feel playful',
      arouses: 'novelty and play — a new place, a surprise, being admired and encouraged, laughter before closeness',
      cools: 'routine, being pressured or rushed into a fixed script, and criticism of their ideas',
      touch: 'playful, exploratory touch; a light back or shoulder massage that turns into something more',
      setting: 'fresh air and green — an open window, plants, a weekend away or a different room',
      hours: 'early morning (05:00–09:00)' },
    { pace: 'fast and intense, but needs the fire kept fed — passion flares quickly and fades if ignored',
      arouses: 'open desire and admiration — eye contact, compliments on how they look, being wanted out loud, attractive clothes and lighting',
      cools: 'coldness, indifference, being ignored or criticised just before closeness',
      touch: 'warm, confident touch; kissing and closeness face to face; candlelight on skin',
      setting: 'warm low light, candles, red or pink fabrics, a warm room',
      hours: 'late morning to midday (09:00–13:00) or a lively evening' },
    { pace: 'slow to warm and needs a long, unhurried build-up and plenty of foreplay; once comfortable, very steady',
      arouses: 'comfort and security — a good meal together, being looked after, reassurance, familiar rituals',
      cools: 'rushing, insecurity, mess and worries left unspoken',
      touch: 'long, slow full-body massage with warm oil (sandalwood or vanilla), cuddling before anything else',
      setting: 'a tidy, comfortable bed, soft throws, warm earthy colours',
      hours: 'after a relaxed meal; the early evening (19:00–21:00)' },
    { pace: 'considered rather than spontaneous; enjoys anticipation — knowing in advance that time together is planned',
      arouses: 'respect, quality and care — clean sheets, a fresh scent, a thoughtful gift, being appreciated for what they do',
      cools: 'sloppiness, crude remarks, untidiness and broken promises',
      touch: 'precise, attentive touch; taking time over the neck, hands and back',
      setting: 'clean and uncluttered, white or silver tones, a fresh scent such as white musk or lily',
      hours: 'late afternoon to early evening (15:00–19:00)' },
    { pace: 'slow and deep; needs emotional connection before physical closeness, and lingering afterwards',
      arouses: 'emotional closeness and a little mystery — quiet talk, whispered words, being understood, a bath or shower together',
      cools: 'pressure, emotional distance, arguments left unresolved, bright harsh light',
      touch: 'slow, flowing, gentle touch; holding and stroking rather than hurry; staying close afterwards',
      setting: 'dim or dark, a bath or warm water, soft music, deep blue or black fabrics',
      hours: 'late night (21:00–01:00)' }
  ];
  var GOD_DESIRE = {
    '食神': 'enjoys pleasure for its own sake and is relaxed and sensual about it',
    '伤官': 'is adventurous and expressive, likes to try new things and to talk about what they want',
    '七杀': 'enjoys intensity, and is drawn to a partner who is confident and takes the lead',
    '正官': 'values privacy, trust and commitment first; closeness follows respect',
    '偏印': 'needs a mental and emotional connection before desire switches on',
    '正印': 'responds to tenderness, care and feeling safe',
    '偏财': 'is generous and spontaneous, enjoys spoiling and being spoiled',
    '正财': 'is loyal and steady, shows desire through consistent attention',
    '比肩': 'wants an equal partnership in closeness — give and take, neither leading all the time',
    '劫财': 'can be competitive and intense, enjoys playful challenge'
  };
  /*
   * One adult's sexual profile, read from the chart: libido (Fire, Peach Blossom 咸池, the output gods 食神/伤官, Day
   * Master strength), sexual style and what turns them on or off (the strongest element), whether they lead or follow
   * in bed (yang Day Master and the self/output gods lead; resource and officer gods follow), how vocal they are (食伤
   * talk, 官印 keep it private), foreplay needs and stamina. Frank about sex; never a description of acts or anatomy.
   */
  var SEX_ELEM = [
    { style: 'playful and experimental — likes variety, laughter and trying something new',
      on: 'novelty: a new place or a new idea, flirting through the day, being told they are desirable, a little challenge',
      off: 'sex that has become the same routine, being rushed or pressured, criticism',
      foreplay: 'a moderate build-up that feels playful rather than scripted' },
    { style: 'passionate and visual — intense, spontaneous, and turned on by being wanted',
      on: 'being openly desired: eye contact, compliments on their body, lingerie or attractive clothes, warm light, spontaneity',
      off: 'coldness, indifference, criticism of their looks, sex that feels like a duty',
      foreplay: 'a short build-up is fine, but heat has to be there from the start' },
    { style: 'sensual and slow — touch-led, comfort-seeking, steady once relaxed',
      on: 'being pampered: a long massage, a warm bed, a good meal first, slow undressing, feeling secure',
      off: 'rushing, an untidy room, worries left unspoken, feeling used',
      foreplay: 'a long, unhurried build-up — plenty of foreplay and touch before sex' },
    { style: 'controlled and discerning — reserved at first, intense once trust and anticipation are there',
      on: 'anticipation and quality: knowing in advance that the night is planned, clean sheets, a fresh scent, respect and appreciation',
      off: 'crude remarks, sloppiness, an untidy space, broken promises',
      foreplay: 'a deliberate build-up; anticipation through the day counts as foreplay' },
    { style: 'deep and emotional — sex is about merging, and connection comes first',
      on: 'emotional closeness: talking first, whispered words, dim light or darkness, a bath or shower together, tenderness',
      off: 'pressure, emotional distance, an argument left unresolved, harsh light',
      foreplay: 'a slow, emotionally connected build-up, and staying close afterwards' }
  ];
  function sexualProfile(x) {
    var D = x.deep, p = x.pillars, dm = p.day.stem, q = intimacyProfile(x);
    var top = D.shares.indexOf(Math.max.apply(null, D.shares)), el = SEX_ELEM[top];
    var gods = {};
    [p.year.stem, p.month.stem, p.hour.stem].concat([p.year, p.month, p.day, p.hour].map(function (r) { return C.HIDDEN[r.branch][0]; }))
      .forEach(function (s) { var g = C.tenGod(dm, s).cn; gods[g] = (gods[g] || 0) + 1; });
    var g = function (k) { return gods[k] || 0; };
    var lead = (C.STEM_YIN[dm] === 0 ? 1 : -0.5) + 0.5 * (g('比肩') + g('劫财') + g('伤官')) - 0.5 * (g('正印') + g('偏印') + g('正官'));
    var vocal = g('食神') + g('伤官') - g('正官') - g('正印');
    var peachSelf = D.stars.some(function (s) { return s.key === 'peach' && (s.at.indexOf('Day') >= 0 || s.at.indexOf('Hour') >= 0); });
    var libido = q.level === 'high' ? 'High' : q.level === 'moderate' ? 'Moderate' : 'Lower';
    return {
      name: x.name, element: C.ELEM_EN[top], level: q.level, lead: lead,
      libido: libido + ' libido — ' + (q.level === 'high' ? 'wants sex often and feels its absence quickly' : q.level === 'moderate' ? 'a steady appetite that rises with closeness'
        : 'desire comes when the mood and connection are right, rather than on its own') + ' (' + q.drivePlain.replace(/^[^(]*\(/, '').replace(/\)\.$/, '') + ').',
      style: upper1(el.style) + '.',
      on: upper1(el.on) + '.', off: upper1(el.off) + '.', foreplay: upper1(el.foreplay) + '.',
      role: lead >= 1 ? 'Tends to lead in bed — likes to initiate and set the pace.' : lead <= -0.5 ? 'Tends to follow in bed — enjoys a partner who takes the lead and sets the pace.'
        : 'Switches between leading and following, depending on the mood.',
      intensity: g('七杀') ? 'Enjoys intensity and a strong, confident partner (七杀).' : '',
      voice: vocal >= 1 ? 'Expressive — enjoys talking about sex, saying what they want, and hearing it.' : vocal <= -1 ? 'Private — prefers to show rather than say; needs trust before talking about sex.'
        : 'Talks about sex when asked, more easily in a relaxed moment than in the moment itself.',
      magnetism: peachSelf ? 'Strong sexual magnetism: Peach Blossom (咸池) sits close to the self, so being desired matters a great deal to them.' : '',
      stamina: q.stamina, hours: q.hours
    };
    function upper1(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
  }
  // Age in whole years on a date, from the birth record.
  function ageOn(b, t) { return t.getFullYear() - b.y - ((t.getMonth() + 1 < b.m || (t.getMonth() + 1 === b.m && t.getDate() < b.d)) ? 1 : 0); }

  function intimacyProfile(x) {
    var D = x.deep, p = x.pillars, dm = p.day.stem;
    var top = D.shares.indexOf(Math.max.apply(null, D.shares)), el = DESIRE_ELEM[top];
    // The strongest ten god among the visible stems and the branches' main qi.
    var gods = {};
    [p.year.stem, p.month.stem, p.hour.stem].concat([p.year, p.month, p.day, p.hour].map(function (q) { return C.HIDDEN[q.branch][0]; }))
      .forEach(function (s) { var g = C.tenGod(dm, s).cn; gods[g] = (gods[g] || 0) + 1; });
    var mainGod = Object.keys(gods).filter(function (g) { return GOD_DESIRE[g]; }).sort(function (u, v) { return gods[v] - gods[u]; })[0];
    var peach = D.stars.some(function (s) { return s.key === 'peach'; });
    var output = (gods['食神'] || 0) + (gods['伤官'] || 0);
    var drive = D.shares[1] / 10 + (peach ? 1 : 0) + output * 0.5 + (D.strong ? 0.5 : -0.5);
    var level = drive >= 3.5 ? 'high' : drive >= 2 ? 'moderate' : 'gentle';
    var yang = C.STEM_YIN[dm] === 0;
    // Favourable-element hours; a weaker Day Master tires late, so late night drops out when there is another choice.
    var hoursList = D.favourable.map(function (e) { return DESIRE_ELEM[e].hours; }).filter(function (v, i, arr) { return arr.indexOf(v) === i; });
    if (!D.strong && hoursList.length > 1) hoursList = hoursList.filter(function (h) { return h.indexOf('late night') < 0; });
    hoursList = hoursList.slice(0, 2);
    return {
      hoursList: hoursList,
      name: x.name, level: level, drive: Math.round(drive * 10) / 10, element: C.ELEM_EN[top], yang: yang,
      drivePlain: (level === 'high' ? 'Strong desire' : level === 'moderate' ? 'Moderate, steady desire' : 'Gentle desire that needs the right mood') +
        ' (Fire ' + D.shares[1] + '%' + (peach ? ', Peach Blossom' : '') + (output ? ', ' + output + ' output star' + (output > 1 ? 's' : '') + ' 食傷' : '') + ').',
      initiates: yang ? 'tends to initiate directly and likes to be asked plainly' : 'tends to respond rather than initiate, and likes to be invited and courted',
      pace: el.pace, arouses: el.arouses, cools: el.cools, touch: el.touch, setting: el.setting,
      hours: hoursList.join(' or '),
      god: mainGod ? x.name + ' ' + GOD_DESIRE[mainGod] + ' (' + mainGod + ').' : '',
      stamina: D.strong ? 'Good stamina — can enjoy longer, more energetic closeness.' :
        'Tires more easily — closeness works best when rested, earlier in the evening rather than late, and without pressure to perform.'
    };
  }

  function compatibility(a, b, opts) {
    opts = opts || {};
    var type = opts.type || 'partner', partner = type === 'partner';
    var A = a.deep, B = b.deep, pa = a.pillars, pb = b.pillars;
    var na = a.name, nb = b.name, items = [], intimacy = [], score = 0;
    function add(list, o) { list.push(o); return o; }
    var daily = partner ? 'home life' : ROLE[type] ? 'working together' : 'day-to-day dealings';

    // 1. The two Day Masters: each person's core nature.
    var da = pa.day.stem, db = pb.day.stem, ea = A.dayMasterElem, eb = B.dayMasterElem, dm;
    if (STEM_UNION[da] === db) {
      score += 2;
      dm = { tone: 'good', plain: 'There is a natural pull between you: your core natures combine (' + C.STEMS[da] + C.STEMS[db] +
        ' 天干五合), one of the classic signs of a strong bond.', todo: 'Keep the pull alive with shared goals and shared routines.' };
    } else if (STEM_CLASH[da] === db) {
      score -= 2;
      dm = { tone: 'caution', plain: 'Your core natures pull in opposite directions (' + C.STEMS[da] + C.STEMS[db] +
        ' 天干相冲): different pace, different priorities.', todo: 'Agree who leads in which area, and let go of winning every decision.' };
    } else if (ea === eb) {
      score += 1;
      dm = { tone: 'good', plain: 'You share the same element (' + C.ELEM_EN[ea] + '), so you understand each other easily — but you can end up competing.',
        todo: 'Give each person an area where they lead and the other cheers them on.' };
    } else if (C.produces(ea, eb) || C.produces(eb, ea)) {
      var giver = C.produces(ea, eb) ? a : b, taker = giver === a ? b : a;
      score += 1;
      dm = { tone: 'good', plain: giver.name + ' naturally supports and nurtures ' + taker.name + ' (' + C.ELEM_EN[giver.deep.dayMasterElem] +
        ' feeds ' + C.ELEM_EN[taker.deep.dayMasterElem] + ').',
        todo: taker.name + ' should show appreciation and give back in other ways; ' + giver.name + ' should watch for running on empty.' };
    } else {
      var boss = C.controls(ea, eb) ? a : b, other = boss === a ? b : a;
      var holds = other.deep.strong;
      score += holds ? 0 : -1;
      dm = { tone: holds ? 'mixed' : 'caution', plain: boss.name + ' tends to direct or press on ' + other.name + ' (' + C.ELEM_EN[boss.deep.dayMasterElem] +
        ' controls ' + C.ELEM_EN[other.deep.dayMasterElem] + '). ' + (holds ? other.name + '\'s chart is strong enough to take it, so it reads as healthy challenge.'
        : other.name + '\'s chart is on the weaker side, so it can feel like pressure.'),
        todo: boss.name + ' softens how advice and decisions are delivered; ' + other.name + ' keeps their own sources of support — friends, rest, interests.' };
    }
    dm.title = 'Your core natures'; dm.cn = '日主 ' + C.STEMS[da] + ' · ' + C.STEMS[db];
    add(items, dm);

    // 2. Does each chart supply what the other needs? (favourable elements, 用神)
    function supply(x, y) {
      var s = Math.round(avgShare(x.deep, y.deep.favourable) - avgShare(x.deep, y.deep.unfavourable));
      var needs = y.deep.favourable.slice(0, 2).map(function (e) { return C.ELEM_EN[e] + ' (' + ELEM_PLAIN[e] + ')'; }).join(' and ');
      var acts = ELEM_ACT[y.deep.favourable[0]];
      var o = { title: 'What ' + x.name + ' brings ' + y.name, cn: '用神 ' + y.deep.favourableCn.join(''), net: s };
      if (s >= 8) {
        score += 2; o.tone = 'good';
        o.plain = x.name + ' is rich in what ' + y.name + ' needs most — ' + needs + '. Being together tends to steady and lift ' + y.name + '.';
        o.todo = 'Lean on it: ' + y.name + ' can bring decisions and worries to ' + x.name + ', who is naturally good for them.';
      } else if (s >= 0) {
        score += 1; o.tone = 'mixed';
        o.plain = x.name + ' brings some of what ' + y.name + ' needs (' + needs + '), though not strongly.';
        o.todo = 'Add the missing qualities on purpose with shared activities: ' + acts + '.';
      } else {
        score -= 1; o.tone = 'caution';
        o.plain = x.name + '\'s chart leans towards elements that tire ' + y.name + ', without meaning to. ' + y.name + ' may feel drained after long stretches together.';
        o.todo = y.name + ' needs regular time to recharge alone; together, choose activities that restore ' + y.name + ': ' + acts + '.';
      }
      return o;
    }
    add(items, supply(a, b)); add(items, supply(b, a));

    // 3. Day branches: the spouse palace, how daily life together feels.
    var dl = branchLink(pa.day.branch, pb.day.branch), dayItem = { title: partner ? 'Living together' : 'Day to day', cn: '日支 ' + C.BRANCHES[pa.day.branch] + ' · ' + C.BRANCHES[pb.day.branch] };
    var DAY_TEXT = {
      union: [2, 'good', 'Your ' + daily + ' fit together easily (' + (dl && dl.cn) + ').', 'Protect the easy routines you build; they are the backbone of the relationship.'],
      triad: [1, 'good', 'You work well as a team in ' + daily + ' (' + (dl && dl.cn) + ').', 'Take on shared projects — you do better together than apart.'],
      clash: [-2, 'caution', 'Friction in ' + daily + ' (' + (dl && dl.cn) + '): different routines and a strong need for personal space.',
        'Build in personal space and separate routines, and agree ground rules for shared matters before they become arguments.'],
      harm: [-1, 'caution', 'Quiet misunderstandings (' + (dl && dl.cn) + '): small hurts can build up unsaid.', 'Say things plainly rather than assuming; check in regularly.'],
      punish: [-1, 'caution', 'The same disagreements tend to come back (' + (dl && dl.cn) + ').', 'When an argument repeats, solve the underlying issue rather than the incident.'],
      destruction: [-1, 'mixed', 'Small cracks (' + (dl && dl.cn) + '): plans can come undone over small things.', 'Follow through on small promises; they matter more than usual.'],
      same: [1, 'mixed', 'Very similar habits in ' + daily + ' (' + (dl && dl.cn) + ').', 'Similar is comfortable; plan some variety so things do not go flat.']
    };
    if (dl) {
      var dt = DAY_TEXT[dl.kind]; score += dt[0];
      dayItem.tone = dt[1]; dayItem.plain = dt[2]; dayItem.todo = dt[3];
    } else {
      dayItem.tone = 'mixed'; dayItem.plain = 'Neither a special bond nor a clash in ' + daily + ' — it is what you make of it.';
      dayItem.todo = 'Create shared routines deliberately.';
    }
    add(items, dayItem);

    // 4. Year branches: families and social circles.
    var yl = branchLink(pa.year.branch, pb.year.branch);
    if (yl && yl.kind !== 'same') {
      var good = yl.kind === 'union' || yl.kind === 'triad';
      score += good ? 1 : yl.kind === 'clash' ? -1 : 0;
      add(items, { title: ROLE[type] ? 'Your wider circles' : 'Families and friends', cn: '年支 ' + yl.cn, tone: good ? 'good' : 'caution',
        plain: good ? 'Your families and social circles tend to get on.' : 'Your families or social circles may not mix easily.',
        todo: good ? 'Include each other\'s families and friends — it strengthens the bond.' : 'Keep family matters calm and separate where needed; do not take sides in family disputes.' });
    }

    // 5. How each experiences the other: the partner's Day Master as a ten god.
    var ga = C.tenGod(da, db), gb = C.tenGod(db, da);
    add(items, { title: 'How you see each other', cn: ga.cn + ' · ' + gb.cn, tone: 'mixed',
      plain: na + ' experiences ' + nb + ' as ' + GOD_PLAIN[ga.cn] + '. ' + nb + ' experiences ' + na + ' as ' + GOD_PLAIN[gb.cn] + '.',
      todo: 'Knowing this helps you read each other\'s reactions kindly.' });

    // 5b. Work and money roles: the role reading.
    if (ROLE[type]) { var rl = roleLens(a, b, type); rl.items.forEach(function (x) { x.role = true; add(items, x); }); score += rl.score; }

    // 6. Attraction across the charts (partner only): Peach Blossom, romance stars, spouse star.
    var attraction = [];
    if (partner) {
      var allB = [pb.year.branch, pb.month.branch, pb.day.branch, pb.hour.branch];
      var allA = [pa.year.branch, pa.month.branch, pa.day.branch, pa.hour.branch];
      if (peachOf(pa).some(function (x) { return allB.indexOf(x) >= 0; })) attraction.push(nb + ' carries ' + na + '\'s Peach Blossom (桃花)');
      if (peachOf(pb).some(function (x) { return allA.indexOf(x) >= 0; })) attraction.push(na + ' carries ' + nb + '\'s Peach Blossom (桃花)');
      var ra = romanceStars(pa.year.branch), rb = romanceStars(pb.year.branch);
      if (pb.day.branch === ra.hongLuan || pb.day.branch === ra.tianXi || pa.day.branch === rb.hongLuan || pa.day.branch === rb.tianXi) {
        attraction.push('a romance star (紅鸞/天喜) links your charts');
      }
      // Spouse star, classical convention: Wealth for a man, Officer for a woman.
      function spouseElem(x) { var de = x.deep.dayMasterElem; return x.gender === 'M' ? mod(de + 2, 5) : mod(de + 3, 5); }
      if (B.dayMasterElem === spouseElem(a)) attraction.push(nb + ' is ' + na + '\'s classical spouse star');
      if (A.dayMasterElem === spouseElem(b)) attraction.push(na + ' is ' + nb + '\'s classical spouse star');
      score += Math.min(3, attraction.length);
      add(items, { title: 'Attraction', cn: '桃花 紅鸞 夫妻星', tone: attraction.length ? 'good' : 'mixed',
        plain: attraction.length ? 'Classical markers of attraction between you: ' + attraction.join('; ') + '.'
          : 'No classical attraction markers link your charts — closeness here grows from friendship and shared life more than instant spark.',
        todo: attraction.length ? 'Attraction is a gift; protect it with attention and time alone together.' : 'Invest in shared experiences — they build the spark over time.' });
    }

    // 7. Intimacy (partner, opt-in): warmth, tenderness, each person's way of feeling close.
    if (partner && opts.intimacy) {
      var fire = (A.shares[1] + B.shares[1]) / 2, water = (A.shares[4] + B.shares[4]) / 2;
      add(intimacy, fire >= 26 && water <= 15
        ? { title: 'Warmth and passion', tone: 'mixed', plain: 'Together you run warm (Fire ' + Math.round(fire) + '%, Water ' + Math.round(water) + '%): strong passion that can flare and cool quickly.',
            todo: 'Keep warmth steady with small daily affection rather than only big moments, and allow cool-down time after arguments.' }
        : water >= 26 && fire <= 15
        ? { title: 'Warmth and passion', tone: 'mixed', plain: 'Together you run deep and tender (Water ' + Math.round(water) + '%, Fire ' + Math.round(fire) + '%), but the spark can fade into routine.',
            todo: 'Bring in novelty and play — new places, surprises, time set aside just for the two of you.' }
        : { title: 'Warmth and passion', tone: 'good', plain: 'Warmth and tenderness are in reasonable balance between you (Fire ' + Math.round(fire) + '%, Water ' + Math.round(water) + '%).',
            todo: 'Keep both alive: affection you show, and time to talk openly.' });
      if (dl && dl.kind === 'union') add(intimacy, { title: 'Physical ease', tone: 'good', plain: 'Your spouse palaces combine — physical closeness tends to come easily.', todo: 'Protect unhurried time together; do not let schedules crowd it out.' });
      if (dl && dl.kind === 'clash') add(intimacy, { title: 'Chemistry with friction', tone: 'caution', plain: 'Strong chemistry, but closeness can swing with your arguments.', todo: 'Make up properly after conflict — talk it through rather than using closeness to skip the conversation.' });
      if (dl && (dl.kind === 'harm' || dl.kind === 'punish')) add(intimacy, { title: 'Unspoken needs', tone: 'caution', plain: 'Your needs may differ more than either of you says.', todo: 'Talk openly and kindly about what each of you enjoys and needs; ask rather than guess.' });
      // Each person's way of feeling close, from their strongest element.
      var STYLE = ['shared plans and encouragement — growing together', 'warm words, touch and open affection',
        'steady presence and practical acts of care', 'reliability and kept promises; affection shown by doing',
        'emotional depth, reassurance and gentle attention'];
      [a, b].forEach(function (x) {
        var top = x.deep.shares.indexOf(Math.max.apply(null, x.deep.shares));
        var peachClose = x.deep.stars.some(function (s) { return s.key === 'peach' && (s.at.indexOf('Day') >= 0 || s.at.indexOf('Hour') >= 0); });
        var reserved = x.deep.stars.some(function (s) { return s.key === 'lonely' || s.key === 'widow'; });
        add(intimacy, { title: 'What helps ' + x.name + ' feel close', tone: 'mixed',
          plain: x.name + ' feels loved through ' + STYLE[top] + ' (' + C.ELEM_EN[top] + ' is strongest in their chart).' +
            (peachClose ? ' Their chart carries Peach Blossom close to the self, so attention and romance matter a lot to them.' : '') +
            (reserved ? ' Their chart also carries a solitary star, so they open up slowly and need patience.' : ''),
          todo: 'Show affection in this way, not only in your own.' });
      });
    }

    // 7b. Desire and intimacy in detail (partner, opt-in): each person's profile, then how the two fit.
    var desire = null;
    if (partner && opts.intimacy) {
      var qa = intimacyProfile(a), qb = intimacyProfile(b), couple = [];
      var LV = { gentle: 0, moderate: 1, high: 2 }, gap = LV[qa.level] - LV[qb.level];
      var hi = gap > 0 ? qa : qb, lo = gap > 0 ? qb : qa;
      couple.push(gap === 0
        ? { title: 'Matching desire', tone: 'good', plain: 'Your levels of desire are similar (' + qa.level + '), so frequency is rarely a source of friction.',
            todo: 'Protect it: keep regular time for each other, and talk if either of you notices it slipping.' }
        : { title: 'Different levels of desire', tone: Math.abs(gap) > 1 ? 'caution' : 'mixed',
            plain: hi.name + '\'s desire runs higher (' + hi.level + ') than ' + lo.name + '\'s (' + lo.level + '). Unspoken, this becomes pressure on one side and rejection on the other.',
            todo: 'Agree a rhythm together — some planned evenings plus room for spontaneity. ' + hi.name + ' initiates warmly and takes a "not tonight" without sulking; ' +
              lo.name + ' says what would put them in the mood (see their profile). Daily affectionate touch with no expectation keeps you close in between.' });
      couple.push(qa.yang === qb.yang
        ? (qa.yang ? { title: 'Who initiates', tone: 'mixed', plain: 'You both like to take the lead, which can turn into a tussle over who sets the pace.',
              todo: 'Take turns leading — one evening each — and say so openly; it adds anticipation.' }
            : { title: 'Who initiates', tone: 'caution', plain: 'You both tend to wait to be asked, so closeness can quietly drift.',
              todo: 'Agree that one of you will invite, or plan time together in advance so neither has to.' })
        : { title: 'Who initiates', tone: 'good', plain: (qa.yang ? qa : qb).name + ' naturally initiates; ' + (qa.yang ? qb : qa).name + ' prefers to be invited.',
            todo: (qa.yang ? qa : qb).name + ' invites clearly and warmly rather than assuming; ' + (qa.yang ? qb : qa).name + ' signals interest so the invitation feels welcome.' });
      var fast = function (q) { return q.element === 'Wood' || q.element === 'Fire'; };
      if (fast(qa) !== fast(qb)) {
        var f = fast(qa) ? qa : qb, s = f === qa ? qb : qa;
        couple.push({ title: 'Pace', tone: 'mixed', plain: f.name + ' warms up quickly; ' + s.name + ' needs a slower build-up.',
          todo: 'Start at ' + s.name + '\'s pace — ' + s.touch.split(';')[0] + ' — and let ' + f.name + '\'s energy take over once ' + s.name + ' is relaxed. Linger afterwards.' });
      } else {
        couple.push({ title: 'Pace', tone: 'good', plain: 'You warm up at a similar pace (' + qa.element + ' and ' + qb.element + ').',
          todo: fast(qa) ? 'Keep novelty and spontaneity coming; avoid letting it become routine.' : 'Give yourselves unhurried time; do not squeeze closeness into the end of a tiring day.' });
      }
      couple.push({ title: 'Setting the scene', tone: 'good', plain: 'For ' + qa.name + ': ' + qa.setting + '. For ' + qb.name + ': ' + qb.setting + '.',
        todo: 'Combine them: ' + qa.setting.split(',')[0] + ', with ' + qb.setting.split(',')[0] + '. Phones away, the room warm, and no work talk.' });
      var shared = qa.hoursList.filter(function (h) { return qb.hoursList.indexOf(h) >= 0; });
      couple.push({ title: 'Best time of day', tone: shared.length ? 'good' : 'mixed',
        plain: qa.name + ' is most receptive ' + qa.hours + '; ' + qb.name + ' ' + qb.hours + '.',
        todo: shared.length ? 'You share ' + shared.join(' and ') + ' — make that your time together. Avoid closeness when either of you is exhausted.'
          : 'Your best hours differ, so alternate: one evening at ' + qa.name + '\'s time, the next at ' + qb.name + '\'s. Avoid closeness when either of you is exhausted.' });
      desire = { profiles: [qa, qb], couple: couple };
    }

    // 7c. Sexual compatibility (partner, opt-in, both people 18 or over): frank about sex, never graphic.
    var sexual = null, today = new Date();
    if (partner && opts.intimacy && ageOn(a.birth, today) >= 18 && ageOn(b.birth, today) >= 18) {
      var sa = sexualProfile(a), sb = sexualProfile(b), sx = [];
      var fireAvg2 = (A.shares[1] + B.shares[1]) / 2;
      var chem = attraction.length + (dl ? ({ union: 2, triad: 1, clash: 1, same: 0.5, harm: -1, punish: -1, destruction: -0.5 }[dl.kind] || 0) : 0) +
        (fireAvg2 >= 22 ? 1 : fireAvg2 < 12 ? -1 : 0);
      var chemLevel = chem >= 4 ? 'Strong' : chem >= 2 ? 'Good' : 'Needs building';
      sx.push({ title: 'Sexual chemistry — ' + chemLevel, tone: chem >= 4 ? 'good' : chem >= 2 ? 'mixed' : 'caution',
        plain: (attraction.length ? 'Physical attraction markers link your charts (' + attraction.length + '). ' : 'No classical attraction markers link your charts. ') +
          (dl && dl.kind === 'union' ? 'Your spouse palaces combine — sex tends to feel natural and easy between you. ' :
           dl && dl.kind === 'clash' ? 'Your spouse palaces clash — strong physical heat, often strongest after an argument, but it can swing. ' :
           dl && (dl.kind === 'harm' || dl.kind === 'punish') ? 'Your spouse palaces rub — unspoken mismatches in what each wants in bed. ' : '') +
          'Fire, the element of sexual heat, averages ' + Math.round(fireAvg2) + '% across your charts.',
        todo: chem >= 4 ? 'The chemistry is there; protect it with regular time for sex that is not squeezed into the end of a tiring day.'
          : chem >= 2 ? 'Good foundations; keep it alive with novelty and by telling each other plainly what you enjoy.'
          : 'Chemistry here is built rather than given: see the counter-measures below, and give it time — it grows with trust and practice.' });
      var lv = { gentle: 0, moderate: 1, high: 2 }, gap2 = lv[sa.level] - lv[sb.level], hiS = gap2 > 0 ? sa : sb, loS = gap2 > 0 ? sb : sa;
      sx.push(gap2 === 0
        ? { title: 'Libido', tone: 'good', plain: 'Your sex drives are similar (' + sa.level + '), so how often you have sex is unlikely to become a fight.',
            todo: 'Keep a rhythm that suits you both, and say so if it drifts.' }
        : { title: 'Libido', tone: Math.abs(gap2) > 1 ? 'caution' : 'mixed',
            plain: hiS.name + ' wants sex more often (' + hiS.level + ') than ' + loS.name + ' (' + loS.level + '). Left unspoken, one feels rejected and the other pressured.',
            todo: 'Agree a baseline — for example set nights each week — and treat anything more as a bonus. ' + hiS.name + ' initiates warmly and accepts a no gracefully; ' +
              loS.name + ' suggests what would make sex appealing (see their profile). Closeness that does not end in sex still counts.' });
      var role = sa.lead >= 1 && sb.lead >= 1 ? { tone: 'mixed', plain: 'You both like to lead in bed.', todo: 'Take turns leading, and say whose night it is; the contrast keeps it interesting.' }
        : sa.lead <= -0.5 && sb.lead <= -0.5 ? { tone: 'caution', plain: 'You both prefer to follow, so sex can wait for an invitation neither gives.', todo: 'Decide who initiates this week, or plan nights in advance; leading can be learned and enjoyed.' }
        : { tone: 'good', plain: (sa.lead >= sb.lead ? sa : sb).name + ' tends to lead and ' + (sa.lead >= sb.lead ? sb : sa).name + ' to follow — a natural fit.',
            todo: (sa.lead >= sb.lead ? sa : sb).name + ' sets the pace but checks in; ' + (sa.lead >= sb.lead ? sb : sa).name + ' says what they want more of.' };
      role.title = 'Who leads in bed'; sx.push(role);
      var slow = function (s) { return s.element === 'Earth' || s.element === 'Water' || s.element === 'Metal'; };
      sx.push(slow(sa) === slow(sb)
        ? { title: 'Sexual style', tone: 'good', plain: 'Your styles are close: ' + sa.name + ' is ' + sa.style.toLowerCase().split(' — ')[0] + ', ' + sb.name + ' ' + sb.style.toLowerCase().split(' — ')[0] + '.',
            todo: slow(sa) ? 'Give sex time; long foreplay suits you both.' : 'Keep the spontaneity — and add new ideas before routine sets in.' }
        : { title: 'Sexual style', tone: 'mixed', plain: (slow(sa) ? sb : sa).name + ' is ' + (slow(sa) ? sb : sa).style.toLowerCase().split(' — ')[0] + '; ' + (slow(sa) ? sa : sb).name +
              ' is ' + (slow(sa) ? sa : sb).style.toLowerCase().split(' — ')[0] + '.',
            todo: 'Start at ' + (slow(sa) ? sa : sb).name + '\'s pace — a longer build-up and plenty of foreplay — then let ' + (slow(sa) ? sb : sa).name + '\'s heat take over.' });
      var quiet = [sa, sb].filter(function (s) { return /^Private/.test(s.voice); });
      sx.push({ title: 'Talking about sex', tone: quiet.length ? 'mixed' : 'good',
        plain: quiet.length ? quiet.map(function (s) { return s.name; }).join(' and ') + ' find' + (quiet.length > 1 ? '' : 's') + ' it hard to say what they want in bed.'
          : 'You can both talk about sex reasonably openly.',
        todo: quiet.length ? 'Use a private "yes / no / maybe" list: each of you marks it alone, then you compare only where you both said yes or maybe. Talk outside the bedroom, not in the moment.'
          : 'Keep talking — a short check-in now and then about what is working and what you would like more of.' });
      var counter = [];
      if (chem < 2 || Math.abs(gap2) > 0) {
        counter = [
          'Break the routine: a new place, a weekend away, or simply a different room or time of day.',
          'Warm the bedroom: candles or warm low light, red or pink fabrics, a scent of rose or ylang-ylang; keep work and phones out.',
          'Take the pressure off for a week: touch, massage and kissing with an agreement not to have sex — then let it build back up.',
          'Plan sex nights so desire has time to build through the day — a message in the afternoon counts as foreplay.',
          'Look after the basics: sleep, exercise and stress. If desire drops suddenly, or sex is painful or difficult, see a doctor — it is common and treatable.'
        ];
      }
      sexual = { profiles: [sa, sb], chemistry: chemLevel, items: sx, counter: counter };
    }

    // 8. Timing: both annual forecasts month by month.
    var year = opts.year || new Date().getFullYear(), timing = null;
    try {
      var fa = annualForecast(a, year), fb = annualForecast(b, year);
      var ra2 = romanceStars(pa.year.branch), rb2 = romanceStars(pb.year.branch);
      var pk = peachOf(pa).concat(peachOf(pb));
      var months = fa.months.map(function (m, k) {
        var mb = fb.months[k], br = C.BRANCHES.indexOf(m.pillar.charAt(1));
        var clashHome = SIX_CLASH[br] === pa.day.branch || SIX_CLASH[br] === pb.day.branch;
        var romance = partner && !clashHome && ([ra2.hongLuan, ra2.tianXi, rb2.hongLuan, rb2.tianXi].indexOf(br) >= 0 || pk.indexOf(br) >= 0);
        return { pillar: m.pillar, start: m.start, end: m.end, a: m.score, b: mb.score, sum: m.score + mb.score, clashHome: clashHome, romance: romance };
      });
      // Best and hardest are ranked within the year on the two scores together, as the annual forecast ranks its own
      // months: a chart whose whole year scores low still has better and worse stretches to choose between.
      var ranked = months.slice().sort(function (x, y) { return y.sum - x.sum; });
      ranked.slice(0, 3).forEach(function (m) { m.both = true; });
      ranked.slice(-2).forEach(function (m) { m.hard = true; });
      months.forEach(function (m) {
        m.plain = m.both ? 'One of your best months together — a time for joint plans and decisions.'
          : m.hard ? 'One of the harder months for the two of you' + (m.a < m.b - 1 ? ', mainly for ' + na : m.b < m.a - 1 ? ', mainly for ' + nb : '') +
            ' — be patient and avoid big joint decisions.'
          : 'An ordinary month for the two of you.';
        if (m.clashHome) m.plain += ' Expect more friction at home; give each other space.';
        if (m.romance) m.plain += ' A warm month for closeness — plan time together.';
      });
      timing = { year: year, pillarCn: fa.pillarCn, months: months,
        yearClash: [SIX_CLASH[fa.pillar.branch] === pa.day.branch ? na : null, SIX_CLASH[fa.pillar.branch] === pb.day.branch ? nb : null].filter(Boolean),
        yearRomance: partner && [ra2.hongLuan, ra2.tianXi, rb2.hongLuan, rb2.tianXi].indexOf(fa.pillar.branch) >= 0 };
    } catch (e) { timing = null; }

    // 9. Natal levels of attraction, desire and intimacy (partner only): the part of the picture the birth charts fix.
    //    Each is -2..+2 with its reasons; the Qimen plate of the month adds the part that moves.
    var natal = null;
    if (partner) {
      var fireAvg = (A.shares[1] + B.shares[1]) / 2, waterAvg = (A.shares[4] + B.shares[4]) / 2;
      var peachBoth = [A, B].filter(function (D) { return D.stars.some(function (s) { return s.key === 'peach'; }); }).length;
      var solitary = [a, b].filter(function (x) { return x.deep.stars.some(function (s) { return s.key === 'lonely' || s.key === 'widow'; }); });
      var clamp = function (x) { return Math.max(-2, Math.min(2, x)); };
      var att = clamp(attraction.length - 1 + (STEM_UNION[da] === db ? 1 : 0));
      var des = clamp((fireAvg >= 22 ? 1 : fireAvg < 12 ? -1 : 0) + (peachBoth === 2 ? 1 : peachBoth === 0 ? -1 : 0) + (dl && dl.kind === 'clash' ? 0.5 : 0));
      var intim = clamp((dl ? ({ union: 2, triad: 1, same: 0.5, clash: -1, harm: -1.5, punish: -1, destruction: -0.5 }[dl.kind] || 0) : 0) +
        (waterAvg < 10 ? -0.5 : 0) - 0.5 * solitary.length);
      natal = {
        attraction: { level: att, why: attraction.length ? attraction.join('; ') : 'no classical attraction markers link your charts' },
        desire: { level: des, why: 'Fire, the element of passion, averages ' + Math.round(fireAvg) + '% across your charts' +
          (peachBoth === 2 ? '; you both carry Peach Blossom' : peachBoth === 1 ? '; one of you carries Peach Blossom' : '; neither of you carries Peach Blossom') },
        intimacy: { level: intim, why: (dl ? 'your spouse palaces ' + ({ union: 'combine', triad: 'form a team', same: 'match', clash: 'clash', harm: 'harm each other',
            punish: 'punish each other', destruction: 'crack against each other' }[dl.kind]) : 'your spouse palaces are neutral to each other') +
          (waterAvg < 10 ? '; Water, the element of emotional depth, is low' : '') +
          (solitary.length ? '; ' + solitary.map(function (x) { return x.name; }).join(' and ') + (solitary.length > 1 ? ' open' : ' opens') +
            ' up slowly (solitary star)' : '') }
      };
    }

    var band = score >= 5 ? 'Naturally supportive' : score >= 1 ? 'Good, with some effort' : 'Needs deliberate care';
    var summary = band === 'Naturally supportive'
      ? 'Your charts support each other in several important ways. The work is mainly to protect what comes naturally.'
      : band === 'Good, with some effort'
      ? 'A workable match with real strengths and a few friction points. Knowing where the friction sits lets you handle it before it grows.'
      : 'Your charts ask more of you both than most. That is not a verdict on the relationship — it means the relationship does best with clear habits and deliberate care.';
    // The steps to strengthen the relationship: every caution first, then the strongest positives to lean on.
    var steps = items.filter(function (x) { return x.tone === 'caution'; }).concat(items.filter(function (x) { return x.tone === 'good'; }))
      .map(function (x) { return x.todo; }).filter(function (v, i, arr) { return arr.indexOf(v) === i; }).slice(0, 6);
    return { a: na, b: nb, type: type, score: score, band: band, summary: summary, items: items, intimacy: intimacy,
             attraction: attraction, natal: natal, desire: desire, sexual: sexual, steps: steps, timing: timing };
  }

  global.QPBazi = {
    compatibility: compatibility, group: group, roleLens: roleLens, ROLE: ROLE, AREAS: AREAS, AREA_ADVICE: AREA_ADVICE, AREA_ADVICE_NATAL: AREA_ADVICE_NATAL, areaResults: areaResults, areaLevel: areaLevel,
    areasNatal: areasNatal, areasYear: areasYear, areasMonth: areasMonth, branchStars: branchStars, SIX_UNION: SIX_UNION, STEM_UNION: STEM_UNION, areasRelations: areasRelations, areasTogether: areasTogether,
    analyse: analyse, stageOf: stageOf, findStars: findStars, activeStars: activeStars, starsOnBranch: starsOnBranch, personalStars: personalStars, STAR_USE: STAR_USE, findRelations: findRelations,
    assessStrength: assessStrength, diagnose: diagnose, monthCommander: monthCommander, COMMAND: COMMAND,
    STAGES: STAGES, STAR_META: STAR_META, DOMAIN_DEF: DOMAIN_DEF, TIAO_HOU: TIAO_HOU,
    SIX_DESTRUCTION: SIX_DESTRUCTION, HARM_KIND: HARM_KIND, fourHarms: fourHarms, timingHarms: timingHarms,
    annualForecast: annualForecast, nayinAssessment: nayinAssessment, nayinText: nayinText, nayinMatch: nayinMatch,
    NOBLEMAN: NOBLEMAN, ACADEMIC: ACADEMIC, TAIJI: TAIJI, PEACH: PEACH, HORSE: HORSE, triadKey: triadKey
  };
})(typeof window !== 'undefined' ? window : globalThis);
