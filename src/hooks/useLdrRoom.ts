import { useCallback, useEffect, useRef, useState } from 'react';
import { LdrRoomState } from '../types/photobooth';

const API_BASE = (import.meta.env.VITE_LDR_API_URL || '').replace(/\/+$/, '');

function resolveApiUrl(path: string): string {
  return API_BASE ? `${API_BASE}${path}` : path;
}

function resolveWsUrl(): string {
  if (API_BASE) {
    const url = new URL(API_BASE, window.location.origin);
    url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:';
    url.pathname = `${url.pathname.replace(/\/+$/, '')}/ws`;
    return url.toString();
  }
  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${protocol}//${window.location.host}/ws`;
}

async function parseJsonSafe(res: Response): Promise<Record<string, any> | null> {
  const ct = res.headers.get('content-type') || '';
  if (!ct.includes('application/json')) return null;
  try {
    return (await res.json()) as Record<string, any>;
  } catch {
    return null;
  }
}

const ICE_SERVERS: RTCConfiguration = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
  ],
};

interface UseLdrRoomOptions {
  onCountdownTriggered?: (countdown: NonNullable<LdrRoomState['activeCountdown']>, serverOffsetMs: number) => void;
  onSessionEnded?: (reason: string) => void;
}

export function useLdrRoom(options: UseLdrRoomOptions = {}) {
  const [room, setRoom] = useState<LdrRoomState | null>(null);
  const [selfId, setSelfId] = useState<string | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [wsStatus, setWsStatus] = useState<'idle' | 'connecting' | 'connected' | 'reconnecting' | 'error'>('idle');
  const [error, setError] = useState<string | null>(null);
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [remoteStreams, setRemoteStreams] = useState<Record<string, MediaStream>>({});
  const [serverOffsetMs, setServerOffsetMs] = useState<number>(0);

  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimerRef = useRef<number | null>(null);
  const peersRef = useRef<Map<string, RTCPeerConnection>>(new Map());
  const localStreamRef = useRef<MediaStream | null>(null);
  const roomRef = useRef<LdrRoomState | null>(null);
  const authRef = useRef<{ code: string; token: string; selfId: string } | null>(null);
  const manualLeaveRef = useRef(false);
  const optionsRef = useRef(options);
  optionsRef.current = options;

  const sendWs = useCallback((payload: Record<string, unknown>) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(payload));
    }
  }, []);

  const closePeer = useCallback((peerId: string) => {
    const pc = peersRef.current.get(peerId);
    if (pc) {
      pc.onicecandidate = null;
      pc.ontrack = null;
      pc.onconnectionstatechange = null;
      pc.close();
      peersRef.current.delete(peerId);
    }
    setRemoteStreams((prev) => {
      if (!(peerId in prev)) return prev;
      const next = { ...prev };
      delete next[peerId];
      return next;
    });
  }, []);

  const closeAllPeers = useCallback(() => {
    for (const peerId of Array.from(peersRef.current.keys())) {
      closePeer(peerId);
    }
  }, [closePeer]);

  const getOrCreatePeer = useCallback(
    (peerId: string) => {
      const existing = peersRef.current.get(peerId);
      if (existing) return existing;

      const pc = new RTCPeerConnection(ICE_SERVERS);
      peersRef.current.set(peerId, pc);

      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach((track) => {
          pc.addTrack(track, localStreamRef.current!);
        });
      }

      pc.onicecandidate = (event) => {
        if (event.candidate) {
          sendWs({
            type: 'webrtc:ice-candidate',
            targetId: peerId,
            payload: event.candidate,
          });
        }
      };

      pc.ontrack = (event) => {
        const [stream] = event.streams;
        if (stream) {
          setRemoteStreams((prev) => ({ ...prev, [peerId]: stream }));
        }
      };

      pc.onconnectionstatechange = () => {
        if (pc.connectionState === 'failed') {
          pc.restartIce?.();
        }
        if (pc.connectionState === 'closed') {
          closePeer(peerId);
        }
      };

      return pc;
    },
    [closePeer, sendWs]
  );

  const connectSocket = useCallback(
    (code: string, participantToken: string, participantId: string) => {
      manualLeaveRef.current = false;
      if (reconnectTimerRef.current) {
        window.clearTimeout(reconnectTimerRef.current);
        reconnectTimerRef.current = null;
      }
      if (wsRef.current) {
        wsRef.current.onclose = null;
        wsRef.current.close();
      }

      const wsUrl = resolveWsUrl();
      setWsStatus((prev) => (prev === 'idle' ? 'connecting' : 'reconnecting'));

      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.onopen = () => {
        setWsStatus('connected');
        setError(null);
        ws.send(JSON.stringify({ type: 'room:join', code, token: participantToken }));
        ws.send(JSON.stringify({ type: 'ping', clientTime: Date.now() }));
        if (localStreamRef.current) {
          ws.send(JSON.stringify({ type: 'camera:status', cameraReady: true }));
        }
      };

      ws.onmessage = async (event) => {
        let msg: Record<string, unknown>;
        try {
          msg = JSON.parse(event.data) as Record<string, unknown>;
        } catch {
          return;
        }

        const type = String(msg.type || '');

        if (type === 'pong') {
          const clientTime = Number(msg.clientTime) || Date.now();
          const rtt = Date.now() - clientTime;
          const serverNow = Number(msg.serverNow) || Date.now();
          setServerOffsetMs(serverNow - (clientTime + rtt / 2));
          return;
        }

        if (type === 'room:state') {
          const nextRoom = msg.room as LdrRoomState;
          roomRef.current = nextRoom;
          setRoom(nextRoom);
          if (typeof nextRoom.serverNow === 'number') {
            setServerOffsetMs(nextRoom.serverNow - Date.now());
          }
          // Prune disconnected peers
          const activeIds = new Set(nextRoom.participants.filter((p) => p.connected).map((p) => p.id));
          for (const pid of Array.from(peersRef.current.keys())) {
            if (!activeIds.has(pid)) closePeer(pid);
          }
          return;
        }

        if (type === 'participant:joined') {
          const nextRoom = msg.room as LdrRoomState;
          roomRef.current = nextRoom;
          setRoom(nextRoom);
          const joinedId = String(msg.participantId || '');
          if (joinedId && joinedId !== participantId && localStreamRef.current) {
            try {
              const pc = getOrCreatePeer(joinedId);
              const offer = await pc.createOffer();
              await pc.setLocalDescription(offer);
              sendWs({ type: 'webrtc:offer', targetId: joinedId, payload: offer });
            } catch {
              // ignore signaling retry
            }
          }
          return;
        }

        if (type === 'participant:left') {
          const leftId = String(msg.participantId || '');
          closePeer(leftId);
          if (msg.room) {
            const nextRoom = msg.room as LdrRoomState;
            roomRef.current = nextRoom;
            setRoom(nextRoom);
          }
          return;
        }

        if (type === 'webrtc:offer') {
          const fromId = String(msg.fromId || '');
          if (!fromId || !msg.payload) return;
          try {
            const pc = getOrCreatePeer(fromId);
            if (pc.signalingState !== 'stable') {
              await pc.setLocalDescription({ type: 'rollback' }).catch(() => {});
            }
            await pc.setRemoteDescription(new RTCSessionDescription(msg.payload as RTCSessionDescriptionInit));
            const answer = await pc.createAnswer();
            await pc.setLocalDescription(answer);
            sendWs({ type: 'webrtc:answer', targetId: fromId, payload: answer });
          } catch {
            // ignore transient negotiation errors
          }
          return;
        }

        if (type === 'webrtc:answer') {
          const fromId = String(msg.fromId || '');
          const pc = peersRef.current.get(fromId);
          if (pc && msg.payload) {
            try {
              await pc.setRemoteDescription(new RTCSessionDescription(msg.payload as RTCSessionDescriptionInit));
            } catch {
              // ignore invalid state
            }
          }
          return;
        }

        if (type === 'webrtc:ice-candidate') {
          const fromId = String(msg.fromId || '');
          const pc = peersRef.current.get(fromId);
          if (pc && msg.payload) {
            try {
              await pc.addIceCandidate(new RTCIceCandidate(msg.payload as RTCIceCandidateInit));
            } catch {
              // ignore stale candidate
            }
          }
          return;
        }

        if (type === 'countdown:started') {
          const nextRoom = msg.room as LdrRoomState;
          roomRef.current = nextRoom;
          setRoom(nextRoom);
          const offset = typeof msg.serverNow === 'number' ? msg.serverNow - Date.now() : 0;
          setServerOffsetMs(offset);
          if (msg.countdown) {
            optionsRef.current.onCountdownTriggered?.(
              msg.countdown as NonNullable<LdrRoomState['activeCountdown']>,
              offset
            );
          }
          return;
        }

        if (type === 'photo:uploaded') {
          if (msg.room) {
            const nextRoom = msg.room as LdrRoomState;
            roomRef.current = nextRoom;
            setRoom(nextRoom);
          }
          return;
        }

        if (type === 'session:ended') {
          manualLeaveRef.current = true;
          closeAllPeers();
          setRoom(null);
          setSelfId(null);
          setToken(null);
          authRef.current = null;
          setWsStatus('idle');
          optionsRef.current.onSessionEnded?.(String(msg.reason || 'ended'));
          return;
        }

        if (type === 'error') {
          setError(String(msg.message || 'Connection error.'));
        }
      };

      ws.onerror = () => {
        setWsStatus('error');
      };

      ws.onclose = () => {
        if (manualLeaveRef.current) return;
        setWsStatus('reconnecting');
        reconnectTimerRef.current = window.setTimeout(() => {
          if (!manualLeaveRef.current && authRef.current) {
            connectSocket(authRef.current.code, authRef.current.token, authRef.current.selfId);
          }
        }, 2000);
      };
    },
    [closeAllPeers, closePeer, getOrCreatePeer, sendWs]
  );

  const enableCamera = useCallback(async () => {
    setError(null);
    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error('Camera access is not supported in this browser.');
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 960 }, height: { ideal: 720 } },
        audio: false,
      });
      localStreamRef.current = stream;
      setLocalStream(stream);
      sendWs({ type: 'camera:status', cameraReady: true });

      // Attach tracks to existing peer connections & renegotiate
      const currentRoom = roomRef.current;
      const myId = authRef.current?.selfId;
      if (currentRoom && myId) {
        for (const p of currentRoom.participants) {
          if (p.id !== myId && p.connected) {
            const pc = getOrCreatePeer(p.id);
            stream.getTracks().forEach((track) => {
              const alreadyAdded = pc.getSenders().some((s) => s.track?.kind === track.kind);
              if (!alreadyAdded) pc.addTrack(track, stream);
            });
            try {
              const offer = await pc.createOffer();
              await pc.setLocalDescription(offer);
              sendWs({ type: 'webrtc:offer', targetId: p.id, payload: offer });
            } catch {
              // ignore negotiation collision
            }
          }
        }
      }
      return stream;
    } catch (err) {
      const msg =
        err instanceof Error && err.name === 'NotAllowedError'
          ? 'Camera permission denied. Allow access to preview yourself with your partner.'
          : err instanceof Error
          ? err.message
          : 'Could not start camera.';
      setError(msg);
      return null;
    }
  }, [getOrCreatePeer, sendWs]);

  const stopCamera = useCallback(() => {
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((t) => t.stop());
      localStreamRef.current = null;
    }
    setLocalStream(null);
    sendWs({ type: 'camera:status', cameraReady: false });
  }, [sendWs]);

  const createRoom = useCallback(
    async (name: string, initialSettings?: Partial<LdrRoomState['settings']>) => {
      setError(null);
      try {
        const res = await fetch(resolveApiUrl('/api/rooms'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name, ...initialSettings }),
        });
        const data = await parseJsonSafe(res);
        if (!data) {
          throw new Error(
            'LDR Booth requires an active Node/WebSocket server (static hosts like Vercel do not run persistent WebSockets unless VITE_LDR_API_URL is set). Solo Booth, Frame Lab, Camera, and Editor still work normally.'
          );
        }
        if (!res.ok) throw new Error(data.error || 'Could not create room.');
        roomRef.current = data.room;
        setRoom(data.room);
        setSelfId(data.participantId);
        setToken(data.token);
        authRef.current = { code: data.room.code, token: data.token, selfId: data.participantId };
        connectSocket(data.room.code, data.token, data.participantId);
        return data.room.code as string;
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to create room.');
        return null;
      }
    },
    [connectSocket]
  );

  const joinRoom = useCallback(
    async (codeInput: string, name: string) => {
      setError(null);
      const code = codeInput.toUpperCase().trim();
      try {
        const res = await fetch(resolveApiUrl(`/api/rooms/${encodeURIComponent(code)}/join`), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name }),
        });
        const data = await parseJsonSafe(res);
        if (!data) {
          throw new Error(
            'LDR Booth requires an active Node/WebSocket server (static hosts like Vercel do not run persistent WebSockets unless VITE_LDR_API_URL is set).'
          );
        }
        if (!res.ok) throw new Error(data.error || 'Could not join room.');
        roomRef.current = data.room;
        setRoom(data.room);
        setSelfId(data.participantId);
        setToken(data.token);
        authRef.current = { code: data.room.code, token: data.token, selfId: data.participantId };
        connectSocket(data.room.code, data.token, data.participantId);
        return true;
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to join room.');
        return false;
      }
    },
    [connectSocket]
  );

  const uploadPhoto = useCallback(async (dataUrl: string, slotIndex: number, round: number) => {
    const auth = authRef.current;
    if (!auth) return false;
    try {
      const res = await fetch(resolveApiUrl(`/api/rooms/${encodeURIComponent(auth.code)}/photos`), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${auth.token}`,
        },
        body: JSON.stringify({ dataUrl, slotIndex, round }),
      });
      return res.ok;
    } catch {
      return false;
    }
  }, []);

  const updateSettings = useCallback(
    (settings: Partial<LdrRoomState['settings']>) => {
      sendWs({ type: 'room:update-settings', settings });
    },
    [sendWs]
  );

  const startSynchronizedCountdown = useCallback(
    (countdownSec: 3 | 5 | 10, round: number) => {
      sendWs({ type: 'countdown:start', countdownSec, round });
    },
    [sendWs]
  );

  const cancelCountdown = useCallback(() => {
    sendWs({ type: 'countdown:cancel' });
  }, [sendWs]);

  const clearRoomPhotos = useCallback(() => {
    sendWs({ type: 'photos:clear' });
  }, [sendWs]);

  const setRoomPhase = useCallback(
    (phase: 'lobby' | 'editor') => {
      sendWs({ type: 'phase:set', phase });
    },
    [sendWs]
  );

  const leaveRoom = useCallback(() => {
    manualLeaveRef.current = true;
    if (reconnectTimerRef.current) {
      window.clearTimeout(reconnectTimerRef.current);
      reconnectTimerRef.current = null;
    }
    wsRef.current?.close();
    wsRef.current = null;
    closeAllPeers();
    stopCamera();
    setRoom(null);
    setSelfId(null);
    setToken(null);
    authRef.current = null;
    setWsStatus('idle');
  }, [closeAllPeers, stopCamera]);

  const endSession = useCallback(async () => {
    const auth = authRef.current;
    if (auth) {
      try {
        await fetch(resolveApiUrl(`/api/rooms/${encodeURIComponent(auth.code)}`), {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${auth.token}` },
        });
      } catch {
        // ignore network error, proceed cleanup
      }
      sendWs({ type: 'session:end' });
    }
    leaveRoom();
  }, [leaveRoom, sendWs]);

  const reconnect = useCallback(() => {
    if (authRef.current) {
      connectSocket(authRef.current.code, authRef.current.token, authRef.current.selfId);
    }
  }, [connectSocket]);

  useEffect(() => {
    return () => {
      manualLeaveRef.current = true;
      if (reconnectTimerRef.current) window.clearTimeout(reconnectTimerRef.current);
      wsRef.current?.close();
      closeAllPeers();
      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, [closeAllPeers]);

  return {
    room,
    selfId,
    token,
    wsStatus,
    error,
    setError,
    localStream,
    remoteStreams,
    serverOffsetMs,
    createRoom,
    joinRoom,
    enableCamera,
    stopCamera,
    uploadPhoto,
    updateSettings,
    startSynchronizedCountdown,
    cancelCountdown,
    clearRoomPhotos,
    setRoomPhase,
    leaveRoom,
    endSession,
    reconnect,
  };
}
