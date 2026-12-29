/* tools/en_version/build.py 从中文版 scenes.js 生成（中文字换成英文），别手改 */
/* 第四幕 · 混沌（EP01）红披肩女子绘本版，有配音
   十四张原画整张原样使用，只动镜头（推拉、平移）和切换。叠加上去的示意有四样：
   ① 03 纸上的数字和两条曲线（NUM / CHART）；② 06 的两个双摆（PEND）；③ 08 的雨丝（RAIN）；④ 14 的涟漪（RIP）。
   另有台灯、油灯、蝴蝶上的一层很淡的呼吸光（GLOW，不改原画像素）。
   物理部分沿用 ChatGPT 在 preview/act04-red-shawl/physics.js 里写的式子（四阶 Runge–Kutta；洛伦兹三变量模型；等长等质量无阻尼双摆）。
   每一帧只由时间 t 算出来：暂停、拖动、重播、跳到任意一秒，都和从头播到那里一样。
   坐标是原画像素（1672×941）。镜头关键帧写成 [时刻, 中心x, 中心y, 倍数]，贴边时自动收回来，不会露黑边。 */
(function () {
  'use strict';
  var SB = window.SB, el = SB.el, ss = SB.ss, clamp = SB.clamp, tf = SB.tf, f1 = SB.f1, PI = Math.PI;
  var TL = window.TIMELINE, W = 1672, H = 941, K = 1920 / W, G = {};
  function L(k) { return TL.shots[k - 1]; }                       // 第 k 句旁白：n0 n1 录音起止，s0 s1 人声起止
  function C(k, j) { return L(k).cues[j].t0; }                    // 第 k 句的第 j 条字幕什么时候出（j 从 0 数）
  function X(k) { return (L(k - 1).s1 + L(k).s0) / 2; }           // 第 k 句之前的换画时刻（前后两句人声的正中）
  var FULL = [836, 470.5, 1.0];
  function full(t) { return [t, FULL[0], FULL[1], 1.0]; }

  /* ---------- 物理 ---------- */
  function rk4(s, f, h) {
    function add(p, m) { return s.map(function (x, i) { return x + p[i] * m; }); }
    var a = f(s), b = f(add(a, h / 2)), c = f(add(b, h / 2)), d = f(add(c, h));
    return s.map(function (x, i) { return x + h * (a[i] + 2 * b[i] + 2 * c[i] + d[i]) / 6; });
  }
  function pendF(q) {
    var a = q[0], b = q[1], u = q[2], v = q[3], d = a - b, D = 3 - Math.cos(2 * d), g = 9.81;
    return [u, v, (-3 * g * Math.sin(a) - g * Math.sin(a - 2 * b) - 2 * Math.sin(d) * (v * v + u * u * Math.cos(d))) / D,
      2 * Math.sin(d) * (2 * u * u + 2 * g * Math.cos(a) + v * v * Math.cos(d)) / D];
  }
  function lorF(q) { return [10 * (q[1] - q[0]), q[0] * (28 - q[2]) - q[1], q[0] * q[1] - 8 * q[2] / 3]; }

  /* 双摆：上杆 120° 和 120.1°（从竖直向下量起），下杆都是 −10°，初速度为零；步长 1/300 秒 */
  var REL = L(12).s0 + 0.2;                                        // 放手：「最初，它们仿佛是彼此的镜像」开口时
  var RATE = clamp(5.7 / (L(13).s0 - REL), 0.6, 0.9);               // 模拟里约第 5.7 秒两者开始看得出不同 → 对到「渐渐地」开口
  var HZ = 300, SIMN = Math.ceil((TL.dur - REL) * RATE * HZ) + 10;
  var SW = [120, 120.1].map(function (a) {
    var s = [a * PI / 180, -PI / 18, 0, 0], r = new Float32Array((SIMN + 1) * 2), i;
    r[0] = s[0]; r[1] = s[1];
    for (i = 1; i <= SIMN; i++) { s = rk4(s, pendF, 1 / HZ); r[i * 2] = s[0]; r[i * 2 + 1] = s[1]; }
    return r;
  });
  SB._sw = SW; SB._rate = RATE; SB._rel = REL;
  /* 洛伦兹：x 分量，初值 0.506127 和 0.506（只是机制示意，不是历史气象记录）；画 0–34 个时间单位 */
  var LOR_H = 0.008, LOR_N = 4250, LOR = [0.506127, 0.506].map(function (x) {
    var s = [x, 1, 1], r = [s[0]], i;
    for (i = 0; i < LOR_N; i++) { s = rk4(s, lorF, LOR_H); r.push(s[0]); }
    return r;
  });
  SB._lor = LOR;

  /* ---------- 镜头 ---------- */
  var T_CH = X(7);                                                 // 数字 → 曲线
  var T11a = C(26, 1) + 0.9, T11b = L(26).s1 - 0.3, T12 = L(27).s0 - 0.5;
  var SHOTS = [
    { img: '01', t0: -9, fade: 0, cam: [                           // 光点之海：从远处的云接第三幕结尾，退到整幅
      [0, 1330, 190, 1.75], [1.0, 1330, 190, 1.72], [C(1, 1) - 0.2, 836, 470.5, 1.0]] },
    { img: '02', t0: C(1, 1) + 0.9, fade: 1.6, glow: [[898, 150, 210, 0.16, 0.08, 2.1, 0]], cam: [   // 气象室：先看窗，再拉开，再靠近计算机和打印纸
      [C(1, 1), 410, 200, 2.0], [C(1, 2) + 0.4, 420, 205, 1.95], [L(2).s0 + 0.6, 836, 470.5, 1.0], [L(3).s0, 836, 470.5, 1.0], [L(3).s1 + 0.8, 1180, 500, 1.5]] },
    { img: '03', t0: X(4), fade: 1.0, kind: 'paper', glow: [[195, 100, 190, 0.2, 0.09, 1.9, 0]], cam: [   // 纸：数字，然后两条曲线
      [X(4) - 0.5, 826, 458, 1.0], [L(8).s1, 826, 452, 1.08]] },
    { img: '05', t0: X(9), fade: 1.0, cam: [                       // 钟表宇宙里的她
      [X(9) - 0.5, 620, 600, 1.45], [L(9).s1 + 0.8, 836, 470.5, 1.0]] },
    { img: '06', t0: X(10), fade: 1.0, kind: 'pend', cam: [        // 两个双摆：从静止到放手，一直到轨迹
      [X(10) - 0.5, 836, 470.5, 1.0], [X(19), 860, 440, 1.07]] },
    { img: '08', t0: X(19), fade: 1.2, kind: 'rain', cam: [        // 窗边的蝴蝶 → 远处的风雨
      [X(19) - 0.6, 330, 640, 2.0], [L(19).s0 + 0.8, 335, 640, 1.95], [C(20, 0) - 0.2, 836, 470.5, 1.0]] },
    { img: '08a', t0: C(20, 0) - 0.3, fade: 1.0, cam: [            // 提前许多年算出的日食
      [C(20, 0) - 0.8, 1390, 190, 1.75], [C(20, 1) + 0.9, 1330, 215, 1.5]] },
    { img: '08', t0: C(20, 1) + 0.4, fade: 1.0, kind: 'rain', cam: [   // 却很难预测几个月后下不下雨
      [C(20, 1) - 0.2, 1240, 395, 1.7], [L(20).s1, 1200, 400, 1.6], [L(22).s1 + 0.6, 960, 440, 1.2]] },
    { img: '06', t0: X(23), fade: 1.0, kind: 'pend', cam: [        // 经典力学的系统里就有混沌
      [X(23) - 0.5, 860, 440, 1.07], [X(24), 880, 430, 1.12]] },
    { img: '05', t0: X(24), fade: 1.0, cam: [                      // 人们曾经抱有的信念
      [X(24) - 0.5, 836, 470.5, 1.0], [L(24).s1 + 0.5, 930, 330, 1.35]] },
    { img: '09', t0: X(25), fade: 1.2, glow: [[764, 330, 120, 0.24, 0.12, 2.3, 0], [412, 178, 60, 0.3, 0.2, 1.3, 0.5]], cam: [   // 门边回头
      [X(25) - 0.6, 836, 470.5, 1.0], [L(25).s1 + 0.6, 1160, 400, 1.38]] },
    { img: '10', t0: X(26) - 0.6, fade: 1.0, glow: [[1360, 420, 120, 0.24, 0.12, 2.3, 0], [752, 132, 64, 0.32, 0.22, 1.3, 0.5]], cam: [   // 开窗放蝶：多花的几分钟
      [X(26) - 1.1, 900, 470, 1.12], [T11a, 640, 330, 1.42]] },
    { img: '11a', t0: T11a, fade: 0.9, kind: 'if', cam: [          // 假想：早几分钟，桥上只有他
      [T11a - 0.45, 836, 470.5, 1.0], [T11b + 0.7, 836, 465, 1.05]] },
    { img: '11b', t0: T11b, fade: 1.4, cam: [                      // 现实：相遇
      [T11b - 0.7, 836, 470.5, 1.05], [T12, 836, 430, 1.2]] },
    { img: '12', t0: T12, fade: 1.0, cam: [                      // 闲聊，那本有金色太阳的书
      [T12 - 0.5, 836, 470.5, 1.0], [C(27, 1), 836, 470.5, 1.02], [L(27).s1 + 1.0, 870, 410, 1.55]] },
    { img: '13', t0: X(28), fade: 1.2, glow: [[757, 300, 120, 0.24, 0.12, 2.3, 0]], cam: [   // 多年后的书桌：她 → 同一本书 → 整幅
      [X(28) - 0.6, 1180, 330, 1.5], [C(28, 1), 1150, 340, 1.45], [C(28, 2) - 0.3, 700, 500, 1.7], [C(28, 2) + 0.6, 700, 500, 1.68], [L(28).s1 + 0.8, 836, 470.5, 1.0]] },
    { img: '14', t0: X(29), fade: 1.2, kind: 'rip', cam: [         // 河面
      [X(29) - 0.6, 836, 470.5, 1.0], [L(29).s1, 780, 480, 1.22]] },
    { img: '11b', t0: C(30, 0) - 0.25, fade: 0.6, cam: [[C(30, 0) - 0.6, 836, 430, 1.25], [C(30, 1), 836, 430, 1.32]] },      // 一次偶然的相遇
    { img: '12', t0: C(30, 1) - 0.25, fade: 0.6, cam: [[C(30, 1) - 0.6, 840, 440, 1.2], [C(30, 2), 850, 430, 1.28]] },       // 一场漫不经心的谈话
    { img: '10', t0: C(30, 2) - 0.25, fade: 0.6, glow: [[752, 132, 64, 0.32, 0.22, 1.3, 0.5]], cam: [[C(30, 2) - 0.6, 700, 380, 1.3], [X(31), 680, 360, 1.38]] },   // 一个临时改变的决定
    { img: '14', t0: X(31), fade: 1.0, kind: 'rip', cam: [         // 涟漪
      [X(31) - 0.5, 750, 500, 1.6], [X(32), 780, 490, 1.3]] },
    { img: '06', t0: X(32), fade: 1.0, kind: 'pend', cam: [        // 人生远比双摆复杂
      [X(32) - 0.5, 880, 430, 1.12], [C(32, 1), 870, 435, 1.08]] },
    { img: '13', t0: C(32, 1) + 0.2, fade: 1.2, glow: [[757, 300, 120, 0.24, 0.12, 2.3, 0]], cam: [   // 不能简单断言
      [C(32, 1) - 0.4, 1060, 380, 1.3], [X(33), 1020, 400, 1.2]] },
    { img: '14', t0: X(33), fade: 1.4, kind: 'rip', cam: [         // 回到河面，最后顺着河往远处看
      [X(33) - 0.7, 780, 490, 1.3], [L(33).s1 + 0.3, 836, 470.5, 1.0], [TL.dur, 1080, 300, 1.45]] }
  ];
  var WARM = '#ffdf9a';

  /* ---------- 03 纸上的数字和曲线 ---------- */
  var NUM = { x0: 574, adv: 72, y1: 330, y2: 560, size: 120, blue: '#1f4458', red: '#a3401f' };
  var CH = { x0: 320, x1: 1340, ymid: 440, ky: 10.5, axisY: 668 };
  function buildPaper(g, df, uid) {
    var q = {}, i, e;
    q.num = el('g', {}, g);
    q.d1 = '0.506127'.split('').map(function (ch, i) {
      return el('text', { x: NUM.x0 + i * NUM.adv, y: NUM.y1, 'text-anchor': 'middle', 'font-size': NUM.size, fill: NUM.blue, text: ch }, q.num);
    });
    q.lab1 = el('text', { x: NUM.x0 - 70, y: NUM.y1 - 22, 'text-anchor': 'end', 'font-size': 44, fill: '#6b5138', text: 'Original' }, q.num);
    q.arrow = el('g', {}, q.num);
    el('path', { d: 'M718,372 L718,440 M700,420 L718,444 L736,420', fill: 'none', stroke: NUM.red, 'stroke-width': 5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, q.arrow);
    el('text', { x: 690, y: 424, 'text-anchor': 'end', 'font-size': 46, fill: NUM.red, text: 'Rounded' }, q.arrow);
    q.d2 = '0.506'.split('').map(function (ch, i) {
      return el('text', { x: NUM.x0 + i * NUM.adv, y: NUM.y2, 'text-anchor': 'middle', 'font-size': NUM.size, fill: NUM.red, text: ch }, q.num);
    });
    q.diff = el('g', {}, q.num);
    el('path', { d: 'M938,352 L938,366 L1114,366 L1114,352', fill: 'none', stroke: NUM.red, 'stroke-width': 4.5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, q.diff);
    el('text', { x: 1090, y: 432, 'text-anchor': 'middle', 'font-size': 46, fill: NUM.red, text: 'Only 0.000127 apart' }, q.diff);

    q.ch = el('g', {}, g);
    el('path', { d: 'M' + (CH.x0 - 14) + ',' + CH.axisY + ' L' + (CH.x1 + 30) + ',' + CH.axisY + ' M' + (CH.x1 + 14) + ',' + (CH.axisY - 12) + ' L' + (CH.x1 + 32) + ',' + CH.axisY + ' L' + (CH.x1 + 14) + ',' + (CH.axisY + 12),
      fill: 'none', stroke: '#8a6b4c', 'stroke-width': 3, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, q.ch);
    el('text', { x: CH.x1 + 30, y: CH.axisY - 26, 'text-anchor': 'end', 'font-size': 40, fill: '#6b5138', text: 'Time' }, q.ch);
    el('line', { x1: 330, y1: 196, x2: 420, y2: 196, stroke: NUM.blue, 'stroke-width': 5, 'stroke-linecap': 'round' }, q.ch);
    el('text', { x: 436, y: 211, 'font-size': 44, fill: NUM.blue, text: '0.506127' }, q.ch);
    el('line', { x1: 800, y1: 196, x2: 890, y2: 196, stroke: NUM.red, 'stroke-width': 5, 'stroke-dasharray': '14 10', 'stroke-linecap': 'round' }, q.ch);
    el('text', { x: 906, y: 211, 'font-size': 44, fill: NUM.red, text: '0.506 (rounded)' }, q.ch);
    var cp = el('clipPath', { id: 'cp' + uid }, df); q.clip = el('rect', { x: CH.x0 - 6, y: 150, width: 0, height: 560 }, cp);
    var cg = el('g', { 'clip-path': 'url(#cp' + uid + ')' }, q.ch);
    q.pts = LOR.map(function (r) { var p = [], k; for (k = 0; k <= LOR_N; k += 5) p.push([CH.x0 + (CH.x1 - CH.x0) * k / LOR_N, CH.ymid - r[k] * CH.ky]); return p; });
    function d(p) { return 'M' + p.map(function (a) { return f1(a[0]) + ',' + f1(a[1]); }).join('L'); }
    el('path', { d: d(q.pts[0]), fill: 'none', stroke: NUM.blue, 'stroke-width': 4.5, 'stroke-linejoin': 'round' }, cg);
    el('path', { d: d(q.pts[1]), fill: 'none', stroke: NUM.red, 'stroke-width': 3.6, 'stroke-dasharray': '13 8', 'stroke-linejoin': 'round' }, cg);
    q.h0 = el('circle', { r: 10, fill: NUM.blue }, q.ch); q.h1 = el('circle', { r: 10, fill: NUM.red }, q.ch);
    return q;
  }
  /* 曲线画到哪了（0–1）：两条先重合；「两次模拟出来的天气变化」时走到刚要分开的地方，「竟然逐渐走向了」时已经明显分开 */
  var CHK = [[C(7, 0) + 0.3, 0], [C(7, 2), 0.47], [C(7, 3), 0.62], [L(7).s1 + 0.6, 1]];
  function chartP(t) {
    var i; if (t <= CHK[0][0]) return 0; if (t >= CHK[3][0]) return 1;
    for (i = 1; t > CHK[i][0]; i++);
    return CHK[i - 1][1] + (CHK[i][1] - CHK[i - 1][1]) * (t - CHK[i - 1][0]) / (CHK[i][0] - CHK[i - 1][0]);
  }
  SB._chartP = chartP;
  function drawPaper(q, t) {
    var i, a = L(4).s0 + 1.8, b = (C(4, 1) + C(4, 2)) / 2 + 0.3, vn = 1 - ss(T_CH - 0.7, T_CH - 0.1, t);
    SB.show(q.num, vn);
    if (vn > 0.004) {
      for (i = 0; i < 8; i++) SB.show(q.d1[i], ss(a + i * 0.16, a + i * 0.16 + 0.18, t));
      SB.show(q.lab1, ss(a, a + 0.6, t));
      SB.show(q.arrow, ss(b - 0.5, b, t));
      for (i = 0; i < 5; i++) SB.show(q.d2[i], ss(b + 0.1 + i * 0.16, b + 0.28 + i * 0.16, t));
      SB.show(q.diff, ss(L(5).s0 + 1.6, L(5).s0 + 2.3, t));
      /* 「127」三个字在说「极其微小的差异」时亮一下 */
      var pulse = ss(L(5).s0 + 1.6, L(5).s0 + 2.1, t) * (1 - ss(L(6).s1, L(6).s1 + 0.6, t));
      for (i = 5; i < 8; i++) q.d1[i].setAttribute('fill', pulse > 0.5 ? NUM.red : NUM.blue);
    }
    var vc = ss(T_CH - 0.1, T_CH + 0.7, t); SB.show(q.ch, vc);
    if (vc > 0.004) {
      var p = chartP(t), n = q.pts[0].length - 1, k = Math.min(n, Math.floor(p * n));
      q.clip.setAttribute('width', f1(6 + (CH.x1 - CH.x0) * p));
      q.h0.setAttribute('cx', f1(q.pts[0][k][0])); q.h0.setAttribute('cy', f1(q.pts[0][k][1]));
      q.h1.setAttribute('cx', f1(q.pts[1][k][0])); q.h1.setAttribute('cy', f1(q.pts[1][k][1]));
      SB.show(q.h0, p > 0 ? 1 : 0); SB.show(q.h1, p > 0 ? 1 : 0);
    }
  }

  /* ---------- 06 两个双摆 ---------- */
  var PD = { X: [612, 1160], Y: 400, L: 135, tail: 1.15, cA: '#f2bd62', cB: '#9fd0ff' };
  var T_TR = L(13).s0 - 0.6;                                       // 尾迹从「渐渐地」之前开始出现
  var T_H0 = C(18, 1), T_H1 = X(19) + 0.6;                         // 第 18 句：放手以来走过的全部轨迹
  function simI(t) { return clamp(Math.round((t - REL) * RATE * HZ), 0, SIMN); }
  function pos(j, i) {
    var a = SW[j][i * 2], b = SW[j][i * 2 + 1], x = PD.X[j], y = PD.Y, Lr = PD.L;
    return [x + Lr * Math.sin(a), y + Lr * Math.cos(a), x + Lr * (Math.sin(a) + Math.sin(b)), y + Lr * (Math.cos(a) + Math.cos(b))];
  }
  SB._pos = pos; SB._simI = simI;
  function buildPend(g, df, uid) {
    var q = { p: [] }, j, rg = el('radialGradient', { id: 'bob' + uid, cx: 0.36, cy: 0.32, r: 0.75 }, df);
    el('stop', { offset: 0, 'stop-color': '#fff4be' }, rg); el('stop', { offset: 0.55, 'stop-color': '#d49037' }, rg); el('stop', { offset: 1, 'stop-color': '#60300f' }, rg);
    q.hist = el('g', {}, g);
    var iH = simI(T_H0);
    q.hp = [0, 1].map(function (j) {
      var d = '', i, p;
      for (i = 0; i <= iH; i += 3) { p = pos(j, i); d += (i ? 'L' : 'M') + f1(p[2]) + ',' + f1(p[3]); }
      return el('path', { d: d, fill: 'none', stroke: j ? PD.cB : PD.cA, 'stroke-width': 2.4, 'stroke-linejoin': 'round', opacity: 0.75 }, q.hist);
    });
    for (j = 0; j < 2; j++) {
      var o = {}, x = PD.X[j];
      el('line', { x1: x, y1: 0, x2: x, y2: PD.Y, stroke: '#987342', 'stroke-width': 4 }, g);
      el('line', { x1: x - 62, y1: PD.Y, x2: x + 62, y2: PD.Y, stroke: '#917148', 'stroke-width': 7, 'stroke-linecap': 'round' }, g);
      o.tr = el('path', { fill: 'none', stroke: j ? PD.cB : PD.cA, 'stroke-width': 4, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', opacity: 0.85 }, g);
      o.r0 = el('path', { fill: 'none', stroke: '#935528', 'stroke-width': 12, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, g);
      o.r1 = el('path', { fill: 'none', stroke: '#ffd78a', 'stroke-width': 6, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, g);
      o.b = [0, 1, 2].map(function () { return el('circle', { r: 17, fill: 'url(#bob' + uid + ')', stroke: '#f7cb76', 'stroke-width': 1.8 }, g); });
      o.b[0].setAttribute('cx', x); o.b[0].setAttribute('cy', PD.Y); o.b[0].setAttribute('r', 13);
      o.lab = el('text', { x: x, y: 690, 'text-anchor': 'middle', 'font-size': 50, fill: '#f4dbaa', text: j ? '120.1°' : '120.0°' }, g);
      q.p.push(o);
    }
    return q;
  }
  function drawPend(q, t) {
    var i = simI(t), j, o, p, d, k, i0, pk;
    var vt = ss(T_TR, T_TR + 1.2, t), vl = ss(C(11, 0) + 0.2, C(11, 0) + 0.9, t) * (1 - ss(REL + 1.2, REL + 2.2, t));
    SB.show(q.hist, 0.8 * ss(T_H0, T_H0 + 2.0, t) * (1 - ss(T_H1 - 0.2, T_H1 + 0.4, t)));
    for (j = 0; j < 2; j++) {
      o = q.p[j]; p = pos(j, i);
      d = 'M' + PD.X[j] + ',' + PD.Y + 'L' + f1(p[0]) + ',' + f1(p[1]) + 'L' + f1(p[2]) + ',' + f1(p[3]);
      o.r0.setAttribute('d', d); o.r1.setAttribute('d', d);
      o.b[1].setAttribute('cx', f1(p[0])); o.b[1].setAttribute('cy', f1(p[1]));
      o.b[2].setAttribute('cx', f1(p[2])); o.b[2].setAttribute('cy', f1(p[3]));
      SB.show(o.lab, vl); SB.show(o.tr, vt);
      if (vt > 0.004) {
        i0 = Math.max(0, i - Math.round(PD.tail * HZ)); d = '';
        for (k = i0; k <= i; k += 2) { pk = pos(j, k); d += (d ? 'L' : 'M') + f1(pk[2]) + ',' + f1(pk[3]); }
        o.tr.setAttribute('d', d || 'M0,0');
      }
    }
  }

  /* ---------- 08 雨丝 ---------- */
  function buildRain(g) {
    var r = SB.rng(4127), q = [], i, e;
    for (i = 0; i < 90; i++) {
      e = el('line', { stroke: '#d3e2f6', 'stroke-width': 1.8, 'stroke-linecap': 'round' }, g);
      e._x = 900 + r() * 770; e._ph = r(); e._sp = 0.55 + r() * 0.35; e._len = 34 + r() * 26; e._y0 = 285 + r() * 40; e._a = 0.25 + r() * 0.35;
      q.push(e);
    }
    return q;
  }
  function drawRain(q, t) {
    var i, e, u, x, y;
    for (i = 0; i < q.length; i++) {
      e = q[i]; u = (e._ph + t * e._sp) % 1; y = e._y0 + u * 190; x = e._x - u * 48;
      e.setAttribute('x1', f1(x)); e.setAttribute('y1', f1(y)); e.setAttribute('x2', f1(x - e._len * 0.25)); e.setAttribute('y2', f1(y + e._len));
      e.setAttribute('opacity', f1(e._a * Math.sin(PI * u) * 10) / 10);
    }
  }

  /* ---------- 14 涟漪 ---------- */
  var RIP = { cx: 745, cy: 498, R: 330, k: 0.41, n: 5, T: 7.5 };
  function buildRip(g) {
    var q = [], i, e;
    for (i = 0; i < RIP.n; i++) { e = el('ellipse', { cx: RIP.cx, cy: RIP.cy, fill: 'none', stroke: '#ffe2a0', 'stroke-width': 2.6 }, g); e.style.mixBlendMode = 'screen'; q.push(e); }
    return q;
  }
  function drawRip(q, t) {
    var i, u, r;
    for (i = 0; i < q.length; i++) {
      u = (t / RIP.T + i / q.length) % 1; r = 14 + u * RIP.R;
      q[i].setAttribute('rx', f1(r)); q[i].setAttribute('ry', f1(r * RIP.k));
      q[i].setAttribute('opacity', Math.round(0.62 * Math.pow(Math.sin(PI * u), 0.8) * 100) / 100);
    }
  }

  function camAt(ks, t) {
    var a, b, u, i;
    if (t <= ks[0][0]) a = b = ks[0], u = 0;
    else if (t >= ks[ks.length - 1][0]) a = b = ks[ks.length - 1], u = 0;
    else { i = 1; while (t > ks[i][0]) i++; a = ks[i - 1]; b = ks[i]; u = ss(a[0], b[0], t); }
    var s = Math.exp(Math.log(a[3]) + (Math.log(b[3]) - Math.log(a[3])) * u);     // 倍数按比例变，推拉才匀
    var cx = a[1] + (b[1] - a[1]) * u, cy = a[2] + (b[2] - a[2]) * u;
    return [clamp(cx, W / 2 / s, W - W / 2 / s), clamp(cy, H / 2 / s, H - H / 2 / s), s];
  }
  SB._shots = SHOTS; SB._camAt = camAt;

  SB.build = function (svg) {
    var df = el('defs', {}, svg), seen = {};
    el('rect', { width: 1920, height: 1080, fill: '#0d1424' }, svg);
    SHOTS.forEach(function (s, i) {
      s.end = i + 1 < SHOTS.length ? SHOTS[i + 1].t0 + SHOTS[i + 1].fade / 2 : TL.dur + 1;
      s.g = el('g', {}, svg); s.g.style.display = 'none'; s._hid = 1;
      s.cg = el('g', {}, s.g);
      el('image', { href: 'img/' + s.img + '.jpg', width: W, height: H, preserveAspectRatio: 'none' }, s.cg);
      s.gl = (s.glow || []).map(function (q, j) {
        var id = 'gl' + i + '_' + j, c = q[7] || WARM, rg = el('radialGradient', { id: id }, df);
        el('stop', { offset: 0, 'stop-color': c, 'stop-opacity': 1 }, rg); el('stop', { offset: 0.45, 'stop-color': c, 'stop-opacity': 0.42 }, rg); el('stop', { offset: 1, 'stop-color': c, 'stop-opacity': 0 }, rg);
        var e = el('circle', { cx: q[0], cy: q[1], r: q[2], fill: 'url(#' + id + ')' }, s.cg); e.style.mixBlendMode = 'screen'; e._q = q; return e;
      });
      var og = el('g', {}, s.cg);
      if (s.kind === 'paper') s.q = buildPaper(og, df, i);
      if (s.kind === 'pend') s.q = buildPend(og, df, i);
      if (s.kind === 'rain') s.q = buildRain(og);
      if (s.kind === 'rip') s.q = buildRip(og);
      if (s.kind === 'if') s.q = el('text', { x: 500, y: 300, 'text-anchor': 'middle', 'font-size': 42, fill: '#fff6e0', stroke: '#22365a', 'stroke-width': 7, 'stroke-linejoin': 'round', 'paint-order': 'stroke', text: 'What if she had left a little earlier?' }, og);
      if (!seen[s.img]) { seen[s.img] = 1; (new Image()).src = 'img/' + s.img + '.jpg'; }      // 先把图取回来，换画时不等
    });
    G.veil = el('rect', { width: 1920, height: 1080, fill: '#0a1020' }, svg);
  };

  SB.render = function (t) {
    var i, j, s, e, q, c, v;
    for (i = 0; i < SHOTS.length; i++) {
      s = SHOTS[i];
      v = t >= s.end ? 0 : (s.fade ? ss(s.t0 - s.fade / 2, s.t0 + s.fade / 2, t) : (t >= s.t0 ? 1 : 0));
      SB.show(s.g, v); if (v <= 0.004) continue;
      c = camAt(s.cam, t);
      tf(s.cg, 'translate(' + f1(960 - c[0] * c[2] * K) + ',' + f1(540 - c[1] * c[2] * K) + ') scale(' + Math.round(c[2] * K * 10000) / 10000 + ')');
      for (j = 0; j < s.gl.length; j++) { e = s.gl[j]; q = e._q; SB.show(e, q[3] + q[4] * Math.sin(2 * PI * t / q[5] + q[6])); }
      if (s.kind === 'paper') drawPaper(s.q, t);
      else if (s.kind === 'pend') drawPend(s.q, t);
      else if (s.kind === 'rain') drawRain(s.q, t);
      else if (s.kind === 'rip') drawRip(s.q, t);
      else if (s.kind === 'if') SB.show(s.q, ss(T11a + 0.3, T11a + 0.9, t));
    }
    SB.show(G.veil, Math.max(1 - ss(0, 1.1, t), ss(TL.dur - 1.4, TL.dur - 0.1, t)));       // 开头从暗处亮起，结尾收暗
  };
})();
