// Static page + one Durable Object per room that relays poses, the monster and voice: [f32 sender id][u32 kind][payload]. Nothing is stored.
import { DurableObject } from 'cloudflare:workers';
const MAX = 8;
export class Room extends DurableObject {
  async fetch() {
    const socks = this.ctx.getWebSockets(), used = new Set(socks.map(s => s.deserializeAttachment()?.id)); const { 0: client, 1: server } = new WebSocketPair();
    if (socks.length >= MAX) { server.accept(); server.close(4001, 'room is full'); return new Response(null, { status: 101, webSocket: client }); }
    let id = 1; while (used.has(id)) id++; this.ctx.acceptWebSocket(server); server.serializeAttachment({ id }); server.send(JSON.stringify({ t: 'hi', id })); this.relay(server, JSON.stringify({ t: 'join', id }));
    return new Response(null, { status: 101, webSocket: client });
  }
  relay(from, m) { for (const s of this.ctx.getWebSockets()) if (s !== from) try { s.send(m); } catch {} }
  webSocketMessage(ws, m) { if (typeof m === 'string' || m.byteLength < 8 || m.byteLength > 1500) return ws.close(1008, 'bad message'); const f = new Uint8Array(m.byteLength + 4); f.set(new Uint8Array(m), 4); new Float32Array(f.buffer, 0, 1)[0] = ws.deserializeAttachment().id; this.relay(ws, f.buffer); }
  webSocketClose(ws) { this.relay(ws, JSON.stringify({ t: 'bye', id: ws.deserializeAttachment()?.id })); }
  webSocketError(ws) { this.webSocketClose(ws); }
}
export default {
  async fetch(req, env) {
    const u = new URL(req.url), m = /^\/ws\/([a-z0-9]{4,12})$/.exec(u.pathname); if (!m) return new Response('Not found', { status: 404 });
    if (req.headers.get('Upgrade') !== 'websocket') return new Response('WebSocket only', { status: 426 }); const o = req.headers.get('Origin'); if (o && new URL(o).host !== u.host) return new Response('Forbidden', { status: 403 });
    return env.ROOM.get(env.ROOM.idFromName(m[1])).fetch(req);
  },
};
