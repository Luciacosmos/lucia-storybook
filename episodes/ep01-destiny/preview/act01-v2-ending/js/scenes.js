/* 【对照版 act01-v2-ending】和 act01-v2 只差结尾（Lucia 2026-12-28：把以前做过的两段接上）：
   13 她抬头看到苹果之后，「回到过去几百年间」接铜版画（红苹果留着颜色，四周化成线刻的铜版画），再化成苹果树分层原画；
   14 旁白说完后苹果落下（落果试镜 v3 的模块 js/apple-fall.js），枝回弹、叶飘落、推向月亮。为此结尾多 3.65 秒无声，全长 135.5 秒。
   第一幕 · 命运真的可以被计算吗？（EP01）第二版 · 红披肩女子绘本版
   照 storyboard-act01-v2.md 的 14 个画面。配音、字幕、时间表和原版完全一样（js/timeline.js 是原版那一份）。
   原画整张原样使用，只动镜头和叠化。程序加上去的：
   ① 02 提灯、窗光、河面倒影很轻的明暗；03 桥上流苏、发尾、水光（照桥景测试版）；
   ② 04→05 岔路那条弯路上一道微光，叠化后接到开场原画的金色星轨上；
   ③ 06–09 她膝上那本书的空白页上，用靛蓝墨线画的星图、行进外圈、日期格，三幅悬着的小画（从原画里裁的），右页一小片枝影；
   ④ 10 纸上那团枝影极轻的晃动；11 画笔页（画稿在 js/paper-data.js）；14 苹果树分层原画和风（js/apple-scene.js，原版做好的）。
   每一帧只由时间 t 算出来：暂停、拖动、重播、跳到任意一秒，都和从头播到那里一样。
   原画坐标 1672×941；画笔页坐标 1920×1080。镜头关键帧 [时刻, 中心x, 中心y, 倍数]，贴边时自动收回来。 */
(function () {
  'use strict';
  var SB = window.SB, A = SB.art, el = SB.el, ss = SB.ss, lerp = SB.lerp, clamp = SB.clamp, tf = SB.tf, f1 = SB.f1, show = SB.show, PI = Math.PI;
  var TL = window.TIMELINE, PD = window.PAPER, W = 1672, H = 941, K = 1920 / W, G = {};
  function S(k) { return TL.shots[k - 1]; }                        // 第 k 句旁白：n0 n1 录音起止，c0 c1 原版的画面起止
  function C(k, j) { return S(k).cues[j].t0; }                     // 第 k 句的第 j 条字幕什么时候出（j 从 0 数）
  function pin(t, px, py, sx, sy, s) { return [t, px - (sx - 960) / (s * K), py - (sy - 540) / (s * K), s]; }   // 让原画上的 (px,py) 落在屏幕 (sx,sy)
  function scr(c, px, py) { return [960 + (px - c[1]) * c[3] * K, 540 + (py - c[2]) * c[3] * K]; }
  function full(t) { return [t, 836, 470.5, 1.0]; }
  function key2(ks, t) {
    if (t <= ks[0][0]) return [ks[0][1], ks[0][2]];
    for (var i = 1; i < ks.length; i++) if (t <= ks[i][0]) { var u = ss(ks[i - 1][0], ks[i][0], t); return [ks[i - 1][1] + (ks[i][1] - ks[i - 1][1]) * u, ks[i - 1][2] + (ks[i][2] - ks[i - 1][2]) * u]; }
    return [ks[ks.length - 1][1], ks[ks.length - 1][2]];
  }
  function r2(x) { return Math.round(x * 100) / 100; }
  var INK = '#1E2A45', SEPIA = '#5b4636', RED = '#a8452f';

  /* ---------- 换画时刻 ---------- */
  var T02 = 8.6, T03 = C(2, 2) - 0.3, T04 = C(2, 3) + 0.4, T05 = S(3).n0 - 0.4, T06 = S(4).n0 - 0.4,
    T10 = S(8).n0 - 0.3, T11 = S(9).n0 - 0.6, T12 = S(10).n0 - 0.4, T13B = C(11, 1) - 0.2, T14 = S(12).n0 + 0.1, TF0 = 126.6;   // TF0：落果模块的 0 秒（它在 2.4 秒脱枝 → 129.0 秒）

  /* 04 岔路的弯路（原画 05.png 上量的）和开场原画的金色星轨（原版量的，换成原画像素） */
  var ROAD = [[500, 746], [560, 703], [620, 671], [680, 644], [740, 615], [800, 590], [860, 565], [920, 541], [980, 519], [1040, 498], [1100, 477], [1160, 457], [1220, 437], [1280, 415], [1328, 388], [1350, 356], [1345, 332], [1318, 317]];
  var ARC = [[545, 405.5], [640, 392], [735, 377], [830, 360], [925, 341], [1020, 319.5], [1115, 295], [1210, 267], [1305, 236], [1372, 212]];
  var C04E = [T05 + 0.9, 975, 538, 1.25], Q45 = scr(C04E, 980, 519);          // 岔路镜头的终点；弯路中段落在屏幕哪里
  var C05S = pin(T05 - 0.9, 1148, 277, Q45[0], Q45[1], 1.575);               // 开场原画的起点：星轨中段落在同一处，长短也对上
  /* 13→14 红苹果对位：04.png 的苹果 (1245.8, 248.4)、宽 159；苹果树分层原画的苹果 (611.7, 399.4)、宽 133 */
  var C13E = [T13B - 0.7, 1106.5, 330, 1.5], Q13 = scr(C13E, 1245.8, 248.4);
  /* 铜版画（1920×1080 的线刻画，主苹果在 (1330,436)、直径 92）：镜头是 [时刻, 苹果落在屏幕 x, y, 倍数] */
  var EA = [1330, 436], E0 = 1.5 * K * 159 / 92, QE = [905, 440], E1 = 1.3 * K * 133 / 92;
  var ECAM = [[T13B - 0.9, Q13[0], Q13[1], E0], [T13B + 0.9, Q13[0], Q13[1], E0], [T14 - 0.6, QE[0], QE[1], E1], [T14 + 1, QE[0], QE[1], E1]];
  var C14S = pin(T14 - 0.9, 611.7, 399.4, QE[0], QE[1], 1.3);
  var SHOTS = [
    { img: 'op', t0: 0, fade: 0, kind: 'open', cam: [[0, 836, 470.5, 1.0], [8.4, 852, 478, 1.06], [9.6, 856, 480, 1.07]] },             // 01 星空下的书
    { img: 'n01', t0: T02, fade: 1.6, kind: 'road', cam: [                                                                           // 02 河边的夜路
      [T02 - 0.8, 577, 520, 1.45], [C(2, 1) - 0.4, 592, 518, 1.45], [C(2, 1) + 1.7, 1090, 440, 1.45], [T03 + 0.6, 1096, 440, 1.45]] },
    { src: 'img/bridge.png', t0: T03, fade: 1.1, kind: 'bridge', cam: [[T03 - 0.6, 825, 410, 1.0], [T04 + 0.6, 825, 392, 1.10]] },   // 03 桥上
    { img: 'n05', t0: T04, fade: 1.2, kind: 'fork', cam: [                                                                           // 04 岔路口
      [T04 - 0.6, 836, 470.5, 1.03], [T04 + 0.9, 842, 476, 1.04], [T05 - 0.5, 975, 538, 1.25], C04E] },
    { img: 'op', t0: T05, fade: 1.8, kind: 'sky', cam: [                                                                             // 05 未来的星空
      C05S, [T05 + 1.0, C05S[1], C05S[2], C05S[3]], [C(3, 1) + 0.6, 1000, 330, 1.5], [S(3).n1 - 2.3, 1105, 318, 1.5], [T06 - 0.6, 1115, 627, 1.5], [T06 + 0.9, 1115, 627, 1.5]] },
    { img: 'n02', t0: T06, fade: 1.6, kind: 'book', cam: [                                                                           // 06–09 膝上的书
      [T06 - 0.8, 643, 446, 1.3], [S(5).n0, 643, 446, 1.3], [S(5).n1, 652, 444, 1.32],
      [S(6).n0 + 1.0, 600, 314, 1.5], [S(6).n0 + 2.2, 600, 314, 1.5], [S(6).n1 - 0.4, 760, 520, 1.12], [S(7).n0 + 0.2, 760, 520, 1.12],
      [C(7, 1) + 1.2, 926, 520, 1.15], [C(7, 2) - 0.6, 926, 520, 1.15], [C(7, 2) + 2.2, 836, 520, 1.12], [T10 + 1, 836, 520, 1.12]] },
    { img: 'n03', t0: T10, fade: 1.5, kind: 'page', cam: [                                                                           // 10 掀起的一页
      [T10 - 0.8, 700, 362, 1.3], [C(8, 1) - 0.6, 716, 362, 1.3], [C(8, 1) + 1.9, 1029, 520, 1.3], [T11 + 1, 1029, 524, 1.3]] },
    { kind: 'paper', scenes: ['g'], t0: T11, fade: 1.3 },                                                                            // 11 画笔页
    { img: 'n04', t0: T12, fade: 1.5, cam: [                                                                                         // 12–13 抬起头
      [T12 - 0.8, 600, 372, 1.4], [S(10).n1 + 0.5, 606, 368, 1.42], [C(11, 0) + 1.6, 860, 440, 1.1], C13E, [T13B + 1, C13E[1], C13E[2], C13E[3]]] },
    { kind: 'eng', t0: T13B, fade: 1.6 },                                                                                           // 13 后半 铜版画
    { kind: 'fall', t0: T14, fade: 1.8, cam: [                                                                                       // 14 苹果与月亮，结尾落果
      C14S, [T14 + 1.2, C14S[1], C14S[2], C14S[3]], full(TF0 - 1.2), full(TL.dur)] }
  ];

  /* ---------- 小工具：按时间一笔笔画（书页上的墨线用） ---------- */
  function Seq() { this.it = []; }
  Seq.prototype.path = function (e, t0, t1) {                       // 一条线，从 t0 画到 t1，笔尖跟着
    var len = e.getTotalLength(), m = clamp(Math.round(len / 10), 2, 60), k, pt, pts = [];
    for (k = 0; k <= m; k++) { pt = e.getPointAtLength(len * k / m); pts.push([pt.x, pt.y]); }
    e.setAttribute('pathLength', 1); this.it.push({ e: e, t0: t0, t1: t1, pts: pts, ox: e._ox || 0, oy: e._oy || 0, sc: e._sc || 1 }); return e;
  };
  Seq.prototype.fade = function (e, t0, t1, at) { this.it.push({ e: e, t0: t0, t1: t1, at: at, fade: 1 }); return e; };   // 淡入；at 给了就把笔尖放在那里
  Seq.prototype.run = function (t) {
    var i, o, p, pen = null, u, i0, fr, a, b;
    for (i = 0; i < this.it.length; i++) {
      o = this.it[i]; p = clamp((t - o.t0) / (o.t1 - o.t0));
      if (o.fade) { show(o.e, p); if (o.at && p > 0 && p < 1) pen = o.at; continue; }
      SB.drawTo(o.e, p);
      if (p > 0 && p < 1) { u = p * (o.pts.length - 1); i0 = Math.floor(u); fr = u - i0; a = o.pts[i0]; b = o.pts[Math.min(i0 + 1, o.pts.length - 1)]; pen = [o.ox + (a[0] + (b[0] - a[0]) * fr) * o.sc, o.oy + (a[1] + (b[1] - a[1]) * fr) * o.sc]; }
    }
    return pen;
  };
  function P(g, d, w, col, op) { return el('path', { d: d, fill: 'none', stroke: col || INK, 'stroke-width': w, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'stroke-opacity': op || 1 }, g); }
  function glow(df, id, cx, cy, r, stops) {
    var rg = el('radialGradient', { id: id, gradientUnits: 'userSpaceOnUse', cx: cx, cy: cy, r: r }, df);
    stops.forEach(function (s) { el('stop', { offset: s[0], 'stop-color': s[1], 'stop-opacity': s[2] }, rg); }); return 'url(#' + id + ')';
  }
  function twinkle(g, n, seed, x0, x1, y1) {
    var r = SB.rng(seed), q = [], i, e;
    for (i = 0; i < n; i++) { e = el('circle', { cx: f1(x0 + r() * (x1 - x0)), cy: f1(20 + r() * y1), r: f1(1.4 + r() * 1.3), fill: '#fff3d0' }, g); e._ph = r() * 6.28; e._w = 1 + r() * 0.9; q.push(e); }
    return q;
  }
  function drawTw(q, t) { for (var i = 0; i < q.length; i++) show(q[i], 0.2 + 0.65 * Math.pow(0.5 + 0.5 * Math.sin(t * q[i]._w + q[i]._ph), 2)); }

  /* ---------- 01 开场：片名、星光、河面的灯影 ---------- */
  var B = {};
  B.open = function (g, df, s) {
    var q = { st: twinkle(g, 18, 3, 40, 1100, 400), rip: [] }, r = SB.rng(5), i;
    for (i = 0; i < 14; i++) q.rip.push(el('rect', { x: f1(130 + r() * 290), y: f1(856 + r() * 60), width: f1(9 + r() * 19), height: 2.2, rx: 1.1, fill: '#ffd98a' }, g));
    q.title = el('g', {}, s.sg);
    el('text', { x: 150, y: 250, 'font-size': 44, fill: '#e9d7a6', 'letter-spacing': 6, text: '占星世界观 · 第一集' }, q.title);
    el('text', { x: 146, y: 348, 'font-size': 76, fill: '#f6e6b8', 'letter-spacing': 4, text: '命运真的可以' }, q.title);
    el('text', { x: 146, y: 452, 'font-size': 76, fill: '#f6e6b8', 'letter-spacing': 4, text: '被计算和预测吗？' }, q.title);
    return q;
  };
  var D = {};
  D.open = function (q, t) {
    drawTw(q.st, t);
    for (var i = 0; i < q.rip.length; i++) show(q.rip[i], 0.1 + 0.45 * Math.pow(0.5 + 0.5 * Math.sin(t * 2.1 + i * 1.9), 2));
    show(q.title, ss(1.1, 2.2, t) * (1 - ss(5.2, 6.3, t)));
  };

  /* ---------- 02 河边的夜路：提灯、窗光、河面倒影很轻的明暗（提灯人的脸一直在暗处，什么也不加） ---------- */
  B.road = function (g, df) {
    var q = { rip: [] }, r = SB.rng(21), i, e;
    q.lamp = el('rect', { x: 380, y: 300, width: 460, height: 460, fill: glow(df, 'rdL', 602, 524, 210, [[0, '#ffcf7a', 0.85], [0.35, '#ffb85a', 0.32], [1, '#ffa040', 0]]) }, g); q.lamp.style.mixBlendMode = 'screen';
    q.win = el('rect', { x: 920, y: 100, width: 700, height: 620, fill: glow(df, 'rdW', 1264, 412, 330, [[0, '#ffd28a', 0.7], [0.4, '#ffb85a', 0.25], [1, '#ffa040', 0]]) }, g); q.win.style.mixBlendMode = 'screen';
    for (i = 0; i < 18; i++) { e = el('rect', { x: f1(1050 + r() * 300), y: f1(655 + r() * 180), width: f1(14 + r() * 30), height: 2.6, rx: 1.3, fill: '#ffdc96' }, g); q.rip.push(e); }
    return q;
  };
  D.road = function (q, t) {
    show(q.lamp, 0.2 + 0.075 * Math.sin(t * 2.3) + 0.035 * Math.sin(t * 5.9 + 1));
    show(q.win, 0.1 + 0.035 * Math.sin(t * 1.3 + 2));
    for (var i = 0; i < q.rip.length; i++) show(q.rip[i], 0.08 + 0.42 * Math.pow(0.5 + 0.5 * Math.sin(t * 1.9 + i * 2.3), 2));
  };

  /* ---------- 03 桥上：流苏、发尾、水光（照桥景测试版的做法，缓推 1.10 倍） ---------- */
  B.bridge = function (g, df) {
    var BR = window.BRIDGE, q = { water: [], pc: [] }, i;
    for (i = 0; i < BR.water.length; i += 2) {
      var w = BR.water[i], cp = el('clipPath', { id: 'cpW' + i }, df);
      el('rect', { x: w[0], y: w[1], width: w[2], height: w[3] }, cp);
      var gg = el('g', { 'clip-path': 'url(#cpW' + i + ')' }, g);
      var im = el('image', { href: 'img/bridge.png', width: W, height: H, preserveAspectRatio: 'none' }, gg);
      var dim = el('rect', { x: w[0], y: w[1], width: w[2], height: w[3], fill: '#182846', opacity: 0 }, gg);
      q.water.push({ im: im, dim: dim, ph: i * 1.37 });
    }
    q.pc = BR.pieces.map(function (p) { var e = el('image', { href: p.src, x: p.x, y: p.y, width: p.w, height: p.h }, g); e._p = p; return e; });
    return q;
  };
  function gust(u) { return u <= 0 || u >= 1 ? 0 : Math.sin(PI * u) * (0.72 + 0.28 * Math.sin(2 * PI * 2.6 * u - 1)); }
  D.bridge = function (q, t) {
    var p = (t - (T03 - 0.6)) / (T04 + 0.7 - (T03 - 0.6)), i;
    for (i = 0; i < q.water.length; i++) {
      var w = q.water[i]; tf(w.im, 'translate(' + f1(Math.sin(t * 2.1 + w.ph) * 38) / 10 + ',0)');
      w.dim.setAttribute('opacity', f1((0.5 + 0.5 * Math.sin(t * 3.1 + w.ph * 1.9)) * 6.2) / 10);
    }
    for (i = 0; i < q.pc.length; i++) {
      var e = q.pc[i], c = e._p, a = c.kind === 'f' ? 12 * (1 - c.k * 0.2) * gust((p - 0.14 - c.k * 0.03) / 0.6) : 9 * gust((p - 0.2) / 0.55);
      tf(e, 'rotate(' + r2(a) + ' ' + c.px + ' ' + c.py + ')');
    }
  };

  /* ---------- 04 岔路口：一道微光沿着弯进山后的那条路走上去 ---------- */
  B.fork = function (g) {
    var d = SB.smooth(ROAD), q = {};
    q.bed = el('path', { d: d, fill: 'none', stroke: '#ffe2a0', 'stroke-width': 16, 'stroke-linecap': 'round', pathLength: 1 }, g); q.bed.style.mixBlendMode = 'screen';
    q.ln = el('path', { d: d, fill: 'none', stroke: '#fff0c4', 'stroke-width': 2.6, 'stroke-linecap': 'round', pathLength: 1 }, g);
    return q;
  };
  D.fork = function (q, t) {
    var p = ss(T05 - 2.6, T05 - 0.5, t);
    SB.drawTo(q.bed, p); SB.drawTo(q.ln, p);
    q.bed.setAttribute('stroke-opacity', 0.2); q.ln.setAttribute('stroke-opacity', 0.55);
  };

  /* ---------- 05 开场原画的夜空：星轨亮着接过来，一点微光沿着它划过（照原版） ---------- */
  B.sky = function (g, df) {
    var d = SB.smooth(ARC), q = { st: twinkle(g, 18, 3, 40, 1100, 400) };
    var gl = el('radialGradient', { id: 'skG' }, df); el('stop', { offset: 0, 'stop-color': '#ffd98a', 'stop-opacity': 0.9 }, gl); el('stop', { offset: 1, 'stop-color': '#ffd98a', 'stop-opacity': 0 }, gl);
    q.bed = el('path', { d: d, fill: 'none', stroke: '#ffd98a', 'stroke-width': 8, 'stroke-linecap': 'round' }, g);
    q.arc = el('path', { d: d, fill: 'none', stroke: '#ffe7ae', 'stroke-width': 2, 'stroke-linecap': 'round' }, g);
    q.tail = el('path', { d: d, fill: 'none', stroke: '#fff2c8', 'stroke-width': 4.4, 'stroke-linecap': 'round', pathLength: 1 }, g);
    q.glint = el('g', {}, g); el('circle', { r: 40, fill: 'url(#skG)' }, q.glint); el('circle', { r: 4.8, fill: '#fffbe8' }, q.glint);
    q.len = q.arc.getTotalLength(); return q;
  };
  D.sky = function (q, t) {
    drawTw(q.st, t);
    var s3 = S(3), late = ss(s3.n1 - 1, T06, t);
    show(q.bed, lerp(0.24, 0.07, ss(T05 + 0.8, T05 + 3, t)) * (1 - 0.5 * late)); show(q.arc, lerp(0.95, 0.4, late));
    var u = clamp((t - (s3.n0 + 1.6)) / Math.max(1, s3.n1 - s3.n0 - 3.6)), env = ss(0, 0.06, u) * (1 - ss(0.92, 1, u));
    show(q.glint, env); show(q.tail, env * 0.9);
    if (env > 0) {
      var pt = q.arc.getPointAtLength(u * q.len), tl = Math.min(0.16, u);
      tf(q.glint, 'translate(' + f1(pt.x) + ',' + f1(pt.y) + ') scale(' + f1(0.9 + 0.15 * Math.sin(t * 9)) + ')');
      q.tail.setAttribute('stroke-dasharray', f1(tl * 1000) / 1000 + ' 3'); q.tail.setAttribute('stroke-dashoffset', -(u - tl));
    }
  };

  /* ---------- 06–09 膝上的书：书页上的墨线 ----------
     纸面四角照原画 README：左页 (271,79)–(834,741)，右页 (834,83)–(1401,741)。所有东西都画在原画像素坐标里、和原画在同一个镜头组里，
     所以镜头怎么推拉都贴在纸上。墨线整组用正片叠底，纸的纹理透得出来。 */
  var CH = [553, 356], R = 222, RZ = 194, RP = 153, RH = 97, RI = 74, MCA = 74, AXC = '#7d5fa3';
  var NATAL = [['sun', 24], ['moon', 172], ['mercury', 52], ['venus', 338], ['mars', 250], ['jupiter', 118], ['saturn', 292]];
  var JUP = [205, 149, 93], SAT = [320, 82, 204];
  var SIGNS = ['aries', 'taurus', 'gemini', 'cancer', 'leo', 'virgo', 'libra', 'scorpio', 'sagittarius', 'capricorn', 'aquarius', 'pisces'];
  var ELF = ['#E8B8B8', '#D9CFA5', '#B5D9CC', '#B8B8E0'];
  var PCOL = { sun: '#B86A00', moon: '#1F6FA8', mercury: '#2E8FA8', venus: '#C2478A', mars: '#B92F2F', jupiter: '#C9532A', saturn: '#8A371F' };
  var ASPST = { tri: ['#3366DD', ''], sq: ['#CC3333', '9 6'], sx: ['#33995a', '3 6'] };
  var ASPECTS = [[1, 2, 'tri'], [2, 6, 'tri'], [6, 1, 'tri'], [0, 5, 'sq'], [0, 6, 'sq'], [3, 4, 'sq'], [2, 5, 'sx']];
  function pol(r, deg) { var a = deg * PI / 180; return [r * Math.cos(a), -r * Math.sin(a)]; }
  var GX0 = 301, GY0 = CH[1] - R, CW = 84, RW = 77, NC = 6, NR = 7, RX0 = 867;       // 左页的表、右页的空格：6 列 7 行
  var VIGS = [['v1', 962, 312, 170, 238, 0.3], ['v2', 1222, 268, 318, 201, 1.9], ['v3', 1138, 506, 272, 224, 3.6]];   // 小画：图、中心、宽高、浮动的相位
  var t4 = S(4), t5 = S(5), t6 = S(6), t7 = S(7);
  var TA = lerp(t5.cues[0].t0, t5.cues[0].t1, 0.5), TB = lerp(t5.cues[0].t0, t5.cues[0].t1, 0.82), TJ = C(5, 1), TS = C(5, 2) + 0.6;
  var F0 = t6.n0 + 1.3, F1 = t6.n0 + 2.9, RW0 = t6.n0 + 3.0, RW1 = t6.n1 - 0.2;       // 刻度铺平；一行行排下去
  var VOUT = [t7.n1 - 1.5, t7.n1 - 0.4];

  B.book = function (g, df, s) {
    var q = { seq: new Seq() }, sq = q.seq, i, p, u, v, e;
    var cpR = el('clipPath', { id: 'bkR' }, df); el('rect', { x: 834, y: 83, width: 567, height: 656 }, cpR);
    var bl = el('filter', { id: 'bkBl', x: '-30%', y: '-30%', width: '160%', height: '160%' }, df); el('feGaussianBlur', { stdDeviation: 5 }, bl);
    // 右页一小片苹果枝影（很淡，轻轻晃）
    q.shW = el('g', { 'clip-path': 'url(#bkR)' }, g); q.shW.style.mixBlendMode = 'multiply';
    q.sh = el('g', { filter: 'url(#bkBl)', fill: '#3a2c1c' }, q.shW);
    el('path', { d: 'M1410,96 C1360,120 1320,150 1262,168 C1232,178 1210,196 1196,222', fill: 'none', stroke: '#3a2c1c', 'stroke-width': 9, 'stroke-linecap': 'round' }, q.sh);
    [[1330, 128, 44, 17, -28], [1290, 186, 40, 16, 22], [1236, 150, 38, 15, -40], [1218, 214, 36, 14, 48], [1372, 150, 34, 14, 30]].forEach(function (L) {
      el('ellipse', { cx: L[0], cy: L[1], rx: L[2], ry: L[3], transform: 'rotate(' + L[4] + ' ' + L[0] + ' ' + L[1] + ')' }, q.sh);
    });
    el('circle', { cx: 1190, cy: 262, r: 31 }, q.sh);

    q.ink = el('g', {}, g); q.ink.style.mixBlendMode = 'multiply';
    var c = q.c = { g: el('g', { transform: 'translate(' + CH[0] + ',' + CH[1] + ')' }, q.ink) };
    function cp(e) { e._ox = CH[0]; e._oy = CH[1]; return e; }
    var a0 = t4.n0 + 0.1, d4 = t4.n1 - t4.n0;                         // 画面 06：圆周 → 刻度和星座环 → 四轴 → 宫位线 → 行星 → 相位线
    c.seg = []; c.sg = []; c.ticks = [];
    for (i = 0; i < 12; i++) {
      var s0 = 90 + i * 30, s1 = s0 + 30, o0 = pol(R, s0), o1 = pol(R, s1), i1 = pol(RZ, s1), i0 = pol(RZ, s0), gm = pol((R + RZ) / 2, s0 + 15);
      c.seg.push(el('path', { d: 'M' + f1(o0[0]) + ',' + f1(o0[1]) + 'A' + R + ',' + R + ' 0 0 0 ' + f1(o1[0]) + ',' + f1(o1[1]) + 'L' + f1(i1[0]) + ',' + f1(i1[1]) + 'A' + RZ + ',' + RZ + ' 0 0 1 ' + f1(i0[0]) + ',' + f1(i0[1]) + 'Z', fill: ELF[i % 4], 'fill-opacity': 0.5 }, c.g));
      e = A.glyph(c.g, SIGNS[i], 19, INK, 1.7); e.setAttribute('transform', 'translate(' + f1(gm[0]) + ',' + f1(gm[1]) + ')'); c.sg.push(e);
    }
    c.cOut = sq.path(cp(P(c.g, SB.wob(SB.circlePts(0, 0, R, 60, -PI / 2), 0.7, 5, true), 2.6)), a0, a0 + d4 * 0.17);
    c.cIn = sq.path(cp(P(c.g, SB.wob(SB.circlePts(0, 0, RZ, 60, -PI / 2), 0.7, 6, true), 1.9)), a0 + d4 * 0.16, a0 + d4 * 0.28);
    for (i = 0; i < 72; i++) {
      var deg = 90 - i * 5; p = pol(R, deg); u = pol(i % 6 === 0 ? RZ : R - 8, deg);
      c.ticks.push(el('line', { x1: f1(p[0]), y1: f1(p[1]), x2: f1(u[0]), y2: f1(u[1]), stroke: INK, 'stroke-width': i % 6 === 0 ? 1.7 : 1.2, 'stroke-linecap': 'round', 'stroke-opacity': i % 6 === 0 ? 0.9 : 0.65 }, c.g));
    }
    c.sw = [a0 + d4 * 0.27, a0 + d4 * 0.46];
    function spoke(dg, sd) { var a = pol(RI, dg), b = pol(RZ, dg); return SB.seg(a[0], a[1], b[0], b[1], 0.7, sd); }
    sq.path(cp(P(c.g, spoke(180, 8), 4, AXC)), a0 + d4 * 0.46, a0 + d4 * 0.50); sq.path(cp(P(c.g, spoke(0, 18), 4, AXC)), a0 + d4 * 0.50, a0 + d4 * 0.54);
    sq.path(cp(P(c.g, spoke(MCA + 180, 9), 4, AXC)), a0 + d4 * 0.54, a0 + d4 * 0.58); sq.path(cp(P(c.g, spoke(MCA, 19), 4, AXC)), a0 + d4 * 0.58, a0 + d4 * 0.62);
    var ar0 = pol(RZ, MCA), ar1 = pol(RZ - 20, MCA - 3.1), ar2 = pol(RZ - 20, MCA + 3.1);
    sq.fade(el('path', { d: 'M' + f1(ar0[0]) + ',' + f1(ar0[1]) + 'L' + f1(ar1[0]) + ',' + f1(ar1[1]) + 'L' + f1(ar2[0]) + ',' + f1(ar2[1]) + 'Z', fill: AXC }, c.g), a0 + d4 * 0.61, a0 + d4 * 0.64);
    [205, 228, 290, 325, 25, 48, 110, 145].forEach(function (dg, k) { sq.path(cp(P(c.g, spoke(dg, 30 + k), 1.5, SEPIA, 0.6)), a0 + d4 * (0.62 + k * 0.012), a0 + d4 * (0.632 + k * 0.012)); });
    sq.path(cp(P(c.g, SB.wob(SB.circlePts(0, 0, RI, 30), 0.6, 10, true), 1.6, INK, 0.8)), a0 + d4 * 0.71, a0 + d4 * 0.76);
    c.pl = NATAL.map(function (n, k) {
      var gg = el('g', {}, c.g), a = pol(RZ, n[1]), b = pol(RZ - 11, n[1]), m = pol(RP, n[1]), col = PCOL[n[0]], st = a0 + d4 * (0.76 + k * 0.026);
      sq.fade(el('line', { x1: f1(a[0]), y1: f1(a[1]), x2: f1(b[0]), y2: f1(b[1]), stroke: col, 'stroke-width': 2, 'stroke-linecap': 'round' }, gg), st, st + 0.15);
      var gl = A.glyph(gg, n[0], 34, col, 1.5); gl.setAttribute('transform', 'translate(' + f1(m[0]) + ',' + f1(m[1]) + ')');
      var pe = gl.firstChild; pe._ox = CH[0] + m[0]; pe._oy = CH[1] + m[1]; pe._sc = 34 / 20; sq.path(pe, st, st + d4 * 0.026);
      return gg;
    });
    c.asp = el('g', {}, c.g);
    ASPECTS.forEach(function (a, k) {
      var x = pol(RI - 2, NATAL[a[0]][1]), y = pol(RI - 2, NATAL[a[1]][1]), st = ASPST[a[2]], at = a0 + d4 * (0.945 + k * 0.012);
      var L = el('line', { x1: f1(x[0]), y1: f1(x[1]), x2: f1(y[0]), y2: f1(y[1]), stroke: st[0], 'stroke-width': 1.7, 'stroke-linecap': 'round', 'stroke-opacity': 0.85 }, c.asp);
      if (st[1]) L.setAttribute('stroke-dasharray', st[1]); sq.fade(L, at, at + 0.5);
    });

    // 画面 07：行进外圈、「十年后」「二十年后」
    var tr = q.tr = { g: el('g', { transform: 'translate(' + CH[0] + ',' + CH[1] + ')' }, q.ink) };
    tr.ring = cp(P(tr.g, SB.wob(SB.circlePts(0, 0, R + 24, 60, -PI / 2), 0.7, 15, true), 1.8, RED)); tr.ring.setAttribute('pathLength', 1);
    function token(name, deg) {
      var gg = el('g', {}, tr.g), m = pol(R + 24, deg), gi = el('g', { transform: 'translate(' + f1(m[0]) + ',' + f1(m[1]) + ')' }, gg);
      el('circle', { r: 21, fill: '#f3e6c6', stroke: PCOL[name], 'stroke-width': 2 }, gi); A.glyph(gi, name, 27, PCOL[name], 1.6);
      gg._in = gi; gg._m = m; return gg;
    }
    tr.jup = JUP.map(function (d) { return token('jupiter', d); }); tr.sat = SAT.map(function (d) { return token('saturn', d); });
    u = pol(R + 3, SAT[2]); v = pol(RP + 24, NATAL[0][1]);
    tr.aspect = P(tr.g, SB.seg(u[0], u[1], v[0], v[1], 0.7, 17), 2.4, '#CC3333'); tr.aspect.setAttribute('pathLength', 1);
    tr.sunRing = el('circle', { cx: f1(pol(RP, 24)[0]), cy: f1(pol(RP, 24)[1]), r: 25, fill: 'none', stroke: '#CC3333', 'stroke-width': 2.2 }, tr.g);
    q.lab = el('g', {}, g);                                           // 签条不用正片叠底：是另外一张小纸
    function tag(txt, w) {
      var gg = el('g', { transform: 'translate(1030,172) rotate(-4)' }, q.lab);
      el('rect', { x: -w / 2 + 3, y: -33, width: w, height: 66, rx: 4, fill: '#2a2018', opacity: 0.18 }, gg);
      el('rect', { x: -w / 2, y: -37, width: w, height: 66, rx: 4, fill: '#f7ecd0', stroke: '#b9a57a', 'stroke-width': 1.2 }, gg);
      el('text', { x: 0, y: 10, 'text-anchor': 'middle', 'font-size': 40, fill: INK, 'letter-spacing': 4, text: txt }, gg); return gg;
    }
    q.t10 = tag('十年后', 164); q.t20 = tag('二十年后', 206);
    q.note = el('text', { x: 1030, y: 252, 'text-anchor': 'middle', 'font-size': 30, fill: SEPIA, 'fill-opacity': 0.85, 'letter-spacing': 6, text: '示意' }, q.lab);

    // 画面 08：圆周最上面一段刻度松开、铺平，成了表的第一行；一行行排下去
    var st = q.st = { g: el('g', {}, q.ink), div: [], mn: [], hz: [], vt: [], gl: [] };
    st.top = el('polyline', { fill: 'none', stroke: INK, 'stroke-width': 2.4, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, st.g);
    st.bot = el('polyline', { fill: 'none', stroke: INK, 'stroke-width': 1.8, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, st.g);
    for (i = 0; i <= NC; i++) st.div.push(el('line', { stroke: INK, 'stroke-width': 1.7, 'stroke-linecap': 'round' }, st.g));
    for (i = 0; i < NC * 3; i++) st.mn.push(el('line', { stroke: INK, 'stroke-width': 1.2, 'stroke-linecap': 'round' }, st.g));
    st.tb = el('g', {}, q.ink);
    for (i = 2; i <= NR; i++) st.hz.push(P(st.tb, SB.seg(GX0, GY0 + i * RW, GX0 + NC * CW, GY0 + i * RW, 0.8, 40 + i), 1.8));
    for (i = 0; i <= NC; i++) st.vt.push(el('line', { x1: GX0 + i * CW, y1: GY0 + RW, x2: GX0 + i * CW, y2: GY0 + RW, stroke: INK, 'stroke-width': i === 0 || i === NC ? 2.2 : 1.7, 'stroke-linecap': 'round' }, st.tb));
    var rr = SB.rng(77), names = ['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn'], row, col;
    for (row = 0; row < NR; row++) for (col = 0; col < NC; col++) {
      if (rr() > 0.6) continue;
      var nm = names[Math.floor(rr() * 7)], colr = rr() < 0.22 ? RED : INK;
      e = A.glyph(st.tb, nm, 30, colr, 1.5); e.setAttribute('transform', 'translate(' + f1(GX0 + (col + 0.5) * CW) + ',' + f1(GY0 + (row + 0.5) * RW) + ')'); e._row = row; st.gl.push(e);
    }

    // 画面 09：右页上一模一样的空格子（笔画出来的），三幅小画悬在格子上方
    var rg = q.rg = el('g', {}, q.ink), g0 = t7.n0 + 0.2, x1 = RX0 + NC * CW, y1 = GY0 + NR * RW, n = 0, tt = g0 + 1.3, dt;
    [[RX0, GY0, x1, GY0], [x1, GY0, x1, y1], [x1, y1, RX0, y1], [RX0, y1, RX0, GY0]].forEach(function (L, k) { sq.path(P(rg, SB.seg(L[0], L[1], L[2], L[3], 0.8, 56 + k), 2.2), g0 + k * 0.325, g0 + (k + 1) * 0.325); });
    dt = 1.1 / (NR - 1); for (i = 1; i < NR; i++, n++) sq.path(P(rg, SB.seg(RX0, GY0 + i * RW, x1, GY0 + i * RW, 0.8, 62 + i), 1.8), tt + n * dt, tt + (n + 1) * dt);
    tt += 1.1; dt = 1.0 / (NC - 1); for (i = 1; i < NC; i++) sq.path(P(rg, SB.seg(RX0 + i * CW, GY0, RX0 + i * CW, y1, 0.8, 72 + i), 1.8), tt + (i - 1) * dt, tt + i * dt);
    q.vg = VIGS.map(function (V, k) {
      var id = 'vgM' + k, gr = el('radialGradient', { id: id + 'g' }, df);
      el('stop', { offset: 0.74, 'stop-color': '#fff' }, gr); el('stop', { offset: 1, 'stop-color': '#000' }, gr);
      var mk = el('mask', { id: id, maskContentUnits: 'objectBoundingBox' }, df); el('ellipse', { cx: 0.5, cy: 0.5, rx: 0.5, ry: 0.5, fill: 'url(#' + id + 'g)' }, mk);
      var gg = el('g', {}, g);
      gg._sh = el('ellipse', { cx: V[1] + 8, cy: V[2] + V[4] * 0.5 + 6, rx: V[3] * 0.42, ry: 11, fill: '#2a2018', filter: 'url(#bkBl)' }, gg);
      gg._im = el('image', { href: 'img/' + V[0] + '.jpg', x: V[1] - V[3] / 2, y: V[2] - V[4] / 2, width: V[3], height: V[4], preserveAspectRatio: 'none', mask: 'url(#' + id + ')' }, gg);
      gg._t = C(7, 1) + 0.5 + k * 0.75; gg._ph = V[5]; return gg;
    });
    q.pen = el('image', { href: 'img/pen-tip.png', width: 404, height: 506 }, s.sg);
    return q;
  };
  function stripPt(sx, d, kap) {
    if (kap < 1e-6) return [CH[0] + sx, GY0 + d];
    var rr = 1 / kap, a = sx * kap; return [CH[0] + (rr - d) * Math.sin(a), GY0 + rr - (rr - d) * Math.cos(a)];
  }
  D.book = function (q, t, cam) {
    var c = q.c, tr = q.tr, st = q.st, i, pen = q.seq.run(t), a0 = t4.n0 + 0.1;
    // 星图：刻度和星座环顺着笔扫过去
    var sw = clamp((t - c.sw[0]) / (c.sw[1] - c.sw[0])) * 72;
    for (i = 0; i < 72; i++) show(c.ticks[i], clamp(sw - i));
    for (i = 0; i < 12; i++) { var j0 = (11 - i) * 6; show(c.seg[i], clamp((sw - j0) / 6)); show(c.sg[i], clamp((sw - j0 - 3) / 4) * 0.85); }
    if (sw > 0 && sw < 72) { var pa = pol(R - 6, 90 - sw * 5); pen = [CH[0] + pa[0], CH[1] + pa[1]]; }
    var ghost = ss(F0 - 0.5, F1 - 0.2, t);
    show(c.g, 1 - 0.87 * ghost);
    // 行进外圈
    var out = 1 - ss(t6.n0 - 0.6, t6.n0 + 0.5, t), r0 = t5.n0 - 0.1, pr = ss(r0, r0 + 1.4, t);
    show(tr.g, out); SB.drawTo(tr.ring, pr);
    if (pr > 0 && pr < 1) { var pb = pol(R + 24, 90 - pr * 360); pen = [CH[0] + pb[0], CH[1] + pb[1]]; }
    var s0 = ss(r0 + 0.9, r0 + 1.6, t), x1 = ss(TA, TA + 0.9, t), x2 = ss(TB, TB + 0.9, t), w = [s0 * (1 - x1), x1 * (1 - x2), x2], pulse = ss(TJ, TJ + 0.4, t) * (1 - ss(TS - 0.4, TS, t));
    for (i = 0; i < 3; i++) {
      show(tr.jup[i], w[i]); show(tr.sat[i], w[i]);
      var sj = 1 + (i === 2 ? 0.2 * pulse * (0.6 + 0.4 * Math.sin(t * 6)) : 0), m = tr.jup[i]._m;
      tf(tr.jup[i]._in, 'translate(' + f1(m[0]) + ',' + f1(m[1]) + ') scale(' + r2(sj) + ')');
    }
    show(c.asp, 1 - 0.7 * ss(TS - 0.4, TS + 0.5, t));
    var pA = ss(TS, TS + 1.3, t); SB.drawTo(tr.aspect, pA); show(tr.sunRing, ss(TS + 0.9, TS + 1.5, t) * (0.7 + 0.3 * Math.sin(t * 5)));
    show(q.lab, out); show(q.t10, x1 * (1 - x2)); show(q.t20, x2); show(q.note, ss(TA + 0.3, TA + 1.1, t));
    // 刻度铺平成第一行
    var sp = ss(F0 - 0.5, F0, t); show(st.g, sp);
    if (sp > 0) {
      var f = ss(F0, F1, t), kap = (1 - f) / R, dep = lerp(R - RZ, RW, f), half = NC * CW / 2, pt = [], pb2 = [], sx, a, b;
      for (i = 0; i <= 24; i++) { sx = -half + i * (2 * half / 24); a = stripPt(sx, 0, kap); b = stripPt(sx, dep, kap); pt.push(f1(a[0]) + ',' + f1(a[1])); pb2.push(f1(b[0]) + ',' + f1(b[1])); }
      st.top.setAttribute('points', pt.join(' ')); st.bot.setAttribute('points', pb2.join(' '));
      for (i = 0; i <= NC; i++) { a = stripPt(-half + i * CW, 0, kap); b = stripPt(-half + i * CW, dep, kap); e4(st.div[i], a, b); }
      for (i = 0; i < NC * 3; i++) {
        sx = -half + (Math.floor(i / 3) + (i % 3 + 1) / 4) * CW; a = stripPt(sx, 0, kap); b = stripPt(sx, 8, kap); e4(st.mn[i], a, b);
        st.mn[i].setAttribute('stroke-opacity', r2(0.7 * (1 - ss(0.3, 0.9, f))));
      }
    }
    var rows = 1 + (NR - 1) * ss(RW0, RW1, t), on = t >= F1 - 0.05 ? 1 : 0;
    show(st.tb, on);
    if (on) {
      var yb = GY0 + rows * RW;
      for (i = 0; i < st.hz.length; i++) show(st.hz[i], clamp((rows - (i + 2)) * 4 + 1));
      for (i = 0; i < st.vt.length; i++) st.vt[i].setAttribute('y2', f1(yb));
      for (i = 0; i < st.gl.length; i++) show(st.gl[i], clamp(rows - st.gl[i]._row - 0.4) * 0.85 * (st.gl[i]._row === 0 ? ss(F1 - 0.3, F1 + 0.5, t) : 1));
      if (rows > 1.02 && rows < NR - 0.02) pen = [GX0 + NC * CW, yb];
    }
    // 小画：浮上来，悬着，淡去
    for (i = 0; i < q.vg.length; i++) {
      var gg = q.vg[i], inn = ss(gg._t, gg._t + 1.3, t), vo = inn * (1 - ss(VOUT[0] + i * 0.12, VOUT[1], t));
      show(gg, vo); if (vo <= 0.004) continue;
      var dy = 70 * (1 - inn) + 5 * Math.sin(t * 0.9 + gg._ph), dx = 3 * Math.sin(t * 0.6 + gg._ph * 1.7);
      tf(gg._im, 'translate(' + r2(dx) + ',' + r2(dy - 10) + ')'); tf(gg._sh, 'translate(' + r2(dx * 0.4) + ',' + r2(dy * 0.25) + ')'); gg._sh.setAttribute('opacity', 0.26);
    }
    // 枝影
    show(q.shW, 0.17 * (1 - 0.45 * ss(t7.n0, t7.n0 + 2, t)));
    tf(q.sh, 'rotate(' + r2(1.6 * Math.sin(t * 0.8) + 0.7 * Math.sin(t * 1.9 + 1)) + ' 1420 80) translate(' + r2(2.5 * Math.sin(t * 0.55 + 2)) + ',0)');
    // 笔尖（屏幕坐标，跟着镜头换算）
    show(q.pen, pen ? 1 : 0);
    if (pen) { var sc = scr([0, cam[0], cam[1], cam[2]], pen[0], pen[1]); tf(q.pen, 'translate(' + f1(sc[0] - 2) + ',' + f1(sc[1] - 2) + ') scale(0.72)'); }
  };
  function e4(L, a, b) { L.setAttribute('x1', f1(a[0])); L.setAttribute('y1', f1(a[1])); L.setAttribute('x2', f1(b[0])); L.setAttribute('y2', f1(b[1])); }

  /* ---------- 10 掀起的一页：纸上那团枝影极轻的晃动（原画的副本，圆形渐变蒙版收边；不另加影子） ---------- */
  B.page = function (g, df) {
    var gr = el('radialGradient', { id: 'pgG', gradientUnits: 'userSpaceOnUse', cx: 645, cy: 322, r: 150 }, df);
    el('stop', { offset: 0.55, 'stop-color': '#fff' }, gr); el('stop', { offset: 1, 'stop-color': '#000' }, gr);
    var mk = el('mask', { id: 'pgM', maskUnits: 'userSpaceOnUse', x: 0, y: 0, width: W, height: H }, df); el('circle', { cx: 645, cy: 322, r: 150, fill: 'url(#pgG)' }, mk);
    var gg = el('g', { mask: 'url(#pgM)' }, g);
    return el('image', { href: 'img/n03.jpg', width: W, height: H, preserveAspectRatio: 'none' }, gg);
  };
  D.page = function (e, t) { tf(e, 'rotate(' + r2(0.75 * Math.sin(t * 0.85) + 0.3 * Math.sin(t * 2.1 + 1)) + ' 600 190)'); };

  /* ---------- 14 苹果树分层原画和风（原版做好的模块） ---------- */
  B.apple = function (g, df, s) { s.cg.removeChild(s.cg.firstChild); return SB.appleScene(g, df); };
  D.apple = function (q, t) { q.draw(t - (T14 + 0.4), ss(TL.dur - 1.6, TL.dur - 0.3, t)); };

  /* ---------- 13 后半：铜版画（原版第一幕里那幅，art.js 的 A.engraving）。红苹果一直带着颜色，四周是线刻；快结束时暮色淡淡上来 ---------- */
  function buildEng(g) {
    var q = { cg: el('g', {}, g) };
    el('rect', { x: -40, y: -40, width: 2000, height: 1160, fill: '#e8d2a8' }, q.cg);
    q.eng = A.engraving(q.cg); return q;
  }
  function drawEng(q, t) {
    var k = key2(ECAM.map(function (c) { return [c[0], c[1], c[2]]; }), t), u = ss(T13B + 0.9, T14 - 0.6, t), s = Math.exp(lerp(Math.log(E0), Math.log(E1), u));
    tf(q.cg, 'translate(' + f1(k[0] - s * EA[0]) + ',' + f1(k[1] - s * EA[1]) + ') scale(' + Math.round(s * 10000) / 10000 + ')');
    q.eng.color(1, 0.55 * ss(T14 - 2.2, T14 + 0.4, t), 0, t);
  }

  /* ---------- 11 画笔页 ---------- */
  var c9 = function (j) { return C(9, j); };
  var ST = { g: { on: [T11 - 2, T12 + 1], xf: [1, 0, 0], hover: [1100, 640, c9(4) + 0.15],
    steps: { ring: [c9(0) + 0.2, c9(1) + 2.6], teeth: [c9(2), c9(2) + 1.7], g2: [c9(2) + 1.6, c9(2) + 2.7], t1: [c9(2) + 2.0, c9(2) + 2.6],
      base: [c9(3), c9(3) + 0.6], dots: [c9(3) + 0.6, c9(4) - 0.3], now: [c9(4) - 0.3, c9(4)], hol: [c9(4) + 0.1, S(9).n1 - 0.7], t2: [c9(4) + 1.4, c9(4) + 2.0] } } };
  function buildPaper(g, df, s, n) {
    var q = { sc: {}, ids: s.scenes }, rg = el('radialGradient', { id: 'pvig' + n, cx: 0.5, cy: 0.46, r: 0.78 }, df);
    el('stop', { offset: 0.55, 'stop-color': '#7a5a28', 'stop-opacity': 0 }, rg); el('stop', { offset: 1, 'stop-color': '#7a5a28', 'stop-opacity': 0.3 }, rg);
    el('rect', { width: 1920, height: 1080, fill: '#EDE2C8' }, g); el('rect', { width: 1920, height: 1080, fill: 'url(#pvig' + n + ')' }, g);
    q.pg = el('g', {}, g);
    s.scenes.forEach(function (id) {
      var sc = { g: el('g', {}, q.pg), steps: [] }; sc.in = el('g', {}, sc.g);
      PD[id].steps.forEach(function (sp) {
        var o = { key: sp[0], g: el('g', {}, sc.in), els: [], win: ST[id].steps[sp[0]], tot: 0 };
        sp[1].forEach(function (d) {
          if (d.t) { var x = el('text', { x: d.x, y: d.y, 'font-size': d.z, 'text-anchor': 'middle', fill: INK, stroke: INK, 'stroke-width': 1.1, text: d.t }, o.g); x._text = 1; x._w = 60; o.tot += x._w; o.els.push(x); return; }
          var at = { d: d.d, fill: d.f, stroke: d.s, 'stroke-width': d.w, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' };
          if (d.dash === 1) at['stroke-dasharray'] = '7 12'; else if (d.dash === 2) at['stroke-opacity'] = 0.8; else at.pathLength = 1;
          var e = el('path', at, o.g), len = e.getTotalLength(), m = clamp(Math.round(len / 14), 2, 60), k, pt;
          e._dash = d.dash; e._fill = d.f !== 'none'; e._w = Math.max(len, 46); e._pts = [];
          for (k = 0; k <= m; k++) { pt = e.getPointAtLength(len * k / m); e._pts.push([pt.x, pt.y]); }
          o.tot += e._w; o.els.push(e);
        });
        sc.steps.push(o);
      });
      q.sc[id] = sc;
    });
    q.pen = el('image', { href: 'img/pen-tip.png', width: 404, height: 506 }, g);
    return q;
  }
  function drawPaper(q, t) {
    var n, j, k, sc, o, e, p, u, acc, qe, pen = null, pv = 0, id, hv;
    for (n = 0; n < q.ids.length; n++) {
      id = q.ids[n]; sc = q.sc[id];
      for (j = 0; j < sc.steps.length; j++) {
        o = sc.steps[j]; p = clamp((t - o.win[0]) / (o.win[1] - o.win[0]));
        show(o.g, p <= 0 ? 0 : 1); if (p <= 0) continue;
        acc = 0;
        for (k = 0; k < o.els.length; k++) {
          e = o.els[k]; qe = clamp((p * o.tot - acc) / e._w); acc += e._w;
          if (e._text) { show(e, qe); continue; }
          if (e._dash) show(e, qe); else SB.drawTo(e, qe);
          if (e._fill) { u = Math.round(ss(0.45, 1, qe) * 100) / 100; if (e._fo !== u) { e.setAttribute('fill-opacity', u); e._fo = u; } }
          if (qe > 0 && qe < 1 && p < 1 && e._dash !== 2) { if (e._dash) pen = [e._pts[0][0] + 15, e._pts[0][1]]; else { u = qe * (e._pts.length - 1); var i0 = Math.floor(u), fr = u - i0, a = e._pts[i0], b = e._pts[Math.min(i0 + 1, e._pts.length - 1)]; pen = [a[0] + (b[0] - a[0]) * fr, a[1] + (b[1] - a[1]) * fr]; } }
        }
        if (p > 0 && p < 1) pv = Math.max(pv, Math.min(ss(0, 0.06, p), 1 - ss(0.97, 1, p)));
      }
      hv = ST[id].hover;                                             // 最后：笔尖悬在第一个空心圈上方，没有落下去
      if (hv && t >= hv[2]) { var hu = ss(hv[2], hv[2] + 1.3, t); pen = [lerp(1000, hv[0], hu), hv[1] - 26 * Math.sin(PI * hu) + 3 * Math.sin(t * 1.6)]; pv = 1; }
    }
    show(q.pen, pen ? pv : 0);
    if (pen) tf(q.pen, 'translate(' + f1(pen[0] - 3) + ',' + f1(pen[1] - 3) + ')');
  }

  function camAt(ks, t) {
    var a, b, u, i;
    if (t <= ks[0][0]) a = b = ks[0], u = 0;
    else if (t >= ks[ks.length - 1][0]) a = b = ks[ks.length - 1], u = 0;
    else { i = 1; while (t > ks[i][0]) i++; a = ks[i - 1]; b = ks[i]; u = ss(a[0], b[0], t); }
    var s = Math.exp(Math.log(a[3]) + (Math.log(b[3]) - Math.log(a[3])) * u);
    var cx = a[1] + (b[1] - a[1]) * u, cy = a[2] + (b[2] - a[2]) * u;
    return [clamp(cx, W / 2 / s, W - W / 2 / s), clamp(cy, H / 2 / s, H - H / 2 / s), s];
  }
  SB._shots = SHOTS; SB._camAt = camAt; SB._scr = scr;
  SB._T = { T02: T02, T03: T03, T04: T04, T05: T05, T06: T06, T10: T10, T11: T11, T12: T12, T14: T14, TA: TA, TB: TB, TS: TS, F0: F0, F1: F1 };

  SB.build = function (svg) {
    var df = el('defs', {}, svg), seen = {};
    el('rect', { width: 1920, height: 1080, fill: '#0d1424' }, svg);
    SHOTS.forEach(function (s, i) {
      s.end = i + 1 < SHOTS.length ? SHOTS[i + 1].t0 + SHOTS[i + 1].fade / 2 : TL.dur + 1;
      s.g = el('g', {}, svg); s.g.style.display = 'none'; s.g._hid = 1;
      if (s.kind === 'paper') { s.q = buildPaper(s.g, df, s, i); return; }
      if (s.kind === 'eng') { s.q = buildEng(s.g); return; }
      if (s.kind === 'fall') { s.cg = el('g', {}, s.g); SB.appleFall(el('g', {}, s.cg)); return; }   // 落果模块自己带 1920 坐标和推向月亮的镜头
      var src = s.src || ('img/' + s.img + '.jpg');
      s.cg = el('g', {}, s.g);
      el('image', { href: src, width: W, height: H, preserveAspectRatio: 'none' }, s.cg);
      var og = el('g', {}, s.cg); s.sg = el('g', {}, s.g);
      if (B[s.kind]) s.q = B[s.kind](og, df, s);
      if (!seen[src]) { seen[src] = 1; (new Image()).src = src; }
    });
    G.veil = el('rect', { width: 1920, height: 1080, fill: '#000' }, svg);
  };

  SB.render = function (t) {
    var i, s, c, v;
    for (i = 0; i < SHOTS.length; i++) {
      s = SHOTS[i];
      v = t >= s.end ? 0 : (s.fade ? ss(s.t0 - s.fade / 2, s.t0 + s.fade / 2, t) : (t >= s.t0 ? 1 : 0));
      show(s.g, v); if (v <= 0.004) continue;
      if (s.kind === 'paper') { drawPaper(s.q, t); continue; }
      if (s.kind === 'eng') { drawEng(s.q, t); continue; }
      if (s.kind === 'fall') {
        c = camAt(s.cam, t);
        tf(s.cg, 'translate(' + f1(960 - c[0] * c[2] * K) + ',' + f1(540 - c[1] * c[2] * K) + ') scale(' + Math.round(c[2] * 10000) / 10000 + ')');
        SB.appleDraw(t - TF0); continue;
      }
      c = camAt(s.cam, t);
      tf(s.cg, 'translate(' + f1(960 - c[0] * c[2] * K) + ',' + f1(540 - c[1] * c[2] * K) + ') scale(' + Math.round(c[2] * K * 10000) / 10000 + ')');
      if (D[s.kind]) D[s.kind](s.q, t, c);
    }
    show(G.veil, 1 - ss(0.2, 2.4, t));                                // 开头从黑场亮起
  };
})();
