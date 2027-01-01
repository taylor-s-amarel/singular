// Words, prompts and the thin drawing layer over the picture.
import { V3, TAU, clamp, lerp } from './core.js';

const $ = id => document.getElementById(id);
const YOU = '#ff4b2b', THEM = '#a9f5d8', BOTH = '#ffd98a', INK = '#fff4e6';
const KEYS = {
  keys: { act: 'Space', send: 'E', move: 'W A S D', look: 'Mouse', fast: 'Shift' },
  pad: { act: 'A', send: 'X', move: 'Left stick', look: 'Right stick', fast: 'RB' },
  touch: { act: 'Act', send: 'Send', move: 'Left thumb', look: 'Right thumb', fast: 'Act' },
};

export class UI {
  constructor() {
    this.c = $('hud'); this.g = this.c.getContext('2d'); this.mode = 'keys'; this.q = []; this.cur = null; this.t = 0; this.w = 1; this.h = 1; this.marks = []; this.say_ = $('say'); this.v = new V3(); this.ring = null; this.will = null; this.scope = 0; this.askT = '';
  }
  size(w, h, d) { this.w = w; this.h = h; this.c.width = w * d; this.c.height = h * d; this.g.setTransform(d, 0, 0, d, 0, 0); }
  key(k, c = '') { return `<kbd class="${k === 'send' ? 'e' : k === 'act' ? '' : 'n'} ${c}">${KEYS[this.mode][k]}</kbd>`; }
  fill(s) { return s.replace(/\{(\w+)\}/g, (_, k) => this.key(k)); }
  dragLook() { KEYS.keys.look = 'Drag'; this.how(); }
  how() { const m = this.mode; const s = [['move', 'move'], ['look', 'look'], ['act', 'leap, flap, smash'], ['send', 'send your chip']].map(([k, t]) => `<span>${this.key(k)} ${t}</span>`).join(''); $('how').innerHTML = s; $('how2').innerHTML = s; $('pad').hidden = !(m === 'touch' && this.play); $('mpause').hidden = !this.play; }
  // captions queue up; each stays long enough to read
  say(...lines) { for (const l of lines.flat()) this.q.push(l); }
  now(...lines) { this.q = lines.flat(); this.drop(); }
  drop() { if (this.cur) { const p = this.cur; p.classList.remove('on'); setTimeout(() => p.remove(), 460); this.cur = null; } this.t = 0; }
  hush() { this.q = []; this.drop(); this.ask(''); }
  get talking() { return this.cur || this.q.length; }
  ask(html) { if (html === this.askT) return; this.askT = html; this.askEl?.remove(); this.askEl = null; if (html) { const p = document.createElement('p'); p.className = 'ask'; p.innerHTML = this.fill(html); this.say_.append(p); this.askEl = p; requestAnimationFrame(() => p.classList.add('on')); } }
  goal(text, got = -1, of = 3) { const g = $('goal'), k = text + got; if (k === this.gk) return; this.gk = k; g.classList.toggle('on', !!text); if (text) { g.textContent = text; if (got >= 0) { const b = document.createElement('b'); for (let i = 0; i < of; i++) { const d = document.createElement('i'); if (i < got) d.className = 'got'; b.append(d); } g.append(b); } } }
  card(text, sub = '', hold = 3) { const n = $('name'); n.textContent = text; if (sub) { const s = document.createElement('small'); s.textContent = sub; n.append(s); } n.classList.add('on'); this.ct = hold; }
  uncard() { this.ct = 0; $('name').classList.remove('on'); }
  update(dt) {
    if (this.ct > 0 && (this.ct -= dt) <= 0) this.uncard(); this.t -= dt; if (this.t <= 0) { if (this.cur) this.drop(), this.t = this.q.length ? .3 : 0; else if (this.q.length) { const l = this.q.shift(), p = document.createElement('p'); p.innerHTML = this.fill(l); this.say_.insertBefore(p, this.askEl ?? null); this.say_.querySelectorAll('p:not(.ask)').forEach(o => { if (o !== p) o.remove(); }); requestAnimationFrame(() => p.classList.add('on')); this.cur = p; this.t = Math.max(2.1, 1.1 + l.replace(/<[^>]+>/g, '').length * .055); } }
  }
  project(p, cam) { const v = this.v.copy(p).project(cam), f = v.z < 1; return { x: (v.x * .5 + .5) * this.w, y: (-v.y * .5 + .5) * this.h, f, nx: v.x, ny: v.y }; }
  draw(cam, time) {
    const g = this.g; g.clearRect(0, 0, this.w, this.h); const S = Math.min(1.15, Math.max(.8, Math.min(this.w, this.h) / 720)); if (this.scope > .01) this.drawScope(g, S);
    for (const m of this.marks) {
      const p = this.project(m.p, cam); let { x, y } = p; const pad = 46, off = !p.f || x < pad || x > this.w - pad || y < pad || y > this.h - pad;
      if (m.kind === 'body') { if (off) { [x, y] = this.edge(p, pad + 14); this.tag(x, y, KEYS[this.mode].send, m.label, S); continue; } const r = (17 + Math.sin(time * 5) * 2) * S; g.strokeStyle = YOU; g.lineWidth = 3; g.beginPath(); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4; g.moveTo(x + Math.cos(a - .42) * r * 1.3, y + Math.sin(a - .42) * r * 1.3); g.arc(x, y, r * 1.3, a - .42, a + .42); } g.stroke(); this.tag(x, y - r * 1.3 - 20, KEYS[this.mode].send, m.label, S); continue; }
      const d = m.d; if (off) [x, y] = this.edge(p, pad);
      const fade = m.kind === 'goal' ? clamp((d - 9) / 12) * (off ? .95 : .85) : 1; if (fade <= .01) continue; g.globalAlpha = fade; g.save(); g.translate(x, y); g.rotate(Math.PI / 4); const r = 7 * S; g.fillStyle = m.c ?? BOTH; g.shadowColor = '#000a'; g.shadowBlur = 8; g.fillRect(-r / 1.4, -r / 1.4, r * 1.42, r * 1.42); g.restore(); if (!off) { g.font = `600 ${14 * S}px Familjen,system-ui,sans-serif`; g.textAlign = 'center'; g.fillStyle = INK; g.shadowColor = '#000c'; g.shadowBlur = 6; g.fillText(`${Math.round(d)} m`, x, y + 25 * S); g.shadowBlur = 0; } g.globalAlpha = 1;
    }
    if (this.ring) this.drawRing(g, S, cam);
    if (this.will) { const { v, label } = this.will, x = this.w / 2, y = 52 * S, r = 23 * S; g.lineCap = 'round'; g.lineWidth = 6; g.strokeStyle = '#0006'; g.beginPath(); g.arc(x, y, r, 0, TAU); g.stroke(); g.strokeStyle = v > .7 && Math.sin(time * 16) > 0 ? '#ffb09c' : YOU; g.beginPath(); g.arc(x, y, r, -Math.PI / 2, -Math.PI / 2 + TAU * clamp(1 - v)); g.stroke(); this.chip(g, x, y, 9 * S, YOU); if (label) { g.font = `600 ${14 * S}px Familjen,system-ui,sans-serif`; g.textAlign = 'center'; g.fillStyle = INK; g.shadowColor = '#000c'; g.shadowBlur = 6; g.fillText(label, x, y + r + 19 * S); g.shadowBlur = 0; } }
  }
  edge(p, pad) { let dx = p.nx, dy = -p.ny * (this.h / this.w); if (!p.f) { dx = -dx; dy = Math.abs(dy) + .4; } const l = Math.hypot(dx, dy) || 1, k = Math.min((this.w / 2 - pad) / Math.abs(dx / l || 1e-6), (this.h / 2 - pad) / Math.abs(dy / l || 1e-6)); return [this.w / 2 + dx / l * k, this.h / 2 + dy / l * k]; }
  chip(g, x, y, s, c) { g.fillStyle = c; g.beginPath(); g.moveTo(x - s, y - s); g.lineTo(x + s * .4, y - s); g.lineTo(x + s, y - s * .4); g.lineTo(x + s, y + s); g.lineTo(x - s, y + s); g.fill(); }
  tag(x, y, key, label, S) { const g = this.g; g.font = `700 ${15 * S}px Familjen,system-ui,sans-serif`; g.textAlign = 'left'; const kw = g.measureText(key).width + 14 * S, lw = g.measureText(label).width, w = kw + 8 * S + lw; x = clamp(x - w / 2, 8, this.w - w - 8); y = Math.max(y, 24); g.fillStyle = YOU; g.beginPath(); g.roundRect(x, y - 15 * S, kw, 23 * S, 5 * S); g.fill(); g.fillStyle = '#fff'; g.fillText(key, x + 7 * S, y + 2 * S); g.shadowColor = '#000d'; g.shadowBlur = 7; g.fillStyle = INK; g.fillText(label, x + kw + 8 * S, y + 2 * S); g.shadowBlur = 0; }
  // the pulse: an outer ring closes on the inner one, and meets it on the beat
  drawRing(g, S, cam) {
    const R = this.ring; let x = this.w / 2, y = this.h * .4; if (R.p) { const q = this.project(R.p, cam); if (q.f) { const mx = Math.min(130, this.w * .24); x = clamp(q.x, mx, this.w - mx); y = clamp(q.y, Math.min(120, this.h * .22), this.h - Math.min(230, this.h * .37)); } } const r = 42 * S, n = R.need, gap = .1, ph = R.phase; g.lineCap = 'butt'; g.shadowColor = '#0008'; g.shadowBlur = 10;
    g.globalAlpha = R.a ?? 1; g.lineWidth = 8 * S; for (let i = 0; i < n; i++) { const a0 = -Math.PI / 2 + i / n * TAU + gap, a1 = -Math.PI / 2 + (i + 1) / n * TAU - (n > 1 ? gap : 0); g.strokeStyle = i < R.got ? BOTH : '#fff4e655'; g.beginPath(); g.arc(x, y, r, a0, a1); g.stroke(); }
    if (R.live !== false) { const k = lerp(2.5, 1, ph), near = clamp(1 - Math.min(ph, 1 - ph) * 5); g.lineWidth = 3.5 * S; g.strokeStyle = THEM; g.globalAlpha = (R.a ?? 1) * (.25 + .75 * ph * ph); g.beginPath(); g.arc(x, y, r * k, 0, TAU); g.stroke(); g.globalAlpha = (R.a ?? 1) * near * .5; g.fillStyle = THEM; g.beginPath(); g.arc(x, y, r * .72, 0, TAU); g.fill(); }
    if (R.flash > 0) { g.globalAlpha = R.flash; g.fillStyle = R.good ? BOTH : YOU; g.beginPath(); g.arc(x, y, r * (1.05 + (1 - R.flash) * .7), 0, TAU); g.fill(); } g.globalAlpha = R.a ?? 1; this.chip(g, x, y, 10 * S, YOU); if (R.force > 0) { g.strokeStyle = YOU; g.lineWidth = 9 * S; g.beginPath(); g.arc(x, y, r * 1.32, -Math.PI / 2, -Math.PI / 2 + TAU * R.force); g.stroke(); } g.globalAlpha = 1; g.shadowBlur = 0;
  }
  drawScope(g, S) { const k = this.scope, x = this.w / 2, y = this.h / 2, r = Math.min(this.w, this.h) * lerp(.9, .43, k); g.globalAlpha = k; g.fillStyle = '#0b0808'; g.beginPath(); g.rect(0, 0, this.w, this.h); g.arc(x, y, r, 0, TAU, true); g.fill(); g.strokeStyle = '#0b0808'; g.lineWidth = 2; g.beginPath(); g.moveTo(x - r, y); g.lineTo(x - 14, y); g.moveTo(x + 14, y); g.lineTo(x + r, y); g.moveTo(x, y + 14); g.lineTo(x, y + r); g.moveTo(x, y - r); g.lineTo(x, y - 14); g.stroke(); g.lineWidth = 5; g.beginPath(); g.moveTo(x - r, y); g.lineTo(x - r * .55, y); g.moveTo(x + r * .55, y); g.lineTo(x + r, y); g.moveTo(x, y + r * .55); g.lineTo(x, y + r); g.stroke(); g.fillStyle = YOU; g.beginPath(); g.arc(x, y, 2.6, 0, TAU); g.fill(); g.globalAlpha = 1; }
}
