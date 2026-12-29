/*
 * QiPath chart reports as PDF: BaZi, Zi Wei Dou Shu, Feng Shui and the Combined reading.
 *
 * A report is made from the app's own chart screens. The app renders each screen off-screen (see renderChartPdf in
 * app.js) and hands the finished elements here; this module walks them and lays out their headings, rows, paragraphs,
 * meters and notes on A4 pages with the planner's page kit (QPPlanner.Doc), so the PDF always says what the screen says.
 * The Four Pillars and the Zi Wei board are drawn natively, since a grid of boxes does not survive as text.
 * Buttons, inputs, AI panels, SVG and canvas drawings are left out.
 */
(function (global) {
  'use strict';
  var C = global.QPCore, S = global.QPSystems;
  var W = 595, H = 842, M = 42, BOTTOM = H - 46;
  var INK = '#2A211A', SOFT = '#6D6053', RULE = '#D8CDB9', RED = '#A8341F', GREEN = '#3E7355', BRASS = '#96742A', BAR = '#E9E0CF', LAC = '#17120E';

  var REPORTS = {
    bazi: { title: 'BaZi Report', cn: '八字', file: 'BaZi',
      sections: [['bazi', 'Your BaZi chart'], ['elements', 'Elements'], ['luck', 'Luck pillars']],
      blurb: 'Your Four Pillars, Day Master, elements, Nayin, Ten Gods, structure and luck pillars.' },
    zwds: { title: 'Zi Wei Dou Shu Report', cn: '紫微斗數', file: 'ZiWei',
      sections: [['zwds', 'Your Zi Wei chart'], ['zwperiods', 'Zi Wei periods']],
      blurb: 'The twelve-palace board, your Life palace, the palaces read in turn, and the decade and year periods.' },
    fengshui: { title: 'Feng Shui Report', cn: '風水', file: 'FengShui',
      sections: [['fs', 'Feng Shui']],
      blurb: 'Your Eight Mansions directions, this year\'s afflictions and, once a property has its facing, its flying star chart.' },
    combined: { title: 'Combined Report', cn: '合參', file: 'Combined',
      sections: [['combined', 'Combined reading']],
      blurb: 'BaZi, Zi Wei, Qimen Destiny, Qi Zheng and He Luo weighed together, area by area.' }
  };

  /* ---------------- reading the screen ---------------- */
  var SKIP_TAGS = { BUTTON: 1, INPUT: 1, SELECT: 1, TEXTAREA: 1, LABEL: 1, SCRIPT: 1, STYLE: 1, SVG: 1, CANVAS: 1, AUDIO: 1, VIDEO: 1, IMG: 1, svg: 1 };
  var INLINE = { B: 1, STRONG: 1, I: 1, EM: 1, SMALL: 1, SPAN: 1, A: 1, CODE: 1, SUB: 1, SUP: 1, U: 1, ABBR: 1, MARK: 1, Q: 1, TIME: 1 };
  function skip(el) {
    if (SKIP_TAGS[el.tagName]) return true;
    if (el.hidden || (el.style && el.style.display === 'none')) return true;
    var c = el.classList;
    if (c.contains('savebar') || c.contains('seg') || c.contains('two') || c.contains('aipanel') || c.contains('pdf-skip')) return true;
    if (c.contains('tech-links') || (el.tagName === 'DETAILS' && c.contains('tech'))) return true;   // jump chips and "Explain with AI"
    if (el.id && /^ai[A-Z]|^aiExplain|Msg$/.test(el.id)) return true;
    return false;
  }
  function isInline(n) { return n.nodeType === 3 || (n.nodeType === 1 && (INLINE[n.tagName] || n.tagName === 'BR') && !hasBlock(n)); }
  function hasBlock(el) {
    for (var i = 0; i < el.children.length; i++) { var c = el.children[i]; if (!INLINE[c.tagName] && c.tagName !== 'BR') return true; if (hasBlock(c)) return true; }
    return false;
  }
  /** Plain text with <br> and block edges as line breaks, whitespace tidied. */
  function textOf(el) {
    var out = '';
    (function go(n) {
      if (n.nodeType === 3) { out += n.nodeValue; return; }
      if (n.nodeType !== 1 || skip(n)) return;
      if (n.tagName === 'BR') { out += '\n'; return; }
      var block = !INLINE[n.tagName];
      if (block && out && !/\n$/.test(out)) out += '\n';
      if (n.tagName === 'SMALL' && out && !/\s$/.test(out)) out += ' ';   // "Weak" + <small>健康</small> reads "Weak 健康"
      for (var i = 0; i < n.childNodes.length; i++) go(n.childNodes[i]);
      if (n.tagName === 'SMALL' && !block) out += ' ';
      if (block && !/\n$/.test(out)) out += '\n';
    })(el);
    return out.split('\n').map(function (l) { return l.replace(/\s+/g, ' ').trim(); }).filter(Boolean).join('\n');
  }
  function inHint(el) { return !!(el.closest && el.closest('.hint')); }
  function tone(el) {
    if (!el.querySelector) return null;
    var only = el.children.length === 1 ? el.children[0] : null;
    if (el.classList.contains('good-t') || (only && only.classList.contains('good-t') && textOf(only) === textOf(el))) return GREEN;
    if (el.classList.contains('bad-t') || (only && only.classList.contains('bad-t') && textOf(only) === textOf(el))) return RED;
    return null;
  }

  /* ---------------- laying it out ---------------- */
  function para(d, s, o) {
    o = o || {};
    String(s).split('\n').forEach(function (line) {
      if (!line) return;
      var size = o.size || 9.5, lh = size * 1.45, x = M + (o.indent || 0), width = W - M - x;
      d.wrap(line, width, size, o.bold).forEach(function (l) {
        if (d.y + lh > BOTTOM) d.page();
        d.y += lh; d.text(l, x, d.y - lh * 0.28, size, o.color || INK, 'left', o.bold);
      });
    });
    d.y += o.after === undefined ? 4 : o.after;
  }
  function heading(d, h2) {
    var title = '', note = '';
    for (var i = 0; i < h2.childNodes.length; i++) {
      var n = h2.childNodes[i];
      if (n.nodeType === 1 && n.tagName === 'EM') note += textOf(n) + ' '; else title += n.nodeType === 3 ? n.nodeValue : textOf(n);
    }
    title = title.replace(/\s+/g, ' ').trim(); note = note.trim();
    if (d.y + 60 > BOTTOM) d.page();
    d.y += 6;
    d.wrap(title, W - 2 * M, 12.5, true).forEach(function (l) { d.y += 16; d.text(l, M, d.y - 3, 12.5, RED, 'left', true); });
    if (note) d.wrap(note, W - 2 * M, 8.5).forEach(function (l) { d.y += 12; d.text(l, M, d.y - 2, 8.5, SOFT); });
    d.y += 4; d.line(M, d.y, W - M, d.y, RULE); d.y += 5;
  }
  function meterPct(el) {
    var i = el.querySelector('.meter i, .meter > *');
    var m = i && /width:\s*([\d.]+)%/.exec(i.getAttribute('style') || '');
    return m ? Math.max(0, Math.min(100, +m[1])) : null;
  }
  /** A label and value side by side; long values run on, page by page. */
  function row(d, kEl, vEl) {
    var LW = 150, size = 9, lh = 12.6, vx = M + LW + 8, vw = W - M - vx;
    var kText = kEl ? textOf(kEl).split('\n') : [];
    var kLines = [];
    kText.forEach(function (t, i) { d.wrap(t, LW, i ? 7.5 : 8.5, i === 0).forEach(function (l) { kLines.push({ s: l, small: i > 0 }); }); });
    var pct = vEl ? meterPct(vEl) : null, vText = vEl ? textOf(vEl) : '', vLines = [], col = vEl ? tone(vEl) : null;
    vText.split('\n').forEach(function (t) { d.wrap(t, vw, size).forEach(function (l) { vLines.push(l); }); });
    var n = Math.max(kLines.length, vLines.length, 1);
    if (d.y + Math.min(3, n) * lh + (pct !== null ? 11 : 0) + 4 > BOTTOM) d.page();
    var y = d.y + 2;
    if (pct !== null) { d.rect(vx, y + 3, vw * 0.7, 6, BAR); d.rect(vx, y + 3, Math.max(1, vw * 0.7 * pct / 100), 6, BRASS); }
    var vy = y + (pct !== null ? 11 : 0);
    for (var i = 0; i < n; i++) {
      var ky = y + i * lh, yy = vy + i * lh;
      if (Math.max(ky, yy) + lh > BOTTOM) { d.page(); y = d.y + 2 - i * lh; vy = y; ky = y + i * lh; yy = ky; }
      if (kLines[i]) d.text(kLines[i].s, M, ky + 9, kLines[i].small ? 7.5 : 8.5, kLines[i].small ? SOFT : INK, 'left', !kLines[i].small);
      if (vLines[i]) d.text(vLines[i], vx, yy + 9, size, col || INK);
    }
    d.y = Math.max(y + Math.max(kLines.length, 1) * lh, vy + vLines.length * lh) + 4;
    d.line(M, d.y - 2, W - M, d.y - 2, '#EAE2D3');
  }
  function walk(d, el, ctx) {
    var buf = [];
    function flush() {
      if (!buf.length) return;
      var holder = global.document.createElement('div');
      buf.forEach(function (n) { holder.appendChild(n.cloneNode(true)); });
      var t = textOf(holder); buf = [];
      if (t) para(d, t, inHint(el) ? { size: 8, color: SOFT } : { size: 9.5, color: tone(holder) || INK });
    }
    for (var i = 0; i < el.childNodes.length; i++) {
      var n = el.childNodes[i];
      if (n.nodeType === 3) { if (n.nodeValue.trim()) buf.push(n); continue; }
      if (n.nodeType !== 1 || skip(n)) continue;
      if (isInline(n)) { buf.push(n); continue; }
      flush();
      block(d, n, ctx);
    }
    flush();
  }
  function block(d, n, ctx) {
    var c = n.classList, tag = n.tagName;
    if (c.contains('pdf-pillars')) { drawMomentPillars(d, JSON.parse(n.getAttribute('data-p'))); return; }
    if (c.contains('pdf-qmboard')) { drawQmBoard(d, JSON.parse(n.getAttribute('data-b'))); return; }
    if (c.contains('pdf-script')) { drawScript(d, textOf(n)); return; }
    if (c.contains('pillars')) { drawPillars(d, ctx.user); return; }
    if (c.contains('board')) { drawBoard(d, ctx.user); return; }
    var cols = gridCols(n);
    if (cols) { drawGrid(d, n, cols); return; }
    if (tag === 'H2') { heading(d, n); return; }
    if (tag === 'H3' || tag === 'H4' || tag === 'SUMMARY') { d.y += 3; para(d, textOf(n), { size: tag === 'SUMMARY' ? 10 : 10.5, bold: true, color: tone(n) || INK, after: 2 }); return; }
    if (c.contains('rows')) {
      Array.prototype.forEach.call(n.children, function (r) {
        if (skip(r)) return;
        if (r.classList.contains('row')) row(d, r.querySelector(':scope > .k'), r.querySelector(':scope > .v'));
        else walk(d, r, ctx);
      });
      d.y += 4; return;
    }
    if (c.contains('row') && n.querySelector(':scope > .k')) { row(d, n.querySelector(':scope > .k'), n.querySelector(':scope > .v')); return; }
    if (tag === 'UL' || tag === 'OL') {
      Array.prototype.forEach.call(n.children, function (li) { if (!skip(li)) para(d, '• ' + textOf(li), { size: 9.5, indent: 6, after: 2 }); });
      d.y += 3; return;
    }
    if (tag === 'TABLE') {
      Array.prototype.forEach.call(n.querySelectorAll('tr'), function (tr) {
        var cells = Array.prototype.map.call(tr.children, function (td) { return textOf(td).replace(/\n/g, ' '); }).filter(Boolean);
        if (cells.length) para(d, cells.join('  ·  '), { size: 8.5, bold: tr.querySelector('th') !== null, after: 1 });
      });
      d.y += 4; return;
    }
    if (c.contains('meter')) return;
    if (c.contains('hint')) { para(d, textOf(n), { size: 8, color: SOFT, after: 5 }); return; }
    if (c.contains('block')) { if (d.y + 80 > BOTTOM) d.page(); walk(d, n, ctx); d.y += 6; return; }
    if (tag === 'DETAILS') { d.y += 2; walk(d, n, ctx); d.y += 4; return; }
    if (!hasBlock(n)) {
      var t = textOf(n);
      if (t) para(d, t, inHint(n) ? { size: 8, color: SOFT } : { size: c.contains('empty') ? 9 : 9.5, color: tone(n) || (c.contains('empty') ? SOFT : INK), after: c.contains('plain') ? 3 : 5 });
      return;
    }
    walk(d, n, ctx);
  }

  /* ---------------- grids: flying star squares and other cell layouts ---------------- */
  /** Columns of a CSS grid of small cells (2 to 6 across), or 0 when the element is not one. */
  function gridCols(el) {
    var cs; try { cs = global.getComputedStyle(el); } catch (e) { return 0; }
    if (!cs || cs.display !== 'grid') return 0;
    var cols = String(cs.gridTemplateColumns || '').split(/\s+/).filter(function (x) { return /\d/.test(x); }).length;
    if (cols < 2 || cols > 6) return 0;
    var cells = Array.prototype.filter.call(el.children, function (c) { return !skip(c); });
    if (cells.length < cols) return 0;
    return cells.every(function (c) { return textOf(c).split('\n').length <= 8; }) ? cols : 0;
  }
  function drawGrid(d, el, cols) {
    var cells = Array.prototype.filter.call(el.children, function (c) { return !skip(c); });
    var cw = (W - 2 * M) / cols, lh = 11;
    for (var r = 0; r * cols < cells.length; r++) {
      var rowCells = cells.slice(r * cols, r * cols + cols).map(function (c) {
        var lines = [];
        textOf(c).split('\n').forEach(function (t, i) { d.wrap(t, cw - 10, i === 0 ? 8.5 : 8, i === 0).forEach(function (l) { lines.push({ s: l, first: i === 0 }); }); });
        var cl = c.classList, fill = cl.contains('good') ? '#EAF0E4' : cl.contains('bad') ? '#F6E7DF' : cl.contains('ming') || cl.contains('on') ? '#F1EADB' : null;
        return { lines: lines, fill: fill };
      });
      var h = Math.max.apply(null, rowCells.map(function (x) { return x.lines.length; })) * lh + 12;
      if (d.y + h > BOTTOM) d.page();
      rowCells.forEach(function (x, i) {
        var cx = M + i * cw;
        if (x.fill) d.rect(cx, d.y, cw, h, x.fill);
        d.g.strokeStyle = RULE; d.g.lineWidth = 0.6; d.g.strokeRect(cx, d.y, cw, h);
        x.lines.forEach(function (l, k) { d.text(l.s, cx + cw / 2, d.y + 13 + k * lh, l.first ? 8.5 : 8, l.first ? INK : SOFT, 'center', l.first); });
      });
      d.y += h;
    }
    d.y += 8;
  }

  /* ---------------- native drawings ---------------- */
  function drawPillars(d, user) {
    var p = user.pillars, cols = [['Year', p.year], ['Month', p.month], ['Day', p.day], ['Hour', p.hour]];
    var cw = (W - 2 * M) / 4, h = 116;
    if (d.y + h + 8 > BOTTOM) d.page();
    var y = d.y;
    cols.forEach(function (c, i) {
      var x = M + i * cw, mid = x + cw / 2, dm = c[0] === 'Day';
      if (dm) d.rect(x, y, cw, h, '#F1EADB');
      d.g.strokeStyle = RULE; d.g.lineWidth = 0.6; d.g.strokeRect(x, y, cw, h);
      d.text(c[0], mid, y + 12, 7.5, SOFT, 'center');
      d.text(dm ? 'Day Master' : C.tenGod(p.day.stem, c[1].stem).en, mid, y + 24, 7.5, dm ? BRASS : SOFT, 'center', dm);
      d.text(C.STEMS[c[1].stem], mid, y + 50, 22, INK, 'center', true);
      d.text(C.BRANCHES[c[1].branch], mid, y + 78, 22, INK, 'center', true);
      var hid = (C.HIDDEN[c[1].branch] || []).map(function (s) { return C.STEMS[s] + ' ' + C.tenGod(p.day.stem, s).en; });
      hid.forEach(function (t, k) { d.text(t, mid, y + 92 + k * 9, 6.5, SOFT, 'center'); });
    });
    d.y = y + h + 6;
    para(d, 'Large characters: the stem above, the branch below. Under each branch: its hidden stems and their Ten Gods.', { size: 7.5, color: SOFT });
  }
  /**
   * The Four Pillars of any moment (not the profile's birth chart).
   * p: { cols: [{ label, stem, branch, nayin }] (year, month, day, hour), dayStem, note }
   * Ten Gods are read from the moment's day stem; the day column is shaded.
   */
  function drawMomentPillars(d, p) {
    var n = p.cols.length, cw = (W - 2 * M) / n, h = 142;
    if (d.y + h + 20 > BOTTOM) d.page();
    var y = d.y;
    p.cols.forEach(function (c, i) {
      var x = M + i * cw, mid = x + cw / 2, dm = i === 2;
      if (dm) d.rect(x, y, cw, h, '#F1EADB');
      d.g.strokeStyle = RULE; d.g.lineWidth = 0.6; d.g.strokeRect(x, y, cw, h);
      d.text(c.label, mid, y + 13, 8, SOFT, 'center', true);
      d.text(dm ? '日主 Day Master' : C.tenGod(p.dayStem, c.stem).cn + ' ' + C.tenGod(p.dayStem, c.stem).en, mid, y + 26, 7.5, dm ? BRASS : SOFT, 'center', dm);
      d.text(C.STEMS[c.stem], mid, y + 54, 24, INK, 'center', true);
      d.text(C.BRANCHES[c.branch], mid, y + 84, 24, INK, 'center', true);
      var hid = (C.HIDDEN[c.branch] || []).map(function (s) { return C.STEMS[s] + ' ' + C.tenGod(p.dayStem, s).cn; });
      d.text(hid.join('  '), mid, y + 102, 7.5, SOFT, 'center');
      if (c.nayin) d.text(c.nayin, mid, y + 116, 8, INK, 'center');
      if (c.extra) d.text(c.extra, mid, y + 130, 7, SOFT, 'center');
    });
    d.y = y + h + 6;
    para(d, p.note || 'Stem above, branch below. Ten Gods are read from the day stem; under each branch are its hidden stems, then the 納音 element.', { size: 7.5, color: SOFT, after: 6 });
  }
  /**
   * A Qimen nine-palace board, south at the top as on the classical plate.
   * b: { cells: { 1..9: { num, name, dir, hs, es, hs2, star, door, deity, tags: [] , tone } }, mark: [nums], centre: [lines], note }
   */
  function drawQmBoard(d, b) {
    var L = [[4, 9, 2], [3, 5, 7], [8, 1, 6]], cw = (W - 2 * M) / 3, ch = 104;
    if (d.y + ch * 3 + 24 > BOTTOM) d.page();
    var y0 = d.y, marks = b.mark || [];
    L.forEach(function (row, r) {
      row.forEach(function (num, c) {
        var x = M + c * cw, y = y0 + r * ch, cell = b.cells[num];
        var on = marks.indexOf(num) >= 0;
        if (on) d.rect(x, y, cw, ch, '#F1EADB'); else if (cell && cell.tone === 'good') d.rect(x, y, cw, ch, '#EEF2E6'); else if (cell && cell.tone === 'bad') d.rect(x, y, cw, ch, '#F7ECE6');
        d.g.strokeStyle = on ? '#B0772C' : RULE; d.g.lineWidth = on ? 1.6 : 0.6; d.g.strokeRect(x, y, cw, ch);
        if (num === 5) {
          (b.centre || []).forEach(function (t, k) { d.text(t, x + cw / 2, y + 30 + k * 14, k === 0 ? 11 : 8.5, k === 0 ? INK : SOFT, 'center', k === 0); });
          return;
        }
        if (!cell) return;
        d.text(num + ' ' + cell.name + ' · ' + cell.dir, x + 6, y + 12, 7.5, SOFT, 'left');
        if (cell.tags && cell.tags.length) d.text(cell.tags.join(' '), x + cw - 6, y + 12, 7.5, RED, 'right', true);
        d.text(cell.deity || '', x + cw / 2, y + 30, 10, INK, 'center', true);
        d.text(cell.star + (cell.star2 ? ' ' + cell.star2 : ''), x + 10, y + 52, 10.5, INK, 'left', true);
        d.text(cell.hs + (cell.hs2 ? cell.hs2 : ''), x + cw - 10, y + 52, 15, INK, 'right', true);
        d.text(cell.door || '', x + 10, y + 78, 10.5, cell.doorGood ? GREEN : cell.doorBad ? RED : INK, 'left', true);
        d.text(cell.es || '', x + cw - 10, y + 78, 15, SOFT, 'right', true);
        if (cell.foot) d.text(cell.foot, x + cw / 2, y + ch - 8, 7, SOFT, 'center');
      });
    });
    d.y = y0 + ch * 3 + 6;
    para(d, b.note || 'Each palace: the deity at the top, star and heaven stem in the middle, door and earth stem below. South is at the top.', { size: 7.5, color: SOFT, after: 6 });
  }
  /** A script set apart in a framed box, to be read aloud. */
  function drawScript(d, t) {
    var lines = [];
    t.split('\n').forEach(function (s) { if (!s.trim()) { lines.push(''); return; } d.wrap(s.trim(), W - 2 * M - 28, 11, false).forEach(function (l) { lines.push(l); }); });
    var lh = 16, i = 0;
    while (i < lines.length) {
      var room = Math.floor((BOTTOM - d.y - 24) / lh);
      if (room < 3) { d.page(); continue; }
      var part = lines.slice(i, i + room), h = part.length * lh + 20;
      d.rect(M, d.y, W - 2 * M, h, '#F7F1E4');
      d.g.strokeStyle = '#C8A24A'; d.g.lineWidth = 0.8; d.g.strokeRect(M, d.y, W - 2 * M, h);
      part.forEach(function (l, k) { d.text(l, M + 14, d.y + 18 + k * lh, 11, INK, 'left'); });
      d.y += h + 8; i += part.length;
    }
  }
  function drawBoard(d, user) {
    var z = user.zwds, layout = [[5, 6, 7, 8], [4, null, null, 9], [3, null, null, 10], [2, 1, 0, 11]];
    var cw = (W - 2 * M) / 4, ch = 96;
    if (d.y + ch * 4 + 8 > BOTTOM) d.page();
    var y0 = d.y;
    layout.forEach(function (rowL, r) {
      rowL.forEach(function (bi, c) {
        if (bi === null) return;
        var pal = z.palaces[bi], x = M + c * cw, y = y0 + r * ch;
        if (pal.isMing) d.rect(x, y, cw, ch, '#F1EADB');
        d.g.strokeStyle = RULE; d.g.lineWidth = 0.6; d.g.strokeRect(x, y, cw, ch);
        var stars = pal.stars.length ? pal.stars.map(function (s, si) { var g = pal.bright ? pal.bright[si] : ''; return s + (g ? ' ' + g : ''); }) : ['—'];
        stars.slice(0, 4).forEach(function (s, k) { d.text(s, x + 6, y + 15 + k * 13, 10, pal.stars.length ? INK : SOFT, 'left', true); });
        var mn = (pal.minors || []).map(function (s) { return (S && S.MINOR_ABBR && S.MINOR_ABBR[s]) || s; }).join(' ');
        if (mn) d.wrap(mn, cw - 12, 7.5).slice(0, 2).forEach(function (l, k) { d.text(l, x + 6, y + ch - 36 + k * 9, 7.5, SOFT); });
        d.text(pal.name + (pal.isShen ? ' · 身' : ''), x + 6, y + ch - 8, 8.5, pal.isMing ? RED : INK, 'left', true);
        d.text(pal.stemCn + pal.branchCn, x + cw - 6, y + ch - 8, 8.5, SOFT, 'right');
      });
    });
    var cx = M + cw, cy = y0 + ch, mw = cw * 2;
    d.g.strokeStyle = RULE; d.g.lineWidth = 0.6; d.g.strokeRect(cx, cy, mw, ch * 2);
    d.text(z.mingStars.join(' ') || '空宫', cx + mw / 2, cy + ch - 14, 20, INK, 'center', true);
    d.text(z.juCn + ' · ' + z.juEn, cx + mw / 2, cy + ch + 10, 9, SOFT, 'center');
    d.text('Life palace in ' + C.BRANCHES[z.ming] + ' · Body palace in ' + C.BRANCHES[z.shen], cx + mw / 2, cy + ch + 24, 9, SOFT, 'center');
    d.y = y0 + ch * 4 + 6;
    para(d, 'Each palace: its major stars with brightness, minor stars below, then the palace name and its stem and branch. Shaded: the Life palace.', { size: 7.5, color: SOFT });
  }

  /* ---------------- the document ---------------- */
  function isoLong(dt) {
    var MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    return dt.d + ' ' + MON[dt.m - 1] + ' ' + dt.y;
  }
  /**
   * kind: bazi | zwds | fengshui | combined. sections: [{ key, heading, el }] from the app. onPage gets each finished canvas.
   */
  function draw(kind, user, sections, onPage, today) {
    var R = REPORTS[kind], PL = global.QPPlanner, d = new PL.Doc(user, onPage), b = user.birth, g;
    d.footerTitle = 'QiPath ' + R.title;
    d.page(true);
    d.rect(0, 0, W, H, LAC);
    g = d.g; g.strokeStyle = '#C8A24A'; g.lineWidth = 1; g.strokeRect(24, 24, W - 48, H - 48);
    d.rect(48, 226, 54, 3, '#C8452F');
    d.text('QiPath', 48, 280, 46, '#E9DFCC', 'left', true);
    d.text(R.title, 48, 330, R.title.length > 16 ? 26 : 34, '#C8A24A');
    d.text(R.cn, 48, 366, 22, '#8A7A66');
    d.text(user.name, 48, 430, 20, '#E9DFCC', 'left', true);
    d.text('Born ' + isoLong(b) + ', ' + String(b.hour).padStart(2, '0') + ':' + String(b.min).padStart(2, '0'), 48, 456, 12, '#C8A24A');
    d.text(user.pillars.year.cn + ' ' + user.pillars.month.cn + ' ' + user.pillars.day.cn + ' ' + user.pillars.hour.cn, 48, 478, 12, '#8A7A66');
    if (R.cover) R.cover.forEach(function (t, k) { d.wrap(t, W - 110, 11, false).slice(0, 3).forEach(function (l, j) { d.text(l, 48, 530 + k * 40 + j * 15, 11, '#C8A24A'); }); });
    d.text('Prepared ' + isoLong(today), 48, 760, 9, '#8A7A66');
    sections.forEach(function (s) {
      d.page();
      d.title(s.heading, R.title + ' · ' + user.name);
      if (!s.el || !textOf(s.el)) { para(d, 'This section could not be read on this device.', { color: SOFT }); return; }
      walk(d, s.el, { user: user, kind: kind });
    });
    d.page();
    d.title('About this report');
    para(d, R.about || ('This report is made on your device from the same readings the app shows on its ' + sections.map(function (s) { return s.heading; }).join(', ') +
      ' screens. Interactive parts of those screens, such as AI analyses, buttons and drawn graphs, are left out.'), { size: 10, after: 8 });
    para(d, 'The plain-English descriptions and any scores are QiPath\'s own and describe tendencies, not certainties. For medical, legal or financial decisions, see a qualified professional.', { size: 10, after: 8 });
    d.finish();
    return d.n;
  }
  function toPdf(kind, user, sections, today) {
    var PL = global.QPPlanner, images = [], R = REPORTS[kind];
    today = today || (function () { var t = new Date(); return { y: t.getFullYear(), m: t.getMonth() + 1, d: t.getDate() }; })();
    var pages = draw(kind, user, sections, function (cv) { images.push(PL.canvasJpeg(cv)); }, today);
    var safe = String(user.name || 'Profile').replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'Profile';
    var stamp = today.y + '-' + String(today.m).padStart(2, '0') + '-' + String(today.d).padStart(2, '0');
    return { bytes: PL.pdfFromJpegs(images, 'QiPath ' + R.title, W * 2, H * 2), pages: pages, name: 'QiPath-' + R.file + '-' + safe + '-' + stamp + '.pdf', title: 'QiPath ' + R.title };
  }

  global.QPChartPdf = { REPORTS: REPORTS, toPdf: toPdf, draw: draw, textOf: textOf };
})(typeof window !== 'undefined' ? window : globalThis);
