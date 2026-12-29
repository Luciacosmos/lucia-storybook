/* 第二集第三幕 · 心灵与身体　有配音
   十四张新原画和四张旧原画整张原样使用，只动镜头（推拉、平移）和叠化，放大不超过 1.5 倍。程序加上去的：
   ① 03–05、13 书页（P01，build/p01.py 画的一页竖长的书页，栅格成两倍大的 img/p01.jpg）：三组标线依旁白一组一组画出来；
   ② 15 苹果树旁的高度标线（树梢 y≈104、树根 y≈596，标在 x=640）；
   ③ 想象和记忆的画面（09–12、16、19）四周一圈暖色的薄雾（屏幕坐标，不跟镜头）——和第二幕的梦一样，让人看得出「这是心里的」；
   ④ 窗边的午后：窗光很慢的明暗（树影在动），只是光，原画像素不改；
   ⑤ 20 下眼睑那一线泪光慢慢亮起来；21 心跳（镜头极轻的一下一下）、掌心的一点湿光、提灯的火；
   ⑥ 28、29 提灯的火；32、33 炉火（照第二幕）；
   ⑦ 22→23、25→26 两次伸手：N07、N08 同原点、同一组镜头，直接换画（N08 是在 N07 上局部改的，人物以外的像素一样）；
   ⑧ 34→35：N13 指尖特写按苹果对位接 N08，再一路退到 N11 整幅。N11 是 N08 向外扩画的：
      N08 缩到 0.6 倍放在 N11 的 (111.7,178) 上（实测，和原画说明一致），所以这一段是一个连续的镜头——
      N11 垫底、N08 原样叠在它自己的位置上，推近时看到的是 N08 的清晰像素。
   每一帧只由时间 t 算出来：暂停、拖动、重播、跳到任意一秒，都和从头播到那里一样。
   原画坐标 1672×941；书页 1672×1640。镜头关键帧 [时刻, 中心x, 中心y, 倍数]，贴边时自动收回来。 */
(function () {
  'use strict';
  var SB = window.SB, el = SB.el, ss = SB.ss, clamp = SB.clamp, tf = SB.tf, f1 = SB.f1, PI = Math.PI, key = SB.key, lerp = SB.lerp;
  var TL = window.TIMELINE, W = 1672, H = 941, K = 1920 / W, G = {}, V = '?v=1';   // 换了原画就把 V 加一，免得浏览器还用旧图
  function L(k) { return TL.shots[k - 1]; }                       // 第 k 句旁白：n0 n1 录音起止，s0 s1 人声起止
  function C(k, j) { return L(k).cues[j].t0; }                    // 第 k 句的第 j 条字幕什么时候出（j 从 0 数）
  function X(k) { return (L(k - 1).s1 + L(k).s0) / 2; }           // 第 k 句之前的换画时刻（前后两句人声的正中）
  function full(t) { return [t, 836, 470.5, 1.0]; }
  var INK = '#1E2A45', GOLD = '#B07A1E', NIGHT = '#0d1424';

  /* ---------- 光：[x, y, 半径, 亮度, 起伏, 周期秒, 相位, 颜色, 跳动] ---------- */
  var MOONG = [1475, 192, 150, 0.2, 0.13, 4.6, 2 * PI * (TL.prev || 0) / 4.6];        // 月光：相位接着第二幕末尾，换幕时不跳
  var SUN1 = [[560, 300, 330, 0.05, 0.07, 6.3, 0, '#ffd590'], [1230, 610, 420, 0.04, 0.06, 7.9, 1.2, '#ffcf80']];      // N01：眼皮上的光、右边的空桌面
  var SUN3 = [[900, 640, 460, 0.035, 0.05, 7.4, 0.5, '#ffcf80'], [1250, 330, 380, 0.03, 0.04, 9.1, 2, '#ffe0a0']];      // N03 / N04：桌面、窗
  var SUN7 = [[1180, 660, 480, 0.04, 0.055, 7.1, 0.8, '#ffcf80'], [1150, 300, 400, 0.03, 0.04, 9.3, 2.4, '#ffe0a0']];   // N07 / N08
  var SUN13 = [[1000, 560, 620, 0.04, 0.05, 6.9, 0.3, '#ffcf80']];
  var SUN5 = [[900, 300, 520, 0.04, 0.05, 7.3, 0, '#ffd590']];
  var SUN11 = [[1000, 700, 520, 0.035, 0.05, 7.1, 0.8, '#ffcf80'], [1100, 330, 520, 0.03, 0.04, 9.3, 2.4, '#ffe0a0']];
  var LAMP6 = [[1462, 575, 150, 0.22, 0.07, 2.1, 0, '#ffd98a', 0.06], [1440, 560, 420, 0.07, 0.03, 2.3, 0.4, '#ffcf80', 0.025]];
  var LAMP9 = [[980, 412, 120, 0.22, 0.07, 2.2, 0, '#ffd98a', 0.06], [960, 430, 380, 0.07, 0.03, 2.4, 0.6, '#ffcf80', 0.025]];
  var LAMP10 = [[352, 560, 190, 0.20, 0.06, 2.1, 0, '#ffd98a', 0.06], [560, 470, 640, 0.07, 0.03, 2.3, 0.5, '#ffcf80', 0.025]];
  var FIRE5 = [[-40, 480, 760, 0.10, 0.03, 2.1, 0, '#ff9a40', 0.035]];
  var FIRE11 = [[0, 380, 700, 0.08, 0.03, 2.4, 0, '#ff9a40', 0.025]];

  /* ---------- 几个要对在旁白上的时刻 ---------- */
  var R1 = C(15, 2), R2 = C(17, 2);                               // 两次伸手：换画
  var CUT = C(12, 1);                                             // 切苹果 → 先疼了（「不小心割伤了手指」）
  var J = C(25, 1);                                               // 指尖特写 → N08（开始往后退）
  var E0 = L(25).s1 + 0.2, E1 = L(26).s1 + 2.2;                   // N08 整幅；N11 整幅
  /* 34：两幅的苹果对在屏幕同一点。N08 果心 (1220,620)、N13 果心 (1050,431)（量的是红色的包围盒），大小差三倍，
     所以换画时两幅都在往后退，像镜头向后跳了一步。 */
  var WK = 0.6, WX = 111.7, WY = 178;                             // N08 在 N11 里：缩 0.6，左上角 (111.7,178)
  function w8(c) { return [c[0], WX + WK * c[1], WY + WK * c[2], c[3] / WK]; }    // N08 坐标的镜头 → N11 坐标
  var REACH = [full(X(15) - 0.7), full(L(15).s0 + 0.3), [R1 - 0.1, 866, 492, 1.07], [X(16), 900, 505, 1.13], [X(16) + 0.7, 905, 507, 1.14]];
  var AGAIN = [[X(17) - 0.7, 640, 330, 1.42], [C(17, 1) + 0.3, 640, 335, 1.45], [C(17, 1) + 2.3, 660, 575, 1.45], [R2 - 0.15, 836, 470.5, 1.0],
    [X(18) + 0.2, 880, 495, 1.08], [X(18) + 0.9, 884, 497, 1.09]];

  /* ---------- 镜头表（分镜 35 个画面；同一张原画连着用的写成一条） ---------- */
  var SHOTS = [
    { n: '01–02', img: 'a02', t0: 0, fade: 0, glow: [MOONG], cam: [                                         // 01 接第二幕末帧（整幅，不重起）→「两种」把视线带向手心 → 02 苹果贴着指腹
      full(0), full(C(1, 1) - 0.2), [L(1).s1 + 0.4, 800, 545, 1.2], [L(2).s0, 804, 550, 1.22], [X(3) + 0.3, 815, 566, 1.42]] },
    { n: '03–05', img: 'p01', kind: 'p01', w: 1672, h: 1640, t0: X(3), fade: 1.3, cam: [                    // 03 书页：正面、侧面、卡钳 → 04 顺着果蒂往下到剖面 → 05 移向右下角的小块
      [X(3) - 0.65, 720, 430, 1.22], [C(3, 1) + 0.3, 836, 470.5, 1.0], [L(3).s1, 836, 478, 1.03], [X(4) - 0.5, 836, 480, 1.035],
      [C(4, 0) + 1.5, 620, 1238, 1.35], [C(4, 1) - 0.1, 622, 1238, 1.36], [C(4, 2) - 0.2, 1053, 1245, 1.36], [C(4, 3) + 1.6, 1115, 1300, 1.5], [X(5) + 0.7, 1115, 1302, 1.5]] },
    { n: '06–08', img: 'n01', t0: X(5), fade: 1.3, glow: SUN1, cam: [                                       // 06 右边的空桌面 → 她闭着的眼睛；07 拉开，看见窗；08 再慢慢回到她的脸
      [X(5) - 0.65, 1115, 610, 1.5], [L(5).s0 + 0.2, 1115, 610, 1.5], [L(5).s1 + 0.9, 640, 320, 1.38], [L(6).s0 + 0.4, 640, 320, 1.38],
      full(C(6, 1) + 0.8), full(L(7).s0), [C(7, 1) + 0.7, 610, 310, 1.3]] },
    { n: '09', img: 'n12', t0: C(7, 1), fade: 1.3, mind: 1, cam: [                                          // 09 想象出一颗苹果（枝头）→ 叶子的空隙里远处也有红点
      [C(7, 1) - 0.65, 620, 420, 1.3], [C(7, 1) + 1.6, 640, 425, 1.25], [C(7, 2) + 0.5, 1000, 470, 1.18]] },
    { n: '10', img: 'n02', t0: C(7, 2), fade: 1.0, mind: 1, cam: [                                          // 10 从未去过的果园（整幅，沿小径慢慢走进去）
      full(C(7, 2) - 0.5), [C(7, 3) + 0.6, 900, 470, 1.1]] },
    { n: '11–12', img: 'a03', t0: C(7, 3), fade: 1.2, mind: 1, cam: [                                       // 11 回忆许多年前（小女孩和外婆）→ 12 退回整幅：多大的空间？
      [C(7, 3) - 0.6, 780, 380, 1.45], [C(7, 5) + 0.5, 790, 390, 1.36], [L(7).s1 + 0.6, 800, 410, 1.25], [C(8, 1), 810, 420, 1.2], full(L(8).s1 + 0.2), full(X(9) + 0.7)] },
    { n: '13', img: 'p01', kind: 'p01', w: 1672, h: 1640, still: 1, t0: X(9), fade: 1.3, cam: [             // 13 两半之间那道纸白
      [X(9) - 0.65, 560, 1205, 1.85], [C(9, 1) + 0.4, 560, 1205, 2.0]] },
    { n: '14', img: 'n01', t0: C(9, 1), fade: 0.9, glow: SUN1, cam: [                                       // 14 念头没有切口（还是那张安静的脸）
      [C(9, 1) - 0.45, 600, 310, 1.36], [X(10) + 0.7, 590, 305, 1.44]] },
    { n: '15', img: 'n02', kind: 'tree', t0: X(10), fade: 1.3, cam: [                                       // 15 测量一棵苹果树的高度（从根看到梢，旁边一根标线）
      [X(10) - 0.65, 520, 500, 1.36], [L(10).s0 + 0.3, 520, 500, 1.36], [C(10, 1) - 0.2, 520, 345, 1.36], [C(10, 2) + 0.5, 560, 400, 1.22]] },
    { n: '16', img: 'n14', t0: C(10, 2), fade: 1.1, mind: 1, cam: [                                         // 16 一段记忆的宽度、一种悲伤的体积（外婆和小女孩，走近了看）
      [C(10, 2) - 0.55, 800, 420, 1.0], [X(11) + 0.7, 790, 410, 1.1]] },
    { n: '17', img: 'n03', t0: X(11), fade: 1.4, glow: SUN3, cam: [                                         // 17 她的脸 → 袖口 → 扶苹果的手 → 整幅：桌上有两颗果子
      [X(11) - 0.7, 620, 330, 1.38], [C(11, 1) + 0.6, 620, 330, 1.38], [C(11, 2) + 0.2, 800, 545, 1.38], [C(11, 3) + 0.3, 880, 540, 1.3], full(L(11).s1 + 0.3), full(CUT + 1)] },
    { n: '18', img: 'n04', t0: CUT, fade: 0.35, glow: SUN3, cam: [                                          // 18 先疼了（同机位直接换画：手已经缩回来）→ 手 → 眉间
      full(CUT - 0.2), full(CUT + 0.9), [C(12, 2) + 0.2, 600, 440, 1.42], [L(12).s1 + 0.6, 610, 320, 1.45], [X(13) + 0.6, 610, 318, 1.46]] },
    { n: '19', img: 'n14', t0: X(13), fade: 1.2, mind: 1, cam: [                                            // 19 一位已经离世的亲人（从孩子移到外婆）
      [X(13) - 0.6, 660, 400, 1.3], [L(13).s0 + 0.3, 660, 400, 1.3], [C(13, 1) + 0.5, 1010, 345, 1.3]] },
    { n: '20', img: 'n05', kind: 'tear', t0: C(13, 1), fade: 1.1, glow: SUN5, cam: [                        // 20 眼眶里（泪还没有落下）
      [C(13, 1) - 0.55, 880, 420, 1.0], [X(14) + 0.7, 930, 380, 1.14]] },
    { n: '21', img: 'n06', kind: 'fear', t0: X(14), fade: 1.3, glow: LAMP6, cam: [                          // 21 夜路上回头：脸 → 按着胸口的手 → 掌心
      [X(14) - 0.65, 790, 330, 1.3], [C(14, 1) - 0.3, 800, 345, 1.3], [C(14, 2) - 0.5, 840, 470, 1.38], [L(14).s1 + 0.5, 1180, 520, 1.42], [X(15) + 0.7, 1185, 522, 1.44]] },
    { n: '22', img: 'n07', t0: X(15), fade: 1.4, glow: SUN7, cam: REACH },                                   // 22 手还没有动
    { n: '23', img: 'n08', t0: R1, fade: 0.3, glow: SUN7, cam: REACH },                                      // 23 手臂便伸了出去（同原点、同镜头，直接换画）
    { n: '24', img: 'n13', t0: X(16), fade: 1.0, glow: SUN13, cam: [                                         // 24 指腹与果皮之间还透着一线桌面
      full(X(16) - 0.5), [L(16).s1 + 0.6, 880, 420, 1.13], [X(17) + 0.7, 884, 420, 1.14]] },
    { n: '25', img: 'n07', t0: X(17), fade: 1.4, glow: SUN7, cam: AGAIN },                                   // 25 再看一次：「念头」看她的眼睛，「重量」落向压在桌沿的手腕
    { n: '26', img: 'n08', t0: R2, fade: 0.3, glow: SUN7, cam: AGAIN },                                      // 26 运动起来（肩膀向前，肘部展开，手离开桌面）
    { n: '27', img: 'n04', t0: X(18), fade: 0.6, glow: SUN3, cam: [                                          // 27 反过来：缩回的手 → 她的脸
      [X(18) - 0.3, 600, 455, 1.45], [C(18, 1) + 0.6, 600, 455, 1.45], [C(18, 2) + 2.2, 615, 315, 1.42], [X(19) + 0.7, 618, 312, 1.44]] },
    { n: '28', img: 'n09', t0: X(19), fade: 1.5, glow: LAMP9, cam: [                                         // 28 水手与船：先看人和整条船，再顺他的目光往下
      full(X(19) - 0.75), full(C(19, 1)), [L(19).s1 + 0.3, 850, 440, 1.3], [X(20) + 0.6, 855, 445, 1.32]] },
    { n: '29', img: 'n10', t0: X(20), fade: 1.2, glow: LAMP10, cam: [                                        // 29 看见破损（提灯 → 裂口）
      [X(20) - 0.6, 700, 480, 1.0], [C(20, 1), 720, 470, 1.04], [L(20).s1 + 0.2, 820, 440, 1.3], [X(21) + 0.4, 822, 440, 1.31]] },
    { n: '30–31', img: 'n04', t0: X(21), fade: 0.5, glow: SUN3, cam: [                                       // 30 她先疼了（脸）→ 退开看护住的手 → 31 放回整幅，让这个姿势完整地留一会儿
      [X(21) - 0.25, 612, 300, 1.45], [C(21, 1) + 0.4, 612, 300, 1.45], [L(21).s1 + 0.4, 610, 390, 1.3], [L(22).s0 + 0.2, 612, 395, 1.28], full(C(22, 2) + 0.3), [X(23) + 0.8, 836, 462, 1.04]] },
    { n: '32', img: 'a05', t0: X(23), fade: 1.6, glow: FIRE5, cam: [                                         // 32 笛卡尔依然认为（沿纸面往上看）
      [X(23) - 0.8, 823, 590, 1.36], [C(23, 1) + 0.2, 823, 585, 1.36], [L(23).s1 + 0.2, 805, 345, 1.26], [X(24) + 0.7, 805, 342, 1.27]] },
    { n: '33', img: 'a11', t0: X(24), fade: 1.4, glow: FIRE11, cam: [                                        // 33 「心物二元论」（火光里他的脸）
      full(X(24) - 0.7), [X(25) + 0.6, 820, 450, 1.07]] },
    { n: '34a', img: 'n13', t0: X(25), fade: 1.4, glow: SUN13, cam: [                                        // 34 回到那只快要碰到苹果的手（指尖起幅，往后退）
      [X(25) - 0.7, 884, 420, 1.14], [L(25).s0 + 0.4, 884, 420, 1.14], [J - 0.35, 846, 448, 1.05], [J + 0.5, 846, 448, 1.05]] },
    { n: '34b–35', img: 'n11', kind: 'wide', t0: J, fade: 0.6, glow: SUN11, cam: [                           // 34 N08（苹果对位）→ 连续退到 35 N11 整幅：人物、窗、窗外的河湾
      w8([J - 0.5, 1077, 627, 1.5]), w8([J + 0.35, 1077, 627, 1.5]), w8([E0, 836, 470.5, 1.0]), full(E1), full(TL.dur)] }
  ];
  var MIND = [[C(7, 1), X(9)], [C(10, 2), X(11)], [X(13), C(13, 1)]];   // 想象和记忆的画面：四周起一圈薄雾

  /* ---------- 光 ---------- */
  var glowN = 0;
  function buildGlow(g, df, list) {
    return list.map(function (q) {
      var id = 'gl' + (glowN++), c = q[7] || '#ffdf9a', rg = el('radialGradient', { id: id }, df);
      el('stop', { offset: 0, 'stop-color': c, 'stop-opacity': 1 }, rg); el('stop', { offset: 0.45, 'stop-color': c, 'stop-opacity': 0.42 }, rg); el('stop', { offset: 1, 'stop-color': c, 'stop-opacity': 0 }, rg);
      var e = el('circle', { cx: q[0], cy: q[1], r: q[2], fill: 'url(#' + id + ')' }, g); e.style.mixBlendMode = 'screen'; e._q = q; return e;
    });
  }
  function drawGlow(list, t) {
    for (var j = 0; j < list.length; j++) {
      var e = list[j], q = e._q, fl = q[8] ? q[8] * (Math.sin(t * 7.3 + q[6]) + 0.6 * Math.sin(t * 11.9 + 1.3 + q[6])) : 0;
      SB.show(e, q[3] + q[4] * (0.7 * Math.sin(2 * PI * t / q[5] + q[6]) + 0.3 * Math.sin(2 * PI * t / (q[5] * 0.37) + 2 * q[6])) + fl);
    }
  }

  /* ---------- 03–05：书页上的三组标线（页面坐标，和 build/p01.py 里的数一致） ---------- */
  function buildMarks(g) {
    var q = {}, o = { c: GOLD, w: 5.5 };
    q.h = [SB.ink(g, 'M233,584 V251', o), SB.ink(g, 'M217,584 H249', o), SB.ink(g, 'M217,251 H249', o)];
    q.w = [SB.ink(g, 'M295,654 H645', o), SB.ink(g, 'M295,638 V670', o), SB.ink(g, 'M645,638 V670', o)];
    q.d = [SB.ink(g, 'M810,654 H1116', o), SB.ink(g, 'M810,638 V670', o), SB.ink(g, 'M1116,638 V670', o)];
    return q;
  }
  function drawMark(m, a, t) { SB.drawTo(m[1], ss(a - 0.1, a + 0.15, t)); SB.drawTo(m[0], ss(a, a + 0.75, t)); SB.drawTo(m[2], ss(a + 0.65, a + 0.9, t)); }
  function drawMarks(q, t) { drawMark(q.h, C(3, 2) + 0.1, t); drawMark(q.w, C(3, 3) - 0.1, t); drawMark(q.d, C(3, 4) + 0.15, t); }

  /* ---------- 15：树高标线（原画坐标）。深色的底线上压一条亮线，远山前面也看得清 ---------- */
  var TX = 640, TY0 = 596, TY1 = 104;
  function buildTree(g) {
    var q = { g: el('g', {}, g) }, z = q.g;
    function two(d) { return [SB.ink(z, d, { c: INK, w: 10, o: 0.85 }), SB.ink(z, d, { c: '#F3D27A', w: 5 })]; }
    q.ln = two('M' + TX + ',' + TY0 + ' V' + TY1); q.c0 = two('M' + (TX - 26) + ',' + TY0 + ' H' + (TX + 26)); q.c1 = two('M' + (TX - 26) + ',' + TY1 + ' H' + (TX + 26));
    q.g0 = el('path', { d: 'M470,' + TY0 + ' H' + (TX - 34), fill: 'none', stroke: '#F3D27A', 'stroke-width': 3, 'stroke-dasharray': '4 12', 'stroke-linecap': 'round', 'stroke-opacity': 0.9 }, z);
    q.g1 = el('path', { d: 'M400,' + TY1 + ' H' + (TX - 34), fill: 'none', stroke: INK, 'stroke-width': 3, 'stroke-dasharray': '4 12', 'stroke-linecap': 'round', 'stroke-opacity': 0.75 }, z);
    return q;
  }
  function drawTree(q, t) {
    var a = L(10).s0 + 0.5, b = C(10, 1) - 0.3, i, p = ss(a + 0.2, b, t);
    SB.show(q.g, 1 - ss(C(10, 2) - 0.9, C(10, 2) - 0.2, t));
    for (i = 0; i < 2; i++) { SB.drawTo(q.c0[i], ss(a, a + 0.3, t)); SB.drawTo(q.ln[i], p); SB.drawTo(q.c1[i], ss(b - 0.1, b + 0.25, t)); }
    SB.show(q.g0, ss(a - 0.2, a + 0.3, t)); SB.show(q.g1, ss(b - 0.3, b + 0.3, t));
  }

  /* ---------- 20：下眼睑的一线泪光，「渐渐涌出」时慢慢亮起来 ---------- */
  function buildTear(g, df) {
    var rg = el('radialGradient', { id: 'tearg' }, df);
    el('stop', { offset: 0, 'stop-color': '#fff6dc', 'stop-opacity': 1 }, rg); el('stop', { offset: 0.5, 'stop-color': '#ffe9b8', 'stop-opacity': 0.5 }, rg); el('stop', { offset: 1, 'stop-color': '#ffe9b8', 'stop-opacity': 0 }, rg);
    var q = { a: el('ellipse', { cx: 948, cy: 352, rx: 58, ry: 15, fill: 'url(#tearg)', transform: 'rotate(14 948 352)' }, g), b: el('circle', { cx: 978, cy: 361, r: 12, fill: 'url(#tearg)' }, g) };
    q.a.style.mixBlendMode = 'screen'; q.b.style.mixBlendMode = 'screen'; return q;
  }
  function drawTear(q, t) {
    var p = ss(C(13, 1) + 0.6, L(13).s1 + 0.6, t);
    SB.show(q.a, 0.75 * p * (0.9 + 0.1 * Math.sin(t * 2.1))); SB.show(q.b, p * ss(0.5, 1, p) * (0.8 + 0.2 * Math.sin(t * 3.3 + 1)));
  }

  /* ---------- 21：掌心的一点湿光 ---------- */
  function buildFear(g, df) {
    var rg = el('radialGradient', { id: 'swg' }, df), q = [], P = [[1168, 532, 9], [1188, 548, 7], [1152, 552, 6], [1204, 528, 6], [1176, 566, 5]];
    el('stop', { offset: 0, 'stop-color': '#fffbe8', 'stop-opacity': 1 }, rg); el('stop', { offset: 1, 'stop-color': '#ffe9b8', 'stop-opacity': 0 }, rg);
    P.forEach(function (p, i) { var e = el('circle', { cx: p[0], cy: p[1], r: p[2], fill: 'url(#swg)' }, g); e.style.mixBlendMode = 'screen'; e._i = i; q.push(e); });
    return q;
  }
  function drawFear(q, t) {
    var p = ss(C(14, 2) - 0.3, C(14, 2) + 0.9, t);
    for (var i = 0; i < q.length; i++) SB.show(q[i], p * (0.55 + 0.45 * Math.sin(t * (2.3 + 0.5 * i) + i * 1.9)));
  }
  function beat(t) {                                               // 心跳会加快：镜头极轻的一下一下，越来越快
    var a = C(14, 1) - 0.2, u = t - a; if (u < 0 || t > L(14).s1 + 1.6) return 0;
    var ph = (1.5 * u + 0.22 * u * u) % 1, e = ss(0, 0.5, u) * (1 - ss(L(14).s1 + 0.4, L(14).s1 + 1.6, t));
    return e * (Math.exp(-ph * 9) + 0.6 * Math.exp(-Math.abs(ph - 0.28) * 14));
  }

  /* ---------- 想象和记忆的薄雾（屏幕坐标 1920×1080，不跟镜头）：四边化进暖白里，边上几团慢慢游动 ---------- */
  function buildMind(svg, df) {
    var g = el('g', {}, svg), q = { g: g, m: [] }, r = SB.rng(3103), i, e, rg;
    rg = el('radialGradient', { id: 'mdv', gradientUnits: 'userSpaceOnUse', cx: 0, cy: 0, r: 720, gradientTransform: 'translate(960,515) scale(1.55,1)' }, df);
    el('stop', { offset: 0.70, 'stop-color': '#f6ead0', 'stop-opacity': 0 }, rg); el('stop', { offset: 0.88, 'stop-color': '#f6ead0', 'stop-opacity': 0.4 }, rg); el('stop', { offset: 1, 'stop-color': '#f8eed8', 'stop-opacity': 0.85 }, rg);
    el('rect', { width: 1920, height: 1080, fill: 'url(#mdv)' }, g);
    rg = el('radialGradient', { id: 'mdm' }, df);
    el('stop', { offset: 0, 'stop-color': '#fbf3e0', 'stop-opacity': 0.36 }, rg); el('stop', { offset: 0.5, 'stop-color': '#f8eed8', 'stop-opacity': 0.15 }, rg); el('stop', { offset: 1, 'stop-color': '#f6ead0', 'stop-opacity': 0 }, rg);
    for (i = 0; i < 22; i++) {
      var a = (i + 0.5 * r()) / 22 * 2 * PI, cx = 960 + 1080 * Math.cos(a), cy = 540 + 610 * Math.sin(a);
      e = el('ellipse', { cx: 0, cy: 0, rx: 360 + 200 * r(), ry: 160 + 90 * r(), fill: 'url(#mdm)' }, g);
      e._x = cx; e._y = cy; e._ph = r() * 6.28; e._w = 0.16 + 0.14 * r(); e._d = 34 + 30 * r(); e._o = 0.6 + 0.4 * r(); q.m.push(e);
    }
    g.style.display = 'none'; g._hid = 1;
    return q;
  }
  function drawMind(q, t) {
    var o = 0, i, e;
    for (i = 0; i < MIND.length; i++) o = Math.max(o, ss(MIND[i][0] - 0.55, MIND[i][0] + 0.55, t) * (1 - ss(MIND[i][1] - 0.6, MIND[i][1] + 0.6, t)));
    SB.show(q.g, o); if (o <= 0.004) return;
    for (i = 0; i < q.m.length; i++) {
      e = q.m[i];
      tf(e, 'translate(' + f1(e._x + e._d * Math.sin(t * e._w + e._ph)) + ',' + f1(e._y + 0.3 * e._d * Math.cos(t * e._w * 0.8 + e._ph)) + ')');
      SB.show(e, e._o * (0.8 + 0.2 * Math.sin(t * e._w * 1.7 + e._ph)));
    }
  }

  function camAt(ks, t, w, h) {
    var a, b, u, i;
    if (t <= ks[0][0]) a = b = ks[0], u = 0;
    else if (t >= ks[ks.length - 1][0]) a = b = ks[ks.length - 1], u = 0;
    else { i = 1; while (t > ks[i][0]) i++; a = ks[i - 1]; b = ks[i]; u = ss(a[0], b[0], t); }
    var s = Math.exp(Math.log(a[3]) + (Math.log(b[3]) - Math.log(a[3])) * u);
    var cx = a[1] + (b[1] - a[1]) * u, cy = a[2] + (b[2] - a[2]) * u;
    return [clamp(cx, W / 2 / s, w - W / 2 / s), clamp(cy, H / 2 / s, h - H / 2 / s), s];
  }
  SB._shots = SHOTS; SB._camAt = camAt; SB._T = { R1: R1, R2: R2, CUT: CUT, J: J, E0: E0, E1: E1 };

  SB.build = function (svg) {
    var df = el('defs', {}, svg), seen = {};
    el('rect', { width: 1920, height: 1080, fill: NIGHT }, svg);
    SHOTS.forEach(function (s, i) {
      s.end = i + 1 < SHOTS.length ? SHOTS[i + 1].t0 + SHOTS[i + 1].fade / 2 : TL.dur + 1;
      s.w = s.w || W; s.h = s.h || H;
      s.g = el('g', {}, svg); s.g.style.display = 'none'; s.g._hid = 1;
      s.cg = el('g', {}, s.g);
      el('image', { href: 'img/' + s.img + '.jpg' + V, width: s.w, height: s.h, preserveAspectRatio: 'none' }, s.cg);
      if (s.kind === 'wide') el('image', { href: 'img/n08.jpg' + V, x: WX, y: WY, width: W * WK, height: H * WK, preserveAspectRatio: 'none' }, s.cg);
      var og = el('g', {}, s.cg);
      if (s.kind === 'p01' && !s.still) s.q = buildMarks(og);
      if (s.kind === 'tree') s.q = buildTree(og);
      if (s.glow) s.gl = buildGlow(og, df, s.glow);
      if (s.kind === 'tear') s.q = buildTear(og, df);
      if (s.kind === 'fear') s.q = buildFear(og, df);
      if (!seen[s.img]) { seen[s.img] = 1; (new Image()).src = 'img/' + s.img + '.jpg' + V; }
    });
    G.mind = buildMind(svg, df);
  };

  SB.render = function (t) {
    var i, s, c, v, k;
    for (i = 0; i < SHOTS.length; i++) {
      s = SHOTS[i];
      v = t >= s.end ? 0 : (s.fade ? ss(s.t0 - s.fade / 2, s.t0 + s.fade / 2, t) : (t >= s.t0 ? 1 : 0));
      SB.show(s.g, v); if (v <= 0.004) continue;
      c = camAt(s.cam, t, s.w, s.h); k = c[2];
      if (s.kind === 'fear') k *= 1 + 0.012 * beat(t);
      tf(s.cg, 'translate(' + f1(960 - c[0] * k * K) + ',' + f1(540 - c[1] * k * K) + ') scale(' + Math.round(k * K * 10000) / 10000 + ')');
      if (s.kind === 'p01' && s.q) drawMarks(s.q, t);
      if (s.kind === 'tree') drawTree(s.q, t);
      if (s.kind === 'tear') drawTear(s.q, t);
      if (s.kind === 'fear') drawFear(s.q, t);
      if (s.gl) drawGlow(s.gl, t);
    }
    drawMind(G.mind, t);
    /* 这一幕开头不亮起、结尾不收暗：前面接第二幕她手里的苹果，后面第四幕从窗外的河湾接 */
  };
})();
