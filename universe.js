/* Scroll-driven WebGL background: galaxy, solar system, planets, air, ocean, deep sea, dust.
   Each <section data-scene> is one stop. Scrolling moves `pos` from stop to stop. No libraries. */
(function () {
  'use strict';
  var canvas = document.querySelector('.universe');
  var root = document.documentElement;
  var sections = [].slice.call(document.querySelectorAll('[data-scene]'));
  if (!canvas || !sections.length) return;
  var gl = canvas.getContext('webgl', { alpha: false, antialias: true, powerPreference: 'high-performance' });
  if (!gl) return;

  var clamp = function (x, a, b) { return Math.min(b, Math.max(a, x)); };
  var mix = function (a, b, t) { return a + (b - a) * t; };
  var ease = function (t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };

  /* ---------- shaders ---------- */
  var NOISE = [
    'precision highp float;',
    'float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}',
    'float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);',
    ' return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}',
    'float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*noise(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return v;}'
  ].join('\n');
  var QUAD = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
  // uv: x is centred and aspect-corrected, y runs 0 (bottom) to 1 (top)
  var HEAD = NOISE + '\nuniform vec2 uRes;uniform float uT,uK,uP;\n';
  var UV = 'vec2 s=gl_FragCoord.xy/uRes;vec2 uv=vec2((s.x-.5)*uRes.x/uRes.y,s.y);';
  var SKY = [
    'vec2 sunAt(){float a=uRes.x/uRes.y;return vec2(min(.56,a*.30),a<1.?.34:.27);}',
    'vec3 sky(vec2 d){float y=max(d.y,0.);',
    ' vec3 c=mix(vec3(.98,.48,.30),vec3(.50,.27,.42),smoothstep(0.,.24,y));',
    ' c=mix(c,vec3(.10,.13,.33),smoothstep(.12,.55,y));',
    ' float r=length(d-sunAt());',
    ' return c+vec3(1.,.62,.28)*exp(-r*7.)*.75+vec3(1.,.9,.65)*smoothstep(.042,.034,r);}'
  ].join('\n');

  var BACK = {
    space: [
      'float stars(vec2 p,float n){vec2 i=floor(p*n),f=fract(p*n)-.5;float h=hash(i);',
      ' vec2 o=vec2(hash(i+7.),hash(i+13.))-.5;float tw=.65+.35*sin(uT*1.5+h*60.);',
      ' return step(.88,h)*smoothstep(.09,0.,length(f-o*.7))*tw;}',
      'void main(){' + UV,
      ' vec2 q=uv*1.25+vec2(uP*.21,uP*.12);',
      ' vec2 w=vec2(fbm(q+uT*.012),fbm(q+vec2(5.2,1.3)-uT*.01));',
      ' float n=fbm(q+w*1.9),m=fbm(q*1.6+w+9.);',
      ' vec3 c=vec3(.010,.012,.028);',
      ' c+=vec3(.12,.17,.72)*pow(smoothstep(.30,.78,n),1.4)*1.5;',
      ' c+=vec3(.42,.08,.42)*pow(smoothstep(.45,.88,m),2.)*.9;',
      ' c+=vec3(.02,.26,.27)*smoothstep(.48,.85,w.y)*(1.-s.y)*.8;',
      ' c*=.35+.65*smoothstep(.15,.85,fbm(q*.9+3.));',
      ' c+=stars(uv+uP*.05,34.)*.8+stars(uv+uP*.09+3.,17.);',
      // a comet every eleven seconds
      ' float id=floor(uT/11.),t=fract(uT/11.)*6.;if(t<1.){vec2 d=normalize(vec2(-1.,-.55));',
      '  vec2 h=vec2(.75-hash(vec2(id,2.))*.6,1.15)+d*t*1.5;vec2 r=uv-h;float l=dot(r,-d),x=abs(dot(r,vec2(-d.y,d.x)));',
      '  c+=vec3(.6,.75,1.)*step(0.,l)*exp(-l*9.)*smoothstep(.005,0.,x)*sin(t*3.14);}',
      ' gl_FragColor=vec4(c,1.)*uK;}'
    ],
    air: [SKY,
      'void main(){' + UV + 'float h=.52;vec2 d=vec2(uv.x,uv.y-h);vec3 c=sky(d);',
      ' if(d.y>0.){float k=1./(d.y+.12);float n=fbm(vec2(uv.x*k*.5+uT*.02,k*1.6));',
      '  c=mix(c,vec3(.95,.62,.55),smoothstep(.5,.85,n)*.5*smoothstep(0.,.1,d.y));}',
      ' else{float k=1./(-d.y+.035);vec2 g=vec2(uv.x*k*.55,k*.8+uT*.16);float n=fbm(g),e=fbm(g+vec2(.12,.35));',
      '  vec3 cl=mix(vec3(.20,.13,.28),vec3(.97,.56,.42),clamp(.45+(n-e)*2.6+n*.35-.2,0.,1.));',
      '  c=mix(mix(vec3(.17,.12,.27),cl,smoothstep(.28,.62,n)),sky(vec2(d.x,0.)),exp(d.y*11.));}',
      ' gl_FragColor=vec4(c,1.)*uK;}'
    ],
    ocean: [SKY,
      'float wave(vec2 p){return noise(p+uT*vec2(.35,.5))*.6+noise(p*2.1-uT*vec2(.5,.2))*.3+noise(p*4.3+uT*.7)*.12;}',
      'void main(){' + UV + 'float h=.54;vec2 d=vec2(uv.x,uv.y-h);vec3 c;',
      ' if(d.y>0.)c=sky(d);else{float k=1./(-d.y+.012);vec2 g=vec2(uv.x*k*1.1,k*1.5);',
      '  float a=wave(g),fl=clamp(-d.y*7.,.12,1.);vec2 n=vec2(wave(g+vec2(.08,0.))-a,wave(g+vec2(0.,.08))-a)/.08;',
      '  vec2 r=vec2(uv.x+n.x*.20*fl,abs(-d.y*.75+n.y*.22*fl));',
      '  float fr=mix(.32,1.,exp(d.y*5.));c=mix(vec3(.012,.05,.09),sky(r),fr);',
      '  c+=vec3(1.,.72,.4)*pow(clamp(1.-abs(uv.x-sunAt().x+n.x*.3*fl)*3.2,0.,1.),5.)*smoothstep(.1,.75,n.y)*.9;}',
      ' gl_FragColor=vec4(c,1.)*uK;}'
    ],
    // the deep rises over the ocean as a waterline
    deep: [
      'float bub(vec2 p,float n,float v){p.y-=uT*v;vec2 i=floor(p*n),f=fract(p*n)-.5;float h=hash(i);',
      ' f+=(vec2(hash(i+3.),hash(i+8.))-.5)*.55;f.x+=sin(uT*1.3+h*40.)*.05;float r=mix(.05,.17,h),l=length(f);',
      ' return step(.72,h)*(smoothstep(.03,0.,abs(l-r))*.7+smoothstep(.05,0.,length(f-vec2(-.35,.35)*r)));}',
      'void main(){' + UV,
      ' float lv=-.12+1.3*uK+.018*sin(uv.x*7.+uT*1.6)+.012*sin(uv.x*17.-uT*2.);',
      ' float a=uK>.999?1.:smoothstep(lv+.004,lv-.004,s.y);if(a<=0.)discard;',
      ' vec3 c=mix(vec3(.004,.035,.06),vec3(.02,.33,.37),pow(s.y,1.7));',
      ' float k=1./(1.18-s.y);vec2 g=vec2(uv.x*k*.9,k*1.2);vec2 w=vec2(noise(g*1.4+uT*.3),noise(g*1.4-uT*.25+7.));',
      ' float ca=pow(1.-abs(noise(g*2.+w*1.7+uT*.12)*2.-1.),7.);c+=vec3(.35,.95,.9)*ca*smoothstep(.52,1.,s.y)*.6;',
      ' float an=(uv.x+.25)/(1.5-s.y);float ry=noise(vec2(an*7.+uT*.08,uT*.12))*noise(vec2(an*17.-uT*.1,3.));',
      ' c+=vec3(.15,.6,.6)*ry*pow(s.y,1.5)*.9;',
      ' c+=vec3(.25,.8,.85)*(bub(uv,5.,.045)*.4+bub(uv+4.,10.,.03)*.25);',
      ' c+=vec3(.7,1.,1.)*smoothstep(.012,0.,abs(s.y-lv))*.5*step(uK,.999);',
      ' gl_FragColor=vec4(c,1.)*a;}'
    ],
    dust: [
      'void main(){' + UV,
      ' vec3 c=mix(vec3(.78,.40,.16),vec3(.15,.06,.035),smoothstep(.28,1.05,s.y));',
      ' float n=fbm(vec2(uv.x*1.3-uT*.03,uv.y*5.));c*=.72+.55*n;',
      ' float r=length(uv-vec2(.36,.80));c+=vec3(.9,.5,.2)*exp(-r*5.)*.45;c=mix(c,vec3(1.,.72,.38),smoothstep(.082,.074,r)*.92);',
      ' for(int i=0;i<4;i++){float f=float(i);float y=.40-f*.105+.11*(noise(vec2(uv.x*(1.1+f*.35)+f*9.+uP*.15,f))-.5)+.03*sin(uv.x*2.3+f*2.);',
      '  float m=smoothstep(.004,-.004,s.y-y);vec3 q=mix(vec3(.50,.23,.09),vec3(.07,.028,.018),(f+1.)/4.);',
      '  q*=.8+.35*noise(vec2(uv.x*3.+f,(s.y-y)*46.+uv.x*7.));q+=vec3(.5,.24,.08)*exp((s.y-y)*32.)*.32;c=mix(c,q,m);}',
      ' float hz=fbm(vec2(uv.x*1.5-uT*.16,uv.y*3.+uT*.02));c=mix(c,vec3(.55,.28,.12),smoothstep(.45,.85,hz)*.35);',
      ' gl_FragColor=vec4(c,1.)*uK;}'
    ]
  };

  var PLANET_V = 'attribute vec2 a;uniform vec2 uRes,uC;uniform float uR,uE;varying vec2 v;' +
    'void main(){v=a*uE;vec2 p=uC+v*uR;gl_Position=vec4(p/uRes*2.-1.,0.,1.);}';
  var PLANET_F = [NOISE,
    'varying vec2 v;uniform vec3 uA,uB,uD,uL;uniform float uT,uKind,uSeed,uAlpha,uRing,uE;',
    'float h3(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}',
    'float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);',
    ' return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),',
    '  mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}',
    'float f3(vec3 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*n3(p);p=p*2.03+1.7;a*=.5;}return s;}',
    'void main(){float r=length(v);vec4 o=vec4(0.);float z=r<1.?sqrt(1.-r*r):0.;float aa=fwidth_(r);',
    ' vec3 n=vec3(v,z);float ct=cos(.35),st=sin(.35);vec3 q=vec3(n.x*ct+n.y*st,-n.x*st+n.y*ct,n.z);',
    ' float sp=uT*.07+uSeed;q=vec3(q.x*cos(sp)+q.z*sin(sp),q.y,-q.x*sin(sp)+q.z*cos(sp));',
    // one shared noise lookup for every kind keeps this quick to compile; order: rocky, gas bands, ocean world, sun
    ' vec3 k=uKind<.5?q*2.3+uSeed:uKind<1.5?q*vec3(1.5,4.,1.5)+uSeed:uKind<2.5?q*3.+uSeed:q*4.+uT*.08;',
    ' float f=f3(k);if(uKind>2.5){',
    '  if(r<1.){vec3 c=mix(vec3(.95,.30,.04),vec3(1.,.86,.42),smoothstep(.3,.68,f));o=vec4(c*(.75+.45*z),1.);}',
    '  float g=exp(-max(r-1.,0.)*2.6)*smoothstep(uE,1.,r);o.rgb+=vec3(1.,.48,.14)*g*(r<1.?.12:.6);',
    ' }else{',
    '  float g=f3(uKind>1.5?q*1.7+f*1.5:q*4.5+uSeed*2.);float cl=g;',
    '  if(uKind>1.5){cl=f*.55+g*.5;f=g;}else if(uKind>.5)f=.5+.5*sin(q.y*9.+f*5.);',
    '  vec3 c=mix(uA,uB,smoothstep(.30,.62,f));c=mix(c,uD,smoothstep(.58,.8,cl));',
    '  float d=max(dot(n,uL),0.);c*=pow(d,.8)*1.25+.018;c+=uD*pow(1.-z,3.)*(d*.9+.02);',
    '  float m=smoothstep(1.+aa,1.-aa,r);o=vec4(c*m,m);',
    '  float lit=clamp(dot(normalize(v+1e-4),uL.xy)*.6+.5,0.,1.);',
    '  o.rgb+=uD*exp(-max(r-1.,0.)*9.)*lit*.45*(1.-m)*smoothstep(uE,1.,r);',
    '  if(uRing>.5){vec3 N=normalize(vec3(.22,.92,.36));float pz=-(v.x*N.x+v.y*N.y)/N.z;vec3 P=vec3(v,pz);float R=length(P);',
    '   float b=smoothstep(1.35,1.42,R)*smoothstep(2.3,2.22,R);b*=.35+.65*noise(vec2(R*34.,1.))*(.6+.4*noise(vec2(R*110.,4.)));',
    '   b*=1.-.85*smoothstep(.03,0.,abs(R-1.93));if(r<1.&&pz<z)b=0.;',
    '   float al=dot(P,uL);if(al<0.)b*=mix(1.,.12,smoothstep(1.03,.95,length(P-uL*al)));',
    '   vec3 rc=mix(uB,uD,noise(vec2(R*9.,8.)))*.9;o=o*(1.-b)+vec4(rc*b,b);}',
    ' }gl_FragColor=o*uAlpha;}'
  ].join('\n').replace('fwidth_(r)', '1.5/uPx').replace('uniform float uT,', 'uniform float uPx,uT,');

  // a = radius, angle, height, random
  var GALAXY_V = 'attribute vec4 a;uniform vec2 uRes;uniform float uT,uZ,uAl,uS,uI;varying vec4 c;' +
    'void main(){float th=a.y+uT*.045/(a.x+.25)-uI*1.1;vec3 p=vec3(a.x*cos(th),a.z,a.x*sin(th));' +
    'float t=.42+uZ*.35;p=vec3(p.x,p.y*cos(t)+p.z*sin(t),-p.y*sin(t)+p.z*cos(t));' +
    'float z=p.z+1.9-uZ*1.25+uI*2.6;float f=1.25;vec2 q=p.xy*f/max(z,.05);q.x*=uRes.y/uRes.x;q.y-=(.52-uZ*.4)*(1.-uI);' +
    'gl_Position=vec4(q,0.,z<.06?-2.:1.);gl_PointSize=clamp(uS*(.7+a.w*1.6)/max(z,.2),1.,uS*7.);' +
    'vec3 k=mix(vec3(1.,.80,.46),vec3(.92,.34,.52),smoothstep(.08,.5,a.x));k=mix(k,vec3(.30,.36,1.),smoothstep(.5,1.15,a.x));' +
    'c=vec4(k,uAl*(.35+.65*fract(a.w*7.))*smoothstep(.06,.4,z));}';
  // a = target x,y in pixels (centred), two randoms
  var SAND_V = 'attribute vec4 a;uniform vec2 uRes;uniform float uT,uIn,uOut,uS;varying vec4 c;' +
    'void main(){float d=a.z*.45;float k=smoothstep(d,d+.55,uIn);float o=smoothstep(d,d+.55,uOut);' +
    'vec2 far=vec2((a.w-.5)*uRes.x*1.7-uRes.x*.4,(fract(a.z*13.)-.75)*uRes.y);' +
    'vec2 p=mix(far,a.xy,k)+(1.-k)*vec2(sin(uT+a.z*30.),cos(uT*.8+a.w*30.))*30.*uS;' +
    'p+=vec2(sin(uT*1.4+a.z*50.),cos(uT*1.1+a.w*50.))*.9*uS;' +
    'p+=o*vec2(uRes.x*(.35+a.w*.7),uRes.y*(a.z-.25)*.6);' +
    'gl_Position=vec4(p/uRes*2.,0.,1.);gl_PointSize=uS*(1.3+a.w*1.5);' +
    'c=vec4(1.,.80+.12*a.w,.52+.2*a.z,min(uIn*3.,1.)*(1.-o)*(.55+.45*k));}';
  var DOT_F = 'precision mediump float;varying vec4 c;void main(){float r=length(gl_PointCoord-.5);' +
    'gl_FragColor=vec4(c.rgb,1.)*c.a*smoothstep(.5,.1,r);}';
  var LINE_V = 'attribute vec2 a;uniform vec2 uRes,uC,uAB;void main(){gl_Position=vec4((uC+a*uAB)/uRes*2.-1.,0.,1.);}';
  var LINE_F = 'precision mediump float;uniform float uAl;void main(){gl_FragColor=vec4(.5,.6,1.,1.)*uAl;}';
  var COPY_F = 'precision mediump float;uniform sampler2D uTex;uniform vec2 uRes;void main(){gl_FragColor=texture2D(uTex,gl_FragCoord.xy/uRes);}';

  var pending = [], parallel = gl.getExtension('KHR_parallel_shader_compile');
  function program(vs, fs) {
    var p = gl.createProgram();
    [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].forEach(function (s) {
      var o = gl.createShader(s[0]);
      gl.shaderSource(o, s[1]); gl.compileShader(o);
      gl.attachShader(p, o);
    });
    gl.bindAttribLocation(p, 0, 'a');
    gl.linkProgram(p);
    var pr = { p: p, u: {} }; pending.push(pr);
    return pr;
  }
  // asking for a result too early freezes the page, so this runs once the browser says it is done
  function finish(pr) {
    var p = pr.p;
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    var u = pr.u, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (var i = 0; i < n; i++) { var name = gl.getActiveUniform(p, i).name; u[name] = gl.getUniformLocation(p, name); }
  }
  function buffer(data, size) {
    var b = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    return { b: b, size: size, n: data.length / size };
  }
  function use(pr, buf) {
    gl.useProgram(pr.p); gl.bindBuffer(gl.ARRAY_BUFFER, buf.b);
    gl.vertexAttribPointer(0, buf.size, gl.FLOAT, false, 0, 0);
  }

  var kinds = sections.map(function (s) {
    var k = s.dataset.scene;
    return BACK[k] ? k : k === 'finale' ? 'dust' : 'space';
  });
  var back = {}, planetP, galaxyP, sandP, lineP, copyP;
  (function () {
    kinds.forEach(function (k) { back[k] = back[k] || program(QUAD, HEAD + BACK[k].join('\n')); });
    planetP = program(PLANET_V, PLANET_F); galaxyP = program(GALAXY_V, DOT_F);
    sandP = program(SAND_V, DOT_F); lineP = program(LINE_V, LINE_F); copyP = program(QUAD, COPY_F);
  })();

  /* ---------- geometry ---------- */
  var small = Math.min(innerWidth, innerHeight) < 600;
  var quad = buffer(new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), 2);
  var circle = (function () {
    var d = []; for (var i = 0; i <= 160; i++) { var t = i / 160 * Math.PI * 2; d.push(Math.cos(t), Math.sin(t)); }
    return buffer(new Float32Array(d), 2);
  })();
  var galaxy = (function () {
    var n = small ? 11000 : 30000, d = new Float32Array(n * 4);
    var g = function () { return (Math.random() + Math.random() + Math.random() - 1.5) / 1.5; };
    for (var i = 0; i < n; i++) {
      var core = Math.random() < .28;
      var r = core ? Math.abs(g()) * .3 : .12 + Math.pow(Math.random(), .75) * 1.25;
      var arm = Math.floor(Math.random() * 3) * Math.PI * 2 / 3;
      d[i * 4] = r;
      d[i * 4 + 1] = core ? Math.random() * 6.283 : arm + r * 3.4 + g() * (.3 + .35 * (1.4 - r));
      d[i * 4 + 2] = g() * (core ? .13 * (1 - r * 2) : .035);
      d[i * 4 + 3] = Math.random();
    }
    return buffer(d, 4);
  })();

  /* ---------- stops ---------- */
  var PLANETS = {
    apps:      { kind: 0, a: [.42, .14, .06], b: [.86, .52, .30], d: [1, .74, .5], size: 1 },
    hrms:      { kind: 1, a: [.45, .30, .15], b: [.88, .76, .55], d: [1, .9, .7], size: 1.25, ring: 1 },
    ivr:       { kind: 2, a: [.03, .10, .38], b: [.10, .42, .80], d: [.62, .86, 1], size: .95 },
    landvista: { kind: 2, a: [.02, .20, .24], b: [.16, .48, .24], d: [.7, 1, .85], size: 1 },
    crm:       { kind: 1, a: [.26, .12, .45], b: [.72, .48, .88], d: [1, .8, 1], size: 1.1 },
    whatsapp:  { kind: 0, a: [.02, .24, .14], b: [.22, .72, .42], d: [.6, 1, .76], size: .8 },
    yours:     { kind: 2, a: [.05, .07, .32], b: [.22, .34, .95], d: [.75, .84, 1], size: 1 },
    floorplan: { kind: 0, a: [.22, .23, .30], b: [.62, .65, .74], d: [.85, .9, 1], size: .8 }
  };
  var tags = [].slice.call(document.querySelectorAll('[data-planet]'));
  var solarAt = -9, finaleAt = -9, order = [];
  sections.forEach(function (s, i) {
    if (s.dataset.scene === 'solar') solarAt = i;
    if (s.dataset.scene === 'finale') finaleAt = i;
  });
  tags.forEach(function (tag, i) {
    var p = PLANETS[tag.dataset.planet]; if (!p) return;
    p.tag = tag; p.orbit = i; p.seed = i * 2.37 + 1; p.stop = -1; p.angle = i * 2.4 + .5;
    sections.forEach(function (s, j) {
      if (s.dataset.scene === 'planet:' + tag.dataset.planet) { p.stop = j; p.side = +s.dataset.side || 1; }
    });
    order.push(p);
  });

  sections.forEach(function (s, j) {
    if (s.dataset.scene !== 'planet:yours') return;
    var p = PLANETS.yours; p.orbit = order.length; p.seed = 4.2; p.angle = 0; p.stop = j; p.side = 1; order.push(p);
  });

  var W, H, dpr, fw, fh, quality = 1, tops = [], sand = null, layoutH = 0;
  var tex = gl.createTexture(), fbo = gl.createFramebuffer();
  gl.enableVertexAttribArray(0);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  function sizeBack() {
    // soft backgrounds are drawn at reduced size, then enlarged; points and planets stay sharp
    var k = Math.min(1, Math.sqrt(520000 * quality / (canvas.width * canvas.height)));
    fw = Math.max(2, Math.round(canvas.width * k)); fh = Math.max(2, Math.round(canvas.height * k));
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, fw, fh, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }
  function measure() {
    tops = sections.map(function (s) { return s.getBoundingClientRect().top + scrollY; });
    layoutH = root.scrollHeight;
  }
  function makeSand() {
    var el = document.querySelector('.sand'); if (!el) return;
    var lines = W < 700 ? el.textContent.toUpperCase().split(' ') : [el.textContent.toUpperCase()];
    var c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true });
    c.width = Math.round(W); c.height = Math.round(H * .6);
    var family = '400 100px Jost, "Century Gothic", sans-serif';
    x.font = family; if ('letterSpacing' in x) x.letterSpacing = '12px';
    var widest = Math.max.apply(null, lines.map(function (l) { return x.measureText(l).width; }));
    var size = Math.min(100 * W * .82 / widest, H * .3);
    x.font = family.replace('100px', size + 'px'); if ('letterSpacing' in x) x.letterSpacing = size * .12 + 'px';
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff';
    lines.forEach(function (l, i) { x.fillText(l, W / 2 + size * .06, c.height / 2 + (i - (lines.length - 1) / 2) * size * 1.15); });
    var px = x.getImageData(0, 0, c.width, c.height).data, hit = [];
    for (var i = 3, j = 0; i < px.length; i += 4, j++) if (px[i] > 120) hit.push(j);
    if (!hit.length) return;
    var n = Math.min(small ? 7000 : 15000, hit.length * 2), d = new Float32Array(n * 4);
    for (i = 0; i < n; i++) {
      j = hit[Math.floor(Math.random() * hit.length)];
      d[i * 4] = (j % c.width + Math.random() - c.width / 2) * dpr;
      d[i * 4 + 1] = (c.height / 2 - Math.floor(j / c.width) + Math.random() + H * .1) * dpr;
      d[i * 4 + 2] = Math.random(); d[i * 4 + 3] = Math.random();
    }
    if (sand) gl.deleteBuffer(sand.b);
    sand = buffer(d, 4);
  }
  function resize() {
    W = canvas.clientWidth; H = canvas.clientHeight; dpr = Math.min(devicePixelRatio || 1, small ? 2 : 1.75);
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    sizeBack(); measure(); makeSand(); dirty = true;
  }

  /* ---------- drawing ---------- */
  function target() {
    var mid = scrollY + innerHeight / 2, span = innerHeight * .9, p = 0;
    for (var i = 1; i < tops.length; i++) p += ease((mid - tops[i]) / span + .5);
    return p;
  }
  function drawBack(kind, k, t, pos) {
    var pr = back[kind]; use(pr, quad);
    gl.uniform2f(pr.u.uRes, fw, fh); gl.uniform1f(pr.u.uT, t); gl.uniform1f(pr.u.uK, k); gl.uniform1f(pr.u.uP, pos);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
  function drawBall(o, x, y, r, alpha, light, t) {
    if (alpha < .004 || r < .5) return;
    var u = planetP.u, e = o.kind === 3 ? 3.2 : o.ring ? 2.4 : 1.7;
    gl.uniform2f(u.uC, x * dpr, (H - y) * dpr); gl.uniform1f(u.uR, r * dpr); gl.uniform1f(u.uPx, r * dpr);
    gl.uniform1f(u.uE, e); gl.uniform1f(u.uKind, o.kind); gl.uniform1f(u.uSeed, o.seed || 0);
    gl.uniform1f(u.uAlpha, alpha); gl.uniform1f(u.uRing, o.ring || 0); gl.uniform1f(u.uT, t);
    gl.uniform3fv(u.uA, o.a); gl.uniform3fv(u.uB, o.b); gl.uniform3fv(u.uD, o.d); gl.uniform3fv(u.uL, light);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
  var SUN = { kind: 3, a: [1, 1, 1], b: [1, 1, 1], d: [1, 1, 1] };
  function norm(x, y, z) { var l = Math.hypot(x, y, z) || 1; return [x / l, y / l, z / l]; }

  function drawPlanets(pos, t) {
    var tall = W < 760, near = pos - solarAt;
    var inn = ease(near + 1), out = ease(near);             // arriving at, then leaving, the solar system
    var show = inn * (1 - out), zoom = mix(.35, 1, inn) * (1 + out * 2.2);
    var cx = W / 2, cy = H * (tall ? .6 : .6), unit = Math.min(W, H);
    var n = Math.max(tags.length, 1), maxA = tall ? W * .42 : Math.min(W * .43, H * .95), maxB = H * (tall ? .27 : .31);
    var spots = order.map(function (p) {
      var f = (p.orbit + 1.6) / (n + .6), th = p.angle + t * .05 / (.35 + f);
      return { p: p, x: cx + Math.cos(th) * maxA * f * zoom, y: cy + Math.sin(th) * maxB * f * zoom, s: Math.sin(th), f: f };
    });
    if (show > .004) {
      use(lineP, circle); gl.uniform2f(lineP.u.uRes, canvas.width, canvas.height); gl.uniform2f(lineP.u.uC, cx * dpr, (H - cy) * dpr);
      gl.uniform1f(lineP.u.uAl, .16 * show);
      spots.forEach(function (s) { if (!s.p.tag) return; gl.uniform2f(lineP.u.uAB, maxA * s.f * zoom * dpr, maxB * s.f * zoom * dpr); gl.drawArrays(gl.LINE_STRIP, 0, circle.n); });
    }
    use(planetP, quad); gl.uniform2f(planetP.u.uRes, canvas.width, canvas.height);
    spots.sort(function (a, b) { return a.s - b.s; });
    var sunDone = false, sun = function () { sunDone = true; drawBall(SUN, cx, cy, unit * .058 * zoom, show, [0, 0, 1], t); };
    spots.forEach(function (s) {
      if (!sunDone && s.s > 0) sun();
      var p = s.p, r = unit * .021 * p.size * (1 + .3 * s.s) * zoom, x = s.x, y = s.y, al = p.tag ? show : 0;
      var light = norm(cx - x, y - cy, unit * .12);
      if (p.stop > 0 && near > 0) {
        var d = pos - p.stop, arrive = ease(d + 1), leave = ease(d);
        var fx = tall ? W * .5 : W * (.5 + .2 * p.side), fy = tall ? H * .27 : H * .53;
        var fr = tall ? Math.min(W * .27, H * .17) : Math.min(H * .31, W * .2);
        if (p.ring) fr *= .74;
        if (p.stop > solarAt + 1) { x = W * (.5 - .3 * p.side); y = H * .3; r = unit * .012; }
        x = mix(x, fx, arrive) + leave * p.side * W * .75; y = mix(y, fy, arrive) + leave * H * .1;
        r = mix(r, fr, arrive) * (1 + leave * .8);
        al = Math.max(p.stop === solarAt + 1 ? show : 0, ease((d + 1) * 2.5)) * (1 - ease(leave * 1.3 - .3));
        var L = norm(-.75 * p.side, .42, .5); light = norm(mix(light[0], L[0], arrive), mix(light[1], L[1], arrive), mix(light[2], L[2], arrive));
      }
      drawBall(p, x, y, r, al, light, t);
      var tag = p.tag, vis = show > .55; if (!tag) return;
      tag.style.opacity = clamp((show - .55) * 3, 0, 1); tag.style.visibility = vis ? 'visible' : 'hidden';
      if (vis) {
        var half = tag.offsetWidth / 2 + 8;
        tag.style.transform = 'translate(-50%,0) translate(' + clamp(s.x, half, W - half).toFixed(1) + 'px,' + (s.y + r + 8).toFixed(1) + 'px)';
      }
    });
    if (!sunDone) sun();
  }

  function draw(pos, t) {
    var i = Math.min(Math.floor(pos), kinds.length - 1), f = pos - i, next = kinds[Math.min(i + 1, kinds.length - 1)];
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.viewport(0, 0, fw, fh);
    drawBack(kinds[i], 1, t, pos);
    if (next !== kinds[i] && f > .002) drawBack(next, f, t, pos);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, canvas.width, canvas.height);
    use(copyP, quad); gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniform2f(copyP.u.uRes, canvas.width, canvas.height);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

    var stars = 0, near = 0;
    sections.forEach(function (s, j) {
      if (s.dataset.scene !== 'galaxy') return;
      var d = pos - j, a = d < 0 ? 1 + d : d <= 1 ? 1 - .72 * d : .28 * (2 - d);
      if (a > stars) { stars = a; near = d; }
    });
    if (stars > .003) {
      gl.blendFunc(gl.ONE, gl.ONE); use(galaxyP, galaxy);
      gl.uniform2f(galaxyP.u.uRes, canvas.width, canvas.height); gl.uniform1f(galaxyP.u.uT, t);
      gl.uniform1f(galaxyP.u.uZ, clamp(near, 0, 1.4)); gl.uniform1f(galaxyP.u.uAl, stars); gl.uniform1f(galaxyP.u.uI, ease(fall)); gl.uniform1f(galaxyP.u.uS, dpr * 2);
      gl.drawArrays(gl.POINTS, 0, galaxy.n); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    }
    if (order.length) drawPlanets(pos, t);
    if (sand && Math.abs(pos - finaleAt) < 1) {
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); use(sandP, sand);
      gl.uniform2f(sandP.u.uRes, canvas.width, canvas.height); gl.uniform1f(sandP.u.uT, t); gl.uniform1f(sandP.u.uS, dpr);
      gl.uniform1f(sandP.u.uIn, clamp(pos - finaleAt + 1, 0, 1)); gl.uniform1f(sandP.u.uOut, clamp((pos - finaleAt) * 1.4, 0, 1));
      gl.drawArrays(gl.POINTS, 0, sand.n);
    }
  }

  /* opening shot: start far from the galaxy, fall towards it as the titles play */
  var fall = root.classList.contains('opening') ? 1 : 0, falling = false;

  /* ---------- loop ---------- */
  var ready = false, pos = 0, time = 20, last = 0, dirty = true, slow = 0, dead = false;
  function frame(now) {
    if (dead) return;
    requestAnimationFrame(frame);
    var raw = (now - last) / 1000, dt = Math.min(raw, .05), still = root.classList.contains('still'); last = now;
    var to = target(), before = pos;
    pos = still || Math.abs(to - pos) < .0004 ? to : mix(pos, to, 1 - Math.exp(-dt * 7));
    if (falling && fall > 0) fall = Math.max(0, fall - dt / (root.classList.contains('opening') ? 6 : 2));
    if (still) fall = 0; else time += dt;
    if (still && !dirty && before === pos) return;
    dirty = false; draw(pos, time);
    // slower computers get a smaller background instead of a jerky one
    if (raw < .25) slow = raw > .026 ? slow + 1 : Math.max(0, slow - 1);
    if (slow > 45 && quality > .2) { quality *= .6; slow = 0; sizeBack(); }
  }
  canvas.addEventListener('webglcontextlost', function () { dead = true; root.classList.remove('gl'); tags.forEach(function (t) { t.removeAttribute('style'); }); });
  addEventListener('resize', function () {
    if (!ready) return;
    // phones resize while the address bar hides: only re-measure unless the canvas itself changed
    if (canvas.clientWidth !== W || canvas.clientHeight !== H) resize(); else measure();
  });
  if ('ResizeObserver' in window) new ResizeObserver(function () { if (ready && root.scrollHeight !== layoutH) { measure(); dirty = true; } }).observe(document.body);
  function start() {
    if (dead) return;
    // one program per frame, so even finishing them never makes the page stutter
    try {
      if (pending.length) {
        if (!parallel || gl.getProgramParameter(pending[0].p, parallel.COMPLETION_STATUS_KHR)) finish(pending.shift());
        return requestAnimationFrame(start);
      }
    } catch (e) { console.error('Background shaders failed:', e.message); return; }
    resize(); pos = target(); ready = falling = true; last = performance.now();
    draw(pos, time); root.classList.add('gl'); requestAnimationFrame(frame);
  }
  if (document.fonts && document.fonts.load) document.fonts.load('400 100px Jost').then(function () { if (ready) { makeSand(); measure(); dirty = true; } }).catch(function () {});
  requestAnimationFrame(start);
})();
