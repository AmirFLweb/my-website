/* AmirFL — cinematic galaxy sea (Three.js) + ship-crash intro */
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

const canvas = document.getElementById('sea');
if (canvas) {
  try {
    init();
  } catch (err) {
    console.warn('3D scene disabled:', err);
    canvas.remove();
  }
}

function init() {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const crashMode = document.body.dataset.page === 'index' && !reduce;

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  renderer.setSize(innerWidth, innerHeight, false);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(58, innerWidth / innerHeight, 0.1, 800);

  /* ---------- helpers ---------- */
  const glowTexture = (inner, outer) => {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const g = c.getContext('2d');
    const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, inner);
    gr.addColorStop(1, outer);
    g.fillStyle = gr;
    g.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c);
  };
  const clamp01 = (v) => Math.max(0, Math.min(1, v));

  /* ---------- galaxy sky with nebula ---------- */
  const skyMat = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 } },
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    vertexShader: `varying vec3 vP; void main(){ vP=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `
      uniform float uTime; varying vec3 vP;
      float hash(vec3 p){ p=fract(p*.3183099+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
      float noise(vec3 x){
        vec3 i=floor(x), f=fract(x); f=f*f*(3.-2.*f);
        return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x), mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
                   mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x), mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y), f.z);
      }
      float fbm(vec3 p){ float a=.5,s=0.; for(int i=0;i<4;i++){ s+=a*noise(p); p*=2.07; a*=.5; } return s; }
      void main(){
        vec3 d = normalize(vP);
        float h = d.y;
        vec3 top = vec3(.008,.01,.06);
        vec3 mid = vec3(.12,.06,.34);
        vec3 low = vec3(.40,.28,.95);
        vec3 c = mix(low, mid, smoothstep(0.0,.3,h));
        c = mix(c, top, smoothstep(.2,.75,h));
        float n = fbm(d*2.6 + vec3(uTime*.008,0.,0.));
        float neb = smoothstep(.42,.82,n) * smoothstep(-.02,.3,h);
        vec3 nebCol = mix(vec3(.45,.10,.85), vec3(.05,.55,1.0), fbm(d*3.2+5.));
        nebCol = mix(nebCol, vec3(.95,.30,.8), smoothstep(.6,.9,fbm(d*2.+11.))*.7);
        c += nebCol*neb*.95;
        float band = exp(-pow(dot(d,normalize(vec3(.3,.8,-.5)))*4.2,2.));
        c += vec3(.55,.65,1.)*band*fbm(d*7.)*.9*smoothstep(0.,.25,h);
        gl_FragColor = vec4(c,1.);
      }`,
  });
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(600, 32, 16), skyMat));

  /* stars (coloured) */
  const starCount = 2400;
  const sp = new Float32Array(starCount * 3);
  const sc = new Float32Array(starCount * 3);
  const palette = [new THREE.Color(0xffffff), new THREE.Color(0x9fd8ff), new THREE.Color(0xc4a8ff), new THREE.Color(0xff9ee8)];
  for (let i = 0; i < starCount; i++) {
    const u = Math.random() * Math.PI * 2;
    const v = Math.acos(1 - Math.random() * 0.97);
    const r = 560;
    sp[i * 3] = r * Math.sin(v) * Math.cos(u);
    sp[i * 3 + 1] = r * Math.cos(v);
    sp[i * 3 + 2] = r * Math.sin(v) * Math.sin(u);
    const col = palette[(Math.random() * palette.length) | 0];
    sc[i * 3] = col.r; sc[i * 3 + 1] = col.g; sc[i * 3 + 2] = col.b;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(sp, 3));
  starGeo.setAttribute('color', new THREE.BufferAttribute(sc, 3));
  const stars = new THREE.Points(
    starGeo,
    new THREE.PointsMaterial({ vertexColors: true, size: 2, sizeAttenuation: false, transparent: true, opacity: 0.95, fog: false, depthWrite: false })
  );
  scene.add(stars);

  /* ringed planet */
  const planetTex = (() => {
    const c = document.createElement('canvas');
    c.width = 512; c.height = 256;
    const g = c.getContext('2d');
    const grad = g.createLinearGradient(0, 0, 0, 256);
    ['#1e1b6b', '#4f46e5', '#8b5cf6', '#38bdf8', '#6d28d9', '#c084fc', '#312e81', '#60a5fa', '#4c1d95'].forEach((col, i, a) => grad.addColorStop(i / (a.length - 1), col));
    g.fillStyle = grad; g.fillRect(0, 0, 512, 256);
    for (let i = 0; i < 80; i++) {
      g.fillStyle = `rgba(${Math.random() < 0.5 ? '255,255,255' : '20,10,80'},${Math.random() * 0.14})`;
      g.fillRect(0, Math.random() * 256, 512, 2 + Math.random() * 10);
    }
    return new THREE.CanvasTexture(c);
  })();
  const ringTex = (() => {
    const c = document.createElement('canvas');
    c.width = c.height = 512;
    const g = c.getContext('2d');
    const gr = g.createRadialGradient(256, 256, 0, 256, 256, 256);
    gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.62, 'rgba(0,0,0,0)');
    gr.addColorStop(0.64, 'rgba(190,210,255,.55)'); gr.addColorStop(0.75, 'rgba(150,120,255,.35)');
    gr.addColorStop(0.8, 'rgba(0,0,0,0)'); gr.addColorStop(0.84, 'rgba(200,170,255,.5)');
    gr.addColorStop(0.97, 'rgba(120,160,255,.25)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 512, 512);
    return new THREE.CanvasTexture(c);
  })();
  const planet = new THREE.Group();
  planet.position.set(-105, 52, -430);
  planet.add(new THREE.Mesh(new THREE.SphereGeometry(52, 48, 32), new THREE.MeshStandardMaterial({ map: planetTex, roughness: 1, emissive: 0x1a1060, emissiveIntensity: 0.55, fog: false })));
  const ring = new THREE.Mesh(new THREE.RingGeometry(70, 112, 96), new THREE.MeshBasicMaterial({ map: ringTex, transparent: true, side: THREE.DoubleSide, depthWrite: false, fog: false }));
  ring.rotation.set(Math.PI / 2 - 0.32, 0.18, 0);
  planet.add(ring);
  const planetGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture('rgba(130,110,255,.75)', 'rgba(80,60,255,0)'), blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  planetGlow.scale.set(420, 420, 1);
  planet.add(planetGlow);
  scene.add(planet);

  const moon = new THREE.Mesh(new THREE.SphereGeometry(15, 32, 24), new THREE.MeshStandardMaterial({ color: 0x9fd8ff, emissive: 0x2a5fa8, emissiveIntensity: 0.7, roughness: 0.9, fog: false }));
  moon.position.set(165, 70, -390);
  scene.add(moon);

  /* nebula clouds */
  const nebTex = [
    glowTexture('rgba(150,80,255,.7)', 'rgba(90,40,200,0)'),
    glowTexture('rgba(60,160,255,.65)', 'rgba(30,90,220,0)'),
    glowTexture('rgba(255,110,220,.55)', 'rgba(200,60,200,0)'),
  ];
  const clouds = [];
  for (let i = 0; i < 14; i++) {
    const s = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: nebTex[i % 3], transparent: true, opacity: 0.22 + Math.random() * 0.25, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })
    );
    const w = 160 + Math.random() * 220;
    s.scale.set(w, w * 0.35, 1);
    s.position.set((Math.random() - 0.5) * 800, 20 + Math.random() * 90, -200 - Math.random() * 220);
    s.userData.speed = 0.3 + Math.random() * 0.6;
    clouds.push(s);
    scene.add(s);
  }

  /* far rocky islands */
  const islandMat = new THREE.MeshStandardMaterial({ color: 0x0a0c30, flatShading: true, roughness: 1, emissive: 0x120a40 });
  [[-140, -260, 36, 70], [160, -300, 48, 92], [40, -390, 62, 124]].forEach(([x, z, r, h]) => {
    const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, 7), islandMat);
    m.position.set(x, h / 2 - 4, z);
    scene.add(m);
  });

  /* ---------- ocean ---------- */
  const oceanMat = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 } },
    vertexShader: `
      uniform float uTime; varying float vH; varying vec3 vN; varying vec3 vV;
      float wave(vec2 p){
        return sin(p.x*.35+uTime*.9)*.6 + sin(p.y*.5+uTime*1.1)*.4 + sin((p.x+p.y)*.8+uTime*1.7)*.2;
      }
      void main(){
        vec3 p = position;
        float h = wave(p.xy);
        float e = .15;
        float dx = wave(p.xy+vec2(e,0.))-h;
        float dy = wave(p.xy+vec2(0.,e))-h;
        vN = normalMatrix * normalize(vec3(-dx/e,-dy/e,1.));
        p.z += h;
        vH = h;
        vec4 mv = modelViewMatrix*vec4(p,1.);
        vV = mv.xyz;
        gl_Position = projectionMatrix*mv;
      }`,
    fragmentShader: `
      varying float vH; varying vec3 vN; varying vec3 vV;
      void main(){
        vec3 n = normalize(vN);
        vec3 v = normalize(-vV);
        float fres = pow(1.-max(dot(n,v),0.),3.);
        vec3 deep = vec3(.01,.02,.12);
        vec3 shallow = vec3(.10,.26,.80);
        vec3 col = mix(deep,shallow,smoothstep(-.8,1.0,vH));
        vec3 horizon = vec3(.55,.32,1.0);
        col = mix(col,horizon,fres*.85);
        col += vec3(.65,.6,1.)*pow(max(dot(reflect(-v,n),normalize(vec3(-.2,.08,-1.))),0.),40.)*1.5;
        col += vec3(.7,.9,1.)*smoothstep(.75,1.05,vH)*.4;
        float d = length(vV);
        col = mix(col, vec3(.22,.12,.5), smoothstep(80.,440.,d)*.9);
        gl_FragColor = vec4(col,1.);
      }`,
  });
  const ocean = new THREE.Mesh(new THREE.PlaneGeometry(800, 800, 200, 200), oceanMat);
  ocean.rotation.x = -Math.PI / 2;
  scene.add(ocean);
  const wave = (x, y, t) => Math.sin(x * 0.35 + t * 0.9) * 0.6 + Math.sin(y * 0.5 + t * 1.1) * 0.4 + Math.sin((x + y) * 0.8 + t * 1.7) * 0.2;

  /* ---------- lights ---------- */
  scene.add(new THREE.HemisphereLight(0x8a9bff, 0x1a0b3a, 1.0));
  const sunLight = new THREE.DirectionalLight(0x9d8cff, 2.6);
  sunLight.position.set(-60, 30, -120);
  scene.add(sunLight);

  /* ---------- ship (original design) ---------- */
  const ship = new THREE.Group();
  const hullMat = new THREE.MeshStandardMaterial({ color: 0x2b2466, flatShading: true, roughness: 0.7 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x5b4fd6, flatShading: true, roughness: 0.6, emissive: 0x1a1460 });
  const sailMat = new THREE.MeshStandardMaterial({ color: 0xe6ecff, emissive: 0x2a3cff, emissiveIntensity: 0.35, roughness: 0.9, side: THREE.DoubleSide });

  const prof = new THREE.Shape();
  prof.moveTo(-3, 0.95);
  prof.lineTo(-2.3, -0.6);
  prof.lineTo(2.5, -0.6);
  prof.lineTo(3.9, 1.25);
  prof.lineTo(2.9, 0.95);
  const hullGeo = new THREE.ExtrudeGeometry(prof, { depth: 1.7, bevelEnabled: true, bevelSize: 0.1, bevelThickness: 0.1, bevelSegments: 1 });
  hullGeo.translate(0, 0, -0.85);
  ship.add(new THREE.Mesh(hullGeo, hullMat));

  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1, 1.4), trimMat);
  cabin.position.set(-1.9, 1.5, 0);
  ship.add(cabin);

  const mast = (x, h) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, h, 8), trimMat);
    m.position.set(x, 0.95 + h / 2, 0);
    ship.add(m);
  };
  mast(-0.1, 5.2);
  mast(1.9, 4.0);

  const sail = (x, y, w, h) => {
    const s = new THREE.Mesh(new THREE.BoxGeometry(0.05, h, w), sailMat);
    s.position.set(x, y, 0);
    s.rotation.y = 0.12;
    ship.add(s);
  };
  sail(-0.1, 3.6, 3.0, 2.8);
  sail(1.9, 3.1, 2.4, 2.2);

  const spr = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 2, 6), trimMat);
  spr.position.set(4.5, 1.9, 0);
  spr.rotation.z = -1.1;
  ship.add(spr);

  const fc = document.createElement('canvas');
  fc.width = 256; fc.height = 170;
  const f = fc.getContext('2d');
  f.fillStyle = '#070a22'; f.fillRect(0, 0, 256, 170);
  f.strokeStyle = '#8fd3ff'; f.lineWidth = 10; f.lineCap = 'round';
  f.beginPath(); f.moveTo(40, 30); f.lineTo(216, 140); f.moveTo(216, 30); f.lineTo(40, 140); f.stroke();
  f.fillStyle = '#7c3aed'; f.beginPath(); f.arc(128, 85, 52, 0, 7); f.fill();
  f.lineWidth = 6; f.strokeStyle = '#8fd3ff'; f.stroke();
  f.fillStyle = '#fff'; f.font = '900 70px sans-serif'; f.textAlign = 'center'; f.textBaseline = 'middle';
  f.fillText('A', 128, 90);
  const flag = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.12, 8, 1), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(fc), side: THREE.DoubleSide }));
  flag.position.set(0.8, 5.55, 0);
  ship.add(flag);

  const lantern = new THREE.PointLight(0x7fd8ff, 30, 16);
  lantern.position.set(1, 2.6, 1.3);
  ship.add(lantern);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 12), new THREE.MeshBasicMaterial({ color: 0xbfeaff }));
  bulb.position.copy(lantern.position);
  ship.add(bulb);
  scene.add(ship);

  /* ---------- floating crystals ---------- */
  const crystalGeo = new THREE.OctahedronGeometry(0.6);
  crystalGeo.scale(1, 1.6, 1);
  const crystalCols = [0x6ee7ff, 0x8b5cf6, 0xe879f9, 0x60a5fa];
  const coins = [];
  for (let i = 0; i < 24; i++) {
    const col = crystalCols[i % crystalCols.length];
    const c = new THREE.Mesh(crystalGeo, new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.7, flatShading: true, roughness: 0.3, metalness: 0.4 }));
    const side = Math.random() < 0.5 ? -1 : 1;
    c.position.set(side * (7 + Math.random() * 28), 2 + Math.random() * 11, 8 - Math.random() * 48);
    c.userData = { base: c.position.y, ph: Math.random() * 6, sp: 1 + Math.random() * 2 };
    coins.push(c);
    scene.add(c);
  }

  /* ---------- stardust ---------- */
  const dustN = 180;
  const ep = new Float32Array(dustN * 3);
  const ec = new Float32Array(dustN * 3);
  const ev = new Float32Array(dustN);
  const dustCols = [new THREE.Color(0x6ee7ff), new THREE.Color(0xa78bfa), new THREE.Color(0xf0abfc)];
  for (let i = 0; i < dustN; i++) {
    ep[i * 3] = (Math.random() - 0.5) * 70;
    ep[i * 3 + 1] = Math.random() * 30;
    ep[i * 3 + 2] = 14 - Math.random() * 60;
    ev[i] = 0.5 + Math.random() * 1.2;
    const c = dustCols[i % 3];
    ec[i * 3] = c.r; ec[i * 3 + 1] = c.g; ec[i * 3 + 2] = c.b;
  }
  const eg = new THREE.BufferGeometry();
  eg.setAttribute('position', new THREE.BufferAttribute(ep, 3));
  eg.setAttribute('color', new THREE.BufferAttribute(ec, 3));
  scene.add(
    new THREE.Points(
      eg,
      new THREE.PointsMaterial({ map: glowTexture('rgba(255,255,255,1)', 'rgba(255,255,255,0)'), vertexColors: true, size: 0.75, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })
    )
  );

  /* ---------- crash debris / splash ---------- */
  const debN = 320;
  const dp = new Float32Array(debN * 3);
  const dvel = new Float32Array(debN * 3);
  const dc = new Float32Array(debN * 3);
  const dgeo = new THREE.BufferGeometry();
  dgeo.setAttribute('position', new THREE.BufferAttribute(dp, 3));
  dgeo.setAttribute('color', new THREE.BufferAttribute(dc, 3));
  const dmat = new THREE.PointsMaterial({ map: glowTexture('rgba(255,255,255,1)', 'rgba(255,255,255,0)'), vertexColors: true, size: 1.1, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  const debris = new THREE.Points(dgeo, dmat);
  debris.frustumCulled = false;
  scene.add(debris);
  let debT0 = -1;
  const spawnDebris = () => {
    const cols = [new THREE.Color(0xffffff), new THREE.Color(0x6ee7ff), new THREE.Color(0xa78bfa), new THREE.Color(0x60a5fa)];
    for (let i = 0; i < debN; i++) {
      dp[i * 3] = (Math.random() - 0.5) * 3;
      dp[i * 3 + 1] = 3 + Math.random() * 3;
      dp[i * 3 + 2] = 16;
      const a = Math.random() * Math.PI * 2;
      const sp2 = 4 + Math.random() * 20;
      dvel[i * 3] = Math.cos(a) * sp2;
      dvel[i * 3 + 1] = Math.sin(a) * sp2 * 0.8 + 4;
      dvel[i * 3 + 2] = 6 + Math.random() * 18;
      const c = cols[i % 4];
      dc[i * 3] = c.r; dc[i * 3 + 1] = c.g; dc[i * 3 + 2] = c.b;
    }
    dgeo.attributes.position.needsUpdate = true;
    dgeo.attributes.color.needsUpdate = true;
    debT0 = clock.getElapsedTime();
  };

  /* ---------- camera / interaction ---------- */
  const base = new THREE.Vector3(0, 5.5, 22);
  let mx = 0, my = 0, shake = 0, scrollP = 0, fovKick = 0;
  addEventListener('pointermove', (e) => {
    mx = (e.clientX / innerWidth - 0.5) * 2;
    my = (e.clientY / innerHeight - 0.5) * 2;
  });
  addEventListener('amir:impact', () => (shake = Math.max(shake, 1)));
  addEventListener('scroll', () => {
    const max = document.documentElement.scrollHeight - innerHeight;
    scrollP = max > 0 ? Math.min(scrollY / max, 1) : 0;
  }, { passive: true });
  addEventListener('resize', () => {
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(innerWidth, innerHeight, false);
  });

  const clock = new THREE.Clock();
  const look = new THREE.Vector3();

  /* non-home pages: gentle dolly-in */
  let introStart = null;
  const introFrom = new THREE.Vector3(0, 1.4, 46);
  const cur = new THREE.Vector3().copy(crashMode ? base : introFrom);
  const startIntro = () => { if (introStart === null) introStart = clock.getElapsedTime(); };

  /* ---------- ship state machine ---------- */
  const REST_SCALE = 1.25;
  const FLY_DUR = 2.7;
  let state = crashMode ? 'wait' : 'rest'; // wait -> fly -> after -> rest
  let flyT0 = 0, afterT0 = 0;

  const startFlight = () => {
    if (state !== 'wait') return;
    state = 'fly';
    flyT0 = clock.getElapsedTime();
    window.dispatchEvent(new Event('amir:crash-fly'));
  };
  const skipCrash = () => {
    if (state === 'rest' || state === 'after') return;
    state = 'after';
    afterT0 = clock.getElapsedTime() - 1.6; // appear straight away
  };
  addEventListener('amir:ready', () => (crashMode ? setTimeout(startFlight, 600) : startIntro()));
  addEventListener('amir:crash-skip', skipCrash);
  setTimeout(() => (crashMode ? startFlight() : startIntro()), 4500);

  const easeOutBack = (x) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };

  function frame() {
    requestAnimationFrame(frame);
    if (document.hidden) return;
    const t = reduce ? 0 : clock.getElapsedTime();
    oceanMat.uniforms.uTime.value = t;
    skyMat.uniforms.uTime.value = t;

    /* resting spot */
    const aspect = innerWidth / innerHeight;
    const sx = aspect > 1 ? -13 : -4.5;
    const sz = -13;

    if (state === 'wait') {
      /* far on the horizon, waiting */
      ship.position.set(0, wave(0, 170, t) + 0.35, -170);
      ship.rotation.set(0, -Math.PI / 2, 0);
      ship.scale.setScalar(1.1);
    } else if (state === 'fly') {
      const p = clamp01((t - flyT0) / FLY_DUR);
      const e = Math.pow(p, 2.2);
      const z = -170 + (15 + 170) * e;
      ship.position.set(Math.sin(t * 2.4) * 0.5 * (1 - e), wave(0, -z, t) + 0.35 + 2.2 * e, z);
      ship.rotation.set(Math.sin(t * 5) * 0.03, -Math.PI / 2, Math.sin(t * 3.1) * 0.05 * (1 - e));
      ship.scale.setScalar(1.1 + 2.4 * e);
      shake = Math.max(shake, 0.1 + e * 0.9);
      fovKick = e * 10;
      if (p >= 1) {
        state = 'after';
        afterT0 = t;
        shake = 4;
        fovKick = 26;
        ship.visible = false;
        spawnDebris();
        window.dispatchEvent(new Event('amir:crash-hit'));
      }
    }
    if (state === 'after') {
      const dt = t - afterT0;
      if (dt > 1.6) {
        ship.visible = true;
        const k = clamp01((dt - 1.6) / 0.9);
        ship.scale.setScalar(Math.max(0.001, REST_SCALE * easeOutBack(k)));
        ship.rotation.y = 0.45;
        if (k >= 1) state = 'rest';
      }
    }
    if (state === 'after' || state === 'rest') {
      const ly = -sz;
      ship.position.set(sx, wave(sx, ly, t) + 0.35, sz);
      ship.rotation.z = Math.atan(wave(sx + 0.5, ly, t) - wave(sx - 0.5, ly, t)) * 0.7 + Math.sin(t * 0.7) * 0.02;
      ship.rotation.x = Math.atan(wave(sx, ly + 0.5, t) - wave(sx, ly - 0.5, t)) * 0.7;
      ship.rotation.y = 0.45 + Math.sin(t * 0.3) * 0.05;
      if (state === 'rest') ship.scale.setScalar(REST_SCALE);
    }
    flag.rotation.y = Math.sin(t * 4) * 0.25;
    lantern.intensity = 26 + Math.sin(t * 9) * 4;

    /* debris animation */
    if (debT0 >= 0) {
      const age = t - debT0;
      const dt = 1 / 60;
      for (let i = 0; i < debN; i++) {
        dp[i * 3] += dvel[i * 3] * dt;
        dp[i * 3 + 1] += dvel[i * 3 + 1] * dt;
        dp[i * 3 + 2] += dvel[i * 3 + 2] * dt;
        dvel[i * 3 + 1] -= 16 * dt;
      }
      dgeo.attributes.position.needsUpdate = true;
      dmat.opacity = clamp01(1 - age / 2.2);
      if (age > 2.3) { debT0 = -1; dmat.opacity = 0; }
    }

    coins.forEach((c) => {
      c.rotation.y += 0.02 * c.userData.sp;
      c.position.y = c.userData.base + Math.sin(t * c.userData.sp + c.userData.ph) * 0.7;
    });
    clouds.forEach((c) => {
      c.position.x += c.userData.speed * 0.03;
      if (c.position.x > 480) c.position.x = -480;
    });
    stars.rotation.y = t * 0.004;
    planet.rotation.y = t * 0.01;
    moon.rotation.y = t * 0.02;

    const arr = eg.attributes.position.array;
    for (let i = 0; i < dustN; i++) {
      arr[i * 3 + 1] += ev[i] * 0.02;
      arr[i * 3] += Math.sin(t + i) * 0.004;
      if (arr[i * 3 + 1] > 32) arr[i * 3 + 1] = 0;
    }
    eg.attributes.position.needsUpdate = true;

    /* camera */
    let target = base.clone();
    if (!crashMode && !reduce) {
      if (introStart !== null) {
        const p = Math.min((t - introStart) / 4.2, 1);
        target = introFrom.clone().lerp(base, 1 - Math.pow(1 - p, 3));
      } else {
        target = introFrom.clone();
      }
    }
    target.x += mx * 2.6;
    target.y += -my * 1.0 + scrollP * 5;
    shake *= 0.92;
    target.x += (Math.random() - 0.5) * shake * 0.5;
    target.y += (Math.random() - 0.5) * shake * 0.5;
    cur.lerp(target, 0.08);
    camera.position.copy(cur);
    look.set(0, 4.2 + scrollP * 7, -20);
    camera.lookAt(look);
    fovKick *= 0.92;
    const fov = 58 + fovKick;
    if (Math.abs(camera.fov - fov) > 0.01) { camera.fov = fov; camera.updateProjectionMatrix(); }

    renderer.render(scene, camera);
  }
  frame();
}
