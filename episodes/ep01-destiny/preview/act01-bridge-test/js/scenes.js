/* 第一幕 · 十二个画面的编排。
   四套景：A 原画（画面 01、03–05 的夜空）／B 米色纸上的路（02）／C 星图纸（04–06）／D 桌上的书（07–12）。
   所有时间都从 timeline.js 取（旁白的真实时间），画面跟着旁白走。 */
(function () {
  'use strict';
  var SB = window.SB, A = SB.art, el = SB.el, ink = SB.ink, wash = SB.wash, wob = SB.wob, seg = SB.seg,
    ss = SB.ss, lerp = SB.lerp, clamp = SB.clamp, show = SB.show, tf = SB.tf, f1 = SB.f1, key = SB.key, rng = SB.rng;
  var T, S = [null], G = {};
  var PI = Math.PI;
  function cue(i, j) { return S[i].cues[j].t0; }

  /* 原画里那条从左下到右上的金色星轨（量出来的，1920×1080 坐标） */
  var ARC = [[626, 465.5], [735, 450.1], [844, 432.8], [953, 413.5], [1062, 391.6], [1171, 366.7], [1280, 338.6], [1389, 306.7], [1499, 270.7], [1575, 243]];
  var SKY0 = [1000, 430, 1.5], SKY1 = [1280, 360, 1.5];   // 画面 03 的镜头：起 → 止
  var XEND = 2240;                                         // 画面 02 横移的终点

  function defs(svg) {
    var d = el('defs', {}, svg);
    var p = el('pattern', { id: 'pPaper', width: 256, height: 256, patternUnits: 'userSpaceOnUse' }, d);
    el('image', { href: 'img/paper.png', width: 256, height: 256 }, p);
    function rad(id, c, o0, o1) { var g = el('radialGradient', { id: id }, d); el('stop', { offset: 0, 'stop-color': c, 'stop-opacity': o0 }, g); el('stop', { offset: 1, 'stop-color': c, 'stop-opacity': o1 }, g); }
    rad('gDark', '#101a30', 0.95, 0); rad('gGlow', '#ffd98a', 0.9, 0); rad('gVig', '#3a2a1c', 0, 0.13);
    var sk = el('linearGradient', { id: 'gSkyB', x1: 0, y1: 0, x2: 0, y2: 1 }, d);
    el('stop', { offset: 0, 'stop-color': '#8ea3d0', 'stop-opacity': 0.36 }, sk); el('stop', { offset: 1, 'stop-color': '#8ea3d0', 'stop-opacity': 0 }, sk);
    var tb = el('radialGradient', { id: 'gTable', cx: 0.5, cy: 0.45, r: 0.75 }, d);
    el('stop', { offset: 0, 'stop-color': '#3b3144' }, tb); el('stop', { offset: 1, 'stop-color': '#121829' }, tb);
    var sh = el('linearGradient', { id: 'gLeaf', x1: 0, x2: 1 }, d);
    el('stop', { offset: 0, 'stop-color': '#2a2018', 'stop-opacity': 0.55 }, sh); el('stop', { offset: 1, 'stop-color': '#2a2018', 'stop-opacity': 0.05 }, sh);
    var gu = el('linearGradient', { id: 'gGutter', x1: 0, x2: 1 }, d);
    [[0, 0], [0.5, 0.32], [1, 0]].forEach(function (s) { el('stop', { offset: s[0], 'stop-color': '#3a2a1c', 'stop-opacity': s[1] }, gu); });
    var bl = el('filter', { id: 'fSoft', x: '-20%', y: '-20%', width: '140%', height: '140%' }, d);
    el('feGaussianBlur', { stdDeviation: 7 }, bl);
    return d;
  }
  function paperRect(g, x, y, w, h, fill) {
    el('rect', { x: x, y: y, width: w, height: h, fill: fill || SB.PAPER }, g);
    el('rect', { x: x, y: y, width: w, height: h, fill: 'url(#pPaper)', opacity: 0.4, style: 'mix-blend-mode:multiply' }, g);
  }

  /* ================= A · 原画 ================= */
  function buildA(svg) {
    var a = G.A = { g: el('g', {}, svg) }, r = rng(3), i;
    a.cam = el('g', {}, a.g);
    el('image', { href: 'img/starry.jpg', x: 0, y: 0, width: 1920, height: 1080, preserveAspectRatio: 'none' }, a.cam);
    a.dark = [[300, 912, 250, 78], [290, 1012, 250, 62], [588, 852, 80, 36], [860, 862, 150, 44]].map(function (p) {
      return el('ellipse', { cx: p[0], cy: p[1], rx: p[2], ry: p[3], fill: 'url(#gDark)' }, a.cam);
    });
    a.glow = [[300, 905, 150, 46], [588, 850, 46, 20], [860, 860, 96, 26]].map(function (p) {
      return el('ellipse', { cx: p[0], cy: p[1], rx: p[2], ry: p[3], fill: 'url(#gGlow)' }, a.cam);
    });
    a.rip = [];
    for (i = 0; i < 16; i++) a.rip.push(el('rect', { x: f1(150 + r() * 330), y: f1(982 + r() * 70), width: f1(10 + r() * 22), height: 2.4, rx: 1.2, fill: '#ffd98a' }, a.cam));
    a.stars = [];
    for (i = 0; i < 20; i++) a.stars.push(el('circle', { cx: f1(50 + r() * 1250), cy: f1(40 + r() * 470), r: f1(1.5 + r() * 1.4), fill: '#fff3d0' }, a.cam));
    var d = SB.smooth(ARC);
    a.arcGlow = el('path', { d: d, fill: 'none', stroke: '#ffd98a', 'stroke-width': 9, 'stroke-linecap': 'round' }, a.cam);
    a.arc = el('path', { d: d, fill: 'none', stroke: '#ffe7ae', 'stroke-width': 2.2, 'stroke-linecap': 'round', pathLength: 1 }, a.cam);
    a.tail = el('path', { d: d, fill: 'none', stroke: '#fff2c8', 'stroke-width': 5, 'stroke-linecap': 'round', pathLength: 1 }, a.cam);
    a.glint = el('g', {}, a.cam);
    el('circle', { r: 46, fill: 'url(#gGlow)' }, a.glint); el('circle', { r: 5.5, fill: '#fffbe8' }, a.glint);
    a.len = a.arc.getTotalLength();
    a.black = el('rect', { width: 1920, height: 1080, fill: '#000' }, a.g);
    a.title = el('g', {}, a.g);
    el('text', { x: 150, y: 250, 'font-size': 44, fill: '#e9d7a6', 'letter-spacing': 6, text: '占星世界观 · 第一集' }, a.title);
    el('text', { x: 146, y: 348, 'font-size': 76, fill: '#f6e6b8', 'letter-spacing': 4, text: '命运真的可以' }, a.title);
    el('text', { x: 146, y: 452, 'font-size': 76, fill: '#f6e6b8', 'letter-spacing': 4, text: '被计算和预测吗？' }, a.title);
  }
  function drawA(t) {
    var a = G.A, s1 = S[1], s2 = S[2], s3 = S[3];
    var on = t < s2.c0 + 1.4 || (t > s3.c0 - 1.6 && t < S[7].c0 + 1.6);
    show(a.g, on ? 1 : 0); if (!on) return;
    var cx, cy, sc;
    if (t < s2.c0 + 1.4) {
      var p = ss(0, s1.c1, t), z = ss(s1.c1 - 1.0, s1.c1 + 0.8, t);
      cx = lerp(lerp(960, 992, p), 1320, z); cy = lerp(lerp(540, 548, p), 742, z); sc = lerp(lerp(1, 1.07, p), 2.5, z);
    } else {
      var q = ss(s3.c0 - 0.6, s3.c1 + 0.4, t);
      cx = lerp(SKY0[0], SKY1[0], q); cy = lerp(SKY0[1], SKY1[1], q); sc = 1.5;
    }
    SB.cam(a.cam, cx, cy, sc);
    show(a.black, 1 - ss(0.2, 2.4, t));
    show(a.title, ss(1.1, 2.2, t) * (1 - ss(5.2, 6.3, t)));
    var i, lit;
    for (i = 0; i < a.dark.length; i++) show(a.dark[i], 0.85 * (1 - ss(1.2 + i * 0.75, 2.4 + i * 0.75, t)));
    for (i = 0; i < a.glow.length; i++) { lit = ss(1.6 + i * 0.9, 2.8 + i * 0.9, t); show(a.glow[i], lit * (0.2 + 0.07 * Math.sin(t * 3.1 + i * 2))); }
    lit = ss(2.2, 3.6, t);
    for (i = 0; i < a.rip.length; i++) show(a.rip[i], lit * (0.12 + 0.5 * Math.pow(0.5 + 0.5 * Math.sin(t * 2.1 + i * 1.9), 2)));
    for (i = 0; i < a.stars.length; i++) show(a.stars[i], 0.25 + 0.6 * Math.pow(0.5 + 0.5 * Math.sin(t * 1.4 + i * 2.3), 2));
    // 画面 03：路的弧线变成星轨，微光划过
    var g3 = ss(s3.c0 - 0.9, s3.c0 + 0.6, t), late = ss(s3.c1 - 1, S[4].c0 + 1.5, t);
    show(a.arcGlow, g3 * lerp(0.22, 0.08, late)); show(a.arc, g3 * lerp(0.95, 0.4, late));
    var u = clamp((t - (s3.n0 + 1.6)) / Math.max(1, s3.n1 - s3.n0 - 2.2)), env = ss(0, 0.06, u) * (1 - ss(0.92, 1, u));
    show(a.glint, env); show(a.tail, env * 0.9);
    if (env > 0) {
      var pt = a.arc.getPointAtLength(u * a.len), tl = Math.min(0.16, u);
      tf(a.glint, 'translate(' + f1(pt.x) + ',' + f1(pt.y) + ') scale(' + f1(0.9 + 0.15 * Math.sin(t * 9)) + ')');
      a.tail.setAttribute('stroke-dasharray', f1(tl * 1000) / 1000 + ' 3'); a.tail.setAttribute('stroke-dashoffset', -(u - tl));
    }
  }

  /* ================= B · 书页上的路 ================= */
  function buildB(svg) {
    var b = G.B = { g: el('g', {}, svg) }, i, r = rng(41), X = XEND;
    b.zoom = el('g', {}, b.g);
    paperRect(b.zoom, -200, -200, 2320, 1480, '#f5ebd4');
    b.w = el('g', {}, b.zoom);
    el('rect', { x: -300, y: -200, width: 4800, height: 700, fill: 'url(#gSkyB)' }, b.w);
    // 两层远山
    var far = [], near = [];
    for (i = 0; i <= 46; i++) far.push([-150 + i * 100, 440 + Math.sin(i * 0.8) * 52 + Math.sin(i * 2.1) * 20]);
    for (i = 0; i <= 46; i++) near.push([-150 + i * 100, 548 + Math.sin(i * 0.55 + 2) * 40 + Math.sin(i * 1.7) * 16]);
    el('path', { d: SB.smooth(far) + 'L4450,1200L-150,1200Z', fill: '#8799c4', 'fill-opacity': 0.5 }, b.w);
    el('path', { d: wob(far, 3, 2), fill: 'none', stroke: SB.INK, 'stroke-width': 1.5, 'stroke-opacity': 0.4 }, b.w);
    el('path', { d: SB.smooth(near) + 'L4450,1200L-150,1200Z', fill: '#86a08a', 'fill-opacity': 0.6 }, b.w);
    el('path', { d: wob(near, 3, 3), fill: 'none', stroke: SB.INK, 'stroke-width': 1.6, 'stroke-opacity': 0.5 }, b.w);
    var ht = '';
    for (i = 0; i < 260; i++) { var hx = -100 + r() * 4300, hy = 470 + r() * 150; ht += 'M' + f1(hx) + ',' + f1(hy) + 'l' + f1(10 + r() * 12) + ',' + f1(14 + r() * 12); }
    el('path', { d: ht, fill: 'none', stroke: SB.INK, 'stroke-width': 1.1, 'stroke-opacity': 0.22, 'stroke-linecap': 'round' }, b.w);
    var cg = el('g', { fill: '#fbf3df', stroke: SB.INK, 'stroke-width': 1.6, 'stroke-opacity': 0.55, 'stroke-linejoin': 'round' }, b.w);
    [[180, 300, 330, 46, 3], [820, 230, 280, 40, 5], [1380, 330, 360, 50, 7], [2050, 250, 300, 44, 9], [2700, 210, 340, 48, 11], [3300, 120, 260, 36, 13]].forEach(function (c) { el('path', { d: A.cloudD(c[0], c[1], c[2], c[3], c[4]) }, cg); });
    // 路和地面
    b.roadPts = [[-80, 905], [200, 842], [430, 792], [700, 770], [1010, 750], [1300, 762], [1560, 722], [1760, 688], [1950, 692], [2150, 650], [2300, 600]];
    var arc = ARC.map(function (p) { return [960 + (p[0] - SKY0[0]) * 1.5 + X, 540 + (p[1] - SKY0[1]) * 1.5]; });
    arc.unshift([2620, 600]);
    var rd = SB.smooth(b.roadPts), ad = SB.smooth(arc);
    el('path', { d: rd + 'L2640,600L2640,1200L-80,1200Z', fill: '#e6d6a6' }, b.w);
    b.slope = el('path', { d: ad + 'L' + (X + 1950) + ',1200L2620,1200Z', fill: '#e6d6a6' }, b.w);
    // 桥下的溪水
    var st = [[2322, 610], [2318, 690], [2286, 780], [2210, 900], [2090, 1040], [1990, 1200], [2560, 1200], [2610, 1040], [2650, 900], [2640, 780], [2606, 690], [2598, 610]];
    el('path', { d: SB.smooth(st.slice(0, 6)) + SB.smooth(st.slice(6)).replace('M', 'L') + 'Z', fill: '#8fa9d0' }, b.w);
    el('path', { d: wob(st.slice(0, 6), 2, 5) + wob(st.slice(6), 2, 6), fill: 'none', stroke: SB.INK, 'stroke-width': 1.8, 'stroke-opacity': 0.7 }, b.w);
    b.flow = [];
    for (i = 0; i < 9; i++) b.flow.push(el('path', { d: 'M' + (2360 + (i % 3) * 78 - i * 22) + ',' + (680 + i * 50) + 'q20,-9 40,0t40,0', fill: 'none', stroke: '#f6f0de', 'stroke-width': 2.4, 'stroke-linecap': 'round' }, b.w));
    var gh = '';
    for (i = 0; i < 240; i++) { var gx = -60 + r() * 4200, gy = 800 + r() * 280; gh += 'M' + f1(gx) + ',' + f1(gy) + 'h' + f1(14 + r() * 30); }
    el('path', { d: gh, fill: 'none', stroke: '#8b7a4e', 'stroke-width': 1.2, 'stroke-opacity': 0.35, 'stroke-linecap': 'round' }, b.w);
    b.roadBed = el('path', { d: rd, fill: 'none', stroke: '#f2e4bd', 'stroke-width': 34, 'stroke-linecap': 'round', pathLength: 1 }, b.w);
    b.road = el('path', { d: wob(b.roadPts, 2, 6), fill: 'none', stroke: SB.SEPIA, 'stroke-width': 3.6, 'stroke-linecap': 'round', 'stroke-opacity': 0.9, pathLength: 1 }, b.w);
    b.arcBed = el('path', { d: ad, fill: 'none', stroke: '#f2e4bd', 'stroke-width': 30, 'stroke-linecap': 'round', pathLength: 1 }, b.w);
    b.arc = el('path', { d: ad, fill: 'none', stroke: SB.SEPIA, 'stroke-width': 3.6, 'stroke-linecap': 'round', 'stroke-opacity': 0.9, pathLength: 1 }, b.w);
    b.arcGold = el('path', { d: ad, fill: 'none', stroke: '#e3b65a', 'stroke-width': 4.6, 'stroke-linecap': 'round' }, b.w);
    // 树
    [[150, 800, 1.25, 2, '#8fa06c'], [745, 752, 0.95, 5, '#9aa873'], [1290, 748, 1.15, 8, '#84966a'], [1925, 682, 1.0, 11, '#8fa06c'], [2180, 636, 0.8, 14, '#9aa873'], [2760, 560, 0.7, 17, '#84966a']].forEach(function (p) {
      A.tree(el('g', { transform: 'translate(' + p[0] + ',' + p[1] + ')' }, b.w), p[2], p[3], p[4]);
    });
    // 挡住路的山
    b.mt = el('g', {}, b.w);
    var mtop = [[X + 1230, 850], [X + 1290, 690], [X + 1360, 520], [X + 1420, 392], [X + 1500, 285], [X + 1600, 178], [X + 1700, 166], [X + 1820, 204], [X + 1980, 222]];
    var md = SB.smooth(mtop) + 'L' + (X + 1980) + ',1200L' + (X + 1150) + ',1200Z';
    el('path', { d: md, fill: '#f1e6cf' }, b.mt);
    wash(b.mt, md, '#6f7b9c', 0.72);
    wash(b.mt, 'M' + (X + 1600) + ',178L' + (X + 1700) + ',166L' + (X + 1820) + ',204L' + (X + 1980) + ',222V1200H' + (X + 1720) + 'L' + (X + 1650) + ',620Z', '#3f4a70', 0.4);
    wash(b.mt, wob([[X + 1548, 236], [X + 1600, 178], [X + 1700, 166], [X + 1772, 190], [X + 1716, 236], [X + 1668, 208], [X + 1622, 262], [X + 1588, 228]], 2, 9, true), '#f6ecd4', 0.9);
    ink(b.mt, wob(mtop, 2.5, 12), { w: 3 });
    ink(b.mt, wob([[X + 1600, 178], [X + 1642, 330], [X + 1612, 520], [X + 1684, 780]], 3, 13), { w: 1.8, o: 0.6 });
    ink(b.mt, wob([[X + 1500, 285], [X + 1474, 470], [X + 1400, 650]], 3, 14), { w: 1.6, o: 0.5 });
    var hat = '';
    for (var row = 0; row < 9; row++) for (i = 0; i < 9; i++) {
      var mx = X + 1300 + row * 16 + i * 70 + r() * 16, my = 420 + row * 62 + r() * 14;
      if (mx < X + 1440 - (my - 392) * 0.5 + 40 || mx > X + 1930) continue;
      hat += 'M' + f1(mx) + ',' + f1(my) + 'l' + f1(-16 - r() * 10) + ',' + f1(34 + r() * 16);
    }
    ink(b.mt, hat, { w: 1.3, c: '#2a3355', o: 0.5 });
    // 人、工作室、桥
    b.fa = el('g', { transform: 'translate(430,794) scale(1.1)' }, b.w); A.figure(b.fa, { seed: 4 });
    b.fbPos = el('g', {}, b.w); b.fb = A.figure(b.fbPos, { seed: 9, view: 'left', kind: 'coat' });
    b.ws = el('g', { transform: 'translate(1690,676) scale(0.95)' }, b.w); b.wsIn = A.workshop(b.ws, 5);
    b.wsGlow = el('ellipse', { cx: 1646, cy: 596, rx: 190, ry: 130, fill: 'url(#gGlow)' }, b.w);
    b.br = el('g', { transform: 'translate(2300,600)' }, b.w); A.bridge(b.br, 3);
    b.p1 = el('g', {}, b.w); A.figure(b.p1, { seed: 4, view: 'right' });
    b.p2 = el('g', {}, b.w); A.figure(b.p2, { seed: 9, view: 'left', kind: 'coat' });
    // 前景的芒草
    b.grass = [];
    for (i = 0; i < 17; i++) { var gg = el('g', {}, b.w); A.grass(gg, 0.8 + r() * 0.7, 50 + i); gg._p = [60 + i * 262 + r() * 120, 1085 - r() * 60]; b.grass.push(gg); }
    b.birds = [0, 1, 2].map(function () { return el('path', { d: 'M-18,0q9,-9 18,0q9,-9 18,0', fill: 'none', stroke: SB.INK, 'stroke-width': 1.8, 'stroke-linecap': 'round' }, b.w); });
    b.vig = el('rect', { width: 1920, height: 1080, fill: 'url(#gVig)' }, b.g);
  }
  function drawB(t) {
    var b = G.B, s2 = S[2], s3 = S[3], i;
    var op = ss(s2.c0 - 0.6, s2.c0 + 0.6, t) * (1 - ss(s3.c0 - 0.8, s3.c0 + 0.8, t));
    show(b.g, op); if (op <= 0) return;
    var zin = 1 + 0.22 * (1 - ss(s2.c0 - 0.6, s2.c0 + 1.3, t));
    tf(b.zoom, 'translate(960,620) scale(' + f1(zin * 1000) / 1000 + ') translate(-960,-620)');
    var q0 = cue(2, 0), q1 = cue(2, 1), q2 = cue(2, 2), q3 = cue(2, 3);
    var X = key([[s2.c0, 0], [q1 - 0.9, 70], [q1 + 1.2, 800], [q2 - 0.8, 860], [q2 + 1.2, 1560], [q3 - 0.3, 1620], [Math.min(q3 + 2.4, s2.n1 - 0.4), XEND]], t);
    tf(b.w, 'translate(' + f1(-X) + ',0)');
    var front = clamp((X + 1300 + 80) / 2380);
    SB.drawTo(b.road, front); SB.drawTo(b.roadBed, front);
    SB.reveal(b.fa, ss(s2.c0 - 0.3, s2.c0 + 0.9, t));
    SB.reveal(b.fb, ss(q0 + 0.2, q0 + 1.6, t));
    var walk = 1 - ss(q0 + 0.2, q1 + 0.4, t);
    tf(b.fbPos, 'translate(' + f1(1010 + 60 * walk) + ',' + f1(752 - Math.abs(Math.sin(t * 5.5)) * 3 * (walk > 0.02 ? 1 : 0)) + ') scale(0.92)');
    SB.reveal(b.wsIn, ss(q1 - 0.3, q1 + 1.5, t));
    var lit = ss(q1 + 0.9, q1 + 1.8, t);
    show(b.wsGlow, lit * (0.42 + 0.06 * Math.sin(t * 4)));
    show(b.wsIn._glow, lit * (0.9 + 0.1 * Math.sin(t * 4)));
    var sm = b.wsIn._smoke.childNodes;
    for (i = 0; i < 3; i++) { var ph = ((t * 0.28 + i / 3) % 1 + 1) % 1; show(sm[i], lit * Math.sin(PI * ph) * 0.6); tf(sm[i], 'translate(' + f1(86 + Math.sin(ph * 5 + i) * 8) + ',' + f1(-312 - ph * 90) + ') scale(' + f1(0.8 + ph * 1.2) + ')'); }
    SB.reveal(b.br.firstChild, ss(q2 - 0.5, q2 + 0.9, t));
    var meet = ss(q2 + 0.3, q2 + 1.9, t);
    SB.reveal(b.p1.firstChild, ss(q2 + 0.2, q2 + 1.2, t)); SB.reveal(b.p2.firstChild, ss(q2 + 0.4, q2 + 1.4, t));
    tf(b.p1, 'translate(' + f1(lerp(2362, 2432, meet)) + ',' + f1(lerp(579, 560, meet)) + ') scale(0.58)');
    tf(b.p2, 'translate(' + f1(lerp(2572, 2496, meet)) + ',' + f1(lerp(582, 561, meet)) + ') scale(0.58)');
    var pa = ss(q3 - 0.1, Math.min(q3 + 2.2, s2.n1 - 0.3), t);
    SB.drawTo(b.arc, pa); SB.drawTo(b.arcBed, pa);
    SB.reveal(b.mt, ss(q3 + 0.2, q3 + 1.8, t));
    show(b.arcGold, ss(s2.n1 - 0.2, s3.c0 - 0.2, t));
    for (i = 0; i < b.flow.length; i++) { var fp = ((t * 0.35 + i * 0.37) % 1 + 1) % 1; show(b.flow[i], Math.sin(PI * fp) * 0.8); tf(b.flow[i], 'translate(' + f1(-fp * 14) + ',' + f1(fp * 36) + ')'); }
    for (i = 0; i < b.grass.length; i++) { var gp = b.grass[i]._p; tf(b.grass[i], 'translate(' + gp[0] + ',' + gp[1] + ') rotate(' + f1(Math.sin(t * 1.2 + i * 1.3) * 3.5) + ')'); }
    for (i = 0; i < 3; i++) tf(b.birds[i], 'translate(' + f1(X + 1700 - (t - s2.c0) * 80 + i * 70) + ',' + f1(180 + i * 34 + Math.sin(t * 1.3 + i) * 16) + ') scale(' + f1(0.9 - i * 0.12) + ',' + f1((0.9 - i * 0.12) * (1 + 0.45 * Math.sin(t * 8 + i * 2))) + ')');
  }

  /* ================= BR · 桥上相遇原画（只换「什么时候会遇到爱情？」这一句） =================
     底图、水光、流苏、发尾、天上的微光都在同一个变换里；全部由播放时间算出来。 */
  function buildBR(svg, df) {
    var B = window.BRIDGE, br = G.BR = { g: el('g', {}, svg) }, i;
    br.cam = el('g', {}, br.g);
    br.px = el('g', { transform: 'scale(' + (1920 / B.w) + ')' }, br.cam);   // 以下都是原图像素坐标
    el('image', { href: 'img/bridge.png', width: B.w, height: B.h, preserveAspectRatio: 'none' }, br.px);
    br.water = [];
    for (i = 0; i < B.water.length; i += 2) {
      var w = B.water[i], cp = el('clipPath', { id: 'cpW' + i }, df);
      el('rect', { x: w[0], y: w[1], width: w[2], height: w[3] }, cp);
      var g = el('g', { 'clip-path': 'url(#cpW' + i + ')' }, br.px);
      var im = el('image', { href: 'img/bridge.png', width: B.w, height: B.h, preserveAspectRatio: 'none' }, g);
      var dim = el('rect', { x: w[0], y: w[1], width: w[2], height: w[3], fill: '#182846', opacity: 0 }, g);
      br.water.push({ im: im, dim: dim, ph: i * 1.37 });
    }
    // 前景两角的芒草：同一张原画的副本，绕画面底边轻轻斜过去；用圆形渐变蒙版收边，不碰桥和人
    br.grass = [[0, 330, 0], [B.w, 400, 1.3]].map(function (c, j) {
      var rg = el('radialGradient', { id: 'gGr' + j, gradientUnits: 'userSpaceOnUse', cx: c[0], cy: B.h, r: c[1] }, df);
      el('stop', { offset: 0, 'stop-color': '#fff' }, rg); el('stop', { offset: 0.5, 'stop-color': '#fff' }, rg); el('stop', { offset: 1, 'stop-color': '#000' }, rg);
      var mk = el('mask', { id: 'mGr' + j, maskUnits: 'userSpaceOnUse', x: 0, y: 0, width: B.w, height: B.h }, df);
      el('circle', { cx: c[0], cy: B.h, r: c[1], fill: 'url(#gGr' + j + ')' }, mk);
      var g = el('g', { mask: 'url(#mGr' + j + ')' }, br.px);
      var im = el('image', { href: 'img/bridge.png', width: B.w, height: B.h, preserveAspectRatio: 'none' }, g); im._ph = c[2]; return im;
    });
    br.pc = B.pieces.map(function (p) {
      var e = el('image', { href: p.src, x: p.x, y: p.y, width: p.w, height: p.h }, br.px); e._p = p; return e;
    });
    var arc = SB.smooth(B.arc);
    br.arc = el('path', { d: arc, fill: 'none', stroke: 'none' }, br.px);
    br.glint = el('g', {}, br.px);
    el('circle', { r: 15, fill: 'url(#gGlow)', opacity: 0.55 }, br.glint); el('circle', { r: 1.5, fill: '#ffe9b0' }, br.glint);
    br.len = br.arc.getTotalLength();
    (new Image()).src = 'img/bridge.png';
  }
  function gust(u) { return u <= 0 || u >= 1 ? 0 : Math.sin(PI * u) * (0.72 + 0.28 * Math.sin(2 * PI * 2.6 * u - 1)); }
  function drawBR(t) {
    var br = G.BR, c = S[2].cues[2], n = S[2].cues[3], i;
    var b0 = c.t0 - 0.28, b1 = n.t0 + 0.4, p = (t - b0) / (b1 - b0);   // 从句前的静音里进来，停够一拍，下一句开口时才叠回去
    var op = p <= 0 || p >= 1 ? 0 : ss(0, 0.12, p) * (1 - ss(0.87, 1, p));
    show(br.g, op); if (op <= 0) return;
    var B = window.BRIDGE, k = lerp(1, 1.10, ss(0.06, 0.8, p)), cx = 960, cy = 1080 * 0.2;
    tf(br.cam, 'translate(' + cx + ',' + cy + ') scale(' + f1(k * 10000) / 10000 + ') translate(' + (-cx) + ',' + (-cy) + ')');
    for (i = 0; i < br.water.length; i++) {
      var w = br.water[i];
      tf(w.im, 'translate(' + f1(Math.sin(t * 2.1 + w.ph) * 38) / 10 + ',0)');
      w.dim.setAttribute('opacity', f1((0.5 + 0.5 * Math.sin(t * 3.1 + w.ph * 1.9)) * 6.2) / 10);
    }
    for (i = 0; i < br.pc.length; i++) {
      var e = br.pc[i], q = e._p, a;
      if (q.kind === 'f') a = 12 * (1 - q.k * 0.2) * gust((p - 0.18 - q.k * 0.03) / 0.5);       // 流苏先动，末端约 3–5 像素
      else a = 9 * gust((p - 0.24) / 0.46);                                          // 发梢跟上，约 1–2 像素
      tf(e, 'rotate(' + f1(a * 100) / 100 + ' ' + q.px + ' ' + q.py + ')');
    }
    for (i = 0; i < br.grass.length; i++) {
      var ga = 0.9 * Math.sin(t * 1.5 + br.grass[i]._ph) + 3.2 * gust((p - 0.12 - i * -0.05) / 0.6);
      tf(br.grass[i], 'translate(0,' + B.h + ') skewX(' + f1(ga * 100) / 100 + ') translate(0,' + (-B.h) + ')');
    }
    var gp = br.arc.getPointAtLength(br.len * lerp(0.2, 0.62, ss(0, 1, p)));
    tf(br.glint, 'translate(' + f1(gp.x) + ',' + f1(gp.y) + ')');
    show(br.glint, 0.9 * ss(0.1, 0.3, p) * (1 - ss(0.72, 0.9, p)));
  }

  /* ================= C · 星图纸 ================= */
  var R = 380, NATAL = [['sun', 24], ['moon', 172], ['mercury', 52], ['venus', 338], ['mars', 250], ['jupiter', 118], ['saturn', 292]];
  var JUP = [205, 149, 93], SAT = [320, 82, 204];
  function pol(r, deg) { var a = deg * PI / 180; return [r * Math.cos(a), -r * Math.sin(a)]; }
  function buildC(svg) {
    var c = G.C = { g: el('g', {}, svg) }, i, p, q;
    c.back = el('g', {}, c.g); paperRect(c.back, 0, 0, 1920, 1080);
    c.z = el('g', {}, c.g);
    c.sheet = el('g', { transform: 'translate(960,540)' }, c.z);
    c.turn = el('g', {}, c.sheet);
    el('circle', { r: 470, fill: '#1a2030', opacity: 0.25, transform: 'translate(8,12)' }, c.turn);
    el('circle', { r: 462, fill: '#f6ecd4', 'fill-opacity': 0.93 }, c.turn);
    el('circle', { r: 462, fill: 'url(#pPaper)', opacity: 0.22, style: 'mix-blend-mode:multiply' }, c.turn);
    el('circle', { r: 462, fill: 'none', stroke: '#b9a57a', 'stroke-width': 1.5 }, c.turn);
    c.ink = el('g', {}, c.turn);
    c.cOut = ink(c.ink, wob(SB.circlePts(0, 0, R, 60, -PI / 2), 0.9, 5, true), { w: 3 });
    c.cIn = ink(c.ink, wob(SB.circlePts(0, 0, R - 46, 60, -PI / 2), 0.9, 6, true), { w: 2 });
    c.ticks = [];
    for (i = 0; i < 72; i++) {
      var deg = 90 - i * 5; p = pol(R, deg); q = pol(i % 6 === 0 ? R - 46 : R - 14, deg);
      c.ticks.push(el('line', { x1: f1(p[0]), y1: f1(p[1]), x2: f1(q[0]), y2: f1(q[1]), stroke: SB.INK, 'stroke-width': i % 6 === 0 ? 2 : 1.4, 'stroke-linecap': 'round' }, c.ink));
    }
    c.hor = ink(c.ink, seg(-(R - 46), 0, R - 46, 0, 1.2, 8), { w: 2.6 });
    c.mer = ink(c.ink, seg(0, -(R - 46), 0, R - 46, 1.2, 9), { w: 1.4, o: 0.5 });
    var hs = '';
    [30, 60, 120, 150].forEach(function (dg) { p = pol(92, dg); q = pol(R - 46, dg); hs += 'M' + f1(p[0]) + ',' + f1(p[1]) + 'L' + f1(q[0]) + ',' + f1(q[1]) + 'M' + f1(-p[0]) + ',' + f1(-p[1]) + 'L' + f1(-q[0]) + ',' + f1(-q[1]); });
    c.houses = ink(c.ink, hs, { w: 1.1, o: 0.3 });
    c.core = ink(c.ink, wob(SB.circlePts(0, 0, 92, 24), 0.8, 10, true), { w: 1.6, o: 0.7 });
    c.pl = NATAL.map(function (n) {
      var g = el('g', {}, c.ink), a = pol(R - 46, n[1]), b = pol(R - 78, n[1]), m = pol(R - 112, n[1]);
      el('line', { x1: f1(a[0]), y1: f1(a[1]), x2: f1(b[0]), y2: f1(b[1]), stroke: SB.RED, 'stroke-width': 1.6 }, g);
      el('circle', { cx: f1(a[0]), cy: f1(a[1]), r: 4, fill: SB.RED }, g);
      var gl = A.glyph(g, n[0], 44, SB.INK, 1.5); gl.setAttribute('transform', 'translate(' + f1(m[0]) + ',' + f1(m[1]) + ')');
      g._c = m; return g;
    });
    // 行进盘（画面 05）
    c.tr = el('g', {}, c.turn);
    c.ring = ink(c.tr, wob(SB.circlePts(0, 0, R + 46, 60, -PI / 2), 0.9, 15, true), { w: 2.2, c: SB.RED });
    function token(name, deg) {
      var g = el('g', {}, c.tr), m = pol(R + 46, deg), gi = el('g', { transform: 'translate(' + f1(m[0]) + ',' + f1(m[1]) + ')' }, g);
      el('circle', { r: 27, fill: '#f4e7c6', stroke: SB.RED, 'stroke-width': 2 }, gi); A.glyph(gi, name, 34, SB.RED, 1.7);
      g._in = gi; g._m = m; return g;
    }
    c.jup = JUP.map(function (d) { return token('jupiter', d); });
    c.sat = SAT.map(function (d) { return token('saturn', d); });
    var sA = pol(R + 19, SAT[2]), sB = pol(R - 86, NATAL[0][1]);
    c.aspect = ink(c.tr, seg(sA[0], sA[1], sB[0], sB[1], 1, 17), { w: 2.4, c: SB.RED });
    c.sunRing = el('circle', { cx: f1(pol(R - 112, 24)[0]), cy: f1(pol(R - 112, 24)[1]), r: 30, fill: 'none', stroke: SB.RED, 'stroke-width': 2 }, c.tr);
    c.lab = el('g', {}, c.g);
    function tag(txt, w) {
      var g = el('g', { transform: 'translate(250,250) rotate(-5)' }, c.lab);
      el('rect', { x: -w / 2, y: -44, width: w, height: 84, rx: 6, fill: '#f4e7c6', stroke: '#b9a57a', 'stroke-width': 1.5 }, g);
      el('text', { x: 0, y: 16, 'text-anchor': 'middle', 'font-size': 52, fill: SB.INK, 'letter-spacing': 6, text: txt }, g); return g;
    }
    c.t10 = tag('十年后', 230); c.t20 = tag('二十年后', 290);
    c.note = el('g', { transform: 'translate(1640,905)' }, c.lab);
    el('rect', { x: -66, y: -34, width: 132, height: 60, rx: 5, fill: '#f4e7c6', 'fill-opacity': 0.9, stroke: '#b9a57a' }, c.note);
    el('text', { x: 0, y: 11, 'text-anchor': 'middle', 'font-size': 44, fill: SB.SEPIA, 'letter-spacing': 6, text: '示意' }, c.note);
    // 画面 06：圆周的一段铺平成一行日期格
    c.strip = el('g', {}, c.g);
    c.top = el('polyline', { fill: 'none', stroke: SB.INK, 'stroke-width': 3 * 2.2, 'stroke-linecap': 'round' }, c.strip);
    c.bot = el('polyline', { fill: 'none', stroke: SB.INK, 'stroke-width': 2 * 2.2, 'stroke-linecap': 'round' }, c.strip);
    c.div = []; c.mark = [];
    var names = ['moon', 'sun', 'venus', 'mars', 'jupiter', 'mercury', 'saturn'];
    for (i = -11; i <= 11; i++) {
      c.div.push(el('line', { stroke: SB.INK, 'stroke-width': 3.4, 'stroke-linecap': 'round' }, c.strip));
      var m = el('g', {}, c.strip);
      el('path', { d: A.scribD(-36, 34, 72, 300 + i * 7), fill: 'none', stroke: SB.SEPIA, 'stroke-width': 2.4, 'stroke-linecap': 'round', 'stroke-opacity': 0.6 }, m);
      if ((i + 12) % 2 === 0) A.glyph(m, names[(i + 11) % 7], 34, (i + 12) % 6 === 0 ? SB.RED : SB.INK, 1.8).setAttribute('transform', 'translate(0,-20)');
      else el('path', { d: A.scribD(-30, -14, 60, 900 + i * 5), fill: 'none', stroke: SB.SEPIA, 'stroke-width': 2.4, 'stroke-linecap': 'round', 'stroke-opacity': 0.6 }, m);
      c.mark.push(m);
    }
  }
  var K6 = 3.2, Y6 = 470, STEP = 380 * K6 * 5 * PI / 180, DEPTH = 46 * K6;
  function stripPt(s, depth, kap) {
    if (kap < 1e-6) return [960 + s, Y6 + depth];
    var rho = 1 / kap, ph = s * kap;
    return [960 + (rho - depth) * Math.sin(ph), Y6 + rho - (rho - depth) * Math.cos(ph)];
  }
  function drawC(t) {
    var c = G.C, s4 = S[4], s5 = S[5], s6 = S[6], s7 = S[7], i;
    var op = ss(s4.c0 - 0.3, s4.c0 + 1.0, t) * (1 - ss(s7.c0 - 0.5, s7.c0 + 0.7, t));
    show(c.g, op); if (op <= 0) return;
    var z = ss(s6.c0 - 0.4, s6.c0 + 1.3, t), k5 = ss(s5.c0 - 0.5, s5.c1, t);
    var kk = lerp(lerp(1, 1.1, k5), K6, z), ty = lerp(lerp(160, 122, k5), Y6, z);
    tf(c.z, 'translate(960,' + f1(ty) + ') scale(' + f1(kk * 1000) / 1000 + ') translate(-960,-160)');
    var arr = ss(s4.c0 - 0.3, s4.c0 + 1.4, t);
    tf(c.turn, 'rotate(' + f1(-9 * (1 - arr)) + ') scale(' + f1((1 + 0.08 * (1 - arr)) * 1000) / 1000 + ')');
    show(c.back, z * 0.96);
    // 画面 04：圆周 → 刻度 → 地平线 → 行星
    var d4 = s4.n1 - s4.n0, a0 = s4.n0 - 0.2;
    SB.drawTo(c.cOut, ss(a0, a0 + d4 * 0.22, t)); SB.drawTo(c.cIn, ss(a0 + d4 * 0.1, a0 + d4 * 0.3, t));
    var sw = clamp((t - (a0 + d4 * 0.2)) / (d4 * 0.3)) * 72;
    for (i = 0; i < 72; i++) show(c.ticks[i], clamp(sw - i));
    SB.drawTo(c.hor, ss(a0 + d4 * 0.46, a0 + d4 * 0.6, t)); SB.drawTo(c.mer, ss(a0 + d4 * 0.52, a0 + d4 * 0.66, t));
    SB.drawTo(c.houses, ss(a0 + d4 * 0.5, a0 + d4 * 0.7, t)); SB.drawTo(c.core, ss(a0 + d4 * 0.5, a0 + d4 * 0.64, t));
    for (i = 0; i < c.pl.length; i++) {
      var st = a0 + d4 * (0.6 + i * 0.055), pp = ss(st, st + 0.55, t), g = c.pl[i];
      show(g, pp);
      if (pp > 0 && pp < 1) tf(g, 'translate(' + f1(g._c[0] * (1 - pp) * 0.25) + ',' + f1(g._c[1] * (1 - pp) * 0.25 - 26 * (1 - pp)) + ')'); else tf(g, '');
    }
    // 画面 05：行进盘，十年后 / 二十年后
    var d0 = S[5].cues[0], tA = lerp(d0.t0, d0.t1, 0.5), tB = lerp(d0.t0, d0.t1, 0.82), tS = cue(5, 2) + 0.6, tJ = cue(5, 1);
    var out = 1 - ss(s6.c0 - 0.4, s6.c0 + 0.5, t);
    SB.drawTo(c.ring, ss(s5.c0 - 0.2, s5.c0 + 1.3, t)); show(c.tr, out);
    var st0 = ss(s5.c0 + 0.6, s5.c0 + 1.4, t), x1 = ss(tA, tA + 0.9, t), x2 = ss(tB, tB + 0.9, t);
    var w = [st0 * (1 - x1), x1 * (1 - x2), x2], pulse = ss(tJ, tJ + 0.4, t) * (1 - ss(tS - 0.4, tS, t));
    for (i = 0; i < 3; i++) {
      show(c.jup[i], w[i]); show(c.sat[i], w[i]);
      var sj = 1 + (i === 2 ? 0.16 * pulse * (0.6 + 0.4 * Math.sin(t * 6)) : 0), m = c.jup[i]._m;
      tf(c.jup[i]._in, 'translate(' + f1(m[0]) + ',' + f1(m[1]) + ') scale(' + f1(sj * 100) / 100 + ')');
    }
    SB.drawTo(c.aspect, ss(tS, tS + 1.3, t)); show(c.sunRing, ss(tS + 0.9, tS + 1.5, t) * (0.7 + 0.3 * Math.sin(t * 5)));
    show(c.lab, out); show(c.t10, x1 * (1 - x2)); show(c.t20, x2); show(c.note, ss(s5.c0 + 0.4, s5.c0 + 1.2, t));
    // 画面 06
    var sp = ss(0.82, 1, z); show(c.ink, 1 - sp); show(c.strip, sp);
    if (sp > 0) {
      var f = ss(s6.c0 + 1.5, Math.max(s6.c0 + 2.6, s6.n1 - 0.7), t), kap = (1 - f) / (380 * K6), pt = [], pb = [];
      for (var s = -1320; s <= 1320; s += 60) { var a = stripPt(s, 0, kap), b = stripPt(s, DEPTH, kap); pt.push(f1(a[0]) + ',' + f1(a[1])); pb.push(f1(b[0]) + ',' + f1(b[1])); }
      c.top.setAttribute('points', pt.join(' ')); c.bot.setAttribute('points', pb.join(' '));
      var mk = ss(0.7, 1, f);
      for (i = -11; i <= 11; i++) {
        var j = i + 11, dp = (i % 6 === 0) ? DEPTH : lerp(14 * K6, DEPTH, ss(0.2, 0.9, f));
        var p0 = stripPt(i * STEP, 0, kap), p1 = stripPt(i * STEP, dp, kap), L = c.div[j];
        L.setAttribute('x1', f1(p0[0])); L.setAttribute('y1', f1(p0[1])); L.setAttribute('x2', f1(p1[0])); L.setAttribute('y2', f1(p1[1]));
        show(c.mark[j], mk);
        if (mk > 0) { var mc = stripPt((i + 0.5) * STEP, DEPTH / 2, kap); tf(c.mark[j], 'translate(' + f1(mc[0]) + ',' + f1(mc[1]) + ') rotate(' + f1((i + 0.5) * STEP * kap * 180 / PI) + ')'); }
      }
    }
  }

  /* ================= D · 桌上的书 ================= */
  var PW = 720, PH = 920, GX = 60, GY = 130, CW = 50, CH = 69.4;
  var TINT = ['#efe4cc', '#efe4cc', '#eddcbc', '#ebd6b0', '#e8d2a8'];
  var PEN0 = -520, RS = 64, RB = 178, GC = [-380, -150], SC = [-530, 40];
  function gearD(rp, n, dep) {
    var d = '', ri = rp - dep / 2, ro = rp + dep / 2, st = 2 * PI / n;
    for (var i = 0; i < n; i++) {
      var a = i * st, pts = [[ri, a - st * 0.28], [ro, a - st * 0.14], [ro, a + st * 0.14], [ri, a + st * 0.28]];
      for (var k = 0; k < 4; k++) d += (i + k ? 'L' : 'M') + f1(pts[k][0] * Math.cos(pts[k][1])) + ',' + f1(pts[k][0] * Math.sin(pts[k][1]));
    }
    return d + 'Z';
  }
  function buildD(svg, df) {
    var D = G.D = { g: el('g', {}, svg) }, i, g, r = rng(88);
    el('rect', { width: 1920, height: 1080, fill: 'url(#gTable)' }, D.g);
    var grain = '';
    for (i = 0; i < 40; i++) { var y = r() * 1080; grain += 'M' + f1(r() * 600) + ',' + f1(y) + 'q' + f1(300 + r() * 400) + ',' + f1((r() - 0.5) * 30) + ' ' + f1(900 + r() * 700) + ',' + f1((r() - 0.5) * 20); }
    el('path', { d: grain, fill: 'none', stroke: '#6a5a70', 'stroke-width': 1.2, 'stroke-opacity': 0.18 }, D.g);
    D.cam = el('g', {}, D.g);
    el('rect', { x: -752, y: -478, width: 1504, height: 980, rx: 14, fill: '#0b0f1c', opacity: 0.45, transform: 'translate(14,22)' }, D.cam);
    el('rect', { x: -748, y: -486, width: 1496, height: 972, rx: 12, fill: '#6d2f22' }, D.cam);
    el('rect', { x: -736, y: -472, width: 1472, height: 946, rx: 4, fill: '#d8c9a4' }, D.cam);
    D.paperL = el('rect', { x: -PW, y: -PH / 2, width: PW, height: PH }, D.cam);
    D.paperR = el('rect', { x: 0, y: -PH / 2, width: PW, height: PH }, D.cam);
    el('rect', { x: -PW, y: -PH / 2, width: PW * 2, height: PH, fill: 'url(#pPaper)', opacity: 0.4, style: 'mix-blend-mode:multiply' }, D.cam);
    D.uL = el('use', { x: -PW, y: -PH / 2 }, D.cam); D.uR = el('use', { x: 0, y: -PH / 2 }, D.cam);
    el('rect', { x: -70, y: -PH / 2, width: 140, height: PH, fill: 'url(#gGutter)' }, D.cam);
    D.cast = el('rect', { y: -PH / 2, height: PH, fill: '#2a2018' }, D.cam);
    D.leaf = el('g', {}, D.cam);
    D.leafPaper = el('rect', { width: PW, height: PH }, D.leaf);
    D.leafFace = el('g', {}, D.leaf); D.uF = el('use', {}, D.leafFace);
    D.thru = el('use', { href: '#pgShadow', opacity: 0 }, D.leaf);
    D.leafShade = el('rect', { width: PW, height: PH, fill: 'url(#gLeaf)' }, D.leaf);
    el('rect', { width: PW, height: PH, fill: 'none', stroke: '#b9a57a', 'stroke-width': 1.2 }, D.leaf);

    function page(id) { return el('g', { id: id }, df); }
    // 0：左 排好的天象日期／右 同样的空格
    g = page('pgL0'); A.scribble(g, 60, 62, 330, 2, 30, 5, 0.6); A.glyph(g, 'sun', 40, SB.RED, 1.6).setAttribute('transform', 'translate(620,74)');
    A.grid(g, GX, GY, 12, 9, CW, CH, true, 61); A.scribble(g, 60, 800, 600, 2, 30, 6);
    g = page('pgR0'); A.scribble(g, 60, 62, 260, 1, 30, 7, 0.4); A.grid(g, GX, GY, 12, 9, CW, CH, false, 62);
    // 1：左 星图 + 机械草图／右 空白页 + 苹果枝的影子
    g = page('pgL1'); D.L1 = {};
    var gc = [GC[0] + PW, GC[1] + PH / 2];
    D.L1.rot = el('g', {}, g);
    D.L1.teeth = el('path', { d: gearD(RB, 36, 16), fill: 'none', stroke: SB.INK, 'stroke-width': 2.2, 'stroke-linejoin': 'round', pathLength: 1 }, D.L1.rot);
    el('path', { d: wob(SB.circlePts(0, 0, 150, 40), 0.7, 3, true), fill: 'none', stroke: SB.INK, 'stroke-width': 1.8 }, D.L1.rot);
    el('path', { d: wob(SB.circlePts(0, 0, 40, 16), 0.6, 4, true), fill: 'none', stroke: SB.INK, 'stroke-width': 1.5 }, D.L1.rot);
    var tk = '';
    for (i = 0; i < 36; i++) { var a = i * PI / 18, r0 = i % 3 === 0 ? 150 : 160; tk += 'M' + f1(r0 * Math.cos(a)) + ',' + f1(r0 * Math.sin(a)) + 'L' + f1(170 * Math.cos(a)) + ',' + f1(170 * Math.sin(a)); }
    tk += 'M-150,0H150M0,-40V-150M0,40V150';
    el('path', { d: tk, fill: 'none', stroke: SB.INK, 'stroke-width': 1.3, 'stroke-opacity': 0.8 }, D.L1.rot);
    [['sun', 100, -40], ['moon', -90, 60], ['saturn', 40, 100], ['jupiter', -70, -80]].forEach(function (p) { A.glyph(D.L1.rot, p[0], 26, SB.INK, 1.6).setAttribute('transform', 'translate(' + p[1] + ',' + p[2] + ')'); });
    D.L1.c = gc;
    D.L1.rail = el('path', { fill: 'none', stroke: SB.INK, 'stroke-width': 1.8, 'stroke-linecap': 'round', pathLength: 1 }, g);
    var rl = 'M80,630H700';
    for (i = 0; i < 10; i++) rl += 'M' + (PEN0 + PW + i * 50) + ',630v12';
    D.L1.rail.setAttribute('d', rl);
    D.L1.dots = [];
    for (i = 0; i < 10; i++) D.L1.dots.push(el('circle', { cx: PEN0 + PW + i * 50, cy: 628, r: 5, fill: SB.RED }, g));
    A.scribble(g, 80, 80, 300, 2, 28, 31, 0.5); A.scribble(g, 80, 730, 560, 3, 30, 32, 0.45);
    g = page('pgR1');
    var shw = el('g', { id: 'pgShadow' }, df);
    D.shSway = el('g', {}, shw);
    A.branchShadow(el('g', { transform: 'translate(760,-40)', filter: 'url(#fSoft)', opacity: 0.3 }, D.shSway));
    el('use', { href: '#pgShadow' }, g);
    // 2：月相／圆规
    g = page('pgL2'); A.scribble(g, 70, 90, 420, 2, 30, 41); A.moonPhases(g, 110, 300, 34, 7, 84);
    A.scribble(g, 70, 420, 580, 6, 34, 42); A.moonPhases(g, 190, 720, 22, 5, 86);
    g = page('pgR2'); A.scribble(g, 70, 90, 300, 1, 30, 43);
    el('path', { d: 'M250,600A236,236 0 0 1 590,385', fill: 'none', stroke: SB.RED, 'stroke-width': 2.2, 'stroke-linecap': 'round' }, g);
    el('path', { d: A.limbD([[380, 170], [318, 380], [252, 596]], 16, 3), fill: '#d9c9a0', stroke: SB.INK, 'stroke-width': 2 }, g);
    el('path', { d: A.limbD([[380, 170], [470, 360], [488, 520]], 16, 6), fill: '#d9c9a0', stroke: SB.INK, 'stroke-width': 2 }, g);
    el('path', { d: 'M366,120h28v40h-28zM380,120v-34', fill: '#d9c9a0', stroke: SB.INK, 'stroke-width': 2, 'stroke-linejoin': 'round' }, g);
    el('circle', { cx: 380, cy: 172, r: 16, fill: '#efe4cc', stroke: SB.INK, 'stroke-width': 2.2 }, g);
    el('circle', { cx: 252, cy: 598, r: 3.5, fill: SB.INK }, g);
    A.scribble(g, 70, 700, 580, 4, 34, 44);
    // 3：轨道草图／早期望远镜
    g = page('pgL3'); A.scribble(g, 70, 90, 380, 2, 30, 45);
    [70, 120, 175, 230].forEach(function (rr, k) { el('ellipse', { cx: 360, cy: 400, rx: rr, ry: rr * 0.62, fill: 'none', stroke: SB.INK, 'stroke-width': 1.5, 'stroke-opacity': 0.8 }, g); el('circle', { cx: f1(360 + rr * Math.cos(k * 1.9)), cy: f1(400 + rr * 0.62 * Math.sin(k * 1.9)), r: 6 + k, fill: k === 2 ? SB.RED : SB.INK, 'fill-opacity': 0.8 }, g); });
    A.glyph(g, 'sun', 44, SB.RED, 1.6).setAttribute('transform', 'translate(360,400)');
    A.scribble(g, 70, 640, 580, 5, 34, 46);
    g = page('pgR3'); A.scribble(g, 70, 90, 340, 1, 30, 47);
    el('path', { d: 'M360,470L250,760M360,470L470,760M360,470L372,770M300,640H430', fill: 'none', stroke: SB.INK, 'stroke-width': 3, 'stroke-linecap': 'round' }, g);
    var tube = el('g', { transform: 'translate(360,455) rotate(-32)' }, g);
    el('path', { d: 'M-230,-16L60,-25V25L-230,16Z', fill: '#c9a25a', 'fill-opacity': 0.7, stroke: SB.INK, 'stroke-width': 2.2, 'stroke-linejoin': 'round' }, tube);
    el('path', { d: 'M60,-32H250V32H60ZM250,-38h22v76h-22zM-230,-12h-36v24h36M110,-32V32M180,-32V32', fill: '#b9894a', 'fill-opacity': 0.55, stroke: SB.INK, 'stroke-width': 2.2, 'stroke-linejoin': 'round' }, tube);
    A.moonPhases(g, 590, 170, 30, 1, 0); el('path', { d: 'M520,250l3,8l8,3l-8,3l-3,8l-3,-8l-8,-3l8,-3zM640,300l2,6l6,2l-6,2l-2,6l-2,-6l-6,-2l6,-2z', fill: SB.INK }, g);
    A.scribble(g, 70, 810, 580, 2, 34, 48);
    // 4：手稿／苹果树铜版画
    g = page('pgL4'); A.scribble(g, 70, 100, 440, 2, 32, 51, 0.6); A.scribble(g, 70, 210, 580, 9, 36, 52); A.scribble(g, 70, 580, 580, 7, 36, 53);
    g = page('pgR4'); A.scribble(g, 60, 150, 360, 2, 30, 54, 0.6);
    var fr = el('g', { transform: 'translate(60,230)' }, g);
    el('rect', { x: -14, y: -14, width: 628, height: 365.5, fill: 'none', stroke: SB.INK, 'stroke-width': 1.2 }, fr);
    var cp = el('clipPath', { id: 'cpEng' }, df); el('rect', { width: 1920, height: 1080 }, cp);
    var eg = el('g', { transform: 'scale(0.3125)', 'clip-path': 'url(#cpEng)' }, fr);
    el('rect', { width: 1920, height: 1080, fill: '#e8d2a8' }, eg);
    D.eng = A.engraving(eg);
    el('rect', { width: 600, height: 337.5, fill: 'none', stroke: SB.INK, 'stroke-width': 2.4 }, fr);
    A.scribble(g, 180, 620, 360, 1, 30, 55, 0.6); A.scribble(g, 60, 690, 600, 4, 34, 56);

    // 画面 07：从页边浮出来的小画
    D.vg = [[220, -205, 0.62], [430, -10, 0.5], [250, 190, 0.6]].map(function (p, k) {
      var v = el('g', {}, D.cam);
      el('ellipse', { cx: 0, cy: 78, rx: 110, ry: 14, fill: '#2a2018', opacity: 0.16 }, v);
      var inn = el('g', { transform: 'scale(' + p[2] + ')' }, v);
      el('rect', { x: -210, y: -230, width: 420, height: 330, rx: 10, fill: '#f7ecd2', 'fill-opacity': 0.92, stroke: '#b9a57a', 'stroke-width': 2 }, inn);
      if (k === 0) { A.bridge(el('g', { transform: 'translate(-160,-30)' }, inn), 3); }
      if (k === 1) { A.figure(el('g', { transform: 'translate(-52,84) scale(0.95)' }, inn), { seed: 4, view: 'right' }); A.figure(el('g', { transform: 'translate(56,84) scale(0.95)' }, inn), { seed: 9, view: 'left', kind: 'coat' }); }
      if (k === 2) { A.workshop(el('g', { transform: 'translate(0,84) scale(0.95)' }, inn), 5); }
      v._p = p; return v;
    });
    // 画面 09–10：小齿轮、齿条、绘图笔（浮在纸面上的机械）
    D.mech = el('g', {}, D.cam);
    var cpm = el('clipPath', { id: 'cpMech' }, df); el('rect', { x: -664, y: -460, width: 1400, height: 920 }, cpm);
    D.box = ink(D.mech, 'M-700,84h46v52h-46z', { w: 2 });
    var rk = el('g', { 'clip-path': 'url(#cpMech)' }, D.mech);
    D.rack = el('g', {}, rk);
    var rd = 'M24,122H-1000V104', pitch = 2 * PI * RS / 13;
    for (var x = -1000; x < 0; x += pitch) rd += 'L' + f1(x + pitch * 0.2) + ',104L' + f1(x + pitch * 0.32) + ',92L' + f1(x + pitch * 0.68) + ',92L' + f1(x + pitch * 0.8) + ',104L' + f1(x + pitch) + ',104';
    rd += 'L24,104Z';
    el('path', { d: rd, fill: '#e3d3ab', stroke: SB.INK, 'stroke-width': 2, 'stroke-linejoin': 'round' }, D.rack);
    D.small = el('g', { transform: 'translate(' + SC[0] + ',' + SC[1] + ')' }, D.mech);
    D.smallRot = el('g', {}, D.small);
    el('path', { d: gearD(RS, 13, 16), fill: '#e3d3ab', stroke: SB.INK, 'stroke-width': 2.2, 'stroke-linejoin': 'round' }, D.smallRot);
    el('path', { d: 'M-44,0H44M0,-44V44M14,0A14,14 0 1 1 -14,0A14,14 0 1 1 14,0', fill: 'none', stroke: SB.INK, 'stroke-width': 1.8 }, D.smallRot);
    el('circle', { r: 5, fill: SB.RED }, D.smallRot);
    D.pen = el('g', {}, D.mech);
    D.penSh = el('ellipse', { rx: 9, ry: 3.5, fill: '#2a2018', opacity: 0.3 }, D.mech);
    el('path', { d: 'M-8,-66h26v22h-26z', fill: '#e3d3ab', stroke: SB.INK, 'stroke-width': 2 }, D.pen);
    el('path', { d: 'M0,0L7,-34L52,-196L64,-192L19,-30Z', fill: '#8a5a3a', stroke: SB.INK, 'stroke-width': 2, 'stroke-linejoin': 'round' }, D.pen);
    el('path', { d: 'M0,0L7,-34L19,-30Z', fill: '#c9a25a', stroke: SB.INK, 'stroke-width': 1.6, 'stroke-linejoin': 'round' }, D.pen);
    // 画面 10：掠过纸面的一小片枝影
    D.sweep = el('g', { filter: 'url(#fSoft)', fill: '#3d4664', opacity: 0 }, D.cam);
    [[0, 0, 70, 2.3], [46, -20, 60, 2.9], [-30, 30, 64, 1.7], [70, 30, 50, 2.4]].forEach(function (l) { el('path', { d: A.leafD(l[0], l[1], l[2], l[3]) }, D.sweep); });
  }
  /* 笔尖的位置和时间 */
  function penX(t) {
    var t0 = cue(9, 2) - 0.3, c4 = S[9].cues[4], tc = lerp(c4.t0, c4.t1, 0.4), v = -PEN0 / Math.max(1, tc - t0 - 0.5);
    var tau = t - t0, gg = tau <= 0 ? 0 : tau < 1 ? tau * tau / 2 : tau - 0.5, raw = PEN0 + v * gg;
    return raw < 60 ? raw : 60 + 90 * (1 - Math.exp(-(raw - 60) / 90));
  }
  function penCross() { var c4 = S[9].cues[4]; return lerp(c4.t0, c4.t1, 0.4); }
  function flips() {
    var s8 = S[8], s11 = S[11], d8 = s8.c1 - s8.c0, d11 = s11.c1 - s11.c0;
    return [[s8.c0 + d8 * 0.42, s8.c0 + d8 * 0.74], [s11.c0 + d11 * 0.14, s11.c0 + d11 * 0.36], [s11.c0 + d11 * 0.38, s11.c0 + d11 * 0.58], [s11.c0 + d11 * 0.6, s11.c0 + d11 * 0.82]];
  }
  function drawD(t) {
    var D = G.D, s7 = S[7], s8 = S[8], s9 = S[9], s10 = S[10], s11 = S[11], s12 = S[12], i;
    var op = ss(s7.c0 - 0.5, s7.c0 + 0.7, t);
    show(D.g, op); if (op <= 0) return;
    var d7 = s7.c1 - s7.c0, d12 = s12.n1 - s12.c0, px = penX(t), F = flips();
    // 镜头
    var m0 = [-360, GY - PH / 2 + CH * 0 + (540 - 470) / 2.122 - 0, 2.122];
    m0[1] = (GY - PH / 2) + (540 - 470) / 2.122;
    var K = [
      [s7.c0 + 0.3, m0], [s7.c0 + d7 * 0.3, [-360, -20, 1.12]], [s7.c0 + d7 * 0.42, [-350, -20, 1.12]], [s7.c1 - 0.6, [350, -20, 1.12]],
      [s8.c0 + 1.6, [330, -10, 1.2]], [F[0][0] + 0.3, [320, -10, 1.2]], [F[0][1] + 0.4, [0, 0, 1.03]], [s9.c0, [0, 0, 1.03]],
      [s9.c0 + 2.2, [-400, -40, 1.42]], [cue(9, 2) - 0.2, [-400, -20, 1.42]]
    ];
    var cx, cy, sc, kf;
    function at(tt) {
      if (tt <= K[0][0]) return K[0][1];
      for (var n = 1; n < K.length; n++) if (tt <= K[n][0]) { var e = ss(K[n - 1][0], K[n][0], tt), a = K[n - 1][1], b = K[n][1]; return [lerp(a[0], b[0], e), lerp(a[1], b[1], e), a[2] * Math.pow(b[2] / a[2], e)]; }
      return K[K.length - 1][1];
    }
    if (t <= K[K.length - 1][0]) kf = at(t);
    else if (t < s11.c0) {
      var fo = ss(cue(9, 2) - 0.2, cue(9, 2) + 2.5, t), cl = ss(s10.c0 - 0.6, s10.c0 + 1.0, t);
      kf = [lerp(lerp(-400, px + 70, fo), px + 50, cl), lerp(lerp(-20, 50, fo), 120, cl), lerp(lerp(1.42, 1.62, fo), 2.3, cl)];
    } else {
      var pxe = penX(s11.c0), e1 = ss(s11.c0, s11.c0 + 1.5, t), e2 = ss(F[3][1] - 0.3, s11.c1, t), a12 = ss(s12.c0, s12.c0 + d12 * 0.26, t), b12 = ss(s12.c0 + d12 * 0.3, s12.n1 + 0.6, t);
      var c1x = lerp(pxe + 50, 0, e1), c1y = lerp(120, 0, e1), c1s = 2.3 * Math.pow(1.03 / 2.3, e1);
      kf = [lerp(c1x, 360, e2), lerp(c1y, -61.25, e2), c1s * Math.pow(2.25 / c1s, e2)];
      if (t > s12.c0) {
        var ax = 60 + 1330 / 3.2, ay = -230 + 436 / 3.2;
        // 推近到红苹果后不再拉远：把它挪到原画里苹果的位置和大小（屏幕 881,529，宽约 265），好叠化过去
        var m12 = ss(s12.c0 + d12 * 0.3, s12.c0 + d12 * 0.5, t);
        kf = [lerp(lerp(360, ax, a12), ax + 79 / 9.4, m12), lerp(lerp(-61.25, ay, a12), ay + 11 / 9.4, m12), 2.25 * Math.pow(6.4 / 2.25, a12) * Math.pow(9.4 / 6.4, m12)];
      }
    }
    cx = kf[0]; cy = kf[1]; sc = kf[2];
    SB.cam(D.cam, cx, cy, sc);
    // 书页：现在翻到哪一页
    var done = 0, cur = -1, q = 0;
    for (i = 0; i < 4; i++) { if (t >= F[i][1]) done = i + 1; else if (t > F[i][0]) { cur = i; q = ss(F[i][0], F[i][1], t); } }
    var th = null, L = 'pgL' + done, Rr = 'pgR' + done, front, back;
    if (done === 0 && cur < 0) {            // 画面 08 开头：风把页角吹起来
      var lift = ss(s8.c0 + 0.5, s8.c0 + 2.4, t);
      if (lift > 0) { th = lift * (0.26 + 0.07 * Math.sin((t - s8.c0) * 2.4)); cur = 0; q = -1; }
    }
    if (cur === 0) {
      if (q >= 0) th = lerp(0.26 + 0.07 * Math.sin((t - s8.c0) * 2.4) * (1 - q), PI, q);
      L = 'pgL0'; Rr = 'pgR1'; front = 'pgR0'; back = 'pgL1';
    } else if (cur > 0) { th = PI * (1 - q); L = 'pgL' + (cur + 1); Rr = 'pgR' + cur; back = 'pgL' + cur; front = 'pgR' + (cur + 1); }
    function href(u, id) { if (u._h !== id) { u.setAttribute('href', '#' + id); u._h = id; } }
    href(D.uL, L); href(D.uR, Rr);
    var tl = TINT[+L.slice(3)], trr = TINT[+Rr.slice(3)];
    if (D._tl !== tl) { D.paperL.setAttribute('fill', tl); D._tl = tl; } if (D._tr !== trr) { D.paperR.setAttribute('fill', trr); D._tr = trr; }
    if (th === null) { show(D.leaf, 0); show(D.cast, 0); }
    else {
      var c = Math.cos(th), s = Math.sin(th), fid = c >= 0 ? front : back;
      show(D.leaf, 1); href(D.uF, fid);
      var tint = TINT[+fid.slice(3)]; if (D._lt !== tint) { D.leafPaper.setAttribute('fill', tint); D._lt = tint; }
      tf(D.leaf, 'matrix(' + f1(c * 1000) / 1000 + ',' + f1(-0.07 * s * 1000) / 1000 + ',0,' + f1((1 + 0.03 * s) * 1000) / 1000 + ',0,' + f1(-PH / 2 - 16 * s) + ')');
      tf(D.leafFace, c >= 0 ? '' : 'translate(' + PW + ',0) scale(-1,1)');
      show(D.leafShade, 0.15 + 0.6 * s);
      var w = Math.abs(c) * PW + 50 * s; show(D.cast, 0.2 * s);
      D.cast.setAttribute('x', f1(c >= 0 ? 0 : -w)); D.cast.setAttribute('width', f1(w));
      D.thru.setAttribute('opacity', cur === 0 && c > 0 ? f1(ss(s8.c0 + 0.9, s8.c0 + 2.6, t) * 0.75 * c * 100) / 100 : 0);
    }
    tf(D.shSway, 'rotate(' + f1(Math.sin(t * 0.9) * 1.8) + ' 760 -40) translate(' + f1(Math.sin(t * 0.6) * 8) + ',0)');
    // 画面 07 的小画
    for (i = 0; i < 3; i++) {
      var v = D.vg[i], st = s7.c0 + d7 * (0.44 + i * 0.1), vin = ss(st, st + 1.5, t), vo = vin * (1 - ss(s7.n1 - 0.9, s7.n1 + 0.3, t));
      show(v, vo);
      if (vo > 0) tf(v, 'translate(' + f1(lerp(700, v._p[0], vin)) + ',' + f1(v._p[1] + Math.sin(t * 1.5 + i * 2) * 7 - 18 * vin) + ') rotate(' + f1(Math.sin(t * 1.1 + i) * 1.6) + ')');
    }
    // 画面 09：星图长出齿牙，带动小齿轮和笔
    var d9 = s9.n1 - s9.n0, tg = s9.n0 + d9 * 0.06, mech = ss(s9.n0 + d9 * 0.16, s9.n0 + d9 * 0.3, t) * (1 - ss(s11.c0, s11.c0 + 0.9, t));
    SB.drawTo(D.L1.teeth, t < F[0][1] ? 0 : ss(tg, tg + d9 * 0.16, t));
    SB.drawTo(D.L1.rail, t < F[0][1] ? 0 : ss(tg + d9 * 0.1, tg + d9 * 0.26, t));
    var turn = (px - PEN0);
    tf(D.L1.rot, 'translate(' + D.L1.c[0] + ',' + D.L1.c[1] + ') rotate(' + f1(turn / RB * 180 / PI * 10) / 10 + ')');
    for (i = 0; i < 10; i++) { var dv = ss(PEN0 + i * 50 - 2, PEN0 + i * 50 + 14, px); if (D.L1.dots[i]._r !== dv) { D.L1.dots[i].setAttribute('r', f1(5 * dv * (1.5 - 0.5 * dv))); D.L1.dots[i]._r = dv; } }
    show(D.mech, mech);
    if (mech > 0) {
      SB.drawTo(D.box, ss(s9.n0 + d9 * 0.16, s9.n0 + d9 * 0.26, t));
      tf(D.smallRot, 'rotate(' + f1(-turn / RS * 180 / PI * 10 + 138) / 10 + ')');
      tf(D.rack, 'translate(' + f1(px) + ',0)');
      var lift2 = 18 * ss(penCross() - 0.1, penCross() + 0.9, t) + 60 * ss(s11.c0, s11.c0 + 0.9, t);
      tf(D.pen, 'translate(' + f1(px) + ',' + f1(168 - lift2) + ')');
      tf(D.penSh, 'translate(' + f1(px + lift2 * 0.6) + ',' + f1(171 + lift2 * 0.25) + ')');
    }
    // 画面 10：枝影掠过
    var sw = clamp((t - (s10.c0 + 0.2)) / Math.max(1.5, s10.c1 - s10.c0 - 0.4)), so = ss(0, 0.2, sw) * (1 - ss(0.75, 1, sw));
    D.sweep.setAttribute('opacity', f1(so * 0.34 * 100) / 100);
    if (so > 0) tf(D.sweep, 'translate(' + f1(lerp(px + 330, px - 120, sw)) + ',' + f1(150 + Math.sin(sw * 5) * 14) + ') rotate(' + f1(sw * 24) + ')');
    // 画面 12：苹果有了颜色，月亮出来
    var d12b = s12.n1 - s12.c0;
    if (t > s11.c0 || !D._engInit) { D._engInit = 1;
      D.eng.color(ss(s12.c0 + d12b * 0.08, s12.c0 + d12b * 0.32, t), ss(s12.c0 + d12b * 0.36, s12.c0 + d12b * 0.8, t), ss(s12.c0 + d12b * 0.55, s12.c0 + d12b * 0.78, t), t);
    }
  }

  /* ================= AP · 画面 12 后半：铜版画化成苹果树原画（分层，见 js/apple-scene.js） =================
     Lucia 2026-12-27 采用落果试镜 v3，放回第一幕。苹果留在枝上，落果在第二幕。
     铜版画先推近到红苹果，和原画里的苹果对上位置和大小，再叠化；原画从 1.7 倍慢慢拉远到全景，月亮入画，风停，定格。 */
  var AP0 = [-300, -250, 1.7];                       // 叠化那一刻原画的镜头：translate(x,y) scale(z)
  function apT0() { var s12 = S[12]; return s12.c0 + (s12.n1 - s12.c0) * 0.48; }
  function buildAP(svg, df) {
    var ap = G.AP = { g: el('g', {}, svg) };
    ap.cam = el('g', {}, ap.g); ap.px = el('g', { transform: 'scale(' + (1920 / window.APPLE.w) + ')' }, ap.cam);
    ap.sc = SB.appleScene(ap.px, df);
  }
  function drawAP(t) {
    var ap = G.AP, s12 = S[12], T0 = apT0(), op = ss(T0, T0 + 1.7, t);
    show(ap.g, op); if (op <= 0) return;
    var q = ss(T0 + 1.2, s12.c0 + 11.3, t), z = lerp(AP0[2], 1, q);
    tf(ap.cam, 'translate(' + f1(lerp(AP0[0], 0, q)) + ',' + f1(lerp(AP0[1], 0, q)) + ') scale(' + Math.round(z * 10000) / 10000 + ')');
    ap.sc.draw(t - (T0 + 0.6), ss(T.dur - 1.6, T.dur - 0.3, t));
  }

  SB.build = function (svg, TL) {
    T = TL; TL.shots.forEach(function (s) { S.push(s); });
    var df = defs(svg);
    buildA(svg); buildB(svg); buildBR(svg, df); buildC(svg); buildD(svg, df); buildAP(svg, df);
  };
  SB.render = function (t) { drawA(t); drawB(t); drawBR(t); drawC(t); drawD(t); drawAP(t); };
})();
