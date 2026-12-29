/* tools/en_version/build.py 从中文版 scenes.js 生成（中文字换成英文），别手改 */
/* 第七幕 · 我们应该如何理解命运？（EP01）红披肩女子绘本版，有配音
   原画整张原样使用，只动镜头（推拉、平移）和叠化，放大不超过 1.5 倍。程序加上去的：
   ① 画笔段落（分镜 03、07、08）：米色纸上的墨线图，钢笔尖一笔笔画（画稿在 js/paper-data.js，由 build/paper.py 生成），标签淡入；
   ② 05 天上那条带刻痕的金线轨道和沿着它匀速走的小行星；
   ③ 11 油灯很轻的呼吸；12–13 星星的闪烁；
   ④ 片尾字卡「下一集 / 星图究竟在描述什么？」。
   星图在这一幕只是桌上、书上的一张图：不发光、不连线。书房（09–10）里什么也没加。
   每一帧只由时间 t 算出来：暂停、拖动、重播、跳到任意一秒，都和从头播到那里一样。
   原画坐标 1672×941；画笔段落坐标 1920×1080。镜头关键帧 [时刻, 中心x, 中心y, 倍数]，贴边时自动收回来。 */
(function () {
  'use strict';
  var SB = window.SB, el = SB.el, ss = SB.ss, clamp = SB.clamp, tf = SB.tf, f1 = SB.f1, PI = Math.PI;
  var TL = window.TIMELINE, PD = window.PAPER, W = 1672, H = 941, K = 1920 / W, G = {};
  function L(k) { return TL.shots[k - 1]; }                       // 第 k 句旁白：n0 n1 录音起止，s0 s1 人声起止
  function C(k, j) { return L(k).cues[j].t0; }                    // 第 k 句的第 j 条字幕什么时候出（j 从 0 数）
  function X(k) { return (L(k - 1).s1 + L(k).s0) / 2; }           // 第 k 句之前的换画时刻（前后两句人声的正中）
  function pin(t, px, py, sx, sy, s) { return [t, px - (sx - 960) / (s * K), py - (sy - 540) / (s * K), s]; }   // 让原画上的 (px,py) 落在屏幕 (sx,sy)
  function full(t) { return [t, 836, 470.5, 1.0]; }
  function scr(c, px, py) { return [960 + (px - c[1]) * c[3] * K, 540 + (py - c[2]) * c[3] * K]; }             // 关键帧 c 下原画点在屏幕哪里
  function key2(ks, t) {                                          // [[t, x, y], …] → [x, y]
    if (t <= ks[0][0]) return [ks[0][1], ks[0][2]];
    for (var i = 1; i < ks.length; i++) if (t <= ks[i][0]) { var u = ss(ks[i - 1][0], ks[i][0], t); return [ks[i - 1][1] + (ks[i][1] - ks[i - 1][1]) * u, ks[i - 1][2] + (ks[i][2] - ks[i - 1][2]) * u]; }
    return [ks[ks.length - 1][1], ks[ks.length - 1][2]];
  }
  var INK = '#1E2A45';

  /* ---------- 镜头表 ---------- */
  var T2 = X(2), TP1 = X(3), T04 = X(4), TP2 = X(7), T09 = X(9), T11 = X(11), T12 = X(12);
  var END = L(14).s1, DARK = END + TL.stay, CARD = DARK + 3.0;      // 最后一句说完 → 星空停着 → 收暗 → 字卡
  var SHOTS = [
    { img: 'a03', t0: 0, fade: 0, cam: [                                                                  // 01 牛顿让我们看见的宇宙（第二幕 03）
      [0, 836, 330, 1.3], [L(1).s0, 836, 334, 1.3], full(L(1).s1 + 0.2), full(T2)] },
    { img: 'e03', t0: T2, fade: 1.8, cam: [                                                               // 02 更丰富、更复杂的一面（第五幕 03）
      [T2 - 0.9, 643, 420, 1.3], [L(2).s0 + 0.3, 655, 420, 1.3], [C(2, 1) + 1.8, 1029, 430, 1.3], full(L(2).s1 + 0.9), full(TP1)] },
    { kind: 'paper', scenes: ['r'], t0: TP1, fade: 1.3 },                                                 // 03 我们发现的三件事（画笔）
    { img: '01', t0: T04, fade: 1.5, kind: 'orbit', cam: [                                                // 04–06 黄昏，嫩芽和天空
      [T04 - 0.8, 669, 380, 1.25], [L(4).s1 + 0.5, 680, 380, 1.27], [C(5, 1) - 0.3, 975, 392, 1.2], [C(5, 2) - 0.5, 985, 392, 1.22],
      [C(5, 2) + 1.8, 1025, 540, 1.5], [L(5).s1 + 0.7, 1025, 540, 1.5], full(L(6).s1 - 0.2), full(TP2)] },
    { kind: 'paper', scenes: ['w'], t0: TP2, fade: 1.3 },                                                 // 07–08 两种方式（画笔，同一页）
    { img: 'b05', t0: T09, fade: 1.5, cam: [                                                              // 09–10 书房（第二幕 05）：什么也不加
      [T09 - 0.8, 619, 420, 1.35], [C(9, 1) - 0.7, 640, 420, 1.35], [C(9, 1) + 2.2, 1040, 400, 1.4], [L(9).s1 + 0.4, 1045, 400, 1.4],
      [C(10, 1) + 0.8, 1115, 314, 1.5], [T11 + 1, 1115, 314, 1.5]] },
    { img: '02', t0: T11, fade: 1.8, kind: 'lamp', cam: [                                                 // 11 灯下，再看星图：叶影接齿轮影子
      [T11 - 1, 729, 627, 1.5], [L(11).s0 + 0.5, 729, 627, 1.5], [C(11, 2) - 0.4, 900, 530, 1.38], [C(11, 3) - 0.3, 760, 362, 1.3],
      [C(11, 3) + 0.5, 765, 362, 1.3], [L(11).s1 + 0.2, 1075, 440, 1.4], [T12 + 1.2, 1075, 436, 1.42]] },
    { img: '03', t0: T12, fade: 2.4, kind: 'stars', cam: [                                                // 12–13 星空下，回到开场的山坡
      [T12 - 1.2, 700, 627, 1.5], [L(12).s0, 700, 627, 1.5], [L(12).s1 + 0.2, 705, 622, 1.45], full(L(14).s0 + 0.9), full(TL.dur)] }
  ];

  /* ---------- 画笔段落 ---------- */
  /* 每个场景：on 出现的时段；xf 整页放大 [倍数, 挪x, 挪y]（画稿画小了，在这里放大）；steps 每一步 [开始画, 画完]（标签是淡入）；out 某一步什么时候淡掉；op 某一步的浓淡；slide 整页挪动；move 某一步自己挪动 */
  var ST = {
    r: { on: [TP1 - 2, T04 + 1], xf: [1.12, -115, -55],
      steps: { die: [C(3, 1), C(3, 2) - 0.9], t1: [C(3, 2) - 0.9, C(3, 2) - 0.3], split: [C(3, 2) + 0.1, C(3, 3) - 1.5], t2: [C(3, 3) - 1.5, C(3, 3) - 0.9],
        life: [C(3, 3), C(3, 5) - 0.5], t3: [C(3, 4), C(3, 4) + 0.6], half: [C(3, 5), L(3).s1 - 0.2] } },
    w: { on: [TP2 - 2, T09 + 1], xf: [1.1, -96, -42],
      steps: { orb: [C(7, 0) + 0.2, C(7, 2) - 0.3], line: [C(7, 2), C(7, 2) + 1.3], tf: [C(7, 2) + 0.2, C(7, 2) + 0.8], tp: [C(7, 2) + 1.2, C(7, 2) + 1.8],
        calc: [C(7, 3) + 0.3, C(7, 4) - 0.6], tc: [C(7, 3) + 1.2, C(7, 3) + 1.8], ticks: [C(7, 4) + 0.3, L(7).s1 - 0.2],
        spr: [C(8, 2), C(8, 3) - 0.3], world: [C(8, 3), C(8, 4) - 0.2], grow: [C(8, 4), L(8).s1 + 0.2], tm: [L(8).s1 - 0.9, L(8).s1 - 0.2] } }
  };
  function buildPaper(g, df, s, n) {
    var q = { sc: {}, ids: s.scenes }, rg = el('radialGradient', { id: 'pvig' + n, cx: 0.5, cy: 0.46, r: 0.78 }, df);
    el('stop', { offset: 0.55, 'stop-color': '#7a5a28', 'stop-opacity': 0 }, rg); el('stop', { offset: 1, 'stop-color': '#7a5a28', 'stop-opacity': 0.3 }, rg);
    el('rect', { width: 1920, height: 1080, fill: '#EDE2C8' }, g);
    el('rect', { width: 1920, height: 1080, fill: 'url(#pvig' + n + ')' }, g);
    q.pg = el('g', {}, g);
    s.scenes.forEach(function (id) {
      var sc = { g: el('g', {}, q.pg), steps: [] }; sc.in = el('g', {}, sc.g);
      PD[id].steps.forEach(function (sp) {
        var o = { key: sp[0], g: el('g', {}, sc.in), els: [], win: ST[id].steps[sp[0]], tot: 0, out: (ST[id].out || {})[sp[0]], op: (ST[id].op || {})[sp[0]] || 1, mv: (ST[id].move || {})[sp[0]] };
        sp[1].forEach(function (d) {
          if (d.t) {                                                  // 标签：不是画出来的，淡入
            var x = el('text', { x: d.x, y: d.y, 'font-size': d.z, 'text-anchor': 'middle', fill: INK, stroke: INK, 'stroke-width': 1.1, text: d.t }, o.g);
            x._text = 1; x._w = 60; o.tot += x._w; o.els.push(x); return;
          }
          var at = { d: d.d, fill: d.f, stroke: d.s, 'stroke-width': d.w, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' };
          if (d.dash) at['stroke-dasharray'] = '7 12'; else at.pathLength = 1;
          var e = el('path', at, o.g), len = e.getTotalLength(), m = clamp(Math.round(len / 14), 2, 50), k, pt;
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
    var n, j, k, sc, o, e, p, u, acc, qe, pen = null, pv = 0, on, id, v, sl, mv;
    for (n = 0; n < q.ids.length; n++) {
      id = q.ids[n]; sc = q.sc[id]; on = ST[id].on;
      v = (n === 0 ? 1 : ss(on[0], on[0] + 0.6, t)) * (n === q.ids.length - 1 ? 1 : 1 - ss(on[1] - 0.6, on[1], t));
      SB.show(sc.g, v); if (v <= 0.004) continue;
      sl = ST[id].slide ? key2(ST[id].slide, t) : [0, 0];
      var xf = ST[id].xf || [1, 0, 0];
      tf(sc.in, 'translate(' + f1(sl[0] + xf[1]) + ',' + f1(sl[1] + xf[2]) + ') scale(' + xf[0] + ')');
      for (j = 0; j < sc.steps.length; j++) {
        o = sc.steps[j]; p = clamp((t - o.win[0]) / (o.win[1] - o.win[0]));
        mv = o.mv ? key2(o.mv, t) : [0, 0];
        if (o.mv) tf(o.g, 'translate(' + f1(mv[0]) + ',' + f1(mv[1]) + ')');
        SB.show(o.g, p <= 0 ? 0 : o.op * (o.out ? 1 - ss(o.out[0], o.out[1], t) : 1));
        if (p <= 0) continue;
        acc = 0;
        for (k = 0; k < o.els.length; k++) {
          e = o.els[k]; qe = clamp((p * o.tot - acc) / e._w); acc += e._w;
          if (e._text) { SB.show(e, qe); continue; }
          if (e._dash) SB.show(e, qe); else SB.drawTo(e, qe);
          if (e._fill) { u = Math.round(ss(0.45, 1, qe) * 100) / 100; if (e._fo !== u) { e.setAttribute('fill-opacity', u); e._fo = u; } }
          if (qe > 0 && qe < 1 && p < 1) { u = qe * (e._pts.length - 1); var i0 = Math.floor(u), fr = u - i0, A = e._pts[i0], B = e._pts[Math.min(i0 + 1, e._pts.length - 1)]; pen = [(A[0] + (B[0] - A[0]) * fr + mv[0]) * xf[0] + xf[1] + sl[0], (A[1] + (B[1] - A[1]) * fr + mv[1]) * xf[0] + xf[2] + sl[1]]; }
        }
        if (p > 0 && p < 1) pv = Math.max(pv, Math.min(ss(0, 0.06, p), 1 - ss(0.97, 1, p)));
      }
    }
    SB.show(q.pen, pen ? pv : 0);
    if (pen) tf(q.pen, 'translate(' + f1(pen[0] - 3) + ',' + f1(pen[1] - 3) + ')');
  }

  /* ---------- 05：天上一条带刻痕的金线轨道，一颗小行星沿着它匀速地走（原画右上那块天是空的） ---------- */
  var OB = { cx: 1190, cy: 205, rx: 380, ry: 118, tilt: -8 * PI / 180, per: 12, n: 24, on: [C(5, 0) + 0.7, C(5, 1) - 0.1] };
  function opt(a, k) { var x = OB.rx * (k || 1) * Math.cos(a), y = OB.ry * (k || 1) * Math.sin(a), c = Math.cos(OB.tilt), s = Math.sin(OB.tilt); return [OB.cx + x * c - y * s, OB.cy + x * s + y * c]; }
  function buildOrbit(g, df) {
    var q = { tk: [] }, i, p = [], a, b;
    for (i = 0; i <= 72; i++) p.push(opt(-2.5 + i / 72 * 2 * PI));
    var d = 'M' + p.map(function (v) { return f1(v[0]) + ',' + f1(v[1]); }).join('L');
    q.g = el('g', {}, g);
    q.glow = el('path', { d: d, fill: 'none', stroke: '#ffe2a0', 'stroke-width': 10, 'stroke-opacity': 0.22, 'stroke-linecap': 'round', pathLength: 1 }, q.g);
    q.ln = el('path', { d: d, fill: 'none', stroke: '#f0c260', 'stroke-width': 3.2, 'stroke-linecap': 'round', pathLength: 1 }, q.g);
    for (i = 0; i < OB.n; i++) { a = opt(-2.5 + (i + 0.5) / OB.n * 2 * PI, 0.95); b = opt(-2.5 + (i + 0.5) / OB.n * 2 * PI, 1.05); q.tk.push(el('line', { x1: f1(a[0]), y1: f1(a[1]), x2: f1(b[0]), y2: f1(b[1]), stroke: '#f0c260', 'stroke-width': 2.2, 'stroke-linecap': 'round' }, q.g)); }
    var rg = el('radialGradient', { id: 'obpl' }, df);
    el('stop', { offset: 0, 'stop-color': '#fff3c8', 'stop-opacity': 0.9 }, rg); el('stop', { offset: 0.35, 'stop-color': '#ffd98a', 'stop-opacity': 0.4 }, rg); el('stop', { offset: 1, 'stop-color': '#ffc860', 'stop-opacity': 0 }, rg);
    q.pl = el('g', {}, q.g); el('circle', { r: 34, fill: 'url(#obpl)' }, q.pl); el('circle', { r: 10.5, fill: '#ffe9b0', stroke: '#d9981d', 'stroke-width': 2.2 }, q.pl);
    return q;
  }
  function drawOrbit(q, t) {
    var p = ss(OB.on[0], OB.on[1], t), i, a;
    SB.show(q.g, p > 0 ? 1 : 0); if (p <= 0) return;
    SB.drawTo(q.glow, p); SB.drawTo(q.ln, p);
    for (i = 0; i < OB.n; i++) SB.show(q.tk[i], clamp(p * OB.n - i) * 0.9);
    a = opt(-2.5 + 0.9 + (t - OB.on[1]) / OB.per * 2 * PI);          // 匀速：每 12 秒一圈，一格半秒
    tf(q.pl, 'translate(' + f1(a[0]) + ',' + f1(a[1]) + ')'); SB.show(q.pl, ss(OB.on[1] - 0.9, OB.on[1] - 0.1, t));
  }

  /* ---------- 11：油灯很轻的呼吸（只是灯自己的明暗，星图不发光） ---------- */
  var LAMP = [1496, 172];
  function buildLamp(g, df) {
    var rg = el('radialGradient', { id: 'lpgl', gradientUnits: 'userSpaceOnUse', cx: LAMP[0], cy: LAMP[1], r: 560 }, df);
    el('stop', { offset: 0, 'stop-color': '#ffcf7a', 'stop-opacity': 0.9 }, rg); el('stop', { offset: 0.4, 'stop-color': '#ffb85a', 'stop-opacity': 0.35 }, rg); el('stop', { offset: 1, 'stop-color': '#ffa040', 'stop-opacity': 0 }, rg);
    var e = el('rect', { x: -30, y: -30, width: W + 60, height: H + 60, fill: 'url(#lpgl)' }, g); e.style.mixBlendMode = 'screen'; return e;
  }
  function drawLamp(e, t) { SB.show(e, 0.1 + 0.055 * Math.sin(t * 2.1) + 0.025 * Math.sin(t * 5.3 + 1)); }

  /* ---------- 12–13：星星的闪烁（原画的星是画好的；这里只加一些忽明忽暗的小光点） ---------- */
  function buildStars(g, df) {
    var q = [], r = SB.rng(707), i, e, rg = el('radialGradient', { id: 'stgl' }, df);
    el('stop', { offset: 0, 'stop-color': '#fffbe8', 'stop-opacity': 1 }, rg); el('stop', { offset: 0.3, 'stop-color': '#fff1c4', 'stop-opacity': 0.55 }, rg); el('stop', { offset: 1, 'stop-color': '#ffe9a8', 'stop-opacity': 0 }, rg);
    for (i = 0; i < 64; i++) { e = el('circle', { cx: f1(20 + r() * 1632), cy: f1(12 + r() * 500), r: f1(5 + r() * 6), fill: 'url(#stgl)' }, g); e._w = 0.5 + r() * 1.1; e._ph = r() * 6.28; q.push(e); }
    return q;
  }
  function drawStars(q, t) {
    var i, e, v;
    for (i = 0; i < q.length; i++) { e = q[i]; v = Math.sin(t * e._w + e._ph); SB.show(e, v > 0 ? v * v * 0.95 : 0); }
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
  SB._shots = SHOTS; SB._camAt = camAt;
  SB._T = { T2: T2, TP1: TP1, T04: T04, TP2: TP2, T09: T09, T11: T11, T12: T12, END: END, DARK: DARK, CARD: CARD, OB: OB };

  SB.build = function (svg) {
    var df = el('defs', {}, svg), seen = {};
    el('rect', { width: 1920, height: 1080, fill: '#0d1424' }, svg);
    SHOTS.forEach(function (s, i) {
      s.end = i + 1 < SHOTS.length ? SHOTS[i + 1].t0 + SHOTS[i + 1].fade / 2 : TL.dur + 1;
      s.g = el('g', {}, svg); s.g.style.display = 'none'; s.g._hid = 1;
      if (s.kind === 'paper') { s.q = buildPaper(s.g, df, s, i); return; }
      s.cg = el('g', {}, s.g);
      el('image', { href: 'img/' + s.img + '.jpg', width: W, height: H, preserveAspectRatio: 'none' }, s.cg);
      var og = el('g', {}, s.cg);
      if (s.kind === 'orbit') s.q = buildOrbit(og, df);
      if (s.kind === 'lamp') s.q = buildLamp(og, df);
      if (s.kind === 'stars') s.q = buildStars(og, df);
      if (!seen[s.img]) { seen[s.img] = 1; (new Image()).src = 'img/' + s.img + '.jpg'; }
    });
    G.veil = el('rect', { width: 1920, height: 1080, fill: '#0a1020' }, svg);
    G.card = el('g', {}, svg);                                        // 片尾字卡：两行字，淡入、停住、淡出
    el('text', { x: 960, y: 478, 'font-size': 50, 'text-anchor': 'middle', fill: '#dccba0', 'letter-spacing': 8, text: 'NEXT EPISODE' }, G.card);
    el('path', { d: 'M870,520H1050', stroke: '#c9b88e', 'stroke-width': 1.6, 'stroke-opacity': 0.6 }, G.card);
    el('text', { x: 960, y: 618, 'font-size': 68, 'text-anchor': 'middle', fill: '#f3e7c8', 'letter-spacing': 2, text: 'What Exactly Does a Chart Describe?' }, G.card);
  };

  SB.render = function (t) {
    var i, s, c, v;
    for (i = 0; i < SHOTS.length; i++) {
      s = SHOTS[i];
      v = t >= s.end ? 0 : (s.fade ? ss(s.t0 - s.fade / 2, s.t0 + s.fade / 2, t) : (t >= s.t0 ? 1 : 0));
      SB.show(s.g, v); if (v <= 0.004) continue;
      if (s.kind === 'paper') { drawPaper(s.q, t); continue; }
      c = camAt(s.cam, t);
      tf(s.cg, 'translate(' + f1(960 - c[0] * c[2] * K) + ',' + f1(540 - c[1] * c[2] * K) + ') scale(' + Math.round(c[2] * K * 10000) / 10000 + ')');
      if (s.kind === 'orbit') drawOrbit(s.q, t);
      if (s.kind === 'lamp') drawLamp(s.q, t);
      if (s.kind === 'stars') drawStars(s.q, t);
    }
    SB.show(G.veil, Math.max(1 - ss(0, 1.4, t), ss(DARK, DARK + 2.8, t)));                        // 开头从暗处亮起；最后星空停够了再缓缓收暗
    SB.show(G.card, ss(CARD, CARD + 1.6, t) * (1 - ss(TL.dur - 1.9, TL.dur - 0.3, t)));
  };
})();
