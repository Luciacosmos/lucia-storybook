/* 按那一幕 index.html 里的顺序加载它的脚本（清单在 acts.js 里），关掉它自己的配音（声音由外面的整集播放器放），然后启动。 */
(function () {
  var A = null; parent.EPISODE.acts.forEach(function (a) { if (a.dir === ACT) A = a; });
  if (A.pre) document.getElementById('stagebox').insertAdjacentHTML('afterbegin', A.pre);   // 那一幕垫在画面底下的东西（第二幕钟表的画布）
  var idx = parent.EPISODE.acts.indexOf(A), noHead = idx > 0, noTail = idx < parent.EPISODE.acts.length - 1;
  window.__lt = 0;                                       // 外面的播放器每一帧先写这里：现在是这一幕的第几秒
  /* 各幕的开头从暗处亮起、结尾收暗，靠的是盖在最上面的一块整幅暗幕（scenes.js 里的 G.veil）。
     连着放时这一暗一亮会把同一幅画切成两段，所以整集里把它按住：第一幕的开头和第七幕的结尾照旧。 */
  function tame() {
    var show = window.SB.show, stage = document.getElementById('stage');
    window.SB.show = function (el, v) {
      if (v > 0 && el && el.tagName === 'rect' && el.parentNode === stage && el === stage.lastElementChild && el.getAttribute('width') === '1920') {
        if (window.__lt < A.dur / 2 ? noHead : noTail) v = 0;
      }
      return show(el, v);
    };
  }
  var i = 0;
  function next() {
    if (i >= A.scripts.length) {
      window.TIMELINE.audio = '';
      window.SB.start();
      parent.postMessage({ ep01ready: ACT }, location.origin);
      return;
    }
    var src = A.scripts[i++], s = document.createElement('script'); s.src = src; s.onload = function () { if (/engine\.js$/.test(src)) tame(); next(); }; s.onerror = next; document.body.appendChild(s);
  }
  next();
})();
