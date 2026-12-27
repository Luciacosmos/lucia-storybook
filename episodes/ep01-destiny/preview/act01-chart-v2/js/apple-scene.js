/* 苹果树分层原画（images/apple-tree/v2 的 13 层）+ 落果试镜 v3 的风。
   这里是第一幕结尾用的：苹果一直挂在枝上，落果留到第二幕。
   用法：var ap = SB.appleScene(parentGroup, defs); 每帧 ap.draw(tw, calm)
   tw 是这一景自己的秒数（第一阵风 0.35 秒到，第二阵 4.05 秒到）；calm 0…1，1 时风完全停下、回到静止姿态。
   parentGroup 里是原图像素坐标（1672×941），镜头变换由外面管。 */
(function () {
  'use strict';
  var SB = window.SB, el = SB.el, ss = SB.ss, clamp = SB.clamp, tf = SB.tf, PI = Math.PI;
  function r2(x) { return Math.round(x * 100) / 100; }
  function rot(a, p) { return 'rotate(' + r2(a) + ' ' + r2(p[0]) + ' ' + r2(p[1]) + ')'; }
  var GUST1 = 0.35, GUST2 = 4.05;
  function gust(u) {
    if (u <= 0) return 0;
    return ss(0, 0.35, u) * Math.exp(-u / 1.25) * 1.3 + 0.36 * ss(0.25, 0.8, u) * Math.exp(-u / 1.5) * Math.sin(2 * PI * (u - 0.25) / 1.3);
  }
  function wind(t, delay, ph, per) {
    var g = gust(t - GUST1 - delay) + 0.82 * gust(t - GUST2 - delay);
    var live = ss(GUST1 + delay, GUST1 + delay + 0.6, t);
    var fl = (0.1 + 0.12 * Math.min(1, g)) * Math.sin(2 * PI * t / (per || 1.7) + ph) + 0.04 * Math.sin(2 * PI * t / 0.63 + ph * 2.3);
    return -(g + live * fl);
  }
  function swing(u) { return u <= 0 ? 0 : 8.5 * ss(0, 0.3, u) * Math.exp(-u / 1.2) * Math.sin(2 * PI * u / 1.15); }

  SB.appleScene = function (px, df) {
    var A = window.APPLE, W = A.w, H = A.h, LY = A.layers, G = {}, i, uid = 'ap' + (SB._apN = (SB._apN || 0) + 1);
    function img(name, parent) { var l = LY[name]; return el('image', { href: l.src, x: l.x, y: l.y, width: l.w, height: l.h }, parent); }
    el('image', { href: A.base, width: W, height: H, preserveAspectRatio: 'none' }, px);
    img('moon', px);
    G.stars = A.stars.map(function (s, k) { var e = el('image', { href: s.src, x: s.x, y: s.y, width: s.w, height: s.h }, px); e._ph = k * 2.4 + 0.7; e._per = 3.1 + (k * 1.37) % 2.6; return e; });
    var R = LY.reflections; G.refl = [];
    for (i = 0; i * 6 < R.h; i++) {
      var cp = el('clipPath', { id: uid + 'R' + i }, df); el('rect', { x: R.x - 16, y: R.y + i * 6, width: R.w + 32, height: 6.6 }, cp);
      var g = el('g', { 'clip-path': 'url(#' + uid + 'R' + i + ')' }, px), im = img('reflections', g);
      im._ph = i * 2.3 + (i % 3) * 1.1; im._per = 2.6 + (i % 4) * 0.45; G.refl.push(im);
    }
    G.crown = [['crown-right', 0.2, 0.4, 17, 1.35], ['crown-pair', 0.4, 1.7, 15, 1.05], ['crown-center', 0.58, 2.9, 14.5, 1.6]].map(function (c) {
      var e = img(c[0], px); e._pv = LY[c[0]].pivot; e._d = c[1]; e._ph = c[2]; e._amp = c[3]; e._per = c[4]; return e;
    });
    G.twigG = el('g', {}, px); img('twig', G.twigG);
    G.leaf = [['leaf-01', 7.5, 1, 0.72, 0.3, 1.45], ['leaf-02', 9.5, -1, 0.66, 2.1, 1.15]].map(function (c) {
      var e = img(c[0], G.twigG); e._pv = LY[c[0]].pivot; e._amp = c[1] * c[2]; e._d = c[3]; e._ph = c[4]; e._per = c[5]; return e;
    });
    G.apple = img('apple', G.twigG);
    G.grass = [];
    [['grass-left', 0.95, 38, 2.2, 0, 1.9, 1.6], ['grass-right', 0.0, 58, 0.2, 210, 1.7, 1.15]].forEach(function (c, gi) {
      var l = LY[c[0]], RH = 4, rows = Math.ceil(l.h / RH), edge = c[4], x1 = l.x + l.w, xe = x1 - edge;
      for (i = 0; i < rows; i++) {
        var y0 = l.y + i * RH, hgt = clamp((l.y + l.h - (y0 + RH / 2)) / l.h, 0, 1), id = uid + 'G' + gi + '_' + i;
        var row = { w: Math.pow(hgt, c[6]) * c[2], h: hgt, d: c[1] + hgt * 0.16, ph: c[3], per: c[5], edge: edge, x1: x1 };
        var cpa = el('clipPath', { id: id + 'a' }, df); el('rect', { x: l.x - 2, y: y0, width: (edge ? xe - l.x : l.w) + 2.6, height: RH + 0.8 }, cpa);
        row.a = img(c[0], px); row.a.setAttribute('clip-path', 'url(#' + id + 'a)');
        if (edge) {
          var cpb = el('clipPath', { id: id + 'b' }, df); el('rect', { x: xe, y: y0, width: edge + 2, height: RH + 0.8 }, cpb);
          row.b = img(c[0], px); row.b.setAttribute('clip-path', 'url(#' + id + 'b)');
        }
        G.grass.push(row);
      }
    });
    var TWIG = LY.twig.pivot, APV = LY.apple.pivot;
    return {
      draw: function (t, calm) {
        var k = 1 - (calm || 0), i, e, w;
        for (i = 0; i < G.stars.length; i++) { e = G.stars[i]; SB.show(e, 0.62 + 0.38 * (0.5 + 0.5 * Math.sin(2 * PI * t / e._per + e._ph))); }
        var wv = 1 + 0.35 * Math.min(1, -wind(t, 0.3, 0, 2)) * k;
        for (i = 0; i < G.refl.length; i++) {
          e = G.refl[i]; tf(e, 'translate(' + r2(8.2 * wv * Math.sin(2 * PI * t / e._per + e._ph)) + ',0)');
          SB.show(e.parentNode, 0.9 + 0.1 * (0.5 + 0.5 * Math.sin(t * 2.1 + e._ph * 1.6)));
        }
        for (i = 0; i < G.crown.length; i++) { e = G.crown[i]; tf(e, rot(e._amp * k * wind(t, e._d, e._ph, e._per) * -0.95, e._pv)); }
        for (i = 0; i < G.grass.length; i++) {
          var r = G.grass[i]; w = r.w * k * wind(t, r.d, r.ph, r.per);
          var dy = r2(0.2 * Math.abs(w) * r.h);
          tf(r.a, 'translate(' + r2(w) + ',' + dy + ')');
          if (r.b) tf(r.b, 'translate(' + r2(r.x1) + ',' + dy + ') scale(' + Math.round((r.edge - w) / r.edge * 10000) / 10000 + ',1) translate(' + r2(-r.x1) + ',0)');
        }
        tf(G.twigG, rot(2.3 * k * wind(t, 0.62, 1.1, 1.5), TWIG));
        for (i = 0; i < G.leaf.length; i++) { e = G.leaf[i]; tf(e, rot(e._amp * k * wind(t, e._d, e._ph, e._per) * -0.9, e._pv)); }
        tf(G.apple, rot(k * (swing(t - 1.25) + 0.8 * swing(t - 4.95)), APV));       // 两阵风各荡一次，比叶子慢
      }
    };
  };
})();
