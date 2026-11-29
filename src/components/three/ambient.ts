/**
 * Ambient 3D — twenty small scenes placed through the home page, drawn by ONE WebGL renderer.
 *
 * Each scene owns a plain <canvas> inside the page, so it scrolls in perfect step with the DOM and
 * sits in the page's own stacking order (behind text, or over it with pointer-events off). The
 * shared renderer draws a scene into the corner of its buffer and the frame is copied into that
 * canvas. One GPU context for all twenty (browsers allow ~16), and:
 *  - nothing loads until the visitor's first scroll/touch (never competes with first paint)
 *  - a scene is built only when it comes near the viewport, one per frame (shaders compile ahead)
 *  - only scenes actually on screen render; the loop stops when none are near or the tab hides
 *  - soft, full-section scenes render at a lower pixel ratio; every canvas is size-capped
 *  - all motion is a function of the scene clock plus scroll (progress, velocity) and pointer
 */
import {
  ACESFilmicToneMapping, AdditiveBlending, AmbientLight, BufferAttribute, BufferGeometry, CanvasTexture, CatmullRomCurve3, CircleGeometry,
  Color, CylinderGeometry, DirectionalLight, DoubleSide, ExtrudeGeometry, Group, HemisphereLight, IcosahedronGeometry, InstancedMesh,
  LatheGeometry, LineCurve3, Material, Mesh, MeshBasicMaterial, MeshStandardMaterial, NormalBlending, Object3D, OctahedronGeometry,
  OrthographicCamera, Path, PerspectiveCamera, PlaneGeometry, PMREMGenerator, PointLight, Points, Scene, ShaderMaterial, Shape,
  ShapeGeometry, SphereGeometry, SRGBColorSpace, Texture, TorusGeometry, TubeGeometry, Vector2, Vector3, WebGLRenderer, type Camera,
} from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

export type AmbientKind =
  | 'motes' | 'rangoli' | 'diya' | 'petals' | 'thread' | 'arch' | 'bokeh' | 'seal' | 'plane' | 'glyphs'
  | 'lanterns' | 'toran' | 'lotus' | 'stars' | 'rings' | 'foil' | 'bells' | 'fireworks' | 'shower' | 'infinity';

type Frame = { t: number; dt: number; p: number; vel: number; px: number; py: number };
type Built = { scene: Scene; camera: Camera; update(f: Frame): void; resize(w: number, h: number, dpr: number): void };
type Kit = { hi: boolean; env(): Texture };

/* ------------------------------------------------------------------ palette */
const HEX = {
  gold: 0xe2c688, brass: 0xbb9a5b, crimson: 0xa31634, sindoor: 0xe0566c, marigold: 0xe8a33d, haldi: 0xf2b632,
  ivory: 0xfaf4e8, leaf: 0x6b7445, leafDark: 0x4a5130, terracotta: 0x9c4a2b, rose: 0xe891a6,
};
const C = (hex: number) => new Color(hex);

/* ------------------------------------------------------------------ helpers */
const hash = (n: number) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const wrap = (v: number, lo: number, hi: number) => { const r = hi - lo; return ((((v - lo) % r) + r) % r) + lo; };
const smooth = (a: number, b: number, v: number) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const easeOutBack = (t: number) => { const c1 = 1.4, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };
const dummy = new Object3D();

function persp(fov: number, z: number) {
  const c = new PerspectiveCamera(fov, 1, 0.05, 60);
  c.position.set(0, 0, z);
  return c;
}
/** half the visible height at distance d from a perspective camera */
const halfH = (c: PerspectiveCamera, d: number) => Math.tan((c.fov * Math.PI) / 360) * d;
function fitAspect(c: PerspectiveCamera, w: number, h: number) { c.aspect = w / h; c.updateProjectionMatrix(); }

/** fragment for soft round points: colour in linear space, written premultiplied */
const SOFT_FRAG = /* glsl */ `
  varying vec3 vColor; varying float vAlpha;
  uniform float uRing;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    float a = smoothstep(0.5, 0.0, d); a *= a;
    a = mix(a, smoothstep(0.5, 0.42, d) * (0.45 + 0.55 * smoothstep(0.2, 0.48, d)), uRing);
    a *= vAlpha;
    if (a < 0.003) discard;
    vec4 o = linearToOutputTexel(vec4(vColor, 1.0));
    gl_FragColor = vec4(o.rgb * a, a);
  }`;
function pointsMaterial(vert: string, uniforms: Record<string, { value: unknown }>, additive = true, ring = 0) {
  return new ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uPx: { value: 400 }, uRing: { value: ring }, ...uniforms },
    vertexShader: vert, fragmentShader: SOFT_FRAG,
    transparent: true, depthWrite: false, premultipliedAlpha: true, blending: additive ? AdditiveBlending : NormalBlending,
  });
}
/** point-size scale: pixels per world unit at distance 1 */
const pxScale = (c: PerspectiveCamera, hCss: number, dpr: number) => (hCss * dpr) / (2 * Math.tan((c.fov * Math.PI) / 360));

function attr(geo: BufferGeometry, name: string, data: Float32Array, size: number) { geo.setAttribute(name, new BufferAttribute(data, size)); }

/** A rose/marigold petal: cupped, tapered toward the base. Shared by three scenes. */
function petalGeometry(w = 0.17, h = 0.24) {
  const g = new PlaneGeometry(w, h, 4, 5);
  const p = g.attributes.position as BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i);
    const v = (y + h / 2) / h;
    const nx = x * (0.38 + 0.62 * Math.sin(Math.min(1, v * 1.15) * Math.PI * 0.62 + 0.25));
    p.setXYZ(i, nx, y, (nx * nx) * 7.5 - (v - 0.5) * (v - 0.5) * 0.12);
  }
  g.computeVertexNormals();
  return g;
}
function warmLights(scene: Scene, key = 1.5, sky = 0xfff4e0, ground = 0xc89070, hemi = 1.4) {
  scene.add(new HemisphereLight(sky, ground, hemi));
  const d = new DirectionalLight(0xffffff, key);
  d.position.set(1.5, 2.5, 3);
  scene.add(d);
  return d;
}
const metal = (k: Kit, hex: number, rough = 0.28) => new MeshStandardMaterial({ color: hex, metalness: 1, roughness: rough, envMap: k.env(), envMapIntensity: 1.15 });

/* ------------------------------------------------------------- 1. motes (hero) */
function motes(k: Kit): Built {
  const scene = new Scene(), camera = persp(40, 4);
  const N = k.hi ? 170 : 100;
  const pos = new Float32Array(N * 3), seed = new Float32Array(N), col = new Float32Array(N * 3);
  const pal = [C(HEX.gold), C(HEX.haldi), C(0xfff1d0), C(HEX.sindoor)];
  for (let i = 0; i < N; i++) {
    pos.set([hash(i) * 2 - 1, hash(i + 0.3), hash(i + 0.7) * 2 - 1], i * 3);
    seed[i] = hash(i + 1.9);
    const c = pal[hash(i + 5.1) > 0.92 ? 3 : Math.floor(hash(i + 2.2) * 3)];
    col.set([c.r, c.g, c.b], i * 3);
  }
  const geo = new BufferGeometry();
  attr(geo, 'position', pos, 3); attr(geo, 'aSeed', seed, 1); attr(geo, 'aColor', col, 3);
  const mat = pointsMaterial(/* glsl */ `
    attribute float aSeed; attribute vec3 aColor;
    uniform float uTime, uPx; uniform vec3 uBox;
    varying vec3 vColor; varying float vAlpha;
    void main() {
      float rise = fract(position.y + uTime * (0.03 + 0.05 * fract(aSeed * 7.13)));
      vec3 p = vec3(position.x * uBox.x + sin(uTime * 0.45 + aSeed * 31.0) * 0.18, (rise * 2.0 - 1.0) * uBox.y,
                    position.z * uBox.z + cos(uTime * 0.37 + aSeed * 17.0) * 0.12);
      vec4 mv = modelViewMatrix * vec4(p, 1.0);
      gl_Position = projectionMatrix * mv;
      float tw = 0.6 + 0.4 * sin(uTime * (1.3 + 2.0 * aSeed) + aSeed * 50.0);
      gl_PointSize = 0.05 * (0.45 + fract(aSeed * 3.7)) * uPx / -mv.z;
      vAlpha = tw * smoothstep(0.0, 0.15, rise) * smoothstep(1.0, 0.75, rise);
      vColor = aColor;
    }`, { uBox: { value: new Vector3(1, 1, 1) } });
  const pts = new Points(geo, mat);
  pts.frustumCulled = false;
  scene.add(pts);
  let clock = 0;
  return {
    scene, camera,
    update(f) {
      clock += f.dt * (1 + Math.min(2.5, Math.abs(f.vel) * 0.9)); // scrolling stirs them
      mat.uniforms.uTime.value = clock;
      camera.position.x = f.px * 0.15; camera.position.y = -f.py * 0.1;
    },
    resize(w, h, dpr) {
      fitAspect(camera, w, h);
      const hh = halfH(camera, 4);
      (mat.uniforms.uBox.value as Vector3).set(hh * camera.aspect * 1.05, hh * 1.05, 1);
      mat.uniforms.uPx.value = pxScale(camera, h, dpr);
    },
  };
}

/* ------------------------------------------------------- 2. rangoli (manifesto) */
function rangoli(k: Kit): Built {
  const scene = new Scene(), camera = persp(32, 6);
  const g = new Group();
  g.rotation.x = -Math.PI / 2;
  scene.add(g);
  const s = new Shape();
  s.moveTo(0, 0); s.bezierCurveTo(0.42, 0.28, 0.32, 0.78, 0, 1); s.bezierCurveTo(-0.32, 0.78, -0.42, 0.28, 0, 0);
  const rings = [
    { n: 8, r: 0.22, s: 0.42, c: HEX.crimson }, { n: 12, r: 0.6, s: 0.42, c: HEX.marigold }, { n: 16, r: 1.0, s: 0.4, c: HEX.ivory },
    { n: 20, r: 1.4, s: 0.38, c: HEX.sindoor }, { n: 28, r: 1.8, s: 0.33, c: HEX.haldi }, { n: 36, r: 2.16, s: 0.2, c: HEX.brass },
  ];
  const total = rings.reduce((a, r) => a + r.n, 0);
  const mesh = new InstancedMesh(new ShapeGeometry(s, 10), new MeshBasicMaterial({ side: DoubleSide, toneMapped: false }), total);
  let i = 0;
  for (const r of rings) for (let j = 0; j < r.n; j++) mesh.setColorAt(i++, C(r.c));
  g.add(mesh);
  const dots = new InstancedMesh(new CircleGeometry(0.035, 12), new MeshBasicMaterial({ color: HEX.ivory, toneMapped: false }), 48);
  g.add(dots);
  const core = new Mesh(new CircleGeometry(0.16, 40), new MeshBasicMaterial({ color: HEX.crimson, toneMapped: false }));
  const eye = new Mesh(new CircleGeometry(0.07, 24), new MeshBasicMaterial({ color: HEX.haldi, toneMapped: false }));
  core.position.z = 0.004; eye.position.z = 0.008;
  g.add(core, eye);
  let bloom = 0;
  return {
    scene, camera,
    update(f) {
      // the rangoli is drawn as the doorstep scrolls into view, then keeps a slow turn
      bloom += (smooth(0.05, 0.5, f.p) - bloom) * Math.min(1, f.dt * 2.5);
      let n = 0;
      rings.forEach((r, ri) => {
        const local = clamp01(bloom * 1.7 - ri * 0.13);
        const e = local <= 0 ? 0.0001 : easeOutBack(local);
        const dir = ri % 2 ? 1 : -1;
        const rot = f.t * 0.05 * dir + (1 - local) * 0.7 * dir;
        for (let j = 0; j < r.n; j++) {
          const a = (j / r.n) * Math.PI * 2 + rot + (ri % 2) * (Math.PI / r.n);
          dummy.position.set(Math.cos(a) * r.r, Math.sin(a) * r.r, ri * 0.002);
          dummy.rotation.set(0, 0, a - Math.PI / 2);
          dummy.scale.setScalar(r.s * Math.max(0.0001, e));
          dummy.updateMatrix();
          mesh.setMatrixAt(n++, dummy.matrix);
        }
      });
      mesh.instanceMatrix.needsUpdate = true;
      const d = clamp01(bloom * 1.6 - 0.75);
      for (let j = 0; j < 48; j++) {
        const a = (j / 48) * Math.PI * 2 - f.t * 0.03;
        dummy.position.set(Math.cos(a) * 2.5, Math.sin(a) * 2.5, 0);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.setScalar(Math.max(0.0001, d * (0.7 + 0.3 * Math.sin(f.t * 2 + j))));
        dummy.updateMatrix();
        dots.setMatrixAt(j, dummy.matrix);
      }
      dots.instanceMatrix.needsUpdate = true;
      core.scale.setScalar(Math.max(0.0001, clamp01(bloom * 3)));
      eye.scale.copy(core.scale);
      camera.position.x = f.px * 0.3;
      camera.lookAt(0, 0, 0);
    },
    resize(w, h) {
      fitAspect(camera, w, h);
      // keep the whole floor pattern (radius ~2.7) in frame at any width
      const dist = Math.max(6.3, 2.9 / (Math.tan((16 * Math.PI) / 180) * camera.aspect));
      camera.position.set(0, dist * 0.57, dist * 0.82);
      camera.lookAt(0, 0, 0);
    },
  };
}

/* --------------------------------------------------------- 3. diya (manifesto) */
function diya(k: Kit): Built {
  const scene = new Scene(), camera = persp(30, 3.6);
  camera.position.set(0, 1.35, 3.5);
  scene.add(new HemisphereLight(0x6a4a30, 0x120804, 0.7));
  const lamp = new Group();
  scene.add(lamp);
  const prof = [[0, 0], [0.35, 0], [0.6, 0.06], [0.78, 0.2], [0.85, 0.32], [0.8, 0.345], [0.72, 0.29], [0.5, 0.17], [0.001, 0.14]].map(([x, y]) => new Vector2(x, y));
  const bowlGeo = new LatheGeometry(prof, 72);
  const bp = bowlGeo.attributes.position as BufferAttribute;
  for (let i = 0; i < bp.count; i++) { // pinch a spout toward +x
    const x = bp.getX(i), y = bp.getY(i), z = bp.getZ(i);
    const ang = Math.atan2(z, x), sp = Math.exp(-ang * ang * 6);
    bp.setXYZ(i, x * (1 + sp * 0.42), y + sp * 0.06 * (y / 0.34), z * (1 - sp * 0.25));
  }
  bowlGeo.computeVertexNormals();
  const clay = new MeshStandardMaterial({ color: HEX.terracotta, roughness: 0.78, metalness: 0, side: DoubleSide });
  const bowl = new Mesh(bowlGeo, clay);
  const foot = new Mesh(new CylinderGeometry(0.3, 0.36, 0.08, 40), clay);
  foot.position.y = -0.04;
  const oil = new Mesh(new CircleGeometry(0.6, 48), new MeshStandardMaterial({ color: 0x5a2e0c, roughness: 0.15, metalness: 0.3 }));
  oil.rotation.x = -Math.PI / 2; oil.position.y = 0.27;
  const rim = new Mesh(new TorusGeometry(0.83, 0.012, 8, 96), metal(k, HEX.brass, 0.35));
  rim.rotation.x = Math.PI / 2; rim.position.y = 0.335;
  const wick = new Mesh(new CylinderGeometry(0.018, 0.022, 0.16, 8), new MeshStandardMaterial({ color: 0x2a1a10, roughness: 1 }));
  wick.position.set(0.98, 0.4, 0); wick.rotation.z = -0.5;
  lamp.add(bowl, foot, oil, rim, wick);
  const flameMat = new ShaderMaterial({
    uniforms: { uTime: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: /* glsl */ `
      uniform float uTime; varying vec2 vUv;
      void main() {
        float y = vUv.y, x = (vUv.x - 0.5) * 2.0;
        x -= (sin(uTime * 5.3 + y * 5.0) * 0.07 + sin(uTime * 11.7) * 0.03) * y;
        float w = 1.05 * pow(max(y, 0.0), 0.45) * (1.0 - y) * 1.65;
        float d = abs(x) / max(w, 0.001);
        float a = smoothstep(1.0, 0.55, d) * smoothstep(0.0, 0.06, y) * smoothstep(1.0, 0.8, y);
        float core = smoothstep(0.7, 0.0, d) * smoothstep(0.75, 0.05, y);
        vec3 c = mix(vec3(1.0, 0.42, 0.08), vec3(1.0, 0.88, 0.55), core);
        c = mix(c, vec3(0.35, 0.45, 1.0), smoothstep(0.18, 0.0, y) * 0.45);
        vec4 o = linearToOutputTexel(vec4(c, 1.0));
        gl_FragColor = vec4(o.rgb * a, a);
      }`,
    transparent: true, depthWrite: false, premultipliedAlpha: true, blending: AdditiveBlending,
  });
  const flame = new Mesh(new PlaneGeometry(0.3, 0.62), flameMat);
  const haloMat = new ShaderMaterial({
    uniforms: { uI: { value: 1 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float uI; varying vec2 vUv; void main(){ float d = length(vUv - 0.5) * 2.0; float a = pow(max(0.0, 1.0 - d), 2.4) * 0.55 * uI;
      vec4 o = linearToOutputTexel(vec4(1.0, 0.55, 0.18, 1.0)); gl_FragColor = vec4(o.rgb * a, a); }`,
    transparent: true, depthWrite: false, premultipliedAlpha: true, blending: AdditiveBlending,
  });
  const halo = new Mesh(new PlaneGeometry(1.8, 1.8), haloMat);
  const light = new PointLight(0xffa64a, 2.4, 5, 2);
  scene.add(flame, halo, light);
  const tip = new Vector3();
  return {
    scene, camera,
    update(f) {
      lamp.rotation.y = Math.sin(f.t * 0.3) * 0.55 - 0.25;
      wick.updateMatrixWorld(true);
      tip.set(0, 0.11, 0).applyMatrix4(wick.matrixWorld);
      const flick = 0.86 + 0.14 * Math.sin(f.t * 13.1) * Math.sin(f.t * 7.3 + 1.2);
      flame.position.set(tip.x, tip.y + 0.27, tip.z);
      flame.quaternion.copy(camera.quaternion);
      flame.scale.set(1, 0.92 + 0.12 * flick, 1);
      halo.position.copy(flame.position); halo.quaternion.copy(camera.quaternion);
      haloMat.uniforms.uI.value = flick;
      light.position.set(tip.x, tip.y + 0.3, tip.z);
      light.intensity = 2.2 * flick;
      flameMat.uniforms.uTime.value = f.t;
    },
    resize(w, h) {
      fitAspect(camera, w, h);
      camera.position.set(0, 1.35, 3.5 / Math.min(1, camera.aspect));
      camera.lookAt(0.25, 0.45, 0);
    },
  };
}

/* ---------------------------------------------------- 4 & 19. drifting petals */
function petalField(k: Kit, mode: 'drift' | 'fall'): Built {
  const scene = new Scene(), camera = persp(35, 5);
  warmLights(scene, 1.4);
  const N = mode === 'drift' ? (k.hi ? 34 : 22) : (k.hi ? 28 : 18);
  const pal = mode === 'drift' ? [HEX.sindoor, HEX.crimson, HEX.marigold, 0xf4c6cf] : [HEX.crimson, HEX.sindoor, HEX.marigold, HEX.rose];
  const mesh = new InstancedMesh(petalGeometry(), new MeshStandardMaterial({ side: DoubleSide, roughness: 0.55, metalness: 0 }), N);
  for (let i = 0; i < N; i++) mesh.setColorAt(i, C(pal[Math.floor(hash(i + 3.3) * pal.length)]));
  scene.add(mesh);
  let W = 3, H = 2, wind = 0;
  return {
    scene, camera,
    update(f) {
      wind += (0.22 + Math.abs(f.vel) * 0.9) * f.dt;
      for (let i = 0; i < N; i++) {
        const z = -1.6 + hash(i + 0.5) * 2.6;
        const depth = 5 - z, sw = W * depth / 5, sh = H * depth / 5;
        const ph = hash(i + 9.1) * 6.28;
        let x: number, y: number;
        if (mode === 'drift') {
          x = wrap(hash(i) * 2 * sw - sw - wind * (0.6 + hash(i + 1.1)), -sw - 0.3, sw + 0.3);
          y = wrap((hash(i + 2.7) * 2 - 1) * sh - f.t * 0.12 * (0.5 + hash(i + 4.4)), -sh - 0.3, sh + 0.3) + Math.sin(f.t * 0.8 + ph) * 0.12;
        } else {
          x = (hash(i) * 2 - 1) * sw + Math.sin(f.t * 0.7 + ph) * 0.35;
          y = wrap((hash(i + 2.7) * 2 - 1) * sh - (f.t * 0.28 + wind * 0.2) * (0.6 + hash(i + 4.4)), -sh - 0.3, sh + 0.3);
        }
        dummy.position.set(x, y, z);
        dummy.rotation.set(f.t * (0.6 + hash(i + 7)) + ph, f.t * (0.9 + hash(i + 8)) + ph * 2, f.t * 0.4 + ph);
        dummy.scale.setScalar(0.85 + hash(i + 6) * 0.6);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
    },
    resize(w, h) { fitAspect(camera, w, h); H = halfH(camera, 5); W = H * camera.aspect; },
  };
}

/* --------------------------------------------------------- 5. thread (band) */
const TUBE_VERT = /* glsl */ `
  uniform float uTime, uHalfW, uAmp, uPhase, uFreq;
  varying vec2 vUv;
  void main() {
    vec3 p = position;
    p.x *= uHalfW;
    float w = uv.x * 6.2831 * uFreq + uTime * 0.6 + uPhase;
    p.y += sin(w) * uAmp; p.z += cos(w) * uAmp * 0.8;
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }`;
const TUBE_FRAG = /* glsl */ `
  uniform vec3 uColor; uniform float uTime, uDraw, uGlint;
  varying vec2 vUv;
  void main() {
    if (vUv.x > uDraw) discard;
    float ring = cos((vUv.y - 0.3) * 6.2831) * 0.5 + 0.5;
    float g = exp(-pow((fract(vUv.x * 1.5 - uTime * 0.12) - 0.5) * 18.0, 2.0)) * uGlint;
    float tip = smoothstep(uDraw, uDraw - 0.01, vUv.x);
    vec3 c = uColor * (0.42 + 0.78 * ring) + vec3(1.0, 0.95, 0.8) * g * 0.9 * ring;
    vec4 o = linearToOutputTexel(vec4(c, 1.0));
    gl_FragColor = vec4(o.rgb, tip);
  }`;
function tubeMaterial(hex: number, extra: Record<string, { value: unknown }> = {}) {
  return new ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uHalfW: { value: 1 }, uAmp: { value: 0.3 }, uPhase: { value: 0 }, uFreq: { value: 2.2 }, uColor: { value: C(hex) }, uDraw: { value: 1.01 }, uGlint: { value: 1 }, ...extra },
    vertexShader: TUBE_VERT, fragmentShader: TUBE_FRAG, transparent: true,
  });
}
function thread(k: Kit): Built {
  const scene = new Scene(), camera = persp(30, 4);
  const line = new LineCurve3(new Vector3(-1, 0, 0), new Vector3(1, 0, 0));
  const gold = tubeMaterial(HEX.gold, { uAmp: { value: 0.34 } });
  const ivory = tubeMaterial(HEX.ivory, { uAmp: { value: 0.3 }, uPhase: { value: Math.PI }, uGlint: { value: 0.4 } });
  scene.add(new Mesh(new TubeGeometry(line, k.hi ? 260 : 180, 0.022, 8), gold), new Mesh(new TubeGeometry(line, k.hi ? 260 : 180, 0.013, 6), ivory));
  const beadMat = pointsMaterial(/* glsl */ `
    uniform float uTime, uPx; varying vec3 vColor; varying float vAlpha;
    void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv;
      gl_PointSize = 0.32 * uPx / -mv.z; vAlpha = 0.9; vColor = vec3(1.0, 0.82, 0.45); }`, {});
  const beadGeo = new BufferGeometry();
  attr(beadGeo, 'position', new Float32Array(3), 3);
  const bead = new Points(beadGeo, beadMat);
  bead.frustumCulled = false;
  scene.add(bead);
  let hw = 3, clock = 0;
  return {
    scene, camera,
    update(f) {
      clock += f.dt * (1 + Math.min(3, Math.abs(f.vel)));
      for (const m of [gold, ivory]) { m.uniforms.uTime.value = clock; m.uniforms.uHalfW.value = hw; }
      // a bright knot travels along the gold thread: one link, every ritual
      const u = (clock * 0.05) % 1;
      const w = u * 6.2831 * 2.2 + clock * 0.6;
      (beadGeo.attributes.position as BufferAttribute).setXYZ(0, (u * 2 - 1) * hw, Math.sin(w) * 0.34, Math.cos(w) * 0.34 * 0.8);
      beadGeo.attributes.position.needsUpdate = true;
    },
    resize(w, h, dpr) { fitAspect(camera, w, h); hw = halfH(camera, 4) * camera.aspect * 1.08; beadMat.uniforms.uPx.value = pxScale(camera, h, dpr); },
  };
}

/* ------------------------------------------------------ 6. arch (collection) */
function archShape(target: Shape | Path, sx: number, top: number, bottom: number) {
  target.moveTo(-sx, bottom); target.lineTo(-sx, 0.35);
  target.bezierCurveTo(-sx, 1.0 * (top / 1.62), -0.42 * sx, 1.12 * (top / 1.62), 0, top);
  target.bezierCurveTo(0.42 * sx, 1.12 * (top / 1.62), sx, 1.0 * (top / 1.62), sx, 0.35);
  target.lineTo(sx, bottom); target.lineTo(-sx, bottom);
}
function arch(k: Kit): Built {
  const scene = new Scene(), camera = persp(32, 6.2);
  scene.add(new AmbientLight(0xffffff, 0.25));
  const sweep = new DirectionalLight(0xfff0d0, 2.2);
  scene.add(sweep);
  const outer = new Shape(); archShape(outer, 1, 1.62, -1.5);
  const hole = new Path(); archShape(hole, 0.84, 1.4, -1.34);
  outer.holes.push(hole);
  const geo = new ExtrudeGeometry(outer, { depth: 0.14, bevelEnabled: true, bevelThickness: 0.035, bevelSize: 0.035, bevelSegments: 3, curveSegments: 36 });
  geo.center();
  const gold = metal(k, HEX.gold, 0.26);
  const g = new Group();
  g.add(new Mesh(geo, gold));
  const finial = new Mesh(new SphereGeometry(0.075, 20, 14), gold);
  finial.position.set(0, 1.66, 0);
  const chain = new Mesh(new CylinderGeometry(0.006, 0.006, 0.9, 6), gold);
  const lampGlass = new Mesh(new SphereGeometry(0.09, 20, 14), new MeshBasicMaterial({ color: 0xffd38a, toneMapped: false }));
  const swing = new Group();
  swing.position.set(0, 1.28, 0);
  chain.position.y = -0.45; lampGlass.position.y = -0.95;
  swing.add(chain, lampGlass);
  const glowMat = new ShaderMaterial({
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec2 vUv; void main(){ float d = length((vUv - 0.5) * vec2(1.0, 0.75)) * 2.0; float a = pow(max(0.0, 1.0 - d), 2.0) * 0.35;
      vec4 o = linearToOutputTexel(vec4(1.0, 0.62, 0.25, 1.0)); gl_FragColor = vec4(o.rgb * a, a); }`,
    transparent: true, depthWrite: false, premultipliedAlpha: true, blending: AdditiveBlending,
  });
  const glow = new Mesh(new PlaneGeometry(2.6, 3.4), glowMat);
  glow.position.z = -0.25;
  g.add(finial, swing, glow);
  scene.add(g);
  return {
    scene, camera,
    update(f) {
      g.rotation.y = Math.sin(f.t * 0.35) * 0.45 + f.px * 0.25;
      g.rotation.x = -f.py * 0.08;
      swing.rotation.z = Math.sin(f.t * 1.4) * 0.05 + f.vel * 0.04;
      sweep.position.set(Math.sin(f.t * 0.5) * 4, 2, 3);
    },
    resize(w, h) { fitAspect(camera, w, h); camera.position.z = 6.2 / Math.min(1, camera.aspect / 0.72); },
  };
}

/* ------------------------------------------------- 7 & 14. bokeh / stars fields */
function field(k: Kit, kind: 'bokeh' | 'stars'): Built {
  const scene = new Scene(), camera = persp(40, 5);
  const N = kind === 'bokeh' ? (k.hi ? 56 : 34) : (k.hi ? 230 : 140);
  const pos = new Float32Array(N * 3), seed = new Float32Array(N), col = new Float32Array(N * 3);
  const pal = kind === 'bokeh' ? [C(HEX.gold), C(HEX.haldi), C(HEX.sindoor), C(0xffe2b0)] : [C(0xfff6e6), C(HEX.gold), C(0xdfe6ff)];
  for (let i = 0; i < N; i++) {
    pos.set([hash(i) * 2 - 1, hash(i + 0.4) * 2 - 1, kind === 'bokeh' ? -2.5 + hash(i + 0.8) * 4 : -1 + hash(i + 0.8) * 0.6], i * 3);
    seed[i] = hash(i + 7.7);
    const c = pal[Math.floor(hash(i + 3.9) * pal.length)];
    col.set([c.r, c.g, c.b], i * 3);
  }
  const geo = new BufferGeometry();
  attr(geo, 'position', pos, 3); attr(geo, 'aSeed', seed, 1); attr(geo, 'aColor', col, 3);
  const mat = pointsMaterial(/* glsl */ `
    attribute float aSeed; attribute vec3 aColor;
    uniform float uTime, uPx, uSize, uAlpha, uScroll; uniform vec3 uBox;
    varying vec3 vColor; varying float vAlpha;
    void main() {
      vec3 p = position * uBox;
      p.x += sin(uTime * 0.11 + aSeed * 40.0) * 0.35;
      p.y += cos(uTime * 0.09 + aSeed * 23.0) * 0.25 + uScroll * (position.z + 3.0) * 0.35;
      vec4 mv = modelViewMatrix * vec4(p, 1.0);
      gl_Position = projectionMatrix * mv;
      float tw = 0.55 + 0.45 * sin(uTime * (0.6 + aSeed * 2.4) + aSeed * 60.0);
      gl_PointSize = uSize * (0.35 + aSeed) * uPx / -mv.z;
      vAlpha = uAlpha * tw;
      vColor = aColor;
    }`, { uBox: { value: new Vector3(1, 1, 1) }, uSize: { value: kind === 'bokeh' ? 0.42 : 0.03 }, uAlpha: { value: kind === 'bokeh' ? 0.2 : 0.95 }, uScroll: { value: 0 } }, true, kind === 'bokeh' ? 1 : 0);
  const pts = new Points(geo, mat);
  pts.frustumCulled = false;
  scene.add(pts);
  let moon: ShaderMaterial | null = null;
  let moonMesh: Mesh | null = null;
  if (kind === 'stars') {
    moon = new ShaderMaterial({
      uniforms: { uTime: { value: 0 } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: /* glsl */ `uniform float uTime; varying vec2 vUv;
        void main(){ vec2 p = (vUv - 0.5) * 2.0; float r = length(p);
          float disc = smoothstep(0.42, 0.40, r); float cut = smoothstep(0.38, 0.36, length(p - vec2(0.17, 0.09)));
          float body = disc * (1.0 - cut);
          float glow = pow(max(0.0, 1.0 - r), 3.0) * 0.35 * (0.9 + 0.1 * sin(uTime));
          float a = clamp(body + glow, 0.0, 1.0);
          vec4 o = linearToOutputTexel(vec4(mix(vec3(1.0, 0.85, 0.55), vec3(1.0, 0.97, 0.9), body), 1.0));
          gl_FragColor = vec4(o.rgb * a, a); }`,
      transparent: true, depthWrite: false, premultipliedAlpha: true, blending: AdditiveBlending,
    });
    moonMesh = new Mesh(new PlaneGeometry(1.6, 1.6), moon);
    scene.add(moonMesh);
  }
  return {
    scene, camera,
    update(f) {
      mat.uniforms.uTime.value = f.t;
      mat.uniforms.uScroll.value = (f.p - 0.5) * 1.4;
      if (moon) moon.uniforms.uTime.value = f.t;
      camera.position.x = f.px * 0.2;
    },
    resize(w, h, dpr) {
      fitAspect(camera, w, h);
      const hh = halfH(camera, 5);
      (mat.uniforms.uBox.value as Vector3).set(hh * camera.aspect * 1.15, hh * 1.1, 1);
      mat.uniforms.uPx.value = pxScale(camera, h, dpr);
      if (moonMesh) { moonMesh.position.set(hh * camera.aspect * 0.72, hh * 0.25, -0.5); moonMesh.scale.setScalar(Math.min(1, hh * 0.9)); }
    },
  };
}

/* ------------------------------------------------------------ 8. seal (album) */
function seal(k: Kit): Built {
  const scene = new Scene(), camera = persp(30, 4.6);
  scene.add(new HemisphereLight(0xfff0e0, 0x402018, 0.9));
  const key = new DirectionalLight(0xffe8d0, 2.4);
  key.position.set(2, 3, 4);
  scene.add(key);
  const cv = document.createElement('canvas');
  cv.width = cv.height = 512;
  const x = cv.getContext('2d')!;
  x.fillStyle = '#7a7a7a'; x.fillRect(0, 0, 512, 512);
  x.strokeStyle = '#d6d6d6'; x.lineWidth = 16; x.beginPath(); x.arc(256, 256, 214, 0, Math.PI * 2); x.stroke();
  x.strokeStyle = '#555'; x.lineWidth = 6; x.beginPath(); x.arc(256, 256, 188, 0, Math.PI * 2); x.stroke();
  x.fillStyle = '#e4e4e4';
  for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; x.beginPath(); x.arc(256 + Math.cos(a) * 201, 256 + Math.sin(a) * 201, 5, 0, Math.PI * 2); x.fill(); }
  x.font = '400 200px "Instrument Serif", Georgia, serif';
  x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText('SL', 256, 268);
  const bump = new CanvasTexture(cv);
  const geo = new CylinderGeometry(1, 1.03, 0.22, 96, 1);
  const gp = geo.attributes.position as BufferAttribute;
  for (let i = 0; i < gp.count; i++) { // poured wax: an uneven edge
    const px = gp.getX(i), pz = gp.getZ(i), r = Math.hypot(px, pz);
    if (r < 0.9) continue;
    const a = Math.atan2(pz, px);
    const f = 1 + 0.035 * Math.sin(a * 5 + 1) + 0.02 * Math.sin(a * 11 + 2) + 0.012 * Math.sin(a * 23);
    gp.setX(i, px * f); gp.setZ(i, pz * f);
  }
  geo.computeVertexNormals();
  const wax = new MeshStandardMaterial({ color: HEX.crimson, roughness: 0.4, metalness: 0.05 });
  const face = new MeshStandardMaterial({ color: HEX.crimson, roughness: 0.34, metalness: 0.08, bumpMap: bump, bumpScale: 3 });
  const disc = new Mesh(geo, [wax, face, wax]);
  const g = new Group();
  g.add(disc);
  scene.add(g);
  return {
    scene, camera,
    update(f) {
      g.rotation.set(Math.PI / 2 * 0.8 + Math.sin(f.t * 0.7) * 0.07 - f.py * 0.1, Math.sin(f.t * 0.45) * 0.25 + f.px * 0.3, Math.sin(f.t * 0.5) * 0.12 + f.p * 0.9);
    },
    resize(w, h) { fitAspect(camera, w, h); camera.position.z = 4.6 / Math.min(1, camera.aspect); },
  };
}

/* ---------------------------------------------------------- 9. plane (album) */
function plane(k: Kit): Built {
  const scene = new Scene(), camera = persp(35, 6);
  warmLights(scene, 1.8, 0xffffff, 0xb08a60, 1.1);
  const v = [0, 0, 1.2, -0.9, 0.05, -0.6, 0, 0.08, -0.5, 0.9, 0.05, -0.6, 0, -0.25, -0.55];
  const idx = [0, 1, 2, 0, 2, 3, 0, 2, 4];
  const pos: number[] = [];
  for (const i of idx) pos.push(v[i * 3], v[i * 3 + 1], v[i * 3 + 2]);
  const geo = new BufferGeometry();
  geo.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  geo.computeVertexNormals();
  const craft = new Mesh(geo, new MeshStandardMaterial({ color: 0xfffaf0, roughness: 0.75, side: DoubleSide, flatShading: true }));
  craft.scale.setScalar(0.36);
  scene.add(craft);
  const T = k.hi ? 42 : 28;
  const trailGeo = new BufferGeometry();
  attr(trailGeo, 'position', new Float32Array(T * 3), 3);
  const ages = new Float32Array(T);
  for (let i = 0; i < T; i++) ages[i] = i / T;
  attr(trailGeo, 'aAge', ages, 1);
  const trailMat = pointsMaterial(/* glsl */ `
    attribute float aAge; uniform float uPx; varying vec3 vColor; varying float vAlpha;
    void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv;
      gl_PointSize = 0.05 * (1.0 - aAge * 0.6) * uPx / -mv.z; vAlpha = (1.0 - aAge) * 0.85; vColor = vec3(0.62, 0.45, 0.18); }`, {}, false);
  const trail = new Points(trailGeo, trailMat);
  trail.frustumCulled = false;
  scene.add(trail);
  let X = 2, Y = 1;
  const at = (t: number, out: Vector3) => { const a = t * 0.32; return out.set(Math.sin(a) * X, Math.sin(2 * a) * Y * 0.5 + Math.sin(a * 0.5) * 0.15, Math.cos(a) * 0.9); };
  const p0 = new Vector3(), p1 = new Vector3(), tp = new Vector3();
  return {
    scene, camera,
    update(f) {
      at(f.t, p0); at(f.t + 0.05, p1);
      craft.position.copy(p0);
      craft.lookAt(p1);
      craft.rotateZ(-Math.cos(f.t * 0.32) * 0.55);
      const pa = trailGeo.attributes.position as BufferAttribute;
      for (let i = 0; i < T; i++) { at(f.t - 0.08 - i * 0.07, tp); pa.setXYZ(i, tp.x, tp.y, tp.z); }
      pa.needsUpdate = true;
    },
    resize(w, h, dpr) { fitAspect(camera, w, h); const hh = halfH(camera, 6); X = hh * camera.aspect * 0.72; Y = hh * 0.9; trailMat.uniforms.uPx.value = pxScale(camera, h, dpr); },
  };
}

/* --------------------------------------------------------- 10. glyphs (lang) */
const WORDS = [
  { t: 'शुभ विवाह', f: '"Noto Serif Devanagari","Nirmala UI","Kohinoor Devanagari",serif' },
  { t: 'શુભ લગ્ન', f: '"Noto Serif Gujarati","Nirmala UI","Gujarati Sangam MN",serif' },
  { t: 'শুভ বিবাহ', f: '"Noto Serif Bengali","Nirmala UI","Bangla Sangam MN",serif' },
  { t: 'திருமணம்', f: '"Noto Serif Tamil","Nirmala UI","Tamil Sangam MN",serif' },
  { t: 'शुभमंगल', f: '"Noto Serif Devanagari","Nirmala UI","Kohinoor Devanagari",serif' },
  { t: 'ਅਨੰਦ ਕਾਰਜ', f: '"Noto Sans Gurmukhi","Nirmala UI","Gurmukhi MN",sans-serif' },
  { t: 'نکاح', f: '"Noto Nastaliq Urdu","Noto Naskh Arabic","Segoe UI","Geeza Pro",serif' },
  { t: 'Welcome', f: '"Instrument Serif",Georgia,serif' },
];
function glyphs(k: Kit): Built {
  const scene = new Scene(), camera = persp(32, 7);
  camera.position.set(0, 1.1, 7);
  camera.lookAt(0, 0, 0);
  const cv = document.createElement('canvas');
  cv.width = 1024; cv.height = 512;
  const x = cv.getContext('2d')!;
  x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff';
  WORDS.forEach((w, i) => { x.font = `400 66px ${w.f}`; x.fillText(w.t, (i % 2) * 512 + 256, Math.floor(i / 2) * 128 + 68, 480); });
  const atlas = new CanvasTexture(cv);
  atlas.colorSpace = SRGBColorSpace;
  const geo = new PlaneGeometry(1.6, 0.4);
  const items = WORDS.map((_, i) => {
    const t = atlas.clone();
    t.needsUpdate = true;
    t.repeat.set(0.5, 0.25); t.offset.set((i % 2) * 0.5, 0.75 - Math.floor(i / 2) * 0.25);
    const m = new MeshBasicMaterial({ map: t, color: i % 3 ? HEX.gold : HEX.ivory, transparent: true, depthWrite: false, toneMapped: false });
    const mesh = new Mesh(geo, m);
    scene.add(mesh);
    return { mesh, m };
  });
  let R = 2.4;
  return {
    scene, camera,
    update(f) {
      items.forEach(({ mesh, m }, i) => {
        const a = (i / items.length) * Math.PI * 2 + f.t * 0.16 + f.p * 1.2;
        mesh.position.set(Math.sin(a) * R, Math.sin(a * 2 + f.t * 0.3) * 0.12, Math.cos(a) * R * 0.55);
        mesh.quaternion.copy(camera.quaternion);
        const front = (Math.cos(a) + 1) / 2;
        m.opacity = 0.06 + 0.6 * front * front;
        mesh.scale.setScalar(0.75 + 0.35 * front);
      });
    },
    resize(w, h) { fitAspect(camera, w, h); R = Math.min(2.6, halfH(camera, 7) * camera.aspect * 0.78); },
  };
}

/* ------------------------------------------------------ 11. lanterns (features) */
function lanterns(k: Kit): Built {
  const scene = new Scene(), camera = persp(40, 6);
  const N = k.hi ? 16 : 10;
  const body = new CylinderGeometry(0.1, 0.075, 0.2, 10, 3, true);
  const cols: number[] = [];
  const bp = body.attributes.position as BufferAttribute;
  const top = C(0xc2461c), bottom = C(0xffd27a);
  for (let i = 0; i < bp.count; i++) { const t = (bp.getY(i) + 0.1) / 0.2; const c = bottom.clone().lerp(top, t); cols.push(c.r, c.g, c.b); }
  body.setAttribute('color', new BufferAttribute(new Float32Array(cols), 3));
  const mesh = new InstancedMesh(body, new MeshBasicMaterial({ vertexColors: true, side: DoubleSide, toneMapped: false, transparent: true, opacity: 0.92 }), N);
  scene.add(mesh);
  const glowGeo = new BufferGeometry();
  attr(glowGeo, 'position', new Float32Array(N * 3), 3);
  const glowMat = pointsMaterial(/* glsl */ `
    uniform float uPx; varying vec3 vColor; varying float vAlpha;
    void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv;
      gl_PointSize = 0.9 * uPx / -mv.z; vAlpha = 0.45; vColor = vec3(1.0, 0.55, 0.18); }`, {});
  const glow = new Points(glowGeo, glowMat);
  glow.frustumCulled = false;
  scene.add(glow);
  let W = 3, H = 2;
  return {
    scene, camera,
    update(f) {
      const gp = glowGeo.attributes.position as BufferAttribute;
      for (let i = 0; i < N; i++) {
        const z = -3 + hash(i + 0.2) * 4.5, depth = 6 - z, sh = H * depth / 6, sw = W * depth / 6;
        const y = wrap((hash(i + 1.3) * 2 - 1) * sh + f.t * (0.08 + hash(i + 2.1) * 0.07) + f.p * 0.8, -sh - 0.3, sh + 0.3);
        const xx = (hash(i) * 2 - 1) * sw + Math.sin(f.t * 0.3 + i) * 0.15;
        dummy.position.set(xx, y, z);
        dummy.rotation.set(Math.sin(f.t * 0.7 + i) * 0.08, f.t * 0.2 + i, Math.cos(f.t * 0.6 + i) * 0.08);
        dummy.scale.setScalar(0.9 + hash(i + 5) * 0.5);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
        gp.setXYZ(i, xx, y - 0.04, z);
      }
      mesh.instanceMatrix.needsUpdate = true;
      gp.needsUpdate = true;
    },
    resize(w, h, dpr) { fitAspect(camera, w, h); H = halfH(camera, 6); W = H * camera.aspect; glowMat.uniforms.uPx.value = pxScale(camera, h, dpr); },
  };
}

/* ------------------------------------------------------ 12. toran (traditions) */
function toran(k: Kit): Built {
  const scene = new Scene(), camera = persp(30, 5);
  warmLights(scene, 1.6, 0xfff4e0, 0xa07048, 1.2);
  const bloomGeo = new IcosahedronGeometry(0.085, 1);
  const bg = bloomGeo.attributes.position as BufferAttribute;
  for (let i = 0; i < bg.count; i++) { const s = 1 + (hash(Math.round(bg.getX(i) * 97 + bg.getY(i) * 57 + bg.getZ(i) * 31)) - 0.5) * 0.35; bg.setXYZ(i, bg.getX(i) * s, bg.getY(i) * s, bg.getZ(i) * s); }
  bloomGeo.computeVertexNormals();
  const MAXB = 90;
  const blooms = new InstancedMesh(bloomGeo, new MeshStandardMaterial({ roughness: 0.85, flatShading: true }), MAXB);
  for (let i = 0; i < MAXB; i++) blooms.setColorAt(i, C(i % 3 === 2 ? HEX.haldi : i % 2 ? 0xd9771a : HEX.marigold));
  const leafShape = new Shape();
  leafShape.moveTo(0, 0); leafShape.bezierCurveTo(0.07, -0.08, 0.06, -0.24, 0, -0.32); leafShape.bezierCurveTo(-0.06, -0.24, -0.07, -0.08, 0, 0);
  const MAXL = 24;
  const leaves = new InstancedMesh(new ShapeGeometry(leafShape, 6), new MeshStandardMaterial({ side: DoubleSide, roughness: 0.7 }), MAXL);
  for (let i = 0; i < MAXL; i++) leaves.setColorAt(i, C(i % 2 ? HEX.leaf : HEX.leafDark));
  scene.add(blooms, leaves);
  let W = 3, topY = 0.6, swing = 0, swingV = 0, nb = 0, nl = 0;
  return {
    scene, camera,
    update(f) {
      // a damped swing, kicked by scroll speed
      swingV += (-14 * swing - 2.2 * swingV + f.vel * 3) * f.dt;
      swing += swingV * f.dt;
      const swags = 3, span = (2 * W) / swags, sag = 0.42;
      let b = 0;
      for (let s = 0; s < swags && b < MAXB; s++) {
        const per = Math.min(Math.floor(MAXB / swags), Math.round(span / 0.12));
        for (let j = 1; j < per && b < MAXB; j++) {
          const u = j / per, x0 = -W + s * span + u * span, wgt = 4 * u * (1 - u);
          const y = topY - sag * wgt + Math.sin(f.t * 1.1 + x0 * 1.7) * 0.015 * wgt;
          dummy.position.set(x0 + swing * 0.08 * wgt, y, Math.sin(f.t * 0.9 + x0) * 0.04 * wgt);
          dummy.rotation.set(f.t * 0.1 + j, j * 1.3, 0);
          dummy.scale.setScalar(0.9 + hash(b) * 0.3);
          dummy.updateMatrix();
          blooms.setMatrixAt(b++, dummy.matrix);
        }
      }
      nb = b; blooms.count = nb;
      let l = 0;
      for (let s = 0; s <= swags && l < MAXL; s++) {
        const xj = -W + s * span;
        for (let q = 0; q < 5 && l < MAXL; q++) {
          dummy.position.set(xj + (q - 2) * 0.045, topY + 0.01, 0.02 * q);
          dummy.rotation.set(0, 0, (q - 2) * 0.32 + Math.sin(f.t * 1.4 + s + q) * 0.06 + swing * 0.3);
          dummy.scale.setScalar(1.15);
          dummy.updateMatrix();
          leaves.setMatrixAt(l++, dummy.matrix);
        }
      }
      nl = l; leaves.count = nl;
      blooms.instanceMatrix.needsUpdate = true; leaves.instanceMatrix.needsUpdate = true;
    },
    resize(w, h) { fitAspect(camera, w, h); const hh = halfH(camera, 5); W = hh * camera.aspect * 1.02; topY = hh * 0.92; },
  };
}

/* ------------------------------------------------------ 13. lotus (traditions) */
function lotus(k: Kit): Built {
  const scene = new Scene(), camera = persp(32, 3.4);
  scene.add(new HemisphereLight(0xfff6ee, 0x6a8f80, 1.3));
  const key = new DirectionalLight(0xffffff, 1.6);
  key.position.set(1, 3, 2);
  scene.add(key);
  const petal = new PlaneGeometry(0.42, 1, 6, 10);
  petal.translate(0, 0.5, 0);
  const pp = petal.attributes.position as BufferAttribute;
  const cols: number[] = [];
  const base = C(0xfff4ec), tipC = C(HEX.rose);
  for (let i = 0; i < pp.count; i++) {
    const x = pp.getX(i), y = pp.getY(i), u = x / 0.21;
    const nx = x * (0.22 + 0.78 * Math.sin(Math.min(1, y) * Math.PI * 0.92));
    pp.setXYZ(i, nx, y, u * u * 0.1 + y * y * 0.22);
    const c = base.clone().lerp(tipC, Math.pow(y, 1.6));
    cols.push(c.r, c.g, c.b);
  }
  petal.setAttribute('color', new BufferAttribute(new Float32Array(cols), 3));
  petal.computeVertexNormals();
  const layers = [{ n: 6, tilt: 0.28, s: 0.78, off: 0 }, { n: 8, tilt: 0.62, s: 0.95, off: Math.PI / 8 }, { n: 10, tilt: 1.02, s: 1.02, off: 0 }];
  const total = layers.reduce((a, l) => a + l.n, 0);
  const flower = new InstancedMesh(petal, new MeshStandardMaterial({ vertexColors: true, side: DoubleSide, roughness: 0.6 }), total);
  const pod = new Mesh(new CylinderGeometry(0.15, 0.11, 0.12, 24), new MeshStandardMaterial({ color: 0xc9b24a, roughness: 0.7 }));
  pod.position.y = 0.12;
  const g = new Group();
  g.add(flower, pod);
  const padShape = new Shape();
  padShape.absarc(0, 0, 0.75, 0.25, Math.PI * 2 - 0.05, false); padShape.lineTo(0, 0);
  const pad = new Mesh(new ShapeGeometry(padShape, 40), new MeshStandardMaterial({ color: 0x4f6b3a, roughness: 0.6, side: DoubleSide }));
  pad.rotation.x = -Math.PI / 2; pad.position.set(-0.9, -0.02, -0.3);
  const waterMat = new ShaderMaterial({
    uniforms: { uTime: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: /* glsl */ `uniform float uTime; varying vec2 vUv;
      void main(){ float r = length(vUv - 0.5) * 2.0; float ring = 0.5 + 0.5 * sin(r * 26.0 - uTime * 1.6);
        float a = ring * smoothstep(1.0, 0.2, r) * 0.22;
        vec4 o = linearToOutputTexel(vec4(0.42, 0.64, 0.62, 1.0)); gl_FragColor = vec4(o.rgb * a, a); }`,
    transparent: true, depthWrite: false, premultipliedAlpha: true,
  });
  const water = new Mesh(new PlaneGeometry(4, 4), waterMat);
  water.rotation.x = -Math.PI / 2; water.position.y = -0.03;
  scene.add(water, pad, g);
  let open = 0;
  return {
    scene, camera,
    update(f) {
      open += ((0.55 + 0.45 * smooth(0.15, 0.6, f.p)) - open) * Math.min(1, f.dt * 2);
      const breathe = 1 + Math.sin(f.t * 0.9) * 0.04;
      let n = 0;
      layers.forEach((l) => {
        for (let j = 0; j < l.n; j++) {
          const a = (j / l.n) * Math.PI * 2 + l.off;
          dummy.position.set(0, 0.06, 0);
          dummy.rotation.set(l.tilt * open * breathe, a, 0, 'YXZ');
          dummy.scale.setScalar(l.s * 0.62);
          dummy.updateMatrix();
          flower.setMatrixAt(n++, dummy.matrix);
        }
      });
      flower.instanceMatrix.needsUpdate = true;
      g.rotation.y = f.t * 0.12;
      g.position.y = Math.sin(f.t * 0.8) * 0.02;
      waterMat.uniforms.uTime.value = f.t;
    },
    resize(w, h) { fitAspect(camera, w, h); const d = 3.4 / Math.min(1, camera.aspect); camera.position.set(0, d * 0.5, d * 0.9); camera.lookAt(0, 0.3, 0); },
  };
}

/* --------------------------------------------------------- 15. rings (pricing) */
function rings(k: Kit): Built {
  const scene = new Scene(), camera = persp(30, 5);
  const key = new DirectionalLight(0xfff2d8, 2);
  key.position.set(2, 3, 4);
  scene.add(key, new AmbientLight(0xffffff, 0.2));
  const gold = metal(k, 0xd9b25f, 0.2);
  const torus = new TorusGeometry(0.62, 0.075, 40, 160);
  const a = new Mesh(torus, gold), b = new Mesh(torus, gold);
  a.position.x = -0.32; b.position.x = 0.32;
  a.rotation.y = 0.5; b.rotation.y = -0.5; b.rotation.x = Math.PI / 2 * 0.9;
  const gem = new Mesh(new OctahedronGeometry(0.12), new MeshStandardMaterial({ color: 0xffffff, metalness: 0.1, roughness: 0.02, envMap: k.env(), envMapIntensity: 3, flatShading: true }));
  gem.scale.y = 1.3;
  gem.position.set(0, 0.68, 0);
  a.add(gem);
  const g = new Group();
  g.add(a, b);
  scene.add(g);
  return {
    scene, camera,
    update(f) {
      g.rotation.y = f.t * 0.35 + f.px * 0.4;
      g.rotation.x = Math.sin(f.t * 0.5) * 0.2 - f.py * 0.15;
      gem.rotation.y = f.t * 1.2;
    },
    resize(w, h) { fitAspect(camera, w, h); camera.position.z = 5 / Math.min(1, camera.aspect / 1.1); },
  };
}

/* --------------------------------------------------------- 16. foil (pricing) */
function foil(k: Kit): Built {
  const scene = new Scene();
  const camera = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const mat = new ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uAspect: { value: 1 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: /* glsl */ `uniform float uTime, uAspect; varying vec2 vUv;
      float quatrefoil(vec2 p) {
        float d = min(min(length(p - vec2(0.25, 0.0)), length(p + vec2(0.25, 0.0))), min(length(p - vec2(0.0, 0.25)), length(p + vec2(0.0, 0.25))));
        return d - 0.25;
      }
      void main(){
        vec2 uv = vUv * vec2(uAspect, 1.0) * 5.0;
        vec2 cell = fract(uv) - 0.5;
        float line = smoothstep(0.03, 0.0, abs(quatrefoil(cell)));
        float diag = vUv.x * uAspect * 0.6 + vUv.y;
        float sheen = exp(-pow((diag - mod(uTime * 0.22, 3.2) + 0.6) * 5.0, 2.0));
        float a = line * (0.07 + 0.42 * sheen) + sheen * 0.05;
        vec4 o = linearToOutputTexel(vec4(1.0, 0.82, 0.5, 1.0));
        gl_FragColor = vec4(o.rgb * a, a);
      }`,
    transparent: true, depthWrite: false, premultipliedAlpha: true, blending: AdditiveBlending,
  });
  scene.add(new Mesh(new PlaneGeometry(2, 2), mat));
  return {
    scene, camera,
    update(f) { mat.uniforms.uTime.value = f.t + f.p * 2; },
    resize(w, h) { mat.uniforms.uAspect.value = w / h; },
  };
}

/* ------------------------------------------------------------- 17. bells (faq) */
function bells(k: Kit): Built {
  const scene = new Scene(), camera = persp(30, 5);
  const key = new DirectionalLight(0xfff0d8, 1.8);
  key.position.set(2, 2, 4);
  scene.add(key, new AmbientLight(0xffffff, 0.35));
  const prof = [[0.001, 0.6], [0.1, 0.59], [0.17, 0.52], [0.2, 0.4], [0.23, 0.25], [0.29, 0.12], [0.38, 0.03], [0.42, 0], [0.4, -0.012]].map(([x, y]) => new Vector2(x, y));
  const bellGeo = new LatheGeometry(prof, 48);
  const brass = metal(k, HEX.brass, 0.32);
  brass.side = DoubleSide;
  const cord = new MeshStandardMaterial({ color: HEX.crimson, roughness: 0.8 });
  const N = 5;
  const items = Array.from({ length: N }, (_, i) => {
    const L = 0.55 + hash(i + 0.3) * 0.5;
    const pivot = new Group();
    const rope = new Mesh(new CylinderGeometry(0.008, 0.008, L, 6), cord);
    rope.position.y = -L / 2;
    const bell = new Mesh(bellGeo, brass);
    bell.position.y = -L - 0.62;
    const loop = new Mesh(new TorusGeometry(0.05, 0.014, 8, 20), brass);
    loop.position.y = -L - 0.0;
    const clap = new Mesh(new SphereGeometry(0.055, 12, 10), brass);
    clap.position.y = -L - 0.62 - 0.02;
    const s = 0.55 + hash(i + 2.2) * 0.25;
    bell.scale.setScalar(s); clap.scale.setScalar(s);
    pivot.add(rope, loop, bell, clap);
    scene.add(pivot);
    return { pivot, L: L + 0.62 * s, th: 0, om: 0, ph: hash(i + 4) * 6.28, gain: 0.6 + hash(i + 5) * 0.6 };
  });
  let W = 2, top = 1;
  return {
    scene, camera,
    update(f) {
      items.forEach((b, i) => {
        // a pendulum: gravity, damping, a push from scroll speed, a breath of idle sway
        const acc = -(9.8 / (b.L * 2.2)) * Math.sin(b.th) - 1.1 * b.om + f.vel * 2.4 * b.gain + Math.sin(f.t * 0.9 + b.ph) * 0.12;
        b.om += acc * f.dt;
        b.th = Math.max(-0.7, Math.min(0.7, b.th + b.om * f.dt));
        b.pivot.position.set(-W + (i + 0.5) * (2 * W / N), top, 0);
        b.pivot.rotation.z = b.th;
      });
    },
    resize(w, h) { fitAspect(camera, w, h); const hh = halfH(camera, 5); W = hh * camera.aspect * 0.92; top = hh * 1.02; },
  };
}

/* ------------------------------------------------------- 18. fireworks (finale) */
function fireworks(k: Kit): Built {
  const scene = new Scene(), camera = persp(40, 6);
  const B = k.hi ? 4 : 3, M = k.hi ? 120 : 80, PERIOD = 3.4;
  const pal = [[HEX.gold, 0xfff1d0], [HEX.sindoor, HEX.gold], [HEX.haldi, 0xffffff], [HEX.gold, HEX.rose]];
  const geo = new BufferGeometry();
  const dir = new Float32Array(M * 3), seed = new Float32Array(M);
  for (let i = 0; i < M; i++) {
    const u = hash(i + 0.1) * 2 - 1, th = hash(i + 0.6) * Math.PI * 2, r = Math.sqrt(1 - u * u);
    dir.set([r * Math.cos(th), u, r * Math.sin(th)], i * 3);
    seed[i] = hash(i + 3.3);
  }
  attr(geo, 'position', dir, 3); attr(geo, 'aSeed', seed, 1);
  const bursts = Array.from({ length: B }, (_, bi) => {
    const mat = pointsMaterial(/* glsl */ `
      attribute float aSeed; uniform float uAge, uPx; uniform vec3 uOrigin, uC1, uC2;
      varying vec3 vColor; varying float vAlpha;
      void main(){
        float k = 1.7, age = uAge;
        vec3 p = uOrigin + position * (0.9 + 0.5 * aSeed) * (1.0 - exp(-k * age)) / k * 1.6 + vec3(0.0, -0.28, 0.0) * age * age;
        vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv;
        float life = 1.0 - smoothstep(0.7, 2.6, age + aSeed * 0.5);
        gl_PointSize = 0.075 * (0.6 + aSeed) * (0.35 + 0.65 * life) * uPx / -mv.z;
        vAlpha = life * smoothstep(0.0, 0.08, age) * (0.65 + 0.35 * sin(age * 22.0 + aSeed * 30.0));
        vColor = mix(uC1, uC2, aSeed);
      }`, { uAge: { value: 99 }, uOrigin: { value: new Vector3() }, uC1: { value: C(HEX.gold) }, uC2: { value: C(0xffffff) } });
    const pts = new Points(geo, mat);
    pts.frustumCulled = false;
    scene.add(pts);
    return { mat, cycle: -1, bi };
  });
  let W = 3, H = 2;
  return {
    scene, camera,
    update(f) {
      for (const b of bursts) {
        const tt = f.t + (b.bi * PERIOD) / B;
        const cycle = Math.floor(tt / PERIOD);
        if (cycle !== b.cycle) {
          b.cycle = cycle;
          const s = cycle * 7.13 + b.bi * 3.7;
          (b.mat.uniforms.uOrigin.value as Vector3).set((hash(s) * 2 - 1) * W * 0.75, H * (0.1 + hash(s + 1) * 0.55), -hash(s + 2) * 1.5);
          const [c1, c2] = pal[Math.floor(hash(s + 3) * pal.length)];
          (b.mat.uniforms.uC1.value as Color).copy(C(c1)); (b.mat.uniforms.uC2.value as Color).copy(C(c2));
        }
        b.mat.uniforms.uAge.value = tt - cycle * PERIOD;
      }
    },
    resize(w, h, dpr) {
      fitAspect(camera, w, h); H = halfH(camera, 6); W = H * camera.aspect;
      for (const b of bursts) b.mat.uniforms.uPx.value = pxScale(camera, h, dpr);
    },
  };
}

/* -------------------------------------------------------- 20. infinity (finale) */
function infinity(k: Kit): Built {
  const scene = new Scene(), camera = persp(30, 6);
  const strand = (phase: number) => {
    const pts: Vector3[] = [];
    const a = 1.55, n = 360;
    for (let i = 0; i < n; i++) {
      const s = (i / n) * Math.PI * 2;
      const d = 1 + Math.sin(s) ** 2;
      const x = (a * Math.cos(s)) / d, y = (a * Math.sin(s) * Math.cos(s)) / d;
      const s2 = s + 0.001, d2 = 1 + Math.sin(s2) ** 2;
      const tx = (a * Math.cos(s2)) / d2 - x, ty = (a * Math.sin(s2) * Math.cos(s2)) / d2 - y;
      const tl = Math.hypot(tx, ty) || 1;
      const nx = -ty / tl, ny = tx / tl, tw = s * 6 + phase;
      pts.push(new Vector3(x + nx * Math.cos(tw) * 0.07, y + ny * Math.cos(tw) * 0.07, Math.sin(tw) * 0.07));
    }
    return new CatmullRomCurve3(pts, true);
  };
  const mk = (phase: number, hex: number, r: number) => {
    const m = new ShaderMaterial({
      uniforms: { uTime: { value: 0 }, uColor: { value: C(hex) }, uDraw: { value: 0 }, uGlint: { value: 1 } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: TUBE_FRAG, transparent: true,
    });
    scene.add(new Mesh(new TubeGeometry(strand(phase), k.hi ? 640 : 420, r, 8, true), m));
    return m;
  };
  const a = mk(0, HEX.gold, 0.03), b = mk(Math.PI, 0xe8b4a0, 0.022);
  let drawn = 0;
  return {
    scene, camera,
    update(f) {
      // two strands draw themselves into one knot as the finale arrives, then a light runs round it
      drawn = Math.max(drawn, smooth(0.08, 0.5, f.p));
      for (const m of [a, b]) { m.uniforms.uDraw.value = drawn * 1.01; m.uniforms.uTime.value = f.t; }
      scene.rotation.y = Math.sin(f.t * 0.4) * 0.25 + f.px * 0.2;
    },
    resize(w, h) { fitAspect(camera, w, h); camera.position.z = 6 / Math.min(1, camera.aspect / 2.2); },
  };
}

/* ---------------------------------------------------------------- registry */
const BUILD: Record<AmbientKind, (k: Kit) => Built> = {
  motes, rangoli, diya, petals: (k) => petalField(k, 'drift'), thread, arch, bokeh: (k) => field(k, 'bokeh'), seal, plane, glyphs,
  lanterns, toran, lotus, stars: (k) => field(k, 'stars'), rings, foil, bells, fireworks, shower: (k) => petalField(k, 'fall'), infinity,
};
/** soft, full-section scenes don't need a high pixel ratio */
const SOFT: Partial<Record<AmbientKind, number>> = { motes: 1.25, bokeh: 1, stars: 1.25, lanterns: 1, petals: 1.5, shower: 1.5, foil: 1.25, fireworks: 1.25 };
const MAX_SIDE = 2048;
/** full-section backdrops: a screen-sized canvas that sticks while its section scrolls past, instead of
    a section-tall one (2000+ px) redrawn every frame */
const TALL = new Set<AmbientKind>(['bokeh', 'lanterns']);

type View = { el: HTMLElement; kind: AmbientKind; canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D; b: Built | null; near: boolean; w: number; h: number; on: boolean };

export function startAmbient(hosts: HTMLElement[], opts: { hi: boolean }): () => void {
  const DPR = Math.min(window.devicePixelRatio || 1, opts.hi ? 2 : 1.5);
  const gl = new WebGLRenderer({ antialias: opts.hi, alpha: true, premultipliedAlpha: true, powerPreference: 'low-power' });
  gl.setPixelRatio(1);
  gl.setClearColor(0x000000, 0);
  gl.outputColorSpace = SRGBColorSpace;
  gl.toneMapping = ACESFilmicToneMapping;
  let bw = 1, bh = 1;
  gl.setSize(1, 1, false);

  let envTex: Texture | null = null;
  const kit: Kit = {
    hi: opts.hi,
    env() {
      if (!envTex) {
        const pm = new PMREMGenerator(gl);
        envTex = pm.fromScene(new RoomEnvironment(), 0.04).texture;
        pm.dispose();
      }
      return envTex;
    },
  };

  const views: View[] = hosts.flatMap((el) => {
    const kind = el.dataset.v3d as AmbientKind;
    if (!BUILD[kind]) return [];
    const canvas = document.createElement('canvas');
    canvas.className = TALL.has(kind) ? 'v3d__c v3d__c--sticky' : 'v3d__c';
    const ctx = canvas.getContext('2d');
    if (!ctx) return [];
    el.appendChild(canvas);
    return [{ el, kind, canvas, ctx, b: null, near: false, w: 0, h: 0, on: false }];
  });
  const byEl = new Map(views.map((v) => [v.el, v]));
  const size = (v: View) => {
    if (!v.b || v.w < 2 || v.h < 2) return;
    const h = TALL.has(v.kind) ? Math.min(v.h, window.innerHeight) : v.h;
    if (TALL.has(v.kind)) v.canvas.style.height = `${h}px`;
    const d = Math.min(DPR, SOFT[v.kind] ?? DPR, MAX_SIDE / Math.max(1, v.w), MAX_SIDE / Math.max(1, h));
    v.canvas.width = Math.max(1, Math.round(v.w * d));
    v.canvas.height = Math.max(1, Math.round(h * d));
    v.b.resize(v.w, h, d);
  };
  const onResize = () => views.forEach(size);
  window.addEventListener('resize', onResize);

  const ro = new ResizeObserver((es) => es.forEach((e) => {
    const v = byEl.get(e.target as HTMLElement);
    if (!v) return;
    v.w = e.contentRect.width; v.h = e.contentRect.height;
    size(v);
  }));
  const io = new IntersectionObserver((es) => {
    es.forEach((e) => { const v = byEl.get(e.target as HTMLElement); if (v) v.near = e.isIntersecting; });
    kick();
  }, { rootMargin: '60% 0px' });
  views.forEach((v) => { ro.observe(v.el); io.observe(v.el); });

  let raf = 0, last = performance.now(), clock = 0, lastY = window.scrollY, vel = 0;
  const ptr = { x: 0, y: 0, tx: 0, ty: 0 };
  const onPointer = (e: PointerEvent) => { if (e.pointerType === 'mouse') { ptr.tx = (e.clientX / window.innerWidth) * 2 - 1; ptr.ty = (e.clientY / window.innerHeight) * 2 - 1; } };
  window.addEventListener('pointermove', onPointer, { passive: true });
  const onVis = () => kick();
  document.addEventListener('visibilitychange', onVis);

  function kick() { if (!raf && !document.hidden && views.some((v) => v.near)) { last = performance.now(); raf = requestAnimationFrame(loop); } }

  function loop(now: number) {
    raf = 0;
    const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
    last = now; clock += dt;
    const y = window.scrollY;
    vel += (((y - lastY) / dt) / 1000 - vel) * Math.min(1, dt * 6);
    lastY = y;
    ptr.x += (ptr.tx - ptr.x) * Math.min(1, dt * 3); ptr.y += (ptr.ty - ptr.y) * Math.min(1, dt * 3);
    const vh = window.innerHeight;
    let builtOne = false, any = false;
    for (const v of views) {
      if (!v.near) continue;
      any = true;
      if (!v.b) {
        if (builtOne || v.w < 2 || v.h < 2) continue;
        // build ahead of arrival (compiling its shaders now), one scene per frame
        v.b = BUILD[v.kind](kit);
        size(v);
        gl.compile(v.b.scene, v.b.camera);
        builtOne = true;
        continue;
      }
      const r = v.el.getBoundingClientRect();
      if (r.bottom <= 0 || r.top >= vh || r.width < 2 || r.height < 2) continue;
      const p = clamp01((vh - r.top) / (vh + r.height));
      v.b.update({ t: clock, dt, p, vel, px: ptr.x, py: ptr.y });
      const W = v.canvas.width, H = v.canvas.height;
      if (W > bw || H > bh) { bw = Math.max(bw, W); bh = Math.max(bh, H); gl.setSize(bw, bh, false); }
      gl.setViewport(0, 0, W, H);
      gl.setScissor(0, 0, W, H);
      gl.setScissorTest(true);
      gl.render(v.b.scene, v.b.camera);
      v.ctx.clearRect(0, 0, W, H);
      v.ctx.drawImage(gl.domElement, 0, bh - H, W, H, 0, 0, W, H);
      if (!v.on) { v.on = true; v.canvas.classList.add('is-on'); }
    }
    if (any && !document.hidden) raf = requestAnimationFrame(loop);
  }
  kick();

  return () => {
    cancelAnimationFrame(raf);
    ro.disconnect(); io.disconnect();
    window.removeEventListener('pointermove', onPointer);
    window.removeEventListener('resize', onResize);
    document.removeEventListener('visibilitychange', onVis);
    for (const v of views) {
      v.canvas.remove();
      v.b?.scene.traverse((o) => {
        const m = o as Mesh;
        m.geometry?.dispose?.();
        const mats = (Array.isArray(m.material) ? m.material : m.material ? [m.material] : []) as Material[];
        mats.forEach((mat) => {
          Object.values(mat).forEach((val) => { if (val instanceof Texture) val.dispose(); });
          mat.dispose();
        });
      });
    }
    envTex?.dispose();
    gl.dispose();
    gl.forceContextLoss();
  };
}
