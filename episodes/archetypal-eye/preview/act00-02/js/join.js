/* 序幕 + 第一幕 + 第二幕 接成一段。
   两段各自的镜头表原样用（js/scenes-a.js、js/scenes-b.js 是 build 从 ../act00-01/ 和 ../act02/ 拷来的，要改去那两边改）。
   第二幕开头本来就是第一幕的末帧（雾里的楼，同一个取景），所以在那一帧上换手：t < 换手时刻 画前一段，之后画第二幕（时间减去 off）。 */
(function () {
  'use strict';
  var SB = window.SB, P = window.SB_PARTS, TL = window.TIMELINE = window.TL_ALL, OFF = TL.off, SW = OFF + 0.6, g = [];
  SB.fog0 = OFF;                                   // 第二幕开头的雾接着前面的时间走
  SB.build = function (svg) { P.forEach(function (p, i) { g[i] = SB.el('g', {}, svg); p.build(g[i]); }); };
  SB.render = function (t) {
    var k = t < SW ? 0 : 1;
    g[0].style.display = k ? 'none' : ''; g[1].style.display = k ? '' : 'none';
    if (k) P[1].render(t - OFF); else P[0].render(t);
  };
})();
