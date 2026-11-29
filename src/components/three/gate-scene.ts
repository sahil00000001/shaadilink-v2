/**
 * The ShaadiLink gate — a real 3D doorway built from the product's own painted
 * opening layers (beyond · two doors · arch). Loaded on demand, never on the
 * critical path.
 *
 * Motion rules (from the Bang Motion brief):
 *  - every animated value is a pure function of the scene clock (no
 *    Math.random() in the render path; seeds are hashed once at build time)
 *  - petals and dust animate on the GPU: one draw call each, no per-frame
 *    matrix uploads
 *  - one special moment: the doors open, a gust pours petals out through the
 *    doorway; scroll then carries the camera through the arch
 */
import {
  AdditiveBlending, BoxGeometry, BufferAttribute, BufferGeometry, Color, DoubleSide, Group, InstancedBufferAttribute,
  InstancedBufferGeometry, LinearMipmapLinearFilter, Mesh, MeshBasicMaterial, PerspectiveCamera, PlaneGeometry, Points,
  Scene, ShaderMaterial, SRGBColorSpace, Texture, TextureLoader, WebGLRenderer,
} from 'three';

export const GATES = ['jugnu-parda', 'oud-darwaza', 'sunehri-phatak'] as const;
export type GateName = (typeof GATES)[number];
export type Quality = 'high' | 'low';

export interface GateScene {
  open(): void;
  prefetch(name: GateName): void;
  setGate(name: GateName): Promise<void>;
  setProgress(p: number): void;
  setActive(on: boolean): void;
  layout(): void;
  dispose(): void;
}

const ASPECT = 941 / 1672;
const H = 2; // gate height in world units
const W = H * ASPECT;
const FOV = 30;
const Z_BEYOND = -1.35;
const Z_DOOR = -0.03;
const Z_GLOW = -0.95;

/* ---------- deterministic helpers ---------- */
const hash = (n: number) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const easeOutExpo = (t: number) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t));
const easeInOutCubic = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeOutBack = (t: number) => { const c1 = 1.25, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };

type Tween = { start: number; dur: number; from: number; to: number; ease: (t: number) => number; set: (v: number) => void; done?: () => void };

/* ---------- petals (instanced, GPU-animated) ---------- */
const PETAL_VERT = /* glsl */ `
  attribute vec3 aSeed;     // base position in the volume
  attribute vec4 aParams;   // fall speed, phase, size, spin
  attribute vec3 aColor;
  uniform float uTime;
  uniform float uDrift;     // integrated gust (pushes petals toward the camera)
  uniform vec3 uBox;        // half extents
  uniform float uZMin;
  uniform float uZRange;
  uniform vec4 uPocket;     // NDC rect of the headline column: petals dim to 25% there
  varying vec2 vUv;
  varying vec3 vColor;
  varying float vLight;
  varying float vFade;

  mat3 rot(vec3 a){
    float cx=cos(a.x),sx=sin(a.x),cy=cos(a.y),sy=sin(a.y),cz=cos(a.z),sz=sin(a.z);
    return mat3(cy*cz, cy*sz, -sy,  sx*sy*cz-cx*sz, sx*sy*sz+cx*cz, sx*cy,  cx*sy*cz+sx*sz, cx*sy*sz-sx*cz, cx*cy);
  }
  void main(){
    vUv = uv;
    vColor = aColor;
    float t = uTime * aParams.x;
    vec3 p = aSeed;
    p.y = mod(aSeed.y + uBox.y - t * 0.16, uBox.y * 2.0) - uBox.y;
    p.x += sin(t * 1.4 + aParams.y) * 0.16 + sin(t * 0.37 + aParams.y * 2.0) * 0.08;
    p.z = mod(aSeed.z - uZMin + uDrift * (0.55 + aParams.y * 0.08), uZRange) + uZMin;
    // curl the petal and tumble it
    vec3 v = position * aParams.z;
    v.z += (uv.y - 0.5) * (uv.y - 0.5) * 0.08 * aParams.z;
    vec3 ang = vec3(t * aParams.w + aParams.y, t * 0.7 * aParams.w + aParams.y * 3.0, sin(t + aParams.y) * 0.6);
    mat3 r = rot(ang);
    vec3 n = r * vec3(0.0, 0.0, 1.0);
    vLight = 0.55 + 0.45 * abs(n.z);
    vFade = smoothstep(uZMin + uZRange, uZMin + uZRange - 0.8, p.z) * smoothstep(uBox.y, uBox.y - 0.3, abs(p.y));
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p + r * v, 1.0);
    vec2 ndc = gl_Position.xy / gl_Position.w;
    float inPocket = smoothstep(uPocket.x - 0.08, uPocket.x + 0.02, ndc.x) * smoothstep(uPocket.z + 0.08, uPocket.z - 0.02, ndc.x)
                   * smoothstep(uPocket.y - 0.08, uPocket.y + 0.02, ndc.y) * smoothstep(uPocket.w + 0.08, uPocket.w - 0.02, ndc.y);
    vFade *= 1.0 - 0.75 * inPocket;
  }
`;
const PETAL_FRAG = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vColor;
  varying float vLight;
  varying float vFade;
  uniform float uOpacity;
  void main(){
    vec2 q = vUv - vec2(0.5, 0.42);
    // teardrop silhouette: wide at the base, pointed at the tip
    float w = mix(0.46, 0.08, smoothstep(-0.42, 0.58, q.y));
    float d = abs(q.x) / w + pow(abs(q.y) * 1.65, 2.0);
    float a = 1.0 - smoothstep(0.82, 1.0, d);
    if (a < 0.02) discard;
    float vein = 1.0 - smoothstep(0.0, 0.035, abs(q.x)) * 0.12;
    vec3 c = mix(vColor * 0.72, vColor * 1.08, smoothstep(-0.4, 0.5, q.y)) * vein * vLight;
    gl_FragColor = vec4(c, a * uOpacity * vFade);
    #include <colorspace_fragment>
  }
`;

/* ---------- gold dust (rising) ---------- */
const DUST_VERT = /* glsl */ `
  attribute vec4 aParams; // speed, phase, size, twinkle
  uniform float uTime;
  uniform float uPixel;
  uniform vec3 uBox;
  varying float vAlpha;
  void main(){
    vec3 p = position;
    float t = uTime * aParams.x;
    p.y = mod(position.y + uBox.y + t * 0.07, uBox.y * 2.0) - uBox.y;
    p.x += sin(t * 0.9 + aParams.y) * 0.05;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = aParams.z * 0.0025 * uPixel / -mv.z;
    vAlpha = (0.35 + 0.65 * (0.5 + 0.5 * sin(uTime * aParams.w + aParams.y))) * smoothstep(uBox.y, uBox.y * 0.6, abs(p.y));
  }
`;
const DUST_FRAG = /* glsl */ `
  varying float vAlpha;
  uniform float uIntensity;
  void main(){
    vec2 c = gl_PointCoord - 0.5;
    float d = length(c);
    float a = smoothstep(0.5, 0.0, d);
    gl_FragColor = vec4(vec3(1.0, 0.82, 0.55) * a, a * vAlpha * uIntensity);
  }
`;

/* ---------- warm light behind the doors ---------- */
const GLOW_FRAG = /* glsl */ `
  varying vec2 vUv;
  uniform float uI;
  void main(){
    vec2 q = (vUv - vec2(0.5, 0.42)) * vec2(1.7, 1.0);
    float g = exp(-dot(q, q) * 5.0);
    vec3 c = mix(vec3(0.93, 0.36, 0.17), vec3(1.0, 0.78, 0.45), g);
    gl_FragColor = vec4(c * g * uI, g * uI);
  }
`;
const UV_VERT = /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`;

export async function createGateScene(opts: {
  canvas: HTMLCanvasElement;
  stage: HTMLElement;      // DOM box the gate must line up with (the poster)
  host: HTMLElement;       // element the canvas covers
  gate: GateName;
  quality: Quality;
  pocket?: () => DOMRect | null; // headline column: petals stay quiet behind the words
  onReady?: () => void;
}): Promise<GateScene> {
  const { canvas, stage, host, quality } = opts;
  const hi = quality === 'high';
  const renderer = new WebGLRenderer({ canvas, antialias: hi && window.devicePixelRatio < 2, alpha: true, powerPreference: 'high-performance' });
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.setClearColor(0x000000, 0);
  let dpr = Math.min(window.devicePixelRatio || 1, hi ? 1.75 : 1.25);
  renderer.setPixelRatio(dpr);

  const scene = new Scene();
  const camera = new PerspectiveCamera(FOV, 1, 0.05, 30);
  const gate = new Group();
  scene.add(gate);

  /* ---- textures ---- */
  const loader = new TextureLoader();
  const res = hi ? 1672 : 1024;
  const cache = new Map<string, Promise<Record<string, Texture>>>();
  const loadGate = (name: GateName) => {
    if (!cache.has(name)) {
      cache.set(name, Promise.all(['beyond', 'door-left', 'door-right', 'arch'].map((l) =>
        loader.loadAsync(`/media/gates/${name}/${l}-${res}.webp`).then((t) => {
          t.colorSpace = SRGBColorSpace;
          t.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
          t.minFilter = LinearMipmapLinearFilter;
          return [l, t] as const;
        }),
      )).then((pairs) => Object.fromEntries(pairs)));
    }
    return cache.get(name)!;
  };

  /* ---- gate meshes ---- */
  const TAN = Math.tan((FOV * Math.PI) / 360);
  const D = H / (2 * TAN); // nominal distance; layout() computes the real one

  const beyondMat = new MeshBasicMaterial();
  const beyond = new Mesh(new PlaneGeometry(W, H), beyondMat);
  beyond.position.z = Z_BEYOND;
  gate.add(beyond);

  const glowMat = new ShaderMaterial({ vertexShader: UV_VERT, fragmentShader: GLOW_FRAG, uniforms: { uI: { value: 0 } }, transparent: true, depthWrite: false, blending: AdditiveBlending });
  const glow = new Mesh(new PlaneGeometry(W * 1.6, H * 1.2), glowMat);
  glow.position.z = Z_GLOW;
  gate.add(glow);

  const dw = W / 2;
  const edgeMat = new MeshBasicMaterial({ color: new Color('#2a1a10') });
  const makeDoor = (side: -1 | 1) => {
    const pivot = new Group();
    pivot.position.set((side * W) / 2, 0, Z_DOOR);
    const front = new MeshBasicMaterial({ side: DoubleSide });
    const leaf = new Mesh(new PlaneGeometry(dw, H), front);
    leaf.position.x = (-side * dw) / 2;
    const edge = new Mesh(new BoxGeometry(0.03, H, 0.03), edgeMat);
    edge.position.set(-side * dw, 0, -0.016);
    pivot.add(leaf, edge);
    gate.add(pivot);
    return { pivot, mat: front, side };
  };
  const doorL = makeDoor(-1);
  const doorR = makeDoor(1);

  const archMat = new MeshBasicMaterial({ transparent: true, alphaTest: 0.02 });
  const arch = new Mesh(new PlaneGeometry(W, H), archMat);
  arch.position.z = 0.02;
  arch.renderOrder = 3;
  gate.add(arch);

  const applyGate = (t: Record<string, Texture>) => {
    beyondMat.map = t.beyond; doorL.mat.map = t['door-left']; doorR.mat.map = t['door-right']; archMat.map = t.arch;
    [beyondMat, doorL.mat, doorR.mat, archMat].forEach((m) => (m.needsUpdate = true));
  };

  /* ---- petals ---- */
  const PETALS = hi ? 150 : 56;
  const box = { x: 2.6, y: 1.7 };
  const zMin = Z_BEYOND + 0.15, zRange = D + 0.4 - zMin;
  const petalGeo = new InstancedBufferGeometry();
  const base = new PlaneGeometry(0.05, 0.075, 1, 4);
  petalGeo.index = base.index;
  petalGeo.setAttribute('position', base.getAttribute('position'));
  petalGeo.setAttribute('uv', base.getAttribute('uv'));
  const seed = new Float32Array(PETALS * 3), params = new Float32Array(PETALS * 4), col = new Float32Array(PETALS * 3);
  const palette = ['#e8a33d', '#a31634', '#e9a7a0', '#f4ecdd', '#f0b24a', '#c2334f'].map((c) => new Color(c));
  for (let i = 0; i < PETALS; i++) {
    // a third of the petals wait behind the doors: they pour out when it opens
    const behind = i % 3 === 0;
    seed[i * 3] = (hash(i + 1) * 2 - 1) * (behind ? W * 0.45 : box.x);
    seed[i * 3 + 1] = (hash(i + 2) * 2 - 1) * box.y;
    seed[i * 3 + 2] = behind ? Z_BEYOND + 0.2 + hash(i + 3) * 1.0 : zMin + hash(i + 3) * zRange;
    params[i * 4] = 0.55 + hash(i + 4) * 0.7;
    params[i * 4 + 1] = hash(i + 5) * 6.283;
    params[i * 4 + 2] = 0.7 + hash(i + 6) * 0.9;
    params[i * 4 + 3] = 0.4 + hash(i + 7) * 1.1;
    const c = palette[Math.floor(hash(i + 8) * palette.length)];
    col.set([c.r, c.g, c.b], i * 3);
  }
  petalGeo.setAttribute('aSeed', new InstancedBufferAttribute(seed, 3));
  petalGeo.setAttribute('aParams', new InstancedBufferAttribute(params, 4));
  petalGeo.setAttribute('aColor', new InstancedBufferAttribute(col, 3));
  petalGeo.instanceCount = PETALS;
  const petalMat = new ShaderMaterial({
    vertexShader: PETAL_VERT, fragmentShader: PETAL_FRAG, transparent: true, depthWrite: false, side: DoubleSide,
    uniforms: { uTime: { value: 0 }, uDrift: { value: 0 }, uBox: { value: [box.x, box.y, 0] }, uZMin: { value: zMin }, uZRange: { value: zRange }, uOpacity: { value: 0 }, uPocket: { value: new Float32Array([2, 2, 2, 2]) } },
  });
  const petals = new Mesh(petalGeo, petalMat);
  petals.frustumCulled = false;
  petals.renderOrder = 4;
  scene.add(petals);

  /* ---- dust ---- */
  const DUST = hi ? 220 : 90;
  const dustGeo = new BufferGeometry();
  const dp = new Float32Array(DUST * 3), dpar = new Float32Array(DUST * 4);
  for (let i = 0; i < DUST; i++) {
    dp[i * 3] = (hash(i + 101) * 2 - 1) * 3.2;
    dp[i * 3 + 1] = (hash(i + 102) * 2 - 1) * 1.9;
    dp[i * 3 + 2] = -1.6 + hash(i + 103) * 3.6;
    dpar.set([0.4 + hash(i + 104), hash(i + 105) * 6.283, 3 + hash(i + 106) * 7, 0.6 + hash(i + 107) * 2.4], i * 4);
  }
  dustGeo.setAttribute('position', new BufferAttribute(dp, 3));
  dustGeo.setAttribute('aParams', new BufferAttribute(dpar, 4));
  const dustMat = new ShaderMaterial({
    vertexShader: DUST_VERT, fragmentShader: DUST_FRAG, transparent: true, depthWrite: false, blending: AdditiveBlending,
    uniforms: { uTime: { value: 0 }, uPixel: { value: 1 }, uBox: { value: [3, 1.9, 0] }, uIntensity: { value: 0.55 } },
  });
  const dust = new Points(dustGeo, dustMat);
  dust.frustumCulled = false;
  dust.renderOrder = 5;
  scene.add(dust);

  /* ---- state ---- */
  let openAmt = 0;           // 0 closed → 1 open (doors)
  let glowAmt = 0;
  let gust = 0;              // gust strength; integrated into uDrift
  let drift = 0;
  let progress = 0;          // scroll push-through 0..1
  let dolly = 0;             // intro dolly (fraction of distance); 0 = matches the poster exactly
  const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
  let opened = false, openedAt = 0;
  const tweens: Tween[] = [];
  const t0 = performance.now();
  let now = 0;
  const tween = (tw: Omit<Tween, 'start'> & { delay?: number }) => tweens.push({ ...tw, start: now + (tw.delay ?? 0) });

  const setDoors = (v: number) => {
    openAmt = v;
    const a = v * 1.5; // ~86°: opened doors tuck behind the arch's pillars
    doorL.pivot.rotation.y = a;
    doorR.pivot.rotation.y = -a;
    // painted doors darken as they turn away from the lamp-light
    const shade = 1 - Math.min(0.55, Math.abs(Math.sin(a)) * 0.55);
    doorL.mat.color.setScalar(shade); doorR.mat.color.setScalar(shade);
  };

  /* ---- layout: line the gate up with the poster box ----
     Lens shift: the camera is centred on the gate (so the doors open
     symmetrically inside the arch), and setViewOffset slides the projection
     so the gate lands exactly on the poster's box in the canvas. Every layer
     is scaled by (dist - z) / dist so at rest the 3D frame is pixel-identical
     to the flat poster it replaces. */
  let dist = D;
  const pocket = new Float32Array([2, 2, 2, 2]); // NDC rect of the headline column (petals dim there)
  const layout = () => {
    const hr = host.getBoundingClientRect();
    const sr = stage.getBoundingClientRect();
    const hostW = Math.max(1, hr.width), hostH = Math.max(1, hr.height);
    renderer.setSize(hostW, hostH, false);
    const ox = sr.left + sr.width / 2 - (hr.left + hr.width / 2);
    const oy = sr.top + sr.height / 2 - (hr.top + hr.height / 2);
    const FW = hostW + 2 * Math.abs(ox), FH = hostH + 2 * Math.abs(oy);
    const k = H / Math.max(1, sr.height);          // world units per CSS px at the gate plane
    dist = (FH * k) / (2 * TAN);
    camera.aspect = FW / FH;
    camera.setViewOffset(FW, FH, Math.abs(ox) - ox, Math.abs(oy) - oy, hostW, hostH);
    camera.updateProjectionMatrix();
    const pr = opts.pocket?.();
    if (pr && pr.width > 0) {
      pocket[0] = ((pr.left - hr.left) / hostW) * 2 - 1;
      pocket[2] = ((pr.right - hr.left) / hostW) * 2 - 1;
      pocket[1] = 1 - ((pr.bottom - hr.top) / hostH) * 2;
      pocket[3] = 1 - ((pr.top - hr.top) / hostH) * 2;
    }
    const sAt = (z: number) => (dist - z) / dist;
    beyond.scale.setScalar(sAt(Z_BEYOND));
    glow.scale.setScalar(sAt(Z_GLOW));
    for (const d of [doorL, doorR]) {
      const s2 = sAt(Z_DOOR);
      d.pivot.scale.setScalar(s2);
      d.pivot.position.x = (d.side * W * s2) / 2;
    }
    arch.scale.setScalar(sAt(arch.position.z));
    dustMat.uniforms.uPixel.value = (FH * dpr) / (2 * TAN);
    petalMat.uniforms.uPocket.value = pocket;
  };

  /* ---- loop ---- */
  let raf = 0, active = true, frames = 0, slowFrames = 0, last = performance.now();
  const frame = () => {
    raf = 0;
    const ts = performance.now();
    const dt = Math.min(0.05, (ts - last) / 1000);
    last = ts;
    now = (ts - t0) / 1000;

    for (let i = tweens.length - 1; i >= 0; i--) {
      const tw = tweens[i];
      const p = clamp01((now - tw.start) / tw.dur);
      if (now < tw.start) continue;
      tw.set(tw.from + (tw.to - tw.from) * tw.ease(p));
      if (p >= 1) { tweens.splice(i, 1); tw.done?.(); }
    }

    // gust integrates into a drift distance (deterministic for a given timeline)
    drift += gust * dt;
    petalMat.uniforms.uDrift.value = drift;
    petalMat.uniforms.uTime.value = now;
    dustMat.uniforms.uTime.value = now;
    glowMat.uniforms.uI.value = glowAmt;

    pointer.x += (pointer.tx - pointer.x) * 0.05;
    pointer.y += (pointer.ty - pointer.y) * 0.05;
    const breathe = opened ? Math.sin((now - openedAt) * 0.35) * 0.012 : 0;
    const push = easeInOutCubic(progress);
    camera.position.set(
      pointer.x * 0.12 * (1 - push),
      pointer.y * 0.07 * (1 - push),
      dist * (1 + dolly + breathe) - push * (dist + 0.8),
    );

    renderer.render(scene, camera);

    // adaptive quality: if the first frames are slow, drop resolution
    frames++;
    if (frames < 90 && dt > 0.026) slowFrames++;
    if (frames === 90 && slowFrames > 30 && dpr > 1) { dpr = 1; renderer.setPixelRatio(1); layout(); petalGeo.instanceCount = Math.floor(PETALS / 2); }

    if (active) raf = requestAnimationFrame(frame);
  };

  const onPointer = (e: PointerEvent) => {
    pointer.tx = (e.clientX / window.innerWidth) * 2 - 1;
    pointer.ty = -((e.clientY / window.innerHeight) * 2 - 1);
  };
  window.addEventListener('pointermove', onPointer, { passive: true });

  /* ---- boot ---- */
  let current: GateName = opts.gate;
  let first: Record<string, Texture>;
  try { first = await loadGate(current); } catch (err) {
    window.removeEventListener('pointermove', onPointer);
    renderer.dispose();
    renderer.forceContextLoss();
    throw err;
  }
  applyGate(first);
  setDoors(0);
  layout();
  renderer.compile(scene, camera);
  frame();
  opts.onReady?.();
  // alternates are fetched on intent (hover/focus of a doorway thumbnail), never speculatively

  const api: GateScene = {
    open() {
      if (opened) return;
      opened = true;
      openedAt = now;
      // latch releases (doors ease toward the guest), then swing wide
      tween({ from: 0, to: -0.035, dur: 0.35, ease: easeInOutCubic, set: setDoors, delay: 0.15 });
      tween({ from: -0.035, to: 1, dur: 2.1, ease: easeOutExpo, set: setDoors, delay: 0.5 });
      tween({ from: 0, to: 1, dur: 1.1, ease: easeOutExpo, set: (v) => (glowAmt = v), delay: 0.55 });
      tween({ from: 1, to: 0.62, dur: 2.6, ease: easeInOutCubic, set: (v) => (glowAmt = v), delay: 1.7 });
      tween({ from: 0, to: 1, dur: 1.2, ease: easeOutExpo, set: (v) => (petalMat.uniforms.uOpacity.value = v), delay: 0.45 });
      tween({ from: 0, to: 1.6, dur: 0.6, ease: easeOutExpo, set: (v) => (gust = v), delay: 0.7 });
      tween({ from: 1.6, to: 0.06, dur: 3.2, ease: easeInOutCubic, set: (v) => (gust = v), delay: 1.3 });
      // the guest takes a step toward the doorway as it opens
      tween({ from: 0, to: -0.05, dur: 2.8, ease: easeOutBack, set: (v) => (dolly = v), delay: 0.5 });
      tween({ from: 0.55, to: 0.9, dur: 1.5, ease: easeOutExpo, set: (v) => (dustMat.uniforms.uIntensity.value = v), delay: 0.6 });
    },
    prefetch(name) { void loadGate(name); },
    async setGate(name) {
      if (name === current) return;
      const next = loadGate(name);
      await new Promise<void>((r) => tween({ from: openAmt, to: 0, dur: 0.9, ease: easeInOutCubic, set: setDoors, done: r }));
      tween({ from: glowAmt, to: 0.15, dur: 0.6, ease: easeInOutCubic, set: (v) => (glowAmt = v) });
      let tex: Record<string, Texture>;
      try { tex = await next; } catch (err) {
        // the new paintings didn't arrive: forget the failed load (so a retry fetches again) and reopen this gate
        cache.delete(name);
        tween({ from: 0, to: 1, dur: 1.4, ease: easeOutExpo, set: setDoors, delay: 0.1 });
        tween({ from: 0.15, to: 0.62, dur: 1.2, ease: easeOutExpo, set: (v) => (glowAmt = v), delay: 0.2 });
        if (!raf && active) raf = requestAnimationFrame(frame);
        throw err;
      }
      applyGate(tex);
      current = name;
      tween({ from: 0, to: 1, dur: 1.8, ease: easeOutExpo, set: setDoors, delay: 0.1 });
      tween({ from: 0.15, to: 0.62, dur: 1.4, ease: easeOutExpo, set: (v) => (glowAmt = v), delay: 0.2 });
      tween({ from: 0, to: 1.1, dur: 0.5, ease: easeOutExpo, set: (v) => (gust = v), delay: 0.3 });
      tween({ from: 1.1, to: 0.06, dur: 2.4, ease: easeInOutCubic, set: (v) => (gust = v), delay: 0.8 });
      if (!raf && active) raf = requestAnimationFrame(frame);
    },
    setProgress(p) {
      progress = clamp01(p);
      if (progress > 0.02 && !opened) api.open();
    },
    setActive(on) {
      if (on === active) return;
      active = on;
      if (on && !raf) { last = performance.now(); raf = requestAnimationFrame(frame); }
      if (!on && raf) { cancelAnimationFrame(raf); raf = 0; }
    },
    layout,
    dispose() {
      active = false;
      cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', onPointer);
      scene.traverse((o) => {
        const m = o as Mesh;
        m.geometry?.dispose?.();
        const mat = m.material as MeshBasicMaterial | MeshBasicMaterial[] | undefined;
        (Array.isArray(mat) ? mat : mat ? [mat] : []).forEach((x) => x.dispose());
      });
      base.dispose();
      cache.forEach((p) => p.then((t) => Object.values(t).forEach((x) => x.dispose())).catch(() => {}));
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
  return api;
}
