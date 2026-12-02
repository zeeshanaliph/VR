import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

// Procedural restaurant interior in the modern Pizza Hut look. 14 m x 10 m x 3.4 m.
// Realism comes from: baked sun shadows through real window openings, soft contact shadows and corner
// occlusion, PBR materials with bump maps, rounded (beveled) furniture, reflective floor and glass.
// Replace with your real 3D model later.
export const ROOM_BOUNDS = { minX: -6.6, maxX: 6.6, minZ: -4.5, maxZ: 4.6 };
const RW = 14, RD = 10, RH = 3.4;
const RED = 0xe4002b, CHAR = 0x24262b;

const loader = new THREE.TextureLoader();
const tex = (url) => { const t = loader.load(url); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };

function canvasTex(w, h, draw, { repeat, srgb = true } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
  return t;
}

const rnd = (a, b) => a + Math.random() * (b - a);

// ---------- soft shadow / light decals ----------
let blobTex, poolTex, edgeTex;
const radial = (inner, outer) => canvasTex(128, 128, (x) => {
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, inner); g.addColorStop(0.55, outer.replace('A', '0.35')); g.addColorStop(1, outer.replace('A', '0'));
  x.fillStyle = g; x.fillRect(0, 0, 128, 128);
}, { srgb: false });

export function contactShadow(x, z, w, d, opacity = 0.5, ry = 0) {
  blobTex = blobTex || radial('rgba(0,0,0,1)', 'rgba(0,0,0,A)');
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, opacity, depthWrite: false, toneMapped: false }));
  m.position.set(x, 0.004, z); m.rotation.y = ry; m.renderOrder = 1; return m;
}

function lightPool(x, z, r, opacity) {
  poolTex = poolTex || radial('rgba(255,214,150,1)', 'rgba(255,200,120,A)');
  const m = new THREE.Mesh(new THREE.PlaneGeometry(r * 2, r * 2).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ map: poolTex, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false }));
  m.position.set(x, 0.006, z); m.renderOrder = 2; return m;
}

function edgeAO(g) {            // dark soft gradient where floor meets wall, and at the ceiling edge
  edgeTex = edgeTex || canvasTex(8, 128, (x, w, h) => {
    const gr = x.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(0,0,0,0.55)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = gr; x.fillRect(0, 0, w, h);
  }, { srgb: false });
  const mat = new THREE.MeshBasicMaterial({ map: edgeTex, transparent: true, depthWrite: false, toneMapped: false });
  const strip = (len, px, pz, ry, y, flip) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(len, 0.9), mat);
    m.rotation.set(-Math.PI / 2 * (flip ? -1 : 1), 0, 0);       // lies flat
    const h = new THREE.Group(); h.add(m); h.position.set(px, y, pz); h.rotation.y = ry; g.add(h); return m;
  };
  const e = 0.45;
  strip(RW, 0, -RD / 2 + e, 0, 0.005, false); strip(RW, 0, RD / 2 - e, Math.PI, 0.005, false);
  strip(RD, -RW / 2 + e, 0, Math.PI / 2, 0.005, false); strip(RD, RW / 2 - e, 0, -Math.PI / 2, 0.005, false);
  strip(RW, 0, -RD / 2 + e, 0, RH - 0.005, true); strip(RW, 0, RD / 2 - e, Math.PI, RH - 0.005, true);
  strip(RD, -RW / 2 + e, 0, Math.PI / 2, RH - 0.005, true); strip(RD, RW / 2 - e, 0, -Math.PI / 2, RH - 0.005, true);
}

// ---------- surface textures ----------
function woodFloor() {
  const alb = canvasTex(1024, 1024, (x, w, h) => {
    const cols = [[138, 100, 70], [125, 90, 62], [146, 108, 77], [118, 85, 58], [135, 97, 69]], rows = 8, ph = h / rows;
    for (let i = 0; i < rows; i++) for (let s = -1; s < 2; s++) {
      const sw = w / 2, c = cols[Math.floor(Math.random() * cols.length)], v = rnd(-8, 8);
      x.fillStyle = `rgb(${c[0] + v},${c[1] + v},${c[2] + v})`; x.fillRect(s * sw + ((i % 2) * sw) / 2, i * ph, sw, ph);
    }
    for (let k = 0; k < 900; k++) { x.fillStyle = `rgba(50,28,12,${rnd(0.02, 0.09)})`; x.fillRect(rnd(0, w), rnd(0, h), rnd(40, 220), rnd(0.6, 1.8)); }
    for (let k = 0; k < 400; k++) { x.fillStyle = `rgba(255,230,200,${rnd(0.01, 0.05)})`; x.fillRect(rnd(0, w), rnd(0, h), rnd(30, 150), 1); }
    x.fillStyle = 'rgba(20,10,4,0.7)'; for (let i = 0; i < rows; i++) { x.fillRect(0, i * ph, w, 2); x.fillRect(((i % 2) * w) / 4, i * ph, 2, ph); x.fillRect(((i % 2) * w) / 4 + w / 2, i * ph, 2, ph); }
  }, { repeat: [RW / 3, RD / 3] });
  const bump = canvasTex(1024, 1024, (x, w, h) => {
    x.fillStyle = '#9a9a9a'; x.fillRect(0, 0, w, h);
    for (let k = 0; k < 1200; k++) { const v = Math.floor(rnd(110, 190)); x.fillStyle = `rgb(${v},${v},${v})`; x.fillRect(rnd(0, w), rnd(0, h), rnd(30, 200), rnd(0.6, 1.6)); }
    x.fillStyle = '#222'; for (let i = 0; i < 8; i++) x.fillRect(0, i * (h / 8), w, 3);
  }, { repeat: [RW / 3, RD / 3], srgb: false });
  return { alb, bump };
}

function brickTex() {
  const alb = canvasTex(1024, 512, (x, w, h) => {
    x.fillStyle = '#2b1a17'; x.fillRect(0, 0, w, h);
    for (let r = 0; r < 16; r++) for (let c = -1; c < 9; c++) {
      const v = rnd(0, 45);
      x.fillStyle = `rgb(${96 + v},${46 + v * 0.5},${38 + v * 0.4})`;
      x.fillRect(c * 128 + (r % 2) * 64 + 3, r * 32 + 3, 122, 26);
      x.fillStyle = `rgba(0,0,0,${rnd(0.05, 0.25)})`; x.fillRect(c * 128 + (r % 2) * 64 + 3, r * 32 + 3, 122, 26);
    }
  }, { repeat: [3, 2] });
  const bump = canvasTex(1024, 512, (x, w, h) => {
    x.fillStyle = '#000'; x.fillRect(0, 0, w, h);
    for (let r = 0; r < 16; r++) for (let c = -1; c < 9; c++) { const v = Math.floor(rnd(150, 255)); x.fillStyle = `rgb(${v},${v},${v})`; x.fillRect(c * 128 + (r % 2) * 64 + 3, r * 32 + 3, 122, 26); }
  }, { repeat: [3, 2], srgb: false });
  return { alb, bump };
}

const plasterBump = () => canvasTex(256, 256, (x, w, h) => {
  x.fillStyle = '#808080'; x.fillRect(0, 0, w, h);
  for (let k = 0; k < 3000; k++) { const v = Math.floor(rnd(100, 160)); x.fillStyle = `rgb(${v},${v},${v})`; x.fillRect(rnd(0, w), rnd(0, h), rnd(1, 4), rnd(1, 4)); }
}, { repeat: [6, 3], srgb: false });

const skyBackdrop = () => canvasTex(1024, 256, (x, w, h) => {
  const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#6fa8dc'); g.addColorStop(0.7, '#d8ecf8'); g.addColorStop(1, '#f4f1e6');
  x.fillStyle = g; x.fillRect(0, 0, w, h);
  x.fillStyle = 'rgba(255,255,255,0.8)'; for (let k = 0; k < 8; k++) { x.beginPath(); x.ellipse(rnd(0, w), rnd(20, 110), rnd(40, 110), rnd(10, 22), 0, 0, 7); x.fill(); }
  for (let k = 0; k < 14; k++) { const bw = rnd(50, 140), bh = rnd(50, 130); x.fillStyle = `rgb(${Math.floor(rnd(150, 190))},${Math.floor(rnd(150, 185))},${Math.floor(rnd(150, 180))})`; x.fillRect(rnd(0, w), h - 40 - bh, bw, bh + 40); }
  x.fillStyle = '#5b8a4a'; for (let k = 0; k < 40; k++) { x.beginPath(); x.arc(rnd(0, w), h - 28, rnd(18, 34), 0, 7); x.fill(); }
  x.fillStyle = '#7d8a6d'; x.fillRect(0, h - 22, w, 22);
});

const sliceArt = () => canvasTex(1024, 1024, (x, w, h) => {
  x.fillStyle = '#f1e7d5'; x.fillRect(0, 0, w, h);
  x.strokeStyle = '#e4002b'; x.lineWidth = 34; x.lineCap = 'round'; x.lineJoin = 'round';
  const cx = 512, cy = 512, R = 400;
  x.beginPath(); x.arc(cx, cy, R, 0.35, Math.PI * 2 - 0.55); x.stroke();
  for (let a = 0.35; a < Math.PI * 2 - 0.5; a += Math.PI / 4) { x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R); x.stroke(); }
  x.fillStyle = '#e4002b';
  [[-120, -200], [120, -120], [-240, 40], [220, 120], [-60, 220], [60, -300]].forEach(([dx, dy]) => { x.beginPath(); x.arc(cx + dx, cy + dy, 34, 0, 7); x.fill(); });
  x.save(); x.translate(cx + 250, cy + 380); x.rotate(-0.6);
  x.beginPath(); x.moveTo(0, 0); x.lineTo(300, -80); x.quadraticCurveTo(320, 30, 80, 80); x.closePath(); x.stroke(); x.restore();
});

const pizzaTex = () => canvasTex(256, 256, (x) => {
  x.fillStyle = '#c98a3a'; x.beginPath(); x.arc(128, 128, 126, 0, 7); x.fill();
  x.fillStyle = '#f0c25a'; x.beginPath(); x.arc(128, 128, 108, 0, 7); x.fill();
  for (let k = 0; k < 120; k++) { const a = rnd(0, 7), r = rnd(0, 105); x.fillStyle = `rgba(255,225,130,${rnd(0.3, 0.8)})`; x.beginPath(); x.arc(128 + Math.cos(a) * r, 128 + Math.sin(a) * r, rnd(4, 9), 0, 7); x.fill(); }
  for (let k = 0; k < 14; k++) { const a = rnd(0, 7), r = rnd(10, 90); x.fillStyle = '#b3261e'; x.beginPath(); x.arc(128 + Math.cos(a) * r, 128 + Math.sin(a) * r, 15, 0, 7); x.fill(); x.fillStyle = 'rgba(0,0,0,0.18)'; x.beginPath(); x.arc(128 + Math.cos(a) * r + 3, 128 + Math.sin(a) * r + 3, 5, 0, 7); x.fill(); }
  x.strokeStyle = 'rgba(120,70,20,0.5)'; x.lineWidth = 2; for (let i = 0; i < 4; i++) { x.beginPath(); x.moveTo(128, 128); x.lineTo(128 + Math.cos(i * Math.PI / 4) * 120, 128 + Math.sin(i * Math.PI / 4) * 120); x.moveTo(128, 128); x.lineTo(128 - Math.cos(i * Math.PI / 4) * 120, 128 - Math.sin(i * Math.PI / 4) * 120); x.stroke(); }
});

const boardTex = (lines, w, h) => canvasTex(w, h, (x) => {
  x.fillStyle = '#121316'; x.fillRect(0, 0, w, h);
  x.fillStyle = '#e4002b'; x.fillRect(0, 0, w, 16);
  x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle';
  lines.forEach((t, i) => { x.font = (i === 0 ? 'bold ' : '') + (i === 0 ? 76 : 42) + 'px sans-serif'; x.fillText(t, w / 2, 110 + i * 82); });
});

function instanced(geo, mat, matrices) {
  const m = new THREE.InstancedMesh(geo, mat, matrices.length);
  matrices.forEach((mx, i) => m.setMatrixAt(i, mx));
  m.instanceMatrix.needsUpdate = true; m.castShadow = true; m.receiveShadow = true;
  return m;
}

export function buildPlaceholderRestaurant() {
  const g = new THREE.Group();
  const phys = (color, o = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.6, ...o });
  const rbox = (w, h, d, x, y, z, mat, r = 0.03, seg = 3) => {
    const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, seg, Math.min(r, w / 2 - 1e-3, h / 2 - 1e-3, d / 2 - 1e-3)), mat);
    m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; g.add(m); return m;
  };
  const box = (w, h, d, x, y, z, mat, cast = true) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z); m.castShadow = cast; m.receiveShadow = true; g.add(m); return m;
  };
  const plane = (w, h, map, x, y, z, ry = 0, opts = {}) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map, transparent: true, toneMapped: false, ...opts }));
    m.position.set(x, y, z); m.rotation.y = ry; g.add(m); return m;
  };

  // ---- materials ----
  const wf = woodFloor(), bt = brickTex();
  const floorMat = phys(0xffffff, { map: wf.alb, bumpMap: wf.bump, bumpScale: 1.4, roughness: 0.42, clearcoat: 0.35, clearcoatRoughness: 0.28, envMapIntensity: 0.9 });
  const plaster = phys(CHAR, { roughness: 0.92, bumpMap: plasterBump(), bumpScale: 0.6 });
  const brickMat = phys(0xffffff, { map: bt.alb, bumpMap: bt.bump, bumpScale: 3, roughness: 0.95 });
  const ceilMat = phys(0x17181c, { roughness: 0.95 });
  const redLacquer = phys(RED, { roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.12 });
  const vinyl = phys(0xb0001e, { roughness: 0.48, clearcoat: 0.4, clearcoatRoughness: 0.3, sheen: 0.4, sheenColor: new THREE.Color(0xff6a7a), sheenRoughness: 0.5 });
  const stone = phys(0x1b1b1e, { roughness: 0.18, metalness: 0.1, clearcoat: 0.6 });
  const laminate = phys(0xf2eadb, { roughness: 0.35, clearcoat: 0.2 });
  const darkMetal = phys(0x151618, { roughness: 0.35, metalness: 0.85 });
  const blackMat = phys(0x16171a, { roughness: 0.5 });
  const woodSlat = phys(0xa27048, { roughness: 0.55, bumpMap: wf.bump, bumpScale: 0.8 });
  const glow = new THREE.MeshBasicMaterial({ color: 0xfff1d6, toneMapped: false });
  const glowRed = new THREE.MeshBasicMaterial({ color: 0xff2a3f, toneMapped: false });

  // ---- floor / ceiling ----
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(RW, RD).rotateX(-Math.PI / 2), floorMat);
  floor.receiveShadow = true; g.add(floor);
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(RW, RD).rotateX(Math.PI / 2), ceilMat);
  ceil.position.y = RH; g.add(ceil);
  for (let i = -3; i <= 3; i++) rbox(0.22, 0.2, RD - 0.2, i * 2.0, RH - 0.1, 0, plaster, 0.04);                 // ceiling beams
  for (let i = -3; i <= 3; i++) for (const z of [-3, 0, 3]) rbox(1.1, 0.025, 0.14, i * 2.0 + 1.0, RH - 0.215, z, glow, 0.01, 2);   // LED strips between beams
  box(RW, 0.05, 0.06, 0, RH - 0.55, -RD / 2 + 0.05, glowRed, false); box(RW, 0.05, 0.06, 0, RH - 0.55, RD / 2 - 0.05, glowRed, false);

  // ---- walls ----
  box(RW + 0.6, RH, 0.3, 0, RH / 2, -RD / 2 - 0.15, plaster);
  box(RW + 0.6, RH, 0.3, 0, RH / 2, RD / 2 + 0.15, plaster);
  box(0.3, RH, RD, RW / 2 + 0.15, RH / 2, 0, brickMat);
  // left wall with real window openings (sun comes through these)
  const lx = -RW / 2 - 0.15, SILL = 0.55, TOP = 2.65;
  box(0.3, SILL, RD, lx, SILL / 2, 0, plaster); box(0.3, RH - TOP, RD, lx, (RH + TOP) / 2, 0, plaster);
  for (const [a, b] of [[-5, -4.25], [-2.35, -2.05], [-0.15, 0.15], [2.05, 2.35], [4.25, 5]]) box(0.3, TOP - SILL, b - a, lx, (SILL + TOP) / 2, (a + b) / 2, plaster);
  const glass = new THREE.MeshPhysicalMaterial({ color: 0xdff1ff, roughness: 0.04, metalness: 0, transparent: true, opacity: 0.12, envMapIntensity: 2.2, side: THREE.DoubleSide });
  for (const c of [-3.3, -1.1, 1.1, 3.3]) {
    const w = new THREE.Mesh(new THREE.PlaneGeometry(1.9, TOP - SILL), glass); w.position.set(-RW / 2 - 0.02, (SILL + TOP) / 2, c); w.rotation.y = Math.PI / 2; g.add(w);
    for (const dz of [-0.95, 0.95]) rbox(0.07, TOP - SILL + 0.06, 0.06, -RW / 2 - 0.02, (SILL + TOP) / 2, c + dz, darkMetal, 0.015);
    rbox(0.07, 0.06, 1.96, -RW / 2 - 0.02, SILL, c, darkMetal, 0.015); rbox(0.07, 0.06, 1.96, -RW / 2 - 0.02, TOP, c, darkMetal, 0.015);
    rbox(0.05, TOP - SILL, 0.03, -RW / 2 - 0.02, (SILL + TOP) / 2, c, darkMetal, 0.01);                      // centre mullion
    rbox(0.35, 0.05, 2.0, -RW / 2 + 0.17, SILL + 0.025, c, phys(0xd8d2c6, { roughness: 0.4 }), 0.02);        // sill ledge
  }
  // outside: pavement + sky backdrop so the windows never show a flat colour
  const pave = new THREE.Mesh(new THREE.PlaneGeometry(40, 40).rotateX(-Math.PI / 2), phys(0x9a9a98, { roughness: 0.9 }));
  pave.position.set(-RW / 2 - 20.3, -0.02, 0); pave.receiveShadow = true; g.add(pave);
  plane(60, 15, skyBackdrop(), -RW / 2 - 24, 5.5, 0, Math.PI / 2, { side: THREE.FrontSide });

  // skirting boards + red neon accent line
  const skirt = phys(0x120f0d, { roughness: 0.5 });
  rbox(RW, 0.12, 0.04, 0, 0.06, -RD / 2 + 0.02, skirt, 0.012); rbox(RW, 0.12, 0.04, 0, 0.06, RD / 2 - 0.02, skirt, 0.012);
  rbox(0.04, 0.12, RD, RW / 2 - 0.02, 0.06, 0, skirt, 0.012); rbox(0.04, 0.12, RD, -RW / 2 + 0.02, 0.06, 0, skirt, 0.012);
  box(RW, 0.025, 0.02, 0, 1.05, RD / 2 - 0.012, glowRed, false);

  // ---- counter wall: wood slats over a dark backing ----
  box(7.4, 2.8, 0.05, 2.4, 1.55, -RD / 2 + 0.03, phys(0x140e0b, { roughness: 0.9 }));
  const slats = []; const m4 = new THREE.Matrix4();
  for (let i = 0; i < 72; i++) slats.push(m4.clone().makeTranslation(-1.25 + i * 0.1, 1.55, -RD / 2 + 0.09));
  g.add(instanced(new RoundedBoxGeometry(0.065, 2.7, 0.08, 2, 0.015), woodSlat, slats));
  plane(2.7, 2.7, sliceArt(), RW / 2 - 0.02, 1.7, 0.5, -Math.PI / 2, { toneMapped: true });
  const art = g.children[g.children.length - 1]; art.material = phys(0xffffff, { map: art.material.map, roughness: 0.7 }); art.receiveShadow = true;

  // ---- logo signage (official brand files) ----
  const roofT = tex('brand/roof.png'), wordT = tex('brand/wordmark.png');
  rbox(5.4, 1.3, 0.08, -3.3, 2.35, -RD / 2 + 0.06, phys(0x0e0f12, { roughness: 0.4, clearcoat: 0.5 }), 0.05);
  plane(1.7, 0.69, roofT, -3.3, 2.78, -RD / 2 + 0.11, 0, { toneMapped: true });
  plane(3.4, 1.06, wordT, -3.3, 2.1, -RD / 2 + 0.11, 0, { toneMapped: true });
  plane(1.1, 0.45, roofT, 0, 3.0, RD / 2 - 0.03, Math.PI, { toneMapped: true });
  plane(1.6, 0.5, wordT, 0, 2.55, RD / 2 - 0.03, Math.PI, { toneMapped: true });

  // ---- order counter ----
  rbox(5.4, 1.0, 0.8, 3.9, 0.5, -4.0, redLacquer, 0.05);
  rbox(5.7, 0.07, 1.05, 3.9, 1.035, -4.0, stone, 0.03);
  rbox(5.2, 0.1, 0.78, 3.9, 0.05, -4.0, blackMat, 0.02);
  rbox(5.2, 0.03, 0.04, 3.9, 0.9, -3.58, glowRed, 0.01, 2);
  [['PIZZAS', 'Pepperoni · Margherita', 'Supreme · BBQ'], ['SIDES', 'Garlic Bread · Wings', 'Fries · Dips'], ['DRINKS', 'Cola · Lemonade', 'Water · Shakes']].forEach((b, i) => {
    const x = 1.9 + i * 1.8;
    rbox(1.72, 1.07, 0.07, x, 2.15, -RD / 2 + 0.12, blackMat, 0.03);
    plane(1.6, 0.95, boardTex(b, 640, 380), x, 2.15, -RD / 2 + 0.165);
    rbox(1.7, 0.04, 0.1, x, 2.72, -RD / 2 + 0.16, glow, 0.015, 2);
  });
  for (const x of [2.4, 3.5, 4.6, 5.5]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.02, 32), new THREE.MeshStandardMaterial({ map: pizzaTex(), roughness: 0.6 }));   // pizzas on the pass
    p.position.set(x, 1.085, -4.05); p.castShadow = p.receiveShadow = true; g.add(p); }

  // ---- booths along the right wall ----
  const booth = (z) => {
    for (const s of [1, -1]) {
      const bx = 5.75 + s * 1.05;
      rbox(0.58, 0.46, 1.95, bx, 0.23, z, vinyl, 0.1, 5);
      rbox(0.16, 1.0, 1.95, bx + s * 0.36, 0.55, z, vinyl, 0.07, 5);
      rbox(0.02, 0.025, 1.9, bx + s * 0.28, 0.46, z, phys(0xffffff, { roughness: 0.4 }), 0.01, 2);   // piping
    }
    rbox(0.82, 0.045, 1.5, 5.75, 0.76, z, laminate, 0.018);
    rbox(0.84, 0.02, 1.52, 5.75, 0.735, z, darkMetal, 0.01);
    rbox(0.07, 0.72, 0.07, 5.75, 0.37, z, darkMetal, 0.02); rbox(0.5, 0.03, 0.5, 5.75, 0.015, z, darkMetal, 0.012);
    g.add(contactShadow(5.75, z, 3.3, 2.7, 0.55));
    g.add(lightPool(5.75, z, 1.6, 0.18));
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.02, 32), new THREE.MeshStandardMaterial({ map: pizzaTex(), roughness: 0.6 }));
    p.position.set(5.75, 0.8, z + 0.1); p.castShadow = true; g.add(p);
  };
  for (const z of [-2.2, 0.1, 2.4]) booth(z);

  // ---- free tables + chairs (instanced) ----
  const tables = [[-5, -1], [-2.7, -1], [-5, -3.1], [-2.7, -3.1], [-5, 1.5], [-2.7, 1.5]];
  const topM = [], pedM = [], baseM = [], seatM = [], backM = [], legM = [];
  const q = new THREE.Quaternion(), s1 = new THREE.Vector3(1, 1, 1);
  const place = (x, y, z) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), q.identity(), s1);
  for (const [tx, tz] of tables) {
    topM.push(place(tx, 0.75, tz)); pedM.push(place(tx, 0.375, tz)); baseM.push(place(tx, 0.015, tz));
    g.add(contactShadow(tx, tz, 2.7, 2.7, 0.5));
    for (let k = 0; k < 4; k++) {
      const a = (k * Math.PI) / 2 + Math.PI / 4, cx = tx + Math.sin(a) * 0.75, cz = tz + Math.cos(a) * 0.75;
      const yaw = Math.atan2(-Math.sin(a), -Math.cos(a));
      const base = new THREE.Matrix4().compose(new THREE.Vector3(cx, 0, cz), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw), s1);
      const part = (lx, ly, lz) => base.clone().multiply(new THREE.Matrix4().makeTranslation(lx, ly, lz));
      seatM.push(part(0, 0.45, 0)); backM.push(part(0, 0.72, -0.2));
      for (const lx of [-0.18, 0.18]) for (const lz of [-0.18, 0.18]) legM.push(part(lx, 0.22, lz));
    }
  }
  g.add(
    instanced(new RoundedBoxGeometry(1.0, 0.045, 1.0, 3, 0.02).scale(1, 1, 1), laminate, topM),
    instanced(new THREE.CylinderGeometry(0.05, 0.05, 0.75, 14), darkMetal, pedM),
    instanced(new THREE.CylinderGeometry(0.3, 0.3, 0.03, 24), darkMetal, baseM),
    instanced(new RoundedBoxGeometry(0.44, 0.07, 0.44, 3, 0.03), vinyl, seatM),
    instanced(new RoundedBoxGeometry(0.44, 0.5, 0.06, 3, 0.025), vinyl, backM),
    instanced(new THREE.CylinderGeometry(0.018, 0.018, 0.44, 8), darkMetal, legM),
  );
  for (const [tx, tz] of tables.slice(0, 3)) g.add(lightPool(tx, tz, 1.5, 0.14));

  // ---- pendant lamps ----
  const shade = phys(0xc6001f, { roughness: 0.3, metalness: 0.5, side: THREE.DoubleSide, clearcoat: 0.6 });
  const bulb = new THREE.MeshBasicMaterial({ color: 0xffe2b0, toneMapped: false });
  const lampAt = [...tables, [5.75, -2.2], [5.75, 0.1], [5.75, 2.4]];
  const shadeGeo = new THREE.SphereGeometry(0.3, 28, 10, 0, Math.PI * 2, 0, Math.PI * 0.5);
  for (const [tx, tz] of lampAt) {
    const s = new THREE.Mesh(shadeGeo, shade); s.position.set(tx, 2.2, tz); s.castShadow = true; g.add(s);
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.075, 14, 10), bulb); b.position.set(tx, 2.2, tz); g.add(b);
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, RH - 2.5, 5), darkMetal); cord.position.set(tx, (RH + 2.5) / 2, tz); g.add(cord);
  }

  // ---- plants ----
  const leafMats = [0x2f6b34, 0x3b7d3e, 0x276030].map((c) => phys(c, { roughness: 0.55 }));
  const plant = (x, z, s = 1) => {
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.26 * s, 0.2 * s, 0.5 * s, 20), phys(0x1a1b1e, { roughness: 0.4, clearcoat: 0.5 }));
    pot.position.set(x, 0.25 * s, z); pot.castShadow = pot.receiveShadow = true; g.add(pot);
    for (let k = 0; k < 16; k++) {
      const l = new THREE.Mesh(new THREE.SphereGeometry(0.17 * s, 10, 8), leafMats[k % 3]);
      l.scale.set(0.5, 1.3, 0.2); const a = rnd(0, 6.28), r = rnd(0.02, 0.2) * s;
      l.position.set(x + Math.cos(a) * r, (0.7 + rnd(0, 0.65)) * s, z + Math.sin(a) * r);
      l.rotation.set(rnd(-0.6, 0.6), a, rnd(-0.7, 0.7)); l.castShadow = true; g.add(l);
    }
    g.add(contactShadow(x, z, 1.0 * s, 1.0 * s, 0.5));
  };
  plant(6.3, -4.3, 1.1); plant(-6.4, 4.2, 1.0); plant(-6.4, -4.4, 1.2); plant(6.3, 4.3, 0.9);

  // ---- welcome sign ----
  rbox(2.04, 0.84, 0.05, 0, 2.55, 3.4, blackMat, 0.03).rotation.x = 0.2;
  const how = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 0.8), new THREE.MeshBasicMaterial({ toneMapped: false, map: canvasTex(1024, 410, (x, w, h) => {
    x.fillStyle = '#17181b'; x.fillRect(0, 0, w, h); x.fillStyle = '#e4002b'; x.fillRect(0, 0, w, 16);
    x.fillStyle = '#fff'; x.textAlign = 'center'; x.font = 'bold 74px sans-serif'; x.fillText('Welcome!', w / 2, 120);
    x.font = '40px sans-serif'; x.fillText('Trigger = teleport  ·  Left stick = walk', w / 2, 210); x.fillText('Right stick = turn', w / 2, 270); x.fillText('Aim at a kiosk + trigger to order', w / 2, 330);
  }) }));
  how.position.set(0, 2.55, 3.43); how.rotation.x = 0.2; g.add(how);

  // ---- baked ambient occlusion at the room edges + light pools near the counter ----
  edgeAO(g);
  g.add(lightPool(3.9, -3.3, 2.4, 0.2));
  g.add(contactShadow(3.9, -4.0, 6.2, 1.8, 0.5));

  // ceiling fixtures must not cast into the baked sun shadow (causes striped black patches on the floor)
  g.traverse((o) => { if (o.isMesh && !o.isInstancedMesh && o.position.y > RH - 0.7 && o.position.y < RH + 0.1) o.castShadow = false; });

  return g;
}
