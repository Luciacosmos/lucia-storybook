/* 按那一幕 index.html 里的顺序加载它的脚本（清单在 acts.js 里），关掉它自己的配音（声音由外面的整集播放器放），然后启动。 */
(function () {
  var A = null; parent.EPISODE.acts.forEach(function (a) { if (a.dir === ACT) A = a; });
  if (A.pre) document.getElementById('stagebox').insertAdjacentHTML('afterbegin', A.pre);   // 那一幕垫在画面底下的东西（第二幕钟表的画布）
  var i = 0;
  function next() {
    if (i >= A.scripts.length) {
      window.TIMELINE.audio = '';
      window.SB.start();
      parent.postMessage({ ep01ready: ACT }, location.origin);
      return;
    }
    var s = document.createElement('script'); s.src = A.scripts[i++]; s.onload = next; s.onerror = next; document.body.appendChild(s);
  }
  next();
})();
