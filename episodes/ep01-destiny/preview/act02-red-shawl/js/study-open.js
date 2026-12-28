/* 第二幕开头补的一镜 · 01a 十七世纪的书房（2026-12-28）
   只管第 1 句旁白那几秒：苹果树（落果模块，已在底下）→ 叠化到书房原画 → 书桌 → 横移到敞开的门 → 朝门外的苹果推过去
   → 对位叠化回苹果树全景。第 2 句起的落果、时间表、字幕都没动。两版第二幕（原版 / 钟表版）共用这一个文件。
   每一帧只由时间 t 算出来。坐标是原画像素（1672×941）；「屏幕」指 1672×941 的画面格（再乘 K 才是 SVG 的 1920×1080）。

   镜头不是写「画面中心」，而是写「门外那颗红苹果落在屏幕哪里 + 倍数」，过各关键帧走一条不回头的顺滑曲线：
   最后一段把红苹果钉在落果场景里那颗苹果的位置上（屏幕 605, 399），只放大，放到两颗苹果一样大（1.81 倍）时书房正好淡完。
   这样叠化途中只有一颗苹果。放大超过 1.5 倍只发生在淡出的这一秒多里。
   钉住苹果以后，画面右边会超出原画（门扇之外没有画了）：门扇那一条提前化掉，露出底下苹果树的夜空。
   月亮：两幅里月亮离苹果的远近不一样（书房里近得多），硬叠会有两个月亮。做法是书房里的月牙先被落果场景的月亮图层盖住，
   这一个月亮在推镜途中滑回它在苹果树全景里的位置，到位后换回落果场景自己的月亮（同一张图，同一位置）。 */
(function () {
  'use strict';
  var SB = window.SB, el = SB.el, ss = SB.ss, clamp = SB.clamp, tf = SB.tf, PI = Math.PI;
  var TL = window.TIMELINE, W = 1672, H = 941, K = 1920 / W, G = {};
  var L1 = TL.shots[0], L2 = TL.shots[1], C2 = L1.cues[1].t0;      // 第 1 句人声 s0–s1；C2 =「为人类打开了…」开口

  /* ---------- 时刻（都挂在录音上） ---------- */
  var IN0 = L1.s0 - 0.5, IN1 = L1.s0 + 0.8;       // 苹果树 → 书房：从左往右化过去（先书桌，后门），开口前半秒起，1.3 秒
  var PAN = C2 - 0.25;                            // 「为人类打开了一扇」：开始移向门
  var DOOR = C2 + 1.5;                            // 门洞全貌（「一扇」说完）
  var PIN = C2 + 2.6;                             // 「认识宇宙的大门」：苹果到位，之后只推近
  var OUT0 = PIN + 0.05, OUT1 = L1.s1 + 0.65;     // 书房 → 苹果树：跨在第 1 句句尾上
  var HOME = L2.s0 - 0.1;                         // 月亮回到原位（第 2 句开口前；苹果再过 0.4 秒才落）

  /* ---------- 原画上量出来的位置 ---------- */
  var AP = [1114, 321];                 // 01a 门外的红苹果（宽 74）
  var AP_SCR = [605, 399];              // 落果场景里的苹果在屏幕上的位置（宽 134 → 134/74 = 1.81 倍时一样大）
  var MO = [1345.5, 253], MO_H = 76;    // 01a 的月牙中心和高
  var MS = [1249, 296.5], MS_H = 153;   // 落果场景的月牙中心和高（moon.png 贴在 1124,181，237 见方）

  /* 镜头关键帧：[时刻, 苹果在屏幕上的 x, y, 倍数] */
  function scr(cx, cy, s) { return [W / 2 + (AP[0] - cx) * s, H / 2 + (AP[1] - cy) * s, s]; }   // 由「画面中心 + 倍数」换算
  var KEYS = [
    [IN0].concat(scr(669, 462, 1.25)),            // 书桌：蜡烛、书页、羽毛笔、三棱镜、望远镜，右边留着门里的树和苹果
    [PAN].concat(scr(676, 452, 1.29)),            // 很慢地往里靠一点
    [DOOR].concat(scr(1034, 394, 1.32)),          // 门洞全貌（右边正好到原画边上）
    [PIN, AP_SCR[0], AP_SCR[1], 1.5],             // 苹果到位
    [OUT1, AP_SCR[0], AP_SCR[1], 1.81]            // 推到两颗苹果一样大
  ];
  /* 过各点、不回头、不过冲的三次曲线（Fritsch–Carlson）：速度连续，到头时慢下来 */
  function mono(ts, ys) {
    var n = ts.length, d = [], m = [], i;
    for (i = 0; i < n - 1; i++) d.push((ys[i + 1] - ys[i]) / (ts[i + 1] - ts[i]));
    m.push(0);
    for (i = 1; i < n - 1; i++) m.push(d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]));
    m.push(0);
    return function (t) {
      if (t <= ts[0]) return ys[0]; if (t >= ts[n - 1]) return ys[n - 1];
      var k = 0; while (t > ts[k + 1]) k++;
      var h = ts[k + 1] - ts[k], u = (t - ts[k]) / h, u2 = u * u, u3 = u2 * u;
      return (2 * u3 - 3 * u2 + 1) * ys[k] + (u3 - 2 * u2 + u) * h * m[k] + (-2 * u3 + 3 * u2) * ys[k + 1] + (u3 - u2) * h * m[k + 1];
    };
  }
  var col = function (j) { return KEYS.map(function (k) { return k[j]; }); };
  var fx = mono(col(0), col(1)), fy = mono(col(0), col(2)), fs = mono(col(0), col(3).map(Math.log));
  /* t 时刻的镜头：[画面中心 x, y, 倍数]（原画像素） */
  function camAt(t) { var s = Math.exp(fs(t)); return [AP[0] - (fx(t) - W / 2) / s, AP[1] - (fy(t) - H / 2) / s, s]; }
  SB._study = { cam: camAt, keys: KEYS, IN0: IN0, IN1: IN1, PAN: PAN, DOOR: DOOR, PIN: PIN, OUT0: OUT0, OUT1: OUT1, HOME: HOME };

  /* 很轻的局部光：[x, y, 半径, 亮度, 起伏, 周期秒, 相位, 颜色, 抖动]，叠在原画上（滤色），原画像素不动 */
  var LIGHTS = [
    [254, 318, 110, 0.20, 0.10, 2.3, 0, '#ffd98a', 0.07],      // 烛火
    [330, 470, 360, 0.07, 0.035, 2.3, 0.4, '#ffcf80', 0.02],   // 桌面上的烛光
    [1050, 556, 46, 0.16, 0.14, 3.7, 1.0, '#ffd27a', 0],       // 河边人家的灯
    [1268, 536, 38, 0.14, 0.13, 4.6, 2.6, '#ffd27a', 0],
    [1120, 600, 60, 0.08, 0.08, 2.9, 4.1, '#ffd27a', 0],       // 水里的灯影
    [1420, 118, 16, 0.25, 0.25, 2.7, 0.5, '#dfe8ff', 0],       // 门外的两三颗星
    [1010, 232, 14, 0.22, 0.22, 3.4, 2.2, '#dfe8ff', 0],
    [1392, 412, 14, 0.22, 0.22, 3.0, 3.9, '#dfe8ff', 0]
  ];

  SB.studyBuild = function (svg, df) {
    G.g = el('g', {}, svg); G.g.style.display = 'none'; G.g._hid = 1;
    // 右边的门扇：镜头快要超出原画右边时，这一条先化掉（超出多少化多宽）
    var lg = el('linearGradient', { id: 'stE', gradientUnits: 'userSpaceOnUse', x1: 1440, y1: 0, x2: 1672, y2: 0 }, df);
    el('stop', { offset: 0, 'stop-color': '#fff', 'stop-opacity': 1 }, lg);
    el('stop', { offset: 0.55, 'stop-color': '#fff', 'stop-opacity': 0.4 }, lg);
    el('stop', { offset: 1, 'stop-color': '#fff', 'stop-opacity': 0 }, lg); G.lg = lg;
    var mk = el('mask', { id: 'stM', maskUnits: 'userSpaceOnUse', x: 0, y: 0, width: W, height: H }, df);
    el('rect', { width: W, height: H, fill: 'url(#stE)' }, mk);
    // 进场：一条很宽的软边从左扫到右。整幅一起叠化的话，中途会同时看到两颗苹果、两个月亮
    var sg = el('linearGradient', { id: 'stS', gradientUnits: 'userSpaceOnUse', x1: 0, y1: 0, x2: 900, y2: 0 }, df);
    el('stop', { offset: 0, 'stop-color': '#fff', 'stop-opacity': 1 }, sg); el('stop', { offset: 1, 'stop-color': '#fff', 'stop-opacity': 0 }, sg);
    G.sg = sg;
    var sm = el('mask', { id: 'stW', maskUnits: 'userSpaceOnUse', x: 0, y: 0, width: 1920, height: 1080 }, df);
    el('rect', { width: 1920, height: 1080, fill: 'url(#stS)' }, sm);
    G.w = el('g', {}, G.g);
    G.cg = el('g', {}, G.w);
    G.pic = el('g', {}, G.cg);
    el('image', { href: 'img/01a.jpg', width: W, height: H, preserveAspectRatio: 'none' }, G.pic);
    // 盖住书房里那弯月牙的一小块夜空（只在月亮图层接手以后才显出来）
    var pg = el('radialGradient', { id: 'stP' }, df);
    el('stop', { offset: 0, 'stop-color': '#102a42', 'stop-opacity': 1 }, pg); el('stop', { offset: 0.72, 'stop-color': '#102a42', 'stop-opacity': 1 }, pg); el('stop', { offset: 1, 'stop-color': '#102a42', 'stop-opacity': 0 }, pg);
    G.patch = el('circle', { cx: MO[0], cy: MO[1], r: 58, fill: 'url(#stP)' }, G.pic);
    G.lights = LIGHTS.map(function (q, j) {
      var id = 'stL' + j, rg = el('radialGradient', { id: id }, df);
      el('stop', { offset: 0, 'stop-color': q[7], 'stop-opacity': 1 }, rg); el('stop', { offset: 0.45, 'stop-color': q[7], 'stop-opacity': 0.42 }, rg); el('stop', { offset: 1, 'stop-color': q[7], 'stop-opacity': 0 }, rg);
      var e = el('circle', { cx: q[0], cy: q[1], r: q[2], fill: 'url(#' + id + ')' }, G.pic); e.style.mixBlendMode = 'screen'; e._q = q; return e;
    });
    // 月亮：落果场景的那一张，放在书房上面
    G.moon = el('image', { href: 'img/apple/moon.png', x: 1124, y: 181, width: 237, height: 237 }, G.g);
    G.moon.style.display = 'none'; G.moon._hid = 1;
    (new Image()).src = 'img/01a.jpg';
  };

  SB.studyDraw = function (t) {
    var sm = SB._apple && SB._apple.moon && SB._apple.moon();      // 落果场景自己的月亮：这边的月亮在路上时先藏起来
    var takeover = t > PIN - 0.6 && t < HOME;
    if (sm) { var o = takeover ? '0' : ''; if (sm._so !== o) { sm.style.opacity = o; sm._so = o; } }
    if (t <= IN0 || t >= HOME) { SB.show(G.g, 0); return; }
    SB.show(G.g, 1);
    var v = 1 - ss(OUT0, OUT1, t), c = camAt(t), s = c[2], i, e, q;
    var w = t < IN1 ? 'url(#stW)' : '';
    if (G._w !== w) { if (w) G.w.setAttribute('mask', w); else G.w.removeAttribute('mask'); G._w = w; }
    if (w) { var x0 = Math.round(-900 + 2820 * ss(IN0 - 0.25, IN1 + 0.25, t)); G.sg.setAttribute('x1', x0); G.sg.setAttribute('x2', x0 + 900); }
    SB.show(G.cg, v);
    if (v > 0.004) {
      tf(G.cg, 'translate(' + SB.f1(960 - c[0] * s * K) + ',' + SB.f1(540 - c[1] * s * K) + ') scale(' + Math.round(s * K * 10000) / 10000 + ')');
      // 画面右边看到原画的哪里：快到 1672 时把门扇那一条化掉
      var xr = c[0] + W / 2 / s, ed = clamp((xr - 1640) * 1.5, 0, 232), m = ed > 0.5 ? 'url(#stM)' : '';   // 化掉多宽：超出多少就化多宽，最多整扇门（232）
      if (G._m !== m) { if (m) G.pic.setAttribute('mask', m); else G.pic.removeAttribute('mask'); G._m = m; }
      if (m && G._ed !== ed) { G.lg.setAttribute('x1', SB.f1(1672 - ed)); G._ed = ed; }
      for (i = 0; i < G.lights.length; i++) {
        e = G.lights[i]; q = e._q;
        SB.show(e, q[3] + q[4] * Math.sin(2 * PI * t / q[5] + q[6]) + q[8] * (Math.sin(t * 23.1 + i) * Math.sin(t * 7.3 + 1.7)));
      }
      SB.show(G.patch, ss(PIN - 0.45, PIN - 0.05, t));
    }
    // 月亮：先落在书房的月牙上（按那时的倍数缩小），再滑回苹果树全景里的位置和大小
    var a = ss(PIN - 0.6, PIN - 0.1, t);
    SB.show(G.moon, a);
    if (a > 0.004) {
      var k = ss(PIN - 0.1, HOME - 0.05, t), px = W / 2 + (MO[0] - c[0]) * s, py = H / 2 + (MO[1] - c[1]) * s, sc = s * MO_H / MS_H;
      px += (MS[0] - px) * k; py += (MS[1] - py) * k; sc += (1 - sc) * k;
      tf(G.moon, 'translate(' + SB.f1(px * K) + ',' + SB.f1(py * K) + ') scale(' + Math.round(sc * K * 10000) / 10000 + ') translate(' + (-MS[0]) + ',' + (-MS[1]) + ')');
    }
  };
})();
