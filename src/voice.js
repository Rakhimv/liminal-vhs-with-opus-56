// Voice: Opus over the room's WebSocket (no TURN needed), only while someone speaks; volume, pan and hiss follow the distance.
import { audio } from './audio.js';
let stream = null, asked = false, enc = null, muted = false, live = false, hold = 0, ts = 0, prev = null, sendFn = null; const from = new Map();
export const stats = { sent: 0, got: 0 };
export const supported = () => !!(window.AudioEncoder && window.AudioDecoder && navigator.mediaDevices);
export async function needsPrompt() { if (asked || !supported()) return false; try { return (await navigator.permissions.query({ name: 'microphone' })).state === 'prompt'; } catch { return true; } }
// Opening a Bluetooth headset's microphone switches the whole headset to phone-call quality, so prefer any wired or built-in one
const BT = /bluetooth|hands-?free|airpods|buds|\bW[HF]-/i, FAKE = /stereo mix|стерео ?микшер|virtual|cable|voicemeeter/i, INNER = /array|набор микрофонов|built-?in|internal|встроенн|smart sound|realtek|macbook/i;
async function pickMic() {
  const md = navigator.mediaDevices, get = id => md.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1, ...(id && { deviceId: { exact: id } }) } });
  const better = async () => { const l = (await md.enumerateDevices()).filter(d => d.kind === 'audioinput' && d.label), def = l.find(d => d.deviceId === 'default') || l[0]; if (!def || !BT.test(def.label)) return null; const ok = l.filter(d => d.deviceId !== 'default' && d.deviceId !== 'communications' && !BT.test(d.label) && !FAKE.test(d.label)); return (ok.find(d => INNER.test(d.label)) || ok[0])?.deviceId || null; };
  let id = await better().catch(() => null); if (id) return get(id).catch(() => get()); // labels are known once permission was given
  const s = await get(); id = await better().catch(() => null); if (!id) return s; s.getTracks().forEach(t => t.stop()); return get(id).catch(() => get());
}
export async function openMic(send) {
  if (asked || !supported()) return; asked = true; sendFn = send;
  try { const { ctx } = audio; stream = await pickMic();
    const url = URL.createObjectURL(new Blob([`registerProcessor('cap',class extends AudioWorkletProcessor{constructor(){super();this.b=new Float32Array(960);this.n=0}process(i){const c=i[0][0];if(c)for(let k=0;k<c.length;k++){this.b[this.n++]=c[k];if(this.n===960){this.port.postMessage(this.b.slice());this.n=0}}return true}})`], { type: 'text/javascript' }));
    await ctx.audioWorklet.addModule(url); URL.revokeObjectURL(url); const n = new AudioWorkletNode(ctx, 'cap', { numberOfOutputs: 0 }); ctx.createMediaStreamSource(stream).connect(n);
    enc = new AudioEncoder({ output: c => { const b = new Uint8Array(4 + c.byteLength); b[0] = 2; c.copyTo(b.subarray(4)); stats.sent++; sendFn(b); }, error: () => { enc = null; } });
    enc.configure({ codec: 'opus', sampleRate: ctx.sampleRate, numberOfChannels: 1, bitrate: 28000, opus: { frameDuration: 60000 } });
    n.port.onmessage = e => frame(e.data); apply(); } catch { stream && stream.getTracks().forEach(t => t.stop()); stream = null; enc = null; }
}
function push(d) { const a = new AudioData({ format: 'f32-planar', sampleRate: audio.ctx.sampleRate, numberOfFrames: d.length, numberOfChannels: 1, timestamp: ts, data: d }); ts += Math.round(d.length / audio.ctx.sampleRate * 1e6); enc.encode(a); a.close(); }
function frame(d) { if (!enc || !live || muted) return; let s = 0; for (const v of d) s += v * v; if (Math.sqrt(s / d.length) > 0.008) { if (hold <= 0 && prev) push(prev); hold = 25; } if (hold-- > 0) { push(d); prev = null; } else prev = d; }
const apply = () => stream && stream.getTracks().forEach(t => { t.enabled = live && !muted; });
export function setLive(v) { live = v; hold = 0; prev = null; apply(); }
export function toggleMute() { muted = !muted; apply(); return muted; }
export function receive(id, bytes) {
  const { ctx, out, noise } = audio; if (!ctx || ctx.state !== 'running' || !supported()) return; stats.got++; let p = from.get(id);
  if (!p) { const lp = ctx.createBiquadFilter(), g = ctx.createGain(), pan = ctx.createStereoPanner(), h = ctx.createBufferSource(), hb = ctx.createBiquadFilter(), hg = ctx.createGain(); lp.frequency.value = 9000; g.gain.value = 0; hg.gain.value = 0; h.buffer = noise; h.loop = true; hb.type = 'bandpass'; hb.frequency.value = 4200; hb.Q.value = 0.5; h.connect(hb).connect(hg).connect(pan); lp.connect(g).connect(pan).connect(out); h.start(); p = { lp, g, pan, h, hg, next: 0, ts: 0 };
    p.dec = new AudioDecoder({ output: a => { const b = ctx.createBuffer(1, a.numberOfFrames, a.sampleRate); a.copyTo(b.getChannelData(0), { planeIndex: 0, format: 'f32-planar' }); a.close(); const t = ctx.currentTime; if (p.next < t + 0.02) p.next = t + 0.14; if (p.next > t + 0.8) return; const s = ctx.createBufferSource(); s.buffer = b; s.connect(lp); s.start(p.next); p.next += b.duration; }, error: () => drop(id) }); p.dec.configure({ codec: 'opus', sampleRate: 48000, numberOfChannels: 1 }); from.set(id, p); }
  p.dec.decode(new EncodedAudioChunk({ type: 'key', timestamp: p.ts, data: bytes })); p.ts += 60000;
}
export function place(id, r, pan) { const p = from.get(id); if (!p) return; const t = audio.ctx.currentTime, on = p.next > t; p.g.gain.setTargetAtTime(1.5 / (1 + (r / 10) ** 2), t, 0.08); p.lp.frequency.setTargetAtTime(900 + 8500 / (1 + (r / 22) ** 2), t, 0.08); p.pan.pan.setTargetAtTime(pan, t, 0.05); p.hg.gain.setTargetAtTime(on ? 0.004 + 0.03 * Math.min(1, r / 45) : 0, t, 0.05); }
export function drop(id) { const p = from.get(id); if (!p) return; from.delete(id); try { p.h.stop(); p.pan.disconnect(); p.dec.state !== 'closed' && p.dec.close(); } catch {} }
