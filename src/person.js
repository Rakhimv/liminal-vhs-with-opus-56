import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import suitUrl from '../assets/suit.glb';
// Hazmat suit: "ASYNC Hazmat Suit" by d3athytears, CC BY 4.0, sketchfab.com/3d-models/async-hazmat-suit-c71072fd19544c3f8c611bbf17e69e6c
// The model has no clips, the gait below is computed. Every delta is given in the figure's own axes (forward -Z, right +X).
const suit = new GLTFLoader().parseAsync(Uint8Array.from(atob(suitUrl.split(',')[1]), c => c.charCodeAt(0)).buffer, '').then(g => {
  g.scene.traverse(o => { if (o.isMesh) { const m = o.material.map; if (m && m.channel === 1 && o.geometry.attributes.uv1) o.geometry.setAttribute('uv', o.geometry.attributes.uv1); } }); return g.scene; });
const BONES = { hips: 'pelvis', torso: 'spine_01', head: 'head', thighL: 'thigh_l', shinL: 'calf_l', footL: 'foot_l', thighR: 'thigh_r', shinR: 'calf_r', footR: 'foot_r', upperL: 'upperarm_l', foreL: 'lowerarm_l', upperR: 'upperarm_r', foreR: 'lowerarm_r', handL: 'hand_l', handR: 'hand_r' };
const JOINT = ['thighL', 'thighR', 'upperL', 'upperR', 'head', 'foreL', 'foreR', 'handL', 'handR', 'shinL', 'shinR', 'footL', 'footR']; // same order as ragdoll PTS
const V = () => new T.Vector3(), Q = () => new T.Quaternion(), mat4 = new T.Matrix4();
const q = new T.Quaternion(), e = new T.Euler();
let mats = null; const material = (makeMat, m) => (mats ||= new Map()).get(m) || (mats.set(m, makeMat(m.map)), mats.get(m));
export class Person {
  constructor(id, makeMat) {
    this.group = new T.Group(); this.bones = null; this.phase = 0; this.amt = 0; this.run = 0; this.air = 0; this.body = null; this.x = this.z = null; this.gone = false; this.act = 0; this.actT = 0; this.rag = false; this.back = 0; this.own = false;
    suit.then(src => { if (this.gone) return; const m = this.model = new T.Group(); m.rotation.y = Math.PI; m.scale.setScalar(1.06); m.add(clone(src));
      const inv = new T.Quaternion(), all = []; m.updateMatrixWorld(true); m.traverse(o => { if (o.isMesh) { o.material = material(makeMat, o.material); o.frustumCulled = false; } all.push(o); }); this.bones = {};
      for (const k in BONES) { const b = all.find(o => o.name.replace(/_\d+$/, '') === BONES[k]); if (!b) throw new Error('bone ' + BONES[k]); const p = b.parent.getWorldQuaternion(new T.Quaternion()); this.bones[k] = { b, p, i: inv.copy(p).invert().clone(), rest: b.quaternion.clone() }; }
      // rest directions of the limbs in the figure's axes, for posing from physics points
      const at = k => this.bones[k].b.getWorldPosition(V()); this.dir = {}; for (const [a, b] of [['thighL', 'shinL'], ['shinL', 'footL'], ['thighR', 'shinR'], ['shinR', 'footR'], ['upperL', 'foreL'], ['foreL', 'handL'], ['upperR', 'foreR'], ['foreR', 'handR']]) this.dir[a] = at(b).sub(at(a)).normalize(); this.pelvisY = at('hips').y;
      this.group.add(m); if (this.own) this.bones.head.b.scale.setScalar(0.001); });
  }
  turn(k, x, y = 0, z = 0, order = 'XYZ') { const o = this.bones[k]; q.setFromEuler(e.set(x, y, z, order)); o.b.quaternion.copy(o.i).multiply(q).multiply(o.p).multiply(o.rest); }
  points() { if (!this.bones) return null; this.group.updateMatrixWorld(true); const o = [], v = V(); JOINT.forEach((k, i) => { this.bones[k].b.getWorldPosition(v); if (i === 4) v.addScaledVector(V().set(0, 1, 0), 0.16); o.push(v.x, v.y, v.z); }); return o; }
  hit(type) { this.act = type; this.actT = 0; }
  save() { this.from = { p: this.group.position.clone(), g: this.group.quaternion.clone(), y: this.model.position.y, b: Object.values(this.bones).map(o => o.b.quaternion.clone()) }; }
  pose(P) { // 13 world points -> bones
    if (!this.bones) return; this.rag = true; const p = i => new T.Vector3(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]), h = p(0).add(p(1)).multiplyScalar(0.5), sh = p(2).add(p(3)).multiplyScalar(0.5), up = sh.clone().sub(h);
    const basis = (x, y) => { y = y.clone().normalize(); x = x.clone().addScaledVector(y, -x.dot(y)).normalize(); return Q().setFromRotationMatrix(mat4.makeBasis(x, y, V().crossVectors(x, y))); }, set = (k, par, w) => { const o = this.bones[k]; o.b.quaternion.copy(o.i).multiply(par.clone().invert()).multiply(w).multiply(o.p).multiply(o.rest); return w; };
    this.group.quaternion.identity(); this.group.position.set(h.x, h.y - this.pelvisY + 0.03, h.z); this.model.position.y = 0; const hr = p(1).sub(p(0)), sr = p(3).sub(p(2)), hips = set('hips', Q(), basis(hr, up)), torso = set('torso', hips, basis(sr, up)); set('head', torso, basis(sr, p(4).sub(sh)));
    const limb = (k, par, a, b) => set(k, par, Q().setFromUnitVectors(this.dir[k].clone().applyQuaternion(par), p(b).sub(p(a)).normalize()).multiply(par)); limb('foreL', limb('upperL', torso, 2, 5), 5, 7); limb('foreR', limb('upperR', torso, 3, 6), 6, 8); for (const [t, s, f, a, b, c] of [['thighL', 'shinL', 'footL', 0, 9, 11], ['thighR', 'shinR', 'footR', 1, 10, 12]]) { const w = limb(s, limb(t, hips, a, b), b, c); set(f, w, w.clone()); }
  }
  update(s, dt) { if (this.rag && this.bones) { this.rag = false; this.save(); this.back = 1; this.body = null; this.v = 0; } // returns true when a foot lands
    const d = this.x === null ? 0 : Math.hypot(s.x - this.x, s.z - this.z), v = Math.min(9, d / dt); this.x = s.x; this.z = s.z; const ease = k => 1 - Math.exp(-dt * k); this.v = (this.v || 0) + (v - (this.v || 0)) * ease(12);
    const move = Math.min(1, this.v / 2.2), run = Math.min(1, Math.max(0, (this.v - 3.8) / 3)); this.amt += (move - this.amt) * ease(10); this.run += (run - this.run) * ease(8); this.air += ((s.flags & 1 ? 0 : 1) - this.air) * ease(14);
    const old = this.phase; this.phase += dt * this.v / (1.55 + 0.85 * this.run) * Math.PI; const a = this.amt, r = this.run, ph = this.phase, air = this.air;
    if (this.body === null) this.body = s.yaw; let off = Math.atan2(Math.sin(s.yaw - this.body), Math.cos(s.yaw - this.body)); this.body += off * ease(a > 0.2 ? 9 : 0) + Math.sign(off) * Math.max(0, Math.abs(off) - 0.8); off = Math.atan2(Math.sin(s.yaw - this.body), Math.cos(s.yaw - this.body));
    this.group.position.set(s.x, s.y, s.z); this.group.rotation.y = -this.body;
    if (this.bones) { const lean = -0.05 * a - 0.17 * r, t = performance.now() * 0.0016;
      this.model.position.y = -0.035 * a - 0.03 * r + Math.abs(Math.cos(ph)) * 0.045 * a * (1 + r * 0.6);
      this.turn('hips', lean, Math.sin(ph) * 0.09 * a); this.turn('torso', -0.02 + Math.sin(t) * 0.012 * (1 - a), -Math.sin(ph) * 0.2 * a);
      ['L', 'R'].forEach((k, i) => { const p = ph + i * Math.PI, sw = Math.sin(p), sd = i ? 1 : -1, th = (sw * (0.46 + 0.32 * r) + 0.10 + 0.16 * r) * a * (1 - air) + air * (i ? 0.75 : 0.15), kn = -((0.12 + Math.max(0, Math.cos(p)) * (0.85 + 0.75 * r)) * a * (1 - air) + air * 0.9);
        this.turn('thigh' + k, th - lean, 0, -sd * 0.06); this.turn('shin' + k, kn); this.turn('foot' + k, Math.max(-0.4, Math.min(0.5, -(th + kn) * 0.7)));
        this.turn('upper' + k, -sw * (0.42 + 0.45 * r) * a + 0.03, 0, sd * (-0.2 + 0.05 * r + 0.5 * air)); this.turn('fore' + k, 0.12 + a * 0.16 + r * 0.85, 0, -sd * 0.12); });
      if (this.act) { const t = this.actT += dt; if (this.act === 1) { const k = t < 0.1 ? t / 0.1 : Math.max(0, 1 - (t - 0.16) / 0.26), e = Math.min(1, k); this.turn('torso', this.own ? 0.1 : -0.12 * e, 0.45 * e); this.turn('upperR', 0.6 + (this.own ? 0.92 : 1.05) * e + s.pitch * e, 0, 0.1 - 0.35 * e); this.turn('foreR', 1.9 * (1 - e) + 0.12); if (t > 0.42) this.act = 0; }
        else { const e = Math.sin(Math.min(1, t / 0.5) * Math.PI), w = Math.min(1, t / 0.32); this.turn('torso', 0.22 * e, -0.3 * e); this.turn('thighR', 0.95 * e, 0, 0.55 * e - 1.0 * w * e); this.turn('shinR', -0.25 * e); this.turn('shinL', -0.35 * e); this.turn('thighL', 0.18 * e); if (t > 0.5) this.act = 0; } }
      this.turn('head', s.pitch * 0.7 + 0.05 * a + 0.15 * r, -off, 0, 'YXZ'); }
    if (this.back > 0 && this.bones) { this.back = Math.max(0, this.back - dt / 0.6); const k = this.back * this.back * (3 - 2 * this.back), f = this.from; this.group.position.lerp(f.p, k); this.group.quaternion.slerp(f.g, k); this.model.position.y += (f.y - this.model.position.y) * k; Object.values(this.bones).forEach((o, i) => o.b.quaternion.slerp(f.b[i], k)); }
    return a > 0.3 && air < 0.4 && Math.floor(old / Math.PI) !== Math.floor(ph / Math.PI);
  }
  dispose() { this.gone = true; this.group.traverse(o => { if (o.isSkinnedMesh) o.skeleton.dispose(); }); } // geometry and materials are shared
}
