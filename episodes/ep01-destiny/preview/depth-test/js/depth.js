/* 立体镜头样片：一张原画 + 一张远近图，全部在一个 WebGL 着色器里算。画面是时间 t 的纯函数，可以拖进度。
   maps.png：R = 远近（1 近 0 远），G = 水面，B = 流苏和发尾。 */
(function () {
  var T = 14, cv = document.getElementById('cv');
  var gl = cv.getContext('webgl', { preserveDrawingBuffer: true, antialias: false });
  var tag = document.getElementById('tag');
  if (!gl) { tag.textContent = '这台设备打不开 WebGL，样片放不了'; return; }

  var VS = 'attribute vec2 p;varying vec2 uv;void main(){uv=p*0.5+0.5;uv.y=1.0-uv.y;gl_Position=vec4(p,0.,1.);}';
  var FS = [
    'precision highp float;',
    'varying vec2 uv;uniform sampler2D art,maps;',
    'uniform float t,zoom,fx,focus;uniform vec2 pan,par,px;',
    'float dep(vec2 q){return texture2D(maps,q).r;}',
    'void main(){',
    '  vec2 q=(uv-0.5)/zoom+0.5+pan;',
    /* 立体：从近到远一层层找，看这一格实际露出来的是原画的哪一点（近处会挡住远处） */
    '  vec2 hit=q;',
    '  if(dot(par,par)>0.0){',
    '    float zp=1.0,dp=dep(q+par*(1.0-focus));hit=q+par*(1.0-focus);',
    '    for(int i=1;i<=28;i++){',
    '      float z=1.0-float(i)/28.0;vec2 c=q+par*(z-focus);float d=dep(c);',
    '      if(d>=z){float a=(dp-zp),b=(d-z);float k=clamp(b/(b-a+1e-5),0.,1.);hit=mix(c,q+par*(zp-focus),k);break;}',
    '      zp=z;dp=d;hit=c;',
    '    }',
    '  }',
    '  vec3 m=texture2D(maps,hit).rgb;',
    '  vec2 s=hit;',
    '  if(fx>0.0){',
    /* 水面：倒影一行行左右错动，越靠下越大 */
    '    float wy=hit.y/px.y;',
    '    s.x+=m.g*px.x*(sin(wy*0.55+t*2.3)*2.6+sin(wy*0.23-t*1.4)*3.4)*(0.6+1.4*smoothstep(712.,941.,wy));',
    /* 芒草：近处的草，离画面底边越远（越靠草尖）摆得越大，一阵一阵 */
    '    float g=smoothstep(0.5,0.78,m.r)*clamp((941.-wy)/260.,0.,1.);',
    '    float gust=0.55+0.45*sin(t*0.9+hit.x*3.0);',
    '    s.x+=g*px.x*gust*(sin(t*1.7+hit.x*9.0+wy*0.012)*11.0+sin(t*3.1+hit.x*23.0)*3.0);',
    /* 流苏和发尾 */
    '    s+=m.b*px*vec2(sin(t*4.2+wy*0.16)*5.0-3.0*sin(t*1.3),cos(t*3.4+hit.x*60.0)*2.2);',
    '  }',
    '  vec3 c=texture2D(art,s).rgb;',
    '  if(fx>0.0){',
    /* 灯火和水里的灯影：暖色的地方轻轻明暗 */
    '    float warm=smoothstep(0.12,0.34,c.r-c.b)*smoothstep(0.5,0.75,c.r)*step(0.66,hit.y)*(1.0-smoothstep(0.5,0.7,m.r));',
    '    c*=1.0+warm*(0.16*sin(t*5.0+hit.x*140.0)+0.10*sin(t*8.3+hit.x*61.0));',
    '  }',
    '  gl_FragColor=vec4(c,1.);',
    '}'].join('\n');

  function sh(type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; }
  var pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); gl.useProgram(pr);
  var buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  var loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  function U(n) { return gl.getUniformLocation(pr, n); }

  var ready = 0;
  function tex(unit, src) {
    var tx = gl.createTexture(), im = new Image();
    im.onload = function () {
      gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, tx);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      ready++; draw(now);
    };
    im.src = src;
  }
  tex(0, 'img/art.jpg?v=2'); tex(1, 'img/maps.png?v=2');
  gl.uniform1i(U('art'), 0); gl.uniform1i(U('maps'), 1); gl.uniform2f(U('px'), 1 / 1672, 1 / 941);

  var mode = 2, now = 0, playing = true, t0 = performance.now();
  var NAMES = ['原来的做法：整张推近', '只有立体镜头', '立体镜头 + 局部动效'];
  function ss(x) { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }

  function draw(t) {
    if (ready < 2) return;
    var u = t / T, sw = -Math.cos(Math.PI * ss(u));          // 镜头从左慢慢横移到右：-1 → 1
    var A = mode > 0 ? 0.034 : 0;                              // 近处最多错开多少（画宽的比例）
    gl.uniform1f(U('t'), t); gl.uniform1f(U('fx'), mode > 1 ? 1 : 0);
    gl.uniform1f(U('zoom'), 1.07 + 0.06 * ss(u));
    gl.uniform1f(U('focus'), 0.38);                            // 桥和两个人所在的远近：这一层不错位
    gl.uniform2f(U('pan'), mode > 0 ? 0.006 * sw : 0, -0.004 * ss(u));
    gl.uniform2f(U('par'), A * sw, A * 0.18 * (ss(u) - 0.5));
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    tag.textContent = NAMES[mode];
    seek.value = Math.round(u * 1000); tm.textContent = '0:' + ('0' + Math.floor(t)).slice(-2);
  }

  var seek = document.getElementById('seek'), tm = document.getElementById('tm'), pp = document.getElementById('pp');
  function loop() { if (playing) { now = ((performance.now() - t0) / 1000) % T; draw(now); } requestAnimationFrame(loop); }
  function setT(t) { now = Math.max(0, Math.min(T - 0.001, t)); t0 = performance.now() - now * 1000; draw(now); }
  function setPlay(p) { playing = p; pp.textContent = p ? '暂停' : '播放'; t0 = performance.now() - now * 1000; }
  pp.onclick = function () { setPlay(!playing); };
  seek.oninput = function () { setPlay(false); setT(seek.value / 1000 * T); };
  [].forEach.call(document.querySelectorAll('#modes button'), function (b) {
    b.onclick = function () { setMode(+b.dataset.m); };
  });
  function setMode(m) {
    mode = m;
    [].forEach.call(document.querySelectorAll('#modes button'), function (b) { b.className = +b.dataset.m === m ? 'on' : ''; });
    draw(now);
  }
  var q = new URLSearchParams(location.search);
  if (q.has('m')) setMode(+q.get('m'));
  if (q.has('t')) { setPlay(false); setT(+q.get('t')); }
  window.__seek = function (t, m) { setPlay(false); if (m != null) setMode(m); setT(t); };
  loop();
})();
