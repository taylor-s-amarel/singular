// Listening. A ring closes on every beat of someone else's pulse; answer it and they let you in.
export class Pulse {
  constructor(G, o) { this.G = G; this.o = { bpm: 80, need: 4, win: .17, lead: 1, ...o }; this.P = 60 / this.o.bpm; this.t = -this.o.lead * this.P * .999; this.next = 0; this.got = 0; this.bad = 0; this.used = -9; this.i = 0; this.flash = 0; this.good = true; this.done = false; this.force = 0; }
  live(k) { const p = this.o.pat; return !p || p[((k % p.length) + p.length) % p.length] !== '-'; }
  update(dt) {
    const { G, o, P } = this, win = o.win * (G.opts.ease ? 1.5 : 1); this.t += dt; this.flash = Math.max(0, this.flash - dt * 3.2);
    while (this.next * P < this.t + .09) { if (this.live(this.next)) G.sound.beat(o.kind, this.next * P - this.t, o.soft ?? 1); const k = this.next; if (this.live(k)) o.onBeat?.(k, k * P - this.t); this.next++; }
    if (!this.done && G.input.hit('act')) {
      const k = Math.round(this.t / P), d = Math.abs(this.t - k * P);
      if (k >= 0 && k !== this.used) { this.used = k; if (d <= win && this.live(k)) { this.got++; this.good = true; this.flash = 1; G.sound.answer(o.kind, (o.first ?? 0) + this.i++, true); o.onGood?.(this.got); if (this.got >= o.need) { this.done = true; o.onDone?.(); } } else { this.good = false; this.flash = .8; this.bad++; this.got = Math.max(0, this.got - (o.drop ?? 1)); G.sound.answer(o.kind, this.i, false); o.onBad?.(this.bad); } }
    }
    const f = this.t / P - Math.floor(this.t / P), up = Math.floor(this.t / P) + 1;
    G.ui.ring = { p: o.at?.(), phase: this.live(up) ? f : 0, live: this.live(up) && !this.done, need: o.need, got: this.got, flash: this.flash, good: this.good, force: this.force, a: o.a ?? 1 };
    return this.done;
  }
  end() { this.G.ui.ring = null; }
}
