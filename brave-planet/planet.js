// 新竹尚勇：一批照片，三種隊形（勇字、新竹地圖、參選回顧）。照片是同一批，切換時真的飛過去。
(function () {
  'use strict';
  var D = window.PLANET, G = window.HSINCHU_GEO, $ = function (s) { return document.querySelector(s); };
  var EV = D.events, PH = D.photos, P = PH.length;
  var calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fmt = function (e) { if (e.when) return e.when; var d = e.date; if (!d) return ''; var a = d.split('-'); return a[0] + ' 年 ' + (+a[1]) + ' 月 ' + (+a[2]) + ' 日'; };
  EV.forEach(function (e, i) { e.i = i; e.ph = []; });
  PH.forEach(function (p, i) { p.i = i; p.src = 'photos/' + p.f + '.jpg?v=2'; EV[p.e].ph.push(i); });

  function fallback() {
    var f = $('#fallback'); f.hidden = false; $('#loading').className = 'off';
    PH.forEach(function (p) { var g = document.createElement('figure'), im = new Image(), c = document.createElement('figcaption'); im.loading = 'lazy'; im.src = p.src; im.alt = p.c || EV[p.e].title; c.textContent = [fmt(EV[p.e]), EV[p.e].title, p.c].filter(Boolean).join('　'); g.append(im, c); f.append(g); });
  }
  var canvas = $('#scene'), R;
  try { if (!window.THREE) throw 0; R = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, powerPreference: 'high-performance' }); } catch (e) { fallback(); return; }

  var V3 = THREE.Vector3, clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  var ease = function (t) { t = clamp(t, 0, 1); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
  var seed = 7, rnd = function () { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  var mobile = Math.min(innerWidth, innerHeight) < 600, dpr = Math.min(devicePixelRatio || 1, mobile ? 1.75 : 2);
  R.setPixelRatio(dpr);
  var scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(40, 1, .1, 600);

  // ---------- 地理：與政策島同一份真實地形 ----------
  var S = 1.6, GY = -15.5, hb = atob(G.height), n = G.hn;
  function elev(x, y) {
    var u = clamp((x + G.H) / (2 * G.H) * n - .5, 0, n - 1.01), v = clamp((G.H - y) / (2 * G.H) * n - .5, 0, n - 1.01), a = u | 0, b = v | 0, fu = u - a, fv = v - b, o = b * n + a, h = function (k) { return hb.charCodeAt(k); };
    return (h(o) * (1 - fu) * (1 - fv) + h(o + 1) * fu * (1 - fv) + h(o + n) * (1 - fu) * fv + h(o + n + 1) * fu * fv) / G.hscale;
  }
  var gy = function (x, y) { return GY + .05 + Math.max(0, elev(x, y) - .6) * .0135; };  // 山的高度略為拉高，看得出起伏
  var W = function (x, y, lift) { return new V3(x * S, gy(x, y) + (lift || 0), -y * S); };
  function inside(x, y) { var c = false, O = G.outline; for (var i = 0, j = O.length - 1; i < O.length; j = i++) if (((O[i][1] > y) !== (O[j][1] > y)) && x < (O[j][0] - O[i][0]) * (y - O[i][1]) / (O[j][1] - O[i][1]) + O[i][0]) c = !c; return c; }

  // ---------- 貼圖 ----------
  var mgr = new THREE.LoadingManager(), TL = new THREE.TextureLoader(mgr), A = '../policy-island/assets/';
  var tex = function (u) { var t = TL.load(u); t.anisotropy = Math.min(8, R.capabilities.getMaxAnisotropy()); return t; };
  var tAtlas = new THREE.Texture(), atlasOk = false, wantGo = false; tAtlas.anisotropy = Math.min(8, R.capabilities.getMaxAnisotropy());
  function loadAtlas(n) { new THREE.ImageLoader().load((mobile || R.capabilities.maxTextureSize < 8192 ? 'atlas-s' : 'atlas') + '.webp?v=8' + (n ? '&r=' + n : ''), function (im) { tAtlas.image = im; tAtlas.needsUpdate = true; atlasOk = true; if (wantGo) start(); }, null, function () { if (n < 3) setTimeout(function () { loadAtlas(n + 1); }, 800); else { atlasOk = true; if (wantGo) start(); } }); }
  var tG = tex(A + 'ground.jpg?v=3'), tL = tex(A + 'glow.jpg?v=3'), tM = tex(A + 'mask.png?v=3'), tS = tex(A + 'shore.png?v=3');

  // ---------- 夜空 ----------
  var uDay = { value: 0 }, uT = { value: 0 };
  var SKY = 'vec3 skyc(float h){ vec3 a=vec3(.032,.058,.135), b=vec3(.075,.135,.29), c=vec3(.02,.038,.1); return h<0. ? mix(b,a,clamp(-h*3.,0.,1.)) : mix(b,c,clamp(pow(h*1.5,.6),0.,1.)); }';
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(400, 32, 20), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false,
    vertexShader: 'varying vec3 v; void main(){ v=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'varying vec3 v;' + SKY + 'void main(){ gl_FragColor=vec4(skyc(normalize(v).y),1.); }'
  })));
  (function () {
    var p = [], s = []; for (var i = 0; i < 1100; i++) { var a = rnd() * 6.283, h = .03 + rnd() * .97, r = Math.sqrt(1 - h * h); p.push(380 * r * Math.cos(a), 380 * h, 380 * r * Math.sin(a)); s.push(rnd()); }
    var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('s', new THREE.Float32BufferAttribute(s, 1));
    scene.add(new THREE.Points(g, stars = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: { value: 0 }, d: { value: dpr } }, vertexShader: 'attribute float s; varying float a; uniform float t,d; void main(){ a=(.25+.75*s*s)*(.75+.25*sin(t*1.3+s*90.)); gl_PointSize=(1.+2.*s*s*s)*d; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying float a; void main(){ if(length(gl_PointCoord-.5)>.5) discard; gl_FragColor=vec4(.85,.91,1.,a); }' })));
  })(); var stars;

  // ---------- 腳下的新竹 ----------
  (function () {
    var vs = new Float32Array(n * n * 3), uv = new Float32Array(n * n * 2), idx = [], ins = new Uint8Array(n * n), i, j, o;
    for (j = 0; j < n; j++) for (i = 0; i < n; i++) {
      o = j * n + i; var x = -G.H + (i + .5) * 2 * G.H / n, y = G.H - (j + .5) * 2 * G.H / n, w = W(x, y);
      vs.set([w.x, w.y, w.z], o * 3); uv.set([(x + G.H) / (2 * G.H), (y + G.H) / (2 * G.H)], o * 2); ins[o] = inside(x, y) ? 1 : 0;
    }
    var near = function (o) { return ins[o] || ins[o - 1] || ins[o + 1] || ins[o - n] || ins[o + n] || ins[o + n + 1] || ins[o - n - 1]; };
    for (j = 0; j < n - 1; j++) for (i = 0; i < n - 1; i++) { o = j * n + i; if (near(o) || near(o + 1) || near(o + n) || near(o + n + 1)) idx.push(o, o + n, o + 1, o + 1, o + n, o + n + 1); }
    var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(vs, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    scene.add(new THREE.Mesh(g, new THREE.ShaderMaterial({
      uniforms: { g: { value: tG }, l: { value: tL }, m: { value: tM }, day: uDay },
      vertexShader: 'varying vec2 u; varying vec3 N; void main(){ u=uv; N=normal; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: 'uniform sampler2D g,l,m; uniform float day; varying vec2 u; varying vec3 N; void main(){ if(texture2D(m,u).r<.5) discard; vec3 c=texture2D(g,u).rgb; float y=dot(c,vec3(.3,.59,.11)); float s=clamp(dot(normalize(N),normalize(vec3(-.5,.8,.35))),0.,1.); vec3 b=mix(vec3(.03,.06,.15),vec3(.15,.25,.46),y*y)*(.45+.75*s); b=mix(b,mix(vec3(y),c,.1)*vec3(.135,.205,.40)*(.28+1.05*s),day); vec3 w=texture2D(l,u).rgb; float e=dot(w,vec3(.34)); w=mix(w,vec3(1.,.74,.36)*e*1.2,.72); gl_FragColor=vec4(b+w*(.92-.42*day),1.); }'
    })));
    // 切面
    var wp = [], wi = [], O = G.outline, k = 0;
    for (var a = 0; a < O.length; a++) { var p = W(O[a][0], O[a][1]), q = W(O[(a + 1) % O.length][0], O[(a + 1) % O.length][1]); wp.push(p.x, p.y, p.z, q.x, q.y, q.z, p.x, GY - .5, p.z, q.x, GY - .5, q.z); wi.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); k += 4; }
    var wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(wp, 3)); wg.setIndex(wi);
    scene.add(new THREE.Mesh(wg, new THREE.MeshBasicMaterial({ color: 0x1a2c55, side: THREE.DoubleSide })));
    // 海
    var sea = new THREE.Mesh(new THREE.PlaneGeometry(800, 800), new THREE.ShaderMaterial({
      uniforms: { sh: { value: tS }, t: uT, h: { value: G.H * S } },
      vertexShader: 'varying vec3 w; void main(){ w=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }',
      fragmentShader: 'uniform sampler2D sh; uniform float t,h; varying vec3 w;' + SKY + 'void main(){ vec2 u=vec2(w.x/(2.*h)+.5,.5-w.z/(2.*h)); float i=step(0.,u.x)*step(u.x,1.)*step(0.,u.y)*step(u.y,1.); float s=mix(1.,texture2D(sh,u).r,i); vec2 q=w.xz+vec2(sin(w.z*.31+t*.2),sin(w.x*.27-t*.17))*2.3; float r=sin(q.x*.9+q.y*2.3+t*.7)+sin(q.x*1.7-q.y*1.1-t*.5)*.7+sin(q.y*3.7+t*.9)*.5; vec3 c=vec3(.035,.075,.17)+vec3(.003,.006,.012)*r*exp(-length(w.xz)*.03); float band=smoothstep(.75,1.,sin(s*40.-t*1.2)); c+=vec3(.16,.36,.55)*(1.-smoothstep(0.,.05,s)+band*.35*(1.-smoothstep(.02,.35,s)))*i; vec3 d=w-cameraPosition; c=mix(c,skyc(-.0001),smoothstep(25.,170.,length(w.xz))); gl_FragColor=vec4(c,1.); }'
    })); sea.rotation.x = -Math.PI / 2; sea.position.y = GY - .06; scene.add(sea);
  })();

  // ---------- 照片實例 ----------
  var Y = D.yong, N = Math.max(P, Y.p.length), src = new Int16Array(N), i;
  for (i = 0; i < N; i++) src[i] = i < P ? i : -1;
  var bag = []; for (i = P; i < N; i++) { if (!bag.length) { for (var q0 = 0; q0 < P; q0++) bag.push(q0); bag.sort(function () { return rnd() - .5; }); } src[i] = bag.pop(); }
  var geo = new THREE.PlaneGeometry(1, 1), aUV = new Float32Array(N * 4), aA = new Float32Array(N), aLook = new Float32Array(N * 4);
  for (i = 0; i < N; i++) { aUV.set(PH[src[i]].uv, i * 4); aA[i] = PH[src[i]].a; }
  geo.setAttribute('aUV', new THREE.InstancedBufferAttribute(aUV, 4)); geo.setAttribute('aA', new THREE.InstancedBufferAttribute(aA, 1));
  var lookAttr = new THREE.InstancedBufferAttribute(aLook, 4); lookAttr.setUsage(THREE.DynamicDrawUsage); geo.setAttribute('aLook', lookAttr);
  // aLook = (融入星球表面, 金色光點, 亮度, 白邊)
  var mat = new THREE.ShaderMaterial({
    side: THREE.DoubleSide, uniforms: { map: { value: tAtlas } },
    vertexShader: 'attribute vec4 aUV,aLook; attribute float aA; varying vec2 u,q; varying vec4 k; varying float A; void main(){ k=aLook; q=uv; float w=length(instanceMatrix[0].xyz),h=length(instanceMatrix[1].xyz); A=w/max(h,1e-5); vec2 c=uv-.5; if(aA>A) c.x*=A/aA; else c.y*=aA/A; u=aUV.xy+(c+.5)*aUV.zw; gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.); }',
    fragmentShader: 'uniform sampler2D map; varying vec2 u,q; varying vec4 k; varying float A; void main(){ vec2 e=(.5-abs(q-.5))*vec2(A,1.); vec2 r=max(vec2(.035)-e,0.); if(length(r)>.035) discard; vec3 c=texture2D(map,u).rgb; float y=dot(c,vec3(.3,.59,.11)); vec3 duo=mix(vec3(.045,.085,.22),vec3(.38,.53,.86),y); c=mix(c,duo,k.x)*k.z; float b=min(e.x,e.y); c=mix(c,vec3(.97,.96,.93)*min(k.z,1.),step(b,k.w)); c=mix(c,vec3(1.,.80,.42),k.y); gl_FragColor=vec4(gl_FrontFacing?c:c*.35,1.); }'
  });
  var mesh = new THREE.InstancedMesh(geo, mat, N); mesh.frustumCulled = false; mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(mesh);

  // ---------- 各隊形的位置 ----------
  var m4 = new THREE.Matrix4(), seedP = [], yo = [], yOrder = [];
  for (i = 0; i < N; i++) {
    var e = EV[PH[src[i]].e], sx, sy; if (e.ll && i < P) { sx = (e.ll[0] - G.lon0) * G.kx + (rnd() - .5) * .5; sy = (e.ll[1] - G.lat0) * G.ky + (rnd() - .5) * .5; } else do { sx = (rnd() * 2 - 1) * 9; sy = (rnd() * 2 - 1) * 9; } while (!inside(sx, sy));
    seedP.push(W(sx, sy, .15)); yOrder.push(i % Y.p.length);
  }
  yOrder.sort(function () { return rnd() - .5; });
  var YH = 17, YC = new V3(0, 1.6, 0), yw = Y.cell * YH;
  for (i = 0; i < N; i++) { var c = Y.p[yOrder[i]]; yo.push({ p: new V3(YC.x + c[0] * YH, YC.y + c[1] * YH - 5, (i >= Y.p.length ? -.4 : 0) + rnd() * .25), q: new THREE.Quaternion().setFromEuler(new THREE.Euler((rnd() - .5) * .16, (rnd() - .5) * .16, (rnd() - .5) * .07)), x: c[0], y: c[1] }); }

  // 勇：可以拖著翻轉，放手後慢慢停下，過幾秒轉回正面
  var spin = new THREE.Quaternion(), spX = 0, spY = 0, yBack = false, yC = new V3(0, YC.y - 5, 0), sQ = new THREE.Quaternion(), I = new THREE.Quaternion(), half = new THREE.Quaternion().setFromAxisAngle(new V3(0, 1, 0), Math.PI);
  function turn(ax, ay) { spin.premultiply(sQ.setFromAxisAngle(vy, ay)).premultiply(sQ.setFromAxisAngle(vx, ax)).normalize(); }
  function spinStep(dt) {
    if (mode !== 'yong') return;
    if (!Object.keys(ptr).length) { if (Math.abs(spX) + Math.abs(spY) > .02) { turn(spX * dt, spY * dt); var k = Math.exp(-dt * 1.5); spX *= k; spY *= k; } else spX = spY = 0; if (t0 - lastTouch > 4.5 && !box) spin.slerp(I, 1 - Math.exp(-dt * 1.8)); }
    yBack = tmp.set(0, 0, 1).applyQuaternion(spin).dot(tv.subVectors(cam.position, yC)) < 0;
  }

  // 勇：金線一直從新竹地圖上升起，往上衝進「勇」字
  var FN = innerWidth < 760 ? 70 : 120, fly = [], flow = 0;
  var trail = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 u; void main(){ float x=1.-abs(u.x-.5)*2.; gl_FragColor=vec4(vec3(1.,.76,.36)*(x*x*u.y*u.y*1.25+.6*x*smoothstep(.93,1.,u.y)),1.); }' }), FN); trail.frustumCulled = false; trail.visible = false; scene.add(trail);
  function launch(f) { f.a = seedP[Math.random() * N | 0]; f.b = yo[Math.random() * N | 0].p; if (T >= 1) for (var z = 0; z < 5; z++) { var zz = yo[Math.random() * N | 0].p; if (zz.y < f.b.y) f.b = zz; } f.c = f.c || new V3(); f.t = 0; f.d = 1.5 + Math.random() * 1.3; f.w = Math.random() * 6.28; f.r = .3 + Math.random() * 1.2; f.k = .07 + Math.random() * .09; }
  for (i = 0; i < FN; i++) { fly.push({}); launch(fly[i]); fly[i].t = -Math.random() * 1.6; }
  function along(f, u, v) { var h = Math.pow(u, 1.35), g = h * h * (1.6 - .6 * h), bow = Math.sin(h * Math.PI) * f.r * .45; return v.set(f.a.x + (f.c.x - f.a.x) * g + Math.cos(f.w) * bow, f.a.y + (f.c.y - f.a.y) * h, f.a.z + (f.c.z - f.a.z) * g + bow * .6); }  // 先筆直往上，再彎進字裡
  function flyStep(dt) {
    flow += ((mode === 'yong' && T > .45 ? 1 : 0) - flow) * Math.min(1, dt * 2.2); trail.visible = !calm && flow > .02; if (!trail.visible) return;
    fly.forEach(function (f, n) {  // 頭走完後尾巴收進字裡，再從別處升起
      f.t += dt / f.d; if (f.t >= 1.24) { launch(f); f.t = -Math.random() * (T >= 1 ? 4.5 : .5); }
      f.c.copy(f.b).sub(yC).applyQuaternion(spin).add(yC); along(f, clamp(f.t, 0, 1), tmp); along(f, clamp(f.t - .24, 0, 1), tv);
      vy2.subVectors(tmp, tv); var len = Math.max(.0001, vy2.length()), wd = Math.max(.0001, f.k * flow); tv.lerp(tmp, .5); vy2.divideScalar(len); vx2.crossVectors(vy2, vz); if (vx2.lengthSq() < 1e-6) vx2.copy(vx); vx2.normalize();
      mm.makeBasis(vx2.multiplyScalar(wd), vy2.multiplyScalar(len), vz); mm.setPosition(tv); trail.setMatrixAt(n, mm);
    });
    trail.instanceMatrix.needsUpdate = true;
  }

  // 地圖：同一區域的照片聚成一面小牆，依螢幕大小排到島的四周，不互相重疊、盡量不蓋住地點
  var CL = [], byPlace = {}, pm = [], tile = 1.3, isl = [];
  EV.forEach(function (e) {
    var c = byPlace[e.ar]; if (!c) { c = byPlace[e.ar] = { ev: [], ph: [], pl: [], p: new V3(), t: 1 }; CL.push(c); }
    var q = c.pl.filter(function (x) { return x.n === e.pl; })[0]; if (!q) c.pl.push(q = { n: e.pl, ph: [], g: W((e.ll[0] - G.lon0) * G.kx, (e.ll[1] - G.lat0) * G.ky) });
    q.ph = q.ph.concat(e.ph); c.ev.push(e); c.ph = c.ph.concat(e.ph); e.cl = c;
  });
  CL.forEach(function (c) {
    c.pl.sort(function (a, b) { return (a.n === '其他相遇') - (b.n === '其他相遇') || b.ph.length - a.ph.length; });
    c.ph.forEach(function (ph) { pm[ph] = { c: c, x: 0, y: 0 }; });
    var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(c.pl.length * 6 + 6), 3)); c.stem = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0xffe2a0, transparent: true, opacity: 0 })); c.stem.frustumCulled = false; scene.add(c.stem);
  });
  (function () { for (var x = -G.H; x < G.H; x += .55) for (var y = -G.H; y < G.H; y += .55) if (inside(x, y)) isl.push(W(x, y)); })();
  var mapView = function () { var tallV = asp < 1; return { t: new V3(tallV ? .4 : -2.2, GY + 1, tallV ? 1.5 : -.6), dist: need(tallV ? 19 : 28, tallV ? 21 : 16.4), pitch: .9 }; };
  // 一排一排緊靠著排，直式照片旁邊不留空洞；回傳每張的中心
  function rowsOf(L, cols, t, put) { for (var a = 0, r = 0; a < L.length; a += cols, r++) { var row = L.slice(a, a + cols), ws = row.map(function (ph) { return Math.min(1, PH[ph].a / 1.333) * t; }), x = -(ws.reduce(function (p, q) { return p + q; }, 0) + (row.length - 1) * .09 * t) / 2; row.forEach(function (ph, k) { put(pm[ph], x + ws[k] / 2, r); x += ws[k] + .09 * t; }); } }
  var coarse = matchMedia('(pointer: coarse)').matches, laidF = null, laidW = 0, laidH = 0;
  var laid = '', AC = CL, filt = '', ok = function (ph) { return !filt || EV[PH[ph].e].kind === filt; };
  function sift() { CL.forEach(function (c) { c.v = c.ph.filter(ok); c.pl.forEach(function (q) { q.v = q.ph.filter(ok); }); }); AC = CL.filter(function (c) { return c.v.length; }); AC.forEach(function (c) { c.hub = c.hub || new V3(); c.hub.set(0, 0, 0); c.pl.forEach(function (q) { c.hub.addScaledVector(q.g, q.v.length / c.v.length); }); }); }
  sift();
  function layout() {
    var w = innerWidth, h = innerHeight, key = w + 'x' + h + filt; if (key === laid) return; if (coarse && laidF === filt && laidW === w && Math.abs(laidH - h) < h * .16) return; laid = key; laidF = filt; laidW = w; laidH = h;  // 手機網址列收合不重排
    var V = mapView(), sp = Math.sin(V.pitch), cp = Math.cos(V.pitch), f = h / 2 / Math.tan(cam.fov * Math.PI / 360), rs = 11, rd = function () { rs = (rs * 16807) % 2147483647; return rs / 2147483647; };
    var P2 = function (v) { var x = v.x - V.t.x, y = v.y - V.t.y, z = v.z - V.t.z, d = V.dist - (y * sp + z * cp); return [w / 2 + x * f / d, h / 2 - (y * cp - z * sp) * f / d]; };
    var land = isl.map(P2), dot = []; AC.forEach(function (c) { c.a = P2(c.hub); c.pl.forEach(function (q) { if (q.v.length) dot.push(P2(q.g)); }); });
    var small = w < 761, m = small ? 8 : 22, lab = small ? 21 : 29, gap = small ? 7 : 16, bad = ['#brand', '#filters', '#modes', '#hint'].concat(filt ? '#facing' : []).map(function (q) { var r = $(q).getBoundingClientRect(); return [r.left - 10, r.top - 30, r.right + 10, r.bottom + (r.top > h / 2 ? 40 : 8)]; }).filter(function (r) { return r[2] - r[0] > 21; });
    var CX = 0, CY = 0; AC.forEach(function (c) { CX += c.a[0] / AC.length; CY += c.a[1] / AC.length; });
    var lv = new V3(), ld = V.dist - 2; lampS = clamp(Math.min(w, h) * .15, 72, 150) / f * ld;
    (function () {  // 燈箱的位置：讓簽名剛好落在畫面正中間
      var y = (.27 * lampS * f / ld) / f, top = GY + .5 + lampS * .95, dy = y * cp - sp, dz = -y * sp - cp, d = (V.t.y + V.dist * sp - top) / -dy; lampAt.set(V.t.x, GY + .5, V.t.z + V.dist * cp + dz * d);
    })(); lv.copy(lampAt); lv.y += lampS * .95; var lq = P2(lv), lr = lampS * f / ld * .82; bad.push([lq[0] - lr - gap, lq[1] - lr - 26, lq[0] + lr + gap, lq[1] + lr]);
    var A = AC.length, best = null, gc = 8, gw = Math.ceil(w / gc) + 2, gh = Math.ceil(h / gc) + 2, tb = function (L, k) { var t = new Float32Array(gw * gh); L.forEach(function (q) { var x = (q[0] / gc | 0) + 1, y = (q[1] / gc | 0) + 1; if (q[0] >= 0 && q[1] >= 0 && x < gw && y < gh) t[y * gw + x] += k; }); for (var y = 1; y < gh; y++) for (var x = 1; x < gw; x++) t[y * gw + x] += t[y * gw + x - 1] + t[(y - 1) * gw + x] - t[(y - 1) * gw + x - 1]; return t; }, tLand = tb(land, 110 / land.length), tDot = tb(dot, 1.6), B = AC.map(function () { return {}; });
    function box(b, c, u) { b.r = Math.ceil(c.v.length / b.c); b.w = b.c * 1.09 * u + gap; b.h = b.r * .84 * u + lab + gap; }
    function hit(b, r) { var x = Math.min(b.x + b.w / 2, r[2]) - Math.max(b.x - b.w / 2, r[0]), y = Math.min(b.y + b.h / 2, r[3]) - Math.max(b.y - b.h / 2, r[1]); return x > 0 && y > 0 ? 6 + Math.min(x, y) * .5 : 0; }
    var sumIn = function (t, x0, y0, x1, y1) { var a = clamp(Math.round(x0 / gc), 0, gw - 1), b = clamp(Math.round(y0 / gc), 0, gh - 1), c = clamp(Math.round(x1 / gc), 0, gw - 1), d = clamp(Math.round(y1 / gc), 0, gh - 1); return t[d * gw + c] - t[b * gw + c] - t[d * gw + a] + t[b * gw + a]; };
    var side = function (p, q, r) { return (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]) > 0; };
    function hard(i) { var b = B[i], v = Math.max(0, m - gap / 2 - b.x + b.w / 2) + Math.max(0, b.x + b.w / 2 - w + m - gap / 2) + Math.max(0, m - b.y + b.h / 2) + Math.max(0, b.y + b.h / 2 - h + m); bad.forEach(function (r) { v += hit(b, r); }); for (var j = 0; j < A; j++) if (j !== i) { var o = B[j]; v += hit(b, [o.x - o.w / 2, o.y - o.h / 2, o.x + o.w / 2, o.y + o.h / 2]); } return v; }
    var c0L = AC.map(function (c) { return Math.abs(c.a[0] - lq[0]) < lr + 6 && Math.abs(c.a[1] - lq[1]) < lr + 6; });  // 地點本來就在燈箱後面的不算
    function soft(i, u) {
      var b = B[i], a = AC[i].a, x0 = b.x - b.w / 2, x1 = b.x + b.w / 2, y0 = b.y - b.h / 2, y1 = b.y + b.h / 2, v = Math.hypot(b.x - a[0], b.y - a[1]) / u * .4, k, q, ex = a[0] - CX, ey = a[1] - CY, el = Math.hypot(ex, ey), bl = Math.hypot(b.x - CX, b.y - CY); if (small) v *= .5;
      if (el > 4 && bl > 4) v += (1 - (ex * (b.x - CX) + ey * (b.y - CY)) / el / bl) * 9 * Math.min(1, el / (w * .05));  // 照著在新竹的方位擺
      v += sumIn(tLand, x0, y0, x1, y1) + sumIn(tDot, x0 - 6, y0 - 6, x1 + 6, y1 + 6);
      for (k = 0; k < A; k++) if (k !== i) { q = B[k]; var c = AC[k].a, e = [b.x, b.y], g = [q.x, q.y]; if (side(a, e, c) !== side(a, e, g) && side(c, g, a) !== side(c, g, e)) v += 5; for (var t = .25; t < .95; t += .23) { var lx = b.x + (a[0] - b.x) * t, ly = b.y + (a[1] - b.y) * t; if (Math.abs(lx - q.x) < q.w / 2 && Math.abs(ly - q.y) < q.h / 2) { v += 8; break; } } }
      if (!c0L[i]) for (k = .15; k < .95; k += .1) if (Math.abs(b.x + (a[0] - b.x) * k - lq[0]) < lr + 6 && Math.abs(b.y + (a[1] - b.y) * k - lq[1]) < lr + 6) { v += 9; break; }  // 線不從燈箱後面穿過
      return v + Math.abs(b.w - b.h) / u * .12 + (b.r * b.c - AC[i].v.length) * .22;
    }
    function solve(u) {
      B.forEach(function (b, i) { var c = AC[i]; b.c = Math.ceil(Math.sqrt(c.v.length * 1.2)); box(b, c, u); b.x = clamp(w / 2 + (c.a[0] - CX) * 3, m + b.w / 2, w - m - b.w / 2); b.y = clamp(h / 2 + (c.a[1] - CY) * 3, 70 + b.h / 2, h - m - b.h / 2); });
      var IT = 1000 * A, i, b;
      for (var it = 0; it < IT; it++) {
        var tp = 1 - it / IT, old, rr = rd(), j, o = null, oj, c0, c1, hw = 1 + 8 * (1 - tp); i = rd() * A | 0; b = B[i]; old = [b.x, b.y, b.c];
        if (rr < .14) { j = rd() * A | 0; if (j === i) continue; o = B[j]; oj = [o.x, o.y]; }
        c0 = hard(i) * hw + soft(i, u) + (o ? hard(j) * hw + soft(j, u) : 0);
        if (o) { b.x = oj[0]; b.y = oj[1]; o.x = old[0]; o.y = old[1]; }
        else if (rr < .25) { b.c = clamp(b.c + (rd() < .5 ? 1 : -1), Math.max(1, Math.ceil(Math.sqrt(AC[i].v.length * .6))), Math.ceil(Math.sqrt(AC[i].v.length * 2.4))); box(b, AC[i], u); }
        else { var am = (w + h) * (.004 + .16 * tp * tp); b.x += (rd() - .5) * am; b.y += (rd() - .5) * am; }
        c1 = hard(i) * hw + soft(i, u) + (o ? hard(j) * hw + soft(j, u) : 0);
        if (c1 > c0 && rd() > Math.exp((c0 - c1) / (.02 + 4 * tp * tp))) { b.x = old[0]; b.y = old[1]; if (o) { o.x = oj[0]; o.y = oj[1]; } if (b.c !== old[2]) { b.c = old[2]; box(b, AC[i], u); } }
      }
      var H = 0, V = 0; for (i = 0; i < A; i++) { H += hard(i); V += soft(i, u); } return [H, V];
    }
    var tk = performance.now(), u = Math.min(small ? 74 : 140, Math.sqrt(w * h * (small ? .56 : .46) / (AC.reduce(function (a, c) { return a + c.v.length; }, 0) * 1.25))), good = 0;
    var u0 = 0; for (var tr = 0; tr < 16 && good < 7; tr++) {  // 先找放得下的最大尺寸，再比較幾種大小和排法，挑最順的
      var rz = solve(u); if (rz[0] < 1) { u0 = u0 || u; var sco = rz[1] + 260 * (1 - u / u0); if (!best || sco < best.v) best = { v: sco, u: u, b: B.map(function (b) { return { x: b.x, y: b.y, c: b.c }; }) }; } if (u0) { good++; if (good % 2 === 0) u *= .93; } else u *= .94;
    }
    if (best) { u = best.u; best.b.forEach(function (o, i) { var b = B[i]; b.x = o.x; b.y = o.y; b.c = o.c; box(b, AC[i], u); }); }
    B.forEach(function (b, i) {  // 靠近的邊對齊，看起來整齊
      ['x', 'y'].forEach(function (ax) { var z = ax === 'x' ? 'w' : 'h', dd = 1e9, was = b[ax]; B.forEach(function (o, k) { if (k !== i) [-1, 0, 1].forEach(function (e) { var d = (o[ax] + e * o[z] / 2) - (b[ax] + e * b[z] / 2); if (Math.abs(d) < Math.abs(dd) && Math.abs(d) < u * .8) { b[ax] = was + d; if (hard(i) < .01) dd = d; b[ax] = was; } }); }); if (dd < 1e9) b[ax] = was + dd; });
    });
    laidMs = performance.now() - tk;
    AC.forEach(function (c, i) {  // 螢幕位置換回立體位置；遠近不同也維持一樣大
      var b = B[i], x = (b.x - w / 2) / f, y = (h / 2 - (b.y - lab / 2)) / f, dy = y * cp - sp, dz = -y * sp - cp, half = b.r * .84 * u / 2, top = GY + 1.2, d = 0;
      for (var k = 0; k < 3; k++) { d = (V.t.y + V.dist * sp - top) / -dy; top = GY + .9 + half / f * d; }
      c.cols = b.c; c.rows = b.r; c.t = u / f * d; c.p.set(V.t.x + x * d, V.t.y + V.dist * sp + dy * d, V.t.z + V.dist * cp + dz * d);
      var hx = b.c * 1.09 * c.t / 2, hy = b.r * .84 * c.t / 2, ax = (c.a[0] - b.x) / (b.w / 2), ay = (c.a[1] - b.y) / (b.h / 2);  // 線接在離地點最近的那一邊
      if (Math.abs(ax) > Math.abs(ay)) { c.sx = Math.sign(ax) * hx; c.sy = clamp(-ay / Math.abs(ax) * .6, -.8, .8) * hy; } else { c.sy = -Math.sign(ay) * hy; c.sx = clamp(ax / Math.abs(ay) * .6, -.8, .8) * hx; }
      rowsOf(c.v, c.cols, c.t, function (q, x, r) { q.x = x; q.y = ((c.rows - 1) / 2 - r) * c.t * .84; });
    });
    laidU = u;
  }
  var laidU, laidMs;
  var dotG = new THREE.CircleGeometry(.2, 24); (function () { var c = [], n = dotG.attributes.position.count, inn = new THREE.RingGeometry(.0, .13, 24, 1); dotG = new THREE.BufferGeometry(); var a = new THREE.CircleGeometry(.2, 24), b = new THREE.CircleGeometry(.14, 24), p = [], ix = []; [[a, [.05, .08, .13], 0], [b, [1, .78, .36], .004]].forEach(function (q, k) { var ps = q[0].attributes.position; for (var i = 0; i < n; i++) { p.push(ps.getX(i), ps.getY(i), q[2]); c.push(q[1][0], q[1][1], q[1][2]); } q[0].index.array.forEach(function (v) { ix.push(v + k * n); }); }); dotG.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); dotG.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); dotG.setIndex(ix); })();  // 金點深藍邊
  var dots = []; CL.forEach(function (c) { c.pl.forEach(function (q) { var m = new THREE.Mesh(dotG, new THREE.MeshBasicMaterial({ color: 0xffffff, vertexColors: true, transparent: true, opacity: 0 })); m.rotation.x = -Math.PI / 2; m.position.copy(q.g); m.position.y += .08; m.userData.c = c; m.userData.q = q; scene.add(m); dots.push(m); }); });

  // 辦公室的「新竹尚勇」燈箱：浮在島上輕輕擺動，字下面一筆一筆寫上簽名；點它看那張照片
  var uSign = { value: 0 }, uSignA = { value: 1 }, signT = 0;
  var lamp = new THREE.Group(), lampBox, lampAt = new V3(), lampS = 3, lampK = 0, lampPh = PH.filter(function (p) { return /燈箱/.test(p.c); })[0];
  (function () {
    var t = tex('lamp.webp?v=1'), sg = new THREE.Texture(), m = function (u, k) { return new THREE.ShaderMaterial({ uniforms: { t: { value: t }, u: { value: u }, k: { value: k }, sg: { value: sg }, w: uSign, sa: uSignA }, vertexShader: 'varying vec2 v; varying float f; void main(){ v=uv; vec3 n=normalize(normalMatrix*normal); f=clamp(n.z,0.,1.); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'uniform sampler2D t,sg; uniform float u,k,w,sa; varying vec2 v; varying float f; void main(){ vec3 c=k>.5?vec3(1.,.98,.93):k<-.5?vec3(.16,.16,.2):texture2D(t,vec2(u+v.x*.5,max(.01,v.y-(u>.25?.15:0.)))).rgb; if(k==0.&&u>.25){ vec2 q=vec2((v.x-.13)/.74,(v.y-.055)/.37); if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.){ vec2 g=texture2D(sg,q).rg; float o=smoothstep(0.,.012,w-g.y)*g.x*sa; c=mix(c,mix(vec3(.93,.55,.12),vec3(.075,.115,.32),smoothstep(.0,.16,w-g.y)),o); } } float r=length(v-.5); c*=(.80+.2*f)*(1.06-.22*r*r); gl_FragColor=vec4(c,1.); }' }); };
    fetch('sign.dat?v=1').then(function (r) { return r.arrayBuffer(); }).then(function (a) { var b = new Uint8Array(a), im = new Image(), u; for (var i = 0; i < b.length; i++) b[i] ^= (i * 73 + 41) & 255; u = URL.createObjectURL(new Blob([b], { type: 'image/webp' })); im.onload = function () { sg.image = im; sg.minFilter = THREE.LinearFilter; sg.generateMipmaps = false; sg.needsUpdate = true; URL.revokeObjectURL(u); }; im.src = u; }).catch(function () {});
    lampBox = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), [m(0, 0), m(0, 0), m(0, 1), m(0, -1), m(.5, 0), m(.5, 0)]); lamp.add(lampBox);
    var glow = function (a) { return new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, uniforms: { a: { value: a } }, vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 v; uniform float a; void main(){ float r=length(v-.5)*2.; gl_FragColor=vec4(vec3(1.,.86,.58)*a*pow(max(0.,1.-r),2.2),1.); }' })); };
    lamp.halo = glow(.62); lamp.halo.scale.setScalar(3); lamp.halo.renderOrder = 2; lamp.add(lamp.halo); lamp.pool = glow(.4); lamp.pool.renderOrder = 1; lampBox.renderOrder = 3; lampBox.material.forEach(function (q) { q.transparent = true; }); lamp.pool.rotation.x = -Math.PI / 2; scene.add(lamp.pool); scene.add(lamp); lamp.visible = lamp.pool.visible = false;
  })();
  function lampStep(dt) {
    lampK += ((mode === 'map' && !foc ? 1 : 0) - lampK) * Math.min(1, dt * 3); lamp.visible = lamp.pool.visible = lampK > .02; if (!lamp.visible) { signT = 0; return; }
    signT += lampK > .8 ? dt : 0; var sc = signT % 17; uSign.value = calm ? 2 : clamp((sc - .7) / 3.6, 0, 1) * 1.02 + (sc > 4.3 ? Math.min(1, (sc - 4.3) * .4) : 0); uSignA.value = calm ? 1 : clamp((16.6 - sc) / .8, 0, 1);  // 一筆一筆寫上，停一會兒再重寫
    var s = lampS * lampK; lamp.scale.setScalar(s); lamp.position.copy(lampAt); lamp.position.y += lampS * .95 + (calm ? 0 : Math.sin(t0 * 1.1) * lampS * .05);
    lampBox.rotation.set(0, 0, 0); lampBox.quaternion.setFromAxisAngle(vx, -Math.max(0, view.pitch - .34)); tqL.setFromAxisAngle(yUp, view.yaw + (calm ? .22 : Math.sin(t0 * .45) * .34)); lampBox.quaternion.multiply(tqL);  // 微微仰起，字正對著看的人
    lamp.halo.quaternion.copy(cam.quaternion); lamp.halo.position.copy(vz).multiplyScalar(-.9); lamp.pool.position.copy(lampAt); lamp.pool.position.y += .5; lamp.pool.scale.setScalar(s * 2.6);
  }
  var tqL = new THREE.Quaternion(), yUp = new V3(0, 1, 0);

  // ---------- 狀態 ----------
  var mode = 'seed', T = 0, dur = 1, fP = [], fQ = [], fS = new Float32Array(N * 2), fL = new Float32Array(N * 4), delay = new Float32Array(N), cs = new Float32Array(N * 2);
  var hov = new Float32Array(N), vis = new Float32Array(N).fill(1), hot = -1, hidden = -1, cP = [], cQ = [], t0 = 0, foc = null, fc = null, fk = 0, lineX = new Float32Array(N), lineY = .5;
  for (i = 0; i < N; i++) { fP.push(new V3()); fQ.push(new THREE.Quaternion()); cP.push(seedP[i].clone()); cQ.push(new THREE.Quaternion()); }
  var o = { p: new V3(), q: new THREE.Quaternion(), w: 1, h: 1, l: [0, 0, 1, 0] }, vx = new V3(), vy = new V3(), vz = new V3(), tv = new V3();
  function pose(i) {
    var ph = PH[src[i]], a, s, k;
    if (mode === 'seed') { o.p.copy(seedP[i]); o.q.copy(cam.quaternion); s = i < P ? .2 : .11; s *= .8 + .3 * Math.sin(t0 * 2 + i); o.w = o.h = s; o.l = [0, 1, 1, 0]; }
    else if (mode === 'map') {
      o.q.copy(cam.quaternion);
      if (i < P) { k = pm[i]; a = ph.a; s = k.c.t; o.p.copy(k.c.p).addScaledVector(vx, k.x).addScaledVector(vy, k.y); if (fc && k.c === fc) { tmp.copy(fc.fp).addScaledVector(vx, k.fx).addScaledVector(vy, k.fy); o.p.lerp(tmp, ease(fk)); s += (tile - s) * fk; } else if (foc) s = .0001; if (!ok(i)) s = .0001; o.w = s * Math.min(1, a / 1.333); o.h = o.w / a; o.l = [0, 0, 1, .025]; }
      else { o.p.copy(seedP[i]); o.w = o.h = .035; o.l = [0, 1, 1, 0]; }
    } else if (mode === 'story') {  // 照片化成光點，落進時間軸那條線
      var dd = 12, f = Math.tan(cam.fov * Math.PI / 360) * dd; o.q.copy(cam.quaternion); o.p.copy(cam.position).addScaledVector(vz, -dd).addScaledVector(vx, (lineX[i] * 2 - 1) * f * asp).addScaledVector(vy, (1 - lineY * 2) * f);
      o.w = o.h = T < 1 ? .05 : .0001; o.l = [0, 1, 1, 0];
    } else { k = yo[i]; o.p.copy(k.p); o.p.z += Math.sin(t0 * .9 + k.x * 5 + k.y * 3) * .09; o.p.sub(yC).applyQuaternion(spin).add(yC); o.q.copy(spin).multiply(k.q); if (yBack) o.q.multiply(half); o.w = yw * .97; o.h = yw * .775; var wv = (k.x + k.y * .6 + .9) - ((t0 * .28) % 3.4); o.l = [0, 0, 1.04 + .55 * Math.exp(-wv * wv * 40), 0]; }
  }
  // 分類：整個「勇」字改用那一類的照片重新拼滿，一格一格翻過去
  var own = src.slice(), want = src.slice(), turnT = new Float32Array(N).fill(1), turnD = new Float32Array(N);
  function deal() {
    var pool = [], pack = []; for (var p = 0; p < P; p++) if (ok(p)) pool.push(p);
    for (var i = 0; i < N; i++) { var w = own[i]; if (mode === 'yong' && !ok(w)) { if (!pack.length) pack = pool.slice().sort(function () { return rnd() - .5; }); w = pack.pop(); } want[i] = w; if (w !== src[i] && turnT[i] >= 1) { turnT[i] = 0; turnD[i] = (yo[i].x + .5) * .5 + rnd() * .25; } }
  }
  var uvA = geo.attributes.aUV, aaA = geo.attributes.aA;
  function swap(i) { src[i] = want[i]; aUV.set(PH[src[i]].uv, i * 4); aA[i] = PH[src[i]].a; uvA.needsUpdate = aaA.needsUpdate = true; }
  function flipStep(i, dt) {  // 回傳這一格現在的寬度比例
    if (turnT[i] >= 1) { if (want[i] !== src[i]) swap(i); return 1; }
    if (turnD[i] > 0) { turnD[i] -= dt; return 1; }
    var a = turnT[i], b = turnT[i] = Math.min(1, a + dt / (calm ? .01 : .42)); if ((a < .5 && b >= .5) || cs[i * 2] < .01) swap(i);
    return Math.max(.02, Math.abs(Math.cos(b * Math.PI)));
  }
  var view = { yaw: .5, pitch: .5, dist: 40, t: new V3(0, GY + 2, 0) }, goal = { yaw: .5, pitch: .5, dist: 40, t: new V3() }, rate = 1.3, lastTouch = -9, box = null;
  var asp = 1, need = function (w, h) { var f = Math.tan(cam.fov * Math.PI / 360); return Math.max(h / f, w / f / asp); };
  var lim = { map: [.28, 1.45, 6, 80], story: [.2, 1.45, 8, 80], yong: [-.25, .5, 12, 70], seed: [0, 1.5, 5, 90] };
  function frame(m) {
    foc = null; touched = false; document.body.classList.remove('away'); document.body.classList.remove('area');
    if (m === 'map') { var mv = mapView(); goal.t.copy(mv.t); goal.dist = mv.dist; goal.pitch = mv.pitch; goal.yaw = near(0); }
    else if (m === 'yong') { goal.t.set(0, asp < 1 ? -6 : -5.6, 0); goal.dist = need(asp < 1 ? 10 : 9.2, 13.4) * (innerHeight < 480 ? 1.2 : 1); homeD = goal.dist; goal.pitch = asp < 1 ? .3 : .22;  // 勇 站在新竹上，地圖當底
      goal.yaw = near(0); }
    else if (m === 'story') { goal.t.set(0, GY + 1, 0); goal.dist = need(15, 12); goal.pitch = .55; }
    else if (m === 'seed') { goal.dist = need(asp < 1 ? 12 : 13, 11.6); goal.pitch = asp < 1 ? .66 : .42; goal.t.set(0, GY + (asp < 1 ? .2 : .47) * goal.dist * Math.tan(cam.fov * Math.PI / 360) / Math.cos(goal.pitch), 0); }  // 標題在上方空白處，新竹在下面當底
  }
  var near = function (a) { return a + Math.round((view.yaw - a) / 6.28318) * 6.28318; };
  function hold(m) { for (var i = 0; i < N; i++) { fP[i].copy(cP[i]); fQ[i].copy(cQ[i]); fS[i * 2] = cs[i * 2]; fS[i * 2 + 1] = cs[i * 2 + 1]; for (var k = 0; k < 4; k++) fL[i * 4 + k] = aLook[i * 4 + k]; delay[i] = m === 'yong' ? (yo[i].x + .5) * .3 + rnd() * .18 : rnd() * .4; } }
  function sieve(k) {
    if (k === filt) return; filt = k; sift(); say(); faceE = -2;
    document.querySelectorAll('#filters button').forEach(function (x) { var on = x.dataset.k === k; x.classList.toggle('on', on); x.setAttribute('aria-pressed', on); });
    deal(); layout(); if (mode !== 'map') return;
    hold('map'); T = 0; dur = calm ? .01 : 1.5; rate = 2; if (foc && foc.v.length) focus(foc); else frame('map');
  }
  function go(m, secs) {
    if (m === mode) { if (m === 'story') { showMonth(null); panOn(); } else { frame(m); say(); } return; }
    hold(m);
    if (m === 'yong') { spin.set(0, 0, 0, 1); spX = spY = 0; }
    mode = m; T = 0; dur = calm ? .01 : (secs || 2.4); rate = 1.5; document.body.dataset.mode = m;
    document.querySelectorAll('#modes button').forEach(function (b) { var on = b.dataset.m === m; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
    $('#title').classList.remove('on'); hot = -1; frame(m); say(); deal();
    if (m === 'story') { $('#tlScroll').scrollLeft = 0; tlSize(); panOn(); }
  }
  // ---------- 參選回顧：一條線，上面是重點，下面是月份 ----------
  var el = function (t, c, x) { var d = document.createElement(t); if (c) d.className = c; if (x) d.textContent = x; if (t === 'button') d.type = 'button'; return d; };
  var tl = $('#tl'), rail = $('#tlRail'), list = $('#tlList'), MO = [], cur = null, nHl = 0;
  var thumb = function (e) { var m = el('img'); m.src = 'photos/' + PH[e.ph[e.cv]].f + '-s.jpg?v=2'; m.alt = ''; m.onerror = function () { var k = m.k = (m.k || 0) + 1; if (k < 4) setTimeout(function () { m.src = m.src.split('?')[0] + '?r=' + k; }, 400 * k); }; return m; };
  (function () {
    var by = {}; EV.forEach(function (e) { var k = e.d.slice(0, 7); (by[k] = by[k] || []).push(e); });
    var ks = Object.keys(by).sort(), y = +ks[0].slice(0, 4), m = +ks[0].slice(5), end = ks[ks.length - 1];
    for (var k = ''; k !== end; m === 12 ? (y++, m = 1) : m++) {
      k = y + '-' + ('0' + m).slice(-2); var ev = by[k] || [], hl = ev.filter(function (e) { return e.hl; }), seg = el('div', 'seg'), b = el('button', 'mo'), M = { y: y, m: m, ev: ev, el: seg, b: b, w: Math.max(.68, hl.length) };
      seg.style.flexGrow = M.w; b.append(el('small', '', !MO.length || m === 1 ? y + ' 年' : ''), el('b', '', m + ' 月')); b.setAttribute('aria-expanded', 'false'); b.setAttribute('aria-controls', 'tlList');
      b.setAttribute('aria-label', y + ' 年 ' + m + ' 月');
      hl.forEach(function (e, i) { var c = el('button', 'hl ' + (nHl++ % 2 ? 'hi' : 'lo')), p = e.d.split('-'); c.style.left = (i + .5) / hl.length * 100 + '%'; c.append(thumb(e), el('span', '', e.date ? +p[1] + ' 月 ' + (+p[2]) + ' 日' : +p[1] + ' 月'), el('b', '', e.hl)); c.onclick = function () { if (!dragged) open(e.ph[e.cv], c.firstChild); }; seg.append(c); });
      if (!ev.length) b.disabled = true;
      (function (M) { M.b.onclick = function () { if (dragged) return; showMonth(cur === M ? null : M); if (cur) layer(); else settle(); }; })(M);
      seg.append(b); rail.append(seg); MO.push(M);
    }
  })();
  function showMonth(M) {
    cur = M; tl.classList.toggle('open', !!M); MO.forEach(function (x) { x.el.classList.toggle('on', x === M); x.b.setAttribute('aria-expanded', x === M); });
    if (!M) return;
    var u = $('#tlItems'), all = 0; M.ev.forEach(function (e) { all += e.ph.length; }); u.textContent = ''; u.scrollTop = 0; $('#tlHead').textContent = M.y + ' 年 ' + M.m + ' 月';
    var ev = M.ev.slice().sort(function (a, b) { return !a.date - !b.date || (a.d < b.d ? -1 : a.d > b.d ? 1 : 0); }), one = all < 6, L = [];  // 照片很少的月份，每張都攤開來看
    ev.forEach(function (e) { (one ? e.ph : [e.ph[e.cv]]).forEach(function (k) { L.push([e, k]); }); });
    var few = L.length < 6; u.className = few ? L.length > 3 ? 'few many' : 'few' : ''; u.style.setProperty('--n', Math.max(3, L.length));
    L.forEach(function (q) {
      var e = q[0], p = PH[q[1]], b = el('button', 'it'), t = el('div'), im = few ? el('img') : thumb(e), h = one && p.c && e.ph.length > 1 ? p.c : e.title;
      if (few) { im.src = p.src; im.alt = ''; if (p.a < 1) im.className = 'tall'; }
      t.append(el('span', '', e.date ? +e.d.slice(5, 7) + ' 月 ' + (+e.d.slice(8)) + ' 日' : e.when.replace(/^(約 )?\d+ 年 (?=\d)/, '$1')), el('b', '', h), el('i', '', h.indexOf(e.place) < 0 ? e.place : ''));
      b.append(im, t); b.onclick = function () { open(p.i, im); }; u.append(b);
    });
    var r = M.el, s = $('#tlScroll'); s.scrollTo({ left: r.offsetLeft + r.offsetWidth / 2 - s.clientWidth / 2, behavior: calm ? 'auto' : 'smooth' });
  }
  $('#tlClose').onclick = function () { var b = cur && cur.b; showMonth(null); if (b) b.focus({ preventScroll: true }); settle(); };
  // 電腦上：滾輪或拖曳都能左右移動時間軸
  var dragged = false; (function () {
    var u = $('#tlScroll'), x0 = null, s0 = 0; u.addEventListener('wheel', function (e) { if (u.scrollWidth > u.clientWidth + 2 && Math.abs(e.deltaY) > Math.abs(e.deltaX)) { e.preventDefault(); u.scrollLeft += e.deltaY; } }, { passive: false });
    u.addEventListener('pointerdown', function (e) { dragged = false; if (e.pointerType === 'mouse' && !e.button) { x0 = e.clientX; s0 = u.scrollLeft; } }); addEventListener('pointermove', function (e) { if (x0 === null) return; if (Math.abs(e.clientX - x0) > 6) dragged = true; if (dragged) u.scrollLeft = s0 - (e.clientX - x0); }); addEventListener('pointerup', function () { x0 = null; if (dragged) setTimeout(function () { dragged = false; }, 0); }); u.addEventListener('dragstart', function (e) { e.preventDefault(); });
  })();
  function tlSize() {
    var tot = 0; MO.forEach(function (M) { tot += M.w; }); var slot = Math.max(asp < 1 ? 78 : 67, ($('#tlScroll').clientWidth - 128) / tot);
    rail.style.width = slot * tot + 'px'; rail.style.setProperty('--cw', Math.min(196, slot * 2 - 10) + 'px');
    var bx = MO.map(function (M) { return M.b.getBoundingClientRect(); }); lineY = bx[0].top / innerHeight;
    for (var i = 0; i < N; i++) { var k = 0, d = EV[PH[src[i]].e].d; MO.forEach(function (M, j) { if (+d.slice(0, 4) === M.y && +d.slice(5, 7) === M.m) k = j; }); lineX[i] = (bx[k].left + bx[k].width * ((i * .618) % 1)) / innerWidth; }
  }

  // ---------- 標籤 ----------
  CL.forEach(function (c) { var d = el('button', 'lb'); var b = document.createElement('b'); var nm = c.ev[0].ar.split('、'); b.append(nm[0]); if (nm[1]) b.append(el('i', '', '、' + nm[1])); d.append(b); d.onclick = function (e) { if (!e.detail) focus(c); }; d.addEventListener('pointerdown', function (e) { downLb = c; down(e); }); d.addEventListener('wheel', function (e) { e.preventDefault(); zoom(Math.exp(clamp(e.deltaY, -120, 120) * .0011), e.clientX, e.clientY); }, { passive: false }); $('#labels').append(d); c.el = d; c.pl.forEach(function (q) { q.el = el('div', 'pl'); q.el.append(el('span', '', q.n)); $('#labels').append(q.el); }); });
  // 走進一個區域：照片依地點分組排開，每組下面寫地名（沒有地點的寫活動名稱）
  function focus(c) {
    if (!c.v.length) sieve('');
    var ph = innerWidth < 761, gap = tile * .3, lab = tile * .52, sx = tile * 1.09, sy = tile * .84, best = null, fw = asp * (1 - 60 / innerWidth), fh = 1 - (innerWidth < 761 ? 268 : 230) / innerHeight, most = Math.max.apply(0, c.pl.map(function (q) { return q.v.length; }));
    for (var gw = 1; gw <= Math.min(6, most); gw++) for (var mw = 1; mw < 16; mw++) {
      var rows = [], cur = null;
      c.pl.forEach(function (q) { var n = q.v.length; if (!n) return; var co = Math.min(n, Math.max(gw, Math.ceil(Math.sqrt(n)))), w = Math.max(co, ph ? 1.45 : 1) * sx, h = Math.ceil(n / co) * sy; if (!cur || cur.w + gap + w > mw * sx + .01) rows.push(cur = { w: 0, h: 0, l: lab, it: [] }); if (ph && co < (innerWidth < 380 ? 3 : 2) && q.n.length > 6) cur.l = lab * 1.7; cur.it.push({ q: q, co: co, x: cur.w ? cur.w + gap : 0, w: w }); cur.w += (cur.w ? gap : 0) + w; cur.h = Math.max(cur.h, h); });
      var tw = Math.max.apply(0, rows.map(function (r) { return r.w; })), th = rows.reduce(function (a, r) { return a + r.h + r.l; }, 0), sc0 = Math.min(fw / tw, fh / th); if (!best || sc0 > best.s) best = { s: sc0, rows: rows, w: tw, h: th };
    }
    var y = best.h / 2;
    best.rows.forEach(function (r) { r.it.forEach(function (it) { var n = it.q.v.length; rowsOf(it.q.v, it.co, tile, function (m, x, ro) { m.fx = it.x - r.w / 2 + it.w / 2 + x; m.fy = y - (ro + .5) * sy; }); it.q.lx = it.x - r.w / 2 + it.w / 2; it.q.ly = y - Math.ceil(n / it.co) * sy; it.q.lw = it.w; }); y -= r.h + r.l; });
    var tn = Math.tan(cam.fov * Math.PI / 360); foc = fc = c; goal.pitch = .5; goal.yaw = near(0); rate = 2.2; goal.dist = clamp(1 / best.s / 2 / tn, 6.8, 80);
    c.fp = c.hub.clone(); c.fp.y = GY + best.h / 2 * Math.cos(.5) + 1.5; c.fp.z += best.h * .25; goal.t.copy(c.fp); goal.t.y += (innerWidth < 761 ? .008 : .012) * goal.dist; homeD = goal.dist;  // 停在這一區的正上方
    $('#areaName').textContent = c.ev[0].ar; document.body.classList.remove('away'); document.body.classList.add('area'); say(); layer();
  }
  $('#area button').onclick = function () { frame('map'); say(); settle(); };

  $('#whole').onclick = function () { frame('map'); say(); };
  // 瀏覽器的上一頁：先關照片，再關區域或月份，都關了才離開
  var skip = 0;
  function layer() { if (!(history.state && history.state.open)) history.pushState({ open: 1 }, ''); }
  function settle() { if (!box && !foc && !cur && history.state && history.state.open) { skip++; history.back(); } }
  addEventListener('popstate', function () { if (skip) { skip--; return; } if (box) close(true); else if (foc) { frame('map'); say(); } else if (cur) showMonth(null); if (foc || cur) layer(); });

  // ---------- 放大照片 ----------
  var img = $('#boxImg'), bx = $('#box'), tmp = new V3();
  function rectOf(i) { var a = 1e9, b = 1e9, c = -1e9, d = -1e9; [[-.5, -.5], [.5, .5], [-.5, .5], [.5, -.5]].forEach(function (k) { mesh.getMatrixAt(i, m4); tmp.set(k[0], k[1], 0).applyMatrix4(m4).project(cam); var x = (tmp.x + 1) / 2 * innerWidth, y = (1 - tmp.y) / 2 * innerHeight; a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y); }); return { x: a, y: b, w: c - a, h: d - b }; }
  function fit(p) {
    var low = innerHeight < 520, wide = innerWidth > innerHeight && (innerWidth > 900 || low), cw = wide ? (low ? 280 : 340) : 0, mw = innerWidth - (wide ? cw + (low ? 150 : 210) : 32), mh = innerHeight - (wide ? (low ? 32 : 90) : 310), w = Math.min(mw, mh * p.a), h = w / p.a;
    var x = wide ? (innerWidth - w - cw - 36) / 2 : (innerWidth - w) / 2, y = wide ? (innerHeight - h) / 2 : 72 + (mh - h) / 2, c = $('#boxCap');
    c.style.cssText = wide ? 'left:' + (x + w + 36) + 'px;width:' + (cw - 20) + 'px;top:50%;transform:translateY(-50%)' : 'left:20px;right:20px;top:' + (y + h + 18) + 'px';
    return { x: x, y: y, w: w, h: h };
  }
  var shown = '', near2 = function (d) { var L = mode === 'story' ? [] : mode === 'map' && foc ? [].concat.apply([], foc.pl.map(function (q) { return q.v; })) : mode === 'map' && box.th !== lampEl ? EV[PH[box.p].e].cl.v : filt ? own.slice(0, P).filter(ok) : [], k = L.indexOf(box.p); return k < 0 ? (box.p + d + P) % P : L[(k + d + L.length) % L.length]; };
  function fill(p) {
    var e = EV[p.e], h = p.c || e.title, t = p.c && h.indexOf(e.title) < 0 && e.title.indexOf(h) < 0 ? e.title : '', im = new Image(); shown = p.src; img.alt = h;
    var on = function () { if (shown !== p.src) return; img.src = p.src; img.classList.remove('wait'); if (box) [1, -1].forEach(function (d) { new Image().src = PH[near2(d)].src; }); };  // 先把前後兩張抓好
    im.src = p.src; if (im.complete && im.naturalWidth) on(); else { img.classList.add('wait'); img.src = 'data:image/webp;base64,' + p.q; im.onload = on; }
    bx.querySelector('.bx-date').textContent = [fmt(e), e.place && !p.np && (h + t).indexOf(e.place) < 0 ? e.place : ''].filter(Boolean).join('　'); bx.querySelector('h2').textContent = h; bx.querySelector('h2').style.wordBreak = h.split(/[：，、。「」！？ ]/).some(function (q) { return q.length > 11; }) ? 'normal' : ''; $('#boxPrev').hidden = $('#boxNext').hidden = near2(1) === p.i;
    var q = bx.querySelectorAll('p'); q[0].textContent = t; q[1].textContent = e.sub; $('#boxMap').hidden = e.pl === '其他相遇' || mode === 'map';
  }
  var put = function (r, f) { img.style.width = f.w + 'px'; img.style.height = f.h + 'px'; return 'translate(' + r.x + 'px,' + r.y + 'px) scale(' + r.w / f.w + ',' + r.h / f.h + ')'; };
  var rectEl = function (m) { var r = m.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; };
  var lampEl = { offsetHeight: 1, getBoundingClientRect: function () { tmp.copy(lamp.position).project(cam); var k = lampS * innerHeight / 2 / Math.tan(cam.fov * Math.PI / 360) / cam.position.distanceTo(lamp.position); return { left: (tmp.x + 1) / 2 * innerWidth - k / 2, top: (1 - tmp.y) / 2 * innerHeight - k / 2, width: k, height: k }; } };
  function open(i, th) {  // th：從時間軸的小圖打開
    var p = PH[th ? i : src[i]], f = fit(p), r = th && th.offsetHeight ? rectEl(th) : th ? { x: f.x + f.w * .1, y: f.y + f.h * .1, w: f.w * .8, h: f.h * .8 } : rectOf(i); box = { i: i, p: p.i, p0: p.i, th: th, from: document.activeElement }; fill(p); bx.hidden = false; hidden = th ? -1 : i;
    img.animate([{ transform: put(r, f) }, { transform: put(f, f) }], { duration: calm ? 1 : 520, easing: 'cubic-bezier(.2,.8,.2,1)' }); img.style.transform = put(f, f);
    requestAnimationFrame(function () { bx.classList.add('on'); }); $('#boxClose').focus({ preventScroll: true }); openAt = performance.now(); layer();
  }
  function close(quiet) {
    if (!box) return; var b = box, f = fit(PH[b.p]); box = null; bx.classList.remove('on'); lastTouch = t0;
    if (b.i === b.p0 || !b.th ? src[b.i] === b.p || b.th : 0) b.ok = !b.th ? src[b.i] === b.p : b.p === b.p0 && b.th.offsetHeight > 0;
    if (b.ok) { var an = img.animate([{ transform: put(f, f) }, { transform: put(b.th ? rectEl(b.th) : rectOf(b.i), f) }], { duration: calm ? 1 : 380, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'forwards' }); an.onfinish = function () { an.cancel(); bx.hidden = true; hidden = -1; }; }
    else { bx.hidden = true; hidden = -1; }
    if (b.from && b.from.focus) b.from.focus({ preventScroll: true });
    if (quiet !== true) settle();
  }
  function nav(d) { if (!box) return; var i = near2(d), p = PH[i]; box.p = i; hidden = -1; fill(p); var f = fit(p); img.style.transform = put(f, f); img.animate([{ opacity: 0 }, { opacity: 1 }], 260); }
  $('#boxClose').onclick = function () { close(); }; $('#boxPrev').onclick = function () { nav(-1); }; $('#boxNext').onclick = function () { nav(1); };
  bx.onclick = function (e) { if (e.target === bx && performance.now() - openAt > 450) close(); };
  var openAt = 0, sw = null; bx.addEventListener('touchstart', function (e) { sw = e.touches.length === 1 ? [e.touches[0].clientX, e.touches[0].clientY] : null; }, { passive: true });  // 左右滑換照片
  bx.addEventListener('touchend', function (e) { if (!sw || e.touches.length) return; var d = e.changedTouches[0], x = d.clientX - sw[0], y = d.clientY - sw[1]; sw = null; if (Math.abs(x) > 45 && Math.abs(x) > Math.abs(y) * 1.4) nav(x < 0 ? 1 : -1); });
  $('#boxMap').onclick = function () { var q = PH[box.p], c = EV[q.e].cl; close(true); if (!ok(q.i)) sieve(''); if (mode !== 'map') go('map'); focus(c); };
  addEventListener('keydown', function (e) { if (!box && e.key === 'Escape') { if (mode === 'story' && cur) $('#tlClose').click(); else if (mode === 'map') { frame('map'); say(); settle(); } return; } if (box) { if (e.key === 'Escape') close(); else if (e.key === 'ArrowLeft') nav(-1); else if (e.key === 'ArrowRight') nav(1); else if (e.key === 'Tab') { var f = [].filter.call(bx.querySelectorAll('button'), function (b) { return !b.hidden; }), a = f.indexOf(document.activeElement); e.preventDefault(); f[(a + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus(); } return; } if (e.target.closest('button,a')) return; if (mode === 'yong' && /^Arrow/.test(e.key)) { lastTouch = t0; spY += { ArrowLeft: -2.4, ArrowRight: 2.4 }[e.key] || 0; spX += { ArrowUp: -2.4, ArrowDown: 2.4 }[e.key] || 0; return; } if (e.key === 'ArrowLeft') goal.yaw -= .4; if (e.key === 'ArrowRight') goal.yaw += .4; });

  // ---------- 操作 ----------
  var ray = new THREE.Raycaster(), ptr = {}, moved = 0, pinch = 0, vel = 0, mvT = 0, pmx = 0, pmy = 0, downLb = null;
  function onLamp(x, y) { if (mode !== 'map' || foc || lampK < .9) return false; ray.setFromCamera({ x: x / innerWidth * 2 - 1, y: 1 - y / innerHeight * 2 }, cam); return ray.intersectObject(lampBox).length > 0; }
  function pick(x, y) { if (mode === 'story') return -1; ray.setFromCamera({ x: x / innerWidth * 2 - 1, y: 1 - y / innerHeight * 2 }, cam); var h = ray.intersectObject(mesh); if (!h.length) return -1; var i = h[0].instanceId; return mode === 'map' && i >= P ? -1 : i; }
  function down(e) { canvas.setPointerCapture(e.pointerId); ptr[e.pointerId] = [e.clientX, e.clientY]; if (Object.keys(ptr).length === 1) moved = 0; pinch = 0; vel = 0; spX = spY = 0; canvas.classList.add('grab'); lastTouch = t0; if (mode === 'seed') start(); }
  canvas.addEventListener('pointerdown', function (e) { downLb = null; down(e); });
  canvas.addEventListener('pointermove', function (e) {
    var p = ptr[e.pointerId]; if (!p) { if (e.pointerType === 'mouse') { hot = pick(e.clientX, e.clientY); canvas.classList.toggle('point', hot >= 0 || onLamp(e.clientX, e.clientY)); } return; }
    var dx = e.clientX - p[0], dy = e.clientY - p[1], ids = Object.keys(ptr); ptr[e.pointerId] = [e.clientX, e.clientY]; moved += Math.abs(dx) + Math.abs(dy); lastTouch = t0; hot = -1;
    if (ids.length > 1) { var a = ptr[ids[0]], b = ptr[ids[1]], d = Math.hypot(a[0] - b[0], a[1] - b[1]); var mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2; if (pinch) { if (mode === 'map') { var kk = view.dist * .0011 * 800 / innerHeight; goal.t.addScaledVector(vx, -(mx - pmx) * kk); goal.t.z -= (my - pmy) * kk; } zoom(pinch / d, mx, my); } pinch = d; pmx = mx; pmy = my; return; }
    rate = 9; touched = true;
    if ((mode === 'map') && (e.buttons & 2 || e.shiftKey)) { var k = view.dist * .0011; goal.t.addScaledVector(vx, -dx * k); goal.t.x += Math.sin(view.yaw) * -dy * k; goal.t.z += Math.cos(view.yaw) * -dy * k; }
    else if (mode === 'yong') { var nw = performance.now(), el2 = clamp((nw - mvT) / 1000, .008, .06); mvT = nw; turn(dy * .0075, dx * .0075); spX = clamp(spX * .5 + dy * .0075 / el2 * .5, -7, 7); spY = clamp(spY * .5 + dx * .0075 / el2 * .5, -7, 7); lastTouch = t0; }
    else { goal.yaw -= dx * .0052; goal.pitch += dy * .0045; vel = -dx * .0052; mvT = performance.now(); } if (mode === 'map') roam();
  });
  function up(e) { if (!ptr[e.pointerId]) return; delete ptr[e.pointerId]; pinch = 0; if (!Object.keys(ptr).length) canvas.classList.remove('grab'); if (e.type === 'pointerup' && moved < 8 && downLb) { focus(downLb); downLb = null; } else if (e.type === 'pointerup' && moved < 8 && T >= 1 && !e.button) { var i = pick(e.clientX, e.clientY); if (i >= 0) open(i); else if (lampPh && onLamp(e.clientX, e.clientY)) { open(lampPh.i, lampEl); } } else if (mode === 'yong') { lastTouch = t0; if (calm || performance.now() - mvT > 90) spX = spY = 0; } else if (!calm && performance.now() - mvT < 90) goal.yaw += vel * 9; downLb = null; }
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up); canvas.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  canvas.addEventListener('pointerleave', function () { hot = -1; });
  var grd = new THREE.Plane(new V3(0, 1, 0), -GY - 1), gpt = new V3();
  function away() { var v = mapView(); return mode === 'map' && !foc && (goal.dist < v.dist * .82 || Math.hypot(goal.t.x - v.t.x, goal.t.z - v.t.z) > 3.5 || Math.abs(goal.pitch - v.pitch) > .35 || Math.abs(goal.yaw - near(0)) > .6); }
  var homeD = 0;  // 沒放大時的距離；放大後照片會跑到標題底下，才墊深色底
  function roam() { document.body.classList.toggle('away', away()); goal.t.x = clamp(goal.t.x, -17, 17); goal.t.z = clamp(goal.t.z, -17, 17); }
  function zoom(f, x, y) {  // 往滑鼠指的地方拉近
    if (mode === 'map' && x !== undefined) { ray.setFromCamera({ x: x / innerWidth * 2 - 1, y: 1 - y / innerHeight * 2 }, cam); if (ray.ray.intersectPlane(grd, gpt)) { var g1 = 1 - Math.max(f, (foc ? 4 : 8) / goal.dist); if (f < 1) { goal.t.x += (gpt.x - goal.t.x) * g1; goal.t.z += (gpt.z - goal.t.z) * g1; } else if (!foc) { var v = mapView(); goal.t.lerp(v.t, Math.min(1, (f - 1) * 2.2)); } } }
    touched = true; goal.dist *= f; rate = 7; lastTouch = t0; if (mode === 'map') { goal.dist = Math.min(goal.dist, foc ? 90 : mapView().dist * 1.25); roam(); } }
  canvas.addEventListener('wheel', function (e) { e.preventDefault(); zoom(Math.exp(clamp(e.deltaY, -120, 120) * .0011), e.clientX, e.clientY); }, { passive: false });
  document.querySelectorAll('#modes button').forEach(function (b) { b.onclick = function () { if (b.dataset.m !== 'story') showMonth(null); go(b.dataset.m); settle(); }; });
  document.querySelectorAll('#filters button').forEach(function (b) { b.onclick = function () { sieve(b.dataset.k); }; });
  var wasA = 0, relay = 0, touched = false;
  function size() { asp = innerWidth / innerHeight; var na = innerWidth / innerHeight, turned = !wasA || Math.abs(na / wasA - 1) > .1; wasA = na; mobile = asp < .9; cam.aspect = asp; cam.updateProjectionMatrix(); R.setSize(innerWidth, innerHeight, false); if (!laid) layout(); else { clearTimeout(relay); relay = setTimeout(function () { var was = laid; layout(); if (laid !== was && mode === 'map') { hold('map'); T = 0; dur = calm ? .01 : .8; if (foc) focus(foc); } }, 220); }
    if (turned || !touched) { var kf = mode === 'map' && foc; frame(mode); if (kf) focus(kf); } if (mode === 'story') tlSize(); if (box) { var f = fit(PH[box.p]); img.style.transform = put(f, f); } }
  addEventListener('resize', size); size();

  // ---------- 主迴圈 ----------
  var prev = 0, slow = 0, fr = 0, day = 0, mapK = 0, faceE = -2, mm = new THREE.Matrix4(), sc = new V3(), began = false;
  function start() { if (began || mode !== 'seed') return; if (!atlasOk) { wantGo = true; return; } began = true; go('yong', 4.2); }
  var SAY = { walk: ['掃街拜票', '從清晨的市場，走到傍晚的路口'], salon: ['城市沙龍', '聊交通、教育、體育、文化、治安與國際化'], meet: ['地方活動', '廟會、同鄉會、龍舟賽，和鄰里的日常'], moment: ['競選活動', '從宣布參選、登記，一路到謝票'] };
  function say() {
    document.body.classList.toggle('sifted', !!filt); if (mode !== 'yong') { var a = SAY[filt]; $('#facing b').textContent = a ? a[0] : ''; $('#facing span').textContent = a ? a[1] : ''; }
    $('#hint').textContent = mode === 'map' ? (foc ? '點照片放大' : '點地名，看那一區的照片') : coarse ? '單指翻轉，雙指拉近，點照片放大' : '拖曳翻轉，滾輪拉近，點照片放大';
  }
  // 「勇」拼好之後，5 秒沒有人點畫面，就自動走到「走遍新竹」；再停 5 秒，自動走到「參選回顧」。
  // 正在翻轉、拉近或看照片時不切換；自己點進「走遍新竹」、或在地圖上動過手的人，就留在地圖慢慢看
  var idle = 0, auto = false, held = {}; ['pointerdown', 'click', 'keydown', 'wheel'].forEach(function (n) { addEventListener(n, function (e) { idle = 0; auto = false; pan = -1; if (n === 'pointerdown') held[e.pointerId] = 1; }, { capture: true, passive: true }); });
  ['pointerup', 'pointercancel'].forEach(function (n) { addEventListener(n, function (e) { idle = 0; delete held[e.pointerId]; }, true); }); addEventListener('blur', function () { held = {}; });
  // 「參選回顧」：時間軸比畫面長時（手機），停一下，再自己慢慢往後拉到最後；一碰畫面就停，讓人自己滑
  var pan = -1, panX = 0;
  function panOn() { var u = $('#tlScroll'); if (u.scrollLeft >= u.scrollWidth - u.clientWidth - 8) u.scrollLeft = 0; panX = u.scrollLeft; pan = calm ? -1 : 0; }
  function panGo(raw) {
    if (pan < 0 || mode !== 'story' || T < 1) return; if (box || cur) { pan = -1; return; }
    raw = Math.min(raw, .05); pan += raw; if (pan < 2) return;
    var u = $('#tlScroll'), end = u.scrollWidth - u.clientWidth; if (end < 8) return;
    panX = Math.min(end, panX + 46 * raw * Math.min(1, (pan - 2) / 1.5) * Math.min(1, (end - panX) / 70 + .1)); u.scrollLeft = panX; if (panX >= end - .5) pan = -1;
  }
  function autoGo(raw) {
    var to = mode === 'yong' ? 'map' : mode === 'map' && auto ? 'story' : ''; if (!to || T < 1 || box || Object.keys(held).length) { idle = 0; return; }
    idle += Math.min(raw, .5); if (idle >= 5) { idle = 0; auto = to === 'map'; go(to); }
  }
  function tick(now) {
    requestAnimationFrame(tick); var raw = (now - prev) / 1000; prev = now; fr++;
    if (raw > .034 && raw < .3) { if (++slow > 90 && dpr > 1) { dpr = Math.max(1, dpr - .4); R.setPixelRatio(dpr); R.setSize(innerWidth, innerHeight, false); slow = 0; } } else if (slow) slow -= .5;
    autoGo(raw); panGo(raw); sim(Math.min(raw, .05)); R.render(scene, cam);
  }
  function sim(dt) {
    t0 += dt; var hd = mode === 'map' ? (foc ? homeD : mapView().dist) : homeD; document.body.classList.toggle('close', (mode === 'yong' || mode === 'map') && hd > 0 && goal.dist < hd * .94);
    T = Math.min(1, T + dt / dur); uT.value = t0; stars.uniforms.t.value = t0;
    // 鏡頭
    var L = lim[mode]; goal.pitch = clamp(goal.pitch, L[0], L[1]); goal.dist = clamp(goal.dist, L[2], L[3] * (asp < 1 ? 1.8 : 1));
    if (!calm && (mode === 'seed' || mode === 'story')) goal.yaw += dt * (mode === 'seed' ? .04 : .012);
    if (mode === 'yong') goal.yaw = clamp(goal.yaw, near(0) - .7, near(0) + .7);
    var k = 1 - Math.exp(-dt * (calm ? 60 : rate)); view.yaw += (goal.yaw - view.yaw) * k; view.pitch += (goal.pitch - view.pitch) * k; view.dist += (goal.dist - view.dist) * k; view.t.lerp(goal.t, k);
    if (T >= 1 && rate < 3) rate += dt * .8;
    cam.position.set(view.t.x + view.dist * Math.sin(view.yaw) * Math.cos(view.pitch), view.t.y + view.dist * Math.sin(view.pitch), view.t.z + view.dist * Math.cos(view.yaw) * Math.cos(view.pitch)); cam.position.y = Math.max(cam.position.y, GY + 1.2);
    cam.lookAt(view.t); cam.updateMatrixWorld(); vx.setFromMatrixColumn(cam.matrixWorld, 0); vy.setFromMatrixColumn(cam.matrixWorld, 1); vz.setFromMatrixColumn(cam.matrixWorld, 2);
    day += ((mode === 'map' ? 1 : 0) - day) * Math.min(1, dt * 1.8); uDay.value = day; mapK += ((mode === 'map' ? 1 : 0) - mapK) * Math.min(1, dt * 1.8); CL.forEach(function (c) { if (c.stem) { var w = mode === 'map' && !foc && c.v.length ? .95 : 0; c.stem.material.opacity += (w * T - c.stem.material.opacity) * .12; c.stem.visible = c.stem.material.opacity > .01; if (c.stem.visible) { var a = c.stem.geometry.attributes.position; tmp.copy(c.p).addScaledVector(vx, c.sx).addScaledVector(vy, c.sy); var hub = c.hub; a.setXYZ(0, tmp.x, tmp.y, tmp.z); a.setXYZ(1, hub.x, hub.y, hub.z); c.pl.forEach(function (q, n) { var g = q.v.length ? q.g : hub; a.setXYZ(n * 2 + 2, g.x, g.y, g.z); a.setXYZ(n * 2 + 3, hub.x, hub.y, hub.z); }); a.needsUpdate = true; } } }); dots.forEach(function (d) { d.material.opacity = (foc && d.userData.c !== foc) || !d.userData.q.v.length ? .25 * mapK : mapK; });
    fk += ((foc ? 1 : 0) - fk) * (calm ? 1 : 1 - Math.exp(-dt * 3.2));
    spinStep(dt); lampStep(dt);
    // 照片
    for (var i = 0; i < N; i++) {
      pose(i); var j = i * 4, e = ease((T - delay[i] * .62) / (1 - .62 * .45));
      if (e < 1) { var arc = Math.sin(e * Math.PI); o.p.lerpVectors(fP[i], o.p, e); o.p.x += arc * Math.sin(i * 2.4) * 2.6; o.p.z += arc * Math.cos(i * 2.4) * 2.6; o.p.y += arc * 1.4; tq.copy(fQ[i]).slerp(o.q, e); o.q.copy(tq); o.w = fS[i * 2] + (o.w - fS[i * 2]) * e; o.h = fS[i * 2 + 1] + (o.h - fS[i * 2 + 1]) * e; for (var c = 0; c < 4; c++) o.l[c] = fL[j + c] + (o.l[c] - fL[j + c]) * e; cP[i].copy(o.p); cQ[i].copy(o.q); cs[i * 2] = o.w; cs[i * 2 + 1] = o.h; }
      else { var s = calm ? 1 : 1 - Math.exp(-dt * 7); cP[i].copy(o.p); cQ[i].copy(o.q); cs[i * 2] += (o.w - cs[i * 2]) * s; cs[i * 2 + 1] += (o.h - cs[i * 2 + 1]) * s; for (c = 0; c < 4; c++) o.l[c] = aLook[j + c] + (o.l[c] - aLook[j + c]) * s; }
      hov[i] += ((i === hot ? 1 : 0) - hov[i]) * .2; var b = 1 + hov[i] * .12, x = o.l[0] * (1 - hov[i]);
      var fw = flipStep(i, dt); if (i === hidden) b = .0001;
      sc.set(cs[i * 2] * b * fw, cs[i * 2 + 1] * b, 1); tmp.copy(cP[i]); if (hov[i] > .01) { vy2.subVectors(cam.position, tmp).normalize(); tmp.addScaledVector(vy2, hov[i] * .7); }
      mm.compose(tmp, cQ[i], sc); mesh.setMatrixAt(i, mm); aLook[j] = o.l[0]; aLook[j + 1] = o.l[1]; aLook[j + 2] = o.l[2]; aLook[j + 3] = o.l[3];
    }
    mesh.instanceMatrix.needsUpdate = true; lookAttr.needsUpdate = true; flyStep(dt);
    // 標籤
    CL.forEach(function (c) { var on = mode === 'map' && T > .85 && !foc && c.v.length > 0; if (on) { tmp.copy(c.p).addScaledVector(vy, -c.rows * c.t * .42 - .12).project(cam); on = Math.abs(tmp.x) < 1.05 && Math.abs(tmp.y) < 1; c.el.style.transform = 'translate(' + ((tmp.x + 1) / 2 * innerWidth).toFixed(1) + 'px,' + ((1 - tmp.y) / 2 * innerHeight).toFixed(1) + 'px) translate(-50%,0)'; } c.el.classList.toggle('show', on); });
    CL.forEach(function (c) { var on = mode === 'map' && c === foc && fk > .8 && T > .6, px = on ? innerHeight / 2 / Math.tan(cam.fov * Math.PI / 360) / cam.position.distanceTo(c.fp) : 0; c.pl.forEach(function (q) { var qo = on && q.v.length > 0; if (qo) { tmp.copy(c.fp).addScaledVector(vx, q.lx).addScaledVector(vy, q.ly).project(cam); q.el.style.width = Math.max(76, q.lw * px + 6).toFixed(0) + 'px'; q.el.style.transform = 'translate(' + ((tmp.x + 1) / 2 * innerWidth).toFixed(1) + 'px,' + ((1 - tmp.y) / 2 * innerHeight + 1).toFixed(1) + 'px) translate(-50%,0)'; } q.el.classList.toggle('show', qo); }); });
    var bi = mode === 'yong' && hot >= 0 ? src[hot] : -1; if (mode === 'yong' && faceE !== bi) { faceE = bi; var ev = bi < 0 ? null : EV[PH[bi].e]; $('#facing b').textContent = ev ? PH[bi].c || ev.title : filt ? SAY[filt][0] : '市民朋友豎起的大拇指，\n以及一聲聲「勇哥，加油！」\n拼成一個「勇」字'; $('#facing span').textContent = ev ? [fmt(ev), PH[bi].c ? ev.title : ev.place].filter(Boolean).join('　') : filt ? SAY[filt][1] : ''; } if (mode !== 'yong') faceE = -2;
  }
  var vy2 = new V3(), tq = new THREE.Quaternion(), vx2 = new V3();
  mgr.onError = function (u) { console.warn('載入失敗', u); };
  mgr.onLoad = function () { mgr.onLoad = null; loadAtlas(0); view.yaw = goal.yaw = .35; view.pitch = goal.pitch; view.dist = goal.dist * 1.12; view.t.copy(goal.t); $('#loading').className = 'off'; requestAnimationFrame(function (n) { prev = n; tick(n); }); $('#title').classList.add('on'); setTimeout(start, 5400);  // 開頭停久一點，讓人看完標題；點一下可以跳過
  };
  window.__planet = { run: function (s) { for (; s > 0; s -= .033) sim(.033); R.render(scene, cam); }, bench: function () { var g = R.getContext(), b = new Uint8Array(4), a = performance.now(); for (var i = 0; i < 30; i++) { sim(.016); R.render(scene, cam); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, b); } return (performance.now() - a) / 30; }, go: go, open: open, month: function (i) { showMonth(i < 0 ? null : MO[i]); }, get s() { return { u: laidU, ms: laidMs, spin: spin.toArray(), back: yBack, mode: mode, T: T, dpr: dpr, view: view, slow: slow, fr: fr }; } };
})();
