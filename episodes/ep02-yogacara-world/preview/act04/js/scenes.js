/* 第二集第四幕 · 当心灵与世界分离　有配音
   十七张新原画和八张旧原画原样使用，镜头只做推拉、平移和叠化，放大不超过 1.5 倍（26–27 例外：那是从画布里的高清 N15 往后退）。
   程序加上去的（原画像素都没有改，除了 build 时把 N05 的泉神软边贴到 N06 的底图上，保证 10→11 背景不动）：
   ① 02 河谷上会走的云影；03 两处火光、火星、星光；04 炉火；05、31 星光；
   ② 06–07 钟表宇宙（第一集的分层版，轮子咬合着转；栈道上不站人）；
   ③ 09 天球之书：四层星天照五条金线分开，各自慢慢转（圆心 (834,423)，半径 111/145/179/213/247）；
   ④ 10、11、13 泉水：瀑布的水线往下走，水面的亮斑闪；12 水里的脸：一行一行左右晃的涟漪，到「人类的主观世界」静下来；
   ⑤ 14 狗的呼吸、星光；15、20、33 星光；16、21 江面的碎光、船头的灯；
   ⑥ 17、22 银杏叶（11-noleaf 垫底，叶子是单独一层，绕 (782,394) 转）；
   ⑦ 23–24 玻璃上的倒影（单独一层，慢慢浮出来，镜头右移时稍稍落后）；25 光柱里的浮尘；
   ⑧ 26–27 从画里退出来：N16 垫底，高清 N15 贴在画布 (422,181,752,423) 上，一个连续的镜头；画外的云影在走；
   ⑨ 28 书页上的星图（第一幕的做法）；34 星光和沿河的灯火。
   每一帧只由时间 t 算出来。原画坐标 1672×941。镜头关键帧 [时刻, 中心x, 中心y, 倍数]，贴边时自动收回来。 */
(function () {
  'use strict';
  var SB = window.SB, el = SB.el, ss = SB.ss, clamp = SB.clamp, tf = SB.tf, f1 = SB.f1, PI = Math.PI, key = SB.key, lerp = SB.lerp;
  var TL = window.TIMELINE, SP = window.SPOTS, LY = window.LAYERS, W = 1672, H = 941, K = 1920 / W, G = {}, V = '?v=1';
  function L(k) { return TL.shots[k - 1]; }
  function C(k, j) { return L(k).cues[j].t0; }
  function X(k) { return (L(k - 1).s1 + L(k).s0) / 2; }
  function full(t) { return [t, 836, 470.5, 1.0]; }
  var uid = 0;
  function grad(df, stops, at) {                                   // 径向渐变：stops = [[位置, 颜色, 不透明度]…]
    var id = 'g' + (uid++), rg = el('radialGradient', Object.assign({ id: id }, at || {}), df);
    stops.forEach(function (q) { el('stop', { offset: q[0], 'stop-color': q[1], 'stop-opacity': q[2] }, rg); });
    return 'url(#' + id + ')';
  }

  /* ---------- 光：[x, y, 半径, 亮度, 起伏, 周期秒, 相位, 颜色, 跳动] ---------- */
  var SUN11 = [[1000, 700, 520, 0.035, 0.05, 7.1, 0.8, '#ffcf80'], [1100, 330, 520, 0.03, 0.04, 9.3, 2.4, '#ffe0a0']];
  var FIRE2 = [[390, 480, 330, 0.17, 0.05, 2.1, 0, '#ffa850', 0.07], [390, 500, 110, 0.2, 0.06, 1.3, 1, '#ffd070', 0.1], [1560, 560, 46, 0.4, 0.12, 1.7, 2, '#ffb050', 0.16]];
  var FIRE11 = [[0, 380, 700, 0.08, 0.03, 2.4, 0, '#ff9a40', 0.025]];
  var CANDLE3 = [[352, 640, 150, 0.16, 0.05, 2.2, 0, '#ffd98a', 0.06]];
  var LAMP10 = [[215, 570, 130, 0.22, 0.07, 2.1, 0, '#ffd98a', 0.07], [215, 660, 200, 0.07, 0.03, 2.4, 0.6, '#ffcf80', 0.03]];
  var SUN14 = [[380, 250, 520, 0.05, 0.06, 6.4, 0, '#ffe2a0'], [900, 660, 520, 0.04, 0.05, 8.2, 1.4, '#ffd590']];
  var LAMPK = [[820, 150, 240, 0.12, 0.04, 2.3, 0, '#ffd98a', 0.04]];
  var HOME17 = [[1580, 490, 90, 0.16, 0.07, 2.6, 0, '#ffd98a', 0.04]];

  /* ---------- 取景 ---------- */
  var BOX = [1114, 314, 1.498];                                    // 画面 20、21、22、33 共用的右上取景框：左上 (556,0)，宽 1116、高 628
  var EA = X(13) - 0.4, EB = C(13, 2) + 1.7;                       // 26–27 退镜的起止
  function easel(t) {                                              // 从画布里一路退出来：开头慢，「很少意识到」时刚好看见画布的边
    var u = ss(0, 1, Math.pow(clamp((t - EA) / (EB - EA)), 2.27)), s = Math.exp(Math.log(2.9) * (1 - u));
    return [lerp(798, 836, u), lerp(392.5, 470.5, u), s];
  }
  var T9 = { a: C(9, 2), b: C(9, 3), c: C(9, 4) };                 // 三次回看：神秘 / 思念 / 感慨

  var SHOTS = [
    { n: '01', img: 'p11', t0: 0, fade: 0, glow: SUN11, cam: [                                              // 01 接第三幕末帧（整幅）→ 目光移向窗外的河
      full(0), full(L(1).s0 + 0.4), [C(1, 1) + 0.3, 1180, 400, 1.3]] },
    { n: '02', img: 'n01', t0: C(1, 1), fade: 1.3, fx: ['clouds'], cam: [                                   // 02 河谷尽头：从村庄退到地平线，云影越过一座又一座山
      [C(1, 1) - 0.65, 780, 500, 1.45], [C(1, 1) + 0.6, 780, 500, 1.42], full(C(1, 4) - 0.3), full(C(1, 4) + 1)] },
    { n: '03', img: 'n02', t0: C(1, 4), fade: 1.4, glow: FIRE2, fx: ['stars', 'sparks'], stars: 'n02', cam: [   // 03 山巅祭火：火边的人 → 银河，两处火光都留在画里
      [C(1, 4) - 0.7, 560, 500, 1.4], [C(1, 4) + 0.9, 570, 495, 1.38], [L(1).s1 + 0.6, 900, 400, 1.12], full(X(2) - 0.4)] },
    { n: '04', img: 'd11', t0: X(2), fade: 1.4, glow: FIRE11, cam: [                                        // 04 笛卡尔（火光里的侧脸）
      full(X(2) - 0.7), [C(2, 1) + 0.6, 836, 440, 1.08]] },
    { n: '05', img: 'n03', t0: C(2, 1), fade: 1.2, glow: CANDLE3, fx: ['stars'], stars: 'n03', cam: [       // 05 观测台：镜口 → 沿镜筒往下 → 桌上的圆规
      [C(2, 1) - 0.6, 1260, 250, 1.36], [C(2, 1) + 0.5, 1240, 260, 1.36], [L(2).s1 + 0.2, 560, 540, 1.42], [X(3) + 0.6, 550, 548, 1.44]] },
    { n: '06–07', canvas: true, t0: X(3), fade: 1.2,                                                        // 06 钟表宇宙：从咬合的两只轮子退到全貌；07「物质及其运动」再回到咬合处
      a: [[X(3), 0], [C(3, 1) + 0.2, 0], [C(3, 2) + 0.6, 1], [C(3, 4) + 0.2, 1], [C(3, 5) + 0.6, 0.12], [C(3, 6) + 1, 0.05]],
      b: [[X(3), 0], [C(3, 1) + 0.2, 0], [C(3, 2) + 0.6, 1], [C(3, 4) + 0.2, 1], [C(3, 5) + 0.6, 0.1], [C(3, 6) + 1, 0.04]] },
    { n: '08', img: 'k04', t0: C(3, 6), fade: 1.0, glow: LAMPK, cam: [                                      // 08 钟匠桌上：托盘里的零件和空钟壳（红披肩在框外）
      [C(3, 6) - 0.5, 1115, 470, 1.5], [X(4) + 0.6, 1115, 500, 1.5]] },
    { n: '09', img: 'n04', t0: X(4), fade: 1.4, fx: ['rings'], cam: [                                       // 09 天球之书：从圆心铺开到整页
      [X(4) - 0.7, 834, 423, 1.5], [L(4).s0 + 0.2, 834, 423, 1.5], [C(4, 1) + 0.8, 836, 470.5, 1.0], full(C(4, 2) + 1)] },
    { n: '10', img: 'n05c', t0: C(4, 2), fade: 1.3, fx: ['spring'], cam: [                                  // 10 泉神：先看见她，沿她的目光找到泉水，退到整幅
      [C(4, 2) - 0.65, 520, 420, 1.42], [C(4, 2) + 0.9, 520, 420, 1.42], full(C(4, 4) - 0.6), full(C(4, 4) + 1)] },
    { n: '11', img: 'n06', t0: C(4, 4), fade: 0.24, fx: ['spring'], cam: [                                  // 11 空石：同机位直接换，水不停、光不变
      full(C(4, 4) - 0.2), full(C(4, 4) + 0.8), [C(4, 5) + 0.4, 560, 470, 1.16]] },
    { n: '12', img: 'n07', t0: C(4, 5), fade: 1.1, fx: ['pool'], cam: [                                     // 12 水里的脸：涟漪静下来，看清眼睛
      full(C(4, 5) - 0.55), [L(4).s1 + 0.3, 880, 400, 1.14], [X(5) + 0.6, 900, 380, 1.22]] },
    { n: '13', img: 'n06', t0: X(5), fade: 1.4, fx: ['spring'], cam: [                                      // 13 回到整片树林；「祛魅」停在空石上
      [X(5) - 0.7, 1050, 600, 1.36], [C(5, 1) + 0.2, 836, 470.5, 1.0], [L(5).s1 + 0.2, 836, 470.5, 1.0], [X(6) + 0.3, 600, 470, 1.18]] },
    { n: '14', img: 'n08', t0: X(6), fade: 1.4, fx: ['stars', 'dog'], stars: 'n08', cam: [                  // 14 醒着的男孩 → 睡着的狗
      [X(6) - 0.7, 600, 340, 1.42], [L(6).s0 + 0.5, 600, 340, 1.42], [C(6, 1) - 0.1, 980, 560, 1.25], [C(6, 1) + 0.6, 990, 565, 1.24]] },
    { n: '15', img: 'n09', t0: C(6, 1), fade: 1.2, fx: ['stars'], stars: 'n09', cam: [                      // 15 银河整幅停住
      full(C(6, 1) - 0.6), full(L(6).s1 + 0.5), [X(7) + 0.6, 880, 440, 1.06]] },
    { n: '16', img: 'n10', t0: X(7), fade: 1.4, glow: LAMP10, fx: ['stars', 'warm'], stars: 'n10', cam: [   // 16 江上秋夜：孤灯 → 隔水的灯火
      [X(7) - 0.7, 560, 540, 1.4], [L(7).s0 + 0.4, 560, 540, 1.4], [L(7).s1 + 0.4, 1115, 470, 1.26], [X(8) + 0.6, 1118, 470, 1.25]] },
    { n: '17', img: 'n11b', t0: X(8), fade: 1.4, fx: ['leaf'], leaf: 'fall', cam: [                         // 17 银杏：树冠 → 沿枝条往下，叶子落到离手还有一点的地方
      [X(8) - 0.7, 880, 320, 1.32], [L(8).s0 + 0.3, 880, 320, 1.32], [C(8, 1) - 0.2, 730, 520, 1.36], [C(8, 1) + 0.6, 728, 525, 1.36]] },
    { n: '18–19a', img: 'n12', t0: C(8, 1), fade: 0.5, cam: [                                               // 18 掌中叶；19「然而」先停在手上
      full(C(8, 1) - 0.25), [X(9), 860, 470, 1.08], [T9.a + 0.3, 870, 470, 1.1]] },
    { n: '19b', img: 'n08', t0: T9.a, fade: 0.3, fx: ['stars'], stars: 'n08', cam: [[T9.a, 557, 314, 1.5], [T9.b + 0.3, 575, 318, 1.5]] },     // 神秘：少年的眼睛
    { n: '19c', img: 'n10', t0: T9.b, fade: 0.3, glow: LAMP10, cam: [[T9.b, 557, 500, 1.5], [T9.c + 0.3, 575, 500, 1.5]] },                    // 思念：旅人的背影
    { n: '19d', img: 'n12', t0: T9.c, fade: 0.3, cam: [[T9.c - 0.2, 880, 470, 1.16], [X(10) + 0.4, 870, 470, 1.2]] },                          // 感慨：掌心，停到句末
    { n: '20', img: 'n09', t0: X(10), fade: 0.8, fx: ['stars'], stars: 'n09', cam: [[X(10) - 0.4, BOX[0], BOX[1], BOX[2]]] },                  // 20 星辰（无人）
    { n: '21', img: 'n10', t0: C(10, 1), fade: 0.4, fx: ['stars', 'warm'], stars: 'n10', cam: [[C(10, 1), BOX[0], BOX[1], BOX[2]]] },          // 21 月亮（无舟无人）
    { n: '22', img: 'n11b', t0: C(10, 2), fade: 0.4, fx: ['leaf'], leaf: 'hang', cam: [[C(10, 2), BOX[0], BOX[1], BOX[2]]] },                  // 22 树叶本身（看不见手）
    { n: '23–24', img: 'n13', t0: X(11), fade: 1.5, fx: ['refl'], cam: [                                    // 23 蝶柜：倒影浮出来，看清眼睛；24 移向蓝蝶
      [X(11) - 0.75, 900, 470, 1.06], [C(11, 1) - 0.2, 836, 470.5, 1.0], [C(11, 1) + 1.7, 560, 380, 1.38], [C(11, 2) - 0.2, 560, 380, 1.4],
      [L(11).s1 + 0.3, 1100, 410, 1.42], [X(12) + 0.6, 1110, 410, 1.44]] },
    { n: '25', img: 'n14', t0: X(12), fade: 1.4, glow: SUN14, fx: ['dust'], cam: [                          // 25 鲸与人：先找到那件深色大衣，再退到整幅
      [X(12) - 0.7, 557, 627, 1.5], [C(12, 1) + 0.6, 557, 627, 1.5], [C(12, 2) + 2.6, 836, 470.5, 1.0], full(X(13))] },
    { n: '26–27', img: 'n16', t0: X(13), fade: 1.4, fx: ['easel', 'clouds2'], camf: easel },                // 26 画中的河谷 → 27 画布的边、画家、画外的群山
    { n: '28', img: 'b01', t0: X(14), fade: 1.5, fx: ['book'], cam: [                                       // 28 山坡书页，右页是她的星图
      full(X(14) - 0.75), full(L(14).s0 + 0.3), [L(14).s1 + 0.2, 990, 330, 1.42], [X(15) + 0.5, 992, 328, 1.44]] },
    { n: '29', img: 'b04', t0: X(15), fade: 1.3, cam: [                                                     // 29 门内：握着门把的手
      [X(15) - 0.65, 1040, 430, 1.4], [C(15, 1) - 0.1, 1000, 440, 1.3]] },
    { n: '30', img: 'b05', t0: C(15, 1), fade: 0.4, cam: [                                                  // 30 门开了，外面站着一位长者
      [C(15, 1) - 0.2, 1000, 440, 1.3], full(L(15).s1 + 0.3)] },
    { n: '31', img: 'n03', t0: X(16), fade: 1.4, glow: CANDLE3, fx: ['stars'], stars: 'n03', cam: [         // 31 观测台：沿镜筒从星辰走到目镜
      [X(16) - 0.7, 1300, 200, 1.4], [L(16).s0 + 0.3, 1300, 200, 1.4], [C(16, 1) - 0.2, 620, 330, 1.45]] },
    { n: '32', img: 'b02', t0: C(16, 1), fade: 0.9, cam: [                                                  // 32 镜前：镜中的眼睛
      [C(16, 1) - 0.45, 900, 440, 1.12], [L(16).s1 + 0.4, 960, 400, 1.4], [X(17) + 0.6, 962, 398, 1.42]] },
    { n: '33', img: 'n09', t0: X(17), fade: 1.5, fx: ['stars'], stars: 'n09', cam: [                        // 33 先看银河（同画面 20），「我们」时退到整幅，少年和狗入画
      [X(17) - 0.75, BOX[0], BOX[1], BOX[2]], [C(17, 1) + 0.9, BOX[0], BOX[1], BOX[2]], full(L(17).s1 + 0.2)] },
    { n: '34', img: 'n17', t0: X(18), fade: 1.8, glow: HOME17, fx: ['stars', 'warm'], stars: 'n17', cam: [  // 34 一条河的入夜：整句留在全幅
      [X(18) - 0.9, 720, 500, 1.12], full(L(18).s1 + 0.3), full(TL.dur)] }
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
      SB.show(e, q[3] + q[4] * (0.7 * Math.sin(2 * PI * t / q[5] + q[6]) + 0.3 * Math.sin(2 * PI * t / (q[5] * 0.37) + 2 * q[6])) + fl);
    }
  }

  /* ---------- 程序加的东西：每一种 build(og, df, shot) 返回 draw(t, cam) ---------- */
  var FX = {};
  /* 星光：亮点的位置是 build 时在原画上找出来的，闪烁正好落在画里的星上 */
  function twinkle(pts, col, r, seed) {
    return function (g, df) {
      var f = grad(df, [[0, '#ffffff', 1], [0.3, col, 0.75], [1, col, 0]]), rn = SB.rng(seed), q = pts.map(function (p) {
        var e = el('circle', { cx: p[0], cy: p[1], r: r * (0.7 + 0.6 * rn()), fill: f }, g); e.style.mixBlendMode = 'screen';
        e._w = 1.3 + 2.6 * rn(); e._ph = 6.28 * rn(); return e;
      });
      return function (t) { for (var i = 0; i < q.length; i++) { var v = 0.5 + 0.5 * Math.sin(t * q[i]._w + q[i]._ph); SB.show(q[i], 0.05 + 0.95 * v * v * v); } };
    };
  }
  FX.stars = function (g, df, s) { return twinkle(SP[s.stars].s, '#cfe0ff', 9, 11)(g, df); };
  FX.warm = function (g, df, s) { return twinkle(SP[s.stars].w, '#ffd98a', 11, 23)(g, df); };
  /* 03 火星：从火堆往上飘 */
  FX.sparks = function (g, df) {
    var f = grad(df, [[0, '#fff2c0', 1], [0.4, '#ffb050', 0.8], [1, '#ff8030', 0]]), rn = SB.rng(77), q = [], i, e;
    for (i = 0; i < 16; i++) { e = el('circle', { r: 4 + 3 * rn(), fill: f }, g); e.style.mixBlendMode = 'screen'; e._s = 0.22 + 0.2 * rn(); e._ph = rn(); e._dx = -40 + 110 * rn(); e._w = 3 + 3 * rn(); q.push(e); }
    return function (t) {
      for (var i = 0; i < q.length; i++) {
        var e = q[i], u = (t * e._s + e._ph) % 1;
        e.setAttribute('cx', f1(392 + e._dx * u + 10 * Math.sin(t * e._w + i))); e.setAttribute('cy', f1(440 - 250 * u));
        SB.show(e, 0.95 * Math.min(1, u * 8) * (1 - u) * (1 - u));
      }
    };
  };
  /* 02 云影：几团很软的暗影从左往右走，只落在山和河上（天空不遮） */
  function clouds(list, clip, speed, o) {
    return function (g, df) {
      var cp = el('clipPath', { id: 'cp' + (uid++) }, df); el('path', { d: clip }, cp);
      var z = el('g', { 'clip-path': 'url(#' + cp.id + ')' }, g), f = grad(df, [[0, '#18233f', o], [0.55, '#18233f', o * 0.6], [1, '#18233f', 0]]);
      z.style.mixBlendMode = 'multiply';
      var q = list.map(function (p) { var e = el('ellipse', { cx: 0, cy: 0, rx: p[2], ry: p[3], fill: f }, z); e._p = p; return e; });
      return function (t) { for (var i = 0; i < q.length; i++) { var p = q[i]._p; tf(q[i], 'translate(' + f1(p[0] + speed * t * (p[4] || 1)) + ',' + f1(p[1] + 6 * Math.sin(t * 0.3 + i)) + ')'); } };
    };
  }
  FX.clouds = function (g, df, s) {
    var d = clouds([[-150, 330, 330, 80], [380, 430, 380, 95, 0.9], [-520, 520, 420, 110, 1.1], [900, 300, 300, 70, 0.8], [-900, 400, 380, 90]],
      'M0,250 L500,225 L1000,215 L1180,150 L1260,235 L1345,150 L1672,235 V941 H0Z', 62, 0.66)(g, df);
    return function (t) { d(t - s.t0 + 3); };
  };
  FX.clouds2 = function (g, df, s) {                                  // 27：画外的云影在走（只在画布右边和上面的远山上；画里的不动）
    var d = clouds([[1150, 430, 260, 75], [900, 110, 320, 60, 0.7], [700, 470, 240, 70, 1.1]], 'M1178,120 H1672 V640 H1178Z M0,60 H1672 V178 H0Z', 30, 0.6)(g, df);
    return function (t) { d(t - s.t0); };
  };
  /* 09 天球：四个环各自转。每个环是整幅原画的一份拷贝，裁成相邻两条金线之间的圆环（金线各留 2 像素不动） */
  FX.rings = function (g, df) {
    var R = [111, 145, 179, 213, 247], SPD = [5.2, -3.6, 2.6, -1.9], cx = 834, cy = 423, q = [], i;
    function circ(r) { return 'M' + (cx + r) + ',' + cy + 'A' + r + ',' + r + ' 0 1 0 ' + (cx - r) + ',' + cy + 'A' + r + ',' + r + ' 0 1 0 ' + (cx + r) + ',' + cy + 'Z'; }
    for (i = 0; i < 4; i++) {
      var cp = el('clipPath', { id: 'cp' + (uid++) }, df); el('path', { d: circ(R[i + 1] - 2.5) + circ(R[i] + 2.5), 'clip-rule': 'evenodd' }, cp);
      var z = el('g', { 'clip-path': 'url(#' + cp.id + ')' }, g);
      q.push(el('image', { href: 'img/n04.jpg' + V, width: W, height: H, preserveAspectRatio: 'none' }, z));
    }
    return function (t) { for (var i = 0; i < 4; i++) tf(q[i], 'rotate(' + (Math.round(SPD[i] * t * 100) / 100) + ' ' + cx + ' ' + cy + ')'); };
  };
  /* 10、11、13 泉水：瀑布里往下走的水线，水面上闪的亮斑。三个镜头用同一个时间，换画时水不跳 */
  FX.spring = function (g, df, s) {
    var rn = SB.rng(505), q = [], lines = [], i, e;
    var FALL = [[1452, 372, 1340, 480, 1318, 630], [1430, 368, 1330, 470, 1300, 632], [1412, 372, 1322, 480, 1284, 634], [1396, 384, 1312, 500, 1272, 636], [1442, 366, 1352, 470, 1334, 628]];
    FALL.forEach(function (p, k) {
      e = el('path', { d: 'M' + p[0] + ',' + p[1] + ' Q' + p[2] + ',' + p[3] + ' ' + p[4] + ',' + p[5], fill: 'none', stroke: '#ffffff', 'stroke-width': 5, 'stroke-linecap': 'round', 'stroke-opacity': 0.5, 'stroke-dasharray': (22 + 9 * k) + ' ' + (46 + 13 * k) }, g);
      e.style.mixBlendMode = 'screen'; e._sp = 150 + 30 * k; lines.push(e);
    });
    var f = grad(df, [[0, '#fff6c8', 1], [0.5, '#ffe9a0', 0.5], [1, '#ffe9a0', 0]]);
    for (i = 0; i < 46; i++) {
      var x = 120 + 1500 * rn(), y = 655 + 260 * rn(); if (x < 640 && y < 770) { x += 640; }
      e = el('ellipse', { cx: x, cy: y, rx: 16 + 16 * rn(), ry: 3.5 + 2 * rn(), fill: f }, g); e.style.mixBlendMode = 'screen'; e._w = 1.2 + 2.2 * rn(); e._ph = 6.28 * rn(); q.push(e);
    }
    var foam = el('ellipse', { cx: 1300, cy: 640, rx: 90, ry: 16, fill: f }, g); foam.style.mixBlendMode = 'screen';
    return function (t) {
      var i, v;
      for (i = 0; i < lines.length; i++) lines[i].setAttribute('stroke-dashoffset', f1(-lines[i]._sp * t));
      for (i = 0; i < q.length; i++) { v = 0.5 + 0.5 * Math.sin(t * q[i]._w + q[i]._ph); SB.show(q[i], 0.85 * v * v); }
      SB.show(foam, 0.45 + 0.25 * Math.sin(t * 9) + 0.15 * Math.sin(t * 14.3));
    };
  };
  /* 12 水里的脸：整幅切成 6 像素高的横条，一行一行左右晃；岸上的后脑和衣领是真人，盖回去不晃 */
  FX.pool = function (g, df, s) {
    var RH = 6, rows = [], y, e, a0 = C(4, 5), a1 = L(4).s1 - 0.4;
    for (y = 0; y < H; y += RH) {
      e = el('image', { href: 'img/n07.jpg' + V, width: W, height: H, preserveAspectRatio: 'none' }, g);
      e.style.clipPath = 'inset(' + y + 'px 0 ' + Math.max(0, H - y - RH - 1) + 'px 0)'; e._y = y; rows.push(e);
    }
    var cp = el('clipPath', { id: 'cp' + (uid++) }, df); el('path', { d: 'M0,0 H250 L318,90 L345,250 L330,400 L285,520 L215,610 L225,690 L285,790 L300,941 H0Z' }, cp);
    var head = el('g', { 'clip-path': 'url(#' + cp.id + ')' }, g);
    el('image', { href: 'img/n07.jpg' + V, width: W, height: H, preserveAspectRatio: 'none' }, head);
    return function (t) {
      var A = 3 + 26 * (1 - ss(a0 + 0.5, a1, t)), i, yy;
      for (i = 0; i < rows.length; i++) {
        yy = rows[i]._y;
        tf(rows[i], 'translate(' + f1(A * (Math.sin(yy * 0.05 - t * 3.4) + 0.55 * Math.sin(yy * 0.118 + t * 2.3 + 1)) * 0.65) + ',0)');
      }
    };
  };
  /* 14 睡着的狗：身上那一块很慢地起伏（原画的一份拷贝，椭圆软边） */
  FX.dog = function (g, df) {
    var m = el('mask', { id: 'mk' + (uid++), maskUnits: 'userSpaceOnUse', x: 0, y: 0, width: W, height: H }, df);
    el('ellipse', { cx: 1190, cy: 640, rx: 330, ry: 170, fill: grad(df, [[0, '#fff', 1], [0.55, '#fff', 1], [1, '#fff', 0]]) }, m);
    var z = el('g', { mask: 'url(#' + m.id + ')' }, g), im = el('image', { href: 'img/n08.jpg' + V, width: W, height: H, preserveAspectRatio: 'none' }, z);
    return function (t) {
      var b = 0.5 - 0.5 * Math.cos(2 * PI * t / 3.8);
      tf(im, 'translate(1190,790) scale(' + (1 + 0.008 * b) + ',' + (1 + 0.05 * b) + ') translate(-1190,-790)');
    };
  };
  /* 17、22 银杏叶：单独一层，绕叶面中心 (782,394) 转；fall = 从树冠落到离手还有一点；hang = 悬在半空慢慢飘 */
  FX.leaf = function (g, df, s) {
    var b = LY.leaf, e = el('image', { href: 'img/leaf.png' + V, x: b[0], y: b[1], width: b[2], height: b[3] }, g), px = 782, py = 394;
    var rn = SB.rng(9), small = [], i, k;
    for (i = 0; i < (s.leaf === 'fall' ? 5 : 3); i++) {              // 背景里再飘几片小的（同一张叶子缩小）
      k = el('image', { href: 'img/leaf.png' + V, x: b[0], y: b[1], width: b[2], height: b[3], opacity: 0.9 }, g);
      k._x = 950 + 650 * rn(); k._s = 0.28 + 0.16 * rn(); k._ph = rn(); k._sp = 0.1 + 0.05 * rn(); k._w = 1.5 + rn(); small.push(k);
    }
    g.insertBefore(e, null);
    return function (t) {
      var u, dx, dy, a, sx, i, k;
      if (s.leaf === 'fall') {
        u = clamp((t - (s.t0 - 0.2)) / (C(8, 1) + 0.3 - (s.t0 - 0.2)));
        var v = 1 - Math.pow(1 - u, 1.5);
        dx = lerp(190, -70, v) + 60 * Math.sin(2 * PI * 2.1 * u) * (1 - 0.4 * u); dy = lerp(-330, 150, v);
        a = 34 * Math.sin(2 * PI * 2.1 * u + 1.2) * (1 - 0.35 * u); sx = 0.62 + 0.38 * Math.cos(2 * PI * 1.6 * u);
      } else {
        u = t - s.t0;
        dx = 26 * Math.sin(u * 0.9) + 6 * u; dy = -70 + 70 * ss(-0.5, 2.2, u) + 5 * u;
        a = 16 * Math.sin(u * 1.1 + 0.6); sx = 0.8 + 0.2 * Math.cos(u * 1.3);
      }
      tf(e, 'translate(' + f1(px + dx) + ',' + f1(py + dy) + ') rotate(' + f1(a) + ') scale(' + (Math.round(sx * 1000) / 1000) + ',1) translate(' + (-px) + ',' + (-py) + ')');
      for (i = 0; i < small.length; i++) {
        k = small[i]; u = ((t * k._sp + k._ph) % 1);
        tf(k, 'translate(' + f1(k._x + 40 * Math.sin(t * k._w + i)) + ',' + f1(150 + 560 * u) + ') rotate(' + f1(50 * Math.sin(t * k._w * 0.8 + i * 2)) + ') scale(' + f1(k._s * (0.6 + 0.4 * Math.cos(t * k._w * 1.3 + i)) * 100) / 100 + ',' + k._s + ') translate(' + (-px) + ',' + (-py) + ')');
        SB.show(k, 0.9 * Math.min(1, u * 6) * Math.min(1, (1 - u) * 5));
      }
    };
  };
  /* 23–24 玻璃上的倒影：单独一层。「内在的主观世界」时浮出来；镜头右移时稍稍落后 */
  FX.refl = function (g) {
    var b = LY.refl, e = el('image', { href: 'img/refl.png' + V, x: b[0], y: b[1], width: b[2], height: b[3] }, g), a = C(11, 1);
    return function (t, c) {
      SB.show(e, 0.06 + 0.94 * ss(a - 0.2, a + 2.0, t));
      tf(e, 'translate(' + f1(0.1 * Math.max(0, c[0] - 560)) + ',0)');
    };
  };
  /* 25 光柱里的浮尘 */
  FX.dust = function (g, df) {
    var f = grad(df, [[0, '#fff6d8', 1], [1, '#ffe9b0', 0]]), rn = SB.rng(41), q = [], i, e;
    for (i = 0; i < 46; i++) {
      e = el('circle', { r: 2.6 + 2.6 * rn(), fill: f }, g); e.style.mixBlendMode = 'screen';
      e._x = 110 + 620 * rn(); e._y = 90 + 520 * rn(); e._w = 0.2 + 0.3 * rn(); e._ph = 6.28 * rn(); e._d = 22 + 30 * rn(); q.push(e);
    }
    return function (t) {
      for (var i = 0; i < q.length; i++) {
        var e = q[i];
        e.setAttribute('cx', f1(e._x + e._d * Math.sin(t * e._w + e._ph) + 5 * t)); e.setAttribute('cy', f1(e._y + 0.6 * e._d * Math.cos(t * e._w * 0.7 + e._ph) + 4 * t));
        SB.show(e, 0.75 * (0.5 + 0.5 * Math.sin(t * e._w * 2.3 + e._ph * 2)));
      }
    };
  };
  /* 26–27 画布上的高清 N15（README：左上 (422,181)，宽 752、高 423；底图里的缩图逐像素对得上） */
  FX.easel = function (g) {
    el('image', { href: 'img/n15.jpg' + V, x: 422, y: 181, width: 752, height: 423, preserveAspectRatio: 'none' }, g);
    return function () {};
  };
  /* 28 她膝上那一页的星图（照第一幕：右页四角实测，星图照网站的画法） */
  var HER = { natal: [['sun', 24], ['moon', 172], ['mercury', 52], ['venus', 338], ['mars', 250], ['jupiter', 118], ['saturn', 292]],
    aspects: [[1, 2, 'tri'], [2, 6, 'tri'], [6, 1, 'tri'], [0, 5, 'sq'], [0, 6, 'sq'], [3, 4, 'sq'], [2, 5, 'sx']] };
  var PAGE = { c: [1008, 282], u: [91.25, 25.5], v: [-47.75, 120.5], ku: 0.86, kv: 0.63 };
  FX.book = function (g) {
    var m = PAGE, a = m.u[0] * m.ku / 400, b = m.u[1] * m.ku / 400, c = m.v[0] * m.kv / 400, d = m.v[1] * m.kv / 400;
    var pg = el('g', { transform: 'matrix(' + [a, b, c, d, m.c[0], m.c[1]].map(function (x) { return Math.round(x * 100000) / 100000; }).join(',') + ')', opacity: 0.8 }, g);
    pg.style.mixBlendMode = 'multiply'; SB.chartWheel(pg, HER);
    return function () {};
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
    SB.clock.noWoman = true;
    G.bg = el('rect', { width: 1920, height: 1080, fill: '#0d1424' }, svg); G.cv = document.getElementById('clock');
    SHOTS.forEach(function (s, i) {
      s.end = i + 1 < SHOTS.length ? SHOTS[i + 1].t0 + SHOTS[i + 1].fade / 2 : TL.dur + 1;
      if (s.canvas) return;
      s.g = el('g', {}, svg); s.g.style.display = 'none'; s.g._hid = 1;
      s.cg = el('g', {}, s.g);
      el('image', { href: 'img/' + s.img + '.jpg' + V, width: W, height: H, preserveAspectRatio: 'none' }, s.cg);
      var og = el('g', {}, s.cg);
      s.dr = (s.fx || []).map(function (k) { return FX[k](og, df, s); });
      if (s.glow) s.gl = buildGlow(og, df, s.glow);
      if (!seen[s.img]) { seen[s.img] = 1; (new Image()).src = 'img/' + s.img + '.jpg' + V; }
    });
    SB.clock.ready.then(function () { G._cv = undefined; if (G.t !== undefined) SB.render(G.t); });     // 钟表图层到齐后补画一次
  };

  SB.render = function (t) {
    var i, j, s, c, v, cvOn = false;
    G.t = t;
    for (i = 0; i < SHOTS.length; i++) {
      s = SHOTS[i];
      v = t >= s.end ? 0 : (s.fade ? ss(s.t0 - s.fade / 2, s.t0 + s.fade / 2, t) : (t >= s.t0 ? 1 : 0));
      if (s.canvas) {                       // 画布在 SVG 底下：这一镜期间把 SVG 的底色撤掉，上一镜淡出、下一镜淡入
        cvOn = t > s.t0 - s.fade / 2 && t < s.end;
        if (cvOn) { SHOTS[i - 1].out = 1 - v; if (SB.clock.ok) SB.clock.render(t - (s.t0 - s.fade / 2) + 40, key(s.a, t), key(s.b, t)); }
        else SHOTS[i - 1].out = undefined;
        continue;
      }
      SB.show(s.g, v); if (v <= 0.004) continue;
      c = s.camf ? s.camf(t) : camAt(s.cam, t);
      tf(s.cg, 'translate(' + f1(960 - c[0] * c[2] * K) + ',' + f1(540 - c[1] * c[2] * K) + ') scale(' + Math.round(c[2] * K * 10000) / 10000 + ')');
      for (j = 0; j < s.dr.length; j++) s.dr[j](t, c);
      if (s.gl) drawGlow(s.gl, t);
    }
    for (i = 0; i < SHOTS.length; i++) if (SHOTS[i].out !== undefined && SHOTS[i].g) SB.show(SHOTS[i].g, SHOTS[i].out);   // 钟表前一镜：在画布上淡出
    SB.show(G.bg, cvOn ? 0 : 1);
    if (G._cv !== cvOn) { G.cv.style.display = cvOn ? 'block' : 'none'; G._cv = cvOn; }
    /* 这一幕开头不亮起、结尾不收暗：前面接第三幕窗边的整幅，后面第五幕从入夜的河谷接 */
  };
})();
