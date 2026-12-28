/* 第二幕开场的落果：照搬已采用的落果试镜 v3（act02-apple-test-v3/js/scenes.js），只改了四处：
   ① 入口改名 SB.appleFall(g) / SB.appleDraw(本地秒数)，好放进整幕；② 落果之前、推向月亮之后各补了风，免得画面静着；
   ③ 推向月亮提前到苹果出画后 2 秒（配合「一轮悬挂在夜空中的明月」）；④ 图片路径 img/apple/。落果、回弹、落叶的时刻和幅度没动。
   —— 以下是 v3 原来的说明 ——
   苹果与月亮｜落果试镜 v3 · 一阵风吹过（EP01 第二幕 01–02）
   13 层原画（images/apple-tree/v2）放在同一个镜头变换里；小图是 build/layers.py 按边界裁出来的，像素没改。
   每一帧只由时间 t 算出来：暂停、拖动、重播、直接跳到任意一秒，都和从头播到那里一样。
   坐标都是原图像素（1672×941，左上角为原点）。手机横屏画宽约 700 时，1 个屏幕像素 ≈ 2.39 原图像素。 */
(function () {
  'use strict';
  var SB = window.SB, el = SB.el, ss = SB.ss, lerp = SB.lerp, clamp = SB.clamp, tf = SB.tf, PI = Math.PI;
  var A = window.APPLE, W = A.w, H = A.h, K = 1920 / W, LY = A.layers, G = {};
  function r2(x) { return Math.round(x * 100) / 100; }
  function img(name, parent) { var l = LY[name]; return el('image', { href: l.src, x: l.x, y: l.y, width: l.w, height: l.h }, parent); }
  function rot(a, p) { return 'rotate(' + r2(a) + ' ' + r2(p[0]) + ' ' + r2(p[1]) + ')'; }
  function rotPt(p, a, c) { var r = a * PI / 180, x = p[0] - c[0], y = p[1] - c[1]; return [c[0] + x * Math.cos(r) - y * Math.sin(r), c[1] + x * Math.sin(r) + y * Math.cos(r)]; }
  /* 过各关键点的平滑曲线（Catmull-Rom）：ks = [[t, x, y], …] */
  function path(ks, t) {
    var n = ks.length; if (t <= ks[0][0]) return [ks[0][1], ks[0][2]]; if (t >= ks[n - 1][0]) return [ks[n - 1][1], ks[n - 1][2]];
    var i = 1; while (t > ks[i][0]) i++;
    var p0 = ks[Math.max(0, i - 2)], p1 = ks[i - 1], p2 = ks[i], p3 = ks[Math.min(n - 1, i + 1)], u = (t - p1[0]) / (p2[0] - p1[0]), o = [];
    for (var k = 1; k <= 2; k++) {
      var m1 = (p2[k] - p0[k]) / Math.max(1e-6, p2[0] - p0[0]) * (p2[0] - p1[0]), m2 = (p3[k] - p1[k]) / Math.max(1e-6, p3[0] - p1[0]) * (p2[0] - p1[0]);
      var u2 = u * u, u3 = u2 * u;
      o.push((2 * u3 - 3 * u2 + 1) * p1[k] + (u3 - 2 * u2 + u) * m1 + (-2 * u3 + 3 * u2) * p2[k] + (u3 - u2) * m2);
    }
    return o;
  }

  /* ---------- 时间点（animation/act02-apple-v3.md） ---------- */
  var T_DROP = 2.4, TWIG = LY.twig.pivot, MOON = LY.moon.pivot, APV = LY.apple.pivot, AC = [605, 399];
  var GUST1 = 0.35, GUST2 = 4.05;        // 两阵风到达最右边草尖的时刻
  var LEAF = {
    'leaf-01': { pivot: LY['leaf-01'].pivot, c: [494, 328], axis: 156.5, sway: 7.5, sgn: 1, delay: 0.72, t0: 2.68, t1: 5.55 },   // 左长叶
    'leaf-02': { pivot: LY['leaf-02'].pivot, c: [670, 283], axis: -17.7, sway: 9.5, sgn: -1, delay: 0.66, t0: 3.20, t1: 6.35 }    // 右短叶
  };

  /* ---------- 风：从右往左 ----------
     一阵风 = 很快压过去（0.35 秒到顶），慢慢回来，回程带一点回摆（惯性）。
     wind() 返回 0…-1.15 左右的量，负的是往左倒；delay 是这一处比最右边草尖晚多少秒；per、ph 让各处不同频。 */
  function gust(u) {
    if (u <= 0) return 0;
    return ss(0, 0.35, u) * Math.exp(-u / 1.25) * 1.3 + 0.36 * ss(0.25, 0.8, u) * Math.exp(-u / 1.5) * Math.sin(2 * PI * (u - 0.25) / 1.3);
  }
  function wind(t, delay, ph, per) {
    var g = gust(t - GUST1 - delay) + 0.82 * gust(t - GUST2 - delay) + 0.8 * gust(t + 6.9 - delay) + 0.7 * gust(t + 3.3 - delay) + 0.6 * gust(t - 8.6 - delay);
    var live = 1;
    var fl = (0.1 + 0.12 * Math.min(1, g)) * Math.sin(2 * PI * t / (per || 1.7) + ph) + 0.04 * Math.sin(2 * PI * t / 0.63 + ph * 2.3);
    return -(g + live * fl);
  }
  /* 承重枝：挂果时随风动；脱果后在当时姿态上叠加回弹（0 → −9° → −2° → −5° → −4°） */
  function twigAngle(t) {
    var w = 2.3 * wind(t, 0.62, 1.1, 1.5);
    return t <= T_DROP ? w : w + SB.key([[2.40, 0], [2.56, -9], [2.81, -2], [3.08, -5], [3.35, -4]], t);
  }
  /* 叶子挂在枝上时绕叶柄的摆动（度） */
  function leafSway(q, t) { return q.sgn * q.sway * wind(t, q.delay, q.sgn > 0 ? 0.3 : 2.1, q.sgn > 0 ? 1.45 : 1.15) * -0.9; }
  /* 苹果绕果柄的摆：比叶子慢，像个摆；先往左荡到约 6.6°，回摆约 4°，2.4 秒正好回到竖直 */
  function appleSway(t) {
    function sw(u) { return u <= 0 ? 0 : 8.5 * ss(0, 0.3, u) * Math.exp(-u / 1.2) * Math.sin(2 * PI * u / 1.15); }
    return sw(t - 1.25) + 0.75 * sw(t + 6.0) + 0.6 * sw(t + 2.4);
  }

  /* ---------- 搭场景 ---------- */
  SB.appleFall = function (svg) {
    var df = el('defs', {}, svg), n = 0, total = 0, i;
    svg.style.opacity = 0;                                   // 全部图层到齐再显示，免得先看到空枝
    setTimeout(function () { svg.style.opacity = 1; }, 6000);   // 万一哪张图一直没到，6 秒后也照常显示，不让画面一直黑着
    function watch(im) { total++; im.addEventListener('load', function () { if (++n === total) svg.style.opacity = 1; }); return im; }
    G.cam = el('g', {}, svg);
    G.px = el('g', { transform: 'scale(' + K + ')' }, G.cam);
    watch(el('image', { href: 'img/apple/base.png', width: W, height: H, preserveAspectRatio: 'none' }, G.px));
    G.moon = watch(img('moon', G.px));
    G.stars = A.stars.map(function (s, k) { var e = el('image', { href: s.src, x: s.x, y: s.y, width: s.w, height: s.h }, G.px); e._ph = k * 2.4 + 0.7; e._per = 3.1 + (k * 1.37) % 2.6; return e; });

    // 河面倒影：6 像素一条横带，各自左右移、轻微明暗；裁切框不动，所以岸线和窗户不受影响
    var R = LY.reflections; G.refl = [];
    for (i = 0; i * 6 < R.h; i++) {
      var cp = el('clipPath', { id: 'cpR' + i }, df); el('rect', { x: R.x - 16, y: R.y + i * 6, width: R.w + 32, height: 6.6 }, cp);
      var g = el('g', { 'clip-path': 'url(#cpR' + i + ')' }, G.px), im = img('reflections', g);
      im._ph = i * 2.3 + (i % 3) * 1.1; im._per = 2.6 + (i % 4) * 0.45; G.refl.push(im);
    }
    // 三组树冠：先右、再中间双叶、最后左边；角度是照截图实测调出来的（见 README）；周期各不相同
    G.crown = [['crown-right', 0.2, 0.4, 17, 1.35], ['crown-pair', 0.4, 1.7, 15, 1.05], ['crown-center', 0.58, 2.9, 14.5, 1.6]].map(function (c) {
      var e = watch(img(c[0], G.px)); e._pv = LY[c[0]].pivot; e._d = c[1]; e._ph = c[2]; e._amp = c[3]; e._per = c[4]; return e;
    });
    // 承重枝 + 挂在上面的叶子和苹果。叶子、苹果各有两套：挂着的在枝的组里，脱枝后的在镜头组里
    G.twigG = el('g', {}, G.px); watch(img('twig', G.twigG));
    G.leaf = {};
    ['leaf-01', 'leaf-02'].forEach(function (nm) {
      var q = LEAF[nm], o = { q: q };
      o.hang = el('g', {}, G.twigG); watch(img(nm, o.hang));
      o.fly = el('g', {}, G.px); o.pose = el('g', {}, o.fly); o.flyIm = img(nm, o.pose);
      // 脱枝那一刻的世界姿态（枝的角度 + 叶柄摆角），直接用脱枝时刻算；之后从这个姿态接着飞
      var th = twigAngle(q.t0), sw = leafSway(q, q.t0);
      o.c0 = rotPt(rotPt(q.c, sw, q.pivot), th, TWIG); o.ax0 = q.axis + sw + th;
      tf(o.pose, rot(th, TWIG) + ' ' + rot(sw, q.pivot));
      G.leaf[nm] = o;
    });
    G.appleHang = el('g', {}, G.twigG); watch(img('apple', G.appleHang));
    // 苹果脱枝时的世界姿态（那一刻枝的角度 + 自己的摆角）；脱枝后不再跟枝走
    var th0 = twigAngle(T_DROP), sw0 = appleSway(T_DROP);
    G.appleC0 = rotPt(rotPt(AC, sw0, APV), th0, TWIG);
    G.appleFall = el('g', {}, G.px); var ap = el('g', {}, G.appleFall); img('apple', ap); tf(ap, rot(th0, TWIG) + ' ' + rot(sw0, APV));

    // 两侧芒草：按 4 像素一行切开（裁切框跟着图走），每行按高度往左错开，越高越多 —— 草根不动、草尖最远。
    // 右侧那丛贴着画幅右边：靠边 EDGE 像素的那一段不是平移而是横向拉伸，右边缘钉住不动，和左段在接头处位移相同。
    G.grass = [];
    [['grass-left', 0.95, 38, 2.2, 0, 1.9, 1.6], ['grass-right', 0.0, 58, 0.2, 210, 1.7, 1.15]].forEach(function (c, gi) {
      var l = LY[c[0]], RH = 4, rows = Math.ceil(l.h / RH), edge = c[4], x1 = l.x + l.w, xe = x1 - edge;
      for (i = 0; i < rows; i++) {
        var y0 = l.y + i * RH, hgt = clamp((l.y + l.h - (y0 + RH / 2)) / l.h, 0, 1), id = 'cpG' + gi + '_' + i;
        var row = { w: Math.pow(hgt, c[6]) * c[2], h: hgt, d: c[1] + hgt * 0.16, ph: c[3], per: c[5], edge: edge, x1: x1 };   // 草尖比草根晚一点动，像鞭梢
        var cpa = el('clipPath', { id: id + 'a' }, df); el('rect', { x: l.x - 2, y: y0, width: (edge ? xe - l.x : l.w) + 2.6, height: RH + 0.8 }, cpa);
        row.a = img(c[0], G.px); row.a.setAttribute('clip-path', 'url(#' + id + 'a)');
        if (edge) {
          var cpb = el('clipPath', { id: id + 'b' }, df); el('rect', { x: xe, y: y0, width: edge + 2, height: RH + 0.8 }, cpb);
          row.b = img(c[0], G.px); row.b.setAttribute('clip-path', 'url(#' + id + 'b)');
        }
        if (!i) watch(row.a);
        G.grass.push(row);
      }
    });
  };

  /* 落叶：位置走关键点曲线；绕长轴翻面（侧过来变窄，最窄 20%；背面暗 10%） */
  function fly(o, t) {
    var q = o.q, f = o.f, v = clamp((t - q.t0) / (q.t1 - q.t0), 0, 1), p = path(f.keys, t);
    var spin = f.spin * (0.3 * v + 0.7 * ss(0, 1, v));
    var phi = 2 * PI * f.flip(v, t) + f.ph, cs = Math.cos(phi), s = (cs < 0 ? -1 : 1) * Math.max(0.2, Math.abs(cs));
    var c = o.c0, ax = o.ax0 + spin;
    tf(o.fly, 'translate(' + r2(p[0]) + ',' + r2(p[1]) + ') rotate(' + r2(ax) + ' ' + r2(c[0]) + ' ' + r2(c[1]) + ') translate(' + r2(c[0]) + ',' + r2(c[1]) + ') scale(1,' + r2(s) + ') translate(' + r2(-c[0]) + ',' + r2(-c[1]) + ') rotate(' + r2(-o.ax0) + ' ' + r2(c[0]) + ' ' + r2(c[1]) + ')');
    var dark = cs < 0 ? 'brightness(0.9)' : '';
    if (o._dark !== dark) { o.flyIm.style.filter = dark; o._dark = dark; }
    return v;
  }
  var FLY = {
    'leaf-01': {   // 左长叶：往左下一道大弧，再兜回来
      keys: [[2.68, 0, 0], [3.0, -42, 36], [3.5, -150, 150], [4.0, -238, 300], [4.5, -262, 462], [5.0, -205, 622], [5.55, -120, 770]],
      spin: -70, ph: 0.15, flip: function (v) { return 1.35 * (0.25 * v + 0.75 * v * v); }
    },
    'leaf-02': {   // 右短叶：4.3–4.7 秒遇到第二阵风，先慢下来，被托高约 38 像素（下沉 276 → 238），之后翻面往左下滑走
      keys: [[3.20, 0, 0], [3.6, 30, 70], [4.0, 14, 188], [4.3, -22, 276], [4.5, -70, 262], [4.7, -122, 238], [5.0, -178, 300], [5.4, -220, 452], [5.9, -238, 640], [6.35, -258, 810]],
      spin: 58, ph: 0.6, flip: function (v, t) { return 0.35 * v + 1.75 * ss(4.55, 6.35, t); }
    }
  };

  SB.appleDraw = function (t) {
    var i, e, w;
    // 星光：六颗各有各的周期，慢慢明暗（和 v2 一样克制）
    for (i = 0; i < G.stars.length; i++) { e = G.stars[i]; SB.show(e, 0.62 + 0.38 * (0.5 + 0.5 * Math.sin(2 * PI * t / e._per + e._ph))); }
    // 倒影：横带错相左右移约 ±9 像素，风过时略大；明暗约 10%
    var wv = 1 + 0.35 * Math.min(1, -wind(t, 0.3, 0, 2));
    for (i = 0; i < G.refl.length; i++) {
      e = G.refl[i]; tf(e, 'translate(' + r2(8.2 * wv * Math.sin(2 * PI * t / e._per + e._ph)) + ',0)');
      SB.show(e.parentNode, 0.9 + 0.1 * (0.5 + 0.5 * Math.sin(t * 2.1 + e._ph * 1.6)));
    }
    // 树冠
    for (i = 0; i < G.crown.length; i++) { e = G.crown[i]; tf(e, rot(e._amp * wind(t, e._d, e._ph, e._per) * -0.95, e._pv)); }
    // 芒草：每行往左错开，迎风时草尖略微压低
    for (i = 0; i < G.grass.length; i++) {
      var r = G.grass[i]; w = r.w * wind(t, r.d, r.ph, r.per);
      var dy = r2(0.2 * Math.abs(w) * r.h);
      tf(r.a, 'translate(' + r2(w) + ',' + dy + ')');
      if (r.b) tf(r.b, 'translate(' + r2(r.x1) + ',' + dy + ') scale(' + Math.round((r.edge - w) / r.edge * 10000) / 10000 + ',1) translate(' + r2(-r.x1) + ',0)');
    }

    // 承重枝
    tf(G.twigG, rot(twigAngle(t), TWIG));
    // 苹果：挂着时像摆一样荡；2.4 秒脱枝，下移 680·u²，绕果心转 8°，不再跟枝走
    if (t <= T_DROP) { tf(G.appleHang, rot(appleSway(t), APV)); SB.show(G.appleHang, 1); SB.show(G.appleFall, 0); }
    else {
      var u = clamp((t - T_DROP) / 0.8, 0, 1);
      tf(G.appleFall, 'translate(0,' + r2(680 * u * u) + ') ' + rot(8 * u, G.appleC0)); SB.show(G.appleFall, u >= 1 ? 0 : 1); SB.show(G.appleHang, 0);
    }
    // 两片叶
    ['leaf-01', 'leaf-02'].forEach(function (nm) {
      var o = G.leaf[nm], q = o.q; o.f = FLY[nm];
      if (t <= q.t0) { tf(o.hang, rot(leafSway(q, t), q.pivot)); SB.show(o.hang, 1); SB.show(o.fly, 0); }
      else { var v = fly(o, t); SB.show(o.hang, 0); SB.show(o.fly, v >= 1 ? 0 : 1); }
    });

    // 镜头：6.70–8.65 秒推到 1.30 倍，月心从 (74.3%, 31.8%) 移到 (68%, 38%)；所有图层共用这一个变换
    var p = ss(4.4, 7.0, t), k = lerp(1, 1.30, p) + 0.05 * ss(7.0, 12.5, t), mx = MOON[0] * K, my = MOON[1] * K;
    var tx = lerp(mx, 0.68 * 1920, p) - k * mx, ty = lerp(my, 0.38 * 1080, p) - k * my;
    tf(G.cam, 'translate(' + r2(tx) + ',' + r2(ty) + ') scale(' + Math.round(k * 10000) / 10000 + ')');
  };
  SB._apple = { wind: wind, twigAngle: twigAngle, moon: function () { return G.moon; } };   // moon：开头书房一镜（study-open.js）要暂时藏起这层月亮
})();
