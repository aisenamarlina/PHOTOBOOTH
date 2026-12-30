import React, { useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  Check,
  Download,
  Heart,
  Home,
  Image as ImageIcon,
  Layers,
  RotateCcw,
  Share2,
  SlidersHorizontal,
  Smile,
  Trash2,
  Type,
  Upload,
} from 'lucide-react';
import { FRAMES, getFrameById, getFramePaddingPct, getFrameVariant, isCustomFullFrame, isFrameCompatibleWithCount } from '../data/frames';
import { buildCssFilter, FILM_GRAIN_SVG_URI, getFilterById, STUDIO_FILTERS } from '../data/filters';
import { getBestLayoutForCount, getLayoutById, LAYOUT_PRESETS, STUDIO_BG_COLORS } from '../data/layouts';
import { buildStickerDataUrl, getStickerById, STICKER_CATEGORIES, STICKERS } from '../data/stickers';
import {
  BoothMode,
  CapturedPhoto,
  CollageConfig,
  DEFAULT_ADJUSTMENT,
  PhotoAdjustment,
  PlacedSticker,
  SavedMemory,
  StickerCategory,
  TextOverlay,
} from '../types/photobooth';
import { exportCompositionDataUrl, formatStudioDate, triggerDownload } from '../utils/canvasExporter';
import { FrameArtworkBackdrop, FrameArtworkOverlay } from './FrameArtworkOverlay';
import { LayoutThumbnail } from './LayoutThumbnail';
import { PhotostripPreview } from './PhotostripPreview';

interface PhotoEditorProps {
  mode: BoothMode;
  frameId: string;
  frameVariantId: string;
  selectedFilterId?: string;
  config: CollageConfig;
  photos: Array<CapturedPhoto | null>;
  onChangeFrame: (frameId: string, variantId: string) => void;
  onUpdateConfig: (patch: Partial<CollageConfig>) => void;
  onSelectLayout: (layoutId: string) => void;
  onChangePhotos: (photos: Array<CapturedPhoto | null>) => void;
  onSaveMemory: (memory: SavedMemory) => { ok: boolean; error?: string };
  onTakeAgain?: () => void;
  onBackHome?: () => void;
}

type EditorTab = 'frame' | 'adjust' | 'stickers' | 'text';

export const PhotoEditor: React.FC<PhotoEditorProps> = ({
  mode,
  frameId,
  frameVariantId,
  selectedFilterId,
  config,
  photos,
  onChangeFrame,
  onUpdateConfig,
  onSelectLayout,
  onChangePhotos,
  onSaveMemory,
  onTakeAgain,
  onBackHome,
}) => {
  const canvasBoxRef = useRef<HTMLDivElement | null>(null);
  const editorSectionRef = useRef<HTMLDivElement | null>(null);
  const uploadInputRef = useRef<HTMLInputElement | null>(null);
  const feedbackTimerRef = useRef<number | null>(null);

  const initialPreset = getFilterById(selectedFilterId);
  const [activeTab, setActiveTab] = useState<EditorTab>('frame');
  const [frameFilterMode, setFrameFilterMode] = useState<'all' | 'matching'>('all');
  const [showCustomize, setShowCustomize] = useState(false);
  const [stickerCat, setStickerCat] = useState<'All' | StickerCategory>('All');
  const [globalAdj, setGlobalAdj] = useState<PhotoAdjustment>({
    ...DEFAULT_ADJUSTMENT,
    ...(initialPreset?.adj ?? {}),
    grain: config.retroGrain ? Math.max(38, initialPreset?.adj.grain ?? 0) : (initialPreset?.adj.grain ?? 0),
  });
  const [selectedSlotIdx, setSelectedSlotIdx] = useState<number | null>(null);
  const [stickers, setStickers] = useState<PlacedSticker[]>([]);
  const [textOverlays, setTextOverlays] = useState<TextOverlay[]>([]);
  const [selectedOverlay, setSelectedOverlay] = useState<{ kind: 'sticker' | 'text'; id: string } | null>(null);

  const [newTextValue, setNewTextValue] = useState('');
  const [newTextFont, setNewTextFont] = useState<TextOverlay['font']>('Caveat');
  const [newTextColor, setNewTextColor] = useState('#8D716B');

  const [exporting, setExporting] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [dragging, setDragging] = useState<{ kind: 'sticker' | 'text'; id: string } | null>(null);
  const [dragSlotFrom, setDragSlotFrom] = useState<number | null>(null);

  const frame = getFrameById(frameId);
  const variant = getFrameVariant(frame, frameVariantId);
  const layout = getLayoutById(config.layoutId);
  const hasImageFrame = Boolean(frame.backgroundImageUrl || frame.overlayImageUrl);
  const useExactFrame = Boolean(hasImageFrame && frame.exactSlots);
  const slots = useExactFrame ? frame.exactSlots! : config.customSlots.length > 0 ? config.customSlots : layout.defaultSlots;

  const filteredStickers = useMemo(() => {
    return STICKERS.filter((s) => stickerCat === 'All' || s.category === stickerCat);
  }, [stickerCat]);

  const currentAdjustment: PhotoAdjustment =
    selectedSlotIdx !== null
      ? { ...DEFAULT_ADJUSTMENT, ...globalAdj, ...(photos[selectedSlotIdx]?.adjustment ?? {}) }
      : globalAdj;

  const updateAdjustment = (patch: Partial<PhotoAdjustment>) => {
    if (selectedSlotIdx !== null && photos[selectedSlotIdx]) {
      const next = [...photos];
      const target = next[selectedSlotIdx]!;
      next[selectedSlotIdx] = {
        ...target,
        adjustment: { ...(target.adjustment ?? {}), ...patch },
      };
      onChangePhotos(next);
    } else {
      setGlobalAdj((prev) => ({ ...prev, ...patch }));
    }
  };

  const addSticker = (stickerId: string) => {
    const def = getStickerById(stickerId);
    const id = `stk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setStickers((prev) => [
      ...prev,
      {
        id,
        stickerId,
        x: 0.25 + Math.random() * 0.5,
        y: 0.2 + Math.random() * 0.55,
        scale: 1,
        rotation: Math.round((Math.random() - 0.5) * 18),
        color: def?.color,
      },
    ]);
    setSelectedOverlay({ kind: 'sticker', id });
  };

  const addTextOverlay = () => {
    if (!newTextValue.trim()) return;
    const id = `txt-${Date.now()}`;
    setTextOverlays((prev) => [
      ...prev,
      {
        id,
        text: newTextValue.trim(),
        font: newTextFont,
        color: newTextColor,
        size: newTextFont === 'Caveat' ? 44 : 28,
        x: 0.5,
        y: 0.86,
        rotation: 0,
      },
    ]);
    setNewTextValue('');
    setSelectedOverlay({ kind: 'text', id });
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging || !canvasBoxRef.current) return;
    const rect = canvasBoxRef.current.getBoundingClientRect();
    const nx = Math.max(0.05, Math.min(0.95, (e.clientX - rect.left) / rect.width));
    const ny = Math.max(0.04, Math.min(0.96, (e.clientY - rect.top) / rect.height));
    if (dragging.kind === 'sticker') {
      setStickers((prev) => prev.map((s) => (s.id === dragging.id ? { ...s, x: nx, y: ny } : s)));
    } else {
      setTextOverlays((prev) => prev.map((t) => (t.id === dragging.id ? { ...t, x: nx, y: ny } : t)));
    }
  };

  const handleUploadIntoSlot = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? [])
      .filter((f) => f.type.startsWith('image/'))
      .slice(0, slots.length);
    e.target.value = '';
    if (!files.length) return;

    const loadedUrls = await Promise.all(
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
    const validUrls = loadedUrls.filter((u): u is string => Boolean(u));
    if (!validUrls.length) return;

    const next = Array.from({ length: slots.length }, (_, i) => photos[i] ?? null);
    if (selectedSlotIdx !== null && validUrls.length === 1) {
      next[selectedSlotIdx] = {
        id: `ed-up-${Date.now()}-0`,
        dataUrl: validUrls[0],
        createdAt: Date.now(),
        source: 'upload',
      };
      onChangePhotos(next);
      return;
    }

    const emptyIndices: number[] = [];
    for (let i = 0; i < slots.length; i++) {
      if (!next[i]) emptyIndices.push(i);
    }
    let idx = selectedSlotIdx ?? 0;

    validUrls.forEach((dataUrl, offset) => {
      const targetIdx =
        selectedSlotIdx === null && emptyIndices.length > 0
          ? emptyIndices.shift()!
          : (idx + offset) % slots.length;
      next[targetIdx] = {
        id: `ed-up-${Date.now()}-${offset}-${Math.random().toString(36).slice(2, 6)}`,
        dataUrl,
        createdAt: Date.now(),
        source: 'upload',
      };
    });
    onChangePhotos(next);
  };

  const handleSwapSlots = (from: number, to: number) => {
    if (from === to) return;
    const next = Array.from({ length: slots.length }, (_, i) => photos[i] ?? null);
    const tmp = next[from];
    next[from] = next[to];
    next[to] = tmp;
    onChangePhotos(next);
  };

  const flashNotice = (msg: string) => {
    if (feedbackTimerRef.current) {
      window.clearTimeout(feedbackTimerRef.current);
    }
    setFeedback(msg);
    feedbackTimerRef.current = window.setTimeout(() => {
      setFeedback(null);
      feedbackTimerRef.current = null;
    }, 2800);
  };

  const handleExport = async (format: 'png' | 'jpeg') => {
    setExporting(true);
    try {
      const dataUrl = await exportCompositionDataUrl(
        {
          frameId,
          frameVariantId,
          config,
          photos,
          globalAdjustment: globalAdj,
          stickers,
          textOverlays,
          scale: 2,
        },
        format,
        0.95
      );
      const stamp = new Date().toISOString().slice(0, 10);
      triggerDownload(dataUrl, `senea-photostrip-${stamp}.${format === 'jpeg' ? 'jpg' : 'png'}`);
      flashNotice(`Downloaded high-res ${format === 'jpeg' ? 'JPG' : 'PNG'}!`);
    } catch {
      flashNotice('Export failed — please try again.');
    } finally {
      setExporting(false);
    }
  };

  const handleSave = async () => {
    setExporting(true);
    try {
      const dataUrl = await exportCompositionDataUrl(
        {
          frameId,
          frameVariantId,
          config,
          photos,
          globalAdjustment: globalAdj,
          stickers,
          textOverlays,
          scale: 1,
        },
        'jpeg',
        0.82
      );
      const res = onSaveMemory({
        id: `mem-${Date.now()}`,
        title: config.customCaption.trim() || frame.name,
        mode,
        frameName: frame.name,
        layoutName: layout.name,
        photoCount: slots.length,
        dataUrl,
        createdAt: Date.now(),
      });
      flashNotice(res.ok ? 'Saved to Your Memories!' : res.error || 'Could not save memory.');
    } finally {
      setExporting(false);
    }
  };

  const handleShare = async () => {
    setExporting(true);
    try {
      const dataUrl = await exportCompositionDataUrl(
        {
          frameId,
          frameVariantId,
          config,
          photos,
          globalAdjustment: globalAdj,
          stickers,
          textOverlays,
          scale: 1.5,
        },
        'png'
      );
      const blob = await (await fetch(dataUrl)).blob();
      const file = new File([blob], 'senea-memory.png', { type: 'image/png' });
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({
          title: 'SENÉA Photostrip',
          text: 'Made with SENÉA — Your Little Moment Studio ♡',
          files: [file],
        });
      } else {
        triggerDownload(dataUrl, 'senea-memory.png');
        flashNotice('Saved PNG so you can share it anywhere!');
      }
    } catch {
      // ignore user cancel
    } finally {
      setExporting(false);
    }
  };

  const selectedStickerObj =
    selectedOverlay?.kind === 'sticker' ? stickers.find((s) => s.id === selectedOverlay.id) : undefined;
  const selectedTextObj =
    selectedOverlay?.kind === 'text' ? textOverlays.find((t) => t.id === selectedOverlay.id) : undefined;

  const isNoFrame = frame.decoration === 'no-frame';
  const pad = useExactFrame || isNoFrame ? { top: 0, right: 0, bottom: 0, left: 0 } : getFramePaddingPct(frame, layout);
  const padTopPct = pad.top;
  const padRightPct = pad.right;
  const padBottomPct = pad.bottom;
  const padLeftPct = pad.left;
  const isCustomTicket = isCustomFullFrame(frame);
  const textZone = isNoFrame ? undefined : layout.textZone;
  const isCompactBar = Boolean(textZone?.compact);
  const isLandscape = (useExactFrame && frame.fixedAspect ? frame.fixedAspect.width : config.canvasWidth) > (useExactFrame && frame.fixedAspect ? frame.fixedAspect.height : config.canvasHeight);

  const readyStripPhotos = slots.map((_, idx) => photos[idx]?.dataUrl ?? '');
  const hasAnyCapturedPhoto = photos.some(Boolean);
  const readyFilterCss = buildCssFilter(globalAdj, frame.forceGrayscale);

  return (
    <div className="bg-studio-canvas min-h-[calc(100vh-4rem)]">
      <div className="max-w-7xl mx-auto px-4 sm:px-8 py-8 sm:py-12">
        {/* Ready & Download Hero — matching the Bottom-Right mockup */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center pb-10 sm:pb-14">
          <div className="min-w-0 w-full lg:col-span-6 flex items-center justify-center relative">
            <div className="hidden sm:block mr-5 -rotate-12 select-none self-end pb-14">
              <p className="font-hand text-3xl text-[#231819] whitespace-nowrap">
                Thank you{' '}
                <Heart className="inline-block w-5 h-5 stroke-[1.7] -mt-1" aria-hidden="true" />
              </p>
            </div>
            <div className="-rotate-2 hover:rotate-0 transition-transform duration-300">
              <PhotostripPreview
                frameId={frameId}
                frameVariantId={frameVariantId}
                layoutId={config.layoutId}
                customSlots={useExactFrame ? undefined : config.customSlots}
                photos={hasAnyCapturedPhoto ? readyStripPhotos : undefined}
                bgColor={config.bgColor}
                borderColor={config.borderColor}
                borderWidth={config.borderWidth}
                cornerRadius={config.cornerRadius}
                gap={config.gap}
                caption={config.customCaption.trim()}
                showDate={config.showDateStamp}
                filterCss={readyFilterCss}
                className={
                  isLandscape
                    ? 'w-[280px] sm:w-[340px] rounded-md shadow-[0_22px_54px_rgba(35,24,25,0.16)]'
                    : 'w-[196px] sm:w-[228px] rounded-md shadow-[0_22px_54px_rgba(35,24,25,0.16)]'
                }
              />
            </div>
          </div>

          <div className="min-w-0 w-full lg:col-span-6 flex flex-col items-center lg:items-start text-center lg:text-left">
            <h1 className="font-display italic text-4xl sm:text-5xl lg:text-[3.5rem] leading-[1.08] font-medium text-[#231819] [text-wrap:balance]">
              Your Photo is Ready!{' '}
              <Heart
                className="inline-block w-8 h-8 sm:w-9 sm:h-9 stroke-[1.5] text-[#231819] align-middle -mt-1.5"
                aria-hidden="true"
              />
            </h1>
            <p className="mt-3 text-sm sm:text-base text-[#6F5A5C] max-w-sm">
              Download and keep the memories forever!
            </p>

            {/* Primary stacked action buttons matching mockup */}
            <div className="mt-7 w-full max-w-[290px] flex flex-col gap-3">
              <button
                type="button"
                disabled={exporting}
                onClick={() => handleExport('png')}
                className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-6 rounded-full bg-[#6E1B30] hover:bg-[#571425] disabled:opacity-60 text-white text-sm font-semibold transition-colors cursor-pointer shadow-[0_10px_24px_rgba(110,27,48,0.22)]"
              >
                <Download className="w-4 h-4" />
                <span>{exporting ? 'Preparing…' : 'Download Photo'}</span>
              </button>

              {onTakeAgain && (
                <button
                  type="button"
                  onClick={onTakeAgain}
                  className="w-full inline-flex items-center justify-center gap-2 py-3 px-6 rounded-full bg-white hover:bg-[#FAF0ED] border border-[#EBDCD8] text-[#231819] text-sm font-medium transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Take Again</span>
                </button>
              )}

              {onBackHome && (
                <button
                  type="button"
                  onClick={onBackHome}
                  className="w-full inline-flex items-center justify-center gap-2 py-3 px-6 rounded-full bg-white hover:bg-[#FAF0ED] border border-[#EBDCD8] text-[#231819] text-sm font-medium transition-colors cursor-pointer"
                >
                  <Home className="w-4 h-4" />
                  <span>Back to Home</span>
                </button>
              )}
            </div>

            {/* Subtle secondary actions (JPG, Save, Share, Upload) */}
            <div className="mt-4 flex flex-wrap items-center justify-center lg:justify-start gap-2">
              <button
                type="button"
                disabled={exporting}
                onClick={() => handleExport('jpeg')}
                className="px-3.5 py-1.5 rounded-full bg-white/90 hover:bg-[#FAF0ED] border border-[#EBDCD8] text-xs font-medium text-[#6F5A5C] hover:text-[#231819] cursor-pointer"
              >
                Save JPG
              </button>
              <button
                type="button"
                disabled={exporting}
                onClick={handleSave}
                className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full bg-white/90 hover:bg-[#FAF0ED] border border-[#EBDCD8] text-xs font-medium text-[#6F5A5C] hover:text-[#231819] cursor-pointer"
              >
                <Bookmark className="w-3 h-3" />
                Save Memory
              </button>
              <button
                type="button"
                disabled={exporting}
                onClick={handleShare}
                className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full bg-white/90 hover:bg-[#FAF0ED] border border-[#EBDCD8] text-xs font-medium text-[#6F5A5C] hover:text-[#231819] cursor-pointer"
              >
                <Share2 className="w-3 h-3" />
                Share
              </button>
              <button
                type="button"
                onClick={() => uploadInputRef.current?.click()}
                className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full bg-white/90 hover:bg-[#FAF0ED] border border-[#EBDCD8] text-xs font-medium text-[#6F5A5C] hover:text-[#231819] cursor-pointer"
              >
                <Upload className="w-3 h-3" />
                Upload
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                setShowCustomize(true);
                window.setTimeout(() => {
                  editorSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }, 40);
              }}
              className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-[#6E1B30] hover:underline cursor-pointer"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>{showCustomize ? 'Scroll to Customize Studio' : 'Customize Frame, Filter, Layout & Stickers'}</span>
            </button>

            <input
              ref={uploadInputRef}
              type="file"
              accept="image/*"
              multiple
              onChange={handleUploadIntoSlot}
              className="hidden"
            />
          </div>
        </section>

        {feedback && (
          <div className="mb-6 px-4 py-2.5 rounded-full bg-[#F3DCE2] text-[#6E1B30] text-xs font-semibold inline-flex items-center gap-2">
            <Check className="w-4 h-4" />
            {feedback}
          </div>
        )}

        {/* Full Interactive Customize Studio */}
        <div
          ref={editorSectionRef}
          className="pt-10 border-t border-[#EBDCD8]/80"
        >
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-6">
            <div>
              <p className="text-xs font-medium text-[#6E1B30]">Customize Studio</p>
              <h2 className="font-display italic text-2xl sm:text-3xl font-medium text-[#231819]">
                Fine-tune your strip
              </h2>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={exporting}
                onClick={() => handleExport('png')}
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-[#6E1B30] hover:bg-[#571425] text-white text-xs font-semibold cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                PNG
              </button>
              <button
                type="button"
                disabled={exporting}
                onClick={() => handleExport('jpeg')}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#231819] hover:bg-[#3A2B2D] text-white text-xs font-semibold cursor-pointer"
              >
                JPG
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 items-start">
            {/* Live Interactive Canvas */}
            <div className="min-w-0 w-full lg:col-span-7 lg:sticky lg:top-20 bg-white/75 border border-[#EBDCD8] rounded-[24px] sm:rounded-[28px] p-3 sm:p-8 flex flex-col items-center">
          <div
            ref={canvasBoxRef}
            onPointerMove={handlePointerMove}
            onPointerUp={() => setDragging(null)}
            onPointerLeave={() => setDragging(null)}
            onClick={() => setSelectedOverlay(null)}
            className="relative overflow-hidden shadow-[0_22px_54px_rgba(67,50,46,0.16)] select-none touch-none mx-auto"
            style={(() => {
              const cw = useExactFrame && frame.fixedAspect ? frame.fixedAspect.width : config.canvasWidth;
              const ch = useExactFrame && frame.fixedAspect ? frame.fixedAspect.height : config.canvasHeight;
              const ratio = cw / ch;
              const isGingham =
                frame.decoration === 'gingham-dried-flower' ||
                frame.decoration === 'coquette-cherry-gingham' ||
                frame.decoration === 'sky-check';
              return {
                backgroundColor: config.bgColor || variant.bgColor,
                backgroundImage: isGingham
                  ? `linear-gradient(90deg, ${variant.accentColor}70 50%, transparent 50%), linear-gradient(${variant.accentColor}70 50%, transparent 50%)`
                  : undefined,
                backgroundSize: isGingham ? '22px 22px' : undefined,
                width: '100%',
                maxWidth:
                  ratio >= 1.1
                    ? '600px'
                    : ratio >= 0.85
                    ? '460px'
                    : ratio < 0.45
                    ? '290px'
                    : '350px',
                aspectRatio: `${cw} / ${ch}`,
                borderRadius: frame.decoration === 'gingham-dried-flower' || frame.decoration === 'mono-strip-classic' ? '4px' : '10px',
              };
            })()}
          >
            {/* Outer decorative borders */}
            {frame.outerBorderStyle === 'solid' && (
              <div className="pointer-events-none absolute inset-[2.5%] rounded-[6px]" style={{ border: `2px solid ${variant.borderColor}` }} />
            )}
            {frame.outerBorderStyle === 'double' && (
              <>
                <div className="pointer-events-none absolute inset-[2.2%] rounded-[6px]" style={{ border: `1.5px solid ${variant.borderColor}` }} />
                <div className="pointer-events-none absolute inset-[4%] rounded-[4px]" style={{ border: `1px solid ${variant.borderColor}` }} />
              </>
            )}
            {frame.outerBorderStyle === 'dashed' && (
              <div className="pointer-events-none absolute inset-[2.5%] rounded-[8px]" style={{ border: `2px dashed ${variant.borderColor}` }} />
            )}
            {frame.decoration === 'retro-checker' && (
              <>
                <div
                  className="pointer-events-none absolute top-0 left-0 right-0 h-3.5 opacity-30"
                  style={{
                    backgroundImage: `linear-gradient(45deg, ${variant.accentColor} 25%, transparent 25%), linear-gradient(-45deg, ${variant.accentColor} 25%, transparent 25%), linear-gradient(45deg, transparent 75%, ${variant.accentColor} 75%), linear-gradient(-45deg, transparent 75%, ${variant.accentColor} 75%)`,
                    backgroundSize: '14px 14px',
                    backgroundPosition: '0 0, 0 7px, 7px -7px, -7px 0',
                  }}
                />
                <div
                  className="pointer-events-none absolute bottom-0 left-0 right-0 h-3.5 opacity-30"
                  style={{
                    backgroundImage: `linear-gradient(45deg, ${variant.accentColor} 25%, transparent 25%), linear-gradient(-45deg, ${variant.accentColor} 25%, transparent 25%), linear-gradient(45deg, transparent 75%, ${variant.accentColor} 75%), linear-gradient(-45deg, transparent 75%, ${variant.accentColor} 75%)`,
                    backgroundSize: '14px 14px',
                    backgroundPosition: '0 0, 0 7px, 7px -7px, -7px 0',
                  }}
                />
              </>
            )}
            {frame.decoration === 'film-sprockets' && (
              <>
                <div className="pointer-events-none absolute left-1.5 top-6 bottom-6 flex flex-col justify-between">
                  {Array.from({ length: 12 }).map((_, i) => (
                    <span
                      key={i}
                      className="w-2 h-3 rounded-[2px]"
                      style={{ backgroundColor: variant.textColor, opacity: 0.25 }}
                    />
                  ))}
                </div>
                <div className="pointer-events-none absolute right-1.5 top-6 bottom-6 flex flex-col justify-between">
                  {Array.from({ length: 12 }).map((_, i) => (
                    <span
                      key={i}
                      className="w-2 h-3 rounded-[2px]"
                      style={{ backgroundColor: variant.textColor, opacity: 0.25 }}
                    />
                  ))}
                </div>
              </>
            )}

            {/* Exact uploaded PNG background frame when present */}
            {frame.backgroundImageUrl && (
              <img
                src={frame.backgroundImageUrl}
                alt={frame.name}
                draggable={false}
                className="pointer-events-none absolute inset-0 w-full h-full object-cover z-0"
              />
            )}

            {/* Inner ticket/paper backdrop behind photo slots */}
            {!hasImageFrame && <FrameArtworkBackdrop frame={frame} variant={variant} />}

            {/* Inner Dynamic Photo Slots */}
            <div
              className="absolute z-10"
              style={{
                top: `${padTopPct}%`,
                right: `${padRightPct}%`,
                bottom: `${padBottomPct}%`,
                left: `${padLeftPct}%`,
              }}
            >
              {slots.map((slot, idx) => {
                const photo = photos[idx];
                const adj: PhotoAdjustment = {
                  ...DEFAULT_ADJUSTMENT,
                  ...globalAdj,
                  ...(photo?.adjustment ?? {}),
                };
                const isSlotSelected = selectedSlotIdx === idx;
                return (
                  <div
                    key={idx}
                    draggable={Boolean(photo)}
                    onDragStart={() => setDragSlotFrom(idx)}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={() => {
                      if (dragSlotFrom !== null) handleSwapSlots(dragSlotFrom, idx);
                      setDragSlotFrom(null);
                    }}
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedSlotIdx(isSlotSelected ? null : idx);
                    }}
                    className="absolute cursor-pointer"
                    style={{
                      left: `${slot.x * 100}%`,
                      top: `${slot.y * 100}%`,
                      width: `${slot.w * 100}%`,
                      height: `${slot.h * 100}%`,
                      padding: useExactFrame || isNoFrame ? '0px' : `${config.gap * 0.14}px`,
                      transform: slot.rotate ? `rotate(${slot.rotate}deg)` : undefined,
                    }}
                  >
                    <div
                      className={`relative w-full h-full overflow-hidden flex items-center justify-center ${
                        isSlotSelected ? 'ring-2 ring-[#D98FA9] ring-offset-1' : ''
                      } ${layout.kind === 'freestyle' && !useExactFrame ? 'bg-white p-1.5 shadow-md' : photo ? 'bg-transparent' : 'bg-white/60'}`}
                      style={{
                        borderRadius: useExactFrame || isNoFrame
                          ? '0px'
                          : frame.alternatingShapes && idx % 2 === 1
                          ? '28%'
                          : `${config.cornerRadius}px`,
                        border: !useExactFrame && !isNoFrame && config.borderWidth > 0 ? `${config.borderWidth}px solid ${config.borderColor || variant.borderColor}` : undefined,
                      }}
                    >
                      {photo ? (
                        <>
                          <img
                            src={photo.dataUrl}
                            alt={`Slot ${idx + 1}`}
                            draggable={false}
                            className="w-full h-full object-cover pointer-events-none"
                            style={{
                              transform: `translate(${adj.offsetX}%, ${adj.offsetY}%) rotate(${adj.rotation}deg) scale(${adj.zoom * (useExactFrame ? 1.03 : 1.02)})`,
                              filter: (() => {
                                const b = adj.brightness;
                                const c = frame.forceGrayscale ? Math.max(108, adj.contrast) : adj.contrast;
                                const s = adj.saturation;
                                const g = frame.forceGrayscale ? 100 : adj.grayscale;
                                const sep = adj.sepia;
                                const smooth = adj.smooth ?? 0;
                                const blurVal = smooth > 0 ? (smooth / 100) * 1.8 : 0;
                                const brightnessBoost = smooth > 0 ? 1 + (smooth / 100) * 0.04 : 1;
                                const contrastAdj = smooth > 0 ? 1 - (smooth / 100) * 0.06 : 1;
                                let f = `brightness(${b * brightnessBoost}%) contrast(${c * contrastAdj}%) saturate(${s}%) grayscale(${g}%) sepia(${sep}%)`;
                                if (blurVal > 0.1) f += ` blur(${blurVal.toFixed(2)}px)`;
                                return f;
                              })(),
                            }}
                          />
                          {adj.tintColor && (
                            <div
                              className="pointer-events-none absolute inset-0"
                              style={{ backgroundColor: adj.tintColor }}
                            />
                          )}
                          {(adj.vignette ?? 0) > 0 && (
                            <div
                              className="pointer-events-none absolute inset-0"
                              style={{
                                background: `radial-gradient(circle, transparent 42%, rgba(20, 12, 12, ${((adj.vignette ?? 0) / 100) * 0.65}) 100%)`,
                              }}
                            />
                          )}
                          {(adj.grain ?? 0) > 0 && (
                            <div
                              className="pointer-events-none absolute inset-0 mix-blend-overlay"
                              style={{
                                backgroundImage: FILM_GRAIN_SVG_URI,
                                opacity: Math.min(0.6, ((adj.grain ?? 0) / 100) * 0.75),
                              }}
                            />
                          )}
                        </>
                      ) : (
                        <div className="text-center px-1 text-[#8D716B]">
                          <ImageIcon className="w-5 h-5 mx-auto opacity-60" />
                          <span className="text-[10px] font-medium block mt-1">Photo {idx + 1}</span>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Dried flower bouquet for Vintage Check */}
            {frame.decoration === 'gingham-dried-flower' && (
              <svg
                viewBox="0 0 90 110"
                className="pointer-events-none absolute left-[2%] bottom-[1%] w-[28%] max-w-[92px] drop-shadow-sm"
                aria-hidden="true"
              >
                <g stroke="#9B7C5E" strokeWidth="1.8" strokeLinecap="round">
                  <line x1="36" y1="104" x2="12" y2="28" />
                  <line x1="38" y1="104" x2="26" y2="16" />
                  <line x1="40" y1="104" x2="40" y2="22" />
                  <line x1="42" y1="104" x2="54" y2="38" />
                  <line x1="44" y1="104" x2="66" y2="52" />
                </g>
                <g fill="#E8C99D" stroke="#B89568" strokeWidth="0.9">
                  <ellipse cx="12" cy="26" rx="4.5" ry="6" transform="rotate(-18 12 26)" />
                  <ellipse cx="26" cy="15" rx="4.5" ry="6.5" transform="rotate(-8 26 15)" />
                  <ellipse cx="40" cy="21" rx="4.2" ry="5.8" />
                  <circle cx="18" cy="36" r="3" />
                  <circle cx="31" cy="30" r="3" />
                </g>
                <g fill="#FFFDF9" stroke="#D9C5B0" strokeWidth="0.6">
                  <circle cx="54" cy="40" r="3.6" />
                  <circle cx="62" cy="47" r="3.2" />
                  <circle cx="49" cy="49" r="3.4" />
                  <circle cx="58" cy="56" r="3.5" />
                  <circle cx="67" cy="58" r="3" />
                  <circle cx="44" cy="58" r="3" />
                  <circle cx="52" cy="64" r="3.2" />
                  <circle cx="62" cy="66" r="2.8" />
                </g>
                <g transform="translate(40,86) rotate(-14)">
                  <ellipse cx="-9" cy="0" rx="8.5" ry="4.5" fill="#EBD8C3" stroke="#C4A586" strokeWidth="1" />
                  <ellipse cx="9" cy="0" rx="8.5" ry="4.5" fill="#EBD8C3" stroke="#C4A586" strokeWidth="1" />
                  <path d="M-2 3 L-10 18 L-5 15 Z M2 3 L12 17 L6 14 Z" fill="#EBD8C3" />
                  <circle cx="0" cy="0" r="3.2" fill="#D4B596" />
                </g>
              </svg>
            )}

            {/* Exact transparent-cutout overlay PNG rendered above photo slots */}
            {frame.overlayImageUrl && (
              <img
                src={frame.overlayImageUrl}
                alt={frame.name}
                draggable={false}
                className="pointer-events-none absolute inset-0 w-full h-full object-fill z-[15]"
              />
            )}

            {/* Special Ticket & Film overlays */}
            {!hasImageFrame && <FrameArtworkOverlay frame={frame} variant={variant} />}

            {/* Optional user-entered caption & date stamp (no default senéa watermark) */}
            {!isCustomTicket && textZone && (config.customCaption.trim() || config.showDateStamp) && (
              <div
                className={`pointer-events-none absolute z-20 flex flex-col justify-center px-2 ${
                  textZone.align === 'left'
                    ? 'items-start text-left'
                    : 'items-center text-center'
                }`}
                style={{
                  left: `${textZone.x * 100}%`,
                  top: `${textZone.y * 100}%`,
                  width: `${textZone.w * 100}%`,
                  height: `${textZone.h * 100}%`,
                }}
              >
                {isCompactBar ? (
                  <div className="w-full flex items-center justify-between gap-3 px-2">
                    {config.customCaption.trim() ? (
                      <span
                        className={`font-hand font-bold leading-none truncate ${
                          isLandscape ? 'text-2xl sm:text-3xl' : 'text-xl'
                        }`}
                        style={{ color: variant.textColor }}
                      >
                        {config.customCaption.trim()}
                      </span>
                    ) : (
                      <span />
                    )}
                    {config.showDateStamp && (
                      <span
                        className="text-[10px] sm:text-xs tracking-widest tabular-nums shrink-0 opacity-85"
                        style={{ color: variant.subTextColor }}
                      >
                        {formatStudioDate(new Date(), frame.dateFormat)}
                      </span>
                    )}
                  </div>
                ) : (
                  <>
                    {config.customCaption.trim() && (
                      <span
                        className="font-hand font-bold leading-none truncate max-w-full"
                        style={{
                          color: variant.textColor,
                          fontSize: isLandscape ? '34px' : '28px',
                        }}
                      >
                        {config.customCaption.trim()}
                      </span>
                    )}
                    {config.showDateStamp && (
                      <span
                        className="text-[10px] sm:text-xs tracking-[0.16em] tabular-nums mt-1 opacity-80"
                        style={{ color: variant.subTextColor }}
                      >
                        {formatStudioDate(new Date(), frame.dateFormat)}
                      </span>
                    )}
                  </>
                )}
              </div>
            )}

            {/* Layout J optional date footer (no watermark) */}
            {!isCustomTicket && layout.id === 'layout-j' && config.showDateStamp && (
              <div
                className="pointer-events-none absolute bottom-[3.2%] left-[5%] right-[5%] z-20 flex items-center justify-center text-xs tracking-widest"
                style={{ color: variant.subTextColor }}
              >
                <span className="tabular-nums">{formatStudioDate(new Date(), frame.dateFormat)}</span>
              </div>
            )}

            {/* Interactive Placed Stickers */}
            {stickers.map((stk) => {
              const def = getStickerById(stk.stickerId);
              if (!def) return null;
              const isSelected = selectedOverlay?.kind === 'sticker' && selectedOverlay.id === stk.id;
              return (
                <div
                  key={stk.id}
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    setSelectedOverlay({ kind: 'sticker', id: stk.id });
                    setDragging({ kind: 'sticker', id: stk.id });
                  }}
                  onClick={(e) => e.stopPropagation()}
                  className={`absolute z-30 cursor-move touch-none ${isSelected ? 'ring-2 ring-[#8D716B] rounded-lg' : ''}`}
                  style={{
                    left: `${stk.x * 100}%`,
                    top: `${stk.y * 100}%`,
                    transform: `translate(-50%, -50%) rotate(${stk.rotation}deg) scale(${stk.scale})`,
                  }}
                >
                  {def.kind === 'svg' && def.svgMarkup ? (
                    <img
                      src={buildStickerDataUrl(def, stk.color)}
                      alt={def.name}
                      draggable={false}
                      className="w-14 h-14 pointer-events-none"
                    />
                  ) : (
                    <span
                      className="font-hand font-bold text-2xl whitespace-nowrap pointer-events-none px-1"
                      style={{ color: stk.color ?? def.color ?? variant.accentColor }}
                    >
                      {def.text}
                    </span>
                  )}
                </div>
              );
            })}

            {/* Interactive Custom Text Overlays */}
            {textOverlays.map((txt) => {
              const isSelected = selectedOverlay?.kind === 'text' && selectedOverlay.id === txt.id;
              return (
                <div
                  key={txt.id}
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    setSelectedOverlay({ kind: 'text', id: txt.id });
                    setDragging({ kind: 'text', id: txt.id });
                  }}
                  onClick={(e) => e.stopPropagation()}
                  className={`absolute z-30 cursor-move touch-none whitespace-nowrap px-2 ${
                    isSelected ? 'ring-2 ring-[#8D716B] rounded-md' : ''
                  }`}
                  style={{
                    left: `${txt.x * 100}%`,
                    top: `${txt.y * 100}%`,
                    transform: `translate(-50%, -50%) rotate(${txt.rotation}deg)`,
                    color: txt.color,
                    fontFamily:
                      txt.font === 'Fraunces'
                        ? '"Fraunces", Georgia, serif'
                        : txt.font === 'Caveat'
                        ? '"Caveat", cursive'
                        : '"Plus Jakarta Sans", sans-serif',
                    fontSize: `${Math.max(12, Math.round(txt.size * 0.55))}px`,
                    fontWeight: 600,
                  }}
                >
                  {txt.text}
                </div>
              );
            })}
          </div>

          <p className="mt-4 text-xs text-[#755B55] text-center">
            {selectedSlotIdx !== null
              ? `Editing Photo ${selectedSlotIdx + 1} · Click again to return to all photos`
              : 'Click any photo slot to crop/adjust it · Drag photos to swap · Drag stickers & text directly'}
          </p>

          {/* Compact live strip of captured photos */}
          {photos.some(Boolean) && (
            <div className="mt-4 w-full pt-4 border-t border-[#EADCD6] flex items-center justify-center gap-2.5 flex-wrap">
              {slots.map((_, idx) => {
                const shot = photos[idx];
                const isSelected = selectedSlotIdx === idx;
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setSelectedSlotIdx(isSelected ? null : idx)}
                    className={`relative w-16 h-12 rounded-lg overflow-hidden border transition-all cursor-pointer ${
                      isSelected
                        ? 'border-[#8D716B] ring-2 ring-[#F6DCE7] scale-105'
                        : 'border-[#EADCD6] opacity-85 hover:opacity-100'
                    } bg-white/80 flex items-center justify-center`}
                    title={`Select Photo ${idx + 1}`}
                  >
                    {shot ? (
                      <img
                        src={shot.dataUrl}
                        alt={`Captured photo ${idx + 1}`}
                        className="w-full h-full object-cover"
                        style={{ filter: frame.forceGrayscale ? 'grayscale(100%)' : undefined }}
                      />
                    ) : (
                      <span className="text-[10px] text-[#8D716B] tabular-nums">{idx + 1}</span>
                    )}
                    <span className="absolute top-0.5 left-0.5 px-1 rounded bg-[#43322E]/65 text-white text-[9px] leading-tight tabular-nums">
                      {idx + 1}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Editing Tools Panel */}
        <div className="min-w-0 w-full lg:col-span-5 bg-white border border-[#EADCD6] rounded-[24px] sm:rounded-[28px] p-4 sm:p-6">
          {/* Tabs */}
          <div className="grid grid-cols-4 gap-1 p-1 bg-[#FFF9F2] rounded-2xl border border-[#EADCD6] mb-5 sm:mb-6">
            {([
              { id: 'frame', label: 'Frame', icon: Layers },
              { id: 'adjust', label: 'Adjust', icon: SlidersHorizontal },
              { id: 'stickers', label: 'Stickers', icon: Smile },
              { id: 'text', label: 'Text', icon: Type },
            ] as const).map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className={`min-w-0 flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1.5 py-2 sm:py-2.5 rounded-xl text-[10px] sm:text-xs font-semibold transition-colors cursor-pointer ${
                  activeTab === id ? 'bg-white text-[#43322E] shadow-xs' : 'text-[#755B55] hover:text-[#43322E]'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{label}</span>
              </button>
            ))}
          </div>

          {/* FRAME & LAYOUT TAB */}
          {activeTab === 'frame' && (
            <div className="space-y-5">
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <label className="block text-xs font-semibold text-[#6F5A5C]">Frame style</label>
                  <div className="inline-flex items-center p-0.5 rounded-full bg-[#FDF6F2] border border-[#EBDCD8] text-[10px] font-semibold">
                    <button
                      type="button"
                      onClick={() => setFrameFilterMode('matching')}
                      className={`px-2 py-0.5 rounded-full cursor-pointer transition-colors ${
                        frameFilterMode === 'matching' ? 'bg-[#6E1B30] text-white' : 'text-[#6F5A5C]'
                      }`}
                    >
                      Fits {config.slotCount}
                    </button>
                    <button
                      type="button"
                      onClick={() => setFrameFilterMode('all')}
                      className={`px-2 py-0.5 rounded-full cursor-pointer transition-colors ${
                        frameFilterMode === 'all' ? 'bg-[#6E1B30] text-white' : 'text-[#6F5A5C]'
                      }`}
                    >
                      All
                    </button>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-2 sm:gap-2.5 max-h-[300px] overflow-y-auto pr-1">
                  {FRAMES.filter((f) => frameFilterMode === 'all' || isFrameCompatibleWithCount(f, config.slotCount)).map((f) => {
                    const active = frameId === f.id;
                    const firstVar = f.variants[0];
                    const isCompatible = isFrameCompatibleWithCount(f, config.slotCount);
                    const isFixedImg = Boolean(f.fixedAspect);
                    const isWide = Boolean(f.fixedAspect && f.fixedAspect.width > f.fixedAspect.height);
                    const isSquareOrCard = Boolean(
                      f.fixedAspect &&
                        f.fixedAspect.width <= f.fixedAspect.height &&
                        f.fixedAspect.width / f.fixedAspect.height > 0.65
                    );
                    const previewLayoutId = isCompatible && !isFixedImg ? config.layoutId : (f.recommendedLayoutId ?? 'layout-c');
                    return (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => onChangeFrame(f.id, firstVar.id)}
                        className={`min-w-0 relative p-1.5 sm:p-2 rounded-xl border flex flex-col items-center text-center transition-all cursor-pointer ${
                          active
                            ? 'bg-[#FAF0ED] border-[#6E1B30] ring-1 ring-[#6E1B30]'
                            : 'bg-[#FDF6F2] border-[#EBDCD8] hover:border-[#D9A1AF]'
                        }`}
                      >
                        <div className="w-full flex items-center justify-center py-1 min-h-[90px] sm:min-h-[100px]">
                          <PhotostripPreview
                            frameId={f.id}
                            frameVariantId={firstVar.id}
                            layoutId={previewLayoutId}
                            lockLayout={isCompatible && !isFixedImg}
                            showDate={false}
                            className={
                              isWide || (isCompatible && !isFixedImg && isLandscape)
                                ? 'w-full max-w-[82px]'
                                : isSquareOrCard
                                ? 'w-full max-w-[68px]'
                                : 'w-[48px]'
                            }
                          />
                        </div>
                        <span className="text-[10px] font-bold text-[#231819] leading-tight mt-1 line-clamp-1">
                          {f.name}
                        </span>
                        {!isCompatible && (
                          <span className="text-[9px] text-[#6E1B30] leading-tight mt-0.5">
                            {f.supportedSlots.join('/')} cut
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  {frame.variants.map((v) => (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => onChangeFrame(frame.id, v.id)}
                      className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium border cursor-pointer ${
                        variant.id === v.id ? 'border-[#6E1B30] bg-[#FAF0ED]' : 'border-[#EBDCD8] bg-white'
                      }`}
                    >
                      <span className="w-3.5 h-3.5 rounded-full border border-[#EBDCD8]" style={{ backgroundColor: v.bgColor }} />
                      {v.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <label className="block text-xs font-semibold text-[#6F5A5C]">Layout &amp; Jumlah Foto</label>
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5, 6].map((cnt) => (
                      <button
                        key={cnt}
                        type="button"
                        onClick={() => onSelectLayout(getBestLayoutForCount(cnt, cnt <= 4).id)}
                        className={`w-6 h-6 rounded-full text-[10px] font-bold tabular-nums cursor-pointer transition-colors ${
                          config.slotCount === cnt
                            ? 'bg-[#6E1B30] text-white'
                            : 'bg-[#FDF6F2] border border-[#EBDCD8] text-[#6F5A5C] hover:border-[#6E1B30]'
                        }`}
                      >
                        {cnt}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-2 max-h-[260px] overflow-y-auto pr-1">
                  {LAYOUT_PRESETS.map((l) => {
                    const active = config.layoutId === l.id;
                    return (
                      <button
                        key={l.id}
                        type="button"
                        onClick={() => onSelectLayout(l.id)}
                        className={`min-w-0 p-2 rounded-xl border flex flex-col items-center text-center transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#FAF0ED] border-[#6E1B30] ring-1 ring-[#6E1B30]'
                            : 'bg-[#FDF6F2] border-[#EBDCD8] hover:border-[#D9A1AF]'
                        }`}
                      >
                        <span className="text-[10px] font-bold text-[#231819] leading-tight">{l.name}</span>
                        <span className="text-[9px] text-[#6F5A5C] mb-1.5 leading-tight">{l.slotCount} Pose</span>
                        <div className="flex items-center justify-center min-h-[54px]">
                          <LayoutThumbnail
                            preset={l}
                            maxHeight={l.orientation === 'landscape' ? 44 : 54}
                          />
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold text-[#755B55] mb-2">Background color</p>
                <div className="flex flex-wrap gap-2 items-center">
                  {STUDIO_BG_COLORS.map((c) => (
                    <button
                      key={c.hex}
                      type="button"
                      title={c.label}
                      onClick={() => onUpdateConfig({ bgColor: c.hex })}
                      className={`w-6 h-6 rounded-full border cursor-pointer ${
                        config.bgColor === c.hex ? 'ring-2 ring-[#8D716B] ring-offset-2 border-white' : 'border-[#EADCD6]'
                      }`}
                      style={{ backgroundColor: c.hex }}
                    />
                  ))}
                  <input
                    type="color"
                    aria-label="Pick custom frame color"
                    value={config.bgColor}
                    onChange={(e) => onUpdateConfig({ bgColor: e.target.value })}
                    className="w-7 h-7 rounded-full cursor-pointer"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <label className="block">
                  <span className="flex justify-between text-xs text-[#755B55] mb-1">
                    <span>Spacing</span>
                    <span className="tabular-nums">{config.gap}px</span>
                  </span>
                  <input
                    type="range"
                    min={0}
                    max={36}
                    value={config.gap}
                    onChange={(e) => onUpdateConfig({ gap: Number(e.target.value) })}
                    className="senea-range w-full"
                  />
                </label>
                <label className="block">
                  <span className="flex justify-between text-xs text-[#755B55] mb-1">
                    <span>Corners</span>
                    <span className="tabular-nums">{config.cornerRadius}px</span>
                  </span>
                  <input
                    type="range"
                    min={0}
                    max={32}
                    value={config.cornerRadius}
                    onChange={(e) => onUpdateConfig({ cornerRadius: Number(e.target.value) })}
                    className="senea-range w-full"
                  />
                </label>
              </div>

              <label className="flex items-center justify-between text-xs font-semibold text-[#755B55] pt-1">
                <span>Show date stamp</span>
                <input
                  type="checkbox"
                  checked={config.showDateStamp}
                  onChange={(e) => onUpdateConfig({ showDateStamp: e.target.checked })}
                  className="accent-[#8D716B] w-4 h-4 cursor-pointer"
                />
              </label>

              <div>
                <label className="block text-xs font-semibold text-[#755B55] mb-1.5">Footer caption</label>
                <input
                  type="text"
                  maxLength={60}
                  placeholder={frame.footerLabel}
                  value={config.customCaption}
                  onChange={(e) => onUpdateConfig({ customCaption: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFF9F2] border border-[#EADCD6] text-sm text-[#43322E]"
                />
              </div>
            </div>
          )}

          {/* ADJUST & FILTERS TAB */}
          {activeTab === 'adjust' && (
            <div className="space-y-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[#8D716B]">
                  {selectedSlotIdx !== null ? `Adjusting Photo ${selectedSlotIdx + 1}` : 'Adjusting All Photos'}
                </span>
                <button
                  type="button"
                  onClick={() => updateAdjustment(DEFAULT_ADJUSTMENT)}
                  className="inline-flex items-center gap-1 text-xs text-[#755B55] hover:text-[#43322E] cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Reset
                </button>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {STUDIO_FILTERS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => updateAdjustment(preset.adj)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full bg-[#FFF9F2] hover:bg-[#F9EAF0] border border-[#EADCD6] text-xs font-medium text-[#43322E] cursor-pointer"
                  >
                    <span
                      className="w-3 h-3 rounded-full border border-white/80 shrink-0"
                      style={{ backgroundColor: preset.swatch }}
                    />
                    <span>{preset.label}</span>
                  </button>
                ))}
              </div>

              <div className="space-y-3.5">
                {[
                  { key: 'zoom', label: 'Zoom / Crop', min: 1, max: 2.2, step: 0.05, suffix: '×' },
                  { key: 'offsetX', label: 'Position X', min: -35, max: 35, step: 1, suffix: '%' },
                  { key: 'offsetY', label: 'Position Y', min: -35, max: 35, step: 1, suffix: '%' },
                  { key: 'rotation', label: 'Rotate', min: -180, max: 180, step: 1, suffix: '°' },
                  { key: 'smooth', label: 'Smooth / Beauty', min: 0, max: 100, step: 1, suffix: '%' },
                  { key: 'grain', label: 'Film Grain Effect', min: 0, max: 100, step: 1, suffix: '%' },
                  { key: 'vignette', label: 'Vignette Effect', min: 0, max: 100, step: 1, suffix: '%' },
                  { key: 'brightness', label: 'Brightness', min: 60, max: 150, step: 1, suffix: '%' },
                  { key: 'contrast', label: 'Contrast', min: 60, max: 150, step: 1, suffix: '%' },
                  { key: 'saturation', label: 'Saturation', min: 0, max: 180, step: 1, suffix: '%' },
                  { key: 'grayscale', label: 'Grayscale', min: 0, max: 100, step: 1, suffix: '%' },
                  { key: 'sepia', label: 'Sepia', min: 0, max: 100, step: 1, suffix: '%' },
                ].map((ctrl) => (
                  <label key={ctrl.key} className="block">
                    <span className="flex justify-between text-xs text-[#755B55] mb-1">
                      <span>{ctrl.label}</span>
                      <span className="tabular-nums">
                        {currentAdjustment[ctrl.key as keyof PhotoAdjustment] ?? 0}
                        {ctrl.suffix}
                      </span>
                    </span>
                    <input
                      type="range"
                      min={ctrl.min}
                      max={ctrl.max}
                      step={ctrl.step}
                      value={currentAdjustment[ctrl.key as keyof PhotoAdjustment]}
                      onChange={(e) => updateAdjustment({ [ctrl.key]: Number(e.target.value) })}
                      className="senea-range w-full"
                    />
                  </label>
                ))}
              </div>
            </div>
          )}

          {/* STICKERS TAB */}
          {activeTab === 'stickers' && (
            <div className="space-y-4 min-w-0">
              <div className="w-full max-w-full flex gap-1.5 overflow-x-auto no-scrollbar pb-2">
                {STICKER_CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setStickerCat(cat)}
                    className={`px-3 py-1 rounded-full text-[11px] font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                      stickerCat === cat ? 'bg-[#8D716B] text-white' : 'bg-[#FFF9F2] text-[#755B55]'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-3 gap-2 sm:gap-2.5 max-h-[260px] overflow-y-auto pr-1">
                {filteredStickers.map((stk) => (
                  <button
                    key={stk.id}
                    type="button"
                    onClick={() => addSticker(stk.id)}
                    className="min-w-0 p-2.5 sm:p-3 rounded-2xl bg-[#FFF9F2] hover:bg-[#F9EAF0] border border-[#EADCD6] flex flex-col items-center justify-center gap-1 cursor-pointer transition-colors"
                  >
                    {stk.kind === 'svg' && stk.svgMarkup ? (
                      <img src={buildStickerDataUrl(stk)} alt={stk.name} className="w-10 h-10 object-contain" />
                    ) : (
                      <span className="font-hand text-base font-bold leading-tight text-center" style={{ color: stk.color }}>
                        {stk.text}
                      </span>
                    )}
                    <span className="text-[10px] text-[#755B55] truncate max-w-full">{stk.name}</span>
                  </button>
                ))}
              </div>

              {selectedStickerObj && (
                <div className="pt-4 border-t border-[#EADCD6] space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#43322E]">Selected sticker</span>
                    <button
                      type="button"
                      onClick={() => {
                        setStickers((prev) => prev.filter((s) => s.id !== selectedStickerObj.id));
                        setSelectedOverlay(null);
                      }}
                      className="inline-flex items-center gap-1 text-xs text-[#9E4747] cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Remove
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <label className="text-xs text-[#755B55]">
                      Size
                      <input
                        type="range"
                        min={0.5}
                        max={2.2}
                        step={0.05}
                        value={selectedStickerObj.scale}
                        onChange={(e) =>
                          setStickers((prev) =>
                            prev.map((s) =>
                              s.id === selectedStickerObj.id ? { ...s, scale: Number(e.target.value) } : s
                            )
                          )
                        }
                        className="senea-range w-full mt-1"
                      />
                    </label>
                    <label className="text-xs text-[#755B55]">
                      Rotate
                      <input
                        type="range"
                        min={-180}
                        max={180}
                        step={1}
                        value={selectedStickerObj.rotation}
                        onChange={(e) =>
                          setStickers((prev) =>
                            prev.map((s) =>
                              s.id === selectedStickerObj.id ? { ...s, rotation: Number(e.target.value) } : s
                            )
                          )
                        }
                        className="senea-range w-full mt-1"
                      />
                    </label>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TEXT TAB */}
          {activeTab === 'text' && (
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#755B55] mb-1.5">Add custom note</label>
                <input
                  type="text"
                  maxLength={40}
                  placeholder="Write something sweet…"
                  value={newTextValue}
                  onChange={(e) => setNewTextValue(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFF9F2] border border-[#EADCD6] text-sm text-[#43322E]"
                />
              </div>

              <div className="grid grid-cols-3 gap-2">
                {(['Caveat', 'Fraunces', 'Plus Jakarta Sans'] as const).map((font) => (
                  <button
                    key={font}
                    type="button"
                    onClick={() => setNewTextFont(font)}
                    className={`py-2 px-2 rounded-xl text-xs border cursor-pointer truncate ${
                      newTextFont === font ? 'bg-[#F9EAF0] border-[#8D716B]' : 'bg-[#FFF9F2] border-[#EADCD6]'
                    }`}
                  >
                    {font === 'Plus Jakarta Sans' ? 'Sans' : font}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  {['#43322E', '#8D716B', '#C97B97', '#8A73A8', '#FFFFFF'].map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setNewTextColor(c)}
                      className={`w-6 h-6 rounded-full border cursor-pointer ${
                        newTextColor === c ? 'ring-2 ring-[#8D716B] ring-offset-1 border-white' : 'border-[#EADCD6]'
                      }`}
                      style={{ backgroundColor: c }}
                    />
                  ))}
                  <input
                    type="color"
                    value={newTextColor}
                    onChange={(e) => setNewTextColor(e.target.value)}
                    className="w-7 h-7 rounded-full cursor-pointer"
                  />
                </div>
                <button
                  type="button"
                  onClick={addTextOverlay}
                  className="px-5 py-2 rounded-full bg-[#8D716B] hover:bg-[#755B55] text-white text-xs font-semibold cursor-pointer"
                >
                  Add Text
                </button>
              </div>

              {selectedTextObj && (
                <div className="pt-4 border-t border-[#EADCD6] space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#43322E]">Selected text</span>
                    <button
                      type="button"
                      onClick={() => {
                        setTextOverlays((prev) => prev.filter((t) => t.id !== selectedTextObj.id));
                        setSelectedOverlay(null);
                      }}
                      className="inline-flex items-center gap-1 text-xs text-[#9E4747] cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Remove
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <label className="text-xs text-[#755B55]">
                      Size
                      <input
                        type="range"
                        min={18}
                        max={72}
                        value={selectedTextObj.size}
                        onChange={(e) =>
                          setTextOverlays((prev) =>
                            prev.map((t) =>
                              t.id === selectedTextObj.id ? { ...t, size: Number(e.target.value) } : t
                            )
                          )
                        }
                        className="senea-range w-full mt-1"
                      />
                    </label>
                    <label className="text-xs text-[#755B55]">
                      Rotate
                      <input
                        type="range"
                        min={-180}
                        max={180}
                        value={selectedTextObj.rotation}
                        onChange={(e) =>
                          setTextOverlays((prev) =>
                            prev.map((t) =>
                              t.id === selectedTextObj.id ? { ...t, rotation: Number(e.target.value) } : t
                            )
                          )
                        }
                        className="senea-range w-full mt-1"
                      />
                    </label>
                  </div>
                </div>
              )}
            </div>
          )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
