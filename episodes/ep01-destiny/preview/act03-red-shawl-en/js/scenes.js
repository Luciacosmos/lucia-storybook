/* tools/en_version/build.py 从中文版 scenes.js 生成（中文字换成英文），别手改 */
/* 第三幕 · 红披肩女子绘本版（EP01）整幕
   01 = 第二幕结尾树下的苹果（第二幕的 10 号原画），02–10 = 第三幕九张原画。原画整张原样使用，只动镜头（推拉、平移）和切换；
   04「半衰期」在原画的空圆里叠加 400 个光点、刻度下的时间标签和数量（HL）；
   掌心的光、她注视的那颗光点、台灯这些本来就发光的地方叠了一层很淡的呼吸光（GLOW，不改原画像素）。
   每一帧只由时间 t 算出来：暂停、拖动、重播、跳到任意一秒，都和从头播到那里一样。
   坐标是原画像素（1672×941）。镜头关键帧写成 [时刻, 中心x, 中心y, 倍数]，贴边时自动收回来，不会露黑边。 */
(function () {
  'use strict';
  var SB = window.SB, el = SB.el, ss = SB.ss, clamp = SB.clamp, tf = SB.tf, PI = Math.PI;
  var TL = window.TIMELINE, W = 1672, H = 941, K = 1920 / W, G = {};
  function L(k) { return TL.shots[k - 1]; }                       // 第 k 句旁白：n0 n1 录音起止，s0 s1 人声起止
  function C(k, j) { return L(k).cues[j].t0; }                    // 第 k 句的第 j 条字幕什么时候出（j 从 0 数）
  function X(k) { return (L(k - 1).s1 + L(k).s0) / 2; }           // 第 k 句之前的换画时刻（前后两句人声的正中）
  /* 让原画上的点 (px,py) 落在屏幕 (sx,sy)、倍数 s 时，镜头中心该在哪 */
  function pin(t, px, py, sx, sy, s) { return [t, px - (sx - 960) / (s * K), py - (sy - 540) / (s * K), s]; }

  /* 她注视的那颗光点：05、06、07 三幅是分别画的，光点在原画上的位置不同；
     换画的那一刻让它落在屏幕同一个地方（P），所以切过去时那颗光点不跳。 */
  var P = [1168, 396], PT5 = [936.5, 424.8], PT6 = [1017.1, 344.9], PT7 = [832.7, 484.7];
  var T4 = L(5).s1 + 0.75, T5 = L(7).s0 - 0.9, T7 = L(10).s0 - 0.9;

  /* ---------- 十张原画：什么时候出、怎么切、镜头怎么走 ---------- */
  var SHOTS = [
    { id: '01', t0: -9, fade: 0, cam: [                            // 树下的苹果：从比第二幕末帧略宽处接着往里推
      [0, 1145, 742, 2.3], [X(2) + 0.8, 1150, 775, 2.9]] },
    { id: '02', t0: X(2), fade: 1.6, cam: [                        // 另一个宇宙：先看掌心的光，再慢慢拉开
      [X(2) - 0.8, 570, 214, 2.2], [C(2, 1), 576, 220, 2.1], [L(2).s1, 760, 400, 1.3], [C(3, 2), 836, 470, 1.0]] },
    { id: '03', t0: X(4), fade: 1.0, cam: [                        // 实验室里的矿石：全景 → 玻璃罩里的矿石和圆形微粒意象
      [X(4) - 0.5, 836, 470, 1.0], [L(4).n1, 836, 470, 1.03], [L(5).s1, 700, 555, 1.7], [T4 + 0.5, 700, 557, 1.74]] },
    { id: '04', t0: T4, fade: 0.9, cam: [[0, 836, 470.5, 1.0]] },  // 半衰期：镜头不动，动的是光点
    { id: '05', t0: T5, fade: 0.7, cam: [                          // 只看这一颗：她蹲下来 → 推向指尖前的金色光点
      [T5 - 0.35, 700, 440, 1.12], [L(7).s0 + 0.4, 704, 442, 1.14], pin(L(7).s1, PT5[0], PT5[1], P[0], P[1], 1.5)] },
    { id: '06', t0: X(8), fade: 0.9, cam: [                        // 等待：几乎不动，只极慢地靠近一点
      pin(X(8) - 0.45, PT6[0], PT6[1], P[0], P[1], 1.0), pin(T7, PT6[0], PT6[1], P[0], P[1], 1.05)] },
    { id: '07', t0: T7, fade: 0, cam: [                            // 没有人知道那个时刻：直接切，再慢慢退到整幅
      pin(T7, PT7[0], PT7[1], P[0], P[1], 1.3), pin(L(10).s0 + 0.3, PT7[0], PT7[1], P[0], P[1], 1.29), [L(11).s1, 836, 470.5, 1.0]] },
    { id: '08', t0: X(12), fade: 1.0, cam: [                       // 爱因斯坦与骰子：静图缓推，骰子一直在画里
      [X(12) - 0.5, 836, 470, 1.0], [L(12).s0 + 0.5, 836, 470, 1.0], [L(13).n1 + 0.7, 760, 520, 1.22]] },
    { id: '09', t0: X(14), fade: 1.0, cam: [                       // 在未知的背后：她和帷幕 → 帷幕后的线条 → 退回整幅
      [X(14) - 0.5, 640, 400, 1.3], [C(14, 1), 700, 410, 1.25], [L(14).s1, 940, 420, 1.2], [L(15).s1, 836, 470, 1.0]] },
    { id: '10', t0: X(16), fade: 1.2, cam: [                       // 光点之海：局部光点 → 整幅 → 末尾移向远处的云层（接第四幕的天气）
      [X(16) - 0.6, 1100, 640, 2.0], [L(16).s0 + 0.5, 1100, 640, 1.95], [L(17).s1, 836, 470, 1.0],
      [C(18, 2) + 0.4, 836, 470, 1.0], [L(18).s1 + 1.8, 1180, 277, 1.7], [TL.dur, 1180, 277, 1.76]] }
  ];
  /* 呼吸光：[x, y, 半径, 亮度, 起伏, 周期秒, 相位, 颜色?]，叠在原画上（滤色），原画本身不动。
     05–07 三镜里她注视的那颗用同一组周期和相位，换画时亮度也接得上。 */
  var WARM = '#ffdf9a', GLOW = {
    '01': [[1471, 159, 140, 0.20, 0.13, 4.6, 0], [1150, 800, 130, 0.14, 0.12, 3.2, 1.0, '#ffc070']],
    '02': [[570, 195, 64, 0.34, 0.2, 3.0, 0]],
    '03': [[250, 266, 170, 0.18, 0.09, 1.9, 0]],
    '04': [[380, 360, 120, 0.18, 0.09, 1.9, 0]],
    '05': [[PT5[0], PT5[1], 54, 0.42, 0.24, 2.8, 0]],
    '06': [[PT6[0], PT6[1], 56, 0.42, 0.24, 2.8, 0]],
    '07': [[PT7[0], PT7[1], 44, 0.42, 0.24, 2.8, 0]],
    '08': [[300, 318, 200, 0.18, 0.09, 1.9, 0]]
  };

  /* ---------- 04 半衰期示意 ----------
     原画的圆里没有光点。这里叠 400 个互不重叠的小点：金色 = 还没有衰变，蓝色 = 已经衰变（留在原处，不消失）。
     每个点的衰变时刻用固定种子采样：td = −T × log₂(U)，U 在 0–1 之间均匀，T 是画面设定的半衰期。
     所以数量只是「大约」减半，不是整齐地对半，也不是同时衰变。只是示意，没有指定核素和真实时长。 */
  var HL = { cx: 1085, cy: 338, R: 283, n: 400, r: 7.2, gap: 19.5, seed: 20261227,
    ticks: [878.5, 1124.5, 1405.5], lineY: 696,
    T: 4.4, t0: L(6).s0 + 1.2 };                                  // 衰变从第 6 句开口后 1.2 秒开始走；一个半衰期 = 4.4 秒
  SB._dots = function () {
    var r = SB.rng(HL.seed), pts = [], i, a, d, x, y, ok, tries = 0;
    while (pts.length < HL.n && tries < 400000) {
      tries++; a = r() * 2 * PI; d = Math.sqrt(r()) * HL.R; x = HL.cx + Math.cos(a) * d; y = HL.cy + Math.sin(a) * d; ok = 1;
      for (i = 0; i < pts.length; i++) if (Math.abs(pts[i][0] - x) < HL.gap && Math.hypot(pts[i][0] - x, pts[i][1] - y) < HL.gap) { ok = 0; break; }
      if (ok) pts.push([Math.round(x * 10) / 10, Math.round(y * 10) / 10]);
    }
    var r2 = SB.rng(HL.seed + 7);
    for (i = 0; i < pts.length; i++) pts[i][2] = -Math.log(1 - r2()) / Math.LN2;      // 衰变时刻，单位：半衰期
    return pts;
  };
  SB._hl = HL;
  function tau(t) { return clamp((t - HL.t0) / HL.T, 0, 2); }      // 现在走到第几个半衰期（走满两个就停住）
  SB._tau = tau;

  function buildHL(g, df) {
    var q = G.hl = { dots: SB._dots() }, i, d, e;
    var rg = el('radialGradient', { id: 'hlg' }, df);
    el('stop', { offset: 0, 'stop-color': '#fff6d8' }, rg); el('stop', { offset: 0.55, 'stop-color': '#f3c561' }, rg); el('stop', { offset: 1, 'stop-color': '#d99a35' }, rg);
    var rb = el('radialGradient', { id: 'hlb' }, df);
    el('stop', { offset: 0, 'stop-color': '#bfe0ff' }, rb); el('stop', { offset: 0.6, 'stop-color': '#6aa6e8' }, rb); el('stop', { offset: 1, 'stop-color': '#3f78c4' }, rb);
    q.g = el('g', {}, g); q.els = [];
    for (i = 0; i < q.dots.length; i++) {
      d = q.dots[i]; e = el('circle', { cx: d[0], cy: d[1], r: HL.r, fill: 'url(#hlg)' }, q.g); e._s = 0; q.els.push(e);
    }
    /* 刻度：走过的那一段亮起来，一个小光标沿着走 */
    q.lit = el('line', { x1: HL.ticks[0], y1: HL.lineY, x2: HL.ticks[0], y2: HL.lineY, stroke: '#ffe9b0', 'stroke-width': 6, 'stroke-linecap': 'round' }, g);
    q.mark = el('g', {}, g);
    el('circle', { r: 20, fill: '#ffdf9a', opacity: 0.28 }, q.mark); el('circle', { r: 9, fill: '#fff3cf' }, q.mark);
    q.lab = ['Start', '1 half-life', '2 half-lives'].map(function (s, j) {
      return el('text', { x: HL.ticks[j], y: 756, 'text-anchor': 'middle', 'font-size': 39, fill: '#f0d49a', text: s }, g);
    });
    /* 数量：只写「约」，取到十位 */
    var lx = 1440;
    el('circle', { cx: lx + 9, cy: 78, r: 10, fill: 'url(#hlg)' }, g);
    el('text', { x: lx + 28, y: 92, 'font-size': 39, fill: '#f0d49a', text: 'Intact' }, g);
    q.n1 = el('text', { x: lx + 28, y: 140, 'font-size': 39, fill: '#f3c561', text: '' }, g);
    el('circle', { cx: lx + 9, cy: 204, r: 10, fill: 'url(#hlb)' }, g);
    el('text', { x: lx + 28, y: 218, 'font-size': 39, fill: '#f0d49a', text: 'Decayed' }, g);
    q.n2 = el('text', { x: lx + 28, y: 266, 'font-size': 39, fill: '#8fbcf0', text: '' }, g);
    q.all = g;
  }
  function drawHL(t) {
    var q = G.hl, u = tau(t), i, d, e, s, f, left = 0, FL = 0.11;      // FL：变色那一下闪多久（单位：半衰期，约 0.5 秒）
    for (i = 0; i < q.dots.length; i++) {
      d = q.dots[i]; e = q.els[i];
      if (u < d[2]) { s = 0; left++; } else { f = (u - d[2]) / FL; s = f >= 1 || u >= 2 ? 2 : 1; }
      if (s === 1) {                                               // 正在变：亮一下、胀一下，再落成蓝色
        e.setAttribute('r', SB.f1(HL.r * (1 + 0.9 * Math.sin(PI * f)))); e.setAttribute('fill', f < 0.45 ? '#fffbe8' : 'url(#hlb)'); e._s = 1;
      } else if (e._s !== s) { e.setAttribute('r', HL.r); e.setAttribute('fill', s ? 'url(#hlb)' : 'url(#hlg)'); e._s = s; }
    }
    var x = u <= 1 ? HL.ticks[0] + (HL.ticks[1] - HL.ticks[0]) * u : HL.ticks[1] + (HL.ticks[2] - HL.ticks[1]) * (u - 1);
    q.lit.setAttribute('x2', SB.f1(x)); tf(q.mark, 'translate(' + SB.f1(x) + ',' + HL.lineY + ')');
    SB.show(q.lab[0], 1); SB.show(q.lab[1], 0.5 + 0.5 * ss(0.9, 1.0, u)); SB.show(q.lab[2], 0.5 + 0.5 * ss(1.9, 2.0, u));
    var a = 'about ' + Math.round(left / 10) * 10, b = 'about ' + (q.dots.length - Math.round(left / 10) * 10);
    if (q._a !== a) { q.n1.textContent = a; q._a = a; }
    if (q._b !== b) { q.n2.textContent = b; q._b = b; }
  }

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
  /* 原画上的点在某一刻落在屏幕哪里（核对用） */
  SB._scr = function (id, t, px, py) { var c = SB._cam(id, t); return [960 + (px - c[0]) * c[2] * K, 540 + (py - c[1]) * c[2] * K]; };

  SB.build = function (svg) {
    var df = el('defs', {}, svg);
    el('rect', { width: 1920, height: 1080, fill: '#0d1424' }, svg);
    SHOTS.forEach(function (s, i) {
      s.end = i + 1 < SHOTS.length ? SHOTS[i + 1].t0 + SHOTS[i + 1].fade / 2 : TL.dur + 1;
      s.g = el('g', {}, svg); s.g.style.display = 'none'; s._hid = 1;
      s.cg = el('g', {}, s.g);
      el('image', { href: 'img/' + s.id + '.jpg', width: W, height: H, preserveAspectRatio: 'none' }, s.cg);
      s.gl = (GLOW[s.id] || []).map(function (q, j) {
        var id = 'gl' + s.id + '_' + j, c = q[7] || WARM, rg = el('radialGradient', { id: id }, df);
        el('stop', { offset: 0, 'stop-color': c, 'stop-opacity': 1 }, rg); el('stop', { offset: 0.45, 'stop-color': c, 'stop-opacity': 0.42 }, rg); el('stop', { offset: 1, 'stop-color': c, 'stop-opacity': 0 }, rg);
        var e = el('circle', { cx: q[0], cy: q[1], r: q[2], fill: 'url(#' + id + ')' }, s.cg); e.style.mixBlendMode = 'screen'; e._q = q; return e;
      });
      if (s.id === '04') buildHL(el('g', {}, s.cg), df);
      (new Image()).src = 'img/' + s.id + '.jpg';             // 先把图取回来，换画时不等
    });
    G.veil = el('rect', { width: 1920, height: 1080, fill: '#0a1020' }, svg);
  };

  SB.render = function (t) {
    var i, j, s, e, q, c, v;
    for (i = 0; i < SHOTS.length; i++) {
      s = SHOTS[i];
      v = t >= s.end ? 0 : (s.fade ? ss(s.t0 - s.fade / 2, s.t0 + s.fade / 2, t) : (t >= s.t0 ? 1 : 0));
      SB.show(s.g, v); if (v <= 0.004) continue;
      c = camAt(s.cam, t);
      tf(s.cg, 'translate(' + SB.f1(960 - c[0] * c[2] * K) + ',' + SB.f1(540 - c[1] * c[2] * K) + ') scale(' + Math.round(c[2] * K * 10000) / 10000 + ')');
      for (j = 0; j < s.gl.length; j++) { e = s.gl[j]; q = e._q; SB.show(e, q[3] + q[4] * Math.sin(2 * PI * t / q[5] + q[6])); }
      if (s.id === '04') drawHL(t);
    }
    SB.show(G.veil, Math.max(1 - ss(0, 1.1, t), ss(TL.dur - 1.4, TL.dur - 0.1, t)));       // 开头从暗处亮起，结尾收暗
  };
})();
