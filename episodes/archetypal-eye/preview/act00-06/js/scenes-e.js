/* build 从 ../act05/js/scenes.js 拷来的，别改这里 */
window.TIMELINE = window.TL_PARTS[4];
/* 《通过星图，重新观看生命》第五幕「让我们再看一遍」（原文稿第五、六、七幕）　整幕试片
   原画原样使用（客厅远景 n22 是第四幕提亮过的那一版；童年的街 sp 是第三幕挪过 1 像素、熄了门灯的那一版）。
   镜头只做推拉、平移和叠化，放大不超过 1.5 倍。换画和动作的时刻在 build/build.py 的 marks() 里（js/timeline.js 的 marks）。
   程序加上去的：两组三联画（三条等宽的竖条并排在纸色上，一格一格出现）、窗外的薄雾和热气（和第一幕同一套）、
   远处渐渐变浓的雾、组织架构图上飘过的薄雾、街口两条路尽头的雾、回忆镜头的暖色纸边；最后手册上的字是两张原画原地叠化。
   每一帧只由时间 t 算出来。原画坐标 1672×941。镜头关键帧 [时刻, 中心x, 中心y, 倍数]，贴边时自动收回来。 */
(function () {
  'use strict';
  var SB = window.SB, el = SB.el, ss = SB.ss, clamp = SB.clamp, tf = SB.tf, f1 = SB.f1, show = SB.show;
  var TL = window.TIMELINE, M = TL.marks, W = 1672, H = 941, K = 1920 / W, G = {}, V = '?v=1', PAPER = '#f3e2c4';
  function L(k) { return TL.shots[k - 1]; }
  function C(k, j) { return TL.shots[k - 1].cues[j].t0; }
  function full(t) { return [t, 836, 470.5, 1.0]; }
  function view(t, x0, y0, s) { return [t, x0 + W / 2 / s, y0 + H / 2 / s, s]; }       // 左上角 + 倍数 → 关键帧
  var uid = 4000;                 // 从 4000 起：和前面几幕接成一段时（../act00-05/）编号不撞
  function blur(df, sd) { var id = 'b' + (uid++), f = el('filter', { id: id, x: '-50%', y: '-50%', width: '200%', height: '200%' }, df); el('feGaussianBlur', { stdDeviation: sd }, f); return 'url(#' + id + ')'; }
  function pic(g, name, ext) { return el('image', { href: 'img/' + name + (ext || '.jpg') + V, x: 0, y: 0, width: W, height: H, preserveAspectRatio: 'none' }, g); }

  var FX = {};
  /* 三联画：三条 557 宽的竖条等宽并排在纸色上（不拉伸，缩到 538 宽，缝 14 像素），一格一格淡出来 */
  function triptych(strips, times) {
    return function (g, df) {
      var GAP = 14, SW = 538, SC = SW / 557, SH = Math.round(H * SC), Y0 = Math.round((H - SH) / 2);
      var ps = strips.map(function (q, i) {
        var x = GAP + i * (SW + GAP), id = 'tp' + (uid++), cp = el('clipPath', { id: id }, df);
        el('rect', { x: x, y: Y0, width: SW, height: SH }, cp);
        var pg = el('g', { 'clip-path': 'url(#' + id + ')' }, g);
        el('image', { href: 'img/' + q[0] + '.jpg' + V, x: 0, y: 0, width: W, height: H, preserveAspectRatio: 'none', transform: 'translate(' + f1(x - q[1] * SC) + ',' + Y0 + ') scale(' + SC + ')' }, pg);
        (new Image()).src = 'img/' + q[0] + '.jpg' + V;
        return pg;
      });
      return function (t) { ps.forEach(function (p, i) { show(p, ss(times[i], times[i] + 1.3, t)); }); };
    };
  }
  FX.tri1 = triptych([['f12', 530], ['n16', 400], ['n22', 1100]], [M.t1, M.t2, M.t3]);          // 走廊、街口、灯下：三种困境
  FX.tri2 = triptych([['e09', 690], ['lp', 620], ['d06', 550]], [M.u1, M.u2, M.u3]);            // 组织图、父亲修灯、手册：三种支撑
  /* 窗外的薄雾：和第一幕 A01–A03 同一套（只在两张图相同的那块窗景里飘） */
  FX.fog = function (g, df) {
    var id = 'cp' + (uid++), cp = el('clipPath', { id: id }, df); el('rect', { x: 0, y: 0, width: 1121, height: 764 }, cp);
    var z = el('g', { 'clip-path': 'url(#' + id + ')' }, g), fl = blur(df, 46);
    var bs = [[260, 330, 300, 90, 52, 0], [640, 250, 340, 80, 67, 2.1], [420, 520, 380, 70, 81, 4.0], [860, 430, 260, 75, 59, 1.2]].map(function (q) {
      return { e: el('ellipse', { cx: q[0], cy: q[1], rx: q[2], ry: q[3], fill: '#f3f1ee', filter: fl }, z), q: q };
    });
    return function (t) {
      bs.forEach(function (b) { var q = b.q; tf(b.e, 'translate(' + f1(70 * Math.sin(t / q[4] * 6.283 + q[5])) + ',' + f1(10 * Math.sin(t / q[4] * 9.1 + q[5])) + ')'); show(b.e, 0.2 + 0.1 * Math.sin(t / (q[4] * 0.6) * 6.283 + q[5] * 2)); });
    };
  };
  /* 杯口的一缕热气（和第一幕结尾一样淡） */
  FX.steam = function (g, df) {
    var x0 = 1321, y0 = 514, fl = blur(df, 5);
    var ps = [0, 1, 2].map(function (i) { return el('path', { fill: 'none', stroke: '#a3b1c2', 'stroke-width': 11 - i * 2, 'stroke-linecap': 'round', filter: fl, opacity: 0.3 }, g); });
    return function (t) {
      ps.forEach(function (p, i) {
        var d = '', n = 14, hgt = 96 + i * 16, ph = i * 2.1, j, u, x, y;
        for (j = 0; j <= n; j++) { u = j / n; y = y0 - u * hgt; x = x0 + (i - 1) * 7 * (1 - u) + Math.sin(u * 5.2 - t * (0.9 + i * 0.17) + ph) * (3 + 15 * u) + 9 * u * u; d += (j ? 'L' : 'M') + f1(x) + ',' + f1(y); }
        p.setAttribute('d', d);
      });
    };
  };
  /* E15：远处的雾慢慢变浓（只盖远处，近处的屋顶和亮窗留着），回到她之前退回去 */
  FX.far = function (g, df) {
    var fl = blur(df, 60), z = el('g', {}, g);
    var bs = [[420, 300, 420, 170, 1.0, 47, 0], [1000, 330, 520, 150, 1.0, 61, 1.7], [1450, 380, 330, 150, 0.9, 53, 3.1], [700, 120, 800, 120, 0.8, 71, 0.6]].map(function (q) {
      return { e: el('ellipse', { cx: q[0], cy: q[1], rx: q[2], ry: q[3], fill: '#f3f1ee', opacity: q[4], filter: fl }, z), q: q };
    });
    return function (t) {
      var a = 0.35 * ss(M.e15, M.far + 1.0, t) + 0.5 * ss(M.far + 1.0, M.far1, t); a *= 1 - ss(M.e16 + 0.2, M.e16p - 0.4, t);
      show(z, a);
      bs.forEach(function (b) { var q = b.q; tf(b.e, 'translate(' + f1(40 * Math.sin(t / q[5] * 6.283 + q[6])) + ',' + f1(8 * Math.sin(t / q[5] * 9.1 + q[6])) + ')'); });
    };
  };
  /* E17：几团薄雾从组织架构图上飘过，线变淡，方框都还在 */
  FX.chartfog = function (g, df) {
    var fl = blur(df, 55), z = el('g', {}, g);
    var bs = [[620, 300, 300, 120, 9, 0], [1150, 520, 320, 130, 11, 2.0], [880, 150, 260, 90, 13, 4.1]].map(function (q) {
      return { e: el('ellipse', { cx: q[0], cy: q[1], rx: q[2], ry: q[3], fill: '#f6eedd', filter: fl }, z), q: q };
    });
    return function (t) {
      show(z, 0.6 * ss(M.e17 + 0.6, L(32).s1, t));
      bs.forEach(function (b) { var q = b.q, u = t - M.e17; tf(b.e, 'translate(' + f1(-60 + 14 * u + 20 * Math.sin(u / q[4] * 6.283 + q[5])) + ',' + f1(10 * Math.sin(u / q[4] * 4.0 + q[5])) + ')'); });
    };
  };
  /* E18：雾只落在两条路的尽头，老人、长椅和钥匙不碰 */
  FX.roadfog = function (g, df) {
    var fl = blur(df, 50), z = el('g', {}, g);
    [[480, 205, 210, 125], [1200, 212, 210, 125]].forEach(function (q) { el('ellipse', { cx: q[0], cy: q[1], rx: q[2], ry: q[3], fill: '#f4efe6', filter: fl }, z); });
    return function (t) { show(z, 0.88 * ss(M.e18 + 0.5, L(33).s1 + 0.6, t)); };
  };

  var SHARE = [0, 60, 1.5];       // 03-worried 和 02 逐像素相同的那块窗景（x 0–1115、y 60–687）：在这个取景里两张图互换看不出
  var SHOTS = [
    { n: 'E01', img: 'd07', t0: 0, fade: 0, cam: [full(0)] },                                                               // 第四幕末帧：上班路，停住
    { n: 'E02', img: 'f12', t0: M.e02, fade: 0.9, cam: [full(M.e02), [M.e03, 836, 470.5, 1.04]] },                            // 公司：走廊的分岔
    { n: 'E03', img: 'n16', t0: M.e03, fade: 0.9, cam: [full(M.e03), [M.e04, 836, 470.5, 1.04]] },                            // 父亲：街口的长椅
    { n: 'E04', img: 'n22', t0: M.e04, fade: 0.9, cam: [full(M.e04), [M.e05, 900, 470.5, 1.05]] },                            // 她：隔着客厅，灯下一个人
    { n: 'E05', img: 'n25', t0: M.e05, fade: 1.2, cam: [view(M.e05, 120, 300, 1.5), view(L(6).s0 + 1.0, 150, 282, 1.5), view(M.e05f + 2.6, 557, 0, 1.5), view(M.e06, 540, 0, 1.5)] },   // 划掉的三行和放下的笔 → 脸和倒影
    { n: 'E06', img: null, t0: M.e06, fade: 1.4, fx: ['tri1'], cam: [full(M.e06), [M.e07, 836, 470.5, 1.03]] },               // 三个场景一格一格回来，到齐后安静 6 秒
    { n: 'E07a', img: 'm02', t0: M.e07, fade: 1.2, cam: [view(M.e07, 300, 110, 1.35), view(C(10, 2), 403, 157, 1.5)] },       // 看得见的：人、桌椅、房间
    { n: 'E07b', img: 'd11', t0: M.e07b, fade: 0.8, cam: [view(M.e07b, 350, 90, 1.5)] },                                      // 职责：文件递过去
    { n: 'E07c', img: 'e09', t0: M.e07c, fade: 0.8, cam: [view(M.e07c, 280, 20, 1.22), view(L(11).s1, 330, 40, 1.3)] },       // 隶属：方框和连线
    { n: 'E08', img: 'n26', t0: M.e08, fade: 1.4, cam: [view(M.e08w, 480, 40, 1.5), full(L(12).s1 + 0.3)] },                  // 线框叠成梁柱；退开，看见基础
    { n: 'E09', img: 'sp', t0: M.e09, fade: 1.0, memo: 1, cam: [full(M.e09 + 0.5), view(M.e10, 250, 70, 1.22)] },             // 年幼的她，父亲带着认路
    { n: 'E10', img: 'lp', t0: M.e10, fade: 0.9, memo: 1, cam: [view(M.e10 + 0.3, 300, 20, 1.3), view(L(15).s1, 400, 60, 1.5)] },   // 父亲知道怎么修
    { n: 'E11a', img: 'n21', t0: M.e11, fade: 0.9, memo: 1, cam: [view(M.e11, 520, 0, 1.42), view(M.e11b, 557, 0, 1.5)] },    // 后来，她长大了
    { n: 'E11b', img: 'd06', t0: M.e11b, fade: 0.8, memo: 1, cam: [view(M.e11b, 300, 130, 1.4), view(M.e12, 343, 150, 1.5)] },   // 一条条要做的事
    { n: 'E12', img: null, t0: M.e12, fade: 1.2, fx: ['tri2'], cam: [full(M.e12), [M.e13, 836, 470.5, 1.04]] },               // 三种支撑一格一格出现
    { n: 'E13', img: 'n3w', t0: M.e13, fade: 1.6, fx: ['fog', 'steam'], cam: [full(M.e13w), view(M.e14 - 0.4, SHARE[0], SHARE[1], SHARE[2])] },   // 回到那个早晨；顺她的目光看向窗外
    { n: 'E14', img: 'n02', t0: M.e14, fade: 0, fx: ['fog', 'far'],                                                          // 只剩城市：街道 → 远楼 → 收回来
      cam: [view(M.e14s, SHARE[0], SHARE[1], SHARE[2]), view(L(27).s1 - 0.5, 557, 250, 1.5), view(M.e15, 557, 250, 1.5), view(M.far + 3.2, 140, 20, 1.5), view(M.e16, 140, 20, 1.5), view(M.e16p - 0.2, SHARE[0], SHARE[1], SHARE[2])] },
    { n: 'E16', img: 'n3w', t0: M.e16p, fade: 0, fx: ['fog', 'steam'], cam: [view(M.e16p + 0.2, SHARE[0], SHARE[1], SHARE[2]), view(M.e16w + 2.6, 386, 0, 1.3)] },   // 同一块窗景换回她，退开
    { n: 'E17', img: 'e09', t0: M.e17, fade: 1.2, fx: ['chartfog'], cam: [view(M.e17, 330, 40, 1.3)] },                       // 组织架构图上的雾
    { n: 'E18', img: 'n16', t0: M.e18, fade: 1.0, fx: ['roadfog'], cam: [full(M.e18), [M.e19, 836, 430, 1.06]] },             // 路的尽头看不清了
    { n: 'E19a', img: 'd06', t0: M.e19, fade: 1.0, cam: [view(M.e19, 0, 105, 1.5)] },                                         // 写满的手册
    { n: 'E19b', img: 'd6b', t0: M.fadew + 1.25, fade: 2.5, cam: [view(M.e19, 0, 105, 1.5)] }                                 // 同一个取景：字淡进纸里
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
      if (s.img) pic(s.cg, s.img); else el('rect', { x: -40, y: -40, width: W + 80, height: H + 80, fill: PAPER }, s.cg);
      var og = el('g', {}, s.cg);
      s.dr = (s.fx || []).map(function (k) { return FX[k](og, df, s); });
      if (s.memo) s.mr = el('rect', { width: 1920, height: 1080, fill: 'url(#' + mid + ')' }, s.g);
      if (s.img && !seen[s.img]) { seen[s.img] = 1; (new Image()).src = 'img/' + s.img + '.jpg' + V; }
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
    show(G.dark, 1 - ss(0, 0.5, t));            // 单看这一幕时开头很快亮起；结尾不收暗（接制作第六幕）
  };
})();

(window.SB_PARTS = window.SB_PARTS || []).push({ build: window.SB.build, render: window.SB.render });
