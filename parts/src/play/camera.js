// The camera. Its up follows your feet, a moment later, so walking up a wall feels like walking.
import { V3, Quat, clamp, damp, flat } from '../engine/math.js';

const _a = new V3(), _b = new V3(), _q = new Quat(), _q2 = new Quat(), R = Math.random;
export class Eye {
  constructor(cam, w) { this.cam = cam; this.w = w; this.up = new V3(0, 1, 0); this.dir = new V3(0, 0, -1); this.pitch = .07; this.d = 12; this.at = new V3(); this.f = new V3(0, 0, -1); this.shake = 0; this.zoom = 1; this.lag = new V3(); }
  turn(x, y) { this.dir.applyAxisAngle(this.up, -x); this.pitch = clamp(this.pitch + y, -1.2, 1.38); }
  lean(up, k) { _q.setFromUnitVectors(this.up, up); _q2.identity().slerp(_q, k); this.up.applyQuaternion(_q2).normalize(); this.dir.applyQuaternion(_q2); flat(this.dir, this.up); if (this.dir.lengthSq() < 1e-4) this.dir.set(1, 0, 0); this.dir.normalize(); }
  update(dt, p, up, size, far) {
    this.lean(up, 1 - Math.exp(-3.4 * dt)); this.at.lerp(_a.copy(p).addScaledVector(this.up, 2.1 + size * 1.05), 1 - Math.exp(-(far ? 9 : 20) * dt)); const c = Math.cos(this.pitch), s = Math.sin(this.pitch); this.f.copy(this.dir).multiplyScalar(c).addScaledVector(this.up, -s); const want = (7.2 + size * 2.9) * this.zoom, t = this.w.ray(this.at, _b.copy(this.f).negate(), want, .45); this.d = t < this.d ? damp(this.d, t, 22, dt) : damp(this.d, t, 4, dt); const C = this.cam; C.position.copy(this.at).addScaledVector(this.f, -Math.max(this.d, 1.1)); if (this.shake > .002) { C.position.x += (R() - .5) * this.shake; C.position.y += (R() - .5) * this.shake; C.position.z += (R() - .5) * this.shake; this.shake = damp(this.shake, 0, 6, dt); } C.up.copy(this.up); C.lookAt(_b.copy(this.at).addScaledVector(this.f, 30)); C.updateMatrixWorld();
  }
}
