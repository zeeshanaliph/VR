// Kiosk screens = exact frames from the real kiosk walkthrough video, with tap zones on top.
// Each screen is an image (public/screens/fNNN.jpg, 450x800 crop of the video) drawn onto a 1080x1920 canvas.
// Tap zones are in % of the screen (x0,y0,x1,y1). Add ?debug to the URL to see them.
export const UI_W = 1080, UI_H = 1920;

// F(): zones measured on the full video frame (480x832) -> screen %
const F = (x0, y0, x1, y1) => [(x0 * 4.8 - 18) / 4.5, (y0 * 8.32 - 14) / 8, (x1 * 4.8 - 18) / 4.5, (y1 * 8.32 - 14) / 8];
const BAR_L = F(11, 90, 48, 96), BAR_R = F(53, 90, 90, 96);
const ADD_SEL = F(7, 90, 94, 97), BACK = F(5, 3, 17, 9);

const PIZZA_ROW1 = F(32.8, 27, 51, 42.7);
const PIZZA_TILES = [F(32.8, 27, 51, 42.7), F(53.5, 27, 72, 42.7), F(74.8, 27, 93.5, 42.7), F(32.8, 44, 51, 59), F(53.5, 44, 72, 59), F(74.8, 44, 93.5, 59)];
const CAT_Y = [35.1, 42.3, 48.4, 54.9];            // sidebar rows in the updated Figma screens (Hut Rewards sits above Epic Deals)
const cat = (i, to) => ({ r: F(6.5, CAT_Y[i] - 2.8, 26.5, CAT_Y[i] + 2.8), to });
const sidebar = (skip) => [[0, 'f044'], [1, 'f011'], [2, 'f020'], [3, 'f012']].filter(([i]) => i !== skip).map(([i, t]) => cat(i, t));

const menuBar = [{ r: BAR_L, to: 'f092', n: 'START OVER' }, { r: F(30, 90, 70, 96), to: 'f075', n: 'MY ORDER' }];

// bottom-sheet "item added" pop-ups: CHECKOUT / ADD MORE ITEMS buttons
const POP_BTNS = (more) => [{ r: [4, 92.5, 47, 97.5], to: 'f075', n: 'CHECKOUT' }, { r: [51, 92.5, 95, 97.5], to: more, n: 'ADD MORE ITEMS' }];

// screen id -> exported Figma image (public/screens/<name>.jpg); attract frames come from the video
const IMG = { f001: 'phone', f008: 'code', f009: 'dine', f044: 'deals', f012: 'delights', f011: 'single', f020: 'double',
  f015: 'meltdetail', f025: 'bbq', f045: 'deal1', f046: 'pick1', f053: 'deal2', f055: 'pick2', f059: 'deal3', f060: 'drink', f061: 'deal4',
  f075: 'cart', f077: 'coupon', f078: 'cartv', f079: 'signup', f080: 'otp', f081: 'paymethod', f082: 'cardproc',
  f085: 'tent', f087: 'slip', f088: 'thanks', f090: 'green', f092: 'splash' };
// screens that are a pop-up drawn over a dimmed base screen
const POP = { f022: { base: 'delights', img: 'upsell', at: 'bottom' }, f017: { base: 'meltdetail', img: 'meltadded', at: 'bottom' },
  f042: { base: 'bbq', img: 'bbqadded', at: 'bottom' }, f072: { base: 'deal4', img: 'dealadded', at: 'bottom' },
  f084: { base: 'cardok', img: 'points', at: 'center', png: true } };

// id -> { zones:[{r, to|fn, n}], auto:{ms,to} }
const SCREENS = {
  f092: { zones: [{ r: [0, 0, 100, 100], to: 'f001', n: 'TAP TO ORDER' }], cycle: ['f092', 'f044', 'f012', 'f045'] },   // screen saver: Splash -> Epic Deals -> Hut Delights -> Mega Feast
  f001: { zones: [{ r: BAR_L, to: 'f009' }, { r: BAR_R, to: 'f008', n: 'PROCEED' }] },
  f008: { zones: [{ r: BAR_L, to: 'f009' }, { r: BAR_R, to: 'f009', n: "LET'S GO" }] },
  f009: { zones: [{ r: F(10, 40, 47, 65), to: 'f044', n: 'EAT IN' }, { r: F(53, 40, 90, 65), to: 'f044', n: 'GRAB & GO' }] },
  f044: { zones: [...sidebar(0), ...menuBar, { r: [29, 26, 64, 40], to: 'f045', n: 'THE MEGA FEAST' }] },
  f011: { zones: [...sidebar(1), ...menuBar, { r: PIZZA_ROW1, to: 'f015', n: 'MELTS SINGLE' }] },
  f020: { zones: [...sidebar(2), ...menuBar] },
  f012: { zones: [...sidebar(3), ...menuBar, ...PIZZA_TILES.map((r) => ({ r, to: 'f022', n: 'PIZZA' }))] },
  f015: { zones: [{ r: BACK, to: 'f011' }, { r: F(56, 90, 94, 97), to: 'f017', n: 'ADD TO ORDER' }] },
  f017: { zones: [...POP_BTNS('f044'), { r: [84, 32.5, 93, 37.5], to: 'f044' }] },
  f022: { zones: [{ r: [10, 70.5, 36, 89], to: 'f045', n: 'COMBO 1' }, { r: [37.5, 70.5, 63, 89], to: 'f045', n: 'COMBO 2' }, { r: [65, 70.5, 91, 89], to: 'f045', n: 'COMBO 3' }, { r: [35, 93, 65, 97.5], to: 'f025', n: 'SKIP FOR NOW' }] },
  f025: { zones: [{ r: BACK, to: 'f012' }, { r: F(56, 90, 94, 97), to: 'f042', n: 'ADD TO ORDER' }] },
  f042: { zones: [...POP_BTNS('f012'), { r: [84, 32.5, 93, 37.5], to: 'f012' }] },
  f045: { zones: [{ r: BACK, to: 'f044' }, { r: [7, 39, 94, 45.5], to: 'f046', n: 'CHOOSE 1ST PIZZA' }, { r: [7, 46, 94, 52.5], to: 'f046', n: 'CHOOSE 2ND PIZZA' }, { r: [7, 53, 94, 59.5], to: 'f046', n: 'CHOOSE YOUR DRINK' }] },
  f046: { zones: [{ r: BACK, to: 'f045' }, { r: ADD_SEL, to: 'f053', n: 'ADD TO SELECTION' }] },
  f053: { zones: [{ r: BACK, to: 'f045' }, { r: F(7, 58, 94, 64.5), to: 'f055', n: 'CHOOSE 2ND PIZZA' }, { r: F(7, 65.5, 94, 71), to: 'f060', n: 'CHOOSE YOUR DRINK' }] },
  f055: { zones: [{ r: BACK, to: 'f053' }, { r: ADD_SEL, to: 'f059', n: 'ADD TO SELECTION' }] },
  f059: { zones: [{ r: BACK, to: 'f045' }, { r: F(7, 79, 94, 85), to: 'f060', n: 'CHOOSE YOUR DRINK' }] },
  f060: { zones: [{ r: BACK, to: 'f059' }, { r: ADD_SEL, to: 'f061', n: 'ADD TO SELECTION' }] },
  f061: { zones: [{ r: BACK, to: 'f059' }, { r: F(64, 90, 94, 97), to: 'f072', n: 'ADD TO ORDER' }] },
  f072: { zones: [...POP_BTNS('f044'), { r: [84, 32.5, 93, 37.5], to: 'f044' }] },
  f075: { zones: [{ r: [5, 92, 48, 98.5], to: 'f044', n: 'BACK TO MENU' }, { r: [52, 92, 95, 98.5], to: 'f079', n: 'CHECKOUT' }, { r: [66, 80, 96, 85.5], to: 'f077', n: 'ADD VOUCHER' }] },
  f077: { zones: [{ r: F(11, 90, 48, 96), to: 'f075', n: 'CANCEL' }, { r: F(53, 90, 90, 96), to: 'f078', n: 'APPLY' }] },
  f078: { zones: [{ r: [5, 92, 48, 98.5], to: 'f044', n: 'BACK TO MENU' }, { r: [52, 92, 95, 98.5], to: 'f079', n: 'CHECKOUT' }] },
  f079: { zones: [{ r: BAR_L, to: 'f080' }, { r: BAR_R, to: 'f080', n: 'PROCEED' }] },
  f080: { zones: [{ r: BAR_L, to: 'f081' }, { r: BAR_R, to: 'f081', n: 'ALL SET' }] },
  f081: { zones: [{ r: BAR_L, to: 'f078', n: 'BACK' }, { r: BAR_R, to: 'f082', n: 'PAY NOW', status: 'busy' }] },
  f082: { zones: [{ r: [0, 0, 100, 100], to: 'f084', n: 'TAP CARD' }], auto: { ms: 3500, to: 'f084' } },
  f084: { zones: [{ r: F(35, 59, 65, 65), to: 'f085', n: 'CONTINUE' }], print: true, status: 'done' },
  f085: { zones: [{ r: F(28, 90, 72, 96), to: 'f087', n: 'PROCEED' }] },
  f087: { zones: [{ r: F(8, 43, 48, 70), to: 'f088', n: 'GENERATE SLIP' }, { r: F(52, 43, 92, 70), to: 'f090', n: 'GO GREEN' }] },
  f088: { zones: [{ r: F(27, 54, 69, 60), to: 'f092', n: 'RETURN TO MAIN MENU' }], idle: 'idle' },
  f090: { zones: [{ r: F(29, 63, 72, 69), to: 'f092', n: 'RETURN TO MAIN MENU' }], idle: 'idle' },
};

const FILES = [...new Set([...Object.values(IMG), ...Object.values(POP).flatMap((p) => [p.base, p.img])])];
const DEBUG = new URLSearchParams(location.search).has('debug');

export class KioskUI {
  constructor({ onChange, onStatus, onPrint, anisotropy }) {
    this.onChange = onChange || (() => {});
    this.onStatus = onStatus || (() => {});
    this.onPrint = onPrint || (() => {});
    this.canvas = document.createElement('canvas');
    this.canvas.width = UI_W; this.canvas.height = UI_H;
    this.ctx = this.canvas.getContext('2d');
    this.ctx.imageSmoothingQuality = 'high';
    this.imgs = {};
    for (const f of FILES) {
      const im = new Image();
      im.onload = () => this.draw();
      im.src = `screens/${f}.${f === 'points' ? 'png' : 'jpg'}`;
      this.imgs[f] = im;
    }
    this.reset();
  }

  reset() {
    this.screen = 'f092'; this.prev = null; this.fade = 1; this.hover = null; this.touch();
    this.onStatus('idle');
    this.draw();
  }

  touch() { this.lastTouch = performance.now(); }

  go(id) {
    const s = SCREENS[id]; if (!s) return;
    this.prev = this.shown(); this.screen = id; this.fade = 0; this.hover = null; this.touch();
    this.enter = performance.now();
    if (s.status) this.onStatus(s.status);
    if (s.idle) this.onStatus('idle');
    if (s.print) this.onPrint(['PIZZA HUT', 'Order # 1234567', 'EAT IN - Table 12', '-----------------',
      '1 x Double Tackle Feast', '   ZAR 169.00', '1 x Melts Single Cheese Burger', '   ZAR 29.99', '1 x BBQ Meat Lovers', '   ZAR 129.99',
      '-----------------', 'TOTAL  ZAR 450.99', '', 'Thank you!', '(sample slip)']);
    this.draw();
  }

  shown() {
    const s = SCREENS[this.screen];
    if (s.cycle) return s.cycle[Math.floor(performance.now() / 3000) % s.cycle.length];
    return this.screen;
  }

  zoneAt(px, py) {
    const x = (px / UI_W) * 100, y = (py / UI_H) * 100;
    const zs = SCREENS[this.screen].zones;
    for (let i = zs.length - 1; i >= 0; i--) {          // later zones win (buttons over backgrounds)
      const [x0, y0, x1, y1] = zs[i].r;
      if (x >= x0 && x <= x1 && y >= y0 && y <= y1) return i;
    }
    return -1;
  }

  buttonAt(px, py) { const i = this.zoneAt(px, py); return i < 0 ? null : i; }
  setHover(id) { if (id !== this.hover) { this.hover = id; this.draw(); } }

  press(px, py) {
    this.touch();
    const i = this.zoneAt(px, py); if (i < 0) return;
    const z = SCREENS[this.screen].zones[i];
    if (z.status) this.onStatus(z.status);
    if (z.to) this.go(z.to);
  }

  update(now) {
    const s = SCREENS[this.screen];
    if (this.fade < 1) { this.fade = Math.min(1, (now - this.enter) / 220); this.draw(); }
    else if (s.cycle) { const f = this.shown(); if (f !== this.lastCycle) { this.prev = this.lastCycle || null; this.lastCycle = f; this.fade = 0; this.enter = now; this.draw(); } }
    if (s.auto && now - this.enter > s.auto.ms) this.go(s.auto.to);
    if (this.screen !== 'f092' && now - this.lastTouch > 90000) { this.go('f092'); this.onStatus('idle'); }
  }

  ok(name) { const im = this.imgs[name]; return im && im.complete && im.naturalWidth ? im : null; }

  // paint one screen id (a full image, or a pop-up over a dimmed base screen)
  paint(id, alpha = 1) {
    const c = this.ctx, pop = POP[id];
    c.globalAlpha = alpha;
    if (pop) {
      const base = this.ok(pop.base), over = this.ok(pop.img);
      if (base) c.drawImage(base, 0, 0, UI_W, UI_H);
      c.fillStyle = 'rgba(0,0,0,0.6)'; c.fillRect(0, 0, UI_W, UI_H);
      if (over) {
        const y = pop.at === 'bottom' ? UI_H - over.naturalHeight : (UI_H - over.naturalHeight) / 2;
        c.drawImage(over, (UI_W - over.naturalWidth) / 2, y);
      }
    } else {
      const im = this.ok(IMG[id]);
      if (im) c.drawImage(im, 0, 0, UI_W, UI_H);
    }
    c.globalAlpha = 1;
  }

  draw() {
    const c = this.ctx;
    c.fillStyle = '#fff'; c.fillRect(0, 0, UI_W, UI_H);
    if (this.prev && this.fade < 1) this.paint(this.prev);
    this.paint(this.shown(), this.fade < 1 ? this.fade : 1);
    const zs = SCREENS[this.screen].zones;
    if (this.hover != null && zs[this.hover] && zs[this.hover].n) {   // hover = soft red glow on the real button
      const [x0, y0, x1, y1] = zs[this.hover].r;
      c.fillStyle = 'rgba(228,0,43,0.16)'; c.strokeStyle = 'rgba(228,0,43,0.85)'; c.lineWidth = 6;
      this.rr(x0 * 10.8, y0 * 19.2, (x1 - x0) * 10.8, (y1 - y0) * 19.2, 22); c.fill(); c.stroke();
    }
    if (DEBUG) {
      c.lineWidth = 3; c.font = '28px sans-serif';
      zs.forEach((z, i) => { const [x0, y0, x1, y1] = z.r; c.strokeStyle = i === this.hover ? '#0f0' : '#00f';
        c.strokeRect(x0 * 10.8, y0 * 19.2, (x1 - x0) * 10.8, (y1 - y0) * 19.2); c.fillStyle = '#00f'; c.fillText(z.n || z.to || '', x0 * 10.8 + 4, y0 * 19.2 + 30); });
    }
    this.onChange();
  }

  rr(x, y, w, h, r) {
    const c = this.ctx; c.beginPath(); c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
  }
}
