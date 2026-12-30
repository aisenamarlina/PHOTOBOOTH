import express from 'express';
import http from 'http';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import { WebSocketServer, WebSocket } from 'ws';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const ROOM_TTL_MS = 2 * 60 * 60 * 1000; // 2 hours
const MAX_PARTICIPANTS = 6;
const MAX_PHOTOS_PER_ROOM = 24;
const MAX_PHOTO_BYTES = 6 * 1024 * 1024; // 6 MB base64 string limit

const ROOM_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const ROOM_CODE_REGEX = /^[A-Z0-9]{6}$/;
const SAFE_DATA_URL_REGEX = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/;

interface ParticipantRecord {
  id: string;
  token: string;
  name: string;
  role: 'host' | 'guest';
  connected: boolean;
  cameraReady: boolean;
  joinedAt: number;
  lastSeenAt: number;
}

interface RoomPhotoRecord {
  id: string;
  participantId: string;
  participantName: string;
  slotIndex: number;
  round: number;
  dataUrl: string;
  createdAt: number;
}

interface RoomSettings {
  frameId: string;
  frameVariantId: string;
  layoutId: string;
  slotCount: number;
  countdownSec: 3 | 5 | 10;
  captureMode: 'simultaneous' | 'alternating';
}

interface RoomRecord {
  code: string;
  createdAt: number;
  updatedAt: number;
  phase: 'lobby' | 'countdown' | 'editor' | 'ended';
  settings: RoomSettings;
  activeCountdown: {
    targetTimestamp: number;
    countdownSec: number;
    round: number;
    slotAssignments: Record<string, number>;
    startedBy: string;
  } | null;
  participants: Map<string, ParticipantRecord>;
  photos: Map<string, RoomPhotoRecord>;
  sharedEditorState: {
    frameId?: string;
    frameVariantId?: string;
    layoutId?: string;
    customCaption?: string;
    bgColor?: string;
  } | null;
}

const rooms = new Map<string, RoomRecord>();
const socketsByRoom = new Map<string, Map<string, WebSocket>>();

function generateRoomCode(): string {
  let code = '';
  for (let i = 0; i < 6; i++) {
    const idx = crypto.randomInt(0, ROOM_CODE_ALPHABET.length);
    code += ROOM_CODE_ALPHABET[idx];
  }
  return code;
}

function createUniqueRoomCode(): string {
  for (let i = 0; i < 20; i++) {
    const candidate = generateRoomCode();
    if (!rooms.has(candidate)) {
      return candidate;
    }
  }
  return crypto.randomBytes(3).toString('hex').toUpperCase();
}

function sanitizeName(input: unknown, fallback: string): string {
  if (typeof input !== 'string') return fallback;
  const cleaned = input.trim().replace(/[<>]/g, '').slice(0, 28);
  return cleaned.length > 0 ? cleaned : fallback;
}

function serializeRoom(room: RoomRecord) {
  return {
    code: room.code,
    phase: room.phase,
    serverNow: Date.now(),
    settings: room.settings,
    activeCountdown: room.activeCountdown,
    sharedEditorState: room.sharedEditorState,
    participants: Array.from(room.participants.values()).map((p) => ({
      id: p.id,
      name: p.name,
      role: p.role,
      connected: p.connected,
      cameraReady: p.cameraReady,
      joinedAt: p.joinedAt,
    })),
    photos: Array.from(room.photos.values())
      .sort((a, b) => a.slotIndex - b.slotIndex || a.createdAt - b.createdAt)
      .map((photo) => ({
        id: photo.id,
        participantId: photo.participantId,
        participantName: photo.participantName,
        slotIndex: photo.slotIndex,
        round: photo.round,
        url: `/api/rooms/${room.code}/photos/${photo.id}`,
        createdAt: photo.createdAt,
      })),
  };
}

function broadcastToRoom(roomCode: string, payload: unknown, excludeParticipantId?: string) {
  const roomSockets = socketsByRoom.get(roomCode);
  if (!roomSockets) return;
  const message = JSON.stringify(payload);
  for (const [participantId, ws] of roomSockets.entries()) {
    if (excludeParticipantId && participantId === excludeParticipantId) continue;
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(message);
    }
  }
}

function destroyRoom(roomCode: string, reason = 'ended') {
  const room = rooms.get(roomCode);
  if (room) {
    room.phase = 'ended';
    room.photos.clear();
  }
  broadcastToRoom(roomCode, { type: 'session:ended', reason });
  const roomSockets = socketsByRoom.get(roomCode);
  if (roomSockets) {
    for (const ws of roomSockets.values()) {
      try {
        ws.close(1000, 'Session ended');
      } catch {
        // ignore close errors
      }
    }
    socketsByRoom.delete(roomCode);
  }
  rooms.delete(roomCode);
}

// Periodically expire old rooms so temporary photos are automatically cleaned up.
const cleanupTimer = setInterval(() => {
  const now = Date.now();
  for (const [code, room] of rooms.entries()) {
    if (now - room.updatedAt > ROOM_TTL_MS) {
      destroyRoom(code, 'expired');
    }
  }
}, 5 * 60 * 1000);
cleanupTimer.unref?.();

function getAuthParticipant(room: RoomRecord, req: express.Request): ParticipantRecord | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  const token = header.slice(7).trim();
  if (!token) return null;
  for (const participant of room.participants.values()) {
    if (participant.token === token) return participant;
  }
  return null;
}

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '8mb' }));

// Allow optional cross-origin frontend (e.g. Vercel frontend + Node WebSocket backend)
app.use('/api', (req, res, next) => {
  const origin = req.headers.origin;
  const allowedOrigin = process.env.ALLOWED_ORIGIN || origin || '*';
  res.setHeader('Access-Control-Allow-Origin', allowedOrigin);
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') {
    res.sendStatus(204);
    return;
  }
  next();
});

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ ok: true, serverNow: Date.now() });
});

// Create a new LDR room
app.post('/api/rooms', (req, res) => {
  const code = createUniqueRoomCode();
  const hostId = crypto.randomUUID();
  const token = crypto.randomBytes(24).toString('hex');
  const name = sanitizeName(req.body?.name, 'Host');
  const now = Date.now();

  const host: ParticipantRecord = {
    id: hostId,
    token,
    name,
    role: 'host',
    connected: false,
    cameraReady: false,
    joinedAt: now,
    lastSeenAt: now,
  };

  const defaultSettings: RoomSettings = {
    frameId: typeof req.body?.frameId === 'string' ? req.body.frameId.slice(0, 48) : 'studio-classic',
    frameVariantId: typeof req.body?.frameVariantId === 'string' ? req.body.frameVariantId.slice(0, 48) : 'black',
    layoutId: typeof req.body?.layoutId === 'string' ? req.body.layoutId.slice(0, 48) : 'layout-c',
    slotCount: Math.min(12, Math.max(1, Number(req.body?.slotCount) || 4)),
    countdownSec: [3, 5, 10].includes(Number(req.body?.countdownSec)) ? (Number(req.body.countdownSec) as 3 | 5 | 10) : 3,
    captureMode: req.body?.captureMode === 'alternating' ? 'alternating' : 'simultaneous',
  };

  const room: RoomRecord = {
    code,
    createdAt: now,
    updatedAt: now,
    phase: 'lobby',
    settings: defaultSettings,
    activeCountdown: null,
    participants: new Map([[hostId, host]]),
    photos: new Map(),
    sharedEditorState: null,
  };

  rooms.set(code, room);
  socketsByRoom.set(code, new Map());

  res.status(201).json({
    room: serializeRoom(room),
    participantId: hostId,
    token,
  });
});

// Inspect room existence before joining
app.get('/api/rooms/:code', (req, res) => {
  const code = String(req.params.code || '').toUpperCase().trim();
  if (!ROOM_CODE_REGEX.test(code)) {
    res.status(400).json({ error: 'Invalid room code format.' });
    return;
  }
  const room = rooms.get(code);
  if (!room || room.phase === 'ended') {
    res.status(404).json({ error: 'Room not found or has already ended.' });
    return;
  }
  res.json({
    exists: true,
    code: room.code,
    participantCount: room.participants.size,
    maxParticipants: MAX_PARTICIPANTS,
    phase: room.phase,
    hostName: Array.from(room.participants.values()).find((p) => p.role === 'host')?.name ?? 'Host',
  });
});

// Join an existing LDR room
app.post('/api/rooms/:code/join', (req, res) => {
  const code = String(req.params.code || '').toUpperCase().trim();
  if (!ROOM_CODE_REGEX.test(code)) {
    res.status(400).json({ error: 'Invalid room code format.' });
    return;
  }
  const room = rooms.get(code);
  if (!room || room.phase === 'ended') {
    res.status(404).json({ error: 'Room not found or session has ended.' });
    return;
  }

  // Allow reconnect if valid existing token is provided
  const existing = getAuthParticipant(room, req);
  if (existing) {
    existing.name = sanitizeName(req.body?.name, existing.name);
    existing.lastSeenAt = Date.now();
    room.updatedAt = Date.now();
    res.json({
      room: serializeRoom(room),
      participantId: existing.id,
      token: existing.token,
    });
    return;
  }

  if (room.participants.size >= MAX_PARTICIPANTS) {
    res.status(409).json({ error: 'This photobooth room is full.' });
    return;
  }

  const participantId = crypto.randomUUID();
  const token = crypto.randomBytes(24).toString('hex');
  const guestNumber = room.participants.size;
  const name = sanitizeName(req.body?.name, `Guest ${guestNumber}`);
  const now = Date.now();

  const participant: ParticipantRecord = {
    id: participantId,
    token,
    name,
    role: 'guest',
    connected: false,
    cameraReady: false,
    joinedAt: now,
    lastSeenAt: now,
  };

  room.participants.set(participantId, participant);
  room.updatedAt = now;

  broadcastToRoom(code, { type: 'room:state', room: serializeRoom(room) });

  res.status(201).json({
    room: serializeRoom(room),
    participantId,
    token,
  });
});

// Upload a captured photo into a room
app.post('/api/rooms/:code/photos', (req, res) => {
  const code = String(req.params.code || '').toUpperCase().trim();
  if (!ROOM_CODE_REGEX.test(code)) {
    res.status(400).json({ error: 'Invalid room code.' });
    return;
  }
  const room = rooms.get(code);
  if (!room || room.phase === 'ended') {
    res.status(404).json({ error: 'Room not found.' });
    return;
  }
  const participant = getAuthParticipant(room, req);
  if (!participant) {
    res.status(401).json({ error: 'Unauthorized room participant.' });
    return;
  }

  const dataUrl = req.body?.dataUrl;
  if (typeof dataUrl !== 'string' || !SAFE_DATA_URL_REGEX.test(dataUrl)) {
    res.status(400).json({ error: 'Unsupported image format. Please use JPEG, PNG, or WebP.' });
    return;
  }
  if (dataUrl.length > MAX_PHOTO_BYTES) {
    res.status(413).json({ error: 'Captured photo exceeds maximum allowed size.' });
    return;
  }
  if (room.photos.size >= MAX_PHOTOS_PER_ROOM) {
    // Allow replacing same slotIndex even if full
    const targetSlot = Number(req.body?.slotIndex);
    const hasExisting = Array.from(room.photos.values()).some((p) => p.slotIndex === targetSlot);
    if (!hasExisting) {
      res.status(409).json({ error: 'Room photo limit reached.' });
      return;
    }
  }

  const slotIndex = Math.max(0, Math.min(23, Number(req.body?.slotIndex) || 0));
  const round = Math.max(1, Number(req.body?.round) || 1);

  // Replace previous photo occupying the same slotIndex if retaking
  for (const [existingId, photo] of room.photos.entries()) {
    if (photo.slotIndex === slotIndex) {
      room.photos.delete(existingId);
    }
  }

  const photoId = crypto.randomUUID();
  const record: RoomPhotoRecord = {
    id: photoId,
    participantId: participant.id,
    participantName: participant.name,
    slotIndex,
    round,
    dataUrl,
    createdAt: Date.now(),
  };

  room.photos.set(photoId, record);
  room.updatedAt = Date.now();

  const photoPayload = {
    id: record.id,
    participantId: record.participantId,
    participantName: record.participantName,
    slotIndex: record.slotIndex,
    round: record.round,
    url: `/api/rooms/${room.code}/photos/${record.id}`,
    createdAt: record.createdAt,
  };

  broadcastToRoom(code, {
    type: 'photo:uploaded',
    photo: photoPayload,
    room: serializeRoom(room),
  });

  res.status(201).json({ photo: photoPayload });
});

// Serve a temporary room photo (requires valid room code & optional token)
app.get('/api/rooms/:code/photos/:photoId', (req, res) => {
  const code = String(req.params.code || '').toUpperCase().trim();
  const photoId = String(req.params.photoId || '').trim();
  if (!ROOM_CODE_REGEX.test(code)) {
    res.status(400).json({ error: 'Invalid room code.' });
    return;
  }
  const room = rooms.get(code);
  if (!room) {
    res.status(404).json({ error: 'Photo not found.' });
    return;
  }
  const photo = room.photos.get(photoId);
  if (!photo) {
    res.status(404).json({ error: 'Photo not found.' });
    return;
  }

  const commaIdx = photo.dataUrl.indexOf(',');
  const header = photo.dataUrl.slice(0, commaIdx);
  const base64 = photo.dataUrl.slice(commaIdx + 1);
  const mimeMatch = header.match(/^data:(image\/(?:jpeg|png|webp));base64$/);
  if (!mimeMatch) {
    res.status(500).json({ error: 'Stored image format invalid.' });
    return;
  }
  const buffer = Buffer.from(base64, 'base64');
  res.setHeader('Content-Type', mimeMatch[1]);
  res.setHeader('Cache-Control', 'no-store');
  res.send(buffer);
});

// Delete a room & wipe all temporary photos immediately
app.delete('/api/rooms/:code', (req, res) => {
  const code = String(req.params.code || '').toUpperCase().trim();
  if (!ROOM_CODE_REGEX.test(code)) {
    res.status(400).json({ error: 'Invalid room code.' });
    return;
  }
  const room = rooms.get(code);
  if (!room) {
    res.status(404).json({ error: 'Room not found.' });
    return;
  }
  const participant = getAuthParticipant(room, req);
  if (!participant || participant.role !== 'host') {
    res.status(403).json({ error: 'Only the host can end the session.' });
    return;
  }
  destroyRoom(code, 'host-ended');
  res.json({ ok: true });
});

// Build HTTP server & attach WebSocket signaling server
const server = http.createServer(app);
const wss = new WebSocketServer({ server, path: '/ws' });

interface ClientConnectionMeta {
  roomCode: string | null;
  participantId: string | null;
}

wss.on('connection', (ws) => {
  const meta: ClientConnectionMeta = { roomCode: null, participantId: null };

  ws.on('message', (raw) => {
    let message: Record<string, unknown>;
    try {
      message = JSON.parse(raw.toString()) as Record<string, unknown>;
    } catch {
      return;
    }

    const type = String(message.type || '');

    if (type === 'room:join') {
      const code = String(message.code || '').toUpperCase().trim();
      const token = String(message.token || '').trim();
      if (!ROOM_CODE_REGEX.test(code)) {
        ws.send(JSON.stringify({ type: 'error', message: 'Invalid room code.' }));
        return;
      }
      const room = rooms.get(code);
      if (!room || room.phase === 'ended') {
        ws.send(JSON.stringify({ type: 'session:ended', reason: 'not-found' }));
        return;
      }
      const participant = Array.from(room.participants.values()).find((p) => p.token === token);
      if (!participant) {
        ws.send(JSON.stringify({ type: 'error', message: 'Unauthorized participant token.' }));
        return;
      }

      meta.roomCode = code;
      meta.participantId = participant.id;
      participant.connected = true;
      participant.lastSeenAt = Date.now();
      room.updatedAt = Date.now();

      let roomSockets = socketsByRoom.get(code);
      if (!roomSockets) {
        roomSockets = new Map();
        socketsByRoom.set(code, roomSockets);
      }
      roomSockets.set(participant.id, ws);

      ws.send(JSON.stringify({ type: 'room:state', room: serializeRoom(room), selfId: participant.id }));
      broadcastToRoom(
        code,
        {
          type: 'participant:joined',
          participantId: participant.id,
          name: participant.name,
          room: serializeRoom(room),
        },
        participant.id
      );
      return;
    }

    if (!meta.roomCode || !meta.participantId) return;
    const room = rooms.get(meta.roomCode);
    if (!room || room.phase === 'ended') return;
    const participant = room.participants.get(meta.participantId);
    if (!participant) return;

    participant.lastSeenAt = Date.now();
    room.updatedAt = Date.now();

    if (type === 'ping') {
      ws.send(JSON.stringify({ type: 'pong', serverNow: Date.now(), clientTime: message.clientTime }));
      return;
    }

    if (type === 'camera:status') {
      participant.cameraReady = Boolean(message.cameraReady);
      broadcastToRoom(room.code, { type: 'room:state', room: serializeRoom(room) });
      return;
    }

    if (type === 'room:update-settings') {
      if (participant.role !== 'host') return;
      const incoming = (message.settings || {}) as Record<string, unknown>;
      if (typeof incoming.frameId === 'string') room.settings.frameId = incoming.frameId.slice(0, 48);
      if (typeof incoming.frameVariantId === 'string') room.settings.frameVariantId = incoming.frameVariantId.slice(0, 48);
      if (typeof incoming.layoutId === 'string') room.settings.layoutId = incoming.layoutId.slice(0, 48);
      if (typeof incoming.slotCount === 'number' && Number.isFinite(incoming.slotCount)) {
        room.settings.slotCount = Math.min(12, Math.max(1, Math.round(incoming.slotCount)));
      }
      if ([3, 5, 10].includes(Number(incoming.countdownSec))) {
        room.settings.countdownSec = Number(incoming.countdownSec) as 3 | 5 | 10;
      }
      if (incoming.captureMode === 'simultaneous' || incoming.captureMode === 'alternating') {
        room.settings.captureMode = incoming.captureMode;
      }
      broadcastToRoom(room.code, { type: 'room:state', room: serializeRoom(room) });
      return;
    }

    if (type === 'countdown:start') {
      if (participant.role !== 'host') return;
      const countdownSec = [3, 5, 10].includes(Number(message.countdownSec))
        ? Number(message.countdownSec)
        : room.settings.countdownSec;
      const round = Math.max(1, Number(message.round) || 1);
      const startOffsetMs = countdownSec * 1000 + 600; // small network buffer
      const targetTimestamp = Date.now() + startOffsetMs;

      const orderedParticipants = Array.from(room.participants.values()).sort((a, b) => a.joinedAt - b.joinedAt);
      const slotAssignments: Record<string, number> = {};
      const maxSlots = Math.max(1, room.settings.slotCount);
      const occupiedSlots = new Set(Array.from(room.photos.values()).map((p) => p.slotIndex));
      const freeSlots: number[] = [];
      for (let s = 0; s < maxSlots; s++) {
        if (!occupiedSlots.has(s)) freeSlots.push(s);
      }
      const existingPhotos = room.photos.size;

      orderedParticipants.forEach((p, idx) => {
        // Assign distinct unoccupied slots first so merged photos never overwrite earlier poses
        const fallbackSlot = (existingPhotos + idx) % maxSlots;
        const assignedSlot = idx < freeSlots.length ? freeSlots[idx] : fallbackSlot;
        slotAssignments[p.id] = Number(
          (message.slotAssignments as Record<string, number> | undefined)?.[p.id] ?? assignedSlot
        );
      });

      room.phase = 'countdown';
      room.activeCountdown = {
        targetTimestamp,
        countdownSec,
        round,
        slotAssignments,
        startedBy: participant.id,
      };

      broadcastToRoom(room.code, {
        type: 'countdown:started',
        countdown: room.activeCountdown,
        serverNow: Date.now(),
        room: serializeRoom(room),
      });
      return;
    }

    if (type === 'countdown:cancel') {
      if (participant.role !== 'host') return;
      room.phase = 'lobby';
      room.activeCountdown = null;
      broadcastToRoom(room.code, { type: 'room:state', room: serializeRoom(room) });
      return;
    }

    if (type === 'phase:set') {
      if (participant.role !== 'host') return;
      const nextPhase = message.phase;
      if (nextPhase === 'lobby' || nextPhase === 'editor') {
        room.phase = nextPhase;
        room.activeCountdown = null;
        broadcastToRoom(room.code, { type: 'room:state', room: serializeRoom(room) });
      }
      return;
    }

    if (type === 'photos:clear') {
      if (participant.role !== 'host') return;
      room.photos.clear();
      room.phase = 'lobby';
      room.activeCountdown = null;
      broadcastToRoom(room.code, { type: 'room:state', room: serializeRoom(room) });
      return;
    }

    if (type === 'editor:sync') {
      const patch = (message.state || {}) as Record<string, unknown>;
      room.sharedEditorState = {
        ...(room.sharedEditorState || {}),
        ...(typeof patch.frameId === 'string' ? { frameId: patch.frameId.slice(0, 48) } : {}),
        ...(typeof patch.frameVariantId === 'string' ? { frameVariantId: patch.frameVariantId.slice(0, 48) } : {}),
        ...(typeof patch.layoutId === 'string' ? { layoutId: patch.layoutId.slice(0, 48) } : {}),
        ...(typeof patch.customCaption === 'string' ? { customCaption: patch.customCaption.slice(0, 80) } : {}),
        ...(typeof patch.bgColor === 'string' ? { bgColor: patch.bgColor.slice(0, 20) } : {}),
      };
      broadcastToRoom(room.code, { type: 'editor:synced', state: room.sharedEditorState }, participant.id);
      return;
    }

    if (type === 'session:end') {
      if (participant.role !== 'host') return;
      destroyRoom(room.code, 'host-ended');
      return;
    }

    // Relay WebRTC SDP offers, answers, and ICE candidates to target participant
    if (type === 'webrtc:offer' || type === 'webrtc:answer' || type === 'webrtc:ice-candidate') {
      const targetId = String(message.targetId || '');
      if (!targetId) return;
      const roomSockets = socketsByRoom.get(room.code);
      const targetWs = roomSockets?.get(targetId);
      if (targetWs && targetWs.readyState === WebSocket.OPEN) {
        targetWs.send(
          JSON.stringify({
            type,
            fromId: participant.id,
            payload: message.payload,
          })
        );
      }
      return;
    }
  });

  ws.on('close', () => {
    if (!meta.roomCode || !meta.participantId) return;
    const room = rooms.get(meta.roomCode);
    const roomSockets = socketsByRoom.get(meta.roomCode);
    if (roomSockets && roomSockets.get(meta.participantId) === ws) {
      roomSockets.delete(meta.participantId);
    }
    if (!room) return;
    const participant = room.participants.get(meta.participantId);
    if (participant) {
      participant.connected = false;
      participant.cameraReady = false;
      participant.lastSeenAt = Date.now();
      broadcastToRoom(room.code, {
        type: 'participant:left',
        participantId: participant.id,
        room: serializeRoom(room),
      });
    }
  });
});

// Return JSON 404 for unknown API paths before SPA fallback
app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'API endpoint not found.' });
});

// Mount Vite middleware in development, static dist in production
async function startServer() {
  const distDir = path.resolve(__dirname, 'dist');
  const hasDist = fs.existsSync(path.join(distDir, 'index.html'));
  const forceProd =
    process.env.NODE_ENV === 'production' ||
    process.env.SERVE_DIST === '1' ||
    process.env.npm_lifecycle_event === 'start';
  const useVite = !forceProd || !hasDist;

  if (useVite) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: process.env.DISABLE_HMR !== 'true' },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`SENÉA server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start SENÉA server:', err);
  process.exit(1);
});
