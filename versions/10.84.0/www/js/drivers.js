/*
 * QiPath — the Four Drivers of a month (神 天 地 人).
 * A Qimen palace is read in four layers, the Spirit plate (神盤, the deity), the Heaven plate (天盤, the star and the heaven
 * stem), the Earth plate (地盤, the earth stem) and the Man plate (人盤, the door). For a goal, the month's Qimen chart gives
 * the palace that best serves it (QPExec's sector scoring on the month plate), and each layer answers one question:
 *   Spiritual  What unseen support can I draw on? (the deity, and the Ten God the month brings the person)
 *   Heaven     What timing and outside conditions must line up? (the star and heaven stem)
 *   Earth      What must I set in motion, and with what? (the earth stem: the ground and resources)
 *   Man        What must I do, decide or become, and whom must I engage? (the door)
 * Each answer is QiPath's own reading of the symbol, plus the month's best days for the goal and the direction to face.
 *
 * QPDrivers.month(user, { y, m, d }, goalId) -> { goal, palace, drivers: [4], days, monthPillar, tenGod }
 */
(function (global) {
  'use strict';
  var C = global.QPCore;
  var GOALS = [
    { id: 'wealth', act: 'wealth', label: 'Grow income or wealth', day: 'finance' },
    { id: 'career', act: 'career', label: 'Career move or promotion', day: 'seekpost' },
    { id: 'business', act: 'business', label: 'Business growth and sales', day: 'business' },
    { id: 'negotiate', act: 'negotiate', label: 'Close a negotiation or contract', day: 'contract' },
    { id: 'study', act: 'study', label: 'Learning or an exam', day: 'study' },
    { id: 'health', act: 'health', label: 'Health and energy', day: 'medical' },
    { id: 'love', act: 'love', label: 'Love and relationships', day: 'propose' },
    { id: 'clarity', act: 'clarity', label: 'Clarity on a decision', day: 'petition' },
    { id: 'courage', act: 'courage', label: 'Courage to act or speak up', day: 'nobles' },
    { id: 'forgive', act: 'forgive', label: 'Reconcile or let go', day: 'meeting' },
    { id: 'travel', act: 'travel', label: 'Travel or relocation', day: 'travel' }
  ];
  var DEITY = {
    '值符': ['Backing from above', 'A senior, an institution or a trusted authority is your unseen support. Ask openly for sponsorship and work within the rules.'],
    '腾蛇': ['Imagination — and its shadows', 'Your inner world is loud this month: ideas and worries both. Ground plans in facts, and do not act on anxiety.'],
    '太阴': ['Quiet help behind the scenes', 'Support comes discreetly: a private word, careful planning, a confidant. Prepare in private before you reveal.'],
    '六合': ['Partnerships and introductions', 'Help arrives through people and agreements. Ask for introductions, team up, and keep your word.'],
    '白虎': ['Pressure that forges', 'The month brings force and urgency. Channel it into decisive action; avoid fights you need not have.'],
    '玄武': ['What is hidden', 'Not everything is shown. Research, read the fine print, and guard against deception or leaks.'],
    '九地': ['Deep foundations', 'Support is slow and solid. Save, build reserves and work patiently; let roots grow before you push.'],
    '九天': ['Reach and ambition', 'The sky opens: aim high, be visible and expand. Boldness is rewarded if your groundwork holds.']
  };
  var STAR = {
    '天蓬': ['A bold, risky climate', 'Conditions favour daring moves but punish carelessness. Take calculated risks only, with limits set first.'],
    '天芮': ['Problems to learn from', 'The outside world shows you what is broken. Fix issues and learn; good for study, weak for big launches.'],
    '天冲': ['Swift momentum', 'Timing favours fast, decisive action. Move early in the month and do not over-plan.'],
    '天辅': ['Mentors and culture', 'The climate favours learning, advice and education. Find the teacher or the expert view.'],
    '天禽': ['Steady centre', 'Neutral, balanced conditions. Progress follows consistency more than luck.'],
    '天心': ['Planning and management', 'Conditions favour strategy, analysis and good management. Plan first; the plan carries you.'],
    '天柱': ['Criticism and resistance', 'Expect pushback and sharp words. Prepare your argument and do not take resistance personally.'],
    '天任': ['Slow, sure gains', 'The climate rewards patience and reliability — property, long projects, steady effort.'],
    '天英': ['Visibility and heat', 'Attention is on you. Good for promotion and presentation; keep your temper and your claims modest.']
  };
  var DOOR = {
    '开': ['Open and begin', 'Start it, meet the decision-maker, put the proposal on the table. Initiate rather than wait.'],
    '休': ['Rest and relate', 'Work through relationships and goodwill. Reach out, reconcile, recover; pace yourself.'],
    '生': ['Grow and earn', 'Focus on what compounds: sales, investment, health habits, a project that grows week by week.'],
    '伤': ['Compete and collect', 'Push through obstacles, collect what is owed, compete hard but fairly. Not a month for gentle diplomacy.'],
    '杜': ['Protect and prepare', 'Work quietly: research, protect your plans, fix weaknesses before going public.'],
    '景': ['Show and tell', 'Present, publish, market and be seen. Make the case with documents and visuals.'],
    '惊': ['Stay alert', 'Handle alarms and surprises calmly, take care with legal and communication risks, verify before acting.'],
    '死': ['End and clear', 'Close what is finished and clear the ground. Endings now make room for next month\'s start.']
  };
  var EARTH = {
    '甲': 'leadership you already have — step into it', '乙': 'flexibility and negotiation', '丙': 'energy, authority and visibility',
    '丁': 'ideas, documents and good timing', '戊': 'capital, assets and solid resources', '己': 'private plans and personal networks',
    '庚': 'obstacles and competitors to face squarely', '辛': 'mistakes to correct and details to fix', '壬': 'movement, flow and trade',
    '癸': 'quiet networks and hidden channels'
  };
  var TEN_GOD = {
    '比肩': 'peers and allies stand with you', '劫财': 'others compete for the same prize — protect your share', '食神': 'your talent and enjoyment draw luck',
    '伤官': 'your originality opens doors, if tactful', '偏财': 'opportunities and deals come through people', '正财': 'disciplined effort is paid',
    '七杀': 'pressure tests and promotes you', '正官': 'rules, structure and recognition support you', '偏印': 'intuition and unusual learning guide you',
    '正印': 'mentors and support carry you'
  };

  function month(user, when, goalId) {
    var Q = global.QPQimen, X = global.QPExec, S = global.QPSystems;
    var goal = GOALS.filter(function (g) { return g.id === goalId; })[0] || GOALS[0];
    var w = { y: when.y, m: when.m, d: when.d, hour: 12, min: 0 };
    var res = Q.chartFor('month', w), r = X.read(w, goal.act, res);
    var pal = r.best || (r.list || []).slice().sort(function (a, b) { return b.score - a.score; })[0];
    var p = res.pillars, dm = user.pillars.day.stem, tg = C.tenGod(dm, p.month.stem).cn;
    var dCn = pal ? pal.deity : '', sCn = pal ? pal.star : '', door = pal ? (pal.door || '').replace('门', '') : '';
    var de = DEITY[dCn] || ['', ''], st = STAR[sCn] || ['', ''], dr = DOOR[door] || ['', ''];
    var drivers = [
      { id: 'spiritual', label: 'Spiritual', cn: '神', q: 'What unseen support can I draw on this month?', symbol: dCn + ' · ' + tg,
        title: de[0], text: de[1] + ' In your chart the month brings ' + tg + ': ' + (TEN_GOD[tg] || '') + '.' },
      { id: 'heaven', label: 'Heaven', cn: '天', q: 'What timing and outside conditions must line up?', symbol: sCn + ' · ' + (pal ? pal.heaven : ''),
        title: st[0], text: st[1] },
      { id: 'earth', label: 'Earth', cn: '地', q: 'What must I set in motion, and with what?', symbol: (pal ? pal.earth : '') + ' · ' + (pal ? pal.name || '' : ''),
        title: 'Work with ' + (EARTH[pal && pal.earth] || 'what you have'), text: 'The ground under this goal is ' + (EARTH[pal && pal.earth] || 'steady') +
          '. Start from there, and use the ' + (pal ? pal.dir : '') + ' direction: sit facing it or meet people in that part of the room or town.' },
      { id: 'man', label: 'Man', cn: '人', q: 'What must I do or decide, and whom must I engage?', symbol: door ? door + '门' : '',
        title: dr[0], text: dr[1] }
    ];
    // Best days of the month for the goal, from date selection.
    var days = [];
    if (S && S.scoreDay) {
      var t = global.QPAstro.termsForYear(p.solarYear), mi = ((p.month.branch - 2) % 12 + 12) % 12;
      var t0 = t[mi * 2].jd, t1 = mi < 11 ? t[mi * 2 + 2].jd : global.QPAstro.termsForYear(p.solarYear + 1)[0].jd;
      for (var jd = Math.floor(t0 + 0.6) + 0.5; jd < t1 - 0.4; jd++) {
        var g = global.QPAstro.jdToLocal ? global.QPAstro.jdToLocal(jd) : global.QPAstro.jdToGreg(jd);
        if (g.y * 400 + g.m * 32 + g.d < when.y * 400 + when.m * 32 + when.d) continue;   // only days still ahead
        var sd = S.scoreDay(g.y, g.m, g.d, goal.day, user);
        days.push({ y: g.y, m: g.m, d: g.d, score: sd.score, pillar: sd.pillar.cn, reasons: sd.reasons });
      }
    }
    var best = days.slice().sort(function (a, b) { return b.score - a.score; }).slice(0, 5).sort(function (a, b) { return (a.m * 40 + a.d) - (b.m * 40 + b.d); });
    return { goal: goal, chart: res, monthPillar: p.month.cn, tenGod: tg, palace: pal, drivers: drivers, days: best,
      formations: (res.formations || []).filter(function (f) { return pal && (f.palaces || []).indexOf(pal.num) >= 0; }).map(function (f) { return f.name; }) };
  }

  global.QPDrivers = { GOALS: GOALS, month: month };
})(typeof window !== 'undefined' ? window : this);
