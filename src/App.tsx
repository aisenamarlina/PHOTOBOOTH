import { useEffect, useState } from 'react';
import { AboutPage } from './components/AboutPage';
import { BoothModeSelector } from './components/BoothModeSelector';
import { CameraStudio } from './components/CameraStudio';
import { CollageStudio } from './components/CollageStudio';
import { FrameGallery } from './components/FrameGallery';
import { LandingPage } from './components/LandingPage';
import { LdrBooth } from './components/LdrBooth';
import { MemoriesGallery } from './components/MemoriesGallery';
import { Navbar, StudioPreferences } from './components/Navbar';
import { PhotoEditor } from './components/PhotoEditor';
import { getFrameById, getFrameVariant, isFrameCompatibleWithCount } from './data/frames';
import { getBestLayoutForCount, getLayoutById } from './data/layouts';
import { AppPage, BoothMode, CapturedPhoto, CollageConfig, SavedMemory } from './types/photobooth';
import { deleteMemory, loadMemories, saveMemory } from './utils/storage';
import { isMobileDevice } from './utils/device';

const DEFAULT_FRAME = getFrameById('gingham-bouquet');
const DEFAULT_VARIANT = getFrameVariant(DEFAULT_FRAME, DEFAULT_FRAME.variants[0].id);
const DEFAULT_LAYOUT = getLayoutById(DEFAULT_FRAME.recommendedLayoutId ?? 'layout-c');

const PREFS_KEY = 'senea_studio_prefs_v1';

interface StoredPrefs extends StudioPreferences {
  mobileMirrorDefaultApplied?: boolean;
}

function getDefaultPrefs(): StudioPreferences {
  return {
    countdownSec: 3,
    soundEnabled: true,
    mirrored: !isMobileDevice(),
  };
}

function loadPrefs(): StudioPreferences {
  const defaults = getDefaultPrefs();
  const mobile = isMobileDevice();
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<StoredPrefs>;
    const shouldForceMobileDefault = mobile && parsed.mobileMirrorDefaultApplied !== true;
    const nextPrefs: StoredPrefs = {
      countdownSec: parsed.countdownSec === 5 || parsed.countdownSec === 10 ? parsed.countdownSec : 3,
      soundEnabled: typeof parsed.soundEnabled === 'boolean' ? parsed.soundEnabled : true,
      mirrored: shouldForceMobileDefault
        ? false
        : typeof parsed.mirrored === 'boolean'
        ? parsed.mirrored
        : defaults.mirrored,
      mobileMirrorDefaultApplied: mobile ? true : parsed.mobileMirrorDefaultApplied,
    };
    if (shouldForceMobileDefault) {
      localStorage.setItem(PREFS_KEY, JSON.stringify(nextPrefs));
    }
    return {
      countdownSec: nextPrefs.countdownSec,
      soundEnabled: nextPrefs.soundEnabled,
      mirrored: nextPrefs.mirrored,
    };
  } catch {
    return defaults;
  }
}

export default function App() {
  const [currentPage, setCurrentPage] = useState<AppPage>('home');
  const [mode, setMode] = useState<BoothMode>('local');
  const [initialRoomCode, setInitialRoomCode] = useState('');

  const [frameId, setFrameId] = useState<string>(DEFAULT_FRAME.id);
  const [frameVariantId, setFrameVariantId] = useState<string>(DEFAULT_VARIANT.id);
  const [selectedFilterId, setSelectedFilterId] = useState<string>('original');
  const [prefs, setPrefs] = useState<StudioPreferences>(() => loadPrefs());

  const [config, setConfig] = useState<CollageConfig>({
    layoutId: DEFAULT_LAYOUT.id,
    slotCount: DEFAULT_FRAME.exactSlots?.length ?? DEFAULT_LAYOUT.slotCount,
    orientation: DEFAULT_LAYOUT.orientation,
    canvasWidth: DEFAULT_FRAME.fixedAspect?.width ?? DEFAULT_LAYOUT.canvasWidth,
    canvasHeight: DEFAULT_FRAME.fixedAspect?.height ?? DEFAULT_LAYOUT.canvasHeight,
    gap: DEFAULT_FRAME.exactSlots ? 0 : DEFAULT_LAYOUT.gap,
    cornerRadius: DEFAULT_FRAME.defaultRadius,
    borderWidth: 0,
    borderColor: DEFAULT_VARIANT.borderColor,
    bgColor: DEFAULT_VARIANT.bgColor,
    showDateStamp: false,
    retroGrain: false,
    handwritingText: false,
    customCaption: '',
    customSlots: DEFAULT_FRAME.exactSlots ?? DEFAULT_LAYOUT.defaultSlots,
  });

  const [photos, setPhotos] = useState<Array<CapturedPhoto | null>>([]);
  const [memories, setMemories] = useState<SavedMemory[]>([]);

  useEffect(() => {
    setMemories(loadMemories());
    const params = new URLSearchParams(window.location.search);
    const roomParam = params.get('room');
    if (roomParam && /^[A-Za-z0-9]{6}$/.test(roomParam.trim())) {
      setInitialRoomCode(roomParam.trim().toUpperCase());
      setMode('ldr');
      setCurrentPage('ldr');
    }
  }, []);

  const handleUpdatePrefs = (patch: Partial<StudioPreferences>) => {
    setPrefs((prev) => {
      const next = { ...prev, ...patch };
      try {
        const stored: StoredPrefs = {
          ...next,
          ...(isMobileDevice() ? { mobileMirrorDefaultApplied: true } : {}),
        };
        localStorage.setItem(PREFS_KEY, JSON.stringify(stored));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  const applyFrameToConfig = (
    prev: CollageConfig,
    nextFrameId: string,
    nextVariantId: string
  ): CollageConfig => {
    const f = getFrameById(nextFrameId);
    const v = getFrameVariant(f, nextVariantId);

    // Exact image-backed frames always enforce their true aspect ratio & exact cutouts
    if (f.fixedAspect && f.exactSlots) {
      return {
        ...prev,
        layoutId: f.recommendedLayoutId ?? prev.layoutId,
        slotCount: f.exactSlots.length,
        orientation: f.fixedAspect.width > f.fixedAspect.height ? 'landscape' : 'portrait',
        canvasWidth: f.fixedAspect.width,
        canvasHeight: f.fixedAspect.height,
        gap: 0,
        customSlots: f.exactSlots,
        bgColor: v.bgColor,
        borderColor: v.borderColor,
        cornerRadius: f.defaultRadius,
      };
    }

    // If the user's current slot count already fits the new frame (e.g. White Frame / No Frame on 5 or 6 cuts), KEEP their layout!
    if (isFrameCompatibleWithCount(f, prev.slotCount)) {
      return {
        ...prev,
        gap: f.decoration === 'no-frame' ? 0 : prev.gap,
        bgColor: v.bgColor,
        borderColor: v.borderColor,
        cornerRadius: f.decoration === 'no-frame' ? 0 : f.defaultRadius,
      };
    }

    // Otherwise switch to a clean matching layout so nothing is ever cut off
    const preset = f.recommendedLayoutId
      ? getLayoutById(f.recommendedLayoutId)
      : getBestLayoutForCount(f.supportedSlots[0] ?? 4, true);

    return {
      ...prev,
      layoutId: preset.id,
      slotCount: preset.slotCount,
      orientation: preset.orientation,
      canvasWidth: preset.canvasWidth,
      canvasHeight: preset.canvasHeight,
      gap: f.decoration === 'no-frame' ? 0 : preset.gap,
      customSlots: preset.defaultSlots,
      bgColor: v.bgColor,
      borderColor: v.borderColor,
      cornerRadius: f.decoration === 'no-frame' ? 0 : f.defaultRadius,
    };
  };

  const handleChangeFrame = (nextFrameId: string, nextVariantId: string) => {
    const f = getFrameById(nextFrameId);
    const v = getFrameVariant(f, nextVariantId);
    setFrameId(f.id);
    setFrameVariantId(v.id);
    setConfig((prev) => applyFrameToConfig(prev, f.id, v.id));
  };

  const ensureCompatibleFrameForCount = (nextCount: number, targetLayoutId?: string) => {
    const current = getFrameById(frameId);
    const fixedFrameConflictsWithLayout = Boolean(
      current.fixedAspect &&
        current.exactSlots &&
        targetLayoutId &&
        current.recommendedLayoutId &&
        targetLayoutId !== current.recommendedLayoutId
    );
    if (!isFrameCompatibleWithCount(current, nextCount) || fixedFrameConflictsWithLayout) {
      // Automatically switch to crisp universal White Frame so custom layouts never clip or get overridden!
      const fallback = getFrameById('pure-white');
      const fallbackVar = fallback.variants[0];
      setFrameId(fallback.id);
      setFrameVariantId(fallbackVar.id);
      return { frame: fallback, variant: fallbackVar };
    }
    return { frame: current, variant: getFrameVariant(current, frameVariantId) };
  };

  const handleSelectLayout = (layoutId: string) => {
    const preset = getLayoutById(layoutId);
    const { frame: safeFrame, variant: safeVar } = ensureCompatibleFrameForCount(preset.slotCount, preset.id);
    setConfig((prev) => ({
      ...prev,
      layoutId: preset.id,
      slotCount: preset.slotCount,
      orientation: preset.orientation,
      canvasWidth: preset.canvasWidth,
      canvasHeight: preset.canvasHeight,
      gap: safeFrame.decoration === 'no-frame' ? 0 : preset.gap,
      customSlots: preset.defaultSlots,
      bgColor: safeFrame.id === frameId ? prev.bgColor : safeVar.bgColor,
      borderColor: safeFrame.id === frameId ? prev.borderColor : safeVar.borderColor,
      cornerRadius: safeFrame.decoration === 'no-frame' ? 0 : safeFrame.defaultRadius,
    }));
  };

  const handleChangeSlotCount = (count: number) => {
    const preset = getBestLayoutForCount(count);
    const { frame: safeFrame, variant: safeVar } = ensureCompatibleFrameForCount(preset.slotCount, preset.id);
    setConfig((prev) => ({
      ...prev,
      layoutId: preset.id,
      slotCount: preset.slotCount,
      orientation: preset.orientation,
      canvasWidth: preset.canvasWidth,
      canvasHeight: preset.canvasHeight,
      gap: safeFrame.decoration === 'no-frame' ? 0 : preset.gap,
      customSlots: preset.defaultSlots,
      bgColor: safeFrame.id === frameId ? prev.bgColor : safeVar.bgColor,
      borderColor: safeFrame.id === frameId ? prev.borderColor : safeVar.borderColor,
      cornerRadius: safeFrame.decoration === 'no-frame' ? 0 : safeFrame.defaultRadius,
    }));
  };

  const handleStartMode = (selectedMode: BoothMode) => {
    setMode(selectedMode);
    setCurrentPage(selectedMode === 'local' ? 'camera' : 'ldr');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSaveMemory = (memory: SavedMemory) => {
    const res = saveMemory(memory);
    setMemories(res.memories);
    return { ok: res.ok, error: res.error };
  };

  const handleDeleteMemory = (id: string) => {
    setMemories(deleteMemory(id));
  };

  return (
    <div className="min-h-screen w-full overflow-x-clip flex flex-col bg-[#FDF6F2] text-[#231819] pb-16 md:pb-0">
      <Navbar
        currentPage={currentPage}
        onNavigate={setCurrentPage}
        memoriesCount={memories.length}
        prefs={prefs}
        onUpdatePrefs={handleUpdatePrefs}
      />

      <main className="flex-1 w-full min-w-0">
        {currentPage === 'home' && (
          <LandingPage
            selectedFrameId={frameId}
            selectedVariantId={frameVariantId}
            selectedFilterId={selectedFilterId}
            showDateStamp={config.showDateStamp}
            retroGrain={Boolean(config.retroGrain)}
            handwritingText={Boolean(config.handwritingText)}
            countdownSec={prefs.countdownSec}
            onToggleDateStamp={() =>
              setConfig((prev) => ({ ...prev, showDateStamp: !prev.showDateStamp }))
            }
            onToggleRetroGrain={() =>
              setConfig((prev) => ({ ...prev, retroGrain: !prev.retroGrain }))
            }
            onToggleHandwritingText={() =>
              setConfig((prev) => {
                const nextHand = !prev.handwritingText;
                return {
                  ...prev,
                  handwritingText: nextHand,
                  customCaption: nextHand
                    ? prev.customCaption || 'our little moment ♡'
                    : prev.customCaption === 'our little moment ♡'
                    ? ''
                    : prev.customCaption,
                };
              })
            }
            onSelectFramePreview={handleChangeFrame}
            onSelectFilter={setSelectedFilterId}
            onNavigate={setCurrentPage}
            onStartMode={handleStartMode}
            onPickFrame={(fId, vId) => {
              handleChangeFrame(fId, vId);
              setCurrentPage('camera');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onPickLayout={(lId) => {
              handleSelectLayout(lId);
              setCurrentPage('camera');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}

        {currentPage === 'modes' && (
          <BoothModeSelector
            onSelectMode={handleStartMode}
            onNavigate={setCurrentPage}
          />
        )}

        {currentPage === 'frames' && (
          <FrameGallery
            selectedFrameId={frameId}
            selectedVariantId={frameVariantId}
            onSelectFrame={(fId, vId, goNext, preferredSlotCount) => {
              const targetFrame = getFrameById(fId);
              if (preferredSlotCount && !targetFrame.fixedAspect && isFrameCompatibleWithCount(targetFrame, preferredSlotCount)) {
                const preset = getBestLayoutForCount(preferredSlotCount, preferredSlotCount <= 4);
                const v = getFrameVariant(targetFrame, vId);
                setFrameId(targetFrame.id);
                setFrameVariantId(v.id);
                setConfig((prev) => ({
                  ...prev,
                  layoutId: preset.id,
                  slotCount: preset.slotCount,
                  orientation: preset.orientation,
                  canvasWidth: preset.canvasWidth,
                  canvasHeight: preset.canvasHeight,
                  gap: targetFrame.decoration === 'no-frame' ? 0 : preset.gap,
                  customSlots: preset.defaultSlots,
                  bgColor: v.bgColor,
                  borderColor: v.borderColor,
                  cornerRadius: targetFrame.decoration === 'no-frame' ? 0 : targetFrame.defaultRadius,
                }));
              } else {
                handleChangeFrame(fId, vId);
              }
              if (goNext) {
                setCurrentPage(photos.some(Boolean) ? 'editor' : 'camera');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }
            }}
          />
        )}

        {currentPage === 'collage' && (
          <CollageStudio
            config={config}
            frameId={frameId}
            frameVariantId={frameVariantId}
            onUpdateConfig={(patch) => {
              const current = getFrameById(frameId);
              const touchesGeometry = Boolean(
                patch.slotCount !== undefined ||
                  patch.orientation !== undefined ||
                  patch.customSlots !== undefined ||
                  patch.layoutId !== undefined
              );
              if (touchesGeometry && current.fixedAspect && current.exactSlots) {
                const fallback = getFrameById('pure-white');
                const fallbackVar = fallback.variants[0];
                setFrameId(fallback.id);
                setFrameVariantId(fallbackVar.id);
                setConfig((prev) => ({
                  ...prev,
                  ...patch,
                  bgColor: patch.bgColor ?? fallbackVar.bgColor,
                  borderColor: patch.borderColor ?? fallbackVar.borderColor,
                  cornerRadius: patch.cornerRadius ?? fallback.defaultRadius,
                }));
              } else {
                setConfig((prev) => ({ ...prev, ...patch }));
              }
            }}
            onSelectPreset={handleSelectLayout}
            onContinue={() => {
              setCurrentPage(mode === 'ldr' ? 'ldr' : 'camera');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}

        {currentPage === 'camera' && (
          <CameraStudio
            frameId={frameId}
            frameVariantId={frameVariantId}
            layoutId={config.layoutId}
            selectedFilterId={selectedFilterId}
            retroGrain={Boolean(config.retroGrain)}
            slotCount={config.slotCount}
            photos={photos}
            prefs={prefs}
            onUpdatePrefs={handleUpdatePrefs}
            onChangePhotos={setPhotos}
            onChangeSlotCount={handleChangeSlotCount}
            onSelectFilter={setSelectedFilterId}
            onToggleRetroGrain={() =>
              setConfig((prev) => ({ ...prev, retroGrain: !prev.retroGrain }))
            }
            onFinishToEditor={() => {
              setCurrentPage('editor');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onOpenFrames={() => {
              setCurrentPage('frames');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onCancelToHome={() => {
              setCurrentPage('home');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}

        {currentPage === 'ldr' && (
          <LdrBooth
            initialRoomCode={initialRoomCode}
            selectedFrameId={frameId}
            selectedVariantId={frameVariantId}
            selectedLayoutId={config.layoutId}
            slotCount={config.slotCount}
            onMergeToEditor={(mergedPhotos, roomSettings) => {
              setPhotos(mergedPhotos);
              const targetFrame = getFrameById(roomSettings.frameId);
              const targetVar = getFrameVariant(targetFrame, roomSettings.frameVariantId);
              setFrameId(targetFrame.id);
              setFrameVariantId(targetVar.id);

              if (targetFrame.fixedAspect && targetFrame.exactSlots) {
                setConfig((prev) => applyFrameToConfig(prev, targetFrame.id, targetVar.id));
              } else {
                const preset = getLayoutById(roomSettings.layoutId);
                setConfig((prev) => ({
                  ...prev,
                  layoutId: preset.id,
                  slotCount: preset.slotCount,
                  orientation: preset.orientation,
                  canvasWidth: preset.canvasWidth,
                  canvasHeight: preset.canvasHeight,
                  gap: targetFrame.decoration === 'no-frame' ? 0 : preset.gap,
                  customSlots: preset.defaultSlots,
                  bgColor: targetVar.bgColor,
                  borderColor: targetVar.borderColor,
                  cornerRadius: targetFrame.decoration === 'no-frame' ? 0 : targetFrame.defaultRadius,
                }));
              }
              setMode('ldr');
              setCurrentPage('editor');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}

        {currentPage === 'editor' && (
          <PhotoEditor
            mode={mode}
            frameId={frameId}
            frameVariantId={frameVariantId}
            selectedFilterId={selectedFilterId}
            config={config}
            photos={photos}
            onChangeFrame={handleChangeFrame}
            onUpdateConfig={(patch) => setConfig((prev) => ({ ...prev, ...patch }))}
            onSelectLayout={handleSelectLayout}
            onChangePhotos={setPhotos}
            onSaveMemory={handleSaveMemory}
            onTakeAgain={() => {
              setPhotos([]);
              setCurrentPage(mode === 'ldr' ? 'ldr' : 'camera');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onBackHome={() => {
              setCurrentPage('home');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}

        {currentPage === 'memories' && (
          <MemoriesGallery
            memories={memories}
            onDelete={handleDeleteMemory}
            onNavigate={setCurrentPage}
          />
        )}

        {currentPage === 'about' && <AboutPage onNavigate={setCurrentPage} />}
      </main>

      {/* Quiet Branded Footer */}
      <footer className="border-t border-[#EBDCD8] bg-[#FDF6F2] mt-auto pb-20 md:pb-0">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 py-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="text-center sm:text-left">
            <span className="font-display italic text-2xl font-medium text-[#231819]">Senéa</span>
            <p className="text-xs text-[#6F5A5C] mt-0.5">
              A cozy little photobooth for your special memories.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-5 text-xs font-medium text-[#6F5A5C]">
            <button type="button" onClick={() => setCurrentPage('home')} className="hover:text-[#6E1B30] cursor-pointer">
              Home
            </button>
            <button type="button" onClick={() => setCurrentPage('modes')} className="hover:text-[#6E1B30] cursor-pointer">
              Photobooth
            </button>
            <button type="button" onClick={() => setCurrentPage('frames')} className="hover:text-[#6E1B30] cursor-pointer">
              Gallery
            </button>
            <button type="button" onClick={() => setCurrentPage('collage')} className="hover:text-[#6E1B30] cursor-pointer">
              Collage Studio
            </button>
            <button type="button" onClick={() => setCurrentPage('memories')} className="hover:text-[#6E1B30] cursor-pointer">
              Memories
            </button>
            <button type="button" onClick={() => setCurrentPage('about')} className="hover:text-[#6E1B30] cursor-pointer">
              About
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
