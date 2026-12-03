/* QiPath Pro — Luopan compass (羅盤): the dial, and a steady magnetic heading.
 *
 * Heading. On Android the app reads the native rotation-vector sensor through the QPCompass plugin, the same
 * source a native compass app uses, with the magnetometer's own accuracy and the field strength for the
 * interference warning. In a browser it reads only an absolute orientation event
 * ('deviceorientationabsolute', or iOS webkitCompassHeading). A plain 'deviceorientation' event without
 * `absolute` is relative to wherever the phone pointed when it started, so it is never used as a compass.
 * Readings are tilt-compensated: the top edge of the phone when it is held flat, and the back of the phone
 * (where the camera looks) when it is held upright. A circular low-pass filter steadies the needle.
 *
 * Dial. Built once as SVG and turned with a single transform, so nothing flickers. Two views: the whole dial,
 * and a close view of the top arc with every ring: degrees, the 24 solar terms, the annual star, the flying-star
 * chart for each of the 24 facings in the chosen period, the 24 sub-directions, the 64 hexagrams of 玄空大卦,
 * the 24 mountains, and the Later and Early Heaven trigrams.
 */
(function (global) {
  'use strict';
  var D = Math.PI / 180;
  var norm = function (d) { return ((d % 360) + 360) % 360; };
  var FS = function () { return global.QPFengShui; };

  var EL_COL = { Water: '#4f8fe0', Wood: '#3fae5a', Fire: '#e0483e', Earth: '#c08a52', Metal: '#c3c6d0' };
  var STAR_EL = { 1: 'Water', 2: 'Earth', 3: 'Wood', 4: 'Wood', 5: 'Earth', 6: 'Metal', 7: 'Metal', 8: 'Earth', 9: 'Fire' };
  var STAR_COL = { 1: '#5b9cf0', 2: '#b98a5e', 3: '#3fbf63', 4: '#7fd68e', 5: '#e8c547', 6: '#d5d8e2', 7: '#f07a6a', 8: '#f1e3c6', 9: '#e2564b' };
  var PAL_EL = { 1: 'Water', 2: 'Earth', 3: 'Wood', 4: 'Wood', 6: 'Metal', 7: 'Metal', 8: 'Earth', 9: 'Fire' };
  var PAL_DEG = { 1: 0, 8: 45, 3: 90, 4: 135, 9: 180, 2: 225, 7: 270, 6: 315 };
  var DIRS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  var DIR_PAL = { N: 1, NE: 8, E: 3, SE: 4, S: 9, SW: 2, W: 7, NW: 6 };
  var MT_EL = { 壬: 'Water', 子: 'Water', 癸: 'Water', 亥: 'Water', 甲: 'Wood', 卯: 'Wood', 乙: 'Wood', 寅: 'Wood', 巽: 'Wood',
    丙: 'Fire', 午: 'Fire', 丁: 'Fire', 巳: 'Fire', 庚: 'Metal', 酉: 'Metal', 辛: 'Metal', 申: 'Metal', 乾: 'Metal',
    辰: 'Earth', 戌: 'Earth', 丑: 'Earth', 未: 'Earth', 坤: 'Earth', 艮: 'Earth' };
  var MT_PY = { 壬: 'Ren', 子: 'Zi', 癸: 'Gui', 丑: 'Chou', 艮: 'Gen', 寅: 'Yin', 甲: 'Jia', 卯: 'Mao', 乙: 'Yi', 辰: 'Chen', 巽: 'Xun', 巳: 'Si',
    丙: 'Bing', 午: 'Wu', 丁: 'Ding', 未: 'Wei', 坤: 'Kun', 申: 'Shen', 庚: 'Geng', 酉: 'You', 辛: 'Xin', 戌: 'Xu', 乾: 'Qian', 亥: 'Hai' };
  // Later Heaven (後天) trigrams by palace, and Early Heaven (先天) by direction.
  var LATER = { 1: ['坎', 'Kan', '☵'], 8: ['艮', 'Gen', '☶'], 3: ['震', 'Zhen', '☳'], 4: ['巽', 'Xun', '☴'], 9: ['離', 'Li', '☲'], 2: ['坤', 'Kun', '☷'], 7: ['兌', 'Dui', '☱'], 6: ['乾', 'Qian', '☰'] };
  var EARLY = [[180, '乾', 'Qian', '☰'], [0, '坤', 'Kun', '☷'], [90, '離', 'Li', '☲'], [270, '坎', 'Kan', '☵'],
    [135, '兌', 'Dui', '☱'], [45, '震', 'Zhen', '☳'], [225, '巽', 'Xun', '☴'], [315, '艮', 'Gen', '☶']];
  // The 24 solar terms on the luopan: 冬至 at 子, 春分 at 卯, 夏至 at 午, 秋分 at 酉, and the four 立 at 艮 巽 坤 乾.
  // Index = mountain index (0 = 壬). Dates are the usual start dates, a day either way by year.
  var TERMS = [['大雪', 'Major Snow', 'Dec 7'], ['冬至', 'Winter Solstice', 'Dec 21'], ['小寒', 'Minor Cold', 'Jan 5'], ['大寒', 'Major Cold', 'Jan 20'],
    ['立春', 'Start of Spring', 'Feb 4'], ['雨水', 'Rain Water', 'Feb 19'], ['惊蛰', 'Insects Awaken', 'Mar 5'], ['春分', 'Spring Equinox', 'Mar 20'],
    ['清明', 'Clear and Bright', 'Apr 4'], ['谷雨', 'Grain Rain', 'Apr 20'], ['立夏', 'Start of Summer', 'May 5'], ['小满', 'Grain Buds', 'May 21'],
    ['芒种', 'Grain in Ear', 'Jun 5'], ['夏至', 'Summer Solstice', 'Jun 21'], ['小暑', 'Minor Heat', 'Jul 7'], ['大暑', 'Major Heat', 'Jul 22'],
    ['立秋', 'Start of Autumn', 'Aug 7'], ['处暑', 'End of Heat', 'Aug 23'], ['白露', 'White Dew', 'Sep 7'], ['秋分', 'Autumn Equinox', 'Sep 23'],
    ['寒露', 'Cold Dew', 'Oct 8'], ['霜降', 'Frost Descends', 'Oct 23'], ['立冬', 'Start of Winter', 'Nov 7'], ['小雪', 'Minor Snow', 'Nov 22']];
  var TRI_ORDER = ['乾', '兑', '离', '震', '巽', '坎', '艮', '坤'], TRI_BITS = [7, 3, 5, 1, 6, 2, 4, 0];

  function pt(r, deg) { return [r * Math.sin(deg * D), -r * Math.cos(deg * D)]; }
  function f1(v) { return v.toFixed(1); }
  function sector(r0, r1, d0, d1) {
    var a = pt(r1, d0), b = pt(r1, d1), c = pt(r0, d1), e = pt(r0, d0), big = (d1 - d0) > 180 ? 1 : 0;
    return 'M' + f1(a[0]) + ' ' + f1(a[1]) + 'A' + r1 + ' ' + r1 + ' 0 ' + big + ' 1 ' + f1(b[0]) + ' ' + f1(b[1]) +
      'L' + f1(c[0]) + ' ' + f1(c[1]) + 'A' + r0 + ' ' + r0 + ' 0 ' + big + ' 0 ' + f1(e[0]) + ' ' + f1(e[1]) + 'Z';
  }
  function circle(r, cls) { return '<circle class="' + cls + '" r="' + r + '"/>'; }
  function radial(r0, r1, deg, cls) { var a = pt(r0, deg), b = pt(r1, deg); return '<line class="' + cls + '" x1="' + f1(a[0]) + '" y1="' + f1(a[1]) + '" x2="' + f1(b[0]) + '" y2="' + f1(b[1]) + '"/>'; }
  // Text centred at radius r and bearing deg, its top towards the rim (upside down at the bottom, as on a luopan).
  function txt(r, deg, s, cls, style) {
    var p = pt(r, deg);
    return '<text class="' + cls + '" transform="translate(' + f1(p[0]) + ' ' + f1(p[1]) + ') rotate(' + f1(deg) + ')"' + (style ? ' style="' + style + '"' : '') + '>' + s + '</text>';
  }
  function grp(r, deg, inner) { var p = pt(r, deg); return '<g transform="translate(' + f1(p[0]) + ' ' + f1(p[1]) + ') rotate(' + f1(deg) + ')">' + inner + '</g>'; }

  function subDir(deg) {
    var i = FS().mountainIndex(deg); return { i: i, dir: DIRS[Math.floor(i / 3)], n: i % 3 + 1, label: DIRS[Math.floor(i / 3)] + (i % 3 + 1) };
  }
  function elementAt(deg) { var m = FS().mountainFor(deg); return m ? PAL_EL[m.palace] : 'Earth'; }
  var BADGE_COL = { Water: '#2f6fc0', Wood: '#3a8a3e', Fire: '#c8382c', Earth: '#a36f45', Metal: '#7d8496' };

  function ticks(rIn, rOut, numR, numSize) {
    var s = '';
    for (var d = 0; d < 360; d++) {
      var len = d % 10 === 0 ? 1 : d % 5 === 0 ? 0.65 : 0.4;
      s += radial(rOut - (rOut - rIn) * len, rOut, d, d % 10 === 0 ? 'lp-tk lp-tk10' : 'lp-tk');
      if (d % 10 === 0) s += txt(numR, d, String(d), 'lp-deg', 'font-size:' + numSize + 'px');
    }
    return s;
  }
  function mountains(r0, r1, big) {
    var s = '';
    for (var i = 0; i < 24; i++) {
      var d0 = 337.5 + i * 15, mid = d0 + 7.5, m = FS().mountainFor(norm(mid)), col = EL_COL[MT_EL[m.char]];
      s += '<path class="lp-cell" d="' + sector(r0, r1, d0, d0 + 15) + '"/>';
      s += txt(r1 - (r1 - r0) * 0.42, mid, m.char, 'lp-mt', 'fill:' + col + ';font-size:' + big + 'px');
      s += txt(r0 + (r1 - r0) * 0.14, mid, MT_PY[m.char], 'lp-py', 'font-size:' + Math.round(big * 0.32) + 'px');
    }
    return s;
  }
  function subDirRing(r0, r1, size) {
    var s = '';
    for (var i = 0; i < 24; i++) {
      var d0 = 337.5 + i * 15, mid = d0 + 7.5, sd = subDir(norm(mid));
      s += '<path class="lp-cell" d="' + sector(r0, r1, d0, d0 + 15) + '"/>';
      s += txt((r0 + r1) / 2, mid, sd.label, 'lp-sd', 'fill:' + EL_COL[PAL_EL[DIR_PAL[sd.dir]]] + ';font-size:' + size + 'px');
    }
    return s;
  }
  function laterRing(r0, r1, size) {
    var s = '';
    [1, 8, 3, 4, 9, 2, 7, 6].forEach(function (p) {
      var c = PAL_DEG[p], t = LATER[p];
      s += '<path class="lp-band" style="fill:' + EL_COL[PAL_EL[p]] + '" d="' + sector(r0, r1, c - 22.5, c + 22.5) + '"/>';
      s += txt((r0 + r1) / 2, c - 6, t[1] + ' ' + p, 'lp-tri', 'font-size:' + size + 'px');
      s += txt((r0 + r1) / 2, c + 13, t[2], 'lp-trig', 'font-size:' + Math.round(size * 1.25) + 'px');
    });
    return s;
  }
  function earlyRing(r0, r1, size) {
    var s = '';
    EARLY.forEach(function (e) { s += txt((r0 + r1) / 2 + size * 0.2, e[0], e[3], 'lp-trig lp-early', 'font-size:' + size + 'px'); s += txt(r0 + size * 0.25, e[0], e[2], 'lp-py', 'font-size:' + Math.round(size * 0.36) + 'px'); });
    for (var k = 0; k < 8; k++) s += radial(r0, r1, 22.5 + k * 45, 'lp-ln');
    return s;
  }
  function annualRing(r0, r1, grid, size) {
    var s = '';
    [1, 8, 3, 4, 9, 2, 7, 6].forEach(function (p) {
      var st = grid[p]; s += txt((r0 + r1) / 2, PAL_DEG[p], String(st), 'lp-ann', 'fill:' + STAR_COL[st] + ';font-size:' + size + 'px');
    });
    for (var k = 0; k < 8; k++) s += radial(r0, r1, 22.5 + k * 45, 'lp-ln');
    return s;
  }
  function termRing(r0, r1) {
    var s = '';
    for (var i = 0; i < 24; i++) {
      var d0 = 337.5 + i * 15, mid = d0 + 7.5, t = TERMS[i], nx = TERMS[(i + 1) % 24];
      s += radial(r0, r1, d0, 'lp-ln');
      s += txt(r1 - 11, mid, t[2] + ' – ' + nx[2], 'lp-term');
      s += txt(r0 + 11, mid, t[0] + ' ' + t[1], 'lp-term lp-termn');
    }
    return s;
  }
  function chartRing(r0, r1, period) {
    var s = '';
    for (var i = 0; i < 24; i++) {
      var d0 = 337.5 + i * 15, mid = norm(d0 + 7.5), ch;
      s += radial(r0, r1, d0, 'lp-ln');
      try { ch = FS().natalChart(period, mid); } catch (e) { continue; }
      var f = FS().mountainFor(mid), fp = f.palace, fd = PAL_DEG[fp], cells = '';
      // Lay the 3×3 out with the facing palace at the top (towards the rim) and the sitting palace at the bottom.
      [1, 8, 3, 4, 9, 2, 7, 6, 5].forEach(function (p) {
        var col, row;
        if (p === 5) { col = 0; row = 0; }
        else { var rel = norm(PAL_DEG[p] - fd), k = Math.round(rel / 45) % 8; col = [0, 1, 1, 1, 0, -1, -1, -1][k]; row = [-1, -1, 0, 1, 1, 1, 0, -1][k]; }
        var x = col * 25, y = row * 14 + 4, m = ch.mountainStars[p], b = ch.periodGrid[p], w = ch.waterStars[p];
        cells += '<text class="lp-fs" x="' + x + '" y="' + y + '"><tspan style="fill:' + STAR_COL[m] + '">' + m + '</tspan><tspan style="fill:' + STAR_COL[b] + ';opacity:.8">' + b + '</tspan><tspan style="fill:' + STAR_COL[w] + '">' + w + '</tspan></text>';
      });
      cells += '<text class="lp-mk" x="0" y="-21">↑</text><text class="lp-mk" x="0" y="31">T</text>';
      s += grp((r0 + r1) / 2 + 2, mid, cells);
    }
    return s;
  }
  function hexBars(upper, lower) {
    var bu = TRI_BITS[TRI_ORDER.indexOf(upper)], bl = TRI_BITS[TRI_ORDER.indexOf(lower)], s = '';
    // Line 6 (top of the upper trigram) on the outside.
    for (var line = 6; line >= 1; line--) {
      var bit = line > 3 ? (bu >> (line - 4)) & 1 : (bl >> (line - 1)) & 1, y = (6 - line) * 3.6 - 10;
      s += bit ? '<rect x="-6.5" y="' + f1(y) + '" width="13" height="2.3"/>' : '<rect x="-6.5" y="' + f1(y) + '" width="5.6" height="2.3"/><rect x="0.9" y="' + f1(y) + '" width="5.6" height="2.3"/>';
    }
    return '<g class="lp-hex">' + s + '</g>';
  }
  function hexRing(r0, r1) {
    var s = '';
    for (var i = 0; i < 64; i++) {
      var d0 = i * 5.625, mid = d0 + 2.8125, h = FS().hexAt(mid);
      s += radial(r0, r1, d0, 'lp-ln lp-ln-thin');
      s += grp(r1 - 17, mid, hexBars(h.upper, h.lower));
      s += txt(r0 + 15, mid, h.element + '·' + h.period, 'lp-hexn', 'fill:' + STAR_COL[h.element]);
      s += txt(r0 + 6, mid, String(h.number), 'lp-hexk');
    }
    return s;
  }

  /** The dial as SVG. opts: { period, annualGrid, full } — full = every ring (the close view). */
  function dial(opts) {
    var g = opts.annualGrid, s = '';
    if (opts.full) {
      s += circle(500, 'lp-bg') + ticks(470, 500, 486, 15).replace(/lp-deg"/g, 'lp-deg" ');
      s += circle(470, 'lp-rule') + termRing(436, 470);
      s += circle(436, 'lp-rule') + annualRing(414, 436, g, 18);
      s += circle(414, 'lp-rule') + chartRing(356, 414, opts.period);
      s += circle(356, 'lp-rule') + subDirRing(332, 356, 15);
      s += circle(332, 'lp-rule') + hexRing(276, 332);
      s += circle(276, 'lp-rule') + mountains(222, 276, 30);
      s += circle(222, 'lp-rule') + laterRing(184, 222, 15);
      s += earlyRing(140, 184, 22);
      s += circle(140, 'lp-rule') + ticks(116, 140, 0, 0).replace(/<text[^>]*>\d+<\/text>/g, '') + circle(116, 'lp-core');
      return '<svg class="lp-svg" viewBox="-505 -505 1010 1010"><g class="lp-rot">' + s + '</g></svg>';
    }
    s += circle(470, 'lp-bg') + ticks(440, 470, 488, 17);
    s += circle(440, 'lp-rule') + annualRing(376, 440, g, 56);
    s += circle(376, 'lp-rule') + subDirRing(334, 376, 24);
    s += circle(334, 'lp-rule') + mountains(258, 334, 48);
    s += circle(258, 'lp-rule') + laterRing(190, 258, 27);
    s += earlyRing(128, 190, 42) + circle(128, 'lp-core');
    DIRS.forEach(function (d, k) { s += txt(535, k * 45, d, 'lp-dir', 'fill:' + EL_COL[PAL_EL[DIR_PAL[d]]]); });
    return '<svg class="lp-svg" viewBox="-570 -570 1140 1140"><g class="lp-rot">' + s + '</g></svg>';
  }

  /* ================= the heading ================= */

  var S = { on: false, mode: null, raw: null, vx: 0, vy: 0, h: null, acc: null, field: null, relative: false,
    buf: [], fbuf: [], pitch: null, roll: null, elev: null, upright: false, t: 0, handle: null, web: null, err: null };

  function feed(h, acc, field, x) {
    if (typeof h !== 'number' || !isFinite(h)) return;
    var r = h * D, t = Date.now();
    if (S.raw === null) { S.vx = Math.cos(r); S.vy = Math.sin(r); }
    else { var k = 0.15; S.vx += k * (Math.cos(r) - S.vx); S.vy += k * (Math.sin(r) - S.vy); }
    S.raw = h; S.h = norm(Math.atan2(S.vy, S.vx) / D); S.t = t;
    if (acc !== undefined && acc !== null) S.acc = acc;
    if (field !== undefined && field !== null) { S.field = field; S.fbuf.push(field); if (S.fbuf.length > 50) S.fbuf.shift(); }
    if (x) { S.pitch = x.pitch; S.roll = x.roll; S.elev = x.elev; S.upright = !!x.upright; }
    S.buf.push({ h: h, t: t }); while (S.buf.length && t - S.buf[0].t > 2000) S.buf.shift();
  }
  /** Spread of the raw readings over the last couple of seconds, in degrees (circular standard deviation). */
  function spread() {
    if (S.buf.length < 8 || S.buf[S.buf.length - 1].t - S.buf[0].t < 1500) return null;
    var x = 0, y = 0; S.buf.forEach(function (d) { x += Math.cos(d.h * D); y += Math.sin(d.h * D); });
    var R = Math.sqrt(x * x + y * y) / S.buf.length;
    return Math.sqrt(Math.max(0, -2 * Math.log(Math.min(1, R)))) / D;
  }
  /** Heading from W3C alpha, beta, gamma: the top edge when the phone is nearer flat, the back when upright. */
  function fromEuler(alpha, beta, gamma, screenAngle) {
    var a = (alpha || 0) * D, b = (beta || 0) * D, g = (gamma || 0) * D;
    var cA = Math.cos(a), sA = Math.sin(a), cB = Math.cos(b), sB = Math.sin(b), cG = Math.cos(g), sG = Math.sin(g);
    var tE = -sA * cB, tN = cA * cB;
    if (Math.sqrt(tE * tE + tN * tN) > 0.45) return norm(Math.atan2(tE, tN) / D + (screenAngle || 0));
    var E = -cA * sG - sA * sB * cG, N = -sA * sG + cA * sB * cG;
    return norm(Math.atan2(E, N) / D);
  }
  // Level and camera elevation from W3C beta (front-back) and gamma (left-right).
  function tiltOf(beta, gamma) {
    var b = (beta || 0) * D, g = (gamma || 0) * D;
    return { pitch: beta || 0, roll: gamma || 0, elev: Math.asin(Math.max(-1, Math.min(1, -Math.cos(b) * Math.cos(g)))) / D, upright: Math.abs(beta || 0) > 63 };
  }
  function screenAngle() {
    try { return (global.screen && global.screen.orientation && global.screen.orientation.angle) || global.orientation || 0; } catch (e) { return 0; }
  }
  function nativePlugin() {
    var Cp = global.Capacitor;
    if (!Cp || !(Cp.isNativePlatform && Cp.isNativePlatform())) return null;
    if (Cp.isPluginAvailable && !Cp.isPluginAvailable('QPCompass')) return null;
    try { return Cp.registerPlugin ? Cp.registerPlugin('QPCompass') : (Cp.Plugins && Cp.Plugins.QPCompass) || null; } catch (e) { return (Cp.Plugins && Cp.Plugins.QPCompass) || null; }
  }

  function start(onError) {
    if (S.on) return Promise.resolve(S.mode);
    S.on = true; S.err = null; S.raw = null; S.h = null; S.buf = []; S.fbuf = []; S.relative = false; S.acc = null; S.field = null; S.pitch = S.roll = S.elev = null;
    var P = nativePlugin();
    if (P) {
      S.mode = 'native';
      return Promise.resolve(P.addListener('heading', function (d) { feed(d.heading, d.accuracy, d.field, d); }))
        .then(function (h) { S.handle = h; return P.start(); })
        .then(function (r) { if (r && r.available === false) throw new Error('This phone has no compass sensor.'); return 'native'; })
        .catch(function (e) { S.err = (e && e.message) || 'The compass sensor could not be started.'; if (onError) onError(S.err); return 'none'; });
    }
    S.mode = 'web';
    var onAbs = function (e) {
      if (typeof e.webkitCompassHeading === 'number') { feed(e.webkitCompassHeading, e.webkitCompassAccuracy >= 0 && e.webkitCompassAccuracy < 20 ? 3 : e.webkitCompassAccuracy >= 0 ? 1 : null, null, tiltOf(e.beta, e.gamma)); return; }
      if (e.type === 'deviceorientation' && !e.absolute) { S.relative = true; return; }
      if (typeof e.alpha !== 'number') return;
      feed(fromEuler(e.alpha, e.beta, e.gamma, screenAngle()), null, null, tiltOf(e.beta, e.gamma));
    };
    var ev = ('ondeviceorientationabsolute' in global) ? 'deviceorientationabsolute' : 'deviceorientation';
    var attach = function () { global.addEventListener(ev, onAbs, true); S.web = { ev: ev, fn: onAbs }; return 'web'; };
    if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') {
      return DeviceOrientationEvent.requestPermission().then(function (r) {
        if (r === 'granted') return attach();
        S.err = 'Permission for motion and orientation was declined.'; if (onError) onError(S.err); return 'none';
      }).catch(function () { S.err = 'The device refused the orientation request.'; if (onError) onError(S.err); return 'none'; });
    }
    return Promise.resolve(attach());
  }
  function stop() {
    if (!S.on) return;
    S.on = false;
    if (S.web) { global.removeEventListener(S.web.ev, S.web.fn, true); S.web = null; }
    if (S.mode === 'native') {
      var P = nativePlugin();
      try { if (S.handle && S.handle.remove) S.handle.remove(); } catch (e) {}
      try { if (P) P.stop(); } catch (e) {}
      S.handle = null;
    }
  }
  /** Live state for the screen. interference: the field is far from the Earth's 25–65 µT, or the sensor says it is unreliable. */
  function state() {
    var sp = spread(), f = S.field, fv = null;
    if (S.fbuf.length > 10) { var mn = Math.min.apply(null, S.fbuf), mx = Math.max.apply(null, S.fbuf); fv = mx - mn; }
    var interference = (typeof f === 'number' && f > 0 && (f < 25 || f > 65)) || S.acc === 0 || (fv !== null && fv > 6);
    return { on: S.on, mode: S.mode, heading: S.h, raw: S.raw, accuracy: S.acc, field: f, spread: sp, relative: S.relative && S.h === null,
      lowCal: S.acc === 1 || S.acc === 2, fieldVar: fv, pitch: S.pitch, roll: S.roll, elev: S.elev, upright: S.upright, stale: S.h !== null && Date.now() - S.t > 2500, interference: !!interference, err: S.err };
  }

  function needsGesture() { return !nativePlugin() && typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function'; }

  /** Magnetic declination (east positive) from the phone's World Magnetic Model, native only. */
  function declination(lat, lon) {
    var P = nativePlugin();
    if (!P || !P.declination) return Promise.resolve(null);
    return P.declination({ lat: lat, lon: lon }).then(function (r) { return r && typeof r.declination === 'number' ? r.declination : null; }).catch(function () { return null; });
  }

  global.QPLuopan = { declination: declination, needsGesture: needsGesture, dial: dial, start: start, stop: stop, state: state, subDir: subDir, elementAt: elementAt, fromEuler: fromEuler,
    EL_COL: EL_COL, BADGE_COL: BADGE_COL, STAR_COL: STAR_COL, MT_EL: MT_EL, TERMS: TERMS, _feed: feed };
})(typeof window !== 'undefined' ? window : globalThis);
