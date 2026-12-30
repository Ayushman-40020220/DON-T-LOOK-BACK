import express from 'express';
import http from 'http';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { Server } from 'socket.io';
import { RunRepository } from './db.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DIST_DIR = path.resolve(__dirname, '..', 'dist');

const PORT = Number(process.env.PORT || 3001);
const CORS_ORIGIN = process.env.CORS_ORIGIN || '*';
const MAX_PLAYERS_PER_ROOM = 4;

const PLAYER_COLORS = ['#38bdf8', '#f59e0b', '#4ade80', '#e879f9'];

const app = express();
app.use(express.json());
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: CORS_ORIGIN,
    methods: ['GET', 'POST'],
  },
});

const repo = new RunRepository();
const rooms = new Map();

function generateRoomCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return rooms.has(code) ? generateRoomCode() : code;
}

function sanitizeRoomState(room) {
  return {
    roomCode: room.code,
    hostId: room.hostId,
    players: Array.from(room.players.values()),
    openDoors: Array.from(room.openDoors),
    collectedItems: Array.from(room.collectedItems),
  };
}

function pushSystemChat(room, text) {
  io.to(room.code).emit('chat:message', {
    id: `sys_${Date.now()}_${Math.random()}`,
    sender: 'SYSTEM',
    text,
    system: true,
    timestamp: Date.now(),
  });
}

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'dont-look-back-coop-server',
    activeRooms: rooms.size,
    db: repo.getStatus(),
  });
});

app.get('/api/runs', async (_req, res) => {
  const runs = await repo.getRecentRuns(20);
  res.json({ runs });
});

app.post('/api/runs', async (req, res) => {
  const { roomCode, endingId, evidenceCount, elapsedSeconds, adaptationLevel, survived } = req.body || {};
  const saved = await repo.saveRun({
    roomCode: typeof roomCode === 'string' ? roomCode.slice(0, 10) : null,
    endingId: typeof endingId === 'string' ? endingId.slice(0, 24) : 'unknown',
    evidenceCount: Number(evidenceCount || 0),
    elapsedSeconds: Number(elapsedSeconds || 0),
    adaptationLevel: Number(adaptationLevel || 0),
    survived: Boolean(survived),
  });
  res.status(201).json(saved);
});

// Serve built Vite frontend from dist/ in production single-URL deployments
if (fs.existsSync(DIST_DIR)) {
  app.use(express.static(DIST_DIR));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api') || req.path.startsWith('/socket.io')) {
      return next();
    }
    res.sendFile(path.join(DIST_DIR, 'index.html'));
  });
}

io.on('connection', (socket) => {
  let currentRoomCode = null;

  const leaveCurrentRoom = () => {
    if (!currentRoomCode) return;
    const room = rooms.get(currentRoomCode);
    if (room) {
      const leaving = room.players.get(socket.id);
      room.players.delete(socket.id);
      socket.leave(currentRoomCode);
      if (leaving) {
        pushSystemChat(room, `${leaving.name} disconnected.`);
      }
      if (room.players.size === 0) {
        rooms.delete(currentRoomCode);
      } else {
        if (room.hostId === socket.id) {
          room.hostId = room.players.keys().next().value;
        }
        io.to(room.code).emit('room:update', sanitizeRoomState(room));
      }
    }
    currentRoomCode = null;
  };

  socket.on('room:create', ({ name } = {}) => {
    leaveCurrentRoom();
    const code = generateRoomCode();
    const safeName = String(name || 'Subject').trim().slice(0, 18) || 'Subject';
    const room = {
      code,
      hostId: socket.id,
      players: new Map(),
      openDoors: new Set(['door_reception_south', 'door_maint_south']),
      collectedItems: new Set(),
      createdAt: Date.now(),
    };
    room.players.set(socket.id, {
      id: socket.id,
      name: safeName,
      x: -12,
      y: 1.65,
      z: 8.5,
      rotY: -Math.PI / 2,
      crouching: false,
      flashlightOn: false,
      health: 100,
      downed: false,
      hidingLockerId: null,
      color: PLAYER_COLORS[0],
    });
    rooms.set(code, room);
    currentRoomCode = code;
    socket.join(code);
    pushSystemChat(room, `Private room ${code} created by ${safeName}.`);
    io.to(code).emit('room:update', sanitizeRoomState(room));
  });

  socket.on('room:join', ({ roomCode, name } = {}) => {
    const code = String(roomCode || '').trim().toUpperCase();
    const room = rooms.get(code);
    if (!room) {
      socket.emit('chat:message', {
        id: `err_${Date.now()}`,
        sender: 'SYSTEM',
        text: `Room ${code} not found.`,
        system: true,
        timestamp: Date.now(),
      });
      return;
    }
    if (room.players.size >= MAX_PLAYERS_PER_ROOM) {
      socket.emit('chat:message', {
        id: `err_${Date.now()}`,
        sender: 'SYSTEM',
        text: `Room ${code} is full (max ${MAX_PLAYERS_PER_ROOM}).`,
        system: true,
        timestamp: Date.now(),
      });
      return;
    }

    leaveCurrentRoom();
    const safeName = String(name || 'Subject').trim().slice(0, 18) || 'Subject';
    const colorIdx = room.players.size % PLAYER_COLORS.length;
    room.players.set(socket.id, {
      id: socket.id,
      name: safeName,
      x: -12 + (room.players.size - 1) * 0.8,
      y: 1.65,
      z: 8.5,
      rotY: -Math.PI / 2,
      crouching: false,
      flashlightOn: false,
      health: 100,
      downed: false,
      hidingLockerId: null,
      color: PLAYER_COLORS[colorIdx],
    });
    currentRoomCode = code;
    socket.join(code);
    pushSystemChat(room, `${safeName} entered Blackwood Institute.`);
    io.to(code).emit('room:update', sanitizeRoomState(room));
  });

  socket.on('room:leave', leaveCurrentRoom);

  socket.on('player:state', (payload = {}) => {
    if (!currentRoomCode) return;
    const room = rooms.get(currentRoomCode);
    if (!room) return;
    const p = room.players.get(socket.id);
    if (!p) return;

    // Server-side bounds clamping validation
    p.x = Math.max(-18, Math.min(18, Number(payload.x) || p.x));
    p.y = Math.max(0.5, Math.min(3.2, Number(payload.y) || p.y));
    p.z = Math.max(-20, Math.min(20, Number(payload.z) || p.z));
    p.rotY = Number(payload.rotY) || 0;
    p.crouching = Boolean(payload.crouching);
    p.flashlightOn = Boolean(payload.flashlightOn);
    p.health = Math.max(0, Math.min(100, Number(payload.health ?? p.health)));
    p.downed = Boolean(payload.downed);
    p.hidingLockerId = typeof payload.hidingLockerId === 'string' ? payload.hidingLockerId : null;

    io.to(room.code).emit('room:update', sanitizeRoomState(room));
  });

  socket.on('world:door', ({ doorId, open, unlocked } = {}) => {
    if (!currentRoomCode || typeof doorId !== 'string') return;
    const room = rooms.get(currentRoomCode);
    if (!room) return;
    if (open) room.openDoors.add(doorId);
    else room.openDoors.delete(doorId);
    socket.to(room.code).emit('world:door', { doorId, open: Boolean(open), unlocked: Boolean(unlocked) });
  });

  socket.on('world:item', ({ itemId } = {}) => {
    if (!currentRoomCode || typeof itemId !== 'string') return;
    const room = rooms.get(currentRoomCode);
    if (!room) return;
    room.collectedItems.add(itemId);
    socket.to(room.code).emit('world:item', { itemId });
  });

  socket.on('player:revive', ({ targetId } = {}) => {
    if (!currentRoomCode || typeof targetId !== 'string') return;
    const room = rooms.get(currentRoomCode);
    if (!room) return;
    const target = room.players.get(targetId);
    if (!target) return;
    target.downed = false;
    target.health = 50;
    io.to(room.code).emit('player:revived', { targetId });
    io.to(room.code).emit('room:update', sanitizeRoomState(room));
  });

  socket.on('chat:send', ({ text } = {}) => {
    if (!currentRoomCode) return;
    const room = rooms.get(currentRoomCode);
    if (!room) return;
    const sender = room.players.get(socket.id);
    const clean = String(text || '').trim().slice(0, 180);
    if (!sender || !clean) return;
    io.to(room.code).emit('chat:message', {
      id: `msg_${Date.now()}_${Math.random()}`,
      sender: sender.name,
      text: clean,
      timestamp: Date.now(),
    });
  });

  socket.on('disconnect', leaveCurrentRoom);
});

server.listen(PORT, () => {
  console.log(`[BLACKWOOD RELAY] Authoritative co-op server listening on http://localhost:${PORT}`);
});
