/* Portfolio page: flowing background, light and dark, sideways project rail. */
(function () {
  'use strict';
  var root = document.documentElement, $ = function (s) { return document.querySelector(s); };
  try { if (localStorage.getItem('dm-light') === '1') root.classList.add('light'); } catch (e) {}
  $('#theme').onclick = function () {
    var on = root.classList.toggle('light'); dirty = true;
    try { localStorage.setItem('dm-light', on ? '1' : '0'); } catch (e) {}
  };

  /* rotating skill */
  var words = ['React Native', 'React', 'Node.js', 'MongoDB', 'Express'], at = 0;
  setInterval(function () { if (!root.classList.contains('still')) $('#cycle').textContent = words[at = (at + 1) % words.length]; }, 2200);

  /* projects slide sideways while the page scrolls down (wide screens) */
  var pin = $('.pin'), rail = $('.rail-x'), extra = 0;
  function size() {
    var wide = innerWidth > 900 && innerHeight > 620;
    pin.classList.toggle('on', wide);
    extra = wide ? Math.max(0, rail.scrollWidth - rail.clientWidth) : 0;
    pin.style.height = wide ? innerHeight + extra + 'px' : '';
    slide();
  }
  function slide() {
    var y = Math.max(0, Math.min(extra, -pin.getBoundingClientRect().top));
    rail.style.transform = extra ? 'translateX(' + -y + 'px)' : '';
  }
  rail.addEventListener('focusin', function (e) {
    if (!extra || !e.target.matches(':focus-visible')) return;
    scrollTo({ top: pin.getBoundingClientRect().top + scrollY + Math.min(extra, e.target.closest('li').offsetLeft), behavior: 'instant' });
  });
  addEventListener('scroll', slide, { passive: true }); addEventListener('resize', size); addEventListener('load', size); size();

  /* flowing ink behind the name */
  var c = $('.fluid'), gl = c.getContext('webgl', { alpha: true, premultipliedAlpha: true }), dirty = true;
  if (!gl) return;
  var FS = 'precision highp float;uniform vec2 r,m;uniform float t,l;' +
    'float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}' +
    'float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}' +
    'float f(vec2 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*n(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return v;}' +
    'void main(){vec2 u=gl_FragCoord.xy/r.y;vec2 p=u*1.5;p+=.35*exp(-6.*length(u-m))*vec2(sin(t),cos(t));' +
    'vec2 w=vec2(f(p+t*.05),f(p+4.-t*.04));float v=f(p+w*2.4+t*.03);' +
    'float e=pow(1.-abs(v*2.-1.),12.);float k=smoothstep(.42,.7,w.x)*(e*.85+.16*v);k*=smoothstep(0.,.5,gl_FragCoord.x/r.x)*smoothstep(0.,.35,u.y);' +
    'vec3 c=mix(vec3(.72,.95,.25),vec3(.30,.45,.02),l);float a=k*mix(.75,.5,l);gl_FragColor=vec4(c*a,a);}';
  var p = gl.createProgram();
  [[gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}'], [gl.FRAGMENT_SHADER, FS]].forEach(function (s) {
    var o = gl.createShader(s[0]); gl.shaderSource(o, s[1]); gl.compileShader(o); gl.attachShader(p, o);
  });
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { console.error('Background shader failed'); return; }
  gl.useProgram(p); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  var loc = gl.getAttribLocation(p, 'a'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  var U = function (k) { return gl.getUniformLocation(p, k); }, ur = U('r'), um = U('m'), ut = U('t'), ul = U('l');
  var time = 8, last = 0, mx = 1, my = .5;
  addEventListener('pointermove', function (e) { mx += (e.clientX / innerHeight - mx) * .1; my += (1 - e.clientY / innerHeight - my) * .1; }, { passive: true });
  function fit() { var k = Math.min(1, 1100 / c.clientWidth); c.width = c.clientWidth * k; c.height = c.clientHeight * k; dirty = true; }
  addEventListener('resize', fit); fit();
  requestAnimationFrame(function loop(now) {
    requestAnimationFrame(loop);
    var dt = Math.min((now - last) / 1000, .05), still = root.classList.contains('still'); last = now;
    if ((still && !dirty) || (scrollY > innerHeight && !dirty)) return;
    if (!still) time += dt; dirty = false;
    gl.viewport(0, 0, c.width, c.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform2f(ur, c.width, c.height); gl.uniform2f(um, mx, my); gl.uniform1f(ut, time); gl.uniform1f(ul, root.classList.contains('light') ? 1 : 0);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  });
})();
