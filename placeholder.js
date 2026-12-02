import * as THREE from 'three';

// Procedural restaurant interior in the modern Pizza Hut look (dark walls, wood slats, red booths,
// backlit counter, real logo signage from brand/). 14 m x 10 m x 3.4 m. Replace with your real model later.
export const ROOM_BOUNDS = { minX: -6.6, maxX: 6.6, minZ: -4.5, maxZ: 4.6 };
const RW = 14, RD = 10, RH = 3.4;
const RED = 0xe4002b, CHAR = 0x24262b, WOOD = 0x9b6a43;

const loader = new THREE.TextureLoader();
function tex(url) { const t = loader.load(url); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }

function canvasTex(w, h, draw, repeat) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
  return t;
}

function boardTex(lines, w, h) {            // simple menu-board text
  return canvasTex(w, h, (x) => {
    x.fillStyle = '#16171a'; x.fillRect(0, 0, w, h);
    x.fillStyle = '#e4002b'; x.fillRect(0, 0, w, 14);
    x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle';
    lines.forEach((t, i) => { x.font = (i === 0 ? 'bold ' : '') + (i === 0 ? 74 : 40) + 'px sans-serif'; x.fillText(t, w / 2, 100 + i * 78); });
  });
}

const woodFloor = () => canvasTex(512, 512, (x, w, h) => {      // wood planks
  const cols = ['#8a6446', '#7d5a3f', '#926c4d', '#775539', '#876145'];
  for (let i = 0; i < 8; i++) {
    x.fillStyle = cols[i % cols.length]; x.fillRect(0, i * 64, w, 64);
    for (let k = 0; k < 40; k++) { x.fillStyle = `rgba(60,35,15,${Math.random() * 0.08})`; x.fillRect(Math.random() * w, i * 64 + Math.random() * 64, 60 + Math.random() * 120, 1.5); }
    x.fillStyle = 'rgba(30,15,5,0.55)'; x.fillRect(0, i * 64, w, 2);
    const off = (i % 2) * 256; x.fillRect(off, i * 64, 2, 64);
  }
}, [RW / 2.4, RD / 2.4]);

const brick = () => canvasTex(512, 256, (x, w, h) => {
  x.fillStyle = '#3a2420'; x.fillRect(0, 0, w, h);
  for (let r = 0; r < 8; r++) for (let c = -1; c < 8; c++) {
    const v = 70 + Math.random() * 40;
    x.fillStyle = `rgb(${v + 40},${v - 20},${v - 28})`;
    x.fillRect(c * 64 + (r % 2) * 32 + 2, r * 32 + 2, 60, 28);
  }
}, [5, 1.6]);

const sliceArt = () => canvasTex(1024, 1024, (x, w, h) => {      // red line-art pizza with a cut slice, like the real stores
  x.fillStyle = '#f3e9d8'; x.fillRect(0, 0, w, h);
  x.strokeStyle = '#e4002b'; x.lineWidth = 34; x.lineCap = 'round'; x.lineJoin = 'round';
  const cx = 512, cy = 512, R = 400;
  x.beginPath(); x.arc(cx, cy, R, 0.35, Math.PI * 2 - 0.55); x.stroke();
  for (let a = 0.35; a < Math.PI * 2 - 0.5; a += Math.PI / 4) { x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R); x.stroke(); }
  x.fillStyle = '#e4002b';
  [[-120, -200], [120, -120], [-240, 40], [220, 120], [-60, 220], [60, -300]].forEach(([dx, dy]) => { x.beginPath(); x.arc(cx + dx, cy + dy, 34, 0, 7); x.fill(); });
  x.save(); x.translate(cx + 250, cy + 380); x.rotate(-0.6);   // the lifted slice
  x.beginPath(); x.moveTo(0, 0); x.lineTo(300, -80); x.quadraticCurveTo(320, 30, 80, 80); x.closePath(); x.stroke(); x.restore();
});

function instanced(geo, mat, matrices) {
  const m = new THREE.InstancedMesh(geo, mat, matrices.length);
  matrices.forEach((mx, i) => m.setMatrixAt(i, mx));
  m.instanceMatrix.needsUpdate = true;
  return m;
}

export function buildPlaceholderRestaurant() {
  const g = new THREE.Group();
  const std = (color, rough = 0.8, metal = 0) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal });
  const box = (w, h, d, x, y, z, mat) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); g.add(m); return m; };
  const plane = (w, h, map, x, y, z, ry = 0, basic = true) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), basic ? new THREE.MeshBasicMaterial({ map, transparent: true }) : new THREE.MeshStandardMaterial({ map }));
    m.position.set(x, y, z); m.rotation.y = ry; g.add(m); return m;
  };

  // floor + ceiling
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(RW, RD).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: woodFloor(), roughness: 0.45, metalness: 0.05 }));
  g.add(floor);
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(RW, RD).rotateX(Math.PI / 2), std(0x15161a, 0.9));
  ceil.position.y = RH; g.add(ceil);
  const strip = new THREE.MeshBasicMaterial({ color: 0xfff1d6 }), stripRed = new THREE.MeshBasicMaterial({ color: RED });
  for (let iz = -3; iz <= 3; iz += 2) box(RW - 1.2, 0.04, 0.08, 0, RH - 0.03, iz * 1.2 + 0.2, strip);        // linear LED lines
  for (const z of [-4.85, 4.85]) box(RW, 0.05, 0.05, 0, RH - 0.5, z, stripRed);                               // red cove lines

  // walls
  const charcoal = std(CHAR, 0.85), cream = std(0xf0e6d4, 0.9);
  box(RW + 0.4, RH, 0.2, 0, RH / 2, -RD / 2 - 0.1, charcoal);                                                  // back
  box(RW + 0.4, RH, 0.2, 0, RH / 2, RD / 2 + 0.1, charcoal);                                                   // front
  box(0.2, RH, RD, -RW / 2 - 0.1, RH / 2, 0, charcoal);                                                        // left (windows)
  const bm = new THREE.MeshStandardMaterial({ map: brick(), roughness: 0.95 });
  box(0.2, RH, RD, RW / 2 + 0.1, RH / 2, 0, bm);                                                               // right (brick)

  // wood slat feature wall behind the counter
  const slats = [];
  const m4 = new THREE.Matrix4();
  for (let i = 0; i < 70; i++) slats.push(m4.clone().makeTranslation(-1.2 + i * 0.1, 1.5, -RD / 2 + 0.06));
  g.add(instanced(new THREE.BoxGeometry(0.06, 2.6, 0.08), std(WOOD, 0.6), slats));
  box(7.2, 2.7, 0.05, 2.35, 1.5, -RD / 2 + 0.015, std(0x1a1210, 0.9));
  // big red accent wall panel with pizza art on the right wall
  plane(2.6, 2.6, sliceArt(), RW / 2 - 0.02, 1.7, 0.5, -Math.PI / 2, false);

  // storefront windows on the left wall (daylight)
  const glass = new THREE.MeshBasicMaterial({ color: 0xcfe9f7, transparent: true, opacity: 0.85 });
  for (const z of [-3.3, -1.1, 1.1, 3.3]) {
    const win = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 2.1), glass);
    win.position.set(-RW / 2 + 0.01, 1.45, z); win.rotation.y = Math.PI / 2; g.add(win);
    box(0.06, 2.2, 2.0, -RW / 2 + 0.01, 1.45, z, std(0x111111));
  }

  // logo signage (official files from brand/)
  const roofT = tex('brand/roof.png'), wordT = tex('brand/wordmark.png');
  box(5.4, 1.3, 0.08, -3.3, 2.35, -RD / 2 + 0.05, std(0x101114, 0.6));                                        // sign panel, left of counter
  plane(1.7, 0.69, roofT, -3.3, 2.78, -RD / 2 + 0.1);
  plane(3.4, 1.06, wordT, -3.3, 2.1, -RD / 2 + 0.1);
  plane(1.1, 0.45, roofT, 0, 3.0, RD / 2 - 0.02, Math.PI);                                                     // above entrance wall
  plane(1.6, 0.5, wordT, 0, 2.6, RD / 2 - 0.02, Math.PI);

  // order counter with backlit menu boards
  const counterRed = std(RED, 0.45), top = std(0x1b1b1e, 0.25, 0.1);
  box(5.4, 1.0, 0.8, 3.9, 0.5, -4.0, counterRed);
  box(5.6, 0.06, 1.0, 3.9, 1.03, -4.0, top);
  box(5.4, 0.12, 0.82, 3.9, 0.06, -4.0, std(0x111111));
  const boards = [['PIZZAS', 'Pepperoni · Margherita', 'Supreme · BBQ'], ['SIDES', 'Garlic Bread · Wings', 'Fries · Dips'], ['DRINKS', 'Cola · Lemonade', 'Water · Shakes']];
  boards.forEach((b, i) => plane(1.6, 0.95, boardTex(b, 640, 380), 1.9 + i * 1.8, 2.15, -RD / 2 + 0.13));
  for (let i = 0; i < 3; i++) box(1.7, 0.04, 0.12, 1.9 + i * 1.8, 2.66, -RD / 2 + 0.15, strip);

  // red booths along the right wall
  const vinyl = std(0xb3001f, 0.55), blk = std(0x17181b, 0.4);
  const booth = (z) => {
    for (const side of [1, -1]) {
      const bx = 5.75 + side * 1.05;
      box(0.55, 0.46, 1.9, bx, 0.23, z, vinyl);                                  // seat
      box(0.14, 0.95, 1.9, bx + side * 0.34, 0.7, z, vinyl);                     // back
      box(0.02, 0.04, 1.9, bx + side * 0.27, 0.98, z, std(0xffffff, 0.3));        // piping
    }
    box(0.8, 0.05, 1.5, 5.75, 0.76, z, std(0xf2eadb, 0.35));                      // table top
    box(0.08, 0.75, 0.08, 5.75, 0.38, z, blk); box(0.5, 0.03, 0.5, 5.75, 0.015, z, blk);
  };
  for (const z of [-2.2, 0.1, 2.4]) booth(z);

  // free tables + chairs (instanced, cheap for the headset)
  const tables = [[-5, -1], [-2.7, -1], [-5, -3.1], [-2.7, -3.1], [-5, 1.5], [-2.7, 1.5]];
  const topM = [], pedM = [], baseM = [], seatM = [], backM = [], legM = [];
  const q = new THREE.Quaternion(), s1 = new THREE.Vector3(1, 1, 1);
  const place = (x, y, z) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), q.identity(), s1);
  for (const [tx, tz] of tables) {
    topM.push(place(tx, 0.75, tz)); pedM.push(place(tx, 0.375, tz)); baseM.push(place(tx, 0.015, tz));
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
    instanced(new THREE.CylinderGeometry(0.5, 0.5, 0.05, 28), std(0xf2eadb, 0.35), topM),
    instanced(new THREE.CylinderGeometry(0.05, 0.05, 0.75, 12), blk, pedM),
    instanced(new THREE.CylinderGeometry(0.3, 0.3, 0.03, 20), blk, baseM),
    instanced(new THREE.BoxGeometry(0.42, 0.05, 0.42), vinyl, seatM),
    instanced(new THREE.BoxGeometry(0.42, 0.5, 0.05), vinyl, backM),
    instanced(new THREE.BoxGeometry(0.04, 0.44, 0.04), blk, legM),
  );

  // pendant lamps over every table and booth
  const lampMat = new THREE.MeshBasicMaterial({ color: 0xffd9a0, side: THREE.DoubleSide }), stemMat = std(0x0e0e0e);
  const lampAt = [...tables, [5.75, -2.2], [5.75, 0.1], [5.75, 2.4]];
  for (const [tx, tz] of lampAt) {
    const lamp = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.22, 20, 1, true), lampMat);
    lamp.position.set(tx, 2.25, tz); g.add(lamp);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.012, 6, 24).rotateX(Math.PI / 2), stripRed); rim.position.set(tx, 2.14, tz); g.add(rim);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, RH - 2.35, 6), stemMat);
    stem.position.set(tx, (RH + 2.35) / 2, tz); g.add(stem);
  }

  // welcome sign near the spawn point
  const how = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 0.8), new THREE.MeshBasicMaterial({ map: canvasTex(1024, 410, (x, w, h) => {
    x.fillStyle = '#17181b'; x.fillRect(0, 0, w, h); x.fillStyle = '#e4002b'; x.fillRect(0, 0, w, 16);
    x.fillStyle = '#fff'; x.textAlign = 'center'; x.font = 'bold 74px sans-serif'; x.fillText('Welcome!', w / 2, 120);
    x.font = '40px sans-serif'; x.fillText('Trigger = teleport  ·  Left stick = walk', w / 2, 210); x.fillText('Right stick = turn', w / 2, 270); x.fillText('Aim at a kiosk + trigger to order', w / 2, 330);
  }) }));
  how.position.set(0, 2.55, 3.4); how.rotation.x = 0.2; g.add(how);

  return g;
}
