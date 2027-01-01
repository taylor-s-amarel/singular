// Two verbs carry the whole game: Space (listen, act) and E (send yourself, take).
const MAP = { KeyW: 'up', ArrowUp: 'up', KeyS: 'dn', ArrowDown: 'dn', KeyA: 'lf', ArrowLeft: 'lf', KeyD: 'rt', ArrowRight: 'rt', Space: 'act', KeyE: 'send', Enter: 'send', ShiftLeft: 'fast', ShiftRight: 'fast' };

export class Input {
  constructor(view, dom) {
    this.on = new Set(); this.hits = new Set(); this.x = 0; this.y = 0; this.lx = 0; this.ly = 0; this.mode = matchMedia('(pointer:coarse)').matches ? 'touch' : 'keys'; this.enabled = false; this.stick = null; this.pad = {}; this.wheel = 0; this.dom = dom; this.onPause = () => {}; this.onMode = () => {};
    addEventListener('keydown', e => { if (e.code === 'Escape' || e.code === 'KeyP') { e.preventDefault(); if (!e.repeat && performance.now() - (this.lostAt ?? -1e4) > 400) this.onPause(); return; } const k = MAP[e.code]; if (!k || !this.enabled) return; e.preventDefault(); this.setMode('keys'); if (!e.repeat) this.press(k); });
    addEventListener('keyup', e => { const k = MAP[e.code]; if (k) this.release(k); });
    addEventListener('blur', () => this.clear());
    view.addEventListener('contextmenu', e => e.preventDefault());
    let drag = null; document.addEventListener('pointerlockchange', () => { const on = document.pointerLockElement === view; if (this.locked && !on && !this.letGo) { this.lostAt = performance.now(); this.onLost?.(); /* Escape gives the mouse back first, so pause on that */ } this.locked = on; this.letGo = false; }); document.addEventListener('pointerlockerror', () => { if (!this.noLock) { this.noLock = true; this.onDrag?.(); } });
    view.addEventListener('pointerdown', e => {
      if (!this.enabled) return; window.focus();
      if (e.pointerType === 'mouse') { this.setMode('keys'); if (document.pointerLockElement !== view) { if (!this.noLock) try { view.requestPointerLock?.()?.catch?.(() => {}); } catch { /* the view can still be dragged */ } drag = e.pointerId; } else if (e.button === 0) this.press('act'); else if (e.button === 2) this.press('send'); return; }
      this.setMode('touch'); view.setPointerCapture?.(e.pointerId);
      if (e.clientX < innerWidth * .45 && !this.stick) { this.stick = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0 }; this.draw(); } else drag = e.pointerId, this.px = e.clientX, this.py = e.clientY;
    });
    view.addEventListener('pointermove', e => {
      if (this.stick?.id === e.pointerId) { const dx = e.clientX - this.stick.x, dy = e.clientY - this.stick.y, l = Math.hypot(dx, dy), k = l > 56 ? 56 / l : 1; this.stick.dx = dx * k / 56; this.stick.dy = dy * k / 56; this.draw(); return; }
      if (e.pointerType === 'mouse') { if (document.pointerLockElement === view || (drag === e.pointerId && e.buttons)) { this.lx += e.movementX; this.ly += e.movementY; } } else if (drag === e.pointerId) { this.lx += (e.clientX - this.px) * 1.7; this.ly += (e.clientY - this.py) * 1.7; this.px = e.clientX; this.py = e.clientY; }
    });
    const up = e => { if (this.stick?.id === e.pointerId) { this.stick = null; this.draw(); } if (drag === e.pointerId) drag = null; if (e.pointerType === 'mouse') { this.release('act'); this.release('send'); } };
    view.addEventListener('pointerup', up); view.addEventListener('pointercancel', up);
    for (const [el, k] of [[dom.act, 'act'], [dom.send, 'send']]) { el.addEventListener('pointerdown', e => { e.preventDefault(); this.setMode('touch'); el.setPointerCapture?.(e.pointerId); el.classList.add('down'); if (this.enabled) this.press(k); }); const off = () => { el.classList.remove('down'); this.release(k); }; el.addEventListener('pointerup', off); el.addEventListener('pointercancel', off); el.addEventListener('contextmenu', e => e.preventDefault()); }
  }
  setMode(m) { if (m !== this.mode) { this.mode = m; this.onMode(m); } }
  press(k) { if (!this.on.has(k)) this.hits.add(k); this.on.add(k); }
  release(k) { this.on.delete(k); }
  clear() { this.on.clear(); this.stick = null; this.draw(); }
  draw() { const s = this.stick, d = this.dom.stick; d.hidden = !s; if (s) { d.style.transform = `translate(${s.x}px,${s.y}px)`; d.firstElementChild.style.transform = `translate(${s.dx * 40}px,${s.dy * 40}px)`; } }
  hit(k) { return this.enabled && this.hits.has(k); }
  held(k) { return this.enabled && this.on.has(k); }
  poll() {
    const o = this.on; let x = (o.has('rt') ? 1 : 0) - (o.has('lf') ? 1 : 0), y = (o.has('up') ? 1 : 0) - (o.has('dn') ? 1 : 0);
    if (this.stick) { x += this.stick.dx; y -= this.stick.dy; }
    let g = null; if (!this.noPad) try { g = navigator.getGamepads ? [...navigator.getGamepads()].find(p => p?.connected) : null; } catch { this.noPad = true; /* a page inside another page may not be allowed to see gamepads */ }
    if (g) { const dz = v => (Math.abs(v) < .16 ? 0 : v), a = g.axes; const ax = dz(a[0] ?? 0), ay = dz(a[1] ?? 0), rx = dz(a[2] ?? 0), ry = dz(a[3] ?? 0); if (ax || ay || rx || ry) this.setMode('pad'); x += ax; y -= ay; this.lx += rx * 15; this.ly += ry * 11;
      for (const [k, bs] of [['act', [0]], ['send', [2, 1]], ['fast', [5, 7, 10]]]) { const d = bs.some(b => g.buttons[b]?.pressed); if (d && !this.pad[k]) { this.press(k); this.setMode('pad'); } if (!d && this.pad[k]) this.release(k); this.pad[k] = d; } const st = g.buttons[9]?.pressed; if (st && !this.pad.st) this.onPause(); this.pad.st = st; }
    const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } this.x = this.enabled ? x : 0; this.y = this.enabled ? y : 0; if (!this.enabled) { this.lx = this.ly = 0; }
  }
  end() { this.hits.clear(); this.lx = this.ly = 0; }
  unlock() { if (this.locked) this.letGo = true; try { document.exitPointerLock?.(); } catch { /* nothing held */ } }
}
