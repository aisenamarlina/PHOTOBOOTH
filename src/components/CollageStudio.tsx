import React from 'react';
import { ArrowRight, Minus, Plus, RotateCcw } from 'lucide-react';
import { generateDynamicGridSlots, getBestLayoutForCount, getLayoutById, LAYOUT_PRESETS, STUDIO_BG_COLORS } from '../data/layouts';
import { CollageConfig, SlotRect } from '../types/photobooth';
import { LayoutThumbnail } from './LayoutThumbnail';
import { PhotostripPreview } from './PhotostripPreview';

interface CollageStudioProps {
  config: CollageConfig;
  frameId: string;
  frameVariantId: string;
  onUpdateConfig: (patch: Partial<CollageConfig>) => void;
  onSelectPreset: (layoutId: string) => void;
  onContinue: () => void;
}

const SLOT_COUNT_OPTIONS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12];

export const CollageStudio: React.FC<CollageStudioProps> = ({
  config,
  frameId,
  frameVariantId,
  onUpdateConfig,
  onSelectPreset,
  onContinue,
}) => {
  const activePreset = getLayoutById(config.layoutId);

  const handleSlotCountChange = (nextCount: number) => {
    const clamped = Math.max(1, Math.min(12, nextCount));
    const best = getBestLayoutForCount(clamped, config.orientation === 'portrait');
    onUpdateConfig({
      layoutId: best.id,
      slotCount: best.slotCount,
      orientation: best.orientation,
      canvasWidth: best.canvasWidth,
      canvasHeight: best.canvasHeight,
      gap: best.gap,
      customSlots: best.defaultSlots,
    });
  };

  const handleOrientationChange = (orientation: 'portrait' | 'landscape' | 'square') => {
    let w = 1080;
    let h = 1480;
    if (orientation === 'landscape') {
      w = 1520;
      h = 1080;
    } else if (orientation === 'square') {
      w = 1240;
      h = 1320;
    }
    const slots = generateDynamicGridSlots(config.slotCount, orientation);
    onUpdateConfig({
      orientation,
      canvasWidth: w,
      canvasHeight: h,
      customSlots: slots,
    });
  };

  const resizeSlotScale = (index: number, delta: number) => {
    const current = [...(config.customSlots.length ? config.customSlots : activePreset.defaultSlots)];
    const slot = current[index];
    if (!slot) return;
    const nextW = Math.max(0.18, Math.min(1 - slot.x, slot.w + delta));
    const nextH = Math.max(0.18, Math.min(1 - slot.y, slot.h + delta));
    current[index] = { ...slot, w: nextW, h: nextH };
    onUpdateConfig({ customSlots: current });
  };

  const nudgeSlot = (index: number, dx: number, dy: number) => {
    const current: SlotRect[] = [...(config.customSlots.length ? config.customSlots : activePreset.defaultSlots)];
    const slot = current[index];
    if (!slot) return;
    current[index] = {
      ...slot,
      x: Math.max(0, Math.min(1 - slot.w, slot.x + dx)),
      y: Math.max(0, Math.min(1 - slot.h, slot.y + dy)),
    };
    onUpdateConfig({ customSlots: current });
  };

  return (
    <div className="max-w-7xl mx-auto px-5 sm:px-8 py-10 sm:py-14">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
        <div>
          <p className="text-sm font-medium text-[#8D716B] mb-2">Dynamic Collage Engine</p>
          <h1 className="font-display text-3xl sm:text-5xl font-medium tracking-tight text-[#43322E]">
            Collage studio
          </h1>
          <p className="mt-2 text-sm sm:text-base text-[#755B55] max-w-xl">
            Build anything from a solo portrait to a 12-cut film sheet. Pick a preset or fine-tune slot count, orientation, spacing, borders, and individual slot size.
          </p>
        </div>
        <button
          type="button"
          onClick={onContinue}
          className="self-start md:self-auto inline-flex items-center gap-2 px-7 py-3 rounded-full bg-[#8D716B] hover:bg-[#755B55] text-white text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer"
        >
          Continue to Booth
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 items-start">
        {/* Live Preview Column */}
        <div className="min-w-0 w-full lg:col-span-5 lg:sticky lg:top-24 bg-[#F9EAF0]/45 border border-[#EADCD6] rounded-[28px] p-5 sm:p-10 flex flex-col items-center">
          <div className="w-full flex items-center justify-center min-h-[260px] sm:min-h-[380px]">
            <PhotostripPreview
              frameId={frameId}
              frameVariantId={frameVariantId}
              layoutId={config.layoutId}
              customSlots={config.customSlots}
              bgColor={config.bgColor}
              borderColor={config.borderColor}
              borderWidth={config.borderWidth}
              cornerRadius={config.cornerRadius}
              gap={config.gap}
              caption={config.customCaption}
              showDate={config.showDateStamp}
              className={config.orientation === 'landscape' ? 'w-full max-w-[440px]' : 'w-full max-w-[270px]'}
            />
          </div>
          <p className="mt-5 text-xs text-[#755B55] tabular-nums">
            {config.slotCount} photos · {config.canvasWidth} × {config.canvasHeight}px · {config.orientation}
          </p>
        </div>

        {/* Controls Column */}
        <div className="min-w-0 w-full lg:col-span-7 space-y-6">
          {/* Quick photo count */}
          <div className="bg-white border border-[#EADCD6] rounded-[24px] p-6">
            <div className="flex items-center justify-between gap-4 mb-4">
              <h2 className="font-display text-xl font-medium text-[#43322E]">Number of photos</h2>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  aria-label="Remove photo slot"
                  onClick={() => handleSlotCountChange(config.slotCount - 1)}
                  className="w-8 h-8 rounded-full bg-[#F9EAF0] hover:bg-[#F6DCE7] flex items-center justify-center text-[#43322E] cursor-pointer"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="w-8 text-center text-sm font-semibold tabular-nums">{config.slotCount}</span>
                <button
                  type="button"
                  aria-label="Add photo slot"
                  onClick={() => handleSlotCountChange(config.slotCount + 1)}
                  className="w-8 h-8 rounded-full bg-[#F9EAF0] hover:bg-[#F6DCE7] flex items-center justify-center text-[#43322E] cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              {SLOT_COUNT_OPTIONS.map((count) => (
                <button
                  key={count}
                  type="button"
                  onClick={() => handleSlotCountChange(count)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold tabular-nums transition-colors cursor-pointer border ${
                    config.slotCount === count
                      ? 'bg-[#8D716B] text-white border-[#8D716B]'
                      : 'bg-[#FFF9F2] text-[#755B55] border-[#EADCD6] hover:bg-[#F9EAF0]'
                  }`}
                >
                  {count} {count === 1 ? 'cut' : 'cuts'}
                </button>
              ))}
            </div>
          </div>

          {/* Layout Presets (Visual Layout A – L) */}
          <div className="bg-white border border-[#EADCD6] rounded-[24px] p-6">
            <h2 className="font-display text-xl font-medium text-[#43322E] mb-4">Pilihan Layout (A–L)</h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
              {LAYOUT_PRESETS.map((preset) => {
                const active = config.layoutId === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => onSelectPreset(preset.id)}
                    className={`p-3 rounded-xl border flex flex-col items-center text-center transition-all cursor-pointer ${
                      active
                        ? 'bg-[#F9EAF0] border-[#8D716B] ring-1 ring-[#8D716B] text-[#43322E]'
                        : 'bg-[#FFF9F2] border-[#EADCD6] text-[#755B55] hover:border-[#D98FA9]'
                    }`}
                  >
                    <p className="text-xs font-bold text-[#43322E] truncate">{preset.name}</p>
                    <p className="text-[10px] text-[#755B55] mt-0.5 mb-2.5 truncate max-w-full">
                      {preset.sizeLabel || `${preset.slotCount} photos · ${preset.orientation}`}
                    </p>
                    <div className="flex items-center justify-center min-h-[76px]">
                      <LayoutThumbnail
                        preset={preset}
                        maxHeight={preset.orientation === 'landscape' ? 62 : 76}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Orientation, Spacing & Borders */}
          <div className="bg-white border border-[#EADCD6] rounded-[24px] p-6 space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-medium text-[#43322E]">Canvas styling</h2>
              <button
                type="button"
                onClick={() => onSelectPreset(config.layoutId)}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#8D716B] hover:text-[#43322E] cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset Layout
              </button>
            </div>

            <div className="flex flex-wrap gap-2">
              {(['portrait', 'landscape', 'square'] as const).map((ori) => (
                <button
                  key={ori}
                  type="button"
                  onClick={() => handleOrientationChange(ori)}
                  className={`px-4 py-2 rounded-full text-xs font-semibold capitalize border cursor-pointer transition-colors ${
                    config.orientation === ori
                      ? 'bg-[#43322E] text-white border-[#43322E]'
                      : 'bg-[#FFF9F2] text-[#755B55] border-[#EADCD6] hover:bg-[#F9EAF0]'
                  }`}
                >
                  {ori}
                </button>
              ))}
            </div>

            <div className="grid sm:grid-cols-3 gap-5 pt-1">
              <label className="block">
                <span className="flex justify-between text-xs font-medium text-[#755B55] mb-2">
                  <span>Spacing</span>
                  <span className="tabular-nums">{config.gap}px</span>
                </span>
                <input
                  type="range"
                  min={0}
                  max={40}
                  value={config.gap}
                  onChange={(e) => onUpdateConfig({ gap: Number(e.target.value) })}
                  className="senea-range w-full"
                />
              </label>

              <label className="block">
                <span className="flex justify-between text-xs font-medium text-[#755B55] mb-2">
                  <span>Corner Radius</span>
                  <span className="tabular-nums">{config.cornerRadius}px</span>
                </span>
                <input
                  type="range"
                  min={0}
                  max={36}
                  value={config.cornerRadius}
                  onChange={(e) => onUpdateConfig({ cornerRadius: Number(e.target.value) })}
                  className="senea-range w-full"
                />
              </label>

              <label className="block">
                <span className="flex justify-between text-xs font-medium text-[#755B55] mb-2">
                  <span>Slot Border</span>
                  <span className="tabular-nums">{config.borderWidth}px</span>
                </span>
                <input
                  type="range"
                  min={0}
                  max={8}
                  value={config.borderWidth}
                  onChange={(e) => onUpdateConfig({ borderWidth: Number(e.target.value) })}
                  className="senea-range w-full"
                />
              </label>
            </div>

            {/* Background color picker */}
            <div>
              <p className="text-xs font-medium text-[#755B55] mb-2.5">Background color</p>
              <div className="flex flex-wrap items-center gap-2">
                {STUDIO_BG_COLORS.map((swatch) => (
                  <button
                    key={swatch.hex}
                    type="button"
                    title={swatch.label}
                    aria-label={`Background ${swatch.label}`}
                    onClick={() => onUpdateConfig({ bgColor: swatch.hex })}
                    className={`w-7 h-7 rounded-full border cursor-pointer transition-transform ${
                      config.bgColor === swatch.hex
                        ? 'ring-2 ring-[#8D716B] ring-offset-2 scale-110 border-white'
                        : 'border-[#EADCD6]'
                    }`}
                    style={{ backgroundColor: swatch.hex }}
                  />
                ))}
                <input
                  type="color"
                  aria-label="Custom background color"
                  value={config.bgColor}
                  onChange={(e) => onUpdateConfig({ bgColor: e.target.value })}
                  className="w-8 h-8 rounded-full overflow-hidden border border-[#EADCD6] cursor-pointer bg-transparent"
                />
              </div>
            </div>
          </div>

          {/* Per-slot quick resize/position tuner */}
          <div className="bg-white border border-[#EADCD6] rounded-[24px] p-6">
            <h2 className="font-display text-lg font-medium text-[#43322E] mb-3">Resize individual slots</h2>
            <p className="text-xs text-[#755B55] mb-4">
              Fine-tune slot proportions or nudge them for custom asymmetric layouts.
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 max-h-48 overflow-y-auto pr-1">
              {config.customSlots.map((_, idx) => (
                <div key={idx} className="p-2.5 rounded-xl bg-[#FFF9F2] border border-[#EADCD6] text-xs">
                  <div className="font-semibold text-[#43322E] mb-2">Slot {idx + 1}</div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => resizeSlotScale(idx, -0.04)}
                      className="flex-1 py-1 rounded bg-white border border-[#EADCD6] hover:bg-[#F9EAF0] cursor-pointer"
                    >
                      −
                    </button>
                    <button
                      type="button"
                      onClick={() => resizeSlotScale(idx, 0.04)}
                      className="flex-1 py-1 rounded bg-white border border-[#EADCD6] hover:bg-[#F9EAF0] cursor-pointer"
                    >
                      +
                    </button>
                    <button
                      type="button"
                      title="Nudge right"
                      onClick={() => nudgeSlot(idx, 0.02, 0)}
                      className="px-2 py-1 rounded bg-white border border-[#EADCD6] hover:bg-[#F9EAF0] cursor-pointer"
                    >
                      →
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
