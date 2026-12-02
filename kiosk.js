import * as THREE from 'three';

const W = 640, H = 900;
const RED = '#e4002b';

// PLACEHOLDER menu - replace with the real kiosk menu / prices later.
const ITEMS = [
  { id: 'pep', name: "Pepperoni Lover's", price: 12.99 },
  { id: 'mar', name: 'Margherita', price: 10.99 },
  { id: 'veg', name: 'Veggie Supreme', price: 11.99 },
  { id: 'gar', name: 'Garlic Bread', price: 4.99 },
  { id: 'wng', name: 'Chicken Wings', price: 8.99 },
  { id: 'cola', name: 'Cola', price: 2.49 },
];

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export class Kiosk {
  constructor() {
    this.group = new THREE.Group();
    this.canvas = document.createElement('canvas');
    this.canvas.width = W; this.canvas.height = H;
    this.ctx = this.canvas.getContext('2d');
    this.tex = new THREE.CanvasTexture(this.canvas);
    this.tex.colorSpace = THREE.SRGBColorSpace;
    this.tex.anisotropy = 4;

    const dark = new THREE.MeshStandardMaterial({ color: 0x2a2a2e, roughness: 0.6 });
    const red = new THREE.MeshStandardMaterial({ color: 0xe4002b, roughness: 0.5 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.64, 1.7, 0.28), dark);
    body.position.y = 0.85;
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.08, 0.32), red);
    cap.position.y = 1.74;
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.04, 0.5), dark);
    base.position.y = 0.02;
    this.screen = new THREE.Mesh(new THREE.PlaneGeometry(0.52, 0.52 * H / W),
      new THREE.MeshBasicMaterial({ map: this.tex }));
    this.screen.position.set(0, 1.22, 0.2);
    this.screen.rotation.x = -0.12;       // tilted slightly back like a real kiosk
    // frame sticking out so the screen is not buried in the body
    const bezel = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.78, 0.1), dark);
    bezel.position.set(0, 1.22, 0.14);
    bezel.rotation.x = -0.12;
    this.group.add(bezel);
    this.screen.userData.kiosk = this;
    this.group.add(body, cap, base, this.screen);

    this.cart = new Map();
    this.hover = null;
    this.mode = 'menu';
    this.thanksUntil = 0;
    this.orderNo = 100;
    this.buttons = this.layout();
    this.draw();
  }

  layout() {
    const b = [];
    ITEMS.forEach((it, i) => {
      b.push({ id: it.id, kind: 'item', item: it, x: 20 + (i % 2) * 310, y: 130 + Math.floor(i / 2) * 140, w: 290, h: 120 });
    });
    b.push({ id: 'clear', kind: 'clear', x: 20, y: 790, w: 190, h: 90 });
    b.push({ id: 'order', kind: 'order', x: 230, y: 790, w: 390, h: 90 });
    return b;
  }

  uvToPixel(uv) { return [uv.x * W, (1 - uv.y) * H]; }

  buttonAt(px, py) {
    if (this.mode !== 'menu') return null;
    const b = this.buttons.find((b) => px >= b.x && px <= b.x + b.w && py >= b.y && py <= b.y + b.h);
    return b ? b.id : null;
  }

  setHover(id) {
    if (id !== this.hover) { this.hover = id; this.draw(); }
  }

  total() {
    let t = 0;
    for (const [id, q] of this.cart) t += ITEMS.find((i) => i.id === id).price * q;
    return t;
  }

  press(px, py) {
    const id = this.buttonAt(px, py);
    if (!id) return;
    const b = this.buttons.find((b) => b.id === id);
    if (b.kind === 'item') this.cart.set(id, (this.cart.get(id) || 0) + 1);
    else if (b.kind === 'clear') this.cart.clear();
    else if (b.kind === 'order' && this.cart.size) {
      this.orderNo++;
      this.mode = 'thanks';
      this.thanksUntil = performance.now() + 4000;
    }
    this.draw();
  }

  update(now) {
    if (this.mode === 'thanks' && now > this.thanksUntil) {
      this.mode = 'menu'; this.cart.clear(); this.draw();
    }
  }

  draw() {
    const c = this.ctx;
    c.fillStyle = '#fff7ec'; c.fillRect(0, 0, W, H);
    c.fillStyle = RED; c.fillRect(0, 0, W, 110);
    c.fillStyle = '#fff'; c.font = 'bold 52px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText('ORDER HERE', W / 2, 48);
    c.font = '22px sans-serif'; c.fillText('Prototype menu - touch to add', W / 2, 88);

    if (this.mode === 'thanks') {
      c.fillStyle = RED; c.font = 'bold 64px sans-serif';
      c.fillText('Thank you!', W / 2, 360);
      c.fillStyle = '#333'; c.font = '40px sans-serif';
      c.fillText('Order #' + this.orderNo, W / 2, 450);
      c.font = '30px sans-serif'; c.fillText('Preparing your food...', W / 2, 520);
      this.tex.needsUpdate = true;
      return;
    }

    for (const b of this.buttons) {
      const hot = this.hover === b.id;
      if (b.kind === 'item') {
        rr(c, b.x, b.y, b.w, b.h, 16);
        c.fillStyle = hot ? '#ffd9d4' : '#ffffff'; c.fill();
        c.lineWidth = hot ? 6 : 3; c.strokeStyle = RED; c.stroke();
        c.fillStyle = '#222'; c.font = 'bold 28px sans-serif'; c.textAlign = 'center';
        c.fillText(b.item.name, b.x + b.w / 2, b.y + 45);
        c.fillStyle = RED; c.font = '28px sans-serif';
        c.fillText('$' + b.item.price.toFixed(2), b.x + b.w / 2, b.y + 85);
        const q = this.cart.get(b.id);
        if (q) {
          c.beginPath(); c.arc(b.x + b.w - 22, b.y + 22, 18, 0, Math.PI * 2);
          c.fillStyle = RED; c.fill();
          c.fillStyle = '#fff'; c.font = 'bold 22px sans-serif'; c.fillText(String(q), b.x + b.w - 22, b.y + 23);
        }
      } else {
        const isOrder = b.kind === 'order';
        rr(c, b.x, b.y, b.w, b.h, 16);
        c.fillStyle = isOrder ? (hot ? '#b30022' : RED) : (hot ? '#555' : '#333'); c.fill();
        c.fillStyle = '#fff'; c.font = 'bold 36px sans-serif'; c.textAlign = 'center';
        c.fillText(isOrder ? 'PLACE ORDER' : 'CLEAR', b.x + b.w / 2, b.y + b.h / 2 + 2);
      }
    }

    // cart summary
    c.textAlign = 'left'; c.fillStyle = '#222'; c.font = 'bold 28px sans-serif';
    c.fillText('Your order', 24, 590);
    c.font = '24px sans-serif';
    let y = 630;
    if (!this.cart.size) { c.fillStyle = '#888'; c.fillText('Nothing yet', 24, y); }
    for (const [id, q] of this.cart) {
      const it = ITEMS.find((i) => i.id === id);
      c.fillStyle = '#333'; c.textAlign = 'left'; c.fillText(q + ' x ' + it.name, 24, y);
      c.textAlign = 'right'; c.fillText('$' + (it.price * q).toFixed(2), W - 24, y);
      y += 32;
      if (y > 750) break;
    }
    c.textAlign = 'right'; c.fillStyle = RED; c.font = 'bold 30px sans-serif';
    c.fillText('Total $' + this.total().toFixed(2), W - 24, 765);
    this.tex.needsUpdate = true;
  }
}
