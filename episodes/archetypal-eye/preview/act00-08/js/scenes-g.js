/* build 从 ../act07/js/scenes.js 拷来的，别改这里 */
window.TIMELINE = window.TL_PARTS[6];
/* 《通过星图，重新观看生命》第七幕「打开她的星图」（原文稿第十、十一幕）　整幕试片
   原画原样使用（组织图连线洇开 e09m、岔路口远处柔化 n16s、夜窗三态 n32a/b/c 是 build 里做的副本；童年的街 sp、客厅远景 n22 是前几幕处理过的那一版）。
   换画和动作的时刻在 build/build.py 的 marks() 里（js/timeline.js 的 marks）。
   程序画的：简化的星图（同心两圈、12 个刻度、两条半径、直角、四分相红虚线、说明字，标着「故事示意」）、
   穿过图心的圆窗、左上角的符号小签（海王星 四分 土星）、三联画。符号和第六幕是同一套线形。
   每一帧只由时间 t 算出来。原画坐标 1672×941。镜头关键帧 [时刻, 中心x, 中心y, 倍数]，贴边时自动收回来。 */
(function () {
  'use strict';
  var SB = window.SB, el = SB.el, ss = SB.ss, clamp = SB.clamp, tf = SB.tf, f1 = SB.f1, show = SB.show, lerp = SB.lerp;
  var TL = window.TIMELINE, M = TL.marks, W = 1672, H = 941, K = 1920 / W, G = {}, V = '?v=1';
  function L(k) { return TL.shots[k - 1]; }
  function C(k, j) { return TL.shots[k - 1].cues[j].t0; }
  function full(t) { return [t, 836, 470.5, 1.0]; }
  function view(t, x0, y0, s) { return [t, x0 + W / 2 / s, y0 + H / 2 / s, s]; }       // 左上角 + 倍数 → 关键帧
  var uid = 6000;                 // 从 6000 起：和前面几幕接成一段时（../act00-07/）编号不撞
  function blur(df, sd) { var id = 'b' + (uid++), f = el('filter', { id: id, x: '-50%', y: '-50%', width: '200%', height: '200%' }, df); el('feGaussianBlur', { stdDeviation: sd }, f); return 'url(#' + id + ')'; }
  function pic(g, name) { (new Image()).src = 'img/' + name + '.jpg' + V; return el('image', { href: 'img/' + name + '.jpg' + V, x: 0, y: 0, width: W, height: H, preserveAspectRatio: 'none' }, g); }
  function r4(n) { return Math.round(n * 10000) / 10000; }
  var CX = 836, CY = 390, INK = '#4a3a2c', RED = '#dd3333', FONT = '"SBKai","Kaiti SC","STKaiti","KaiTi",serif';

  var FX = {};
  /* G04：穿过图心的圆窗。走廊先缩小放在圆里（两扇远窗、分岔的墙角和她都在圈里），随圆孔变大再放大，最后贴满画面。
     四个阶段 [时刻, 圆半径, 走廊倍数, 走廊上对着圆心的点 x, y, 圆心 y]；圆始终不超出走廊这张画。 */
  FX.hole = function (g, df) {
    var id = 'hc' + (uid++), cp = el('clipPath', { id: id }, df), cc = el('circle', {}, cp);
    var pg = el('g', { 'clip-path': 'url(#' + id + ')' }, g), ig = el('g', {}, pg);
    pic(ig, 'f12');
    var ring = el('circle', { fill: 'none', stroke: INK, 'stroke-width': 2.5 }, g);
    var KS = [[M.hole, 0, 0.62, 800, 330, CY], [M.hole + 1.3, 198, 0.62, 800, 330, CY], [M.hole2, 330, 0.78, 820, 430, CY], [M.hole3, 466, 1, 836, 470.5, 470.5], [M.hole4, 1010, 1, 836, 470.5, 470.5]];
    return function (t) {
      if (t < M.hole) { show(pg, 0); show(ring, 0); return; }
      var i = 1; while (i < KS.length - 1 && t > KS[i][0]) i++;
      var a = KS[i - 1], b = KS[i], u = ss(a[0], b[0], t), q = function (k) { return lerp(a[k], b[k], u); };
      var r = q(1), s = q(2), cy = q(5);
      cc.setAttribute('cx', CX); cc.setAttribute('cy', f1(cy)); cc.setAttribute('r', f1(r));
      tf(ig, 'translate(' + f1(CX - q(3) * s) + ',' + f1(cy - q(4) * s) + ') scale(' + r4(s) + ')');
      ring.setAttribute('cx', CX); ring.setAttribute('cy', f1(cy)); ring.setAttribute('r', f1(r));
      show(pg, 1); show(ring, 0.6 * (1 - ss(M.hole2, M.hole3 - 0.3, t)));
    };
  };
  /* G08：三联画。三格 504×520（左缘 x 64、584、1104，顶 y 185），每格先是起点、再换成终点：
     左 组织图 → 走廊；中 童年牵手 → 长椅上的父亲；右 写满的纸页 → 空白（同一个取景，只有字淡掉）。
     G09：右格放大成空白纸页的近景（1.5 倍 x 0、y 105），另两格退去。 */
  FX.trip = function (g, df) {
    var BW = 504, BH = 520, BY = 185, XS = [64, 584, 1104], fs = blur(df, 7);
    function panel(side, A, B, extra) {                       // A、B：[图, 裁框 x, y, 宽]
      var id = 'tp' + (uid++), cp = el('clipPath', { id: id }, df), cr = el('rect', {}, cp);
      var sh = el('rect', { fill: '#6e563c', filter: fs }, g);
      var pg = el('g', { 'clip-path': 'url(#' + id + ')' }, g);
      var ia = el('g', {}, pg), ib = el('g', {}, pg); pic(ia, A[0]); pic(ib, B[0]);
      if (extra) el('rect', { width: W, height: H, fill: 'url(#' + G.mid + ')' }, ia);
      var edge = el('rect', { fill: 'none', stroke: '#5a4632', 'stroke-width': 1.5, 'stroke-opacity': 0.55 }, g);
      function place(e, q, bx, by, bw, bh, u, T) {             // 裁框 q 对到格子；u 0→1 时裁框走向 T
        var x = lerp(q[1], T ? T[0] : q[1], u), y = lerp(q[2], T ? T[1] : q[2], u), w = lerp(q[3], T ? T[2] : q[3], u), h = w * BH / BW;
        if (T) h = lerp(q[3] * BH / BW, T[2] * H / W, u);
        var k = Math.max(bw / w, bh / h);
        tf(e, 'translate(' + f1(bx + bw / 2 - (x + w / 2) * k) + ',' + f1(by + bh / 2 - (y + h / 2) * k) + ') scale(' + r4(k) + ')');
      }
      return function (op, mix, u, T) {                        // op 透明度；mix 0 起点 → 1 终点；u 放大回满幅
        var bx = lerp(XS[side], 0, u), by = lerp(BY, 0, u), bw = lerp(BW, W, u), bh = lerp(BH, H, u);
        [cr, sh, edge].forEach(function (e, j) { e.setAttribute('x', f1(bx + (j === 1 ? 2 : 0))); e.setAttribute('y', f1(by + (j === 1 ? 5 : 0))); e.setAttribute('width', f1(bw)); e.setAttribute('height', f1(bh)); });
        place(ia, A, bx, by, bw, bh, u, T); place(ib, B, bx, by, bw, bh, u, T);
        show(pg, op); show(ib, mix); show(sh, op * 0.42 * (1 - u)); show(edge, op * (1 - u));
      };
    }
    var p0 = panel(0, ['e09', 520, 20, 880], ['f12', 475, 65, 700]);
    var p1 = panel(1, ['sp', 400, 55, 840], ['n16', 320, 40, 840], 1);
    var p2 = panel(2, ['d06', 200, 60, 800], ['d6b', 200, 60, 800]);
    var TO = [0, 105, W / 1.5];
    return function (t) {
      var u = ss(M.h10, M.h10f, t), out = 1 - ss(M.h10 - 0.2, M.h10 + 1.0, t);
      p0(ss(M.h08 + 0.3, M.h08 + 1.3, t) * out, ss(M.h9a, M.h9a + 0.8, t), 0);
      p1(ss(M.h08 + 0.65, M.h08 + 1.65, t) * out, ss(M.h9b, M.h9b + 0.8, t), 0);
      p2(ss(M.h08 + 1.0, M.h08 + 2.0, t), ss(M.h9c, M.h9c + 2.0, t), u, TO);
    };
  };

  var DESK = [view(0, 0, 105, 1.5)];
  var WIN = [view(M.h13x - 1.2, 0, 0, 1.0), view(M.hend, W - W / 1.05, 0, 1.05)];         // 夜窗：右上角不动，很慢地推到 1.05 倍（窗框一直在）
  var SHOTS = [
    { n: 'G01', img: 'pp', t0: 0, fade: 0, fx: ['hole'], cam: [full(0)] },                                                       // 暖纸：星图；圆窗里的走廊
    { n: 'G05', img: 'e09', t0: M.h05, fade: 0.9, cam: [view(0, 330, 40, 1.3)] },                                                // 组织图
    { n: 'G05m', img: 'e09m', t0: M.h05m + 1.3, fade: 2.6, cam: [view(0, 330, 40, 1.3)] },                                       // 第二、三层之间的连线洇开
    { n: 'G06a', img: 'sp', t0: M.h06, fade: 0.9, memo: 1, cam: [full(M.h06), [M.h06b + 0.4, 836, 440, 1.05]] },                 // 童年：父亲领着她回家
    { n: 'G06b', img: 'n16', t0: M.h06b, fade: 0.7, cam: [full(0)] },                                                            // 如今：父亲坐在岔路口
    { n: 'G06c', img: 'n16s', t0: M.h06b + 2.0, fade: 2.6, cam: [full(0)] },                                                     // 远处渐渐分不清
    { n: 'G07a', img: 'd06', t0: M.h07, fade: 0.9, cam: DESK },                                                                  // 写满的手册
    { n: 'G07b', img: 'd6b', t0: M.h07b, fade: 2.0, cam: DESK },                                                                 // 字迹淡去，同一页空了
    { n: 'G07c', img: 'n22', t0: M.h07c, fade: 0.8, cam: [full(M.h07c), [M.h08, 900, 500, 1.05]] },                              // 灯下，她迟迟没有落笔
    { n: 'G08', img: 'pp', t0: M.h08, fade: 1.4, fx: ['trip'], cam: [full(0)] },                                                 // 三联画
    { n: 'G09a', img: 'd6b', t0: M.h10f, fade: 0, cam: DESK },                                                                   // 右格放大以后：空白的纸页
    { n: 'G09b', img: 'n22', t0: M.h11, fade: 1.0, cam: [[M.h11, 900, 500, 1.05], [M.h11b + 0.5, 980, 520, 1.12]] },             // 灯下的她
    { n: 'G09c', img: 'n25', t0: M.h11b, fade: 1.0, cam: [view(M.h11b, 530, 0, 1.44), view(M.h12, 557, 0, 1.5)] },               // 望着窗外的侧脸
    { n: 'G10a', img: 'w13e', t0: M.h12, fade: 1.0, cam: [full(M.h12), [M.h12b + 0.4, 836, 470.5, 1.04]] },                      // 空了的办公室
    { n: 'G10b', img: 'n18', t0: M.h12b, fade: 0.7, cam: [full(M.h12b), [M.h13, 836, 450, 1.05]] },                              // 父亲和赶来的女儿
    { n: 'G11a', img: 'n25', t0: M.h13, fade: 1.0, cam: [view(M.h13 + 0.5, 557, 0, 1.5), view(M.h13x - 0.9, 453, 72, 2.4)] },    // 回到窗前；移向玻璃上的倒影，两双眼睛对上
    { n: 'G11b', img: 'n32a', t0: M.h13x, fade: 2.3, cam: WIN },                                                                 // 夜窗 一：看清她的眉眼
    { n: 'G11c', img: 'n32b', t0: M.h13b, fade: 2.0, cam: WIN },                                                                 // 二：转向窗外的灯火
    { n: 'G11d', img: 'n32a', t0: M.h14a, fade: 1.8, cam: WIN },                                                                 // 「属于我们的心灵」
    { n: 'G11e', img: 'n32b', t0: M.h14b, fade: 2.0, cam: WIN },                                                                 // 「还是属于世界」
    { n: 'G12', img: 'n32c', t0: M.h15, fade: 3.6, cam: WIN }                                                                    // 三：两层同时可辨，停住
  ];

  /* 符号：20 单位高的线条，线宽 = 高 × 0.075（和第六幕同一套）。四分是一个小方框 */
  var GLY = {
    sat: { d: 'M-4,-10V5M-8,-6H1M-4,-2C0,-6 6,-4 5,1C4,5 1,6 3,10', name: '土星', ink: 'rgb(142,61,34)' },
    nep: { d: 'M0,-10V10M-5,5.5H5M-7,-10C-7,-3 -4,0 0,0C4,0 7,-3 7,-10M-8.6,-8L-7,-10L-5.4,-8M5.4,-8L7,-10L8.6,-8M-1.6,-8L0,-10L1.6,-8', name: '海王星', ink: 'rgb(50,93,120)' },
    sq: { d: 'M-6.2,-6.2H6.2V6.2H-6.2Z', name: '', ink: RED }
  };
  var WARM = 'rgb(246,236,214)';
  function mkGlyph(parent, q, label, anchor) {
    var g = el('g', {}, parent), at = { d: q.d, fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' };
    var pe = el('path', at, g), pc = el('path', at, g);
    pe.setAttribute('stroke', WARM); pc.setAttribute('stroke', q.ink); pc.setAttribute('stroke-width', 1.5);
    var tc = el('text', { 'text-anchor': anchor || 'middle', 'dominant-baseline': 'central', 'font-family': FONT, text: label === undefined ? q.name : label, fill: q.ink }, g);
    return function (o) {                      // o: x, y, h；op；edge 暖白细边 0–1；nx, ny, ns, nop 字的位置、字号、透明度
      show(g, o.op); if (o.op <= 0.004) return;
      var k = o.h / 20, t = 'translate(' + f1(o.x) + ',' + f1(o.y) + ') scale(' + Math.round(k * 1000) / 1000 + ')';
      tf(pe, t); tf(pc, t);
      pe.setAttribute('stroke-width', f1(1.5 + 6 * (o.edge || 0) / k)); show(pe, (o.edge || 0) > 0.01 ? o.edge : 0);
      show(tc, o.nop || 0);
      if (o.nop > 0.004) { tc.setAttribute('x', f1(o.nx === undefined ? o.x : o.nx)); tc.setAttribute('y', f1(o.ny)); tc.setAttribute('font-size', f1(o.ns)); }
    };
  }
  function bump(a, d, t) { return ss(a, a + d * 0.35, t) * (1 - ss(a + d * 0.45, a + d, t)); }

  /* 星图：画在最上面一层（原画坐标） */
  function mkChart(parent) {
    var g = el('g', {}, parent), o = {};
    function line(d, w, c) { return el('path', { d: d, fill: 'none', stroke: c || INK, 'stroke-width': w, 'stroke-linecap': 'round', pathLength: 1, 'stroke-dasharray': '1 1' }, g); }
    function txt(s, x, y, size, c, anchor) { return el('text', { x: x, y: y, 'font-size': size, fill: c || INK, 'text-anchor': anchor || 'middle', 'dominant-baseline': 'central', 'font-family': FONT, text: s }, g); }
    o.rings = el('g', {}, g);
    el('circle', { cx: CX, cy: CY, r: 285, fill: 'none', stroke: INK, 'stroke-width': 3, 'stroke-opacity': 0.75 }, o.rings);
    el('circle', { cx: CX, cy: CY, r: 210, fill: 'none', stroke: INK, 'stroke-width': 2.2, 'stroke-opacity': 0.6 }, o.rings);
    for (var i = 0; i < 12; i++) {
      var a = i * Math.PI / 6, c = Math.cos(a), s = Math.sin(a);
      el('line', { x1: f1(CX + c * 285), y1: f1(CY + s * 285), x2: f1(CX + c * 271), y2: f1(CY + s * 271), stroke: INK, 'stroke-width': 2.2, 'stroke-opacity': 0.7 }, o.rings);
    }
    o.note = txt('故事示意', 1606, 694, 30, INK, 'end');
    o.ln = el('g', {}, g);
    o.ln.appendChild(txt('行进海王星', 1086, 92, 38, GLY.nep.ink, 'start')); o.ln.appendChild(txt('现在的天空', 1086, 136, 30, INK, 'start'));
    o.ls = el('g', {}, g);
    o.ls.appendChild(txt('本命土星', 522, 370, 38, GLY.sat.ink, 'end')); o.ls.appendChild(txt('她出生时', 522, 414, 30, INK, 'end'));
    o.r1 = line('M836,390H664', 2.4); o.r2 = line('M836,390V150', 2.4);
    o.sq = line('M812,390V366H836', 2.4);
    o.deg = txt('90°', 884, 432, 50, INK);
    o.c150 = el('circle', { cx: CX, cy: CY, r: 150, fill: 'none', stroke: INK, 'stroke-width': 1.5 }, g);
    o.red = el('g', {}, g);
    el('line', { x1: 686, y1: 390, x2: 836, y2: 240, stroke: RED, 'stroke-width': 4, 'stroke-dasharray': '15 9', 'stroke-linecap': 'round' }, o.red);
    el('circle', { cx: 686, cy: 390, r: 6.5, fill: RED }, o.red); el('circle', { cx: 836, cy: 240, r: 6.5, fill: RED }, o.red);
    function draw(e, u, op) { e.setAttribute('stroke-dashoffset', r4(1 - u)); show(e, u > 0.002 ? op : 0); }
    return function (t) {
      var out = 1 - ss(M.hole + 0.1, M.hole + 1.3, t);
      show(g, t < M.hole2 ? 1 : 0); if (t >= M.hole2) return;
      show(o.rings, ss(M.hring, M.hring + 1.6, t) * (1 - ss(M.hole + 1.3, M.hole2 - 0.3, t)));
      show(o.note, 0.72 * ss(M.hring + 0.8, M.hring + 2.0, t) * out);
      var sw = 1 - ss(M.hsq + 0.6, M.hl1 - 0.1, t);                                  // 圈外说明换成右侧三行
      show(o.ln, ss(M.hnep, M.hnep + 0.8, t) * sw); show(o.ls, ss(M.hsat, M.hsat + 0.8, t) * sw);
      var dimr = lerp(0.85, 0.32, ss(M.hsq, M.hsq + 1.0, t)) * out;                   // 红虚线出来以后，半径调淡
      draw(o.r1, ss(M.hang, M.hang + 0.8, t), dimr); draw(o.r2, ss(M.hang + 0.5, M.hang + 1.3, t), dimr);
      draw(o.sq, ss(M.hang + 1.2, M.hang + 1.7, t), 0.9 * out);
      show(o.deg, ss(M.hang + 1.4, M.hang + 2.1, t) * out);
      show(o.c150, 0.28 * ss(M.hsq, M.hsq + 0.8, t) * out);
      show(o.red, ss(M.hsq + 0.5, M.hsq + 1.5, t) * out);
    };
  }
  /* 盘上的两枚符号：第六幕末帧的位置 → 缩小移到盘上（土星在左、内圈；海王星在上、外圈），随盘退去 */
  function chartSym(which, t) {
    var left = which === 'sat', u = ss(M.hmv, M.hmv + 2.6, t), em = left ? bump(M.hsat, 1.8, t) : bump(M.hnep, 1.8, t);
    return { x: lerp(left ? 500 : 1172, left ? 626 : 836, u), y: lerp(390, left ? 390 : 105, u), h: lerp(180, 60, u) * (1 + 0.22 * em),
             ny: 540, ns: 52, nop: 1 - ss(M.hmv - 0.2, M.hmv + 0.8, t), op: 1 - ss(M.hole + 0.2, M.hole + 1.4, t), edge: 0 };
  }
  /* 短式「海王星 四分 土星」：星图右侧三行术语 → 左上角小纸签（G04–G07）→ 三联画上方正中（G08）→ 退出（G09） */
  var TAG = { x: 40, y: 34, w: 198, h: 80 };
  function legend(i, t) {
    var a = ss(M.hole + 0.5, M.hole + 2.5, t), ay = ss(M.hole + 0.3, M.hole + 1.5, t), b = ss(M.h08 - 0.3, M.h08 + 1.3, t);      // 先升到圆孔上方，再横着移到左上角（不从画里穿过去）
    var x = lerp(1316, TAG.x + 45 + 54 * i, a), y = lerp(300 + 90 * i, TAG.y + 40, ay), h = lerp(i === 1 ? 40 : 46, 46, a);
    x = lerp(x, 836 + (i - 1) * 96, b); y = lerp(y, 120, b); h = lerp(h, 72, b);
    var edge = ss(M.h07c - 0.4, M.h07c + 0.4, t) * (1 - ss(M.h08 - 0.7, M.h08 + 0.5, t));
    return { x: x, y: y, h: h, op: ss(M['hl' + (i + 1)], M['hl' + (i + 1)] + 0.7, t) * (1 - ss(M.h10 - 0.2, M.h10 + 1.0, t)), edge: edge,
             nx: 1356, ny: 300 + 90 * i, ns: 40, nop: 1 - ss(M.hole + 0.1, M.hole + 0.9, t) };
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
    G.chart = mkChart(G.sym);
    G.sat = mkGlyph(G.sym, GLY.sat); G.nep = mkGlyph(G.sym, GLY.nep);
    G.tagsh = el('rect', { x: TAG.x + 2, y: TAG.y + 4, width: TAG.w, height: TAG.h, rx: 7, fill: '#3a2c1c', filter: blur(df, 5) }, G.sym);
    G.tag = el('rect', { x: TAG.x, y: TAG.y, width: TAG.w, height: TAG.h, rx: 7, fill: '#f3e2c4' }, G.sym);
    G.leg = [mkGlyph(G.sym, GLY.nep, '行进海王星', 'start'), mkGlyph(G.sym, GLY.sq, '四分', 'start'), mkGlyph(G.sym, GLY.sat, '本命土星', 'start')];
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
    G.chart(t);
    G.sat(chartSym('sat', t)); G.nep(chartSym('nep', t));
    var tg = ss(M.hole3 - 0.5, M.hole3 + 0.5, t) * (1 - ss(M.h07c - 0.4, M.h07c + 0.4, t));          // 小纸签的纸底：走廊铺满时出现，灯下那一镜撤掉（符号改暖白细边）
    show(G.tag, 0.94 * tg); show(G.tagsh, 0.3 * tg);
    for (i = 0; i < 3; i++) G.leg[i](legend(i, t));
    show(G.dark, 1 - ss(0, 0.5, t));            // 单看这一幕时开头很快亮起；结尾不收暗（接制作第八幕）
  };
})();

(window.SB_PARTS = window.SB_PARTS || []).push({ build: window.SB.build, render: window.SB.render });
