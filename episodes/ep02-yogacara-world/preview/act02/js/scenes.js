/* 第二集第二幕 · 我思，故我在　有配音
   十一张新原画和八张旧原画整张原样使用，只动镜头（推拉、平移）和叠化，放大不超过 1.5 倍。程序加上去的：
   ① 01 落果（第一集做好的分层落果，js/apple-fall.js）；
   ② 04 牛顿手稿左页的墨线（地球、落下的苹果、绕行的月亮、两支指向地心的箭头）；
   ③ 09 纸上的四样测量（时间、重量、大小、位置）；
   ④ 12 童年的果园：四边收成虚边，几片落叶；
   ⑤ 炉火、烛火、余烬很轻的明暗（只是光自己在动，原画像素不改）；
   ⑥′ 梦：20→21 梦从睡着的人身旁的暗处浮出来（一团虚边的光，先停一下再铺满）；21–25 五幅梦四周一圈慢慢游动的雾边（屏幕坐标，不跟镜头），醒来时雾合拢散掉；
   ⑥ 梦的灰紫色调：21、22 两幅旧画整幅罩上；28–31 四样东西一幅比一幅褪得深；
   ⑦ 32、34、37 房间沉进暗里，只剩他身上一圈光；35 那圈光稳住、略略变大；
   ⑧ 36 纸上的那一行字，一个字母一个字母写出来；
   ⑨ 39 笛卡尔的脸对位化成她的脸（两双眼睛对在屏幕同一点，实测两幅的瞳距 169 : 124）。
   06 水杯里的木棍：原画水面上下几乎连成直线，build/build.py 把杯里水面以下那一块往左挪了 18 像素（见 refract）。
   每一帧只由时间 t 算出来：暂停、拖动、重播、跳到任意一秒，都和从头播到那里一样。
   原画坐标 1672×941；纸页坐标 1920×1080。镜头关键帧 [时刻, 中心x, 中心y, 倍数]，贴边时自动收回来。 */
(function () {
  'use strict';
  var SB = window.SB, el = SB.el, ss = SB.ss, clamp = SB.clamp, tf = SB.tf, f1 = SB.f1, PI = Math.PI, key = SB.key, lerp = SB.lerp;
  var TL = window.TIMELINE, W = 1672, H = 941, K = 1920 / W, G = {}, V = '?v=2';   // 换了原画就把 V 加一，免得浏览器还用旧图
  function L(k) { return TL.shots[k - 1]; }                       // 第 k 句旁白：n0 n1 录音起止，s0 s1 人声起止
  function C(k, j) { return L(k).cues[j].t0; }                    // 第 k 句的第 j 条字幕什么时候出（j 从 0 数）
  function X(k) { return (L(k - 1).s1 + L(k).s0) / 2; }           // 第 k 句之前的换画时刻（前后两句人声的正中）
  function full(t) { return [t, 836, 470.5, 1.0]; }
  var INK = '#1E2A45', RED = '#a23f26', GOLD = '#b0700f', NIGHT = '#0d1424';

  /* ---------- 几个要对在旁白上的时刻 ---------- */
  var TD = L(1).n0 + 4.75;                                        // 苹果脱枝：「从树上落下」的「落」
  var MEM = C(8, 3) + 0.2;                                        // 果园
  var D1 = X(13) - 0.2, D2 = C(13, 1) - 0.35, D3 = C(13, 2) + 0.1, D4 = C(13, 3) + 0.1;   // 梦的四幅
  var WR0 = L(21).s0 + 1.2, WR1 = L(22).s0 + 1.3;                 // 纸上的字：起笔、写完
  var TM = L(24).s1 - 0.3, TE = L(24).s1 + 2.7;                   // 他的脸 → 她的脸；→ 她手里的苹果
  function doubt(t) { return key([[X(16) + 0.3, 0], [C(16, 1), 0.42], [C(16, 2), 0.62], [C(16, 3), 0.8], [C(16, 4) + 1.2, 1]], t); }   // 28–31：一幅比一幅褪得深
  var one = function () { return 1; };
  var BL = 3.4, BC = [590, 450];                                  // 梦浮出来用多久；那团光在屏幕上的中心
  var HIM4 = [705, 435], MOONG = [1475, 192, 150, 0.2, 0.13, 4.6, 0];
  var CANDLE = [[254, 318, 110, 0.20, 0.10, 2.3, 0, '#ffd98a', 0.06], [330, 470, 360, 0.07, 0.035, 2.3, 0.4, '#ffcf80', 0.02]];
  var FIRE4 = [[312, 500, 230, 0.22, 0.06, 1.7, 0, '#ffb060', 0.07], [330, 520, 560, 0.08, 0.03, 2.3, 1, '#ff9a40', 0.03]];
  var FIRE5 = [[-40, 480, 760, 0.10, 0.03, 2.1, 0, '#ff9a40', 0.035]];
  var CAND6 = [[242, 317, 120, 0.22, 0.08, 2.3, 0, '#ffd98a', 0.06], [300, 450, 420, 0.07, 0.03, 2.3, 0.4, '#ffcf80', 0.02]];
  var FIRE9 = [[110, 150, 470, 0.14, 0.04, 1.9, 0, '#ffa850', 0.05]];
  var FIRE11 = [[0, 380, 700, 0.08, 0.03, 2.4, 0, '#ff9a40', 0.025]];

  /* ---------- 镜头表（分镜 40 个画面；同一张原画连着用的写成一条） ---------- */
  var SHOTS = [
    { n: '01', kind: 'apple', t0: 0, fade: 0 },                                                            // 01 那颗从树上落下的苹果（接第一幕的苹果树，整幅不动）
    { n: '02', img: 'b02a', t0: X(2), fade: 1.0, glow: [[1421, 184, 150, 0.20, 0.13, 4.6, 0]], cam: [      // 02 苹果落向大地（草里的苹果和她伸过来的指尖）
      [X(2) - 0.5, 800, 560, 1.3], [C(2, 1) + 0.4, 868, 627, 1.5]] },
    { n: '03', img: 'b02b', t0: C(2, 1), fade: 0.8, glow: [[1388, 192, 150, 0.22, 0.14, 4.6, 1]], cam: [   // 03 月亮环绕着地球（从她的侧脸移向月牙）
      [C(2, 1) - 0.4, 643, 362, 1.3], [L(2).s1, 1029, 362, 1.3], [X(3) + 0.6, 1036, 362, 1.31]] },
    { n: '04', img: 'ms', t0: X(3), fade: 1.2, kind: 'ms', cam: [                                          // 04 同一个物理定律（手稿：先看右页的小画，再拉开看左页的线）
      [X(3) - 0.6, 1180, 420, 1.4], [L(3).s0 + 0.7, 836, 470.5, 1.0], [C(3, 1) + 0.4, 836, 470.5, 1.0], [X(4) + 0.6, 640, 440, 1.22]] },
    { n: '05', img: 'b01a', t0: X(4), fade: 1.2, glow: CANDLE, cam: [                                      // 05 可以用数学描述的宇宙（书桌 → 敞开的门）
      [X(4) - 0.6, 600, 470, 1.3], [C(4, 1), 640, 470, 1.3], [C(4, 2) + 0.6, 1010, 440, 1.25]] },
    { n: '06–07', img: 'b03', t0: C(4, 2), fade: 1.2, cam: [                                               // 06 展现在人类面前（整幅）→ 07 镜头落到坡上那个小小的背影
      full(C(4, 2) - 0.6), [L(4).s1 + 0.3, 836, 440, 1.07], [L(5).s0 + 0.3, 836, 440, 1.07], [L(5).s1 + 0.3, 640, 590, 1.5], [X(6) + 0.4, 640, 592, 1.5]],
      glow: [[1301, 184, 130, 0.20, 0.12, 4.8, 0], [376, 119, 46, 0.3, 0.3, 2.6, 0.5], [1013, 261, 42, 0.3, 0.3, 3.1, 2.2], [490, 368, 42, 0.3, 0.3, 2.9, 4.0], [1349, 440, 40, 0.3, 0.3, 3.4, 1.3]] },
    { n: '08', img: 'n01', t0: X(6), fade: 0.7, cam: [                                                     // 08 正在观察这个宇宙的我们自己（第一次从正面看她）
      [X(6) - 0.35, 850, 440, 1.1], [L(6).s1 + 1.5, 846, 455, 1.02], [X(7) + 0.6, 846, 456, 1.02]] },
    { n: '09', kind: 'meas', t0: X(7), fade: 1.2 },                                                        // 09 可以计算、可以测量（纸上）
    { n: '10–11', img: 'n02', t0: X(8), fade: 1.4, glow: [MOONG], cam: [                                   // 10 手里的苹果（和纸上那颗对在屏幕同一点）→ 11 她的脸
      [X(8) - 0.7, 658, 594, 1.45], [C(8, 1) + 0.2, 658, 594, 1.45], [C(8, 1) + 1.7, 800, 612, 1.45], [C(8, 2) + 0.2, 800, 612, 1.45], [C(8, 2) + 2.4, 730, 482, 1.38], [MEM + 0.6, 730, 480, 1.4]] },   // 脸和苹果都留在字幕上方
    { n: '12', img: 'n03', t0: MEM, fade: 1.2, kind: 'mem', cam: [                                         // 12 一段童年的记忆（果园，一瞥）
      [MEM - 0.6, 770, 500, 1.16], [C(8, 4) + 0.6, 790, 505, 1.06]] },   // 人放在字幕上方
    { n: '13', img: 'n02', t0: C(8, 4), fade: 1.2, glow: [MOONG], cam: [                                   // 13 又存在于什么地方呢？（回到树下，整幅）
      full(C(8, 4) - 0.6), [X(9) + 0.7, 836, 480, 1.06]] },
    { n: '14', img: 'b01a', t0: X(9), fade: 1.4, glow: CANDLE, cam: [                                      // 14 在牛顿之前（书桌上的烛火）
      [X(9) - 0.7, 557, 330, 1.5], [C(9, 1) + 0.8, 557, 330, 1.5]] },
    { n: '15', img: 'n04', t0: C(9, 1), fade: 1.6, glow: FIRE4, cam: [                                     // 15 笛卡尔（烛火对位化成炉火，拉开到整个房间）
      [C(9, 1) - 0.8, 661, 529, 1.3], [C(9, 1) + 0.6, 661, 529, 1.3], full(C(9, 2) - 0.7), full(C(9, 2) + 0.6)] },
    { n: '16', img: 'n05', t0: C(9, 2), fade: 1.2, glow: FIRE5, cam: [                                     // 16 心灵与物质世界的关系（走近他）
      [C(9, 2) - 0.6, 820, 505, 1.08], [X(10) + 0.6, 820, 515, 1.13]] },   // 略推近并上移，手里的纸不被两行字幕压住
    { n: '17', img: 'n06', t0: X(10), fade: 1.2, glow: CAND6, cam: [                                       // 17 放在一边的书（从书移向窗）
      [X(10) - 0.6, 640, 500, 1.2], [C(10, 1) + 0.5, 1000, 400, 1.2]] },
    { n: '18', img: 'n05', t0: C(10, 1), fade: 1.0, glow: FIRE5, cam: [                                    // 18 确定无疑的知识（他的脸）
      [C(10, 1) - 0.5, 800, 324, 1.4], [X(11) + 0.6, 800, 324, 1.46]] },
    { n: '19', img: 'n06', t0: X(11), fade: 1.2, glow: CAND6, cam: [                                       // 19 看到的，是否可信？（杯里的木棍）
      [X(11) - 0.6, 560, 500, 1.25], [L(11).s1, 500, 565, 1.5], [X(12) + 0.8, 500, 565, 1.5]] },   // 杯子放在画面正中偏上：手机上控制条出来、字幕抬高时也不压杯底
    { n: '20', img: 'n07', t0: X(12), fade: 1.6, glow: [[200, 644, 170, 0.16, 0.12, 3.4, 0, '#ff5a30', 0.03]], cam: [   // 20 梦境中的世界（他睡着了，镜头移向左边的暗处）
      [X(12) - 0.8, 1029, 420, 1.3], [L(12).s0 + 0.5, 1029, 420, 1.3], [D1 - 1.3, 770, 470, 1.3]] },   // 停在他还在画面右边的地方：梦从他左边的暗处浮出来
    { n: '21', img: 'p05', t0: D1, fade: BL, bloom: 1, tint: one, cam: [                                   // 21 在梦中行走（旧画罩灰紫；从暗处一团光里浮出来）
      [D1 - 1.6, 669, 560, 1.25], [D2 + 0.4, 650, 566, 1.3]] },
    { n: '22', img: 'd12', t0: D2, fade: 0.7, tint: one, cam: [                                            // 22 交谈（旧画罩灰紫）
      [D2 - 0.35, 820, 392, 1.2], [D3 + 0.4, 830, 392, 1.25]] },
    { n: '23', img: 'n08', t0: D3, fade: 0.7, cam: [                                                       // 23 与久别的亲人重逢
      [D3 - 0.35, 820, 440, 1.4], [D4 + 0.4, 820, 444, 1.45]] },
    { n: '24', img: 'wall', t0: D4, fade: 0.8, cam: [                                                      // 24 因为遭遇危险而恐惧（长路与高墙）
      full(D4 - 0.4), [X(14) + 0.7, 836, 520, 1.12]] },
    { n: '25', img: 'n08', t0: X(14), fade: 1.4, cam: [                                                    // 25 不知道自己正在做梦（从两个人拉开到整幅）
      [X(14) - 0.7, 820, 444, 1.45], [L(14).s0 + 0.3, 820, 444, 1.45], full(L(14).s1 + 0.4), full(X(15) + 0.8)] },
    { n: '26', img: 'n04', t0: X(15), fade: 1.6, glow: FIRE4, cam: [                                       // 26 此刻的我（回到房间）
      full(X(15) - 0.8), [C(15, 3) + 0.6, 760, 460, 1.12]] },
    { n: '27', img: 'n09', t0: C(15, 3), fade: 1.2, glow: FIRE9, cam: [                                    // 27 没有身处一场梦境之中？（火光里的手）
      [C(15, 3) - 0.6, 880, 470, 1.05], [X(16) + 0.5, 900, 470, 1.12]] },
    { n: '28', img: 'n06', t0: X(16), fade: 1.0, glow: CAND6, tint: doubt, cam: [                          // 28 眼前的桌椅
      [X(16) - 0.5, 900, 549, 1.2], [C(16, 1) + 0.3, 930, 549, 1.24]] },
    { n: '29', img: 'n05', t0: C(16, 1), fade: 0.6, tint: doubt, cam: [                                    // 29 手中的书本
      [C(16, 1) - 0.3, 823, 604, 1.45], [C(16, 2) + 0.3, 823, 600, 1.5]] },
    { n: '30', img: 'n06', t0: C(16, 2), fade: 0.6, tint: doubt, cam: [                                    // 30 窗外的树木
      [C(16, 2) - 0.3, 1110, 314, 1.5], [C(16, 3) + 0.3, 1130, 314, 1.5]] },
    { n: '31', img: 'n09', t0: C(16, 3), fade: 0.8, tint: doubt, cam: [                                    // 31 甚至是自己的身体
      [C(16, 3) - 0.4, 900, 470, 1.12], [X(17) + 0.8, 915, 470, 1.2]] },
    { n: '32', img: 'n04', t0: X(17), fade: 1.6, glow: FIRE4, cam: [                                       // 32 可以怀疑所感知的一切（房间沉进暗里，只剩他）
      full(X(17) - 0.8), full(L(17).s0 + 0.4), [X(18) + 0.7, 720, 450, 1.15]],
      tint: function (t) { return key([[C(17, 1), 1], [C(17, 2) + 1, 0]], t); },
      dark: { c: HIM4, r: [[C(17, 1) - 0.3, 1500], [C(17, 2) + 1.2, 215]], o: [[L(17).s0 + 0.9, 0], [C(17, 1) + 1.4, 0.8], [C(17, 2) + 1, 0.965]] },
      halo: { c: [705, 400], r: 250, o: [[C(17, 2), 0], [C(17, 2) + 1.4, 0.22]] } },
    { n: '33', img: 'n11', t0: X(18), fade: 1.4, glow: FIRE11, cam: [                                      // 33 此刻，他正在怀疑（他的脸）
      full(X(18) - 0.7), [X(19) + 0.7, 820, 450, 1.07]] },
    { n: '34', img: 'n10', t0: X(19), fade: 1.4, cam: [                                                    // 34 怀疑本身，就是思维（笔尖悬在白纸上）
      full(X(19) - 0.7), [X(20) + 0.7, 800, 440, 1.06]],
      dark: { c: [720, 430], r: [[0, 1150]], o: [[0, 0.62]] } },
    { n: '35', img: 'n05', t0: X(20), fade: 1.4, glow: FIRE5, cam: [                                       // 35 他必然存在着（他身上那圈光稳住、略略变大）
      full(X(20) - 0.7), [X(21) + 0.7, 820, 430, 1.08]],
      calm: [[L(20).s0, 1], [C(20, 3), 0.15]],
      halo: { c: [812, 330], r: 560, R: [[L(20).s0, 0.8], [L(20).s1, 1.12]], o: [[L(20).s0, 0.05], [C(20, 3) + 0.8, 0.2]] } },
    { n: '36', img: 'n10', t0: X(21), fade: 1.4, kind: 'write', cam: [                                     // 36 我思，故我在（纸上写下一行字）
      [X(21) - 0.7, 820, 450, 1.06], [L(21).s0 + 0.4, 820, 450, 1.06], [L(21).s1 + 0.2, 850, 545, 1.38], [X(23) + 0.8, 850, 548, 1.42]],
      dark: { c: [840, 560], r: [[0, 1250]], o: [[0, 0.55]] } },
    { n: '37', img: 'n04', t0: X(23), fade: 1.6, glow: FIRE4, cam: [                                       // 37 一个可以确定的起点（一大片暗里，一小点暖光）
      [X(23) - 0.8, 705, 440, 1.5], [L(23).s0 + 0.3, 705, 440, 1.5], full(L(23).s1 + 0.3), full(X(24) + 0.8)],
      dark: { c: HIM4, r: [[0, 225]], o: [[0, 0.965]] }, halo: { c: [705, 400], r: 250, o: [[0, 0.22]] } },
    { n: '38', img: 'n11', t0: X(24), fade: 1.4, glow: FIRE11, cam: [full(0)] },                           // 38 那个正在思维的「我」（他的脸，整幅不动：下一幅要和它对位）
    { n: '39', img: 'n01', t0: TM, fade: 1.8, cam: [                                                       // 39 ……也是那个正在看的人（两双眼睛对在屏幕同一点）
      [TM - 0.9, 871.9, 415.3, 1.36], [TM + 0.9, 871.9, 415.3, 1.36], [TE + 0.9, 862, 436, 1.24]] },
    { n: '40', img: 'n02', t0: TE, fade: 1.8, glow: [MOONG], cam: [                                        // 40 手里的苹果（第三幕从这里接：整幅，1.00 倍，不收暗）
      [TE - 0.9, 800, 500, 1.1], full(TL.dur - 0.9), full(TL.dur)] }
  ];

  /* ---------- 01：落果。模块自己会在落果后推向月亮（第一集要的），这里用反变换抵掉，整幅不动 ---------- */
  var MOON = window.APPLE.layers.moon.pivot;
  function drawApple(s, t) {
    var u = t - (TD - 2.4);
    SB.appleDraw(u);
    var p = ss(4.4, 7.0, u), k = lerp(1, 1.30, p) + 0.05 * ss(7.0, 12.5, u), mx = MOON[0] * K, my = MOON[1] * K;
    var tx = lerp(mx, 0.68 * 1920, p) - k * mx, ty = lerp(my, 0.38 * 1080, p) - k * my;
    tf(s.cg, 'scale(' + Math.round(10000 / k) / 10000 + ') translate(' + f1(-tx) + ',' + f1(-ty) + ')');
  }

  /* ---------- 光：[x, y, 半径, 亮度, 起伏, 周期秒, 相位, 颜色, 跳动]，滤色叠在原画上 ---------- */
  var glowN = 0;
  function buildGlow(g, df, list) {
    return list.map(function (q) {
      var id = 'gl' + (glowN++), c = q[7] || '#ffdf9a', rg = el('radialGradient', { id: id }, df);
      el('stop', { offset: 0, 'stop-color': c, 'stop-opacity': 1 }, rg); el('stop', { offset: 0.45, 'stop-color': c, 'stop-opacity': 0.42 }, rg); el('stop', { offset: 1, 'stop-color': c, 'stop-opacity': 0 }, rg);
      var e = el('circle', { cx: q[0], cy: q[1], r: q[2], fill: 'url(#' + id + ')' }, g); e.style.mixBlendMode = 'screen'; e._q = q; return e;
    });
  }
  function drawGlow(list, t, calm) {
    for (var j = 0; j < list.length; j++) {
      var e = list[j], q = e._q, fl = q[8] ? q[8] * (Math.sin(t * 7.3 + q[6]) + 0.6 * Math.sin(t * 11.9 + 1.3 + q[6])) : 0;
      SB.show(e, q[3] + calm * (q[4] * Math.sin(2 * PI * t / q[5] + q[6]) + fl));
    }
  }

  /* ---------- 梦的灰紫色调：只换颜色、压一点反差，明暗不动 ---------- */
  function buildTint(g) {
    var a = el('rect', { x: -4, y: -4, width: W + 8, height: H + 8, fill: '#6b6079' }, g); a.style.mixBlendMode = 'color';
    var b = el('rect', { x: -4, y: -4, width: W + 8, height: H + 8, fill: '#6f6585' }, g);
    return [a, b];
  }
  function drawTint(q, o) { SB.show(q[0], 0.9 * o); SB.show(q[1], 0.24 * o); }

  /* ---------- 暗下去，只留一圈；一圈稳稳的暖光 ---------- */
  var darkN = 0;
  function buildDark(g, df, d) {
    var id = 'dk' + (darkN++), rg = el('radialGradient', { id: id, gradientUnits: 'userSpaceOnUse', cx: d.c[0], cy: d.c[1], r: 100 }, df);
    el('stop', { offset: 0, 'stop-color': '#04060c', 'stop-opacity': 0 }, rg); el('stop', { offset: 0.42, 'stop-color': '#04060c', 'stop-opacity': 0.08 }, rg); el('stop', { offset: 1, 'stop-color': '#04060c', 'stop-opacity': 1 }, rg);
    var e = el('rect', { x: -4, y: -4, width: W + 8, height: H + 8, fill: 'url(#' + id + ')' }, g); e._rg = rg; return e;
  }
  function drawDark(e, d, t) { var r = Math.round(key(d.r, t)); if (e._r !== r) { e._rg.setAttribute('r', r); e._r = r; } SB.show(e, key(d.o, t)); }
  function buildHalo(g, df, h) {
    var id = 'hl' + (darkN++), rg = el('radialGradient', { id: id }, df);
    el('stop', { offset: 0, 'stop-color': '#ffd9a0', 'stop-opacity': 1 }, rg); el('stop', { offset: 0.5, 'stop-color': '#ffc27a', 'stop-opacity': 0.4 }, rg); el('stop', { offset: 1, 'stop-color': '#ffb060', 'stop-opacity': 0 }, rg);
    var e = el('circle', { cx: h.c[0], cy: h.c[1], r: h.r, fill: 'url(#' + id + ')' }, g); e.style.mixBlendMode = 'screen'; return e;
  }
  function drawHalo(e, h, t) {
    if (h.R) { var k = key(h.R, t); tf(e, 'translate(' + f1(h.c[0] * (1 - k)) + ',' + f1(h.c[1] * (1 - k)) + ') scale(' + Math.round(k * 1000) / 1000 + ')'); }
    SB.show(e, key(h.o, t));
  }

  /* ---------- 04：手稿左页的墨线（第一集手稿试片的几何：地心 (446,413)，地球半径 148） ---------- */
  var EC = [446, 413], RE = 148, P0 = [446, 173], MTH = 52 * PI / 180, MR = 318;
  function polar(r, th) { return [EC[0] + r * Math.sin(th), EC[1] - r * Math.cos(th)]; }
  function arrow(g, a, b) {
    var o = { a: a, b: b, g: el('g', {}, g) };
    o.ln = el('line', { x1: a[0], y1: a[1], stroke: RED, 'stroke-width': 5, 'stroke-linecap': 'round' }, o.g);
    o.hd = el('path', { d: 'M0,0 L-17,-9.5 L-12.5,0 L-17,9.5 Z', fill: RED, stroke: RED, 'stroke-width': 1.5, 'stroke-linejoin': 'round' }, o.g);
    o.ang = Math.atan2(b[1] - a[1], b[0] - a[0]); return o;
  }
  function drawArrow(o, p) {
    SB.show(o.g, p <= 0 ? 0 : ss(0, 0.2, p)); if (p <= 0) return;
    var e = 0.3 + 0.7 * ss(0, 1, p), x = lerp(o.a[0], o.b[0], e), y = lerp(o.a[1], o.b[1], e);
    o.ln.setAttribute('x2', f1(x - 10 * Math.cos(o.ang))); o.ln.setAttribute('y2', f1(y - 10 * Math.sin(o.ang)));
    tf(o.hd, 'translate(' + f1(x) + ',' + f1(y) + ') rotate(' + f1(o.ang * 180 / PI) + ')');
  }
  function applePath(g, x, y, k, o) {                           // 一颗墨线苹果：半宽 24·k
    var a = el('g', { transform: 'translate(' + x + ',' + y + ') scale(' + k + ')' }, g);
    el('path', { d: 'M0,-15 C-9,-23 -25,-17 -24,0 C-23,15 -11,24 0,20 C11,24 23,15 24,0 C25,-17 9,-23 0,-15 Z', fill: '#b53a24', 'fill-opacity': o || 0.88, stroke: '#6e2415', 'stroke-width': 2.2 / Math.sqrt(k), 'stroke-linejoin': 'round' }, a);
    el('path', { d: 'M0,-15 C1,-22 3,-27 7,-31', fill: 'none', stroke: '#4a3320', 'stroke-width': 2.6 / Math.sqrt(k), 'stroke-linecap': 'round' }, a);
    el('path', { d: 'M5,-27 C12,-36 23,-36 27,-31 C21,-25 12,-24 5,-27 Z', fill: '#6f8a4a', 'fill-opacity': 0.9, stroke: '#3f5230', 'stroke-width': 1.6 / Math.sqrt(k), 'stroke-linejoin': 'round' }, a);
    el('path', { d: 'M-14,-6 C-16,0 -14,7 -10,11', fill: 'none', stroke: '#e9b9a0', 'stroke-width': 2.4 / Math.sqrt(k), 'stroke-linecap': 'round', 'stroke-opacity': 0.7 }, a);
    return a;
  }
  function buildMs(g) {
    var q = {}, i, ink = el('g', {}, g); ink.style.mixBlendMode = 'multiply';
    q.sea = el('circle', { cx: EC[0], cy: EC[1], r: RE, fill: '#7f9bbd', 'fill-opacity': 0.13 }, ink);
    q.rim = SB.ink(ink, SB.wob(SB.circlePts(EC[0], EC[1], RE, 56, -PI / 2), 0.55, 11, true), { c: '#232c4e', w: 3.8 });
    q.core = el('circle', { cx: EC[0], cy: EC[1], r: 5, fill: '#232c4e' }, ink);
    q.fall = el('line', { x1: P0[0], y1: P0[1] + 27, x2: P0[0], y2: P0[1] + 27, stroke: '#232c4e', 'stroke-width': 2.6, 'stroke-dasharray': '8 7', 'stroke-linecap': 'round' }, ink);
    q.apple = applePath(ink, P0[0], P0[1], 1);
    function arcD(a0, a1) { var d = '', n = 24, j, p; for (j = 0; j <= n; j++) { p = polar(MR, lerp(a0, a1, j / n) * PI / 180); d += (j ? 'L' : 'M') + f1(p[0]) + ',' + f1(p[1]); } return d; }
    q.arc1 = SB.ink(ink, arcD(29, 45), { c: GOLD, w: 3.6 }); q.arc2 = SB.ink(ink, arcD(59, 73), { c: GOLD, w: 3.6 });
    var ae = polar(MR, 73 * PI / 180), M = polar(MR, MTH);
    q.arcHd = el('path', { d: 'M-13,-8 L0,0 L-13,8', fill: 'none', stroke: GOLD, 'stroke-width': 3.6, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', transform: 'translate(' + f1(ae[0]) + ',' + f1(ae[1]) + ') rotate(73)' }, ink);
    q.moon = el('g', { transform: 'translate(' + f1(M[0]) + ',' + f1(M[1]) + ') scale(1.12)' }, ink);
    el('path', { d: 'M12,-20.8 A24,24 0 1 1 -20.8,12 A26,26 0 0 0 12,-20.8 Z', fill: '#e3b84f', 'fill-opacity': 0.85, stroke: '#6b4a12', 'stroke-width': 2.2, 'stroke-linejoin': 'round' }, q.moon);
    var md = [Math.sin(MTH), -Math.cos(MTH)];
    q.arA = arrow(ink, [P0[0], P0[1] + 32], [P0[0], EC[1] - RE - 5]);
    q.arM = arrow(ink, [EC[0] + md[0] * (MR - 36), EC[1] + md[1] * (MR - 36)], [EC[0] + md[0] * (MR - 96), EC[1] + md[1] * (MR - 96)]);
    return q;
  }
  function drawMs(q, t) {
    var e0 = L(3).s0 + 0.4, b = C(3, 1) + 0.9, fp = ss(e0 + 1.1, e0 + 1.9, t);
    SB.drawTo(q.rim, ss(e0, e0 + 0.9, t)); SB.show(q.sea, ss(e0 + 0.5, e0 + 1.2, t)); SB.show(q.core, ss(e0 + 0.8, e0 + 1.1, t));
    SB.show(q.apple, ss(e0 + 0.8, e0 + 1.2, t));
    q.fall.setAttribute('y2', f1(lerp(P0[1] + 27, EC[1] - RE - 3, fp))); SB.show(q.fall, fp <= 0 ? 0 : lerp(1, 0.3, ss(b - 0.2, b + 0.4, t)));
    SB.show(q.moon, ss(e0 + 1.9, e0 + 2.4, t)); SB.drawTo(q.arc1, ss(e0 + 2.2, e0 + 2.7, t)); SB.drawTo(q.arc2, ss(e0 + 2.6, e0 + 3.1, t)); SB.show(q.arcHd, ss(e0 + 3.0, e0 + 3.2, t));
    drawArrow(q.arA, clamp((t - b) / 0.75)); drawArrow(q.arM, clamp((t - b - 0.9) / 0.75));
  }

  /* ---------- 09：纸上的四样测量（时间、重量、大小、位置）。纸页坐标 1920×1080 ----------
     「大小」那颗苹果在 (1230,500)：换到下一幅时，纸页朝它推近，手里那颗真苹果对在屏幕同一点上化出来。 */
  var MA = [1230, 500];
  function buildMeas(g, df) {
    var q = { z: el('g', {}, g) }, z = q.z, i, rg = el('radialGradient', { id: 'pvig', cx: 0.5, cy: 0.46, r: 0.78 }, df);
    el('stop', { offset: 0.55, 'stop-color': '#7a5a28', 'stop-opacity': 0 }, rg); el('stop', { offset: 1, 'stop-color': '#7a5a28', 'stop-opacity': 0.3 }, rg);
    el('rect', { x: -700, y: -400, width: 3320, height: 1880, fill: '#EDE2C8' }, z); el('rect', { width: 1920, height: 1080, fill: 'url(#pvig)' }, z);
    function ln(d, w, o) { return SB.ink(z, d, { w: w || 3, c: INK, o: o }); }
    function lab(txt, x) { return el('text', { x: x, y: 842, 'font-size': 54, 'text-anchor': 'middle', fill: INK, stroke: INK, 'stroke-width': 0.8, 'letter-spacing': 10, text: txt }, z); }
    // 时间：枝头的苹果、落下的虚线、地上的苹果、旁边一条带刻度的竖线
    q.a = { br: ln('M120,214 C200,176 290,200 400,178 M318,192 C324,202 328,210 330,224', 4), ap: applePath(z, 330, 268, 1.9),
      fall: el('line', { x1: 330, y1: 322, x2: 330, y2: 322, stroke: INK, 'stroke-width': 3, 'stroke-dasharray': '10 9', 'stroke-linecap': 'round' }, z),
      ap2: applePath(z, 330, 684, 1.9, 0.5), gr: ln('M170,736 H520 M214,736 l-9,-22 M244,736 l5,-26 M430,736 l-6,-24 M468,736 l8,-20', 3),
      sc: ln('M462,268 V684', 3), tk: [], lb: lab('时间', 340) };
    for (i = 0; i <= 8; i++) q.a.tk.push(ln('M462,' + (268 + i * 52) + ' h' + (i % 4 ? 16 : 28), 2.6));
    // 重量：一架天平，一头是苹果
    q.b = { post: ln('M800,706 V336 M716,706 H884 M786,336 a14,14 0 1 0 28,0 a14,14 0 1 0 -28,0', 4), beam: ln('M648,362 L952,326', 4),
      l1: ln('M648,362 L592,548 M648,362 L704,548 M580,548 Q648,592 716,548', 2.8), ap: applePath(z, 648, 518, 1.45),
      l2: ln('M952,326 L900,496 M952,326 L1004,496 M888,496 Q952,538 1016,496', 2.8),
      wt: ln('M926,494 v-22 h24 v22 M958,494 v-30 h22 v30', 3), lb: lab('重量', 800) };
    // 大小：一把卡尺夹着苹果
    q.c = { ap: applePath(z, MA[0], MA[1], 3.54), bar: ln('M1090,372 H1410 M1090,352 H1410 M1090,352 V372 M1410,352 V372', 3.2),
      j1: ln('M1145,372 V566 M1133,372 H1145', 4), j2: ln('M1315,372 V566 M1315,372 H1327', 4), tk: [], lb: lab('大小', 1230) };
    for (i = 1; i < 16; i++) q.c.tk.push(ln('M' + (1090 + i * 20) + ',352 v' + (i % 5 ? 9 : 15), 2));
    // 位置：一张方格，苹果是格子里的一个点
    q.d = { ax: ln('M1500,646 V318 M1490,334 L1500,314 L1510,334 M1500,646 H1826 M1810,636 L1830,646 L1810,656', 3.6), gd: [], ap: applePath(z, 1690, 456, 0.95),
      ld: el('path', { d: 'M1690,480 V646 M1668,456 H1500', fill: 'none', stroke: RED, 'stroke-width': 2.6, 'stroke-dasharray': '8 8', 'stroke-linecap': 'round' }, z),
      dot: el('g', {}, z), lb: lab('位置', 1660) };
    for (i = 1; i <= 4; i++) { q.d.gd.push(ln('M' + (1500 + i * 64) + ',646 V334', 1.8, 0.38)); q.d.gd.push(ln('M1500,' + (646 - i * 64) + ' H1812', 1.8, 0.38)); }
    el('circle', { cx: 1690, cy: 646, r: 6, fill: RED }, q.d.dot); el('circle', { cx: 1500, cy: 456, r: 6, fill: RED }, q.d.dot);
    return q;
  }
  function drawMeas(q, t) {
    var a = L(7).s0 + 0.2, b = C(7, 1), c = C(7, 2), d = C(7, 3), i, o, zk = lerp(1, 1.66, ss(X(8) - 0.9, X(8) + 0.7, t));
    tf(q.z, 'translate(' + f1(MA[0] * (1 - zk)) + ',' + f1(MA[1] * (1 - zk)) + ') scale(' + Math.round(zk * 1000) / 1000 + ')');
    o = q.a; SB.drawTo(o.br, ss(a, a + 0.8, t)); SB.show(o.ap, ss(a + 0.5, a + 1.0, t));
    var fp = ss(a + 2.1, a + 3.3, t); o.fall.setAttribute('y2', f1(lerp(322, 634, fp))); SB.show(o.fall, fp > 0 ? 1 : 0);
    SB.drawTo(o.gr, ss(a + 1.4, a + 2.2, t)); SB.show(o.ap2, ss(a + 3.1, a + 3.6, t));
    SB.drawTo(o.sc, ss(a + 3.3, a + 4.0, t)); for (i = 0; i < o.tk.length; i++) SB.drawTo(o.tk[i], ss(a + 3.5 + i * 0.07, a + 3.8 + i * 0.07, t));
    SB.show(o.lb, ss(b - 1.5, b - 0.9, t));
    o = q.b; SB.drawTo(o.post, ss(b - 0.2, b + 0.5, t)); SB.drawTo(o.beam, ss(b + 0.3, b + 0.7, t)); SB.drawTo(o.l1, ss(b + 0.5, b + 1.0, t)); SB.drawTo(o.l2, ss(b + 0.6, b + 1.1, t));
    SB.show(o.ap, ss(b + 0.8, b + 1.2, t)); SB.drawTo(o.wt, ss(b + 0.9, b + 1.3, t)); SB.show(o.lb, ss(b + 0.9, b + 1.4, t));
    o = q.c; SB.show(o.ap, ss(c - 0.25, c + 0.25, t)); SB.drawTo(o.bar, ss(c, c + 0.5, t)); SB.drawTo(o.j1, ss(c + 0.3, c + 0.6, t)); SB.drawTo(o.j2, ss(c + 0.35, c + 0.65, t));
    for (i = 0; i < o.tk.length; i++) SB.drawTo(o.tk[i], ss(c + 0.3 + i * 0.02, c + 0.5 + i * 0.02, t)); SB.show(o.lb, ss(c + 0.2, c + 0.7, t));
    o = q.d; SB.drawTo(o.ax, ss(d, d + 0.7, t)); for (i = 0; i < o.gd.length; i++) SB.drawTo(o.gd[i], ss(d + 0.4 + i * 0.06, d + 0.8 + i * 0.06, t));
    SB.show(o.ap, ss(d + 1.1, d + 1.5, t)); SB.show(o.ld, ss(d + 1.5, d + 2.0, t)); SB.show(o.dot, ss(d + 1.8, d + 2.2, t)); SB.show(o.lb, ss(d + 1.4, d + 1.9, t));
  }

  /* ---------- 12：童年的果园。四边虚掉（记忆），几片落叶 ---------- */
  function buildMem(g, df) {
    var q = { lf: [] }, r = SB.rng(1203), i, e, rg = el('radialGradient', { id: 'memv', cx: 0.47, cy: 0.44, r: 0.72 }, df);
    el('stop', { offset: 0.5, 'stop-color': NIGHT, 'stop-opacity': 0 }, rg); el('stop', { offset: 0.82, 'stop-color': NIGHT, 'stop-opacity': 0.55 }, rg); el('stop', { offset: 1, 'stop-color': NIGHT, 'stop-opacity': 0.94 }, rg);
    for (i = 0; i < 7; i++) {
      e = el('path', { d: 'M0,-11 C9,-7 9,7 0,12 C-9,7 -9,-7 0,-11 Z', fill: ['#d9822b', '#c9622a', '#e0a23a'][i % 3], 'fill-opacity': 0.92, stroke: '#7a4318', 'stroke-width': 1 }, g);
      e._x = 330 + r() * 1000; e._y = 120 + r() * 300; e._v = 46 + r() * 30; e._ph = r() * 6.28; e._w = 0.9 + r() * 0.8; q.lf.push(e);
    }
    q.v = el('rect', { x: -4, y: -4, width: W + 8, height: H + 8, fill: 'url(#memv)' }, g);
    return q;
  }
  function drawMem(q, t) {
    var u = t - (MEM - 0.6), i, e;
    for (i = 0; i < q.lf.length; i++) {
      e = q.lf[i];
      tf(e, 'translate(' + f1(e._x + 34 * Math.sin(u * e._w + e._ph) - 12 * u) + ',' + f1(e._y + e._v * u) + ') rotate(' + f1(60 * Math.sin(u * e._w * 1.3 + e._ph)) + ') scale(' + f1(0.5 + 0.5 * Math.abs(Math.cos(u * 1.7 + e._ph))) + ',1)');
    }
  }

  /* ---------- 36：纸上的那一行字（js/write-data.js：字母的路径）。纸的空白区 (460,404)–(1220,734)，纸略向右上斜约 2.6° ---------- */
  var WD = window.WRITE, WSZ = 112, WX = 518, WY = 612, WANG = -2.6;
  function buildWrite(g, df) {
    var k = WSZ / WD.upm, q = [], i, gl, cp, tg = el('g', { transform: 'translate(' + WX + ',' + WY + ') rotate(' + WANG + ') scale(' + k + ',' + (-k) + ')', opacity: 0.9 }, g);
    tg.style.mixBlendMode = 'multiply';
    for (i = 0; i < WD.glyphs.length; i++) {
      gl = WD.glyphs[i]; cp = el('clipPath', { id: 'wr' + i }, df);
      q.push({ r: el('rect', { x: -60, y: -420, width: 0, height: 1500 }, cp), w: gl.w + 150,
        p: el('path', { d: gl.d, transform: 'translate(' + gl.x + ',0)', fill: '#2a1a12', 'clip-path': 'url(#wr' + i + ')' }, tg) });
    }
    return q;
  }
  function drawWrite(q, t) {
    var P = clamp((t - WR0) / (WR1 - WR0)) * q.length, i, p, w;
    for (i = 0; i < q.length; i++) {
      p = clamp(P - i); w = Math.round(q[i].w * p);
      if (q[i]._w !== w) { q[i].r.setAttribute('width', w); q[i]._w = w; }
      SB.show(q[i].p, p > 0 ? 1 : 0);
    }
  }

  /* ---------- 梦从暗处浮出来：21 这一幅先只在一团虚边的光里露出来，停一下，再铺满 ---------- */
  function bloomR(t) { var a = D1 - BL / 2; return key([[a, 0], [a + 0.9, 280], [a + 2.0, 350], [a + BL, 2100]], t); }
  function buildBloom(g, df) {
    var rg = el('radialGradient', { id: 'blg', gradientUnits: 'userSpaceOnUse', cx: 0, cy: 0, r: 10, gradientTransform: 'translate(' + BC[0] + ',' + BC[1] + ') scale(1.32,1)' }, df);
    el('stop', { offset: 0, 'stop-color': '#fff', 'stop-opacity': 1 }, rg); el('stop', { offset: 0.38, 'stop-color': '#fff', 'stop-opacity': 0.92 }, rg);
    el('stop', { offset: 0.72, 'stop-color': '#fff', 'stop-opacity': 0.4 }, rg); el('stop', { offset: 1, 'stop-color': '#fff', 'stop-opacity': 0 }, rg);
    var m = el('mask', { id: 'blm', maskUnits: 'userSpaceOnUse', x: 0, y: 0, width: 1920, height: 1080 }, df);
    el('rect', { width: 1920, height: 1080, fill: 'url(#blg)' }, m);
    return { rg: rg };
  }
  function drawBloom(s, t) {
    var on = t < D1 + BL / 2;
    if (s._m !== on) { if (on) s.g.setAttribute('mask', 'url(#blm)'); else s.g.removeAttribute('mask'); s._m = on; }
    if (on) s.bq.rg.setAttribute('r', f1(Math.max(1, bloomR(t))));
  }

  /* ---------- 梦的雾边（屏幕坐标 1920×1080，不跟镜头）：四角沉进夜色，边上几团淡雾慢慢游动；醒来时合拢、散掉 ---------- */
  var DW = X(15);                                                 // 醒来（25 → 26）
  function buildDream(svg, df) {
    var g = el('g', {}, svg), q = { g: g, m: [] }, r = SB.rng(2307), i, e, rg;
    rg = el('radialGradient', { id: 'drv', gradientUnits: 'userSpaceOnUse', cx: 0, cy: 0, r: 1000, gradientTransform: 'translate(960,520) scale(1.5,1)' }, df);
    el('stop', { offset: 0.62, 'stop-color': '#211c38', 'stop-opacity': 0 }, rg); el('stop', { offset: 0.84, 'stop-color': '#211c38', 'stop-opacity': 0.36 }, rg); el('stop', { offset: 1, 'stop-color': '#1a1630', 'stop-opacity': 0.8 }, rg);
    q.rg = rg; el('rect', { width: 1920, height: 1080, fill: 'url(#drv)' }, g);
    rg = el('radialGradient', { id: 'drm' }, df);
    el('stop', { offset: 0, 'stop-color': '#e2dbf3', 'stop-opacity': 0.34 }, rg); el('stop', { offset: 0.5, 'stop-color': '#d3cae9', 'stop-opacity': 0.15 }, rg); el('stop', { offset: 1, 'stop-color': '#cfc6e6', 'stop-opacity': 0 }, rg);
    // 一圈雾：沿着椭圆的边摆 26 团，上下的扁长一些
    for (i = 0; i < 26; i++) {
      var a = (i + 0.5 * r()) / 26 * 2 * PI, cx = 960 + 1040 * Math.cos(a), cy = 540 + 585 * Math.sin(a);
      e = el('ellipse', { cx: 0, cy: 0, rx: 380 + 200 * r(), ry: 170 + 90 * r(), fill: 'url(#drm)' }, g);
      e._x = cx; e._y = cy; e._ph = r() * 6.28; e._w = 0.16 + 0.14 * r(); e._d = 34 + 30 * r(); e._o = 0.6 + 0.4 * r(); q.m.push(e);
    }
    g.style.display = 'none'; g._hid = 1;
    return q;
  }
  function drawDream(q, t) {
    var a = D1 - BL / 2, o = ss(a + 1.6, a + BL, t) * (1 - ss(DW - 0.5, DW + 0.9, t)), i, e;
    SB.show(q.g, o); if (o <= 0.004) return;
    q.rg.setAttribute('r', f1(lerp(660, 420, ss(DW - 1.9, DW + 0.6, t))));           // 醒来：雾从四边合拢
    for (i = 0; i < q.m.length; i++) {
      e = q.m[i];
      tf(e, 'translate(' + f1(e._x + e._d * Math.sin(t * e._w + e._ph)) + ',' + f1(e._y + 0.3 * e._d * Math.cos(t * e._w * 0.8 + e._ph)) + ')');
      SB.show(e, e._o * (0.8 + 0.2 * Math.sin(t * e._w * 1.7 + e._ph)));
    }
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
  SB._shots = SHOTS; SB._camAt = camAt; SB._T = { TD: TD, TM: TM, TE: TE, WR0: WR0, WR1: WR1 };

  SB.build = function (svg) {
    var df = el('defs', {}, svg), seen = {};
    el('rect', { width: 1920, height: 1080, fill: NIGHT }, svg);
    SHOTS.forEach(function (s, i) {
      s.end = i + 1 < SHOTS.length ? SHOTS[i + 1].t0 + SHOTS[i + 1].fade / 2 : TL.dur + 1;
      s.g = el('g', {}, svg); s.g.style.display = 'none'; s.g._hid = 1;
      if (s.kind === 'meas') { s.q = buildMeas(s.g, df); return; }
      s.cg = el('g', {}, s.g);
      if (s.kind === 'apple') { SB.appleFall(el('g', {}, s.cg)); return; }
      el('image', { href: 'img/' + s.img + '.jpg' + V, width: W, height: H, preserveAspectRatio: 'none' }, s.cg);
      var og = el('g', {}, s.cg);
      if (s.kind === 'ms') s.q = buildMs(og);
      if (s.kind === 'write') s.q = buildWrite(og, df);
      if (s.glow) s.gl = buildGlow(og, df, s.glow);
      if (s.kind === 'mem') s.q = buildMem(og, df);
      if (s.tint) s.tq = buildTint(og);
      if (s.dark) s.dq = buildDark(og, df, s.dark);
      if (s.halo) s.hq = buildHalo(og, df, s.halo);
      if (s.bloom) s.bq = buildBloom(s.g, df);
      if (!seen[s.img]) { seen[s.img] = 1; (new Image()).src = 'img/' + s.img + '.jpg' + V; }
    });
    G.dream = buildDream(svg, df);
  };

  SB.render = function (t) {
    var i, s, c, v;
    for (i = 0; i < SHOTS.length; i++) {
      s = SHOTS[i];
      v = t >= s.end ? 0 : s.bloom ? (t >= s.t0 - s.fade / 2 ? 1 : 0) : (s.fade ? ss(s.t0 - s.fade / 2, s.t0 + s.fade / 2, t) : (t >= s.t0 ? 1 : 0));
      SB.show(s.g, v); if (v <= 0.004) continue;
      if (s.kind === 'meas') { drawMeas(s.q, t); continue; }
      if (s.kind === 'apple') { drawApple(s, t); continue; }
      c = camAt(s.cam, t);
      tf(s.cg, 'translate(' + f1(960 - c[0] * c[2] * K) + ',' + f1(540 - c[1] * c[2] * K) + ') scale(' + Math.round(c[2] * K * 10000) / 10000 + ')');
      if (s.kind === 'ms') drawMs(s.q, t);
      if (s.kind === 'write') drawWrite(s.q, t);
      if (s.kind === 'mem') drawMem(s.q, t);
      if (s.gl) drawGlow(s.gl, t, s.calm ? key(s.calm, t) : 1);
      if (s.tq) drawTint(s.tq, s.tint(t));
      if (s.dq) drawDark(s.dq, s.dark, t);
      if (s.hq) drawHalo(s.hq, s.halo, t);
      if (s.bq) drawBloom(s, t);
    }
    drawDream(G.dream, t);
    /* 这一幕开头不亮起、结尾不收暗：前面接第一幕的苹果树，后面第三幕从她手里的苹果接 */
  };
})();
