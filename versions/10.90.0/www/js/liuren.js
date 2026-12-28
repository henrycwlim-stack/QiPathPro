/*
 * QiPath — 小六壬 Xiao Liu Ren, the palm method (掌訣).
 * Six positions on the left hand, counted clockwise: 大安 (base of the index finger), 留連 (tip of the index), 速喜 (tip of
 * the middle), 赤口 (tip of the ring), 小吉 (base of the ring), 空亡 (base of the middle). Start on 大安 as the 1st lunar
 * month and count to the lunar month; from there count the lunar day (the month's palm is day 1); from there count the
 * hour, 子 as 1. Where the count stops answers the question. The same count works from three numbers the asker thinks
 * of. Readings are QiPath's own plain-English renderings of the traditional verses.
 *
 * QPLiuRen.cast({ y, m, d, hour }) or QPLiuRen.fromNumbers(a, b, c) -> { steps, palm, reading(topic) }
 */
(function (global) {
  'use strict';
  var A = global.QPAstro, C = global.QPCore;
  var PALMS = [
    { cn: '大安', en: 'Great Peace', elem: '木 Wood', deity: '青龍 Green Dragon', dir: 'East', tone: 'good', luck: 'Good',
      gist: 'Things are settled and steady. What you ask about holds; progress comes, if not fast.' },
    { cn: '留連', en: 'Lingering', elem: '水 Water', deity: '玄武 Black Tortoise', dir: 'North', tone: 'caution', luck: 'Slow',
      gist: 'Delay and entanglement. The matter drags, people hesitate, answers come late. Patience over pushing.' },
    { cn: '速喜', en: 'Swift Joy', elem: '火 Fire', deity: '朱雀 Vermilion Bird', dir: 'South', tone: 'good', luck: 'Very good',
      gist: 'Quick good news. Move now while the moment is warm; what you wait for arrives soon.' },
    { cn: '赤口', en: 'Red Mouth', elem: '金 Metal', deity: '白虎 White Tiger', dir: 'West', tone: 'bad', luck: 'Difficult',
      gist: 'Words cause trouble: arguments, gossip, complaints and disputes. Say less, put things in writing, avoid confrontation.' },
    { cn: '小吉', en: 'Small Fortune', elem: '木 Wood', deity: '六合 Six Harmony', dir: 'Southeast', tone: 'good', luck: 'Good',
      gist: 'Modest luck through people. Help and agreement come, gains are real if not large; a good time to cooperate.' },
    { cn: '空亡', en: 'Emptiness', elem: '土 Earth', deity: '勾陳 Hook', dir: 'Centre', tone: 'bad', luck: 'Unfavourable',
      gist: 'Empty results: plans fall through, promises are not kept, what you seek is not there. Do not commit now; ask again later.' }
  ];
  var TOPICS = [
    { id: 'general', label: 'Overall' }, { id: 'wealth', label: 'Money and deals' }, { id: 'career', label: 'Work and career' },
    { id: 'love', label: 'Love and relationships' }, { id: 'travel', label: 'Travel and journeys' }, { id: 'health', label: 'Health' },
    { id: 'lost', label: 'A lost item' }, { id: 'waiting', label: 'Someone or news I\'m waiting for' }, { id: 'dispute', label: 'A dispute or legal matter' }
  ];
  var READ = {
    general: ['Go ahead calmly; the situation is stable.', 'Wait and gather more; forcing it now prolongs the knot.', 'Act today; luck is quick and on your side.',
      'Hold your tongue and avoid conflict; protect your reputation.', 'Lean on helpers and partners; small, real progress.', 'Not now. The ground is hollow — revisit in a few days.'],
    wealth: ['Money holds and builds slowly; a steady deal is sound.', 'Payment is delayed or the deal drags; chase it gently and keep records.',
      'Money comes quickly; close the deal or send the invoice now.', 'Money arguments or a dispute over terms; check contracts, do not lend.',
      'A modest gain, often through someone\'s help or introduction.', 'Little to gain and a risk of loss; do not invest or commit money now.'],
    career: ['Your position is secure; a steady time for routine progress.', 'Decisions stall; follow up patiently, the answer is not yet ready.',
      'Good news at work: an offer, approval or recognition comes quickly.', 'Friction with colleagues or superiors; keep it factual and in writing.',
      'Help from a colleague or mentor; teamwork pays.', 'The opening is not real or falls through; keep looking.'],
    love: ['Steady and peaceful; a good time to commit or reconcile.', 'Mixed feelings and hesitation; give it time rather than an ultimatum.',
      'Happy news or a warm meeting soon; reach out.', 'Quarrels and misunderstanding; speak gently and listen more.',
      'Harmony and a good match; introductions and dates go well.', 'Little response or an empty promise; do not pin your hopes here now.'],
    travel: ['A safe, smooth journey.', 'Delays, changed plans or slow transport; leave time to spare.', 'A quick, pleasant trip with good news on the way.',
      'Watch for arguments, theft or accidents on the road; be careful.', 'A good trip, helped by companions.', 'The trip may be cancelled or wasted; postpone if you can.'],
    health: ['Recovery is steady; rest and routine help.', 'A lingering condition; be patient and follow the treatment.', 'Improvement comes quickly.',
      'Inflammation, injury or a heated condition; see a doctor if it persists.', 'Mild trouble that resolves with care.', 'Hard to pin down; seek a proper check-up. (Never a substitute for medical advice.)'],
    lost: ['Still nearby, likely at home or where it belongs; look calmly.', 'Mislaid in a corner or under something; it takes time to turn up.',
      'Found quickly, often to the south or by asking someone.', 'Possibly taken or broken; look west, or ask around.',
      'Someone has it or knows where it is; ask.', 'Hard to recover; it may be gone.'],
    waiting: ['They are on the way or the news is coming; wait at ease.', 'They are held up; it will be later than you hoped.',
      'They arrive or call very soon.', 'They come with a complaint or bad mood; prepare.', 'They come with good intentions or a helpful message.', 'They will not come or the news will not arrive now.'],
    dispute: ['It settles peacefully; a compromise holds.', 'It drags on; keep records and do not escalate.', 'A quick resolution in your favour is possible.',
      'The worst moment for it: words escalate. Avoid confrontation and get advice.', 'Mediation or a third party helps you.', 'Nothing comes of it either way; let it go if you can.']
  };
  var HOUR_EN = ['子 23–01', '丑 01–03', '寅 03–05', '卯 05–07', '辰 07–09', '巳 09–11', '午 11–13', '未 13–15', '申 15–17', '酉 17–19', '戌 19–21', '亥 21–23'];

  function mod(a, n) { return ((a % n) + n) % n; }
  function result(steps) {
    var pi = steps[steps.length - 1].palm, P = PALMS[pi];
    return { steps: steps, palm: pi, cn: P.cn, en: P.en, info: P, topics: TOPICS,
      reading: function (topic) { return (READ[topic] || READ.general)[pi]; } };
  }
  /** The palm for a moment: lunar month, lunar day, then the hour branch (子 = 1). Late 子 (23:00) counts as 子. */
  function cast(t) {
    var y = t.y, m = t.m, d = t.d, h = t.hour === undefined ? 12 : t.hour;
    var L = A.toLunar(y, m, d), hb = Math.floor(((h + 1) % 24) / 2);
    var mp = mod(L.month - 1, 6), dp = mod(mp + L.day - 1, 6), hp = mod(dp + hb, 6);
    var r = result([
      { what: 'Lunar month ' + L.month + (L.leap ? ' (leap)' : ''), count: L.month, palm: mp },
      { what: 'Lunar day ' + L.day, count: L.day, palm: dp },
      { what: 'Hour ' + HOUR_EN[hb], count: hb + 1, palm: hp }]);
    r.lunar = L; r.hourBranch = hb; r.hourLabel = HOUR_EN[hb];
    // The rest of the day: the palm of every hour, for planning.
    r.hours = HOUR_EN.map(function (lab, k) { var q = mod(dp + k, 6); return { branch: k, label: lab, palm: q, cn: PALMS[q].cn, en: PALMS[q].en, tone: PALMS[q].tone }; });
    return r;
  }
  /** The number method: the asker thinks of three numbers and counts them on the palm the same way. */
  function fromNumbers(a, b, c) {
    var s1 = mod(a - 1, 6), s2 = mod(s1 + b - 1, 6), s3 = mod(s2 + c - 1, 6);
    return result([{ what: 'First number ' + a, count: a, palm: s1 }, { what: 'Second number ' + b, count: b, palm: s2 }, { what: 'Third number ' + c, count: c, palm: s3 }]);
  }
  /** The palm as an SVG: a stylised left hand with the six positions, the counted path and the answer highlighted. */
  function svg(r, accent) {
    accent = accent || '#c9a45a';
    var POS = [[95, 150], [95, 62], [150, 40], [205, 62], [205, 150], [150, 150]];
    var fingers = [[72, 40, 46, 140], [127, 18, 46, 162], [182, 40, 46, 140], [237, 92, 40, 100]];
    var out = '<svg viewBox="0 0 300 260" width="100%" style="max-width:340px" role="img" aria-label="Palm with ' + r.cn + ' highlighted">';
    out += '<rect x="60" y="120" width="190" height="125" rx="44" fill="rgba(255,255,255,.05)" stroke="rgba(255,255,255,.25)"/>';
    fingers.forEach(function (f) { out += '<rect x="' + f[0] + '" y="' + f[1] + '" width="' + f[2] + '" height="' + f[3] + '" rx="23" fill="rgba(255,255,255,.05)" stroke="rgba(255,255,255,.25)"/>'; });
    out += '<rect x="20" y="150" width="44" height="80" rx="22" transform="rotate(-28 42 190)" fill="rgba(255,255,255,.05)" stroke="rgba(255,255,255,.25)"/>';
    var path = r.steps.map(function (s) { return POS[s.palm]; });
    out += '<polyline points="' + path.map(function (p) { return p.join(','); }).join(' ') + '" fill="none" stroke="' + accent + '" stroke-width="2" stroke-dasharray="4 4" opacity=".7"/>';
    PALMS.forEach(function (P, i) {
      var on = i === r.palm, p = POS[i], col = P.tone === 'good' ? '#8fc79a' : P.tone === 'bad' ? '#e2a29a' : '#e3c887';
      out += '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="' + (on ? 21 : 16) + '" fill="' + (on ? col : 'rgba(0,0,0,.35)') + '" stroke="' + col + '" stroke-width="' + (on ? 3 : 1.5) + '"/>' +
        '<text x="' + p[0] + '" y="' + (p[1] + 5) + '" text-anchor="middle" font-size="' + (on ? 13 : 11) + '" fill="' + (on ? '#111' : '#f3eee4') + '">' + P.cn + '</text>';
    });
    r.steps.forEach(function (s, k) { var p = POS[s.palm]; out += '<text x="' + (p[0] + 20) + '" y="' + (p[1] - 16 + k * 2) + '" font-size="10" fill="' + accent + '">' + (k + 1) + '</text>'; });
    return out + '</svg>';
  }

  global.QPLiuRen = { PALMS: PALMS, TOPICS: TOPICS, cast: cast, fromNumbers: fromNumbers, svg: svg };
  void C;
})(typeof window !== 'undefined' ? window : this);
