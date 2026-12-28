// Co-op: one WebSocket per room, 15 Hz poses, other players are drawn ~130 ms in the past so motion stays smooth.
export const peers = new Map(); export const net = { state: 'off', room: '', id: 0 };
let ws, retry = 0, lastSend = 0, prev = '', pageUp = true, onchange = () => {};
export const online = location.protocol.startsWith('http');
// kinds: 0 pose, 1 monster, 2 voice
export const on = { monster: () => {}, voice: () => {}, bye: () => {} };
if (online) { const m = /^#([a-z0-9]{4,12})$/.exec(location.hash); net.room = m ? m[1] : Array.from(crypto.getRandomValues(new Uint8Array(6)), b => 'abcdefghjkmnpqrstuvwxyz23456789'[b % 31]).join(''); if (!m) history.replaceState(null, '', '#' + net.room); }
const emit = s => { net.state = s; onchange(); };
export function connect(cb) {
  onchange = cb; if (!online) return emit('off');
  open(); addEventListener('hashchange', () => location.reload());
}
function open() {
  emit('connecting'); const s = ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws/${net.room}`); s.binaryType = 'arraybuffer'; const stuck = setTimeout(() => { if (s.readyState === 0) s.close(); }, 5000); // a lost SYN would otherwise hang for 20 s
  s.onmessage = e => {
    if (typeof e.data === 'string') { const m = JSON.parse(e.data); if (m.t === 'hi') { net.id = m.id; retry = 0; prev = ''; emit('on'); } else if (m.t === 'join') prev = ''; else if (m.t === 'bye') { peers.delete(m.id); on.bye(m.id); emit(net.state); } return; }
    if (e.data.byteLength < 12) return; const id = new Float32Array(e.data, 0, 1)[0], kind = new Uint32Array(e.data, 4, 1)[0]; if (kind === 2) return on.voice(id, new Uint8Array(e.data, 8)); if (e.data.byteLength % 4) return; const f = new Float32Array(e.data, 4); if (!f.every(Number.isFinite)) return; if (kind === 1) return f.length === 5 && on.monster(id, f); if (kind) return on[kind] && on[kind](id, f); if (f.length !== 7) return;
    let p = peers.get(id); if (!p) { peers.set(id, p = { id, buf: [] }); emit(net.state); }
    p.buf.push({ t: performance.now(), x: f[1], y: f[2], z: f[3], yaw: f[4], pitch: f[5], flags: f[6] }); if (p.buf.length > 20) p.buf.shift();
  };
  s.onclose = e => { clearTimeout(stuck); peers.clear(); if (e.code === 4001) return emit('full'); emit('lost'); setTimeout(open, Math.min(8000, 700 * 2 ** retry++)); };
}
export function send(now, x, y, z, yaw, pitch, flags) {
  if (!ws || ws.readyState !== 1 || net.state !== 'on' || now - lastSend < 66) return; const k = [x, y, z, yaw, pitch].map(v => v.toFixed(2)).join() + flags; if (k === prev && now - lastSend < 3000) return; prev = k; lastSend = now; ws.send(new Float32Array([0, x, y, z, yaw, pitch, flags]));
}
const ready = () => ws && ws.readyState === 1 && net.state === 'on';
export const sendRaw = b => { if (ready() && peers.size && ws.bufferedAmount < 60000) ws.send(b); };
export const sendMonster = (st, x, z, yaw) => { const f = new Float32Array([0, st, x, z, yaw]); new Uint32Array(f.buffer)[0] = 1; sendRaw(f); };
export function sample(p, now) {
  const t = now - 130, b = p.buf; let i = b.length - 1; while (i > 0 && b[i].t > t) i--; const a = b[i], c = b[i + 1]; if (!c || Math.hypot(c.x - a.x, c.z - a.z) > 3) return { ...(c || a) }; // a teleport is not a flight
  const start = Math.max(a.t, c.t - 90), k = Math.min(1, Math.max(0, (t - start) / Math.max(1, c.t - start))), l = (u, v) => u + (v - u) * k, d = Math.atan2(Math.sin(c.yaw - a.yaw), Math.cos(c.yaw - a.yaw)); // 90 ms cap: after a pause, don't slide slowly from the old pose
  return { x: l(a.x, c.x), y: l(a.y, c.y), z: l(a.z, c.z), yaw: a.yaw + d * k, pitch: l(a.pitch, c.pitch), flags: c.flags };
}
