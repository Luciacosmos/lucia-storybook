/* 第一幕用到的小画：人物、桥、工作室、行星符号、书页内容、苹果树铜版画 */
(function () {
  'use strict';
  var SB = window.SB, el = SB.el, ink = SB.ink, wash = SB.wash, wob = SB.wob, seg = SB.seg, rng = SB.rng, f1 = SB.f1;
  var A = SB.art = {};

  A.mix = function (a, b, t) {
    var p = function (h, i) { return parseInt(h.substr(1 + i * 2, 2), 16); }, o = '#';
    for (var i = 0; i < 3; i++) { var v = Math.round(p(a, i) + (p(b, i) - p(a, i)) * t).toString(16); o += v.length < 2 ? '0' + v : v; }
    return o;
  };

  /* 直线条的形（墙、屋顶）：边是直的，只带一点手抖 */
  A.poly = function (pts, amp, seed, closed) {
    var r = rng(seed || 3), d = '', n = pts.length, m = closed ? n : n - 1;
    for (var i = 0; i < m; i++) {
      var a = pts[i], b = pts[(i + 1) % n], k = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 70));
      if (i === 0) d += 'M' + f1(a[0]) + ',' + f1(a[1]);
      for (var j = 1; j <= k; j++) {
        var e = j === k ? 0 : amp;
        d += 'L' + f1(a[0] + (b[0] - a[0]) * j / k + (r() - 0.5) * 2 * e) + ',' + f1(a[1] + (b[1] - a[1]) * j / k + (r() - 0.5) * 2 * e);
      }
    }
    return d + (closed ? 'Z' : '');
  };

  /* 人：脚在 (0,0)，高约 300。view: back / left / right；kind: shawl（披肩长裙）/ coat（长外套） */
  A.figure = function (parent, o) {
    o = o || {}; var g = el('g', {}, parent), r = o.seed || 1, v = o.view || 'back', d = v === 'left' ? -1 : 1;
    var HAIR = o.hair || '#2b2a33', SKIN = '#ead2b0';
    if (o.kind === 'coat') {
      var lg = 'M-21,-80L-23,-8L-5,-8L-3,-80ZM3,-80L5,-8L23,-8L21,-80Z';
      wash(g, lg, '#565a70', 0.8); ink(g, lg, { w: 2 });
      ink(g, 'M' + (-23 + d * 3) + ',-5h20M' + (5 + d * 3) + ',-5h20', { w: 5, c: '#2b2a33' });
      var coat = wob([[-25, -236], [-33, -190], [-37, -120], [-35, -74], [0, -68], [35, -74], [37, -120], [33, -190], [25, -236], [0, -244]], 1.2, r, true);
      wash(g, coat, o.shawl || SB.SAGE, 0.9); ink(g, coat);
      ink(g, 'M' + (d * 5) + ',-238L' + (d * 7) + ',-72', { w: 1.4, o: 0.55 });
      ink(g, wob([[-d * 12, -224], [-d * 22, -170], [-d * 15, -118]], 1, r + 2), { w: 1.8, o: 0.7 });
      ink(g, 'M' + (d * 18) + ',-150h' + (d * 12) + 'M' + (d * 18) + ',-120h' + (d * 12), { w: 1.3, o: 0.5 });
      var sc = 'M-17,-247Q0,-232 17,-247L15,-231Q0,-220 -15,-231Z';
      wash(g, sc, SB.GOLD, 0.95); ink(g, sc, { w: 1.6 });
    } else {
      var sk = wob([[-26, -152], [-40, -82], [-53, -9], [-27, -3], [0, -7], [27, -3], [53, -9], [40, -82], [26, -152]], 1.3, r, true);
      wash(g, sk, o.skirt || SB.BLUE, 0.7); ink(g, sk);
      ink(g, 'M-14,-140Q-22,-70 -30,-8M2,-142Q0,-70 -2,-10M16,-140Q24,-70 32,-8', { w: 1.3, o: 0.5 });
      var hd = '';
      var rr = rng(r + 20);
      for (var q = 0; q < 26; q++) { var hx = -40 + rr() * 80, hy = -130 + rr() * 110; if (Math.abs(hx) < 24 + (hy + 150) * 0.2) hd += 'M' + f1(hx) + ',' + f1(hy) + 'l' + f1(3 + rr() * 3) + ',' + f1(7 + rr() * 6); }
      ink(g, hd, { w: 1, o: 0.35 });
      var sh = wob([[-13, -247], [-44, -229], [-58, -172], [-51, -128], [-24, -124], [0, -108], [24, -124], [51, -128], [58, -172], [44, -229], [13, -247], [0, -250]], 1.2, r + 3, true);
      wash(g, sh, o.shawl || SB.RED, 0.9); ink(g, sh);
      var wv = '';
      for (var k = 0; k < 7; k++) wv += 'M' + (-40 + k * 3) + ',' + (-220 + k * 14) + 'Q0,' + (-206 + k * 14) + ' ' + (40 - k * 3) + ',' + (-220 + k * 14);
      ink(g, wv, { w: 1, c: '#6e2415', o: 0.45 });
      var fr = '';
      for (var i = -5; i <= 5; i++) { var fx = i * 10, fy = -110 - Math.abs(i) * 3.4; fr += 'M' + fx + ',' + f1(fy) + 'l' + f1((i % 2) * 2 - 1) + ',14'; }
      ink(g, fr, { w: 1.4, c: '#8a3320', o: 0.85 });
    }
    wash(g, 'M-7,-258h14v14h-14z', SKIN, 0.95);
    if (v === 'back') {
      var h = wob([[0, -302], [-21, -295], [-29, -274], [-30, -254], [-14, -249], [0, -252], [14, -249], [30, -254], [29, -274], [21, -295]], 1.2, r + 5, true);
      wash(g, h, HAIR, 0.95); ink(g, h, { w: 1.6, c: '#17161c' });
      ink(g, 'M-12,-292Q-18,-272 -16,-256M4,-296Q0,-274 2,-256M16,-290Q20,-272 18,-258', { w: 1, c: '#6b6a78', o: 0.6 });
    } else {
      var fc = wob(SB.circlePts(d * 3, -274, 20, 10, 0.2), 0.6, r + 6, true);
      wash(g, fc, SKIN, 0.98); ink(g, fc, { w: 1.5 });
      var hr = o.kind === 'coat'
        ? wob([[d * 16, -290], [0, -297], [-d * 17, -290], [-d * 22, -272], [-d * 16, -258], [-d * 8, -270], [d * 2, -286]], 1, r + 7, true)
        : wob([[d * 15, -292], [0, -299], [-d * 20, -292], [-d * 27, -270], [-d * 26, -250], [-d * 12, -252], [-d * 8, -270], [d * 3, -287]], 1, r + 7, true);
      wash(g, hr, HAIR, 0.95);
      ink(g, 'M' + (d * 12) + ',-276h' + (d * 1), { w: 2.4, c: '#17161c' });
    }
    return g;
  };

  /* 拱桥：左桥头在 (0,0)，宽 320 */
  A.bridge = function (parent, seed) {
    var g = el('g', {}, parent), r = seed || 3;
    var top = [[0, 0], [80, -29], [160, -41], [240, -29], [320, 0]];
    var under = [[38, 62], [96, 12], [160, -6], [224, 12], [282, 62]];
    var body = SB.smooth(top) + 'L' + '338,70 L282,62' + SB.smooth(under.slice().reverse()).replace('M', 'L') + 'L-18,70Z';
    wash(g, body, '#cdbd98', 0.6);
    ink(g, wob(top, 1, r), { w: 3 });
    ink(g, wob(top.map(function (p) { return [p[0], p[1] + 13]; }), 1, r + 1), { w: 1.6, o: 0.7 });
    ink(g, wob(under, 1.2, r + 2), { w: 2.4 });
    ink(g, seg(0, 0, -18, 72, 1, r + 3)); ink(g, seg(320, 0, 338, 72, 1, r + 4));
    var rail = '', posts = '';
    for (var i = 0; i <= 8; i++) {
      var x = i * 40, y = -41 * Math.sin(Math.PI * i / 8) - (i === 0 || i === 8 ? 0 : 0);
      posts += 'M' + x + ',' + f1(y) + 'v-26';
    }
    ink(g, posts, { w: 1.8 });
    ink(g, wob(top.map(function (p) { return [p[0], p[1] - 26]; }), 0.8, r + 5), { w: 2 });
    var wv = '';
    for (var k = 0; k < 6; k++) { var wx = 60 + k * 36 + (k % 2) * 14, wy = 78 + (k % 3) * 14; wv += 'M' + wx + ',' + wy + 'q14,-6 28,0 t28,0'; }
    ink(g, wv, { w: 1.5, c: SB.BLUE, o: 0.75 });
    return g;
  };

  /* 亮灯的工作室：门槛中点在 (60,0) 附近；g._glow 是窗里的灯，g._smoke 是炊烟 */
  A.workshop = function (parent, seed) {
    var g = el('g', {}, parent), r = seed || 5, i;
    var ch = A.poly([[72, -250], [72, -306], [100, -306], [100, -236]], 0.6, r + 9, true);
    wash(g, ch, '#b9a98a', 0.9); ink(g, ch, { w: 2 });
    var wall = A.poly([[-150, 0], [-150, -150], [150, -150], [150, 0]], 0.8, r, true);
    wash(g, wall, '#e6d7b2', 0.95);
    var roof = A.poly([[-178, -146], [-62, -262], [62, -262], [178, -146]], 0.8, r + 1, true);
    wash(g, roof, SB.RED, 0.72);
    g._glow = el('path', { d: 'M-112,-126h132v86h-132z', fill: '#f8d27a' }, g); g._glow._wash = 1;
    ink(g, wall); ink(g, roof, { w: 2.8 });
    var tl = '';
    [[-175, 147], [-205, 117], [-235, 87]].forEach(function (t) { tl += 'M' + (-t[1]) + ',' + t[0] + 'H' + t[1]; });
    for (i = -5; i <= 5; i++) tl += 'M' + (i * 24) + ',-262l' + (i * 5) + ',29M' + (i * 29 + 12) + ',-233l' + (i * 5) + ',29M' + (i * 34) + ',-204l' + (i * 5) + ',29M' + (i * 39 + 14) + ',-175l' + (i * 5) + ',29';
    ink(g, tl, { w: 1.1, c: '#6e2415', o: 0.5 });
    ink(g, 'M-112,-126h132v86h-132zM-68,-126v86M-24,-126v86M-112,-83h132', { w: 1.8 });
    ink(g, 'M-120,-36h148', { w: 3 });
    var door = 'M44,0V-96Q72,-118 100,-96V0';
    wash(g, door, '#8a5a3a', 0.75); ink(g, door, { w: 2.2 }); ink(g, 'M72,-108V0M90,-52h1', { w: 1.6 });
    ink(g, 'M36,0h72M30,8h84', { w: 2 });
    ink(g, 'M124,-120v-16h14v16M131,-120v34M124,-86h14v-20h-14z', { w: 1.5 });
    wash(g, 'M124,-106h14v20h-14z', '#f8d27a', 0.9);
    g._smoke = el('g', {}, g);
    for (i = 0; i < 3; i++) el('path', { d: 'M0,0q12,-12 0,-24q-12,-12 2,-26', fill: 'none', stroke: SB.INK, 'stroke-width': 1.6, 'stroke-linecap': 'round' }, g._smoke);
    return g;
  };
  /* 圆冠的树：树根在 (0,0) */
  A.tree = function (parent, s, seed, col) {
    var g = el('g', { transform: 'scale(' + s + ')' }, parent), r = seed || 2;
    var tr = A.limbD([[0, 0], [-3, -60], [2, -120]], 20, 9);
    wash(g, tr, '#8a6f58', 0.8); ink(g, tr, { w: 1.8 });
    [[-36, -146, 46], [40, -150, 50], [4, -196, 58], [0, -150, 40]].forEach(function (c, k) {
      var cn = wob(SB.circlePts(c[0], c[1], c[2], 9, 0.5 + k), 5, r + k, true);
      wash(g, cn, col || '#8fa06c', 1); if (k < 3) ink(g, cn, { w: 1.9 });
    });
    ink(g, 'M-40,-160q14,-16 30,-2M-4,-222q16,-12 30,4M-14,-176q16,-12 34,0M30,-166q10,-10 24,-2M-52,-130q12,-10 24,0', { w: 1.3, o: 0.5 });
    return g;
  };
  /* 浮世绘式的云：平底，上面一排圆弧 */
  A.cloudD = function (x, y, w, h, seed) {
    var r = rng(seed || 4), n = Math.max(3, Math.round(w / 70)), d = 'M' + f1(x) + ',' + f1(y), cx = x;
    for (var i = 0; i < n; i++) {
      var sw = w / n, k = Math.sin((i + 0.5) / n * Math.PI), bh = h * (0.35 + 0.65 * k) * (0.8 + r() * 0.4);
      d += 'Q' + f1(cx + sw * 0.1) + ',' + f1(y - bh * 1.5) + ' ' + f1(cx + sw * 0.55) + ',' + f1(y - bh) + 'T' + f1(cx + sw) + ',' + f1(i === n - 1 ? y : y - bh * 0.35);
      cx += sw;
    }
    return d + 'Z';
  };
  /* 一丛芒草：根在 (0,0) */
  A.grass = function (parent, s, seed) {
    var g = el('g', {}, parent), r = rng(seed || 6), d = '', hd = '';
    for (var i = 0; i < 7; i++) {
      var lean = (i - 3) * 16 + (r() - 0.5) * 16, h = (110 + r() * 90) * s, tx = lean * s * 1.6, ty = -h;
      d += 'M' + f1((i - 3) * 4 * s) + ',0Q' + f1(lean * s * 0.3) + ',' + f1(-h * 0.6) + ' ' + f1(tx) + ',' + f1(ty);
      if (i % 2 === 0) for (var k = 0; k < 6; k++) hd += 'M' + f1(tx - lean * 0.02 * k * s * 6) + ',' + f1(ty + k * 7 * s) + 'l' + f1((lean > 0 ? 1 : -1) * 12 * s) + ',' + f1(-9 * s);
    }
    el('path', { d: d, fill: 'none', stroke: '#8b8a4e', 'stroke-width': 1.8, 'stroke-linecap': 'round' }, g);
    el('path', { d: hd, fill: 'none', stroke: '#c9a55a', 'stroke-width': 1.6, 'stroke-linecap': 'round' }, g);
    return g;
  };

  /* 行星符号（画在 ±10 的格子里） */
  var GL = {
    sun: 'M8,0A8,8 0 1 1 -8,0A8,8 0 1 1 8,0M1.2,0A1.2,1.2 0 1 1 -1.2,0A1.2,1.2 0 1 1 1.2,0',
    moon: 'M3,-9A9,9 0 1 0 3,9A7.2,7.2 0 1 1 3,-9Z',
    mercury: 'M5,-1A5,5 0 1 1 -5,-1A5,5 0 1 1 5,-1M0,4V11M-3.5,8H3.5M-5,-10A5,5 0 0 0 5,-10',
    venus: 'M5.5,-3A5.5,5.5 0 1 1 -5.5,-3A5.5,5.5 0 1 1 5.5,-3M0,2.5V11M-4,7H4',
    mars: 'M3.5,2A5.5,5.5 0 1 1 -7.5,2A5.5,5.5 0 1 1 3.5,2M2,-2L8,-8M3.5,-8.5H8.5V-3.5',
    jupiter: 'M-7,-6C-3,-10 2,-7 0,-1C-1,2 -5,4 -8,4H7M4,-9V10',
    saturn: 'M-4,-10V5M-8,-6H1M-4,-2C0,-6 6,-4 5,1C4,5 1,6 3,10',
    /* 十二星座（星图新样式用） */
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
  A.glyph = function (parent, name, size, color, w) {
    var g = el('g', {}, parent);
    el('path', { d: GL[name], fill: 'none', stroke: color || SB.INK, 'stroke-width': w || 1.7, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', transform: 'scale(' + (size / 20) + ')' }, g);
    return g;
  };

  /* 像手写字的小横线 */
  A.scribD = function (x, y, w, seed) {
    var r = rng(seed), d = '', cx = x;
    while (cx < x + w - 12) {
      var len = Math.min(18 + r() * 46, x + w - cx);
      d += 'M' + f1(cx) + ',' + f1(y + (r() - 0.5) * 2);
      for (var k = 5; k <= len; k += 5) d += 'l5,' + f1((r() - 0.5) * 6);
      cx += len + 9;
    }
    return d;
  };
  A.scribble = function (g, x, y, w, rows, gap, seed, o) {
    var d = '';
    for (var i = 0; i < rows; i++) d += A.scribD(x, y + i * gap, i === rows - 1 ? w * 0.6 : w, seed + i * 13);
    return el('path', { d: d, fill: 'none', stroke: SB.SEPIA, 'stroke-width': 1.5, 'stroke-linecap': 'round', 'stroke-opacity': o === undefined ? 0.5 : o }, g);
  };

  /* 日期格：cols×rows；filled 时每格里有小记号 */
  A.grid = function (g, x0, y0, cols, rows, w, h, filled, seed) {
    var d = '', r = rng(seed || 11), i, j;
    for (i = 0; i <= rows; i++) d += 'M' + x0 + ',' + f1(y0 + i * h) + 'h' + (cols * w);
    for (j = 0; j <= cols; j++) d += 'M' + f1(x0 + j * w) + ',' + y0 + 'v' + f1(rows * h);
    el('path', { d: d, fill: 'none', stroke: SB.INK, 'stroke-width': 1.3, 'stroke-opacity': 0.75, 'stroke-linecap': 'round' }, g);
    if (!filled) return;
    var m = '', names = ['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn'];
    for (i = 0; i < rows; i++) for (j = 0; j < cols; j++) {
      var cx = x0 + j * w, cy = y0 + i * h;
      m += A.scribD(cx + 7, cy + h * 0.76, w - 14, seed + i * 31 + j * 7);
      if (r() < 0.42) {
        var gl = A.glyph(g, names[Math.floor(r() * 7)], 15, r() < 0.3 ? SB.RED : SB.INK, 1.9);
        gl.setAttribute('transform', 'translate(' + f1(cx + w * 0.5) + ',' + f1(cy + h * 0.36) + ')');
      } else m += A.scribD(cx + 9, cy + h * 0.4, w - 22, seed + i * 17 + j * 3 + 500);
    }
    el('path', { d: m, fill: 'none', stroke: SB.SEPIA, 'stroke-width': 1.2, 'stroke-linecap': 'round', 'stroke-opacity': 0.55 }, g);
  };

  A.leafD = function (x, y, len, ang, wr) {
    var c = Math.cos(ang), s = Math.sin(ang), w = len * (wr || 0.3);
    var mx = x + c * len * 0.45, my = y + s * len * 0.45, tx = x + c * len, ty = y + s * len;
    return 'M' + f1(x) + ',' + f1(y) + 'Q' + f1(mx - s * w) + ',' + f1(my + c * w) + ' ' + f1(tx) + ',' + f1(ty) +
      'Q' + f1(mx + s * w) + ',' + f1(my - c * w) + ' ' + f1(x) + ',' + f1(y) + 'Z';
  };
  /* 一根由粗到细的枝干轮廓 */
  A.limbD = function (pts, w0, w1) {
    var L = [], R = [], n = pts.length;
    for (var i = 0; i < n; i++) {
      var a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
      var w = (w0 + (w1 - w0) * i / (n - 1)) / 2;
      L.push([pts[i][0] - dy / l * w, pts[i][1] + dx / l * w]); R.push([pts[i][0] + dy / l * w, pts[i][1] - dx / l * w]);
    }
    return SB.smooth(L) + SB.smooth(R.reverse()).replace('M', 'L') + 'Z';
  };

  /* 苹果枝的影子（纯色块，叠在纸上）；原点在枝根，往左下伸 */
  A.branchShadow = function (parent, fill) {
    var g = el('g', { fill: fill || '#3d4664' }, parent), r = rng(21);
    var b1 = [[0, 0], [-90, 60], [-190, 96], [-300, 150], [-400, 232]], b2 = [[-150, 84], [-200, 170], [-230, 280]];
    el('path', { d: A.limbD(b1, 20, 4) }, g); el('path', { d: A.limbD(b2, 10, 3) }, g);
    [b1, b2].forEach(function (b) {
      for (var i = 1; i < b.length; i++) for (var k = 0; k < 3; k++) {
        var t = r(), x = b[i - 1][0] + (b[i][0] - b[i - 1][0]) * t, y = b[i - 1][1] + (b[i][1] - b[i - 1][1]) * t;
        el('path', { d: A.leafD(x, y, 48 + r() * 26, 1.2 + (r() - 0.5) * 2.6 + (k % 2) * 2.4) }, g);
      }
    });
    el('circle', { cx: -236, cy: 318, r: 32 }, g); el('circle', { cx: -412, cy: 268, r: 28 }, g);
    return g;
  };

  /* 月相一排 */
  A.moonPhases = function (g, x, y, r, n, gap) {
    for (var i = 0; i < n; i++) {
      var cx = x + i * gap, k = n > 1 ? i / (n - 1) : 0.3, e = Math.cos(k * Math.PI) * r;
      var dark = 'M' + cx + ',' + (y - r) + 'A' + r + ',' + r + ' 0 0 0 ' + cx + ',' + (y + r) + 'A' + f1(Math.abs(e)) + ',' + r + ' 0 0 ' + (e > 0 ? 0 : 1) + ' ' + cx + ',' + (y - r) + 'Z';
      el('path', { d: dark, fill: SB.INK, 'fill-opacity': 0.55 }, g);
      el('circle', { cx: cx, cy: y, r: r, fill: 'none', stroke: SB.INK, 'stroke-width': 1.6 }, g);
    }
  };

  /* 苹果树铜版画，画在 1920×1080 里；颜色先不上，由 color() 一点点加 */
  A.engraving = function (parent) {
    var g = el('g', {}, parent), r = rng(77), i, H = {};
    var PAPER = '#e8d2a8', LEAF0 = '#ead8ae';
    var defs = el('defs', {}, g);
    var lg = el('linearGradient', { id: 'egDusk', x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
    [[0, '#22325c'], [0.45, '#4d4f80'], [0.72, '#b0728a'], [1, '#e2a763']].forEach(function (s) { el('stop', { offset: s[0], 'stop-color': s[1] }, lg); });
    var rg = el('radialGradient', { id: 'egHalo' }, defs);
    el('stop', { offset: 0, 'stop-color': '#ffe9b0', 'stop-opacity': 0.7 }, rg); el('stop', { offset: 1, 'stop-color': '#ffe9b0', 'stop-opacity': 0 }, rg);
    H.sky = el('rect', { x: 0, y: 0, width: 1920, height: 760, fill: 'url(#egDusk)' }, g);
    // 天空的排线，月亮周围留白
    var MX = 1640, MY = 205, d = '';
    for (var y = 46; y < 690; y += 13) {
      var x = -10 + r() * 30;
      while (x < 1930) {
        var len = 60 + r() * 240, x1 = Math.min(1930, x + len), my = y + (r() - 0.5) * 2;
        var dy = Math.abs(y - MY), half = dy < 96 ? Math.sqrt(96 * 96 - dy * dy) : 0;
        if (half && x < MX + half && x1 > MX - half) {
          if (x < MX - half) d += 'M' + f1(x) + ',' + f1(my) + 'H' + f1(MX - half - r() * 8);
          if (x1 > MX + half) d += 'M' + f1(MX + half + r() * 8) + ',' + f1(my) + 'H' + f1(x1);
        } else d += 'M' + f1(x) + ',' + f1(my) + 'H' + f1(x1);
        x = x1 + 8 + r() * 22;
      }
    }
    el('path', { d: d, fill: 'none', stroke: SB.INK, 'stroke-width': 1.5, 'stroke-opacity': 0.5 }, g);
    H.halo = el('circle', { cx: MX, cy: MY, r: 150, fill: 'url(#egHalo)' }, g);
    H.moon = el('path', { d: 'M' + (MX + 14) + ',' + (MY - 60) + 'A62,62 0 1 0 ' + (MX + 50) + ',' + (MY + 36) + 'A50,50 0 1 1 ' + (MX + 14) + ',' + (MY - 60) + 'Z', fill: '#f6dc98', stroke: SB.INK, 'stroke-width': 2, 'stroke-linejoin': 'round' }, g);
    H.clouds = el('g', { fill: '#f1e2c2', stroke: SB.INK, 'stroke-width': 2, 'stroke-linejoin': 'round' }, g);
    [[120, 600, 520, 60, 3], [1180, 566, 460, 54, 8], [1560, 640, 420, 44, 12]].forEach(function (c) { el('path', { d: A.cloudD(c[0], c[1], c[2], c[3], c[4]) }, H.clouds); });
    H.stars = el('g', { fill: '#fff3d0' }, g);
    for (i = 0; i < 26; i++) el('circle', { cx: f1(r() * 1920), cy: f1(30 + r() * 420), r: f1(2 + r() * 2.4) }, H.stars);
    // 远山
    var ridge = [[-20, 690], [180, 640], [400, 668], [640, 618], [900, 660], [1160, 624], [1420, 664], [1680, 630], [1940, 668]];
    var hill = SB.smooth(ridge) + 'L1940,860L-20,860Z';
    el('path', { d: hill, fill: PAPER }, g);
    H.hill = el('path', { d: hill, fill: '#3c4a70' }, g);
    el('path', { d: SB.wob(ridge, 2, 4), fill: 'none', stroke: SB.INK, 'stroke-width': 2.4 }, g);
    d = '';
    for (i = 0; i < 260; i++) { var hx = r() * 1920, hy = 668 + r() * 130; d += 'M' + f1(hx) + ',' + f1(hy) + 'l' + f1(16 + r() * 22) + ',' + f1(12 + r() * 12); }
    el('path', { d: d, fill: 'none', stroke: SB.INK, 'stroke-width': 1.3, 'stroke-opacity': 0.5 }, g);
    // 近处的坡
    var slope = [[-20, 850], [300, 800], [700, 830], [1100, 790], [1500, 826], [1940, 780]];
    var sl = SB.smooth(slope) + 'L1940,1100L-20,1100Z';
    el('path', { d: sl, fill: PAPER }, g);
    H.ground = el('path', { d: sl, fill: '#6f7a4c' }, g);
    el('path', { d: SB.wob(slope, 2, 9), fill: 'none', stroke: SB.INK, 'stroke-width': 2.6 }, g);
    d = '';
    for (i = 0; i < 300; i++) { var gx = r() * 1920, gy = 830 + r() * 240, gh = 14 + r() * 26; d += 'M' + f1(gx) + ',' + f1(gy) + 'q' + f1((r() - 0.5) * 10) + ',' + f1(-gh * 0.6) + ' ' + f1((r() - 0.5) * 22) + ',' + f1(-gh); }
    el('path', { d: d, fill: 'none', stroke: SB.INK, 'stroke-width': 1.5, 'stroke-opacity': 0.6, 'stroke-linecap': 'round' }, g);
    // 树
    var trunk = [[450, 1090], [470, 900], [520, 730], [600, 590]];
    var boughs = [
      { p: [[590, 600], [800, 474], [1050, 404], [1300, 352], [1520, 292], [1700, 236]], w: [84, 9] },
      { p: [[560, 640], [450, 440], [300, 340], [150, 300]], w: [66, 8] },
      { p: [[610, 600], [690, 410], [760, 260], [880, 130]], w: [62, 8] },
      { p: [[1050, 404], [1130, 300], [1260, 220]], w: [24, 5] },
      { p: [[800, 474], [880, 560], [1010, 600]], w: [24, 5] }
    ];
    var wood = el('g', {}, g);
    H.wood = wood;
    var td = A.limbD(trunk, 220, 104);
    wood.setAttribute('fill', PAPER);
    el('path', { d: td, stroke: SB.INK, 'stroke-width': 2.8, 'stroke-linejoin': 'round' }, wood);
    boughs.forEach(function (b) { el('path', { d: A.limbD(b.p, b.w[0], b.w[1]), stroke: SB.INK, 'stroke-width': 2.4, 'stroke-linejoin': 'round' }, wood); });
    d = '';
    for (i = 0; i < 70; i++) { var t = r(), bx = 455 + t * 120 + (r() - 0.5) * 70 * (1 - t * 0.4), by = 1080 - t * 470; d += 'M' + f1(bx) + ',' + f1(by) + 'q' + f1(6 + r() * 6) + ',' + f1(-18 - r() * 16) + ' ' + f1(8 + r() * 8) + ',' + f1(-40 - r() * 30); }
    el('path', { d: d, fill: 'none', stroke: SB.INK, 'stroke-width': 1.4, 'stroke-opacity': 0.65, 'stroke-linecap': 'round' }, g);
    // 叶子：一丛一丛，可以轻轻晃
    H.leaves = [];
    boughs.forEach(function (b, bi) {
      for (var s = 1; s < b.p.length; s++) {
        var a = b.p[s - 1], c = b.p[s], px = (a[0] + c[0]) / 2, py = (a[1] + c[1]) / 2;
        var lg2 = el('g', { fill: LEAF0, stroke: SB.INK, 'stroke-width': 1.7, 'stroke-linejoin': 'round' }, g);
        lg2._o = [px, py]; lg2._ph = r() * 6.28; H.leaves.push(lg2);
        var cnt = bi < 3 ? 8 : 5, ba = Math.atan2(c[1] - a[1], c[0] - a[0]), mid = '';
        for (var k = 0; k < cnt; k++) {
          var tt = (k + r() * 0.8) / cnt, lx = a[0] + (c[0] - a[0]) * tt, ly = a[1] + (c[1] - a[1]) * tt;
          var side = k % 2 ? 1 : -1, an = ba + side * (0.6 + r() * 0.9), ln = 78 + r() * 40;
          if (Math.hypot(lx - 1330, ly - 420) < 70) continue;
          el('path', { d: A.leafD(lx, ly, ln, an, 0.46) }, lg2);
          mid += 'M' + f1(lx) + ',' + f1(ly) + 'l' + f1(Math.cos(an) * ln * 0.8) + ',' + f1(Math.sin(an) * ln * 0.8);
        }
        el('path', { d: mid, fill: 'none', 'stroke-width': 1.1 }, lg2);
      }
    });
    // 苹果
    H.apples = [];
    [[1330, 436, 46, 1], [1010, 652, 34, 0], [1568, 372, 34, 0], [716, 336, 30, 0], [300, 410, 30, 0]].forEach(function (a, ai) {
      var ag = el('g', {}, g), cx = a[0], cy = a[1], R = a[2];
      ag._o = [cx, cy - R - 34];
      el('path', { d: 'M' + cx + ',' + (cy - R + 4) + 'q5,-18 -2,-' + (34), fill: 'none', stroke: SB.INK, 'stroke-width': 2.2, 'stroke-linecap': 'round' }, ag);
      var body = SB.wob(SB.circlePts(cx, cy, R, 10, 0.4), R * 0.035, 30 + ai, true);
      var f = el('path', { d: body, fill: LEAF0, stroke: SB.INK, 'stroke-width': 2.2 }, ag);
      var hd = '';
      for (var k = 0; k < 7; k++) { var o = -R * 0.75 + k * R * 0.14; hd += 'M' + f1(cx + o) + ',' + f1(cy + R * 0.55 - Math.abs(o) * 0.1) + 'q' + f1(R * 0.5) + ',' + f1(R * 0.42) + ' ' + f1(R * 0.95) + ',' + f1(-R * 0.25); }
      var sh = el('path', { d: hd, fill: 'none', stroke: SB.INK, 'stroke-width': 1.2, 'stroke-opacity': 0.6, 'clip-path': 'none' }, ag);
      el('path', { d: 'M' + f1(cx - R * 0.5) + ',' + f1(cy - R * 0.45) + 'q' + f1(R * 0.2) + ',-' + f1(R * 0.3) + ' ' + f1(R * 0.5) + ',-' + f1(R * 0.32), fill: 'none', stroke: '#fff4d8', 'stroke-width': 3, 'stroke-linecap': 'round', 'stroke-opacity': 0.0 }, ag)._hl = 1;
      ag._fill = f; ag._main = a[3]; H.apples.push(ag);
    });
    /* c1 苹果上色，c2 暮色，c3 月亮；t 用来晃叶子 */
    H.color = function (c1, c2, c3, t) {
      SB.show(H.sky, c2 * 0.92); SB.show(H.hill, c2 * 0.8); SB.show(H.ground, c2 * 0.7);
      SB.show(H.moon, c3); SB.show(H.halo, c3 * (0.5 + 0.1 * Math.sin(t * 1.3))); SB.show(H.stars, c3 * (0.6 + 0.2 * Math.sin(t * 2.1)));
      var wc = A.mix(PAPER, '#8a6f58', c2 * 0.85);
      if (H._wc !== wc) { wood.setAttribute('fill', wc); H._wc = wc; }
      var lc = A.mix(LEAF0, '#8fa06c', c2);
      for (var i = 0; i < H.leaves.length; i++) {
        var L = H.leaves[i];
        if (H._lc !== lc) L.setAttribute('fill', lc);
        SB.tf(L, 'rotate(' + f1(Math.sin(t * 1.1 + L._ph) * 1.6) + ' ' + L._o[0] + ' ' + L._o[1] + ')');
      }
      H._lc = lc;
      for (var k = 0; k < H.apples.length; k++) {
        var ap = H.apples[k], cc = ap._main ? c1 : c2 * 0.9, col = A.mix(LEAF0, ap._main ? '#b8432c' : '#a9503a', cc);
        if (ap._col !== col) { ap._fill.setAttribute('fill', col); ap._col = col; ap.lastChild.setAttribute('stroke-opacity', f1(cc * 0.6)); }
        SB.tf(ap, 'rotate(' + f1(Math.sin(t * 0.9 + k * 1.7) * (ap._main ? 2.2 : 1.4)) + ' ' + ap._o[0] + ' ' + ap._o[1] + ')');
      }
    };
    return H;
  };
})();
