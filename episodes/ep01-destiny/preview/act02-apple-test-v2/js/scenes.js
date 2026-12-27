/* 苹果与月亮｜落果试镜 v2（EP01 第一幕 12 末帧 → 第二幕 01–02）
   13 层原画（images/apple-tree/v2）放在同一个镜头变换里；小图是 build/layers.py 按边界裁出来的，像素没改。
   每一帧只由时间 t 算出来：暂停、拖动、重播、直接跳到任意一秒，都和从头播到那里一样。
   坐标都是原图像素（1672×941，左上角为原点）。 */
(function () {
  'use strict';
  var SB = window.SB, el = SB.el, ss = SB.ss, lerp = SB.lerp, clamp = SB.clamp, tf = SB.tf, PI = Math.PI;
  var A = window.APPLE, W = A.w, H = A.h, K = 1920 / W, LY = A.layers, G = {};
  function r2(x) { return Math.round(x * 100) / 100; }
  function bell(x) { return Math.exp(-x * x); }
  function img(name, parent) { var l = LY[name]; return el('image', { href: l.src, x: l.x, y: l.y, width: l.w, height: l.h }, parent); }
  function rot(a, p) { return 'rotate(' + r2(a) + ' ' + r2(p[0]) + ' ' + r2(p[1]) + ')'; }
  function rotPt(p, a, c) { var r = a * PI / 180, x = p[0] - c[0], y = p[1] - c[1]; return [c[0] + x * Math.cos(r) - y * Math.sin(r), c[1] + x * Math.sin(r) + y * Math.cos(r)]; }

  /* ---------- 时间点（animation/act02-apple-v2.md） ---------- */
  var T_DROP = 2.4, TWIG = LY.twig.pivot, MOON = LY.moon.pivot;
  var LEAF = {
    'leaf-01': { pivot: LY['leaf-01'].pivot, c: [494, 328], axis: 156.5, sway: 2.9, sgn: 1, delay: 0.62, t0: 2.68, t1: 5.55 },   // 左长叶
    'leaf-02': { pivot: LY['leaf-02'].pivot, c: [670, 283], axis: -17.7, sway: 3.7, sgn: -1, delay: 0.5, t0: 3.20, t1: 6.35 }     // 右短叶
  };

  /* ---------- 风：从右往左。返回 -1…1 左右的量，负的是往左倒 ----------
     delay 是这一处比最右边晚多少秒响应；ph 让各处不同步。落果那一秒前后环境动作收小。 */
  function wind(t, delay, ph) {
    var u = t - delay; if (u <= 0) return 0;
    var lean = 0.5 + 0.34 * Math.sin(2 * PI * u / 3.9 - 0.5) + 0.42 * bell((u - 4.35) / 0.55);     // 4.4 秒前后第二阵风，正好托起右叶
    var osc = 0.42 * Math.sin(2 * PI * u / 1.85 + ph) + 0.14 * Math.sin(2 * PI * u / 0.77 + ph * 2.3);
    var quiet = 1 - 0.6 * ss(2.2, 2.5, t) * (1 - ss(3.4, 4.1, t));
    return -ss(0, 0.7, u) * (lean + osc) * quiet;
  }
  /* 承重枝角度：挂果时随风极轻地动，2.4 秒回到 0；脱果后先上弹再轻轻回落，停在 −1.6° */
  function twigAngle(t) {
    if (t <= T_DROP) return 0.45 * wind(t, 0.55, 1.1) * (1 - ss(1.9, T_DROP, t));
    return SB.key([[2.40, 0], [2.56, -3.2], [2.81, -1.1], [3.08, -1.9], [3.35, -1.6]], t);
  }
  /* 叶子挂在枝上时绕叶柄的摆动（度） */
  function leafSway(q, t) { return q.sgn * q.sway * wind(t, q.delay, q.sgn > 0 ? 0.3 : 2.1) * -0.9; }

  /* ---------- 搭场景 ---------- */
  SB.build = function (svg, TL, df) {
    df = df || el('defs', {}, svg);
    var n = 0, total = 0, i, j;
    svg.style.opacity = 0;                                   // 全部图层到齐再显示，免得先看到空枝
    function watch(im) { total++; im.addEventListener('load', function () { if (++n === total) svg.style.opacity = 1; }); return im; }
    G.cam = el('g', {}, svg);
    G.px = el('g', { transform: 'scale(' + K + ')' }, G.cam);
    watch(el('image', { href: 'img/base.png', width: W, height: H, preserveAspectRatio: 'none' }, G.px));
    watch(img('moon', G.px));
    G.stars = A.stars.map(function (s, k) { var e = el('image', { href: s.src, x: s.x, y: s.y, width: s.w, height: s.h }, G.px); e._ph = k * 2.4 + 0.7; e._per = 3.1 + (k * 1.37) % 2.6; return e; });

    // 河面倒影：按 6 像素一条横带切开，各自左右微移、轻微明暗
    var R = LY.reflections; G.refl = [];
    for (i = 0; i * 6 < R.h; i++) {
      var cp = el('clipPath', { id: 'cpR' + i }, df); el('rect', { x: R.x - 4, y: R.y + i * 6, width: R.w + 8, height: 6.6 }, cp);
      var g = el('g', { 'clip-path': 'url(#cpR' + i + ')' }, G.px), im = img('reflections', g); im._ph = i * 1.9; G.refl.push(im);
    }
    // 三组树冠
    G.crown = [['crown-right', 0.26, 0.4, 3.2], ['crown-pair', 0.4, 1.7, 2.9], ['crown-center', 0.5, 2.9, 3.1]].map(function (c) {
      var e = watch(img(c[0], G.px)); e._pv = LY[c[0]].pivot; e._d = c[1]; e._ph = c[2]; e._amp = c[3]; return e;
    });
    // 承重枝 + 挂在上面的叶子和苹果。叶子、苹果各有两层：外层是脱枝后的飞行，内层是在枝上的姿态
    G.twigG = el('g', {}, G.px); watch(img('twig', G.twigG));
    G.leaf = {};
    ['leaf-01', 'leaf-02'].forEach(function (nm) {
      var q = LEAF[nm], o = { q: q };
      o.hang = el('g', {}, G.twigG); o.hangIm = watch(img(nm, o.hang));                 // 挂着的时候：在枝的组里
      o.fly = el('g', {}, G.px); o.pose = el('g', {}, o.fly); o.flyIm = img(nm, o.pose);   // 脱枝以后：在镜头组里
      // 脱枝那一刻的世界姿态（枝的角度 + 叶柄摆角），只算一次；之后从这个姿态接着飞
      var th = twigAngle(q.t0), sw = leafSway(q, q.t0);
      o.c0 = rotPt(rotPt(q.c, sw, q.pivot), th, TWIG); o.ax0 = q.axis + sw + th;
      tf(o.pose, rot(th, TWIG) + ' ' + rot(sw, q.pivot));
      G.leaf[nm] = o;
    });
    G.appleHang = el('g', {}, G.twigG); G.apple = watch(img('apple', G.appleHang));
    G.appleFall = img('apple', G.px);

    // 两侧芒草：切成小格，格子的位置不动，里面的图按高度往一边错开 —— 根部不动、草尖最远，不会露底边
    G.grass = [];
    [['grass-left', 0.82, 8, 2.2, null], ['grass-right', 0.0, 9.5, 0.2, 235]].forEach(function (c, gi) {
      var l = LY[c[0]], rows = Math.ceil(l.h / 10), edge = c[4], x0 = l.x, x1 = l.x + l.w;
      var cols = edge ? [[x0, x1 - edge]] : [[x0, x1]];
      if (edge) for (j = 0; j < 12; j++) cols.push([x1 - edge + j * edge / 12, x1 - edge + (j + 1) * edge / 12]);
      for (i = 0; i < rows; i++) for (j = 0; j < cols.length; j++) {
        var y0 = l.y + i * 10, hgt = clamp((l.y + l.h - (y0 + 5)) / l.h, 0, 1);
        var xm = (cols[j][0] + cols[j][1]) / 2, ew = edge ? clamp((x1 - xm) / edge, 0, 1) : 1;   // 贴右边缘逐渐收到 0
        var wgt = Math.pow(hgt, 1.5) * ew * ew * (3 - 2 * ew);
        var id = 'cpG' + gi + '_' + i + '_' + j, cp2 = el('clipPath', { id: id }, df);
        el('rect', { x: r2(cols[j][0]), y: y0, width: r2(cols[j][1] - cols[j][0] + 1), height: 11 }, cp2);   // 多盖 1 像素，格子之间不留细缝
        var gg = el('g', { 'clip-path': 'url(#' + id + ')' }, G.px), im2 = img(c[0], gg); if (!i && !j) watch(im2);
        im2._w = wgt * c[2]; im2._d = c[1] + (1 - hgt) * 0.12; im2._ph = c[3]; G.grass.push(im2);
      }
    });
  };

  /* 落叶：v 从 0 到 1。o 里是这片叶子的飞行设定 */
  function fly(o, t) {
    var q = o.q, f = o.f, v = clamp((t - q.t0) / (q.t1 - q.t0), 0, 1);
    var dx = f.dx(v, t), dy = f.dy(v, t);
    var spin = f.spin * (0.35 * v + 0.65 * ss(0, 1, v));                      // 平面内慢慢转
    var phi = 2 * PI * f.turns * (0.25 * v + 0.75 * v * v) + f.ph, cs = Math.cos(phi);   // 绕叶片长轴翻面，越落翻得越快
    var s = (cs < 0 ? -1 : 1) * Math.max(0.2, Math.abs(cs));                 // 最窄时留 20% 宽
    var c = o.c0, ax = o.ax0 + spin;
    tf(o.fly, 'translate(' + r2(dx) + ',' + r2(dy) + ') rotate(' + r2(ax) + ' ' + r2(c[0]) + ' ' + r2(c[1]) + ') translate(' + r2(c[0]) + ',' + r2(c[1]) + ') scale(1,' + r2(s) + ') translate(' + r2(-c[0]) + ',' + r2(-c[1]) + ') rotate(' + r2(-o.ax0) + ' ' + r2(c[0]) + ' ' + r2(c[1]) + ')');
    var dark = cs < 0 ? 'brightness(0.9)' : '';                              // 背光面暗 10%
    if (o._dark !== dark) { o.flyIm.style.filter = dark; o._dark = dark; }
    return v;
  }

  SB.render = function (t) {
    var i, e;
    // 星光：六颗各有各的周期，慢慢明暗
    for (i = 0; i < G.stars.length; i++) { e = G.stars[i]; SB.show(e, 0.62 + 0.38 * (0.5 + 0.5 * Math.sin(2 * PI * t / e._per + e._ph))); }
    // 倒影：横带错开相位左右移 ±2.2 像素，亮度变化不超过 8%
    for (i = 0; i < G.refl.length; i++) {
      e = G.refl[i]; tf(e, 'translate(' + r2(2.2 * Math.sin(t * 1.25 + e._ph)) + ',0)');
      SB.show(e.parentNode, 0.96 + 0.04 * Math.sin(t * 1.9 + e._ph * 1.6));
    }
    // 树冠：绕各自叶柄摆，叶尖约 5–6 像素
    for (i = 0; i < G.crown.length; i++) { e = G.crown[i]; tf(e, rot(e._amp * wind(t, e._d, e._ph) * -0.95, e._pv)); }
    // 芒草：按高度错开，草尖约 8–9.5 像素
    for (i = 0; i < G.grass.length; i++) { e = G.grass[i]; tf(e, 'translate(' + r2(e._w * wind(t, e._d, e._ph)) + ',0)'); }

    // 承重枝
    var th = twigAngle(t); tf(G.twigG, rot(th, TWIG));
    // 苹果：挂着时轻摆约 2°，脱枝前回正；2.4 秒起下移 680·u²，绕果心转 8°
    if (t <= T_DROP) {
      var env = ss(0.1, 0.6, t) * (1 - ss(1.75, T_DROP, t));
      tf(G.appleHang, rot(2 * env * Math.sin(2 * PI * (t - 0.1) / 1.5), LY.apple.pivot)); SB.show(G.appleHang, 1); SB.show(G.appleFall, 0);
    } else {
      var u = clamp((t - T_DROP) / 0.8, 0, 1);
      tf(G.appleFall, 'translate(0,' + r2(680 * u * u) + ') rotate(' + r2(8 * u) + ' 605 399)'); SB.show(G.appleFall, u >= 1 ? 0 : 1); SB.show(G.appleHang, 0);
    }
    // 两片叶
    ['leaf-01', 'leaf-02'].forEach(function (nm) {
      var o = G.leaf[nm], q = o.q;
      if (t <= q.t0) { tf(o.hang, rot(leafSway(q, t), q.pivot)); SB.show(o.hang, 1); SB.show(o.fly, 0); }
      else { var v = fly(o, t); SB.show(o.hang, 0); SB.show(o.fly, v >= 1 ? 0 : 1); }
    });

    // 镜头：6.7–8.65 秒缓推到 1.15 倍，月心从 (74.3%, 31.8%) 移到 (71.5%, 35%)，整组一起变换
    var p = ss(6.7, 8.65, t), k = lerp(1, 1.15, p), mx = MOON[0] * K, my = MOON[1] * K;
    var tx = lerp(mx, 0.715 * 1920, p) - k * mx, ty = lerp(my, 0.35 * 1080, p) - k * my;
    tf(G.cam, 'translate(' + r2(tx) + ',' + r2(ty) + ') scale(' + Math.round(k * 10000) / 10000 + ')');
  };

  /* 两片叶子各自怎么飞 */
  var F1 = {   // 左长叶：一道大弧，先往左下滑出去，再兜回来一点
    dx: function (v) { return -235 * Math.sin(PI * Math.pow(v, 0.85) * 0.92) + 40 * v * v; },
    dy: function (v) { return 745 * (0.16 * v + 0.84 * Math.pow(v, 1.75)); },
    spin: -64, turns: 1.35, ph: 0.15
  };
  var F2 = {   // 右短叶：下落途中（4.5 秒前后）被风托起约 0.2 秒，再接着落
    dx: function (v, t) { return 58 * Math.sin(2 * PI * 0.95 * v + 0.4) * ss(0, 0.2, v) - 150 * ss(0.32, 0.75, v) + 30 * v; },
    dy: function (v, t) { return 790 * (0.24 * v + 0.76 * Math.pow(v, 1.9)) - 62 * bell((t - 4.52) / 0.2); },
    spin: 52, turns: 1.9, ph: 0.6
  };
  var _build = SB.build;
  SB.build = function (svg, TL) { _build(svg, TL); G.leaf['leaf-01'].f = F1; G.leaf['leaf-02'].f = F2; };
})();
