/* build/build.py 从 ../act01-v2/js/engine.js 生成（中文字换成英文），别手改 */
/* 绘本动画预览 · 小引擎：画图小工具 + 播放器
   画面是时间 t 的纯函数（SB.render(t)），所以可以随便拖进度。 */
(function () {
  'use strict';
  var NS = 'http://www.w3.org/2000/svg';
  var SB = window.SB = {};

  SB.el = function (tag, at, parent) {
    var e = document.createElementNS(NS, tag);
    if (at) for (var k in at) {
      if (k === 'text') e.textContent = at[k];
      else e.setAttribute(k, at[k]);
    }
    if (parent) parent.appendChild(e);
    return e;
  };
  SB.clamp = function (x, a, b) { a = a === undefined ? 0 : a; b = b === undefined ? 1 : b; return x < a ? a : x > b ? b : x; };
  SB.lerp = function (a, b, t) { return a + (b - a) * t; };
  SB.ss = function (a, b, x) { if (a === b) return x >= b ? 1 : 0; var t = SB.clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  SB.rng = function (seed) {
    var s = (seed >>> 0) || 1;
    return function () {
      s = (s + 0x6D2B79F5) >>> 0; var t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };
  var f1 = function (n) { return Math.round(n * 10) / 10; };
  SB.f1 = f1;

  /* 过一串点的顺滑曲线（Catmull-Rom → 贝塞尔） */
  SB.smooth = function (p, closed) {
    var n = p.length, d = 'M' + f1(p[0][0]) + ',' + f1(p[0][1]);
    var get = function (i) { return closed ? p[(i + n) % n] : p[Math.max(0, Math.min(n - 1, i))]; };
    var m = closed ? n : n - 1;
    for (var i = 0; i < m; i++) {
      var a = get(i - 1), b = get(i), c = get(i + 1), e = get(i + 2);
      d += 'C' + f1(b[0] + (c[0] - a[0]) / 6) + ',' + f1(b[1] + (c[1] - a[1]) / 6) + ' ' +
        f1(c[0] - (e[0] - b[0]) / 6) + ',' + f1(c[1] - (e[1] - b[1]) / 6) + ' ' + f1(c[0]) + ',' + f1(c[1]);
    }
    return d + (closed ? 'Z' : '');
  };
  /* 手抖一点的线：每个点挪一点再连顺 */
  SB.wob = function (p, amp, seed, closed) {
    var r = SB.rng(seed || 7), q = [];
    for (var i = 0; i < p.length; i++) {
      var k = (!closed && (i === 0 || i === p.length - 1)) ? 0.3 : 1;
      q.push([p[i][0] + (r() - 0.5) * 2 * amp * k, p[i][1] + (r() - 0.5) * 2 * amp * k]);
    }
    return SB.smooth(q, closed);
  };
  /* 把直线段加密成带抖动的线 */
  SB.seg = function (x0, y0, x1, y1, amp, seed) {
    var n = Math.max(2, Math.round(Math.hypot(x1 - x0, y1 - y0) / 60)), p = [];
    for (var i = 0; i <= n; i++) p.push([x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n]);
    return SB.wob(p, amp === undefined ? 1.2 : amp, seed);
  };
  SB.circlePts = function (cx, cy, r, n, a0) {
    var p = []; for (var i = 0; i < n; i++) { var a = (a0 || 0) + i / n * Math.PI * 2; p.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); } return p;
  };

  SB.INK = '#27304d'; SB.SEPIA = '#5b4636'; SB.RED = '#a8452f'; SB.GOLD = '#d9a94a';
  SB.PALE = '#f3e0ae'; SB.PAPER = '#efe4cc'; SB.NIGHT = '#1a2946'; SB.SAGE = '#8c9b6c'; SB.BLUE = '#5b6f93';

  /* 墨线（可以「画出来」） */
  SB.ink = function (g, d, o) {
    o = o || {};
    var e = SB.el('path', {
      d: d, fill: 'none', stroke: o.c || SB.INK, 'stroke-width': o.w || 2.4,
      'stroke-linecap': 'round', 'stroke-linejoin': 'round', pathLength: 1
    }, g);
    if (o.o !== undefined) e.setAttribute('stroke-opacity', o.o);
    e._ink = 1; return e;
  };
  /* 淡彩色块 */
  SB.wash = function (g, d, fill, o) {
    var e = SB.el('path', { d: d, fill: fill, stroke: 'none', 'fill-opacity': o === undefined ? 0.6 : o }, g);
    e._wash = 1; return e;
  };
  SB.show = function (e, v) {
    if (v <= 0.004) { if (e._hid !== 1) { e.style.display = 'none'; e._hid = 1; } return; }
    if (e._hid !== 0) { e.style.display = ''; e._hid = 0; }
    if (v > 1) v = 1;
    if (e._op !== v) { e.setAttribute('opacity', Math.round(v * 1000) / 1000); e._op = v; }
  };
  /* 一条线画到 p（0–1） */
  SB.drawTo = function (e, p) {
    if (p <= 0.001) { if (e._hid !== 1) { e.style.display = 'none'; e._hid = 1; } return; }
    if (e._hid !== 0) { e.style.display = ''; e._hid = 0; }
    if (p >= 0.999) { if (e._dp !== 1) { e.removeAttribute('stroke-dasharray'); e._dp = 1; } return; }
    e.setAttribute('stroke-dasharray', Math.round(p * 1000) / 1000 + ' 2'); e._dp = p;
  };
  /* 一组画：线依次画出，色块随后淡入 */
  SB.reveal = function (g, p) {
    if (g._rp === p) return; g._rp = p;
    if (!g._parts) {
      g._parts = { ink: [], wash: [] };
      var all = g.querySelectorAll('path,circle,ellipse,rect,text,g');
      for (var i = 0; i < all.length; i++) {
        if (all[i]._ink) g._parts.ink.push(all[i]);
        else if (all[i]._wash) g._parts.wash.push(all[i]);
      }
    }
    SB.show(g, p <= 0 ? 0 : 1);
    if (p <= 0) return;
    var n = g._parts.ink.length, span = Math.max(3, n * 0.35);
    for (var j = 0; j < n; j++) SB.drawTo(g._parts.ink[j], SB.clamp((p * (n + span) - j) / span));
    var w = SB.ss(0.3, 0.95, p);
    for (var k = 0; k < g._parts.wash.length; k++) SB.show(g._parts.wash[k], w);
  };
  SB.tf = function (e, s) { if (e._tf !== s) { e.setAttribute('transform', s); e._tf = s; } };
  /* 镜头：把 (cx,cy) 放到画面中心，放大 s 倍 */
  SB.cam = function (e, cx, cy, s) {
    SB.tf(e, 'translate(' + f1(960 - cx * s) + ',' + f1(540 - cy * s) + ') scale(' + Math.round(s * 10000) / 10000 + ')');
  };
  /* 关键帧：[[t, v], …]，中间缓入缓出 */
  SB.key = function (ks, t) {
    if (t <= ks[0][0]) return ks[0][1];
    for (var i = 1; i < ks.length; i++) if (t <= ks[i][0]) return SB.lerp(ks[i - 1][1], ks[i][1], SB.ss(ks[i - 1][0], ks[i][0], t));
    return ks[ks.length - 1][1];
  };

  /* ---------- 播放器 ---------- */
  SB.start = function () {
    var TL = window.TIMELINE, $ = function (id) { return document.getElementById(id); };
    var svg = $('stage'), sub = $('sub'), seek = $('seek'), tm = $('tm'), pp = $('pp'), big = $('big'), box = $('stagebox');
    var au = TL.audio ? $('au') : null;
    if (au) au.src = TL.audio;
    SB.build(svg, TL);
    var t = 0, playing = false, last = 0, curSub = null, dragging = false;
    var q = /[?&]t=([0-9.]+)/.exec(location.search); if (q) t = Math.min(TL.dur, parseFloat(q[1]));
    var cues = []; TL.shots.forEach(function (s) { s.cues.forEach(function (c) { cues.push(c); }); });
    function fmt(x) { x = Math.max(0, x); var m = Math.floor(x / 60), s = Math.floor(x % 60); return m + ':' + (s < 10 ? '0' : '') + s; }
    function paint() {
      SB.render(t);
      var c = null;
      for (var i = 0; i < cues.length; i++) if (t >= cues[i].t0 && t < cues[i].t1) { c = cues[i]; break; }
      if (c !== curSub) {
        curSub = c; sub.textContent = '';
        if (c) { var bx = document.createElement('div'); c.text.split('\n').forEach(function (ln, i) { if (i) bx.appendChild(document.createElement('br')); bx.appendChild(document.createTextNode(ln)); }); sub.appendChild(bx); }
        sub.style.visibility = c ? 'visible' : 'hidden';
      }
      sub.style.opacity = c && c.fade ? SB.clamp((c.t1 - t) / c.fade, 0, 1) : 1;   // 字幕淡出（时间表里写了 fade 的才有）
      if (!dragging) seek.value = Math.round(t / TL.dur * 1000);
      tm.textContent = fmt(t) + ' / ' + fmt(TL.dur);
    }
    function setPlay(on) {
      playing = on; pp.textContent = on ? 'Pause' : 'Play'; big.style.display = on ? 'none' : '';
      if (au) { if (on) { var pr = au.play(); if (pr && pr.catch) pr.catch(function () { }); } else au.pause(); }
      last = performance.now(); if (cine()) wake();
    }
    function go(x) { t = SB.clamp(x, 0, TL.dur); if (au) { try { au.currentTime = Math.min(t, (au.duration || TL.dur) - 0.05); } catch (e) { } } paint(); }
    function toggle() { if (!playing && t >= TL.dur - 0.05) go(0); setPlay(!playing); }
    function loop(now) {
      if (playing) {
        if (au && !au.paused && au.readyState > 1) t = au.currentTime; else t += (now - last) / 1000;
        if (t >= TL.dur || (au && au.ended)) { t = TL.dur; setPlay(false); }
        paint();
      }
      last = now; requestAnimationFrame(loop);
    }
    pp.onclick = toggle; big.onclick = toggle;
    svg.onclick = function () { if (cine() && root.classList.contains('hidebar')) { wake(); return; } toggle(); wake(); };
    $('re').onclick = function () { go(0); setPlay(true); };
    seek.oninput = function () { dragging = true; go(seek.value / 1000 * TL.dur); };
    seek.onchange = function () { dragging = false; };
    /* 横屏观看（见 player.css 的 html.cine）：能真全屏、能锁横屏的浏览器就用；不能的（iPhone）靠样式自己转过来 */
    var root = document.documentElement, fsb = $('fs'), hideT = 0;
    function cine() { return root.classList.contains('cine'); }
    function wake() { root.classList.remove('hidebar'); clearTimeout(hideT); if (cine()) hideT = setTimeout(function () { if (cine() && playing && !dragging) root.classList.add('hidebar'); else wake(); }, 2800); }
    function setCine(on) {
      root.classList.toggle('cine', on); root.classList.remove('hidebar'); fsb.textContent = on ? 'Exit' : 'Landscape';
      var w = $('wrap');
      try {
        if (on) {
          var pr = w.requestFullscreen ? w.requestFullscreen() : (w.webkitRequestFullscreen ? w.webkitRequestFullscreen() : null);
          if (pr && pr.then) pr.then(function () { if (screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(function () { }); }).catch(function () { });
        } else if (document.fullscreenElement) document.exitFullscreen();
      } catch (e) { }
      fit(); wake();
    }
    fsb.onclick = function () { setCine(!cine()); };
    document.addEventListener('fullscreenchange', function () { if (!document.fullscreenElement && cine()) setCine(false); });
    $('bar').addEventListener('pointerdown', wake); $('bar').addEventListener('input', wake);
    if (/[?&]cine=1/.test(location.search)) { root.classList.add('cine'); fsb.textContent = 'Exit'; }
    document.addEventListener('keydown', function (e) {
      if (e.code === 'Space') { e.preventDefault(); toggle(); }
      if (e.code === 'ArrowRight') go(t + 5);
      if (e.code === 'ArrowLeft') go(t - 5);
    });
    function fit() { sub.style.fontSize = Math.max(15, box.clientWidth * 0.033) + 'px'; }   // 字幕按手机横屏看得清来定
    window.addEventListener('resize', fit); fit();
    window.__seek = go;
    if (au && t > 0) au.addEventListener('loadedmetadata', function () { try { au.currentTime = t; } catch (e) { } });
    paint(); requestAnimationFrame(loop);
    document.documentElement.setAttribute('data-ready', '1');
  };
})();
