// iMin Heron 1 (23.8") digital twin, built from the published spec sheet and product photos.
// Dimensions in metres. Floor stand: 410 x 460 x 1700 mm. Wall mount: 351 x 156 x 759 mm.
// mount: 'floor' (default) or 'wall' (module only, bottom edge at wallBottom metres).
import * as THREE from 'three';
import { KioskUI, UI_W, UI_H } from './kiosk-ui.js';

const MOD_W = 0.351, MOD_H = 0.759;        // screen module incl. printer housing
const SCREEN_W = 0.296, SCREEN_H = SCREEN_W * UI_H / UI_W;   // 23.8" active area, portrait
const STATUS = { idle: 0x2ee66b, busy: 0xffb300, done: 0x2d9bff };

const metal = (c, rough = 0.45, metalness = 0.6) => new THREE.MeshStandardMaterial({ color: c, roughness: rough, metalness });

function contactlessTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d');
  x.fillStyle = '#3a3c42'; x.fillRect(0, 0, 128, 128);
  x.strokeStyle = '#d8dae0'; x.lineWidth = 7; x.lineCap = 'round';
  for (let i = 1; i <= 4; i++) { x.beginPath(); x.arc(40, 64, 16 * i, -0.8, 0.8); x.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export class Kiosk {
  constructor(opts = {}) {
    this.group = new THREE.Group();
    const mount = opts.mount || 'floor';
    const cy = mount === 'wall' ? (opts.wallBottom ?? 0.95) + MOD_H / 2 : 1.7 - MOD_H / 2;  // module centre height

    // ---- live screen ----
    this.ui = new KioskUI({
      onChange: () => { if (this.tex) this.tex.needsUpdate = true; },
      onStatus: (s) => this.setStatus(s),
      onPrint: (lines) => this.print(lines),
    });
    this.tex = new THREE.CanvasTexture(this.ui.canvas);
    this.tex.colorSpace = THREE.SRGBColorSpace;
    this.tex.anisotropy = opts.anisotropy || 4;

    const mod = new THREE.Group();
    mod.position.set(0, cy, 0);
    this.group.add(mod);

    const dark = metal(0x232428, 0.4, 0.55), housing = metal(0x2f3136, 0.45, 0.5);
    const upperH = 0.574, houseH = MOD_H - upperH;
    const upper = new THREE.Mesh(new THREE.BoxGeometry(MOD_W, upperH, 0.07), dark);
    upper.position.set(0, MOD_H / 2 - upperH / 2, 0);
    const house = new THREE.Mesh(new THREE.BoxGeometry(MOD_W, houseH, 0.13), housing);
    house.position.set(0, -MOD_H / 2 + houseH / 2, 0.03);
    mod.add(upper, house);

    // glass + screen
    const sy = upper.position.y;
    const glass = new THREE.Mesh(new THREE.BoxGeometry(0.331, 0.552, 0.004), new THREE.MeshStandardMaterial({ color: 0x050506, roughness: 0.15, metalness: 0.3 }));
    glass.position.set(0, sy, 0.036);
    this.screen = new THREE.Mesh(new THREE.PlaneGeometry(SCREEN_W, SCREEN_H), new THREE.MeshBasicMaterial({ map: this.tex, toneMapped: false }));
    this.screen.position.set(0, sy, 0.0385);
    this.screen.userData.kiosk = this;
    const sheen = new THREE.Mesh(new THREE.PlaneGeometry(SCREEN_W, SCREEN_H),
      new THREE.MeshStandardMaterial({ color: 0x000000, transparent: true, opacity: 0.1, roughness: 0.05, metalness: 0.4 }));
    sheen.position.set(0, sy, 0.0392);
    mod.add(glass, this.screen, sheen);

    // front camera dot + status light on top
    const cam = new THREE.Mesh(new THREE.CircleGeometry(0.004, 16), new THREE.MeshBasicMaterial({ color: 0x0d0d10 }));
    cam.position.set(0, MOD_H / 2 - 0.007, 0.0372);
    this.light = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.012, 0.045), new THREE.MeshBasicMaterial({ color: STATUS.idle }));
    this.light.position.set(0, MOD_H / 2 + 0.006, 0);
    mod.add(cam, this.light);

    // housing front: printer slot, scanner window, contactless pad
    const hz = 0.03 + 0.065 + 0.0015, hy = -MOD_H / 2 + houseH / 2;
    const slotY = hy - 0.03;
    const slot = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.009, 0.004), new THREE.MeshBasicMaterial({ color: 0x050505 }));
    slot.position.set(0, slotY, hz);
    const lip = new THREE.Mesh(new THREE.BoxGeometry(0.105, 0.02, 0.006), metal(0x1a1b1e, 0.5, 0.4));
    lip.position.set(0, slotY, hz - 0.002);
    const scan = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.04, 0.003), new THREE.MeshStandardMaterial({ color: 0x0a0a12, roughness: 0.1, metalness: 0.4 }));
    scan.position.set(-0.095, hy + 0.025, hz);
    const pad = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.07, 0.003), new THREE.MeshStandardMaterial({ map: contactlessTexture(), roughness: 0.5 }));
    pad.position.set(0.095, hy + 0.01, hz);
    mod.add(lip, slot, scan, pad);

    // payment terminal on a bracket, right side
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.03, 0.09), metal(0x1a1b1e, 0.5, 0.5));
    arm.position.set(MOD_W / 2 + 0.018, hy + 0.05, 0.05);
    const term = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.15, 0.022), metal(0xc8cacf, 0.35, 0.6));
    term.position.set(MOD_W / 2 + 0.055, hy + 0.14, 0.085);
    term.rotation.x = -0.4;
    const tscr = new THREE.Mesh(new THREE.PlaneGeometry(0.06, 0.045), new THREE.MeshBasicMaterial({ color: 0x1f6f3f }));
    tscr.position.set(0, 0.04, 0.0115);
    term.add(tscr);
    mod.add(arm, term);

    // stand
    if (mount === 'floor') {
      const colBottom = 0.03, colTop = cy - MOD_H / 2;
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.14, colTop - colBottom, 0.08), metal(0xa4a7ad, 0.4, 0.75));
      col.position.set(0, (colTop + colBottom) / 2, -0.005);
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.41, 0.03, 0.46), metal(0x2a2b30, 0.5, 0.5));
      base.position.set(0, 0.015, 0.03);
      this.group.add(col, base);
    }

    // receipt slip (clipped so it appears to come out of the slot)
    this.slotWorldY = cy + slotY;
    this.clip = new THREE.Plane(new THREE.Vector3(0, -1, 0), this.slotWorldY);
    this.slipTex = new THREE.CanvasTexture(document.createElement('canvas'));
    this.slip = new THREE.Mesh(new THREE.PlaneGeometry(0.078, 0.17),
      new THREE.MeshBasicMaterial({ map: this.slipTex, side: THREE.DoubleSide, clippingPlanes: [this.clip] }));
    this.slip.position.set(0, this.slotWorldY, 0.098 + cy * 0);   // z in group space
    this.slip.visible = false;
    this.group.add(this.slip);
    this.slipState = null;
  }

  // ----- interface used by the scene -----
  uvToPixel(uv) { return [uv.x * UI_W, (1 - uv.y) * UI_H]; }
  buttonAt(px, py) { return this.ui.buttonAt(px, py); }
  setHover(id) { this.ui.setHover(id); }
  press(px, py) { this.ui.press(px, py); }

  setStatus(s) {
    if (!this.light) return;      // called once during UI start-up, before the model exists
    this.light.material.color.setHex(STATUS[s] || STATUS.idle);
    if (s === 'done') this.statusResetAt = performance.now() + 2500;
  }

  print(lines) {
    const c = document.createElement('canvas'); c.width = 312; c.height = 680;
    const x = c.getContext('2d');
    x.fillStyle = '#fffdf6'; x.fillRect(0, 0, 312, 680);
    x.fillStyle = '#111'; x.font = 'bold 26px monospace'; x.textBaseline = 'top';
    lines.forEach((l, i) => { x.font = (i === 0 ? 'bold 30px' : '22px') + ' monospace'; x.fillText(l.slice(0, 22), 14, 16 + i * 30); });
    this.slipTex.image = c; this.slipTex.colorSpace = THREE.SRGBColorSpace; this.slipTex.needsUpdate = true;
    this.slipState = { t0: performance.now() };
    this.slip.visible = true;
  }

  update(now) {
    this.ui.update(now);
    if (this.statusResetAt && now > this.statusResetAt) { this.statusResetAt = 0; this.setStatus('idle'); }
    this.clip.constant = this.group.position.y + this.slotWorldY;
    if (this.slipState) {
      const t = (now - this.slipState.t0) / 1000, h = 0.17;
      let p = t < 1.4 ? t / 1.4 : t < 9.4 ? 1 : t < 10.3 ? 1 - (t - 9.4) / 0.9 : 0;
      p = p * p * (3 - 2 * p);
      this.slip.position.y = this.slotWorldY + h / 2 - p * h;
      if (t > 10.3) { this.slip.visible = false; this.slipState = null; }
    }
  }
}
