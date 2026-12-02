// Live ordering UI drawn at the real panel resolution (1080 x 1920, portrait).
// Layout and flow follow the South Africa kiosk walkthrough. All data is SAMPLE data.
import { CATEGORIES, itemById, itemsIn, slotOptions, SIZES, CRUSTS, SAUCES, TOPPINGS, TOPPING_PRICE, UPSELL } from './menu-data.js';

export const UI_W = 1080, UI_H = 1920;
const RED = '#e4002b', DARK = '#1d1d1f', MID = '#6b6b70', LINE = '#d9d9dd', LIGHT = '#f2f2f4', PINK = '#ee6a73';
const SANS = '"Segoe UI", Roboto, Helvetica, Arial, sans-serif';
const EMOJI = '"Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif';
const zar = (n) => 'ZAR ' + n.toFixed(2);

export class KioskUI {
  constructor({ onChange, onStatus, onPrint, anisotropy }) {
    this.onChange = onChange || (() => {});
    this.onStatus = onStatus || (() => {});
    this.onPrint = onPrint || (() => {});
    this.canvas = document.createElement('canvas');
    this.canvas.width = UI_W; this.canvas.height = UI_H;
    this.ctx = this.canvas.getContext('2d');
    this.anisotropy = anisotropy;
    this.checker = this.makeChecker();
    this.logo = null;
    const img = new Image();               // optional: drop the official logo at public/brand/logo.png
    img.onload = () => { this.logo = img; this.draw(); };
    img.onerror = () => {};
    img.src = 'brand/logo.png';
    this.reset();
  }

  makeChecker() {
    const c = document.createElement('canvas'); c.width = c.height = 120;
    const x = c.getContext('2d');
    x.fillStyle = '#fbfbfc'; x.fillRect(0, 0, 120, 120);
    x.fillStyle = '#f1f1f3'; x.fillRect(0, 0, 60, 60); x.fillRect(60, 60, 60, 60);
    return this.ctx.createPattern(c, 'repeat');
  }

  // ---------- state ----------
  reset() {
    this.screen = 'attract'; this.cat = 'deals'; this.mode = null; this.cart = [];
    this.sel = null; this.modal = null; this.table = ''; this.orderNo = null;
    this.hover = null; this.pickIdx = 0; this.procUntil = 0; this.lastAnim = 0;
    this.touch(); this.hits = [];
    this.onStatus('idle');
    this.draw();
  }
  touch() { this.lastInput = performance.now(); }
  go(s) { this.screen = s; this.modal = null; this.touch(); }
  total() { return this.cart.reduce((t, l) => t + l.unit * l.qty, 0); }
  count() { return this.cart.reduce((t, l) => t + l.qty, 0); }
  addLine(line) {
    const k = this.cart.find((l) => l.key === line.key);
    if (k) k.qty += line.qty; else this.cart.push(line);
  }
  addSimple(item) {
    this.addLine({ key: item.id, name: item.name, detail: [], unit: item.price, qty: 1 });
  }

  // ---------- input ----------
  buttonAt(px, py) {
    const h = this.findHit(px, py);
    return h ? h.id : null;
  }
  findHit(px, py) {
    for (let i = this.hits.length - 1; i >= 0; i--) {
      const h = this.hits[i];
      if (px >= h.x && px <= h.x + h.w && py >= h.y && py <= h.y + h.h) return h;
    }
    return null;
  }
  setHover(id) { if (id !== this.hover) { this.hover = id; this.draw(); } }
  press(px, py) {
    const h = this.findHit(px, py);
    if (!h || h.disabled) return;
    this.touch();
    h.cb();
    this.draw();
  }
  update(now) {
    if (this.screen !== 'attract' && this.screen !== 'processing' && now - this.lastInput > 90000) return this.reset();
    if (['done', 'thanks', 'qr'].includes(this.screen) && now - this.lastInput > 25000) return this.reset();
    if (this.screen === 'processing') {
      if (now > this.procUntil) {
        this.orderNo = 192600 + Math.floor(Math.random() * 99);
        this.go('done'); this.onStatus('done'); this.draw();
      } else if (now - this.lastAnim > 300) { this.lastAnim = now; this.draw(); }
    } else if (this.screen === 'attract' && now - this.lastAnim > 250) {
      this.lastAnim = now; this.draw();
    }
  }

  // ---------- drawing helpers ----------
  rect(x, y, w, h, r, fill, stroke, lw = 3) {
    const c = this.ctx;
    c.beginPath();
    c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (stroke) { c.lineWidth = lw; c.strokeStyle = stroke; c.stroke(); }
  }
  txt(s, x, y, size, color = DARK, o = {}) {
    const c = this.ctx;
    c.font = `${o.style || ''} ${o.bold ? 'bold ' : ''}${size}px ${o.font || SANS}`.trim();
    c.fillStyle = color; c.textAlign = o.align || 'left'; c.textBaseline = o.base || 'middle';
    if (o.maxW) c.fillText(s, x, y, o.maxW); else c.fillText(s, x, y);
  }
  emoji(s, x, y, size) { this.txt(s, x, y, size, '#000', { align: 'center', font: EMOJI }); }
  wrap(s, x, y, maxW, lh, size, color, o = {}) {
    const c = this.ctx;
    c.font = `${o.bold ? 'bold ' : ''}${size}px ${SANS}`;
    const words = s.split(' '); const lines = []; let cur = '';
    for (const w of words) {
      const t = cur ? cur + ' ' + w : w;
      if (c.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t;
    }
    if (cur) lines.push(cur);
    const max = o.maxLines || lines.length;
    lines.slice(0, max).forEach((l, i) => this.txt(l, x, y + i * lh, size, color, { ...o, bold: o.bold }));
    return Math.min(lines.length, max);
  }
  hit(id, x, y, w, h, cb, disabled) { this.hits.push({ id, x, y, w, h, cb, disabled }); }
  btn(id, x, y, w, h, label, cb, o = {}) {
    const v = o.variant || 'red', hot = this.hover === id && !o.disabled;
    let fill = RED, color = '#fff', stroke = null;
    if (v === 'dark') fill = '#2a2a2e';
    if (v === 'pink') fill = PINK;
    if (v === 'outline') { fill = '#fff'; color = RED; stroke = RED; }
    if (v === 'light') { fill = LIGHT; color = DARK; stroke = LINE; }
    if (o.disabled) { fill = '#c9c9ce'; color = '#fff'; stroke = null; }
    this.rect(x, y, w, h, o.r ?? 20, fill, hot && stroke ? DARK : stroke, hot ? 6 : 3);
    if (hot && !stroke) this.rect(x, y, w, h, o.r ?? 20, 'rgba(255,255,255,0.22)');
    if (hot && stroke) this.rect(x, y, w, h, o.r ?? 20, 'rgba(0,0,0,0.05)');
    this.txt(label, x + w / 2, y + h / 2 + 2, o.size || 38, color, { bold: true, align: 'center', maxW: w - 24 });
    this.hit(id, x, y, w, h, cb, o.disabled);
  }
  card(id, x, y, w, h, cb, selected) {
    const hot = this.hover === id;
    this.rect(x, y, w, h, 22, selected ? '#fff1f2' : '#fff', selected ? RED : hot ? DARK : LINE, selected ? 6 : hot ? 5 : 3);
    this.hit(id, x, y, w, h, cb);
  }
  wordmark(x, y, h, color) {
    if (this.logo) { const w = this.logo.width * (h / this.logo.height); this.ctx.drawImage(this.logo, x, y - h / 2, w, h); return; }
    this.txt('PIZZA HUT', x, y, h * 0.8, color, { bold: true, style: 'italic' });
  }

  // ---------- screens ----------
  draw() {
    const c = this.ctx;
    this.hits = [];
    c.fillStyle = this.checker; c.fillRect(0, 0, UI_W, UI_H);
    const draw = this['draw_' + this.screen];
    if (draw) draw.call(this);
    if (this.modal) { this.hits = []; this.drawModal(); }
    this.onChange();
  }

  header(title, backTo) {
    this.rect(0, 0, UI_W, 130, 0, RED);
    this.wordmark(40, 65, 56, '#fff');
    this.txt(title, UI_W / 2 + 60, 65, 44, '#fff', { bold: true, align: 'center', maxW: 560 });
    if (backTo) {
      this.rect(960, 25, 80, 80, 40, '#fff');
      this.txt('‹', 1000, 62, 76, RED, { bold: true, align: 'center' });
      this.hit('back', 950, 15, 100, 100, () => this.go(backTo));
    }
  }

  footer() {
    this.rect(0, 1730, UI_W, 190, 0, '#fff', LINE, 2);
    this.btn('startover', 40, 1765, 300, 120, 'START OVER', () => this.reset(), { variant: 'outline', size: 34 });
    this.btn('myorder', 370, 1765, 400, 120, this.count() ? `MY ORDER (${this.count()})` : 'MY ORDER', () => this.go('cart'), { variant: 'pink', size: 38 });
    this.txt(zar(this.total()), 1040, 1825, 40, DARK, { bold: true, align: 'right', maxW: 260 });
  }

  draw_attract() {
    const c = this.ctx, t = performance.now();
    const g = c.createLinearGradient(0, 0, 0, UI_H);
    g.addColorStop(0, '#8a0017'); g.addColorStop(1, '#14000a');
    c.fillStyle = g; c.fillRect(0, 0, UI_W, UI_H);
    const off = (t / 25) % 200;
    c.lineWidth = 3; c.strokeStyle = 'rgba(255,255,255,0.35)';
    c.font = `bold italic 150px ${SANS}`; c.textAlign = 'left'; c.textBaseline = 'middle';
    for (let r = -1; r * 200 < UI_H + 200; r++) {
      const y = r * 200 + off, x = -40 - (r & 1) * 260;
      c.strokeText('FEED GOOD TIMES', x, y);
    }
    this.rect(80, 760, 920, 400, 48, 'rgba(0,0,0,0.55)');
    this.wordmark(UI_W / 2 - 250, 880, 120, '#fff');
    const a = 0.65 + 0.35 * Math.sin(t / 380);
    this.txt('TAP ANYWHERE TO BEGIN', UI_W / 2, 1040, 56, `rgba(255,255,255,${a})`, { bold: true, align: 'center', maxW: 860 });
    this.hit('start', 0, 0, UI_W, UI_H, () => this.go('mode'));
    this.btn('start2', 140, 1690, 800, 130, 'JUMP AHEAD TO ORDER', () => this.go('mode'), { variant: 'outline', size: 42 });
  }

  draw_mode() {
    this.wordmark(UI_W / 2 - 120, 110, 70, RED);
    this.txt('HOW DO YOU WANT', UI_W / 2, 330, 100, DARK, { bold: true, align: 'center', maxW: 960 });
    this.txt('TO FEAST TODAY?', UI_W / 2, 445, 100, DARK, { bold: true, align: 'center', maxW: 960 });
    const opts = [['Eat In', '\u{1F3E0}', 'EAT IN', 90], ['Grab & Go', '\u{1F6CD}️', 'GRAB & GO', 590]];
    for (const [mode, icon, label, x] of opts) {
      this.card('mode:' + mode, x, 620, 400, 480, () => { this.mode = mode; this.go('menu'); });
      this.emoji(icon, x + 200, 820, 190);
      this.txt(label, x + 200, 1010, 62, DARK, { bold: true, align: 'center', maxW: 360 });
    }
    this.rect(190, 1240, 700, 90, 45, '#fff', LINE);
    this.txt('ONLY ACCEPTED:  VISA  •  MASTERCARD  •  TAP', UI_W / 2, 1285, 30, MID, { bold: true, align: 'center' });
    this.btn('cancel', 340, 1700, 400, 110, 'CANCEL', () => this.reset(), { variant: 'outline', size: 34 });
  }

  draw_menu() {
    this.wordmark(24, 68, 54, RED);
    this.txt(this.mode || '', UI_W - 30, 68, 30, MID, { bold: true, align: 'right' });
    CATEGORIES.forEach((cat, i) => {
      const y = 140 + i * 188, sel = cat.id === this.cat;
      this.card('cat:' + cat.id, 16, y, 180, 170, () => { this.cat = cat.id; }, sel);
      this.emoji(cat.icon, 106, y + 62, 70);
      this.wrap(cat.name, 106, y + 125, 160, 26, 24, DARK, { bold: true, align: 'center', maxLines: 2 });
    });
    const x0 = 220;
    let gy = 150;
    if (this.cat === 'deals') {
      this.rect(x0, 140, 830, 210, 28, RED);
      this.txt('BOSS SAVER DEAL', x0 + 40, 205, 68, '#fff', { bold: true, style: 'italic', maxW: 760 });
      this.txt('1 BOSS PIZZA + FREE 440ML DRINK', x0 + 40, 270, 32, '#fff', { bold: true, maxW: 760 });
      this.txt('ONLY ZAR 39.90', x0 + 40, 315, 38, '#ffe08a', { bold: true });
      this.hit('banner', x0, 140, 830, 210, () => this.openItem(itemById('deals:boss')));
      gy = 380;
    }
    this.txt(CATEGORIES.find((c) => c.id === this.cat).name.toUpperCase(), x0 + 4, gy + 20, 40, DARK, { bold: true });
    gy += 55;
    itemsIn(this.cat).slice(0, 9).forEach((it, i) => {
      const x = x0 + (i % 3) * 280, y = gy + Math.floor(i / 3) * 450;
      this.card('item:' + it.id, x, y, 265, 430, () => this.openItem(it));
      this.emoji(it.icon, x + 132, y + 120, 140);
      this.wrap(it.name, x + 132, y + 250, 235, 34, 29, DARK, { bold: true, align: 'center', maxLines: 2 });
      const price = it.type === 'pizza' ? it.sizes.Small : it.price;
      this.txt((it.type === 'pizza' ? 'from ' : '') + zar(price), x + 132, y + 380, 28, RED, { bold: true, align: 'center', maxW: 240 });
    });
    this.footer();
  }

  openItem(it) {
    if (it.type === 'simple') {
      this.addSimple(it); this.modal = 'upsell';
    } else if (it.type === 'pizza') {
      this.sel = { type: 'pizza', item: it, size: 'Large', crust: 'Traditional', sauce: 'Marinara', removed: new Set(), extras: new Set(), qty: 1 };
      this.go('pizza');
    } else {
      this.sel = { type: 'deal', item: it, picks: it.slots.map(() => null), qty: 1 };
      this.go('deal');
    }
  }

  draw_pizza() {
    const s = this.sel, it = s.item;
    this.header(it.name, 'menu');
    this.emoji('\u{1F355}', 140, 290, 190);
    this.txt(it.name, 270, 235, 62, DARK, { bold: true, maxW: 780 });
    this.wrap(it.desc, 270, 295, 760, 36, 29, MID, { maxLines: 3 });
    const label = (t, y, extra) => { this.txt(t, 60, y, 30, DARK, { bold: true }); if (extra) this.txt(extra, 1020, y, 26, MID, { align: 'right' }); };
    label('SIZE', 385, 'required');
    SIZES.forEach((sz, i) => {
      const x = 60 + i * 335, sel = s.size === sz;
      this.card('size:' + sz, x, 415, 310, 125, () => { s.size = sz; }, sel);
      this.txt(sz, x + 155, 462, 36, DARK, { bold: true, align: 'center' });
      this.txt(zar(it.sizes[sz]), x + 155, 505, 28, RED, { bold: true, align: 'center' });
    });
    label('CRUST', 585, 'required');
    CRUSTS.forEach((cr, i) => {
      const x = 60 + i * 505, sel = s.crust === cr;
      this.card('crust:' + cr, x, 615, 455, 100, () => { s.crust = cr; }, sel);
      this.txt(cr, x + 227, 665, 36, DARK, { bold: true, align: 'center' });
    });
    label('SAUCE', 760, 'optional');
    SAUCES.forEach((sa, i) => {
      const x = 60 + i * 245, sel = s.sauce === sa;
      this.card('sauce:' + sa, x, 790, 225, 100, () => { s.sauce = sa; }, sel);
      this.txt(sa, x + 112, 840, 28, DARK, { bold: true, align: 'center', maxW: 200 });
    });
    label('REMOVE', 935, 'optional');
    it.base.slice(0, 4).forEach((b, i) => {
      const x = 60 + i * 245, sel = s.removed.has(b);
      this.card('rm:' + b, x, 965, 225, 85, () => { sel ? s.removed.delete(b) : s.removed.add(b); }, sel);
      this.txt((sel ? '✕ ' : '') + b, x + 112, 1008, 26, sel ? RED : DARK, { bold: true, align: 'center', maxW: 200 });
    });
    label('EXTRA TOPPINGS', 1100, '+ ' + zar(TOPPING_PRICE) + ' each');
    TOPPINGS.forEach((tp, i) => {
      const x = 60 + (i % 4) * 245, y = 1130 + Math.floor(i / 4) * 140, sel = s.extras.has(tp);
      this.card('tp:' + tp, x, y, 225, 120, () => { sel ? s.extras.delete(tp) : s.extras.add(tp); }, sel);
      this.txt((sel ? '✓ ' : '') + tp, x + 112, y + 60, 28, sel ? RED : DARK, { bold: true, align: 'center', maxW: 200 });
    });
    this.qtyBar(s, this.pizzaUnit(s) * s.qty, () => {
      const detail = [s.crust + ' crust', s.sauce + ' sauce'];
      if (s.removed.size) detail.push('No ' + [...s.removed].join(', '));
      if (s.extras.size) detail.push('Extra ' + [...s.extras].join(', '));
      this.addLine({ key: [it.id, s.size, s.crust, s.sauce, [...s.removed], [...s.extras]].join('|'), name: `${it.name} (${s.size})`, detail, unit: this.pizzaUnit(s), qty: s.qty });
      this.modal = 'upsell';
    });
  }
  pizzaUnit(s) { return s.item.sizes[s.size] + s.extras.size * TOPPING_PRICE; }

  qtyBar(s, total, onAdd, disabled) {
    this.rect(0, 1730, UI_W, 190, 0, '#fff', LINE, 2);
    this.btn('qminus', 40, 1765, 110, 120, '−', () => { s.qty = Math.max(1, s.qty - 1); }, { variant: 'light', size: 60 });
    this.txt(String(s.qty), 215, 1825, 56, DARK, { bold: true, align: 'center' });
    this.btn('qplus', 280, 1765, 110, 120, '+', () => { s.qty = Math.min(20, s.qty + 1); }, { variant: 'light', size: 60 });
    this.btn('add', 430, 1765, 610, 120, `${zar(total)}   ADD TO ORDER`, onAdd, { size: 38, disabled });
  }

  draw_deal() {
    const s = this.sel, it = s.item;
    this.header(it.name, 'menu');
    this.emoji('\u{1F355}', 150, 290, 190);
    this.txt(it.name, 290, 235, 62, DARK, { bold: true, maxW: 760 });
    this.wrap(it.desc, 290, 300, 740, 38, 30, MID, { maxLines: 3 });
    this.txt('ONLY ' + zar(it.price), 290, 400, 40, RED, { bold: true });
    it.slots.forEach((sl, i) => {
      const y = 480 + i * 250, pick = s.picks[i];
      this.card('slot:' + i, 60, y, 960, 220, () => { this.pickIdx = i; this.go('pick'); }, !!pick);
      this.txt(sl.label.toUpperCase(), 100, y + 55, 30, MID, { bold: true });
      this.txt(pick ? pick.name : 'Tap to choose', 100, y + 120, 48, pick ? DARK : '#a0a0a6', { bold: true, maxW: 600 });
      if (pick) this.emoji(pick.icon, 880, y + 95, 90);
      this.txt(pick ? 'CHANGE' : 'CHOOSE', 100, y + 175, 28, RED, { bold: true });
    });
    const ready = s.picks.every(Boolean);
    this.qtyBar(s, it.price * s.qty, () => {
      this.addLine({ key: it.id + '|' + s.picks.map((p) => p.id).join('|'), name: it.name, detail: s.picks.map((p, i) => `${it.slots[i].label}: ${p.name}`), unit: it.price, qty: s.qty });
      this.modal = 'upsell';
    }, !ready);
  }

  draw_pick() {
    const s = this.sel, slot = s.item.slots[this.pickIdx];
    this.header('Select ' + slot.label, 'deal');
    slotOptions(slot).forEach((o, i) => {
      const x = 40 + (i % 3) * 340, y = 160 + Math.floor(i / 3) * 275;
      this.card('pick:' + o.id, x, y, 320, 255, () => { s.picks[this.pickIdx] = o; this.go('deal'); });
      this.emoji(o.icon, x + 160, y + 80, 100);
      this.wrap(o.name, x + 160, y + 170, 290, 32, 28, DARK, { bold: true, align: 'center', maxLines: 2 });
    });
  }

  draw_cart() {
    this.header('MY ORDER', 'menu');
    if (!this.cart.length) this.txt('Your order is empty', UI_W / 2, 500, 54, MID, { bold: true, align: 'center' });
    this.cart.slice(0, 5).forEach((l, i) => {
      const y = 150 + i * 185;
      this.rect(40, y, 1000, 170, 22, '#fff', LINE);
      this.txt(l.name, 70, y + 38, 36, DARK, { bold: true, maxW: 620 });
      this.wrap(l.detail.join(' • '), 70, y + 78, 640, 28, 23, MID, { maxLines: 2 });
      this.txt(zar(l.unit * l.qty), 1010, y + 38, 36, DARK, { bold: true, align: 'right' });
      this.btn('cm' + i, 760, y + 88, 70, 66, '−', () => { l.qty--; if (l.qty <= 0) this.cart.splice(this.cart.indexOf(l), 1); }, { variant: 'light', size: 44, r: 14 });
      this.txt(String(l.qty), 865, y + 122, 36, DARK, { bold: true, align: 'center' });
      this.btn('cp' + i, 900, y + 88, 70, 66, '+', () => { l.qty++; }, { variant: 'light', size: 44, r: 14 });
    });
    if (this.cart.length > 5) this.txt(`+ ${this.cart.length - 5} more item(s)`, UI_W / 2, 1090, 28, MID, { bold: true, align: 'center' });
    this.txt('LAST CHANCE TO ADD', 60, 1135, 32, DARK, { bold: true });
    UPSELL.forEach((id, i) => {
      const it = itemById(id), x = 40 + i * 255;
      this.rect(x, 1170, 235, 290, 22, '#fff', LINE);
      this.emoji(it.icon, x + 117, 1240, 80);
      this.wrap(it.name, x + 117, 1312, 210, 28, 23, DARK, { bold: true, align: 'center', maxLines: 2 });
      this.txt(zar(it.price), x + 117, 1372, 24, MID, { align: 'center' });
      this.btn('up' + i, x + 35, 1395, 165, 52, 'ADD', () => this.addSimple(it), { size: 26, r: 12 });
    });
    this.rect(0, 1490, UI_W, 240, 0, LIGHT);
    this.txt('Subtotal', 70, 1535, 32, MID); this.txt(zar(this.total()), 1010, 1535, 32, DARK, { bold: true, align: 'right' });
    this.txt('Discount', 70, 1590, 32, MID); this.txt(zar(0), 1010, 1590, 32, DARK, { bold: true, align: 'right' });
    this.txt('Total', 70, 1665, 46, DARK, { bold: true }); this.txt(zar(this.total()), 1010, 1665, 52, RED, { bold: true, align: 'right' });
    this.rect(0, 1730, UI_W, 190, 0, '#fff', LINE, 2);
    this.btn('tomenu', 40, 1765, 440, 120, 'BACK TO MENU', () => this.go('menu'), { variant: 'outline', size: 36 });
    this.btn('checkout', 520, 1765, 520, 120, 'CHECKOUT', () => this.go(this.mode === 'Eat In' ? 'table' : 'method'), { size: 42, disabled: !this.cart.length });
  }

  draw_table() {
    this.header('EAT IN', 'cart');
    // table tent
    const c = this.ctx;
    c.beginPath(); c.moveTo(440, 400); c.lineTo(640, 400); c.lineTo(700, 190); c.lineTo(380, 190); c.closePath();
    c.fillStyle = RED; c.fill();
    this.txt(this.table || '–', 540, 320, 120, '#fff', { bold: true, align: 'center' });
    this.txt('COLLECT YOUR', UI_W / 2, 520, 78, DARK, { bold: true, align: 'center' });
    this.txt('TABLE TENT', UI_W / 2, 610, 78, DARK, { bold: true, align: 'center' });
    this.txt('Type in your table number & let the feast find you', UI_W / 2, 700, 30, MID, { align: 'center', maxW: 900 });
    const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', '⌫'];
    keys.forEach((k, i) => {
      if (!k) return;
      const x = 170 + (i % 3) * 260, y = 780 + Math.floor(i / 3) * 150;
      this.btn('key' + k, x, y, 240, 130, k, () => {
        if (k === '⌫') this.table = this.table.slice(0, -1); else if (this.table.length < 3) this.table += k;
      }, { variant: 'light', size: 54 });
    });
    this.rect(0, 1730, UI_W, 190, 0, '#fff', LINE, 2);
    this.btn('tback', 40, 1765, 440, 120, 'BACK', () => this.go('cart'), { variant: 'outline', size: 38 });
    this.btn('tproceed', 520, 1765, 520, 120, 'PROCEED', () => this.go('method'), { size: 42, disabled: !this.table });
  }

  draw_method() {
    this.header('PAYMENT', this.mode === 'Eat In' ? 'table' : 'cart');
    this.txt('Select Payment Method', UI_W / 2, 330, 76, DARK, { bold: true, align: 'center', maxW: 960 });
    this.card('paycard', 340, 470, 400, 450, () => this.go('pay'));
    this.emoji('\u{1F4B3}', 540, 650, 190);
    this.txt('Pay through', 540, 800, 28, MID, { align: 'center' });
    this.txt('CARD', 540, 860, 56, DARK, { bold: true, align: 'center' });
    this.rect(140, 1040, 800, 130, 26, LIGHT, LINE);
    this.txt('Total', 190, 1105, 44, DARK, { bold: true });
    this.txt(zar(this.total()), 890, 1105, 56, RED, { bold: true, align: 'right' });
    this.btn('tomain', 240, 1700, 600, 110, 'RETURN TO MAIN MENU', () => this.reset(), { size: 34 });
  }

  draw_pay() {
    this.header('PAYMENT', 'method');
    const c = this.ctx;
    this.rect(400, 170, 280, 420, 30, '#cfd1d6', '#9a9ca2', 4);
    this.rect(425, 200, 230, 130, 14, '#2b2d33');
    this.txt('PIZZA HUT', 540, 265, 30, '#fff', { bold: true, align: 'center', style: 'italic' });
    for (let i = 0; i < 12; i++) this.rect(430 + (i % 3) * 78, 355 + Math.floor(i / 3) * 52, 66, 40, 8, '#eceef2');
    this.rect(470, 470, 140, 200, 12, RED);
    this.rect(470, 505, 140, 28, 0, '#7a0014');
    this.rect(190, 700, 700, 110, 24, LIGHT, LINE);
    this.txt('Your Total', 230, 755, 36, MID); this.txt(zar(this.total()), 850, 755, 50, RED, { bold: true, align: 'right' });
    this.txt("LET'S PAY FOR THE ORDER", UI_W / 2, 910, 62, DARK, { bold: true, align: 'center', maxW: 980 });
    this.wrap("Use the attached machine right here to confirm payment. Your order can't wait to meet you!", UI_W / 2, 990, 800, 40, 30, MID, { align: 'center' });
    this.btn('simtap', 190, 1230, 700, 130, 'SIMULATE CARD TAP', () => { this.go('processing'); this.procUntil = performance.now() + 2500; this.onStatus('busy'); }, { size: 44 });
    this.txt('(prototype: on a real kiosk the customer taps or inserts a card)', UI_W / 2, 1400, 24, MID, { align: 'center' });
    this.btn('paycancel', 340, 1700, 400, 110, 'CANCEL', () => this.go('method'), { variant: 'outline', size: 34 });
  }

  draw_processing() {
    const dots = '.'.repeat(1 + (Math.floor(performance.now() / 300) % 3));
    this.header('PAYMENT');
    this.emoji('⏳', UI_W / 2, 600, 220);
    this.txt('WAIT, PROCESSING ORDER' + dots, UI_W / 2, 850, 56, DARK, { bold: true, align: 'center', maxW: 980 });
  }

  draw_done() {
    this.wordmark(UI_W / 2 - 120, 110, 70, RED);
    this.txt("'YUM. YES!", UI_W / 2, 330, 110, DARK, { bold: true, align: 'center' });
    this.txt('Your order is confirmed and on its way to the kitchen!', UI_W / 2, 440, 32, MID, { align: 'center', maxW: 940 });
    this.rect(140, 520, 800, 130, 26, LIGHT, LINE);
    this.txt('Order #', 190, 585, 38, DARK, { bold: true }); this.txt(String(this.orderNo), 890, 585, 58, RED, { bold: true, align: 'right' });
    this.card('slip', 110, 720, 420, 470, () => { this.printReceipt(); this.go('thanks'); });
    this.emoji('\u{1F9FE}', 320, 900, 170); this.txt('Generate', 320, 1040, 30, MID, { align: 'center' }); this.txt('SLIP', 320, 1100, 60, DARK, { bold: true, align: 'center' });
    this.card('green', 550, 720, 420, 470, () => this.go('qr'));
    this.emoji('\u{1F33F}', 760, 900, 170); this.txt('Go', 760, 1040, 30, MID, { align: 'center' }); this.txt('GREEN', 760, 1100, 60, DARK, { bold: true, align: 'center' });
  }

  draw_thanks() {
    this.txt('THANK YOU!', UI_W / 2, 360, 110, DARK, { bold: true, align: 'center' });
    this.wrap('Your slip is printing below the screen. Your order is being prepared and will be served hot and fresh.', UI_W / 2, 470, 820, 44, 34, MID, { align: 'center' });
    this.rect(140, 650, 800, 130, 26, LIGHT, LINE);
    this.txt('Order #', 190, 715, 38, DARK, { bold: true }); this.txt(String(this.orderNo), 890, 715, 58, RED, { bold: true, align: 'right' });
    this.emoji('\u{1F355}', UI_W / 2, 1050, 300);
    this.btn('tomain2', 240, 1500, 600, 120, 'RETURN TO MAIN MENU', () => this.reset(), { size: 36 });
  }

  draw_qr() {
    this.txt('THANK YOU!', UI_W / 2, 280, 110, DARK, { bold: true, align: 'center' });
    this.txt('For choosing Go Green to help us save paper.', UI_W / 2, 390, 32, MID, { align: 'center', maxW: 900 });
    this.rect(140, 450, 800, 120, 26, LIGHT, LINE);
    this.txt('Order #', 190, 510, 38, DARK, { bold: true }); this.txt(String(this.orderNo), 890, 510, 56, RED, { bold: true, align: 'right' });
    // sample QR-style pattern (not a real code)
    const n = 25, m = 18, ox = (UI_W - n * m) / 2, oy = 640, c = this.ctx;
    this.rect(ox - 30, oy - 30, n * m + 60, n * m + 60, 20, '#fff', LINE);
    let seed = this.orderNo || 1;
    const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
    c.fillStyle = '#000';
    const finder = (fx, fy) => {
      c.fillRect(ox + fx * m, oy + fy * m, 7 * m, 7 * m);
      c.fillStyle = '#fff'; c.fillRect(ox + (fx + 1) * m, oy + (fy + 1) * m, 5 * m, 5 * m);
      c.fillStyle = '#000'; c.fillRect(ox + (fx + 2) * m, oy + (fy + 2) * m, 3 * m, 3 * m);
    };
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const inF = (x < 8 && y < 8) || (x > n - 9 && y < 8) || (x < 8 && y > n - 9);
      if (!inF && rnd() > 0.5) c.fillRect(ox + x * m, oy + y * m, m, m);
    }
    finder(0, 0); finder(n - 7, 0); finder(0, n - 7);
    this.txt('Scan QR code for slip (sample)', UI_W / 2, 1180, 30, MID, { align: 'center' });
    this.btn('tomain3', 240, 1500, 600, 120, 'RETURN TO MAIN MENU', () => this.reset(), { size: 36 });
  }

  drawModal() {
    const c = this.ctx;
    c.fillStyle = 'rgba(0,0,0,0.6)'; c.fillRect(0, 0, UI_W, UI_H);
    this.rect(50, 330, 980, 1090, 40, '#fff');
    this.emoji('✅', UI_W / 2, 450, 120);
    this.txt('ITEM ADDED TO YOUR ORDER', UI_W / 2, 570, 46, DARK, { bold: true, align: 'center', maxW: 900 });
    this.txt('Your total has been updated', UI_W / 2, 625, 28, MID, { align: 'center' });
    this.txt(zar(this.total()), UI_W / 2, 705, 76, RED, { bold: true, align: 'center' });
    this.txt('PSST... THIS GOES GREAT WITH', 90, 800, 30, DARK, { bold: true });
    UPSELL.slice(0, 3).forEach((id, i) => {
      const it = itemById(id), x = 80 + i * 310;
      this.rect(x, 840, 290, 330, 22, '#fff', LINE);
      this.emoji(it.icon, x + 145, 920, 86);
      this.wrap(it.name, x + 145, 1000, 260, 30, 25, DARK, { bold: true, align: 'center', maxLines: 2 });
      this.txt(zar(it.price), x + 145, 1062, 24, MID, { align: 'center' });
      this.btn('mup' + i, x + 50, 1100, 190, 55, 'ADD', () => this.addSimple(it), { size: 26, r: 12 });
    });
    this.btn('mcheckout', 80, 1250, 440, 120, 'CHECKOUT', () => this.go('cart'), { variant: 'outline', size: 36 });
    this.btn('mmore', 560, 1250, 440, 120, 'ADD MORE ITEMS', () => this.go('menu'), { size: 34 });
  }

  printReceipt() {
    const lines = ['PIZZA HUT', 'Order # ' + this.orderNo, this.mode + (this.table ? ' - Table ' + this.table : ''), '-----------------'];
    for (const l of this.cart) lines.push(`${l.qty} x ${l.name}`, '   ' + zar(l.unit * l.qty));
    lines.push('-----------------', 'TOTAL  ' + zar(this.total()), '', 'Thank you!', '(sample slip)');
    this.onPrint(lines);
  }
}
