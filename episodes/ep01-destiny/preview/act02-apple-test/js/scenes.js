/* 苹果与月亮｜落果试镜（EP01 第一幕 12 末帧 → 第二幕 01–02）
   四层原画（images/apple-tree，1672×941，同一原点）放在同一个变换里，按原图等比铺满 1920×1080。
   每一帧只由时间 t 算出来：暂停、拖动、重播都和从头播到那一秒一样。 */
(function () {
  'use strict';
  var SB = window.SB, el = SB.el, ss = SB.ss, lerp = SB.lerp, clamp = SB.clamp, tf = SB.tf, PI = Math.PI;
  var W = 1672, H = 941, K = 1920 / W;
  var L = {
    leaf1: { pivot: [570, 295], c: [494, 328] },     // 左侧长叶：支点在叶柄；c 是叶片中心，落下时绕它打旋
    leaf2: { pivot: [601, 305], c: [670, 283] },     // 右侧短叶
    apple: { pivot: [601, 306], c: [605, 399] }      // 苹果：挂着时绕果柄顶端摆，脱枝后绕果心转
  };
  var T_DROP = 2.4, T_L1 = 2.6, T_L2 = 3.1, T_END = 6.8, MOON = [1290, 300];
  var G = {};
  function r2(x) { return Math.round(x * 100) / 100; }

  SB.build = function (svg) {
    var n = 0, files = ['background', 'leaf-01', 'leaf-02', 'apple'];
    svg.style.opacity = 0;                                  // 四层都到齐了再显示，免得先看到空枝
    G.cam = el('g', {}, svg);
    G.px = el('g', { transform: 'scale(' + K + ')' }, G.cam);
    files.forEach(function (f) {
      var im = el('image', { width: W, height: H, preserveAspectRatio: 'none' }, G.px);
      im.addEventListener('load', function () { if (++n === files.length) svg.style.opacity = 1; });
      im.setAttribute('href', 'img/' + f + '.png');
      G[f] = im;
    });
  };

  /* 挂在枝上的摆动：一阵风，先起后收；delay 让右叶比左叶晚一点 */
  function sway(t, amp, delay, tEnd) {
    var u = t - delay; if (u <= 0) return 0;
    var env = ss(0, 0.5, u) * (1 - ss(tEnd - 0.55, tEnd, t));
    return amp * env * (Math.sin(2 * PI * u / 1.35) + 0.3 * Math.sin(2 * PI * u / 0.52 + 1));
  }
  /* 落叶：v 从 0 到 1。下落有快有慢，左右荡，慢慢打旋 */
  function leaf(im, q, t, t0, t1, amp, o) {
    if (t <= t0) { tf(im, 'rotate(' + r2(sway(t, amp, o.delay, t0)) + ' ' + q.pivot[0] + ' ' + q.pivot[1] + ')'); SB.show(im, 1); return; }
    var v = clamp((t - t0) / (t1 - t0), 0, 1);
    var dy = o.drop * (0.82 * Math.pow(v, 1.45) + 0.18 * v - 0.035 * Math.sin(2 * PI * o.f * v) * (1 - v) * v * 4);
    var dx = o.drift * v + o.swing * Math.sin(2 * PI * o.f * v + o.ph) * ss(0, 0.25, v);
    var ang = o.spin * ss(0, 1, v) * 0.6 + o.spin * v * 0.4 + o.rock * Math.sin(2 * PI * o.f * v + o.ph + 0.9) * ss(0, 0.2, v);
    tf(im, 'translate(' + r2(dx) + ',' + r2(dy) + ') rotate(' + r2(ang) + ' ' + q.c[0] + ' ' + q.c[1] + ')');
    SB.show(im, v >= 1 ? 0 : 1);
  }

  SB.render = function (t) {
    // 苹果：微摆约 2°，脱枝前回到竖直；2.4 秒起向下 680·u²，绕果心转约 8°
    var a = G.apple, q = L.apple;
    if (t <= T_DROP) {
      var env = ss(0.1, 0.6, t) * (1 - ss(1.75, T_DROP, t));
      tf(a, 'rotate(' + r2(2 * env * Math.sin(2 * PI * (t - 0.1) / 1.5)) + ' ' + q.pivot[0] + ' ' + q.pivot[1] + ')'); SB.show(a, 1);
    } else {
      var u = clamp((t - T_DROP) / 0.8, 0, 1);
      tf(a, 'translate(0,' + r2(680 * u * u) + ') rotate(' + r2(8 * u) + ' ' + q.c[0] + ' ' + q.c[1] + ')'); SB.show(a, u >= 1 ? 0 : 1);
    }
    // 两片叶：叶尖摆幅约 9 原图像素（左叶尖离支点约 182 像素 → 2.9°；右叶约 140 像素 → 3.7°）
    leaf(G['leaf-01'], L.leaf1, t, T_L1, T_END, 2.9, { delay: 0.15, drop: 720, drift: -70, swing: 62, f: 1.6, ph: 0.4, spin: -150, rock: 22 });
    leaf(G['leaf-02'], L.leaf2, t, T_L2, T_END, 3.7, { delay: 0.5, drop: 760, drift: 46, swing: 48, f: 1.25, ph: 2.6, spin: 115, rock: 18 });
    // 镜头：落果时不动；空枝停半拍后，以月亮为不动点轻推到 1.08 倍，末尾停稳
    var k = lerp(1, 1.08, ss(7.3, 8.7, t)), mx = MOON[0] * K, my = MOON[1] * K;
    tf(G.cam, 'translate(' + r2(mx) + ',' + r2(my) + ') scale(' + Math.round(k * 10000) / 10000 + ') translate(' + r2(-mx) + ',' + r2(-my) + ')');
  };
})();
