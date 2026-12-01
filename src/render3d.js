import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const C = window.Core;
const hp = new URLSearchParams(location.hash.slice(1));
const stage = +(hp.get('s') || 0);
let az = +(hp.get('az') || 45), el = +(hp.get('el') || 35), zoom = +(hp.get('z') || 1);
const noenv = hp.has('noenv'), noui = hp.has('noui');
const LV = 0.5;
const KEY = 'od-lore-save-v1';
const save = (() => { try { return C.migrate(JSON.parse(localStorage.getItem(KEY)) || C.newSave()); } catch (e) { return C.newSave(); } })();
const persist = () => localStorage.setItem(KEY, JSON.stringify(save));
if (hp.get('squad')) { save.squad = hp.get('squad').split(','); const lv = +(hp.get('slv') || 8); save.squad.forEach((id) => (save.levels[id] = lv)); save.costCap = 99; } // dev 캡처용
let skI = 0;
const B = C.newBattle(save, stage, hp.has('co') ? +hp.get('co') : hp.has('ch'));
if (hp.has('od')) { B.od.P = +hp.get('od'); B.od.E = +hp.get('od'); } // dev 캡처용
const HASH = (x, y, s = 0) => { let h = (x * 73856093) ^ (y * 19349663) ^ (s * 83492791); h = (h ^ (h >>> 13)) * 0x5bd1e995; return ((h ^ (h >>> 15)) >>> 0) / 4294967296; };

const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(2, devicePixelRatio)); renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15;
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const THEME = C.STAGES[stage].theme || 'grass';
const TH = {
  grass: { sky: [0x6ea8de, 0xdfe9ef], ground: 0x3d4a2e, water: [0x2e6da8, 0], trees: ['tree_pine', 'tree_leaf1', 'tree_leaf2'], tufts: 1 },
  autumn: { top: 'autumn_top', side: 'autumn_side', tint: [1.05, 0.95, 0.85], sky: [0xd98a4e, 0xf3dcc0], ground: 0x4a3a28, water: [0x3a6f8f, 0], trees: ['tree_leaf1', 'tree_leaf2'], tufts: 1 },
  swamp: { top: 'swamp_top', side: 'swamp_side', tint: [0.85, 0.95, 0.8], sky: [0x6f8f6a, 0xcfdcc0], ground: 0x2c3a26, water: [0x3f6b3a, 0], trees: ['tree_leaf1', 'tree_leaf2'], tufts: 1 },
  dungeon: { top: 'dungeon_top', side: 'dungeon_side', tint: [0.95, 0.98, 1.1], sky: [0x2b2f45, 0x6b7088], ground: 0x1d1f2b, water: [0x1d4a66, 0], trees: ['rock2'], tufts: 0 },
  snow: { top: 'snow_top', side: 'snow_side', tint: [1.3, 1.34, 1.42], sky: [0x8fb4d8, 0xeaf2f8], ground: 0xcfd9e2, water: [0x8fd0e8, 0], trees: ['tree_pine'], tufts: 0 },
  desert: { top: 'desert_top', side: 'desert_side', tint: [1.1, 1.0, 0.85], sky: [0x8ec0e8, 0xf6e6c8], ground: 0xb89a6a, water: [0x3aa6b0, 0], trees: ['rock2'], tufts: 0 },
  lava: { top: 'lava_top', side: 'lava_side', tint: [1.2, 0.9, 0.85], sky: [0x5a2a22, 0xd9885a], ground: 0x1a0d0a, water: [0xff4a0a, 0xc02000], trees: ['rock2'], tufts: 0 },
}[THEME];
const SKY_TOP = new THREE.Color(TH.sky[0]), SKY_BOT = new THREE.Color(TH.sky[1]);
scene.fog = new THREE.Fog(SKY_BOT.getHex(), 24, 60);
{
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: SKY_TOP }, bot: { value: SKY_BOT } },
    vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: 'uniform vec3 top; uniform vec3 bot; varying vec3 vP; void main(){ float t = clamp(normalize(vP).y * 1.6 + 0.25, 0.0, 1.0); gl_FragColor = vec4(mix(bot, top, t), 1.0); }',
  });
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(90, 24, 12), skyMat));
}

const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, -50, 200);
function placeCam() {
  const asp = innerWidth / innerHeight, s = 6.2 * (Math.max(B.W, B.H) + 1) / 9 / Math.min(1, asp * 1.15) / zoom;
  cam.left = -s * asp; cam.right = s * asp; cam.top = s; cam.bottom = -s; cam.updateProjectionMatrix();
  const a = az * Math.PI / 180, e = el * Math.PI / 180, r = 25;
  cam.position.set(Math.cos(a) * Math.cos(e) * r, Math.sin(e) * r + 0.8, Math.sin(a) * Math.cos(e) * r); cam.lookAt(0, 0.8, 0);
}
scene.add(new THREE.HemisphereLight(0xcfe6ff, 0x6a5a44, 0.35));
const sun = new THREE.DirectionalLight(0xfff0d8, 2.7); sun.position.set(-7, 12, 5); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 40 });
sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02; scene.add(sun);

const tl = new THREE.TextureLoader();
function pbrMats(base, tints) {
  const out = [], maps = [], nors = [];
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
const TINTS = {
  grass: [[1.0, 1.0, 1.0], [0.95, 1.0, 0.93], [1.04, 1.05, 1.0], [0.91, 0.97, 0.88]],
  earth: [[1.08, 1.04, 0.96], [1.02, 0.98, 0.9], [1.12, 1.08, 1.0], [1.06, 1.0, 0.92]],
};
const grassM = pbrMats('grass', TINTS.grass), dirtM = pbrMats('dirt', TINTS.earth), stoneM = pbrMats('stone', TINTS.earth), gravelM = pbrMats('gravel', TINTS.earth);
function themeMats(file, tint) {
  const out = [];
  for (let rr = 0; rr < 4; rr++) {
    const map = tl.load(`assets/tex/themes/${file}.jpg`); map.colorSpace = THREE.SRGBColorSpace; map.wrapS = map.wrapT = THREE.RepeatWrapping; map.anisotropy = 4;
    map.center.set(0.5, 0.5); map.rotation = rr * Math.PI / 2;
    out.push(new THREE.MeshStandardMaterial({ map, color: new THREE.Color(tint[0], tint[1], tint[2]), roughness: 0.95, metalness: 0, vertexColors: true }));
  }
  return out;
}
const tTop = TH.top ? themeMats(TH.top, TH.tint) : grassM, tSide = TH.side ? themeMats(TH.side, TH.tint.map((v) => v * 0.8)) : stoneM, tEarth = TH.side ? tSide : dirtM, tBed = TH.side ? tSide : gravelM;
const pickMat = (arr, x, y, s) => arr[Math.floor(HASH(x, y, s) * arr.length) % arr.length];

function bakeAO(geo, lo, hi, pow_ = 0.75) {
  const p = geo.attributes.position, col = new Float32Array(p.count * 3);
  let mn = Infinity, mx = -Infinity; for (let i = 0; i < p.count; i++) { mn = Math.min(mn, p.getY(i)); mx = Math.max(mx, p.getY(i)); }
  for (let i = 0; i < p.count; i++) { const t = Math.pow((p.getY(i) - mn) / Math.max(1e-6, mx - mn), pow_); const v = lo + (hi - lo) * t; col[i * 3] = col[i * 3 + 1] = col[i * 3 + 2] = v; }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return geo;
}
const GAP = 0.96;
const capGeo = bakeAO(new RoundedBoxGeometry(GAP, LV, GAP, 2, 0.045), 0.86, 1);
const colGeos = {};
for (let h = 1; h <= 3; h++) colGeos[h] = bakeAO(new RoundedBoxGeometry(GAP, h * LV, GAP, 2, 0.045), 0.6, 1);
const bedGeo = bakeAO(new RoundedBoxGeometry(GAP, 0.3, GAP, 2, 0.03), 0.78, 1);

const wx = (x) => x - (B.W - 1) / 2, wz = (y) => y - (B.H - 1) / 2;
const topY = (x, y) => (B.map[y][x] === '~' ? 0.3 : (B.hm[y][x] + 1) * LV);
const world = new THREE.Group(); scene.add(world);
{
  const g = new THREE.Mesh(new THREE.PlaneGeometry(B.W + 2.5, B.H + 2.5), new THREE.MeshStandardMaterial({ color: TH.ground, roughness: 1 }));
  g.rotation.x = -Math.PI / 2; g.position.y = -0.02; g.receiveShadow = true; world.add(g);
}
const mesh6 = (geo, mats) => new THREE.Mesh(geo, mats);
const forest = [], water = [], pickPlanes = [];
const pickMatInv = new THREE.MeshBasicMaterial({ visible: false });
for (let y = 0; y < B.H; y++) for (let x = 0; x < B.W; x++) {
  const t = B.map[y][x], h = B.hm[y][x];
  if (t === '~') {
    const bed = mesh6(bedGeo, [3, 4, 5, 6, 7, 8].map((s) => pickMat(tBed, x, y, s)));
    bed.position.set(wx(x), 0.15, wz(y)); bed.receiveShadow = true; world.add(bed); water.push([x, y]);
  } else {
    const ct = (h + 1) * LV;
    if (h > 0) {
      const side = [pickMat(TH.side ? tSide : stoneM,x,y,1), pickMat(TH.side ? tSide : stoneM,x,y,2)];
      const col = mesh6(colGeos[h], [side[0], side[1], pickMat(tEarth,x,y,9), pickMat(tEarth,x,y,10), side[1], side[0]]);
      col.position.set(wx(x), h * LV / 2, wz(y)); col.castShadow = col.receiveShadow = true; world.add(col);
    }
    const top = pickMat(tTop,x,y,0), eside = pickMat(tEarth,x,y,11);
    const cap = mesh6(capGeo, [eside, eside, top, pickMat(tEarth,x,y,12), eside, eside]);
    cap.position.set(wx(x), ct - LV / 2, wz(y)); cap.castShadow = cap.receiveShadow = true; world.add(cap);
    if (t === 'f') forest.push([x, y]);
  }
  const pp = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), pickMatInv);
  pp.rotation.x = -Math.PI / 2; pp.position.set(wx(x), topY(x, y) + 0.02, wz(y)); pp.userData = { x, y };
  world.add(pp); pickPlanes.push(pp);
}

const uTime = { value: 0 };
const waterMat = new THREE.MeshStandardMaterial({ color: TH.water[0], emissive: TH.water[1], emissiveIntensity: TH.water[1] ? 0.6 : 0, transparent: true, opacity: TH.water[1] ? 0.95 : 0.78, roughness: 0.18, metalness: 0 });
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

// ===== 유닛 비주얼 =====
const UNIT_H = 1.12;
const spriteTex = {};
const spriteFile = {};
function getSpriteTex(key) {
  const m = key.match(/^(.*)_([pe])$/); if (!m || !C.CLASSES[m[1]]) return null;
  const f = `${C.CLASSES[m[1]].sprite}_${m[2]}`;
  if (!spriteFile[f]) { const tx = tl.load(`assets/sprites/${f}.png`); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4; spriteFile[f] = tx; }
  return spriteFile[f];
}
// 공격 이펙트 시트 (CC-BY 3.0 Clint Bellanger): 8열 프레임 x 8행 방향 (행: W,NW,N,NE,E,SE,S,SW)
const fxTex = {};
for (const f of ['fireball', 'icicle']) {
  const t = tl.load(`assets/fx/${f}.png`); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.NearestFilter; fxTex[f] = t;
}
const unitObjs = new Map(); // unit -> {root, mat, hpCv, hpTex, hpSp}
function unitBaseY(u) { return topY(u.x, u.y); }
function makeHpBar(u) {
  const cv = document.createElement('canvas'); cv.width = 64; cv.height = 12;
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
  sp.scale.set(0.56, 0.105, 1); sp.renderOrder = 9;
  return { cv, tex, sp };
}
function drawHp(u) {
  const o = unitObjs.get(u); if (!o) return;
  const g = o.hpCv.getContext('2d'); g.clearRect(0, 0, 64, 12);
  g.fillStyle = 'rgba(10,10,14,.85)'; g.fillRect(0, 0, 64, 12);
  g.fillStyle = u.team === 'P' ? '#4fc27a' : '#e05545'; g.fillRect(1.5, 1.5, 61 * Math.max(0, u.hp) / u.maxhp, 9);
  o.hpTex.needsUpdate = true;
}
function makeUnitObj(u) {
  const root = new THREE.Group();
  const key = `${u.id}_${u.team.toLowerCase()}`;
  let bodyMat = null;
  if (getSpriteTex(key)) {
    bodyMat = new THREE.SpriteMaterial({ map: getSpriteTex(key), transparent: true, alphaTest: 0.08 });
    const sp = new THREE.Sprite(bodyMat);
    sp.scale.set(UNIT_H * 2 / 3, UNIT_H, 1); sp.position.y = UNIT_H / 2 - 0.03; root.add(sp);
  } else {
    const col = u.team === 'P' ? 0x2d6fd6 : 0xc0392b;
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.26, 4, 12), new THREE.MeshStandardMaterial({ color: col, roughness: 0.55 })); body.position.y = 0.33; body.castShadow = true; root.add(body);
  }
  const tc = u.team === 'P' ? 0x3f8fff : 0xff4646;
  const disc = new THREE.Mesh(new THREE.CircleGeometry(0.36, 28), new THREE.MeshBasicMaterial({ color: tc, transparent: true, opacity: 0.42, depthWrite: false }));
  disc.rotation.x = -Math.PI / 2; disc.position.y = 0.025; disc.renderOrder = 3; root.add(disc);
  const trim = new THREE.Mesh(new THREE.RingGeometry(0.33, 0.4, 28), new THREE.MeshBasicMaterial({ color: u.team === 'P' ? 0xcfe4ff : 0xffd0c8, transparent: true, opacity: 0.95, side: THREE.DoubleSide, depthWrite: false }));
  trim.rotation.x = -Math.PI / 2; trim.position.y = 0.03; trim.renderOrder = 3; root.add(trim);
  if (u.team === 'E') {
    const cv = document.createElement('canvas'); cv.width = cv.height = 64; const cg = cv.getContext('2d');
    const gr = cg.createRadialGradient(32, 32, 4, 32, 32, 32); gr.addColorStop(0, 'rgba(255,225,215,.75)'); gr.addColorStop(1, 'rgba(255,225,215,0)');
    cg.fillStyle = gr; cg.fillRect(0, 0, 64, 64);
    const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, depthWrite: false }));
    gl.scale.set(UNIT_H * 0.9, UNIT_H * 0.9, 1); gl.position.y = UNIT_H * 0.45; gl.position.z = -0.01; gl.renderOrder = 2; root.add(gl);
  }
  const hb = makeHpBar(u); hb.sp.position.y = UNIT_H + 0.18; root.add(hb.sp);
  root.position.set(wx(u.x), unitBaseY(u), wz(u.y));
  world.add(root);
  const obj = { root, mat: bodyMat, hpCv: hb.cv, hpTex: hb.tex, hpSp: hb.sp };
  unitObjs.set(u, obj); drawHp(u);
  return obj;
}
for (const u of B.units) if (u.hp > 0) makeUnitObj(u);

// 선택 링
const ring = new THREE.Mesh(new THREE.RingGeometry(0.3, 0.42, 28), new THREE.MeshBasicMaterial({ color: 0xffd34d, transparent: true, opacity: 0.95, side: THREE.DoubleSide, depthWrite: false }));
ring.rotation.x = -Math.PI / 2; ring.visible = false; ring.renderOrder = 5; world.add(ring);
// 하이라이트 칸
const hlGroup = new THREE.Group(); world.add(hlGroup);
const hlGeo = new THREE.PlaneGeometry(GAP * 0.94, GAP * 0.94);
const hlBlue = new THREE.MeshBasicMaterial({ color: 0x3f8fff, transparent: true, opacity: 0.4, depthWrite: false });
const hlRed = new THREE.MeshBasicMaterial({ color: 0xff4646, transparent: true, opacity: 0.45, depthWrite: false });
const hlGreen = new THREE.MeshBasicMaterial({ color: 0x53e08a, transparent: true, opacity: 0.45, depthWrite: false });
function showHl(tiles, mat) {
  hlGroup.clear();
  for (const [x, y] of tiles) {
    const m = new THREE.Mesh(hlGeo, mat); m.rotation.x = -Math.PI / 2;
    m.position.set(wx(x), topY(x, y) + 0.03, wz(y)); m.renderOrder = 4; hlGroup.add(m);
  }
}
// 곡선 가이드라인 (이동 추적 / 공격 아크): 굵은 스트라이프 튜브 + 흐르는 애니메이션
let guideTex = null;
function getGuideTex() {
  if (guideTex) return guideTex;
  const cv = document.createElement('canvas'); cv.width = 64; cv.height = 8;
  const g = cv.getContext('2d'); g.fillStyle = '#ffffff'; g.fillRect(0, 0, 38, 8);
  guideTex = new THREE.CanvasTexture(cv); guideTex.wrapS = THREE.RepeatWrapping;
  return guideTex;
}
let guide = null, guideInner = null, guideRing = null;
function setGuide(points, color) {
  for (const m of [guide, guideInner, guideRing]) if (m) { world.remove(m); m.geometry.dispose(); m.material.dispose(); }
  guide = guideInner = guideRing = null;
  if (!points || points.length < 2) return;
  const curve = points.length === 3
    ? new THREE.QuadraticBezierCurve3(points[0], points[1], points[2])
    : new THREE.CatmullRomCurve3(points);
  const len = curve.getLength(), segs = Math.max(20, Math.round(len * 10));
  // 바탕 튜브: 선명한 단색
  guide = new THREE.Mesh(new THREE.TubeGeometry(curve, segs, 0.042, 6, false),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.92, depthTest: false }));
  guide.renderOrder = 7; world.add(guide);
  // 스트라이프 튜브: 흐르는 하이라이트
  const tex = getGuideTex().clone(); tex.needsUpdate = true; tex.repeat.set(Math.max(3, Math.round(len * 3.2)), 1);
  guideInner = new THREE.Mesh(new THREE.TubeGeometry(curve, segs, 0.02, 6, false),
    new THREE.MeshBasicMaterial({ color: 0xffffff, map: tex, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthTest: false }));
  guideInner.renderOrder = 8; world.add(guideInner);
  // 도착점 링
  const end = points[points.length - 1];
  guideRing = new THREE.Mesh(new THREE.RingGeometry(0.24, 0.36, 26),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.95, side: THREE.DoubleSide, depthTest: false }));
  guideRing.rotation.x = -Math.PI / 2; guideRing.position.set(end.x, end.y + 0.02, end.z); guideRing.renderOrder = 8; world.add(guideRing);
}
// 공격 포물선: 유닛 머리 위로 높이 솟았다가 목표 상단으로 떨어지는 궤적 (유닛을 가리지 않게 정점을 높게)
function arcCurve(fx, fy, tx, ty) {
  const s = new THREE.Vector3(wx(fx), topY(fx, fy) + 1.0, wz(fy));
  const e = new THREE.Vector3(wx(tx), topY(tx, ty) + 0.78, wz(ty));
  const d = s.distanceTo(e), mid = s.clone().lerp(e, 0.5);
  mid.y = Math.max(s.y, e.y) + 0.75 + d * 0.26;
  return new THREE.QuadraticBezierCurve3(s, mid, e);
}
function attackArc(a, tx, ty, color) {
  const c = arcCurve(a.x, a.y, tx, ty);
  setGuide([c.v0, c.v1, c.v2], color);
}
function movePath(u, tx, ty) { // core 규칙 BFS + 경로 복원
  const key = (x, y) => x + ',' + y;
  const best = { [key(u.x, u.y)]: 0 }, par = {};
  const q = [[u.x, u.y]];
  while (q.length) {
    const [x, y] = q.shift();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= B.W || ny >= B.H) continue;
      const o = C.at(B, nx, ny); if (o && o.team !== u.team) continue;
      const dh = B.hm[ny][nx] - B.hm[y][x]; if (dh > 1 || dh < -2) continue;
      const c = best[key(x, y)] + C.TERRAIN[B.map[ny][nx]].cost + (dh > 0 ? 1 : 0); if (c > u.mov) continue;
      if (best[key(nx, ny)] === undefined || c < best[key(nx, ny)]) { best[key(nx, ny)] = c; par[key(nx, ny)] = [x, y]; q.push([nx, ny]); }
    }
  }
  if (best[key(tx, ty)] === undefined) return null;
  const path = [[tx, ty]]; let cur = [tx, ty];
  while (par[key(cur[0], cur[1])]) { cur = par[key(cur[0], cur[1])]; path.unshift(cur); }
  return path;
}
function moveGuide(u, tx, ty) {
  const path = movePath(u, tx, ty); if (!path) return setGuide(null);
  setGuide(path.map(([x, y]) => new THREE.Vector3(wx(x), topY(x, y) + 0.28, wz(y))), 0x35b6ff);
}

// KayKit Forest 소품
const NAMES = ['tree_pine', 'tree_leaf1', 'tree_leaf2', 'grass1', 'grass2', 'grass3', 'bush1', 'bush2', 'pebble', 'rock1', 'rock2'];
const protos = {};
const ldEl = document.createElement('div'); ldEl.textContent = '맵 불러오는 중…'; ldEl.style.cssText = "position:fixed;left:50%;top:46%;transform:translate(-50%,-50%);padding:10px 22px;background:#1b1510e6;color:#e9dfc8;border:1px solid #c9a24a;border-radius:3px;font:600 14px 'Noto Sans KR',system-ui;z-index:50;pointer-events:none"; document.body.appendChild(ldEl); setTimeout(() => ldEl.remove(), 30000);
const decor = new THREE.Group(); world.add(decor); let nDone = 0, scattered = false;
const glt = new GLTFLoader();
NAMES.forEach((n) => glt.load(`assets/models/nature/${n}.gltf`, (gl) => {
  const o = gl.scene; o.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; if (m.material) m.material.roughness = 0.9; } });
  const box = new THREE.Box3().setFromObject(o), sz = box.getSize(new THREE.Vector3()), ctr = box.getCenter(new THREE.Vector3());
  const w = new THREE.Group(); o.position.set(-ctr.x, -box.min.y, -ctr.z); w.add(o); w.userData.h = sz.y; protos[n] = w; modelDone();
}, undefined, (e) => { console.error('gltf', n, e); modelDone(); }));
function modelDone() { if (++nDone === NAMES.length && !scattered) { scattered = true; scatter(); ldEl.remove(); } }
function scatter() {
  const put = (name, x, y, dx, dz, targetH, rot) => {
    const p = protos[name]; if (!p) return;
    const t = p.clone(true), s = targetH / p.userData.h; t.scale.setScalar(s);
    t.position.set(wx(x) + dx, topY(x, y), wz(y) + dz); t.rotation.y = rot; decor.add(t);
  };
  forest.forEach(([x, y]) => {
    const kinds = TH.trees;
    put(kinds[Math.floor(HASH(x, y, 20) * kinds.length) % kinds.length], x, y, (HASH(x, y, 21) - 0.5) * 0.2, (HASH(x, y, 22) - 0.5) * 0.2, 1.15 + HASH(x, y, 23) * 0.35, HASH(x, y, 24) * Math.PI * 2);
  });
  for (let y = 0; y < B.H; y++) for (let x = 0; x < B.W; x++) {
    const t = B.map[y][x]; if (t === '~' || t === 'f') continue;
    const r = HASH(x, y, 30), n = 2 + Math.floor(HASH(x, y, 31) * 3);
    for (let i = 0; i < (TH.tufts ? n : 0); i++) {
      const a = HASH(x, y, 32 + i) * Math.PI * 2, rr = 0.3 + HASH(x, y, 36 + i) * 0.14;
      put(['grass1', 'grass2', 'grass3'][Math.floor(HASH(x, y, 40 + i) * 3) % 3], x, y, Math.cos(a) * rr, Math.sin(a) * rr, 0.13 + HASH(x, y, 44 + i) * 0.08, a);
    }
    if (!TH.tufts) { /* no bushes */ } else if (r < 0.22) put('bush1', x, y, 0.34 * (HASH(x, y, 50) - 0.5), 0.34 * (HASH(x, y, 51) - 0.5), 0.16, HASH(x, y, 52) * 6);
    else if (r < 0.3) put('bush2', x, y, 0.3 * (HASH(x, y, 50) - 0.5), 0.3 * (HASH(x, y, 51) - 0.5), 0.13, HASH(x, y, 52) * 6);
    if (HASH(x, y, 55) < 0.16) put(HASH(x, y, 56) < 0.5 ? 'pebble' : 'rock1', x, y, 0.36 * (HASH(x, y, 57) - 0.5), 0.36 * (HASH(x, y, 58) - 0.5), 0.08 + HASH(x, y, 59) * 0.06, HASH(x, y, 60) * 6);
    if (HASH(x, y, 61) < 0.05) put('rock2', x, y, 0.3 * (HASH(x, y, 62) - 0.5), 0.3 * (HASH(x, y, 63) - 0.5), 0.3, HASH(x, y, 64) * 6);
  }
}
if (!noenv) {
  new HDRLoader().load('assets/env/sky.hdr', (hdr) => {
    const pm = new THREE.PMREMGenerator(renderer); pm.compileEquirectangularShader();
    scene.environment = pm.fromEquirectangular(hdr).texture; scene.environmentIntensity = 0.55;
    hdr.dispose(); pm.dispose();
  }, undefined, (e) => console.error('hdr', e));
}
THREE.DefaultLoadingManager.onLoad = () => { if (!scattered && nDone === NAMES.length) { scattered = true; scatter(); } window.__ready = true; };
THREE.DefaultLoadingManager.onError = (u) => console.error('load', u);

// ===== 애니메이션 =====
const anims = [];
function tween(dur, fn) { return new Promise((res) => anims.push({ t: 0, dur, fn, res })); }
function tickAnims(dt) {
  for (let i = anims.length - 1; i >= 0; i--) {
    const a = anims[i]; a.t += dt; const k = Math.min(1, a.t / a.dur);
    a.fn(k);
    if (k >= 1) { anims.splice(i, 1); a.res(); }
  }
}
async function animMove(u, path) {
  if (window.Snd) { Snd.sfx('step', 0.8); }
  const o = unitObjs.get(u); if (!o || !path || path.length < 2) return;
  for (let i = 1; i < path.length; i++) {
    const [fx, fy] = path[i - 1], [tx2, ty2] = path[i];
    const from = new THREE.Vector3(wx(fx), topY(fx, fy), wz(fy)), to = new THREE.Vector3(wx(tx2), topY(tx2, ty2), wz(ty2));
    await tween(0.14 / speed, (k) => { o.root.position.lerpVectors(from, to, k); o.root.position.y += Math.sin(k * Math.PI) * 0.12; });
  }
}
async function animProjectile(a, tx, ty, color, cls) {
  if (window.Snd) { Snd.sfx(cls && C.CLASSES[cls] && C.CLASSES[cls].magic ? 'fire' : 'bow', 0.9); }
  const curve = arcCurve(a.x, a.y, tx, ty);
  const e = curve.v2.clone();
  const SEG = 48;
  // 굵고 선명한 포물선 궤적: 코어 튜브 + 외곽 글로우 튜브 (additve)
  const coreMat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false });
  const glowMat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.32, blending: THREE.AdditiveBlending, depthWrite: false });
  const coreGeo = new THREE.TubeGeometry(curve, SEG, 0.028, 6, false);
  const glowGeo = new THREE.TubeGeometry(curve, SEG, 0.075, 6, false);
  const core = new THREE.Mesh(coreGeo, coreMat), glow = new THREE.Mesh(glowGeo, glowMat);
  core.renderOrder = 7; glow.renderOrder = 7;
  const coreIdx = coreGeo.index.count, glowIdx = glowGeo.index.count;
  coreGeo.setDrawRange(0, 0); glowGeo.setDrawRange(0, 0);
  world.add(core); world.add(glow);
  // 탄두: 클래스별 이펙트 스프라이트(마법=화염구, 궁수계=고드름), 없으면 글로우 볼
  const fx = cls && C.CLASSES[cls] ? (C.CLASSES[cls].magic ? 'fireball' : (C.CLASSES[cls].grp === 'R' ? 'icicle' : null)) : null;
  let ball, ballTex = null;
  if (fx) {
    const base = fxTex[fx]; ballTex = base.image ? base.clone() : base; ballTex.needsUpdate = true; ballTex.repeat.set(1 / 8, 1 / 8);
    ball = new THREE.Sprite(new THREE.SpriteMaterial({ map: ballTex, transparent: true, depthWrite: false }));
    if (['necromancer', 'nightmare', 'summoner'].includes(cls)) ball.material.color.set(0xc07bff); // 암흑폭발: 보라 틴트
    ball.scale.set(0.85, 0.85, 1);
  } else {
    ball = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 10), new THREE.MeshBasicMaterial({ color: 0xffffff, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false }));
  }
  ball.renderOrder = 8; world.add(ball);
  const pv = new THREE.Vector3();
  await tween(Math.max(0.22, 0.45 / speed), (k) => {
    curve.getPoint(k, ball.position);
    coreGeo.setDrawRange(0, Math.floor(coreIdx * k)); glowGeo.setDrawRange(0, Math.floor(glowIdx * k));
    if (ballTex) {
      // 화면 기준 비행 방향으로 시트의 행 선택
      const p0 = pv.copy(ball.position).project(cam), p1 = curve.getPoint(Math.min(1, k + 0.03)).project(cam);
      const th = Math.atan2(-(p1.y - p0.y), p1.x - p0.x) * 180 / Math.PI;
      const row = ((4 + Math.round(th / 45)) % 8 + 8) % 8, col = Math.floor(k * 24) % 8;
      ballTex.offset.set(col / 8, 1 - (row + 1) / 8);
    } else {
      const p = 1 + Math.sin(k * Math.PI * 6) * 0.15; ball.scale.setScalar(p);
    }
  });
  world.remove(ball);
  if (ballTex) { ball.material.dispose(); if (ballTex !== fxTex[fx]) ballTex.dispose(); } else { ball.geometry.dispose(); ball.material.dispose(); }
  // 명중 섬광
  const flash = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 10), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false }));
  flash.position.copy(e); world.add(flash);
  await Promise.all([
    tween(0.3 / speed, (k) => { flash.scale.setScalar(1 + k * 3.2); flash.material.opacity = 0.9 * (1 - k); }),
    tween(0.55 / speed, (k) => { coreMat.opacity = 0.95 * (1 - k); glowMat.opacity = 0.32 * (1 - k); }),
  ]);
  world.remove(flash); flash.geometry.dispose(); flash.material.dispose();
  world.remove(core); world.remove(glow); coreGeo.dispose(); glowGeo.dispose(); coreMat.dispose(); glowMat.dispose();
}
async function animStrike(u, t) { // 근거리: 돌진 + 베기
  if (window.Snd) { Snd.sfx(Math.random() < 0.5 ? 'hit' : 'hit2', 0.9); }
  const o = unitObjs.get(u); if (!o) return;
  const home = o.root.position.clone();
  const tv = new THREE.Vector3(wx(t.x), topY(t.x, t.y), wz(t.y));
  const lunge = home.clone().lerp(tv, 0.72); lunge.y = Math.max(home.y, tv.y) + 0.18;
  await tween(Math.max(0.1, 0.16 / speed), (k) => o.root.position.lerpVectors(home, lunge, k));
  const e = new THREE.Vector3(wx(t.x), topY(t.x, t.y) + 0.62, wz(t.y));
  const slash = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.1), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  slash.position.copy(e); slash.renderOrder = 8; world.add(slash);
  const flash = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 10), new THREE.MeshBasicMaterial({ color: 0xfff2c8, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false }));
  flash.position.copy(e); world.add(flash);
  await tween(0.24 / speed, (k) => {
    slash.quaternion.copy(cam.quaternion); slash.rotateZ(-0.7);
    slash.scale.set(1 + k * 0.5, 1 + k * 2.2, 1); slash.material.opacity = 0.95 * (1 - k);
    flash.scale.setScalar(1 + k * 3); flash.material.opacity = 0.9 * (1 - k);
  });
  world.remove(slash); slash.geometry.dispose(); slash.material.dispose();
  world.remove(flash); flash.geometry.dispose(); flash.material.dispose();
  await tween(Math.max(0.1, 0.18 / speed), (k) => o.root.position.lerpVectors(lunge, home, k));
  o.root.position.copy(home);
}
// ===== 픽셀FX 이펙트 (MIT, patch-gg/pixelfx 한글판 sigco3111/pixelfx-ko): 스킬 연출 =====
let fxIdx = null; const fxLoad = {};
function fxIndex() { if (!fxIdx) fxIdx = fetch('assets/fx2/index.json').then((r) => r.json()).catch(() => ({})); return fxIdx; }
function fxSheet(id) {
  if (fxLoad[id]) return fxLoad[id];
  return (fxLoad[id] = fxIndex().then((ix) => { const m = ix[id]; if (!m) return null; return new Promise((res) => { tl.load('assets/fx2/' + m.file, (tx) => { tx.colorSpace = THREE.SRGBColorSpace; tx.magFilter = THREE.NearestFilter; tx.minFilter = THREE.NearestFilter; tx.generateMipmaps = false; res({ m, tx }); }, undefined, () => res(null)); }); }));
}
// 스킬 이름과 종류로 이펙트 선택: [이름 정규식, 단일 효과, 범위 효과, 폭(칸), 범위 폭(칸), 시전 효과]
const FXR = [
  [/번개|낙뢰|전격/, 'lightning/lightning-strike', 'lightning/chain-lightning', 1.6, 3.2, 'lightning/charge-up'],
  [/얼음|냉기|빙창|눈보라/, 'ice/ice-shatter', 'ice/frost-nova', 1.7, 3.4, 'arcane/spell-charge'],
  [/유성|운석/, 'fire/meteor', 'fire/meteor', 2.6, 4.2, 'arcane/spell-charge'],
  [/화염|불|지옥불|용의 숨결|융단|폭격|지뢰|포탑|요새/, 'explosions/small-explosion', 'explosions/big-explosion', 2.0, 3.8, 'arcane/spell-charge'],
  [/독|포자|악취|안개/, 'nature/poison-cloud', 'nature/poison-cloud', 1.9, 3.4, null],
  [/지진|대지|지축|짓밟|쿵|돌진 강타/, 'impacts/ground-slam', 'nature/quake', 2.0, 3.6, null],
  [/해골|좀비|악마|소환|저주|공포|죽음|원한|영혼|사령|흡혈|흡수|썩은/, 'shadow/dark-explosion', 'shadow/necro-skulls', 2.2, 3.4, 'arcane/spell-charge'],
  [/그림자|은신|붙잡기|혼란|모래/, 'shadow/curse', 'shadow/curse', 1.4, 2.6, null],
  [/천사|신성|화려|부활|기적|심판/, 'holy/smite', 'holy/sunburst', 1.9, 3.4, 'arcane/spell-charge'],
  [/돌진|급습|급강하/, 'moves/dash-strike', 'moves/dash-strike', 2.0, 2.6, null],
  [/칼춤|난타|삼중|속사|멀티|연발|세 머리|물어뜯기/, 'melee/dagger-flurry', 'melee/spin-slash', 1.6, 2.8, null],
  [/회오리|베기|꼬리치기|광역 돌격|분노|함성/, 'melee/heavy-cleave', 'melee/spin-slash', 1.8, 3.0, null],
  [/강타|치명|화려|몽둥이|도끼|주먹|밀치기|들이받기|급소|회심|헤드샷|정밀|조준|독검|찌르기|창/, 'melee/heavy-cleave', 'melee/spin-slash', 1.7, 3.0, null],
  [/표창|화살|사격|탄|독침|독니|발톱|깃털/, 'impacts/bullet-impact', 'impacts/hit-spark', 1.3, 2.4, null],
];
function fxFor(u, S) {
  const c = C.CLASSES[u.id];
  if (S.kind === 'heal') return { hit: 'holy/heal', w: 1.5 };
  if (S.kind === 'selfheal') return { hit: 'holy/heal', w: 1.5, self: true };
  if (S.kind === 'aoeheal') return { hit: 'holy/heal-aoe', w: (S.r || 1) * 2 + 1.6, charge: 'arcane/spell-charge' };
  const aoe = S.kind === 'aoe';
  if (S.kind === 'drain') return { hit: /흡혈|흡수|영혼/.test(S.name) || !/죽음|썩은/.test(S.name) ? 'shadow/soul-drain' : 'shadow/dark-explosion', w: 2.0, charge: 'arcane/spell-charge' };
  if (/거미줄|가지|채찍|덩굴/.test(S.name)) return { hit: 'nature/vine-whip', w: aoe ? 3.0 : 1.8 };
  if (/석화|전송|반사/.test(S.name)) return { hit: 'arcane/mana-burst', w: 1.8, charge: 'arcane/spell-charge' };
  const rng = c.rmax > 1 && !c.magic;
  for (const [re, a, b, w1, w2, ch] of FXR) if (re.test(S.name)) { if (rng && /^melee\//.test(aoe ? b : a)) break; return { hit: aoe ? b : a, w: aoe ? Math.max(w2, (S.r || 1) * 2 + 1.4) : w1, charge: ch }; }
  if (rng) return { hit: aoe ? 'impacts/hit-spark' : 'impacts/bullet-impact', w: aoe ? 3.0 : 1.4 };
  if (S.kind === 'drain') return { hit: 'shadow/soul-drain', w: 2.0, charge: 'arcane/spell-charge' };
  if (c.magic) return { hit: 'arcane/mana-burst', w: aoe ? 3.2 : 1.8, charge: 'arcane/spell-charge' };
  return { hit: aoe ? 'melee/spin-slash' : 'impacts/crit-hit', w: aoe ? 3.0 : 1.6 };
}
async function playFx(id, x, y, w, opt) { // 비차단: 시트 로드 후 재생. 반환 promise는 재생 종료
  try {
    const sh = await fxSheet(id); if (!sh) return;
    const { m } = sh, tx = sh.tx.clone(); tx.needsUpdate = true;
    const W = tx.image.width, H = tx.image.height; tx.repeat.set(m.fw / W, m.fh / H);
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx, transparent: true, depthTest: false, depthWrite: false }));
    const wd = w || 1.6, ht = wd * m.fh / m.fw; sp.scale.set(wd, ht, 1); sp.center.set(m.ax / m.fw, 1 - m.ay / m.fh);
    sp.renderOrder = 9; sp.position.set(wx(x), topY(x, y) + 0.03 + ((opt && opt.dy) || 0), wz(y)); world.add(sp);
    const dur = Math.max(0.25, m.n * m.dur / 1000) / Math.max(1, speed * 0.8);
    await tween(dur, (k) => { const f = Math.min(m.n - 1, Math.floor(k * m.n)), col = f % m.cols, row = Math.floor(f / m.cols); tx.offset.set(col * m.fw / W, 1 - (row + 1) * m.fh / H); });
    world.remove(sp); sp.material.dispose(); tx.dispose();
  } catch (e) { /* 이펙트 실패는 전투에 영향 없음 */ }
}
function preloadFx() { // 전투 시작 시 출전 유닛의 스킬 이펙트를 미리 불러옴
  const seen = new Set(['impacts/hit-spark', 'impacts/crit-hit']);
  for (const u of B.units) for (const S of C.CLASSES[u.id].skills || []) { const f = fxFor(u, S); seen.add(f.hit); if (f.charge) seen.add(f.charge); }
  seen.forEach((id) => fxSheet(id));
  for (const u of B.units) if (isUlt(u, ((C.CLASSES[u.id].skills || [])).slice().sort((a, b) => a.od - b.od).pop())) new Image().src = `assets/sprites/${C.CLASSES[u.id].sprite}_${u.team === 'E' ? 'e' : 'p'}.png`;
}
// ===== 필살기 컷인: 클래스의 최상위 스킬(OD 4 이상)을 쓸 때 화면 가로 띠로 연출 =====
function isUlt(u, S) { const ks = C.CLASSES[u.id].skills || []; if (!S || !ks.length) return false; const mx = Math.max(...ks.map((k) => k.od)); return S.od >= 4 && S.od === mx && S === ks.filter((k) => k.od === mx).pop(); }
async function cutIn(u, S, enemy) {
  const col = '#' + (skillCol(u.id, true)).toString(16).padStart(6, '0'), c = C.CLASSES[u.id], sp = c.sprite + (enemy ? '_e' : '_p'), d = 1000 / speed;
  const el = document.createElement('div');
  el.style.cssText = 'position:fixed;left:0;right:0;top:34%;height:30%;z-index:30;pointer-events:none;clip-path:inset(-100vh 0 0 0);display:flex;align-items:center;justify-content:' + (enemy ? 'flex-start' : 'flex-end');
  const bg = document.createElement('div');
  bg.style.cssText = `position:absolute;inset:0;background:linear-gradient(100deg,#05060acc 0%,${col}55 45%,#05060add 100%);border-top:3px solid ${col};border-bottom:3px solid ${col};box-shadow:0 0 40px ${col}88`;
  const ln = document.createElement('div');
  ln.style.cssText = `position:absolute;inset:0;background:repeating-linear-gradient(100deg,transparent 0 38px,#ffffff14 38px 41px)`;
  const im = document.createElement('img'); im.src = `assets/sprites/${sp}.png`;
  im.style.cssText = `position:absolute;${enemy ? 'right' : 'left'}:3%;bottom:0;height:150%;width:42%;object-fit:contain;object-position:${enemy ? 'right' : 'left'} bottom;filter:drop-shadow(0 0 18px ${col});${enemy ? '' : ''}`;
  const tx = document.createElement('div');
  tx.style.cssText = `position:relative;margin:0 5%;max-width:52%;text-align:${enemy ? 'left' : 'right'};color:#fff;font:700 clamp(30px,7vw,84px)/1.05 'Gowun Batang','Noto Sans KR',serif;text-shadow:0 0 22px ${col},0 3px 0 #000;letter-spacing:.04em`;
  tx.innerHTML = `<div style="font:500 clamp(12px,2vw,22px) 'Noto Sans KR',sans-serif;color:${col};letter-spacing:.3em;text-shadow:0 1px 2px #000">${c.name} · 필살기</div>${S.name}`;
  try { await Promise.race([im.decode(), new Promise((r) => setTimeout(r, 1500))]); } catch (e) { /* 로드 실패는 이미지 없이 진행 */ }
  el.append(bg, ln, im, tx); document.body.appendChild(el);
  const sl = enemy ? '-100%' : '100%';
  el.animate([{ transform: `translateX(${sl})`, opacity: 0 }, { transform: 'translateX(0)', opacity: 1, offset: 0.18 }, { transform: 'translateX(0)', opacity: 1, offset: 0.8 }, { transform: `translateX(${enemy ? '40%' : '-40%'})`, opacity: 0 }], { duration: d, easing: 'ease-out' });
  im.animate([{ transform: 'scale(1.12)' }, { transform: 'scale(1)' }], { duration: d, easing: 'ease-out' });
  if (window.Snd) { try { Snd.sfx('fire', 0.8); } catch (e) { /* 효과음 실패 무시 */ } }
  return new Promise((r) => setTimeout(() => { el.remove(); r(); }, d));
}
async function animCharge(u, color) { // 스킬 시전 전 기 모으기: 발밑 고리가 올라가며 수축
  const o = unitObjs.get(u); if (!o) return;
  const m = new THREE.Mesh(new THREE.RingGeometry(0.3, 0.42, 36), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  m.rotation.x = -Math.PI / 2; world.add(m);
  const g = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false })); world.add(g);
  const b = o.root.position;
  await tween(Math.max(0.12, 0.3 / speed), (k) => {
    m.position.set(b.x, b.y + 0.06 + k * 0.7, b.z); m.scale.setScalar(2.1 - k * 1.4); m.material.opacity = 0.9 * (1 - k * 0.5);
    g.position.set(b.x, b.y + 0.55, b.z); g.scale.setScalar(0.6 + k * 1.4); g.material.opacity = 0.5 * (0.4 + k * 0.6);
  });
  world.remove(m); m.geometry.dispose(); m.material.dispose(); world.remove(g); g.geometry.dispose(); g.material.dispose();
}
async function shake(amp) { // 타격 화면 흔들림
  const x0 = world.position.x, z0 = world.position.z;
  await tween(Math.max(0.12, 0.28 / speed), (k) => { const a = amp * (1 - k); world.position.x = x0 + Math.sin(k * 55) * a; world.position.z = z0 + Math.cos(k * 47) * a; });
  world.position.x = x0; world.position.z = z0;
}
async function animBlast(t, r, color) { // 범위 스킬: 대상 칸에서 퍼지는 충격 고리
  const m = new THREE.Mesh(new THREE.RingGeometry(0.25, 0.4, 40), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  m.rotation.x = -Math.PI / 2; m.position.set(wx(t.x), topY(t.x, t.y) + 0.12, wz(t.y)); world.add(m);
  await tween(0.45 / speed, (k) => { m.scale.setScalar(1 + k * (r + 0.6) * 2.6); m.material.opacity = 0.85 * (1 - k); });
  world.remove(m); m.geometry.dispose(); m.material.dispose();
}
async function animHeal(t) { // 힐: 대상에 초록 광휘
  if (window.Snd) { Snd.sfx('heal'); }
  const e = new THREE.Vector3(wx(t.x), topY(t.x, t.y) + 0.6, wz(t.y));
  const glow = new THREE.Mesh(new THREE.SphereGeometry(0.3, 14, 12), new THREE.MeshBasicMaterial({ color: 0x6fe89a, transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false }));
  glow.position.copy(e); world.add(glow);
  await tween(0.5 / speed, (k) => { glow.scale.setScalar(1 + k * 1.6); glow.material.opacity = 0.7 * (1 - k); glow.position.y = e.y + k * 0.35; });
  world.remove(glow); glow.geometry.dispose(); glow.material.dispose();
}
const SKCOL = { mage: 0xff8a3d, wizard: 0xff8a3d, m_salamander: 0xff6a2d, m_dragon: 0xff5a2d, m_demon: 0xff4a4a, necromancer: 0xa05cff, nightmare: 0x8a4cd0, m_lich: 0x9a6cff, m_wraith: 0x9a6cff, m_ghost: 0xb9a8ff, summoner: 0x5fd6ff, m_ice_elemental: 0x7fd6ff, m_thunder_bird: 0xffee55, m_mushroom: 0x9be05a, sniper: 0xffe9a0, gunner: 0xffd27a, archer: 0xd8f0a0, scout: 0xd8f0a0 };
function skillCol(id, skill) { return SKCOL[id] || (skill ? 0xff9a3d : 0xc07bff); }
function floatText(x, y, text, color, wide) {
  const W = wide ? 512 : 128, cv = document.createElement('canvas'); cv.width = W; cv.height = wide ? 96 : 48;
  const g = cv.getContext('2d'); g.font = (wide ? 'bold 54px' : 'bold 30px') + ' sans-serif'; g.textAlign = 'center'; const ty = wide ? 66 : 34;
  g.lineWidth = wide ? 9 : 5; g.lineJoin = 'round'; g.strokeStyle = 'rgba(0,0,0,.85)'; g.strokeText(text, W / 2, ty); g.fillStyle = color; g.fillText(text, W / 2, ty);
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
  sp.scale.set(wide ? 2.4 : 0.7, wide ? 0.45 : 0.26, 1); sp.renderOrder = 10; sp.position.set(wx(x), topY(x, y) + 1.35, wz(y)); world.add(sp);
  tween((wide ? 1.3 : 0.95) / Math.sqrt(speed), (k) => { sp.position.y = topY(x, y) + 1.35 + k * 0.55; sp.material.opacity = 1 - k * k; }).then(() => { world.remove(sp); tex.dispose(); });
}
async function animDeath(u) {
  if (window.Snd) { Snd.sfx('die', 0.8); }
  const o = unitObjs.get(u); if (!o) return;
  const y0 = o.root.position.y;
  await tween(0.5 / speed, (k) => { o.root.position.y = y0 - k * 0.35; if (o.mat) o.mat.opacity = 1 - k; o.hpSp.material.opacity = 1 - k; });
  world.remove(o.root); unitObjs.delete(u);
}

// ===== 게임 상태 =====
let sel = null, mode = null, auto = false, speed = 1, reach = [], tgts = [], busy = false;
const ui = {};
if (!noui) {
  const css = document.createElement('style');
  css.textContent = `.odbar{position:fixed;left:50%;transform:translateX(-50%);display:flex;gap:10px;align-items:center;background:linear-gradient(#251d17ee,#17120fee);color:#e9dfc8;padding:7px 14px;border:1px solid #8f6f2c;border-radius:4px;box-shadow:0 3px 10px #000a,inset 0 0 0 3px #120f0d,inset 0 0 0 4px #3a2f2388;font:600 13px 'Noto Sans KR',system-ui,sans-serif;z-index:5}
  .odbar button{background:linear-gradient(#3a2f23,#2a2119);color:#e9dfc8;border:1px solid #8f6f2c;border-radius:3px;padding:6px 13px;font:600 13px 'Noto Sans KR',system-ui;cursor:pointer;box-shadow:inset 0 1px 0 #ffffff1a}
  .odbar button:hover:not(:disabled){filter:brightness(1.3)}
  .odbar button:disabled{opacity:.35;cursor:default}
  .odbar button.on{background:linear-gradient(#b3862f,#7d5a17);color:#1a1209;border-color:#e0bd68}
  #odtop{top:10px} #odacts{bottom:56px;flex-wrap:wrap;justify-content:center;max-width:94vw} #odlog{bottom:10px;max-width:92vw;color:#b8ac94;font-size:12px;font-weight:400;padding:5px 14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  #odinfo{display:flex;align-items:center;gap:14px}
  .hudt{font:700 17px 'Gowun Batang',serif;color:#f1d98f;letter-spacing:.04em}.hudt small{font:500 11px 'Noto Sans KR';color:#a0937a;margin-left:3px}
  .hudside{padding:2px 10px;border-radius:2px;font-size:12px;font-weight:700;letter-spacing:.1em}.hudside.P{background:#1f3a5c;border:1px solid #4a76a8;color:#cfe3ff}.hudside.E{background:#4a1e1a;border:1px solid #a23a32;color:#ffd5cf}
  .hudod{display:flex;flex-direction:column;gap:2px;min-width:92px;font-size:10.5px;color:#a0937a;letter-spacing:.1em}.hudod .g{height:7px;background:#0c0a08;border:1px solid #3a2f23;border-radius:2px;overflow:hidden}.hudod .g i{display:block;height:100%}.hudod.P .g i{background:linear-gradient(90deg,#3a6aa0,#8fc3ff)}.hudod.E .g i{background:linear-gradient(90deg,#8f2f28,#ff8a7a)}.hudod b{color:#e9dfc8;font-weight:700;margin-left:4px}
  #odunit{bottom:112px;left:14px;transform:none;flex-direction:column;align-items:stretch;gap:5px;min-width:190px;display:none}#odunit .nm{font:700 15px 'Gowun Batang',serif;color:#f3e7c9}#odunit .nm em{font-style:normal;font:500 11px 'Noto Sans KR';color:#c9a24a;margin-left:6px}#odunit .hb{height:8px;background:#0c0a08;border:1px solid #3a2f23;border-radius:2px;overflow:hidden}#odunit .hb i{display:block;height:100%;background:linear-gradient(90deg,#3f8a4a,#8fe08a)}#odunit .st{font-size:11.5px;color:#cbbd9c;display:flex;gap:10px}
  .odbar button{white-space:nowrap}.hudt,.hudside{white-space:nowrap}
  @media(max-width:640px){
   #odsnd{display:none}
   #odtop{top:6px;width:calc(100vw - 12px);box-sizing:border-box;flex-wrap:wrap;gap:6px;padding:5px 8px;justify-content:center}
   #odinfo{flex-wrap:wrap;gap:8px;justify-content:center;width:100%}.hudt{font-size:15px}.hudod{min-width:70px}
   #odtop button{padding:5px 9px;font-size:12px}
   #odunit{left:8px;top:92px;bottom:auto;transform:none;min-width:0;max-width:calc(100vw - 16px);box-sizing:border-box;padding:6px 10px}#odunit .st{flex-wrap:wrap;gap:4px 10px}
   #odacts{bottom:50px;gap:6px;padding:5px 8px;flex-wrap:wrap;justify-content:center;max-width:calc(100vw - 16px);box-sizing:border-box}#odacts button{padding:6px 10px;font-size:12px}
   #odlog{left:62px;transform:none;max-width:calc(100vw - 74px);bottom:12px}
  }
  #odend{position:fixed;inset:0;display:flex;align-items:center;justify-content:center;background:radial-gradient(circle,#000a,#000d);z-index:9}
  #odend .card{background:linear-gradient(#251d17,#17120f);color:#e9dfc8;padding:30px 48px;border:1px solid #c9a24a;border-radius:4px;text-align:center;font:500 15px 'Noto Sans KR',system-ui;box-shadow:0 10px 40px #000,inset 0 0 0 4px #120f0d,inset 0 0 0 5px #8f6f2c}
  #odend .ttl{font:700 38px 'Gowun Batang',serif;letter-spacing:.25em;margin-bottom:10px;text-shadow:0 2px 0 #000}#odend .ttl.w{color:#f1d98f}#odend .ttl.l{color:#c0675d}
  #odend button{margin-top:18px;background:linear-gradient(#b3862f,#7d5a17);color:#1a1209;border:1px solid #e0bd68;border-radius:3px;padding:9px 26px;font:800 14px 'Noto Sans KR';cursor:pointer}`;
  document.head.appendChild(css);
  const top = document.createElement('div'); top.className = 'odbar'; top.id = 'odtop';
  top.innerHTML = `<span id="odinfo"></span><button id="odauto">위임 OFF</button><button id="odspd">속도 x1</button><button id="odquit">로비로</button>`;
  document.body.appendChild(top);
  const acts = document.createElement('div'); acts.className = 'odbar'; acts.id = 'odacts'; acts.style.display = 'none'; document.body.appendChild(acts);
  const log = document.createElement('div'); log.className = 'odbar'; log.id = 'odlog'; document.body.appendChild(log);
  const unitp = document.createElement('div'); unitp.className = 'odbar'; unitp.id = 'odunit'; document.body.appendChild(unitp); ui.unit = unitp;
  ui.info = top.querySelector('#odinfo'); ui.acts = acts; ui.log = log;
  top.querySelector('#odauto').onclick = (e) => { auto = !auto; e.target.textContent = '위임 ' + (auto ? 'ON' : 'OFF'); e.target.classList.toggle('on', auto); loop(); };
  top.querySelector('#odspd').onclick = (e) => { speed = speed === 1 ? 2 : speed === 2 ? 4 : 1; e.target.textContent = '속도 x' + speed; };
  top.querySelector('#odquit').onclick = () => { location.href = 'index.html'; };
}
function refreshUi() {
  if (noui) return;
  { const pl = B.turn === 'P', od = (t, l) => `<div class="hudod ${t}">${l}<b>${B.od[t]}</b><div class="g"><i style="width:${Math.min(100, B.od[t] * 10)}%"></i></div></div>`;
    ui.info.innerHTML = `<span class="hudt">제 ${B.count} 턴</span><span class="hudside ${pl ? 'P' : 'E'}">${pl ? (auto ? '아군 · 위임' : '아군 차례') : '적 차례'}</span>${od('P', '아군 OD')}${od('E', '적 OD')}`; }
  { const su = sel && sel.unit.hp > 0 ? sel.unit : null;
    if (su) { const c = C.CLASSES[su.id]; ui.unit.innerHTML = `<div class="nm">${c.name}<em>Lv ${su.lv}</em></div><div class="hb"><i style="width:${su.hp / su.maxhp * 100}%"></i></div><div class="st"><span>HP ${su.hp}/${su.maxhp}</span><span>공 ${su.atk || c.atk}</span><span>방 ${su.def || c.def}</span></div>`; ui.unit.style.display = 'flex'; } else ui.unit.style.display = 'none'; }
  ui.log.textContent = B.log.slice(-6).join('  |  '); ui.log.style.display = B.log.length ? 'flex' : 'none';
  ui.acts.style.display = 'none'; ui.acts.innerHTML = '';
  if (!sel || mode === 'move' || B.turn !== 'P' || auto) return;
  const u = sel.unit, c = C.CLASSES[u.id];
  const mk = (t, f, d) => { const b = document.createElement('button'); b.textContent = t; b.disabled = !!d; b.onclick = f; ui.acts.appendChild(b); };
  mk('공격', () => { tgts = C.targets(B, u, false); mode = 'atk'; showHl(tgts.map((t) => [t.x, t.y]), hlRed); refreshUi(); }, !C.targets(B, u, false).length);
  c.skills.forEach((S, i) => {
    const heal = C.isHeal(S), okSk = u.lv >= S.lv && B.od.P >= S.od && C.targets(B, u, S).length;
    mk(`${S.name} (OD${S.od})`, () => { skI = i; tgts = C.targets(B, u, S); mode = 'skill'; showHl(tgts.map((t) => [t.x, t.y]), heal ? hlGreen : hlRed); refreshUi(); }, !okSk);
  });
  mk('대기', () => exec({ unit: u, to: null, kind: 'wait' }));
  mk('이동 취소', () => { u.x = sel.ux; u.y = sel.uy; snapUnit(u); sel = null; mode = null; showHl([]); setGuide(null); ring.visible = false; refreshUi(); });
  ui.acts.style.display = 'flex';
}
function snapUnit(u) { const o = unitObjs.get(u); if (o) o.root.position.set(wx(u.x), unitBaseY(u), wz(u.y)); }
function updateRing() {
  if (sel && sel.unit.hp > 0) { ring.visible = true; ring.position.set(wx(sel.unit.x), unitBaseY(sel.unit) + 0.04, wz(sel.unit.y)); }
  else ring.visible = false;
}
function markDone() { for (const [u, o] of unitObjs) if (o.mat) o.mat.color.setHex(u.done && u.team === 'P' ? 0x8a8a8a : 0xffffff); }

async function exec(a) { // 행동 실행 + 연출
  busy = true; sel = null; mode = null; showHl([]); setGuide(null); ring.visible = false; refreshUi();
  const u = a.unit, before = new Map(B.units.map((x) => [x, x.hp]));
  const path = a.to ? movePath(u, a.to[0], a.to[1]) : null;
  const from = [u.x, u.y];
  const ok = C.act(B, a);
  if (!ok) { busy = false; refreshUi(); return; }
  if (path && path.length > 1) await animMove(u, path);
  else snapUnit(u);
  if (a.kind === 'attack' || a.kind === 'skill') {
    const c = C.CLASSES[u.id], heal = a.kind === 'skill' && C.isHeal(C.getSkill(u, a.skill === undefined ? true : a.skill));
    const melee = c.rmax === 1 || (c.grp === 'M' && !(a.kind === 'skill' && C.getSkill(u, a.skill === undefined ? true : a.skill).rmaxBonus));
    const SK = a.kind === 'skill' ? C.getSkill(u, a.skill === undefined ? true : a.skill) : null;
    if (SK && SK.name) floatText(u.x, u.y, SK.name, '#ffe9a0', true);
    const FX = SK ? fxFor(u, SK) : null;
    if (SK && !noui && isUlt(u, SK)) await cutIn(u, SK, u.team === 'E');
    if (SK && !noui) { if (FX.charge) playFx(FX.charge, u.x, u.y, 1.6); await animCharge(u, heal ? 0x6fe89a : skillCol(u.id, true)); }
    if (SK && (SK.kind === 'aoe' || SK.kind === 'aoeheal')) animBlast(a.target, SK.r || 1, SK.kind === 'aoeheal' ? 0x6fe89a : (SKCOL[u.id] || 0xff7a3d));
    if (heal) await animHeal(a.target);
    else if (melee) await animStrike(u, a.target);
    else await animProjectile({ x: a.to ? a.to[0] : from[0], y: a.to ? a.to[1] : from[1] }, a.target.x, a.target.y, skillCol(u.id, a.kind === 'skill'), u.id);
    if (!noui && !heal) { const killed = [...before].some(([x, h0]) => h0 > 0 && x.hp <= 0); if (SK) shake(SK.kind === 'aoe' ? 0.07 : 0.045); else if (killed) shake(0.035); }
    if (!noui) {
      if (SK) { const ft = FX.self ? u : a.target; playFx(FX.hit, ft.x, ft.y, FX.w); if (SK.kind === 'aoe') for (const [x, hp0] of before) if (x !== a.target && x.hp < hp0) playFx('impacts/hit-spark', x.x, x.y, 1.2); }
      else if (!heal) playFx(a.target.hp <= 0 ? 'impacts/crit-hit' : 'impacts/hit-spark', a.target.x, a.target.y, a.target.hp <= 0 ? 1.6 : 1.2);
    }
    for (const [x, hp0] of before) {
      const d = x.hp - hp0; if (!d) continue;
      floatText(x.x, x.y, d > 0 ? '+' + d : '' + d, d > 0 ? '#6fe89a' : '#ffd34d');
      drawHp(x);
      if (x.hp <= 0) animDeath(x);
    }
    await tween(0.45 / speed, () => {});
  }
  markDone(); busy = false; refreshUi(); loop();
}
function pickUnit(u) {
  sel = { unit: u, to: null, ux: u.x, uy: u.y }; mode = 'move';
  reach = C.reachable(B, u); showHl(reach, hlBlue); updateRing(); refreshUi();
}
async function ghostMoveTo(x, y) {
  const u = sel.unit, path = movePath(u, x, y);
  busy = true; showHl([]); setGuide(null);
  if (path && path.length > 1) await animMove(u, path);
  u.x = x; u.y = y; snapUnit(u);
  mode = 'choose'; busy = false; updateRing(); refreshUi();
}
function onTile(x, y) {
  if (!B || B.over || B.turn !== 'P' || auto || busy) return;
  const u = C.at(B, x, y);
  if (mode === 'move' && sel) {
    if (reach.some(([a, b]) => a === x && b === y)) return ghostMoveTo(x, y);
    if (u && u.team === 'P' && !u.done) return pickUnit(u);
    sel = null; mode = null; showHl([]); setGuide(null); ring.visible = false; return refreshUi();
  }
  if ((mode === 'atk' || mode === 'skill') && sel) {
    if (u && tgts.includes(u)) return exec({ unit: sel.unit, to: null, kind: mode === 'atk' ? 'attack' : 'skill', skill: skI, target: u });
    mode = 'choose'; setGuide(null); showHl([]); return refreshUi();
  }
  if (u && u.team === 'P' && !u.done) return pickUnit(u);
  sel = null; mode = null; showHl([]); setGuide(null); ring.visible = false; refreshUi();
}
function onHover(x, y) {
  if (!B || busy || B.turn !== 'P' || auto) return;
  if (mode === 'move' && sel) {
    if (reach.some(([a, b]) => a === x && b === y) && !(x === sel.unit.x && y === sel.unit.y)) moveGuide(sel.unit, x, y);
    else setGuide(null);
  } else if ((mode === 'atk' || mode === 'skill') && sel) {
    const t = C.at(B, x, y);
    if (t && tgts.includes(t)) {
      const heal = mode === 'skill' && C.isHeal(C.getSkill(sel.unit, skI));
      attackArc(sel.unit, x, y, heal ? 0x53e08a : mode === 'skill' ? 0xff9a3d : 0xffe08a);
    } else setGuide(null);
  }
}
function endCard() {
  const a0 = C.achDone(save), r = C.finish(save, B); persist(); const win = B.over === 'win';
  const newA = C.ACH.filter((a) => C.achDone(save).includes(a.id) && !a0.includes(a.id)).map((a) => a.name);
  const killed = B.units.filter((u) => u.team === 'E' && u.hp <= 0).length, alive = B.units.filter((u) => u.team === 'P' && u.hp > 0).length;
  if (window.Snd) { Snd.music(null); Snd.sfx(win ? 'win' : 'lose'); if (win) setTimeout(() => Snd.sfx('coin'), 500); }
  if (noui) return;
  const d = document.createElement('div'); d.id = 'odend';
  d.innerHTML = `<div class="card"><div class="ttl ${win ? 'w' : 'l'}">${win ? '승 리' : '패 배'}</div><div>${win ? r.gold + 'G 획득' + (' · RP +' + r.rp + (r.rankUp ? ' · 랭크업! 코스트 상한 +' + r.rankUp : '')) : '위로금 ' + r.gold + 'G · RP +' + r.rp}</div><div style="font-size:13px;color:#b9ab8a;margin-top:6px">${B.count}턴 · 처치 ${killed} · 생존 ${alive}/${B.units.filter((u) => u.team === 'P').length}</div>${newA.length ? `<div style="margin-top:8px;color:#f1d98f">◆ 업적 달성: ${newA.join(', ')}</div>` : ''}<button onclick="location.href='index.html'">로비로 돌아가기</button></div>`;
  document.body.appendChild(d);
}
function loop() {
  if (!B || busy) return; if (B.over) return endCard();
  refreshUi();
  if (B.turn === 'E' || auto) {
    busy = true;
    setTimeout(async () => {
      if (!B || B.over) { busy = false; return loop(); }
      const a = C.aiPick(B, B.turn);
      busy = false;
      if (!a) { C.endTurn(B); return loop(); }
      await exec(a);
    }, 480 / speed);
  }
}

// ===== 입력: 드래그 회전 / 휠 확대 / 탭 선택 / 호버 가이드 =====
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
let drag = null, moved = 0;
const el_ = renderer.domElement;
function tileAt(cx, cy) {
  ndc.set((cx / innerWidth) * 2 - 1, -(cy / innerHeight) * 2 + 1);
  ray.setFromCamera(ndc, cam);
  const hit = ray.intersectObjects(pickPlanes, false)[0];
  return hit ? [hit.object.userData.x, hit.object.userData.y] : null;
}
// 모바일 핀치 확대/축소
const ptrs = new Map(); let pinch0 = 0, zoom0 = 1; el_.style.touchAction = 'none';
const pd = () => { const a = [...ptrs.values()]; return Math.hypot(a[0][0] - a[1][0], a[0][1] - a[1][1]); };
el_.addEventListener('pointerdown', (e) => { ptrs.set(e.pointerId, [e.clientX, e.clientY]); if (ptrs.size === 2) { pinch0 = pd(); zoom0 = zoom; moved = 99; drag = null; } });
el_.addEventListener('pointercancel', (e) => ptrs.delete(e.pointerId));
el_.addEventListener('pointerup', (e) => { ptrs.delete(e.pointerId); }, true);
el_.addEventListener('pointermove', (e) => { if (ptrs.has(e.pointerId)) ptrs.set(e.pointerId, [e.clientX, e.clientY]); if (ptrs.size === 2 && pinch0) zoom = Math.max(0.6, Math.min(2.5, zoom0 * pd() / pinch0)); }, true);
el_.addEventListener('pointerdown', (e) => { if (ptrs.size > 1) return; drag = [e.clientX, e.clientY]; moved = 0; el_.setPointerCapture(e.pointerId); });
el_.addEventListener('pointermove', (e) => {
  if (ptrs.size > 1) return;
  if (drag) {
    moved += Math.abs(e.clientX - drag[0]) + Math.abs(e.clientY - drag[1]);
    if (moved > 8) { az -= (e.clientX - drag[0]) * 0.4; el = Math.max(15, Math.min(70, el + (e.clientY - drag[1]) * 0.25)); drag = [e.clientX, e.clientY]; }
    return;
  }
  const t = tileAt(e.clientX, e.clientY); if (t) onHover(t[0], t[1]);
  hoverTip(t, e.clientX, e.clientY);
});
let tip = null;
function hoverTip(t, cx, cy) {
  if (!tip) { tip = document.createElement('div'); tip.style.cssText = "position:fixed;z-index:25;pointer-events:none;display:none;background:rgba(22,17,13,.94);border:1px solid #8f6f2c;border-radius:3px;padding:6px 9px;font:12px 'Noto Sans KR',sans-serif;color:#e9dfc8;line-height:1.5"; document.body.appendChild(tip); }
  const u = t && B && C.at(B, t[0], t[1]);
  if (!t || !B || noui) { tip.style.display = 'none'; return; }
  const TN = C.TERRAIN[B.map[t[1]][t[0]]], tl = `${TN.name}${TN.def ? ' · 방어 +' + Math.round(TN.def * 100) + '%' : ''} · 고도 ${B.hm[t[1]][t[0]]}`;
  if (!u) { tip.innerHTML = `<span style="color:#b9ab8a">${tl}</span>`; tip.style.left = Math.min(innerWidth - 190, cx + 14) + 'px'; tip.style.top = (cy + 14) + 'px'; tip.style.display = 'block'; return; }
  const c = C.CLASSES[u.id], mx = u.maxhp;
  tip.innerHTML = `<b style="color:${u.team === 'P' ? '#8fc3ff' : '#ff9a8a'}">${c.name}</b> Lv${u.lv} <span style="color:#b9ab8a">${{ M: '근접', A: '궁병', G: '마법', R: '도적', H: '신성' }[c.grp] || ''}</span><br>HP ${u.hp}/${mx} · 공 ${u.atk} · 방 ${u.def} · 이동 ${u.mov}<br><span style="color:#b9ab8a">${tl}</span>`;
  if (sel && sel.unit && (mode === 'atk' || mode === 'skill') && tgts.includes(u)) { const S = mode === 'skill' ? C.getSkill(sel.unit, skI) : null, di = C.dmgInfo(B, sel.unit, u, S ? S.mult : 1); if (!S || !C.isHeal(S)) tip.innerHTML += `<br><b style="color:#ffd34d">예상 피해 ${di.dmg}${di.kill ? ' (처치)' : ''}</b>${di.notes.length ? ' <span style="color:#b9ab8a">' + di.notes.join(' · ') + '</span>' : ''}`; }
  tip.style.left = Math.min(innerWidth - 190, cx + 14) + 'px'; tip.style.top = (cy + 14) + 'px'; tip.style.display = 'block';
}
el_.addEventListener('pointerup', (e) => {
  const wasDrag = moved > 8; drag = null; if (ptrs.size > 0) return;
  if (wasDrag) return;
  const t = tileAt(e.clientX, e.clientY);
  if (e.pointerType === 'touch' && t) { hoverTip(t, Math.min(e.clientX, innerWidth - 190), Math.max(10, e.clientY - 90)); clearTimeout(window.__tipT); window.__tipT = setTimeout(() => hoverTip(null, 0, 0), 2500); } // 터치: 탭하면 정보 잠깐 표시
  if (t) onTile(t[0], t[1]);
  else if (sel) { sel = null; mode = null; showHl([]); setGuide(null); ring.visible = false; refreshUi(); }
});
el_.addEventListener('wheel', (e) => { zoom = Math.max(0.6, Math.min(2.5, zoom * (e.deltaY < 0 ? 1.1 : 0.9))); e.preventDefault(); }, { passive: false });
addEventListener('resize', () => renderer.setSize(innerWidth, innerHeight));

// ===== 메인 루프 =====
let last = performance.now();
renderer.setAnimationLoop(() => {
  const now = performance.now(), dt = Math.min(0.05, (now - last) / 1000); last = now;
  uTime.value = now / 1000; tickAnims(dt); placeCam();
  if (guideInner) guideInner.material.map.offset.x = (guideInner.material.map.offset.x - dt * 1.6) % 1;
  if (guideRing) { const p = 1 + Math.sin(now / 220) * 0.18; guideRing.scale.setScalar(p); }
  if (ring.visible) ring.rotation.z = now / 900;
  renderer.render(scene, cam);
});
if (hp.has('trail')) { // 궤적 캡처용: 아처->적 연속 발사
  setTimeout(() => {
    const want = hp.get('fxcls') || 'archer';
    const u = C.alive(B, 'P').find((x) => x.id === want) || C.alive(B, 'P')[0];
    const t = C.alive(B, 'E')[0];
    const fire = () => { animProjectile(u, t.x, t.y, 0xc07bff, u.id); };
    fire(); setInterval(fire, 1500);
    if (hp.has('trailfreeze')) { // 전체 궤적 정지 표시
      setInterval(() => {}, 1e9);
      setTimeout(() => {
        const curve = arcCurve(u.x, u.y, t.x, t.y);
        const cm = new THREE.MeshBasicMaterial({ color: 0xc07bff, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false });
        const gm = new THREE.MeshBasicMaterial({ color: 0xc07bff, transparent: true, opacity: 0.32, blending: THREE.AdditiveBlending, depthWrite: false });
        const c1 = new THREE.Mesh(new THREE.TubeGeometry(curve, 48, 0.028, 6, false), cm); c1.renderOrder = 7;
        const g1 = new THREE.Mesh(new THREE.TubeGeometry(curve, 48, 0.075, 6, false), gm); g1.renderOrder = 7;
        world.add(c1); world.add(g1);
      }, 2600);
    }
  }, 2500);
}
if (hp.has('guides')) {
  setTimeout(() => {
    const u = C.alive(B, 'P')[0];
    pickUnit(u);
    let best = null;
    for (const [x, y] of reach) { const d = Math.abs(x - u.x) + Math.abs(y - u.y); if (!best || d > best.d) best = { d, x, y }; }
    if (!hp.has('guidesmove')) attackArc(C.alive(B, 'E')[1] || C.alive(B, 'E')[0], u.x, u.y, 0xffe08a);
    if (best && !hp.has('guidesatk')) moveGuide(u, best.x, best.y);
  }, 2500);
}
if (hp.has('selftest')) {
  (async () => {
    try {
      const u = C.alive(B, 'P')[0];
      pickUnit(u);
      const t = reach.find(([x, y]) => !(x === u.x && y === u.y));
      if (t) await ghostMoveTo(t[0], t[1]);
      await exec({ unit: u, to: null, kind: 'wait' });
      auto = true; loop();
      const t0 = Date.now();
      while (!B.over && B.count < 60 && Date.now() - t0 < 60000) await new Promise((r) => setTimeout(r, 150));
      const msg = 'SELFTEST over=' + B.over + ' turns=' + B.count + ' aliveP=' + C.alive(B, 'P').length + ' aliveE=' + C.alive(B, 'E').length;
      document.title = msg;
      const d = document.createElement('div'); d.style.cssText = 'position:fixed;top:40%;left:50%;transform:translateX(-50%);background:#000;color:#0f0;font:24px monospace;padding:20px;z-index:99'; d.textContent = msg; document.body.appendChild(d);
    } catch (e) { document.title = 'SELFTEST_FAIL ' + e.message; const d = document.createElement('div'); d.style.cssText = 'position:fixed;top:40%;left:50%;transform:translateX(-50%);background:#000;color:#f00;font:24px monospace;padding:20px;z-index:99'; d.textContent = 'SELFTEST_FAIL ' + e.message; document.body.appendChild(d); }
  })();
}
if (hp.has('demo') && !noui) { auto = true; const b = document.querySelector('#odauto'); if (b) { b.textContent = '위임 ON'; b.classList.add('on'); } }
markDone(); refreshUi(); loop(); if (!noui) preloadFx();
if (hp.has('pick') && !noui) pickUnit(C.alive(B, 'P')[+hp.get('pick') || 0]); // 캡처 검증용
if (hp.has('endtest') && !noui) { B.over = hp.get('endtest') === 'lose' ? 'lose' : 'win'; endCard(); }
if (window.Snd && !noui) Snd.music(stage >= 29 ? 'boss' : 'battle');
if (hp.has('tipdemo') && !noui) setTimeout(() => { // 캡처 검증용: 공격 모드로 첫 적 위에 예상 피해 툴팁 표시
  const e = C.alive(B, 'E')[+hp.get('tipdemo') || 0]; if (!e || !sel) return;
  mode = 'atk'; tgts = C.alive(B, 'E'); showHl(tgts.map((t) => [t.x, t.y]), hlRed); refreshUi();
  const v = new THREE.Vector3(wx(e.x), topY(e.x, e.y) + 0.5, wz(e.y)).project(cam);
  hoverTip([e.x, e.y], (v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight);
}, 2500);
// 캡처 검증용: #fxdemo=cat/name (한 효과 반복) 또는 #skdemo=클래스id (그 클래스 스킬을 순서대로 재생)
if (hp.has('fxdemo') || hp.has('skdemo')) setTimeout(async () => {
  const t = C.alive(B, 'E')[0] || B.units[0]; const u = C.alive(B, 'P')[0];
  for (;;) {
    if (hp.has('fxdemo')) { await playFx(hp.get('fxdemo'), t.x, t.y, +(hp.get('w') || 2.2)); await tween(0.3, () => {}); }
    else for (const S of C.CLASSES[hp.get('skdemo')].skills || []) { const f = fxFor({ id: hp.get('skdemo') }, S); if (f.charge) playFx(f.charge, t.x, t.y, 1.6); await tween(0.4, () => {}); await playFx(f.hit, t.x, t.y, f.w); await tween(0.2, () => {}); }
  }
}, 4000);
if (hp.has('cutin')) setTimeout(async () => { if (hp.has('hold')) speed = 0.25; const id = hp.get('cutin'), ks = C.CLASSES[id].skills; const S = ks.filter((k) => k.od === Math.max(...ks.map((z) => z.od))).pop(); for (;;) { await cutIn({ id }, S, hp.has('enemy')); await new Promise((r) => setTimeout(r, 700)); } }, 5000); // 캡처 검증용
