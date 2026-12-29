/* 第二集第一幕 · 星图究竟在描述什么？　有配音
   九张新原画和十六张第一集的原画整张原样使用，只动镜头（推拉、平移）和叠化，放大不超过 1.5 倍。程序加上去的：
   ① 01 星星的闪烁；04 钟表宇宙（第一集做好的分层转动，js/clock-scene.js）；09、11、26 灯火很轻的呼吸；13 河面的涟漪；
   ② 10 她膝上那一页的星图（照网站星图的样式画，贴在书页的透视上）；
   ③ 16、28–29 玻璃上的倒影（原画另交的图层 03-reflection.png，由淡到显 / 由显到淡）；
   ④ 17 纸上的星图和火星、土星的四分相（照网站星图的样式，一步步画出来）；
   ⑦ 24–26「同一个星体配置」那一句：纸上三栏，每栏一幅小画（取自原画）加一行字；
   ⑥ 30 苹果树分层原画和风（js/apple-scene.js，第一集做好的），苹果不落。
   星图只是书上、纸上的一张图：不发光，不向人连线。
   每一帧只由时间 t 算出来：暂停、拖动、重播、跳到任意一秒，都和从头播到那里一样。
   原画坐标 1672×941；纸页坐标 1920×1080。镜头关键帧 [时刻, 中心x, 中心y, 倍数]，贴边时自动收回来。 */
(function () {
  'use strict';
  var SB = window.SB, el = SB.el, ss = SB.ss, clamp = SB.clamp, tf = SB.tf, f1 = SB.f1, PI = Math.PI, key = SB.key;
  var TL = window.TIMELINE, W = 1672, H = 941, K = 1920 / W, G = {}, V = '?v=5';   // 换了原画就把 V 加一，免得浏览器还用旧图
  function L(k) { return TL.shots[k - 1]; }                       // 第 k 句旁白：n0 n1 录音起止，s0 s1 人声起止
  function C(k, j) { return L(k).cues[j].t0; }                    // 第 k 句的第 j 条字幕什么时候出（j 从 0 数）
  function X(k) { return (L(k - 1).s1 + L(k).s0) / 2; }           // 第 k 句之前的换画时刻（前后两句人声的正中）
  var FULL = [836, 470.5, 1.0];
  function full(t) { return [t, 836, 470.5, 1.0]; }
  var INK = '#1E2A45';

  /* ---------- 镜头表（分镜 30 个画面；同一张原画连着用的写成一条） ---------- */
  var M13 = C(8, 1) - 0.3, M14 = C(8, 2) + 0.35, M15 = C(8, 3) + 1.25;   // 第 8 句的三幅蒙太奇：这一句念得快，三幅画各留一秒半以上，所以后两幅比字幕晚一点换
  var DOOR = [1085, 420], PAIR = [965, 440, 1.16];               // 门的三幅（04、05、06）门框、窗户位置一样：用同一个取景接起来
  var TA = L(16).s1 + 1.7;                                        // 窗外的苹果 → 苹果树
  var SHOTS = [
    { n: '01', img: 'a703', t0: 0, fade: 0, kind: 'stars', cam: [                                          // 01 星空下，同一座山坡（第一集最后一幅，整幅接住）
      full(0), full(L(1).s0 + 0.4), [X(2) + 0.7, 780, 490, 1.1]] },
    { n: '02', img: 'open', t0: X(2), fade: 1.4, cam: [                                                    // 02 回想：她仰着头，天上有星体的轨迹
      [X(2) - 0.7, 975, 400, 1.2], [C(2, 2) + 0.6, 1010, 372, 1.3]] },
    { n: '03', img: 'b03', t0: C(2, 2), fade: 1.2, cam: [                                                  // 03 回想：被计算和预测（金色弧线）
      full(C(2, 2) - 0.6), [X(3) + 0.5, 836, 420, 1.1]] },
    { n: '04', canvas: true, t0: X(3), fade: 1.0,                                                          // 04 牛顿笔下的那颗行星（钟表宇宙，转动）
      a: [[X(3), 0.62], [C(3, 1) + 0.5, 0.8]], b: [[X(3), 0.25], [C(3, 1) + 0.5, 0.4]] },
    { n: '05', img: 'f02', t0: C(3, 1) - 0.3, fade: 0.8, cam: [                                                  // 05 一颗苹果种子
      [C(3, 1) - 0.5, 1070, 540, 1.24], [C(3, 2) + 0.5, 1120, 550, 1.38]] },
    { n: '06', img: 'f03a', t0: C(3, 2) + 0.3, fade: 0.9, cam: [                                                 // 06 正在生根发芽
      [C(3, 2) - 0.5, 970, 530, 1.2], [X(4), 1015, 575, 1.42], [X(4) + 0.8, 1016, 576, 1.43]] },
    { n: '07', img: 'a701', t0: X(4), fade: 1.5, cam: [                                                    // 07 在那段探索的最后（从嫩芽到她仰起的脸）
      [X(4) - 0.75, 900, 560, 1.4], [L(4).s0 + 0.4, 900, 560, 1.4], [L(4).s1 - 0.2, 560, 330, 1.3], [X(5) + 0.8, 556, 326, 1.32]] },
    { n: '08', img: 'p03', t0: X(5), fade: 1.4, cam: [                                                     // 08 一份预先写好的人生剧本？（掀起的一页）
      [X(5) - 0.7, 730, 410, 1.1], [C(5, 2) + 0.6, 680, 350, 1.3]] },
    { n: '09', img: 'a702', t0: C(5, 2), fade: 1.3, kind: 'lamp', lamp: [1496, 172, 560], cam: [           // 09 重新展开一张星图（灯下，叶影）
      [C(5, 2) - 0.65, 1000, 500, 1.25], [C(5, 3) - 0.4, 985, 500, 1.28], [L(5).s1 - 0.4, 640, 330, 1.5], [X(6) + 0.9, 640, 330, 1.5]] },
    { n: '10', img: 'n01', t0: X(6), fade: 1.8, kind: 'book', cam: [                                       // 10 星图究竟在描述什么？（新版 01：从她右肩上方俯看；先看清她、披肩、书和树苗，再顺着她的目光落到书页上）
      full(X(6) - 0.9), full(L(6).s0 - 0.1), [L(6).s1 + 1.9, 985, 318, 1.5], [X(7) + 0.8, 988, 316, 1.5]] },
    { n: '11–12', img: 'n02', t0: X(7), fade: 1.6, kind: 'lamp', lamp: [1374, 516, 380], cam: [            // 11 镜前 → 12 镜中的脸（同一张，推到镜面，留着木框）
      full(X(7) - 0.8), [L(7).s1, 860, 452, 1.08], [X(8) - 0.2, 862, 450, 1.09], [X(8) + 1.5, 985, 404, 1.38], [M13 + 0.4, 987, 402, 1.4]] },
    { n: '13', img: 'd14', t0: M13, fade: 0.8, kind: 'rip', cam: [                                     // 13 情感需求（河面涟漪）
      [M13 - 0.4, 880, 540, 1.18], [M14 + 0.4, 892, 548, 1.24]] },
    { n: '14', img: 'd13', t0: M14, fade: 0.8, cam: [                                                  // 14 思维方式（灯下伏案）
      [M14 - 0.4, 1000, 470, 1.22], [M15 + 0.4, 1030, 455, 1.28]] },
    { n: '15', img: 'd12', t0: M15, fade: 0.8, cam: [                                                  // 15 与他人相处的方式（桥上的谈话）
      [M15 - 0.4, 836, 440, 1.1], [X(9) + 0.9, 836, 428, 1.18]] },
    { n: '16', img: 'n03', t0: X(9), fade: 1.8, kind: 'refl', cam: [                                       // 16 玻璃上的脸，和窗外的世界
      [X(9) - 0.9, 1053, 400, 1.35], [L(9).s0 + 0.5, 1053, 400, 1.35], [C(9, 2) + 0.3, 960, 400, 1.28], [C(9, 4), 830, 410, 1.2], [X(10) + 0.7, 826, 410, 1.21]],
      ro: [[C(9, 2) - 0.6, 0], [C(9, 4) - 0.1, 0.58]] },
    { n: '17', kind: 'paper', t0: X(10), fade: 1.3 },                                                      // 17 火星与土星的四分相（纸上，一步步画）
    { n: '18–19', img: 'n04', t0: X(11), fade: 1.4, cam: [                                                 // 18 门前的犹豫（门关着，他握住门把）→ 19 握住门把的手（同一张，推到上半身、手臂和门把的中近景）
      full(X(11) - 0.7), full(L(11).s0 + 0.3), [C(11, 2) - 0.2, 1010, 440, 1.2], [C(11, 2) + 1.5, DOOR[0], DOOR[1], 1.5], [C(11, 3) + 0.6, DOOR[0], DOOR[1], 1.5]] },
    { n: '20', img: 'n05', t0: C(11, 3), fade: 1.2, cam: [                                                 // 20 门外的长者（同一扇门、同一个取景叠化过来：门开了，有人站在门口）
      [C(11, 3) - 0.6, DOOR[0], DOOR[1], 1.5], [C(11, 3) + 0.7, DOOR[0], DOOR[1], 1.5], [C(11, 3) + 3.2, PAIR[0], PAIR[1], PAIR[2]], [C(11, 4) + 0.5, PAIR[0], PAIR[1], PAIR[2]]] },
    { n: '21', img: 'n06', t0: C(11, 4), fade: 1.0, cam: [                                                 // 21 角色的转换（和 20 同一个取景直接叠化：同一扇门，同一个人，这回是他挡住别人）
      [C(11, 4) - 0.5, PAIR[0], PAIR[1], PAIR[2]], [C(11, 5) + 0.6, PAIR[0], PAIR[1], PAIR[2]], [X(12) + 0.8, 1030, 420, 1.3]] },
    { n: '22', img: 'n07', t0: X(12), fade: 1.8, cam: [                                                    // 22 童年的记忆（先看门槛上的孩子，再顺着他的视线到里屋的两个大人）
      [X(12) - 0.9, 660, 480, 1.28], [L(12).s0 + 0.9, 660, 480, 1.28], [C(12, 2) - 0.4, 1060, 420, 1.36], [C(12, 2) + 0.7, 1064, 419, 1.37]] },
    { n: '23', img: 'bridge', t0: C(12, 2), fade: 1.3, cam: [                                              // 23 在与他有着重要关系的人身上（桥上相遇）
      [C(12, 2) - 0.65, 836, 430, 1.1], [L(12).s1, 812, 345, 1.42], [X(13) + 0.7, 812, 343, 1.44]] },
    { n: '24–26', kind: 'tri', t0: X(13), fade: 1.3 },                                                    // 24–26 同一个星体配置：纸上三栏，文字配小画（Lucia 2026-12-29：这句抽象，用文字表达）
    { n: '27', img: 'n09', t0: X(14), fade: 2.0, cam: [                                                    // 27 在梦里（长路与高墙，只是一瞥）
      full(X(14) - 1), [X(15) + 1, 836, 500, 1.3]] },
    { n: '28–29', img: 'n03', t0: X(15), fade: 2.0, kind: 'refl', cam: [                                   // 28「我」（玻璃上的脸）→「我所经验的世界」（拉开）→ 29 倒影淡去，找到窗外的苹果
      [X(15) - 1, 740, 320, 1.5], [C(15, 1) + 1.0, 740, 320, 1.5], full(L(15).s1 + 0.2), full(L(16).s0 + 0.5), [L(16).s1 + 0.5, 1115, 314, 1.5], [TA + 1.3, 1115, 314, 1.5]],
      ro: [[X(15), 0.58], [L(16).s0 + 0.3, 0.58], [C(16, 1) + 0.6, 0]] },
    { n: '30', kind: 'apple', t0: TA, fade: 2.4, cam: [                                                    // 30 苹果树与月亮（第二幕从这里接；苹果不落）
      [TA - 1.2, 685, 509, 1.25], [TA + 0.8, 685, 509, 1.25], full(TA + 5.6), full(TL.dur)] }
  ];

  /* ---------- 01：星星的闪烁（原画的星是画好的；这里只加一些忽明忽暗的小光点） ---------- */
  function buildStars(g, df) {
    var q = [], r = SB.rng(707), i, e, rg = el('radialGradient', { id: 'stgl' }, df);
    el('stop', { offset: 0, 'stop-color': '#fffbe8', 'stop-opacity': 1 }, rg); el('stop', { offset: 0.3, 'stop-color': '#fff1c4', 'stop-opacity': 0.55 }, rg); el('stop', { offset: 1, 'stop-color': '#ffe9a8', 'stop-opacity': 0 }, rg);
    for (i = 0; i < 64; i++) { e = el('circle', { cx: f1(20 + r() * 1632), cy: f1(12 + r() * 440), r: f1(5 + r() * 6), fill: 'url(#stgl)' }, g); e._w = 0.5 + r() * 1.1; e._ph = r() * 6.28; q.push(e); }
    return q;
  }
  function drawStars(q, t) { var i, e, v; for (i = 0; i < q.length; i++) { e = q[i]; v = Math.sin(t * e._w + e._ph); SB.show(e, v > 0 ? v * v * 0.95 : 0); } }

  /* ---------- 灯火很轻的呼吸（只是灯自己的明暗） ---------- */
  var lampN = 0;
  function buildLamp(g, df, s) {
    var id = 'lpgl' + (lampN++), rg = el('radialGradient', { id: id, gradientUnits: 'userSpaceOnUse', cx: s.lamp[0], cy: s.lamp[1], r: s.lamp[2] }, df);
    el('stop', { offset: 0, 'stop-color': '#ffcf7a', 'stop-opacity': 0.9 }, rg); el('stop', { offset: 0.4, 'stop-color': '#ffb85a', 'stop-opacity': 0.35 }, rg); el('stop', { offset: 1, 'stop-color': '#ffa040', 'stop-opacity': 0 }, rg);
    var e = el('rect', { x: -30, y: -30, width: W + 60, height: H + 60, fill: 'url(#' + id + ')' }, g); e.style.mixBlendMode = 'screen'; return e;
  }
  function drawLamp(e, t) { SB.show(e, 0.1 + 0.055 * Math.sin(t * 2.1) + 0.025 * Math.sin(t * 5.3 + 1)); }

  /* ---------- 13：涟漪（第一集第四幕 14 的做法） ---------- */
  var RIP = { cx: 745, cy: 498, R: 330, k: 0.41, n: 5, T: 7.5 };
  function buildRip(g) {
    var q = [], i, e;
    for (i = 0; i < RIP.n; i++) { e = el('ellipse', { cx: RIP.cx, cy: RIP.cy, fill: 'none', stroke: '#ffe2a0', 'stroke-width': 2.6 }, g); e.style.mixBlendMode = 'screen'; q.push(e); }
    return q;
  }
  function drawRip(q, t) {
    var i, u, r;
    for (i = 0; i < q.length; i++) {
      u = (t / RIP.T + i / q.length) % 1; r = 14 + u * RIP.R;
      q[i].setAttribute('rx', f1(r)); q[i].setAttribute('ry', f1(r * RIP.k));
      q[i].setAttribute('opacity', Math.round(0.62 * Math.pow(Math.sin(PI * u), 0.8) * 100) / 100);
    }
  }

  /* ---------- 10：她膝上那一页的星图 ----------
     书页是画好的空白页；星图照网站的样式画，按右页的透视贴上去（新版 01：右页四角 左上 (956,148) 右上 (1139,199) 右下 (1043,440) 左下 (861,389)，实测对得上；右手在页外，不挡）。
     这张图和第一集第一幕书上的是同一张（她自己的星图）。 */
  var HER = { natal: [['sun', 24], ['moon', 172], ['mercury', 52], ['venus', 338], ['mars', 250], ['jupiter', 118], ['saturn', 292]],
    aspects: [[1, 2, 'tri'], [2, 6, 'tri'], [6, 1, 'tri'], [0, 5, 'sq'], [0, 6, 'sq'], [3, 4, 'sq'], [2, 5, 'sx']] };
  var PAGE = { c: [1008, 282], u: [91.25, 25.5], v: [-47.75, 120.5], ku: 0.86, kv: 0.63 };
  function buildBook(g) {
    var m = PAGE, a = m.u[0] * m.ku / 400, b = m.u[1] * m.ku / 400, c = m.v[0] * m.kv / 400, d = m.v[1] * m.kv / 400;
    var pg = el('g', { transform: 'matrix(' + [a, b, c, d, m.c[0], m.c[1]].map(function (x) { return Math.round(x * 100000) / 100000; }).join(',') + ')', opacity: 0.8 }, g);
    pg.style.mixBlendMode = 'multiply';
    SB.chartWheel(pg, HER);
    return pg;
  }

  /* ---------- 16、28–29：玻璃上的倒影（图层和底图同画布、同原点） ---------- */
  function buildRefl(g) { return el('image', { href: 'img/03-reflection.png', width: W, height: H, preserveAspectRatio: 'none' }, g); }

  /* ---------- 17：纸上的星图，火星与土星的四分相 ----------
     「一个人的本命星图」：画面角度 = 90 + 黄经。火星 126°（狮子 6°）、土星 216°（天蝎 6°），正好 90°。 */
  var HIM = { natal: [['sun', 156], ['moon', 343], ['mercury', 134], ['venus', 190], ['mars', 216], ['jupiter', 96], ['saturn', 306]],
    aspects: [[4, 6, 'sq'], [5, 4, 'tri'], [0, 4, 'sx'], [0, 5, 'sx'], [3, 6, 'tri']] };
  var PC = { x: 800, y: 438, k: 0.95 };
  function buildPaper(g, df) {
    var q = {}, pol = SB.chartPol, RR = SB.chartR, rg = el('radialGradient', { id: 'pvig', cx: 0.5, cy: 0.46, r: 0.78 }, df);
    el('stop', { offset: 0.55, 'stop-color': '#7a5a28', 'stop-opacity': 0 }, rg); el('stop', { offset: 1, 'stop-color': '#7a5a28', 'stop-opacity': 0.3 }, rg);
    el('rect', { width: 1920, height: 1080, fill: '#EDE2C8' }, g); el('rect', { width: 1920, height: 1080, fill: 'url(#pvig)' }, g);
    q.wg = el('g', { transform: 'translate(' + PC.x + ',' + PC.y + ') scale(' + PC.k + ')' }, g);
    q.c = SB.chartWheel(q.wg, HIM);
    var ma = HIM.natal[4][1], sa = HIM.natal[6][1], m0 = pol(RR.RI - 3, ma), s0 = pol(RR.RI - 3, sa), i;
    q.sq = q.c.asp[0]; q.sq.setAttribute('stroke-width', 4.2); q.sq.setAttribute('stroke-opacity', 1);
    q.sqLen = Math.hypot(m0[0] - s0[0], m0[1] - s0[1]); q.m0 = m0; q.s0 = s0;
    q.rest = q.c.asp.slice(1);
    q.hi = el('g', {}, q.wg);                                    // 两条从圆心出去的细线 + 圆心的直角记号：看得出是 90°
    var em = pol(RR.RZ - 20, ma), es = pol(RR.RZ - 20, sa), cm = pol(34, ma), cs = pol(34, sa);
    q.r1 = SB.ink(q.hi, 'M0,0L' + f1(em[0]) + ',' + f1(em[1]), { w: 2.2, c: '#D32F2F', o: 0.55 });
    q.r2 = SB.ink(q.hi, 'M0,0L' + f1(es[0]) + ',' + f1(es[1]), { w: 2.2, c: '#9E3D22', o: 0.55 });
    q.corner = SB.ink(q.hi, 'M' + f1(cm[0]) + ',' + f1(cm[1]) + 'L' + f1(cm[0] + cs[0]) + ',' + f1(cm[1] + cs[1]) + 'L' + f1(cs[0]) + ',' + f1(cs[1]), { w: 2.6, c: INK });
    q.ring = ['mars', 'saturn'].map(function (n) { var p = q.c.pl[n]._c; return el('circle', { cx: f1(p[0]), cy: f1(p[1]), r: 44, fill: 'none', stroke: SB.chartCol[n], 'stroke-width': 3 }, q.hi); });
    q.lab = el('g', {}, g);
    function label(txt, x, y, col, z) { return el('text', { x: x, y: y, 'font-size': z || 56, 'text-anchor': 'middle', fill: col, stroke: col, 'stroke-width': 0.9, 'letter-spacing': 6, text: txt }, q.lab); }
    var lm = pol(RR.R + 92, ma - 4), ls = pol(RR.R + 92, sa + 12);
    q.tm = label('火星', PC.x + lm[0] * PC.k, PC.y + lm[1] * PC.k + 18, '#B3261E');
    q.ts = label('土星', PC.x + ls[0] * PC.k, PC.y + ls[1] * PC.k + 18, '#7d2f1a');
    q.tq = el('g', { transform: 'translate(1500,400)' }, q.lab);
    SB.ink(q.tq, 'M-92,60V-36H4', { w: 3.4, c: INK }); SB.ink(q.tq, 'M-92,-2H-56V-36', { w: 2.4, c: INK, o: 0.8 }).removeAttribute('pathLength');
    el('line', { x1: -92, y1: 60, x2: 4, y2: -36, stroke: '#DD3333', 'stroke-width': 4, 'stroke-dasharray': '15 9', 'stroke-linecap': 'round' }, q.tq);
    el('text', { x: 60, y: 30, 'font-size': 62, fill: INK, stroke: INK, 'stroke-width': 0.9, text: '90°', style: 'font-family:Georgia,"Times New Roman",serif' }, q.tq);
    el('text', { x: 0, y: 150, 'font-size': 66, 'text-anchor': 'middle', fill: INK, stroke: INK, 'stroke-width': 1, 'letter-spacing': 10, text: '四分相' }, q.tq);
    q.pen = el('image', { href: 'img/pen-tip.png', width: 404, height: 506 }, g);
    return q;
  }
  function drawPaper(q, t) {
    var c = q.c, t0 = X(10) - 0.3, a = C(10, 1), b = C(10, 2), i, pen = null, R = SB.chartR.R;
    var p1 = ss(t0, t0 + 1.6, t);                                               // 先画两个圈（钢笔尖跟着）
    SB.drawTo(c.cOut, p1); SB.drawTo(c.cIn, ss(t0 + 0.9, t0 + 2.2, t));
    SB.show(c.band, ss(t0 + 1.2, t0 + 2.4, t)); SB.show(c.sg, ss(t0 + 1.5, t0 + 2.6, t)); SB.show(c.ticks, ss(t0 + 1.0, t0 + 2.0, t));
    SB.show(c.axes, ss(a - 0.5, a + 0.4, t)); SB.show(c.houses, ss(a - 0.2, a + 0.8, t));
    var dim = 1 - 0.62 * ss(b + 0.2, b + 1.4, t), k = 0, n;                     // 说到火星、土星时，别的星体和相位线退后
    for (n in c.pl) { SB.show(c.pl[n], ss(a + 0.2 + k * 0.18, a + 0.9 + k * 0.18, t) * (n === 'mars' || n === 'saturn' ? 1 : dim)); k++; }
    for (i = 0; i < q.rest.length; i++) SB.show(q.rest[i], ss(a + 1.2, a + 2.0, t) * dim * 0.85);
    var pq = ss(b + 0.9, b + 2.3, t);                                            // 四分相：红虚线从火星画到土星
    SB.show(q.sq, pq > 0 ? 1 : 0);
    if (pq > 0) { q.sq.setAttribute('x2', f1(q.m0[0] + (q.s0[0] - q.m0[0]) * pq)); q.sq.setAttribute('y2', f1(q.m0[1] + (q.s0[1] - q.m0[1]) * pq)); q.sq.setAttribute('x1', f1(q.m0[0])); q.sq.setAttribute('y1', f1(q.m0[1])); }
    SB.show(q.ring[0], ss(b - 0.1, b + 0.5, t)); SB.show(q.ring[1], ss(b + 0.5, b + 1.1, t));
    SB.show(q.tm, ss(b, b + 0.6, t)); SB.show(q.ts, ss(b + 0.6, b + 1.2, t));
    SB.drawTo(q.r1, ss(b + 2.0, b + 2.6, t)); SB.drawTo(q.r2, ss(b + 2.2, b + 2.8, t)); SB.drawTo(q.corner, ss(b + 2.6, b + 3.1, t));
    SB.show(q.tq, ss(b + 2.3, b + 3.2, t));
    if (p1 > 0 && p1 < 1) { var ang = -PI / 2 + p1 * 2 * PI; pen = [PC.x + Math.cos(ang) * R * PC.k, PC.y + Math.sin(ang) * R * PC.k]; }
    else if (pq > 0 && pq < 1) pen = [PC.x + (q.m0[0] + (q.s0[0] - q.m0[0]) * pq) * PC.k, PC.y + (q.m0[1] + (q.s0[1] - q.m0[1]) * pq) * PC.k];
    SB.show(q.pen, pen ? 1 : 0);
    if (pen) tf(q.pen, 'translate(' + f1(pen[0] - 3) + ',' + f1(pen[1] - 3) + ')');
  }


  /* ---------- 24–26：同一个星体配置 → 三种描述（纸上：上面是火星、土星和四分相，下面三栏，每栏一幅小画加一行字） ---------- */
  var TRI = [['n04', '640 175 720 450', '我的心理活动'], ['n07', '905 225 520 325', '他人的行为'], ['n06', '640 130 800 500', '我与他人之间发生的事情']];   // 三幅小画都是火星土星例子里的那个人（Lucia 2026-12-29：上面写的是火土四分相）
  function buildTri(g, df) {
    var q = { col: [], br: [] }, rg = el('radialGradient', { id: 'pvig2', cx: 0.5, cy: 0.46, r: 0.78 }, df), PC2 = SB.chartCol;
    el('stop', { offset: 0.55, 'stop-color': '#7a5a28', 'stop-opacity': 0 }, rg); el('stop', { offset: 1, 'stop-color': '#7a5a28', 'stop-opacity': 0.3 }, rg);
    el('rect', { width: 1920, height: 1080, fill: '#EDE2C8' }, g); el('rect', { width: 1920, height: 1080, fill: 'url(#pvig2)' }, g);
    q.head = el('g', {}, g);
    [['mars', 820], ['saturn', 1100]].forEach(function (m) {
      el('circle', { cx: m[1], cy: 120, r: 50, fill: '#f6ecd4', stroke: PC2[m[0]], 'stroke-width': 3 }, q.head);
      SB.glyph(q.head, m[0], 62, PC2[m[0]], 1.7).setAttribute('transform', 'translate(' + m[1] + ',120)');
    });
    el('line', { x1: 880, y1: 120, x2: 1040, y2: 120, stroke: '#DD3333', 'stroke-width': 4, 'stroke-dasharray': '15 9', 'stroke-linecap': 'round' }, q.head);
    el('text', { x: 960, y: 236, 'font-size': 50, 'text-anchor': 'middle', fill: INK, stroke: INK, 'stroke-width': 0.8, 'letter-spacing': 8, text: '同一个星体配置' }, q.head);
    TRI.forEach(function (c, i) {
      var cx = 345 + i * 615, w = 520, h = 325, x = cx - w / 2, y = 352, cg = el('g', {}, g);
      q.br.push(SB.ink(g, SB.seg(960 + (i - 1) * 60, 262, cx, y - 22, 1.2, 40 + i), { w: 2.4, c: SB.SEPIA, o: 0.7 }));
      var cp = el('clipPath', { id: 'tric' + i }, df); el('rect', { x: x, y: y, width: w, height: h, rx: 14 }, cp);
      el('rect', { x: x + 7, y: y + 9, width: w, height: h, rx: 14, fill: '#1a2030', opacity: 0.22 }, cg);
      var sv = el('svg', { x: x, y: y, width: w, height: h, viewBox: c[1], preserveAspectRatio: 'xMidYMid slice' }, el('g', { 'clip-path': 'url(#tric' + i + ')' }, cg));
      el('image', { href: 'img/' + c[0] + '.jpg' + V, width: W, height: H }, sv);
      el('rect', { x: x, y: y, width: w, height: h, rx: 14, fill: 'none', stroke: '#8a744a', 'stroke-width': 3 }, cg);
      el('text', { x: cx, y: y + h + 82, 'font-size': 50, 'text-anchor': 'middle', fill: INK, stroke: INK, 'stroke-width': 0.8, 'letter-spacing': 3, text: c[2] }, cg);
      q.col.push(cg);
    });
    return q;
  }
  function drawTri(q, t) {
    var i, a;
    SB.show(q.head, ss(L(13).s0 - 0.2, L(13).s0 + 0.9, t));
    for (i = 0; i < 3; i++) { a = C(13, i + 1); SB.drawTo(q.br[i], ss(a - 0.3, a + 0.4, t)); SB.show(q.col[i], ss(a + 0.1, a + 1.0, t)); }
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
  SB._shots = SHOTS; SB._camAt = camAt; SB._T = { TA: TA };

  SB.build = function (svg) {
    var df = el('defs', {}, svg), seen = {};
    G.bg = el('rect', { width: 1920, height: 1080, fill: '#0d1424' }, svg); G.cv = document.getElementById('clock');
    SHOTS.forEach(function (s, i) {
      s.end = i + 1 < SHOTS.length ? SHOTS[i + 1].t0 + SHOTS[i + 1].fade / 2 : TL.dur + 1;
      if (s.canvas) return;
      s.g = el('g', {}, svg); s.g.style.display = 'none'; s.g._hid = 1;
      if (s.kind === 'paper') { s.q = buildPaper(s.g, df); return; }
      if (s.kind === 'tri') { s.q = buildTri(s.g, df); return; }
      s.cg = el('g', {}, s.g);
      if (s.kind === 'apple') { s.q = SB.appleScene(s.cg, df); return; }
      el('image', { href: 'img/' + s.img + '.jpg' + V, width: W, height: H, preserveAspectRatio: 'none' }, s.cg);
      var og = el('g', {}, s.cg);
      if (s.kind === 'stars') s.q = buildStars(og, df);
      if (s.kind === 'lamp') s.q = buildLamp(og, df, s);
      if (s.kind === 'rip') s.q = buildRip(og);
      if (s.kind === 'book') s.q = buildBook(og);
      if (s.kind === 'refl') s.q = buildRefl(og);
      if (!seen[s.img]) { seen[s.img] = 1; (new Image()).src = 'img/' + s.img + '.jpg' + V; }
    });
    G.veil = el('rect', { width: 1920, height: 1080, fill: '#0a1020' }, svg);
    SB.clock.ready.then(function () { G._cv = undefined; if (G.t !== undefined) SB.render(G.t); });     // 钟表图层到齐后补画一次
  };

  SB.render = function (t) {
    var i, s, c, v, cvOn = false;
    G.t = t;
    for (i = 0; i < SHOTS.length; i++) {
      s = SHOTS[i];
      v = t >= s.end ? 0 : (s.fade ? ss(s.t0 - s.fade / 2, s.t0 + s.fade / 2, t) : (t >= s.t0 ? 1 : 0));
      if (s.canvas) {                       // 画布在 SVG 底下：这一镜期间把 SVG 的底色撤掉，上一镜淡出、下一镜淡入，等于前后各一次叠化
        cvOn = t > s.t0 - s.fade / 2 && t < s.end;
        if (cvOn) { SHOTS[i - 1].out = 1 - v; if (SB.clock.ok) SB.clock.render(t - (s.t0 - s.fade / 2), key(s.a, t), key(s.b, t)); }
        else SHOTS[i - 1].out = undefined;
        continue;
      }
      SB.show(s.g, v); if (v <= 0.004) continue;
      if (s.kind === 'paper') { drawPaper(s.q, t); continue; }
      if (s.kind === 'tri') { drawTri(s.q, t); continue; }
      c = camAt(s.cam, t);
      tf(s.cg, 'translate(' + f1(960 - c[0] * c[2] * K) + ',' + f1(540 - c[1] * c[2] * K) + ') scale(' + Math.round(c[2] * K * 10000) / 10000 + ')');
      if (s.kind === 'stars') drawStars(s.q, t);
      if (s.kind === 'lamp') drawLamp(s.q, t);
      if (s.kind === 'rip') drawRip(s.q, t - s.t0);
      if (s.kind === 'refl') SB.show(s.q, key(s.ro, t));
      if (s.kind === 'apple') s.q.draw(t - (s.t0 + 0.4), 0);
    }
    for (i = 0; i < SHOTS.length; i++) if (SHOTS[i].out !== undefined && SHOTS[i].g) { SB.show(SHOTS[i].g, SHOTS[i].out); }   // 钟表前一镜：在画布上淡出
    SB.show(G.bg, cvOn ? 0 : 1);
    if (G._cv !== cvOn) { G.cv.style.display = cvOn ? 'block' : 'none'; G._cv = cvOn; }
    SB.show(G.veil, 1 - ss(0, 1.6, t));                                          // 一集的开头从暗处亮起；这一幕结尾不收暗（下一幕从苹果树接）
  };
})();
