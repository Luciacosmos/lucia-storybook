/* build 从 ../act08/js/scenes.js 拷来的，别改这里 */
window.TIMELINE = window.TL_PARTS[7];
/* 《通过星图，重新观看生命》第八幕「合上星图」（原文稿第十二幕）　整幕试片
   原画原样使用（n3wp、pgs 是 build 里做的副本：窗前那幅印在书页上的样子）。
   换画和动作的时刻在 build/build.py 的 marks() 里（js/timeline.js 的 marks）。
   程序画的：收拢的圆窗和纸上的星图（和第七幕同一套画法）、两幅并排和纸上的两张插画、暗场里的银幕和前排剪影、
   书页上贴的画、片名、窗外慢慢移动的雾。
   每一帧只由时间 t 算出来。原画坐标 1672×941。镜头关键帧 [时刻, 中心x, 中心y, 倍数]，贴边时自动收回来。 */
(function () {
  'use strict';
  var SB = window.SB, el = SB.el, ss = SB.ss, clamp = SB.clamp, tf = SB.tf, f1 = SB.f1, show = SB.show, lerp = SB.lerp;
  var TL = window.TIMELINE, M = TL.marks, W = 1672, H = 941, K = 1920 / W, G = {}, V = '?v=1';
  function L(k) { return TL.shots[k - 1]; }
  function C(k, j) { return TL.shots[k - 1].cues[j].t0; }
  function full(t) { return [t, 836, 470.5, 1.0]; }
  function view(t, x0, y0, s) { return [t, x0 + W / 2 / s, y0 + H / 2 / s, s]; }       // 左上角 + 倍数 → 关键帧
  var uid = 7000;                 // 从 7000 起：和前面几幕接成一段时（../act00-08/）编号不撞
  function blur(df, sd) { var id = 'b' + (uid++), f = el('filter', { id: id, x: '-50%', y: '-50%', width: '200%', height: '200%' }, df); el('feGaussianBlur', { stdDeviation: sd }, f); return 'url(#' + id + ')'; }
  function pic(g, name) { (new Image()).src = 'img/' + name + '.jpg' + V; return el('image', { href: 'img/' + name + '.jpg' + V, x: 0, y: 0, width: W, height: H, preserveAspectRatio: 'none' }, g); }
  function r4(n) { return Math.round(n * 10000) / 10000; }
  var CX = 836, CY = 390, INK = '#4a3a2c', RED = '#dd3333', WARM = 'rgb(246,236,214)', FONT = '"SBKai","Kaiti SC","STKaiti","KaiTi",serif';
  var SAT = 'M-4,-10V5M-8,-6H1M-4,-2C0,-6 6,-4 5,1C4,5 1,6 3,10';
  var NEP = 'M0,-10V10M-5,5.5H5M-7,-10C-7,-3 -4,0 0,0C4,0 7,-3 7,-10M-8.6,-8L-7,-10L-5.4,-8M5.4,-8L7,-10L8.6,-8M-1.6,-8L0,-10L1.6,-8';

  /* 星图（和第七幕同一套：两圈 285、210，12 个刻度，四分相虚线，土星在左、海王星在上）。mono 给颜色就全用这一种颜色 */
  function chart(parent, mono, bare) {      // bare：印在书页上的那一张，符号底下不垫纸色
    var g = el('g', {}, parent), ink = mono || INK, red = mono || RED;
    el('circle', { cx: CX, cy: CY, r: 285, fill: 'none', stroke: ink, 'stroke-width': mono ? 2.4 : 3, 'stroke-opacity': mono ? 0.9 : 0.75 }, g);
    el('circle', { cx: CX, cy: CY, r: 210, fill: 'none', stroke: ink, 'stroke-width': mono ? 1.8 : 2.2, 'stroke-opacity': mono ? 0.8 : 0.6 }, g);
    for (var i = 0; i < 12; i++) {
      var a = i * Math.PI / 6, c = Math.cos(a), s = Math.sin(a);
      el('line', { x1: f1(CX + c * 285), y1: f1(CY + s * 285), x2: f1(CX + c * 271), y2: f1(CY + s * 271), stroke: ink, 'stroke-width': 2.2, 'stroke-opacity': 0.8 }, g);
    }
    el('line', { x1: 686, y1: 390, x2: 836, y2: 240, stroke: red, 'stroke-width': mono ? 3 : 4, 'stroke-dasharray': '15 9', 'stroke-linecap': 'round' }, g);
    el('circle', { cx: 686, cy: 390, r: 6.5, fill: red }, g); el('circle', { cx: 836, cy: 240, r: 6.5, fill: red }, g);
    [[SAT, 626, 390, 'rgb(142,61,34)'], [NEP, 836, 105, 'rgb(50,93,120)']].forEach(function (q) {
      if (!mono && !bare) el('path', { d: q[0], fill: 'none', stroke: '#f1e1c2', 'stroke-width': 4.2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', transform: 'translate(' + q[1] + ',' + q[2] + ') scale(3)' }, g);   // 压住底下的圈线
      el('path', { d: q[0], fill: 'none', stroke: mono || q[3], 'stroke-width': 1.5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', transform: 'translate(' + q[1] + ',' + q[2] + ') scale(3)' }, g);
    });
    return g;
  }

  var FX = {};
  /* H01：夜窗收回圆窗。第七幕末帧（n32c，1.05 倍，右上角不动）先把原画上的 (852,405) 对到圆心，圆从画外收到半径 330；
     半径小于 406 以后画面跟着圆一起缩（倍数 = 半径 ÷ 387），四边和圆顶都不露底。星图先以暖白细线浮在夜窗上，
     夜色化成纸以后换成墨色，停约 1 秒再淡成空白的暖纸。 */
  FX.circle = function (g, df) {
    var id = 'zc' + (uid++), cp = el('clipPath', { id: id }, df), cc = el('circle', { cx: CX, cy: CY }, cp);
    var pg = el('g', { 'clip-path': 'url(#' + id + ')' }, g), ig = el('g', {}, pg);
    pic(ig, 'n32c');
    var ring = el('circle', { cx: CX, cy: CY, fill: 'none', stroke: INK, 'stroke-width': 2.5 }, g);
    var ci = chart(g, null), cw = chart(g, WARM);
    return function (t) {
      var u = ss(M.zc0 + 0.1, M.zc1, t), a = ss(M.zc0, M.zc0 + 1.1, t), r = lerp(1010, 330, u), s = 1.05 * Math.min(1, r / 406);
      cc.setAttribute('r', f1(r)); ring.setAttribute('r', f1(r));
      tf(ig, 'translate(' + f1(lerp(811.0, CX, a) - 852 * s) + ',' + f1(lerp(425.25, CY, a) - 405 * s) + ') scale(' + r4(s) + ')');
      var p = ss(M.zpap, M.zpap + 2.2, t), w = ss(M.zln, M.zln + 1.5, t), out = 1 - ss(M.zout, M.zout + 1.1, t);
      show(pg, 1 - p); show(ring, 0.55 * ss(M.zc1 - 0.8, M.zc1, t) * (1 - p));
      show(cw, 0.92 * w * (1 - ss(M.zpap, M.zpap + 1.6, t))); show(ci, ss(M.zpap + 0.5, M.zpap + 2.2, t) * out);
    };
  };
  /* 窗外的雾：几团很淡的白，慢慢横移。只落在城市上（02 / 03-worried 相同的那一块里）。做法同第一幕 */
  FX.fog = function (g, df, s) {
    var id = 'cp' + (uid++), cp = el('clipPath', { id: id }, df); el('rect', { x: 0, y: 0, width: 1121, height: 764 }, cp);
    var z = el('g', { 'clip-path': 'url(#' + id + ')' }, g), fl = blur(df, 46);
    var bs = [[260, 330, 300, 90, 52, 0], [640, 250, 340, 80, 67, 2.1], [420, 520, 380, 70, 81, 4.0], [860, 430, 260, 75, 59, 1.2]].map(function (q) {
      return { e: el('ellipse', { cx: q[0], cy: q[1], rx: q[2], ry: q[3], fill: '#f3f1ee', filter: fl }, z), q: q };
    });
    return function (t) {
      var k = s.n === 'H10a' ? 1 - ss(M.z17b - 1.6, M.z17b - 0.2, t) : 1;             // 退回书页之前雾先停
      bs.forEach(function (b) { var q = b.q; tf(b.e, 'translate(' + f1(70 * Math.sin(t / q[4] * 6.283 + q[5])) + ',' + f1(10 * Math.sin(t / q[4] * 9.1 + q[5])) + ')'); show(b.e, k * (0.2 + 0.1 * Math.sin(t / (q[4] * 0.6) * 6.283 + q[5] * 2))); });
    };
  };
  /* H05–H07：两幅并排。格子 [x, y, 宽, 高]、裁框 [x, y, 宽, 高]（原画坐标），裁框居中铺满格子。
     右格：握笔的手（H04 的取景，满幅）→ 让到右半边、放大到 2 倍 → 在同一张画里退到她的脸；
     左格：握钥匙的手（1.1 倍）→ 长椅上的老人（1.5 倍）；最后两格缩成纸上的两张插画（0.66 倍，纸缝 26）。 */
  FX.dip = function (g, df) {
    var fs = blur(df, 7);
    function panel(names) {
      var id = 'zp' + (uid++), cp = el('clipPath', { id: id }, df), cr = el('rect', {}, cp);
      var sh = el('rect', { fill: '#6e563c', filter: fs }, g);
      var pg = el('g', { 'clip-path': 'url(#' + id + ')' }, g);
      var im = names.map(function (nm) { var e = el('g', {}, pg); pic(e, nm); return e; });
      var edge = el('rect', { fill: 'none', stroke: '#5a4632', 'stroke-width': 1.5, 'stroke-opacity': 0.55 }, g);
      return function (op, R, crops, ops, frame) {
        [cr, sh, edge].forEach(function (e, j) { e.setAttribute('x', f1(R[0] + (j === 1 ? 2 : 0))); e.setAttribute('y', f1(R[1] + (j === 1 ? 5 : 0))); e.setAttribute('width', f1(R[2])); e.setAttribute('height', f1(R[3])); });
        im.forEach(function (e, j) {
          var c = crops[j], k = Math.max(R[2] / c[2], R[3] / c[3]);
          tf(e, 'translate(' + f1(R[0] + R[2] / 2 - (c[0] + c[2] / 2) * k) + ',' + f1(R[1] + R[3] / 2 - (c[1] + c[3] / 2) * k) + ') scale(' + r4(k) + ')');
          show(e, ops[j]);
        });
        show(pg, op); show(sh, op * 0.42 * frame); show(edge, op * frame);
      };
    }
    function mix(a, b, u) { return a.map(function (v, i) { return lerp(v, b[i], u); }); }
    var pl = panel(['k17', 'n16']), pr = panel(['n23']);
    var RF = [0, 0, W, H], RR = [838, 0, 834, H], RL = [0, 0, 834, H], SR = [849, 120, 550, 621], SL = [273, 120, 550, 621];
    var HAND0 = [400, 314, W / 1.5, H / 1.5], HAND = [640, 400, 417, 470.5], FACE = [700, 0, 834, H], KEY = [330, 86, 834 / 1.1, H / 1.1], OLD = [400, 170, 556, 627];
    return function (t) {
      var u10 = ss(M.z10, M.z10 + 1.7, t), u12 = ss(M.z12r, M.z12r + 3.2, t), u14 = ss(M.z14, M.z14 + 2.8, t);
      pr(1, mix(mix(RF, RR, u10), SR, u14), [mix(mix(HAND0, HAND, u10), FACE, u12)], [1], u14);
      pl(ss(M.z10l, M.z10l + 1.1, t), mix(RL, SL, u14), [KEY, OLD], [1, ss(M.z12l, M.z12l + 0.9, t)], u14);
    };
  };
  /* H09：暗场里的银幕。神话那幅缩到 0.6 倍放在银幕上，前排观众只有剪影；然后走进画里：满幅，再推到 1.5 倍（x 83、y 86），
     两只手之间的空当落在屏幕正中，接父女牵手。 */
  FX.cinema = function (g, df) {
    var glow = el('rect', { x: 334, y: 70, width: 1003, height: 565, fill: '#d98a55', filter: blur(df, 70) }, g);
    var ig = el('g', {}, g); pic(ig, 'n33');
    var sg = el('g', {}, g), r = SB.rng(4), x;
    for (x = 90; x < W + 80; x += 168) {
      var cx = x + (r() - 0.5) * 44, top = 690 + (r() - 0.5) * 48, rr = 46 + (r() - 0.5) * 11;
      el('ellipse', { cx: f1(cx), cy: f1(top + rr + 4), rx: f1(rr), ry: f1(rr + 4), fill: '#040407' }, sg);
      el('rect', { x: f1(cx - rr * 2.1), y: f1(top + 2 * rr - 6), width: f1(rr * 4.2), height: 400, rx: 60, fill: '#040407' }, sg);
    }
    var A = [334.4, 70, 0.6], B = [0, 0, 1], Cc = [-83 * 1.5, -86 * 1.5, 1.5];
    return function (t) {
      var u1 = ss(M.z16p, M.z16f, t), u2 = ss(M.z16f - 0.25, M.z16b - 0.15, t);
      var a = u2 > 0 ? B : A, b = u2 > 0 ? Cc : B, u = u2 > 0 ? u2 : u1;
      tf(ig, 'translate(' + f1(lerp(a[0], b[0], u)) + ',' + f1(lerp(a[1], b[1], u)) + ') scale(' + r4(lerp(a[2], b[2], u)) + ')');
      show(glow, 0.34 * (1 - u1)); show(sg, 1 - ss(0.1, 0.8, u1));
      tf(sg, 'translate(0,' + f1(520 * u1) + ')');
    };
  };

  /* 书的左页印着那张星图（和 H01 合上的是同一张）：R04 左页正中 (552,390)、0.7 倍；R11 左页按透视 (822,236)、0.21 倍 */
  var PAGE = [858, 241, 520, 293];                                                   // R04 右页上贴画的位置（和序幕 P12 同一处）
  var DESK = [view(M.z09, 557, 0, 1.5), view(M.z09 + 1.9, 400, 314, 1.5)], SHD = [view(0, 420, 0, 1.5)];
  var SHOTS = [
    { n: 'H01', img: 'pp', t0: 0, fade: 0, fx: ['circle'], cam: [full(0)] },                                                     // 夜窗收成圆；纸上的星图
    { n: 'H02a', img: 'n02', t0: M.z02, fade: 1.5, fx: ['fog'], cam: [full(M.z03), view(L(3).s1, 0, 60, 1.5)] },                 // 回到起雾的早晨
    { n: 'H02b', img: 'n3w', t0: M.z04, fade: 0, fx: ['fog'], cam: [view(M.z05, 0, 60, 1.5), full(L(5).s1 + 0.6)] },             // 同一块城市退开：端咖啡的她
    { n: 'H03a', img: 'n16', t0: M.z06, fade: 0.9, cam: [full(M.z06), [M.z07, 836, 450, 1.04]] },                                // 长椅上的老人
    { n: 'H03b', img: 'k17', t0: M.z07, fade: 0.5, cam: [view(0, 200, 140, 1.2)] },                                              // 握钥匙的手
    { n: 'H04', img: 'n23', t0: M.z08, fade: 0.9, cam: DESK },                                                                   // 书桌前的她 → 握笔的手
    { n: 'H05', img: 'pp', t0: M.z10, fade: 0, fx: ['dip'], cam: [full(0)] },                                                    // 两幅并排 → 纸上的两张插画
    { n: 'H08', img: 'r10', t0: M.z15, fade: 1.4, cam: [view(M.z15, 372, 292, 1.5), view(M.z16, 388, 292, 1.5)] },               // 灯下的星图
    { n: 'H09a', bg: '#17141d', t0: M.z16, fade: 1.0, fx: ['cinema'], cam: [full(0)] },                                          // 银幕 → 神话
    { n: 'H09c', img: 'sp', t0: M.z16b, fade: 0.5, memo: 1, cam: [view(0, 198, 150, 1.4)] },                                     // 父女牵手
    { n: 'H09d', img: 'n05', t0: M.z16c, fade: 0.8, cam: [view(C(16, 5) - 0.4, 730, 135, 1.78), [L(17).s0 - 0.6, 1254, 400, 2.0]] },   // 书架（不横移，句尾推向星扣）
    { n: 'H10a', img: 'n3w', t0: M.z17, fade: 1.0, fx: ['fog'], cam: [full(0)] },                                                // 回到窗前
    { n: 'H10b', img: 'r04', t0: M.z17b, fade: 0,                                                                                // 退回书页（序幕 P12 反过来走）
      over: [{ chart: [0.7, 0, 0, 0.7, -33.2, 117] }, { img: 'n3wp', box: PAGE }, { img: 'n3w', box: PAGE, op: function (t, c) { return ss(2.1, 3.0, c[2]); } }],
      cam: [[M.z17b, 1118, 387.5, 3.2154], full(M.z17c)] },
    { n: 'H11a', img: 'r11', t0: M.z18, fade: 0.8, over: [{ chart: [0.1966, 0.0739, -0.0914, 0.189, 693.3, 100.5], thick: 2.2 }, { img: 'pgs', mat: [173 / W, 47 / W, -35 / H, 94 / H, 941, 197] }], cam: SHD },   // 肩后：她读到这里
    { n: 'H11b', img: 'm04', t0: M.z18b, fade: 0.4, cam: SHD },                                                                  // 合上书
    { n: 'H12a', img: 'e02', t0: M.z19, fade: 0.6, cam: [full(M.z19), [M.z19b + 0.4, 836, 440, 1.05]] },                         // 仰望
    { n: 'H12b', img: 'm05', t0: M.z19b, fade: 0.8, cam: [full(M.z19b), [TL.dur, 836, 440, 1.03]] }                              // 山谷；片名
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
    var df = el('defs', {}, svg);
    G.bg = el('rect', { width: 1920, height: 1080, fill: '#0d1424' }, svg);
    G.mid = 'rg' + (uid++); var mg = el('radialGradient', { id: G.mid, cx: '50%', cy: '48%', r: '72%' }, df);      // 回忆的纸边：四周一圈暖色，中间不动
    el('stop', { offset: 0.55, 'stop-color': '#f1dcb0', 'stop-opacity': 0 }, mg); el('stop', { offset: 1, 'stop-color': '#f1dcb0', 'stop-opacity': 0.62 }, mg);
    SHOTS.forEach(function (s, i) {
      s.end = i + 1 < SHOTS.length ? SHOTS[i + 1].t0 + SHOTS[i + 1].fade / 2 : TL.dur + 1;
      s.g = el('g', {}, svg); s.g.style.display = 'none'; s.g._hid = 1;
      if (s.bg) el('rect', { width: 1920, height: 1080, fill: s.bg }, s.g);
      s.cg = el('g', {}, s.g);
      if (s.img) pic(s.cg, s.img);
      (s.over || []).forEach(function (o) {
        if (o.chart) { o.e = chart(s.cg, null, 1); o.e.setAttribute('transform', 'matrix(' + o.chart.join(',') + ')'); o.e.setAttribute('opacity', o.thick ? 0.95 : 0.82); if (o.thick) [].forEach.call(o.e.childNodes, function (c) { var w = c.getAttribute('stroke-width'); if (w) c.setAttribute('stroke-width', w * o.thick); }); return; }   // 左页上的星图（Lucia 2027-01-02 定）
        o.e = pic(s.cg, o.img);
        if (o.box) { o.e.setAttribute('x', o.box[0]); o.e.setAttribute('y', o.box[1]); o.e.setAttribute('width', o.box[2]); o.e.setAttribute('height', o.box[3]); }
        if (o.mat) o.e.setAttribute('transform', 'matrix(' + o.mat.map(function (v) { return Math.round(v * 1e6) / 1e6; }).join(',') + ')');
      });
      var og = el('g', {}, s.cg);
      s.dr = (s.fx || []).map(function (k) { return FX[k](og, df, s); });
      if (s.memo) s.mr = el('rect', { width: 1920, height: 1080, fill: 'url(#' + G.mid + ')' }, s.g);
    });
    /* 片名：一行暖白字，上方夜空（原画坐标 x 238–1434、y 200–300），后面一圈深蓝的软影 */
    G.title = el('g', { transform: 'scale(' + K + ')' }, svg);
    var at = { x: 843, y: 250, 'font-size': 96, 'letter-spacing': 14, 'text-anchor': 'middle', 'dominant-baseline': 'central', 'font-family': FONT, text: '通过星图，重新观看生命' };
    var sh = el('text', at, G.title); sh.setAttribute('fill', '#0b1430'); sh.setAttribute('stroke', '#0b1430'); sh.setAttribute('stroke-width', 10); sh.setAttribute('filter', blur(df, 9)); sh.setAttribute('opacity', 0.75);
    var tx = el('text', at, G.title); tx.setAttribute('fill', WARM);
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
      if (s.over) for (j = 0; j < s.over.length; j++) if (s.over[j].op) show(s.over[j].e, s.over[j].op(t, c));
      for (j = 0; j < s.dr.length; j++) s.dr[j](t, c);
    }
    show(G.title, ss(M.z20, M.z20 + 1.7, t) * (1 - ss(M.z20o, M.z20o + 1.6, t)));
    show(G.dark, Math.max(1 - ss(0, 0.5, t), ss(M.zend, TL.dur - 0.2, t)));     // 单看这一幕时开头很快亮起；全片在这里结束，收暗
  };
})();

(window.SB_PARTS = window.SB_PARTS || []).push({ build: window.SB.build, render: window.SB.render });
