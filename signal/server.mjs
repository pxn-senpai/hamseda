// Minimal signalling server for screen sharing.
// It only relays small setup messages (offer, answer, ICE candidates) between peers
// in the same room. Video and audio never pass through this server.
import { WebSocketServer } from 'ws';

export const MAX_VIEWERS = 4;

export function createSignalServer({ port = 8787, host = '127.0.0.1' } = {}) {
  const rooms = new Map(); // roomId -> Map<peerId, { ws, role }>
  const wss = new WebSocketServer({ port, host });

  const send = (ws, msg) => {
    if (ws.readyState === ws.OPEN) ws.send(JSON.stringify(msg));
  };

  wss.on('connection', (ws) => {
    let roomId = null;
    let peerId = null;

    ws.on('message', (raw) => {
      let msg;
      try {
        msg = JSON.parse(String(raw));
      } catch {
        return send(ws, { type: 'error', message: 'bad json' });
      }

      if (msg.type === 'join') {
        if (roomId) return send(ws, { type: 'error', message: 'already joined' });
        const room = rooms.get(msg.room) ?? new Map();
        const role = msg.role === 'sharer' ? 'sharer' : 'viewer';
        const sharerExists = [...room.values()].some((p) => p.role === 'sharer');
        const viewers = [...room.values()].filter((p) => p.role === 'viewer').length;

        if (role === 'sharer' && sharerExists) {
          return send(ws, { type: 'error', message: 'someone is already sharing' });
        }
        if (role === 'viewer' && viewers >= MAX_VIEWERS) {
          return send(ws, { type: 'error', message: 'the room is full' });
        }
        roomId = msg.room;
        peerId = msg.peerId;
        room.set(peerId, { ws, role });
        rooms.set(roomId, room);

        // Tell the new peer who is already here, and tell the others about the newcomer.
        const others = [...room.entries()]
          .filter(([id]) => id !== peerId)
          .map(([id, p]) => ({ peerId: id, role: p.role }));
        send(ws, { type: 'peers', peers: others });
        for (const [id, p] of room) {
          if (id !== peerId) send(p.ws, { type: 'peer-joined', peerId, role });
        }
        return;
      }

      // Everything else is relayed to one peer in the same room.
      if (!roomId) return send(ws, { type: 'error', message: 'join first' });
      const room = rooms.get(roomId);
      const target = room?.get(msg.to);
      if (!target) return send(ws, { type: 'error', message: 'peer not found' });
      send(target.ws, { ...msg, from: peerId });
    });

    ws.on('close', () => {
      if (!roomId) return;
      const room = rooms.get(roomId);
      room?.delete(peerId);
      if (room) {
        for (const p of room.values()) send(p.ws, { type: 'peer-left', peerId });
        if (room.size === 0) rooms.delete(roomId);
      }
    });
  });

  return wss;
}

// Run directly: `node server.mjs`
if (import.meta.url === `file://${process.argv[1]}`) {
  const port = Number(process.env.PORT ?? 8787);
  createSignalServer({ port });
  console.log(`signalling server on ws://127.0.0.1:${port}`);
}
