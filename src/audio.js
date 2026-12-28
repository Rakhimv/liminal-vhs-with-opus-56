// Wind bed and grass footsteps are cut from the reference recording; cicadas and birds are synthesised on top.
import stepsUrl from '../assets/steps.wav';
import windUrl from '../assets/wind.wav';
const WALK = 12, RUN = 8, SLOT = 0.36; // clips in steps.wav, seconds each
let ctx, out, steps, rush, noiseBuf, last = -1;
const bytes = u => Uint8Array.from(atob(u.split(',')[1]), c => c.charCodeAt(0)).buffer;
export function startAudio() {
  if (ctx) { ctx.resume(); return; }
  ctx = new AudioContext({ sampleRate: 48000 }); out = ctx.createGain(); out.gain.value = 1; const lim = ctx.createDynamicsCompressor(); lim.threshold.value = -8; out.connect(lim).connect(ctx.destination);
  ctx.decodeAudioData(bytes(stepsUrl)).then(b => { steps = b; });
  ctx.decodeAudioData(bytes(windUrl)).then(b => { const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = b; s.loop = true; g.gain.value = 0.30; s.connect(g).connect(out); s.start();
    // the recording gets ~9 dB more rumble while sprinting: air rushing past
    const r = ctx.createBufferSource(); r.buffer = b; r.loop = true; r.playbackRate.value = 1.27; rush = ctx.createGain(); rush.gain.value = 0; r.connect(rush).connect(out); r.start(0, 3.1); });
  const n = ctx.sampleRate * 4, noise = ctx.createBuffer(1, n, ctx.sampleRate), d = noise.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  const c = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), o = ctx.createOscillator(), og = ctx.createGain(); c.buffer = noiseBuf = noise; c.loop = true; f.type = 'bandpass'; f.frequency.value = 8900; f.Q.value = 9; g.gain.value = 0.008; o.frequency.value = 0.03; og.gain.value = 0.006; o.connect(og).connect(g.gain); o.start(); c.connect(f).connect(g).connect(out); c.start();
  const bird = () => { if (ctx.state === 'running') { const t0 = ctx.currentTime, f = 2800 + Math.random() * 2200, k = 2 + (Math.random() * 5 | 0), pan = ctx.createStereoPanner(); pan.pan.value = Math.random() * 1.6 - 0.8; pan.connect(out);
    for (let i = 0; i < k; i++) { const o = ctx.createOscillator(), g = ctx.createGain(), t = t0 + i * (0.11 + Math.random() * 0.05); o.frequency.setValueAtTime(f * 1.15, t); o.frequency.exponentialRampToValueAtTime(f * 0.8, t + 0.07); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.005, t + 0.015); g.gain.exponentialRampToValueAtTime(1e-5, t + 0.09); o.connect(g).connect(pan); o.start(t); o.stop(t + 0.1); } }
    setTimeout(bird, 5000 + Math.random() * 14000); };
  setTimeout(bird, 3000);
}
export function pauseAudio() { ctx && ctx.suspend(); }
export function setRush(v) { if (rush) rush.gain.setTargetAtTime(v * 0.62, ctx.currentTime, 0.25); }
// vol/pan are used for other players
export function step(run, vol = 1, pan = 0, rate = 1) {
  if (!steps || ctx.state !== 'running' || vol < 0.01) return; let i; do i = run ? WALK + (Math.random() * RUN | 0) : Math.random() * WALK | 0; while (i === last); last = i;
  const s = ctx.createBufferSource(), g = ctx.createGain(), p = ctx.createStereoPanner(); s.buffer = steps; s.playbackRate.value = (0.94 + Math.random() * 0.12) * rate; g.gain.value = vol * (run ? 0.55 : 0.26) * (0.8 + Math.random() * 0.4); p.pan.value = pan; s.connect(g).connect(p).connect(out); s.start(0, i * SLOT, SLOT - 0.005);
}
export const audio = { get ctx() { return ctx; }, get out() { return out; }, get noise() { return noiseBuf; } };
const env = (g, t, pts) => { g.gain.setValueAtTime(1e-4, t); for (const [d, v] of pts) g.gain.exponentialRampToValueAtTime(Math.max(1e-4, v), t + d); };
const curve = Float32Array.from({ length: 257 }, (_, i) => Math.tanh((i - 128) / 128 * 5));
let tv, beast, beat = 0;
const hum = (f, q, type) => { const s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain(), p = ctx.createStereoPanner(); s.buffer = noiseBuf; s.loop = true; b.type = type; b.frequency.value = f; b.Q.value = q; g.gain.value = 0; s.connect(b).connect(g).connect(p).connect(out); s.start(); return { g, p, b }; };
export function setTv(r, pan) { if (!noiseBuf || ctx.state !== 'running') return; tv ||= hum(3200, 0.4, 'bandpass'); const t = ctx.currentTime; tv.g.gain.setTargetAtTime(r > 40 ? 0 : 0.12 / (1 + r * r * 0.12), t, 0.1); tv.p.pan.setTargetAtTime(pan, t, 0.05); }
// distorted voice: detuned saws through a moving formant
function voice(dur, f0, f1, vol, pan, form) { if (!ctx || ctx.state !== 'running') return; const t = ctx.currentTime, sh = ctx.createWaveShaper(), b = ctx.createBiquadFilter(), g = ctx.createGain(), p = ctx.createStereoPanner(); sh.curve = curve; b.type = 'bandpass'; b.Q.value = 1.6; b.frequency.setValueAtTime(form[0], t); b.frequency.linearRampToValueAtTime(form[1], t + dur * 0.35); b.frequency.linearRampToValueAtTime(form[2], t + dur); p.pan.value = pan; env(g, t, [[dur * 0.12, vol], [dur * 0.6, vol * 0.8], [dur, 1e-4]]);
  for (const k of [1, 1.013, 1.49, 2.04]) { const o = ctx.createOscillator(), l = ctx.createOscillator(), lg = ctx.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f0 * k, t); o.frequency.exponentialRampToValueAtTime(f1 * k, t + dur); l.frequency.value = 17 + k * 5; lg.gain.value = f0 * 0.09; l.connect(lg).connect(o.frequency); o.connect(sh); o.start(t); l.start(t); o.stop(t + dur); l.stop(t + dur); } sh.connect(b).connect(g).connect(p).connect(out); }
export function thud(kind, vol, pan) { // 0 whoosh, 1 fist, 2 body hits the ground
  if (!noiseBuf || ctx.state !== 'running' || vol < 0.01) return; const t = ctx.currentTime, s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain(), p = ctx.createStereoPanner(), L = [0.2, 0.12, 0.28][kind]; p.pan.value = pan; s.buffer = noiseBuf; b.type = kind ? 'lowpass' : 'bandpass'; b.frequency.setValueAtTime([500, 1900, 700][kind], t); b.frequency.exponentialRampToValueAtTime([1500, 160, 70][kind], t + L); env(g, t, [[kind ? 0.004 : 0.09, vol * [0.12, 0.8, 0.7][kind]], [L, 1e-4]]); s.connect(b).connect(g).connect(p).connect(out); s.start(t, Math.random() * 3); s.stop(t + L);
  if (kind) { const o = ctx.createOscillator(), h = ctx.createGain(); o.frequency.setValueAtTime(kind === 1 ? 150 : 95, t); o.frequency.exponentialRampToValueAtTime(42, t + L); env(h, t, [[0.004, vol * 0.7], [L, 1e-4]]); o.connect(h).connect(p); o.start(t); o.stop(t + L); } }
export const howl = pan => voice(3.4, 150, 62, 0.5, pan, [300, 900, 260]);
export const scream = () => { voice(0.8, 420, 700, 0.9, 0, [900, 2400, 1500]); voice(0.8, 70, 45, 0.9, 0, [200, 300, 120]); };
export function warp() { if (!noiseBuf || ctx.state !== 'running') return; const t = ctx.currentTime, s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noiseBuf; b.type = 'lowpass'; b.frequency.setValueAtTime(5000, t); b.frequency.exponentialRampToValueAtTime(90, t + 0.6); env(g, t, [[0.02, 0.4], [0.7, 1e-4]]); s.connect(b).connect(g).connect(out); s.start(t); s.stop(t + 0.7); }
export function setBeast(r, pan, dt) { // r = distance, Infinity when it is gone
  if (!noiseBuf || ctx.state !== 'running') return; if (!beast) { if (r === Infinity) return; beast = hum(110, 3, 'lowpass'); } const t = ctx.currentTime, k = r === Infinity ? 0 : 1 / (1 + (r / 14) ** 2); beast.g.gain.setTargetAtTime(k * 1.3 * (0.8 + Math.random() * 0.4), t, 0.06); beast.b.frequency.setTargetAtTime(90 + 160 * k, t, 0.1); beast.p.pan.setTargetAtTime(pan, t, 0.05);
  if (r < 60 && (beat -= dt) <= 0) { beat = 0.42 + r / 110; for (const [d, v] of [[0, 0.5], [0.16, 0.32]]) { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(70, t + d); o.frequency.exponentialRampToValueAtTime(38, t + d + 0.12); g.gain.setValueAtTime(1e-4, t + d); g.gain.exponentialRampToValueAtTime(v * (1 - r / 70), t + d + 0.015); g.gain.exponentialRampToValueAtTime(1e-4, t + d + 0.2); o.connect(g).connect(out); o.start(t + d); o.stop(t + d + 0.22); } }
}
const NOTE = [0, 4, 7, 9, 12, 16, 19, 24];
export function chime(i) { if (!ctx || ctx.state !== 'running') return; const t = ctx.currentTime, f = 392 * 2 ** (NOTE[i % 8] / 12); for (const [k, v, d] of [[1, 0.16, 1.8], [2.01, 0.07, 1.1], [3.98, 0.03, 0.5]]) { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = f * k; env(g, t, [[0.008, v], [d, 1e-4]]); o.connect(g).connect(out); o.start(t); o.stop(t + d); } }
export function rumble(dur) { if (!noiseBuf || ctx.state !== 'running') return; const t = ctx.currentTime, s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noiseBuf; s.loop = true; b.type = 'lowpass'; b.frequency.setValueAtTime(70, t); b.frequency.linearRampToValueAtTime(240, t + dur * 0.7); env(g, t, [[dur * 0.3, 0.7], [dur * 0.8, 0.6], [dur, 1e-4]]); s.connect(b).connect(g).connect(out); s.start(t); s.stop(t + dur); NOTE.forEach((_, i) => setTimeout(() => chime(i), i * dur * 110)); }

export function quack(vol, pan) { if (!ctx || ctx.state !== 'running' || vol < 0.02) return; for (let i = 0, n = 1 + (Math.random() * 2 | 0); i < n; i++) { const t = ctx.currentTime + i * 0.19, o = ctx.createOscillator(), b = ctx.createBiquadFilter(), g = ctx.createGain(), p = ctx.createStereoPanner(), f = 330 + Math.random() * 40; o.type = 'sawtooth'; o.frequency.setValueAtTime(f, t); o.frequency.linearRampToValueAtTime(f * 1.12, t + 0.03); o.frequency.linearRampToValueAtTime(f * 0.72, t + 0.15); b.type = 'bandpass'; b.Q.value = 3.2; b.frequency.setValueAtTime(900, t); b.frequency.linearRampToValueAtTime(1700, t + 0.04); b.frequency.linearRampToValueAtTime(1000, t + 0.15); p.pan.value = pan; env(g, t, [[0.012, vol * 0.5], [0.09, vol * 0.4], [0.16, 1e-4]]); o.connect(b).connect(g).connect(p).connect(out); o.start(t); o.stop(t + 0.17); } }
