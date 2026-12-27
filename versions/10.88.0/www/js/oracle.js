/* QiPath Pro: the QiMen Oracle.
 * A quick reading for one question, cast on the Flying Palace plate for the moment of asking. The Day Stem is the
 * person asking and the Hour Stem is the matter; each topic adds its own symbols. All of it is read from the five-element
 * relation between each symbol's palace and the person's, and answers what is happening, why, and what to do.
 */
(function (global) {
  'use strict';
  var C = global.QPCore, S = global.QPSystems;
  var ALL = [1, 2, 3, 4, 5, 6, 7, 8, 9];
  var YI = ['戊', '己', '庚', '辛', '壬', '癸'];
  var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  var DOOR = {
    '休门': ['rest and good relations', 'Approach people, ask for help and keep things friendly.'],
    '死门': ['endings and things that have stopped', 'Do not start anything. Close out what is finished.'],
    '伤门': ['conflict, injury and hard pursuit', 'Avoid confrontation. Check your safety, and do not force the issue.'],
    '杜门': ['blockage and secrecy', 'Keep your plans private, and wait for the way to clear.'],
    '中门': ['a pause at the centre, neither open nor closed', 'Hold your position, and gather more facts before you move.'],
    '开门': ['openings, work and new starts', 'Begin, apply or make the approach.'],
    '惊门': ['alarm, rumour and disputes', 'Stay calm, check what you hear, and put agreements in writing.'],
    '生门': ['growth, profit and vitality', 'Invest your effort here. It can grow.'],
    '景门': ['visibility, documents and appearances', 'Present your case, but check whether the facts match the image.']
  };
  var STAR = {
    '天蓬': 'bold risk-taking, with a chance of hidden loss', '天芮': 'a problem needing patient attention, often health or a learner\'s stage',
    '天冲': 'fast, impulsive action', '天辅': 'learning, culture and good advice', '天禽': 'steadiness at the centre of things',
    '天心': 'skilled planning, and healing', '天柱': 'worry, criticism and being held up', '天任': 'slow, reliable progress', '天英': 'fame, heat and quick tempers'
  };
  var DEITY = {
    '值符': 'authority and protection', '腾蛇': 'anxiety, illusion and tangled situations', '太阴': 'quiet help behind the scenes', '六合': 'partnership and agreements',
    '勾陈': 'delay, entanglement and legal friction', '太常': 'routine, food and formal occasions', '朱雀': 'talk, arguments and paperwork', '九地': 'stillness, patience and staying low', '九天': 'ambition, travel and bold moves'
  };
  var HOSTILE = ['腾蛇', '勾陈', '朱雀'], KIND = ['值符', '太阴', '六合', '九天', '太常'];

  // Each symbol: [kind, character, name, meaning, +1 helps / -1 threatens].
  var TOPICS = {
    health: { label: 'Health', cn: '健康', symbols: function () { return [['star', '天芮', 'the Grain star (天芮)', 'the illness', -1], ['star', '天心', 'the Heart star (天心)', 'the doctor and treatment', 1], ['stem', '乙', 'Yi (乙)', 'the medicine', 1]]; },
      note: 'This is for reflection. It cannot diagnose anything, so please see a doctor about any health concern.' },
    career: { label: 'Career', cn: '事業', symbols: function () { return [['door', '开门', 'the Open Door (开门)', 'the job or opportunity', 1], ['deity', '值符', 'the Chief (值符)', 'your boss or those in authority', 1], ['stem', '丁', 'Ding (丁)', 'the offer, letter or good news', 1]]; } },
    business: { label: 'Business', cn: '商業', symbols: function () { return [['door', '生门', 'the Life Door (生门)', 'the profit', 1], ['stem', '戊', 'Wu (戊)', 'your capital', 1], ['deity', '六合', 'Harmony (六合)', 'the partner or deal', 1]]; },
      note: 'This is for reflection. It is not financial advice.' },
    relationships: { label: 'Relationships', cn: '感情', symbols: function (user) {
      var M = user.gender === 'M';
      return [['deity', '六合', 'Harmony (六合)', 'the match and the relationship', 1], ['stem', M ? '乙' : '庚', M ? 'Yi (乙)' : 'Geng (庚)', 'your partner', 1], ['stem', '丙', 'Bing (丙)', 'warmth and attraction', 1]]; } },
    money: { label: 'Money & investment', cn: '財富', symbols: function () { return [['door', '生门', 'the Life Door (生门)', 'the return', 1], ['stem', '戊', 'Wu (戊)', 'your capital', 1], ['stem', '庚', 'Geng (庚)', 'risk and loss', -1]]; },
      note: 'This is for reflection. It is not financial advice.' },
    property: { label: 'Property & home', cn: '房產', symbols: function () { return [['door', '生门', 'the Life Door (生门)', 'the property', 1], ['deity', '九地', 'Earth (九地)', 'land and buildings', 1], ['stem', '戊', 'Wu (戊)', 'the funds', 1]]; },
      note: 'This is for reflection. It is not financial or legal advice.' },
    family: { label: 'Family', cn: '家庭', symbols: function () { return [['deity', '六合', 'Harmony (六合)', 'family harmony', 1], ['deity', '太阴', 'the Moon (太阴)', 'quiet support at home', 1], ['star', '天任', 'the Ren star (天任)', 'the elders and the home', 1]]; } },
    legal: { label: 'Legal & disputes', cn: '官非', symbols: function () { return [['door', '开门', 'the Open Door (开门)', 'the court or the authority', 1], ['door', '惊门', 'the Fear Door (惊门)', 'the dispute', -1], ['deity', '勾陈', 'the Hook (勾陈)', 'legal entanglement', -1]]; },
      note: 'This is for reflection. It is not legal advice.' },
    contracts: { label: 'Contracts & documents', cn: '文書', symbols: function () { return [['door', '景门', 'the Scenery Door (景门)', 'the documents', 1], ['deity', '六合', 'Harmony (六合)', 'the agreement', 1], ['stem', '丁', 'Ding (丁)', 'the signature and the news', 1]]; } },
    exams: { label: 'Exams & study', cn: '考試', symbols: function () { return [['star', '天辅', 'the Assistant star (天辅)', 'study and the examiner', 1], ['stem', '丁', 'Ding (丁)', 'the result', 1], ['door', '景门', 'the Scenery Door (景门)', 'the paper or the test', 1]]; } },
    travel: { label: 'Travel', cn: '出行', symbols: function () { return [['deity', '九天', 'Heaven (九天)', 'the journey', 1], ['door', '开门', 'the Open Door (开门)', 'the departure', 1], ['door', '休门', 'the Rest Door (休门)', 'a safe return', 1]]; } },
    competition: { label: 'Competition & rivals', cn: '競爭', symbols: function () { return [['stem', '庚', 'Geng (庚)', 'the rival', -1], ['deity', '值符', 'the Chief (值符)', 'the judges or those in authority', 1], ['door', '伤门', 'the Harm Door (伤门)', 'the contest itself', -1]]; } }
  };
  // Display order and names in the Ask flow.
  var AREAS = ['career', 'business', 'money', 'property', 'relationships', 'family', 'health', 'legal', 'contracts', 'exams', 'travel', 'competition'];
  TOPICS.career.label = 'Career & job'; TOPICS.business.label = 'Business & deals'; TOPICS.relationships.label = 'Love & marriage';

  function locate(ch, kind, c) {
    return ALL.filter(function (n) {
      var pa = ch.palacesByNumber[n];
      return kind === 'door' ? pa.gate === c : kind === 'star' ? pa.starCn === c : kind === 'deity' ? pa.spirit === c : pa.heavenStemCn === c;
    })[0] || null;
  }
  // 甲 hides under the 六儀 that leads its xun.
  function stemOf(q) { return q.stem === 0 ? YI[Math.floor((q.i - q.i % 10) / 10) % 6] : C.STEMS[q.stem]; }
  var ELEMS = ['wood', 'fire', 'earth', 'metal', 'water'];
  function relation(from, to) {
    var a = ELEMS.indexOf(from), b = ELEMS.indexOf(to);
    if (a === b) return 'same';
    if (C.produces(a, b)) return 'feeds';
    if (C.produces(b, a)) return 'drains';
    return C.controls(a, b) ? 'presses' : 'yields';
  }
  var HELP_V = { feeds: 2, same: 1, yields: 0.5, drains: -0.5, presses: -2 };
  var HELP_T = { feeds: 'supports you, so it comes to you', same: 'stands level with you, so it is within reach', yields: 'is within your control, though it costs effort', drains: 'takes more from you than it gives', presses: 'presses on you, so you will meet resistance' };
  var HARM_V = { feeds: -1, same: -0.5, yields: 2, drains: -1, presses: -2 };
  var HARM_T = { feeds: 'is being fed, so it may linger', same: 'is level with you, so it will not shift without effort', yields: 'is under your control, so it can be overcome', drains: 'is drawing on your energy', presses: 'presses on you, so take it seriously' };

  var ORACLE_RULES = { health: 'health', career: 'career', business: 'wealth', relationships: 'marriage', money: 'wealth', property: 'wealth', contracts: 'deal' };
  function read(user, topic, when) {
    var p = C.fourPillars(when.y, when.m, when.d, when.hour, when.min), ch = S.flyingQimen(p), P = ch.palacesByNumber;
    var T = TOPICS[topic], askerStem = stemOf(p.day), matterStem = stemOf(p.hour);
    var seat = locate(ch, 'stem', askerStem) || ch.landing, me = P[seat], matter = locate(ch, 'stem', matterStem) || ch.landing, score = 0, why = [], hits = [seat], graves = [];
    // A Noble this reading depends on, in its grave. Each Noble counts once.
    var graveOf = function (stem, n) { var g = graves.some(function (x) { return x.stem === stem; }) ? null : S.nobleGrave(stem, n); if (g) graves.push(g); return g; };
    var symbols = T.symbols(user).map(function (s) {
      var n = locate(ch, s[0], s[1]);
      if (!n) return null;
      var pa = P[n], r = n === seat ? 'same' : relation(pa.element, me.element), v = (s[4] > 0 ? HELP_V : HARM_V)[r];
      var txt = (s[4] > 0 ? HELP_T : HARM_T)[r];
      if (pa.isEmpty) { v = s[4] > 0 ? -1 : 1; txt = s[4] > 0 ? 'is void, so it is promised but hollow for now' : 'is void, so the threat has little substance for now'; }
      if (s[4] > 0 && KIND.indexOf(pa.spirit) >= 0) v += 0.25;
      if (s[4] > 0 && HOSTILE.indexOf(pa.spirit) >= 0) v -= 0.25;
      if (s[0] === 'stem' && graveOf(s[1], n)) v -= s[4] > 0 ? 0.5 : -0.5;
      score += v;
      hits.push(n);
      return { name: s[2], meaning: s[3], num: n, dir: pa.dir, door: pa.gate, value: v, text: cap(s[2]) + ', ' + s[3] + ', is in the ' + pa.dir + ' and ' + txt + '.' };
    }).filter(Boolean);
    symbols.forEach(function (s) { why.push(s.text); });
    if (matter === seat) { score += 1; why.push('You and the matter share a palace, so this is in your hands.'); }
    else {
      var mr = relation(P[matter].element, me.element), mv = { feeds: 1, same: 0.5, yields: 0.5, drains: -0.5, presses: -1 }[mr];
      score += mv;
      why.push('The matter itself (the Hour Stem, ' + matterStem + ') ' + { feeds: 'supports you.', same: 'stands level with you.', yields: 'is within your control.', drains: 'draws on your energy.', presses: 'works against you for now.' }[mr]);
    }
    if (graveOf(askerStem, seat)) score -= 0.5;
    if (graveOf(matterStem, matter)) score -= 0.5;
    // The book's Forecast panels, at half the Forecast weight because Oracle scores run on a smaller scale.
    var ruleNet = 0;
    S.forecastRules(ch, ORACLE_RULES[topic], [me], p.hour.branch).forEach(function (f) { ruleNet += f.score; why.push(f.label + ': ' + f.text); });
    score += Math.max(-2, Math.min(2, ruleNet * 0.5));
    if (me.isEmpty) { score -= 1; why.push('Your own palace is void, so you may be less sure or less committed than you think.'); }
    if (ch.meta.fuYin) { score -= 0.5; why.push('Every star is at home (伏吟), so things are stuck. Patience will serve better than force.'); }
    if (ch.meta.fanYin) { score -= 0.5; why.push('The stars stand opposite their homes (反吟), so expect reversals and a change of plan.'); }
    return { p: p, chart: ch, topic: topic, score: Math.round(score * 10) / 10, seat: seat, matter: matter, symbols: symbols, why: why, hits: hits, me: me, graves: graves };
  }
  function verdictOf(v) { return v >= 2.5 ? 'Favourable' : v >= 0.75 ? 'Leans favourable' : v > -0.75 ? 'Balanced' : v > -2.5 ? 'Leans against' : 'Unfavourable'; }
  function addHours(w, h) {
    var d = new Date(w.y, w.m - 1, w.d, w.hour, w.min);
    d.setTime(d.getTime() + h * 36e5);
    return { y: d.getFullYear(), m: d.getMonth() + 1, d: d.getDate(), hour: d.getHours(), min: d.getMinutes() };
  }
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function whenLabel(w) { return w.d + ' ' + MON[w.m - 1] + ', ' + pad(w.hour) + ':' + pad(w.min); }

  /** Cast the Oracle: topic is health, career, business or relationships; when is the moment of asking. */
  function cast(user, topic, when) {
    var r = read(user, topic, when), ch = r.chart, me = r.me, main = r.symbols[0], P = ch.palacesByNumber;
    var what = ['You stand in the ' + (me.dir || 'centre') + ' palace with ' + me.gate + ': ' + DOOR[me.gate][0] + '. The star ' + me.starCn + ' adds ' + STAR[me.starCn] + ', and the deity ' + me.spirit + ' points to ' + DEITY[me.spirit] + '.'];
    if (main) { var mp = P[main.num]; what.push(cap(main.name) + ', ' + main.meaning + ', sits with ' + mp.gate + ': ' + DOOR[mp.gate][0] + '. The star ' + mp.starCn + ' adds ' + STAR[mp.starCn] + ', and the deity ' + mp.spirit + ' points to ' + DEITY[mp.spirit] + '.'); }
    var quality = function (n) {
      var pa = P[n], s = pa.gateRank === 2 ? 2 : pa.gateRank === 0 ? -2 : 0;
      if (KIND.indexOf(pa.spirit) >= 0) s += 1;
      if (HOSTILE.indexOf(pa.spirit) >= 0) s -= 1;
      if (pa.isEmpty) s -= 1.5;
      return s;
    };
    var outer = [1, 2, 3, 4, 6, 7, 8, 9].sort(function (a, b) { return quality(b) - quality(a); });
    var todo = [DOOR[me.gate][1]];
    var aid = r.symbols.filter(function (s) { return s.value > 0 && s.num !== r.seat; }).sort(function (a, b) { return b.value - a.value; })[0];
    if (aid) todo.push('Look to the ' + aid.dir + ' for ' + aid.meaning + '. It is your strongest help in this reading.');
    todo.push('Better direction now: ' + P[outer[0]].dir + ' (' + P[outer[0]].gate + '). Avoid: ' + P[outer[7]].dir + ' (' + P[outer[7]].gate + ').');
    // A better moment in the next 24 hours, if there is one.
    var best = null;
    for (var k = 1; k <= 12; k++) {
      var w = addHours(when, k * 2), x = read(user, topic, w);
      if (w.hour >= 7 && !S.disharmony(x.p.day.stem, x.p.hour.stem, x.p.hour.branch) && (!best || x.score > best.score)) best = { score: x.score, when: w, label: whenLabel(w), verdict: verdictOf(x.score) };
    }
    if (best && best.score >= r.score + 1 && topic !== 'health') todo.push('If you can wait, ' + best.label + ' reads better for this (' + best.verdict.toLowerCase() + ').');
    var pull = r.symbols.filter(function (s) { return s.value > 0; }).length, push = r.symbols.filter(function (s) { return s.value < 0; }).length;
    return { topic: topic, label: TOPICS[topic].label, cn: TOPICS[topic].cn, when: when, whenText: whenLabel(when), p: r.p, chart: ch, score: r.score, verdict: verdictOf(r.score),
      matter: r.matter, clarity: pull && push ? 'The signs are mixed.' : 'The signs mostly agree.', what: what, why: r.why, todo: todo, hits: r.hits, seat: r.seat, symbols: r.symbols, better: best, disharmony: S.disharmony(r.p.day.stem, r.p.hour.stem, r.p.hour.branch), graves: r.graves, care: topic === 'health' ? S.HEALTH_CARE : null, note: TOPICS[topic].note || null };
  }
  /* ---- Reframe a raw question into one the chart can answer (offline, rule based) ---- */
  // Checked in this order, so the more specific areas win over the broad ones.
  var TOPIC_WORDS = {
    health: /\b(health|ill|illness|sick|doctor|surgery|operation|treatment|recover|pain|hospital|diagnos|medic|sleep|weight)\w*/i,
    exams: /\b(exam|test|study|studies|school|university|degree|course|grade|scholarship|certif)\w*/i,
    legal: /\b(court|lawsuit|sue|legal|lawyer|dispute|claim|police|case|judge|litigat)\w*/i,
    contracts: /\b(contract|sign|signing|agreement|document|paperwork|lease|visa|permit|licen[cs]e)\w*/i,
    property: /\b(house|home|flat|apartment|condo|property|properties|rent|renovat|mortgage|land|move house|moving)\w*/i,
    travel: /\b(travel|trip|journey|flight|fly|holiday|vacation|overseas|abroad|relocat)\w*/i,
    competition: /\b(compet|rival|contest|match|tournament|race|win against|opponent|bid against)\w*/i,
    family: /\b(family|parent|mother|father|mum|mom|dad|son|daughter|child|children|kid|sibling|brother|sister|in-law)\w*/i,
    money: /\b(money|invest|stock|shares|crypto|savings|fund|loan|debt|income|wealth|finance|financial)\w*/i,
    career: /\b(job|career|boss|promot|interview|work|office|resign|quit|employ|hire|hired|salary|raise|manager|colleague|position|role|offer|employer)\w*/i,
    business: /\b(business|deal|client|customer|sale|sales|profit|tender|startup|shop|revenue|partner(ship)? in|bakery|restaurant|company)\w*/i,
    relationships: /\b(love|relationship|partner|boyfriend|girlfriend|husband|wife|marry|marriage|date|dating|crush|ex|divorce|romance|spouse)\w*/i
  };
  function areaOf(q) { var hit = null; Object.keys(TOPIC_WORDS).forEach(function (k) { if (!hit && TOPIC_WORDS[k].test(q || '')) hit = k; }); return hit; }
  function fmtDate(d) { return d.getDate() + ' ' + MON[d.getMonth()] + ' ' + d.getFullYear(); }
  function reframe(raw, topic, when) {
    var q = String(raw || '').trim().replace(/\s+/g, ' ').replace(/[?.!]+$/, '');
    var tips = [], alts = [];
    if (q.length < 4) return { ok: false, tips: ['Type your question first, in plain words.'] };
    var detected = null;
    Object.keys(TOPIC_WORDS).forEach(function (k) { if (!detected && TOPIC_WORDS[k].test(q)) detected = k; });
    var useTopic = detected || topic;
    if (detected && detected !== topic) tips.push('This sounds like a ' + TOPICS[detected].label.toLowerCase() + ' question, so the topic is switched to ' + TOPICS[detected].label + '.');
    // One matter at a time.
    var parts = String(raw).split('?').map(function (s) { return s.trim(); }).filter(Boolean);
    if (parts.length > 1) { tips.push('You asked ' + parts.length + ' questions. The chart answers one at a time, so this uses the first. Ask the others separately.'); q = parts[0].replace(/[.!]+$/, ''); }
    // A time frame with an end date.
    var hasTime = /\b(by|before|within|until|(this|next|coming) (week|weekend|month|quarter|year|spring|summer|autumn|winter)|in \d+|today|tonight|tomorrow|week|month|year|january|february|march|april|may|june|july|august|september|october|november|december|jan|feb|mar|apr|jun|jul|aug|sep|sept|oct|nov|dec|20\d\d)\b/i.test(q);
    var base = when ? new Date(when.y, when.m - 1, when.d) : new Date();
    var end = new Date(base.getFullYear(), base.getMonth() + 3, base.getDate());
    var by = hasTime ? '' : ' by ' + fmtDate(end);
    if (!hasTime) tips.push('No time frame was given, so it now ends on ' + fmtDate(end) + ' (three months). Change it if you mean a different date.');
    // Vague words.
    if (/\b(things|everything|my life|the future|in general|anything)\b/i.test(q)) tips.push('Name the one matter you mean. "Things" or "my life" is too broad for a single chart.');
    // Other people's choices.
    if (/^(will|would|does|is) (he|she|they|my (boss|partner|ex|husband|wife|client))\b/i.test(q)) tips.push('The chart reads your side best. Ask what you can expect, or what you can do, rather than what someone else will decide.');
    var lower = function (s) { return s.charAt(0).toLowerCase() + s.slice(1); };
    var body = q, m, main;
    var area = { health: 'my health', career: 'my career', business: 'the business', relationships: 'the relationship', money: 'my money', property: 'the property',
      family: 'my family', legal: 'the dispute', contracts: 'the agreement', exams: 'the exam', travel: 'the trip', competition: 'the contest' }[useTopic] || 'the matter';
    if ((m = q.match(/^should i (.+?) or (.+)$/i))) {
      main = 'Which brings the better result for ' + area + by + ': ' + m[1] + ', or ' + m[2] + '?';
      alts.push('If I ' + m[1] + ', how will it turn out' + by + '?', 'If I ' + m[2] + ', how will it turn out' + by + '?');
      tips.push('A choice works best as two real options. Each option can also be asked on its own, below.');
    } else if ((m = q.match(/^(should|shall|can|could) i (.+)$/i))) {
      main = 'If I ' + m[2] + ', how will it turn out' + by + ', and what should I watch for?';
      alts.push('What is the best way for me to ' + m[2] + by + '?', 'What stands in the way if I ' + m[2] + '?');
      tips.push('"Should I" asks the chart to decide for you. It answers better when asked what happens if you do.');
    } else if ((m = q.match(/^(will|would) (i|he|she|they|we|it|my \S+|the \S+|\S+) (.+)$/i))) {
      var subj = m[2].toLowerCase() === 'i' ? 'I' : lower(m[2]);
      main = 'How likely is it that ' + subj + ' will ' + m[3] + by + ', and what can I do to help it?';
      alts.push('What is most likely to get in the way, and how do I handle it?');
      tips.push('A yes-or-no question gets a yes-or-no answer. Asking how likely, and what helps, gives you something to act on.');
    } else if (/^(is|am|are|does|do|did|has|have|can) /i.test(q)) {
      main = 'What is the outlook' + by + ' on this: ' + lower(q) + '? And what can I do about it?';
      tips.push('A yes-or-no question gets a yes-or-no answer. Asking for the outlook, and what to do, gives you something to act on.');
    } else if ((m = q.match(/^why (.+)$/i))) {
      main = 'Why ' + m[1] + ', and what can I change' + by + '?';
      tips.push('"Why" looks backwards. Adding what you can change makes the answer usable.');
    } else if ((m = q.match(/^(how|what|when|where|which|who) (.+)$/i))) {
      main = q + by + '?';
    } else {
      main = 'What should I know about ' + lower(body) + by + ', and what should I do?';
      tips.push('Phrased as a statement, so it is turned into a question about what to know and do.');
    }
    if (!tips.length) tips.push('The question is already clear: one matter, with a time frame.');
    return { ok: true, question: main.replace(/\s+/g, ' ').replace(/\?\?$/, '?'), topic: useTopic, tips: tips, alternatives: alts };
  }

  /* ---- Guided read: the chart taken step by step, in the order a practitioner reads it ---- */
  var STEM_IMG = { 甲: 'Tree', 乙: 'Flower', 丙: 'Sun', 丁: 'Candle', 戊: 'Mountain', 己: 'Field', 庚: 'Axe', 辛: 'Jewel', 壬: 'Ocean', 癸: 'Rain' };
  function kindOf(q) {
    q = String(q || '').trim();
    if (/^(should|shall) i .+ or .+/i.test(q) || /^which (brings|is better|option)/i.test(q) || /\bor\b.*\?$/i.test(q) && /^(should|which|do i)/i.test(q)) return 'choice';
    if (/^(should|shall|can|could) i\b/i.test(q) || /^if i\b/i.test(q)) return 'should';
    if (/^(will|would|is|am|are|does|do|did|has|have)\b/i.test(q) || /^how likely/i.test(q)) return 'will';
    if (/^why\b/i.test(q)) return 'why';
    return 'open';
  }
  var KIND_TXT = {
    choice: ['A choice between two options', 'We compare the options and look for the one the chart favours.'],
    should: ['A should-I question', 'We weigh whether to act, not just whether it will happen.'],
    will: ['A will-it-happen question', 'We judge how likely it is, and what would help it along.'],
    why: ['A why question', 'We look for the cause first, then what can still be changed.'],
    open: ['An open question', 'We describe the situation, then what to do about it.']
  };
  // The five reading methods of the Ask flow, and which one the wording points to.
  var METHODS = {
    prediction: { label: 'Prediction', blurb: 'How will this matter play out? Best when you want to see what is coming.', read: 'We judge where the matter is heading, and what helps or hinders it.' },
    diagnosis: { label: 'Diagnosis', blurb: 'What sits behind a problem? Best when something is not working and you need the root.', read: 'We look for what is holding things back, palace by palace.' },
    pathway: { label: 'Pathway Insight', blurb: 'What does each path ask and offer? Best when you are choosing between options.', read: 'We weigh whether to act, and what the path asks of you.' },
    development: { label: 'Development', blurb: 'What must you grow into? Best for personal or team growth.', read: 'We look at your own palace and strength, and what you need to grow into.' },
    survey: { label: 'General Survey', blurb: 'A wide scan of where your attention belongs right now.', read: 'We scan the whole chart for where your attention belongs.' }
  };
  function methodOf(q) {
    q = String(q || '').trim();
    var k = kindOf(q);
    if (k === 'choice' || k === 'should') return 'pathway';
    if (k === 'why' || /\b(holding (me |it )?back|blocking|stuck|not working|problem|wrong|keeps? failing|what is behind|root cause)\b/i.test(q)) return 'diagnosis';
    if (/\b(grow|growth|improve|develop|become|learn|skill|strengthen|better (leader|person|manager))\b/i.test(q)) return 'development';
    if (k === 'will' || /^(how will|how likely|when will|what will happen|if i)\b/i.test(q)) return 'prediction';
    return 'survey';
  }
  // A short subject for the reading, from the question.
  function subjectOf(q) {
    var re = /\b(my|the|our) ([a-z][a-z'-]*(?: [a-z][a-z'-]*)?)(?=\s+(in|by|before|within|for|with|to|at|on|and|or|this|next|is|are|be|being|get|go|will|would|should|from|after)\b|[?.,]|$)/ig, m, last = null;
    while ((m = re.exec(String(q || '')))) last = m;
    return last ? (last[1].toLowerCase() + ' ' + last[2].trim()) : '';
  }
  var DEITY_EN = { 值符: 'Chief', 腾蛇: 'Snake', 太阴: 'Moon', 六合: 'Harmony', 勾陈: 'Hook', 太常: 'Constancy', 朱雀: 'Phoenix', 九地: 'Earth', 九天: 'Heaven', 白虎: 'Tiger', 玄武: 'Tortoise' };
  function doorWord(pa) { return pa.gateRank === 2 ? 'good' : pa.gateRank === 0 ? 'hard' : 'neutral'; }
  function chipsOf(pa) {
    var c = [pa.gate + ' ' + (pa.gateEn || ''), pa.starCn + ' ' + (pa.starEn || ''), pa.spirit + ' ' + (DEITY_EN[pa.spirit] || '')];
    if (pa.isEmpty) c.push('空 Void');
    return c.map(function (s) { return s.trim(); });
  }
  /** r: a cast result; q: the question; minute: { cn, i } for the minute pillar (optional);
   *  opts: { method, protect, reviewBy (text) } from the Shape step (optional). */
  function guide(r, q, minute, opts) {
    opts = opts || {};
    var P = r.chart.palacesByNumber, me = P[r.seat], mat = P[r.matter], steps = [];
    var kind = kindOf(q), kt = KIND_TXT[kind], method = METHODS[opts.method] ? opts.method : null;
    steps.push({ title: 'Read as', chips: method ? [METHODS[method].label].concat(kind !== 'open' ? [kt[0]] : []) : [kt[0]], text: method ? METHODS[method].read : kt[1] });
    // 2. The asker's palace (Day Stem).
    var meDoor = doorWord(me), stance = meDoor === 'good' ? 'Pursue' : meDoor === 'hard' ? 'Hold' : 'Steady';
    steps.push({ title: 'Your palace', sub: (me.dir || 'Centre') + ' · ' + (me.element || ''), chips: chipsOf(me),
      text: (meDoor === 'good' ? 'Your own palace carries a good door, so the stance is to pursue.'
        : meDoor === 'hard' ? 'Your own palace carries a hard door. Read it as your own alarm, not the chart saying no: the stance is to hold.'
        : 'Your own palace is steady rather than open, so move carefully.') + (me.isEmpty ? ' It is void, so you may be less committed than you think.' : '') });
    // 3. The matter (Hour Stem).
    var mDoor = doorWord(mat), same = r.matter === r.seat;
    var rel = r.why.filter(function (s) { return /^The matter itself|You and the matter share/.test(s); })[0];
    steps.push({ title: 'Matter palace', sub: (mat.dir || 'Centre') + ' · ' + (mat.element || ''), chips: same ? ['Same palace as yours'] : chipsOf(mat),
      text: (mDoor === 'good' ? 'The matter has an open door: it can move.' : mDoor === 'hard' ? 'The matter sits with a hard door: it is blocked or costly for now.' : 'The matter can move, but slowly.') +
        (mat.isEmpty ? ' It is void, so it is promised but hollow for now.' : '') + (rel ? ' ' + rel : '') });
    // 4. The outcome (Minute Stem).
    var outN = null;
    if (minute && minute.cn) {
      var st = minute.cn[0] === '甲' ? YI[Math.floor(minute.i / 10) % 6] : minute.cn[0];
      outN = locate(r.chart, 'stem', st);
      if (outN) {
        var out = P[outN], oDoor = doorWord(out);
        steps.push({ title: 'Outcome palace', sub: 'the Minute Stem ' + minute.cn[0] + (minute.cn[0] === '甲' ? ' (hidden under ' + st + ')' : '') + ' · ' + (out.dir || 'Centre'),
          chips: outN === r.seat ? ['Same palace as yours'] : outN === r.matter ? ['Same palace as the matter'] : chipsOf(out),
          text: outN === r.seat ? 'The outcome rests on your own position.' : outN === r.matter ? 'The outcome follows the matter itself.'
            : 'The outcome lands in the ' + out.dir + ' with ' + out.gate + ', a ' + oDoor + ' door' + (out.isEmpty ? ', and it is void' : '') + '.' });
      }
    }
    // 5. Strength of the asker's stem in its palace.
    var ds = r.p.day.cn[0], dsI = ds === '甲' ? YI[Math.floor(r.p.day.i / 10) % 6] : ds, str = me.heavenStemStrength || { rank: 3, cn: '', en: 'Even' };
    var enough = str.rank >= 3;
    steps.push({ title: 'Strength', chips: [dsI + ' ' + (STEM_IMG[dsI] || ''), (str.cn || '') + ' ' + str.en, enough ? '足 Enough' : '不足 Not enough'],
      text: str.rank >= 4 ? 'You have the strength to carry this.' : enough ? 'Enough, if you stay focused on this one matter.' : 'You are not wrong, just under-powered now. Build support or resources first.' });
    // 6. Limits of the question itself.
    var lim = [], hasTime = !!opts.reviewBy || /\b(by|before|within|until|today|tomorrow|week|month|year|20\d\d|\d{1,2} (jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec))\b/i.test(q || '');
    var protect = String(opts.protect || '').trim();
    var hasCond = !!protect || /\b(without|while keeping|as long as|provided|at least|minimum|unless|so that|keep(ing)?)\b/i.test(q || '');
    if (protect) lim.push('Protect: ' + protect);
    if (opts.reviewBy) lim.push('Review by ' + opts.reviewBy);
    if (!hasTime) lim.push('No time frame');
    if (!hasCond) lim.push('No success condition set');
    var protectHit = protect && (mDoor === 'hard' || mat.isEmpty || /works against you|draws on your energy/.test(rel || '') || !enough);
    var limText = protect
      ? (protectHit ? 'Weigh any yes against ' + protect + ': this chart shows strain, so do not trade it away to push the matter through.'
        : 'Nothing in the chart says ' + protect + ' must be given up, as long as you keep it as a condition.') + (opts.reviewBy ? ' Look back at this reading by ' + opts.reviewBy + '.' : '')
      : ((!hasCond ? 'Name what must be protected or achieved (for example, keeping a steady income) before casting, for a sharper read.' : '') + (!hasTime ? ' Add an end date, so the reading has a window.' : '')).trim() ||
        'The question sets its own limits, so the reading can be judged against them.';
    steps.push({ title: 'Limits', chips: lim.length ? lim : ['Time frame and condition set'], text: limText });
    // Put it together.
    var verdict, relBad = !!rel && /works against you|draws on your energy/.test(rel);
    if ((mDoor === 'hard' || mat.isEmpty) && r.score >= 0.75) verdict = 'Not yet, rather than no: the matter itself is blocked or hollow for now, but the wider chart leans your way. Prepare, and move when it opens.';
    else if (mDoor === 'hard' || mat.isEmpty) verdict = 'A not-yet: the matter itself is blocked or hollow. Wait, or change the approach.';
    else if (relBad) verdict = kind === 'should' ? 'The matter can move, but it pushes against you: a not-yet to acting on it alone. Secure support and terms first.'
      : 'The matter can move, but it pushes against you, so expect resistance and line up help first.';
    else if (mDoor === 'good' && enough) verdict = kind === 'should' ? 'A yes to the matter, and you are strong enough to act.' : 'The matter can move, and you have the strength to carry it.';
    else if (mDoor === 'good') verdict = kind === 'should' ? 'A yes to the matter, a not-yet to acting on it alone: secure your support first.' : 'The matter can move, but you are under-powered: line up help first.';
    else verdict = enough ? 'Possible with effort: move step by step.' : 'Possible, but slow and costly: build strength before you commit.';
    verdict = 'Overall ' + r.verdict.toLowerCase() + '. ' + verdict;
    if (stance === 'Hold' && mDoor !== 'hard') verdict += ' Your hesitation is real, but it is yours, not the matter\'s.';
    if (outN && outN !== r.seat && outN !== r.matter) verdict += ' The outcome palace reads ' + doorWord(P[outN]) + '.';
    if (method === 'diagnosis') {
      var weak = [['your own palace', me], ['the matter itself', mat]].concat(outN ? [['the outcome palace', P[outN]]] : [])
        .map(function (x) { return { n: x[0], pa: x[1], s: (x[1].gateRank || 0) - (x[1].isEmpty ? 1.5 : 0) - (HOSTILE.indexOf(x[1].spirit) >= 0 ? 1 : 0) }; })
        .sort(function (a, b) { return a.s - b.s; })[0];
      verdict += ' What holds it back sits in ' + weak.n + ' (' + (weak.pa.dir || 'Centre') + ', ' + weak.pa.gate + ': ' + (DOOR[weak.pa.gate] ? DOOR[weak.pa.gate][0] : '') + ').';
    } else if (method === 'development') {
      verdict += ' To grow into this: ' + (DOOR[me.gate] ? DOOR[me.gate][1] : '') + (enough ? '' : ' Build your strength first: the chart says you are under-powered, not wrong.');
    } else if (method === 'survey') {
      var score = function (pa) { return (pa.gateRank || 0) + (KIND.indexOf(pa.spirit) >= 0 ? 1 : 0); };
      var best = [1, 2, 3, 4, 6, 7, 8, 9].map(function (n) { return P[n]; }).filter(function (pa) { return !pa.isEmpty; })
        .sort(function (a, b) { return score(b) - score(a); })[0];
      if (best) verdict += ' Your attention belongs in the ' + best.dir + ' (' + best.gate + ': ' + (DOOR[best.gate] ? DOOR[best.gate][0] : '') + ').';
    }
    return { kind: kind, method: method, steps: steps, together: verdict };
  }

  global.QPOracle = { cast: cast, TOPICS: TOPICS, AREAS: AREAS, METHODS: METHODS, verdictOf: verdictOf, reframe: reframe, guide: guide, kindOf: kindOf, methodOf: methodOf, areaOf: areaOf, subjectOf: subjectOf };
})(typeof window !== 'undefined' ? window : globalThis);
