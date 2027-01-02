/* build 从 ../act03/js/scenes.js 拷来的，别改这里 */
window.TIMELINE = window.TL_PARTS[2];
/* 《通过星图，重新观看生命》第三幕「父亲的钥匙」　整幕试片
   原画原样使用（生成素材时做的两处调整见 build/build.py 的 art()）。
   镜头只做推拉、平移和叠化。放大不超过 1.5 倍；只有修灯 → 打电话那一次「灯对着灯」的叠化到 1.6 倍。
   换画的时刻在 build/build.py 的 marks() 里（js/timeline.js 的 marks）。
   程序加上去的：开头空桌上的树影和漫开的树影、回忆段落的暖色纸边、结尾转暗的天色和亮起的门灯。
   每一帧只由时间 t 算出来。原画坐标 1672×941。镜头关键帧 [时刻, 中心x, 中心y, 倍数]，贴边时自动收回来。 */
(function () {
  'use strict';
  var SB = window.SB, el = SB.el, ss = SB.ss, clamp = SB.clamp, tf = SB.tf, f1 = SB.f1, show = SB.show;
  var TL = window.TIMELINE, M = TL.marks, W = 1672, H = 941, K = 1920 / W, G = {}, V = '?v=1';
  function L(k) { return TL.shots[k - 1]; }
  function full(t) { return [t, 836, 470.5, 1.0]; }
  function view(t, x0, y0, s) { return [t, x0 + W / 2 / s, y0 + H / 2 / s, s]; }       // 左上角 + 倍数 → 关键帧
  var uid = 2000;                 // 从 2000 起：和前面几幕接成一段时（../act00-03/）编号不撞
  function blur(df, sd) { var id = 'b' + (uid++), f = el('filter', { id: id, x: '-50%', y: '-50%', width: '200%', height: '200%' }, df); el('feGaussianBlur', { stdDeviation: sd }, f); return 'url(#' + id + ')'; }
  function pic(g, name) { return el('image', { href: 'img/' + name + '.jpg' + V, x: 0, y: 0, width: W, height: H, preserveAspectRatio: 'none' }, g); }

  var FX = {};
  /* 开头：空桌上的树影（和第二幕结尾同一套、同一个时间，接上去不跳），再加几团大的树影从桌面漫到整个画面 */
  FX.leaves = function (g, df) {
    var id = 'cp' + (uid++), cp = el('clipPath', { id: id }, df);
    el('polygon', { points: '436,546 1236,546 1330,596 312,596' }, cp); el('rect', { x: 450, y: 478, width: 790, height: 14 }, cp);
    var z = el('g', { 'clip-path': 'url(#' + id + ')' }, g), fl = blur(df, 7), fb = blur(df, 38), z2 = el('g', {}, g);
    var bs = [[520, 566, 46, 13, 5.1, 0], [640, 574, 60, 15, 6.3, 1.7], [770, 562, 40, 12, 4.4, 3.1], [880, 578, 66, 14, 7.2, 0.6], [990, 566, 44, 12, 5.6, 2.4], [1100, 576, 54, 13, 6.8, 4.2], [700, 484, 50, 8, 5.9, 1.1], [960, 484, 60, 8, 6.6, 3.5]].map(function (q) {
      return { e: el('ellipse', { cx: q[0], cy: q[1], rx: q[2], ry: q[3], fill: '#4a3a22', filter: fl }, z), q: q };
    });
    var big = [[760, 560, 210, 60, 6.1, 0.3, 0], [1050, 520, 240, 90, 7.4, 2.0, 0.25], [520, 470, 230, 110, 5.3, 4.1, 0.35], [860, 330, 330, 130, 8.2, 1.2, 0.5], [420, 250, 300, 150, 6.7, 3.3, 0.6], [1250, 260, 300, 150, 7.7, 5.0, 0.65], [820, 120, 420, 130, 9.0, 0.8, 0.75]].map(function (q) {
      return { e: el('ellipse', { cx: q[0], cy: q[1], rx: q[2], ry: q[3], fill: '#3d4a1f', filter: fb }, z2), q: q };
    });
    return function (t0) {
      var t = t0 + TL.leaf0;
      bs.forEach(function (b) { var q = b.q; tf(b.e, 'translate(' + f1(16 * Math.sin(t / q[4] * 6.283 + q[5]) + 6 * Math.sin(t / (q[4] * 0.37) * 6.283 + q[5] * 2)) + ',' + f1(2.5 * Math.sin(t / q[4] * 4.1 + q[5])) + ')'); show(b.e, 0.2 + 0.07 * Math.sin(t / (q[4] * 0.8) * 6.283 + q[5])); });
      big.forEach(function (b) { var q = b.q, on = ss(0.5 + q[6] * 2.0, 1.6 + q[6] * 2.4, t0); tf(b.e, 'translate(' + f1(22 * Math.sin(t / q[4] * 6.283 + q[5])) + ',' + f1(6 * Math.sin(t / q[4] * 4.1 + q[5])) + ')'); show(b.e, on * 0.3); });
    };
  };
  /* 结尾：天色转凉转暗，门灯亮起来（19 里的门灯在 (1583,262) 附近） */
  FX.dusk = function (g, df) {
    var id = 'rg' + (uid++), rg = el('radialGradient', { id: id }, df);
    el('stop', { offset: 0, 'stop-color': '#ffe2a0', 'stop-opacity': 0.95 }, rg); el('stop', { offset: 0.25, 'stop-color': '#ffcf80', 'stop-opacity': 0.5 }, rg); el('stop', { offset: 1, 'stop-color': '#ffc060', 'stop-opacity': 0 }, rg);
    var d = el('rect', { x: -4, y: -4, width: W + 8, height: H + 8, fill: '#1c2a4a', style: 'mix-blend-mode:multiply' }, g);
    var c = el('rect', { x: -4, y: -4, width: W + 8, height: H + 8, fill: '#31436e' }, g);
    var glow = el('ellipse', { cx: 1583, cy: 275, rx: 250, ry: 230, fill: 'url(#' + id + ')', style: 'mix-blend-mode:screen' }, g);
    var core = el('ellipse', { cx: 1583, cy: 262, rx: 17, ry: 30, fill: '#fff0c4', filter: blur(df, 7) }, g);
    return function (t) {
      var a = ss(M.dusk, TL.dur - 0.3, t), b = ss(M.dusk + 1.1, TL.dur - 0.5, t);
      show(d, a * 0.42); show(c, a * 0.13); show(glow, b * 0.9); show(core, b * 0.9);
    };
  };

  var KEY = [view(M.c09, 200, 140, 1.2), view(M.give, 200, 140, 1.2), view(M.c10 + 0.5, 200, 0, 1.2)];
  var SHOTS = [
    { n: 'B08', img: 'w13e', t0: 0, fade: 0, fx: ['leaves'], cam: [full(0.2), view(M.c01 + 1.0, 109, 0, 1.15)] },             // 第二幕末帧：空办公室，树影漫开
    { n: 'C01', img: 'n14', t0: M.c01, fade: 2.0, cam: [view(L(1).s0 + 0.4, 0, 0, 1.5), full(M.c01w), full(L(2).s0 - 0.2), view(M.c01f, 557, 40, 1.5)] },   // 树冠和她 → 门边的父亲 → 推近
    { n: 'C02', img: 'n15', t0: M.c02, fade: 0.8, cam: [view(M.c02, 180, 0, 1.25), view(L(3).s1 + 0.6, 330, 20, 1.5)] },      // 陌生来电
    { n: 'C03', img: 'n16', t0: M.c03, fade: 0.8, cam: [full(L(4).s0 + 0.6), view(L(4).s1 + 0.8, 90, 50, 1.2), view(M.c04, 150, 80, 1.5)] },   // 街口：先两条路，再推向长椅
    { n: 'C04', img: 'k17', t0: M.c04, fade: 0.5, cam: [view(M.c04, 170, 120, 1.15), view(L(5).s1 + 1.0, 200, 140, 1.2)] },   // 攥着的钥匙
    { n: 'C05', img: 'n18', t0: M.c05, fade: 0.8, cam: [view(M.c05 + 0.4, 150, 120, 1.5), full(M.c05w), full(L(7).s0 + 0.3), [M.c05e, 790, 400, 1.3]] },   // 父亲抬眼 → 两个人 → 两人之间的岔口
    { n: 'C06a', img: 'se', t0: M.c06, fade: 1.1, cam: [full(M.c06)] },                                                     // 无人的街
    { n: 'C06b', img: 'sp', t0: M.past, fade: 2.0, memo: 1, cam: [full(M.past1), view(M.c07, 300, 90, 1.5)] },               // 原地化成三十多年前 → 推近一大一小
    { n: 'C07', img: 'lp', t0: M.c07, fade: 0.6, memo: 1, cam: [view(M.c07, 380, 50, 1.45), view(M.c07m, 400, 60, 1.5), [M.c08 + 0.6, 1149, 425, 1.6]] },   // 修灯；末尾移向灯
    { n: 'C08', img: 'n21', t0: M.c08, fade: 2.0, memo: 1, cam: [[M.c08 - 0.4, 619, 348, 1.35], view(M.c08 + 2.2, 100, 200, 1.5), view(M.c08b - 1.2, 100, 200, 1.5), view(M.c08b + 1.6, 557, 0, 1.5)] },   // 灯对灯 → 小鞋和文件 → 脸和电话
    { n: 'C09a', img: 'k17', t0: M.c09, fade: 0.9, cam: KEY },                                                             // 回到钥匙
    { n: 'C09b', img: 'kt', t0: M.give, fade: 0.8, cam: KEY },                                                             // 手松开，她接过
    { n: 'C10', img: 'sn', t0: M.c10, fade: 0.9, fx: ['dusk'], cam: [[M.c10, 820, 540, 1.3], full(M.c10e)] }                 // 牵着他往家走
  ];

  function camAt(ks, t) {
    var a, b, u, i, w;
    if (t <= ks[0][0]) a = b = ks[0], u = 0;
    else if (t >= ks[ks.length - 1][0]) a = b = ks[ks.length - 1], u = 0;
    else { i = 1; while (t > ks[i][0]) i++; a = ks[i - 1]; b = ks[i]; u = ss(a[0], b[0], t); }
    var s = Math.exp(Math.log(a[3]) + (Math.log(b[3]) - Math.log(a[3])) * u);
    w = Math.abs(a[3] - b[3]) > 1e-6 ? (1 / s - 1 / a[3]) / (1 / b[3] - 1 / a[3]) : u;
    return [clamp(a[1] + (b[1] - a[1]) * w, W / 2 / s, W - W / 2 / s), clamp(a[2] + (b[2] - a[2]) * w, H / 2 / s, H - H / 2 / s), s];
  }
  SB._shots = SHOTS; SB._camAt = camAt;

  SB.build = function (svg) {
    var df = el('defs', {}, svg), seen = {};
    G.bg = el('rect', { width: 1920, height: 1080, fill: '#0d1424' }, svg);
    var mid = 'rg' + (uid++), mg = el('radialGradient', { id: mid, cx: '50%', cy: '48%', r: '72%' }, df);      // 回忆的纸边：四周一圈暖色，中间不动
    el('stop', { offset: 0.55, 'stop-color': '#f1dcb0', 'stop-opacity': 0 }, mg); el('stop', { offset: 1, 'stop-color': '#f1dcb0', 'stop-opacity': 0.62 }, mg);
    SHOTS.forEach(function (s, i) {
      s.end = i + 1 < SHOTS.length ? SHOTS[i + 1].t0 + SHOTS[i + 1].fade / 2 : TL.dur + 1;
      s.g = el('g', {}, svg); s.g.style.display = 'none'; s.g._hid = 1;
      s.cg = el('g', {}, s.g);
      pic(s.cg, s.img);
      var og = el('g', {}, s.cg);
      s.dr = (s.fx || []).map(function (k) { return FX[k](og, df, s); });
      if (s.memo) el('rect', { width: 1920, height: 1080, fill: 'url(#' + mid + ')' }, s.g);
      if (!seen[s.img]) { seen[s.img] = 1; (new Image()).src = 'img/' + s.img + '.jpg' + V; }
    });
    G.dark = el('rect', { width: 1920, height: 1080, fill: '#070b16' }, svg);
  };

  SB.render = function (t) {
    var i, j, s, c, v;
    for (i = 0; i < SHOTS.length; i++) {
      s = SHOTS[i];
      v = t >= s.end ? 0 : (s.fade ? ss(s.t0 - s.fade / 2, s.t0 + s.fade / 2, t) : (t >= s.t0 ? 1 : 0));
      show(s.g, v); if (v <= 0.004) continue;
      c = camAt(s.cam, t);
      tf(s.cg, 'translate(' + f1(960 - c[0] * c[2] * K) + ',' + f1(540 - c[1] * c[2] * K) + ') scale(' + Math.round(c[2] * K * 10000) / 10000 + ')');
      for (j = 0; j < s.dr.length; j++) s.dr[j](t, c);
    }
    show(G.dark, 1 - ss(0, 0.5, t));            // 单看这一幕时开头很快亮起；结尾不收暗（接第四幕）
  };
})();

(window.SB_PARTS = window.SB_PARTS || []).push({ build: window.SB.build, render: window.SB.render });
