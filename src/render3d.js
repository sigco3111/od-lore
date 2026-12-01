import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const C = window.Core;
const hp = new URLSearchParams(location.hash.slice(1));
const stage = +(hp.get('s') || 0);
let az = +(hp.get('az') || 45), el = +(hp.get('el') || 35), zoom = +(hp.get('z') || 1);
const noenv = hp.has('noenv');
const LV = 0.5; // 높이 1단계 = 0.5 블록
const save = C.newSave(), B = C.newBattle(save, stage);
const HASH = (x, y, s = 0) => { let h = (x * 73856093) ^ (y * 19349663) ^ (s * 83492791); h = (h ^ (h >>> 13)) * 0x5bd1e995; return ((h ^ (h >>> 15)) >>> 0) / 4294967296; };

const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(2, devicePixelRatio)); renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15;
if (hp.has('noui')) { const h = document.getElementById('hint'); if (h) h.style.display = 'none'; }
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const SKY_TOP = new THREE.Color(0x6ea8de), SKY_BOT = new THREE.Color(0xdfe9ef);
scene.fog = new THREE.Fog(SKY_BOT.getHex(), 24, 60);
{ // 하늘 그라데이션 돔
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: SKY_TOP }, bot: { value: SKY_BOT } },
    vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: 'uniform vec3 top; uniform vec3 bot; varying vec3 vP; void main(){ float t = clamp(normalize(vP).y * 1.6 + 0.25, 0.0, 1.0); gl_FragColor = vec4(mix(bot, top, t), 1.0); }',
  });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(90, 24, 12), skyMat); scene.add(dome);
}

const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, -50, 200);
function placeCam() {
  const asp = innerWidth / innerHeight, s = 6.2 / zoom;
  cam.left = -s * asp; cam.right = s * asp; cam.top = s; cam.bottom = -s; cam.updateProjectionMatrix();
  const a = az * Math.PI / 180, e = el * Math.PI / 180, r = 25;
  cam.position.set(Math.cos(a) * Math.cos(e) * r, Math.sin(e) * r + 0.8, Math.sin(a) * Math.cos(e) * r); cam.lookAt(0, 0.8, 0);
}
scene.add(new THREE.HemisphereLight(0xcfe6ff, 0x6a5a44, 0.35));
const sun = new THREE.DirectionalLight(0xfff0d8, 2.7); sun.position.set(-7, 12, 5); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 40 });
sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02; scene.add(sun);

// PBR 텍스처 (Wild Fields 1648 / Poly Haven, CC0): 칸마다 회전·색조 변화
const tl = new THREE.TextureLoader();
function pbrMats(base, tints) {
  const out = [];
  const maps = [], nors = [];
  for (let r = 0; r < 4; r++) {
    const map = tl.load(`assets/tex/pbr/${base}_diff.jpg`); map.colorSpace = THREE.SRGBColorSpace;
    map.wrapS = map.wrapT = THREE.RepeatWrapping; map.anisotropy = 4;
    map.center.set(0.5, 0.5); map.rotation = r * Math.PI / 2;
    const nor = tl.load(`assets/tex/pbr/${base}_nor.jpg`); nor.wrapS = nor.wrapT = THREE.RepeatWrapping;
    nor.center.set(0.5, 0.5); nor.rotation = r * Math.PI / 2;
    maps.push(map); nors.push(nor);
  }
  for (let r = 0; r < 4; r++) for (const tint of tints) out.push(new THREE.MeshStandardMaterial({
    map: maps[r], normalMap: nors[r], normalScale: new THREE.Vector2(0.8, 0.8),
    color: Array.isArray(tint) ? new THREE.Color(tint[0], tint[1], tint[2]) : tint, roughness: 0.95, metalness: 0, vertexColors: true,
  }));
  return out;
}
// 텍스처는 밝게 전처리됨. 칸마다 미세 명도·색조 차만
const TINTS = {
  grass: [[1.0, 1.0, 1.0], [0.95, 1.0, 0.93], [1.04, 1.05, 1.0], [0.91, 0.97, 0.88]],
  earth: [[1.08, 1.04, 0.96], [1.02, 0.98, 0.9], [1.12, 1.08, 1.0], [1.06, 1.0, 0.92]],
};
const grassM = pbrMats('grass', TINTS.grass), dirtM = pbrMats('dirt', TINTS.earth), stoneM = pbrMats('stone', TINTS.earth), gravelM = pbrMats('gravel', TINTS.earth);
const pick = (arr, x, y, s) => arr[Math.floor(HASH(x, y, s) * arr.length) % arr.length];

// 정점 AO: 기둥 아래로 갈수록 어둡게
function bakeAO(geo, lo, hi, pow_ = 0.75) {
  const p = geo.attributes.position, col = new Float32Array(p.count * 3);
  let mn = Infinity, mx = -Infinity; for (let i = 0; i < p.count; i++) { mn = Math.min(mn, p.getY(i)); mx = Math.max(mx, p.getY(i)); }
  for (let i = 0; i < p.count; i++) { const t = Math.pow((p.getY(i) - mn) / Math.max(1e-6, mx - mn), pow_); const v = lo + (hi - lo) * t; col[i * 3] = col[i * 3 + 1] = col[i * 3 + 2] = v; }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return geo;
}
const GAP = 0.96;
const capGeo = bakeAO(new RoundedBoxGeometry(GAP, LV, GAP, 2, 0.045).translate(0, 0, 0), 0.86, 1);
const colGeos = {};
for (let h = 1; h <= 3; h++) colGeos[h] = bakeAO(new RoundedBoxGeometry(GAP, h * LV, GAP, 2, 0.045), 0.6, 1);
const bedGeo = bakeAO(new RoundedBoxGeometry(GAP, 0.3, GAP, 2, 0.03), 0.78, 1);

const wx = (x) => x - (C.W - 1) / 2, wz = (y) => y - (C.H - 1) / 2;
const topY = (x, y) => (B.map[y][x] === '~' ? 0.3 : (B.hm[y][x] + 1) * LV);
const world = new THREE.Group(); scene.add(world);
{ // 맵 아래 바닥판 (틈·그림자 받이, 맵보다 약간 크게: 공중 섬 느낌)
  const g = new THREE.Mesh(new THREE.PlaneGeometry(C.W + 2.5, C.H + 2.5), new THREE.MeshStandardMaterial({ color: 0x3d4a2e, roughness: 1 }));
  g.rotation.x = -Math.PI / 2; g.position.y = -0.02; g.receiveShadow = true; world.add(g);
}
const mesh6 = (geo, mats) => new THREE.Mesh(geo, mats);
const forest = [], water = [];
for (let y = 0; y < C.H; y++) for (let x = 0; x < C.W; x++) {
  const t = B.map[y][x], h = B.hm[y][x];
  if (t === '~') {
    const bed = mesh6(bedGeo, [pick(gravelM, x, y, 3), pick(gravelM, x, y, 4), pick(gravelM, x, y, 5), pick(gravelM, x, y, 6), pick(gravelM, x, y, 7), pick(gravelM, x, y, 8)]);
    bed.position.set(wx(x), 0.15, wz(y)); bed.receiveShadow = true; world.add(bed); water.push([x, y]); continue;
  }
  const ct = (h + 1) * LV;
  if (h > 0) {
    const side = [pick(stoneM, x, y, 1), pick(stoneM, x, y, 2)];
    const col = mesh6(colGeos[h], [side[0], side[1], pick(dirtM, x, y, 9), pick(dirtM, x, y, 10), side[1], side[0]]);
    col.position.set(wx(x), h * LV / 2, wz(y)); col.castShadow = col.receiveShadow = true; world.add(col);
  }
  const top = pick(grassM, x, y, 0), eside = pick(dirtM, x, y, 11);
  const cap = mesh6(capGeo, [eside, eside, top, pick(dirtM, x, y, 12), eside, eside]);
  cap.position.set(wx(x), ct - LV / 2, wz(y)); cap.castShadow = cap.receiveShadow = true; world.add(cap);
  if (t === 'f') forest.push([x, y]);
}

// 물: 반투명 + 물결(버텍스 파형)
const uTime = { value: 0 };
const waterMat = new THREE.MeshStandardMaterial({ color: 0x2e6da8, transparent: true, opacity: 0.78, roughness: 0.18, metalness: 0 });
waterMat.onBeforeCompile = (sh) => {
  sh.uniforms.uTime = uTime;
  sh.vertexShader = 'uniform float uTime;\n' + sh.vertexShader.replace('#include <begin_vertex>',
    `#include <begin_vertex>
     float wv = sin(position.x * 9.0 + uTime * 1.7) * cos(position.y * 7.0 + uTime * 1.3);
     transformed.z += wv * 0.02;`);
};
for (const [x, y] of water) {
  const w = new THREE.Mesh(new THREE.PlaneGeometry(GAP, GAP, 6, 6), waterMat);
  w.rotation.x = -Math.PI / 2; w.position.set(wx(x), 0.36, wz(y)); w.receiveShadow = true; world.add(w);
}

// 유닛: 생성 스프라이트 빌보드 (없는 클래스는 캡슐 토큰)
const spriteTex = {};
for (const k of ['soldier_p', 'soldier_e', 'archer_p', 'archer_e']) {
  const t = tl.load(`assets/sprites/${k}.png`); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; spriteTex[k] = t;
}
for (const u of B.units) {
  if (u.hp <= 0) continue;
  const key = `${u.id}_${u.team.toLowerCase()}`;
  if (spriteTex[key]) {
    const sm = new THREE.SpriteMaterial({ map: spriteTex[key], transparent: true, alphaTest: 0.08 });
    const sp = new THREE.Sprite(sm);
    const h = 1.12; sp.scale.set(h * 2 / 3, h, 1);
    sp.position.set(wx(u.x), topY(u.x, u.y) + h / 2 - 0.03, wz(u.y));
    world.add(sp); continue;
  }
  const g = new THREE.Group(), col = u.team === 'P' ? 0x2d6fd6 : 0xc0392b;
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.26, 4, 12), new THREE.MeshStandardMaterial({ color: col, roughness: 0.55 })); body.position.y = 0.33;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.17, 16, 12), new THREE.MeshStandardMaterial({ color: 0xf1d6b0, roughness: 0.7 })); head.position.y = 0.68;
  const cls = { rogue: 0x555566, healer: 0xf2f2f2, mage: 0x8a4fd0 }[u.id] || 0x9aa4b2;
  const hat = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.22, 12), new THREE.MeshStandardMaterial({ color: cls, roughness: 0.6 })); hat.position.y = 0.9;
  [body, head, hat].forEach((m) => { m.castShadow = true; g.add(m); }); g.position.set(wx(u.x), topY(u.x, u.y), wz(u.y)); world.add(g);
}

// KayKit Forest Nature Pack (CC0): 나무·풀·덤불·바위
const NAMES = ['tree_pine', 'tree_leaf1', 'tree_leaf2', 'grass1', 'grass2', 'grass3', 'bush1', 'bush2', 'pebble', 'rock1', 'rock2'];
const protos = {};
const glt = new GLTFLoader();
NAMES.forEach((n) => glt.load(`assets/models/nature/${n}.gltf`, (gl) => {
  const o = gl.scene; o.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; if (m.material) { m.material.roughness = 0.9; } } });
  const box = new THREE.Box3().setFromObject(o), sz = box.getSize(new THREE.Vector3()), ctr = box.getCenter(new THREE.Vector3());
  const w = new THREE.Group(); o.position.set(-ctr.x, -box.min.y, -ctr.z); w.add(o); w.userData.h = sz.y; protos[n] = w;
}, undefined, (e) => console.error('gltf', n, e)));

function scatter() {
  const put = (name, x, y, dx, dz, targetH, rot, tint) => {
    const p = protos[name]; if (!p) return;
    const t = tint ? p.clone(true) : p.clone(true);
    const s = targetH / p.userData.h; t.scale.setScalar(s);
    t.position.set(wx(x) + dx, topY(x, y) - (B.map[y][x] === '~' ? 0 : 0), wz(y) + dz);
    t.rotation.y = rot;
    world.add(t);
  };
  // 숲 나무: 침엽수 + 활엽수
  forest.forEach(([x, y], k) => {
    const kinds = ['tree_pine', 'tree_leaf1', 'tree_leaf2'];
    const kind = kinds[Math.floor(HASH(x, y, 20) * 3) % 3];
    put(kind, x, y, (HASH(x, y, 21) - 0.5) * 0.2, (HASH(x, y, 22) - 0.5) * 0.2, 1.15 + HASH(x, y, 23) * 0.35, HASH(x, y, 24) * Math.PI * 2);
  });
  // 평지 장식: 풀 숲·덤불·돌 (가장자리 쪽, 중앙 유닛 자리 피함)
  for (let y = 0; y < C.H; y++) for (let x = 0; x < C.W; x++) {
    const t = B.map[y][x]; if (t === '~' || t === 'f') continue;
    const r = HASH(x, y, 30);
    // 풀 숲: 칸 가장자리에 2~4개
    const n = 2 + Math.floor(HASH(x, y, 31) * 3);
    for (let i = 0; i < n; i++) {
      const a = HASH(x, y, 32 + i) * Math.PI * 2, rr = 0.3 + HASH(x, y, 36 + i) * 0.14;
      const g = ['grass1', 'grass2', 'grass3'][Math.floor(HASH(x, y, 40 + i) * 3) % 3];
      put(g, x, y, Math.cos(a) * rr, Math.sin(a) * rr, 0.13 + HASH(x, y, 44 + i) * 0.08, a);
    }
    if (r < 0.22) put('bush1', x, y, 0.34 * (HASH(x, y, 50) - 0.5), 0.34 * (HASH(x, y, 51) - 0.5), 0.16, HASH(x, y, 52) * 6);
    else if (r < 0.3) put('bush2', x, y, 0.3 * (HASH(x, y, 50) - 0.5), 0.3 * (HASH(x, y, 51) - 0.5), 0.13, HASH(x, y, 52) * 6);
    if (HASH(x, y, 55) < 0.16) put(HASH(x, y, 56) < 0.5 ? 'pebble' : 'rock1', x, y, 0.36 * (HASH(x, y, 57) - 0.5), 0.36 * (HASH(x, y, 58) - 0.5), 0.08 + HASH(x, y, 59) * 0.06, HASH(x, y, 60) * 6);
    if (HASH(x, y, 61) < 0.05) put('rock2', x, y, 0.3 * (HASH(x, y, 62) - 0.5), 0.3 * (HASH(x, y, 63) - 0.5), 0.3, HASH(x, y, 64) * 6);
  }
}

// HDR 환경광 (Kervan 팩의 Poly Haven Qwantani, CC0)
if (!noenv) {
  new HDRLoader().load('assets/env/sky.hdr', (hdr) => {
    const pm = new THREE.PMREMGenerator(renderer); pm.compileEquirectangularShader();
    scene.environment = pm.fromEquirectangular(hdr).texture; scene.environmentIntensity = 0.55;
    hdr.dispose(); pm.dispose();
  }, undefined, (e) => console.error('hdr', e));
}
// 모든 로드가 끝나면 소품을 심고 준비 플래그를 세운다
THREE.DefaultLoadingManager.onLoad = () => { scatter(); window.__ready = true; };
THREE.DefaultLoadingManager.onError = (u) => console.error('load', u);

// 드래그 회전, 휠 확대
let drag = null; const el_ = renderer.domElement;
el_.addEventListener('pointerdown', (e) => { drag = [e.clientX, e.clientY]; el_.setPointerCapture(e.pointerId); });
el_.addEventListener('pointermove', (e) => { if (!drag) return; az -= (e.clientX - drag[0]) * 0.4; el = Math.max(15, Math.min(70, el + (e.clientY - drag[1]) * 0.25)); drag = [e.clientX, e.clientY]; });
el_.addEventListener('pointerup', () => (drag = null));
el_.addEventListener('wheel', (e) => { zoom = Math.max(0.6, Math.min(2.5, zoom * (e.deltaY < 0 ? 1.1 : 0.9))); e.preventDefault(); }, { passive: false });
addEventListener('resize', () => renderer.setSize(innerWidth, innerHeight));
renderer.setAnimationLoop(() => { uTime.value = performance.now() / 1000; placeCam(); renderer.render(scene, cam); });
