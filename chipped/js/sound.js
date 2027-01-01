// All sound is made here, live. The valley's music has one voice per body:
// a body you sync with joins in, a body you force plays out of tune.
import { rand, clamp } from './core.js';

const hz = m => 440 * 2 ** ((m - 69) / 12);
export const THEME = [69, 74, 76, 78, 76, 71, 74, 81, 78, 76, 74, 73, 74, 69, 71, 74];
const VOICES = { fox: [69, 74, 76, 78, 81, 78], mech: [50, 57, 62, 66, 62, 57], heron: [78, 81, 83, 81, 86, 85], titan: THEME, rebel: [62, 65, 69, 74, 72, 69], sea: THEME.map(n => n - 12) };
const CH = { // chords as [bass, ...notes]
  valley: [[38, 57, 61, 64, 66], [35, 57, 62, 64, 66], [31, 59, 62, 66, 69], [33, 57, 59, 62, 64]],
  court: [[38, 62, 66, 69], [33, 61, 64, 69], [35, 62, 66, 71], [31, 59, 62, 67]],
  mount: [[38, 57, 62, 65], [38, 58, 62, 65], [36, 57, 60, 65], [33, 57, 61, 64]],
};

export class Sound {
  constructor() { this.on = true; this.ctx = null; this.name = 'none'; this.step = 0; this.next = 0; this.bpm = 84; this.lv = {}; this.want = {}; this.r = rand(7); this.sour = ''; }
  start() {
    if (this.ctx) { this.ctx.resume?.(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    try { this.ctx = new AC({ latencyHint: 'interactive' }); } catch { return; }
    const c = this.ctx; this.out = c.createGain(); this.out.gain.value = this.on ? .85 : 0; const comp = c.createDynamicsCompressor(); comp.threshold.value = -15; comp.ratio.value = 6; comp.attack.value = .003; comp.release.value = .22; const lim = c.createWaveShaper(), cv = new Float32Array(1025); for (let i = 0; i < 1025; i++) { const x = (i / 512 - 1) * 2, a = Math.abs(x); cv[i] = Math.sign(x) * (a < .6 ? a : .6 + .36 * Math.tanh((a - .6) / .36)); } lim.curve = cv; const pre = c.createGain(); pre.gain.value = .5; this.out.connect(comp).connect(pre).connect(lim).connect(c.destination); this.comp = lim;
    const len = c.sampleRate * 2.9 | 0, ir = c.createBuffer(2, len, c.sampleRate); for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); let lp = 0; for (let i = 0; i < len; i++) { const t = i / len; lp += ((Math.random() * 2 - 1) - lp) * (.75 - t * .6); d[i] = lp * (1 - t) ** 2.6; } }
    this.rev = c.createConvolver(); this.rev.buffer = ir; const rg = c.createGain(); rg.gain.value = .5; this.rev.connect(rg).connect(this.out);
    const nb = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), nd = nb.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1; this.nb = nb;
    this.music = c.createGain(); const mg = c.createGain(); mg.gain.value = 1.4; this.music.connect(mg).connect(this.out); this.sfx = c.createGain(); this.sfx.gain.value = .9; this.sfx.connect(this.out); this.sfxR = c.createGain(); this.sfxR.gain.value = .35; this.sfxR.connect(this.rev);
    for (const k of ['pad', 'fox', 'mech', 'heron', 'titan', 'court', 'low']) { const g = c.createGain(), s = c.createGain(); g.gain.value = 0; s.gain.value = { pad: .5, fox: .55, mech: .2, heron: .8, titan: .9, court: .3, low: .3 }[k]; g.connect(this.music); g.connect(s).connect(this.rev); this.lv[k] = g; }
    const bed = (type, f, q) => { const s = c.createBufferSource(); s.buffer = nb; s.loop = true; const fl = c.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q; const g = c.createGain(); g.gain.value = 0; s.connect(fl).connect(g).connect(this.out); s.start(); return { g, fl }; };
    this.windB = bed('bandpass', 420, .7); this.waterB = bed('lowpass', 700, .3); this.next = c.currentTime + .1; this.apply(.2);
  }
  mute(on) { this.on = on; if (this.ctx) this.out.gain.setTargetAtTime(on ? .85 : 0, this.ctx.currentTime, .05); }
  hold(p) { if (this.ctx) p ? this.ctx.suspend() : this.ctx.resume(); }
  wind(v, f = 420) { if (this.ctx) { this.windB.g.gain.setTargetAtTime(v, this.ctx.currentTime, .15); this.windB.fl.frequency.setTargetAtTime(f, this.ctx.currentTime, .2); } }
  water(v, f = 700) { if (this.ctx) { this.waterB.g.gain.setTargetAtTime(v, this.ctx.currentTime, .3); this.waterB.fl.frequency.setTargetAtTime(f, this.ctx.currentTime, .3); } }
  scene(name, want, bpm, chords) { this.name = name; this.want = want; if (bpm) this.bpm = bpm; this.ch = CH[chords] ?? this.ch ?? CH.valley; this.apply(1.2); }
  level(k, v, t = 1.2) { this.want[k] = v; if (this.ctx) this.lv[k].gain.setTargetAtTime(v, this.ctx.currentTime, t); }
  apply(t) { if (this.ctx) for (const k in this.lv) this.lv[k].gain.setTargetAtTime(this.want[k] ?? 0, this.ctx.currentTime, t); }
  duck(v, t = .4) { if (this.ctx) this.music.gain.setTargetAtTime(v, this.ctx.currentTime, t); }

  // ---- voices
  env(g, t, a, v, d) { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); }
  osc(type, f, t, a, v, d, out, bendTo) { const c = this.ctx, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (bendTo) o.frequency.exponentialRampToValueAtTime(bendTo, t + a + d); this.env(g, t, a, v, d); o.connect(g); for (const x of [].concat(out)) g.connect(x); o.start(t); o.stop(t + a + d + .05); return o; }
  noise(t, a, v, d, type, f, q, out, to) { const c = this.ctx, s = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.nb; s.loop = true; fl.type = type; fl.frequency.setValueAtTime(f, t); if (to) fl.frequency.exponentialRampToValueAtTime(to, t + a + d); fl.Q.value = q; this.env(g, t, a, v, d); s.connect(fl).connect(g); for (const x of [].concat(out)) g.connect(x); s.start(t, Math.random()); s.stop(t + a + d + .05); }
  pluck(m, t, v, out) { const f = hz(m); this.osc('sine', f, t, .004, v, 1.1, out); this.osc('triangle', f * 2, t, .003, v * .22, .45, out); this.osc('sine', f * 5.4, t, .002, v * .12, .09, out); }
  tone(m, t, v, d, out) { const c = this.ctx, o = c.createOscillator(), l = c.createOscillator(), lg = c.createGain(), g = c.createGain(), f = hz(m); o.type = 'triangle'; o.frequency.setValueAtTime(f * .985, t); o.frequency.linearRampToValueAtTime(f, t + .09); l.frequency.value = 5.1; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(f * .007, t + d * .6); l.connect(lg).connect(o.frequency); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + .09); g.gain.setValueAtTime(v, t + d * .6); g.gain.exponentialRampToValueAtTime(.0001, t + d + .5); o.connect(g).connect(out); o.start(t); l.start(t); o.stop(t + d + .6); l.stop(t + d + .6); this.noise(t, .05, v * .16, d * .7, 'bandpass', f * 2, 3, out); }
  swell(ms, t, v, d, out, bright = 700, type = 'sawtooth') { const c = this.ctx, fl = c.createBiquadFilter(), g = c.createGain(); fl.type = 'lowpass'; fl.frequency.setValueAtTime(bright * .6, t); fl.frequency.linearRampToValueAtTime(bright, t + d * .5); fl.frequency.linearRampToValueAtTime(bright * .5, t + d + 1.5); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + d * .4); g.gain.setValueAtTime(v, t + d * .8); g.gain.linearRampToValueAtTime(.0001, t + d + 1.6); fl.connect(g).connect(out); ms.forEach((m, i) => [-6, 7].forEach(dt => { const o = c.createOscillator(); o.type = type; o.frequency.value = hz(m); o.detune.value = dt + i; const k = c.createGain(); k.gain.value = .5 / ms.length; o.connect(k).connect(fl); o.start(t); o.stop(t + d + 1.7); })); }
  choir(ms, t, v, d, out) { const c = this.ctx, g = c.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + d * .45); g.gain.linearRampToValueAtTime(.0001, t + d + 1.4); g.connect(out); const F = [[620, 7, 1], [1080, 9, .5], [2650, 10, .16]].map(([f, q, a]) => { const b = c.createBiquadFilter(), k = c.createGain(); b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; k.gain.value = a * 2.4; b.connect(k).connect(g); return b; }); ms.forEach((m, i) => { const o = c.createOscillator(), l = c.createOscillator(), lg = c.createGain(); o.type = 'sawtooth'; o.frequency.value = hz(m); l.frequency.value = 4.4 + i * .37; lg.gain.value = hz(m) * .006; l.connect(lg).connect(o.frequency); const k = c.createGain(); k.gain.value = .6 / ms.length; o.connect(k); F.forEach(b => k.connect(b)); o.start(t); l.start(t); o.stop(t + d + 1.5); l.stop(t + d + 1.5); }); }
  thump(t, v, f = 110, out = this.sfx) { this.osc('sine', f, t, .004, v, .32, out, f * .36); }

  // ---- the band
  tick() {
    const c = this.ctx; if (!c || c.state !== 'running') return; if (this.next < c.currentTime - .5) this.next = c.currentTime + .05;
    while (this.next < c.currentTime + .16) { if (this.name !== 'none') this.play(this.step, this.next); this.step++; this.next += 60 / this.bpm / 4; }
  }
  play(s, t) {
    const L = this.lv, W = this.want, ch = this.ch[(s >> 5) % 4], b = s % 32, r = this.r, bar = 60 / this.bpm * 4;
    if (W.pad && b === 0) this.swell(ch.slice(1), t, .2, bar * 2, L.pad, this.name === 'title' ? 620 : 760);
    if (W.low && b === 0) { this.osc('sine', hz(ch[0]), t, .4, .34, bar * 2, L.low); this.osc('triangle', hz(ch[0] + 12), t, .6, .07, bar * 2, L.low); }
    if (W.fox && (s % 2 === 0)) { const k = (s >> 1) % 16, P = [1, 3, 2, 4, 0, 3, 2, 4, 1, 4, 3, 2, 0, 4, 2, 3][k]; if (P && r() > .16) this.pluck(ch[P] + 12 + (this.sour === 'fox' ? (k & 1 ? 1 : 0) : 0), t, .15 + .06 * (k % 4 === 0), L.fox); }
    if (W.mech) { if (b % 16 === 0 || b === 10 || b === 27) { this.osc('triangle', hz(ch[0] + 12 + (this.sour === 'mech' ? 1 : 0)), t, .01, .3, .42, L.mech); this.thump(t, .4, 90, L.mech); } if (s % 8 === 4) this.noise(t, .002, .05, .07, 'highpass', 5200, .6, L.mech); }
    if (W.heron) { const M = { 0: [78, 6], 8: [76, 3], 12: [74, 3], 16: [81, 8], 28: [78, 3], 32: [76, 6], 40: [74, 6], 48: [71, 12], 64: [74, 6], 72: [78, 6], 80: [83, 8], 92: [81, 3], 96: [78, 10], 112: [76, 12] }[s % 128]; if (M) this.tone(M[0] + (this.sour === 'heron' ? 1 : 0), t, .1, M[1] * 60 / this.bpm / 4, L.heron); }
    if (W.titan && b % 16 === 0) this.choir([ch[1] - 12, ch[2], ch[3], ch[4] ?? ch[1] + 12], t, .3, bar * .95, L.titan);
    if (W.court) { if (s % 4 === 0) this.thump(t, .3, 100, L.court); if (b % 8 === 0 || b === 14) this.swell([ch[0] + 12, ...ch.slice(1)], t, .3, .2, L.court, 1700); if (s % 2 === 0) this.osc('square', hz(ch[1 + (s >> 1) % 3] + 12), t, .004, .035, .12, L.court); if (b % 16 === 8) this.noise(t, .002, .12, .13, 'bandpass', 1900, .7, L.court); const M = { 0: 69, 6: 74, 8: 76, 12: 78, 20: 76, 24: 71, 28: 74 }[b]; if (M) this.swell([M, M + 12], t, .16, .28, L.court, 2600); }
  }

  // ---- the pulse, and playing along with it
  beat(kind, delay, soft = 1) { if (!this.ctx) return; const t = this.ctx.currentTime + Math.max(0, delay), k = { fox: 130, mech: 74, heron: 150, titan: 52, rebel: 96, sea: 60 }[kind] ?? 90; this.thump(t, .75 * soft, k, [this.sfx, this.sfxR]); this.thump(t + .16, .4 * soft, k * .85, this.sfx); }
  answer(kind, i, good) {
    if (!this.ctx) return; const t = this.ctx.currentTime + .005, out = [this.sfx, this.sfxR], V = VOICES[kind] ?? THEME, m = V[i % V.length];
    if (!good) { this.osc('triangle', hz(m - 1), t, .005, .12, .16, out); this.noise(t, .002, .05, .06, 'highpass', 2600, .7, out); return; }
    if (kind === 'mech') { this.osc('triangle', hz(m), t, .01, .4, .9, out); this.osc('sine', hz(m + 12), t, .01, .14, .7, out); } else if (kind === 'heron') this.tone(m, t, .2, .35, this.sfx), this.tone(m, t, .1, .35, this.rev); else if (kind === 'titan') { this.choir([m - 12, m - 24, m - 5], t, .5, .5, this.sfx); this.choir([m - 12, m], t, .3, .8, this.rev); this.osc('sine', hz(m - 36), t, .02, .4, 1.4, this.sfx); } else this.pluck(m, t, .38, out);
  }
  // ---- everything else
  fx(n, v = 1) {
    if (!this.ctx || !(v > .001)) return; const t = this.ctx.currentTime + .002, o = [this.sfx, this.sfxR], q = Math.random();
    switch (n) {
      case 'launch': this.noise(t, .01, .3 * v, .45, 'bandpass', 700, 1.4, o, 4200); this.osc('sawtooth', 180, t, .01, .12, .4, o, 1200); break;
      case 'touch': this.osc('sine', 880, t, .003, .3, .25, o); this.osc('sine', 1320, t + .06, .003, .2, .3, o); break;
      case 'force': this.noise(t, .004, .5, .5, 'lowpass', 2400, .8, o, 200); this.osc('sawtooth', 62, t, .005, .42, .9, o, 47); this.osc('square', 233, t, .005, .1, .7, o, 185); this.osc('square', 247, t, .005, .1, .7, o, 196); break;
      case 'shared': [0, 4, 7, 11, 14].forEach((k, i) => this.pluck(62 + k, t + i * .07, .24, o)); this.swell([50, 57, 62, 66], t, .2, 1.4, this.rev, 1400); break;
      case 'thrown': this.osc('sawtooth', 420, t, .005, .16, .5, o, 70); this.noise(t, .005, .35, .3, 'bandpass', 900, .8, o, 250); break;
      case 'step': this.noise(t, .003, .07 * v, .06, 'lowpass', 900 + q * 500, .6, this.sfx); break;
      case 'clank': this.thump(t, .3 * v, 82); this.noise(t, .002, .11 * v, .09, 'bandpass', 520 + q * 160, 2.4, o); break;
      case 'leap': this.noise(t, .01, .11, .2, 'bandpass', 900, .9, o, 2100); break;
      case 'leap2': this.noise(t, .01, .13, .25, 'bandpass', 1300, .9, o, 3400); this.pluck(81, t, .1, o); break;
      case 'land': this.thump(t, .24 * v, 95); this.noise(t, .003, .1 * v, .1, 'lowpass', 700, .6, this.sfx); break;
      case 'smash': this.thump(t, 1 * v, 84, o); this.noise(t, .003, .6 * v, .5, 'lowpass', 1900, .6, o, 160); this.noise(t + .04, .004, .2 * v, .35, 'bandpass', 2600, 1.4, o, 700); break;
      case 'flap': this.noise(t, .03, .22 * v, .22, 'bandpass', 420, .8, o, 200); break;
      case 'core': [74, 78, 81, 86].forEach((m, i) => this.pluck(m, t + i * .09, .26, o)); this.osc('sine', hz(38), t, .02, .3, 1.4, o); break;
      case 'set': [50, 57, 62, 69, 74].forEach((m, i) => this.pluck(m, t + i * .06, .28, o)); this.choir([62, 66, 69], t, .4, 1.4, this.rev); this.thump(t, .7, 70, o); break;
      case 'ring': [81, 85, 88].forEach((m, i) => this.pluck(m, t + i * .045, .16 * v, o)); break;
      case 'bump': this.thump(t, .7, 120, o); this.noise(t, .003, .4, .22, 'bandpass', 1200, .8, o, 400); break;
      case 'shot': this.noise(t, .001, 1.1 * v, .16, 'highpass', 900, .5, o); this.noise(t, .002, .9 * v, 1.3, 'lowpass', 1500, .6, o, 90); this.thump(t, 1 * v, 150, o); break;
      case 'hit': this.noise(t, .001, .9, .35, 'bandpass', 2300, .8, o, 300); this.osc('sawtooth', 900, t, .002, .28, .7, o, 60); this.thump(t, 1, 100, o); break;
      case 'splash': this.noise(t, .01, .9, 1.5, 'lowpass', 3200, .5, o, 180); this.thump(t, .8, 80, o); break;
      case 'boom': this.thump(t, 1 * v, 48, o); this.osc('sine', 34, t, .01, .5 * v, .9, this.sfx, 24); this.noise(t, .01, .28 * v, .55, 'lowpass', 420, .6, o, 90); break;
      case 'gate': this.osc('sine', 55, t, 1.2, .5, 3.5, o, 220); this.swell([50, 57, 62, 69, 74], t, .5, 3, this.rev, 2600); this.noise(t, 1.5, .25, 2, 'bandpass', 300, 1, o, 3000); break;
      case 'keeper': this.pluck(86, t, .09 * v, o); this.pluck(83, t + .14, .08 * v, o); break;
      case 'whale': this.osc('sine', 92, t, .5, .3, 2.4, [this.sfx, this.rev], 61); this.osc('sine', 138, t + .3, .5, .13, 2.2, [this.sfx, this.rev], 92); break;
      case 'eyes': this.swell([38, 45, 50], t, .5, .6, this.sfx, 2200); this.osc('square', 73, t, .01, .12, 1.4, o); break;
      case 'click': this.osc('sine', 1100, t, .002, .12, .05, this.sfx); break;
      case 'bolt': this.noise(t, .001, .16, .04, 'bandpass', 2200, 3, this.sfx); this.noise(t + .16, .001, .2, .05, 'bandpass', 1500, 3, this.sfx); break;
      case 'stone': this.noise(t, .3, .5 * v, 1.6, 'lowpass', 260, .8, o, 120); this.osc('sine', 40, t, .3, .4 * v, 1.6, this.sfx, 30); break;
    }
  }
}
