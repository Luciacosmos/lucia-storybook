/* 第一集整集播放器。
   一条整集配音（audio/ep01.mp3）当钟；画面是七幕各自的程序，各放在一个 iframe 里（frame.html?act=…），
   这里每一帧告诉当前那一幕「现在是你的第几秒」。同一时间最多留两幕在内存里：正在放的和下一幕（提前备好，换幕不等）。
   换幕时新的一幕在上一幕最后一帧上化入（MIX 秒）；各幕自己开头结尾的暗场在整集里按住了（见 frame-boot.js）。 */
(function () {
  'use strict';
  var EP = window.EPISODE, ACTS = EP.acts, $ = function (id) { return document.getElementById(id); };
  var au = $('au'), seek = $('seek'), tm = $('tm'), pp = $('pp'), big = $('big'), box = $('stagebox'), frames = $('frames'), wait = $('wait'), root = document.documentElement;
  var t = 0, playing = false, last = 0, dragging = false, cur = -1, hideT = 0;
  au.src = EP.audio;
  function clamp(x, a, b) { return Math.max(a, Math.min(b, x)); }
  function fmt(x) { x = Math.max(0, x); var m = Math.floor(x / 60), s = Math.floor(x % 60); return m + ':' + (s < 10 ? '0' : '') + s; }
  function actAt(x) { for (var i = ACTS.length - 1; i > 0; i--) if (x >= ACTS[i].off) return i; return 0; }

  /* ---- 各幕的格子 ---- */
  function ensure(i) {
    var a = ACTS[i]; if (!a || a.f) return;
    a.f = document.createElement('iframe'); a.ready = false; a._op = -1; a._at = -1; a._tf = ''; a.f.setAttribute('title', a.no); a.f.src = 'frame.html?act=' + a.dir;
    frames.appendChild(a.f);
  }
  function drop(i) { var a = ACTS[i]; if (a && a.f) { frames.removeChild(a.f); a.f = null; a.ready = false; } }
  window.addEventListener('message', function (e) {
    if (e.origin !== location.origin || !e.data || !e.data.ep01ready) return;
    ACTS.forEach(function (a) { if (a.dir === e.data.ep01ready && a.f) { a.ready = true; lift(a); } });
    paint();
  });
  function lift(a) { try { a.f.contentDocument.documentElement.classList.toggle('lift', cine() && !root.classList.contains('hidebar')); } catch (e) { } }
  function liftAll() { ACTS.forEach(function (a) { if (a.f && a.ready) lift(a); }); }
  var MIX = 2.2;                                         // 换幕：新的一幕在上一幕最后一帧上化入的秒数（按时间算，拖到哪里都一样）
  var EASE = 6;                                          // 取景对位：进来的一幕用几秒从对齐的取景回到自己的镜头
  function ss(a, b, x) { var u = clamp((x - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); }
  /* 这一幕第 x 秒时整幅画面要额外放大、挪动多少（只动画面，不动字幕）。见 build.py 的 MATCH。 */
  function frameTf(i, x) {
    var a = ACTS[i], m = a.match, n = ACTS[i + 1], nm = n && n.match, s = 1, tx = 0, ty = 0;
    if (m && x < EASE) { var e = 1 - ss(0, EASE, x), k = m[3] || 1; s = Math.pow(m[0] * k, e); tx = (m[1] - 0.5) * k * e * 100; ty = (m[2] - 0.5) * k * e * 100; }
    else if (nm && nm[3] > 1 && x > a.len - EASE) s = Math.pow(nm[3], ss(a.len - EASE, a.len, x));
    return s === 1 && !tx && !ty ? '' : 'translate(' + tx.toFixed(3) + '%,' + ty.toFixed(3) + '%) scale(' + s.toFixed(5) + ')';
  }
  function seekAct(a, x) {
    try {
      var w = a.f.contentWindow, tfm = frameTf(ACTS.indexOf(a), x);
      w.__lt = x; w.__seek(x);
      if (a._tf !== tfm) { w.document.getElementById('stage').style.transform = tfm; a._tf = tfm; }
    } catch (e) { }
  }
  function paint() {
    var i = actAt(t), a = ACTS[i], loc = clamp(t - a.off, 0, a.len), p = ACTS[i - 1];
    if (i !== cur) { cur = i; ACTS.forEach(function (q, k) { q.btn.classList.toggle('cur', k === i); }); }
    ensure(i);
    var mixing = !!(p && loc < MIX);
    if (mixing && !p.f && !dragging) ensure(i - 1);                               // 正常连着放时上一幕本来就在；跳到交界处时补上
    ACTS.forEach(function (q, k) { if (q.f && k !== i && k !== i + 1 && !(mixing && k === i - 1)) drop(k); });
    if (a.ready) seekAct(a, loc);
    var under = mixing && p.f && p.ready, o = under ? (function (u) { return u * u * (3 - 2 * u); })(loc / MIX) : 1;
    if (under && p._at !== p.len) { seekAct(p, p.len); p._at = p.len; }
    ACTS.forEach(function (q, k) {
      if (!q.f) return;
      var op = k === i ? (a.ready ? o : 0) : (k === i - 1 && under ? 1 : 0);
      if (q._op !== op) { q.f.style.opacity = op; q.f.style.zIndex = k === i ? 2 : 1; q._op = op; }
      if (k !== i - 1) q._at = -1;
    });
    if (i + 1 < ACTS.length && loc > 3) ensure(i + 1);                            // 这一幕放了 3 秒后开始备下一幕
    wait.style.display = a.ready ? 'none' : 'block';
    if (!dragging) seek.value = Math.round(t / EP.dur * 10000);
    tm.textContent = fmt(t) + ' / ' + fmt(EP.dur);
  }

  /* ---- 播放 ---- */
  function setPlay(on) {
    playing = on; pp.textContent = on ? 'Pause' : 'Play'; big.style.display = on ? 'none' : '';
    if (on) { var pr = au.play(); if (pr && pr.catch) pr.catch(function () { }); } else au.pause();
    last = performance.now(); if (cine()) wake();
  }
  function go(x) { t = clamp(x, 0, EP.dur); try { au.currentTime = Math.min(t, (au.duration || EP.dur) - 0.05); } catch (e) { } paint(); }
  function toggle() { if (!playing && t >= EP.dur - 0.05) go(0); setPlay(!playing); }
  function loop(now) {
    if (playing) {
      var a = ACTS[actAt(t)];
      if (!a.ready) { if (!au.paused) au.pause(); }                               // 这一幕的画面还没到：等一等，声音也停
      else {
        if (au.paused && !au.ended) { var pr = au.play(); if (pr && pr.catch) pr.catch(function () { }); }
        if (!au.paused && au.readyState > 1) t = au.currentTime; else t += (now - last) / 1000;
        if (t >= EP.dur || au.ended) { t = EP.dur; setPlay(false); }
      }
      paint();
    }
    last = now; requestAnimationFrame(loop);
  }
  pp.onclick = toggle; big.onclick = toggle;
  $('tap').onclick = function () { if (cine() && root.classList.contains('hidebar')) { wake(); return; } toggle(); wake(); };
  $('re').onclick = function () { go(0); setPlay(true); };
  seek.oninput = function () { dragging = true; go(seek.value / 10000 * EP.dur); };
  seek.onchange = function () { dragging = false; };

  /* ---- 各幕的按钮和进度条上的刻度 ---- */
  ACTS.forEach(function (a, i) {
    var b = document.createElement('button'); b.innerHTML = a.no + '　' + a.title + '<small>' + fmt(a.off) + '</small>';
    b.onclick = function () { go(a.off); if (!playing) setPlay(true); };
    $('acts').appendChild(b); a.btn = b;
    if (i) { var k = document.createElement('i'); k.style.left = (a.off / EP.dur * 100) + '%'; $('ticks').appendChild(k); }
  });

  /* ---- 横屏（和各幕的播放器一样） ---- */
  var fsb = $('fs');
  function cine() { return root.classList.contains('cine'); }
  function wake() { root.classList.remove('hidebar'); liftAll(); clearTimeout(hideT); if (cine()) hideT = setTimeout(function () { if (cine() && playing && !dragging) { root.classList.add('hidebar'); liftAll(); } else wake(); }, 2800); }
  function setCine(on) {
    root.classList.toggle('cine', on); root.classList.remove('hidebar'); fsb.textContent = on ? 'Exit' : 'Landscape';
    var w = $('wrap');
    try {
      if (on) {
        var pr = w.requestFullscreen ? w.requestFullscreen() : (w.webkitRequestFullscreen ? w.webkitRequestFullscreen() : null);
        if (pr && pr.then) pr.then(function () { if (screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(function () { }); }).catch(function () { });
      } else if (document.fullscreenElement) document.exitFullscreen();
    } catch (e) { }
    wake();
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
  var q = /[?&]t=([0-9.]+)/.exec(location.search); if (q) t = Math.min(EP.dur, parseFloat(q[1]));
  window.__seek = go; window.__ep = { mix: function (v) { MIX = v; paint(); }, t: function () { return t; }, act: function () { return cur; }, ready: function () { return !!ACTS[actAt(t)].ready; } };
  if (t > 0) au.addEventListener('loadedmetadata', function () { try { au.currentTime = t; } catch (e) { } });
  paint(); requestAnimationFrame(loop);
})();
