// Real body physics: 13 mass points, bones as rigid rods, joint limits, gravity, ground friction. Position-based Verlet at 240 Hz.
// The player who falls simulates the body; everybody else receives the 13 points and poses the suit from them.
export const PTS = ['hipL', 'hipR', 'shL', 'shR', 'head', 'elL', 'elR', 'haL', 'haR', 'knL', 'knR', 'ftL', 'ftR'];
const R = [.12, .12, .13, .13, .14, .06, .06, .06, .06, .07, .07, .06, .06], IM = [.9, .9, .8, .8, 1.8, 3.5, 3.5, 5, 5, 1.8, 1.8, 3, 3];
const RODS = [[0, 1], [2, 3], [0, 2], [1, 3], [0, 3], [1, 2], [4, 2], [4, 3], [2, 5], [5, 7], [3, 6], [6, 8], [0, 9], [9, 11], [1, 10], [10, 12]];
const MIN = [[0, 11, .42], [1, 12, .42], [2, 7, .26], [3, 8, .26], [4, 0, .56], [4, 1, .56], [9, 10, .15], [11, 12, .14], [2, 9, .42], [3, 10, .42], [7, 0, .2], [8, 1, .2], [5, 0, .22], [6, 1, .22]];
const H = 1 / 240;
export class Ragdoll {
  constructor(pts, v, ground, collide) { this.p = Float64Array.from(pts); this.q = new Float64Array(39); this.t = 0; this.acc = 0; this.still = 0; this.ground = ground; this.collide = collide; this.impact = 0; for (let i = 0; i < 13; i++) this.setV(i, ...v); const p = this.p, d = (a, b) => Math.hypot(p[a * 3] - p[b * 3], p[a * 3 + 1] - p[b * 3 + 1], p[a * 3 + 2] - p[b * 3 + 2]); this.len = RODS.map(([a, b]) => d(a, b)); }
  setV(i, x, y, z) { const k = i * 3; this.q[k] = this.p[k] - x * H; this.q[k + 1] = this.p[k + 1] - y * H; this.q[k + 2] = this.p[k + 2] - z * H; }
  push(i, x, y, z) { const k = i * 3; this.q[k] -= x * H; this.q[k + 1] -= y * H; this.q[k + 2] -= z * H; } // add velocity, m/s
  near(x, y, z) { let b = 0, bd = 1e9; for (let i = 0; i < 13; i++) { const d = Math.hypot(this.p[i * 3] - x, this.p[i * 3 + 1] - y, this.p[i * 3 + 2] - z); if (d < bd) { bd = d; b = i; } } return b; }
  mid(a, b) { const p = this.p; return [0, 1, 2].map(k => (p[a * 3 + k] + p[b * 3 + k]) / 2); }
  rod(a, b, L, min) { const p = this.p, A = a * 3, B = b * 3, x = p[B] - p[A], y = p[B + 1] - p[A + 1], z = p[B + 2] - p[A + 2], d = Math.hypot(x, y, z) || 1e-6; if (min && d >= L) return; const k = (d - L) / d / (IM[a] + IM[b]), u = k * IM[a], w = k * IM[b]; p[A] += x * u; p[A + 1] += y * u; p[A + 2] += z * u; p[B] -= x * w; p[B + 1] -= y * w; p[B + 2] -= z * w; }
  // knees bend forward only, elbows backward only; mass-weighted, so momentum is conserved
  hinge(a, m, b, s) { const p = this.p, u = this.mid(2, 3).map((v, i) => v - (p[i] + p[3 + i]) / 2), r = [p[3] - p[0], p[4] - p[1], p[5] - p[2]], f = [u[1] * r[2] - u[2] * r[1], u[2] * r[0] - u[0] * r[2], u[0] * r[1] - u[1] * r[0]], l = Math.hypot(...f) || 1; let d = 0; for (let k = 0; k < 3; k++) { f[k] *= s / l; d += (p[m * 3 + k] - (p[a * 3 + k] + p[b * 3 + k]) / 2) * f[k]; } if (d < 0) { const l = 0.5 * d / (IM[m] + (IM[a] + IM[b]) / 4); for (let k = 0; k < 3; k++) { p[m * 3 + k] -= f[k] * l * IM[m]; p[a * 3 + k] += f[k] * l * IM[a] / 2; p[b * 3 + k] += f[k] * l * IM[b] / 2; } } }
  step(dt, movers = []) { this.t += dt; this.acc = Math.min(0.05, this.acc + dt); const { p, q } = this; let sp = 0; this.impact = 0;
    while (this.acc >= H) { this.acc -= H;
      for (let i = 0; i < 39; i++) { const v = (p[i] - q[i]) * 0.9992; q[i] = p[i]; p[i] += v - (i % 3 === 1 ? 9.81 * H * H : 0); }
      for (let n = 0; n < 6; n++) { RODS.forEach(([a, b], i) => this.rod(a, b, this.len[i])); for (const [a, b, l] of MIN) this.rod(a, b, l, true); this.hinge(0, 9, 11, 1); this.hinge(1, 10, 12, 1); this.hinge(2, 5, 7, -1); this.hinge(3, 6, 8, -1); }
      for (let i = 0; i < 13; i++) { const k = i * 3, o = { x: p[k], y: p[k + 1], z: p[k + 2] }; this.collide(o, R[i]); p[k] = o.x; p[k + 2] = o.z;
        for (const m of movers) { const dx = p[k] - m.x, dz = p[k + 2] - m.z, d = Math.hypot(dx, dz), r = 0.24 + R[i]; if (d < r && d > 1e-4 && p[k + 1] < m.y + 1.7 && p[k + 1] > m.y - 0.2) { p[k] += dx / d * (r - d) * 0.5; p[k + 2] += dz / d * (r - d) * 0.5; } }
        const g = this.ground(p[k], p[k + 2], p[k + 1] - R[i]) + R[i]; if (p[k + 1] < g) { const vy = (q[k + 1] - p[k + 1]) / H; if (vy > this.impact) this.impact = vy; p[k + 1] = g; q[k + 1] = g + Math.min(0, (q[k + 1] - g)) * 0.1; const f = 1 - 14 * H; q[k] = p[k] - (p[k] - q[k]) * f; q[k + 2] = p[k + 2] - (p[k + 2] - q[k + 2]) * f; } } }
    for (let i = 0; i < 6; i++) sp = Math.max(sp, Math.abs(p[i] - q[i]) / H); this.still = sp < 0.35 ? this.still + dt : 0; }
  get done() { return (this.t > 1.3 && this.still > 0.35) || this.t > 5; }
}
