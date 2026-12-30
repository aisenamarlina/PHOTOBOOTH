import React, { useCallback, useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import {
  ArrowRight,
  Camera,
  Check,
  Copy,
  LogOut,
  QrCode,
  RefreshCw,
  Trash2,
  Users,
  Video,
  VideoOff,
  X,
} from 'lucide-react';
import { FRAMES, isFrameCompatibleWithCount } from '../data/frames';
import { getBestLayoutForCount, getLayoutById, LAYOUT_PRESETS } from '../data/layouts';
import { useLdrRoom } from '../hooks/useLdrRoom';
import { CapturedPhoto, LdrRoomState } from '../types/photobooth';
import { isMobileDevice } from '../utils/device';
import { playCountdownBeep, playShutterSound } from '../utils/sound';

interface LdrBoothProps {
  initialRoomCode?: string;
  selectedFrameId: string;
  selectedVariantId: string;
  selectedLayoutId: string;
  slotCount: number;
  onMergeToEditor: (
    photos: CapturedPhoto[],
    settings: { frameId: string; frameVariantId: string; layoutId: string; slotCount: number }
  ) => void;
}

const RemoteVideoTile: React.FC<{ stream: MediaStream | undefined; name: string; cameraReady: boolean; connected: boolean }> = ({
  stream,
  name,
  cameraReady,
  connected,
}) => {
  const ref = useRef<HTMLVideoElement | null>(null);
  useEffect(() => {
    if (ref.current) {
      ref.current.srcObject = stream ?? null;
    }
  }, [stream]);

  return (
    <div className="relative aspect-[4/3] rounded-[24px] overflow-hidden bg-[#2E2624] border border-[#EADCD6] flex items-center justify-center">
      {stream ? (
        <video ref={ref} autoPlay playsInline className="w-full h-full object-cover" />
      ) : (
        <div className="text-center px-4 text-[#FFF9F2]/80">
          <VideoOff className="w-7 h-7 mx-auto mb-2 text-[#F6DCE7]" />
          <p className="text-sm font-medium">{name}</p>
          <p className="text-xs text-[#FFF9F2]/60 mt-1">
            {!connected ? 'Reconnecting…' : cameraReady ? 'Connecting video stream…' : 'Camera not turned on yet'}
          </p>
        </div>
      )}
      <div className="absolute bottom-3 left-3 px-3 py-1 rounded-full bg-[#43322E]/70 backdrop-blur-sm text-white text-xs font-medium flex items-center gap-2">
        <span
          className={`w-2 h-2 rounded-full ${connected ? 'bg-[#9BE0A8]' : 'bg-[#F5C089]'}`}
          aria-hidden="true"
        />
        <span>{name}</span>
      </div>
    </div>
  );
};

export const LdrBooth: React.FC<LdrBoothProps> = ({
  initialRoomCode = '',
  selectedFrameId,
  selectedVariantId,
  selectedLayoutId,
  slotCount,
  onMergeToEditor,
}) => {
  const [displayName, setDisplayName] = useState('');
  const [joinCodeInput, setJoinCodeInput] = useState(initialRoomCode.toUpperCase());
  const [creating, setCreating] = useState(false);
  const [joining, setJoining] = useState(false);
  const [copied, setCopied] = useState(false);
  const [showQr, setShowQr] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [countdownDisplay, setCountdownDisplay] = useState<number | null>(null);
  const [flashKey, setFlashKey] = useState(0);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [merging, setMerging] = useState(false);

  const selfVideoRef = useRef<HTMLVideoElement | null>(null);
  const countdownTimerRef = useRef<number | null>(null);
  const uploadFnRef = useRef<((dataUrl: string, slotIndex: number, round: number) => Promise<boolean>) | null>(null);
  const selfIdRef = useRef<string | null>(null);

  const mirrorSelf = !isMobileDevice();

  const captureLocalAndUpload = useCallback(
    async (slotIndex: number, round: number) => {
      const video = selfVideoRef.current;
      if (!video || !video.videoWidth || !video.videoHeight) {
        setStatusNotice('Enable your camera so your photo can be captured on the countdown.');
        return;
      }
      const canvas = document.createElement('canvas');
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      if (mirrorSelf) {
        ctx.translate(canvas.width, 0);
        ctx.scale(-1, 1);
      }
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      playShutterSound();
      setFlashKey((k) => k + 1);
      const dataUrl = canvas.toDataURL('image/jpeg', 0.88);
      setStatusNotice('Uploading your shot to the shared collage…');
      const ok = await uploadFnRef.current?.(dataUrl, slotIndex, round);
      setStatusNotice(ok ? 'Shot synced with your room!' : 'Upload failed — check your connection and try again.');
    },
    [mirrorSelf]
  );

  const handleCountdownTriggered = useCallback(
    (countdown: NonNullable<LdrRoomState['activeCountdown']>, offsetMs: number) => {
      if (countdownTimerRef.current) {
        window.clearInterval(countdownTimerRef.current);
      }
      let lastShown = -1;
      const tick = () => {
        const syncedNow = Date.now() + offsetMs;
        const msLeft = countdown.targetTimestamp - syncedNow;
        if (msLeft <= 0) {
          if (countdownTimerRef.current) {
            window.clearInterval(countdownTimerRef.current);
            countdownTimerRef.current = null;
          }
          setCountdownDisplay(null);
          const myId = selfIdRef.current;
          const mySlot = myId && countdown.slotAssignments[myId] !== undefined ? countdown.slotAssignments[myId] : 0;
          captureLocalAndUpload(mySlot, countdown.round);
        } else {
          const secs = Math.ceil(msLeft / 1000);
          if (secs !== lastShown && secs <= countdown.countdownSec) {
            lastShown = secs;
            setCountdownDisplay(secs);
            playCountdownBeep(secs === 1);
          }
        }
      };
      tick();
      countdownTimerRef.current = window.setInterval(tick, 120);
    },
    [captureLocalAndUpload]
  );

  const handleSessionEnded = useCallback((reason: string) => {
    setCountdownDisplay(null);
    setStatusNotice(
      reason === 'host-ended'
        ? 'The host ended the session and cleared all temporary room photos.'
        : 'This LDR room is no longer active.'
    );
  }, []);

  const ldr = useLdrRoom({
    onCountdownTriggered: handleCountdownTriggered,
    onSessionEnded: handleSessionEnded,
  });

  useEffect(() => {
    uploadFnRef.current = ldr.uploadPhoto;
    selfIdRef.current = ldr.selfId;
  }, [ldr.selfId, ldr.uploadPhoto]);

  useEffect(() => {
    if (selfVideoRef.current) {
      selfVideoRef.current.srcObject = ldr.localStream;
    }
  }, [ldr.localStream]);

  useEffect(() => {
    return () => {
      if (countdownTimerRef.current) {
        window.clearInterval(countdownTimerRef.current);
      }
    };
  }, []);

  const inviteUrl = ldr.room ? `${window.location.origin}/?room=${ldr.room.code}` : '';

  useEffect(() => {
    if (!inviteUrl) {
      setQrDataUrl('');
      return;
    }
    QRCode.toDataURL(inviteUrl, {
      width: 240,
      margin: 2,
      color: { dark: '#43322E', light: '#FFF9F2' },
    })
      .then((url) => setQrDataUrl(url))
      .catch(() => setQrDataUrl(''));
  }, [inviteUrl]);

  const handleCreateRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    setStatusNotice(null);
    try {
      const code = await ldr.createRoom(displayName.trim() || 'Host', {
        frameId: selectedFrameId,
        frameVariantId: selectedVariantId,
        layoutId: selectedLayoutId,
        slotCount,
        countdownSec: 3,
      });
      if (code) {
        window.history.replaceState({}, '', `/?room=${code}`);
        await ldr.enableCamera();
      }
    } finally {
      setCreating(false);
    }
  };

  const handleJoinRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!joinCodeInput.trim()) return;
    setJoining(true);
    setStatusNotice(null);
    try {
      const ok = await ldr.joinRoom(joinCodeInput.trim(), displayName.trim() || 'Guest');
      if (ok) {
        window.history.replaceState({}, '', `/?room=${joinCodeInput.trim().toUpperCase()}`);
        await ldr.enableCamera();
      }
    } finally {
      setJoining(false);
    }
  };

  const handleCopyInvite = async () => {
    if (!inviteUrl) return;
    try {
      await navigator.clipboard.writeText(inviteUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setStatusNotice(`Share this link: ${inviteUrl}`);
    }
  };

  const handleOpenSharedEditor = async () => {
    if (!ldr.room || ldr.room.photos.length === 0) return;
    setMerging(true);
    try {
      // Fetch each synced photo URL and convert to dataUrl for instant offline-safe editing & Canvas export
      const apiBase = (import.meta.env.VITE_LDR_API_URL || '').replace(/\/+$/, '');
      const fetched: CapturedPhoto[] = await Promise.all(
        ldr.room.photos.map(async (photo) => {
          const targetUrl = apiBase && photo.url.startsWith('/') ? `${apiBase}${photo.url}` : photo.url;
          const res = await fetch(targetUrl);
          if (!res.ok) {
            throw new Error(`Failed to fetch photo (${res.status})`);
          }
          const blob = await res.blob();
          const dataUrl = await new Promise<string>((resolve) => {
            const reader = new FileReader();
            reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '');
            reader.readAsDataURL(blob);
          });
          return {
            id: photo.id,
            dataUrl,
            createdAt: photo.createdAt,
            source: 'ldr',
            participantName: photo.participantName,
            participantId: photo.participantId,
          };
        })
      );
      window.history.replaceState({}, '', window.location.pathname);
      onMergeToEditor(fetched, {
        frameId: ldr.room.settings.frameId,
        frameVariantId: ldr.room.settings.frameVariantId,
        layoutId: ldr.room.settings.layoutId,
        slotCount: ldr.room.settings.slotCount,
      });
    } catch {
      setStatusNotice('Could not load one of the shared room photos. Please try again.');
    } finally {
      setMerging(false);
    }
  };

  // Lobby View (Create or Join)
  if (!ldr.room) {
    return (
      <div className="max-w-5xl mx-auto px-5 sm:px-8 py-12 sm:py-16">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <p className="text-sm font-medium text-[#8D716B] mb-2">Real-Time LDR Photobooth</p>
          <h1 className="font-display text-3xl sm:text-5xl font-medium tracking-tight text-[#43322E]">
            Same frame, any distance.
          </h1>
          <p className="mt-3 text-sm sm:text-base text-[#755B55]">
            Open a private WebRTC room, share your 6-character code or QR link, see each other live, and snap together into one shared strip.
          </p>
        </div>

        {statusNotice && (
          <div className="mb-6 p-4 rounded-2xl bg-[#F9EAF0] border border-[#EADCD6] text-sm text-[#43322E] text-center">
            {statusNotice}
          </div>
        )}
        {ldr.error && (
          <div className="mb-6 p-4 rounded-2xl bg-[#FBEAE8] border border-[#EBC7C2] text-sm text-[#6E342C] text-center">
            {ldr.error}
          </div>
        )}

        <div className="max-w-md mx-auto mb-8">
          <label className="block text-xs font-semibold text-[#755B55] mb-2">Your display name</label>
          <input
            type="text"
            maxLength={28}
            placeholder="e.g. Mina or Jay"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            className="w-full px-4 py-3 rounded-2xl bg-white border border-[#EADCD6] text-sm text-[#43322E] placeholder:text-[#B49D97] focus:outline-none focus:ring-2 focus:ring-[#D98FA9]"
          />
        </div>

        <div className="grid md:grid-cols-2 gap-7">
          {/* Create Room */}
          <form
            onSubmit={handleCreateRoom}
            className="bg-white border border-[#EADCD6] rounded-[28px] p-7 sm:p-8 flex flex-col"
          >
            <div className="w-11 h-11 rounded-2xl bg-[#F9EAF0] flex items-center justify-center text-[#8D716B] mb-4">
              <Users className="w-5 h-5" />
            </div>
            <h2 className="font-display text-2xl font-medium text-[#43322E]">Create a room</h2>
            <p className="mt-2 text-sm text-[#755B55] flex-1">
              You&apos;ll be the host with controls for the frame, collage layout, synchronized countdown, and session cleanup.
            </p>
            <button
              type="submit"
              disabled={creating}
              className="mt-6 w-full py-3.5 rounded-full bg-[#8D716B] hover:bg-[#755B55] disabled:opacity-60 text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              {creating ? 'Creating room…' : 'Create Private Room'}
            </button>
          </form>

          {/* Join Room */}
          <form
            onSubmit={handleJoinRoom}
            className="bg-white border border-[#EADCD6] rounded-[28px] p-7 sm:p-8 flex flex-col"
          >
            <div className="w-11 h-11 rounded-2xl bg-[#EAE3F5] flex items-center justify-center text-[#5A4978] mb-4">
              <QrCode className="w-5 h-5" />
            </div>
            <h2 className="font-display text-2xl font-medium text-[#43322E]">Join with code</h2>
            <p className="mt-2 text-sm text-[#755B55]">
              Enter the 6-character code your partner shared with you.
            </p>
            <input
              type="text"
              maxLength={6}
              placeholder="ABC123"
              value={joinCodeInput}
              onChange={(e) => setJoinCodeInput(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
              className="mt-4 w-full px-4 py-3 rounded-2xl bg-[#FFF9F2] border border-[#EADCD6] text-center font-mono text-lg tracking-[0.28em] font-semibold text-[#43322E] uppercase focus:outline-none focus:ring-2 focus:ring-[#B8A3DC]"
            />
            <button
              type="submit"
              disabled={joining || joinCodeInput.length !== 6}
              className="mt-4 w-full py-3.5 rounded-full bg-[#43322E] hover:bg-[#5B4642] disabled:opacity-45 text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              {joining ? 'Joining room…' : 'Join Room'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  // Active Room View
  const me = ldr.room.participants.find((p) => p.id === ldr.selfId);
  const isHost = me?.role === 'host';
  const others = ldr.room.participants.filter((p) => p.id !== ldr.selfId);
  const canTriggerShot = isHost && Boolean(ldr.localStream || others.some((p) => p.cameraReady));

  return (
    <div className="max-w-7xl mx-auto px-5 sm:px-8 py-8 sm:py-10">
      {/* Room Header Bar */}
      <div className="bg-white border border-[#EADCD6] rounded-[24px] p-4 sm:p-5 mb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-4">
          <div>
            <p className="text-[11px] font-medium text-[#8D716B]">Room Code</p>
            <p className="font-mono text-xl font-bold tracking-[0.2em] text-[#43322E]">{ldr.room.code}</p>
          </div>
          <div className="h-8 w-px bg-[#EADCD6] hidden sm:block" />
          <div className="text-xs text-[#755B55] flex items-center gap-2">
            <span
              className={`w-2 h-2 rounded-full ${
                ldr.wsStatus === 'connected' ? 'bg-[#6DB87F]' : 'bg-[#E3A663]'
              }`}
              aria-hidden="true"
            />
            <span>
              {ldr.wsStatus === 'connected' ? 'Synced live' : ldr.wsStatus === 'reconnecting' ? 'Reconnecting…' : 'Connecting…'}
            </span>
            <span aria-hidden="true">·</span>
            <span>{ldr.room.participants.length} in room</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleCopyInvite}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#F9EAF0] hover:bg-[#F6DCE7] text-[#43322E] text-xs font-semibold cursor-pointer"
          >
            {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? 'Copied!' : 'Copy Invite Link'}
          </button>
          <button
            type="button"
            onClick={() => setShowQr(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white border border-[#EADCD6] hover:bg-[#FFF9F2] text-[#43322E] text-xs font-semibold cursor-pointer"
          >
            <QrCode className="w-3.5 h-3.5" />
            QR Code
          </button>
          {ldr.wsStatus !== 'connected' && (
            <button
              type="button"
              onClick={ldr.reconnect}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full bg-white border border-[#EADCD6] text-[#8D716B] text-xs font-semibold cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Reconnect
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              window.history.replaceState({}, '', window.location.pathname);
              ldr.leaveRoom();
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white border border-[#EADCD6] hover:bg-[#FBEAE8] text-[#755B55] text-xs font-semibold cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            Leave
          </button>
          {isHost && (
            <button
              type="button"
              onClick={() => {
                window.history.replaceState({}, '', window.location.pathname);
                ldr.endSession();
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#43322E] hover:bg-[#2E2624] text-white text-xs font-semibold cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              End Session
            </button>
          )}
        </div>
      </div>

      {statusNotice && (
        <div className="mb-5 px-4 py-2.5 rounded-xl bg-[#F9EAF0] text-xs sm:text-sm text-[#43322E] flex items-center justify-between">
          <span>{statusNotice}</span>
          <button type="button" onClick={() => setStatusNotice(null)} className="text-[#8D716B] cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Video Grid + Synchronized Countdown */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-7 items-start">
        <div className="min-w-0 w-full lg:col-span-8 space-y-5">
          <div className="relative">
            {flashKey > 0 && (
              <div key={flashKey} className="pointer-events-none fixed inset-0 bg-white animate-flash z-50" />
            )}

            {countdownDisplay !== null && (
              <div className="pointer-events-none absolute inset-0 z-20 rounded-[24px] bg-[#43322E]/30 flex flex-col items-center justify-center">
                <span className="font-display text-8xl sm:text-9xl font-semibold text-white drop-shadow-lg tabular-nums">
                  {countdownDisplay}
                </span>
                <span className="mt-2 text-sm font-semibold text-white">Smile together!</span>
              </div>
            )}

            <div className="grid sm:grid-cols-2 gap-4">
              {/* Self Video */}
              <div className="relative aspect-[4/3] rounded-[24px] overflow-hidden bg-[#2E2624] border border-[#EADCD6] flex items-center justify-center">
                <video
                  ref={selfVideoRef}
                  autoPlay
                  playsInline
                  muted
                  style={{ transform: 'scaleX(-1)', WebkitTransform: 'scaleX(-1)' }}
                  className={`w-full h-full object-cover ${
                    ldr.localStream ? 'opacity-100' : 'opacity-0 absolute inset-0'
                  }`}
                />
                {!ldr.localStream && (
                  <div className="text-center px-4 text-[#FFF9F2]">
                    <Video className="w-7 h-7 mx-auto mb-2 text-[#F6DCE7]" />
                    <button
                      type="button"
                      onClick={ldr.enableCamera}
                      className="px-5 py-2.5 rounded-full bg-[#F6DCE7] text-[#43322E] text-xs font-semibold cursor-pointer"
                    >
                      Enable My Camera
                    </button>
                  </div>
                )}
                <div className="absolute bottom-3 left-3 px-3 py-1 rounded-full bg-[#43322E]/70 backdrop-blur-sm text-white text-xs font-medium">
                  {me?.name ?? 'You'} ({isHost ? 'Host' : 'Guest'})
                </div>
              </div>

              {/* Remote Participants */}
              {others.length === 0 ? (
                <div className="aspect-[4/3] rounded-[24px] bg-[#EAE3F5]/60 border border-dashed border-[#C7B8E0] flex flex-col items-center justify-center text-center p-6">
                  <Users className="w-8 h-8 text-[#8A73A8] mb-3" />
                  <p className="font-display text-xl text-[#3E334E]">Waiting for your partner…</p>
                  <p className="text-xs text-[#6D5D85] mt-1.5 max-w-xs">
                    Share code <span className="font-mono font-bold">{ldr.room.code}</span> or tap Copy Invite Link so they can join live.
                  </p>
                </div>
              ) : (
                others.map((participant) => (
                  <RemoteVideoTile
                    key={participant.id}
                    stream={ldr.remoteStreams[participant.id]}
                    name={participant.name}
                    cameraReady={participant.cameraReady}
                    connected={participant.connected}
                  />
                ))
              )}
            </div>
          </div>

          {/* Synchronized Host Controls */}
          <div className="bg-white border border-[#EADCD6] rounded-[24px] p-5 flex flex-wrap items-center justify-between gap-4">
            {isHost ? (
              <>
                <div className="flex flex-wrap items-center gap-3">
                  {FRAMES.length > 0 && (
                    <select
                      aria-label="Room frame"
                      value={ldr.room.settings.frameId}
                      onChange={(e) => {
                        const nextFrame = FRAMES.find((f) => f.id === e.target.value);
                        if (!nextFrame) return;
                        const nextSlotCount =
                          nextFrame.exactSlots?.length ??
                          (isFrameCompatibleWithCount(nextFrame, ldr.room!.settings.slotCount)
                            ? ldr.room!.settings.slotCount
                            : nextFrame.supportedSlots[0] ?? 4);
                        const nextLayoutId =
                          nextFrame.fixedAspect && nextFrame.recommendedLayoutId
                            ? nextFrame.recommendedLayoutId
                            : isFrameCompatibleWithCount(nextFrame, ldr.room!.settings.slotCount)
                            ? ldr.room!.settings.layoutId
                            : nextFrame.recommendedLayoutId ?? getBestLayoutForCount(nextSlotCount, true).id;
                        ldr.updateSettings({
                          frameId: nextFrame.id,
                          frameVariantId: nextFrame.variants[0]?.id ?? 'cream',
                          layoutId: nextLayoutId,
                          slotCount: nextSlotCount,
                        });
                      }}
                      className="px-3 py-2 rounded-full bg-[#FFF9F2] border border-[#EADCD6] text-xs font-medium text-[#43322E]"
                    >
                      {FRAMES.map((f) => (
                        <option key={f.id} value={f.id}>{f.name}</option>
                      ))}
                    </select>
                  )}

                  <select
                    aria-label="Room layout"
                    value={ldr.room.settings.layoutId}
                    onChange={(e) => {
                      const preset = getLayoutById(e.target.value);
                      const curFrame = FRAMES.find((f) => f.id === ldr.room?.settings.frameId);
                      const conflictsWithFixed = Boolean(
                        curFrame?.fixedAspect &&
                          curFrame?.exactSlots &&
                          curFrame.recommendedLayoutId &&
                          preset.id !== curFrame.recommendedLayoutId
                      );
                      const incompat = curFrame && (!isFrameCompatibleWithCount(curFrame, preset.slotCount) || conflictsWithFixed);
                      ldr.updateSettings({
                        ...(incompat ? { frameId: 'pure-white', frameVariantId: 'pure-white' } : {}),
                        layoutId: preset.id,
                        slotCount: preset.slotCount,
                      });
                    }}
                    className="px-3 py-2 rounded-full bg-[#FFF9F2] border border-[#EADCD6] text-xs font-medium text-[#43322E]"
                  >
                    {LAYOUT_PRESETS.map((l) => (
                      <option key={l.id} value={l.id}>{l.name}</option>
                    ))}
                  </select>

                  <select
                    aria-label="Countdown duration"
                    value={ldr.room.settings.countdownSec}
                    onChange={(e) => ldr.updateSettings({ countdownSec: Number(e.target.value) as 3 | 5 | 10 })}
                    className="px-3 py-2 rounded-full bg-[#FFF9F2] border border-[#EADCD6] text-xs font-medium text-[#43322E]"
                  >
                    <option value={3}>3s timer</option>
                    <option value={5}>5s timer</option>
                    <option value={10}>10s timer</option>
                  </select>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={!canTriggerShot || countdownDisplay !== null}
                    onClick={() =>
                      ldr.startSynchronizedCountdown(
                        ldr.room!.settings.countdownSec,
                        (ldr.room?.photos.length ?? 0) + 1
                      )
                    }
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#8D716B] hover:bg-[#755B55] disabled:opacity-50 text-white text-sm font-semibold cursor-pointer"
                  >
                    <Camera className="w-4 h-4" />
                    {countdownDisplay !== null ? 'Capturing…' : 'Sync Snap Together'}
                  </button>
                </div>
              </>
            ) : (
              <div className="w-full flex items-center justify-between text-sm text-[#755B55]">
                <span>Waiting for host to trigger the synchronized countdown…</span>
                <span className="text-xs font-medium text-[#8D716B]">
                  {ldr.room.settings.countdownSec}s timer
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Shared Captured Collage Panel */}
        <div className="min-w-0 w-full lg:col-span-4 bg-white border border-[#EADCD6] rounded-[24px] p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-display text-xl font-medium text-[#43322E]">Synced shots</h2>
            <span className="text-xs font-semibold text-[#8D716B] tabular-nums">
              {ldr.room.photos.length} / {ldr.room.settings.slotCount}
            </span>
          </div>
          <p className="text-xs text-[#755B55] mb-4">
            Every participant&apos;s captured shot uploads and merges into the exact same strip.
          </p>

          <div className="grid grid-cols-2 gap-3 max-h-[380px] overflow-y-auto pr-1">
            {Array.from({ length: ldr.room.settings.slotCount }).map((_, idx) => {
              const photo = ldr.room!.photos[idx];
              return (
                <div
                  key={idx}
                  className="relative aspect-[3/4] rounded-xl overflow-hidden bg-[#FFF9F2] border border-[#EADCD6] flex items-center justify-center"
                >
                  {photo ? (
                    <>
                      <img src={photo.url} alt={`Synced slot ${idx + 1}`} className="w-full h-full object-cover" />
                      <span className="absolute bottom-1.5 left-1.5 px-2 py-0.5 rounded-full bg-[#43322E]/70 text-white text-[10px] truncate max-w-[85%]">
                        {photo.participantName}
                      </span>
                    </>
                  ) : (
                    <span className="text-xs text-[#B49D97] tabular-nums">Slot {idx + 1}</span>
                  )}
                </div>
              );
            })}
          </div>

          <div className="mt-5 space-y-2.5">
            <button
              type="button"
              disabled={ldr.room.photos.length === 0 || merging}
              onClick={handleOpenSharedEditor}
              className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-full bg-[#43322E] hover:bg-[#5B4642] disabled:opacity-45 text-white text-sm font-semibold cursor-pointer"
            >
              {merging ? 'Merging Collage…' : 'Open Shared Editor'}
              <ArrowRight className="w-4 h-4" />
            </button>
            {isHost && ldr.room.photos.length > 0 && (
              <button
                type="button"
                onClick={ldr.clearRoomPhotos}
                className="w-full py-2.5 rounded-full bg-[#F9EAF0] hover:bg-[#F6DCE7] text-[#43322E] text-xs font-semibold cursor-pointer"
              >
                Clear Shots &amp; Shoot Again
              </button>
            )}
          </div>
        </div>
      </div>

      {/* QR Code Modal */}
      {showQr && (
        <div
          className="fixed inset-0 z-50 bg-[#43322E]/45 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setShowQr(false)}
        >
          <div
            className="bg-[#FFF9F2] rounded-[28px] p-7 max-w-xs w-full text-center shadow-2xl border border-[#EADCD6]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-display text-xl text-[#43322E]">Invite QR Code</h3>
              <button type="button" onClick={() => setShowQr(false)} className="text-[#8D716B] cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            {qrDataUrl && (
              <img src={qrDataUrl} alt={`QR code for room ${ldr.room.code}`} className="w-52 h-52 mx-auto rounded-2xl border border-[#EADCD6]" />
            )}
            <p className="mt-3 font-mono text-lg font-bold tracking-[0.2em] text-[#43322E]">{ldr.room.code}</p>
            <p className="mt-1 text-xs text-[#755B55]">Scan with another phone to join this photobooth room directly.</p>
          </div>
        </div>
      )}
    </div>
  );
};
