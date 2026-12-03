// Havenora offline renderer.
// Builds a coastal hillside scene in Three.js and renders the blueprint-to-house
// story frames plus still images. Driven by tools/render.mjs through headless Chrome.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

// ---------------------------------------------------------------- helpers
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, t) => a + (b - a) * t;
const ramp = (a, b, t) => clamp((t - a) / (b - a));
const smooth = (a, b, t) => { const x = ramp(a, b, t); return x * x * (3 - 2 * x); };
const easeOut = (x) => 1 - Math.pow(1 - x, 3);

function mulberry32(a) {
  return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
function hash(x, y) { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); }
function vnoise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function fbm(x, y, o = 5) { let s = 0, a = 0.5, f = 1; for (let i = 0; i < o; i++) { s += a * vnoise(x * f, y * f); f *= 2; a *= 0.5; } return s; }

// ---------------------------------------------------------------- renderer
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(1);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.localClippingEnabled = true;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.25;
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(38, 16 / 9, 0.1, 12000);

const rt = new THREE.WebGLRenderTarget(16, 9, { type: THREE.HalfFloatType, samples: 4 });
const composer = new EffectComposer(renderer, rt);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(16, 9), 0.5, 0.35, 1.15);
composer.addPass(bloom);
composer.addPass(new OutputPass());

function setSize(w, h) {
  renderer.setSize(w, h, false);
  composer.setSize(w, h);
  bloom.resolution.set(w, h);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}

// ---------------------------------------------------------------- sky
const SUN_DIR = new THREE.Vector3(-0.8, 0.07, -1).normalize();
const skyMat = new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false,
  uniforms: { sunDir: { value: SUN_DIR }, dusk: { value: 0 } },
  vertexShader: `varying vec3 vWorld; void main(){ vec4 w = modelMatrix*vec4(position,1.); vWorld = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`,
  fragmentShader: `
    uniform vec3 sunDir; uniform float dusk; varying vec3 vWorld;
    float h21(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
    float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
    float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<6;i++){s+=a*n2(p);p*=2.03;a*=.5;}return s;}
    void main(){
      vec3 d = normalize(vWorld - cameraPosition);
      float h = d.y; float hh = clamp(h,0.,1.);
      float sun = max(dot(d,sunDir),0.);
      vec3 zenith = mix(vec3(.13,.27,.55), vec3(.05,.07,.18), dusk);
      vec3 mid    = mix(vec3(.50,.58,.76), vec3(.30,.27,.45), dusk);
      vec3 hor    = mix(vec3(1.0,.60,.28), vec3(.96,.40,.20), dusk);
      vec3 col = mix(hor, mid, smoothstep(0.0,.13,hh));
      col = mix(col, zenith, smoothstep(.10,.6,hh));
      col += vec3(1.,.50,.18)*pow(sun,8.)*(.35-.15*dusk);
      col += vec3(1.,.72,.38)*pow(sun,2.)*exp(-hh*16.)*.55;
      col += vec3(1.,.85,.6)*smoothstep(.9995,.9998,sun)*1.6*(1.-dusk*.8);
      if(h>0.){
        vec2 uv = d.xz/(h+.06);
        float c = fb(uv*vec2(.45,1.9)+vec2(3.,1.));
        c = smoothstep(.52,.80,c)*smoothstep(.0,.05,h)*(1.-smoothstep(.22,.55,h));
        vec3 cc = mix(vec3(1.,.52,.32), vec3(.62,.36,.46), dusk);
        cc = mix(cc, vec3(1.,.82,.55), pow(sun,3.));
        col = mix(col, cc, c*.75);
      } else {
        col = mix(hor*.7, vec3(.04,.06,.10), smoothstep(0.,-.15,h));
      }
      gl_FragColor = vec4(pow(col*mix(.72,.85,dusk), vec3(2.2)), 1.);
    }`,
});
const sky = new THREE.Mesh(new THREE.SphereGeometry(5000, 48, 24), skyMat);
sky.frustumCulled = false;
scene.add(sky);

const skyScene = new THREE.Scene();
skyScene.add(new THREE.Mesh(new THREE.SphereGeometry(100, 48, 24), skyMat));
const pmrem = new THREE.PMREMGenerator(renderer);
const envCache = new Map();
function envFor(dusk) {
  const k = Math.round(dusk * 10) / 10;
  if (!envCache.has(k)) { skyMat.uniforms.dusk.value = k; envCache.set(k, pmrem.fromScene(skyScene, 0.03).texture); }
  return envCache.get(k);
}

scene.fog = new THREE.Fog(0xe0a070, 220, 3200);

// ---------------------------------------------------------------- terrain
const POOL = { x0: -10, x1: 6, z0: 9, z1: 14 };
function terrainH(x, z) {
  const pad = 1 - smooth(18, 36, Math.max(Math.abs(x) * 0.95, Math.abs(z - 4) * 1.15));
  const drop = smooth(-24, -80, z);
  let h = -drop * 19;
  const inland = smooth(34, 150, Math.hypot(x * 0.8, Math.max(0, z)));
  h += inland * (8 + 26 * fbm(x * 0.011 + 3, z * 0.011)) * (1 - drop);
  h += (fbm(x * 0.05, z * 0.05) - 0.5) * 3.2;
  h += (fbm(x * 0.22, z * 0.22) - 0.5) * 0.7;
  h = h * (1 - pad) + pad * (-0.35 + (fbm(x * 0.3, z * 0.3) - 0.5) * 0.12);
  if (x > POOL.x0 - 0.4 && x < POOL.x1 + 0.4 && z > POOL.z0 - 0.4 && z < POOL.z1 + 0.4) h = -2.2;
  return h;
}
function farH(x, z) {
  if (Math.abs(x) < 170 && Math.abs(z) < 170) return -40;
  const across = smooth(-620, -900, z);
  const head = smooth(-260, -520, x) * smooth(120, -120, z);
  const head2 = smooth(380, 700, x) * smooth(-150, -500, z);
  const land = Math.max(across, head, head2 * 0.8);
  if (land <= 0.001) return -40;
  return -16 + land * (14 + 75 * fbm(x * 0.0028 + 7, z * 0.0028));
}

const terrainMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0 });
{
  const g = new THREE.PlaneGeometry(320, 320, 320, 320).rotateX(-Math.PI / 2);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, terrainH(p.getX(i), p.getZ(i)));
  g.computeVertexNormals();
  const n = g.attributes.normal, cols = new Float32Array(p.count * 3);
  const dry = new THREE.Color('#a68d55'), olive = new THREE.Color('#6b6638'), earth = new THREE.Color('#6a5a48'), rock = new THREE.Color('#8b8279'), dirt = new THREE.Color('#8f7b62'), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), slope = 1 - n.getY(i);
    const k = fbm(x * 0.08, z * 0.08), k2 = vnoise(x * 0.6, z * 0.6);
    c.copy(dry).lerp(olive, smooth(0.35, 0.7, k)).lerp(earth, k2 * 0.35);
    c.lerp(rock, smooth(0.18, 0.45, slope));
    const pad = 1 - smooth(16, 26, Math.max(Math.abs(x), Math.abs(z - 4) * 1.2));
    c.lerp(dirt, pad * 0.8);
    cols.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  const m = new THREE.Mesh(g, terrainMat); m.receiveShadow = true; m.castShadow = true; scene.add(m);
}
{
  const g = new THREE.PlaneGeometry(6000, 6000, 260, 260).rotateX(-Math.PI / 2);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, farH(p.getX(i), p.getZ(i)));
  g.computeVertexNormals();
  scene.add(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: '#56604f', roughness: 1 })));
}

// sea with procedural normal map
function noiseNormalTexture(size = 512) {
  const cv = document.createElement('canvas'); cv.width = cv.height = size;
  const ctx = cv.getContext('2d'), img = ctx.createImageData(size, size);
  const hgt = (x, y) => { let s = 0, a = 0.5, f = 4; for (let i = 0; i < 5; i++) { s += a * vnoise(((x * f) / size) % f + i * 10, ((y * f) / size) % f); f *= 2; a *= 0.5; } return s; };
  const H = new Float32Array(size * size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) H[y * size + x] = Math.sin(x / size * Math.PI * 16 + hgt(x, y) * 6) * 0.5 + hgt(x, y);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const l = H[y * size + ((x - 1 + size) % size)], r = H[y * size + ((x + 1) % size)];
    const u = H[((y - 1 + size) % size) * size + x], d = H[((y + 1) % size) * size + x];
    const v = new THREE.Vector3((l - r) * 3, (u - d) * 3, 1).normalize();
    const i = (y * size + x) * 4;
    img.data[i] = (v.x * 0.5 + 0.5) * 255; img.data[i + 1] = (v.y * 0.5 + 0.5) * 255; img.data[i + 2] = (v.z * 0.5 + 0.5) * 255; img.data[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(220, 220); t.colorSpace = THREE.NoColorSpace;
  return t;
}
const seaMat = new THREE.MeshStandardMaterial({ color: '#0d2b42', roughness: 0.5, metalness: 0.35, normalMap: noiseNormalTexture(), normalScale: new THREE.Vector2(0.45, 0.45) });
const sea = new THREE.Mesh(new THREE.PlaneGeometry(9000, 9000).rotateX(-Math.PI / 2), seaMat);
sea.position.y = -13; scene.add(sea);

// vegetation
{
  const rnd = mulberry32(7);
  const bushGeo = new THREE.IcosahedronGeometry(1, 2);
  const bp = bushGeo.attributes.position;
  for (let i = 0; i < bp.count; i++) { const x = bp.getX(i), y = bp.getY(i), z = bp.getZ(i); const f = 0.82 + 0.36 * hash(x * 13.1 + z * 3.7, y * 7.3); bp.setXYZ(i, x * f, y * f, z * f); }
  bushGeo.computeVertexNormals();
  const bushes = new THREE.InstancedMesh(bushGeo, new THREE.MeshStandardMaterial({ roughness: 0.95 }), 3200);
  const trees = new THREE.InstancedMesh(new THREE.ConeGeometry(0.9, 7, 8).translate(0, 3.5, 0), new THREE.MeshStandardMaterial({ roughness: 0.9, color: '#2f3b22', flatShading: true }), 140);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), pos = new THREE.Vector3(), col = new THREE.Color();
  const greens = ['#4b5a2c', '#5c6631', '#3e4a26', '#6e6a3a', '#7b6d3e'];
  let n = 0, t = 0;
  for (let tries = 0; tries < 30000 && n < 3200; tries++) {
    const x = (rnd() - 0.5) * 300, z = (rnd() - 0.5) * 300;
    if (Math.abs(x) < 24 && z > -16 && z < 24) continue;
    const h = terrainH(x, z); if (h < -12) continue;
    if (fbm(x * 0.04 + 9, z * 0.04) < 0.42) continue;
    const sc = 0.5 + rnd() * 1.6;
    pos.set(x, h - 0.15 * sc, z); s.set(sc * (0.9 + rnd() * 0.5), sc * 0.75, sc * (0.9 + rnd() * 0.5));
    q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), rnd() * 6.28);
    bushes.setMatrixAt(n, m.compose(pos, q, s));
    bushes.setColorAt(n, col.set(greens[Math.floor(rnd() * greens.length)]));
    n++;
  }
  bushes.count = n;
  const treeSpots = [[-20, -10], [-21, -4], [-19, 2], [19, -9], [21, -2]];
  for (const [x, z] of treeSpots) { const sc = 0.8 + rnd() * 0.5; trees.setMatrixAt(t++, m.compose(pos.set(x, terrainH(x, z) - 0.2, z), q.identity(), s.set(sc, sc * (0.9 + rnd() * 0.4), sc))); }
  for (let tries = 0; tries < 4000 && t < 140; tries++) {
    const x = (rnd() - 0.5) * 260, z = (rnd() - 0.5) * 260;
    if (Math.abs(x) < 28 && z > -18 && z < 28) continue;
    if (z > 15 && Math.abs(x) < 70) continue;
    if (Math.abs(x) < 45 && Math.abs(z) < 35) continue;
    const h = terrainH(x, z); if (h < -11) continue;
    const sc = 0.6 + rnd() * 0.7;
    trees.setMatrixAt(t++, m.compose(pos.set(x, h - 0.2, z), q.identity(), s.set(sc, sc, sc)));
  }
  trees.count = t;
  bushes.castShadow = bushes.receiveShadow = trees.castShadow = trees.receiveShadow = true;
  scene.add(bushes, trees);
}

// ---------------------------------------------------------------- lights
const sun = new THREE.DirectionalLight(0xffb070, 2.6);
sun.position.copy(SUN_DIR).multiplyScalar(160);
sun.castShadow = true;
sun.shadow.mapSize.set(4096, 4096);
Object.assign(sun.shadow.camera, { left: -55, right: 55, top: 55, bottom: -55, near: 1, far: 420 });
sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
scene.add(sun, sun.target);
const hemi = new THREE.HemisphereLight(0x9fb6d8, 0x6b5a3a, 0.9);
const fill = new THREE.DirectionalLight(0xffd6a8, 1.0);
fill.position.set(60, 40, 90);
scene.add(hemi, fill);

// ---------------------------------------------------------------- house
const RAW = new THREE.Color('#8f8a83');
const std = (c, r = 0.8, m = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m });
const FINAL = { plaster: '#eeeae3', stone: '#c3ae90', wood: '#80542f', deck: '#ddd0b8', tile: '#d4eef2' };
const M = {
  plaster: std(FINAL.plaster, 0.85), stone: std(FINAL.stone, 0.9), wood: std(FINAL.wood, 0.65), deck: std(FINAL.deck, 0.8), tile: std(FINAL.tile, 0.35),
  dark: std('#25272a', 0.4, 0.6), oak: std('#a8896a', 0.6), fabric: std('#e8decd', 1), rug: std('#bfb29b', 1), darkwood: std('#4b3323', 0.55), black: std('#141414', 0.5),
};
const glassMat = (op) => new THREE.MeshStandardMaterial({ color: '#2a3c4c', roughness: 0.16, metalness: 0.7, transparent: true, opacity: op, depthWrite: false, envMapIntensity: 1.6 });
const glassFront = glassMat(0), glassRear = glassMat(0), glassUpper = glassMat(0);
const warmGlow = new THREE.MeshStandardMaterial({ color: '#1b140d', emissive: '#ffb469', emissiveIntensity: 0, roughness: 1 });
const bulb = new THREE.MeshStandardMaterial({ color: '#fff3dd', emissive: '#ffcf8f', emissiveIntensity: 0, roughness: 1 });
const water = new THREE.MeshStandardMaterial({ color: '#36c6d3', emissive: '#12b6c8', emissiveIntensity: 0.2, roughness: 0.03, metalness: 0.1, transparent: true, opacity: 0.92 });

const house = new THREE.Group(); scene.add(house);
const parts = [];      // { mesh, grow:[a,b], appear:[a,b] }
const wireBoxes = [];  // boxes for blueprint wireframe

function box(mat, [x0, x1, y0, y1, z0, z1], { grow = null, appear = null, wire = true, shadow = true } = {}) {
  const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate(0, (y1 - y0) / 2, 0);
  const mesh = new THREE.Mesh(g, mat);
  mesh.position.set((x0 + x1) / 2, y0, (z0 + z1) / 2);
  mesh.castShadow = shadow; mesh.receiveShadow = true;
  house.add(mesh);
  parts.push({ mesh, grow, appear });
  if (wire) wireBoxes.push([x0, x1, y0, y1, z0, z1]);
  return mesh;
}

// foundation + terrace (stage C)
const C = [0.36, 0.46], D1 = [0.48, 0.58], D2 = [0.55, 0.62], D3 = [0.59, 0.66], E = [0.66, 0.8], EI = [0.7, 0.8];
box(M.plaster, [-12, 12, -0.7, 0.3, -7, 7], { grow: C });
box(M.deck, [-14, POOL.x0 - 0.3, -0.7, 0.2, 7, 16], { grow: C });
box(M.deck, [POOL.x1 + 0.3, 14, -0.7, 0.2, 7, 16], { grow: C });
box(M.deck, [POOL.x0 - 0.3, POOL.x1 + 0.3, -0.7, 0.2, POOL.z1 + 0.3, 16], { grow: C });
box(M.deck, [POOL.x0 - 0.3, POOL.x1 + 0.3, -0.7, 0.2, 7, POOL.z0 - 0.3], { grow: C });
// pool basin (tile)
box(M.tile, [POOL.x0 - 0.3, POOL.x1 + 0.3, -2.0, -1.6, POOL.z0 - 0.3, POOL.z1 + 0.3], { grow: C, wire: false });
box(M.tile, [POOL.x0 - 0.3, POOL.x0, -1.6, 0.2, POOL.z0, POOL.z1], { grow: C, wire: false });
box(M.tile, [POOL.x1, POOL.x1 + 0.3, -1.6, 0.2, POOL.z0, POOL.z1], { grow: C, wire: false });
box(M.tile, [POOL.x0 - 0.3, POOL.x1 + 0.3, -1.6, 0.2, POOL.z0 - 0.3, POOL.z0], { grow: C, wire: false });
box(M.tile, [POOL.x0 - 0.3, POOL.x1 + 0.3, -1.6, 0.2, POOL.z1, POOL.z1 + 0.3], { grow: C, wire: false });
wireBoxes.push([POOL.x0, POOL.x1, -1.6, 0.2, POOL.z0, POOL.z1]);
const waterMesh = new THREE.Mesh(new THREE.PlaneGeometry(POOL.x1 - POOL.x0, POOL.z1 - POOL.z0).rotateX(-Math.PI / 2), water);
waterMesh.position.set((POOL.x0 + POOL.x1) / 2, -1.5, (POOL.z0 + POOL.z1) / 2);
house.add(waterMesh);

// ground floor (stage D)
box(M.stone, [-11, -10.5, 0.3, 3.6, -6, 6], { grow: D1 });            // left wall
box(M.stone, [5, 9.5, 0.3, 3.6, -6, 6], { grow: D1 });                // core block
for (const x of [-11.6, 2.4, 9.6]) box(M.dark, [x - 0.15, x + 0.15, 0.2, 3.6, 7.0, 7.3], { grow: D1 }); // columns
box(M.wood, [-12, 10.5, 3.6, 3.75, -7, 7.6], { grow: D2, wire: false }); // soffit
box(M.plaster, [-12, 10.5, 3.75, 4.05, -7, 7.6], { grow: D2 });          // ceiling slab
// upper floor
box(M.plaster, [-6, 12.5, 4.05, 7.2, -5, 5], { grow: D3 });
box(M.plaster, [-6.6, 13.1, 7.2, 7.55, -5.6, 6.0], { grow: [0.62, 0.67] });
// glazing + mullions (stage E)
const gf = box(glassFront, [-10.5, 5, 0.3, 3.6, 5.95, 6.0], { wire: false, shadow: false });
const gr = box(glassRear, [-10.5, 5, 0.3, 3.6, -6.0, -5.95], { wire: false, shadow: false });
const gu = box(glassUpper, [-5, 11.5, 4.5, 6.9, 5.0, 5.05], { wire: false, shadow: false });
const gw = box(warmGlow, [-5, 11.5, 4.5, 6.9, 4.9, 4.95], { wire: false, shadow: false, appear: E });
const frontMull = M.dark.clone(); frontMull.transparent = true;
for (let x = -10.5; x <= 5.01; x += 2.58) {
  box(frontMull, [x - 0.05, x + 0.05, 0.3, 3.6, 5.92, 6.04], { appear: E, wire: false });
  box(M.dark, [x - 0.05, x + 0.05, 0.3, 3.6, -6.04, -5.92], { appear: E, wire: false });
}
// interior (stage E)
box(M.oak, [-10.5, 5, 0.3, 0.33, -5.95, 5.9], { appear: E, wire: false });
box(M.rug, [-7.5, -0.5, 0.33, 0.35, -3.2, 2.2], { appear: EI, wire: false });
box(M.fabric, [-7.2, -1.2, 0.33, 0.78, 0.7, 1.7], { appear: EI, wire: false });
box(M.fabric, [-7.2, -1.2, 0.33, 1.2, 1.45, 1.75], { appear: EI, wire: false });
box(M.fabric, [-7.9, -7.0, 0.33, 0.78, -2.6, 1.75], { appear: EI, wire: false });
box(M.darkwood, [-5.2, -3.0, 0.33, 0.68, -1.6, -0.4], { appear: EI, wire: false });
box(M.stone, [1, 4, 0.33, 1.15, -1.2, 1.2], { appear: EI, wire: false });
box(M.black, [0.9, 4.1, 1.15, 1.2, -1.3, 1.3], { appear: EI, wire: false });
for (const x of [1.6, 2.5, 3.4]) {
  box(bulb, [x - 0.12, x + 0.12, 2.5, 2.74, -0.12, 0.12], { appear: EI, wire: false, shadow: false });
  box(M.black, [x - 0.01, x + 0.01, 2.74, 3.6, -0.01, 0.01], { appear: EI, wire: false, shadow: false });
}
for (let x = -9; x <= 3.5; x += 2.5) for (const z of [-3.5, 0, 3.5]) box(bulb, [x - 0.07, x + 0.07, 3.57, 3.6, z - 0.07, z + 0.07], { appear: EI, wire: false, shadow: false });
box(M.dark, [-10.45, -10.4, 1.2, 2.8, -3, 1], { appear: EI, wire: false });   // wall art frame
box(new THREE.MeshStandardMaterial({ color: '#7d6a55', roughness: 0.9 }), [-10.4, -10.38, 1.3, 2.7, -2.9, 0.9], { appear: EI, wire: false });
// deck furniture + garden lights
for (const z of [9.6, 11.2, 12.8]) {
  box(M.plaster, [8, 10.2, 0.2, 0.55, z - 0.4, z + 0.4], { appear: EI, wire: false });
  box(M.plaster, [9.6, 10.2, 0.55, 1.0, z - 0.4, z + 0.4], { appear: EI, wire: false });
}
for (let x = -13; x <= 13; x += 3.25) box(bulb, [x - 0.06, x + 0.06, 0.2, 0.5, 15.65, 15.77], { appear: EI, wire: false, shadow: false });

const interiorLights = [[-7, 3.0, 0], [-2, 3.0, -2], [2.5, 3.0, 0.5], [-9, 3.0, 4], [0, 6.5, 0], [8, 6.5, 0]].map(([x, y, z]) => {
  const l = new THREE.PointLight(0xffb46b, 0, 18, 1.4); l.position.set(x, y, z); house.add(l); return l;
});
const poolLight = { intensity: 0 };

// ---------------------------------------------------------------- blueprint paper
const PAPER = { cx: 0, cz: 4.5, w: 40, h: 31 };
const bpCanvas = document.createElement('canvas'); bpCanvas.width = 2048; bpCanvas.height = Math.round(2048 * PAPER.h / PAPER.w);
const bpCtx = bpCanvas.getContext('2d');
const bpTex = new THREE.CanvasTexture(bpCanvas); bpTex.anisotropy = 8; bpTex.colorSpace = THREE.SRGBColorSpace;
const paperMat = new THREE.MeshStandardMaterial({ map: bpTex, emissiveMap: bpTex, emissive: '#ffffff', emissiveIntensity: 0.3, roughness: 0.9, transparent: true });
const paper = new THREE.Mesh(new THREE.PlaneGeometry(PAPER.w, PAPER.h).rotateX(-Math.PI / 2), paperMat);
paper.position.set(PAPER.cx, 0.36, PAPER.cz); paper.receiveShadow = true;
scene.add(paper);

const PX = (x) => (x - (PAPER.cx - PAPER.w / 2)) / PAPER.w * bpCanvas.width;
const PZ = (z) => (z - (PAPER.cz - PAPER.h / 2)) / PAPER.h * bpCanvas.height;
const rectPath = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1], [x0, z0]];
const bpPaths = [
  { pts: rectPath(-12, -7, 12, 7), w: 7 },
  { pts: rectPath(-11, -6, -10.5, 6), w: 5 },
  { pts: rectPath(5, -6, 9.5, 6), w: 5 },
  ...[-4, -2, 0, 2, 4].map((z) => ({ pts: [[5.4, z], [9.1, z]], w: 2 })),
  { pts: [[-10.5, 6], [5, 6]], w: 3 }, { pts: [[-10.5, 5.8], [5, 5.8]], w: 2 },
  { pts: [[-10.5, -6], [5, -6]], w: 3 }, { pts: [[-10.5, -5.8], [5, -5.8]], w: 2 },
  { pts: rectPath(-14, 7, 14, 16), w: 5 },
  { pts: rectPath(POOL.x0, POOL.z0, POOL.x1, POOL.z1), w: 5 },
  { pts: rectPath(POOL.x0 + 0.5, POOL.z0 + 0.5, POOL.x1 - 0.5, POOL.z1 - 0.5), w: 2 },
  { pts: rectPath(-7.2, 0.7, -1.2, 1.75), w: 3 }, { pts: rectPath(-7.9, -2.6, -7, 1.75), w: 3 },
  { pts: rectPath(-5.2, -1.6, -3, -0.4), w: 3 }, { pts: rectPath(1, -1.2, 4, 1.2), w: 3 },
  { pts: rectPath(-7.5, -3.2, -0.5, 2.2), w: 1.5, dash: true },
  { pts: rectPath(-6, -5, 12.5, 5), w: 3, dash: true },
  { pts: rectPath(-6.6, -5.6, 13.1, 6), w: 2, dash: true },
  ...[9.6, 11.2, 12.8].map((z) => ({ pts: rectPath(8, z - 0.4, 10.2, z + 0.4), w: 2 })),
  { pts: [[-12, -9.2], [12, -9.2]], w: 2, dim: '24.00' },
  { pts: [[-16.5, -7], [-16.5, 16]], w: 2, dim: '23.00' },
];
for (const p of bpPaths) { let L = 0; for (let i = 1; i < p.pts.length; i++) L += Math.hypot(p.pts[i][0] - p.pts[i - 1][0], p.pts[i][1] - p.pts[i - 1][1]); p.len = L; }
const bpTotal = bpPaths.reduce((s, p) => s + p.len, 0);

function drawBlueprint(progress) {
  const c = bpCtx, W = bpCanvas.width, H = bpCanvas.height;
  const g = c.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#2b66cf'); g.addColorStop(1, '#173f93');
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  const v = c.createRadialGradient(W / 2, H / 2, H * 0.2, W / 2, H / 2, W * 0.7); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,10,40,0.45)');
  c.fillStyle = v; c.fillRect(0, 0, W, H);
  c.lineCap = 'round'; c.lineJoin = 'round';
  for (let x = Math.ceil(PAPER.cx - PAPER.w / 2); x <= PAPER.cx + PAPER.w / 2; x++) {
    c.strokeStyle = x % 5 === 0 ? 'rgba(255,255,255,0.16)' : 'rgba(255,255,255,0.07)'; c.lineWidth = x % 5 === 0 ? 2 : 1;
    c.beginPath(); c.moveTo(PX(x), 0); c.lineTo(PX(x), H); c.stroke();
  }
  for (let z = Math.ceil(PAPER.cz - PAPER.h / 2); z <= PAPER.cz + PAPER.h / 2; z++) {
    c.strokeStyle = z % 5 === 0 ? 'rgba(255,255,255,0.16)' : 'rgba(255,255,255,0.07)'; c.lineWidth = z % 5 === 0 ? 2 : 1;
    c.beginPath(); c.moveTo(0, PZ(z)); c.lineTo(W, PZ(z)); c.stroke();
  }
  c.strokeStyle = 'rgba(255,255,255,0.7)'; c.lineWidth = 4; c.strokeRect(24, 24, W - 48, H - 48);
  let budget = progress * bpTotal;
  c.strokeStyle = '#f4f8ff'; c.fillStyle = '#f4f8ff';
  for (const p of bpPaths) {
    if (budget <= 0) break;
    c.lineWidth = p.w; c.setLineDash(p.dash ? [18, 12] : []);
    c.beginPath(); c.moveTo(PX(p.pts[0][0]), PZ(p.pts[0][1]));
    for (let i = 1; i < p.pts.length && budget > 0; i++) {
      const [ax, az] = p.pts[i - 1], [bx, bz] = p.pts[i];
      const L = Math.hypot(bx - ax, bz - az), f = Math.min(1, budget / L);
      c.lineTo(PX(ax + (bx - ax) * f), PZ(az + (bz - az) * f));
      budget -= L;
    }
    c.stroke();
    if (p.dim && budget > 0) {
      c.setLineDash([]); c.font = '600 34px Arial'; c.textAlign = 'center';
      const [a, b] = [p.pts[0], p.pts[p.pts.length - 1]];
      for (const e of [a, b]) { c.beginPath(); c.arc(PX(e[0]), PZ(e[1]), 7, 0, 7); c.fill(); }
      c.save(); c.translate(PX((a[0] + b[0]) / 2), PZ((a[1] + b[1]) / 2));
      if (a[0] === b[0]) c.rotate(-Math.PI / 2);
      c.fillText(p.dim, 0, -16); c.restore();
    }
  }
  c.setLineDash([]);
  const tA = smooth(0.55, 0.95, progress);
  if (tA > 0) {
    c.globalAlpha = tA; c.font = '600 30px Arial'; c.textAlign = 'center';
    [['LIVING', -4, -3.8], ['KITCHEN', 2.5, 2.4], ['POOL', -2, 11.9], ['TERRACE', 10, 15], ['CORE', 7.2, 4.8]].forEach(([s, x, z]) => c.fillText(s, PX(x), PZ(z)));
    const bx = PX(9), bz = PZ(16.9), bw = PX(19.4) - bx, bh = PZ(19.6) - bz;
    c.lineWidth = 3; c.strokeRect(bx, bz, bw, bh); c.beginPath(); c.moveTo(bx, bz + bh * 0.5); c.lineTo(bx + bw, bz + bh * 0.5); c.stroke();
    c.textAlign = 'left'; c.font = '700 40px Arial'; c.fillText('HAVENORA', bx + 20, bz + bh * 0.38);
    c.font = '500 26px Arial'; c.fillText('RESIDENCE 01  ·  SITE PLAN  ·  1:100', bx + 20, bz + bh * 0.8);
    const nx = PX(-17), nz = PZ(-9.5);
    c.beginPath(); c.moveTo(nx, nz - 50); c.lineTo(nx - 22, nz + 20); c.lineTo(nx, nz + 6); c.lineTo(nx + 22, nz + 20); c.closePath(); c.fill();
    c.font = '700 34px Arial'; c.textAlign = 'center'; c.fillText('N', nx, nz + 62);
    c.globalAlpha = 1;
  }
  bpTex.needsUpdate = true;
}

// ---------------------------------------------------------------- glowing wireframe
function wireGeometry(boxes) {
  const pos = [];
  for (const [x0, x1, y0, y1, z0, z1] of boxes) {
    const v = [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]];
    for (const [a, b] of [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]]) pos.push(...v[a], ...v[b]);
  }
  return new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
}
const clipPlane = new THREE.Plane(new THREE.Vector3(0, -1, 0), 0);
const wireMat = new THREE.LineBasicMaterial({ color: new THREE.Color(1.35, 1.7, 2.2), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, clippingPlanes: [clipPlane], fog: false });
const wire = new THREE.LineSegments(wireGeometry(wireBoxes), wireMat);
const wire2 = new THREE.LineSegments(wire.geometry, wireMat); wire2.position.set(0.04, 0.02, 0.04); // doubled for thicker glow
scene.add(wire, wire2);
const scanMat = new THREE.LineBasicMaterial({ color: new THREE.Color(2.4, 2.8, 3.2), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
const scanPos = [];
for (const [x0, x1, , , z0, z1] of wireBoxes) scanPos.push(x0, 0, z0, x1, 0, z0, x1, 0, z0, x1, 0, z1, x1, 0, z1, x0, 0, z1, x0, 0, z1, x0, 0, z0);
const scan = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(scanPos, 3)), scanMat);
scene.add(scan);

// ---------------------------------------------------------------- other property types (for cards)
function facade(cols, rows, { wall = '#e9e4da', glass = '#1d2734', frame = null, lit = 0.6, litColor = '#ffcc88', cell = 64, inset = 0.18, tall = 0.7, seed = 1 } = {}) {
  const rnd = mulberry32(seed);
  const mk = () => { const cv = document.createElement('canvas'); cv.width = cols * cell; cv.height = rows * cell; return cv; };
  const a = mk(), e = mk(), ca = a.getContext('2d'), ce = e.getContext('2d');
  ca.fillStyle = wall; ca.fillRect(0, 0, a.width, a.height); ce.fillStyle = '#000'; ce.fillRect(0, 0, e.width, e.height);
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const x = c * cell + cell * inset, y = r * cell + cell * (1 - tall) * 0.5, w = cell * (1 - 2 * inset), h = cell * tall;
    if (frame) { ca.fillStyle = frame; ca.fillRect(x - 3, y - 3, w + 6, h + 6); }
    ca.fillStyle = glass; ca.fillRect(x, y, w, h);
    if (rnd() < lit) { const k = 0.55 + rnd() * 0.45; ce.fillStyle = litColor; ce.globalAlpha = k; ce.fillRect(x, y, w, h); ce.globalAlpha = 1; }
  }
  const map = new THREE.CanvasTexture(a), em = new THREE.CanvasTexture(e);
  map.colorSpace = em.colorSpace = THREE.SRGBColorSpace; map.anisotropy = em.anisotropy = 8;
  return { map, em };
}
const litMats = [];
function building(w, h, d, { floorH = 3.2, bay = 3, opts = {}, metal = 0, rough = 0.7, em = 1.0 } = {}) {
  const rows = Math.round(h / floorH);
  const mk = (cols, seed) => { const f = facade(cols, rows, { ...opts, seed }); const m = new THREE.MeshStandardMaterial({ map: f.map, emissiveMap: f.em, emissive: '#ffffff', emissiveIntensity: 0, roughness: rough, metalness: metal }); m.userData.em = em; litMats.push(m); return m; };
  const roof = std(opts.roof || '#8d8a85', 0.9);
  const fw = mk(Math.max(1, Math.round(w / bay)), 3), fd = mk(Math.max(1, Math.round(d / bay)), 5);
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0), [fd, fd, roof, roof, fw, fw]);
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}
const extras = {};
{ // apartments: mid-rise with balconies
  const g = new THREE.Group();
  const b = building(26, 25.6, 14, { opts: { wall: '#ebe6dc', frame: '#3a3d42', lit: 0.65, seed: 11 } });
  g.add(b);
  for (let i = 1; i < 8; i++) {
    const slab = new THREE.Mesh(new THREE.BoxGeometry(24, 0.25, 1.8), M.plaster); slab.position.set(0, i * 3.2, 7.9); slab.castShadow = true; g.add(slab);
    const rail = new THREE.Mesh(new THREE.BoxGeometry(24, 1, 0.05), glassMat(0.35)); rail.position.set(0, i * 3.2 + 0.6, 8.8); g.add(rail);
  }
  const top = new THREE.Mesh(new THREE.BoxGeometry(27, 0.6, 15), M.plaster); top.position.y = 25.9; g.add(top);
  g.position.set(0, -0.3, 0); extras.apartments = g;
}
{ // flats: row of mid-scale blocks
  const g = new THREE.Group();
  [[-13, 12.8, 0, 11], [0, 16, 2, 12], [13, 12.8, 0, 13]].forEach(([x, h, z, seed]) => {
    const b = building(11, h, 11, { opts: { wall: '#cdb796', frame: '#f2eee6', lit: 0.6, seed } });
    b.position.set(x, -0.3, z); g.add(b);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(11.6, 0.5, 11.6), M.plaster); cap.position.set(x, h - 0.1, z); g.add(cap);
  });
  extras.flats = g;
}
{ // commercial: glass tower + podium
  const g = new THREE.Group();
  const t = building(18, 54, 18, { floorH: 3.6, bay: 1.8, metal: 0.7, rough: 0.18, opts: { wall: '#9aa3ab', glass: '#1a2b3d', lit: 0.55, litColor: '#ffe2b0', inset: 0.06, tall: 0.86, roof: '#5a5f66' }, em: 1.25 });
  g.add(t);
  const pod = building(36, 7.2, 26, { floorH: 3.6, bay: 2.4, metal: 0.5, rough: 0.25, opts: { wall: '#2e3238', glass: '#22323f', lit: 0.85, litColor: '#ffd6a0', inset: 0.05, tall: 0.9 } });
  pod.position.z = 3; g.add(pod);
  const crown = new THREE.Mesh(new THREE.BoxGeometry(18.6, 2.4, 18.6), M.dark); crown.position.y = 54.6; g.add(crown);
  g.position.set(0, -0.3, -2); extras.commercial = g;
}
{ // land: survey stakes + string lines
  const g = new THREE.Group();
  const flag = new THREE.MeshStandardMaterial({ color: '#c9a45c', emissive: '#c9a45c', emissiveIntensity: 0.25, roughness: 0.6 });
  const post = std('#efe9de', 0.8);
  const pts = [[-14, -6], [0, -6], [14, -6], [-14, 12], [0, 12], [14, 12]];
  for (const [x, z] of pts) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.3, 0.12).translate(0, 0.65, 0), post); p.position.set(x, terrainH(x, z) - 0.1, z); p.castShadow = true; g.add(p);
    const f = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.25, 0.14), flag); f.position.set(x, terrainH(x, z) + 1.15, z); g.add(f);
  }
  const L = [];
  const seg = (a, b) => { L.push(a[0], terrainH(...a) + 1.0, a[1], b[0], terrainH(...b) + 1.0, b[1]); };
  seg(pts[0], pts[2]); seg(pts[3], pts[5]); seg(pts[0], pts[3]); seg(pts[1], pts[4]); seg(pts[2], pts[5]);
  g.add(new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(L, 3)), new THREE.LineBasicMaterial({ color: new THREE.Color(1.1, 1.05, 0.95) })));
  const patch = new THREE.Mesh(new THREE.BoxGeometry(POOL.x1 - POOL.x0 + 1.4, 2, POOL.z1 - POOL.z0 + 1.4), new THREE.MeshStandardMaterial({ color: '#8a7760', roughness: 1 }));
  patch.position.set((POOL.x0 + POOL.x1) / 2, -1.33, (POOL.z0 + POOL.z1) / 2); g.add(patch); // hide pool pit
  extras.land = g;
}
for (const g of Object.values(extras)) { g.visible = false; g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); scene.add(g); }

// ---------------------------------------------------------------- state
function applyEnvironment(dusk, lights) {
  skyMat.uniforms.dusk.value = dusk;
  scene.environment = envFor(dusk);
  scene.environmentIntensity = lerp(1.1, 0.75, dusk);
  sun.intensity = lerp(2.4, 1.2, dusk);
  sun.color.set('#ffb070').lerp(new THREE.Color('#ff7a4a'), dusk);
  hemi.intensity = lerp(1.0, 0.6, dusk);
  fill.intensity = lerp(1.3, 0.6, dusk);
  scene.fog.color.set('#e2a272').lerp(new THREE.Color('#5e4a5c'), dusk);
  for (const l of interiorLights) l.intensity = lights * 10;
  poolLight.intensity = lights * 6;
  bulb.emissiveIntensity = lights * 2.6;
  warmGlow.emissiveIntensity = lights * 1.2;
  water.emissiveIntensity = 0.15 + lights * 0.75;
  for (const m of litMats) m.emissiveIntensity = lights * (m.userData.em ?? 1.1);
}

function applyHouse(t, camZ) {
  const finish = smooth(E[0], E[1], t);
  for (const k of ['plaster', 'stone', 'wood', 'deck', 'tile']) M[k].color.copy(RAW).lerp(new THREE.Color(FINAL[k]), finish);
  for (const { mesh, grow, appear } of parts) {
    if (grow) { const g = easeOut(ramp(grow[0], grow[1], t)); mesh.visible = g > 0.001; mesh.scale.y = Math.max(0.001, g); }
    if (appear) { const a = easeOut(ramp(appear[0], appear[1], t)); mesh.visible = a > 0.001; mesh.scale.set(1, Math.max(0.001, a), 1); }
  }
  const inside = smooth(10, 5.5, camZ);
  glassFront.opacity = finish * 0.42 * (1 - smooth(9, 6.5, camZ));
  glassRear.opacity = finish * lerp(0.4, 0.08, inside);
  glassUpper.opacity = finish * 0.28;
  frontMull.opacity = 1 - smooth(9.5, 7.5, camZ);
  for (const m of [gf, gr, gu]) m.visible = finish > 0.01;
  const fillW = smooth(0.7, 0.8, t);
  waterMesh.visible = fillW > 0.01; waterMesh.position.y = lerp(-1.5, 0.05, fillW);
  // blueprint + wire
  const p = smooth(0.0, 0.2, t);
  paper.visible = t < 0.47;
  paperMat.opacity = 1 - smooth(0.37, 0.46, t);
  drawBlueprint(p);
  const clipH = lerp(-1.8, 8.2, smooth(0.19, 0.36, t));
  clipPlane.constant = clipH;
  wireMat.opacity = smooth(0.18, 0.22, t) * (1 - smooth(0.44, 0.58, t));
  wire.visible = wire2.visible = wireMat.opacity > 0.01;
  scanMat.opacity = smooth(0.19, 0.22, t) * (1 - smooth(0.33, 0.37, t));
  scan.visible = scanMat.opacity > 0.01; scan.position.y = clipH;
  return { wireGlow: wireMat.opacity };
}

// camera keyframes for the story: [t, pos, target, fov]
const KEYS = [
  [0.00, [0, 8.5, 31], [0, 2.6, 0], 38],
  [0.20, [3, 9.5, 35], [0, 2.8, 0], 38],
  [0.36, [11, 12, 45], [0, 3, 0], 38],
  [0.50, [15, 11, 47], [-1, 3, 0], 38],
  [0.66, [17, 9, 45], [-1, 3.5, 0], 38],
  [0.80, [12, 5.5, 36], [-2, 3, 0], 40],
  [0.88, [-3, 2.5, 19], [-3, 2.0, 0], 44],
  [0.94, [-3.4, 2.0, 9], [-3.5, 1.8, -6], 48],
  [1.00, [-3.6, 1.85, 4.2], [-3.8, 1.55, -10], 52],
];
const posCurve = new THREE.CatmullRomCurve3(KEYS.map((k) => new THREE.Vector3(...k[1])), false, 'centripetal');
const tgtCurve = new THREE.CatmullRomCurve3(KEYS.map((k) => new THREE.Vector3(...k[2])), false, 'centripetal');
function storyCamera(t) {
  let i = 0; while (i < KEYS.length - 2 && t > KEYS[i + 1][0]) i++;
  const u = ramp(KEYS[i][0], KEYS[i + 1][0], t);
  const s = (i + u) / (KEYS.length - 1);
  camera.position.copy(posCurve.getPoint(s));
  camera.lookAt(tgtCurve.getPoint(s));
  camera.fov = lerp(KEYS[i][3], KEYS[i + 1][3], u);
  camera.updateProjectionMatrix();
}

function showOnly(name) {
  house.visible = name === 'house';
  for (const [k, g] of Object.entries(extras)) g.visible = k === name;
}

function capture(type = 'image/webp', q = 0.82) { return renderer.domElement.toDataURL(type, q); }

window.renderStory = (t, w = 1600, h = 900) => {
  setSize(w, h);
  showOnly('house');
  storyCamera(t);
  const dusk = smooth(0.64, 0.82, t) * 0.45 + smooth(0.85, 1, t) * 0.08;
  const lights = smooth(0.68, 0.8, t);
  applyEnvironment(dusk, lights);
  const { wireGlow } = applyHouse(t, camera.position.z);
  bloom.strength = 0.4 + wireGlow * 0.25 + lights * 0.1;
  bloom.threshold = 1.15;
  composer.render();
  return capture();
};

const STILLS = {
  keys:        { show: 'house', w: 1920, h: 1080, pos: [21, 4.2, 31], tgt: [-1, 3.2, 0], fov: 40, dusk: 0.5, lights: 1 },
  mask:        { show: 'house', w: 1920, h: 1080, pos: [-15, 5.5, 36], tgt: [1, 3.2, 0], fov: 40, dusk: 0.4, lights: 1 },
  residential: { show: 'house', w: 900, h: 1200, pos: [-17, 3.2, 25], tgt: [-1, 3.6, 2], fov: 44, dusk: 0.45, lights: 1 },
  land:        { show: 'land', w: 900, h: 1200, pos: [6, 7, 36], tgt: [0, 0.5, 3], fov: 46, dusk: 0.2, lights: 0.2 },
  apartments:  { show: 'apartments', w: 900, h: 1200, pos: [26, 4, 44], tgt: [0, 12, 0], fov: 48, dusk: 0.45, lights: 1 },
  flats:       { show: 'flats', w: 900, h: 1200, pos: [-14, 4, 46], tgt: [0, 7, 0], fov: 48, dusk: 0.4, lights: 1 },
  commercial:  { show: 'commercial', w: 900, h: 1200, pos: [14, 4, 70], tgt: [0, 26, 0], fov: 50, dusk: 0.5, lights: 1 },
  stats:       { show: 'house', w: 1920, h: 1080, pos: [15, 11, 47], tgt: [-1, 3, 0], fov: 38, dusk: 0.1, lights: 0, t: 0.6 },
};
window.stillNames = Object.keys(STILLS);
window.renderStill = (name) => {
  const s = STILLS[name];
  setSize(s.w, s.h);
  showOnly(s.show);
  camera.position.set(...s.pos); camera.lookAt(...s.tgt); camera.fov = s.fov; camera.updateProjectionMatrix();
  applyEnvironment(s.dusk, s.lights);
  applyHouse(s.t ?? 1, 99);
  paper.visible = false; wire.visible = wire2.visible = scan.visible = false;
  const big = s.show === 'commercial' || s.show === 'apartments';
  Object.assign(sun.shadow.camera, big ? { left: -80, right: 80, top: 80, bottom: -80 } : { left: -55, right: 55, top: 55, bottom: -55 });
  sun.shadow.camera.updateProjectionMatrix();
  bloom.strength = 0.45; bloom.threshold = 1.15;
  composer.render();
  return capture('image/webp', 0.86);
};

window.ready = true;
