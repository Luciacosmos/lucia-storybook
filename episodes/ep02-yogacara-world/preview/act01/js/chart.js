/* 星图：照网站的星图画法（luciacosmos 的 static/chartwheel.js 浅色版），和第一集第一幕用的是同一套——
   四元素色的星座环、上升在左、四轴加粗、宫号环、彩色行星、中间的相位线（三分相蓝实线、四分相红虚线、六分相绿点线）。
   SB.chartWheel(parent, o) 画在原点，外圈半径 380；o.natal = [[星体, 画面角度]…]（画面角度 = 90 + 黄经，逆时针，上升点在左边 180°），
   o.aspects = [[i, j, 'tri' | 'sq' | 'sx']…]。返回各部分，方便一步步画出来。 */
(function () {
  'use strict';
  var SB = window.SB, el = SB.el, f1 = SB.f1, PI = Math.PI, ink = SB.ink, wob = SB.wob, seg = SB.seg;
  var GL = {
    sun: 'M8,0A8,8 0 1 1 -8,0A8,8 0 1 1 8,0M1.2,0A1.2,1.2 0 1 1 -1.2,0A1.2,1.2 0 1 1 1.2,0',
    moon: 'M4,-9A9,9 0 1 0 4,9A12,12 0 0 1 4,-9Z',
    mercury: 'M5,-1A5,5 0 1 1 -5,-1A5,5 0 1 1 5,-1M0,4V11M-3.5,8H3.5M-5,-10A5,5 0 0 0 5,-10',
    venus: 'M5.5,-3A5.5,5.5 0 1 1 -5.5,-3A5.5,5.5 0 1 1 5.5,-3M0,2.5V11M-4,7H4',
    mars: 'M3.5,2A5.5,5.5 0 1 1 -7.5,2A5.5,5.5 0 1 1 3.5,2M2,-2L8,-8M3.5,-8.5H8.5V-3.5',
    jupiter: 'M-7,-6C-3,-10 2,-7 0,-1C-1,2 -5,4 -8,4H7M4,-9V10',
    saturn: 'M-4,-10V5M-8,-6H1M-4,-2C0,-6 6,-4 5,1C4,5 1,6 3,10',
    aries: 'M-8,-3C-8,-9 0,-9 0,-1V9M8,-3C8,-9 0,-9 0,-1',
    taurus: 'M5,3.5A5,5 0 1 1 -5,3.5A5,5 0 1 1 5,3.5M-7,-9C-6,-4 -3,-1.5 0,-1.5C3,-1.5 6,-4 7,-9',
    gemini: 'M-7,-9C-3,-7 3,-7 7,-9M-7,9C-3,7 3,7 7,9M-3.5,-7.5V7.5M3.5,-7.5V7.5',
    cancer: 'M-3,-3.5A2.5,2.5 0 1 1 -8,-3.5A2.5,2.5 0 1 1 -3,-3.5M-8,-3.5C-6,-9 4,-9 8,-5M8,3.5A2.5,2.5 0 1 1 3,3.5A2.5,2.5 0 1 1 8,3.5M8,3.5C6,9 -4,9 -8,5',
    leo: 'M-2,2A3,3 0 1 1 -8,2A3,3 0 1 1 -2,2M-3,0.5C-6,-6 -2,-10 2,-9C7,-8 6,-2 3,3C1,6 3,9 7,8',
    virgo: 'M-9,-7C-7,-9 -6,-8 -6,-5V7M-6,-5C-5,-9 -2,-9 -2,-5V7M-2,-5C-1,-9 2,-9 2,-5V5C2,8 4,10 7,9M2,-1C6,-5 9,-1 6,3C4,6 1,8 -1,10',
    libra: 'M-9,8H9M-9,3H-4C-7,-1 -5,-7 0,-7C5,-7 7,-1 4,3H9',
    scorpio: 'M-9,-7C-7,-9 -6,-8 -6,-5V7M-6,-5C-5,-9 -2,-9 -2,-5V7M-2,-5C-1,-9 2,-9 2,-5V5C2,8 5,8.5 8.5,5M5,4.5H8.5V8',
    sagittarius: 'M-8,8L8,-8M1,-8H8V-1M-6,-1L1,6',
    capricorn: 'M-9,-7C-7,-9 -5,-7 -5,-3V5M-5,-3C-4,-8 0,-9 0,-4V4C0,8 -3,10 -5,8M0,3A3.5,3.5 0 1 1 7,3A3.5,3.5 0 1 1 0,3',
    aquarius: 'M-9,-2L-5,-6L-1,-2L3,-6L7,-2L9,-4M-9,5L-5,1L-1,5L3,1L7,5L9,3',
    pisces: 'M-7,-9C-3,-4 -3,4 -7,9M7,-9C3,-4 3,4 7,9M-8,0H8'
  };
  SB.glyph = function (parent, name, size, color, w) {
    var g = el('g', {}, parent);
    el('path', { d: GL[name], fill: 'none', stroke: color || SB.INK, 'stroke-width': w || 1.7, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', transform: 'scale(' + (size / 20) + ')' }, g);
    return g;
  };
  var R = 380, BAND = 58, RZ = R - BAND, RP = 262, RH = 165, RI = 127, MCA = 74, AXC = '#8f6fb0';
  var SIGNS = ['aries', 'taurus', 'gemini', 'cancer', 'leo', 'virgo', 'libra', 'scorpio', 'sagittarius', 'capricorn', 'aquarius', 'pisces'];
  var ELF = ['#E8B8B8', '#D9CFA5', '#B5D9CC', '#B8B8E0'], ELG = ['#b5402f', '#86692a', '#2f8a72', '#4a56a8'];
  var PCOL = { sun: '#C47400', moon: '#007ACC', mercury: '#36A3C4', venus: '#E0559F', mars: '#D32F2F', jupiter: '#E55A2E', saturn: '#9E3D22' };
  var CUSP = [180, 205, 228, 254, 290, 325, 360, 385, 408, 434, 470, 505];
  var ASPST = { tri: ['#3366DD', ''], sq: ['#DD3333', '15 9'], sx: ['#33AA55', '5 9'] };
  function pol(r, deg) { var a = deg * PI / 180; return [r * Math.cos(a), -r * Math.sin(a)]; }
  SB.chartPol = pol; SB.chartR = { R: R, RZ: RZ, RP: RP, RH: RH, RI: RI }; SB.chartCol = PCOL;

  SB.chartWheel = function (parent, o) {
    var c = { g: el('g', {}, parent) }, i, p, q;
    c.band = el('g', {}, c.g); c.sg = el('g', {}, c.g);
    for (i = 0; i < 12; i++) {
      var s0 = 90 + i * 30, s1 = s0 + 30, o0 = pol(R, s0), o1 = pol(R, s1), i1 = pol(RZ, s1), i0 = pol(RZ, s0), gm = pol((R + RZ) / 2, s0 + 15);
      el('path', { d: 'M' + f1(o0[0]) + ',' + f1(o0[1]) + 'A' + R + ',' + R + ' 0 0 0 ' + f1(o1[0]) + ',' + f1(o1[1]) + 'L' + f1(i1[0]) + ',' + f1(i1[1]) + 'A' + RZ + ',' + RZ + ' 0 0 1 ' + f1(i0[0]) + ',' + f1(i0[1]) + 'Z', fill: ELF[i % 4], 'fill-opacity': 0.85, style: 'mix-blend-mode:multiply' }, c.band);
      SB.glyph(c.sg, SIGNS[i], 36, ELG[i % 4], 1.9).setAttribute('transform', 'translate(' + f1(gm[0]) + ',' + f1(gm[1]) + ')');
    }
    c.cOut = ink(c.g, wob(SB.circlePts(0, 0, R, 60, -PI / 2), 0.9, 5, true), { w: 3 });
    c.cIn = ink(c.g, wob(SB.circlePts(0, 0, RZ, 60, -PI / 2), 0.9, 6, true), { w: 2.2 });
    c.ticks = el('g', {}, c.g);
    for (i = 0; i < 72; i++) {
      var deg = 90 - i * 5; p = pol(R, deg); q = pol(i % 6 === 0 ? RZ : R - 11, deg);
      el('line', { x1: f1(p[0]), y1: f1(p[1]), x2: f1(q[0]), y2: f1(q[1]), stroke: SB.INK, 'stroke-width': i % 6 === 0 ? 2 : 1.4, 'stroke-linecap': 'round', 'stroke-opacity': i % 6 === 0 ? 0.9 : 0.6 }, c.ticks);
    }
    function spoke(dg, sd) { var u = pol(RI, dg), v = pol(RZ, dg); return seg(u[0], u[1], v[0], v[1], 1, sd); }
    c.axes = el('g', {}, c.g);
    ink(c.axes, spoke(180, 8) + spoke(0, 18), { w: 5, c: AXC }); ink(c.axes, spoke(MCA + 180, 9) + spoke(MCA, 19), { w: 5, c: AXC });
    var ar0 = pol(RZ, MCA), ar1 = pol(RZ - 30, MCA - 2.9), ar2 = pol(RZ - 30, MCA + 2.9);
    el('path', { d: 'M' + f1(ar0[0]) + ',' + f1(ar0[1]) + 'L' + f1(ar1[0]) + ',' + f1(ar1[1]) + 'L' + f1(ar2[0]) + ',' + f1(ar2[1]) + 'Z', fill: AXC }, c.axes);
    c.houses = el('g', {}, c.g);
    var hs = ''; [205, 228, 290, 325, 25, 48, 110, 145].forEach(function (dg, k) { hs += spoke(dg, 30 + k); });
    ink(c.houses, hs, { w: 1.8, c: SB.SEPIA, o: 0.5 });
    ink(c.houses, wob(SB.circlePts(0, 0, RI, 30), 0.8, 10, true), { w: 1.8, o: 0.75 });
    ink(c.houses, wob(SB.circlePts(0, 0, RH, 36), 0.8, 12, true), { w: 1.4, o: 0.45 });
    CUSP.forEach(function (dg, k) {
      var m = pol((RI + RH) / 2, (dg + CUSP[k + 1 === 12 ? 0 : k + 1] + (k === 11 ? 360 : 0)) / 2);
      el('text', { x: f1(m[0]), y: f1(m[1] + 9), 'text-anchor': 'middle', 'font-size': 27, 'font-weight': 'bold', fill: SB.INK, style: 'font-family:Georgia,"Times New Roman",serif', text: String(k + 1) }, c.houses);
    });
    c.aspG = el('g', {}, c.g);
    c.asp = (o.aspects || []).map(function (a) {
      var u = pol(RI - 3, o.natal[a[0]][1]), v = pol(RI - 3, o.natal[a[1]][1]), st = ASPST[a[2]];
      var L = el('line', { x1: f1(u[0]), y1: f1(u[1]), x2: f1(v[0]), y2: f1(v[1]), stroke: st[0], 'stroke-width': 2.6, 'stroke-linecap': 'round', 'stroke-opacity': 0.85 }, c.aspG);
      if (st[1]) L.setAttribute('stroke-dasharray', st[1]);
      L._a = u; L._b = v; L._type = a[2]; return L;
    });
    c.plG = el('g', {}, c.g); c.pl = {};
    o.natal.forEach(function (n) {
      var g = el('g', {}, c.plG), a = pol(RZ, n[1]), b = pol(RZ - 17, n[1]), m = pol(RP, n[1]), col = PCOL[n[0]];
      el('line', { x1: f1(a[0]), y1: f1(a[1]), x2: f1(b[0]), y2: f1(b[1]), stroke: col, 'stroke-width': 2.4, 'stroke-linecap': 'round' }, g);
      el('circle', { cx: f1(a[0]), cy: f1(a[1]), r: 4.5, fill: col }, g);
      SB.glyph(g, n[0], 56, col, 1.6).setAttribute('transform', 'translate(' + f1(m[0]) + ',' + f1(m[1]) + ')');
      g._c = m; g._deg = n[1]; c.pl[n[0]] = g;
    });
    return c;
  };
})();
