/* 第二集第五幕 · 将目光转向古人的智慧　有配音、有环境声
   二十七张新原画原样使用（没有改像素，除了 build 时把 25-frame 里她头发上的几缕柳叶绿改回发色）。镜头只做推拉、平移和叠化，放大不超过 1.5 倍
   （画面 25 例外：那是从书页里的高清 N10 往后退）。换画的时刻在 build/build.py 的 M 里（js/timeline.js 的 marks），画面和环境声用同一份。
   程序加上去的：
   ① 01 船灯上长出一团暖光 → 02 陶灯的火焰（两幅里灯在画面同一处）；河面的碎光、晨雾；
   ② 03 云影掠过平原、晨雾散去；04 树影里的光斑、一片落叶；05 掠过画边的前景枝叶；07 两位论师的名字；
   ③ 08 贝叶经上移动的日光；09 风沙：流沙、沙烟，十九枚脚印从最远的开始一枚枚被盖住（留下最近的五枚）；
   ④ 10 炊烟、飞鸟；11 光柱里的浮尘；12 山间的云雾、檐下的滴水；
   ⑤ 13 水缸：檐口的水珠落下，倒影从水里迎上来，涟漪一圈圈散开，水里的屋檐竹叶跟着晃，慢慢平复；
   ⑥ 14 脸上和衣襟上的竹影；15 花上蓝蝶的翅膀；16 蓝蝶（三层：左翅、右翅、蝶身）句后开合一次；
   ⑦ 17 周围失焦（模糊版盖上去，女孩身上留清楚）；21 童年的教室照两个人的轮廓整块浮出来，问完才淡去；
   ⑧ 23 橱窗里她的倒影（单独一层，镜头移动时稍稍错开）和行人的影子；24 蓝蝶飞来、落在长椅另一端、合翅；
   ⑨ 25 书页里的高清 N10（一个连续的退镜）、纸上的星图（网站的星图画法）、亮起来的窗光；
   ⑩ 26 两扇窗绕铰链打开、窗帘摆动、窗框层放大退出（河景全程 1 倍不动），星光、灯火、追着孩子的蓝蝶。
   每一帧只由时间 t 算出来。原画坐标 1672×941。镜头关键帧 [时刻, 中心x, 中心y, 倍数]，贴边时自动收回来。 */
(function () {
  'use strict';
  var SB = window.SB, el = SB.el, ss = SB.ss, clamp = SB.clamp, tf = SB.tf, f1 = SB.f1, PI = Math.PI, lerp = SB.lerp, show = SB.show;
  var TL = window.TIMELINE, M = TL.marks, SP = window.SPOTS, LY = window.LAYERS, FEET = window.FEET, W = 1672, H = 941, K = 1920 / W, G = {}, V = '?v=1';
  function L(k) { return TL.shots[k - 1]; }
  function C(k, j) { return L(k).cues[j].t0; }
  function full(t) { return [t, 836, 470.5, 1.0]; }
  var uid = 0;
  function grad(df, stops, at) {
    var id = 'g' + (uid++), rg = el('radialGradient', Object.assign({ id: id }, at || {}), df);
    stops.forEach(function (q) { el('stop', { offset: q[0], 'stop-color': q[1], 'stop-opacity': q[2] }, rg); });
    return 'url(#' + id + ')';
  }
  function blur(df, sd) { var id = 'b' + (uid++), f = el('filter', { id: id, x: '-30%', y: '-30%', width: '160%', height: '160%' }, df); el('feGaussianBlur', { stdDeviation: sd }, f); return 'url(#' + id + ')'; }
  function pic(g, name, box, ext) { return el('image', { href: 'img/' + name + '.' + (ext || 'jpg') + V, x: box ? box[0] : 0, y: box ? box[1] : 0, width: box ? box[2] : W, height: box ? box[3] : H, preserveAspectRatio: 'none' }, g); }
  function lay(g, name, ext) { return pic(g, name, LY[name], ext || 'png'); }
  function bez(p, u) { var v = 1 - u; return [v * v * v * p[0][0] + 3 * v * v * u * p[1][0] + 3 * v * u * u * p[2][0] + u * u * u * p[3][0], v * v * v * p[0][1] + 3 * v * v * u * p[1][1] + 3 * v * u * u * p[2][1] + u * u * u * p[3][1]]; }

  /* ---------- 光：[x, y, 半径, 亮度, 起伏, 周期秒, 相位, 颜色, 跳动] ---------- */
  var HOME17 = [[1580, 490, 90, 0.16, 0.07, 2.6, 0, '#ffd98a', 0.04]];
  var DAP3 = [[420, 560, 260, 0.07, 0.07, 5.3, 0, '#fff0b0'], [980, 500, 300, 0.05, 0.05, 6.7, 1.7, '#fff0b0'], [1380, 760, 220, 0.05, 0.05, 4.9, 3.1, '#fff0b0'], [640, 220, 240, 0.05, 0.05, 7.4, 4.2, '#f4ffb0']];
  var DAP4 = [[420, 260, 260, 0.06, 0.06, 5.1, 0, '#fff0b0'], [900, 640, 320, 0.05, 0.05, 6.3, 2, '#fff0b0'], [260, 620, 200, 0.05, 0.05, 4.4, 3.3, '#fff0b0']];
  var DAP5 = [[240, 250, 240, 0.06, 0.06, 5.6, 0.5, '#fff0b0'], [1200, 560, 300, 0.04, 0.04, 6.9, 2.2, '#fff0b0']];
  var SUN10 = [[150, 330, 380, 0.07, 0.05, 6.1, 0, '#ffd590'], [1560, 330, 300, 0.04, 0.04, 7.7, 2, '#ffd590']];
  var LAMP11 = [[1440, 345, 70, 0.16, 0.06, 2.4, 0, '#ffd98a', 0.05]];
  var ROOM16 = [[160, 250, 420, 0.06, 0.05, 6.2, 0, '#fff0b0'], [760, 90, 150, 0.1, 0.04, 3.1, 1, '#ffd98a']];
  var ROOM20 = [[240, 250, 420, 0.06, 0.05, 6.6, 0, '#fff0b0'], [1090, 50, 160, 0.1, 0.04, 3.3, 1, '#ffd98a']];
  var ROOM21 = [[300, 330, 460, 0.06, 0.05, 6.4, 0, '#fff0b0'], [960, 215, 110, 0.12, 0.04, 3.0, 1, '#ffd98a'], [240, 800, 300, 0.05, 0.05, 5.2, 2, '#fff0b0']];
  var LAMP22 = [[680, 170, 110, 0.14, 0.06, 2.3, 0, '#ffd98a', 0.05], [262, 250, 70, 0.14, 0.06, 2.7, 1, '#ffd98a', 0.05], [700, 560, 150, 0.07, 0.03, 3.4, 2, '#ffd98a']];
  var DUSK23 = [[1000, 260, 420, 0.05, 0.04, 7.1, 0, '#ffb070'], [1100, 480, 300, 0.05, 0.05, 4.3, 1, '#ffb870']];
  var DUSK27 = [[1100, 180, 520, 0.05, 0.05, 4.7, 0, '#ffb870'], [900, 600, 380, 0.04, 0.04, 5.9, 2, '#ffc890']];

  /* ---------- 画面 25：从书页里的 N10 一路退出来 ---------- */
  var IL = [300, 176, 752, 423], FQ = IL[2] / W;                   // 插图矩形（就是整幅 N10），缩放比 0.4498
  var DA = { c: [IL[0] + 720 * FQ, IL[1] + 579 * FQ], s: 1.3 / FQ }, DB = { c: [IL[0] + IL[2] / 2, IL[1] + IL[3] / 2], s: 1 / FQ }, DC = { c: [836, 470.5], s: 1 };
  var DT0 = M.t25 + 2.3, DT1 = C(11, 2) + 0.5;                     // 起止：开口前先在经卷上停一会儿；「如何为我们理解占星学」时看见整张书桌
  function deskCam(t) {
    var u = ss(DT0, DT1, t), s = Math.exp(lerp(Math.log(DA.s), 0, u)), a = s >= DB.s ? DA : DB, b = s >= DB.s ? DB : DC;
    var w = (1 / s - 1 / a.s) / (1 / b.s - 1 / a.s), d = 4 * ss(M.t25 - 1, DT0, t);
    return [lerp(a.c[0], b.c[0], w) + d * (1 - u), lerp(a.c[1], b.c[1], w), s];
  }
  var HER = { natal: [['sun', 24], ['moon', 172], ['mercury', 52], ['venus', 338], ['mars', 250], ['jupiter', 118], ['saturn', 292]],
    aspects: [[1, 2, 'tri'], [2, 6, 'tri'], [6, 1, 'tri'], [0, 5, 'sq'], [0, 6, 'sq'], [3, 4, 'sq'], [2, 5, 'sx']] };

  var SHOTS = [
    { n: '01', img: 'a17', t0: 0, fade: 0, glow: HOME17, fx: ['stars', 'warm', 'boat'], stars: 'a17', cam: [full(0)] },                  // 01 接第四幕末帧（整幅，不动）：船灯渐亮
    { n: '02', img: 'n01', t0: M.t02, fade: 2.3, fx: ['river1', 'mist1', 'flame'], cam: [                                              // 02 陶灯和船灯在画面同一处交接，再沿石阶退开
      [M.t02 - 1.15, 890.6, 495.6, 1.25], [M.t02 + 1.0, 890.6, 495.6, 1.25], [M.t03 + 0.4, 836, 470.5, 1.0]] },
    { n: '03', img: 'n02', t0: M.t03, fade: 1.4, fx: ['river2', 'shadow2', 'mist2'], cam: [                                            // 03 顺河望向群山
      [M.t03 - 0.7, 900, 590, 1.2], [M.t04 + 0.5, 930, 400, 1.12]] },
    { n: '04', img: 'n03', t0: M.t04, fade: 1.4, glow: DAP3, fx: ['leaf3'], cam: [                                                     // 04 树冠 → 树下的人 → 人、树与天地同在
      [M.t04 - 0.7, 900, 330, 1.3], [M.t04 + 0.3, 880, 335, 1.3], [C(1, 5) - 0.2, 500, 600, 1.3], [C(1, 5) + 0.9, 500, 600, 1.3], [L(1).s1 - 0.6, 836, 470.5, 1.0], full(M.t05 + 1)] },
    { n: '05', img: 'n04', t0: M.t05, fade: 1.3, glow: DAP4, fx: ['branch'], cam: [                                                    // 05 顺长廊靠近人群
      [M.t05 - 0.65, 1180, 420, 1.18], [M.t06 + 0.5, 800, 500, 1.3]] },
    { n: '06', img: 'n05', t0: M.t06, fade: 1.0, glow: DAP5, cam: [                                                                    // 06 从弟子身后望向讲学者，停在两人的目光上
      [M.t06 - 0.5, 1040, 500, 1.12], [L(2).s1 + 0.2, 830, 362, 1.3], [M.t07a + 0.6, 826, 362, 1.32]] },
    { n: '07a', img: 'n04', t0: M.t07a, fade: 1.2, cam: [[M.t07a - 0.6, 1080, 330, 1.5], [M.t07b + 0.6, 1010, 335, 1.4]] },             // 07 先另取佛塔
    { n: '07b', img: 'n06', t0: M.t07b, fade: 1.2, fx: ['names'], cam: [                                                               // 　 「主要由公元」切入：山色 → 两人
      [M.t07b - 0.6, 900, 300, 1.32], [M.names - 1.6, 810, 420, 1.14], [M.t08 + 0.5, 810, 440, 1.12]] },
    { n: '08', img: 'n07', t0: M.t08, fade: 1.0, fx: ['sunbar'], cam: [[M.t08 - 0.5, 690, 525, 1.25], [M.t09 + 0.8, 930, 447, 1.25]] },   // 08 沿经叶横移（和字行同一个方向）
    { n: '09', img: 'n08', t0: M.t09, fade: 1.6, fx: ['sand'], cam: [[M.t09 - 0.8, 780, 500, 1.12], [M.t10 + 0.7, 900, 470, 1.06]] },     // 09 大漠（方案甲：独占后半句）
    { n: '10', img: 'n09', t0: M.t10, fade: 1.4, fx: ['smoke', 'birds'], cam: [                                                        // 10 雪山接城外的山，向下带出全城
      [M.t10 - 0.7, 869, 440, 1.3], [M.t10 + 0.5, 869, 440, 1.3], [M.t11 + 0.7, 836, 520, 1.1]] },
    { n: '11', img: 'n10', t0: M.t11, fade: 1.4, glow: SUN10, fx: ['dust'], cam: [                                                     // 11 译经院：落在前案的两种经书上
      [M.t11 - 0.7, 836, 400, 1.15], [M.t12 + 0.8, 720, 579, 1.3]] },
    { n: '12', img: 'n11', t0: M.t12, fade: 1.6, glow: LAMP11, fx: ['mist3', 'drips'], cam: [                                          // 12 空山 → 竹林 → 小屋 → 檐下的石缸
      [M.t12 - 0.8, 480, 380, 1.2], [M.t13 + 0.5, 800, 525, 1.32]] },
    { n: '13', img: 'n12', t0: M.t13, fade: 1.0, fx: ['vat'], cam: [                                                                   // 13 水缸：一滴水和自己的倒影相遇
      [M.t13 - 0.5, 836, 470.5, 1.0], [M.drop - 0.3, 800, 440, 1.12], [M.drop + 3.2, 810, 450, 1.1], [M.t14 + 0.6, 836, 470.5, 1.04]] },
    { n: '14', img: 'n13', t0: M.t14, fade: 1.2, fx: ['bamboo'], cam: [                                                                // 14 安静的侧脸，竹影轻移，停在微垂的眼睛上
      [M.t14 - 0.6, 836, 470.5, 1.0], [L(5).s0, 836, 470.5, 1.0], [M.t15 - 1.3, 753, 336, 1.4], [M.t15, 753, 336, 1.4]] },
    { n: '15', img: 'n14', t0: M.t15, fade: 0, fx: ['b14'], cam: [                                                                     // 15 硬切：微垂的眼睛 → 睁大的眼睛（在画面同一处），顺她的视线找到蝴蝶
      [M.t15, 686, 438, 1.4], [M.t15 + 1.1, 688, 438, 1.4], [M.t16 - 0.1, 1010, 462, 1.2]] },
    { n: '16', img: 'n15', t0: M.t16, fade: 0.8, fx: ['bfly'], cam: [[M.t16 - 0.4, 836, 470.5, 1.0], [M.t17 + 0.6, 836, 440, 1.1]] },    // 16 孩子眼中的花园
    { n: '17', img: 'n16', t0: M.t17, fade: 1.2, glow: ROOM16, fx: ['defocus'], cam: [                                                 // 17 笑脸 → 女孩 → 握住书的手
      [M.t17 - 0.6, 540, 400, 1.4], [L(7).s0 + 0.1, 560, 400, 1.4], [M.t18 + 0.2, 1300, 500, 1.4]] },
    { n: '18', img: 'n17', t0: M.t18, fade: 0.8, cam: [                                                                                // 18 书本后面的眼睛，再推近托着书的手
      [M.t18 - 0.4, 1010, 420, 1.14], [L(7).s1 + 0.3, 1040, 440, 1.2], [M.t19a - 0.05, 1042, 605, 1.4]] },
    { n: '19a', img: 'n18', t0: M.t19a, fade: 0, cam: [                                                                                // 19 硬切：握笔的手（同一处、同样大小）→ 拉开 → 再回到手上
      [M.t19a, 878, 625, 1.5], [M.t19a + 0.5, 878, 625, 1.5], [M.t19a + 2.3, 1000, 520, 1.1], [M.t19b - 0.05, 890, 610, 1.36]] },
    { n: '19b', img: 'n19', t0: M.t19b, fade: 0, glow: ROOM20, cam: [                                                                  // 　 硬切：捏着纸角的手 → 拉开，看见成年的她
      [M.t19b, 870, 604, 1.4], [M.t19b + 0.5, 870, 604, 1.4], [L(8).s1 + 1.2, 930, 440, 1.06], [M.t20 + 0.5, 940, 430, 1.08]] },
    { n: '20–21', img: 'n20', t0: M.t20, fade: 1.0, glow: ROOM20, fx: ['bloom'], cam: [                                                // 20「我」看手 → 顺桌面移向对面的脸；21 教室浮现，问完才淡去
      [M.t20 - 0.5, 900, 579, 1.3], [C(9, 1) + 1.3, 900, 579, 1.3], [M.bloom0 - 0.2, 850, 400, 1.14], [M.bloom1, 850, 396, 1.18], [M.t22 + 0.8, 850, 400, 1.14]] },
    { n: '22', img: 'n21', t0: M.t22, fade: 1.6, glow: ROOM21, cam: [[M.t22 - 0.8, 1010, 440, 1.28], [C(10, 0) + 1.4, 836, 470.5, 1.0], full(M.t23 + 1)] },   // 22 玻璃墙外：刚才占满画面的脸，都在一张桌边
    { n: '23', img: 'n22', t0: M.t23, fade: 1.2, glow: LAMP22, fx: ['warm', 'window'], stars: 'n22', cam: [                            // 23 沿橱窗横移
      [M.t23 - 0.6, 700, 470, 1.18], [M.t24a + 0.6, 990, 470, 1.18]] },
    { n: '24a', img: 'n27', t0: M.t24a, fade: 1.2, glow: DUSK27, cam: [[M.t24a - 0.6, 930, 540, 1.16], [M.t24b + 0.7, 850, 480, 1.05]] },   // 24 摊开的手
    { n: '24b', img: 'n23', t0: M.t24b, fade: 1.4, glow: DUSK23, fx: ['warm', 'bfly23'], stars: 'n23', cam: [                          // 　 长椅全景：蓝蝶飞来、落下、合翅
      [M.t24b - 0.7, 557, 330, 1.5], [M.t24b + 0.9, 562, 330, 1.5], [M.t24b + 2.3, 1010, 358, 1.5], [M.land - 0.5, 1115, 627, 1.5], [M.t25 + 0.8, 1115, 627, 1.5]] },
      // 原画里她放在椅面上的右手和手臂接不上（Lucia 2026-12-29 指出）：这一镜不出整幅，先看她望晚霞的上半身，再移到长椅另一端近看蓝蝶，那只手始终在画外
    { n: '25', img: 'n24', t0: M.t25, fade: 1.6, fx: ['desk'], camf: deskCam },                                                        // 25 经书 → 整幅 N10 → 书桌，星图，窗光
    { n: '26', img: 'n25', t0: M.t26, fade: 1.8, fx: ['stars', 'warm', 'kid', 'win'], stars: 'n25', cam: [full(0)] }                   // 26 开窗、穿窗，停在河景整幅（不收暗）
  ];

  /* ---------- 光 ---------- */
  function buildGlow(g, df, list) {
    return list.map(function (q) {
      var c = q[7] || '#ffdf9a', e = el('circle', { cx: q[0], cy: q[1], r: q[2], fill: grad(df, [[0, c, 1], [0.45, c, 0.42], [1, c, 0]]) }, g);
      e.style.mixBlendMode = 'screen'; e._q = q; return e;
    });
  }
  function drawGlow(list, t) {
    for (var j = 0; j < list.length; j++) {
      var e = list[j], q = e._q, fl = q[8] ? q[8] * (Math.sin(t * 7.3 + q[6]) + 0.6 * Math.sin(t * 11.9 + 1.3 + q[6])) : 0;
      show(e, q[3] + q[4] * (0.7 * Math.sin(2 * PI * t / q[5] + q[6]) + 0.3 * Math.sin(2 * PI * t / (q[5] * 0.37) + 2 * q[6])) + fl);
    }
  }

  /* ---------- 程序加的东西：每一种 build(og, df, shot) 返回 draw(t, cam) ---------- */
  var FX = {};
  function twinkle(pts, col, r, seed) {
    return function (g, df) {
      var f = grad(df, [[0, '#ffffff', 1], [0.3, col, 0.75], [1, col, 0]]), rn = SB.rng(seed), q = pts.map(function (p) {
        var e = el('circle', { cx: p[0], cy: p[1], r: r * (0.7 + 0.6 * rn()), fill: f }, g); e.style.mixBlendMode = 'screen';
        e._w = 1.3 + 2.6 * rn(); e._ph = 6.28 * rn(); return e;
      });
      return function (t) { for (var i = 0; i < q.length; i++) { var v = 0.5 + 0.5 * Math.sin(t * q[i]._w + q[i]._ph); show(q[i], 0.05 + 0.95 * v * v * v); } };
    };
  }
  FX.stars = function (g, df, s) { return twinkle(SP[s.stars].s, '#cfe0ff', 9, 11)(g, df); };
  FX.warm = function (g, df, s) { return twinkle(SP[s.stars].w, '#ffd98a', 11, 23)(g, df); };
  /* 水面的碎光：一小道一小道横着的亮线，各闪各的。pt(rn) 给出 [x, y, 半宽] */
  function glints(n, pt, col, seed, o) {
    return function (g, df) {
      var f = grad(df, [[0, '#ffffff', 1], [0.4, col, 0.7], [1, col, 0]]), rn = SB.rng(seed), q = [], i, p, e;
      for (i = 0; i < n; i++) {
        p = pt(rn); e = el('ellipse', { cx: f1(p[0]), cy: f1(p[1]), rx: f1(p[2]), ry: f1(Math.max(1.6, p[2] * 0.16)), fill: f }, g); e.style.mixBlendMode = 'screen';
        e._w = 1.1 + 2.4 * rn(); e._ph = 6.28 * rn(); q.push(e);
      }
      return function (t) { for (var i = 0; i < q.length; i++) { var v = 0.5 + 0.5 * Math.sin(t * q[i]._w + q[i]._ph); show(q[i], (o || 0.8) * v * v); } };
    };
  }
  /* 雾：几团软边的白，慢慢横移；k(t) 是总的浓淡 */
  function mist(list, speed, col, k) {
    return function (g, df) {
      var f = grad(df, [[0, col, 1], [0.5, col, 0.55], [1, col, 0]]), q = list.map(function (p) { var e = el('ellipse', { rx: p[2], ry: p[3], fill: f }, g); e._p = p; return e; });
      return function (t) {
        var kk = k(t);
        for (var i = 0; i < q.length; i++) { var p = q[i]._p; tf(q[i], 'translate(' + f1(p[0] + speed * (t - p[5]) * (p[6] || 1)) + ',' + f1(p[1] + 5 * Math.sin(t * 0.3 + i)) + ')'); show(q[i], p[4] * kk); }
      };
    };
  }
  /* 01 船灯：一团暖光从五六个像素的小灯上长出来 */
  FX.boat = function (g, df) {
    var e = el('circle', { cx: 1134, cy: 626, r: 100, fill: grad(df, [[0, '#fff6d0', 1], [0.16, '#ffd98a', 0.9], [0.5, '#ffb050', 0.32], [1, '#ff9a40', 0]]) }, g); e.style.mixBlendMode = 'screen';
    return function (t) {
      var u = ss(2.2, M.t02 + 0.4, t);
      tf(e, 'translate(1134,626) scale(' + f1(10 * (0.16 + 0.84 * u * (1 + 0.04 * Math.sin(t * 6.1)))) / 10 + ') translate(-1134,-626)'); show(e, 0.25 + 0.7 * u);
    };
  };
  /* 02 陶灯的火焰（灯芯尖 (1129,620)） */
  FX.flame = function (g, df) {
    var X0 = 1129, Y0 = 621;
    var gl = el('circle', { cx: X0, cy: Y0 - 14, r: 120, fill: grad(df, [[0, '#fff6d0', 0.95], [0.16, '#ffd98a', 0.8], [0.5, '#ffb050', 0.3], [1, '#ff9a40', 0]]) }, g); gl.style.mixBlendMode = 'screen';
    var fg = el('g', {}, g);
    el('path', { d: 'M0,2 C-11,-6 -9,-24 0,-44 C9,-24 11,-6 0,2Z', fill: grad(df, [[0, '#fffbe0', 1], [0.45, '#ffd060', 0.95], [1, '#ff8a30', 0.55]], { cx: '50%', cy: '72%', r: '62%' }) }, fg);
    el('path', { d: 'M0,0 C-5,-5 -4,-14 0,-24 C4,-14 5,-5 0,0Z', fill: '#fffdf0', 'fill-opacity': 0.9 }, fg);
    return function (t) {
      var a = Math.sin(t * 7.3) + 0.6 * Math.sin(t * 11.9 + 1.3), b = Math.sin(t * 5.1 + 2);
      tf(fg, 'translate(' + X0 + ',' + Y0 + ') skewX(' + f1(4 * b) + ') scale(' + f1(10 * (1 + 0.05 * a)) / 10 + ',' + f1(100 * (1 + 0.09 * a)) / 100 + ')');
      show(gl, 0.72 + 0.07 * a);
    };
  };
  FX.river1 = glints(46, function (r) { var y = 388 + 320 * r(); return [300 + (r() - 0.5) * 2 * (40 + (y - 388) * 0.75), y, 10 + 22 * r()]; }, '#ffe2a0', 31, 0.75);
  FX.mist1 = mist([[300, 352, 330, 46, 0.5, 0], [760, 338, 300, 40, 0.42, 0, 0.7], [1080, 318, 260, 36, 0.3, 0, 1.2], [-60, 372, 300, 40, 0.4, 0, 0.9]], 7, '#fff3e4', function (t) { return 1 - 0.5 * ss(M.t02, M.t03, t); });
  FX.river2 = glints(40, function (r) {
    if (r() < 0.3) return [1010 + 170 * r(), 322 + 44 * r(), 8 + 12 * r()];
    var y = 540 + 170 * r(); return [1120 + (y - 540) * 0.5 + (r() - 0.5) * 240, y, 12 + 26 * r()];
  }, '#ffe7b0', 32, 0.7);
  /* 03 一片云影掠过平原 */
  FX.shadow2 = function (g, df) {
    var cp = el('clipPath', { id: 'cp' + (uid++) }, df); el('rect', { x: 0, y: 235, width: W, height: 706 }, cp);
    var z = el('g', { 'clip-path': 'url(#' + cp.id + ')' }, g), f = grad(df, [[0, '#24304a', 0.5], [0.55, '#24304a', 0.3], [1, '#24304a', 0]]);
    z.style.mixBlendMode = 'multiply';
    var a = el('ellipse', { rx: 430, ry: 120, fill: f }, z), b = el('ellipse', { rx: 300, ry: 80, fill: f }, z);
    return function (t) { var x = (t - M.t03) * 105; tf(a, 'translate(' + f1(300 + x) + ',470)'); tf(b, 'translate(' + f1(-280 + x * 1.1) + ',620)'); };
  };
  FX.mist2 = mist([[500, 300, 520, 60, 0.42, 0], [1250, 285, 460, 50, 0.36, 0, 1.3], [900, 360, 420, 46, 0.26, 0, 0.6]], 9, '#fff6ea', function (t) { return 1 - ss(M.t03 - 0.5, M.t04, t); });
  /* 04 一片菩提叶落下来 */
  FX.leaf3 = function (g) {
    var lf = el('g', {}, g), P = [[760, 170], [900, 420], [520, 560], [640, 850]], a = L(1).s1 - 2.2, b = M.t05 + 0.6;
    el('path', { d: 'M0,-17 C13,-15 19,-3 11,7 C6,13 2,15 0,25 C-2,15 -6,13 -11,7 C-19,-3 -13,-15 0,-17Z', fill: '#b5c256', stroke: '#6f7d2e', 'stroke-width': 1.2 }, lf);
    el('path', { d: 'M0,-15 V20', stroke: '#6f7d2e', 'stroke-width': 1, fill: 'none' }, lf);
    return function (t) {
      var u = clamp((t - a) / (b - a)), p = bez(P, u);
      show(lf, Math.min(1, u * 12) * (1 - ss(0.92, 1, u)));
      tf(lf, 'translate(' + f1(p[0] + 16 * Math.sin(u * 15)) + ',' + f1(p[1]) + ') rotate(' + f1(40 * Math.sin(u * 11) + 120 * u) + ') scale(' + f1(10 * (0.9 + 0.5 * Math.cos(u * 13))) / 10 + ',1.25)');
    };
  };
  /* 05 一枝前景的树叶从画边掠过（比镜头走得快，所以像离我们很近） */
  FX.branch = function (g, df) {
    var z = el('g', { filter: blur(df, 3.2), opacity: 0.9 }, g), rn = SB.rng(53), i;
    el('path', { d: 'M-40,-30 C120,10 260,60 420,150', stroke: '#4a3a22', 'stroke-width': 9, fill: 'none', 'stroke-linecap': 'round' }, z);
    for (i = 0; i < 11; i++) {
      var u = 0.08 + 0.86 * i / 10, x = lerp(-10, 410, u), y = 4 + 130 * u * u + 20 * u, s = 2.2 + 1.2 * rn();
      el('path', { d: 'M0,-17 C13,-15 19,-3 11,7 C6,13 2,15 0,25 C-2,15 -6,13 -11,7 C-19,-3 -13,-15 0,-17Z', fill: i % 3 ? '#5f7a2c' : '#7f9438',
        transform: 'translate(' + f1(x) + ',' + f1(y + (i % 2 ? 46 : -6)) + ') rotate(' + f1(-30 + 70 * rn() + (i % 2 ? 150 : 0)) + ') scale(' + f1(s) + ')' }, z);
    }
    return function (t, c) {
      var u = clamp((t - (M.t05 - 0.6)) / (M.t06 + 0.6 - (M.t05 - 0.6)));
      tf(z, 'translate(' + f1(c[0] - W / 2 / c[2] - 60 - 420 * u) + ',' + f1(c[1] - H / 2 / c[2] - 6 + 3 * Math.sin(t * 1.3)) + ') rotate(' + f1(1.5 * Math.sin(t * 0.9)) + ') scale(' + f1(10 / c[2]) / 10 + ')');
    };
  };
  /* 07 名字：左无著、右世亲 */
  FX.names = function (g) {
    function tag(x, y, s) {
      var e = el('g', { transform: 'translate(' + x + ',' + y + ')' }, g);
      el('rect', { x: -58, y: -36, width: 116, height: 56, rx: 6, fill: '#f6ecd2', 'fill-opacity': 0.9, stroke: '#8a6a3a', 'stroke-width': 1.4 }, e);
      el('text', { x: 0, y: 4, 'text-anchor': 'middle', 'font-size': 38, fill: '#3a2a1a', text: s }, e); return e;
    }
    var a = tag(360, 235, '无著'), b = tag(1310, 250, '世亲');
    return function (t) { var v = 1 - ss(M.t08 - 0.5, M.t08 + 0.1, t); show(a, v * ss(M.names - 1.5, M.names - 0.9, t)); show(b, v * ss(M.names - 0.9, M.names - 0.3, t)); };
  };
  /* 08 贝叶经上的日光：顺着字行的方向慢慢移过去，照出叶脉 */
  FX.sunbar = function (g, df) {
    var id = 'lg' + (uid++), lg = el('linearGradient', { id: id, x1: 0, x2: 1, y1: 0, y2: 0 }, df);
    [[0, 0], [0.35, 0.3], [0.5, 0.42], [0.65, 0.3], [1, 0]].forEach(function (q) { el('stop', { offset: q[0], 'stop-color': '#fff0c0', 'stop-opacity': q[1] }, lg); });
    var e = el('rect', { x: -260, y: -1300, width: 520, height: 2600, fill: 'url(#' + id + ')' }, g); e.style.mixBlendMode = 'soft-light';
    var e2 = el('rect', { x: -260, y: -1300, width: 520, height: 2600, fill: 'url(#' + id + ')', opacity: 0.35 }, g); e2.style.mixBlendMode = 'screen';
    return function (t) { var s = 'translate(' + f1(420 + (t - M.t08) * 150) + ',470) rotate(24)'; tf(e, s); tf(e2, s); };
  };
  /* 09 风沙：流沙顺着沙纹吹，脚印从离他最远的开始被盖住 */
  FX.sand = function (g, df) {
    var b = LY.foot, a0 = M.t09 + 1.3, a1 = M.t10 - 0.9, NH = 14, i, e, feet = [], puffs = [];
    var pf = grad(df, [[0, '#f1dca6', 0.95], [0.5, '#ecd398', 0.6], [1, '#ecd398', 0]]);
    for (i = 0; i < FEET.length; i++) {
      var q = FEET[i];
      e = pic(g, 'foot', b, 'png');
      e.style.clipPath = 'inset(' + (q[1] - b[1]) + 'px ' + (b[0] + b[2] - q[0] - q[2]) + 'px ' + (b[1] + b[3] - q[1] - q[3]) + 'px ' + (q[0] - b[0]) + 'px)';
      e._t = i < NH ? lerp(a0, a1, i / (NH - 1)) : 1e9; feet.push(e);
      e = el('ellipse', { cx: q[0] + q[2] / 2, cy: q[1] + q[3] / 2, rx: q[2] * 1.1, ry: q[3] * 0.9, fill: pf }, g); puffs.push(e);
    }
    var veil = el('g', {}, g), vf = grad(df, [[0, '#f0dba8', 0.75], [0.5, '#ecd398', 0.42], [1, '#ecd398', 0]]), vs = [], rn = SB.rng(61);
    for (i = 0; i < 11; i++) { e = el('ellipse', { rx: 260 + 180 * rn(), ry: 26 + 26 * rn(), fill: vf }, veil); e._x = -400 + 2200 * rn(); e._y = 520 + 330 * rn(); e._v = 260 + 200 * rn(); vs.push(e); }
    var st = el('g', { transform: 'rotate(-18)' }, g), ls = [];
    for (i = 0; i < 80; i++) {
      e = el('line', { x1: 0, y1: 0, x2: 50 + 90 * rn(), y2: 0, stroke: '#fff6d8', 'stroke-width': 1.8 + 2.2 * rn(), 'stroke-linecap': 'round' }, st);
      e._x = 2400 * rn(); e._y = 560 + 620 * rn(); e._v = 420 + 380 * rn(); e._o = 0.45 + 0.5 * rn(); ls.push(e);
    }
    return function (t) {
      var w = ss(M.t09 + 0.3, M.t09 + 1.8, t) * (1 - 0.5 * ss(M.t10 - 0.6, M.t10 + 0.6, t)), i, x, u;
      for (i = 0; i < feet.length; i++) {
        u = (t - feet[i]._t) / 1.0;
        show(feet[i], 1 - ss(0, 1, u)); show(puffs[i], u > -0.4 && u < 1.6 ? 0.9 * Math.sin(PI * clamp((u + 0.4) / 2)) * (i < NH ? 1 : 0) : 0);
      }
      for (i = 0; i < vs.length; i++) { x = ((vs[i]._x + vs[i]._v * t) % 2600) - 500; tf(vs[i], 'translate(' + f1(x) + ',' + f1(vs[i]._y - (x - 800) * 0.3 + 8 * Math.sin(t + i)) + ')'); show(vs[i], 0.85 * w); }
      for (i = 0; i < ls.length; i++) { x = ((ls[i]._x + ls[i]._v * t) % 2400) - 600; tf(ls[i], 'translate(' + f1(x) + ',' + f1(ls[i]._y) + ')'); show(ls[i], ls[i]._o * w * (0.6 + 0.4 * Math.sin(t * 3 + i))); }
    };
  };
  /* 10 长安：炊烟、飞鸟 */
  FX.smoke = function (g, df) {
    var f = grad(df, [[0, '#ffffff', 0.7], [0.5, '#f4efe6', 0.4], [1, '#f4efe6', 0]]), src = [[470, 640], [1010, 590], [1290, 690], [690, 770], [300, 740], [1450, 560]], q = [], i, j, e;
    for (i = 0; i < src.length; i++) for (j = 0; j < 5; j++) { e = el('ellipse', { rx: 10, ry: 8, fill: f }, g); e._s = src[i]; e._ph = j / 5 + i * 0.13; q.push(e); }
    return function (t) {
      for (var i = 0; i < q.length; i++) {
        var e = q[i], u = (t * 0.16 + e._ph) % 1;
        tf(e, 'translate(' + f1(e._s[0] + 60 * u * u + 7 * Math.sin(u * 9 + i)) + ',' + f1(e._s[1] - 95 * u) + ') scale(' + f1(10 * (0.7 + 3.4 * u)) / 10 + ')'); show(e, 0.75 * Math.min(1, u * 6) * (1 - u));
      }
    };
  };
  FX.birds = function (g) {
    var q = [], rn = SB.rng(19), i, e;
    for (i = 0; i < 9; i++) { e = el('path', { fill: 'none', stroke: '#2f3a52', 'stroke-width': 1.8, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, g); e._dx = -70 * i * (0.6 + 0.5 * rn()) / 2; e._dy = (i % 2 ? 1 : -1) * 13 * Math.ceil(i / 2) + 8 * rn(); e._ph = 6 * rn(); q.push(e); }
    return function (t) {
      var u = (t - (M.t10 - 0.5)), x0 = 300 + u * 95, y0 = 300 - u * 9;
      for (var i = 0; i < q.length; i++) {
        var e = q[i], w = 5 * Math.sin(t * 9 + e._ph), x = x0 + e._dx, y = y0 + e._dy;
        e.setAttribute('d', 'M' + f1(x - 9) + ',' + f1(y - w) + ' L' + f1(x) + ',' + f1(y) + ' L' + f1(x + 9) + ',' + f1(y - w));
      }
    };
  };
  /* 11 光柱里的浮尘 */
  FX.dust = function (g, df) {
    var f = grad(df, [[0, '#fff6d8', 1], [1, '#ffe9b0', 0]]), rn = SB.rng(41), q = [], i, e;
    for (i = 0; i < 44; i++) {
      e = el('circle', { r: 2.4 + 2.6 * rn(), fill: f }, g); e.style.mixBlendMode = 'screen';
      e._x = 20 + 560 * rn(); e._y = 150 + 520 * rn(); e._w = 0.2 + 0.3 * rn(); e._ph = 6.28 * rn(); e._d = 22 + 30 * rn(); q.push(e);
    }
    return function (t) {
      for (var i = 0; i < q.length; i++) {
        var e = q[i], u = t - M.t11;
        e.setAttribute('cx', f1(e._x + e._d * Math.sin(t * e._w + e._ph) + 5 * u)); e.setAttribute('cy', f1(e._y + 0.6 * e._d * Math.cos(t * e._w * 0.7 + e._ph) + 4 * u));
        show(e, 0.75 * (0.5 + 0.5 * Math.sin(t * e._w * 2.3 + e._ph * 2)));
      }
    };
  };
  /* 12 山间的云雾；檐角的水一滴滴落进石缸 */
  FX.mist3 = mist([[80, 330, 300, 46, 0.5, M.t12], [420, 250, 260, 40, 0.42, M.t12, 1.3], [250, 470, 320, 50, 0.4, M.t12, 0.7], [560, 400, 220, 36, 0.3, M.t12, 1.1]], 16, '#ffffff', function () { return 1; });
  FX.drips = function (g, df) {
    var f = grad(df, [[0, '#ffffff', 0.95], [0.6, '#dff0ff', 0.6], [1, '#dff0ff', 0]]), d = el('ellipse', { rx: 3.2, ry: 6, fill: f }, g), r = el('ellipse', { cx: 757, cy: 547, rx: 10, ry: 3, fill: 'none', stroke: '#ffffff', 'stroke-width': 1.4 }, g);
    return function (t) {
      var u = ((t - M.t12) / 1.35) % 1, v = clamp(u / 0.42);
      d.setAttribute('cx', 757); d.setAttribute('cy', f1(352 + 192 * v * v)); show(d, u < 0.42 ? 0.9 : 0);
      var k = clamp((u - 0.42) / 0.5); r.setAttribute('rx', f1(6 + 34 * k)); r.setAttribute('ry', f1(2 + 8 * k)); show(r, u > 0.42 ? 0.7 * (1 - k) : 0);
    };
  };
  /* 13 水缸：水滴和倒影相遇，涟漪散开，水里的倒影一行一行跟着晃，慢慢平复 */
  FX.vat = function (g, df) {
    var CX = 828, CY = 472, RX = 694, RY = 338, DX = 674, DY = 404, TOP = 58, RH = 6, T0 = M.drop, rows = [], y, e, i;
    var cp = el('clipPath', { id: 'cp' + (uid++) }, df); el('ellipse', { cx: CX, cy: CY, rx: RX, ry: RY }, cp);
    var z = el('g', { 'clip-path': 'url(#' + cp.id + ')' }, g);
    for (y = Math.floor((CY - RY) / RH) * RH; y < CY + RY; y += RH) {
      e = pic(z, 'n12'); e.style.clipPath = 'inset(' + y + 'px 0 ' + Math.max(0, H - y - RH - 1) + 'px 0)'; e._d = Math.abs(y + RH / 2 - DY) * 2.05; rows.push(e);
    }
    var rings = [];
    for (i = 0; i < 4; i++) rings.push([el('ellipse', { cx: DX, cy: DY, fill: 'none', stroke: '#ffffff', 'stroke-width': 4 }, z), el('ellipse', { cx: DX, cy: DY + 4, fill: 'none', stroke: '#1d2a3a', 'stroke-width': 3 }, z)]);
    var df2 = grad(df, [[0, '#ffffff', 0.95], [0.55, '#d8ecff', 0.7], [1, '#bcd8f0', 0.15]], { cx: '40%', cy: '35%', r: '70%' });
    var rf = el('path', { d: 'M0,-13 C6,-4 8,2 8,6 A8,8 0 1 1 -8,6 C-8,2 -6,-4 0,-13Z', fill: df2, opacity: 0.5 }, z);          // 倒影（在水里，所以也被缸沿裁住）
    var dr = el('path', { d: 'M0,-13 C6,-4 8,2 8,6 A8,8 0 1 1 -8,6 C-8,2 -6,-4 0,-13Z', fill: df2, stroke: '#6f8aa6', 'stroke-width': 0.8, 'stroke-opacity': 0.6 }, g);
    var fl = el('ellipse', { cx: DX, cy: DY, rx: 26, ry: 10, fill: grad(df, [[0, '#ffffff', 0.95], [1, '#ffffff', 0]]) }, z);
    var sp = [el('circle', { r: 3.4, fill: '#f4fbff' }, g), el('circle', { r: 2.6, fill: '#f4fbff' }, g), el('circle', { r: 2.2, fill: '#f4fbff' }, g)];
    return function (t) {
      var tau = t - T0, FALL = 0.46, i, u, yy;
      /* 水珠：先在瓦当下挂着长大，再落下 */
      if (tau < -FALL) { u = ss(M.t13 + 0.2, T0 - FALL - 0.2, t); tf(dr, 'translate(' + DX + ',' + f1(TOP + 4 * u) + ') scale(' + f1(10 * (0.5 + 1.0 * u)) / 10 + ')'); show(dr, u > 0 ? 1 : 0); show(rf, 0); }
      else if (tau < 0) {
        u = (tau + FALL) / FALL; yy = TOP + 4 + (DY - TOP - 4) * u * u;
        tf(dr, 'translate(' + DX + ',' + f1(yy) + ') scale(1.4,' + f1(10 * (1.5 + 0.7 * u)) / 10 + ')'); show(dr, 1);
        tf(rf, 'translate(' + DX + ',' + f1(DY + (DY - yy) * 0.62) + ') scale(1.4,' + f1(-10 * (1.5 + 0.7 * u)) / 10 + ')'); show(rf, 0.6 * ss(0, 0.5, u));
      } else { show(dr, 0); show(rf, 0); }
      show(fl, tau > 0 && tau < 0.5 ? 0.9 * (1 - tau / 0.5) : 0);
      for (i = 0; i < sp.length; i++) {
        u = tau / (0.5 + 0.08 * i);
        if (u > 0 && u < 1) { sp[i].setAttribute('cx', f1(DX + (i - 1) * 26 * u)); sp[i].setAttribute('cy', f1(DY - (46 - 8 * i) * 4 * u * (1 - u))); show(sp[i], 0.9 * (1 - u)); } else show(sp[i], 0);
      }
      /* 涟漪：每 0.55 秒一圈，越走越淡 */
      for (i = 0; i < rings.length; i++) {
        u = tau - 0.05 - i * 0.55; var r = 20 + 210 * u, o = u > 0 ? 0.9 * Math.exp(-u / 1.7) * Math.min(1, u * 5) / (1 + i * 0.5) : 0;
        if (o > 0.004) { rings[i][0].setAttribute('rx', f1(r)); rings[i][0].setAttribute('ry', f1(r * 0.49)); rings[i][1].setAttribute('rx', f1(r)); rings[i][1].setAttribute('ry', f1(r * 0.49)); }
        show(rings[i][0], o); show(rings[i][1], o * 0.5);
      }
      /* 倒影：波走到哪一行，哪一行才开始晃；整体慢慢平下来（碰到缸沿回来的波也算在里面） */
      var front = 235 * tau, A = tau > 0 ? 11 * Math.exp(-tau / 2.6) * (1 - ss(5.0, 7.6, tau)) : 0;
      for (i = 0; i < rows.length; i++) {
        var d = rows[i]._d, k = tau > 0 ? ss(d - 60, d + 40, front) : 0;
        tf(rows[i], 'translate(' + (k > 0 && A > 0.03 ? f1(A * k * (Math.sin((d - front) * 0.034) + 0.45 * Math.sin((d + front * 0.7) * 0.021 + 1.3)) / (1 + d / 900)) : 0) + ',0)');
      }
    };
  };
  /* 14 竹影落在面颊和衣襟上（原画上没有画竹影） */
  FX.bamboo = function (g, df) {
    var cp = el('clipPath', { id: 'cp' + (uid++) }, df); el('rect', { x: 606, y: 0, width: 1066, height: H }, cp);
    var mk = el('mask', { id: 'mk' + (uid++), maskUnits: 'userSpaceOnUse', x: 0, y: 0, width: W, height: H }, df);
    el('ellipse', { cx: 860, cy: 520, rx: 420, ry: 640, fill: grad(df, [[0, '#ffffff', 1], [0.6, '#ffffff', 0.9], [1, '#ffffff', 0]]) }, mk);
    var o = el('g', { 'clip-path': 'url(#' + cp.id + ')', mask: 'url(#' + mk.id + ')' }, g); o.style.mixBlendMode = 'multiply';
    var z = el('g', { filter: blur(df, 2.6), opacity: 0.22 }, o), rn = SB.rng(88), i, j;
    for (i = 0; i < 6; i++) {
      var x0 = 600 + 85 * i + 30 * rn(), y0 = -40 + 150 * rn(), ang = 62 + 14 * rn(), len = 620 + 300 * rn(), ca = Math.cos(ang * PI / 180), sa = Math.sin(ang * PI / 180);
      el('line', { x1: x0, y1: y0, x2: f1(x0 + len * ca), y2: f1(y0 + len * sa), stroke: '#27382a', 'stroke-width': 4 }, z);
      for (j = 0; j < 7; j++) {
        var u = 0.12 + 0.82 * rn(), s = 0.8 + 0.8 * rn();
        el('path', { d: 'M0,0 C22,-9 62,-8 96,0 C62,8 22,9 0,0Z', fill: '#27382a',
          transform: 'translate(' + f1(x0 + len * u * ca) + ',' + f1(y0 + len * u * sa) + ') rotate(' + f1(ang + (j % 2 ? 42 : -38) + 22 * (rn() - 0.5)) + ') scale(' + f1(s) + ')' }, z);
      }
    }
    return function (t) {
      tf(z, 'translate(' + f1(9 * Math.sin(t * 0.8) + 4 * Math.sin(t * 1.9)) + ',' + f1(5 * Math.sin(t * 0.6 + 1)) + ') rotate(' + f1(1.1 * Math.sin(t * 0.7 + 0.5)) + ' 600 0)');
    };
  };
  /* 15 花上的蓝蝶：翅膀轻轻开合 */
  FX.b14 = function (g) {
    var e = lay(g, 'b14');
    return function (t) {
      var k = 1 - 0.3 * Math.pow(0.5 + 0.5 * Math.sin(t * 4.4), 2);
      tf(e, 'translate(1216,470) scale(' + f1(100 * k) / 100 + ',' + f1(100 * (1 + 0.04 * (1 - k))) / 100 + ') translate(-1216,-470)');
    };
  };
  /* 蓝蝶的三层：左翅、右翅各绕翅根开合，k = 1 全开，0 合拢 */
  function butterfly(g) {
    var o = el('g', {}, g), a = el('g', {}, o), b = el('g', {}, o);
    lay(a, 'wl'); lay(b, 'wr'); lay(o, 'wb');
    o._set = function (k) {
      k = Math.max(0.06, k);
      tf(a, 'translate(815,0) scale(' + f1(1000 * k) / 1000 + ',1) translate(-815,0)'); tf(b, 'translate(855,0) scale(' + f1(1000 * k) / 1000 + ',1) translate(-855,0)');
    };
    o._at = function (x, y, s, rot) { tf(o, 'translate(' + f1(x) + ',' + f1(y) + ') rotate(' + f1(rot || 0) + ') scale(' + Math.round(s * 1000) / 1000 + ') translate(-835,-431)'); };
    return o;
  }
  FX.bfly = function (g, df) {
    var b = butterfly(g), f = grad(df, [[0, '#ffffff', 1], [0.3, '#bfe0ff', 0.8], [1, '#8fc8ff', 0]]), rn = SB.rng(27), q = [], i, e;
    for (i = 0; i < 16; i++) {
      var side = i % 2 ? 1 : -1, a = 6.28 * rn(), r = Math.sqrt(rn());
      e = el('circle', { cx: f1(835 + side * (215 + 120 * r * Math.cos(a))), cy: f1(400 + 150 * r * Math.sin(a)), r: 7 + 7 * rn(), fill: f }, g); e.style.mixBlendMode = 'screen'; e._w = 1.5 + 3 * rn(); e._ph = 6.28 * rn(); e._x = side; q.push(e);
    }
    return function (t) {
      var u = (t - M.flap) / 1.5, k = 0.965 + 0.035 * Math.sin(t * 1.7);
      if (u > 0 && u < 1) k *= 1 - 0.86 * Math.pow(Math.sin(PI * u), 1.4);
      b._set(k);
      for (var i = 0; i < q.length; i++) {
        var e = q[i], v = 0.5 + 0.5 * Math.sin(t * e._w + e._ph), x0 = e._x < 0 ? 815 : 855;
        tf(e, 'translate(' + x0 + ',0) scale(' + f1(1000 * k) / 1000 + ',1) translate(' + (-x0) + ',0)'); show(e, 0.9 * v * v * v);
      }
    };
  };
  /* 17 周围稍稍失焦：模糊版盖上去，女孩身上留一个清楚的洞 */
  FX.defocus = function (g, df) {
    var mk = el('mask', { id: 'mk' + (uid++), maskUnits: 'userSpaceOnUse', x: 0, y: 0, width: W, height: H }, df);
    el('rect', { width: W, height: H, fill: '#fff' }, mk);
    el('ellipse', { cx: 1370, cy: 480, rx: 400, ry: 560, fill: grad(df, [[0, '#000', 1], [0.6, '#000', 1], [1, '#000', 0]]) }, mk);
    var e = pic(g, 'n16b'); e.setAttribute('mask', 'url(#' + mk.id + ')');
    return function (t) { show(e, 0.62 * ss(L(7).s0 + 0.5, M.t18 - 0.5, t)); };
  };
  /* 21 童年的教室：照两个孩子（也就是两位同事）的轮廓整块换过去，只柔化外缘；手和纸（y ≥ 492）两张图本来就一样 */
  FX.bloom = function (g, df) {
    var mk = el('mask', { id: 'mk' + (uid++), maskUnits: 'userSpaceOnUse', x: 0, y: 0, width: W, height: H }, df);
    var p = el('path', { d: 'M440,478 C420,380 430,250 520,170 C590,105 700,95 790,120 C860,70 1010,60 1110,120 C1210,180 1270,300 1275,400 C1278,440 1270,470 1262,478 Z', fill: '#fff', filter: blur(df, 16) }, mk);
    var e = pic(g, 'n26'); e.setAttribute('mask', 'url(#' + mk.id + ')');
    return function (t) {
      var u = ss(M.bloom0, M.bloom0 + 2.6, t), out = 1 - ss(M.bloom1 - 1.0, M.bloom1 + 1.0, t), k = 0.12 + 0.88 * u;
      show(e, Math.min(1, u * 2.2) * out);
      if (u > 0 && out > 0) tf(p, 'translate(850,478) scale(' + f1(1000 * k) / 1000 + ') translate(-850,-478)');
    };
  };
  /* 23 橱窗：她的倒影（单独一层，镜头右移时稍稍落后）、从倒影里穿过的行人影子 */
  FX.window = function (g, df) {
    var cp = el('clipPath', { id: 'cp' + (uid++) }, df); el('rect', { x: 806, y: 26, width: 748, height: 806 }, cp);
    var z = el('g', { 'clip-path': 'url(#' + cp.id + ')' }, g), r = lay(z, 'refl', 'webp'), ps = [], i;
    var sh = el('g', { filter: blur(df, 7), opacity: 0.3 }, z);
    [[-1, 0.0, 250, 1.0], [1, 1.6, 300, 0.86], [-1, 3.0, 220, 1.1]].forEach(function (q) {
      var e = el('g', {}, sh); el('ellipse', { cx: 0, cy: -330, rx: 34, ry: 40, fill: '#0b1226' }, e); el('path', { d: 'M-62,-270 C-66,-300 66,-300 62,-270 L74,60 L-74,60Z', fill: '#0b1226' }, e); e._q = q; ps.push(e);
    });
    return function (t, c) {
      tf(r, 'translate(' + f1(-0.2 * (c[0] - 845)) + ',0)'); show(r, 0.35 + 0.65 * ss(M.t23 - 0.2, M.t23 + 1.4, t));
      for (var i = 0; i < ps.length; i++) {
        var q = ps[i]._q, u = t - M.t23 - q[1], x = q[0] < 0 ? 1650 - q[2] * u : 700 + q[2] * u;
        tf(ps[i], 'translate(' + f1(x) + ',' + f1(790 + 6 * Math.abs(Math.sin(u * 5.6))) + ') scale(' + q[3] + ')');
      }
    };
  };
  /* 24 蓝蝶飞来，落在长椅另一端，合起翅膀 */
  FX.bfly23 = function (g) {
    var b = butterfly(g), P = [[1740, 230], [1380, 250], [1420, 610], [1256, 690]], a = M.t24b + 2.6;
    return function (t) {
      var u = clamp((t - a) / (M.land - a)), e = ss(0, 1, u), p = bez(P, e), w = 1 - e, after = t - M.land, k;
      if (after < 0) k = 0.12 + 0.88 * Math.abs(Math.sin(t * 15));
      else k = after < 2.6 ? 0.1 + 0.9 * Math.pow(0.5 + 0.5 * Math.cos(after * 3.6), 1.5) * (1 - ss(1.6, 2.6, after)) : 0.1;
      b._set(k); b._at(p[0] + 30 * w * Math.sin(t * 5.3), p[1] + 22 * w * Math.sin(t * 7.1 + 1), lerp(0.085, 0.13, e), -18 * w + 8 * w * Math.sin(t * 4));
      show(b, t > a ? 1 : 0);
    };
  };
  /* 25 书桌：高清 N10 贴在插图上、纸上的星图、亮起来的窗光 */
  FX.desk = function (g, df) {
    var hd = pic(g, 'n10', IL);
    var pg = el('g', { transform: 'translate(1406,470) scale(' + (184 / 380) + ')' }, g); pg.style.mixBlendMode = 'multiply';
    var ch = SB.chartWheel(pg, HER);
    var lt = el('path', { d: 'M700,60 L1672,60 L1672,820 L1150,820 Z', fill: grad(df, [[0, '#fff2c8', 0.75], [0.6, '#ffe6a8', 0.35], [1, '#ffe6a8', 0]], { gradientUnits: 'userSpaceOnUse', cx: 1380, cy: 430, r: 560 }) }, g);
    lt.style.mixBlendMode = 'screen';
    var dk = el('rect', { width: W, height: H, fill: '#6f6aa6' }, g); dk.style.mixBlendMode = 'multiply';
    return function (t, c) {
      show(hd, c[2] > 1.02 ? 1 : 0.999);
      var u = ss(M.chart, M.chart + 3.2, t); show(pg, 0.86 * Math.min(1, u * 4)); if (u > 0) SB.reveal(ch.g, 0.02 + 0.98 * u);
      show(lt, 0.5 * ss(M.light - 0.1, M.light + 0.9, t));
      show(dk, 0.3 * ss(M.t26 - 1.3, M.t26 + 0.7, t));
    };
  };
  /* 26 河畔：追蝶的孩子前面那只蓝蝶（原画里孩子手里是风车） */
  FX.kid = function (g) {
    var b = butterfly(g);
    return function (t) {
      var u = t - M.fly1, o = ss(0, 1.2, u) * (1 - ss(TL.dur - 3.2, TL.dur - 1.8, t));
      b._set(0.15 + 0.85 * Math.abs(Math.sin(t * 13)));
      b._at(1480 + 46 * Math.sin(t * 0.9) + 14 * Math.sin(t * 2.3), 500 + 26 * Math.sin(t * 1.3 + 1) + 9 * Math.sin(t * 3.1), 0.034, 12 * Math.sin(t * 1.1));
      show(b, o);
    };
  };
  /* 26 窗：两扇窗绕铰链（x = 274 / 1396）向外打开；窗帘下摆摆动；穿窗时窗框这一组绕窗洞中心 (835,461) 放大退出，河景不动 */
  FX.win = function (g) {
    var o = el('g', {}, g), sl = lay(o, 'sl', 'webp'), sr = lay(o, 'sr', 'webp');
    lay(o, 'frame', 'webp'); var cu = lay(o, 'curtain', 'webp');
    return function (t) {
      var op = ss(M.t26 - 0.6, M.fly0 + 0.9, t), k = lerp(0.955, 0.1, op), sk = 7 * op * (1 - 0.4 * op);
      tf(sl, 'translate(274,461) skewY(' + f1(sk) + ') scale(' + f1(1000 * k) / 1000 + ',' + f1(1000 * (1 - 0.05 * op)) / 1000 + ') translate(-274,-461)');
      tf(sr, 'translate(1396,461) skewY(' + f1(-sk) + ') scale(' + f1(1000 * k) / 1000 + ',' + f1(1000 * (1 - 0.05 * op)) / 1000 + ') translate(-1396,-461)');
      tf(cu, 'translate(0,24) skewX(' + f1((0.25 + 0.75 * op) * (0.9 * Math.sin(t * 1.1) + 0.5 * Math.sin(t * 2.3 + 1))) + ') translate(0,-24)');
      var u = ss(M.fly0, M.fly1, t), s = Math.exp(Math.log(1.72) * u);
      tf(o, 'translate(835,461) scale(' + Math.round(s * 10000) / 10000 + ') translate(-835,-461)');
      show(o, 1 - ss(1.5, 1.7, s));
    };
  };

  function camAt(ks, t) {
    var a, b, u, i;
    if (t <= ks[0][0]) a = b = ks[0], u = 0;
    else if (t >= ks[ks.length - 1][0]) a = b = ks[ks.length - 1], u = 0;
    else { i = 1; while (t > ks[i][0]) i++; a = ks[i - 1]; b = ks[i]; u = ss(a[0], b[0], t); }
    var s = Math.exp(Math.log(a[3]) + (Math.log(b[3]) - Math.log(a[3])) * u);
    return [clamp(a[1] + (b[1] - a[1]) * u, W / 2 / s, W - W / 2 / s), clamp(a[2] + (b[2] - a[2]) * u, H / 2 / s, H - H / 2 / s), s];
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
      if (s.glow) s.gl = buildGlow(og, df, s.glow);
      if (!seen[s.img]) { seen[s.img] = 1; (new Image()).src = 'img/' + s.img + '.jpg' + V; }
    });
  };

  SB.render = function (t) {
    var i, j, s, c, v;
    G.t = t;
    for (i = 0; i < SHOTS.length; i++) {
      s = SHOTS[i];
      v = t >= s.end ? 0 : (s.fade ? ss(s.t0 - s.fade / 2, s.t0 + s.fade / 2, t) : (t >= s.t0 ? 1 : 0));
      show(s.g, v); if (v <= 0.004) continue;
      c = s.camf ? s.camf(t) : camAt(s.cam, t);
      tf(s.cg, 'translate(' + f1(960 - c[0] * c[2] * K) + ',' + f1(540 - c[1] * c[2] * K) + ') scale(' + Math.round(c[2] * K * 10000) / 10000 + ')');
      for (j = 0; j < s.dr.length; j++) s.dr[j](t, c);
      if (s.gl) drawGlow(s.gl, t);
    }
    /* 这一幕开头不亮起、结尾不收暗：前面接第四幕入夜的河谷，后面第六幕从同一张河景接 */
  };
})();
