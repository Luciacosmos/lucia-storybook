/* 第一集整集播放器。
   一条整集配音（audio/ep01.mp3）当钟；画面是七幕各自的程序，各放在一个 iframe 里（frame.html?act=…），
   这里每一帧告诉当前那一幕「现在是你的第几秒」。同一时间最多留两幕在内存里：正在放的和下一幕（提前备好，换幕不等）。
   换幕时新的一幕在上一幕最后一帧上淡入 0.9 秒。 */
(function () {
  'use strict';
  var EP = window.EPISODE, ACTS = EP.acts, $ = function (id) { return document.getElementById(id); };
  var au = $('au'), seek = $('seek'), tm = $('tm'), pp = $('pp'), big = $('big'), box = $('stagebox'), frames = $('frames'), wait = $('wait'), root = document.documentElement;
  var t = 0, playing = false, last = 0, dragging = false, cur = -1, hideT = 0, snapT = 0;
  au.src = EP.audio;
  function clamp(x, a, b) { return Math.max(a, Math.min(b, x)); }
  function fmt(x) { x = Math.max(0, x); var m = Math.floor(x / 60), s = Math.floor(x % 60); return m + ':' + (s < 10 ? '0' : '') + s; }
  function actAt(x) { for (var i = ACTS.length - 1; i > 0; i--) if (x >= ACTS[i].off) return i; return 0; }

  /* ---- 各幕的格子 ---- */
  function ensure(i) {
    var a = ACTS[i]; if (!a || a.f) return;
    a.f = document.createElement('iframe'); a.ready = false; a.f.setAttribute('title', a.no); a.f.src = 'frame.html?act=' + a.dir;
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
  function show(i, jump) {
    if (i === cur) return;
    var prev = cur; cur = i; ensure(i);
    if (jump || prev < 0 || i !== prev + 1) { frames.classList.add('snap'); clearTimeout(snapT); snapT = setTimeout(function () { frames.classList.remove('snap'); }, 80); }
    ACTS.forEach(function (a, k) { if (a.f) { a.f.classList.toggle('on', k === i); a.f.style.zIndex = k === i ? 2 : (k === prev ? 1 : 0); } });
    // 只留这一幕和下一幕；上一幕等淡入结束再放掉
    setTimeout(function () { ACTS.forEach(function (a, k) { if (k !== cur && k !== cur + 1) drop(k); }); }, jump ? 0 : 1200);
    ACTS.forEach(function (a, k) { a.btn.classList.toggle('cur', k === i); });
  }
  function paint() {
    var i = actAt(t), a = ACTS[i];
    show(i, dragging || !playing);
    if (a.ready) { try { a.f.contentWindow.__seek(clamp(t - a.off, 0, a.dur)); } catch (e) { } }
    if (i + 1 < ACTS.length && t - a.off > 3) ensure(i + 1);                      // 这一幕放了 3 秒后开始备下一幕
    wait.style.display = a.ready ? 'none' : 'block';
    if (!dragging) seek.value = Math.round(t / EP.dur * 10000);
    tm.textContent = fmt(t) + ' / ' + fmt(EP.dur);
  }

  /* ---- 播放 ---- */
  function setPlay(on) {
    playing = on; pp.textContent = on ? '暂停' : '播放'; big.style.display = on ? 'none' : '';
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
    root.classList.toggle('cine', on); root.classList.remove('hidebar'); fsb.textContent = on ? '退出' : '横屏';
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
  if (/[?&]cine=1/.test(location.search)) { root.classList.add('cine'); fsb.textContent = '退出'; }
  document.addEventListener('keydown', function (e) {
    if (e.code === 'Space') { e.preventDefault(); toggle(); }
    if (e.code === 'ArrowRight') go(t + 5);
    if (e.code === 'ArrowLeft') go(t - 5);
  });
  var q = /[?&]t=([0-9.]+)/.exec(location.search); if (q) t = Math.min(EP.dur, parseFloat(q[1]));
  window.__seek = go; window.__ep = { t: function () { return t; }, act: function () { return cur; }, ready: function () { return !!ACTS[actAt(t)].ready; } };
  if (t > 0) au.addEventListener('loadedmetadata', function () { try { au.currentTime = t; } catch (e) { } });
  paint(); requestAnimationFrame(loop);
})();
