import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Camera,
  Check,
  FlipHorizontal2,
  Heart,
  RefreshCw,
  RotateCcw,
  Sparkles,
  SwitchCamera,
  Trash2,
  Upload,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { getFrameById } from '../data/frames';
import { buildCssFilter, FILM_GRAIN_SVG_URI, getFilterById, STUDIO_FILTERS } from '../data/filters';
import { CapturedPhoto } from '../types/photobooth';
import { playCountdownBeep, playShutterSound } from '../utils/sound';
import { PhotostripPreview } from './PhotostripPreview';
import { StudioPreferences } from './Navbar';

interface CameraStudioProps {
  frameId: string;
  frameVariantId: string;
  layoutId: string;
  selectedFilterId: string;
  retroGrain?: boolean;
  slotCount: number;
  photos: Array<CapturedPhoto | null>;
  prefs: StudioPreferences;
  onUpdatePrefs: (patch: Partial<StudioPreferences>) => void;
  onChangePhotos: (photos: Array<CapturedPhoto | null>) => void;
  onChangeSlotCount: (count: number) => void;
  onSelectFilter: (filterId: string) => void;
  onToggleRetroGrain?: () => void;
  onFinishToEditor: () => void;
  onOpenFrames: () => void;
  onCancelToHome: () => void;
}

export const CameraStudio: React.FC<CameraStudioProps> = ({
  frameId,
  frameVariantId,
  layoutId,
  selectedFilterId,
  retroGrain = false,
  slotCount,
  photos,
  prefs,
  onUpdatePrefs,
  onChangePhotos,
  onChangeSlotCount,
  onSelectFilter,
  onToggleRetroGrain,
  onFinishToEditor,
  onOpenFrames,
  onCancelToHome,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const timerRef = useRef<number | null>(null);
  const delayTimerRef = useRef<number | null>(null);
  const cancelledRef = useRef(false);
  const pendingWaitCancelRef = useRef<(() => void) | null>(null);
  const photosRef = useRef(photos);
  photosRef.current = photos;

  const [cameraActive, setCameraActive] = useState(false);
  const [cameraLoading, setCameraLoading] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [facingMode, setFacingMode] = useState<'user' | 'environment'>('user');
  const [aspectMode, setAspectMode] = useState<'auto' | '4:3' | '3:4' | '1:1'>('auto');
  const [detectedRatio, setDetectedRatio] = useState<'4:3' | '3:4'>('4:3');

  const [countdownValue, setCountdownValue] = useState<number | null>(null);
  const [isShooting, setIsShooting] = useState(false);
  const [flashKey, setFlashKey] = useState(0);
  const [retakeIndex, setRetakeIndex] = useState<number | null>(null);
  const [dragIndex, setDragIndex] = useState<number | null>(null);

  const countdownSec = prefs.countdownSec;
  const soundEnabled = prefs.soundEnabled;
  const mirrored = prefs.mirrored;

  const activeFrame = getFrameById(frameId);
  const activeFilter = getFilterById(selectedFilterId);
  const liveFilterCss = buildCssFilter(activeFilter.adj, activeFrame.forceGrayscale);
  const effectiveGrain = retroGrain ? Math.max(38, activeFilter.adj.grain ?? 0) : (activeFilter.adj.grain ?? 0);
  const effectiveVignette = activeFilter.adj.vignette ?? 0;
  const effectiveTint = activeFilter.adj.tintColor;

  const activeAspect = aspectMode === 'auto' ? detectedRatio : aspectMode;
  const activeAspectClass =
    activeAspect === '3:4' ? 'aspect-[3/4]' : activeAspect === '1:1' ? 'aspect-square' : 'aspect-[4/3]';
  const targetRatioValue = activeAspect === '3:4' ? 3 / 4 : activeAspect === '1:1' ? 1 : 4 / 3;

  const cancelCountdown = useCallback(() => {
    cancelledRef.current = true;
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (delayTimerRef.current) {
      window.clearTimeout(delayTimerRef.current);
      delayTimerRef.current = null;
    }
    if (pendingWaitCancelRef.current) {
      const cancelFn = pendingWaitCancelRef.current;
      pendingWaitCancelRef.current = null;
      cancelFn();
    }
    setCountdownValue(null);
    setIsShooting(false);
    setRetakeIndex(null);
  }, []);

  const stopCamera = useCallback(() => {
    cancelCountdown();
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
  }, [cancelCountdown]);

  const startCamera = useCallback(
    async (mode: 'user' | 'environment') => {
      setCameraLoading(true);
      setCameraError(null);
      stopCamera();
      try {
        if (!navigator.mediaDevices?.getUserMedia) {
          throw new Error('Camera access is not supported in this browser. You can upload photos instead.');
        }
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: mode },
            width: { ideal: 1280 },
            height: { ideal: 960 },
          },
          audio: false,
        });
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => {});
          const vw = videoRef.current.videoWidth;
          const vh = videoRef.current.videoHeight;
          if (vw && vh) {
            setDetectedRatio(vw >= vh ? '4:3' : '3:4');
          }
        }
        setCameraActive(true);
      } catch (err) {
        const message =
          err instanceof Error && err.name === 'NotAllowedError'
            ? 'Camera permission was denied. Please allow camera access or upload photos below.'
            : err instanceof Error
            ? err.message
            : 'Unable to open camera. You can still upload photos from your device.';
        setCameraError(message);
        setCameraActive(false);
      } finally {
        setCameraLoading(false);
      }
    },
    [stopCamera]
  );

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, [stopCamera]);

  const captureFrame = useCallback((): CapturedPhoto | null => {
    const video = videoRef.current;
    if (!video || !video.videoWidth || !video.videoHeight) return null;

    const vw = video.videoWidth;
    const vh = video.videoHeight;
    const streamRatio = vw / vh;
    let srcX = 0;
    let srcY = 0;
    let srcW = vw;
    let srcH = vh;

    if (streamRatio > targetRatioValue) {
      srcW = vh * targetRatioValue;
      srcX = (vw - srcW) / 2;
    } else if (streamRatio < targetRatioValue) {
      srcH = vw / targetRatioValue;
      srcY = (vh - srcH) / 2;
    }
    // Trim 2px inward from webcam edges so devices never introduce a bright edge seam
    const trim = 2;
    srcX = Math.floor(srcX) + trim;
    srcY = Math.floor(srcY) + trim;
    srcW = Math.max(16, Math.floor(srcW) - trim * 2);
    srcH = Math.max(16, Math.floor(srcH) - trim * 2);

    const maxEdge = 1280;
    const outW = srcW >= srcH ? Math.min(maxEdge, Math.round(srcW)) : Math.round(Math.min(maxEdge, srcH) * targetRatioValue);
    const outH = srcW >= srcH ? Math.round(outW / targetRatioValue) : Math.min(maxEdge, Math.round(srcH));

    const canvas = document.createElement('canvas');
    canvas.width = outW;
    canvas.height = outH;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    if (mirrored && facingMode === 'user') {
      ctx.translate(canvas.width, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(video, srcX, srcY, srcW, srcH, -1, -1, outW + 2, outH + 2);
    if (soundEnabled) playShutterSound();
    setFlashKey((k) => k + 1);
    return {
      id: `cap-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      dataUrl: canvas.toDataURL('image/jpeg', 0.94),
      createdAt: Date.now(),
      source: 'camera',
    };
  }, [facingMode, mirrored, soundEnabled, targetRatioValue]);

  const runSingleCountdown = useCallback(
    (targetIdx: number): Promise<boolean> => {
      return new Promise((resolve) => {
        let settled = false;
        let remaining = countdownSec;
        setCountdownValue(remaining);
        if (soundEnabled) playCountdownBeep(false);

        const finish = (ok: boolean) => {
          if (settled) return;
          settled = true;
          pendingWaitCancelRef.current = null;
          resolve(ok);
        };

        pendingWaitCancelRef.current = () => finish(false);

        const interval = window.setInterval(() => {
          if (cancelledRef.current) {
            window.clearInterval(interval);
            timerRef.current = null;
            finish(false);
            return;
          }
          remaining -= 1;
          if (remaining > 0) {
            setCountdownValue(remaining);
            if (soundEnabled) playCountdownBeep(remaining === 1);
          } else {
            window.clearInterval(interval);
            timerRef.current = null;
            setCountdownValue(null);
            const shot = captureFrame();
            if (shot && !cancelledRef.current) {
              const next = Array.from({ length: slotCount }, (_, i) => photosRef.current[i] ?? null);
              next[targetIdx] = shot;
              onChangePhotos(next);
              finish(true);
            } else {
              finish(false);
            }
          }
        }, 1000);
        timerRef.current = interval;
      });
    },
    [captureFrame, countdownSec, onChangePhotos, slotCount, soundEnabled]
  );

  const startSequence = async (specificIndex?: number) => {
    if (!cameraActive || isShooting) return;
    cancelledRef.current = false;
    setIsShooting(true);
    try {
      if (typeof specificIndex === 'number') {
        setRetakeIndex(specificIndex);
        await runSingleCountdown(specificIndex);
        setRetakeIndex(null);
      } else {
        const working = Array.from({ length: slotCount }, (_, i) => photosRef.current[i] ?? null);
        for (let i = 0; i < slotCount; i++) {
          if (cancelledRef.current) break;
          if (working[i]) continue;
          const captured = await new Promise<CapturedPhoto | null>((resolve) => {
            let settled = false;
            let remaining = countdownSec;
            setRetakeIndex(i);
            setCountdownValue(remaining);
            if (soundEnabled) playCountdownBeep(false);

            const finish = (photo: CapturedPhoto | null) => {
              if (settled) return;
              settled = true;
              pendingWaitCancelRef.current = null;
              resolve(photo);
            };

            pendingWaitCancelRef.current = () => finish(null);

            const interval = window.setInterval(() => {
              if (cancelledRef.current) {
                window.clearInterval(interval);
                timerRef.current = null;
                finish(null);
                return;
              }
              remaining -= 1;
              if (remaining > 0) {
                setCountdownValue(remaining);
                if (soundEnabled) playCountdownBeep(remaining === 1);
              } else {
                window.clearInterval(interval);
                timerRef.current = null;
                setCountdownValue(null);
                finish(cancelledRef.current ? null : captureFrame());
              }
            }, 1000);
            timerRef.current = interval;
          });
          if (!captured || cancelledRef.current) break;
          working[i] = captured;
          onChangePhotos([...working]);
          if (i < slotCount - 1 && working.slice(i + 1).some((p) => !p)) {
            await new Promise<void>((resolve) => {
              let settled = false;
              const done = () => {
                if (settled) return;
                settled = true;
                pendingWaitCancelRef.current = null;
                delayTimerRef.current = null;
                resolve();
              };
              pendingWaitCancelRef.current = done;
              delayTimerRef.current = window.setTimeout(done, 700);
            });
          }
        }
        setRetakeIndex(null);
      }
    } finally {
      pendingWaitCancelRef.current = null;
      setIsShooting(false);
      setCountdownValue(null);
    }
  };

  const handleUploadFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? [])
      .filter((f) => f.type.startsWith('image/'))
      .slice(0, slotCount);
    e.target.value = '';
    if (files.length === 0) return;

    const loadedDataUrls = await Promise.all(
      files.map(
        (file) =>
          new Promise<string | null>((resolve) => {
            const reader = new FileReader();
            reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : null);
            reader.onerror = () => resolve(null);
            reader.readAsDataURL(file);
          })
      )
    );

    const validUrls = loadedDataUrls.filter((u): u is string => Boolean(u));
    if (validUrls.length === 0) return;

    const next = Array.from({ length: slotCount }, (_, i) => photosRef.current[i] ?? null);
    const emptyIndices: number[] = [];
    for (let i = 0; i < slotCount; i++) {
      if (!next[i]) emptyIndices.push(i);
    }

    let overwriteCursor = 0;
    validUrls.forEach((dataUrl, offset) => {
      const targetIdx =
        emptyIndices.length > 0 ? emptyIndices.shift()! : overwriteCursor++ % slotCount;
      next[targetIdx] = {
        id: `up-${Date.now()}-${offset}-${Math.random().toString(36).slice(2, 6)}`,
        dataUrl,
        createdAt: Date.now(),
        source: 'upload',
      };
    });
    onChangePhotos(next);
  };

  const handleSwapPhotos = (from: number, to: number) => {
    if (from === to) return;
    const next = Array.from({ length: slotCount }, (_, i) => photos[i] ?? null);
    const tmp = next[from];
    next[from] = next[to];
    next[to] = tmp;
    onChangePhotos(next);
  };

  const removePhoto = (index: number) => {
    const next = Array.from({ length: slotCount }, (_, i) => photos[i] ?? null);
    next[index] = null;
    onChangePhotos(next);
  };

  const switchCamera = () => {
    const nextMode = facingMode === 'user' ? 'environment' : 'user';
    setFacingMode(nextMode);
    if (cameraActive) {
      startCamera(nextMode);
    }
  };

  const capturedCount = photos.slice(0, slotCount).filter(Boolean).length;
  const currentPhotoNumber = retakeIndex !== null ? retakeIndex + 1 : Math.min(slotCount, capturedCount + 1);
  const stripPhotos = Array.from({ length: slotCount }, (_, i) => photos[i]?.dataUrl ?? '');
  const hasAllPhotos = capturedCount >= slotCount;

  const isWideStrip = Boolean(
    activeFrame.fixedAspect && activeFrame.fixedAspect.width > activeFrame.fixedAspect.height
  );

  return (
    <div className="bg-studio-canvas min-h-[calc(100vh-4rem)]">
      <div className="max-w-7xl mx-auto px-4 sm:px-8 py-6 sm:py-10">
        {/* Mobile compact step bar */}
        <div className="lg:hidden flex items-center justify-between gap-2 mb-5 overflow-x-auto no-scrollbar">
          <button
            type="button"
            onClick={onOpenFrames}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-[#EBDCD8] text-xs font-medium text-[#231819] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span className="w-4 h-4 rounded-full bg-[#231819] text-white text-[10px] inline-flex items-center justify-center">1</span>
            <span>Frame</span>
            <Check className="w-3 h-3 text-[#6E1B30]" />
          </button>
          <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#6E1B30] text-white text-xs font-semibold whitespace-nowrap shrink-0">
            <span className="w-4 h-4 rounded-full border border-white/70 text-[10px] inline-flex items-center justify-center">2</span>
            <span>Take Photo</span>
          </span>
          <button
            type="button"
            disabled={capturedCount === 0}
            onClick={onFinishToEditor}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-[#EBDCD8] text-xs font-medium text-[#6F5A5C] disabled:opacity-45 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span className="w-4 h-4 rounded-full bg-[#FAF0ED] text-[#6F5A5C] text-[10px] inline-flex items-center justify-center">3</span>
            <span>Preview</span>
          </button>
          <button
            type="button"
            disabled={capturedCount === 0}
            onClick={onFinishToEditor}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-[#EBDCD8] text-xs font-medium text-[#6F5A5C] disabled:opacity-45 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span className="w-4 h-4 rounded-full bg-[#FAF0ED] text-[#6F5A5C] text-[10px] inline-flex items-center justify-center">4</span>
            <span>Download</span>
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
          {/* Left Column: Vertical 4-step studio rail + handwritten note */}
          <aside className="hidden lg:flex lg:col-span-2 flex-col justify-between min-h-[470px] pt-6">
            <div className="space-y-3">
              {/* Step 1: Select Frame */}
              <button
                type="button"
                onClick={onOpenFrames}
                className="w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-full bg-white border border-[#EBDCD8] hover:border-[#D9A1AF] text-xs font-medium text-[#231819] transition-colors cursor-pointer"
              >
                <span className="inline-flex items-center gap-2 truncate">
                  <span className="w-5 h-5 rounded-full bg-[#231819] text-white text-[11px] font-semibold inline-flex items-center justify-center shrink-0">
                    1
                  </span>
                  <span className="truncate">Select Frame</span>
                </span>
                <span className="w-4 h-4 rounded-full bg-[#231819] text-white inline-flex items-center justify-center shrink-0">
                  <Check className="w-2.5 h-2.5 stroke-[2.6]" />
                </span>
              </button>

              {/* Step 2: Take Photo (active wine pill) */}
              <div className="w-full flex items-center gap-2 px-3 py-2.5 rounded-full bg-[#6E1B30] text-white text-xs font-semibold shadow-[0_8px_18px_rgba(110,27,48,0.22)]">
                <span className="w-5 h-5 rounded-full border border-white/75 text-[11px] inline-flex items-center justify-center shrink-0">
                  2
                </span>
                <span className="truncate">Take Photo</span>
              </div>

              {/* Step 3: Preview */}
              <button
                type="button"
                disabled={capturedCount === 0}
                onClick={onFinishToEditor}
                className="w-full flex items-center gap-2 px-3 py-2.5 rounded-full bg-white/80 border border-[#EBDCD8] hover:border-[#D9A1AF] text-xs font-medium text-[#6F5A5C] disabled:opacity-55 transition-colors cursor-pointer"
              >
                <span className="w-5 h-5 rounded-full bg-[#FAF0ED] text-[#6F5A5C] text-[11px] inline-flex items-center justify-center shrink-0">
                  3
                </span>
                <span className="truncate">Preview</span>
              </button>

              {/* Step 4: Download */}
              <button
                type="button"
                disabled={capturedCount === 0}
                onClick={onFinishToEditor}
                className="w-full flex items-center gap-2 px-3 py-2.5 rounded-full bg-white/80 border border-[#EBDCD8] hover:border-[#D9A1AF] text-xs font-medium text-[#6F5A5C] disabled:opacity-55 transition-colors cursor-pointer"
              >
                <span className="w-5 h-5 rounded-full bg-[#FAF0ED] text-[#6F5A5C] text-[11px] inline-flex items-center justify-center shrink-0">
                  4
                </span>
                <span className="truncate">Download</span>
              </button>
            </div>

            <div className="pt-12 pl-2 -rotate-6 select-none">
              <p className="font-hand text-[1.75rem] leading-[1.05] text-[#231819]">
                Smile!
                <br />
                You&apos;re doing
                <br />
                great{' '}
                <Heart className="inline-block w-5 h-5 stroke-[1.7] -mt-1" aria-hidden="true" />
              </p>
            </div>
          </aside>

          {/* Center Column: Camera viewfinder card + signature shutter row */}
          <div className="min-w-0 w-full lg:col-span-7 flex flex-col items-center">
            <div className="w-full min-w-0 bg-white border border-[#EBDCD8] rounded-[24px] sm:rounded-[28px] p-3 sm:p-5 shadow-[0_14px_38px_rgba(35,24,25,0.06)]">
              <div className="flex justify-center">
                <div
                  className={`relative w-full ${
                    activeAspect === '3:4'
                      ? 'max-w-[400px]'
                      : activeAspect === '1:1'
                      ? 'max-w-[460px]'
                      : 'max-w-full'
                  } ${activeAspectClass} rounded-[18px] overflow-hidden bg-gradient-to-br from-[#CFC2BB] via-[#B8A7A0] to-[#A6948E] flex items-center justify-center`}
                >
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    onLoadedMetadata={(e) => {
                      const v = e.currentTarget;
                      if (v.videoWidth && v.videoHeight) {
                        setDetectedRatio(v.videoWidth >= v.videoHeight ? '4:3' : '3:4');
                      }
                    }}
                    style={{
                      filter: liveFilterCss,
                      transform: facingMode === 'user' ? 'scaleX(-1)' : undefined,
                      WebkitTransform: facingMode === 'user' ? 'scaleX(-1)' : undefined,
                    }}
                    className={`w-full h-full object-cover object-center transition-opacity duration-300 ${
                      cameraActive ? 'opacity-100' : 'opacity-0 absolute inset-0'
                    }`}
                  />

                  {/* Live Filter Effects (tint, vignette, film grain) over viewfinder */}
                  {cameraActive && effectiveTint && (
                    <div
                      className="pointer-events-none absolute inset-0 z-[4]"
                      style={{ backgroundColor: effectiveTint }}
                    />
                  )}
                  {cameraActive && effectiveVignette > 0 && (
                    <div
                      className="pointer-events-none absolute inset-0 z-[5]"
                      style={{
                        background: `radial-gradient(circle, transparent 42%, rgba(20, 12, 12, ${(effectiveVignette / 100) * 0.65}) 100%)`,
                      }}
                    />
                  )}
                  {cameraActive && effectiveGrain > 0 && (
                    <div
                      className="pointer-events-none absolute inset-0 z-[6] mix-blend-overlay"
                      style={{
                        backgroundImage: FILM_GRAIN_SVG_URI,
                        opacity: Math.min(0.6, (effectiveGrain / 100) * 0.75),
                      }}
                    />
                  )}

                  {/* Subtle white viewfinder corner L-brackets matching mockup */}
                  <div className="pointer-events-none absolute inset-4 sm:inset-6 z-10">
                    <span className="absolute top-0 left-0 w-6 h-6 border-t-[1.5px] border-l-[1.5px] border-white/85 rounded-tl-[2px]" />
                    <span className="absolute top-0 right-0 w-6 h-6 border-t-[1.5px] border-r-[1.5px] border-white/85 rounded-tr-[2px]" />
                    <span className="absolute bottom-0 left-0 w-6 h-6 border-b-[1.5px] border-l-[1.5px] border-white/85 rounded-bl-[2px]" />
                    <span className="absolute bottom-0 right-0 w-6 h-6 border-b-[1.5px] border-r-[1.5px] border-white/85 rounded-br-[2px]" />
                  </div>

                  {/* Flash overlay */}
                  {flashKey > 0 && (
                    <div
                      key={flashKey}
                      className="pointer-events-none absolute inset-0 bg-white animate-flash z-20"
                    />
                  )}

                  {/* Circular Countdown Overlay */}
                  {countdownValue !== null && (
                    <div className="pointer-events-none absolute inset-0 bg-[#231819]/18 flex items-center justify-center z-10">
                      <div className="w-28 h-28 sm:w-32 sm:h-32 rounded-full border-2 border-white/85 flex items-center justify-center backdrop-blur-[2px]">
                        <span className="font-sans text-6xl sm:text-7xl font-light text-white tabular-nums leading-none">
                          {countdownValue}
                        </span>
                      </div>
                    </div>
                  )}

                  {/* Idle / Permission Prompt */}
                  {!cameraActive && (
                    <div className="relative z-10 px-6 text-center max-w-sm text-white">
                      <div className="w-16 h-16 rounded-full border border-white/75 flex items-center justify-center mx-auto mb-4 bg-[#231819]/15">
                        <Camera className="w-7 h-7 text-white" />
                      </div>
                      <h2 className="font-display italic text-2xl sm:text-3xl font-medium drop-shadow-xs">
                        {cameraLoading ? 'Opening camera…' : 'Ready when you are'}
                      </h2>
                      <p className="mt-2 text-xs sm:text-sm text-white/90">
                        Your camera stays private inside your browser.
                      </p>
                      {cameraError && (
                        <p className="mt-3 text-xs text-white bg-[#6E1B30]/85 px-3.5 py-2 rounded-xl">
                          {cameraError}
                        </p>
                      )}
                      <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
                        <button
                          type="button"
                          disabled={cameraLoading}
                          onClick={() => startCamera(facingMode)}
                          className="px-6 py-2.5 rounded-full bg-[#6E1B30] hover:bg-[#571425] text-white text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60"
                        >
                          {cameraLoading ? 'Requesting…' : 'Allow Camera'}
                        </button>
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-white/90 hover:bg-white text-[#231819] text-sm font-medium transition-colors cursor-pointer"
                        >
                          <Upload className="w-4 h-4" />
                          <span>Upload</span>
                        </button>
                      </div>
                    </div>
                  )}

                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={handleUploadFiles}
                    className="hidden"
                  />
                </div>
              </div>

              {/* Photo counter & signature circular shutter row */}
              <div className="pt-4 pb-1 flex flex-col items-center">
                <p className="text-sm font-medium text-[#231819] tabular-nums">
                  {isShooting
                    ? `Capturing ${currentPhotoNumber} / ${slotCount}`
                    : `Photo ${capturedCount} / ${slotCount}`}
                </p>

                <div className="mt-4 flex items-center justify-center gap-3 sm:gap-6 w-full">
                  {/* Retake button */}
                  <button
                    type="button"
                    disabled={capturedCount === 0 || isShooting}
                    onClick={() => {
                      const lastIdx = (() => {
                        for (let i = slotCount - 1; i >= 0; i--) {
                          if (photos[i]) return i;
                        }
                        return -1;
                      })();
                      if (lastIdx >= 0) {
                        const next = Array.from({ length: slotCount }, (_, i) => photos[i] ?? null);
                        next[lastIdx] = null;
                        onChangePhotos(next);
                      }
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 sm:px-5 py-2.5 rounded-full bg-white border border-[#EBDCD8] hover:border-[#6E1B30] text-[#231819] text-xs sm:text-sm font-medium disabled:opacity-40 transition-colors cursor-pointer min-w-[82px] sm:min-w-[96px] justify-center"
                  >
                    <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                    <span>Retake</span>
                  </button>

                  {/* Big centered burgundy shutter circle */}
                  <button
                    type="button"
                    aria-label={
                      !cameraActive
                        ? 'Open camera'
                        : hasAllPhotos
                        ? 'Continue to Preview'
                        : 'Take photo'
                    }
                    disabled={isShooting}
                    onClick={() => {
                      if (!cameraActive) {
                        startCamera(facingMode);
                      } else if (hasAllPhotos) {
                        onFinishToEditor();
                      } else {
                        startSequence();
                      }
                    }}
                    className="w-16 h-16 sm:w-[70px] sm:h-[70px] rounded-full bg-white border-2 border-[#EBDCD8] p-1.5 shadow-[0_8px_22px_rgba(110,27,48,0.18)] hover:scale-105 active:scale-95 transition-transform cursor-pointer disabled:opacity-60"
                  >
                    <span className="w-full h-full rounded-full bg-[#6E1B30] hover:bg-[#571425] text-white flex items-center justify-center transition-colors">
                      {hasAllPhotos ? (
                        <Check className="w-6 h-6" />
                      ) : (
                        <Camera className="w-6 h-6" />
                      )}
                    </span>
                  </button>

                  {/* Cancel button */}
                  <button
                    type="button"
                    onClick={() => {
                      if (isShooting) {
                        cancelCountdown();
                      } else {
                        onCancelToHome();
                      }
                    }}
                    className="inline-flex items-center justify-center px-3.5 sm:px-5 py-2.5 rounded-full bg-white border border-[#EBDCD8] hover:border-[#6E1B30] text-[#231819] text-xs sm:text-sm font-medium transition-colors cursor-pointer min-w-[82px] sm:min-w-[96px]"
                  >
                    Cancel
                  </button>
                </div>

                {hasAllPhotos && (
                  <button
                    type="button"
                    onClick={onFinishToEditor}
                    className="mt-4 px-7 py-2.5 rounded-full bg-[#6E1B30] hover:bg-[#571425] text-white text-sm font-semibold transition-colors cursor-pointer"
                  >
                    Preview &amp; Download →
                  </button>
                )}
              </div>
            </div>

            {/* Compact secondary studio controls */}
            <div className="mt-4 w-full min-w-0 bg-white border border-[#EBDCD8] rounded-2xl px-3.5 sm:px-4 py-3 flex flex-col sm:flex-row sm:flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-1.5 max-w-full">
                {([
                  { id: 'auto', label: 'Auto' },
                  { id: '4:3', label: '4:3' },
                  { id: '3:4', label: '3:4' },
                  { id: '1:1', label: '1:1' },
                ] as const).map((ratio) => (
                  <button
                    key={ratio.id}
                    type="button"
                    onClick={() => setAspectMode(ratio.id)}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-semibold cursor-pointer transition-colors ${
                      aspectMode === ratio.id
                        ? 'bg-[#6E1B30] text-white'
                        : 'bg-[#FDF6F2] text-[#6F5A5C] hover:bg-[#FAF0ED]'
                    }`}
                  >
                    {ratio.label}
                  </button>
                ))}

                <span className="mx-1 text-[#EBDCD8]">|</span>

                {([3, 5, 10] as const).map((sec) => (
                  <button
                    key={sec}
                    type="button"
                    onClick={() => onUpdatePrefs({ countdownSec: sec })}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-semibold tabular-nums cursor-pointer transition-colors ${
                      countdownSec === sec
                        ? 'bg-[#F3DCE2] text-[#6E1B30]'
                        : 'bg-[#FDF6F2] text-[#6F5A5C] hover:bg-[#FAF0ED]'
                    }`}
                  >
                    {sec}s
                  </button>
                ))}

                <span className="mx-1 text-[#EBDCD8]">|</span>

                {[1, 2, 3, 4, 5, 6].map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => onChangeSlotCount(c)}
                    className={`px-2 py-1 rounded-full text-[11px] font-semibold tabular-nums cursor-pointer transition-colors ${
                      slotCount === c
                        ? 'bg-[#231819] text-white'
                        : 'bg-[#FDF6F2] text-[#6F5A5C] hover:bg-[#FAF0ED]'
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  title="Mirror saved photo (front camera)"
                  aria-label="Toggle mirror saved photo"
                  onClick={() => onUpdatePrefs({ mirrored: !mirrored })}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full border text-[11px] font-medium whitespace-nowrap cursor-pointer ${
                    mirrored
                      ? 'bg-[#FAF0ED] border-[#D9A1AF] text-[#6E1B30]'
                      : 'bg-white border-[#EBDCD8] text-[#6F5A5C]'
                  }`}
                >
                  <FlipHorizontal2 className="w-3.5 h-3.5 shrink-0" />
                  <span>{mirrored ? 'Mirror: On' : 'Mirror: Off'}</span>
                </button>
                <button
                  type="button"
                  title="Switch camera"
                  aria-label="Switch front or rear camera"
                  onClick={switchCamera}
                  className="p-1.5 rounded-full bg-white border border-[#EBDCD8] text-[#6F5A5C] hover:text-[#6E1B30] cursor-pointer"
                >
                  <SwitchCamera className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  title="Shutter sound"
                  aria-label="Toggle shutter sound"
                  onClick={() => onUpdatePrefs({ soundEnabled: !soundEnabled })}
                  className="p-1.5 rounded-full bg-white border border-[#EBDCD8] text-[#6F5A5C] hover:text-[#6E1B30] cursor-pointer"
                >
                  {soundEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
                </button>
                <button
                  type="button"
                  title="Upload photos"
                  aria-label="Upload photos"
                  onClick={() => fileInputRef.current?.click()}
                  className="p-1.5 rounded-full bg-white border border-[#EBDCD8] text-[#6F5A5C] hover:text-[#6E1B30] cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Dedicated Filter & Effects Strip */}
            <div className="mt-3 w-full min-w-0 bg-white border border-[#EBDCD8] rounded-2xl px-3.5 py-2.5">
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#231819]">
                  <Sparkles className="w-3.5 h-3.5 text-[#DE7E64]" />
                  <span>Filter &amp; Effects</span>
                </span>
                {onToggleRetroGrain && (
                  <button
                    type="button"
                    onClick={onToggleRetroGrain}
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-medium border cursor-pointer transition-colors ${
                      retroGrain
                        ? 'bg-[#6E1B30] text-white border-[#6E1B30]'
                        : 'bg-[#FDF6F2] text-[#6F5A5C] border-[#EBDCD8] hover:border-[#D9A1AF]'
                    }`}
                  >
                    Film Grain {retroGrain ? 'On' : 'Off'}
                  </button>
                )}
              </div>
              <div className="w-full flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                {STUDIO_FILTERS.map((flt) => {
                  const active = selectedFilterId === flt.id;
                  return (
                    <button
                      key={flt.id}
                      type="button"
                      onClick={() => onSelectFilter(flt.id)}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium whitespace-nowrap shrink-0 border cursor-pointer transition-colors ${
                        active
                          ? 'bg-[#6E1B30] text-white border-[#6E1B30]'
                          : 'bg-[#FDF6F2] text-[#4F4041] border-[#EBDCD8] hover:border-[#D9A1AF]'
                      }`}
                    >
                      <span
                        className="w-3 h-3 rounded-full border border-white/80 shrink-0"
                        style={{ backgroundColor: flt.swatch }}
                      />
                      <span>{flt.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right Column: Live Photostrip preview + slot actions */}
          <aside className="min-w-0 w-full lg:col-span-3 flex flex-col items-center">
            <div className="w-full max-w-[260px] flex flex-col items-center">
              <PhotostripPreview
                frameId={frameId}
                frameVariantId={frameVariantId}
                layoutId={layoutId}
                photos={capturedCount > 0 ? stripPhotos.map((p) => p || '') : undefined}
                filterCss={liveFilterCss}
                effectTint={effectiveTint}
                effectVignette={effectiveVignette}
                effectGrain={effectiveGrain}
                showDate={false}
                className={
                  isWideStrip
                    ? 'w-full rounded-md shadow-[0_18px_42px_rgba(35,24,25,0.12)]'
                    : 'w-[178px] sm:w-[196px] rounded-md shadow-[0_18px_42px_rgba(35,24,25,0.12)]'
                }
              />

              {/* Individual slot manager thumbnails */}
              <div className="mt-5 w-full bg-white border border-[#EBDCD8] rounded-2xl p-3">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[11px] font-semibold text-[#231819]">Captured slots</span>
                  <span className="text-[11px] text-[#6F5A5C] tabular-nums">
                    {capturedCount} / {slotCount}
                  </span>
                </div>
                <div className="grid grid-cols-4 lg:grid-cols-2 gap-2">
                  {Array.from({ length: slotCount }).map((_, idx) => {
                    const shot = photos[idx];
                    return (
                      <div
                        key={idx}
                        draggable={Boolean(shot)}
                        onDragStart={() => setDragIndex(idx)}
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={() => {
                          if (dragIndex !== null) handleSwapPhotos(dragIndex, idx);
                          setDragIndex(null);
                        }}
                        className={`group relative aspect-[4/3] rounded-lg overflow-hidden border ${
                          retakeIndex === idx
                            ? 'border-[#6E1B30] ring-2 ring-[#F3DCE2]'
                            : 'border-[#EBDCD8]'
                        } bg-[#FDF6F2] flex items-center justify-center`}
                      >
                        {shot ? (
                          <>
                            <img
                              src={shot.dataUrl}
                              alt={`Captured shot ${idx + 1}`}
                              className="w-full h-full object-cover scale-[1.02] cursor-grab"
                              style={{ filter: liveFilterCss }}
                            />
                            <div className="absolute inset-x-0 bottom-0 p-1 bg-gradient-to-t from-[#231819]/75 to-transparent flex items-center justify-between opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                              <button
                                type="button"
                                title="Retake slot"
                                disabled={!cameraActive || isShooting}
                                onClick={() => startSequence(idx)}
                                className="p-1 rounded-full bg-white/95 text-[#231819] disabled:opacity-40 cursor-pointer"
                              >
                                <RefreshCw className="w-2.5 h-2.5" />
                              </button>
                              <button
                                type="button"
                                title="Delete slot"
                                disabled={isShooting}
                                onClick={() => removePhoto(idx)}
                                className="p-1 rounded-full bg-white/95 text-[#6E1B30] disabled:opacity-40 cursor-pointer"
                              >
                                <Trash2 className="w-2.5 h-2.5" />
                              </button>
                            </div>
                          </>
                        ) : (
                          <span className="text-[10px] font-medium text-[#9B8688] tabular-nums">
                            {idx + 1}
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
};
