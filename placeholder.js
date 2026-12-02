import * as THREE from 'three';

// Placeholder restaurant: 14 m x 10 m x 3.2 m. Replaced by your real model later.
export const ROOM_BOUNDS = { minX: -6.6, maxX: 6.6, minZ: -4.5, maxZ: 4.6 };
const RW = 14, RD = 10, RH = 3.2;

function textTexture(lines, w, h, bg, fg, size) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d');
  if (bg) { x.fillStyle = bg; x.fillRect(0, 0, w, h); }
  x.fillStyle = fg; x.textAlign = 'center'; x.textBaseline = 'middle';
  const lh = h / (lines.length + 1);
  lines.forEach((t, i) => {
    x.font = (i === 0 ? 'bold ' : '') + (i === 0 ? size : size * 0.55) + 'px sans-serif';
    x.fillText(t, w / 2, lh * (i + 1));
  });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

function sign(lines, w, h, bg, fg, size) {
  const tw = 1024, th = Math.round(1024 * h / w);
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h),
    new THREE.MeshBasicMaterial({ map: textTexture(lines, tw, th, bg, fg, size) }));
}

function instanced(geo, mat, matrices) {
  const m = new THREE.InstancedMesh(geo, mat, matrices.length);
  matrices.forEach((mx, i) => m.setMatrixAt(i, mx));
  m.instanceMatrix.needsUpdate = true;
  return m;
}

export function buildPlaceholderRestaurant() {
  const g = new THREE.Group();
  const std = (color, rough = 0.8) => new THREE.MeshStandardMaterial({ color, roughness: rough });

  // floor: checker tiles
  const fc = document.createElement('canvas'); fc.width = fc.height = 256;
  const fx = fc.getContext('2d');
  fx.fillStyle = '#e9d9bd'; fx.fillRect(0, 0, 256, 256);
  fx.fillStyle = '#b9654a'; fx.fillRect(0, 0, 128, 128); fx.fillRect(128, 128, 128, 128);
  const ft = new THREE.CanvasTexture(fc); ft.colorSpace = THREE.SRGBColorSpace;
  ft.wrapS = ft.wrapT = THREE.RepeatWrapping; ft.repeat.set(RW / 1.2, RD / 1.2);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(RW, RD).rotateX(-Math.PI / 2),
    new THREE.MeshStandardMaterial({ map: ft, roughness: 0.6 }));
  g.add(floor);

  // ceiling + light panels
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(RW, RD).rotateX(Math.PI / 2), std(0xf2efe9));
  ceil.position.y = RH; g.add(ceil);
  const panelMat = new THREE.MeshBasicMaterial({ color: 0xfffbe8 });
  for (let ix = -2; ix <= 2; ix++) for (let iz = -1; iz <= 1; iz++) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.04, 0.6), panelMat);
    p.position.set(ix * 2.6, RH - 0.03, iz * 3); g.add(p);
  }

  // walls
  const cream = std(0xf6ecd9), redWall = std(0xc8102e);
  const wall = (w, h, d, x, y, z, mat) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z); g.add(m); return m;
  };
  wall(RW + 0.4, RH, 0.2, 0, RH / 2, -RD / 2 - 0.1, redWall);   // back (accent)
  wall(RW + 0.4, RH, 0.2, 0, RH / 2, RD / 2 + 0.1, cream);       // front
  wall(0.2, RH, RD, -RW / 2 - 0.1, RH / 2, 0, cream);            // left
  wall(0.2, RH, RD, RW / 2 + 0.1, RH / 2, 0, cream);             // right
  // dado stripe
  wall(RW, 0.08, 0.04, 0, 1.0, -RD / 2 + 0.02, std(0xffffff));

  // windows on the left wall
  const glass = new THREE.MeshBasicMaterial({ color: 0xbfe3f5 });
  for (const z of [-3, 0, 3]) {
    const win = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.4), glass);
    win.position.set(-RW / 2 + 0.01, 1.7, z); win.rotation.y = Math.PI / 2; g.add(win);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.5, 2.3), std(0x333333));
    frame.position.set(-RW / 2 + 0.005, 1.7, z); g.add(frame);
  }

  // back wall sign and menu boards
  const logo = sign(['PIZZA HUT', 'Placeholder restaurant'], 4, 1, null, '#ffffff', 150);
  logo.position.set(-3.3, 2.2, -RD / 2 + 0.02); g.add(logo);
  const menuLines = [
    ['MENU', 'Pepperoni  Margherita  Veggie'],
    ['SIDES', 'Garlic Bread  Wings'],
    ['DRINKS', 'Cola  Lemonade  Water'],
  ];
  menuLines.forEach((l, i) => {
    const b = sign(l, 1.5, 0.8, '#1c1c1c', '#ffffff', 110);
    b.position.set(1.4 + i * 1.8, 2.15, -RD / 2 + 0.02); g.add(b);
  });

  // welcome / how-to sign hanging near the spawn point
  const how = sign(['Welcome!', 'Trigger = teleport', 'Left stick = walk, right stick = turn', 'Aim at a kiosk + trigger to order'],
    2.0, 0.8, '#222', '#fff', 110);
  how.position.set(0, 2.55, 2.9); how.rotation.x = 0.2; g.add(how);

  // counter
  const counterBody = new THREE.Mesh(new THREE.BoxGeometry(5, 1.0, 0.8), std(0xc8102e, 0.5));
  counterBody.position.set(3.7, 0.5, -4.1); g.add(counterBody);
  const counterTop = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.06, 1.0), std(0xf4ede0, 0.3));
  counterTop.position.set(3.7, 1.03, -4.1); g.add(counterTop);

  // tables + chairs (instanced, so they are cheap on the headset)
  const tables = [[-5, -1], [-2.7, -1], [-5, -3.1], [-2.7, -3.1], [3, -0.8], [5.3, -0.8], [3, 1.6], [5.3, 1.6]];
  const topM = [], pedM = [], baseM = [], seatM = [], backM = [], legM = [];
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s1 = new THREE.Vector3(1, 1, 1);
  const place = (x, y, z) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), q.identity(), s1);
  for (const [tx, tz] of tables) {
    topM.push(place(tx, 0.75, tz)); pedM.push(place(tx, 0.375, tz)); baseM.push(place(tx, 0.015, tz));
    for (let k = 0; k < 4; k++) {
      const a = (k * Math.PI) / 2 + Math.PI / 4;
      const cx = tx + Math.sin(a) * 0.75, cz = tz + Math.cos(a) * 0.75;
      const yaw = Math.atan2(-Math.sin(a), -Math.cos(a));
      const base = new THREE.Matrix4().compose(new THREE.Vector3(cx, 0, cz),
        new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw), s1);
      const part = (lx, ly, lz) => base.clone().multiply(m4.makeTranslation(lx, ly, lz).clone());
      seatM.push(part(0, 0.45, 0)); backM.push(part(0, 0.72, -0.2));
      for (const lx of [-0.18, 0.18]) for (const lz of [-0.18, 0.18]) legM.push(part(lx, 0.22, lz));
    }
  }
  g.add(
    instanced(new THREE.CylinderGeometry(0.5, 0.5, 0.05, 28), std(0xf4e8d0, 0.4), topM),
    instanced(new THREE.CylinderGeometry(0.05, 0.05, 0.75, 12), std(0x333333), pedM),
    instanced(new THREE.CylinderGeometry(0.3, 0.3, 0.03, 20), std(0x333333), baseM),
    instanced(new THREE.BoxGeometry(0.42, 0.05, 0.42), std(0xb71c1c, 0.6), seatM),
    instanced(new THREE.BoxGeometry(0.42, 0.5, 0.05), std(0xb71c1c, 0.6), backM),
    instanced(new THREE.BoxGeometry(0.04, 0.44, 0.04), std(0x2a2a2a), legM),
  );

  // pendant lamps over tables
  const lampMat = new THREE.MeshBasicMaterial({ color: 0xffd27a });
  const stemMat = std(0x222222);
  for (const [tx, tz] of tables) {
    const lamp = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.22, 20, 1, true), lampMat);
    lamp.material.side = THREE.DoubleSide; lamp.position.set(tx, 2.2, tz); g.add(lamp);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, RH - 2.3, 6), stemMat);
    stem.position.set(tx, (RH + 2.3) / 2, tz); g.add(stem);
  }

  return g;
}
