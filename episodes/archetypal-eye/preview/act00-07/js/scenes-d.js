/* build 从 ../act04/js/scenes.js 拷来的，别改这里 */
window.TIMELINE = window.TL_PARTS[3];
/* 《通过星图，重新观看生命》第四幕「一本空白的计划手册」　整幕试片
   原画原样使用（生成素材时做的两处调整见 build/build.py 的 art()：客厅远景提亮、握笔手的袖子压暗）。
   镜头只做推拉、平移和叠化。放大不超过 1.5 倍；只有年初的书架照分镜用 1.78 → 2 倍（再宽就露出合影里女儿的脸）。
   换画和动作的时刻在 build/build.py 的 marks() 里（js/timeline.js 的 marks）。
   程序加上去的：开头接第三幕的暮色和门灯、三行字一行一行写出来、握笔的手的移动和影子、三条划线、回想镜头的暖色纸边。
   每一帧只由时间 t 算出来。原画坐标 1672×941。镜头关键帧 [时刻, 中心x, 中心y, 倍数]，贴边时自动收回来。 */
(function () {
  'use strict';
  var SB = window.SB, el = SB.el, ss = SB.ss, clamp = SB.clamp, tf = SB.tf, f1 = SB.f1, show = SB.show;
  var TL = window.TIMELINE, M = TL.marks, W = 1672, H = 941, K = 1920 / W, G = {}, V = '?v=1';
  function L(k) { return TL.shots[k - 1]; }
  function C(k, j) { return TL.shots[k - 1].cues[j].t0; }
  function full(t) { return [t, 836, 470.5, 1.0]; }
  function view(t, x0, y0, s) { return [t, x0 + W / 2 / s, y0 + H / 2 / s, s]; }       // 左上角 + 倍数 → 关键帧
  var uid = 3000;                 // 从 3000 起：和前面几幕接成一段时（../act00-04/）编号不撞
  function blur(df, sd) { var id = 'b' + (uid++), f = el('filter', { id: id, x: '-50%', y: '-50%', width: '200%', height: '200%' }, df); el('feGaussianBlur', { stdDeviation: sd }, f); return 'url(#' + id + ')'; }
  function pic(g, name, ext) { return el('image', { href: 'img/' + name + (ext || '.jpg') + V, x: 0, y: 0, width: W, height: H, preserveAspectRatio: 'none' }, g); }
  function mix(a, b, u) { return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]; }

  /* 手册近景（24-page / 24 / 24-hand）：三行字的框（24 和 24-page 只在这三个框里不同）、笔尖在手层里的位置 */
  var ROWS = [[634, 125, 727, 171], [641, 181, 835, 228], [648, 239, 1026, 287]], TIP = [633, 154];
  var REST = [1046, 274];                                                   // 第三行写完，笔尖停在这里
  function rowY(k) { return (ROWS[k][1] + ROWS[k][3]) / 2 + 6; }
  function hand(g, df) {                                                    // 手和它落在纸上的影子；返回 摆到笔尖 (x,y) 的函数
    var id = 'sh' + (uid++), f = el('filter', { id: id, x: '-10%', y: '-10%', width: '120%', height: '120%' }, df);
    el('feColorMatrix', { type: 'matrix', values: '0 0 0 0 0.16  0 0 0 0 0.09  0 0 0 0 0.03  0 0 0 0.34 0' }, f); el('feGaussianBlur', { stdDeviation: 9 }, f);
    var gs = el('g', {}, g), gh = el('g', {}, g);
    pic(gs, 'hand', '.png').setAttribute('filter', 'url(#' + id + ')'); pic(gh, 'hand', '.png');
    return function (p, lift) {
      var dx = p[0] - TIP[0], dy = p[1] - TIP[1], o = 10 + (lift || 0) * 1.4;
      tf(gh, 'translate(' + f1(dx) + ',' + f1(dy) + ')'); tf(gs, 'translate(' + f1(dx + o) + ',' + f1(dy + o * 1.1) + ')');
    };
  }

  var FX = {};
  /* 开头：第三幕的末帧原样接过来（天色已经转暗、门灯亮着），不再变 */
  FX.duskHold = function (g, df) {
    var id = 'rg' + (uid++), rg = el('radialGradient', { id: id }, df);
    el('stop', { offset: 0, 'stop-color': '#ffe2a0', 'stop-opacity': 0.95 }, rg); el('stop', { offset: 0.25, 'stop-color': '#ffcf80', 'stop-opacity': 0.5 }, rg); el('stop', { offset: 1, 'stop-color': '#ffc060', 'stop-opacity': 0 }, rg);
    el('rect', { x: -4, y: -4, width: W + 8, height: H + 8, fill: '#1c2a4a', opacity: 0.42, style: 'mix-blend-mode:multiply' }, g);
    el('rect', { x: -4, y: -4, width: W + 8, height: H + 8, fill: '#31436e', opacity: 0.13 }, g);
    el('ellipse', { cx: 1583, cy: 275, rx: 250, ry: 230, fill: 'url(#' + id + ')', opacity: 0.9, style: 'mix-blend-mode:screen' }, g);
    el('ellipse', { cx: 1583, cy: 262, rx: 17, ry: 30, fill: '#fff0c4', opacity: 0.9, filter: blur(df, 7) }, g);
    return function () {};
  };
  /* D05：三行字随旁白一行一行写出来。底图是空白页，上面叠写好字的那张，只露出已经写到的部分；手带着笔尖走 */
  FX.write = function (g, df) {
    var T0 = [M.w1, M.w2, M.w3], D = [1.15, 1.75, M.w3e - M.w3];
    var cid = 'cw' + (uid++), cp = el('clipPath', { id: cid }, df);
    var rc = ROWS.map(function (r) { return el('rect', { x: r[0] - 10, y: r[1] - 5, width: 0, height: r[3] - r[1] + 10 }, cp); });
    pic(el('g', { 'clip-path': 'url(#' + cid + ')' }, g), 'pw');
    var put = hand(g, df), IN = [TIP[0] + 210, TIP[1] + 170], HOV = [ROWS[0][0] - 4, rowY(0) - 12];
    function u(k, t) { var x = clamp((t - T0[k]) / D[k]); return x; }
    return function (t) {
      var k, p, lift = 0, a, b, w;
      for (k = 0; k < 3; k++) rc[k].setAttribute('width', f1(u(k, t) > 0 ? (ROWS[k][2] - ROWS[k][0] + 22) * u(k, t) : 0));
      if (t < T0[0]) { a = ss(M.d05 + 0.5, T0[0] - 0.7, t); p = mix(IN, HOV, a); b = ss(T0[0] - 0.45, T0[0], t); p = mix(p, [ROWS[0][0], rowY(0)], b); lift = 12 * (1 - b); }
      else {
        for (k = 2; k > 0 && t < T0[k]; k--) { }
        if (t <= T0[k] + D[k]) {                                            // 正在写第 k 行：笔尖在字的右边领着走，带一点写字的起伏
          w = u(k, t); p = [ROWS[k][0] + (ROWS[k][2] - ROWS[k][0] + 10) * w, rowY(k) - 2 * w + 5 * Math.sin(t * 20.7) + 2 * Math.sin(t * 33.1)];
          p[0] += 2 * Math.sin(t * 31.0);
        } else if (k < 2) {                                                 // 提笔，回到下一行行首
          a = ss(T0[k] + D[k], T0[k + 1], t); p = mix([ROWS[k][2] + 10, rowY(k) - 2], [ROWS[k + 1][0], rowY(k + 1)], a); lift = 14 * Math.sin(Math.PI * a);
        } else { a = ss(T0[2] + D[2], T0[2] + D[2] + 0.9, t); p = mix([ROWS[2][2] + 10, rowY(2) - 2], REST, a); lift = 8 * a; }
      }
      put([p[0], p[1] - lift], lift);
    };
  };
  /* D07：三条细墨线从上到下一行一行划过去，原字还看得清（线的样子照 25 里画好的：细、略向右上、两头各出字一点） */
  FX.strike = function (g, df) {
    var T0 = [M.k1, M.k2, M.k3], D = [0.8, 0.95, M.k3e - M.k3];
    var A = ROWS.map(function (r, k) { return [r[0] - 11, rowY(k) - 2]; }), B = ROWS.map(function (r, k) { return [r[2] + 13, rowY(k) - 9]; });
    var ln = ROWS.map(function (r, k) {
      var len = Math.hypot(B[k][0] - A[k][0], B[k][1] - A[k][1]) + 2;
      var e = el('path', { d: 'M' + A[k][0] + ',' + A[k][1] + ' Q' + f1((A[k][0] + B[k][0]) / 2) + ',' + f1((A[k][1] + B[k][1]) / 2 + (k === 1 ? -2.5 : 2)) + ' ' + B[k][0] + ',' + B[k][1],
        fill: 'none', stroke: '#4f3b2b', 'stroke-width': 3.3, 'stroke-linecap': 'round', opacity: 0.93, 'stroke-dasharray': f1(len) + ' ' + f1(len + 10) }, g);
      e._len = len; return e;
    });
    var put = hand(g, df), OUTP = [REST[0] + 40, REST[1] + 46];
    return function (t) {
      var k, p, lift = 0, a, w;
      for (k = 0; k < 3; k++) { w = ss(T0[k], T0[k] + D[k], t) * 0.6 + clamp((t - T0[k]) / D[k]) * 0.4; ln[k].setAttribute('stroke-dashoffset', f1(ln[k]._len * (1 - w))); show(ln[k], w > 0.001 ? 0.93 : 0); ln[k]._w = w; }
      if (t < T0[0]) { a = ss(M.d07 + 0.1, T0[0] - 0.08, t); p = mix(REST, A[0], a); lift = 8 * (1 - a) + 16 * Math.sin(Math.PI * a); }
      else {
        for (k = 2; k > 0 && t < T0[k]; k--) { }
        if (t <= T0[k] + D[k]) p = mix(A[k], B[k], ln[k]._w);
        else if (k < 2) { a = ss(T0[k] + D[k], T0[k + 1], t); p = mix(B[k], A[k + 1], a); lift = 14 * Math.sin(Math.PI * a); }
        else { a = ss(T0[2] + D[2] + 0.15, T0[2] + D[2] + 1.5, t); p = mix(B[2], OUTP, a); lift = 14 * a; }
      }
      put([p[0], p[1] - lift], lift);
    };
  };

  function plain(t) { return 1 - ss(M.plain, M.plain + 1.8, t); }
  var SHOTS = [
    { n: 'C10', img: 'sn', t0: 0, fade: 0, fx: ['duskHold'], cam: [full(0)] },                                               // 第三幕末帧：门灯亮着的家门口
    { n: 'D01', img: 'n22', t0: M.d01, fade: 2.0, cam: [full(M.d01 + 0.7), view(M.d02, 386, 150, 1.3)] },                    // 门灯的暖光落在灯下的人身上；隔着客厅慢慢靠近
    { n: 'D02', img: 'd05', t0: M.d02, fade: 1.0, memo: 1, cam: [view(C(2, 2) - 0.3, 730, 135, 1.78), [M.d03, 1254, 400, 2.0]] },   // 年初的书架：静看书脊，句尾推向星形搭扣
    { n: 'D03', img: 'd6b', t0: M.d03, fade: 0.8, cam: [view(M.d03, 0, 105, 1.5), view(M.d04, 70, 105, 1.5)] },              // 夜里：空白的手册，几乎不动
    { n: 'D04', img: 'n23', t0: M.d04, fade: 0.9, cam: [view(M.d04 + 0.4, 0, 0, 1.3), view(M.d04f + 1.7, 557, 0, 1.5), view(M.d04h, 557, 0, 1.5), view(M.d04h + 2.7, 400, 314, 1.5)] },   // 灯 → 侧脸 → 握笔的手
    { n: 'D05', img: 'pg', t0: M.d05, fade: 0.7, fx: ['write'], cam: [view(M.w3 - 0.3, 330, 0, 1.45), view(M.w3 + 1.6, 400, 0, 1.45)] },   // 三行字一行一行写出来
    { n: 'D06', img: 'n23l', t0: M.d06, fade: 0.7, cam: [view(M.d06, 500, 0, 1.38), view(M.d07, 557, 0, 1.5)] },             // 她看了很久
    { n: 'D07', img: 'pw', t0: M.d07, fade: 0.7, fx: ['strike'], cam: [view(M.d07, 400, 0, 1.45), view(M.k1 + 0.2, 330, 0, 1.45), view(M.k3e + 0.1, 330, 0, 1.45), view(M.d08 - 0.1, 110, 0, 1.15)] },   // 一一划掉，最后稍稍退开
    { n: 'D08', img: 'n25', t0: M.d08, fade: 0.9, cam: [view(M.d08, 120, 300, 1.5), view(L(8).s1, 150, 282, 1.5), view(M.d08f + 1.3, 557, 0, 1.5), view(M.d08r, 557, 0, 1.5), view(L(9).s1 + 1.0, 470, 0, 1.5)] },   // 放下的笔 → 脸 → 顺着目光到玻璃上的倒影
    { n: 'D09', img: 'd06', t0: M.d09, fade: 1.8, memo: 1, cam: [view(M.d09, 520, 40, 1.42), view(M.d10, 557, 40, 1.5)] },   // 过去那个忙忙碌碌的自己
    { n: 'D10', img: 'd07', t0: M.d10, fade: 1.2, memo: plain, cam: [view(M.d10w, 90, 217, 1.3), full(L(11).s1 + 0.6)] }       // 上班路：退到全幅，纸边淡掉（接第五幕）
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
      if (s.memo) s.mr = el('rect', { width: 1920, height: 1080, fill: 'url(#' + mid + ')' }, s.g);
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
      if (typeof s.memo === 'function') show(s.mr, s.memo(t));
    }
    show(G.dark, 1 - ss(0, 0.5, t));            // 单看这一幕时开头很快亮起；结尾不收暗（接第五幕）
  };
})();

(window.SB_PARTS = window.SB_PARTS || []).push({ build: window.SB.build, render: window.SB.render });
