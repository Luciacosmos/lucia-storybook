/* 第二集第六幕 · 我们生活在怎样的经验世界之中？　有配音、有环境声
   新原画九张加配套图原样使用（生成素材时做的几处修补见 build/art.py），其余沿用前几幕和第一集的原画。
   镜头只做推拉、平移和叠化，单张原画放大不超过 1.5 倍；四组长拉远用「套画」：近的一张整幅嵌在远的一张里，播放时用高清近画盖住。
   换画的时刻在 build/build.py 的 marks() 里（js/timeline.js 的 marks），画面和环境声用同一份。
   程序加上去的（Lucia 2026-12-29 定的九组）：
   ① 街市的雨（21–24）：雨丝、石板上的涟漪和水花、天色压暗、水洼里的红伞倒影随涟漪晃；援手分三处依次换入；
   ② 苹果（32–37、43）：风、枝的回弹、悬停时轻轻浮动、续落后在草地上弹两下、两片叶子在续落后脱枝飘下；
   ③ 掌心一滴雨（15）：叶尖的水珠落下、溅开、掌心留一点水光；
   ④ 玻璃箱（26–27）：反光掠过玻璃、窗灯和提灯明暗、秋千轻晃；
   ⑤ 片尾天地（45）：余晖收去、星星一颗颗亮起、灯火渐亮、淡金的星图线、收暗、字卡；
   ⑥ 河岸（03–04）：水面的灯影、鱼摆尾、花瓣漂、船尾的水纹、飞鸟；
   ⑦ 木廊（16–17）：云雾沿山谷散开、掌上落雨点；
   ⑧ 旅人（28–29）：灯火明暗、河光、樱花飘、书页；
   ⑨ 木桌星图（41–42）：树影在纸上晃、水珠的高光、赭红线一笔画出、积水里的云移动。
   另外必须有的：书页上的《成唯识论》和三处标记、火土四分相星图（照第一幕的画法）、长椅和白花上的蓝蝶、银杏落叶、幼树的晴雨。
   每一帧只由时间 t 算出来。原画坐标 1672×941。镜头关键帧 [时刻, 中心x, 中心y, 倍数]，贴边时自动收回来。 */
(function () {
  'use strict';
  var SB = window.SB, el = SB.el, ss = SB.ss, clamp = SB.clamp, tf = SB.tf, f1 = SB.f1, PI = Math.PI, lerp = SB.lerp, show = SB.show;
  var TL = window.TIMELINE, M = TL.marks, SP = window.SPOTS, LY = window.LAYERS, W = 1672, H = 941, K = 1920 / W, G = {}, V = '?v=5';
  function L(k) { return TL.shots[k - 1]; }
  function C(k, j) { return L(k).cues[j].t0; }
  function full(t) { return [t, 836, 470.5, 1.0]; }
  function r3(x) { return Math.round(x * 1000) / 1000; }
  var uid = 0;
  function grad(df, stops, at) {
    var id = 'g' + (uid++), rg = el('radialGradient', Object.assign({ id: id }, at || {}), df);
    stops.forEach(function (q) { el('stop', { offset: q[0], 'stop-color': q[1], 'stop-opacity': q[2] }, rg); });
    return 'url(#' + id + ')';
  }
  function lgrad(df, stops, at) {
    var id = 'g' + (uid++), rg = el('linearGradient', Object.assign({ id: id }, at || {}), df);
    stops.forEach(function (q) { el('stop', { offset: q[0], 'stop-color': q[1], 'stop-opacity': q[2] }, rg); });
    return 'url(#' + id + ')';
  }
  function blur(df, sd) { var id = 'b' + (uid++), f = el('filter', { id: id, x: '-30%', y: '-30%', width: '160%', height: '160%' }, df); el('feGaussianBlur', { stdDeviation: sd }, f); return 'url(#' + id + ')'; }
  function clipRect(df, x, y, w, h, rx) { var id = 'cp' + (uid++), cp = el('clipPath', { id: id }, df); el('rect', { x: x, y: y, width: w, height: h, rx: rx || 0 }, cp); return 'url(#' + id + ')'; }
  function pic(g, name, box, ext) { return el('image', { href: 'img/' + name + '.' + (ext || 'jpg') + V, x: box ? box[0] : 0, y: box ? box[1] : 0, width: box ? box[2] : W, height: box ? box[3] : H, preserveAspectRatio: 'none' }, g); }
  function lay(g, name, ext) { return pic(g, name, LY[name], ext || 'webp'); }
  function bez(p, u) { var v = 1 - u; return [v * v * v * p[0][0] + 3 * v * v * u * p[1][0] + 3 * v * u * u * p[2][0] + u * u * u * p[3][0], v * v * v * p[0][1] + 3 * v * v * u * p[1][1] + 3 * v * u * u * p[2][1] + u * u * u * p[3][1]]; }
  function rot(a, p) { return 'rotate(' + r3(a) + ' ' + f1(p[0]) + ' ' + f1(p[1]) + ')'; }
  function rotPt(p, a, c) { var r = a * PI / 180, x = p[0] - c[0], y = p[1] - c[1]; return [c[0] + x * Math.cos(r) - y * Math.sin(r), c[1] + x * Math.sin(r) + y * Math.cos(r)]; }

  /* ---------- 套画：近画嵌在远画里的矩形（远画坐标 [x, y, 宽, 高]） ---------- */
  var R8 = [488, 407, 669, 376], R7 = [485, 273, 702, 395], R56 = [941, 240, 672, 378], R75 = [500, 292, 672, 378];
  function inn(r, k) { var q = r[2] / W; return [k[0], r[0] + k[1] * q, r[1] + k[2] * q, k[3] / q]; }      // 近画坐标的镜头 → 远画坐标
  function inns(r, ks) { return ks.map(function (k) { return inn(r, k); }); }

  /* ---------- 星图：门前男子的本命图（第一幕画面 17 的那一张：火星 216°、土星 306°，四分相） ---------- */
  var HIM = { natal: [['sun', 156], ['moon', 343], ['mercury', 134], ['venus', 190], ['mars', 216], ['jupiter', 96], ['saturn', 306]],
    aspects: [[4, 6, 'sq'], [5, 4, 'tri'], [0, 4, 'sx'], [0, 5, 'sx'], [3, 6, 'tri']] };
  function himChart(g) {
    var c = SB.chartWheel(g, HIM), pol = SB.chartPol, RR = SB.chartR, q = { c: c };
    var m0 = pol(RR.RI - 3, 216), s0 = pol(RR.RI - 3, 306);
    q.sq = c.asp[0]; q.sq.setAttribute('stroke-width', 5); q.sq.setAttribute('stroke-opacity', 1);
    q.ring = ['mars', 'saturn'].map(function (n) { var p = c.pl[n]._c; return el('circle', { cx: f1(p[0]), cy: f1(p[1]), r: 44, fill: 'none', stroke: SB.chartCol[n], 'stroke-width': 3.4 }, c.g); });
    /* wheel：圆环和星座画出来的进度；pl：星体出现；sq：红线从火星画到土星；dim：其余星体和相位线压淡 */
    q.draw = function (wheel, pl, sq, dim) {
      var k = 0, n, i, o = 1 - 0.7 * dim;
      SB.drawTo(c.cOut, ss(0, 0.6, wheel)); SB.drawTo(c.cIn, ss(0.2, 0.75, wheel));
      show(c.band, ss(0.3, 0.8, wheel)); show(c.sg, ss(0.4, 0.9, wheel)); show(c.ticks, ss(0.3, 0.7, wheel));
      show(c.axes, ss(0.55, 0.9, wheel) * (1 - 0.5 * dim)); show(c.houses, ss(0.6, 1, wheel) * (1 - 0.5 * dim));
      for (n in c.pl) { show(c.pl[n], ss(k * 0.1, 0.4 + k * 0.1, pl) * (n === 'mars' || n === 'saturn' ? 1 : o)); k++; }
      for (i = 1; i < c.asp.length; i++) show(c.asp[i], ss(0.6, 1, pl) * o * 0.8);
      show(q.sq, sq > 0 ? 1 : 0);
      if (sq > 0) { q.sq.setAttribute('x1', f1(m0[0])); q.sq.setAttribute('y1', f1(m0[1])); q.sq.setAttribute('x2', f1(m0[0] + (s0[0] - m0[0]) * sq)); q.sq.setAttribute('y2', f1(m0[1] + (s0[1] - m0[1]) * sq)); }
      show(q.ring[0], ss(0, 0.25, sq)); show(q.ring[1], ss(0.75, 1, sq));
    };
    return q;
  }

  /* ---------- 光：[x, y, 半径, 亮度, 起伏, 周期秒, 相位, 颜色, 跳动] ---------- */
  var LAMP5 = [[390, 493, 90, 0.2, 0.1, 2.6, 0, '#ffd98a', 0.05], [850, 205, 80, 0.16, 0.09, 3.3, 1, '#ffd98a', 0.04], [1118, 420, 120, 0.12, 0.07, 2.9, 2, '#ffc070', 0.04]];
  var DOOR7 = [[1118, 420, 300, 0.10, 0.06, 3.1, 0, '#ffc070', 0.03]];
  var LAMP6 = [[420, 630, 70, 0.2, 0.1, 2.7, 0, '#ffd98a', 0.05]];

  var SHOTS = [
    /* 一｜一条河流，许多个世界 */
    { n: '01', img: 'a25', t0: 0, fade: 0, fx: ['stars', 'warm', 'river25'], stars: 'a25', cam: [full(0), full(2.0), [M.t02 + 0.6, 560, 540, 1.3]] },          // 01 接第五幕末帧（整幅，不暗场），循河向左岸靠近
    { n: '02', img: 'a23', t0: M.t02, fade: 1.2, fx: ['warm', 'bench'], stars: 'a23', cam: [                                                              // 02 长椅：从她身边横移，越过纸页，留在蓝蝶身上
      [M.t02 - 0.6, 760, 520, 1.3], [M.t02 + 0.6, 780, 525, 1.3], [M.t03 - 0.4, 1110, 620, 1.45], [M.t03 + 0.5, 1115, 622, 1.45]] },
    { n: '03', img: 'a15', t0: M.t03, fade: 1.0, fx: ['flower15'], cam: [[M.t03 - 0.5, 836, 590, 1.36], [M.t04 + 0.6, 836, 570, 1.44]] },                   // 03 白花上的蓝蝶（调成暮色），飞起时叠化到河边
    { n: '04', img: 'n01', t0: M.t04, fade: 1.2, fx: ['warm', 'bank'], stars: 'n01', cam: [                                                               // 04 浅水和鱼 → 船 → 桥心
      [M.t04 - 0.6, 557, 627, 1.5], [M.t04 + 1.0, 600, 620, 1.5], [M.t05 - 0.6, 836, 420, 1.22], [M.t05 + 0.7, 836, 410, 1.2]] },
    { n: '05', img: 'a25', t0: M.t05, fade: 1.4, fx: ['stars', 'warm', 'river25', 'egret'], stars: 'a25', cam: [                                          // 05 回到整条河：「业力境界」时停稳
      [M.t05 - 0.7, 836, 440, 1.22], [C(2, 1) + 0.9, 836, 470.5, 1.0], full(M.t06a)] },
    /* 二｜已经过去的，如何延续至今 */
    { n: '06a', img: 'a17', t0: M.t06a, fade: 0.9, cam: [[M.t06a - 0.45, 1180, 470, 1.4], [M.t06a + 0.9, 1150, 500, 1.4], [M.t06b - 0.05, 1042, 605, 1.4]] },   // 06 蓝蝶发夹 → 托着书的手
    { n: '06b', img: 'a18', t0: M.t06b, fade: 0, cam: [[M.t06b, 878, 625, 1.5], [M.t06c, 884, 620, 1.46]] },                                                 // 　 握笔的手（同一处、同样大小）
    { n: '06c–07a', img: 'a19', t0: M.t06c, fade: 0, cam: [                                                                                               // 　 捏着纸角的手 → 07 顺桌面移向同事
      [M.t06c, 870, 604, 1.4], [M.t07a - 0.2, 872, 600, 1.4], [M.t07b + 0.3, 560, 430, 1.3]] },
    { n: '07b', img: 'a20', t0: M.t07b, fade: 0.6, cam: [[M.t07b - 0.3, 860, 420, 1.3], [M.t07c + 0.4, 880, 400, 1.24]] },                                   // 　 对面两人靠近说话
    { n: '07c', img: 'a21', t0: M.t07c, fade: 0.8, cam: [[M.t07c - 0.4, 1010, 440, 1.28], [L(3).s1 + 1.0, 836, 470.5, 1.0], full(M.t08a + 1)] },             // 　 玻璃墙外看整桌
    { n: '08a', img: 'b02', t0: M.t08a, fade: 1.0, cam: [[M.t08a - 0.5, 840, 560, 1.4], [C(4, 1) - 0.2, 800, 520, 1.36], [M.t08b + 0.8, 720, 400, 1.2]] },   // 08 捧着苹果的手 → 她低头的脸
    { n: '08b', img: 'b03', t0: M.t08b, fade: 1.8, cam: [full(M.t08b - 0.9), [M.t09a + 0.5, 860, 440, 1.3]] },                                              // 　 夜色化为秋阳：果园里的小女孩和外婆
    { n: '09a', img: 'c14', t0: M.t09a, fade: 1.0, cam: [[M.t09a - 0.5, 800, 420, 1.12], [M.t09b + 0.6, 745, 400, 1.35]] },                                 // 09 外婆和孩子之间的苹果
    { n: '09b', img: 'b02', t0: M.t09b, fade: 1.2, cam: [[M.t09b - 0.6, 819, 556, 1.35], [M.t09b + 0.8, 819, 556, 1.35], [L(4).s1 + 0.4, 836, 470.5, 1.0], full(M.t10 + 1)] },   // 　 以果实对位回到星光下，退到整幅
    { n: '10', img: 'd17', t0: M.t10, fade: 1.6, fx: ['stars', 'warm'], stars: 'd17', cam: [                                                             // 10 群星 → 循河望远 → 膝上的书
      [M.t10 - 0.8, 980, 320, 1.3], [L(5).s0 + 0.6, 900, 400, 1.22], [L(5).s1 + 0.2, 560, 600, 1.4], [M.t11, 557, 627, 1.5]] },
    /* 三｜身体与我们所生活的世界 */
    { n: '11–13', img: 'book', t0: M.t11, fade: 0.5, fx: ['sutra'], cam: [                                                                               // 11 俯视书页 → 12 书名 → 13 经文和三处标记
      [M.t11 - 0.25, 836, 430, 1.0], [M.title - 0.8, 836, 420, 1.06], [M.title + 1.4, 740, 400, 1.25], [M.sutra - 1.0, 750, 400, 1.25], [M.sutra + 0.6, 950, 410, 1.3], [M.t14a + 0.6, 956, 412, 1.32]] },
    { n: '14a', img: 'd11', t0: M.t14a, fade: 1.2, fx: ['ginkgo'], cam: [[M.t14a - 0.6, 880, 320, 1.32], [M.t14a + 0.6, 870, 340, 1.32], [M.t14b + 0.2, 730, 520, 1.36]] },   // 14 银杏叶落向老人的手
    { n: '14b', img: 'd12', t0: M.t14b, fade: 0.5, cam: [full(M.t14b - 0.25), [M.t15 + 0.3, 870, 470, 1.12]] },                                             // 　 掌中叶
    { n: '15', img: 'palm', t0: M.t15, fade: 0.5, fx: ['drop'], cam: [[M.t15 - 0.25, 1010, 500, 1.12], [M.t16 + 0.4, 1030, 510, 1.2]] },                    // 15 一滴雨落进掌心（无声里落下，触掌时说「器」）
    { n: '16–17', img: 'n03', t0: M.t16, fade: 0.8, fx: ['porch'], cam: [                                                                                // 16 从掌心退到她身边，沿手臂向外看；17 回到侧脸，再退到整幅
      [M.t16 - 0.4, 880, 380, 1.5], [M.t16 + 0.7, 880, 380, 1.5], [C(9, 4) - 0.2, 760, 430, 1.16], [L(9).s1 + 0.6, 1040, 420, 1.2], [M.t17 + 0.8, 1000, 430, 1.16],
      [M.inner - 0.2, 520, 330, 1.42], [M.inner + 1.6, 520, 330, 1.42], [M.outer + 2.4, 836, 470.5, 1.0], full(M.t18a + 1)] },
    { n: '18a–b', img: 'p04', t0: M.t18a, fade: 1.2, cam: [                                                                                              // 18 那扇门前：背影 → 肩臂和门把
      [M.t18a - 0.6, 960, 440, 1.12], [M.t18b - 0.5, 980, 440, 1.16], [M.t18b + 0.8, 1040, 380, 1.5], [M.t18c + 0.4, 1046, 378, 1.5]] },
    { n: '18c', img: 'p05', t0: M.t18c, fade: 0.8, cam: [[M.t18c - 0.4, 1010, 440, 1.2], [M.t18d + 0.4, 1000, 440, 1.16]] },                                 // 　 门开：长者站在门口
    { n: '18d', img: 'p06', t0: M.t18d, fade: 0.8, cam: [[M.t18d - 0.4, 1000, 440, 1.16], [L(11).s1 + 0.5, 980, 450, 1.1], [M.t19 + 0.6, 970, 452, 1.08]] },   // 　 同一男子伸臂挡住年轻人
    /* 四｜一场雨中的人间 */
    { n: '19–20', img: 'n04', t0: M.t19, fade: 1.2, fx: ['dim'], cam: [                                                                                  // 19 从店铺门口望去，沿街移向花摊；20 递花的两双手，天渐暗
      [M.t19 - 0.6, 480, 480, 1.25], [M.t19 + 0.8, 490, 480, 1.25], [M.t20 - 0.3, 760, 470, 1.2], [M.t20 + 1.6, 600, 470, 1.5], [M.t21, 590, 472, 1.5]] },
    { n: '21–22', img: 'n04r', t0: M.t21, fade: 0.5, fx: ['puddle', 'rain'], rain: { n: 150, k: 0.3, g: [[100, 700, 1672, 941]] }, cam: [                     // 21 水洼里的红伞和雨靴 → 顺倒影抬起；22 横移过花摊，停在伞下的笑脸
      [M.t21 - 0.25, 557, 627, 1.5], [L(13).s0 + 1.3, 557, 627, 1.5], [M.t22 - 0.2, 600, 330, 1.4], [M.t22 + 1.9, 980, 500, 1.36], [M.t23 - 0.2, 1330, 470, 1.4], [M.t23 + 0.6, 1340, 470, 1.4]] },
    { n: '23', img: 'a25', t0: M.t23, fade: 1.2, fx: ['warm', 'rain'], stars: 'a25', rain: { n: 200, k: 0.42, g: [[150, 560, 1300, 941]], far: 1 }, cam: [    // 23 同一场雨：整条河都在雨幕之下
      [M.t23 - 0.6, 836, 500, 1.2], [L(13).s1 + 1.2, 836, 470.5, 1.0], full(M.t24 + 1)] },
    { n: '24', img: 'n04r', t0: M.t24, fade: 1.2, fx: ['puddle', 'help', 'rain'], rain: { n: 150, k: 0.3, g: [[100, 700, 1672, 941]] }, cam: [               // 24 雨中的几双手：路人撑篷、母亲倾伞、扶盆和拾花，逐处换入
      [M.t24 - 0.6, 836, 470.5, 1.0], [M.help1 - 0.4, 900, 400, 1.16], [M.help2 - 0.3, 900, 400, 1.16], [M.help2 + 1.4, 700, 400, 1.16], [M.help3 - 0.2, 720, 410, 1.16], [M.help3 + 1.8, 1000, 520, 1.2], [M.t25 + 0.7, 1010, 520, 1.22]] },
    /* 五｜一个人背着他的世界 */
    { n: '25', img: 'a24', t0: M.t25, fade: 1.4, fx: ['chart25'], cam: [                                                                                 // 25 书旁的纸上：火星、土星和赭红连线
      [M.t25 - 0.7, 760, 470, 1.1], [M.t25 + 1.5, 780, 470, 1.1], [M.chart + 0.3, 1115, 470, 1.5], [M.t26 + 0.7, 1115, 472, 1.5]] },
    { n: '26', img: 'p07', t0: M.t26, fade: 1.4, glow: DOOR7, cam: [                                                                                     // 26 门里的童年：门内的暖光 → 暗处的孩子 → 整幅
      [M.t26 - 0.7, 1100, 430, 1.4], [M.t26 + 0.9, 1090, 430, 1.4], [L(15).s1 + 0.2, 640, 470, 1.36], [M.pull5 - 0.05, 836, 470.5, 1.0]] },
    { n: '27', img: 'n05', t0: M.pull5, fade: 0, inner: { img: 'p07', rect: R75 }, glow: LAMP5, fx: ['box'], cam: [                                         // 27 往外退：微缩的家 → 玻璃的边缘、木框、搭扣、背带
      [M.pull5, 836, 481, 2.488], [M.pull5 + 2.6, 836, 475, 1.52], [M.glass, 836, 475, 1.5], [L(16).s1 - 0.6, 836, 470.5, 1.0], full(M.pull6)] },
    { n: '28', img: 'n06', t0: M.pull6, fade: 0, glow: LAMP6, fx: ['warm', 'traveler'], stars: 'n06', cam: [                                              // 28 背着世界的旅人：从箱子退到整幅
      [M.pull6, 1277, 429, 2.488], [M.pull6 + 2.2, 1230, 440, 1.5], [C(17, 2) + 2.6, 836, 470.5, 1.0], full(M.t29a)] },
    { n: '29a', img: 'book', t0: M.t29a, fade: 1.0, fx: ['spread'], cam: [                                                                               // 29 书页的边缘：城外出现纸边、书脊与按书的手
      [M.t29a - 0.5, 835.5, 410, 1.483], [M.t29a + 0.8, 835.5, 410, 1.483], [C(18, 1) + 1.6, 836, 430, 1.0], full(M.t29b + 1)] },
    { n: '29b', img: 'sh06', t0: M.t29b, fade: 0.4, cam: [[M.t29b - 0.2, 900, 300, 1.4], [L(18).s1 + 0.4, 840, 420, 1.1], [M.t30 + 0.4, 836, 430, 1.08]] },   // 　 肩后视角：她膝上的书
    { n: '30', img: 'd17', t0: M.t30, fade: 0.7, fx: ['stars', 'warm'], stars: 'd17', cam: [                                                             // 30 如此广阔的世界：从膝上的书退到整幅
      [M.t30 - 0.35, 557, 627, 1.5], [C(19, 1) + 0.2, 560, 620, 1.46], [C(19, 3) + 1.4, 836, 470.5, 1.0], full(M.t31a + 1)] },
    /* 六｜一整个正在发生的经验 */
    { n: '31a', img: 'c07', t0: M.t31a, fade: 1.2, cam: [[M.t31a - 0.6, 620, 420, 1.3], [M.t31b + 0.2, 560, 400, 1.4]] },                                   // 31「主体」看人
    { n: '31b', img: 'c13', t0: M.t31b, fade: 0.4, cam: [[M.t31b - 0.2, 980, 420, 1.14], [M.t31c + 0.3, 1000, 420, 1.2]] },                                 // 　「对象」看果
    { n: '31c', img: 'c08', t0: M.t31c, fade: 0.6, cam: [[M.t31c - 0.3, 900, 500, 1.2], [L(20).s1 + 0.3, 836, 470.5, 1.0], full(M.t32a + 1)] },             // 　 人、手与果同框
    { n: '32a', img: 'c12', t0: M.t32a, fade: 1.2, cam: [[M.t32a - 0.6, 700, 440, 1.2], [M.t32b + 0.7, 760, 460, 1.08]] },                                  // 32 枝头的苹果（日景）
    { n: '32b', img: 'f04', t0: M.t32b, fade: 1.4, cam: [[M.t32b - 0.7, 836, 470.5, 1.0], [M.wind + 0.5, 760, 420, 1.16]] },                                // 　 熟悉的夜色：她仰着头
    { n: '33', img: 'n08b', t0: M.wind, fade: 1.0, inner: { img: 'n08a', rect: R8 }, fx: ['sky8', 'apple'], cam: inns(R8, [                                // 33 一阵风，苹果离枝，悬住
      [M.wind - 0.5, 640, 380, 1.5], [M.dropA + 0.3, 640, 390, 1.5], [M.t34 + 0.3, 630, 410, 1.5]]) },
    { n: '34', img: 'f04', t0: M.t34, fade: 0.5, cam: [[M.t34 - 0.25, 590, 400, 1.5], [M.t35 + 0.5, 596, 396, 1.5]] },                                      // 34 观察者：只取脸
    { n: '35–37', img: 'n08b', t0: M.t35, fade: 1.0, inner: { img: 'n08a', rect: R8 }, fx: ['sky8', 'apple'], cam: inns(R8, [                              // 35 同一瞬间 → 36 树、苹果、人 → 37 整个经验
      [M.t35 - 0.5, 640, 410, 1.5], [M.t35 + 0.6, 640, 410, 1.5], [L(23).s1 + 0.3, 760, 470, 1.28],
      [C(24, 0) + 0.2, 760, 330, 1.4], [C(24, 1) - 0.1, 740, 330, 1.4], [C(24, 1) + 1.5, 650, 440, 1.5], [C(24, 2) - 0.1, 660, 445, 1.5], [C(24, 2) + 1.5, 860, 560, 1.5], [L(24).s1 + 0.6, 866, 560, 1.5],
      [C(25, 1) + 0.6, 836, 470.5, 1.0], full(M.t38 + 1)]) },
    /* 七｜星图里，只有那颗种子吗？ */
    { n: '38', img: 'g02', t0: M.t38, fade: 1.4, cam: [[M.t38 - 0.7, 620, 380, 1.16], [L(26).s0 + 0.6, 640, 390, 1.16], [L(26).s1 + 0.4, 1080, 520, 1.45], [M.t39a + 0.6, 1086, 524, 1.45]] },   // 38 切开的苹果 → 掌心的苹果籽
    { n: '39a', img: 'g07', t0: M.t39a, fade: 1.2, cam: [[M.t39a - 0.6, 836, 440, 1.0], [C(27, 2) + 1.0, 836, 420, 1.1], [M.t39b + 0.4, 836, 420, 1.12]] },     // 39 两棵老苹果树
    { n: '39b', img: 'g04', t0: M.t39b, fade: 0.8, cam: [[M.t39b - 0.4, 700, 500, 1.2], [M.t39c + 0.4, 760, 480, 1.14]] },                                  // 　 沃土与山坡
    { n: '39c', img: 'g05', t0: M.t39c, fade: 0.8, fx: ['weather'], cam: [[M.t39c - 0.4, 836, 470, 1.1], [M.t39d + 0.4, 836, 440, 1.16]] },                   // 　 幼树经历晴雨
    { n: '39d', img: 'g06', t0: M.t39d, fade: 0.8, cam: [[M.t39d - 0.4, 860, 440, 1.2], [M.t40 + 0.5, 880, 450, 1.3]] },                                    // 　 照料的手
    { n: '40a', img: 'g03a', t0: M.t40, fade: 1.0, cam: [[M.t40 - 0.5, 1010, 540, 1.4], [M.far40 + 0.7, 1000, 530, 1.3]] },                                 // 40 嫩芽
    { n: '40b', img: 'g03b', t0: M.far40, fade: 1.4, cam: [[M.far40 - 0.7, 836, 560, 1.3], [L(28).s1 + 0.8, 836, 470.5, 1.0], full(M.t41 + 1)] },           // 　 背后展开整个山谷
    { n: '41–42', img: 'n07b', t0: M.t41, fade: 1.4, inner: { img: 'n07a', rect: R7 }, fx: ['table'], cam: inns(R7, [                                      // 41 木桌上的星图，圆心一颗种子；42 退开：光、雨和土
      [M.t41 - 0.7, 836, 470.5, 1.0], [M.chart2 + 2.6, 836, 470.5, 1.0], [M.seed + 1.4, 838, 470, 1.5], [M.pull7, 838, 470, 1.5], ]).concat([[L(30).s1 + 1.6, 836, 470.5, 1.0], full(M.t43 + 2)]) },
    /* 八｜天刚黑，苹果树下（无旁白） */
    { n: '43', img: 'n08b', t0: M.t43, fade: 1.8, inner: { img: 'n08a', rect: R8 }, fx: ['sky8', 'apple'], cam: inns(R8, [full(M.t43 - 1), full(M.t44a + 1)]) },   // 43 时间重新流动：悬两秒，续落，在草地上轻弹
    { n: '44a', img: 'h02a', t0: M.t44a, fade: 0.8, cam: [[M.t44a - 0.4, 800, 560, 1.3], [M.t44b + 0.3, 868, 627, 1.5]] },                                  // 44 指尖触到苹果
    { n: '44b', img: 'b02', t0: M.t44b, fade: 0.6, cam: [[M.t44b - 0.3, 870, 627, 1.5], [M.t44c + 0.3, 880, 627, 1.5]] },                                   // 　 双手捧着（只取手和苹果）
    { n: '44c', img: 'f04', t0: M.t44c, fade: 0.6, cam: [[M.t44c - 0.3, 590, 404, 1.5], [M.t45 + 0.7, 596, 396, 1.5]] },                                    // 　 她仰起头（只取脸）
    { n: '45', img: 'n08b', t0: M.t45, fade: 1.4, inner: { img: 'n08a', rect: R8 }, fx: ['sky8', 'apple'], cam: inns(R8, [                                // 45 天地之间：从树下退到山川和星辰
      full(M.t45 - 0.7), full(M.pull8)]).concat([[M.stars + 0.6, 836, 470.5, 1.0], full(TL.dur)]) }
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

  /* ---------- 程序加的东西：每一种 build(og, df, shot) 返回 draw(t, cam)。og 在远画坐标里；有套画的镜头另有 shot.ig（近画坐标） ---------- */
  var FX = {};
  function twinkle(pts, col, r, seed, k) {
    return function (g, df) {
      var f = grad(df, [[0, '#ffffff', 1], [0.3, col, 0.75], [1, col, 0]]), rn = SB.rng(seed), q = pts.map(function (p) {
        var e = el('circle', { cx: p[0], cy: p[1], r: r * (0.7 + 0.6 * rn()), fill: f }, g); e.style.mixBlendMode = 'screen';
        e._w = 1.3 + 2.6 * rn(); e._ph = 6.28 * rn(); return e;
      });
      return function (t) { var kk = k ? k(t) : 1; for (var i = 0; i < q.length; i++) { var v = 0.5 + 0.5 * Math.sin(t * q[i]._w + q[i]._ph); show(q[i], kk * (0.05 + 0.95 * v * v * v)); } };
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
  /* 把原画的一块按横条切开，每条各自左右移（倒影、鱼尾）：img 原画名，box [x0,y0,x1,y1]，rh 条高；返回各条，画的时候自己移 */
  function strips(g, img, box, rh) {
    var q = [], y, e;
    for (y = box[1]; y < box[3]; y += rh) {
      e = pic(g, img); e.style.clipPath = 'inset(' + y + 'px ' + (W - box[2]) + 'px ' + Math.max(0, H - y - rh - 0.6) + 'px ' + box[0] + 'px)'; e._y = y + rh / 2; q.push(e);
    }
    return q;
  }
  function birdsV(g, n, col, seed) {
    var q = [], rn = SB.rng(seed), i, e;
    for (i = 0; i < n; i++) { e = el('path', { fill: 'none', stroke: col, 'stroke-width': 2.2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, g); e._dx = -60 * i * (0.6 + 0.5 * rn()); e._dy = (i % 2 ? 1 : -1) * 12 * Math.ceil(i / 2) + 8 * rn(); e._ph = 6 * rn(); q.push(e); }
    return function (t, x0, y0, sz) {
      for (var i = 0; i < q.length; i++) {
        var e = q[i], w = sz * 0.55 * Math.sin(t * 9 + e._ph), x = x0 + e._dx * sz / 9, y = y0 + e._dy * sz / 9;
        e.setAttribute('d', 'M' + f1(x - sz) + ',' + f1(y - w) + ' L' + f1(x) + ',' + f1(y) + ' L' + f1(x + sz) + ',' + f1(y - w));
      }
    };
  }

  /* 01、05 河面的灯影 */
  FX.river25 = glints(60, function (r) { var y = 500 + 400 * r(); return [760 + (y - 500) * 0.25 + (r() - 0.5) * (300 + (y - 500) * 1.6), y, 10 + 24 * r()]; }, '#ffe2a0', 31, 0.6);
  FX.egret = function (g) {
    var b = birdsV(g, 3, '#f4f0e6', 7);
    return function (t) { var u = t - M.t05; b(t, 240 + u * 120, 300 - u * 14, 13); };
  };
  /* 蓝蝶的三层：左翅、右翅各绕翅根开合，k = 1 全开，0 合拢 */
  function butterfly(g) {
    var o = el('g', {}, g), a = el('g', {}, o), b = el('g', {}, o);
    lay(a, 'wl', 'png'); lay(b, 'wr', 'png'); lay(o, 'wb', 'png');
    o._set = function (k) {
      k = Math.max(0.06, k);
      tf(a, 'translate(815,0) scale(' + r3(k) + ',1) translate(-815,0)'); tf(b, 'translate(855,0) scale(' + r3(k) + ',1) translate(-855,0)');
    };
    o._at = function (x, y, s, rt) { tf(o, 'translate(' + f1(x) + ',' + f1(y) + ') rotate(' + f1(rt || 0) + ') scale(' + r3(s) + ') translate(-835,-431)'); };
    return o;
  }
  /* 02 长椅另一端停着的蓝蝶：翅膀慢慢开合 */
  FX.bench = function (g) {
    var b = butterfly(g);
    return function (t) { b._set(0.16 + 0.84 * Math.pow(0.5 + 0.5 * Math.sin(t * 2.3), 1.6)); b._at(1256, 690, 0.13, 0); };
  };
  /* 03 白花上的蓝蝶：调成暮色；合翅、张开，飞起时叠化到河边 */
  FX.flower15 = function (g, df) {
    var dk = el('rect', { width: W, height: H, fill: '#4d5296' }, g); dk.style.mixBlendMode = 'multiply';
    var wm = el('rect', { width: W, height: H, fill: grad(df, [[0, '#ffb46a', 0.42], [1, '#ffb46a', 0]], { gradientUnits: 'userSpaceOnUse', cx: 1250, cy: 200, r: 900 }) }, g); wm.style.mixBlendMode = 'screen';
    var b = butterfly(g), P = [[836, 560], [900, 430], [1100, 380], [1450, 120]], a = M.t04 - 0.9;
    return function (t) {
      var u = clamp((t - a) / 1.5), e = u * u, p = bez(P, e);
      show(dk, 0.8); show(wm, 0.55);
      b._set(u > 0 ? 0.12 + 0.88 * Math.abs(Math.sin(t * 14)) : 0.1 + 0.9 * Math.pow(0.5 + 0.5 * Math.sin((t - M.t03) * 2.6 + 0.6), 1.4));
      b._at(p[0] + 18 * e * Math.sin(t * 6), p[1] + 12 * e * Math.sin(t * 8), lerp(0.42, 0.26, e), -20 * e);
    };
  };
  /* 04 河岸：水面的灯影、鱼摆尾、花瓣漂、船尾的水纹、飞鸟 */
  FX.bank = function (g, df) {
    var gl = glints(48, function (r) { var y = 500 + 380 * r(); return [640 + 620 * r() + (y - 500) * 0.3, y, 9 + 20 * r()]; }, '#ffe2a0', 37, 0.7)(g, df);
    /* 鱼：把每条鱼那一块切成竖向的小条太费，改成整块绕鱼头左右摆（尾巴摆得最多）：用横向错切 */
    var fish = [[205, 755, 385, 845, 372, 808, 1.0, 0], [425, 720, 505, 770, 498, 752, 0.8, 1.7], [415, 800, 550, 860, 540, 822, 0.9, 3.1]].map(function (q) {
      var cp = clipRect(df, q[0], q[1], q[2] - q[0], q[3] - q[1], 14), o = el('g', { 'clip-path': cp }, g), e = pic(o, 'n01'); e._q = q; return e;
    });
    /* 花瓣：水上那一片慢慢漂走（原画上的那片还在，这里另加两片漂着的） */
    var pf = grad(df, [[0, '#fffaf0', 1], [0.7, '#f3e6d4', 0.9], [1, '#e8d8c8', 0]]), pet = [0, 1].map(function (i) { var e = el('ellipse', { rx: 26, ry: 9, fill: pf }, g); e._i = i; return e; });
    /* 船尾的水纹 */
    var wk = [0, 1, 2].map(function (i) { return el('path', { fill: 'none', stroke: '#fff3d0', 'stroke-width': 2.2, 'stroke-linecap': 'round' }, g); });
    var b = birdsV(g, 2, '#1d2440', 5);
    return function (t) {
      var u = t - M.t04, i, e, q, a;
      gl(t);
      for (i = 0; i < fish.length; i++) {
        e = fish[i]; q = e._q; a = 5.5 * q[6] * Math.sin(t * 4.2 + q[7]);
        tf(e, 'translate(' + f1(3 * Math.sin(t * 0.9 + q[7])) + ',' + f1(1.5 * Math.sin(t * 1.3 + q[7])) + ') translate(' + q[4] + ',' + q[5] + ') skewY(' + f1(a) + ') translate(' + (-q[4]) + ',' + (-q[5]) + ')');
      }
      for (i = 0; i < pet.length; i++) { e = pet[i]; tf(e, 'translate(' + f1(700 + 190 * i + 16 * u) + ',' + f1(690 + 90 * i + 3 * Math.sin(t * 1.4 + i)) + ') rotate(' + f1(-12 + 8 * Math.sin(t * 0.8 + i * 2)) + ')'); show(e, 0.85); }
      for (i = 0; i < wk.length; i++) {
        var v = ((t * 0.35 + i / 3) % 1), w = 30 + 150 * v;
        wk[i].setAttribute('d', 'M' + f1(830 - w) + ',' + f1(558 + 26 * v) + ' Q' + f1(830 - w * 0.4) + ',' + f1(552 + 34 * v) + ' ' + f1(850) + ',' + f1(556 + 36 * v)); show(wk[i], 0.6 * (1 - v) * Math.min(1, v * 5));
      }
      b(t, 1260 + u * 60, 150 - u * 8, 11);
    };
  };
  /* 11–13 书页：左页书名，右页经文；「种」「有根身」「器」三处标记 */
  FX.sutra = function (g) {
    var INK = '#3a2a1a', RED = '#b5402f', o = el('g', {}, g); o.style.mixBlendMode = 'multiply';
    var tt = el('g', {}, o), X0 = 874, DX = 64, Y0 = 262, DY = 104, FS = 58;
    el('text', { x: 547, y: 400, 'text-anchor': 'middle', 'font-size': 86, fill: INK, 'letter-spacing': 6, text: '《成唯识论》' }, tt);
    el('line', { x1: 430, y1: 450, x2: 664, y2: 450, stroke: INK, 'stroke-width': 2, 'stroke-opacity': 0.5 }, tt);
    el('text', { x: 547, y: 512, 'text-anchor': 'middle', 'font-size': 40, fill: INK, 'fill-opacity': 0.75, 'letter-spacing': 10, text: '卷第二' }, tt);
    var rows = ['阿赖耶识因缘力故', '自体生时，内变为', '种及有根身，', '外变为器。'], ln = rows.map(function (s, i) {
      var r = el('g', {}, o);
      for (var k = 0; k < s.length; k++) el('text', { x: X0 + k * DX + DX / 2, y: Y0 + i * DY, 'text-anchor': 'middle', 'font-size': FS, fill: INK, text: s[k] }, r);
      return r;
    });
    function mark(i, k0, k1) {
      var x0 = X0 + k0 * DX + 3, x1 = X0 + (k1 + 1) * DX - 3, y = Y0 + i * DY - FS * 0.36, ry = FS * 0.6, cx = (x0 + x1) / 2, rx = (x1 - x0) / 2;
      return SB.ink(g, SB.wob(SB.circlePts(cx, y, 1, 26, -2.2).map(function (p) { return [cx + (p[0] - cx) * rx, y + (p[1] - y) * ry]; }), 1.6, 40 + i * 7 + k0, true), { w: 4.2, c: RED });
    }
    var mk = [mark(2, 0, 0), mark(2, 2, 4), mark(3, 3, 3)], T = [M.mk1, M.mk2, M.mk3];
    return function (t) {
      show(tt, ss(M.title - 0.3, M.title + 0.7, t));
      var a = M.sutra + 0.4, e = [a, C(8, 0) + 2.3, C(8, 1), C(8, 2)];
      for (var i = 0; i < ln.length; i++) show(ln[i], ss(e[i] - 0.3, e[i] + 0.6, t));
      for (i = 0; i < 3; i++) SB.drawTo(mk[i], ss(T[i], T[i] + 0.7, t));
    };
  };
  /* 14 银杏叶：从枝头落到老人手上方（第四幕的那片叶子，落法照搬） */
  FX.ginkgo = function (g, df, s) {
    var b = LY.leaf, e = pic(g, 'leaf', b, 'png'), px = 782, py = 394, a = M.t14a + 0.1, z = M.t14b + 0.25;
    return function (t) {
      var u = clamp((t - a) / (z - a)), v = 1 - Math.pow(1 - u, 1.5);
      var dx = lerp(190, -70, v) + 60 * Math.sin(2 * PI * 2.1 * u) * (1 - 0.4 * u), dy = lerp(-330, 150, v);
      var an = 34 * Math.sin(2 * PI * 2.1 * u + 1.2) * (1 - 0.35 * u), sx = 0.62 + 0.38 * Math.cos(2 * PI * 1.6 * u);
      tf(e, 'translate(' + f1(px + dx) + ',' + f1(py + dy) + ') rotate(' + f1(an) + ') scale(' + r3(sx) + ',1) translate(' + (-px) + ',' + (-py) + ')');
    };
  };
  /* 15 一滴雨：叶尖从画面上方探进来，水珠挂着、长大、落下，在掌心溅开，留一点水光 */
  FX.drop = function (g, df) {
    var DX = 1075, TOP = 236, DY = 560, T0 = M.drop, FALL = 0.5;
    var lf = el('g', {}, g);
    el('path', { d: 'M' + (DX - 78) + ',-10 C' + (DX - 74) + ',90 ' + (DX - 30) + ',190 ' + DX + ',' + (TOP - 4) + ' C' + (DX + 26) + ',180 ' + (DX + 52) + ',90 ' + (DX + 44) + ',-10Z', fill: '#5c8246', stroke: '#33502a', 'stroke-width': 3 }, lf);
    el('path', { d: 'M' + (DX - 16) + ',-10 C' + (DX - 14) + ',80 ' + (DX - 6) + ',170 ' + DX + ',' + (TOP - 6), fill: 'none', stroke: '#33502a', 'stroke-width': 1.8, 'stroke-opacity': 0.7 }, lf);
    var wet = el('ellipse', { cx: DX, cy: DY + 4, rx: 64, ry: 22, fill: grad(df, [[0, '#ffffff', 0.75], [0.5, '#dff0ff', 0.4], [1, '#dff0ff', 0]]) }, g); wet.style.mixBlendMode = 'screen';
    var df2 = grad(df, [[0, '#ffffff', 0.98], [0.5, '#e0f0ff', 0.8], [1, '#a8c8e6', 0.35]], { cx: '38%', cy: '34%', r: '72%' });
    var dr = el('path', { d: 'M0,-15 C7,-5 9,2 9,7 A9,9 0 1 1 -9,7 C-9,2 -7,-5 0,-15Z', fill: df2, stroke: '#5f7f9c', 'stroke-width': 1, 'stroke-opacity': 0.7 }, g);
    var rings = [0, 1, 2].map(function () { return el('ellipse', { cx: DX, cy: DY, fill: 'none', stroke: '#ffffff', 'stroke-width': 3 }, g); });
    var sp = [0, 1, 2, 3, 4].map(function () { return el('circle', { r: 5.5, fill: '#f6fbff' }, g); });
    return function (t) {
      var tau = t - T0, u, i;
      tf(lf, 'rotate(' + f1(-8 + 1.2 * Math.sin(t * 1.1) + (tau > -FALL && tau < 0.6 ? 2.5 * Math.sin((tau + FALL) * 9) * Math.exp(-(tau + FALL) * 3) : 0)) + ' ' + (DX - 40) + ' -10)');
      if (tau < -FALL) { u = ss(M.t15 - 0.2, T0 - FALL - 0.1, t); tf(dr, 'translate(' + DX + ',' + f1(TOP + 6 * u) + ') scale(' + r3(0.8 + 1.6 * u) + ')'); show(dr, u > 0 ? 1 : 0); }
      else if (tau < 0) { u = (tau + FALL) / FALL; tf(dr, 'translate(' + DX + ',' + f1(TOP + 6 + (DY - TOP - 6) * u * u) + ') scale(2.2,' + r3(2.4 + 1.0 * u) + ')'); show(dr, 1); }
      else show(dr, 0);
      for (i = 0; i < rings.length; i++) {
        u = (tau - i * 0.22) / 0.9;
        if (u > 0 && u < 1) { rings[i].setAttribute('rx', f1(14 + 120 * u)); rings[i].setAttribute('ry', f1(5 + 40 * u)); show(rings[i], 0.9 * (1 - u)); } else show(rings[i], 0);
      }
      for (i = 0; i < sp.length; i++) {
        u = tau / (0.45 + 0.06 * i);
        if (u > 0 && u < 1) { sp[i].setAttribute('cx', f1(DX + (i - 2) * 44 * u)); sp[i].setAttribute('cy', f1(DY - (84 - 10 * Math.abs(i - 2)) * 4 * u * (1 - u))); show(sp[i], 0.95 * (1 - u * u)); } else show(sp[i], 0);
      }
      show(wet, tau > 0 ? 0.85 * ss(0, 0.5, tau) * (0.8 + 0.2 * Math.sin(t * 3)) : 0);
    };
  };
  /* 16–17 木廊：云雾沿山谷慢慢散开；零星的雨点落在掌上和廊外 */
  FX.porch = function (g, df) {
    var cp = clipRect(df, 600, 120, 1072, 520), z = el('g', { 'clip-path': cp }, g);
    var m = mist([[780, 285, 300, 34, 0.75, M.t16], [1250, 275, 320, 36, 0.7, M.t16, 1.3], [1050, 395, 280, 30, 0.6, M.t16, 0.8], [1480, 370, 260, 34, 0.65, M.t16, 1.1], [900, 470, 240, 26, 0.45, M.t16, 0.6]],
      13, '#ffffff', function (t) { return 1 - 0.75 * ss(M.inner, M.t18a, t); })(z, df);
    var rn = SB.rng(77), ds = [], i, e;
    for (i = 0; i < 16; i++) { e = el('line', { x1: 0, y1: 0, x2: -3, y2: 26, stroke: '#eaf4ff', 'stroke-width': 2.2, 'stroke-linecap': 'round' }, g); e._x = 640 + 900 * rn(); e._ph = rn(); e._v = 0.75 + 0.5 * rn(); ds.push(e); }
    var pr = [0, 1, 2].map(function () { return el('ellipse', { fill: 'none', stroke: '#ffffff', 'stroke-width': 2.2 }, g); });
    return function (t) {
      m(t);
      var on = 1 - ss(M.inner - 1, M.inner + 1.5, t), i, u;
      for (i = 0; i < ds.length; i++) { u = (t * ds[i]._v + ds[i]._ph) % 1; tf(ds[i], 'translate(' + f1(ds[i]._x - 30 * u) + ',' + f1(-40 + 760 * u) + ')'); show(ds[i], 0.55 * on); }
      for (i = 0; i < pr.length; i++) {
        u = ((t * 0.9 + i / 3) % 1);
        pr[i].setAttribute('cx', 830 + 34 * i); pr[i].setAttribute('cy', 356 + 5 * i); pr[i].setAttribute('rx', f1(3 + 20 * u)); pr[i].setAttribute('ry', f1(1.2 + 7 * u)); show(pr[i], 0.8 * (1 - u) * on);
      }
    };
  };
  /* 20 天渐暗 */
  FX.dim = function (g) {
    var dk = el('rect', { width: W, height: H, fill: '#5b6488' }, g); dk.style.mixBlendMode = 'multiply';
    return function (t) { show(dk, 0.78 * ss(M.t20 + 0.2, M.t21 - 0.1, t)); };
  };
  /* 雨：雨丝、地上的涟漪和水花、天色压暗。shot.rain = { n 雨丝数, k 压暗, g 地面范围 [[x0,y0,x1,y1]…], far 远景（雨丝细、不画水花） } */
  FX.rain = function (g, df, s) {
    var o = s.rain, rn = SB.rng(91), i, e, ls = [], rp = [];
    var dk = el('rect', { width: W, height: H, fill: '#55607e' }, g); dk.style.mixBlendMode = 'multiply';
    var rg = el('g', {}, g);
    for (i = 0; i < 46; i++) {
      var b = o.g[i % o.g.length], x = b[0] + (b[2] - b[0]) * rn(), y = b[1] + (b[3] - b[1]) * rn(), k = (y - b[1]) / (b[3] - b[1]);
      e = el('ellipse', { cx: f1(x), cy: f1(y), fill: 'none', stroke: '#f2f8ff', 'stroke-width': o.far ? 1.4 : 2.4 }, rg); e._ph = rn(); e._v = 0.9 + 0.7 * rn(); e._k = (o.far ? 0.35 : 0.6) + 0.6 * k;
      var sp = o.far ? null : el('path', { fill: 'none', stroke: '#f6fbff', 'stroke-width': 2.2, 'stroke-linecap': 'round' }, rg);
      if (sp) { sp._x = x; sp._y = y; } e._sp = sp; rp.push(e);
    }
    var sg = el('g', { transform: 'rotate(9)' }, g);
    for (i = 0; i < o.n; i++) {
      var far = rn() < 0.45;
      e = el('line', { x1: 0, y1: 0, x2: 0, y2: (far ? 34 : 64) * (0.7 + 0.6 * rn()) * (o.far ? 0.7 : 1), stroke: '#eef5ff', 'stroke-width': (far ? 1.4 : 2.4) * (o.far ? 0.8 : 1), 'stroke-linecap': 'round' }, sg);
      e._x = -100 + 1950 * rn(); e._y = 1300 * rn(); e._v = (far ? 900 : 1500) * (0.85 + 0.3 * rn()); e._o = far ? 0.3 : 0.5; ls.push(e);
    }
    return function (t) {
      var i, e, u;
      show(dk, o.k);
      for (i = 0; i < ls.length; i++) { e = ls[i]; tf(e, 'translate(' + f1(e._x) + ',' + f1(((e._y + e._v * t) % 1300) - 320) + ')'); show(e, e._o); }
      for (i = 0; i < rp.length; i++) {
        e = rp[i]; u = (t * e._v + e._ph) % 1;
        e.setAttribute('rx', f1((4 + 30 * u) * e._k)); e.setAttribute('ry', f1((1.4 + 10 * u) * e._k)); show(e, 0.75 * (1 - u) * Math.min(1, u * 8));
        if (e._sp) {
          var v = u / 0.3, hh = 16 * e._k * 4 * v * (1 - v), ww = 9 * e._k * v;
          if (v < 1) { e._sp.setAttribute('d', 'M' + f1(e._sp._x - ww) + ',' + f1(e._sp._y - hh) + ' L' + f1(e._sp._x - ww * 0.6) + ',' + f1(e._sp._y - hh * 0.4) + ' M' + f1(e._sp._x + ww) + ',' + f1(e._sp._y - hh) + ' L' + f1(e._sp._x + ww * 0.6) + ',' + f1(e._sp._y - hh * 0.4) + ' M' + f1(e._sp._x) + ',' + f1(e._sp._y - hh * 1.3) + ' l0,' + f1(hh * 0.5)); show(e._sp, 0.85 * (1 - v)); }
          else show(e._sp, 0);
        }
      }
    };
  };
  /* 21 水洼里的雨靴和红伞：按横条切开，随涟漪左右晃 */
  FX.puddle = function (g) {
    var q = strips(g, 'n04r', [150, 770, 660, 921], 5);
    return function (t) {
      for (var i = 0; i < q.length; i++) { var y = q[i]._y; tf(q[i], 'translate(' + f1((3.2 + 3.4 * (y - 770) / 150) * Math.sin(t * 3.1 + y * 0.085) + 1.6 * Math.sin(t * 5.3 + y * 0.21)) + ',0)'); }
    };
  };
  /* 24 援手：三处依次换入（路人撑篷、母亲倾伞、扶盆和拾花） */
  FX.help = function (g) {
    var a = lay(g, 'help1'), b = lay(g, 'help2'), c = lay(g, 'help3');
    return function (t) { show(a, ss(M.help1, M.help1 + 1.0, t)); show(b, ss(M.help2, M.help2 + 1.0, t)); show(c, ss(M.help3, M.help3 + 1.1, t)); };
  };
  /* 25 书旁的纸上：门前男子的星图（第五幕这张纸上画过她自己的，位置相同） */
  FX.chart25 = function (g, df) {
    var pg = el('g', { transform: 'translate(1406,470) scale(' + (184 / 380) + ')' }, g); pg.style.mixBlendMode = 'multiply';
    var q = himChart(pg), wm = el('circle', { cx: 1406, cy: 470, r: 200, fill: grad(df, [[0, '#ffb060', 0.5], [0.5, '#ff9a40', 0.25], [1, '#ff9a40', 0]]) }, g); wm.style.mixBlendMode = 'screen';
    return function (t) {
      show(pg, 0.92);
      q.draw(ss(M.chart - 1.6, M.chart + 0.6, t), ss(M.chart - 0.4, M.chart + 1.4, t), ss(M.sq, M.sq + 1.3, t), ss(M.sq - 0.3, M.sq + 0.8, t));
      show(wm, 0.55 * ss(M.t26 - 1.4, M.t26 + 0.2, t));
    };
  };
  /* 27 玻璃箱：反光掠过玻璃，秋千轻晃（灯的明暗在 glow 里） */
  FX.box = function (g, df) {
    var sw = strips(g, 'n05', [1228, 318, 1306, 606], 6);
    var z = el('g', { 'clip-path': clipRect(df, 266, 160, 1140, 628, 8) }, g), rf = lay(z, 'refl'); rf.style.mixBlendMode = 'screen';
    return function (t, c) {
      var i, a = 7.5 * Math.sin(t * 1.9) + 2 * Math.sin(t * 3.3 + 1), u = (t - (M.glass - 0.6)) / 4.2;
      for (i = 0; i < sw.length; i++) tf(sw[i], 'translate(' + f1(a * (sw[i]._y - 318) / 288) + ',0)');
      tf(rf, 'translate(' + f1(lerp(-620, 560, clamp(u))) + ',' + f1(lerp(60, -40, clamp(u))) + ')'); show(rf, u > 0 && u < 1 ? Math.sin(PI * u) : 0);
    };
  };
  /* 28 旅人：箱子里的高清近画（退远以后只留木框以内）、河上的光、飘落的樱花 */
  FX.traveler = function (g, df) {
    var q = R56[2] / W, tr = 'translate(' + R56[0] + ',' + R56[1] + ') scale(' + q + ')';
    var a = el('g', { transform: tr }, g), b = el('g', { transform: tr, 'clip-path': clipRect(df, 228, 106, 1203, 715, 10) }, g);
    pic(a, 'n05'); pic(b, 'n05');
    var gl = glints(26, function (r) { var y = 400 + 150 * r(); return [640 - (y - 400) * 0.35 + 150 * r(), y, 7 + 12 * r()]; }, '#ffe2a0', 43, 0.75)(g, df);
    var rn = SB.rng(64), ps = [], i, e;
    for (i = 0; i < 16; i++) { e = el('ellipse', { rx: 7, ry: 4.2, fill: '#ffd5dd', stroke: '#e9a3b5', 'stroke-width': 0.8 }, g); e._x = -60 + 620 * rn(); e._ph = rn(); e._v = 0.11 + 0.07 * rn(); e._w = 1.5 + 2 * rn(); e._s = 0.8 + 0.8 * rn(); ps.push(e); }
    return function (t, c) {
      show(a, ss(1.5, 2.1, c[2])); gl(t);
      for (var i = 0; i < ps.length; i++) {
        var e = ps[i], u = (t * e._v + e._ph) % 1;
        tf(e, 'translate(' + f1(e._x + 240 * u + 22 * Math.sin(t * e._w + i)) + ',' + f1(60 + 620 * u) + ') rotate(' + f1(60 * Math.sin(t * e._w * 0.7 + i)) + ') scale(' + r3(e._s) + ',' + r3(e._s * (0.4 + 0.6 * Math.abs(Math.cos(t * e._w + i)))) + ')');
        show(e, 0.9 * Math.min(1, u * 8) * (1 - ss(0.8, 1, u)));
      }
    };
  };
  /* 29 书页：旅人那幅整幅印在跨页上（正片叠底，纸的明暗和书脊的影子都留着） */
  FX.spread = function (g) {
    var e = pic(g, 'n06', [272, 93, 1127, 634]); e.style.mixBlendMode = 'multiply';
    return function (t) { show(e, 1); };
  };
  /* 39 幼树经历晴雨：阳光扫过，云影压下来，下一阵雨 */
  FX.weather = function (g, df) {
    var sun = el('circle', { cx: 1250, cy: 160, r: 620, fill: grad(df, [[0, '#fff3c0', 0.7], [0.4, '#ffe9a0', 0.3], [1, '#ffe9a0', 0]]) }, g); sun.style.mixBlendMode = 'screen';
    var dk = el('rect', { width: W, height: H, fill: '#6a7590' }, g); dk.style.mixBlendMode = 'multiply';
    var sg = el('g', { transform: 'rotate(10)' }, g), rn = SB.rng(12), ls = [], i, e;
    for (i = 0; i < 110; i++) { e = el('line', { x1: 0, y1: 0, x2: 0, y2: 44 + 40 * rn(), stroke: '#eef5ff', 'stroke-width': 2.2, 'stroke-linecap': 'round' }, sg); e._x = -100 + 1950 * rn(); e._y = 1300 * rn(); e._v = 1300 * (0.85 + 0.3 * rn()); ls.push(e); }
    return function (t) {
      var a = M.t39c, b = M.t39d, m = (a + b) / 2, r = ss(m - 0.5, m + 0.5, t);
      show(sun, 0.9 * (1 - r) * ss(a - 0.4, a + 0.5, t)); show(dk, 0.42 * r);
      for (var i = 0; i < ls.length; i++) { e = ls[i]; tf(e, 'translate(' + f1(e._x) + ',' + f1(((e._y + e._v * t) % 1300) - 320) + ')'); show(e, 0.5 * r); }
    };
  };
  /* 41–42 木桌：纸上的星图（其余星体压淡，只留火星、土星和赭红线）、圆心的种子、晃动的树影、水珠的高光；远画里积水中的云慢慢移动 */
  FX.table = function (g, df, s) {
    var ig = s.ig, pg = el('g', { transform: 'translate(836,470) scale(' + (280 / 380) + ')' }, ig); pg.style.mixBlendMode = 'multiply';
    var q = himChart(pg), seed = lay(ig, 'seed', 'png'), sh = lay(ig, 'shadow'); sh.style.mixBlendMode = 'multiply';
    var tw = twinkle([[1425, 162], [1468, 148], [1440, 196], [112, 152], [150, 178], [1500, 742], [120, 760], [1392, 120]], '#ffffff', 10, 5)(ig, df);
    var cz = el('g', { 'clip-path': 'url(#' + (function () { var id = 'cp' + (uid++), cp = el('clipPath', { id: id }, df); el('ellipse', { cx: 1452, cy: 497, rx: 74, ry: 54 }, cp); return id; })() + ')' }, g);
    var cf = grad(df, [[0, '#ffffff', 0.85], [0.6, '#ffffff', 0.4], [1, '#ffffff', 0]]), cl = [0, 1, 2].map(function (i) { return el('ellipse', { rx: 46 + 12 * i, ry: 20 + 4 * i, fill: cf }, cz); });
    var fl = twinkle([[300, 250], [620, 140], [1180, 160], [1500, 300], [1380, 760], [260, 700], [760, 830], [1080, 800], [160, 470]], '#fff4b0', 26, 9)(g, df);
    return function (t, c) {
      show(pg, 0.9);
      q.draw(ss(M.chart2, M.chart2 + 2.4, t), ss(M.chart2 + 1.2, M.chart2 + 3.0, t), ss(M.chart2 + 3.0, M.chart2 + 4.3, t), 1);
      show(seed, ss(M.t41 - 0.2, M.t41 + 0.6, t));
      tf(sh, 'translate(' + f1(10 * Math.sin(t * 0.9) + 4 * Math.sin(t * 2.1 + 1)) + ',' + f1(6 * Math.sin(t * 0.7 + 0.6)) + ') rotate(' + f1(0.9 * Math.sin(t * 0.8)) + ' 1500 0)'); show(sh, 0.85);
      tw(t); fl(t);
      for (var i = 0; i < cl.length; i++) { var u = ((t * 0.035 + i / 3) % 1); tf(cl[i], 'translate(' + f1(1360 + 190 * u) + ',' + f1(480 + 18 * i - 6) + ')'); show(cl[i], 0.8 * Math.sin(PI * u)); }
    };
  };

  /* ---------- 落果（近画 N08a 坐标）：第一集的枝、叶、苹果分层。风的钟一直走，落果的钟在悬停时停住 ----------
     local = t − (M.dropA − 2.4)：2.4 秒脱枝；脱枝后 0.26 秒（下移 72 像素）悬住，轻轻浮动；M.resume 续落，约 0.51 秒落到草地，弹两下；
     两片叶子在续落后 0.28、0.80 秒脱枝飘下。M.t45 之后苹果在她手里。 */
  var AP = { TW: [481, 198], PV: [601, 306], C: [605, 399], T_DROP: 2.4, HOV: 0.26, G: 1062.5, V0: 200, LAND: 451 };
  var T_A = M.dropA - AP.T_DROP, T_LAND = 0.5105;
  function gust(u) { return u <= 0 ? 0 : ss(0, 0.35, u) * Math.exp(-u / 1.25) * 1.3 + 0.36 * ss(0.25, 0.8, u) * Math.exp(-u / 1.5) * Math.sin(2 * PI * (u - 0.25) / 1.3); }
  function wind(t, delay, ph, per) {
    var u = t - delay, g = gust(u - 0.35) + 0.8 * gust(u + 6.9) + 0.7 * gust(u + 3.3) + 0.55 * gust(((u - 5.2) % 7.3 + 7.3) % 7.3) * (u > 5.2 ? 1 : 0);
    var rs = t - (M.resume - T_A); g += 0.9 * gust(rs + 0.25 - delay);                                 // 续落时再来一阵风
    return -(g + (0.1 + 0.12 * Math.min(1, g)) * Math.sin(2 * PI * t / (per || 1.7) + ph) + 0.04 * Math.sin(2 * PI * t / 0.63 + ph * 2.3));
  }
  function twigAngle(t) { var w = 2.3 * wind(t, 0.62, 1.1, 1.5); return t <= AP.T_DROP ? w : w + SB.key([[2.40, 0], [2.56, -9], [2.81, -2], [3.08, -5], [3.35, -4]], t); }
  function appleSway(t) { function sw(u) { return u <= 0 ? 0 : 8.5 * ss(0, 0.3, u) * Math.exp(-u / 1.2) * Math.sin(2 * PI * u / 1.15); } return sw(t - 1.25) + 0.75 * sw(t + 6.0) + 0.6 * sw(t + 2.4); }
  var LEAF = {
    'leaf-01': { pv: [570, 295], c: [494, 328], axis: 156.5, sway: 7.5, sgn: 1, delay: 0.72, t0: 2.68, t1: 5.55,
      keys: [[2.68, 0, 0], [3.0, -42, 36], [3.5, -150, 150], [4.0, -238, 300], [4.5, -262, 462], [5.0, -205, 622], [5.55, -120, 770]], spin: -70, ph: 0.15, flip: function (v) { return 1.35 * (0.25 * v + 0.75 * v * v); } },
    'leaf-02': { pv: [601, 305], c: [670, 283], axis: -17.7, sway: 9.5, sgn: -1, delay: 0.66, t0: 3.20, t1: 6.35,
      keys: [[3.20, 0, 0], [3.6, 30, 70], [4.0, 14, 188], [4.3, -22, 276], [4.5, -70, 262], [4.7, -122, 238], [5.0, -178, 300], [5.4, -220, 452], [5.9, -238, 640], [6.35, -258, 810]], spin: 58, ph: 0.6, flip: function (v, t) { return 0.35 * v + 1.75 * ss(4.55, 6.35, t); } }
  };
  function leafSway(q, t) { return q.sgn * q.sway * wind(t, q.delay, q.sgn > 0 ? 0.3 : 2.1, q.sgn > 0 ? 1.45 : 1.15) * -0.9; }
  function cr(ks, t) {                                   // 过各关键点的平滑曲线
    var n = ks.length; if (t <= ks[0][0]) return [ks[0][1], ks[0][2]]; if (t >= ks[n - 1][0]) return [ks[n - 1][1], ks[n - 1][2]];
    var i = 1; while (t > ks[i][0]) i++;
    var p0 = ks[Math.max(0, i - 2)], p1 = ks[i - 1], p2 = ks[i], p3 = ks[Math.min(n - 1, i + 1)], u = (t - p1[0]) / (p2[0] - p1[0]), o = [];
    for (var k = 1; k <= 2; k++) {
      var m1 = (p2[k] - p0[k]) / Math.max(1e-6, p2[0] - p0[0]) * (p2[0] - p1[0]), m2 = (p3[k] - p1[k]) / Math.max(1e-6, p3[0] - p1[0]) * (p2[0] - p1[0]), u2 = u * u, u3 = u2 * u;
      o.push((2 * u3 - 3 * u2 + 1) * p1[k] + (u3 - 2 * u2 + u) * m1 + (-2 * u3 + 3 * u2) * p2[k] + (u3 - u2) * m2);
    }
    return o;
  }
  FX.apple = function (g, df, s) {
    var ig = s.ig, q = {}, RS = M.resume - T_A;                                         // RS：续落那一刻的风钟
    var ch = lay(ig, 'ch03'), held = pic(ig, 'ap-apple', [886, 604, 29, 33], 'png');
    q.tw = el('g', {}, ig); lay(q.tw, 'ap-twig', 'png');
    q.leaf = Object.keys(LEAF).map(function (nm) {
      var o = { q: LEAF[nm] }, d = o.q; o.hang = el('g', {}, q.tw); lay(o.hang, 'ap-' + nm, 'png');
      o.fly = el('g', {}, ig); o.pose = el('g', {}, o.fly); o.im = lay(o.pose, 'ap-' + nm, 'png');
      d.wt = RS + (d.t0 - AP.T_DROP - AP.HOV);                                           // 这片叶子脱枝那一刻的风钟
      var th = twigAngle(d.wt), sw = leafSway(d, d.wt);
      o.c0 = rotPt(rotPt(d.c, sw, d.pv), th, AP.TW); o.ax0 = d.axis + sw + th; tf(o.pose, rot(th, AP.TW) + ' ' + rot(sw, d.pv));
      return o;
    });
    q.hang = el('g', {}, q.tw); lay(q.hang, 'ap-apple', 'png');
    var th0 = twigAngle(AP.T_DROP), sw0 = appleSway(AP.T_DROP); q.c0 = rotPt(rotPt(AP.C, sw0, AP.PV), th0, AP.TW);
    q.free = el('g', {}, ig); var ap = el('g', {}, q.free); lay(ap, 'ap-apple', 'png'); tf(ap, rot(th0, AP.TW) + ' ' + rot(sw0, AP.PV));
    q.shd = el('ellipse', { cx: q.c0[0] + 8, cy: q.c0[1] + AP.LAND + 60, rx: 62, ry: 12, fill: '#050a18', 'fill-opacity': 0.45 }, ig); ig.insertBefore(q.shd, q.free);
    return function (t) {
      var w = t - T_A, i, o, d, u, v, dy, dx = 0, ro, tau;
      tf(q.tw, rot(twigAngle(w), AP.TW));
      /* 苹果 */
      var mode = t >= M.t45 - 0.7 ? 'held' : w <= AP.T_DROP ? 'hang' : 'free';
      show(q.hang, mode === 'hang' ? 1 : 0); show(q.free, mode === 'free' ? 1 : 0); show(held, mode === 'held' ? 1 : 0);
      if (mode === 'hang') tf(q.hang, rot(appleSway(w), AP.PV));
      dy = 0; ro = 0;
      if (mode === 'free') {
        tau = w - AP.T_DROP;
        if (t < M.resume) { u = Math.min(tau, AP.HOV) / 0.8; dy = 680 * u * u; ro = 8 * u; if (tau > AP.HOV) { dy += 3.2 * Math.sin((tau - AP.HOV) * 1.9) * ss(0, 0.8, tau - AP.HOV); ro += 1.2 * Math.sin((tau - AP.HOV) * 1.3); } }
        else {
          tau = t - M.resume; dy = 71.8 + AP.V0 * tau + AP.G * tau * tau; ro = 2.6 + 26 * tau;
          if (tau > T_LAND) {
            v = tau - T_LAND; dy = AP.LAND; ro = 2.6 + 26 * T_LAND + 30 * ss(0, 0.9, v); dx = 16 * ss(0, 0.9, v);
            if (v < 0.36) { u = v / 0.36; dy -= 38 * 4 * u * (1 - u); } else if (v < 0.58) { u = (v - 0.36) / 0.22; dy -= 12 * 4 * u * (1 - u); }
          }
        }
        tf(q.free, 'translate(' + f1(dx) + ',' + f1(dy) + ') ' + rot(ro, q.c0));
      }
      show(q.shd, mode === 'free' && t >= M.resume ? 0.9 * ss(AP.LAND - 220, AP.LAND, dy) : 0); if (mode === 'free') q.shd.setAttribute('cx', f1(q.c0[0] + 8 + dx));
      /* 两片叶：挂着时随风摆；续落后脱枝，飘下来 */
      for (i = 0; i < q.leaf.length; i++) {
        o = q.leaf[i]; d = o.q;
        if (w <= d.wt) { tf(o.hang, rot(leafSway(d, w), d.pv)); show(o.hang, 1); show(o.fly, 0); continue; }
        var fc = d.t0 + (w - d.wt); v = clamp((fc - d.t0) / (d.t1 - d.t0)); var p = cr(d.keys, fc);
        var spin = d.spin * (0.3 * v + 0.7 * ss(0, 1, v)), phi = 2 * PI * d.flip(v, fc) + d.ph, cs = Math.cos(phi), sc = (cs < 0 ? -1 : 1) * Math.max(0.2, Math.abs(cs)), c = o.c0, ax = o.ax0 + spin;
        tf(o.fly, 'translate(' + f1(p[0]) + ',' + f1(p[1] * 0.78) + ') rotate(' + r3(ax) + ' ' + f1(c[0]) + ' ' + f1(c[1]) + ') translate(' + f1(c[0]) + ',' + f1(c[1]) + ') scale(1,' + r3(sc) + ') translate(' + f1(-c[0]) + ',' + f1(-c[1]) + ') rotate(' + r3(-o.ax0) + ' ' + f1(c[0]) + ' ' + f1(c[1]) + ')');
        show(o.hang, 0); show(o.fly, v >= 1 ? 0 : 1 - ss(0.86, 1, v));
      }
    };
  };
  /* 33–45 远画的夜空：平时只有原画里的星和灯火在闪；片尾（M.t45 以后）余晖收去、星一颗颗亮、灯火渐亮、淡金的星图线 */
  FX.sky8 = function (g, df, s) {
    function sky(p) { return !(p[0] > R8[0] - 6 && p[0] < R8[0] + R8[2] + 6 && p[1] > R8[1] - 6 && p[1] < R8[1] + R8[3] + 6) && Math.pow((p[0] - 800) / 520, 2) + Math.pow((p[1] - 350) / 270, 2) > 1; }
    var st = twinkle(SP.n08b.s.filter(sky), '#cfe0ff', 8, 11)(g, df), wa = twinkle(SP.n08b.w.filter(sky), '#ffd98a', 10, 23, function (t) { return 0.55 + 0.45 * ss(M.stars, M.lines + 1, t); })(g, df);
    var isw = twinkle(SP.n08a.w, '#ffd98a', 11, 29)(s.ig, df);
    if (s.n !== '45') return function (t) { st(t); wa(t); isw(t); };
    var dusk = el('rect', { x: 0, y: 560, width: W, height: 130, fill: lgrad(df, [[0, '#16284a', 0], [0.6, '#16284a', 0.8], [1, '#16284a', 0]], { x1: 0, y1: 0, x2: 0, y2: 1 }) }, g); dusk.style.mixBlendMode = 'multiply';
    var night = el('rect', { width: W, height: H, fill: '#8088b8' }, g); night.style.mixBlendMode = 'multiply';
    /* 新亮起来的星：避开树冠 */
    var rn = SB.rng(2026), f = grad(df, [[0, '#ffffff', 1], [0.3, '#cfe0ff', 0.8], [1, '#cfe0ff', 0]]), ns = [], i, e, x, y, n = 0;
    while (ns.length < 150 && n++ < 3000) {
      x = 20 + 1632 * rn(); y = 12 + 520 * rn();
      if (Math.pow((x - 800) / 500, 2) + Math.pow((y - 350) / 250, 2) < 1) continue;
      e = el('circle', { cx: f1(x), cy: f1(y), r: f1(3 + 6 * rn() * rn()), fill: f }, g); e.style.mixBlendMode = 'screen'; e._t = M.stars + 6.5 * rn() * (0.4 + 0.6 * y / 530); e._w = 1.2 + 2.4 * rn(); e._ph = 6.28 * rn(); ns.push(e);
    }
    /* 星图线：以树下的她为圆心，天穹上半个星图的圆环、十二分的界线和几条相位线，淡金色，一笔笔画出来 */
    var lg = el('g', { opacity: 0.6 }, g), GOLD = '#f0d48a', CX = 836, CY = 650, R1 = 620, R2 = 560, ls = [], pts = [], a;
    function P(r, deg) { var q = deg * PI / 180; return [CX + r * Math.cos(q), CY - r * Math.sin(q)]; }
    function arc(r, w) { var p0 = P(r, 8), p1 = P(r, 172); return SB.ink(lg, 'M' + f1(p0[0]) + ',' + f1(p0[1]) + 'A' + r + ',' + r + ' 0 0 0 ' + f1(p1[0]) + ',' + f1(p1[1]), { w: w, c: GOLD }); }
    ls.push([arc(R1, 2.6), 0, 2.4]); ls.push([arc(R2, 1.8), 0.4, 2.4]);
    for (a = 15; a <= 165; a += 30) { var u0 = P(R2, a), u1 = P(R1, a); ls.push([SB.ink(lg, 'M' + f1(u0[0]) + ',' + f1(u0[1]) + 'L' + f1(u1[0]) + ',' + f1(u1[1]), { w: 1.8, c: GOLD }), 1.2 + (a - 15) / 150, 0.5]); }
    [[24, 114], [52, 142], [24, 142], [80, 160], [38, 98]].forEach(function (q, i) {
      var p0 = P(R2, q[0]), p1 = P(R2, q[1]); pts.push(p0, p1);
      ls.push([SB.ink(lg, 'M' + f1(p0[0]) + ',' + f1(p0[1]) + 'L' + f1(p1[0]) + ',' + f1(p1[1]), { w: 1.6, c: GOLD, o: 0.8 }), 2.2 + i * 0.5, 1.3]);
    });
    var bs = pts.map(function (p) { var e = el('circle', { cx: f1(p[0]), cy: f1(p[1]), r: 12, fill: grad(df, [[0, '#ffffff', 1], [0.35, '#ffe9b0', 0.8], [1, '#ffe9b0', 0]]) }, g); e.style.mixBlendMode = 'screen'; return e; });
    return function (t) {
      var i, e, v;
      st(t); wa(t); isw(t);
      show(dusk, 0.7 * ss(M.t45 + 0.5, M.stars + 2, t)); show(night, 0.42 * ss(M.pull8, M.lines, t));
      for (i = 0; i < ns.length; i++) { e = ns[i]; v = 0.5 + 0.5 * Math.sin(t * e._w + e._ph); show(e, ss(e._t, e._t + 1.2, t) * (0.25 + 0.75 * v * v)); }
      for (i = 0; i < ls.length; i++) SB.drawTo(ls[i][0], ss(M.lines + ls[i][1], M.lines + ls[i][1] + ls[i][2], t));
      for (i = 0; i < bs.length; i++) show(bs[i], ss(M.lines + 2.0 + i * 0.2, M.lines + 3.0 + i * 0.2, t) * (0.7 + 0.3 * Math.sin(t * 2 + i)));
    };
  };

  /* 镜头：位置和倍数一起变时，位置跟着 1/倍数 走（等于绕着画面上的一个点推拉），长拉远才不会先甩出去再回来 */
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
      if (s.inner) { var r = s.inner.rect; s.ig = el('g', { transform: 'translate(' + r[0] + ',' + r[1] + ') scale(' + (r[2] / W) + ')' }, s.cg); pic(s.ig, s.inner.img); }
      var og = el('g', {}, s.cg);
      s.dr = (s.fx || []).map(function (k) { return FX[k](og, df, s); });
      if (s.glow) s.gl = buildGlow(og, df, s.glow);
      [s.img, s.inner && s.inner.img].forEach(function (nm) { if (nm && !seen[nm]) { seen[nm] = 1; (new Image()).src = 'img/' + nm + '.jpg' + V; } });
    });
    /* 片尾：收暗，字卡 */
    G.dark = el('rect', { width: 1920, height: 1080, fill: '#070b16' }, svg);
    G.card = el('g', {}, svg);
    el('text', { x: 960, y: 520, 'text-anchor': 'middle', 'font-size': 46, fill: '#cdbf9c', 'letter-spacing': 14, text: '下集' }, G.card);
    el('line', { x1: 880, y1: 556, x2: 1040, y2: 556, stroke: '#cdbf9c', 'stroke-width': 1.6, 'stroke-opacity': 0.6 }, G.card);
    el('text', { x: 960, y: 640, 'text-anchor': 'middle', 'font-size': 68, fill: '#f0e6cc', 'letter-spacing': 8, text: '星图中的内在世界与外在世界' }, G.card);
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
    /* 这一幕开头不亮起（接第五幕的河景）；结尾是一集的结尾：收暗，出字卡 */
    show(G.dark, ss(M.dark, M.card + 0.6, t));
    show(G.card, ss(M.card + 0.4, M.card + 1.6, t));
  };
})();
