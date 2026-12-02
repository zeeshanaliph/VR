import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

// Procedural restaurant interior in the modern Pizza Hut look. 14 m x 10 m x 3.4 m.
// Realism comes from: baked sun shadows through real window openings, soft contact shadows and corner
// occlusion, PBR materials with bump maps, rounded (beveled) furniture, reflective floor and glass.
// Replace with your real 3D model later.
export const ROOM_BOUNDS = { minX: -6.6, maxX: 6.6, minZ: -3.65, maxZ: 4.6 };
const RW = 14, RD = 10, RH = 3.4;
const RED = 0xe91c24, CHAR = 0x24262b;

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
  x.strokeStyle = BRED; x.lineWidth = 34; x.lineCap = 'round'; x.lineJoin = 'round';
  const cx = 512, cy = 512, R = 400;
  x.beginPath(); x.arc(cx, cy, R, 0.35, Math.PI * 2 - 0.55); x.stroke();
  for (let a = 0.35; a < Math.PI * 2 - 0.5; a += Math.PI / 4) { x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R); x.stroke(); }
  x.fillStyle = BRED;
  [[-120, -200], [120, -120], [-240, 40], [220, 120], [-60, 220], [60, -300]].forEach(([dx, dy]) => { x.beginPath(); x.arc(cx + dx, cy + dy, 34, 0, 7); x.fill(); });
  x.save(); x.translate(cx + 250, cy + 380); x.rotate(-0.6);
  x.beginPath(); x.moveTo(0, 0); x.lineTo(300, -80); x.quadraticCurveTo(320, 30, 80, 80); x.closePath(); x.stroke(); x.restore();
});

// Real pepperoni-pizza photo (from the brand deck), cut to a round texture; procedural disc shows until it loads.
let _pizzaT;
function pizzaTex() {
  if (_pizzaT) return _pizzaT;
  const cv = document.createElement('canvas'); cv.width = cv.height = 512; const c = cv.getContext('2d');
  c.fillStyle = '#d99a43'; c.beginPath(); c.arc(256, 256, 256, 0, 7); c.fill();
  _pizzaT = new THREE.CanvasTexture(cv); _pizzaT.colorSpace = THREE.SRGBColorSpace; _pizzaT.anisotropy = 8;
  const im = new Image();
  im.onload = () => {
    const R = 470, cx = 800, cy = 560; c.clearRect(0, 0, 512, 512); const g = c.createRadialGradient(256, 256, 190, 256, 256, 256); g.addColorStop(0, '#e2a550'); g.addColorStop(0.6, '#c8832f'); g.addColorStop(1, '#8a521a'); c.fillStyle = g; c.beginPath(); c.arc(256, 256, 256, 0, 7); c.fill();
    c.save(); c.beginPath(); c.arc(256, 256, 226, 0, 7); c.clip();
    c.drawImage(im, cx - R, cy - R, 2 * R, 2 * R, 26, 26, 460, 460); c.restore(); _pizzaT.needsUpdate = true;
  };
  im.src = 'props/pizza.jpg';
  return _pizzaT;
}
function pizzaDisc(r, h) {
  const top = new THREE.MeshStandardMaterial({ map: pizzaTex(), color: 0xb8b0a8, roughness: 0.5 }), side = new THREE.MeshStandardMaterial({ color: 0xc98a3a, roughness: 0.7 });
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 48), [side, top, side]); m.castShadow = m.receiveShadow = true; return m;
}
const pizzaProc = () => canvasTex(256, 256, (x) => {
  x.fillStyle = '#c98a3a'; x.beginPath(); x.arc(128, 128, 126, 0, 7); x.fill();
  x.fillStyle = '#f0c25a'; x.beginPath(); x.arc(128, 128, 108, 0, 7); x.fill();
  for (let k = 0; k < 120; k++) { const a = rnd(0, 7), r = rnd(0, 105); x.fillStyle = `rgba(255,225,130,${rnd(0.3, 0.8)})`; x.beginPath(); x.arc(128 + Math.cos(a) * r, 128 + Math.sin(a) * r, rnd(4, 9), 0, 7); x.fill(); }
  for (let k = 0; k < 14; k++) { const a = rnd(0, 7), r = rnd(10, 90); x.fillStyle = '#b3261e'; x.beginPath(); x.arc(128 + Math.cos(a) * r, 128 + Math.sin(a) * r, 15, 0, 7); x.fill(); x.fillStyle = 'rgba(0,0,0,0.18)'; x.beginPath(); x.arc(128 + Math.cos(a) * r + 3, 128 + Math.sin(a) * r + 3, 5, 0, 7); x.fill(); }
  x.strokeStyle = 'rgba(120,70,20,0.5)'; x.lineWidth = 2; for (let i = 0; i < 4; i++) { x.beginPath(); x.moveTo(128, 128); x.lineTo(128 + Math.cos(i * Math.PI / 4) * 120, 128 + Math.sin(i * Math.PI / 4) * 120); x.moveTo(128, 128); x.lineTo(128 - Math.cos(i * Math.PI / 4) * 120, 128 - Math.sin(i * Math.PI / 4) * 120); x.stroke(); }
});

const boardTex = (lines, w, h) => canvasTex(w, h, (x) => {
  x.fillStyle = '#121316'; x.fillRect(0, 0, w, h);
  x.fillStyle = BRED; x.fillRect(0, 0, w, 16);
  x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle';
  lines.forEach((t, i) => { x.font = (i === 0 ? 'bold ' : '') + (i === 0 ? 76 : 42) + 'px sans-serif'; x.fillText(t, w / 2, 110 + i * 82); });
});

// ---------- illustration helpers (pop-art / sticker style) ----------
const INK = '#111', CREAM = '#fff3dc', PINK = '#ff4fa3', YEL = '#ffe14a', CYAN = '#38d6ff', PURP = '#7b4dff', MINT = '#7cf0c2', BRED = '#e91c24';
const lineStyle = (x, w) => { x.lineJoin = 'round'; x.lineCap = 'round'; x.lineWidth = w; x.strokeStyle = INK; };
function halftone(x, w, h, color, step, fade = 'down') {
  x.fillStyle = color;
  for (let j = 0; j * step < h; j++) for (let i = 0; i * step < w; i++) {
    const t = fade === 'down' ? j * step / h : fade === 'up' ? 1 - j * step / h : 1;
    const r = step * 0.46 * t; if (r < 0.6) continue;
    x.beginPath(); x.arc(i * step + (j % 2) * step / 2, j * step, r, 0, 7); x.fill();
  }
}
function txt(x, s, cx, cy, size, fill, rot = 0, shadow = INK, off = 0.06) {
  x.save(); x.translate(cx, cy); x.rotate(rot); x.font = `900 ${size}px "Arial Black", Impact, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle';
  lineStyle(x, size * 0.16); x.strokeText(s, 0, 0);
  x.fillStyle = shadow; x.fillText(s, size * off, size * off); x.fillStyle = fill; x.fillText(s, 0, 0); x.restore();
}
function pizzaD(x, cx, cy, r, rot = 0, n = 8) {
  x.save(); x.translate(cx, cy); x.rotate(rot);
  x.fillStyle = '#e0a24a'; x.beginPath(); x.arc(0, 0, r, 0, 7); x.fill(); lineStyle(x, r * 0.07); x.stroke();
  x.fillStyle = '#d9402b'; x.beginPath(); x.arc(0, 0, r * 0.86, 0, 7); x.fill();
  x.fillStyle = '#ffd45e'; x.beginPath(); x.arc(0, 0, r * 0.8, 0, 7); x.fill();
  for (let i = 0; i < n; i++) { const a = i * 6.283 / n, d = r * (i % 2 ? 0.5 : 0.28 + (i % 3) * 0.05); x.fillStyle = BRED; x.beginPath(); x.arc(Math.cos(a) * d * (i % 2 ? 1 : 1.2), Math.sin(a) * d * (i % 2 ? 1 : 1.2), r * 0.13, 0, 7); x.fill(); lineStyle(x, r * 0.03); x.stroke(); }
  x.restore();
}
function sliceD(x, cx, cy, s, rot = 0) {
  x.save(); x.translate(cx, cy); x.rotate(rot);
  const tip = [0, s * 0.55], bl = [-s * 0.4, -s * 0.5], br = [s * 0.4, -s * 0.5];
  x.fillStyle = '#ffd45e'; x.beginPath(); x.moveTo(...tip); x.lineTo(...bl); x.lineTo(...br); x.closePath(); x.fill(); lineStyle(x, s * 0.05); x.stroke();
  x.fillStyle = '#e0a24a'; x.beginPath(); x.roundRect(-s * 0.44, -s * 0.62, s * 0.88, s * 0.16, s * 0.08); x.fill(); x.stroke();
  for (const [px, py, pr] of [[-0.1, -0.2, 0.1], [0.12, -0.05, 0.09], [0, 0.22, 0.07]]) { x.fillStyle = BRED; x.beginPath(); x.arc(px * s, py * s, pr * s, 0, 7); x.fill(); lineStyle(x, s * 0.025); x.stroke(); }
  x.fillStyle = '#ffd45e'; for (const dx of [-0.3, -0.12, 0.18, 0.32]) { x.beginPath(); x.ellipse(dx * s, -s * 0.5 - s * 0.04, s * 0.035, s * (0.07 + Math.abs(dx) * 0.1), 0, 0, 7); x.fill(); lineStyle(x, s * 0.02); x.stroke(); }
  x.restore();
}
function faceD(x, cx, cy, r) {
  x.fillStyle = BRED; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill(); lineStyle(x, r * 0.1); x.stroke();
  x.fillStyle = INK; x.beginPath(); x.roundRect(cx - r * 0.62, cy - r * 0.28, r * 1.24, r * 0.42, r * 0.15); x.fill();
  x.fillStyle = '#fff'; x.fillRect(cx - r * 0.45, cy - r * 0.2, r * 0.22, r * 0.07); x.fillRect(cx + r * 0.12, cy - r * 0.2, r * 0.22, r * 0.07);
  x.strokeStyle = INK; x.lineWidth = r * 0.09; x.beginPath(); x.arc(cx, cy + r * 0.12, r * 0.4, 0.2, Math.PI - 0.2); x.stroke();
}
function starD(x, cx, cy, r, col, rot = 0, pts = 4) {
  x.save(); x.translate(cx, cy); x.rotate(rot); x.fillStyle = col; x.beginPath();
  for (let i = 0; i < pts * 2; i++) { const a = i * Math.PI / pts, rr = i % 2 ? r * 0.35 : r; x.lineTo(Math.sin(a) * rr, -Math.cos(a) * rr); }
  x.closePath(); x.fill(); lineStyle(x, r * 0.1); x.stroke(); x.restore();
}
function boltD(x, cx, cy, s, col, rot = 0) {
  x.save(); x.translate(cx, cy); x.rotate(rot); x.fillStyle = col; x.beginPath();
  x.moveTo(0.1 * s, -0.5 * s); x.lineTo(-0.3 * s, 0.05 * s); x.lineTo(0, 0.05 * s); x.lineTo(-0.12 * s, 0.5 * s); x.lineTo(0.32 * s, -0.12 * s); x.lineTo(0.02 * s, -0.12 * s); x.closePath(); x.fill(); lineStyle(x, s * 0.05); x.stroke(); x.restore();
}
function squiggle(x, x0, y0, len, amp, col, lw) { x.strokeStyle = col; x.lineWidth = lw; x.lineCap = 'round'; x.beginPath(); for (let i = 0; i <= 40; i++) x.lineTo(x0 + len * i / 40, y0 + Math.sin(i * 0.9) * amp); x.stroke(); }

// ---------- Pizza Hut Global Brand Direction (July 2025) graphics ----------
const HRED = '#c50303', GRAYB = '#e7e7e7';
const lerpHex = (a, b, t) => { const p = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)); const A = p(a), B = p(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
function brandTxt(x, s, cx, cy, size, fill, o = {}) {      // flat ALL-CAPS display type, no shadow/outline effects (brand type rules)
  x.save(); x.textBaseline = 'middle'; x.textAlign = o.align || 'center';
  const f = (sz) => `900 ${sz}px "Arial Black", Impact, sans-serif`; x.font = f(size);
  if (o.maxW) while (x.measureText(s).width > o.maxW && size > 8) { size *= 0.95; x.font = f(size); }
  if (o.outline) { x.strokeStyle = fill; x.lineWidth = Math.max(2, size * 0.03); x.lineJoin = 'round'; x.strokeText(s, cx, cy); } else { x.fillStyle = fill; x.fillText(s, cx, cy); }
  x.restore(); return size;
}
function checkerD(x, x0, y0, w, h, size, c1 = BRED, c2 = HRED, shift = 0) {
  for (let j = 0; j * size < h; j++) for (let i = -2; i * size < w; i++) { x.fillStyle = (i + j) % 2 ? c2 : c1; x.fillRect(x0 + i * size + (shift % (size * 2)), y0 + j * size, size + 1, size + 1); }
}
const HUT = [[0.364, 0], [0.725, 0], [0.773, 0.5], [1, 0.9], [0.99, 1], [0.02, 1], [0, 0.9], [0.279, 0.49]];
function hutPath(x, cx, by, w, open = false) {
  const h = w * 0.245, L = cx - w / 2, T = by - h;
  const P = open ? [[0, 1], [0, 0.9], [0.279, 0.49], [0.364, 0], [0.725, 0], [0.773, 0.5], [1, 0.9], [1, 1]] : HUT;
  x.beginPath(); P.forEach(([a, b], i) => x[i ? 'lineTo' : 'moveTo'](L + a * w, T + b * h)); if (!open) x.closePath();
}
function hutSolid(x, cx, by, w, col) { hutPath(x, cx, by, w); x.fillStyle = col; x.fill(); x.strokeStyle = col; x.lineWidth = w * 0.014; x.lineJoin = 'round'; x.stroke(); }
function hypnoticOutline(x, cx, by, w, n, col, lw0, lw1) {     // concentric Hut lines (5.7 Hypnotic Expression)
  x.lineJoin = 'round'; x.lineCap = 'round';
  for (let i = n; i >= 1; i--) { x.strokeStyle = col; x.lineWidth = lw0 + (lw1 - lw0) * ((n - i) / Math.max(1, n - 1)); hutPath(x, cx, by + x.lineWidth * 0.6, w * (1 + 0.55 * i), true); x.stroke(); }
  hutSolid(x, cx, by, w, col);
}
function hypnoticShade(x, cx, by, w, n, c0, c1) {
  for (let i = n; i >= 1; i--) { hutPath(x, cx, by, w * (1 + 0.55 * i)); x.fillStyle = lerpHex(c0, c1, (n - i) / n); x.fill(); }
  hutSolid(x, cx, by, w, c1);
}
const PX = {
  smile: { rows: ['0111110', '1111111', '1211121', '1111111', '1133311', '0111110'], map: { 1: '#fff', 2: '#000', 3: BRED } },
  slice: { rows: ['22222222', '11111111', '01131110', '01111110', '00113100', '00111100', '00011000', '00001000'], map: { 1: '#ffd45e', 2: '#e0a24a', 3: BRED } },
  heart: { rows: ['0110110', '1111111', '1111111', '0111110', '0011100', '0001000'], map: { 1: BRED } },
  star: { rows: ['0001000', '0011100', '1111111', '0111110', '0110110', '1100011'], map: { 1: '#fff' } },
};
function pixelArt(x, ic, cx, cy, px) {
  const rows = ic.rows, rw = rows[0].length, rh = rows.length;
  rows.forEach((r, j) => [...r].forEach((ch, i) => { if (ch === '0') return; x.fillStyle = ic.map[ch]; x.fillRect(Math.round(cx - rw * px / 2 + i * px), Math.round(cy - rh * px / 2 + j * px), px + 0.5, px + 0.5); }));
}

function muralFeed(x, w, h) {            // FEED GOOD TIMES.
  x.fillStyle = BRED; x.fillRect(0, 0, w, h); checkerD(x, w * 0.64, 0, w * 0.36, h, h * 0.2);
  ['FEED', 'GOOD', 'TIMES.'].forEach((t, i) => brandTxt(x, t, w * 0.07, h * (0.24 + i * 0.26), h * 0.27, '#fff', { align: 'left' }));
  pixelArt(x, PX.smile, w * 0.82, h * 0.5, h * 0.045);
}
function muralHypnotic(x, w, h) {        // OWN THE HUT.
  x.fillStyle = '#f4f4f4'; x.fillRect(0, 0, w, h);
  x.save(); x.beginPath(); x.rect(0, 0, w, h * 0.88); x.clip(); hypnoticOutline(x, w / 2, h * 0.88, w * 0.3, 6, BRED, h * 0.04, h * 0.012); x.restore();
  x.fillStyle = '#000'; x.fillRect(0, h * 0.88, w, h * 0.12); brandTxt(x, 'OWN THE HUT.', w / 2, h * 0.94, h * 0.08, '#fff');
}
function muralCheck(x, w, h) {           // RESPECT THE HUT. FLEX THE CHECK.
  checkerD(x, 0, 0, w, h, h / 4);
  brandTxt(x, 'RESPECT THE HUT.', w / 2, h * 0.4, h * 0.2, '#fff', { maxW: w * 0.88 });
  brandTxt(x, 'FLEX THE CHECK.', w / 2, h * 0.62, h * 0.2, '#fff', { maxW: w * 0.88, outline: true });
}
function muralShaded(x, w, h) {          // shaded Hypnotic Hut + FEED GOOD TIMES.
  x.fillStyle = '#fff'; x.fillRect(0, 0, w, h);
  x.save(); x.beginPath(); x.rect(0, 0, w, h * 0.9); x.clip(); hypnoticShade(x, w / 2, h * 0.9, w * 0.2, 6, '#fbe3e4', BRED); x.restore();
  x.fillStyle = '#000'; x.fillRect(0, h * 0.9, w, h * 0.1); brandTxt(x, 'FEED GOOD TIMES.', w / 2, h * 0.95, h * 0.075, '#fff');
}
function muralIcons(x, w, h) {           // pixel icon wall, SLICE, SLICE, BABY.
  x.fillStyle = '#000'; x.fillRect(0, 0, w, h);
  const order = [PX.slice, PX.smile, PX.heart, PX.star, PX.slice, PX.smile, PX.star, PX.heart, PX.smile, PX.slice, PX.heart, PX.star];
  for (let j = 0; j < 2; j++) for (let i = 0; i < 6; i++) pixelArt(x, order[j * 6 + i], w * (0.1 + 0.16 * i), h * (0.22 + 0.3 * j), h * 0.04);
  checkerD(x, 0, h * 0.78, w, h * 0.22, h * 0.11);
  brandTxt(x, 'SLICE, SLICE, BABY.', w / 2, h * 0.89, h * 0.12, '#fff', { maxW: w * 0.9 });
}
function neonText(x, w, h, text, col) {
  x.clearRect(0, 0, w, h); x.textAlign = 'center'; x.textBaseline = 'middle';
  let size = h * 0.7; x.font = `900 ${size}px "Arial Black", Impact, sans-serif`;
  while (x.measureText(text).width > w * 0.92) { size *= 0.94; x.font = `900 ${size}px "Arial Black", Impact, sans-serif`; }
  x.shadowColor = col; x.shadowBlur = h * 0.25; x.fillStyle = col; x.fillText(text, w / 2, h / 2); x.fillText(text, w / 2, h / 2);
  x.shadowBlur = h * 0.05; x.fillStyle = '#fff'; x.globalAlpha = 0.85; x.fillText(text, w / 2, h / 2);
}
function drawLED(x, w, h, t) {
  const sc = Math.floor(t / 5) % 4, lt = t % 5;
  if (sc === 0) {
    x.fillStyle = BRED; x.fillRect(0, 0, w, h);
    const off = (t * 260) % 1900; for (let k = -1; k < 3; k++) brandTxt(x, 'FEED GOOD TIMES.', w - off + k * 1900 - 300, h * 0.5, h * 0.5, '#fff');
    pizzaD(x, -h + (lt / 5) * (w + 2 * h), h * 0.52, h * 0.38, lt * 6);
  } else if (sc === 1) {
    x.fillStyle = '#000'; x.fillRect(0, 0, w, h);
    const gap = h * (0.9 + 1.0 * Math.sin(lt / 5 * Math.PI)), cx = w * 0.5;
    for (let i = 0; i < 6; i++) { x.strokeStyle = '#ffd45e'; x.lineWidth = 6; x.beginPath(); x.moveTo(cx - gap / 2 + h * 0.2, h * (0.36 + i * 0.05)); x.quadraticCurveTo(cx, h * (0.5 + 0.1 * Math.sin(gap / h) * (i % 2 ? 1 : -1)) + gap * 0.05, cx + gap / 2 - h * 0.2, h * (0.36 + i * 0.05)); x.stroke(); }
    sliceD(x, cx - gap / 2, h * 0.5, h * 0.72, Math.PI / 2 + 0.2); sliceD(x, cx + gap / 2, h * 0.5, h * 0.72, -Math.PI / 2 - 0.2);
    brandTxt(x, 'CHEESE', w * 0.15, h * 0.5, h * 0.5, '#fff'); brandTxt(x, 'PULL', w * 0.86, h * 0.5, h * 0.5, BRED);
  } else if (sc === 2) {
    checkerD(x, 0, 0, w, h, h / 2, BRED, HRED, t * 140);
    const a = Math.floor(lt * 1.4) % 2; brandTxt(x, a ? 'FLEX THE CHECK.' : 'RESPECT THE HUT.', w / 2, h * 0.5, h * 0.62, '#fff', { outline: !!a });
  } else {
    x.fillStyle = BRED; x.fillRect(0, 0, w, h);
    x.save(); x.beginPath(); x.rect(0, 0, w, h); x.clip(); hypnoticOutline(x, w * 0.5, h * 1.0 + Math.sin(lt * 5) * 6, h * 1.2, 5, '#fff', h * 0.06, h * 0.02); x.restore();
    x.fillStyle = BRED; x.fillRect(w * 0.18, h * 0.12, w * 0.64, h * 0.76); brandTxt(x, 'ORDER AT THE KIOSK >>', w / 2, h * 0.5, h * 0.5, '#fff', { maxW: w * 0.6 });
  }
  const fl = Math.max(0, 1 - lt / 0.25); if (fl > 0) { x.fillStyle = `rgba(255,255,255,${fl * 0.8})`; x.fillRect(0, 0, w, h); }
}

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
  const vinyl = phys(0xc50303, { roughness: 0.48, clearcoat: 0.4, clearcoatRoughness: 0.3, sheen: 0.4, sheenColor: new THREE.Color(0xff6a7a), sheenRoughness: 0.5 });
  const stone = phys(0x1b1b1e, { roughness: 0.18, metalness: 0.1, clearcoat: 0.6 });
  const laminate = phys(0xf2eadb, { roughness: 0.35, clearcoat: 0.2 });
  const darkMetal = phys(0x151618, { roughness: 0.35, metalness: 0.85 });
  const blackMat = phys(0x16171a, { roughness: 0.5 });
  const woodSlat = phys(0xa27048, { roughness: 0.55, bumpMap: wf.bump, bumpScale: 0.8 });
  const glow = new THREE.MeshBasicMaterial({ color: 0xfff1d6, toneMapped: false });
  const glowRed = new THREE.MeshBasicMaterial({ color: 0xff2a3f, toneMapped: false });
  const glowOrange = new THREE.MeshBasicMaterial({ color: 0xff8a2a, toneMapped: false });

  // ---- floor / ceiling ----
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(RW, RD).rotateX(-Math.PI / 2), floorMat);
  floor.receiveShadow = true; g.add(floor);
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(RW, RD).rotateX(Math.PI / 2), ceilMat);
  ceil.position.y = RH; g.add(ceil);
  for (let i = -3; i <= 3; i++) rbox(0.22, 0.2, RD - 0.2, i * 2.0, RH - 0.1, 0, plaster, 0.04);                 // ceiling beams
  for (let i = -3; i <= 3; i++) for (const z of [-3, 0, 3]) rbox(1.1, 0.025, 0.14, i * 2.0 + 1.0, RH - 0.215, z, glow, 0.01, 2);   // LED strips between beams
  box(RW, 0.05, 0.06, 0, RH - 0.55, -RD / 2 + 0.05, glowRed, false); box(RW, 0.05, 0.06, 0, RH - 0.55, RD / 2 - 0.05, glowRed, false);

  // ---- walls ----
  // back wall with a pass-through opening (x 1.0..6.8, y 1.1..2.5) closed by glass: the kitchen is see-through
  box(8.3, RH, 0.3, -3.15, RH / 2, -RD / 2 - 0.15, plaster);
  box(0.5, RH, 0.3, 7.05, RH / 2, -RD / 2 - 0.15, plaster);
  box(5.8, 1.1, 0.3, 3.9, 0.55, -RD / 2 - 0.15, plaster);
  box(5.8, 0.9, 0.3, 3.9, 2.95, -RD / 2 - 0.15, plaster);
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
  // concrete feature wall with a lit niche grid, a black-slat band with red LED trim and "Slice into Joy" lettering
  const FX = -0.75, FW = 3.6, FZ = -RD / 2;
  const concreteMat = phys(0x8c8c8a, { roughness: 0.95, bumpMap: plasterBump(), bumpScale: 1.6, map: canvasTex(512, 512, (c, w, h) => {
    c.fillStyle = '#8f8f8d'; c.fillRect(0, 0, w, h);
    for (let k = 0; k < 5000; k++) { const v = Math.floor(rnd(100, 175)); c.fillStyle = `rgba(${v},${v},${v - 3},${rnd(0.15, 0.5)})`; c.fillRect(rnd(0, w), rnd(0, h), rnd(1, 6), rnd(1, 4)); }
  }, { repeat: [3, 3] }) });
  const lightConcrete = phys(0x9c9b96, { roughness: 0.9, bumpMap: plasterBump(), bumpScale: 1.2 });
  box(FW, RH, 0.05, FX, RH / 2, FZ + 0.03, concreteMat);
  // niche grid (6 x 3 cells) with warm LED glow at the bottom of each cell
  const NX0 = FX - 1.7, NW = 3.4, NY0 = 0.45, NH = 1.35, COLS = 6, ROWS = 3, cw = NW / COLS, ch = NH / ROWS;
  box(NW, NH, 0.03, FX, NY0 + NH / 2, FZ + 0.07, phys(0x3a3936, { roughness: 0.95 }), false);
  for (let i = 0; i <= COLS; i++) rbox(0.07, NH + 0.07, 0.13, NX0 + i * cw, NY0 + NH / 2, FZ + 0.12, lightConcrete, 0.015, 2);
  for (let j = 0; j <= ROWS; j++) rbox(NW + 0.07, 0.07, 0.13, FX, NY0 + j * ch, FZ + 0.12, lightConcrete, 0.015, 2);
  const warm = canvasTex(8, 64, (c, w, h) => { const gr = c.createLinearGradient(0, h, 0, 0); gr.addColorStop(0, 'rgba(255,214,140,1)'); gr.addColorStop(1, 'rgba(255,200,120,0)'); c.fillStyle = gr; c.fillRect(0, 0, w, h); }, { srgb: false });
  const warmMat = new THREE.MeshBasicMaterial({ map: warm, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const warmGeo = new THREE.PlaneGeometry(cw - 0.08, ch * 0.7);
  for (let i = 0; i < COLS; i++) for (let j = 0; j < ROWS; j++) { const m = new THREE.Mesh(warmGeo, warmMat); m.position.set(NX0 + (i + 0.5) * cw, NY0 + j * ch + ch * 0.35 + 0.04, FZ + 0.09); g.add(m); }
  // black slat band
  const BY0 = 2.5, BH = 0.85, bandY = BY0 + BH / 2;
  box(FW, BH, 0.03, FX, bandY, FZ + 0.07, phys(0x0b0b0d, { roughness: 0.6 }), false);
  const slats = []; const m4 = new THREE.Matrix4();
  for (let i = 0; i < 35; i++) slats.push(m4.clone().makeTranslation(FX - FW / 2 + 0.07 + i * 0.1, bandY, FZ + 0.12));
  g.add(instanced(new RoundedBoxGeometry(0.045, BH - 0.04, 0.06, 2, 0.01), phys(0x141417, { roughness: 0.45, clearcoat: 0.3 }), slats));
  rbox(FW + 0.1, 0.07, 0.1, FX, BY0, FZ + 0.12, glowRed, 0.03, 2); rbox(0.07, BH + 0.07, 0.1, FX - FW / 2, bandY, FZ + 0.12, glowRed, 0.03, 2);
  rbox(FW + 0.1, 0.07, 0.1, FX, BY0 + BH, FZ + 0.12, glowRed, 0.03, 2);
  const slogan = new THREE.Mesh(new THREE.PlaneGeometry(2.45, 0.72), new THREE.MeshBasicMaterial({ transparent: true, toneMapped: false, map: canvasTex(1600, 470, (c, w, h) => {
    c.textAlign = 'center'; c.textBaseline = 'middle';
    const word = (t, x, y, s, col, rot = 0) => { c.save(); c.translate(x, y); c.rotate(rot); c.font = `900 ${s}px "Arial Black", Impact, sans-serif`; c.fillStyle = 'rgba(0,0,0,0.55)'; c.fillText(t, s * 0.04, s * 0.05); c.fillStyle = col; c.fillText(t, 0, 0); c.restore(); };
    word('SLICE', w * 0.29, h * 0.5, h * 0.5, BRED); word('into', w * 0.55, h * 0.74, h * 0.26, BRED, -0.08); word('JOY', w * 0.8, h * 0.48, h * 0.6, '#ffffff');
  }) }));
  slogan.position.set(FX - 0.35, bandY, FZ + 0.16); g.add(slogan);
  const smile = new THREE.Mesh(new THREE.PlaneGeometry(0.66, 0.66), new THREE.MeshBasicMaterial({ transparent: true, toneMapped: false, map: canvasTex(180, 180, (c) => {
    c.imageSmoothingEnabled = false; const P = 20, ext = [[2, 6], [1, 7], [0, 8], [0, 8], [0, 8], [0, 8], [0, 8], [1, 7], [2, 6]];
    ext.forEach(([a, b], r) => { for (let q = a; q <= b; q++) { c.fillStyle = '#fff'; c.fillRect(q * P, r * P, P, P); } });
    c.fillStyle = '#111'; for (const [q, r] of [[2, 3], [2, 4], [6, 3], [6, 4]]) c.fillRect(q * P, r * P, P, P);
    c.fillStyle = BRED; for (let q = 3; q <= 5; q++) c.fillRect(q * P, 6 * P, P, P);
  }) }));
  smile.position.set(FX + 1.4, bandY, FZ + 0.16); g.add(smile);

  // ---- murals + neon (pop-art / vaporwave, Gen-Z) ----
  const muralMat = (map) => new THREE.MeshStandardMaterial({ map, roughness: 0.75, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.4 });
  const mural = (fn, w, h, pw, ph, x, y, z, ry) => {
    const map = canvasTex(w, h, (c, cw, ch) => fn(c, cw, ch));
    const m = new THREE.Mesh(new THREE.PlaneGeometry(pw, ph), muralMat(map)); m.position.set(x, y, z); m.rotation.y = ry; m.receiveShadow = true; g.add(m);
    const f = new THREE.Group(); f.position.set(x, y, z); f.rotation.y = ry; g.add(f);
    const fm = phys(0x0c0c0e, { roughness: 0.4 });
    for (const [fw, fh, fx, fy] of [[pw + 0.12, 0.06, 0, ph / 2 + 0.03], [pw + 0.12, 0.06, 0, -ph / 2 - 0.03], [0.06, ph, pw / 2 + 0.03, 0], [0.06, ph, -pw / 2 - 0.03, 0]]) {
      const b = new THREE.Mesh(new RoundedBoxGeometry(fw, fh, 0.05, 2, 0.015), fm); b.position.set(fx, fy, 0.02); f.add(b);
    }
  };
  // framed brand photography (from the Global Brand Direction deck) on the booth wall
  const photo = (url, pw, ph, z) => {
    const map = tex(url), grp = new THREE.Group(); grp.position.set(RW / 2 - 0.04, 1.95, z); grp.rotation.y = -Math.PI / 2; g.add(grp);
    const matte = new THREE.Mesh(new RoundedBoxGeometry(pw + 0.2, ph + 0.2, 0.04, 2, 0.01), phys(0xf4f1ea, { roughness: 0.7 })); matte.castShadow = matte.receiveShadow = true; grp.add(matte);
    const pic = new THREE.Mesh(new THREE.PlaneGeometry(pw, ph), new THREE.MeshStandardMaterial({ map, roughness: 0.6, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.35 })); pic.position.z = 0.022; grp.add(pic);
    const fr = phys(0x0c0c0e, { roughness: 0.35 });
    for (const [fw, fh, fx, fy] of [[pw + 0.32, 0.06, 0, (ph + 0.2) / 2 + 0.03], [pw + 0.32, 0.06, 0, -(ph + 0.2) / 2 - 0.03], [0.06, ph + 0.32, (pw + 0.2) / 2 + 0.03, 0], [0.06, ph + 0.32, -(pw + 0.2) / 2 - 0.03, 0]]) {
      const b = new THREE.Mesh(new RoundedBoxGeometry(fw, fh, 0.06, 2, 0.015), fr); b.position.set(fx, fy, 0.01); grp.add(b);
    }
    const bar = new THREE.Mesh(new RoundedBoxGeometry(Math.min(pw, 0.9), 0.025, 0.05, 2, 0.01), glow); bar.position.set(0, (ph + 0.2) / 2 + 0.16, 0.08); grp.add(bar);   // picture light
    const wash = new THREE.Mesh(new THREE.PlaneGeometry(pw + 0.6, 0.5), new THREE.MeshBasicMaterial({ map: warm, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.35, toneMapped: false }));
    wash.rotation.z = Math.PI; wash.position.set(0, (ph + 0.2) / 2 - 0.1, 0.045); grp.add(wash);
  };
  photo('photos/hero.jpg', 1.33, 1.5, -2.2); photo('photos/lifestyle.jpg', 1.33, 1.5, 0.1); photo('photos/chef.jpg', 1.2, 1.5, 2.4);
  photo('photos/prep.jpg', 1.0, 1.12, -4.05); photo('photos/rug.jpg', 1.0, 1.12, 3.8);
  mural(muralShaded, 2048, 1024, 4.4, 2.2, -3.6, 1.7, RD / 2 - 0.03, Math.PI);
  mural(muralIcons, 2048, 1024, 4.4, 2.2, 3.6, 1.7, RD / 2 - 0.03, Math.PI);
  const neonSign = (text, color, pw, ph, x, y, z, ry) => {
    const map = canvasTex(1024, Math.round(1024 * ph / pw), (c, w, h) => neonText(c, w, h, text, color));
    const m = new THREE.Mesh(new THREE.PlaneGeometry(pw, ph), new THREE.MeshBasicMaterial({ map, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
    m.position.set(x, y, z); m.rotation.y = ry; g.add(m);
  };
  neonSign('FEED GOOD TIMES.', '#ff2a2a', 3.0, 0.5, -4.6, 1.05, -RD / 2 + 0.05, 0);

  // ---- FEATURED "ORDER HERE" WALL: bright sign, chasing bulbs, glow frame, floor decal ----
  const orderSign = canvasTex(1024, 224, (c, w, h) => {
    c.fillStyle = BRED; c.fillRect(0, 0, w, h); checkerD(c, 0, 0, w * 0.14, h, h / 2); checkerD(c, w * 0.86, 0, w * 0.14, h, h / 2);
    brandTxt(c, 'ORDER HERE', w / 2, h * 0.52, h * 0.44, '#fff', { maxW: w * 0.66 });
  });
  const OY = 2.15, OZ = -RD / 2 + 0.3;      // marquee between the niche grid and the slat band
  rbox(2.5, 0.6, 0.1, -0.75, OY, OZ, blackMat, 0.04);
  const osm = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.525), new THREE.MeshBasicMaterial({ map: orderSign, toneMapped: false })); osm.position.set(-0.75, OY, OZ + 0.052); g.add(osm);
  for (const bx of [-1.8, 0.3]) rbox(0.03, 0.4, 0.03, bx, OY - 0.1, OZ - 0.15, darkMetal, 0.01, 2);   // brackets to wall
  const bulbA = new THREE.MeshBasicMaterial({ color: 0xfff3b0, toneMapped: false }), bulbB = new THREE.MeshBasicMaterial({ color: 0x4a3a10, toneMapped: false });
  const bulbGeo = new THREE.SphereGeometry(0.035, 10, 8); let bi = 0;
  const bulbAt = (bx, by) => { const b = new THREE.Mesh(bulbGeo, bi++ % 2 ? bulbA : bulbB); b.position.set(bx, by, OZ + 0.07); b.userData.par = (bi - 1) % 2; g.add(b); return b; };
  const bulbs = [];
  for (let i = 0; i <= 24; i++) { const bx = -1.95 + i * 0.1; bulbs.push(bulbAt(bx, OY + 0.33), bulbAt(bx, OY - 0.33)); }
  for (let j = 1; j < 6; j++) { bulbs.push(bulbAt(-1.97, OY - 0.33 + j * 0.11), bulbAt(0.47, OY - 0.33 + j * 0.11)); }
  bulbs.forEach((b, i) => { b.userData.par = i % 2; b.material = i % 2 ? bulbA : bulbB; });
  const decal = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 1.8).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false, map: canvasTex(1024, 512, (c, w, h) => {
    c.save(); c.beginPath(); c.roundRect(10, 10, w - 20, h - 20, 40); c.clip(); checkerD(c, 0, 0, w, h, h / 4); c.restore();
    c.fillStyle = '#000'; c.beginPath(); c.roundRect(w * 0.1, h * 0.2, w * 0.8, h * 0.6, 24); c.fill();
    brandTxt(c, 'ORDER HERE', w / 2, h * 0.43, h * 0.2, '#fff', { maxW: w * 0.72 });
    c.fillStyle = BRED; for (let i = 0; i < 5; i++) { const cx = w * (0.22 + i * 0.14); c.beginPath(); c.moveTo(cx - 36, h * 0.72); c.lineTo(cx, h * 0.58); c.lineTo(cx + 36, h * 0.72); c.lineTo(cx + 36, h * 0.78); c.lineTo(cx, h * 0.64); c.lineTo(cx - 36, h * 0.78); c.fill(); }
  }) }));
  decal.position.set(-0.75, 0.012, -3.5); decal.renderOrder = 3; g.add(decal);
  const wallSpot = new THREE.SpotLight(0xfff2dc, 30, 7, 0.75, 0.6, 2); wallSpot.position.set(-0.75, 3.3, -1.9); wallSpot.target.position.set(-0.75, 1.5, -RD / 2); g.add(wallSpot, wallSpot.target);
  g.userData.extra = (ms) => {
    const ph = Math.floor(ms / 250) % 2; for (const b of bulbs) b.material = (b.userData.par === ph) ? bulbA : bulbB;
  };
  neonSign('SLICE, SLICE, BABY.', '#ff2a2a', 3.4, 0.5, 0, 1.2, RD / 2 - 0.05, Math.PI);

  // ---- logo signage (official brand files) ----
  const roofT = tex('brand/roof.png'), wordT = tex('brand/wordmark.png');
  rbox(3.8, 1.3, 0.08, -4.6, 2.35, -RD / 2 + 0.06, phys(0x0e0f12, { roughness: 0.4, clearcoat: 0.5 }), 0.05);
  plane(1.5, 0.61, roofT, -4.6, 2.76, -RD / 2 + 0.11, 0, { toneMapped: true });
  plane(2.9, 0.905, wordT, -4.6, 2.1, -RD / 2 + 0.11, 0, { toneMapped: true });
  plane(1.1, 0.45, roofT, 0, 3.0, RD / 2 - 0.03, Math.PI, { toneMapped: true });
  plane(1.6, 0.5, wordT, 0, 2.55, RD / 2 - 0.03, Math.PI, { toneMapped: true });

  // ---- order counter ----
  rbox(5.4, 1.0, 0.8, 3.9, 0.5, -4.0, redLacquer, 0.05);
  rbox(5.7, 0.07, 1.05, 3.9, 1.035, -4.0, stone, 0.03);
  rbox(5.2, 0.1, 0.78, 3.9, 0.05, -4.0, blackMat, 0.02);
  rbox(5.2, 0.03, 0.04, 3.9, 0.9, -3.58, glowRed, 0.01, 2);
  // one long LED board over the pass; plays pizza video (brand/pizza.mp4 if present, else a generated animation)
  const LW = 2048, LH = 232, ledCanvas = document.createElement('canvas'); ledCanvas.width = LW; ledCanvas.height = LH;
  const ledCtx = ledCanvas.getContext('2d'), ledTex = new THREE.CanvasTexture(ledCanvas); ledTex.colorSpace = THREE.SRGBColorSpace; ledTex.anisotropy = 8;
  drawLED(ledCtx, LW, LH, 0); ledTex.needsUpdate = true;
  const ledMat = new THREE.MeshBasicMaterial({ map: ledTex, toneMapped: false });
  rbox(5.9, 0.78, 0.09, 3.9, 2.95, -RD / 2 + 0.05, blackMat, 0.03);
  const led = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 5.6 * LH / LW), ledMat); led.position.set(3.9, 2.95, -RD / 2 + 0.102); g.add(led);
  const gridT = canvasTex(8, 8, (c) => { c.clearRect(0, 0, 8, 8); c.fillStyle = 'rgba(0,0,0,0.55)'; c.fillRect(7, 0, 1, 8); c.fillRect(0, 7, 8, 1); }, { repeat: [5.6 / 0.012, 0.636 / 0.012], srgb: false });
  const gridM = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 5.6 * LH / LW), new THREE.MeshBasicMaterial({ map: gridT, transparent: true, opacity: 0.35, depthWrite: false, toneMapped: false }));
  gridM.position.set(3.9, 2.95, -RD / 2 + 0.104); g.add(gridM);
  let video = null;
  fetch('brand/pizza.mp4', { method: 'HEAD' }).then((r) => {
    if (!r.ok) return;
    video = document.createElement('video'); video.src = 'brand/pizza.mp4'; video.loop = true; video.muted = true; video.playsInline = true; video.crossOrigin = 'anonymous';
    const vt = new THREE.VideoTexture(video); vt.colorSpace = THREE.SRGBColorSpace; ledMat.map = vt; ledMat.needsUpdate = true;
    video.play().catch(() => {});
  }).catch(() => {});
  let lastLed = 0;
  g.userData.update = (ms) => {
    g.userData.extra?.(ms);
    if (video || ms - lastLed < 50) return; lastLed = ms;
    drawLED(ledCtx, LW, LH, ms / 1000); ledTex.needsUpdate = true;
  };

  // glass pass-through into the see-through kitchen
  const passGlass = glass.clone(); passGlass.envMapIntensity = 0.5; passGlass.opacity = 0.06;
  const pg = new THREE.Mesh(new THREE.PlaneGeometry(5.8, 1.4), passGlass); pg.position.set(3.9, 1.8, -RD / 2 + 0.03); g.add(pg);
  rbox(5.9, 0.06, 0.07, 3.9, 1.1, -RD / 2 + 0.03, darkMetal, 0.015); rbox(5.9, 0.06, 0.07, 3.9, 2.5, -RD / 2 + 0.03, darkMetal, 0.015);
  for (const gx of [1.0, 2.45, 3.9, 5.35, 6.8]) rbox(0.05, 1.4, 0.06, gx, 1.8, -RD / 2 + 0.03, darkMetal, 0.012);
  rbox(5.8, 0.03, 0.16, 3.9, 2.46, -RD / 2 - 0.08, glowOrange, 0.01, 2);       // heat-lamp strip

  // kitchen behind the glass
  const steel = phys(0x8a9096, { roughness: 0.4, metalness: 0.8 });
  const tile = phys(0x2a2c30, { roughness: 0.45, clearcoat: 0.4 });
  const kf = new THREE.Mesh(new THREE.PlaneGeometry(6.2, 3.7).rotateX(-Math.PI / 2), tile); kf.position.set(3.9, 0.003, -6.85); kf.receiveShadow = true; g.add(kf);
  const kc = new THREE.Mesh(new THREE.PlaneGeometry(6.2, 3.7).rotateX(Math.PI / 2), phys(0xd9dde0, { roughness: 0.8 })); kc.position.set(3.9, 3.0, -6.85); g.add(kc);
  box(6.2, 3.0, 0.1, 3.9, 1.5, -8.7, steel, false);
  box(0.1, 3.0, 3.7, 0.8, 1.5, -6.85, phys(0xc9ced2, { roughness: 0.5, metalness: 0.5 }), false);
  box(0.1, 3.0, 3.7, 7.0, 1.5, -6.85, phys(0xc9ced2, { roughness: 0.5, metalness: 0.5 }), false);
  for (let tx = 1.4; tx < 6.5; tx += 1.0) rbox(0.9, 0.55, 0.02, tx, 1.9, -8.63, phys(0xe9ecee, { roughness: 0.2, metalness: 0.4 }), 0.01, 2);   // wall tiles
  rbox(1.9, 1.5, 1.0, 5.6, 0.75, -8.0, phys(0x2c2f34, { roughness: 0.4, metalness: 0.7 }), 0.06);
  rbox(1.3, 0.38, 0.04, 5.6, 0.85, -7.49, new THREE.MeshBasicMaterial({ color: 0xff7a1a, toneMapped: false }), 0.015, 2);     // oven mouth glow
  rbox(1.9, 0.18, 1.02, 5.6, 1.55, -8.0, redLacquer, 0.05);
  rbox(3.4, 0.86, 0.85, 2.9, 0.43, -6.3, steel, 0.04); rbox(3.5, 0.06, 0.95, 2.9, 0.89, -6.3, steel, 0.025);
  rbox(2.4, 0.86, 0.7, 2.4, 0.43, -8.2, steel, 0.04);
  for (const px of [1.7, 2.5, 3.3, 4.1]) { const d = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.012, 24), new THREE.MeshStandardMaterial({ map: pizzaTex(), roughness: 0.7 })); d.position.set(px, 0.925, -6.3); d.castShadow = true; g.add(d); }
  for (const [cx, cz, cr] of [[2.0, -7.1, 0.4], [4.6, -6.7, -0.5]]) {                        // two stylised chefs
    const chef = new THREE.Group(); chef.position.set(cx, 0, cz); chef.rotation.y = cr + Math.PI;
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.75, 6, 14), phys(0xe91c24, { roughness: 0.7 })); body.position.y = 1.0; chef.add(body);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.14, 16, 12), phys(0xe0ac8a, { roughness: 0.6 })); head.position.y = 1.6; chef.add(head);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.13, 0.12, 16), phys(0xffffff, { roughness: 0.8 })); cap.position.y = 1.78; chef.add(cap);
    chef.traverse((o) => { if (o.isMesh) o.castShadow = true; }); g.add(chef);
  }
  for (const lx of [2.2, 3.9, 5.6]) rbox(1.0, 0.04, 0.5, lx, 2.95, -6.85, glow, 0.015, 2);
  const kl = new THREE.PointLight(0xfff0dc, 7, 9, 2); kl.position.set(3.9, 2.7, -6.6); g.add(kl);
  for (const x of [5.45, 5.85]) { const p = pizzaDisc(0.2, 0.025);   // pizzas on the pass
    p.position.set(x, 1.0825, -4.05); g.add(p); }

  // ---- real brand collateral: counter POS + table tops ----
  const CT = 1.07;                                   // counter top height
  const T = { byod: tex('props/tt_byod.jpg'), feed: tex('props/tt_feed.jpg'), ctFeed: tex('props/ct_feed.jpg'), ctRew: tex('props/ct_rewards.jpg'), pos: tex('props/pos_order.jpg') };
  const paper = (map) => new THREE.MeshStandardMaterial({ map, roughness: 0.55, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.22 });
  const steelM = phys(0xb9bfc4, { roughness: 0.28, metalness: 0.9 }), whiteM = phys(0xf3f3f3, { roughness: 0.4 });
  const rb = (parent, w, h, d, x, y, z, mat, r = 0.01) => { const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2 - 1e-3, h / 2 - 1e-3, d / 2 - 1e-3)), mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; parent.add(m); return m; };
  const cyl = (parent, rt, rbm, h, x, y, z, mat, seg = 16) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rbm, h, seg), mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; parent.add(m); return m; };
  const tentCard = (parent, x, y, z, ry, tf, tb, s = 1) => {
    const w = 0.2 * s, h = 0.28 * s, a = 0.2, grp = new THREE.Group(); grp.position.set(x, y, z); grp.rotation.y = ry;
    const f = new THREE.Mesh(new THREE.PlaneGeometry(w, h), paper(tf)); f.position.set(0, h / 2 * Math.cos(a), h / 2 * Math.sin(a)); f.rotation.x = -a;
    const b = new THREE.Mesh(new THREE.PlaneGeometry(w, h), paper(tb)); b.position.set(0, h / 2 * Math.cos(a), -h / 2 * Math.sin(a)); b.rotation.set(a, Math.PI, 0);
    grp.add(f, b); parent.add(grp);
  };
  const pizzaMap = pizzaTex();
  const placemat = canvasTex(768, 512, (c, w, h) => {
    checkerD(c, 0, 0, w, h, 64); c.fillStyle = '#fff'; c.beginPath(); c.roundRect(56, 56, w - 112, h - 112, 24); c.fill();
    hutSolid(c, w / 2, h * 0.46, w * 0.22, BRED); brandTxt(c, 'FEED GOOD TIMES.', w / 2, h * 0.66, h * 0.1, BRED, { maxW: w * 0.6 });
  });
  const matMat = new THREE.MeshStandardMaterial({ map: placemat, roughness: 0.8 });
  const slicePlate = (parent, x, z, rot) => {
    cyl(parent, 0.11, 0.1, 0.012, x, 0.006, z, whiteM, 24);
    const sl = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.014, 18, 1, false, 0, 0.62), new THREE.MeshStandardMaterial({ map: pizzaMap, roughness: 0.6 }));
    sl.position.set(x, 0.019, z); sl.rotation.y = rot; sl.castShadow = true; parent.add(sl);
  };
  const cup = (parent, x, z) => {
    cyl(parent, 0.04, 0.03, 0.11, x, 0.055, z, phys(0xe91c24, { roughness: 0.4 })); cyl(parent, 0.042, 0.042, 0.012, x, 0.116, z, whiteM);
    const st = cyl(parent, 0.004, 0.004, 0.11, x + 0.008, 0.16, z, phys(0xffffff, { roughness: 0.5 }), 6); st.rotation.z = 0.12;
  };
  const dressTable = (tx, ty, tz, v, ry) => {
    const G = new THREE.Group(); G.position.set(tx, ty, tz); G.rotation.y = ry; g.add(G);
    const pm1 = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.27).rotateX(-Math.PI / 2), matMat); pm1.position.set(-0.28, 0.002, 0.28); pm1.rotation.y = Math.PI / 4 + 0.1; pm1.receiveShadow = true; G.add(pm1);
    const pm2 = pm1.clone(); pm2.position.set(0.28, 0.002, -0.28); pm2.rotation.y = Math.PI / 4 + Math.PI; G.add(pm2);
    tentCard(G, 0, 0, 0, 0, v % 2 ? T.feed : T.byod, v % 2 ? T.byod : T.feed);
    rb(G, 0.13, 0.15, 0.07, 0.3, 0.075, -0.1, steelM, 0.015); rb(G, 0.115, 0.02, 0.06, 0.3, 0.152, -0.1, darkMetal, 0.008);   // napkin dispenser
    rb(G, 0.15, 0.012, 0.07, -0.3, 0.006, 0.08, steelM, 0.005);                                                             // shaker caddy
    [[0xf4f4f4, -0.35], [0x1b1b1b, -0.3], [0xe91c24, -0.25]].forEach(([c, dx]) => { cyl(G, 0.017, 0.017, 0.07, dx, 0.047, 0.08, phys(c, { roughness: 0.3, clearcoat: 0.4 }), 12); cyl(G, 0.018, 0.018, 0.012, dx, 0.088, 0.08, steelM, 12); });
    if (v % 3 === 0) { slicePlate(G, 0.12, 0.38, 0.4); slicePlate(G, -0.12, -0.38, 3.5); cup(G, 0.28, 0.32); cup(G, -0.28, -0.32); }
    else if (v % 3 === 1) {
      cyl(G, 0.06, 0.06, 0.006, 0.12, 0.003, 0.36, steelM, 20); cyl(G, 0.012, 0.012, 0.09, 0.12, 0.048, 0.36, steelM, 8); cyl(G, 0.2, 0.2, 0.008, 0.12, 0.094, 0.36, steelM, 28);
      const pz = pizzaDisc(0.2, 0.026); pz.position.set(0.12, 0.111, 0.36); G.add(pz);
      cup(G, -0.3, -0.34); cup(G, -0.2, -0.4);
    } else { slicePlate(G, 0.14, 0.36, 1.2); slicePlate(G, -0.14, 0.36, 4.2); cup(G, 0.3, -0.32); cup(G, -0.3, -0.32); cup(G, 0.0, -0.38); }
  };
  const posScreen = canvasTex(1184, 800, (c, w, h) => {
    c.fillStyle = '#f2f2f2'; c.fillRect(0, 0, w, h);
    c.fillStyle = BRED; c.fillRect(0, 0, w, 90); hutSolid(c, 100, 66, 118, '#fff'); brandTxt(c, 'NEW ORDER #1042', 190, 46, 44, '#fff', { align: 'left' });
    c.fillStyle = '#fff'; c.beginPath(); c.roundRect(w - 330, 22, 150, 46, 23); c.fill(); brandTxt(c, 'DINE IN', w - 255, 46, 26, BRED);
    const names = ['PEPPERONI', 'MARGHERITA', 'SUPREME', 'BBQ CHICKEN', 'GARLIC BREAD', 'WINGS', 'FRIES', 'COLA', 'LEMONADE'], icons = [PX.slice, PX.slice, PX.slice, PX.slice, PX.heart, PX.star, PX.star, PX.smile, PX.smile];
    names.forEach((n, i) => { const tx = 24 + (i % 3) * 245, ty = 116 + Math.floor(i / 3) * 224; c.fillStyle = '#fff'; c.beginPath(); c.roundRect(tx, ty, 230, 210, 18); c.fill(); c.strokeStyle = '#ddd'; c.lineWidth = 3; c.stroke(); pixelArt(c, icons[i], tx + 115, ty + 82, 11); brandTxt(c, n, tx + 115, ty + 172, 28, '#000', { maxW: 205 }); });
    c.fillStyle = '#000'; c.fillRect(790, 90, w - 790, h - 90);
    ['1  LARGE PEPPERONI', '2  GARLIC BREAD', '2  COLA', '1  FRIES'].forEach((t, i) => brandTxt(c, t, 815, 140 + i * 56, 28, '#fff', { align: 'left', maxW: 350 }));
    c.fillStyle = '#444'; c.fillRect(815, 380, w - 840, 3); brandTxt(c, 'TOTAL', 815, 430, 38, '#fff', { align: 'left' });
    c.fillStyle = BRED; c.beginPath(); c.roundRect(815, 640, w - 840, 120, 18); c.fill(); brandTxt(c, 'CHARGE', 790 + (w - 790) / 2, 700, 52, '#fff');
  });
  const pinScreen = canvasTex(256, 160, (c, w, h) => { c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); c.fillStyle = BRED; c.fillRect(0, 0, w, 36); brandTxt(c, 'TAP OR INSERT', w / 2, 90, 30, '#000', { maxW: 220 }); });
  const posMachine = (x, z) => {
    const P = new THREE.Group(); P.position.set(x, CT, z); P.scale.setScalar(1.15); g.add(P);
    rb(P, 0.3, 0.03, 0.24, 0, 0.015, 0, blackMat, 0.012); rb(P, 0.06, 0.15, 0.05, 0, 0.1, -0.02, blackMat, 0.015);
    const S = new THREE.Group(); S.position.set(0, 0.25, -0.03); S.rotation.x = -0.32; P.add(S);
    rb(S, 0.37, 0.26, 0.03, 0, 0, 0, blackMat, 0.015);
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.23), new THREE.MeshBasicMaterial({ map: posScreen, toneMapped: false })); scr.position.set(0, 0, 0.0155); S.add(scr);
    rb(P, 0.14, 0.12, 0.17, 0.33, 0.06, -0.02, blackMat, 0.015); rb(P, 0.13, 0.012, 0.015, 0.33, 0.119, 0.07, glowRed, 0.004, 2);
    rb(P, 0.1, 0.008, 0.07, 0.33, 0.12, 0.1, whiteM, 0.003);                                                // receipt slip
    const pin = new THREE.Group(); pin.position.set(0, 0, 0.36); pin.rotation.x = -0.35; P.add(pin);
    rb(pin, 0.1, 0.03, 0.15, 0, 0.02, 0, blackMat, 0.012);
    const ps = new THREE.Mesh(new THREE.PlaneGeometry(0.075, 0.047).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: pinScreen, toneMapped: false })); ps.position.set(0, 0.0355, -0.035); pin.add(ps);
  };
  posMachine(2.5, -4.2); posMachine(3.7, -4.2);
  tentCard(g, 4.75, CT, -3.85, 0, T.ctRew, T.ctFeed, 1.1);                                               // counter tent card
  const acrylic = new THREE.Group(); acrylic.position.set(1.5, CT, -3.78); g.add(acrylic);                  // POS signage in an acrylic holder
  { const art = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.279), paper(T.pos)); art.position.set(0, 0.15, 0); art.rotation.x = -0.14; acrylic.add(art);
    const slab = new THREE.Mesh(new RoundedBoxGeometry(0.215, 0.295, 0.008, 2, 0.003), new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.04, transparent: true, opacity: 0.16, envMapIntensity: 2 })); slab.position.set(0, 0.15, 0.007); slab.rotation.x = -0.14; acrylic.add(slab);
    rb(acrylic, 0.215, 0.01, 0.07, 0, 0.005, 0.02, new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.05, transparent: true, opacity: 0.3 }), 0.003); }
  for (let k = 0; k < 3; k++) rb(g, 0.36, 0.045, 0.36, 6.3, CT + 0.0225 + k * 0.047, -4.2, phys(0xc50303, { roughness: 0.6 }), 0.008).rotation.y = 0.12 * (k - 1);   // pizza boxes
  { const bell = new THREE.Mesh(new THREE.SphereGeometry(0.05, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), steelM); bell.position.set(5.0, CT + 0.012, -3.8); bell.castShadow = true; g.add(bell); cyl(g, 0.06, 0.06, 0.012, 5.0, CT + 0.006, -3.8, darkMetal, 20); }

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
    dressTable(5.75, 0.7825, z - 0.1, Math.round((z + 2.2) / 2.3), Math.PI / 2);
    cyl(g, 0.065, 0.065, 0.006, 5.75, 0.7855, z + 0.5, steelM, 20); cyl(g, 0.012, 0.012, 0.09, 5.75, 0.8305, z + 0.5, steelM, 8); cyl(g, 0.25, 0.25, 0.008, 5.75, 0.8785, z + 0.5, steelM, 32);
    const p = pizzaDisc(0.235, 0.03); p.position.set(5.75, 0.897, z + 0.5); g.add(p);
  };
  for (const z of [-2.2, 0.1, 2.4]) booth(z);

  // ---- free tables + chairs (instanced) ----
  const tables = [[-5, -1], [-2.7, -1], [-5, -3.1], [-5, 1.5], [-2.7, 1.5]];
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
  tables.forEach(([tx, tz], i) => dressTable(tx, 0.7725, tz, i, Math.PI / 4));

  // ---- pendant lamps ----
  const shade = phys(0xc50303, { roughness: 0.3, metalness: 0.5, side: THREE.DoubleSide, clearcoat: 0.6 });
  const bulb = new THREE.MeshBasicMaterial({ color: 0xffe2b0, toneMapped: false });
  const lampAt = [...tables, [5.75, -2.2], [5.75, 0.1], [5.75, 2.4]];
  const shadeGeo = new THREE.SphereGeometry(0.3, 28, 10, 0, Math.PI * 2, 0, Math.PI * 0.5);
  for (const [tx, tz] of lampAt) {
    const ly = tx > 5 ? 2.88 : 2.2;                       // booth lamps hang above the photo frames
    const s = new THREE.Mesh(shadeGeo, shade); s.position.set(tx, ly, tz); s.scale.setScalar(tx > 5 ? 0.8 : 1); s.castShadow = true; g.add(s);
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.075, 14, 10), bulb); b.position.set(tx, ly, tz); g.add(b);
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, RH - ly - 0.3, 5), darkMetal); cord.position.set(tx, (RH + ly + 0.3) / 2, tz); g.add(cord);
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
    x.fillStyle = '#17181b'; x.fillRect(0, 0, w, h); x.fillStyle = BRED; x.fillRect(0, 0, w, 16);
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
