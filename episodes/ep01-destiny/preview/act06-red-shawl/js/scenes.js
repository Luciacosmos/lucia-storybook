/* 第六幕 · 一颗苹果种子的命运（EP01）红披肩女子绘本版，有配音
   原画整张原样使用，只动镜头（推拉、平移）和叠化，放大不超过 1.5 倍（只有开头第五幕那颗苹果在淡出途中短暂超过）。程序加上去的：
   ① 画笔段落（分镜 03、04、10、11 前半）：米色纸上的墨线图，钢笔尖一笔笔画（画稿在 js/paper-data.js，由 build/paper.py 生成）；
   ② 种子上方一闪而过的金线小树（02）、嫩芽上空几棵「可能的树」（05）；
   ③ 小苹果树上的阳光、雨、干旱、雪和风暴（08、09）；风暴里树被压弯用的是预先挪好的十六档图（img/bend/）；
   ④ 结尾飘落的花瓣（14）；开头接第五幕的夜色和灯光（01）。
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
  var AP5 = [835, 720], AP6 = [1055, 680], APS = [1190, 770];       // 第五幕 06a 的苹果、本幕 01 的苹果；它们在屏幕上重合的位置（和第五幕 v2 结尾一致）
  var SEED = [1135, 565], SEEDS = [1000, 640];                      // 02 掌心的籽；叠化成纸上墨线籽时它在屏幕上的位置
  var SPR = [1030, 650], SPR_B = [955, 665];                        // 03a 嫩芽的茎根；03b 里的同一株
  var BOOK1 = [1150, 667], BOOK9 = [1000, 665], BOOKS = [1150, 700]; // 第一幕摊开的书、09 合上的书；两本书在屏幕上重合的位置
  var T01 = 2.6, T02 = X(2), TP1 = X(4), T05 = X(7), T06 = L(10).s0 + 1.3, T07 = X(11), T08 = X(12), T09 = C(13, 1) - 0.45,
    TP2 = X(14), TPC = X(15), T11 = C(15, 1) + 0.9, T13 = X(17), T14 = X(18), T14B = C(19, 1) - 0.2;
  var CAM5 = [T05 - 0.8, 960, 560, 1.45];
  var SHOTS = [
    { img: 'n06a', t0: 0, fade: 0, kind: 'lamp', cam: [                                                   // 接第五幕：灯光落在草里那颗苹果上
      pin(0, AP5[0], AP5[1], APS[0], APS[1], 1.5), pin(1.2, AP5[0], AP5[1], APS[0], APS[1], 1.5), pin(3.7, AP5[0], AP5[1], APS[0], APS[1], 2.75)] },
    { img: '01', t0: T01, fade: 2.8, kind: 'dawn', cam: [                                                 // 01 天亮了
      pin(1.0, AP6[0], AP6[1], APS[0], APS[1], 1.2), pin(4.4, AP6[0], AP6[1], APS[0], APS[1], 1.2), full(C(1, 1) - 0.4), full(C(1, 1) + 1.0), [T02, 900, 490, 1.07]] },
    { img: '02', t0: T02, fade: 1.5, kind: 'gseed', cam: [                                                // 02 手里的种子
      [T02 - 0.8, 643, 400, 1.3], [L(2).s0 + 0.4, 650, 400, 1.3], [L(2).s1 + 0.3, 1040, 480, 1.42], [L(3).s0 + 0.6, 1050, 480, 1.42],
      pin(C(3, 1) - 0.1, SEED[0], SEED[1], SEEDS[0], SEEDS[1], 1.5), pin(TP1 + 1, SEED[0], SEED[1], SEEDS[0], SEEDS[1], 1.5)] },
    { kind: 'paper', scenes: ['a'], t0: TP1, fade: 1.3 },                                                 // 03–04 画笔
    { img: '03a', t0: T05, fade: 1.5, kind: 'maybe', cam: [                                               // 05 它会长成怎样的树
      CAM5, [L(7).s0 + 0.8, 965, 560, 1.45], [C(7, 1) - 0.3, 612, 348, 1.35], [C(7, 1) + 0.5, 616, 348, 1.33], full(L(7).s1 + 0.1),
      full(L(9).s1 - 0.2), [L(9).s1 + 1.6, 980, 520, 1.12], [T06 - 1.2, 975, 518, 1.12], full(T06 + 0.1)] },
    { img: '03b', t0: T06, fade: 2.4, cam: [                                                              // 06 只看种子回答不了
      pin(T06 - 1.2, SPR_B[0], SPR_B[1], SPR[0] * K, SPR[1] * K, 1.5), pin(T06 + 0.1, SPR_B[0], SPR_B[1], SPR[0] * K, SPR[1] * K, 1.44), full(L(10).s1 + 0.7), [T07, 836, 462, 1.03]] },
    { img: '04', t0: T07, fade: 1.5, cam: [                                                               // 07 肥沃的土地，贫瘠的山坡
      [T07 - 0.8, 597, 520, 1.4], [C(11, 1) - 0.9, 625, 520, 1.4], [L(11).s1 + 0.1, 1075, 520, 1.4], [T08, 1075, 518, 1.41]] },
    { img: '05', t0: T08, fade: 1.5, kind: 'weather', cam: [full(T08), [T09, 836, 462, 1.05]] },          // 08–09 前半 小苹果树：天气与风暴
    { img: '06', t0: T09, fade: 0.5, kind: 'flash', cam: [                                                // 09 后半 缠布条
      [T09 - 0.3, 845, 470, 1.45], [C(13, 2) - 0.4, 890, 428, 1.5], [L(13).s1 + 0.5, 760, 409, 1.15], [TP2, 752, 409, 1.13]] },
    { kind: 'paper', scenes: ['b', 'c'], t0: TP2, fade: 1.3 },                                            // 10–11 前半 画笔
    { img: '07', t0: T11, fade: 2.2, cam: [                                                               // 11 后半–12 两棵老苹果树
      full(T11), [L(15).s1 + 0.6, 836, 464, 1.03], [C(16, 2) - 0.3, 836, 458, 1.07], [L(16).s1 - 1.2, 1075, 440, 1.4], [T13, 1075, 437, 1.42]] },
    { img: '08', t0: T13, fade: 1.5, cam: [                                                               // 13 每一片叶子
      [T13 - 0.8, 660, 480, 1.3], [L(17).s0 + 0.8, 680, 472, 1.3], [C(17, 1) + 1.0, 1029, 362, 1.3], [T14, 1029, 362, 1.33]] },
    { img: 'b01', t0: T14, fade: 1.8, cam: [                                                              // 14 前半 第一幕星空下摊开的书
      full(T14), full(L(18).s0 + 0.4), pin(L(18).s1 + 0.5, BOOK1[0], BOOK1[1], BOOKS[0], BOOKS[1], 1.4), pin(T14B + 1.2, BOOK1[0], BOOK1[1], BOOKS[0], BOOKS[1], 1.4)] },
    { img: '09', t0: T14B, fade: 2.2, kind: 'petals', cam: [                                              // 14 后半 树下合上的书 → 花枝
      pin(T14B - 1.1, BOOK9[0], BOOK9[1], BOOKS[0], BOOKS[1], 1.245), pin(C(19, 3) - 0.3, BOOK9[0], BOOK9[1], BOOKS[0], BOOKS[1], 1.28),
      [L(19).s1 + 1.6, 990, 352, 1.34], [TL.dur, 1010, 325, 1.45]] }
  ];

  /* ---------- 画笔段落 ---------- */
  /* 每个场景：on 出现的时段；steps 每一步 [开始画, 画完]；out 某一步什么时候淡掉；op 某一步的浓淡；slide 整页挪动；move 某一步自己挪动 */
  var SPS = scr(CAM5, SPR[0], SPR[1]);                               // 05 开头嫩芽茎根在屏幕上的位置：纸上的种子最后滑到这里
  var RT = [[300 * K, 628 * K], [1130 * K, 590 * K]];                // 07 两棵老树的树根（整幅时在屏幕上的位置）：两颗种子滑到这里
  var ST = {
    a: { on: [TP1 - 2, T05 + 1],
      slide: [[TP1 + 0.65, SEEDS[0] - 300, SEEDS[1] - 600], [TP1 + 1.9, 0, 0], [L(6).s1 + 0.5, 0, 0], [T05 - 0.55, SPS[0] - 300, SPS[1] - 600]],
      steps: { seed: [TP1 - 3, TP1 - 2.5], young: [L(4).s0 + 0.1, C(4, 1) - 0.1], leafy: [C(4, 1), C(4, 2) - 0.15], bloom: [C(4, 2), C(4, 3) - 0.1],
        fruit: [C(4, 3), C(4, 3) + 1.2], apples: [C(4, 3) + 1.2, L(4).s1 + 0.3],
        pine: [L(5).s0 + 0.2, C(5, 1) - 0.3], rose: [C(5, 1), L(5).s1], gold: [C(6, 1) + 0.3, L(6).s1 - 0.4] },
      out: { pine: [L(5).s1 + 0.5, L(6).s0 + 0.7], rose: [L(5).s1 + 0.5, L(6).s0 + 0.7] }, op: { pine: 0.6, rose: 0.6 } },
    b: { on: [TP2 - 2, TPC],
      steps: { base: [TP2 + 0.2, L(14).s0 + 0.5], sun: [L(14).s0 + 0.5, C(14, 1) - 0.1], reach: [C(14, 1), C(14, 2) - 0.3], water: [C(14, 2), C(14, 3) - 0.1], roots: [C(14, 3), L(14).s1 + 0.2] } },
    c: { on: [TPC, T11 + 3],
      steps: { sA: [TPC + 0.3, TPC + 1.25], sB: [TPC + 1.25, L(15).s0 + 1.3] },
      move: { sA: [[C(15, 1) - 0.4, 790, 500], [T11 - 0.1, RT[0][0], RT[0][1]]], sB: [[C(15, 1) - 0.4, 1130, 500], [T11 - 0.1, RT[1][0], RT[1][1]]] } }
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
      tf(sc.in, 'translate(' + f1(sl[0]) + ',' + f1(sl[1]) + ')');
      for (j = 0; j < sc.steps.length; j++) {
        o = sc.steps[j]; p = clamp((t - o.win[0]) / (o.win[1] - o.win[0]));
        mv = o.mv ? key2(o.mv, t) : [0, 0];
        if (o.mv) tf(o.g, 'translate(' + f1(mv[0]) + ',' + f1(mv[1]) + ')');
        SB.show(o.g, p <= 0 ? 0 : o.op * (o.out ? 1 - ss(o.out[0], o.out[1], t) : 1));
        if (p <= 0) continue;
        acc = 0;
        for (k = 0; k < o.els.length; k++) {
          e = o.els[k]; qe = clamp((p * o.tot - acc) / e._w); acc += e._w;
          if (e._dash) SB.show(e, qe); else SB.drawTo(e, qe);
          if (e._fill) { u = Math.round(ss(0.45, 1, qe) * 100) / 100; if (e._fo !== u) { e.setAttribute('fill-opacity', u); e._fo = u; } }
          if (qe > 0 && qe < 1 && p < 1) { u = qe * (e._pts.length - 1); var i0 = Math.floor(u), fr = u - i0, A = e._pts[i0], B = e._pts[Math.min(i0 + 1, e._pts.length - 1)]; pen = [A[0] + (B[0] - A[0]) * fr + sl[0] + mv[0], A[1] + (B[1] - A[1]) * fr + sl[1] + mv[1]]; }
        }
        if (p > 0 && p < 1) pv = Math.max(pv, Math.min(ss(0, 0.06, p), 1 - ss(0.97, 1, p)));
      }
    }
    SB.show(q.pen, pen ? pv : 0);
    if (pen) tf(q.pen, 'translate(' + f1(pen[0] - 3) + ',' + f1(pen[1] - 3) + ')');
  }

  /* ---------- 金线：两层叠着画（底下一层宽而淡，像光晕），都能「画出来」 ---------- */
  function gline(g, d, w, col) {
    var a = el('path', { d: d, fill: 'none', stroke: '#fff4cf', 'stroke-width': w * 2.8, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'stroke-opacity': 0.55, pathLength: 1 }, g);
    var b = el('path', { d: d, fill: 'none', stroke: col || '#e9ae2f', 'stroke-width': w, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', pathLength: 1 }, g);
    return [a, b];
  }
  function gdraw(pr, p) { SB.drawTo(pr[0], p); SB.drawTo(pr[1], p); }
  function crown(cx, cy, rx, ry, seed) {
    var r = SB.rng(seed), p = [], i, n = 11, a, k;
    for (i = 0; i < n; i++) { a = -PI / 2 + i / n * 2 * PI; k = 0.86 + 0.26 * r(); p.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]); }
    return SB.smooth(p, true);
  }

  /* 02：种子上方的金线小树——只是一个轮廓，从种子里长出来，又收回种子里 */
  var GS = { x: SEED[0] - 4, y: SEED[1] - 20, up: [C(3, 1) + 0.15, C(3, 1) + 2.3], dn: [C(3, 2) + 0.5, C(3, 2) + 2.2] };
  function buildGseed(g) {
    var q = [], gg = el('g', { transform: 'translate(' + GS.x + ',' + GS.y + ')' }, g);
    q.push([gline(gg, 'M0,0C-10,-60 12,-120 2,-178', 6, '#f2b021'), 0, 0.3]);
    q.push([gline(gg, 'M2,-178C-24,-206 -64,-214 -92,-250', 5, '#f2b021'), 0.24, 0.55]);
    q.push([gline(gg, 'M2,-178C26,-204 58,-220 86,-256', 5, '#f2b021'), 0.3, 0.6]);
    q.push([gline(gg, 'M2,-178C-2,-214 10,-248 6,-282', 5, '#f2b021'), 0.36, 0.64]);
    q.push([gline(gg, crown(2, -246, 142, 78, 31), 5.4, '#f2b021'), 0.52, 1]);
    q.g = gg; return q;
  }
  function drawGseed(q, t) {
    var p = ss(GS.up[0], GS.up[1], t) * (1 - ss(GS.dn[0], GS.dn[1], t)), i;
    SB.show(q.g, p > 0 ? 0.6 + 0.4 * Math.min(1, p * 3) : 0);
    for (i = 0; i < q.length; i++) gdraw(q[i][0], clamp((p - q[i][1]) / (q[i][2] - q[i][1])));
  }

  /* 05：嫩芽上空几棵「可能的树」——三棵始终同时在、互相叠着，哪一棵都不描实、不停下来 */
  var MB = { x: SPR[0], y: 556, on: [C(7, 1) + 1.4, L(8).s0 + 0.2], off: [C(9, 0) + 0.5, L(9).s1 - 0.4],
    trees: [{ h: 440, w: 240, sd: 5 }, { h: 290, w: 430, sd: 9 }, { h: 385, w: 300, sd: 14 }] };
  function buildMaybe(g) {
    var q = [], col = '#d9981d';
    MB.trees.forEach(function (o, i) {
      var r = SB.rng(o.sd + 40), h = o.h, w = o.w, T = { g: el('g', {}, g), ln: [], fl: [], fr: [] }, k, a, d;
      T.ln.push(gline(T.g, 'M0,0C' + f1(h * 0.03) + ',' + f1(-h * 0.2) + ' ' + f1(-h * 0.03) + ',' + f1(-h * 0.38) + ' 0,' + f1(-h * 0.5), 5.6, col));
      [[-0.3, -0.72, -0.5], [0.32, -0.7, -0.5], [0, -0.87, -0.5], [0.36, -0.54, -0.36], [-0.34, -0.52, -0.38]].forEach(function (b) {
        T.ln.push(gline(T.g, 'M0,' + f1(h * b[2]) + 'Q' + f1(w * b[0] * 0.3) + ',' + f1(h * (b[1] + b[2]) / 2 - h * 0.03) + ' ' + f1(w * b[0]) + ',' + f1(h * b[1]), 4.4, col));
      });
      T.ln.push(gline(T.g, crown(0, -h * 0.72, w / 2, h * 0.27, o.sd), 5, col));
      for (k = 0; k < 9; k++) {                                       // 花：小小的五瓣；果：一个小圆
        a = r() * 2 * PI; d = Math.sqrt(r()) * 0.8;
        var x = Math.cos(a) * w / 2 * d, y = -h * 0.72 + Math.sin(a) * h * 0.27 * d, f = el('g', { transform: 'translate(' + f1(x) + ',' + f1(y) + ')' }, T.g), m;
        for (m = 0; m < 5; m++) el('circle', { cx: f1(Math.cos(m * 1.257) * 6.5), cy: f1(Math.sin(m * 1.257) * 6.5), r: 5, fill: '#fff8e6', stroke: col, 'stroke-width': 1.4 }, f);
        T.fl.push(f);
        a = r() * 2 * PI; d = Math.sqrt(r()) * 0.82;
        T.fr.push(el('circle', { cx: f1(Math.cos(a) * w / 2 * d), cy: f1(-h * 0.7 + Math.sin(a) * h * 0.27 * d), r: 9.5, fill: '#e9a13a', stroke: '#b5701c', 'stroke-width': 1.6 }, T.g));
      }
      q.push(T);
    });
    return q;
  }
  function drawMaybe(q, t) {
    var all = ss(MB.on[0], MB.on[1], t) * (1 - ss(MB.off[0], MB.off[1], t)), i, j, T, p, v;
    var q0 = C(8, 0), q1 = C(8, 1), q2 = C(8, 2), q3 = C(8, 3), e8 = L(8).s1;
    var tall = SB.key([[q0, 1], [q0 + 0.9, 1.15], [q1 + 0.1, 0.66], [q2, 0.86], [e8 + 2, 0.95]], t);                 // 多高
    var lean = SB.key([[q1 - 0.2, 9], [q1 + 0.9, -24], [q2 - 0.1, 22], [q3, 12], [e8 + 2, 4]], t);                 // 哪个方向（度）
    var flw = SB.key([[q2 - 0.1, 0], [q2 + 0.7, 1], [q3 + 0.2, 0.75], [q3 + 1.4, 0.12]], t);                       // 什么时候开花
    var frn = SB.key([[q3 - 0.1, 0], [q3 + 0.9, 9], [e8 + 0.2, 9], [e8 + 1.4, 3]], t);                             // 多少果实
    var hot = [ss(q0 - 0.3, q0 + 0.3, t) * (1 - ss(q1 - 0.2, q1 + 0.4, t)), ss(q2 - 0.3, q2 + 0.3, t) * (1 - ss(q3 - 0.2, q3 + 0.4, t)), ss(q1 - 0.3, q1 + 0.3, t) * (1 - ss(q2 - 0.2, q2 + 0.4, t))];
    for (i = 0; i < 3; i++) {
      T = q[i];
      v = all * clamp(0.5 + 0.16 * Math.sin(t * 1.05 + i * 2.1) + 0.32 * hot[i] + (i === 2 ? 0.2 * ss(q3 - 0.2, q3 + 0.5, t) : 0), 0, 1);
      SB.show(T.g, v); if (v <= 0.004) continue;
      var sy = i === 0 ? tall : 1 + 0.03 * Math.sin(t * 0.9 + i), sk = i === 2 ? lean : (i === 1 ? -lean * 0.18 : 2.5 * Math.sin(t * 0.7));
      tf(T.g, 'translate(' + MB.x + ',' + MB.y + ') skewX(' + f1(-sk * 10) / 10 + ') scale(1,' + Math.round(sy * 1000) / 1000 + ')');
      p = ss(MB.on[0] + i * 0.35, MB.on[0] + i * 0.35 + 2.2, t);
      for (j = 0; j < T.ln.length; j++) gdraw(T.ln[j], clamp(p * 1.9 - j * 0.13));
      for (j = 0; j < T.fl.length; j++) SB.show(T.fl[j], i === 2 ? 0 : flw * clamp(1.4 - ((j * 0.37 + i * 0.2) % 1) * 0.8));
      for (j = 0; j < T.fr.length; j++) SB.show(T.fr[j], i === 1 ? 0 : clamp(frn - j) * (i === 0 ? 0.8 : 1));
    }
  }

  /* ---------- 08–09：小苹果树上的天气。原画是不晴不阴的白天；阳光、雨、干旱、雪、风暴都是盖上去的 ---------- */
  var BEND = { x: 320, y: 140, w: 1100, h: 550, n: 16 };             // 和 build/build.py 的 BEND 一致
  var m12 = L(12).s0 + (C(12, 1) - L(12).s0) * 0.56, d12 = C(12, 1) + (L(12).s1 - C(12, 1)) * 0.6;
  var WX = { sun: [T08 + 0.4, m12], rain: [m12, C(12, 1) + 0.25], dry: [C(12, 1) + 0.25, d12], cold: [d12, L(12).s1 + 1.0], storm: [L(12).s1 + 0.9, T09 + 0.3] };
  function win(w, t, f) { f = f || 0.7; return ss(w[0] - f / 2, w[0] + f / 2, t) * (1 - ss(w[1] - f / 2, w[1] + f / 2, t)); }
  function buildWeather(s, og, df) {
    var q = {}, r = SB.rng(606), i, e, big = { x: -30, y: -30, width: W + 60, height: H + 60 };
    function tint(fill, mode, at) { var a = { fill: fill }, k; for (k in big) a[k] = big[k]; for (k in (at || {})) a[k] = at[k]; e = el('rect', a, og); if (mode) e.style.mixBlendMode = mode; return e; }
    q.bend = [];
    for (i = 1; i <= BEND.n; i++) { e = el('image', { href: 'img/bend/b' + (i < 10 ? '0' : '') + i + '.jpg', x: BEND.x, y: BEND.y, width: BEND.w, height: BEND.h, preserveAspectRatio: 'none' }, s.bg); e.style.display = 'none'; e._hid = 1; q.bend.push(e); (new Image()).src = 'img/bend/b' + (i < 10 ? '0' : '') + i + '.jpg'; }
    /* 阳光：右上来的暖光和几道斜的光柱 */
    var sg = el('radialGradient', { id: 'wxsun', gradientUnits: 'userSpaceOnUse', cx: 1420, cy: -40, r: 1250 }, df);
    el('stop', { offset: 0, 'stop-color': '#ffd67a', 'stop-opacity': 0.95 }, sg); el('stop', { offset: 0.5, 'stop-color': '#ffcf70', 'stop-opacity': 0.5 }, sg); el('stop', { offset: 1, 'stop-color': '#ffc860', 'stop-opacity': 0 }, sg);
    q.sun = el('g', {}, og); e = tint('url(#wxsun)', 'soft-light'); q.sun.appendChild(e);
    e = tint('url(#wxsun)', 'screen', { opacity: 0.3 }); q.sun.appendChild(e);
    q.rays = [];
    for (i = 0; i < 5; i++) { var x0 = 760 + i * 200, wd = 46 + r() * 50; e = el('polygon', { points: (x0 + 560) + ',-40 ' + (x0 + 560 + wd) + ',-40 ' + (x0 - 330 + wd * 1.9) + ',980 ' + (x0 - 330) + ',980', fill: '#fff2c4' }, q.sun); e.style.mixBlendMode = 'screen'; e._ph = r() * 6.28; q.rays.push(e); }
    /* 雨 */
    q.rain = el('g', {}, og); e = tint('#8496b3', 'multiply', { opacity: 0.5 }); q.rain.appendChild(e); q.drops = [];
    for (i = 0; i < 120; i++) { e = el('line', { stroke: '#eef4ff', 'stroke-width': 2.4, 'stroke-linecap': 'round', 'stroke-opacity': 0.55 + r() * 0.35 }, q.rain); e._x = r() * (W + 200) - 60; e._y = r() * 1100; e._v = 760 + r() * 320; e._l = 30 + r() * 22; q.drops.push(e); }
    /* 干旱：颜色褪成干黄，地上显出裂纹 */
    q.dry = el('g', {}, og); e = tint('#d6a23a', 'color', { opacity: 0.62 }); q.dry.appendChild(e); e = tint('#f6dfa6', 'multiply', { opacity: 0.45 }); q.dry.appendChild(e);
    q.cracks = [];
    [[[640, 700], [700, 716], [742, 742], [810, 752], [850, 790]], [[742, 742], [720, 782], [742, 830]], [[880, 708], [940, 726], [1010, 722], [1076, 750], [1120, 800]], [[1010, 722], [1030, 690]],
      [[520, 770], [590, 784], [640, 820], [700, 826]], [[940, 726], [930, 780], [968, 828]], [[1180, 742], [1240, 760], [1262, 800]], [[430, 720], [476, 740], [520, 770]], [[810, 752], [880, 772], [930, 780]]].forEach(function (p, k) {
      q.cracks.push(el('path', { d: SB.wob(p, 5, 80 + k), fill: 'none', stroke: '#4d3415', 'stroke-width': 3.6, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'stroke-opacity': 0.8, pathLength: 1, transform: 'translate(0,-52)' }, q.dry));
    });
    /* 严寒：蓝灰的天，飘雪 */
    q.cold = el('g', {}, og); e = tint('#9db4d8', 'multiply', { opacity: 0.72 }); q.cold.appendChild(e); e = tint('#eef4ff', null, { opacity: 0.16 }); q.cold.appendChild(e); q.snow = [];
    for (i = 0; i < 90; i++) { e = el('circle', { r: f1(3.2 + r() * 3.6), fill: '#ffffff', 'fill-opacity': 0.75 + r() * 0.25 }, q.cold); e._x = r() * W; e._y = r() * 1000; e._v = 70 + r() * 70; e._ph = r() * 6.28; q.snow.push(e); }
    /* 风暴：天暗下来，斜着的雨越来越密，树被压向一边 */
    q.storm = el('g', {}, og); q.dark = tint('#333d58', 'multiply'); q.storm.appendChild(q.dark); q.gale = [];
    for (i = 0; i < 190; i++) { e = el('line', { stroke: '#e6eeff', 'stroke-width': 2.6, 'stroke-linecap': 'round', 'stroke-opacity': 0.5 + r() * 0.4 }, q.storm); e._x = r() * (W + 700) - 600; e._y = r() * 1100; e._v = 1250 + r() * 500; e._l = 58 + r() * 40; e._k = r(); q.gale.push(e); }
    return q;
  }
  function gust(t) {                                                  // 风有多大（0–1）：越刮越紧，一阵一阵的
    var env = ss(WX.storm[0], WX.storm[0] + 2.2, t), late = ss(T09 - 1.6, T09, t);
    return clamp(env * (0.52 + 0.24 * Math.sin(t * 4.6 + Math.sin(t * 1.9) * 1.3) + 0.1 * Math.sin(t * 11.3)) + 0.45 * late, 0, 1);
  }
  function drawWeather(q, t) {
    var i, e, v, y, x;
    v = win(WX.sun, t, 1.0); SB.show(q.sun, v);
    if (v > 0.004) for (i = 0; i < q.rays.length; i++) SB.show(q.rays[i], 0.1 + 0.07 * Math.sin(t * 1.3 + q.rays[i]._ph));
    v = win(WX.rain, t); SB.show(q.rain, v);
    if (v > 0.004) for (i = 0; i < q.drops.length; i++) { e = q.drops[i]; y = (e._y + e._v * t) % 1100 - 80; x = e._x - y * 0.16; e.setAttribute('x1', f1(x)); e.setAttribute('y1', f1(y)); e.setAttribute('x2', f1(x - e._l * 0.16)); e.setAttribute('y2', f1(y + e._l)); }
    v = win(WX.dry, t, 0.9); SB.show(q.dry, v);
    if (v > 0.004) for (i = 0; i < q.cracks.length; i++) SB.drawTo(q.cracks[i], ss(WX.dry[0] - 0.1 + i * 0.05, WX.dry[0] + 0.5 + i * 0.05, t));
    v = win(WX.cold, t, 0.9); SB.show(q.cold, v);
    if (v > 0.004) for (i = 0; i < q.snow.length; i++) { e = q.snow[i]; y = (e._y + e._v * t) % 1000 - 30; e.setAttribute('cx', f1(e._x + 26 * Math.sin(t * 0.9 + e._ph) + y * 0.05)); e.setAttribute('cy', f1(y)); }
    v = ss(WX.storm[0], WX.storm[0] + 1.6, t); SB.show(q.storm, v);
    var gu = gust(t), lv = Math.round(gu * BEND.n);
    for (i = 0; i < q.bend.length; i++) SB.show(q.bend[i], i + 1 === lv ? 1 : 0);
    if (v > 0.004) {
      SB.show(q.dark, 0.45 + 0.4 * ss(WX.storm[0] + 0.5, T09, t));
      var dens = 0.35 + 0.65 * ss(WX.storm[0] + 0.6, T09 - 0.5, t), sl = 0.42 + 0.2 * gu;
      for (i = 0; i < q.gale.length; i++) {
        e = q.gale[i]; if (e._k > dens) { SB.show(e, 0); continue; } SB.show(e, 1);
        y = (e._y + e._v * t) % 1100 - 90; x = e._x + y * sl; e.setAttribute('x1', f1(x)); e.setAttribute('y1', f1(y)); e.setAttribute('x2', f1(x + e._l * sl)); e.setAttribute('y2', f1(y + e._l));
      }
    }
  }

  /* ---------- 14：风里慢慢飘落的花瓣（原画空中没有画花瓣） ---------- */
  function buildPetals(g) {
    var q = [], r = SB.rng(909), i, e;
    for (i = 0; i < 34; i++) {
      e = el('path', { d: 'M0,-11C7,-9 9,2 0,11C-9,2 -7,-9 0,-11Z', fill: i % 3 ? '#fbe6e8' : '#f6cfd6', stroke: '#c98c98', 'stroke-width': 1.1 }, g);
      e._x = 150 + r() * 1450; e._y = r() * 1040; e._v = 62 + r() * 46; e._ph = r() * 6.28; e._s = 1.15 + r() * 0.8; e._w = 0.7 + r() * 0.7; q.push(e);
    }
    return q;
  }
  function drawPetals(q, t) {
    var on = ss(T14B + 0.4, T14B + 2.6, t), i, e, y, x;
    for (i = 0; i < q.length; i++) {
      e = q[i]; y = (e._y + e._v * t) % 1040 - 60; x = e._x + 70 * Math.sin(t * e._w * 0.8 + e._ph) + y * 0.12;
      SB.show(e, on * ss(-60, 60, y) * (1 - ss(900, 980, y)) * 0.95);
      e.setAttribute('transform', 'translate(' + f1(x) + ',' + f1(y) + ') rotate(' + f1((t * 46 * e._w + e._ph * 57) % 360) + ') scale(' + Math.round(e._s * 100) / 100 + ',' + Math.round(e._s * (0.35 + 0.65 * Math.abs(Math.cos(t * 1.7 * e._w + e._ph))) * 100) / 100 + ')');
    }
  }

  /* ---------- 01 开头：第五幕的夜色和灯光（和第五幕 v2 结尾同一个样子），随叠化一起退去 ---------- */
  var LP = { x: 800, y: 640, wx: 770, wy: 530, R: 455 / (1.5 * K) };
  function buildLamp(g, df) {
    var q = {};
    q.dk = el('radialGradient', { id: 'lpdk', gradientUnits: 'userSpaceOnUse', cx: LP.x, cy: LP.y, r: LP.R }, df);
    el('stop', { offset: 0, 'stop-color': '#060b18', 'stop-opacity': 0 }, q.dk); el('stop', { offset: 0.5, 'stop-color': '#060b18', 'stop-opacity': 0.06 }, q.dk);
    el('stop', { offset: 0.8, 'stop-color': '#060b18', 'stop-opacity': 0.5 }, q.dk); el('stop', { offset: 1, 'stop-color': '#060b18', 'stop-opacity': 0.9 }, q.dk);
    q.wm = el('radialGradient', { id: 'lpwm', gradientUnits: 'userSpaceOnUse', cx: LP.x, cy: LP.y, r: LP.R * 0.95 }, df);
    el('stop', { offset: 0, 'stop-color': '#ffb44a', 'stop-opacity': 0.62 }, q.wm); el('stop', { offset: 0.55, 'stop-color': '#ffa63a', 'stop-opacity': 0.34 }, q.wm); el('stop', { offset: 1, 'stop-color': '#ff9a30', 'stop-opacity': 0 }, q.wm);
    var e = el('rect', { x: -40, y: -40, width: W + 80, height: H + 80, fill: 'url(#lpwm)' }, g); e.style.mixBlendMode = 'soft-light';
    el('rect', { x: -40, y: -40, width: W + 80, height: H + 80, fill: 'url(#lpdk)' }, g);
    var cg = el('radialGradient', { id: 'lpco' }, df);
    el('stop', { offset: 0, 'stop-color': '#fff1c4', 'stop-opacity': 1 }, cg); el('stop', { offset: 0.3, 'stop-color': '#ffd27a', 'stop-opacity': 0.6 }, cg); el('stop', { offset: 1, 'stop-color': '#ffb44a', 'stop-opacity': 0 }, cg);
    q.co = el('circle', { cx: LP.wx, cy: LP.wy, r: 62, fill: 'url(#lpco)' }, g); q.co.style.mixBlendMode = 'screen';
    return q;
  }
  function drawLamp(q, t) {
    var R = LP.R * (1 + 0.012 * Math.sin(t * 2.3));
    q.dk.setAttribute('r', f1(R)); q.wm.setAttribute('r', f1(R * 0.95)); SB.show(q.co, 0.5 * (1 + 0.14 * Math.sin(t * 3.1)));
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
  SB._shots = SHOTS; SB._camAt = camAt; SB._gust = gust;
  SB._T = { T01: T01, T02: T02, TP1: TP1, T05: T05, T06: T06, T07: T07, T08: T08, T09: T09, TP2: TP2, TPC: TPC, T11: T11, T13: T13, T14: T14, T14B: T14B, WX: WX, MB: MB, GS: GS };

  SB.build = function (svg) {
    var df = el('defs', {}, svg), seen = {};
    el('rect', { width: 1920, height: 1080, fill: '#0d1424' }, svg);
    SHOTS.forEach(function (s, i) {
      s.end = i + 1 < SHOTS.length ? SHOTS[i + 1].t0 + SHOTS[i + 1].fade / 2 : TL.dur + 1;
      s.g = el('g', {}, svg); s.g.style.display = 'none'; s.g._hid = 1;
      if (s.kind === 'paper') { s.q = buildPaper(s.g, df, s, i); return; }
      s.cg = el('g', {}, s.g);
      el('image', { href: 'img/' + s.img + '.jpg', width: W, height: H, preserveAspectRatio: 'none' }, s.cg);
      s.bg = el('g', {}, s.cg);
      var og = el('g', {}, s.cg);
      if (s.kind === 'lamp') s.q = buildLamp(og, df);
      if (s.kind === 'dawn') { s.q = el('rect', { x: -30, y: -30, width: W + 60, height: H + 60, fill: '#1c2c66' }, og); s.q.style.mixBlendMode = 'multiply'; }
      if (s.kind === 'gseed') s.q = buildGseed(og);
      if (s.kind === 'maybe') s.q = buildMaybe(og);
      if (s.kind === 'weather') s.q = buildWeather(s, og, df);
      if (s.kind === 'flash') s.q = el('rect', { x: -30, y: -30, width: W + 60, height: H + 60, fill: '#f4f7ff' }, og);
      if (s.kind === 'petals') s.q = buildPetals(og);
      if (!seen[s.img]) { seen[s.img] = 1; (new Image()).src = 'img/' + s.img + '.jpg'; }
    });
    G.veil = el('rect', { width: 1920, height: 1080, fill: '#0a1020' }, svg);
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
      if (s.kind === 'lamp') drawLamp(s.q, t);
      if (s.kind === 'dawn') SB.show(s.q, 0.9 * (1 - ss(2.2, L(1).s0 + 4.2, t)));                 // 夜色褪去，天亮了
      if (s.kind === 'gseed') drawGseed(s.q, t);
      if (s.kind === 'maybe') drawMaybe(s.q, t);
      if (s.kind === 'weather') drawWeather(s.q, t);
      if (s.kind === 'flash') SB.show(s.q, 0.75 * (1 - ss(T09 - 0.05, T09 + 0.5, t)));            // 折断的那一下：一道白光
      if (s.kind === 'petals') drawPetals(s.q, t);
    }
    SB.show(G.veil, Math.max(1 - ss(0, 1.1, t), ss(TL.dur - 1.6, TL.dur - 0.1, t)));              // 开头从暗处亮起，结尾收暗
  };
})();
