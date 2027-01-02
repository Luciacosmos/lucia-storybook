/* build 从 ../act02/js/scenes.js 拷来的，别改这里 */
window.TIMELINE = window.TL_PARTS[1];
/* 《通过星图，重新观看生命》第二幕「一座熟悉的办公楼」　整幕试片
   原画原样使用（生成素材时做的一处合成、一处调色见 build/build.py 的 art()）。
   镜头只做推拉、平移和叠化。放大一般不超过 1.5 倍；B01 起幅、B04 文件近景、B06 起幅到 2 倍。
   换画的时刻在 build/build.py 的 marks() 里（js/timeline.js 的 marks）。
   程序加上去的：开头雾中楼上慢慢移动的雾、空桌上晃动的树影。
   每一帧只由时间 t 算出来。原画坐标 1672×941。镜头关键帧 [时刻, 中心x, 中心y, 倍数]，贴边时自动收回来。 */
(function () {
  'use strict';
  var SB = window.SB, el = SB.el, ss = SB.ss, clamp = SB.clamp, tf = SB.tf, f1 = SB.f1, show = SB.show;
  var TL = window.TIMELINE, M = TL.marks, W = 1672, H = 941, K = 1920 / W, G = {}, V = '?v=1';
  function L(k) { return TL.shots[k - 1]; }
  function full(t) { return [t, 836, 470.5, 1.0]; }
  function view(t, x0, y0, s) { return [t, x0 + W / 2 / s, y0 + H / 2 / s, s]; }       // 左上角 + 倍数 → 关键帧
  var uid = 1000;                 // 从 1000 起：和序幕、第一幕接成一段时（../act00-02/）编号不撞
  function blur(df, sd) { var id = 'b' + (uid++), f = el('filter', { id: id, x: '-50%', y: '-50%', width: '200%', height: '200%' }, df); el('feGaussianBlur', { stdDeviation: sd }, f); return 'url(#' + id + ')'; }
  function pic(g, name) { return el('image', { href: 'img/' + name + '.jpg' + V, x: 0, y: 0, width: W, height: H, preserveAspectRatio: 'none' }, g); }

  var FX = {};
  /* 窗外的雾：和第一幕结尾同一套（几团很淡的白，慢慢横移），时间接着第一幕的 209.7 秒往下走 */
  FX.fog = function (g, df) {
    var id = 'cp' + (uid++), cp = el('clipPath', { id: id }, df); el('rect', { x: 0, y: 0, width: 1121, height: 764 }, cp);
    var z = el('g', { 'clip-path': 'url(#' + id + ')' }, g), fl = blur(df, 46);
    var bs = [[260, 330, 300, 90, 52, 0], [640, 250, 340, 80, 67, 2.1], [420, 520, 380, 70, 81, 4.0], [860, 430, 260, 75, 59, 1.2]].map(function (q) {
      return { e: el('ellipse', { cx: q[0], cy: q[1], rx: q[2], ry: q[3], fill: '#f3f1ee', filter: fl }, z), q: q };
    });
    return function (t0) {
      var t = t0 + (SB.fog0 || 209.7);    // 接成一段时由 ../act00-02/js/join.js 给出，雾不跳
      bs.forEach(function (b) { var q = b.q; tf(b.e, 'translate(' + f1(70 * Math.sin(t / q[4] * 6.283 + q[5])) + ',' + f1(10 * Math.sin(t / q[4] * 9.1 + q[5])) + ')'); show(b.e, 0.2 + 0.1 * Math.sin(t / (q[4] * 0.6) * 6.283 + q[5] * 2)); });
    };
  };
  /* B08 空桌上的树影：几团很淡的暗影在桌面和窗台的日光里慢慢晃。只落在桌面和窗台上 */
  FX.leaves = function (g, df) {
    var id = 'cp' + (uid++), cp = el('clipPath', { id: id }, df);
    el('polygon', { points: '436,546 1236,546 1330,596 312,596' }, cp); el('rect', { x: 450, y: 478, width: 790, height: 14 }, cp);
    var z = el('g', { 'clip-path': 'url(#' + id + ')' }, g), fl = blur(df, 7);
    var bs = [[520, 566, 46, 13, 5.1, 0], [640, 574, 60, 15, 6.3, 1.7], [770, 562, 40, 12, 4.4, 3.1], [880, 578, 66, 14, 7.2, 0.6], [990, 566, 44, 12, 5.6, 2.4], [1100, 576, 54, 13, 6.8, 4.2], [700, 484, 50, 8, 5.9, 1.1], [960, 484, 60, 8, 6.6, 3.5]].map(function (q) {
      return { e: el('ellipse', { cx: q[0], cy: q[1], rx: q[2], ry: q[3], fill: '#4a3a22', filter: fl }, z), q: q };
    });
    return function (t) {
      var on = ss(M.b08 + 0.6, M.b08 + 2.6, t);
      bs.forEach(function (b) { var q = b.q; tf(b.e, 'translate(' + f1(16 * Math.sin(t / q[4] * 6.283 + q[5]) + 6 * Math.sin(t / (q[4] * 0.37) * 6.283 + q[5] * 2)) + ',' + f1(2.5 * Math.sin(t / q[4] * 4.1 + q[5])) + ')'); show(b.e, on * (0.2 + 0.07 * Math.sin(t / (q[4] * 0.8) * 6.283 + q[5]))); });
    };
  };

  var SHOTS = [
    { n: 'A11', img: 'n3w', t0: 0, fade: 0, fx: ['fog'], cam: [view(0, 0, 0, 1.3)] },                                       // 第一幕末帧：雾里的楼
    { n: 'B01', img: 'm03g', t0: M.b01, fade: 1.8, cam: [view(M.b01 + 1.0, 185, 0, 2.0), full(M.b01e)] },                    // 楼的竖边 → 玻璃竖框 → 退开：陌生人、玻璃外的她
    { n: 'B02a', img: 'e08', t0: M.b02, fade: 0.9, cam: [full(M.b02 + 0.4), view(M.b02b, 470, 45, 1.5)] },                   // 电梯口送别：推向老上司和纸箱
    { n: 'B02b', img: 'e09', t0: M.b02b, fade: 0.6, cam: [full(M.b02b + 0.5), view(L(2).s1 + 1.0, 330, 40, 1.3)] },          // 公告板：三张纸 → 最新的一张（1.3 倍，底下一排方框让开字幕）
    { n: 'B03a', img: 'c10', t0: M.b03, fade: 0.9, cam: [full(M.b03), [L(3).s1 + 0.8, 836, 470.5, 1.05]] },                  // 走廊：去
    { n: 'B03b', img: 'c10r', t0: M.b03b, fade: 0, cam: [full(M.b03), [L(3).s1 + 0.8, 836, 470.5, 1.05]] },                  // 同一机位直接切：回
    { n: 'B04', img: 'd11', t0: M.b04, fade: 0.9, cam: [view(M.b04, 350, 90, 1.5), view(M.doc0, 350, 90, 1.5), view(M.doc1, 428, 255, 2.0)] },   // 从前：两人 → 笔尖和空格
    { n: 'B05a', img: 'd11b', t0: M.b05, fade: 0.8, cam: [view(M.b05, 350, 90, 1.5), [M.b05b + 0.3, 880, 425, 1.6]] },       // 现在：文件退回来，笔搁下了
    { n: 'B05b', img: 'c10p', t0: M.b05b, fade: 0.6, cam: [view(M.b05b, 420, 168, 1.5), view(M.b06, 392, 168, 1.5)] },       // 门口：指向走廊深处
    { n: 'B06', img: 'f12', t0: M.b06, fade: 1.0, cam: [view(M.b06, 170, 0, 2.0), view(M.fork0, 170, 0, 2.0), full(M.fork1)] },   // 一条走廊 → 退开：两条路，她停在中间
    { n: 'B07', img: 'w13', t0: M.b07, fade: 1.2, cam: [view(M.b07 + 0.5, 254, 90, 1.5), full(M.b07e)] },                    // 去年冬天
    { n: 'B08', img: 'w13e', t0: M.b08, fade: 2.0, fx: ['leaves'], cam: [full(M.b08)] }                                      // 同机位叠化：空出来的办公室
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
    SHOTS.forEach(function (s, i) {
      s.end = i + 1 < SHOTS.length ? SHOTS[i + 1].t0 + SHOTS[i + 1].fade / 2 : TL.dur + 1;
      s.g = el('g', {}, svg); s.g.style.display = 'none'; s.g._hid = 1;
      s.cg = el('g', {}, s.g);
      pic(s.cg, s.img);
      var og = el('g', {}, s.cg);
      s.dr = (s.fx || []).map(function (k) { return FX[k](og, df, s); });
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
    show(G.dark, 1 - ss(0, 0.5, t));            // 单看这一幕时开头很快亮起；结尾不收暗（接第三幕）
  };
})();

(window.SB_PARTS = window.SB_PARTS || []).push({ build: window.SB.build, render: window.SB.render });
