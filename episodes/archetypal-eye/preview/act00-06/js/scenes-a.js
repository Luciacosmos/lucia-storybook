/* build 从 ../act00-01/js/scenes.js 拷来的，别改这里 */
window.TIMELINE = window.TL_PARTS[0];
/* 《通过星图，重新观看生命》序幕 + 第一幕　整幕试片
   原画原样使用（生成素材时做的两处合成、一处修补见 build/build.py 的 art()）。
   镜头只做推拉、平移和叠化，单张原画放大不超过 1.5 倍。两处例外都只放大纸面：
     P05 右页排的《庄子·至乐》（3 倍，字是按 3 倍另做的一张，不糊）；
     P12 → A01 雾城印在右页上再推到满幅（城市全程用高清原图画）。
   换画的时刻在 build/build.py 的 marks() 里（js/timeline.js 的 marks）。
   程序加上去的：开头从暗处亮起、P08 的夜色软边、杯口的一缕热气、窗外慢慢移动的雾。
   每一帧只由时间 t 算出来。原画坐标 1672×941。镜头关键帧 [时刻, 中心x, 中心y, 倍数]，贴边时自动收回来。 */
(function () {
  'use strict';
  var SB = window.SB, el = SB.el, ss = SB.ss, clamp = SB.clamp, tf = SB.tf, f1 = SB.f1, show = SB.show;
  var TL = window.TIMELINE, M = TL.marks, D = window.DATA, W = 1672, H = 941, K = 1920 / W, G = {}, V = '?v=1';
  function L(k) { return TL.shots[k - 1]; }
  function C(k, j) { return L(k).cues[j].t0; }
  function full(t) { return [t, 836, 470.5, 1.0]; }
  function view(t, x0, y0, s) { return [t, x0 + W / 2 / s, y0 + H / 2 / s, s]; }       // 左上角 + 倍数 → 关键帧
  var uid = 0;
  function blur(df, sd) { var id = 'b' + (uid++), f = el('filter', { id: id, x: '-50%', y: '-50%', width: '200%', height: '200%' }, df); el('feGaussianBlur', { stdDeviation: sd }, f); return 'url(#' + id + ')'; }
  function pic(g, name, box) { return el('image', { href: 'img/' + name + '.jpg' + V, x: box ? box[0] : 0, y: box ? box[1] : 0, width: box ? box[2] : W, height: box ? box[3] : H, preserveAspectRatio: 'none' }, g); }

  var FX = {};
  /* P08：夜色软边。先只亮出桥，跟着旁白一圈圈放开，到「联系」撤掉 */
  FX.mask8 = function (g, df) {
    var cx = 1100, cy = 440, id = 'g' + (uid++);
    var rg = el('radialGradient', { id: id, gradientUnits: 'userSpaceOnUse', cx: cx, cy: cy, r: 300 }, df);
    [[0, 0], [0.5, 0], [0.78, 0.6], [1, 0.93]].forEach(function (q) { el('stop', { offset: q[0], 'stop-color': '#0a1124', 'stop-opacity': q[1] }, rg); });
    var r = el('rect', { x: -6000, y: -6000, width: 12000, height: 12000, fill: 'url(#' + id + ')' }, g);
    return function (t) {
      var k = SB.key([[M.road - 0.4, 1], [M.road + 2.2, 1.7], [M.scat, 1.9], [M.scat + 2.6, 3.0], [M.link + 1.6, 4.4]], t);
      tf(r, 'translate(' + cx + ',' + cy + ') scale(' + Math.round(k * 1000) / 1000 + ') translate(' + (-cx) + ',' + (-cy) + ')');
      show(r, 1 - ss(M.link - 0.6, M.link + 1.8, t));
    };
  };
  /* 窗外的雾：几团很淡的白，慢慢横移。只落在城市上（N02 / N03 相同的那一块里） */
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
  /* 杯口的一缕热气（淡灰蓝，杯口后面是浅色的雾，白色看不见）。A11 再回来时已经淡了 */
  FX.steam = function (g, df, s) {
    var x0 = 1321, y0 = 514, fl = blur(df, 5), late = s.n === 'A11';
    var ps = [0, 1, 2].map(function (i) { return el('path', { fill: 'none', stroke: '#a3b1c2', 'stroke-width': 11 - i * 2, 'stroke-linecap': 'round', filter: fl }, g); });
    return function (t) {
      var on = late ? 0.3 : ss(M.a03 - 0.6, M.a03 + 1.4, t);
      ps.forEach(function (p, i) {
        var d = '', n = 14, hgt = 96 + i * 16, ph = i * 2.1, j, u, x, y;
        for (j = 0; j <= n; j++) {
          u = j / n; y = y0 - u * hgt;
          x = x0 + (i - 1) * 7 * (1 - u) + Math.sin(u * 5.2 - t * (0.9 + i * 0.17) + ph) * (3 + 15 * u) + 9 * u * u;
          d += (j ? 'L' : 'M') + f1(x) + ',' + f1(y);
        }
        p.setAttribute('d', d);
        show(p, on * (0.5 - i * 0.08) * (0.75 + 0.25 * Math.sin(t * 0.7 + ph)));
      });
    };
  };

  var m = D.m01, yA = (m.mark[0] + m.mark[1]) / 2 + 52, yB = (m.read[0] + m.read[1]) / 2 + 26;
  var SHOTS = [
    /* ===== 序幕｜重新观看 ===== */
    { n: 'P01', img: 'r01', t0: 0, fade: 0, cam: [full(0)] },                                                           // 星空下，再见她（从暗处亮起）
    { n: 'P02', img: 'n01', t0: M.p02, fade: 1.2, cam: [view(M.p02, 557, 0, 1.5), view(M.pull0, 557, 0, 1.5), full(M.pull1)] },   // 严肃的男人 → 沿目光退开，看见他在喂猫
    { n: 'P03', img: 'r02', t0: M.p03, fade: 1.0, cam: [[M.p03 + 0.2, 1010, 400, 1.2], [M.p04, 1037.5, 388.5, 1.5]] },    // 桥上荐书：推向蓝封面的金太阳
    { n: 'P04', img: 'r03', t0: M.p04, fade: 0.5, cam: [[M.p04, 804, 472.2, 1.25], [M.p05 + 0.3, 828.4, 470.9, 1.05]] },   // 多年后的书桌：金太阳对在屏幕同一点上
    { n: 'P05', img: 'r04', t0: M.p05, fade: 0.9, over: [{ img: 'm01', box: m.box }],                                    // 当年划线的地方 → 当年没有划线的地方
      cam: [[M.p05 + 1.1, m.cx, yA, 3], [L(3).s1 + 0.2, m.cx, yB, 3]] },
    { n: 'P06', img: 'r05x', t0: M.p06, fade: 1.1, cam: [view(M.p06, 433, 0, 1.35), view(L(4).s1 + 0.6, 557, 0, 1.5)] },  // 托腮
    { n: 'P07a', img: 'r06', t0: M.p07a, fade: 1.1, cam: [full(M.p07a), [M.p07b, 836, 470.5, 1.05]] },                   // 岔路口
    { n: 'P07b', img: 'r07', t0: M.p07b, fade: 0.8, cam: [full(M.p07b), [M.p08, 836, 470.5, 1.04]] },                    // 桥上相遇
    { n: 'P08', img: 'r08', t0: M.p08, fade: 1.2, fx: ['mask8'],                                                         // 回望走过的路：从桥退到整幅
      cam: [[M.road, 1100, 440, 1.5], [M.scat, 1010, 450, 1.28], [M.link + 2.0, 836, 470.5, 1]] },
    { n: 'P09', img: 'r09', t0: M.p09, fade: 1.2, cam: [[M.p09 + 1.5, 900, 520, 1.5], [L(7).s1 - 0.3, 836, 470.5, 1]] },  // 同一座河谷：从灯火退到银河
    { n: 'P10', img: 'r10', t0: M.p10, fade: 1.0, cam: [[M.p10 + 0.8, 727, 409, 1.15], [L(8).s1 + 0.6, 925, 495, 1.15]] },// 灯下的星图：从脸移到纸上
    { n: 'P11a', img: 'r01', t0: M.p11a, fade: 1.2, cam: [full(M.p11a + 0.4), [M.p11b + 0.3, 643, 579, 1.3]] },          // 回到星空，轻推向她
    { n: 'P11b', img: 'r11', t0: M.p11b, fade: 0.9, cam: [full(M.p11b), [M.p12a, 836, 470.5, 1.05]] },                   // 过肩看书
    { n: 'P12a', img: 'r12', t0: M.p12a, fade: 1.0, cam: [view(M.p12a, 0, 0, 1.25), view(M.p12b, 12, 6, 1.3)] },         // 掀起一页（贴左上，避开月牙）
    { n: 'P12b', img: 'r04', t0: M.p12b, fade: 0.8,                                                                      // 雾城在右页 → 推进城里
      over: [{ img: 'n02p', box: D.city }, { img: 'n02', box: D.city, op: function (t, c) { return ss(2.1, 3.0, c[2]); } }],
      cam: [full(M.push), [M.a01, 1118, 387.5, 3.2154]] },
    /* ===== 第一幕｜一个寻常的早晨 ===== */
    { n: 'A01', img: 'n02', t0: M.a01, fade: 0, fx: ['fog'], cam: [full(M.a01 + 1.3), view(M.a02, 0, 60, 1.5)] },        // 城里起雾了
    { n: 'A02', img: 'n3w', t0: M.a02, fade: 0, fx: ['fog', 'steam'],                                                    // 同一块城市退开：手、杯子、她、窗框
      cam: [view(M.a02 + 0.5, 0, 60, 1.5), full(L(12).s1 + 0.4)] },
    { n: 'A04', img: 'n04', t0: M.a04, fade: 0.7, cam: [full(M.a05), view(M.a05 + 3.4, 100, 0, 1.5)] },                  // 十五年前：门口 → 她
    { n: 'A06', img: 'm02', t0: M.a06, fade: 0.8, cam: [[M.a06, 960, 470.5, 1.4], [M.a07, 960, 470.5, 1.5]] },           // 如今的她
    { n: 'A07', img: 'n05', t0: M.a07, fade: 0.9, over: [{ img: 'photo', box: [124, 224, 600, 346] }],                   // 合影 → 书架 → 十五本手册
      cam: [[M.wide, 424, 397, 2.3], view(L(17).s0 + 2.2, 0, 107, 1.5), view(M.a08, 0, 107, 1.5), view(M.a08e, 557, 107, 1.5)] },
    { n: 'A09', img: 'n06', t0: M.a09, fade: 1.0, cam: [full(M.near0), view(M.near1, 343, 186, 1.5)] },                  // 年末的满足
    { n: 'A10', img: 'n07', t0: M.a10, fade: 1.0, cam: [full(M.a10 + 0.6), view(L(20).s1 + 0.6, 120, 20, 1.15)] },       // 看得见的前方
    { n: 'A11', img: 'n3w', t0: M.a11, fade: 1.3, fx: ['fog', 'steam'], cam: [full(M.tower), view(TL.dur - 1.2, 0, 0, 1.3)] }   // 还是那个早晨 → 雾里的楼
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
      (s.over || []).forEach(function (o) { o.e = pic(s.cg, o.img, o.box); });
      var og = el('g', {}, s.cg);
      s.dr = (s.fx || []).map(function (k) { return FX[k](og, df, s); });
      [s.img].concat((s.over || []).map(function (o) { return o.img; })).forEach(function (nm) { if (!seen[nm]) { seen[nm] = 1; (new Image()).src = 'img/' + nm + '.jpg' + V; } });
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
      if (s.over) for (j = 0; j < s.over.length; j++) if (s.over[j].op) show(s.over[j].e, s.over[j].op(t, c));
      for (j = 0; j < s.dr.length; j++) s.dr[j](t, c);
    }
    show(G.dark, 1 - ss(0.2, 2.4, t));          // 开头从暗处亮起；结尾不收暗（接第二幕）
  };
})();

(window.SB_PARTS = window.SB_PARTS || []).push({ build: window.SB.build, render: window.SB.render });
