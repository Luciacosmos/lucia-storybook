/* 序幕 + 第一幕 至 第七幕 接成一段。
   七段各自的镜头表原样用（js/scenes-a.js … -g.js 是 build 从 ../act00-01/ 到 ../act07/ 拷来的，要改去那几边改）。
   每一段的开头都是前一段的末帧（雾里的楼；空办公室；门灯亮着的家门口；上班路；空白的纸页；暖纸上的两枚符号），同一个取景，所以在那一帧上换手，之后画后一段（时间减去它的起点）。 */
(function () {
  'use strict';
  var SB = window.SB, P = window.SB_PARTS, TL = window.TIMELINE = window.TL_ALL, g = [];
  var OFFS = [0, TL.off, TL.off3, TL.off4, TL.off5, TL.off6, TL.off7], SW = [TL.off + 0.6, TL.off3 + 0.6, TL.off4 + 0.6, TL.off5 + 0.6, TL.off6 + 0.6, TL.off7 + 0.6];
  SB.fog0 = TL.off;                                // 第二幕开头的雾接着前面的时间走
  SB.build = function (svg) { P.forEach(function (p, i) { g[i] = SB.el('g', {}, svg); p.build(g[i]); }); };
  SB.render = function (t) {
    var k = t < SW[0] ? 0 : t < SW[1] ? 1 : t < SW[2] ? 2 : t < SW[3] ? 3 : t < SW[4] ? 4 : t < SW[5] ? 5 : 6;
    for (var i = 0; i < g.length; i++) g[i].style.display = i === k ? '' : 'none';
    P[k].render(t - OFFS[k]);
  };
})();
