/* build 从 ../act06/js/scenes.js 拷来的，别改这里 */
window.TIMELINE = window.TL_PARTS[5];
/* 《通过星图，重新观看生命》第六幕「从万千事物中，感受原型」（原文稿第八、九幕）　整幕试片
   原画原样使用（听音乐那张推近时换成窗外柔化过的 n31b；童年的街 sp 是第三幕处理过的那一版）。
   镜头只做推拉、平移和叠化，放大不超过 1.5 倍。换画和动作的时刻在 build/build.py 的 marks() 里（js/timeline.js 的 marks）。
   程序加上去的：山间的薄雾、两幅并置（F08，两组）、灯的呼吸光、回忆的暖色纸边、
   两枚占星符号和名字（SVG 线条，整幕同一套线形：夜空上是暖白，纸上是墨色；从夜空到纸面时墨色外面带一圈暖白细边）。
   每一帧只由时间 t 算出来。原画坐标 1672×941。镜头关键帧 [时刻, 中心x, 中心y, 倍数]，贴边时自动收回来。 */
(function () {
  'use strict';
  var SB = window.SB, el = SB.el, ss = SB.ss, clamp = SB.clamp, tf = SB.tf, f1 = SB.f1, show = SB.show, lerp = SB.lerp;
  var TL = window.TIMELINE, M = TL.marks, W = 1672, H = 941, K = 1920 / W, G = {}, V = '?v=2';
  function L(k) { return TL.shots[k - 1]; }
  function C(k, j) { return TL.shots[k - 1].cues[j].t0; }
  function full(t) { return [t, 836, 470.5, 1.0]; }
  function view(t, x0, y0, s) { return [t, x0 + W / 2 / s, y0 + H / 2 / s, s]; }       // 左上角 + 倍数 → 关键帧
  var uid = 5000;                 // 从 5000 起：和前面几幕接成一段时（../act00-06/）编号不撞
  function blur(df, sd) { var id = 'b' + (uid++), f = el('filter', { id: id, x: '-50%', y: '-50%', width: '200%', height: '200%' }, df); el('feGaussianBlur', { stdDeviation: sd }, f); return 'url(#' + id + ')'; }
  function pic(g, name) { (new Image()).src = 'img/' + name + '.jpg' + V; return el('image', { href: 'img/' + name + '.jpg' + V, x: 0, y: 0, width: W, height: H, preserveAspectRatio: 'none' }, g); }

  /* 山脊之间的薄雾（画在山谷银河那张的原画坐标里；F04 满幅和 F08 右边的小幅用同一套） */
  function mkfog(g, df, amt) {
    var fl = blur(df, 26), z = el('g', {}, g);
    var bs = [[760, 585, 250, 36, 41, 0], [1010, 648, 300, 40, 53, 1.9], [1330, 610, 260, 38, 47, 3.3], [1520, 705, 230, 42, 61, 0.8], [900, 715, 280, 34, 57, 4.4], [1180, 560, 200, 30, 67, 2.6]].map(function (q) {
      return { e: el('ellipse', { cx: q[0], cy: q[1], rx: q[2], ry: q[3], fill: '#c6d3df', filter: fl }, z), q: q };
    });
    return function (t) {
      show(z, amt);
      bs.forEach(function (b) { var q = b.q; tf(b.e, 'translate(' + f1(46 * Math.sin(t / q[4] * 6.283 + q[5])) + ',' + f1(7 * Math.sin(t / q[4] * 9.1 + q[5])) + ')'); show(b.e, 0.62 + 0.25 * Math.sin(t / (q[4] * 0.55) * 6.283 + q[5] * 2)); });
    };
  }
  var FX = {};
  FX.mfog = function (g, df) { return mkfog(g, df, 0.78); };
  /* 灯室里那盏灯的呼吸光（很淡，青年和老年两张一样） */
  FX.lamp = function (g, df) {
    var id = 'lg' + (uid++), rg = el('radialGradient', { id: id }, df);
    el('stop', { offset: 0, 'stop-color': '#ffe1a0', 'stop-opacity': 1 }, rg); el('stop', { offset: 1, 'stop-color': '#ffe1a0', 'stop-opacity': 0 }, rg);
    var e = el('ellipse', { cx: 1347, cy: 300, rx: 330, ry: 290, fill: 'url(#' + id + ')' }, g); e.style.mixBlendMode = 'screen';
    return function (t) { show(e, 0.17 + 0.08 * Math.sin(t * 1.25) + 0.04 * Math.sin(t * 3.3 + 1)); };
  };
  /* F08：两幅并置在暖纸上，先后两组。每幅 790×445（左 x 39、右 x 843，顶 y 145）。
     第一组：石桥近景 ｜ 老年守灯人近景；第二组：童年记忆（暖纸边）｜ 山间云雾。
     结尾右边那幅放大回满幅（和 F04、F09 同一个取景），接抬头看银河。 */
  FX.duo = function (g, df) {
    var BW = 790, BH = BW * H / W, BY = 145, XS = [39, 843], fs = blur(df, 7);
    function panel(name, x0, y0, s, side, extra) {
      var id = 'dp' + (uid++), cp = el('clipPath', { id: id }, df), cr = el('rect', {}, cp);
      var sh = el('rect', { fill: '#6e563c', filter: fs }, g);
      var pg = el('g', { 'clip-path': 'url(#' + id + ')' }, g), ig = el('g', {}, pg);
      pic(ig, name);
      var dr = extra ? extra(ig) : null;
      return function (t, op, u, push) {                      // op 透明度；u 0→1 放大回满幅；push 幅内很慢的一点推近
        var bw = lerp(BW, W, u), bx = lerp(XS[side], 0, u), by = lerp(BY, 0, u), bh = bw * H / W, k = bw * s / W * (1 + (push || 0));
        var cx = x0 + W / s / 2, cy = y0 + H / s / 2;
        cr.setAttribute('x', f1(bx)); cr.setAttribute('y', f1(by)); cr.setAttribute('width', f1(bw)); cr.setAttribute('height', f1(bh));
        sh.setAttribute('x', f1(bx + 2)); sh.setAttribute('y', f1(by + 5)); sh.setAttribute('width', f1(bw)); sh.setAttribute('height', f1(bh));
        tf(ig, 'translate(' + f1(bx + bw / 2 - cx * k) + ',' + f1(by + bh / 2 - cy * k) + ') scale(' + Math.round(k * 10000) / 10000 + ')');
        show(pg, op); show(sh, op * 0.42 * (1 - u));
        if (dr) dr(t);
      };
    }
    var a1 = panel('n27', 0, 85, 1.5, 0), a2 = panel('n28o', 260, 40, 1.3, 1);
    var b1 = panel('sp', 0, 0, 1, 0, function (ig) { el('rect', { width: W, height: H, fill: 'url(#' + G.mid + ')' }, ig); return null; });
    var b2 = panel('mt', 557, 290, 1.5, 1, function (ig) { return mkfog(ig, df, 0.92); });
    return function (t) {
      var sw = ss(M.f08b, M.f08b + 0.9, t), u = ss(M.f09, M.f09m, t), p = 0.035 * ss(M.f08, M.f09, t);
      a1(t, ss(M.f08 + 0.2, M.f08 + 1.2, t) * (1 - sw), 0, p);
      a2(t, ss(M.f08 + 1.0, M.f08 + 2.0, t) * (1 - ss(M.f08b + 0.3, M.f08b + 1.2, t)), 0, p);
      b1(t, sw * (1 - ss(M.f09, M.f09 + 0.8, t)), 0, p);
      b2(t, ss(M.f08b + 0.3, M.f08b + 1.2, t), u, 0);
    };
  };

  var KEEP = [full(M.f03 + 0.3), view(L(3).s0 + 3.2, 260, 40, 1.3)];                   // 守灯人：青年、老年同一套镜头，在 1.3 倍上叠化
  var MUS = [full(M.f18p), view(L(17).s1 + 0.3, 450, 0, 1.37)];                        // 听音乐：全幅 → 推近，唱臂和她同框
  var SHOTS = [
    { n: 'F01a', img: 'd6b', t0: 0, fade: 0, cam: [view(0, 0, 105, 1.5)] },                                                    // 第五幕末帧：空白的纸页，停住
    { n: 'F01b', img: 'n27', t0: M.f01b, fade: 2.4, cam: [view(L(2).s0 + 0.6, 0, 85, 1.5), full(L(2).s1 + 0.5)] },             // 纸页化成石桥的石纹；退开，看见整座桥和河
    { n: 'F03a', img: 'n28', t0: M.f03, fade: 1.3, fx: ['lamp'], cam: KEEP },                                                  // 青年守灯人
    { n: 'F03b', img: 'n28o', t0: M.f03x, fade: 1.9, fx: ['lamp'], cam: KEEP },                                                // 同一个人，同一盏灯，几十年以后
    { n: 'F04', img: 'mt', t0: M.f04, fade: 1.5, fx: ['mfog'], cam: [view(M.f04, 505, 290, 1.5), view(M.f05, 557, 290, 1.5)] },  // 山间的云雾
    { n: 'F05', img: 'sp', t0: M.f05, fade: 1.1, memo: 1, cam: [full(M.f05), [M.f06 + 0.5, 836, 470.5, 1.05]] },                // 渐渐淡去的记忆
    { n: 'F06', img: 'dr', t0: M.f06, fade: 1.0, cam: [view(M.f06, 386, 110, 1.3), [M.f07a + 0.5, 1060, 478, 1.38]] },          // 醒来后难以言说的梦
    { n: 'F07a', img: 'n27', t0: M.f07a, fade: 1.0, cam: [full(M.f07a), [M.f07b + 0.4, 780, 455, 1.05]] },                      // 自然界中的景象
    { n: 'F07b', img: 'e09', t0: M.f07b, fade: 0.7, cam: [view(M.f07b, 330, 40, 1.3)] },                                       // 人类社会中的制度
    { n: 'F07c', img: 'n25', t0: M.f07c, fade: 0.7, cam: [view(M.f07c, 530, 0, 1.44), view(M.f08, 557, 0, 1.5)] },             // 内心深处的感受
    { n: 'F08', img: 'pp', t0: M.f08, fade: 1.4, fx: ['duo'], cam: [full(0)] },                                                // 两幅并置，两组
    { n: 'F09', img: 'mt', t0: M.f09m, fade: 0, fx: ['mfog'], cam: [view(M.f09u, 557, 290, 1.5), view(L(10).s0 + 1.6, 557, 35, 1.5)] },   // 同一片山谷满幅；抬头看银河
    { n: 'F09p', img: 'n29', t0: M.f09p, fade: 2.0, cam: [full(0)] },                                                          // 两颗行星
    { n: 'SKY', img: 'sky', t0: M.pf + 0.65, fade: 1.3, cam: [full(0)] },                                                      // 行星淡进夜空
    { n: 'F12', img: 'pp', t0: M.pap, fade: 1.6, cam: [full(0)] },                                                             // 夜空化成暖纸
    { n: 'F13a', img: 'n26', t0: M.f13a, fade: 1.0, cam: [view(M.f13a, 462, 40, 1.47), view(M.f13b, 480, 40, 1.5)] },          // 一座建筑的骨架
    { n: 'F13b', img: 'n27', t0: M.f13b, fade: 0.6, cam: [view(M.f13b, 470, 230, 1.5), view(M.f13c, 500, 230, 1.5)] },         // 一条河流的两岸
    { n: 'F13c', img: 'd06', t0: M.f13c, fade: 0.6, cam: [view(M.f13c, 0, 105, 1.5)] },                                        // 长年的努力：写满的手册
    { n: 'F14', img: 'pp', t0: M.f14, fade: 1.2, cam: [full(0)] },                                                             // 回到纸面：土星符号，然后换成海王星符号
    { n: 'F16', img: 'n30', t0: M.f16, fade: 1.8, cam: [full(M.f16), [M.f17, 836, 445, 1.06]] },                               // 水中的颜料
    { n: 'F17', img: 'dr', t0: M.f17, fade: 0.8, cam: [full(0)] },                                                             // 梦境，全幅不动
    { n: 'F18', img: 'n31', t0: M.f18, fade: 1.0, cam: MUS },                                                                  // 沉浸在音乐里
    { n: 'F18b', img: 'n31b', t0: M.f18p + 1.7, fade: 3.2, cam: MUS },                                                         // 推近时窗外的夜景柔下来
    { n: 'F19', img: 'pp', t0: M.f19, fade: 2.0, cam: [full(0)] }                                                              // 暖纸上的两枚符号
  ];

  /* 两枚占星符号：20 单位高的线条，线宽 = 高 × 0.075。土星路径出自第二集 act06 的 chart.js，海王星是同一套线形补画的 */
  var GLY = {
    sat: { d: 'M-4,-10V5M-8,-6H1M-4,-2C0,-6 6,-4 5,1C4,5 1,6 3,10', name: '土星', ink: [0x8E, 0x3D, 0x22] },
    nep: { d: 'M0,-10V10M-5,5.5H5M-7,-10C-7,-3 -4,0 0,0C4,0 7,-3 7,-10M-8.6,-8L-7,-10L-5.4,-8M5.4,-8L7,-10L8.6,-8M-1.6,-8L0,-10L1.6,-8', name: '海王星', ink: [0x32, 0x5D, 0x78] }
  };
  var WARM = [246, 236, 214];
  function rgb(a, b, u) { return 'rgb(' + Math.round(lerp(a[0], b[0], u)) + ',' + Math.round(lerp(a[1], b[1], u)) + ',' + Math.round(lerp(a[2], b[2], u)) + ')'; }
  function mkGlyph(parent, q) {
    var g = el('g', {}, parent), at = { d: q.d, fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' };
    var pe = el('path', at, g), pc = el('path', at, g);
    var tx = { 'text-anchor': 'middle', 'dominant-baseline': 'central', 'font-family': '"SBKai","Kaiti SC","STKaiti","KaiTi",serif', text: q.name };
    var te = el('text', tx, g), tc = el('text', tx, g);
    pe.setAttribute('stroke', rgb(WARM, WARM, 0)); te.setAttribute('fill', rgb(WARM, WARM, 0)); te.setAttribute('stroke', rgb(WARM, WARM, 0)); te.setAttribute('stroke-linejoin', 'round');
    return function (o) {                      // o: x, y, h 符号中心和高；ny, ns 名字的位置和字号；op；ink 0 暖白 → 1 墨色；edge 白边 0–1
      show(g, o.op); if (o.op <= 0.004) return;
      var k = o.h / 20, col = rgb(WARM, q.ink, o.ink), t = 'translate(' + f1(o.x) + ',' + f1(o.y) + ') scale(' + Math.round(k * 1000) / 1000 + ')';
      tf(pe, t); tf(pc, t);
      pc.setAttribute('stroke', col); pc.setAttribute('stroke-width', 1.5);
      pe.setAttribute('stroke-width', f1(1.5 + 6 * o.edge / k)); show(pe, o.edge > 0.01 ? 1 : 0);
      [te, tc].forEach(function (e) { e.setAttribute('x', f1(o.x)); e.setAttribute('y', f1(o.ny)); e.setAttribute('font-size', f1(o.ns)); });
      tc.setAttribute('fill', col); te.setAttribute('stroke-width', f1(4.5 * o.edge)); show(te, o.edge > 0.01 ? 1 : 0);
    };
  }
  function symState(which, t) {
    var left = which === 'sat', x0 = left ? 500 : 1172, o;
    if (t < M.f14 - 1) {                                    // F10–F12：行星下面 → 换墨色加白边 → 纸面；土星移到正中，海王星暂时退去
      var u = left ? ss(M.pmv, M.pmv + 1.7, t) : 0;
      o = { x: lerp(x0, 836, u), y: lerp(575, 390, u), h: lerp(125, 180, u), ny: lerp(682, 540, u), ns: lerp(44, 52, u),
            ink: ss(M.pink, M.pink + 0.8, t), edge: ss(M.pink, M.pink + 0.8, t) * (1 - ss(M.pap + 0.8, M.pap + 1.7, t)) };
      o.op = left ? ss(M.g1, M.g1 + 0.9, t) * (1 - ss(M.f13a - 0.5, M.f13a + 0.3, t)) : ss(M.g2, M.g2 + 0.9, t) * (1 - ss(M.pmv - 0.1, M.pmv + 0.9, t));
    } else if (t < M.f19 - 1) {                             // F14 / F15：纸面正中，土星符号 → 海王星符号；海王星符号随纸面化进水里
      o = { x: 836, y: 390, h: 180, ny: 540, ns: 52, ink: 1, edge: 0 };
      o.op = left ? ss(M.f14, M.f14 + 0.8, t) * (1 - ss(M.f15 - 0.1, M.f15 + 0.7, t)) : ss(M.f15 + 0.2, M.f15 + 1.0, t) * (1 - ss(M.f16 - 0.5, M.f16 + 0.8, t));
    } else {                                                // F19：两枚左右并排，各占一边
      o = { x: x0, y: 390, h: 180, ny: 540, ns: 52, ink: 1, edge: 0, op: ss(M.f19g, M.f19g + 1.3, t) };
    }
    return o;
  }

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
      s.cg = el('g', {}, s.g);
      pic(s.cg, s.img);
      var og = el('g', {}, s.cg);
      s.dr = (s.fx || []).map(function (k) { return FX[k](og, df, s); });
      if (s.memo) s.mr = el('rect', { width: 1920, height: 1080, fill: 'url(#' + G.mid + ')' }, s.g);
    });
    G.sym = el('g', { transform: 'scale(' + K + ')' }, svg);
    G.sat = mkGlyph(G.sym, GLY.sat); G.nep = mkGlyph(G.sym, GLY.nep);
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
    G.sat(symState('sat', t)); G.nep(symState('nep', t));
    show(G.dark, 1 - ss(0, 0.5, t));            // 单看这一幕时开头很快亮起；结尾不收暗（接制作第七幕）
  };
})();

(window.SB_PARTS = window.SB_PARTS || []).push({ build: window.SB.build, render: window.SB.render });
