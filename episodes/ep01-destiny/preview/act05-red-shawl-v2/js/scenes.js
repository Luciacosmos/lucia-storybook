/* 第五幕 · 上帝掷的是灌了铅的骰子（EP01）红披肩女子绘本版，有配音 · v2（提灯一镜：近景 06a → 远景 06 → 回到 06a 的苹果）
   原画整张原样使用，只动镜头（推拉、平移）和切换。程序加上去的有四样：
   ① 画笔段落（分镜 03–06）：米色纸上的墨线图，一支钢笔尖一笔笔画出来（画稿在 js/paper-data.js，由 build/paper.py 生成）；
   ② 鸟群（分镜 10、11）：三条邻近规则算出来的，固定起点，整段预先算好；
   ③ 分镜 11 里那一秒多的双摆（和第四幕同一套式子）；
   ④ 提灯的夜色和光圈（分镜 12）。另有台灯、油灯上很淡的呼吸光。
   每一帧只由时间 t 算出来：暂停、拖动、重播、跳到任意一秒，都和从头播到那里一样。
   原画坐标是 1672×941；画笔段落的坐标是 1920×1080。镜头关键帧 [时刻, 中心x, 中心y, 倍数]，贴边时自动收回来。 */
(function () {
  'use strict';
  var SB = window.SB, el = SB.el, ss = SB.ss, clamp = SB.clamp, tf = SB.tf, f1 = SB.f1, PI = Math.PI;
  var TL = window.TIMELINE, PD = window.PAPER, W = 1672, H = 941, K = 1920 / W, G = {};
  function L(k) { return TL.shots[k - 1]; }                       // 第 k 句旁白：n0 n1 录音起止，s0 s1 人声起止
  function C(k, j) { return L(k).cues[j].t0; }                    // 第 k 句的第 j 条字幕什么时候出（j 从 0 数）
  function X(k) { return (L(k - 1).s1 + L(k).s0) / 2; }           // 第 k 句之前的换画时刻（前后两句人声的正中）
  function pin(t, px, py, sx, sy, s) { return [t, px - (sx - 960) / (s * K), py - (sy - 540) / (s * K), s]; }   // 让原画上的 (px,py) 落在屏幕 (sx,sy)
  function full(t) { return [t, 836, 470.5, 1.0]; }
  var WARM = '#ffdf9a', INK = '#1E2A45';

  /* ---------- 镜头表 ---------- */
  var DIE8 = [583, 708], DIE1 = [790, 445], P1 = [907, 620], P2 = [560, 440];   // 第三幕 08 的骰子、新画 01 的骰子；两次对位的屏幕位置
  var T02 = X(2), T03 = X(5), T07 = X(12), T08 = X(14), T09 = X(16), T10 = X(17), T11 = X(18), T12 = X(19);
  var Q1 = C(18, 1) - 0.15, Q2 = C(18, 2) - 0.1, Q3 = C(18, 3) - 0.1;           // 快切：概率 / 混沌 / 复杂性
  var TB = C(20, 1) + 0.6, TC = L(21).s1 + 1.8;                                  // 近景 → 远景；远景 → 回到近景的苹果
  var APPLE = [835, 720], APS = [1190, 770];                                      // 06a 草里的苹果；结尾它在屏幕上的位置（第六幕开头从这里接）
  var RS1 = [[T12 + 0.2, 10], [L(19).s0 + 0.6, 190], [L(19).s1, 470], [TB, 540], [L(20).s1, 585], [L(21).s1, 610], [TL.dur, 615]];
  var RS2 = [[TC - 1.3, 610], [TC + 1.6, 520], [TL.dur, 455]];
  var SHOTS = [
    { img: 'r14', t0: 0, fade: 0, cam: [[0, 1080, 300, 1.45], [5, 1080, 300, 1.5]] },                     // 第四幕结尾的河面
    { img: 'e08', t0: 2.3, fade: 2.2, glow: [[300, 300, 190, 0.2, 0.1, 2.6, 0]], cam: [                   // 01 爱因斯坦桌上的骰子
      full(1.0), [C(1, 1), 836, 470.5, 1.03], pin(L(1).s1 - 0.6, DIE8[0], DIE8[1], P1[0], P1[1], 2.17), pin(T02 + 1, DIE8[0], DIE8[1], P1[0], P1[1], 2.17)] },
    { img: '01', t0: T02, fade: 1.3, glow: [[340, 110, 210, 0.2, 0.1, 2.6, 0]], cam: [                    // 02 手心里的骰子
      pin(T02 - 0.7, DIE1[0], DIE1[1], P1[0], P1[1], 1.25), pin(L(2).s0, DIE1[0], DIE1[1], P1[0], P1[1], 1.25), full(C(2, 1) + 1.6),
      [L(3).s0, 836, 470.5, 1.0], [L(3).s1 + 0.3, 800, 460, 1.22], [L(4).s0, 800, 460, 1.24], pin(L(4).s1 + 0.7, DIE1[0], DIE1[1], P2[0], P2[1], 1.74)] },
    { kind: 'paper', t0: T03, fade: 1.1 },                                                                // 03–06 画笔
    { img: '02', t0: T07, fade: 1.4, glow: [[660, 285, 150, 0.22, 0.12, 2.3, 0]], cam: [                  // 07 只是一个比喻
      [T07 - 0.7, 830, 560, 1.85], [C(12, 1) + 0.6, 836, 470.5, 1.0], [L(13).s0 - 0.2, 836, 470.5, 1.0], [L(13).s1 + 0.9, 985, 430, 1.5]] },
    { img: '03', t0: T08, fade: 1.4, cam: [                                                               // 08 两者之间
      [T08 - 0.7, 330, 300, 1.7], [C(14, 1) + 0.9, 340, 300, 1.66], [C(14, 2) + 0.2, 800, 430, 1.5], [L(14).s1 + 0.9, 836, 470.5, 1.0],
      [C(15, 0) + 0.6, 836, 470.5, 1.0], [C(15, 1) + 0.3, 640, 440, 1.32], [T09, 1040, 420, 1.32]] },
    { img: '04', t0: T09, fade: 1.2, glow: [[826, 150, 150, 0.22, 0.12, 2.3, 0]], cam: [                  // 09 拆开的钟
      [T09 - 0.6, 890, 520, 1.3], [C(16, 1) - 0.3, 880, 520, 1.36], [C(16, 2) - 0.2, 480, 320, 1.8], [C(16, 2) + 0.5, 485, 320, 1.8], [L(16).s1 + 0.2, 1340, 460, 1.55], [T10, 1345, 458, 1.6]] },
    { img: '05', t0: T10, fade: 1.6, kind: 'birds' },                                                     // 10 鸟群
    { img: 'g07', t0: T11, fade: 0.3, cam: [[T11 - 0.2, 900, 400, 1.12], [Q1, 930, 360, 1.2]] },          // 11 确定性的规律
    { img: 's10', t0: Q1, fade: 0.3, cam: [[Q1 - 0.2, 836, 470.5, 1.0], [Q2, 860, 430, 1.07]] },          //    概率
    { img: 'p06', t0: Q2, fade: 0.3, kind: 'pend', cam: [[Q2 - 0.2, 860, 440, 1.07], [Q3, 870, 435, 1.1]] },   // 混沌
    { img: '05', t0: Q3, fade: 0.3, kind: 'birds2', cam: [full(Q3 - 0.2), [T12, 836, 440, 1.06]] },       //    复杂性与动态演化
    /* 12 提灯（v2）：近景 06a（灯亮起）→ 远景 06（拉开，露出更大的夜）→ 回到 06a，灯光落在草里那颗苹果上。
       两幅换画时提灯钉在屏幕同一点，光圈按屏幕上的大小连续（rs，1920 画面里的像素）。06a 最多放大 1.5 倍。 */
    { img: '06a', t0: T12, fade: 1.6, kind: 'lamp', lp: [745, 410], wick: [770, 530], grow: 1, rs: RS1, cam: [
      [T12 - 1.1, 760, 418, 1.3], [L(19).s1, 772, 432, 1.17], [TB - 0.4, 836, 470.5, 1.0], [TB + 1.5, 836, 470.5, 1.0]] },
    { img: '06', t0: TB, fade: 2.6, kind: 'lamp', lp: [545, 566], wick: [562, 648], rs: RS1, cam: [
      pin(TB - 1.3, 562, 648, 884.2, 608.3, 1.5), pin(TB + 1.3, 562, 648, 884.2, 608.3, 1.42), full(L(20).s1 + 1.4), full(TC - 1.3), [TC + 1.3, 640, 600, 1.3]] },
    { img: '06a', t0: TC, fade: 2.6, kind: 'lamp', lp: [800, 640], wick: [770, 530], rs: RS2, cam: [
      pin(TC - 1.3, APPLE[0], APPLE[1], APS[0], APS[1], 1.32), pin(TC + 2.6, APPLE[0], APPLE[1], APS[0], APS[1], 1.5), pin(TL.dur, APPLE[0], APPLE[1], APS[0], APS[1], 1.5)] }
  ];

  /* ---------- 画笔段落 ---------- */
  /* 每一步什么时候画：[开始, 画完] */
  var T04 = X(7), T05 = X(8), T06 = X(11), i;
  var ST = {
    a: { on: [T03 - 0.6, T04], steps: { die: [T03 + 0.4, L(5).s1 + 0.3], row: [L(6).s0, C(6, 1) + 0.6], eq: [L(6).s1 - 0.5, L(6).s1 + 0.4] } },
    b: { on: [T04, T05], steps: { wire: [T04 + 0.3, L(7).s0 + 2.4], lead: [C(7, 1) - 1.9, C(7, 1) - 0.3], cg: [C(7, 1) + 0.5, C(7, 1) + 1.9] } },
    c: { on: [T05, T06], steps: { toss: [T05 + 0.3, L(8).s1 - 0.4], row: [L(8).s1 - 0.2, L(9).s0 + 0.9], toss2: [C(10, 0) + 0.2, C(10, 1) + 0.6], contour: [C(10, 3) + 0.2, L(10).s1 - 0.2] } },
    d: { on: [T06, T07 + 1], steps: { row: [T06 + 0.3, L(11).s0 + 1.4], contour: [C(11, 1) + 2.0, C(11, 2) - 0.3], mag: [C(11, 2) + 0.1, C(11, 2) + 1.0] } }
  };
  for (i = 0; i < 6; i++) {
    var a0 = C(6, 2) + 0.2, a1 = L(6).s1 - 0.6, b0 = L(9).s0 + 1.0, b1 = L(9).s1 - 0.2;
    ST.a.steps['bar' + i] = [a0 + (a1 - a0) * i / 6, a0 + (a1 - a0) * (i + 1) / 6];
    ST.c.steps['bar' + i] = [b0 + (b1 - b0) * i / 6, b0 + (b1 - b0) * (i + 1) / 6];
  }
  var TILT = [C(7, 1) + 1.5, L(7).s1 + 0.2];                       // 「重量分布就会发生变化」：线框歪过去
  var THR = [L(11).s0 + 0.9, C(11, 2) + 0.6];                      // 掷 150 次：从慢到快
  var MAG = [C(11, 2) + 1.0, L(11).s1 + 0.2];                      // 放大镜移到最高的一堆
  function buildPaper(g, df) {
    var q = { sc: {} }, rg = el('radialGradient', { id: 'pvig', cx: 0.5, cy: 0.46, r: 0.78 }, df);
    el('stop', { offset: 0.55, 'stop-color': '#7a5a28', 'stop-opacity': 0 }, rg); el('stop', { offset: 1, 'stop-color': '#7a5a28', 'stop-opacity': 0.3 }, rg);
    el('rect', { width: 1920, height: 1080, fill: '#EDE2C8' }, g);
    el('rect', { width: 1920, height: 1080, fill: 'url(#pvig)' }, g);
    q.pg = el('g', {}, g);
    ['a', 'b', 'c', 'd'].forEach(function (id) {
      var sc = { g: el('g', {}, q.pg), steps: [] }; sc.in = el('g', {}, sc.g);
      PD[id].steps.forEach(function (sp) {
        var o = { key: sp[0], g: el('g', {}, sc.in), els: [], win: ST[id].steps[sp[0]], tot: 0 };
        sp[1].forEach(function (d) {
          var at = { d: d.d, fill: d.f, stroke: d.s, 'stroke-width': d.w, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' };
          if (d.dash) at['stroke-dasharray'] = '5 13'; else at.pathLength = 1;
          var e = el('path', at, o.g), len = e.getTotalLength(), n = clamp(Math.round(len / 14), 2, 50), k, pt;
          e._dash = d.dash; e._fill = d.f !== 'none'; e._w = Math.max(len, 46); e._pts = [];
          for (k = 0; k <= n; k++) { pt = e.getPointAtLength(len * k / n); e._pts.push([pt.x, pt.y]); }
          o.tot += e._w; o.els.push(e);
        });
        sc.steps.push(o);
      });
      q.sc[id] = sc;
    });
    /* 06：150 颗小骰子 */
    var D = PD.d, c = D.cell - 6;
    q.thr = D.throws.map(function (th, k) {
      var e = el('rect', { x: -c / 2, y: -c / 2, width: c, height: c, rx: 5, fill: '#F6EFDD', stroke: INK, 'stroke-width': 3 }, null);
      q.sc.d.in.insertBefore(e, q.sc.d.steps[1].g);
      e._t = THR[0] + (THR[1] - THR[0]) * Math.pow(k / (D.throws.length - 1), 0.5); e._x = th[1]; e._y = th[2]; return e;
    });
    q.mag = q.sc.d.steps[2].g;
    q.pen = el('image', { href: 'img/pen-tip.png', width: 404, height: 506 }, g);
    return q;
  }
  function drawPaper(q, t) {
    var ids = ['a', 'b', 'c', 'd'], n, j, k, sc, o, e, p, u, acc, qe, pen = null, pv = 0, on;
    for (n = 0; n < 4; n++) {
      sc = q.sc[ids[n]]; on = ST[ids[n]].on;
      var v = ss(on[0], on[0] + 0.5, t) * (1 - ss(on[1] - 0.5, on[1], t));
      if (ids[n] === 'a') v = 1 - ss(on[1] - 0.5, on[1], t);
      if (ids[n] === 'd') v = ss(on[0], on[0] + 0.5, t);
      SB.show(sc.g, v); if (v <= 0.004) continue;
      for (j = 0; j < sc.steps.length; j++) {
        o = sc.steps[j]; p = clamp((t - o.win[0]) / (o.win[1] - o.win[0]));
        acc = 0;
        for (k = 0; k < o.els.length; k++) {
          e = o.els[k]; qe = clamp((p * o.tot - acc) / e._w); acc += e._w;
          if (e._dash) SB.show(e, qe); else SB.drawTo(e, qe);
          if (e._fill) { u = Math.round(ss(0.45, 1, qe) * 100) / 100; if (e._fo !== u) { e.setAttribute('fill-opacity', u); e._fo = u; } }
          if (qe > 0 && qe < 1 && p < 1) { u = qe * (e._pts.length - 1); var i0 = Math.floor(u), fr = u - i0, A = e._pts[i0], B = e._pts[Math.min(i0 + 1, e._pts.length - 1)]; pen = [A[0] + (B[0] - A[0]) * fr, A[1] + (B[1] - A[1]) * fr, ids[n], o]; }
        }
        if (p > 0 && p < 1) pv = Math.max(pv, Math.min(ss(0, 0.06, p), 1 - ss(0.97, 1, p)));
      }
    }
    /* 04：线框歪向灌了铅的一角 */
    var pvt = PD.b.pivot; tf(q.sc.b.in, 'rotate(' + f1(11 * ss(TILT[0], TILT[1], t) * 10) / 10 + ',' + pvt[0] + ',' + pvt[1] + ')');
    /* 05：半空里的骰子轻轻晃 */
    tf(q.sc.c.steps[1].g, 'rotate(' + f1(Math.sin(t * 2.1) * 50) / 10 + ',565,205)');
    /* 06：小骰子一颗颗落下 */
    if (q.sc.d.g._hid === 0) {
      for (k = 0; k < q.thr.length; k++) {
        e = q.thr[k]; u = clamp((t - e._t) / 0.38);
        SB.show(e, u > 0 ? Math.min(1, u * 3) : 0);
        if (u > 0) tf(e, 'translate(' + e._x + ',' + f1(e._y - 300 * (1 - u) * (1 - u)) + ')');
      }
      var m0 = [330, 300], m1 = PD.d.magTo, mu = ss(MAG[0], MAG[1], t);
      tf(q.mag, 'translate(' + f1(m0[0] + (m1[0] - m0[0]) * mu) + ',' + f1(m0[1] + (m1[1] - m0[1]) * mu) + ')');
    }
    if (pen && pen[2] === 'd' && pen[3].key === 'mag') { pen[0] += 330; pen[1] += 300; }
    if (pen && pen[2] === 'b') { var an = 11 * ss(TILT[0], TILT[1], t) * PI / 180, dx = pen[0] - pvt[0], dy = pen[1] - pvt[1]; pen[0] = pvt[0] + dx * Math.cos(an) - dy * Math.sin(an); pen[1] = pvt[1] + dx * Math.sin(an) + dy * Math.cos(an); }
    SB.show(q.pen, pen ? pv : 0);
    if (pen) tf(q.pen, 'translate(' + f1(pen[0] - 3) + ',' + f1(pen[1] - 3) + ')');
    /* 结尾：纸面缩小一点，像退成本子上的一页 */
    var z = 1 - 0.2 * ss(T07 - 0.9, T07 + 0.7, t);
    tf(q.pg, 'translate(' + f1(960 * (1 - z)) + ',' + f1(500 * (1 - z)) + ') scale(' + Math.round(z * 1000) / 1000 + ')');
  }

  /* ---------- 鸟群：靠拢、对齐、避让三条邻近规则；固定起点，整段先算好 ---------- */
  var BD = { n: 150, hz: 30, t0: T10 - 1.6, t1: T12 + 1.6, cx: 860, cy: 300, a: 640, b: 215 };
  var FL = (function () {
    var r = SB.rng(505), n = BD.n, steps = Math.ceil((BD.t1 - BD.t0) * BD.hz) + 2, dt = 1 / BD.hz, i, j, s;
    var x = new Float32Array(n), y = new Float32Array(n), u = new Float32Array(n), v = new Float32Array(n), out = new Float32Array(steps * n * 4);
    for (i = 0; i < n; i++) {
      var gk = i % 2, ang = (r() - 0.5) * 1.2 + [0.15, -0.35][gk];
      x[i] = [250, 430][gk] + (r() - 0.5) * 330; y[i] = [360, 190][gk] + (r() - 0.5) * 200;
      u[i] = Math.cos(ang) * 100; v[i] = Math.sin(ang) * 100;
    }
    x[0] = 760; y[0] = 300; u[0] = 64; v[0] = -6;
    for (s = 0; s < steps; s++) {
      for (i = 0; i < n; i++) { var o = (s * n + i) * 4; out[o] = x[i]; out[o + 1] = y[i]; out[o + 2] = u[i]; out[o + 3] = v[i]; }
      var nu = new Float32Array(n), nv = new Float32Array(n);
      for (i = 0; i < n; i++) {
        var cx = 0, cy = 0, au = 0, av = 0, sx = 0, sy = 0, c = 0;
        for (j = 0; j < n; j++) {
          if (j === i) continue;
          var dx = x[j] - x[i], dy = y[j] - y[i], d2 = dx * dx + dy * dy;
          if (d2 < 12100) { c++; cx += dx; cy += dy; au += u[j]; av += v[j]; if (d2 < 2116) { var d = Math.sqrt(d2) + 0.01; sx -= dx / d * (46 - d); sy -= dy / d * (46 - d); } }
        }
        var ax = 0, ay = 0;
        if (c) { ax += cx / c * 0.2 + (au / c - u[i]) * 0.9 + sx * 1.5; ay += cy / c * 0.2 + (av / c - v[i]) * 0.9 + sy * 1.5; }
        var ex = (x[i] - BD.cx) / BD.a, ey = (y[i] - BD.cy) / BD.b, rr = Math.sqrt(ex * ex + ey * ey);
        if (rr > 0.78) { ax -= ex / rr * (rr - 0.78) * 520; ay -= ey / rr * (rr - 0.78) * 420; }
        ax += (r() - 0.5) * 90; ay += (r() - 0.5) * 90;
        var uu = u[i] + ax * dt, vv = v[i] + ay * dt, sp = Math.sqrt(uu * uu + vv * vv) + 0.001, lim = clamp(sp, 62, 118);
        nu[i] = uu / sp * lim; nv[i] = vv / sp * lim;
      }
      for (i = 0; i < n; i++) { u[i] = nu[i]; v[i] = nv[i]; x[i] += u[i] * dt; y[i] += v[i] * dt; }
    }
    return { d: out, steps: steps };
  })();
  function bird(t, i) {                                              // → [x, y, 方向]，两步之间线性过渡
    var f = clamp((t - BD.t0) * BD.hz, 0, FL.steps - 1.001), s = Math.floor(f), fr = f - s, o = (s * BD.n + i) * 4, p = o + BD.n * 4, d = FL.d;
    return [d[o] + (d[p] - d[o]) * fr, d[o + 1] + (d[p + 1] - d[o + 1]) * fr, Math.atan2(d[o + 3], d[o + 2])];
  }
  SB._bird = bird;
  function buildBirds(g) {
    var q = [], i, e, r = SB.rng(77);
    for (i = 0; i < BD.n; i++) {
      e = el('path', { d: 'M-10,-2.5 Q-5,-6 0,0 Q5,-6 10,-2.5', fill: 'none', stroke: i ? '#f0dfb8' : '#ffd27a', 'stroke-width': i ? 2.1 : 2.8, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, g);
      e._ph = r() * 6.28; e._sz = 0.85 + r() * 0.4; q.push(e);
    }
    return q;
  }
  function drawBirds(q, t, k) {                                       // k：鸟的大小。镜头拉远时画大一点，手机上才看得见
    for (var i = 0; i < q.length; i++) {
      var b = bird(t, i), e = q[i], fl = 0.2 + 0.8 * Math.cos(t * 10 + e._ph), cs = Math.cos(b[2]), tilt = clamp(Math.sin(b[2]) * 28, -28, 28) * (cs < 0 ? -1 : 1);
      e.setAttribute('transform', 'translate(' + f1(b[0]) + ',' + f1(b[1]) + ') rotate(' + f1(tilt) + ') scale(' + Math.round(e._sz * k * 100) / 100 + ',' + Math.round(e._sz * k * fl * 100) / 100 + ')');
    }
  }
  /* 分镜 10 的镜头：先只跟着一只 → 看见它身边的几只 → 整群 */
  function camBirds(t) {
    var b = bird(t, 0), a = ss(C(17, 2) - 0.2, C(17, 3) - 0.3, t), c = ss(C(17, 3), C(17, 4) + 0.4, t);
    var s = Math.exp(Math.log(2.7) * (1 - a) + Math.log(1.65) * a); s = Math.exp(Math.log(s) * (1 - c));
    var cx = b[0] + (836 - b[0]) * c, cy = b[1] + (470.5 - b[1]) * c;
    return [clamp(cx, W / 2 / s, W - W / 2 / s), clamp(cy, H / 2 / s, H - H / 2 / s), s];
  }

  /* ---------- 分镜 11 的双摆：和第四幕同一套式子（等长等质量无阻尼，上杆 120° / 120.1°，下杆 −10°），取放手后第 9 秒起的一小段 ---------- */
  var PN = { X: [612, 1160], Y: 400, L: 135, hz: 300, from: 9, rate: 0.8 };
  var SW = (function () {
    function f(q) { var a = q[0], b = q[1], u = q[2], v = q[3], d = a - b, D = 3 - Math.cos(2 * d), g = 9.81;
      return [u, v, (-3 * g * Math.sin(a) - g * Math.sin(a - 2 * b) - 2 * Math.sin(d) * (v * v + u * u * Math.cos(d))) / D, 2 * Math.sin(d) * (2 * u * u + 2 * g * Math.cos(a) + v * v * Math.cos(d)) / D]; }
    function rk(s, h) { function add(p, m) { return s.map(function (x, i) { return x + p[i] * m; }); } var a = f(s), b = f(add(a, h / 2)), c = f(add(b, h / 2)), d = f(add(c, h)); return s.map(function (x, i) { return x + h * (a[i] + 2 * b[i] + 2 * c[i] + d[i]) / 6; }); }
    var N = 14 * PN.hz;
    return [120, 120.1].map(function (deg) { var s = [deg * PI / 180, -10 * PI / 180, 0, 0], o = new Float32Array((N + 1) * 2), i; for (i = 0; i <= N; i++) { o[i * 2] = s[0]; o[i * 2 + 1] = s[1]; s = rk(s, 1 / PN.hz); } return o; });
  })();
  function ppos(j, i) { var a = SW[j][i * 2], b = SW[j][i * 2 + 1]; return [PN.X[j] + PN.L * Math.sin(a), PN.Y + PN.L * Math.cos(a), PN.X[j] + PN.L * (Math.sin(a) + Math.sin(b)), PN.Y + PN.L * (Math.cos(a) + Math.cos(b))]; }
  function buildPend(g, df) {
    var q = [], j, rg = el('radialGradient', { id: 'bob5', cx: 0.36, cy: 0.32, r: 0.75 }, df);
    el('stop', { offset: 0, 'stop-color': '#fff4be' }, rg); el('stop', { offset: 0.55, 'stop-color': '#d49037' }, rg); el('stop', { offset: 1, 'stop-color': '#60300f' }, rg);
    for (j = 0; j < 2; j++) {
      var o = {}, x = PN.X[j];
      el('line', { x1: x, y1: 0, x2: x, y2: PN.Y, stroke: '#987342', 'stroke-width': 4 }, g);
      el('line', { x1: x - 62, y1: PN.Y, x2: x + 62, y2: PN.Y, stroke: '#917148', 'stroke-width': 7, 'stroke-linecap': 'round' }, g);
      o.tr = el('path', { fill: 'none', stroke: j ? '#9fd0ff' : '#f2bd62', 'stroke-width': 4, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', opacity: 0.85 }, g);
      o.r0 = el('path', { fill: 'none', stroke: '#935528', 'stroke-width': 12, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, g);
      o.r1 = el('path', { fill: 'none', stroke: '#ffd78a', 'stroke-width': 6, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, g);
      el('circle', { cx: x, cy: PN.Y, r: 13, fill: 'url(#bob5)', stroke: '#f7cb76', 'stroke-width': 1.8 }, g);
      o.b = [0, 1].map(function () { return el('circle', { r: 17, fill: 'url(#bob5)', stroke: '#f7cb76', 'stroke-width': 1.8 }, g); });
      q.push(o);
    }
    return q;
  }
  function drawPend(q, t) {
    var i = clamp(Math.round((PN.from + (t - Q2) * PN.rate) * PN.hz), 0, 14 * PN.hz), j, k, o, p, d, pk;
    for (j = 0; j < 2; j++) {
      o = q[j]; p = ppos(j, i); d = 'M' + PN.X[j] + ',' + PN.Y + 'L' + f1(p[0]) + ',' + f1(p[1]) + 'L' + f1(p[2]) + ',' + f1(p[3]);
      o.r0.setAttribute('d', d); o.r1.setAttribute('d', d);
      o.b[0].setAttribute('cx', f1(p[0])); o.b[0].setAttribute('cy', f1(p[1])); o.b[1].setAttribute('cx', f1(p[2])); o.b[1].setAttribute('cy', f1(p[3]));
      d = ''; for (k = Math.max(0, i - 420); k <= i; k += 3) { pk = ppos(j, k); d += (d ? 'L' : 'M') + f1(pk[2]) + ',' + f1(pk[3]); }
      o.tr.setAttribute('d', d || 'M0,0');
    }
  }

  /* ---------- 12 提灯：夜色盖在原画上，灯照到的地方是一个暖色的圆；圆慢慢变大，边缘柔和地暗下去，不描线 ---------- */
  var LN = 0;
  function buildLamp(g, df, s) {
    var q = {}, id = 'lp' + (LN++), x = s.lp[0], y = s.lp[1];
    q.dk = el('radialGradient', { id: id + 'dk', gradientUnits: 'userSpaceOnUse', cx: x, cy: y, r: 100 }, df);
    el('stop', { offset: 0, 'stop-color': '#060b18', 'stop-opacity': 0 }, q.dk); el('stop', { offset: 0.5, 'stop-color': '#060b18', 'stop-opacity': 0.06 }, q.dk);
    el('stop', { offset: 0.8, 'stop-color': '#060b18', 'stop-opacity': 0.5 }, q.dk); el('stop', { offset: 1, 'stop-color': '#060b18', 'stop-opacity': 0.9 }, q.dk);
    q.wm = el('radialGradient', { id: id + 'wm', gradientUnits: 'userSpaceOnUse', cx: x, cy: y, r: 100 }, df);
    el('stop', { offset: 0, 'stop-color': '#ffb44a', 'stop-opacity': 0.62 }, q.wm); el('stop', { offset: 0.55, 'stop-color': '#ffa63a', 'stop-opacity': 0.34 }, q.wm); el('stop', { offset: 1, 'stop-color': '#ff9a30', 'stop-opacity': 0 }, q.wm);
    q.w = el('rect', { x: -40, y: -40, width: W + 80, height: H + 80, fill: 'url(#' + id + 'wm)' }, g); q.w.style.mixBlendMode = 'soft-light';
    el('rect', { x: -40, y: -40, width: W + 80, height: H + 80, fill: 'url(#' + id + 'dk)' }, g);
    var cg = el('radialGradient', { id: id + 'co' }, df);
    el('stop', { offset: 0, 'stop-color': '#fff1c4', 'stop-opacity': 1 }, cg); el('stop', { offset: 0.3, 'stop-color': '#ffd27a', 'stop-opacity': 0.6 }, cg); el('stop', { offset: 1, 'stop-color': '#ffb44a', 'stop-opacity': 0 }, cg);
    q.co = el('circle', { cx: s.wick[0], cy: s.wick[1], r: s.img === '06' ? 26 : 62, fill: 'url(#' + id + 'co)' }, g); q.co.style.mixBlendMode = 'screen';
    q.nr = el('circle', { cx: s.wick[0], cy: s.wick[1], r: 60, fill: 'url(#' + id + 'co)', opacity: 0.3 }, g); q.nr.style.mixBlendMode = 'screen';
    return q;
  }
  function drawLamp(q, t, sc, s) {                                    // sc：这一刻镜头的倍数。光圈按屏幕上的大小给，换算回原画像素
    var R = SB.key(s.rs, t) / (sc * K) * (1 + 0.012 * Math.sin(t * 2.3));
    q.dk.setAttribute('r', f1(R)); q.wm.setAttribute('r', f1(R * 0.95));
    if (s.grow) {                                                     // 光先从灯芯亮起，圈大了以后圆心移到她身上
      var u = ss(L(19).s0 + 0.6, L(19).s1 - 1, t), x = f1(s.wick[0] + (s.lp[0] - s.wick[0]) * u), y = f1(s.wick[1] + (s.lp[1] - s.wick[1]) * u);
      q.dk.setAttribute('cx', x); q.dk.setAttribute('cy', y); q.wm.setAttribute('cx', x); q.wm.setAttribute('cy', y);
    }
    var lit = ss(T12 + 0.2, L(19).s0 + 0.6, t);
    SB.show(q.co, lit * (s.img === '06' ? 0.75 : 0.5) * (1 + 0.14 * Math.sin(t * 3.1))); q.nr.setAttribute('r', f1(Math.min(R * 0.5, 260))); SB.show(q.nr, lit * 0.3);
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
  SB._shots = SHOTS; SB._camAt = camAt; SB._T = { TB: TB, TC: TC, T02: T02, T03: T03, T04: T04, T05: T05, T06: T06, T07: T07, T08: T08, T09: T09, T10: T10, T11: T11, Q1: Q1, Q2: Q2, Q3: Q3, T12: T12 };

  SB.build = function (svg) {
    var df = el('defs', {}, svg), seen = {};
    el('rect', { width: 1920, height: 1080, fill: '#0d1424' }, svg);
    SHOTS.forEach(function (s, i) {
      s.end = i + 1 < SHOTS.length ? SHOTS[i + 1].t0 + SHOTS[i + 1].fade / 2 : TL.dur + 1;
      s.g = el('g', {}, svg);
      if (s.kind === 'paper') { s.q = buildPaper(s.g, df); s.g.style.display = 'none'; s.g._hid = 1; return; }
      s.g.style.display = 'none'; s.g._hid = 1;
      s.cg = el('g', {}, s.g);
      el('image', { href: 'img/' + s.img + '.jpg', width: W, height: H, preserveAspectRatio: 'none' }, s.cg);
      s.gl = (s.glow || []).map(function (q, j) {
        var id = 'gl' + i + '_' + j, rg = el('radialGradient', { id: id }, df);
        el('stop', { offset: 0, 'stop-color': WARM, 'stop-opacity': 1 }, rg); el('stop', { offset: 0.45, 'stop-color': WARM, 'stop-opacity': 0.42 }, rg); el('stop', { offset: 1, 'stop-color': WARM, 'stop-opacity': 0 }, rg);
        var e = el('circle', { cx: q[0], cy: q[1], r: q[2], fill: 'url(#' + id + ')' }, s.cg); e.style.mixBlendMode = 'screen'; e._q = q; return e;
      });
      var og = el('g', {}, s.cg);
      if (s.kind === 'birds' || s.kind === 'birds2') s.q = buildBirds(og);
      if (s.kind === 'birds2') s.dusk = el('rect', { x: -20, y: -20, width: W + 40, height: H + 40, fill: '#070d1e' }, s.cg);
      if (s.kind === 'pend') s.q = buildPend(og, df);
      if (s.kind === 'lamp') s.q = buildLamp(og, df, s);
      if (!seen[s.img]) { seen[s.img] = 1; (new Image()).src = 'img/' + s.img + '.jpg'; }
    });
    G.veil = el('rect', { width: 1920, height: 1080, fill: '#0a1020' }, svg);
  };

  SB.render = function (t) {
    var i, j, s, e, q, c, v;
    for (i = 0; i < SHOTS.length; i++) {
      s = SHOTS[i];
      v = t >= s.end ? 0 : (s.fade ? ss(s.t0 - s.fade / 2, s.t0 + s.fade / 2, t) : (t >= s.t0 ? 1 : 0));
      SB.show(s.g, v); if (v <= 0.004) continue;
      if (s.kind === 'paper') { drawPaper(s.q, t); continue; }
      c = s.kind === 'birds' ? camBirds(t) : camAt(s.cam, t);
      tf(s.cg, 'translate(' + f1(960 - c[0] * c[2] * K) + ',' + f1(540 - c[1] * c[2] * K) + ') scale(' + Math.round(c[2] * K * 10000) / 10000 + ')');
      for (j = 0; j < s.gl.length; j++) { e = s.gl[j]; q = e._q; SB.show(e, q[3] + q[4] * Math.sin(2 * PI * t / q[5] + q[6])); }
      if (s.kind === 'birds' || s.kind === 'birds2') drawBirds(s.q, t, 1.5 / Math.sqrt(c[2]));
      if (s.kind === 'birds2') SB.show(s.dusk, 0.8 * ss(L(18).s1 + 0.3, T12, t));
      if (s.kind === 'pend') drawPend(s.q, t);
      if (s.kind === 'lamp') drawLamp(s.q, t, c[2], s);
    }
    SB.show(G.veil, Math.max(1 - ss(0, 1.3, t), ss(TL.dur - 1.5, TL.dur - 0.1, t)));       // 开头从暗处亮起，结尾收暗
  };
})();
