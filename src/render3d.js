import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
const C = window.Core;
const hp = new URLSearchParams(location.hash.slice(1));
const stage = +(hp.get('s') || 0);
let az = +(hp.get('az') || 45), el = +(hp.get('el') || 35), zoom = +(hp.get('z') || 1);
const LV = 0.5; // 높이 1단계 = 0.5 블록
const save = C.newSave(), B = C.newBattle(save, stage);

const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(2, devicePixelRatio)); renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
document.body.appendChild(renderer.domElement);
const scene = new THREE.Scene(); scene.background = new THREE.Color(0x232a38); scene.fog = new THREE.Fog(0x232a38, 25, 60);
const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, -50, 100);
function placeCam() {
  const asp = innerWidth / innerHeight, s = 6.2 / zoom;
  cam.left = -s * asp; cam.right = s * asp; cam.top = s; cam.bottom = -s; cam.updateProjectionMatrix();
  const a = az * Math.PI / 180, e = el * Math.PI / 180, r = 25;
  cam.position.set(Math.cos(a) * Math.cos(e) * r, Math.sin(e) * r + 0.8, Math.sin(a) * Math.cos(e) * r); cam.lookAt(0, 0.8, 0);
}
scene.add(new THREE.HemisphereLight(0xcfe6ff, 0x5a4a3a, 0.9));
const sun = new THREE.DirectionalLight(0xfff1d6, 2.1); sun.position.set(-7, 12, 5); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 40 }); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02;
scene.add(sun);

const loader = new THREE.TextureLoader();
const tex = (n, f) => { const t = loader.load(`assets/tex/${n}_${f}.png`); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.LinearFilter; t.anisotropy = 4; return t; };
const mat = (t) => new THREE.MeshStandardMaterial({ map: t, roughness: 0.9, metalness: 0 });
const M = {};
for (const n of ['55', '53', '24']) M[n] = { top: mat(tex(n, 'top')), l: mat(tex(n, 'left')), r: mat(tex(n, 'right')) };
const boxMats = (n) => [M[n].r, M[n].r, M[n].top, M[n].top, M[n].l, M[n].l];
const wx = (x) => x - (C.W - 1) / 2, wz = (y) => y - (C.H - 1) / 2, topY = (x, y) => (B.map[y][x] === '~' ? 0.2 : (B.hm[y][x] + 1) * LV);
const world = new THREE.Group(); scene.add(world);
const treeSpots = [];
for (let y = 0; y < C.H; y++) for (let x = 0; x < C.W; x++) {
  const t = B.map[y][x], h = B.hm[y][x];
  if (t === '~') { const m = new THREE.Mesh(new THREE.BoxGeometry(1, 0.2, 1), boxMats('24')); m.position.set(wx(x), 0.1, wz(y)); m.receiveShadow = true; world.add(m); continue; }
  const ct = (h + 1) * LV;
  if (h > 0) { const col = new THREE.Mesh(new THREE.BoxGeometry(1, h * LV, 1), boxMats('53')); col.position.set(wx(x), h * LV / 2, wz(y)); col.castShadow = col.receiveShadow = true; world.add(col); }
  const cap = new THREE.Mesh(new THREE.BoxGeometry(1, LV, 1), boxMats('55')); cap.position.set(wx(x), ct - LV / 2, wz(y)); cap.castShadow = cap.receiveShadow = true; world.add(cap);
  if (t === 'f') treeSpots.push([x, y]);
}
// 유닛(임시 토큰)
for (const u of B.units) {
  if (u.hp <= 0) continue; const g = new THREE.Group(), col = u.team === 'P' ? 0x2d6fd6 : 0xc0392b;
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 0.5, 16), new THREE.MeshStandardMaterial({ color: col, roughness: 0.6 })); body.position.y = 0.25;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 12), new THREE.MeshStandardMaterial({ color: 0xf1d6b0, roughness: 0.7 })); head.position.y = 0.64;
  const cls = { soldier: 0x9aa4b2, archer: 0x3f8f4f, rogue: 0x555566, healer: 0xf2f2f2, mage: 0x8a4fd0 }[u.id];
  const hat = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.22, 12), new THREE.MeshStandardMaterial({ color: cls })); hat.position.y = 0.88;
  [body, head, hat].forEach((m) => { m.castShadow = true; g.add(m); }); g.position.set(wx(u.x), topY(u.x, u.y), wz(u.y)); world.add(g);
}
// 나무: 카탈로그 GLB
const files = ['groveBloom', 'ancientGuardian', 'forkedShrine', 'stormClaw'];
let pending = treeSpots.length ? files.length : 0; window.__ready = !pending;
const glt = new GLTFLoader(), protos = [];
files.forEach((f, i) => glt.load(`assets/models/${f}.glb`, (gl) => {
  const o = gl.scene, box = new THREE.Box3().setFromObject(o), sz = box.getSize(new THREE.Vector3()), s = 1.15 / sz.y;
  o.scale.setScalar(s); o.position.y -= box.min.y * s; const w = new THREE.Group(); w.add(o); protos[i] = w;
  if (--pending === 0) { treeSpots.forEach(([x, y], k) => { const t = protos[(x * 3 + y * 5 + k) % protos.length].clone(true); t.position.set(wx(x), topY(x, y), wz(y)); t.rotation.y = (x * 1.7 + y * 2.3); t.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } }); world.add(t); }); window.__ready = true; }
}, undefined, (e) => { console.error('glb', f, e); if (--pending === 0) window.__ready = true; }));

// 드래그 회전, 휠 확대
let drag = null; const el_ = renderer.domElement;
el_.addEventListener('pointerdown', (e) => { drag = [e.clientX, e.clientY]; el_.setPointerCapture(e.pointerId); });
el_.addEventListener('pointermove', (e) => { if (!drag) return; az -= (e.clientX - drag[0]) * 0.4; el = Math.max(15, Math.min(70, el + (e.clientY - drag[1]) * 0.25)); drag = [e.clientX, e.clientY]; });
el_.addEventListener('pointerup', () => (drag = null));
el_.addEventListener('wheel', (e) => { zoom = Math.max(0.6, Math.min(2.5, zoom * (e.deltaY < 0 ? 1.1 : 0.9))); e.preventDefault(); }, { passive: false });
addEventListener('resize', () => renderer.setSize(innerWidth, innerHeight));
renderer.setAnimationLoop(() => { placeCam(); renderer.render(scene, cam); });
