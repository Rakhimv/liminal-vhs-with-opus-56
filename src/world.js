// Scene layout recovered from the reference video (metres, eye height 1.65).
import W from './world.json';
export { W };
export const EYE = 1.65, FOCAL = W.f / 1080, LENS_K = W.k; // focal length in screen heights, barrel distortion
export const HUT = { x: 45, z: 103, yaw: -0.80, w: 5.5, h: 5, len: 19, wall: 1.05 }; // yaw = azimuth of the long axis, x/z = middle of the doorway
export const PILLAR = { w: 1.25, yaw: 0.68 };
export const CHAIR = { x: W.pts.K[0], z: W.pts.K[2], yaw: 1.72, s: 1.6 };
export const DIRT = [[-9.1, 19.1, 2.6]];
const B = W.base;
export function height(x, z) {
  const e = Math.exp(-(x * x + z * z) / 3600) * 0.01;
  let h = B[0] + (B[1] * x + B[2] * z) * e;
  for (const [cx, cz, a, s] of W.hills) { const q = ((x - cx) ** 2 + (z - cz) ** 2) / (2 * s * s); if (q < 14) h += a * Math.exp(-q); }
  for (const [cx, cz, a] of W.corr) { const q = ((x - cx) ** 2 + (z - cz) ** 2) / 72; if (q < 12) h += a * Math.exp(-q); }
  return h;
}
