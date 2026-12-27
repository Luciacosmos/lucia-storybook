/* 第二幕 03–05「从大地到星空」· 手稿连续试片
   底图是手稿原画（原样，一张图），和左页的 SVG 放在同一个镜头变换里；字幕在播放器里，不跟镜头走。
   每一帧只由时间 t 算出来：暂停、拖动、重播、直接跳到任意一秒，都和从头播到那里一样。
   坐标都是原图像素（1672×941，左上角为原点）。手机横屏画宽约 700 时，1 个屏幕像素 ≈ 2.39 原图像素。
   动作的时刻跟着旁白走：A、B、Cn 是三句旁白开始的时刻（js/timeline.js），后面的数字是录音里的秒数。 */
(function () {
  'use strict';
  var SB = window.SB, el = SB.el, ss = SB.ss, lerp = SB.lerp, clamp = SB.clamp, tf = SB.tf, show = SB.show, PI = Math.PI;
  var W = 1672, H = 941, K = 1920 / W, G = {};
  function r2(x) { return Math.round(x * 100) / 100; }

  /* ---------- 示意图的几何（animation/act02-shot03-05.md） ---------- */
  var C = [446, 413], RE = 148, R0 = 240, P0 = [446, 173];
  var F = [0.55, 0.84, 1];                       // 三次抛射的初速 = 该高度圆轨道速度的 f 倍
  /* 角度 θ 从正上方顺时针量 */
  function polar(r, th) { return [C[0] + r * Math.sin(th), C[1] - r * Math.cos(th)]; }
  function orbitR(f, th) { return R0 * f * f / (1 - (1 - f * f) * Math.cos(th)); }
  /* 一次抛射的轨迹：按公式采样；f<1 的在 r 第一次降到地面（148）时停，f=1 的走满一圈 */
  function traj(f) {
    var end = f >= 1 ? 2 * PI : Math.acos((1 - R0 * f * f / RE) / (1 - f * f)), n = f >= 1 ? 240 : 120, pts = [], len = [0], d = '';
    for (var i = 0; i <= n; i++) {
      var th = end * i / n, p = polar(f >= 1 ? R0 : orbitR(f, th), th);
      pts.push(p); if (i) len.push(len[i - 1] + Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]));
      d += (i ? 'L' : 'M') + r2(p[0]) + ',' + r2(p[1]);
    }
    if (f >= 1) d += 'Z';
    return { d: d, pts: pts, len: len, end: end, land: pts[n] };
  }
  /* 画到 p（按线长）时笔尖在哪 */
  function tip(tr, p) {
    var L = tr.len, n = L.length - 1, s = clamp(p) * L[n], lo = 0, hi = n;
    while (hi - lo > 1) { var m = (lo + hi) >> 1; if (L[m] <= s) lo = m; else hi = m; }
    var u = L[hi] > L[lo] ? (s - L[lo]) / (L[hi] - L[lo]) : 0;
    return [lerp(tr.pts[lo][0], tr.pts[hi][0], u), lerp(tr.pts[lo][1], tr.pts[hi][1], u)];
  }
  var TR = F.map(traj);

  var INK = '#232c4e', BLUE = '#4d688f', RED = '#a23f26', GOLD = '#b0700f';
  var MOON_TH = 52 * PI / 180, MOON_R = 318, MOON = polar(MOON_R, MOON_TH);

  /* 实线箭头：从 a 画到 b，箭头跟着线头走 */
  function arrow(g, a, b) {
    var o = { a: a, b: b, g: el('g', {}, g) };
    o.ln = el('line', { x1: a[0], y1: a[1], stroke: RED, 'stroke-width': 5, 'stroke-linecap': 'round' }, o.g);
    o.hd = el('path', { d: 'M0,0 L-17,-9.5 L-12.5,0 L-17,9.5 Z', fill: RED, stroke: RED, 'stroke-width': 1.5, 'stroke-linejoin': 'round' }, o.g);
    o.ang = Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / PI;
    return o;
  }
  function drawArrow(o, p) {
    show(o.g, p <= 0 ? 0 : ss(0, 0.2, p));
    if (p <= 0) return;
    var e = 0.3 + 0.7 * ss(0, 1, p), x = lerp(o.a[0], o.b[0], e), y = lerp(o.a[1], o.b[1], e);
    var bx = x - 10 * Math.cos(o.ang * PI / 180), by = y - 10 * Math.sin(o.ang * PI / 180);
    o.ln.setAttribute('x2', r2(bx)); o.ln.setAttribute('y2', r2(by));
    tf(o.hd, 'translate(' + r2(x) + ',' + r2(y) + ') rotate(' + r2(o.ang) + ')');
  }

  SB.build = function (svg, TL) {
    var df = el('defs', {}, svg), i;
    G.A = TL.shots[0].n0; G.B = TL.shots[1].n0; G.Cn = TL.shots[2].n0; G.dur = TL.dur;
    svg.style.opacity = 0;                                        // 原画到了再显示
    setTimeout(function () { svg.style.opacity = 1; }, 6000);
    el('rect', { width: 1920, height: 1080, fill: '#101a2e' }, svg);
    G.cam = el('g', {}, svg);
    G.px = el('g', { transform: 'scale(' + K + ')' }, G.cam);
    var im = el('image', { href: 'img/manuscript.jpg', width: W, height: H, preserveAspectRatio: 'none' }, G.px);
    im.addEventListener('load', function () { svg.style.opacity = 1; });

    /* 左页的墨线：正片叠底，纸纹透得出来 */
    G.ink = el('g', { style: 'mix-blend-mode:multiply' }, G.px);

    // —— 地球：轮廓、简略海陆、几笔排线、地心
    G.earth = el('g', {}, G.ink);
    el('clipPath', { id: 'cpE' }, df).appendChild(el('circle', { cx: C[0], cy: C[1], r: RE - 1 }));
    G.sea = el('circle', { cx: C[0], cy: C[1], r: RE, fill: '#7f9bbd', 'fill-opacity': 0.13 }, G.earth);
    G.rim = SB.ink(G.earth, SB.wob(SB.circlePts(C[0], C[1], RE, 56, -PI / 2), 0.55, 11, true), { c: INK, w: 3.8 });
    var LAND = [
      [[-0.62, -0.62], [-0.35, -0.78], [-0.12, -0.70], [-0.20, -0.48], [-0.36, -0.36], [-0.42, -0.18], [-0.52, -0.12], [-0.60, -0.30], [-0.74, -0.42]],
      [[-0.40, -0.02], [-0.22, 0.02], [-0.10, 0.18], [-0.16, 0.42], [-0.28, 0.70], [-0.36, 0.62], [-0.38, 0.34], [-0.48, 0.14]],
      [[0.18, -0.66], [0.42, -0.72], [0.50, -0.50], [0.36, -0.40], [0.52, -0.30], [0.70, -0.10], [0.62, 0.10], [0.50, 0.16], [0.46, 0.44], [0.36, 0.62], [0.28, 0.44], [0.24, 0.16], [0.08, 0.06], [0.04, -0.16], [0.14, -0.30], [0.20, -0.46]]
    ];
    G.land = LAND.map(function (pp, k) {
      var q = pp.map(function (p) { return [C[0] + p[0] * RE * 0.95, C[1] + p[1] * RE * 0.95]; });
      return SB.ink(G.earth, SB.wob(q, 1.1, 31 + k, true), { c: BLUE, w: 2.2, o: 0.85 });
    });
    G.hatch = el('g', { 'clip-path': 'url(#cpE)' }, G.earth); G.hat = [];
    for (i = 0; i < 13; i++) {
      var ph = (8 + i * 6.2) * PI / 180, hx = C[0] + RE * Math.cos(ph), hy = C[1] + RE * Math.sin(ph), hl = 17 + 13 * Math.sin((i + 0.5) / 13 * PI);
      G.hat.push(SB.ink(G.hatch, 'M' + r2(hx) + ',' + r2(hy) + 'L' + r2(hx - hl * 0.72) + ',' + r2(hy - hl * 0.69), { c: BLUE, w: 1.7, o: 0.6 }));
    }
    G.core = el('circle', { cx: C[0], cy: C[1], r: 5, fill: INK }, G.earth);

    // —— 画面 03：苹果 + 下落的短虚线；月牙 + 一小段金色轨迹；两支指向地心的箭头
    G.s3 = el('g', {}, G.ink);
    G.fall = el('line', { x1: P0[0], y1: P0[1] + 27, x2: P0[0], y2: P0[1] + 27, stroke: INK, 'stroke-width': 2.6, 'stroke-dasharray': '8 7', 'stroke-linecap': 'round' }, G.s3);
    G.apple = el('g', {}, G.s3);
    var ag = el('g', { transform: 'translate(' + P0[0] + ',' + P0[1] + ')' }, G.apple);
    el('path', { d: 'M0,-15 C-9,-23 -25,-17 -24,0 C-23,15 -11,24 0,20 C11,24 23,15 24,0 C25,-17 9,-23 0,-15 Z', fill: '#b53a24', 'fill-opacity': 0.9, stroke: '#6e2415', 'stroke-width': 2.2, 'stroke-linejoin': 'round' }, ag);
    el('path', { d: 'M0,-15 C1,-22 3,-27 7,-31', fill: 'none', stroke: '#4a3320', 'stroke-width': 2.6, 'stroke-linecap': 'round' }, ag);
    el('path', { d: 'M5,-27 C12,-36 23,-36 27,-31 C21,-25 12,-24 5,-27 Z', fill: '#6f8a4a', 'fill-opacity': 0.9, stroke: '#3f5230', 'stroke-width': 1.6, 'stroke-linejoin': 'round' }, ag);
    el('path', { d: 'M-14,-6 C-16,0 -14,7 -10,11', fill: 'none', stroke: '#e9b9a0', 'stroke-width': 2.4, 'stroke-linecap': 'round', 'stroke-opacity': 0.7 }, ag);

    // 月亮走的那一小段路：以地心为圆心的弧（半径 318），月牙前后各一段，顺时针方向，末端一个小折角表示它在往前走
    function arcD(a0, a1) { var d = '', n = 24; for (var j = 0; j <= n; j++) { var p = polar(MOON_R, lerp(a0, a1, j / n) * PI / 180); d += (j ? 'L' : 'M') + r2(p[0]) + ',' + r2(p[1]); } return d; }
    G.arc1 = SB.ink(G.s3, arcD(29, 45), { c: GOLD, w: 3.6 });
    G.arc2 = SB.ink(G.s3, arcD(59, 73), { c: GOLD, w: 3.6 });
    var ae = polar(MOON_R, 73 * PI / 180), adeg = 73;      // 弧末端的切线方向 = 顺时针
    G.arcHd = el('path', { d: 'M-13,-8 L0,0 L-13,8', fill: 'none', stroke: GOLD, 'stroke-width': 3.6, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', transform: 'translate(' + r2(ae[0]) + ',' + r2(ae[1]) + ') rotate(' + adeg + ')' }, G.s3);
    G.moon = el('g', {}, G.s3);
    var mg = el('g', { transform: 'translate(' + r2(MOON[0]) + ',' + r2(MOON[1]) + ') scale(1.12)' }, G.moon);
    el('path', { d: 'M12,-20.8 A24,24 0 1 1 -20.8,12 A26,26 0 0 0 12,-20.8 Z', fill: '#e3b84f', 'fill-opacity': 0.85, stroke: '#6b4a12', 'stroke-width': 2.2, 'stroke-linejoin': 'round' }, mg);

    var md = [Math.sin(MOON_TH), -Math.cos(MOON_TH)];       // 地心 → 月亮 的方向
    G.arA = arrow(G.s3, [P0[0], P0[1] + 32], [P0[0], C[1] - RE - 5]);
    G.arM = arrow(G.s3, [C[0] + md[0] * (MOON_R - 36), C[1] + md[1] * (MOON_R - 36)], [C[0] + md[0] * (MOON_R - 96), C[1] + md[1] * (MOON_R - 96)]);

    // —— 画面 04：同一个起点的三次平抛
    G.s4 = el('g', {}, G.ink);
    G.tr = TR.map(function (tr, k) {
      var e = SB.ink(G.s4, tr.d, { c: k === 2 ? GOLD : INK, w: k === 2 ? 4.6 : 3.4 });
      e.setAttribute('stroke-linejoin', 'round'); return e;
    });
    G.landDot = [0, 1].map(function (k) { return el('circle', { cx: r2(TR[k].land[0]), cy: r2(TR[k].land[1]), r: 4.6, fill: INK }, G.s4); });
    G.start = el('circle', { cx: P0[0], cy: P0[1], r: 4, fill: 'none', stroke: INK, 'stroke-width': 2 }, G.s4);   // 共同起点的小圈
    G.ball = el('circle', { r: 7.5, fill: INK }, G.s4);

    // —— 画面 05：沿整圈轨道走一遍的笔光（不叠底，暖色，不发白）
    G.s5 = el('g', {}, G.px);
    var fl = el('filter', { id: 'fGlow', x: '-20%', y: '-20%', width: '140%', height: '140%' }, df); el('feGaussianBlur', { stdDeviation: 5 }, fl);
    G.warm = el('path', { d: TR[2].d, fill: 'none', stroke: '#e9a53a', 'stroke-width': 4.6, 'stroke-opacity': 0.55 }, G.s5);
    G.glowW = el('path', { d: TR[2].d, fill: 'none', stroke: '#ffc963', 'stroke-width': 20, 'stroke-linecap': 'round', pathLength: 1, filter: 'url(#fGlow)', 'stroke-opacity': 0.75 }, G.s5);
    G.glowC = el('path', { d: TR[2].d, fill: 'none', stroke: '#ffe6ae', 'stroke-width': 5, 'stroke-linecap': 'round', pathLength: 1 }, G.s5);
  };

  /* 镜头：取景框 [左, 上, 宽]（原图像素，16:9）。从月牙局部沿一条二次曲线拉到全书：
     开头先往上、往右多让出一点，所以苹果从左边入画时，上方花饰和插画的边已经在画面里。 */
  var V0 = [1210, 132, 384], V1 = [1150, 0, 540], V2 = [0, 0, W];
  function view(t) {
    var u = ss(0, 1, clamp((t - 0.7) / 3.3)), e = 1 - Math.pow(1 - u, 1.6), a = (1 - e) * (1 - e), b = 2 * e * (1 - e), c = e * e;
    var w = Math.min(W, a * V0[2] + b * V1[2] + c * V2[2]), l = a * V0[0] + b * V1[0] + c * V2[0], tp = a * V0[1] + b * V1[1] + c * V2[1];
    l = clamp(l, 0, W - w); tp = clamp(tp, 0, Math.max(0, H - w * 9 / 16));
    return [l, tp, w];
  }
  SB._view = view;

  SB.render = function (t) {
    var A = G.A, B = G.B, Cn = G.Cn, i;
    var v = view(t), s = W / v[2];
    tf(G.cam, 'translate(' + r2(-v[0] * K * s) + ',' + r2(-v[1] * K * s) + ') scale(' + Math.round(s * 10000) / 10000 + ')');

    // 地球：全书入画后起笔（「牛顿发现」），「地上物体」之前画好
    var e0 = A + 1.25;
    SB.drawTo(G.rim, ss(e0, e0 + 1.0, t));
    show(G.sea, 0.999 * ss(e0 + 0.7, e0 + 1.5, t));
    for (i = 0; i < G.land.length; i++) SB.drawTo(G.land[i], ss(e0 + 0.75 + i * 0.22, e0 + 1.35 + i * 0.22, t));
    for (i = 0; i < G.hat.length; i++) SB.drawTo(G.hat[i], ss(e0 + 1.2 + i * 0.035, e0 + 1.45 + i * 0.035, t));
    show(G.core, ss(e0 + 1.45, e0 + 1.7, t));

    // 画面 03 的图：B 之前半秒起淡去
    var out3 = 1 - ss(B - 0.75, B - 0.05, t);
    show(G.s3, out3);
    if (out3 > 0) {
      var ap = ss(A + 2.7, A + 3.1, t);                                   // 「地上物体」
      show(G.apple, ap);
      tf(G.apple, 'translate(0,' + r2((1 - ap) * -10) + ')');
      var fp = ss(A + 3.25, A + 4.3, t), y1 = P0[1] + 27, y2 = C[1] - RE - 3;
      G.fall.setAttribute('y2', r2(lerp(y1, y2, fp)));
      show(G.fall, fp <= 0 ? 0 : lerp(1, 0.3, ss(A + 7.2, A + 7.8, t)));     // 箭头出来时虚线退到后面
      var mp = ss(A + 4.5, A + 4.95, t);                                  // 「天上星辰」
      show(G.moon, mp);
      SB.drawTo(G.arc1, ss(A + 4.9, A + 5.4, t)); SB.drawTo(G.arc2, ss(A + 5.4, A + 5.85, t));
      show(G.arcHd, ss(A + 5.8, A + 6.0, t));
      drawArrow(G.arA, clamp((t - (A + 7.3)) / 0.75));                    // 「同样的物理规律」：先苹果，再月亮
      drawArrow(G.arM, clamp((t - (A + 8.35)) / 0.75));
    }

    // 画面 04：三次抛射，各自从同一个起点重新起笔
    var T1 = [B + 0.9, B + 2.55, B + 4.65], D1 = [0.95, 1.45, 3.55];        // 每次起笔的时刻、画多久
    var in4 = ss(B + 0.05, B + 0.5, t);
    show(G.s4, in4);
    if (in4 > 0) {
      var cur = -1; for (i = 0; i < 3; i++) if (t >= T1[i]) cur = i;
      for (i = 0; i < 3; i++) {
        var u = clamp((t - T1[i]) / D1[i]), p = lerp(u, ss(0, 1, u), i === 2 ? 0.5 : 0.25);
        SB.drawTo(G.tr[i], p);
        if (i < 2) {
          var done = t - (T1[i] + D1[i]);
          show(G.tr[i], p <= 0 ? 0 : lerp(1, 0.64, ss(0.25, 0.8, done)));     // 旧线变淡，仍看得清
          show(G.landDot[i], p >= 1 ? lerp(1, 0.72, ss(0.25, 0.8, done)) : 0);
        }
      }
      show(G.start, 0.8);
      // 小球：每次都在起点重新出现（轻轻一顿），沿这一次的线走；落地后淡掉，下一次再从起点出现
      var bp, bo = 1, bs = 1;
      if (cur < 0) { bp = P0; bo = ss(B + 0.25, B + 0.6, t); }
      else {
        var uu = clamp((t - T1[cur]) / D1[cur]), pp = lerp(uu, ss(0, 1, uu), cur === 2 ? 0.5 : 0.25);
        bp = tip(TR[cur], pp);
        if (cur < 2) {
          var aft = t - (T1[cur] + D1[cur]);
          if (aft > 0) {
            var back = ss(0.3, 0.55, aft);                                  // 落地的球淡去，新的球在起点出现
            if (back > 0.5) { bp = P0; bo = ss(0.5, 1, back); bs = lerp(1.7, 1, ss(0.5, 1, back)); } else bo = 1 - ss(0, 0.5, back);
          }
        }
      }
      G.ball.setAttribute('cx', r2(bp[0])); G.ball.setAttribute('cy', r2(bp[1])); G.ball.setAttribute('r', r2(7.5 * bs));
      show(G.ball, bo);
    }

    // 画面 05：笔光沿整圈走一次，之后金线留着一点暖意
    var gu = clamp((t - (Cn + 0.35)) / 2.6), gp = lerp(gu, ss(0, 1, gu), 0.6), seg = 0.16;
    var on = gu > 0 && gu < 1;
    show(G.glowW, on ? 1 : 0); show(G.glowC, on ? 0.9 : 0);
    if (on) {
      var off = r2(seg - gp * (1 + seg));
      G.glowW.setAttribute('stroke-dasharray', seg + ' 3'); G.glowW.setAttribute('stroke-dashoffset', off);
      G.glowC.setAttribute('stroke-dasharray', seg + ' 3'); G.glowC.setAttribute('stroke-dashoffset', off);
    }
    show(G.warm, 0.999 * ss(Cn + 0.5, Cn + 2.9, t));
  };

  SB._geo = { C: C, RE: RE, R0: R0, P0: P0, TR: TR, MOON: MOON };
})();
