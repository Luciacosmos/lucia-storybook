/* 第二幕 · 红披肩女子绘本版（EP01）整幕
   【钟表对照版】和 act02-red-shawl/js/scenes.js 只差画面 07：这里 07 换成分层动画，别的镜头、时间、字幕、配音完全相同。
   01 落果：js/apple-fall.js（已采用的 v3）；第 1 句旁白中间插了 01a 书房一镜：js/study-open.js（2026-12-28）。
   02a–10：十张完整原画原样使用，只动镜头（推拉、横移）和切换；
   另在月亮、油灯、日食、太阳这些本来就发光的地方叠了一层很淡的呼吸光（GLOW，不改原画像素）。
   每一帧只由时间 t 算出来：暂停、拖动、重播、跳到任意一秒，都和从头播到那里一样。
   坐标是原画像素（1672×941）。镜头关键帧写成 [时刻, 中心x, 中心y, 倍数]，贴边时自动收回来，不会露黑边。 */
(function () {
  'use strict';
  var SB = window.SB, el = SB.el, ss = SB.ss, clamp = SB.clamp, tf = SB.tf, PI = Math.PI;
  var TL = window.TIMELINE, W = 1672, H = 941, K = 1920 / W, G = {};
  function L(k) { return TL.shots[k - 1]; }                       // 第 k 句旁白：n0 n1 录音起止，s0 s1 人声起止
  function C(k, j) { return L(k).cues[j].t0; }                    // 第 k 句的第 j 条字幕什么时候出（j 从 0 数）
  function X(k) { return (L(k - 1).s1 + L(k).s0) / 2; }           // 第 k 句之前的换画时刻（前后两句人声的正中）
  var M = TL.marks, T0 = L(2).n0 + 0.9 - 2.4;                     // 落果：v3 里苹果 2.4 秒脱枝 → 对到第 2 句开口后一点

  /* ---------- 十张原画：什么时候出、怎么切、镜头怎么走 ---------- */
  var SHOTS = [
    { id: '02a', t0: X(3), fade: 1.0, cam: [                       // 观察苹果：先看见她蹲下来，再推到手指和苹果之间
      [X(3) - 0.5, 730, 500, 1.12], [L(3).s0 + 0.3, 720, 520, 1.18], [M.sky - 0.5, 868, 760, 2.4]] },
    { id: '02b', t0: M.sky, fade: 0, cam: [                        // 仰望月亮：直接切，侧脸和月牙同框，慢慢拉开
      [M.sky, 850, 380, 1.28], [L(3).n1 + 0.3, 880, 410, 1.12]] },
    { id: '03', t0: X(4), fade: 0.8, cam: [                        // 从大地到星空：从背影拉远，露出河湾和金弧；末句留在全景
      [X(4) - 0.5, 690, 610, 2.05], [L(4).s0 + 0.4, 690, 600, 1.95], [L(4).s1, 836, 470, 1.07], [L(5).n1 + 0.5, 836, 470, 1.0]] },
    { id: '04', t0: X(6), fade: 1.0, cam: [                        // 可以预知的日食：球 → 观测台 → 日食和看投影的两人 → 全幅
      [X(6) - 0.5, 418, 320, 2.0], [C(6, 1) - 1.1, 440, 335, 1.92], [C(6, 1) + 0.9, 850, 300, 1.8],
      [C(6, 2) - 0.7, 880, 300, 1.76], [C(6, 2) + 1.3, 1132, 352, 1.55], [L(6).s1, 1132, 372, 1.62],
      [L(7).s0 + 0.2, 1132, 372, 1.62], [C(7, 1), 836, 470, 1.0]] },
    { id: '05', t0: X(8), fade: 1.0, cam: [                        // 书房里的问题：窗外河谷 → 桌上星图 → 她的手指
      [X(8) - 0.5, 440, 262, 1.9], [L(8).s0 + 0.6, 450, 265, 1.86], [L(9).s0 + 0.4, 1000, 330, 1.5],
      [C(9, 3) + 0.4, 1085, 345, 1.8], [L(9).n1 + 0.5, 1090, 348, 1.86]] },
    { id: '06', t0: X(10), fade: 1.0, cam: [                       // 拉普拉斯的想象：背影 → 上移到透镜 → 推进星系 → 退回整面圆
      [X(10) - 0.5, 836, 650, 1.9], [C(10, 1), 836, 640, 1.85], [L(11).s0 + 0.8, 836, 470, 1.12],
      [C(11, 1), 836, 326, 1.5], [L(11).s1, 836, 322, 1.6], [C(12, 1) + 2.2, 836, 312, 2.1],
      [L(13).s0, 836, 312, 2.1], [L(13).s1, 920, 378, 1.43]] },
    { id: '07', t0: X(14), fade: 1.0, canvas: true, cam: [[0, 836, 470, 1]],      // 钟表宇宙：分层动画（js/clock-scene.js，画在 SVG 底下的画布上）
      a: [[X(14) + 5.5, 0], [X(14) + 12.2, 1]],                                     // 齿轮咬合处看 5 秒（Lucia 2026-12-27 定）→ 6.7 秒移向栈道上的她
      b: [[L(16).s0 + 0.3, 0], [L(16).s1 - 1.0, 1]] },                               // 第 16 句里拉远到全景，句尾前 1 秒到位
    { id: '08', t0: X(17), fade: 1.0, cam: [                       // 伸向摇柄的手：沿视线推，停在指尖和摇柄之间那道空隙
      [X(17) - 0.5, 760, 430, 1.1], [L(17).s1, 860, 450, 1.36], [L(18).s0, 860, 450, 1.36],
      [C(18, 2) + 1.2, 1000, 488, 1.95], [L(18).n1 + 0.5, 1004, 490, 2.02]] },
    { id: '09', t0: X(19), fade: 1.0, cam: [                       // 命运之路：脚下刻度 → 沿路到桥（多停一拍）→ 站台 → 信封和空房间 → 全景 → 她和刻度盘
      [X(19) - 0.5, 418, 694, 2.0], [C(19, 2) - 0.3, 430, 690, 1.94], [C(19, 3) + 0.6, 1090, 400, 1.75],
      [M.part - 0.1, 1090, 400, 1.8], [M.gain - 0.35, 800, 277, 1.7], [M.gain + 0.05, 800, 277, 1.7], [M.lose + 0.5, 1180, 277, 1.7],
      [C(20, 2) + 0.2, 1180, 277, 1.7], [C(20, 3) + 1.6, 836, 470, 1.0], [L(21).s0, 836, 470, 1.0], [L(21).n1 + 0.4, 597, 600, 1.4]] },
    { id: '10', t0: X(22), fade: 1.3, cam: [                       // 回到树下：短叠化到书页 → 全景 → 推向右下的苹果
      [X(22) - 0.65, 640, 380, 1.55], [C(22, 2), 660, 390, 1.45], [L(22).s1, 836, 470, 1.0],
      [L(23).s0 + 0.3, 836, 470, 1.0], [C(23, 2) + 0.6, 1145, 740, 2.3], [TL.dur, 1145, 760, 2.75]] }
  ];
  /* 呼吸光：[x, y, 半径, 亮度, 起伏, 周期秒, 相位, 颜色?]，叠在原画上（滤色），原画本身不动 */
  var WARM = '#ffdf9a', GLOW = {
    '02a': [[1421, 184, 150, 0.20, 0.13, 4.6, 0]],
    '02b': [[1388, 192, 150, 0.22, 0.14, 4.6, 1]],
    '03': [[1301, 184, 130, 0.20, 0.12, 4.8, 0], [376, 119, 46, 0.3, 0.3, 2.6, 0.5], [1013, 261, 42, 0.3, 0.3, 3.1, 2.2], [490, 368, 42, 0.3, 0.3, 2.9, 4.0], [1349, 440, 40, 0.3, 0.3, 3.4, 1.3]],
    '04': [[1413, 150, 210, 0.20, 0.16, 3.6, 0, '#fff0cc'], [1446, 522, 60, 0.22, 0.16, 3.6, 0.6, '#fff0cc']],
    '05': [[808, 255, 210, 0.20, 0.10, 1.9, 0], [808, 255, 120, 0.10, 0.10, 0.47, 1.1], [582, 125, 70, 0.16, 0.10, 4.4, 2]],
    '06': [[836, 309, 120, 0.26, 0.16, 3.8, 0], [836, 320, 330, 0.07, 0.05, 6.0, 1.5, '#bcd0ff']],
    '08': [[831, 142, 150, 0.20, 0.13, 4.2, 0.8]],
    '09': [[304, 181, 110, 0.20, 0.12, 4.6, 0], [1242, 298, 56, 0.2, 0.14, 3.9, 1.4], [702, 209, 44, 0.22, 0.16, 2.3, 0.3], [1435, 67, 60, 0.22, 0.16, 3.0, 2.4]],
    '10': [[1471, 159, 140, 0.20, 0.13, 4.6, 0], [1150, 800, 130, 0.14, 0.12, 3.2, 1.0, '#ffc070']]
  };

  function camAt(ks, t) {
    var a, b, u, i;
    if (t <= ks[0][0]) a = b = ks[0], u = 0;
    else if (t >= ks[ks.length - 1][0]) a = b = ks[ks.length - 1], u = 0;
    else { i = 1; while (t > ks[i][0]) i++; a = ks[i - 1]; b = ks[i]; u = ss(a[0], b[0], t); }
    var s = Math.exp(Math.log(a[3]) + (Math.log(b[3]) - Math.log(a[3])) * u);     // 倍数按比例变，推拉才匀
    var cx = a[1] + (b[1] - a[1]) * u, cy = a[2] + (b[2] - a[2]) * u;
    return [clamp(cx, W / 2 / s, W - W / 2 / s), clamp(cy, H / 2 / s, H - H / 2 / s), s];
  }
  SB._cam = function (id, t) { for (var i = 0; i < SHOTS.length; i++) if (SHOTS[i].id === id) return camAt(SHOTS[i].cam, t); };
  SB._shots = SHOTS;

  SB.build = function (svg) {
    var df = el('defs', {}, svg);
    G.bg = el('rect', { width: 1920, height: 1080, fill: '#0d1424' }, svg); G.cv = document.getElementById('clock');
    G.apple = el('g', {}, svg); G.appleIn = el('g', {}, G.apple); SB.appleFall(G.appleIn);
    SB.studyBuild(svg, df);                                 // 01a 十七世纪的书房（js/study-open.js）：盖在苹果树上面，只在第 1 句那几秒出现
    SHOTS.forEach(function (s, i) {
      s.end = i + 1 < SHOTS.length ? SHOTS[i + 1].t0 + SHOTS[i + 1].fade / 2 : TL.dur + 1;
      s.g = el('g', {}, svg); s.g.style.display = 'none'; s._hid = 1;
      s.cg = el('g', {}, s.g);
      if (s.canvas) { s.gl = []; SHOTS[i - 1].out = s; return; }
      el('image', { href: 'img/' + s.id + '.jpg', width: W, height: H, preserveAspectRatio: 'none' }, s.cg);
      s.gl = (GLOW[s.id] || []).map(function (q, j) {
        var id = 'gl' + s.id + '_' + j, c = q[7] || WARM, rg = el('radialGradient', { id: id }, df);
        el('stop', { offset: 0, 'stop-color': c, 'stop-opacity': 1 }, rg); el('stop', { offset: 0.45, 'stop-color': c, 'stop-opacity': 0.42 }, rg); el('stop', { offset: 1, 'stop-color': c, 'stop-opacity': 0 }, rg);
        var e = el('circle', { cx: q[0], cy: q[1], r: q[2], fill: 'url(#' + id + ')' }, s.cg); e.style.mixBlendMode = 'screen'; e._q = q; return e;
      });
      (new Image()).src = 'img/' + s.id + '.jpg';             // 先把图取回来，换画时不等
    });
    SB.clock.ready.then(function () { G._cv = undefined; if (G.t !== undefined) SB.render(G.t); });     // 钟表图层到齐后补画一次（暂停着拖到这一镜时也能看到）
    G.appleEnd = SHOTS[0].t0 + SHOTS[0].fade / 2;
    G.veil = el('rect', { width: 1920, height: 1080, fill: '#0a1020' }, svg);
  };

  SB.render = function (t) {
    var i, j, s, e, q, c, v;
    G.t = t;
    if (t <= G.appleEnd) { SB.show(G.apple, 1); SB.appleDraw(t - T0); } else SB.show(G.apple, 0);
    SB.studyDraw(t);
    for (i = 0; i < SHOTS.length; i++) {
      s = SHOTS[i];
      v = t >= s.end ? 0 : (s.fade ? ss(s.t0 - s.fade / 2, s.t0 + s.fade / 2, t) : (t >= s.t0 ? 1 : 0));
      if (s.canvas) {                       // 画布在 SVG 底下：这一镜期间把 SVG 的底色撤掉，上一镜淡出、下一镜淡入，等于前后各一次叠化
        var on = t > s.t0 - s.fade / 2 && t < s.end;
        SB.show(G.bg, on ? 0 : 1);
        if (G._cv !== on) { G.cv.style.display = on ? 'block' : 'none'; G._cv = on; }
        if (on && SB.clock.ok) SB.clock.render(t - (s.t0 - s.fade / 2), clamp((t - s.a[0][0]) / (s.a[1][0] - s.a[0][0])), clamp((t - s.b[0][0]) / (s.b[1][0] - s.b[0][0])));
        continue;
      }
      if (s.out) v *= 1 - ss(s.out.t0 - s.out.fade / 2, s.out.t0 + s.out.fade / 2, t);
      SB.show(s.g, v); if (v <= 0.004) continue;
      c = camAt(s.cam, t);
      tf(s.cg, 'translate(' + SB.f1(960 - c[0] * c[2] * K) + ',' + SB.f1(540 - c[1] * c[2] * K) + ') scale(' + Math.round(c[2] * K * 10000) / 10000 + ')');
      for (j = 0; j < s.gl.length; j++) { e = s.gl[j]; q = e._q; SB.show(e, q[3] + q[4] * Math.sin(2 * PI * t / q[5] + q[6])); }
    }
    SB.show(G.veil, Math.max(1 - ss(0, 0.9, t), ss(TL.dur - 1.3, TL.dur - 0.1, t)));       // 开头从暗处亮起，结尾收暗
  };
})();
