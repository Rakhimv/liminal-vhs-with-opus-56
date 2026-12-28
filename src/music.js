// One track for the whole room: whoever pressed the key shares the position every 2 s.
import { sendRaw, online } from './net.js';
let el, want = 0, vol = 0, lead = false, next = 0; const MAX = 0.55, UP = 7, DOWN = 3;
const get = () => { if (!el) { el = new Audio(); if (online) fetch('music.mp3').then(r => { if (!r.ok) throw 0; return r.blob(); }).then(b => { el.src = URL.createObjectURL(b); if (want) el.play().catch(() => {}); }).catch(() => { el = null; want = 0; }); else el.src = encodeURI('aurora.heaven - 3 AM.mp3'); el.loop = true; el.volume = 0; el.preload = 'auto'; } return el; };
const tell = () => { const f = new Float32Array([0, want, el.currentTime]); new Uint32Array(f.buffer)[0] = 3; sendRaw(f); };
const start = t => { const a = get(); if (a.paused && a.src) { a.currentTime = t; a.play().catch(() => {}); } want = 1; };
export const preloadMusic = () => { get(); }; // whole file as a blob: the host serves no ranges, so a stream could not seek
export function toggleMusic() { if (want) want = 0; else start(vol > 0 ? get().currentTime : 0); lead = !!want; next = performance.now() + 500; tell(); }
export function onMusic(f) { lead = false; if (!f[1]) { want = 0; return; } const a = get(); if (!want) start(f[2]); if (a.readyState > 1 && Math.abs(a.currentTime - f[2]) > 0.45) a.currentTime = f[2] + 0.06; }
export function musicTick(dt, now, duck) { if (!el) return; vol = want ? (el.paused ? vol : Math.min(1, vol + dt / UP)) : Math.max(0, vol - dt / DOWN); el.volume = MAX * vol * vol * duck; if (!want && vol === 0 && !el.paused) el.pause(); if (lead && want && now > next) { next = now + 2000; tell(); } }
export const musicState = () => ({ want, vol: el ? el.volume : 0, t: el ? el.currentTime : 0, playing: !!el && !el.paused, error: el && el.error && el.error.message });
