import React, { useMemo } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, Camera, Check, Download, Film, Heart, LayoutGrid, Sparkles, Video } from 'lucide-react';
import { FRAMES, getFrameById } from '../data/frames';
import { buildCssFilter, STUDIO_FILTERS } from '../data/filters';
import { LAYOUT_PRESETS } from '../data/layouts';
import { AppPage, BoothMode } from '../types/photobooth';
import { LayoutThumbnail } from './LayoutThumbnail';
import { PhotostripPreview } from './PhotostripPreview';

interface LandingPageProps {
  selectedFrameId: string;
  selectedVariantId: string;
  selectedFilterId: string;
  showDateStamp: boolean;
  countdownSec: 3 | 5 | 10;
  onToggleDateStamp: () => void;
  onSelectFramePreview: (frameId: string, variantId: string) => void;
  onSelectFilter: (filterId: string) => void;
  onNavigate: (page: AppPage) => void;
  onStartMode: (mode: BoothMode) => void;
  onPickFrame: (frameId: string, variantId: string) => void;
  onPickLayout: (layoutId: string) => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({
  selectedFrameId,
  selectedVariantId,
  selectedFilterId,
  showDateStamp,
  countdownSec,
  onToggleDateStamp,
  onSelectFramePreview,
  onSelectFilter,
  onNavigate,
  onStartMode,
  onPickLayout,
}) => {
  const quickFrames = useMemo(() => FRAMES.slice(0, 6), []);
  const activeFrame = getFrameById(selectedFrameId);
  const activeFilter = STUDIO_FILTERS.find((f) => f.id === selectedFilterId) ?? STUDIO_FILTERS[0];
  const previewFilterCss = buildCssFilter(activeFilter.adj, activeFrame.forceGrayscale);
  const isWideSelected = Boolean(
    activeFrame.fixedAspect && activeFrame.fixedAspect.width > activeFrame.fixedAspect.height
  );

  return (
    <div className="bg-studio-canvas text-[#231819] w-full overflow-x-clip">
      {/* Elevated 3-Column Studio Hero matching mockup */}
      <section className="max-w-[1360px] mx-auto px-4 sm:px-8 pt-6 sm:pt-10 pb-12 sm:pb-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-5 items-center">
          {/* Column 1: Editorial Copy + Primary & Secondary CTAs */}
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
            className="min-w-0 w-full lg:col-span-4 xl:col-span-3 flex flex-col items-start text-left"
          >
            <p className="inline-flex items-center gap-1.5 text-[11px] sm:text-xs font-semibold tracking-[0.14em] uppercase text-[#A08168] mb-3">
              <Sparkles className="w-3.5 h-3.5 text-[#CFA063] shrink-0" aria-hidden="true" />
              <span>Senéa Cozy Photobooth</span>
            </p>

            <h1 className="font-display text-[2.45rem] sm:text-[3.3rem] lg:text-[3.35rem] leading-[1.06] font-medium text-[#231819] [text-wrap:balance]">
              Capture Your
              <span className="italic block mt-0.5">
                Little Moments{' '}
                <Heart
                  className="inline-block w-7 h-7 sm:w-9 sm:h-9 stroke-[1.5] text-[#231819] align-middle -mt-1.5"
                  aria-hidden="true"
                />
              </span>
            </h1>

            <p className="mt-4 text-[14px] sm:text-[15px] text-[#6F5A5C] leading-relaxed max-w-sm">
              A warm, aesthetic digital photobooth for your favorite memories. Instant prints, custom frames, and nostalgic vintage filters.
            </p>

            <div className="mt-6 sm:mt-7 flex flex-col items-stretch sm:items-start gap-2.5 w-full sm:w-auto">
              <button
                type="button"
                onClick={() => onStartMode('local')}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-7 py-3.5 rounded-full bg-[#6E1B30] hover:bg-[#571425] text-white text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap shadow-[0_10px_24px_rgba(110,27,48,0.22)]"
              >
                <Camera className="w-4 h-4 shrink-0" />
                <span>Start Photobooth</span>
                <ArrowRight className="w-4 h-4 shrink-0" />
              </button>

              <button
                type="button"
                onClick={() => onNavigate('frames')}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-full bg-white hover:bg-[#FAF0ED] border border-[#E5D6CE] text-[#231819] text-sm font-medium transition-colors cursor-pointer whitespace-nowrap"
              >
                <LayoutGrid className="w-4 h-4 text-[#6E1B30] shrink-0" />
                <span>Explore {FRAMES.length} Custom Frames</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => onStartMode('ldr')}
              className="mt-3 text-xs text-[#6F5A5C] hover:text-[#6E1B30] transition-colors cursor-pointer"
            >
              Or open LDR Booth · Live Preview
            </button>

            <div className="mt-7 sm:mt-10 pt-4 border-t border-[#E8DAD2] w-full flex flex-wrap items-center gap-x-3 gap-y-2 text-[11px] sm:text-xs text-[#6F5A5C]">
              <span className="inline-flex items-center gap-1 whitespace-nowrap">
                <Sparkles className="w-3.5 h-3.5 text-[#A08168] shrink-0" aria-hidden="true" />
                {FRAMES.length} Designer Frames
              </span>
              <span className="hidden sm:inline text-[#D5C3B9]" aria-hidden="true">|</span>
              <span className="inline-flex items-center gap-1 whitespace-nowrap">
                <Film className="w-3.5 h-3.5 text-[#A08168] shrink-0" aria-hidden="true" />
                12 Nostalgic Layouts
              </span>
              <span className="hidden sm:inline text-[#D5C3B9]" aria-hidden="true">|</span>
              <span className="inline-flex items-center gap-1 whitespace-nowrap">
                <Download className="w-3.5 h-3.5 text-[#A08168] shrink-0" aria-hidden="true" />
                Instant HD Download
              </span>
            </div>
          </motion.div>

          {/* Column 2: Layered Scrapbook Photostrip Collage (enlarged stage) */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
            className="min-w-0 w-full lg:col-span-4 xl:col-span-5 flex flex-col items-center justify-center py-2 sm:py-4"
          >
            <div className="relative w-[324px] max-w-full h-[406px] sm:w-[420px] sm:h-[510px] xl:w-[454px] xl:h-[545px] mx-auto select-none">
              {/* Soft tilted cream paper backing sheet */}
              <div
                aria-hidden="true"
                className="absolute inset-x-[20px] sm:inset-x-[26px] top-[24px] sm:top-[30px] bottom-[28px] sm:bottom-[34px] rounded-[8px] bg-[#F1E6DA] border border-[#E6D7C7] shadow-[0_14px_34px_rgba(67,50,46,0.08)] -rotate-[6deg]"
              />

              {/* Delicate botanical line-art sprig (left bottom) */}
              <svg
                aria-hidden="true"
                viewBox="0 0 80 120"
                className="pointer-events-none absolute -left-1 bottom-[74px] sm:bottom-[96px] w-14 sm:w-18 text-[#8B766B] opacity-75 z-[2]"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M58 112 C42 86, 26 56, 20 18" />
                <path d="M36 74 C22 70, 12 60, 10 48 C22 50, 32 58, 36 74 Z" />
                <path d="M27 52 C14 44, 10 30, 12 20 C22 26, 28 38, 27 52 Z" />
                <path d="M32 58 C44 48, 52 38, 54 26 C42 30, 34 42, 32 58 Z" />
                <path d="M20 18 C14 14, 12 6, 18 4 C24 6, 26 14, 20 18 Z" />
              </svg>

              {/* Delicate sparkle doodles (top right & bottom left) */}
              <svg
                aria-hidden="true"
                viewBox="0 0 48 48"
                className="pointer-events-none absolute right-2 sm:right-3 top-2 sm:top-3 w-9 sm:w-11 text-[#9B8576] opacity-75 z-[2]"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.2"
              >
                <path d="M28 4 Q28 18 42 18 Q28 18 28 32 Q28 18 14 18 Q28 18 28 4 Z" />
                <path d="M12 28 Q12 34 18 34 Q12 34 12 40 Q12 34 6 34 Q12 34 12 28 Z" />
              </svg>
              <svg
                aria-hidden="true"
                viewBox="0 0 36 36"
                className="pointer-events-none absolute left-2 sm:left-4 bottom-12 w-7 sm:w-8 text-[#9B8576] opacity-70 z-[2]"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.2"
              >
                <path d="M18 3 Q18 18 33 18 Q18 18 18 33 Q18 18 3 18 Q18 18 18 3 Z" />
              </svg>

              {/* Overlapping Polaroid accent card (top right) */}
              <div className="pointer-events-none absolute right-[2px] sm:right-[4px] top-[40px] sm:top-[48px] w-[144px] sm:w-[180px] xl:w-[198px] rotate-[9deg] z-[12]">
                <PhotostripPreview
                  frameId="heart-polaroid"
                  frameVariantId="polaroid-white"
                  layoutId="layout-l"
                  showDate={false}
                  className="w-full rounded-[3px] shadow-[0_14px_30px_rgba(35,24,25,0.14)]"
                />
              </div>

              {/* Overlapping dark filmstrip accent card (bottom right) */}
              <div className="pointer-events-none absolute right-[4px] sm:right-[10px] bottom-[28px] sm:bottom-[34px] w-[124px] sm:w-[154px] xl:w-[172px] rotate-[13deg] z-[11]">
                <PhotostripPreview
                  frameId="crimson-film"
                  frameVariantId="crimson-ornate"
                  layoutId="layout-j"
                  showDate={false}
                  className="w-full rounded-[3px] shadow-[0_14px_30px_rgba(35,24,25,0.18)]"
                />
              </div>

              {/* Primary active live preview strip (left center) */}
              <div className="absolute left-[18px] sm:left-[28px] top-[18px] sm:top-[22px] z-[10] -rotate-[7deg] hover:rotate-0 transition-transform duration-300">
                <PhotostripPreview
                  frameId={activeFrame.id}
                  frameVariantId={selectedVariantId}
                  layoutId={activeFrame.recommendedLayoutId ?? 'layout-c'}
                  filterCss={previewFilterCss}
                  showDate={showDateStamp}
                  className={
                    isWideSelected
                      ? 'w-[208px] sm:w-[258px] xl:w-[278px] rounded-[4px] shadow-[0_20px_46px_rgba(35,24,25,0.16)]'
                      : 'w-[142px] sm:w-[176px] xl:w-[190px] rounded-[4px] shadow-[0_20px_46px_rgba(35,24,25,0.16)]'
                  }
                />
              </div>

              {/* Floating Live Preview pill badge anchored at bottom center */}
              <div className="absolute bottom-[4px] sm:bottom-[8px] left-1/2 -translate-x-1/2 z-[20] max-w-[94%] inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-white/95 border border-[#E8DAD2] shadow-[0_6px_18px_rgba(35,24,25,0.08)] text-xs font-medium text-[#231819] whitespace-nowrap">
                <Video className="w-3.5 h-3.5 text-[#6E1B30] shrink-0" aria-hidden="true" />
                <span className="truncate">Live Preview · {activeFrame.name}</span>
              </div>
            </div>
          </motion.div>

          {/* Column 3: Elevated Studio Settings Card */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
            className="min-w-0 w-full max-w-[400px] mx-auto lg:mx-0 lg:ml-auto lg:col-span-4"
          >
            <div className="w-full min-w-0 bg-[#FCF9F6] border border-[#E5D6CE] rounded-[24px] p-4 sm:p-6 shadow-[0_16px_42px_rgba(35,24,25,0.06)] overflow-hidden">
              <h2 className="font-sans text-[1.1rem] sm:text-xl font-semibold tracking-tight text-[#231819] pb-3 border-b border-[#EFE3DC]">
                Studio Settings
              </h2>

              {/* Choose Frame 3x2 grid with labels */}
              <div className="mt-4 min-w-0">
                <div className="flex items-center justify-between gap-2 mb-2.5">
                  <span className="text-xs font-semibold text-[#231819]">Choose Frame</span>
                  <button
                    type="button"
                    onClick={() => onNavigate('frames')}
                    className="text-xs font-semibold text-[#6E1B30] hover:underline cursor-pointer whitespace-nowrap"
                  >
                    View All ({FRAMES.length}) →
                  </button>
                </div>

                <div className="grid grid-cols-3 gap-2 sm:gap-2.5">
                  {quickFrames.map((frame) => {
                    const firstVar = frame.variants[0];
                    const active = selectedFrameId === frame.id;
                    const isWide = Boolean(
                      frame.fixedAspect && frame.fixedAspect.width > frame.fixedAspect.height
                    );
                    const isSquareOrCard = Boolean(
                      frame.fixedAspect &&
                        frame.fixedAspect.width <= frame.fixedAspect.height &&
                        frame.fixedAspect.width / frame.fixedAspect.height > 0.65
                    );
                    return (
                      <button
                        key={frame.id}
                        type="button"
                        onClick={() => onSelectFramePreview(frame.id, firstVar.id)}
                        className={`min-w-0 relative p-2 rounded-xl border flex flex-col items-center justify-between min-h-[126px] sm:min-h-[144px] transition-all cursor-pointer ${
                          active
                            ? 'bg-[#F8ECE8] border-[#6E1B30] ring-1 ring-[#6E1B30]'
                            : 'bg-[#F6F0EB]/85 border-[#E8DAD2] hover:border-[#D9A1AF]'
                        }`}
                      >
                        {active && (
                          <span className="absolute top-1.5 right-1.5 z-20 w-4 h-4 rounded-full bg-[#6E1B30] text-white inline-flex items-center justify-center">
                            <Check className="w-2.5 h-2.5 stroke-[3]" />
                          </span>
                        )}
                        <div className="flex-1 flex items-center justify-center w-full py-1">
                          <PhotostripPreview
                            frameId={frame.id}
                            frameVariantId={firstVar.id}
                            layoutId={frame.recommendedLayoutId ?? 'layout-c'}
                            showDate={false}
                            className={
                              isWide
                                ? 'w-full max-w-[94px] sm:max-w-[100px]'
                                : isSquareOrCard
                                ? 'w-full max-w-[78px] sm:max-w-[84px]'
                                : 'w-[52px] sm:w-[58px]'
                            }
                          />
                        </div>
                        <span className="mt-1.5 text-[10px] font-medium text-[#231819] truncate w-full text-center leading-tight">
                          {frame.name}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Filter & Tone Presets */}
              <div className="mt-5 min-w-0">
                <span className="block text-xs font-semibold text-[#231819] mb-2">
                  Filter &amp; Tone Presets
                </span>
                <div className="w-full max-w-full flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1.5">
                  {STUDIO_FILTERS.map((flt) => {
                    const active = flt.id === selectedFilterId;
                    return (
                      <button
                        key={flt.id}
                        type="button"
                        onClick={() => onSelectFilter(flt.id)}
                        className={`px-2.5 py-1 rounded-full text-[11px] font-medium whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#6E1B30] text-white border-[#6E1B30]'
                            : 'bg-white text-[#6F5A5C] border-[#E8DAD2] hover:border-[#D9A1AF]'
                        }`}
                      >
                        {flt.label}
                      </button>
                    );
                  })}
                </div>
                <div className="mt-2.5 flex flex-wrap items-center gap-2.5">
                  {STUDIO_FILTERS.map((flt) => {
                    const active = flt.id === selectedFilterId;
                    return (
                      <button
                        key={flt.id}
                        type="button"
                        title={flt.label}
                        aria-label={`${flt.label} tone swatch`}
                        onClick={() => onSelectFilter(flt.id)}
                        className={`w-7 h-7 rounded-full transition-transform cursor-pointer border ${
                          active
                            ? 'scale-110 ring-2 ring-[#6E1B30] ring-offset-2 border-white'
                            : 'border-[#E8DAD2] hover:scale-105'
                        }`}
                        style={{ backgroundColor: flt.swatch }}
                      />
                    );
                  })}
                </div>
              </div>

              {/* Frame Customization Toggle */}
              <button
                type="button"
                role="switch"
                aria-checked={showDateStamp}
                onClick={onToggleDateStamp}
                className="mt-5 w-full flex items-center justify-between gap-3 px-3.5 py-3 rounded-xl bg-[#F6EFE9] border border-[#E8DAD2] text-left cursor-pointer"
              >
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#231819]">Frame Customization</p>
                  <p className="text-[11px] text-[#6F5A5C] truncate">Add Stamp / Date sticker</p>
                </div>
                <span
                  className={`relative w-10 h-5.5 rounded-full transition-colors shrink-0 ${
                    showDateStamp ? 'bg-[#6E1B30]' : 'bg-[#D8CAC2]'
                  }`}
                >
                  <span
                    className={`absolute top-0.5 left-0.5 w-4.5 h-4.5 rounded-full bg-white shadow-xs transition-transform ${
                      showDateStamp ? 'translate-x-[18px]' : 'translate-x-0'
                    }`}
                  />
                </span>
              </button>

              <button
                type="button"
                onClick={() => onStartMode('local')}
                className="mt-5 w-full inline-flex items-center justify-center gap-2 py-3.5 rounded-full bg-[#6E1B30] hover:bg-[#571425] text-white text-sm font-semibold transition-colors cursor-pointer shadow-[0_8px_20px_rgba(110,27,48,0.2)]"
              >
                <span>Next: Capture Photo</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <p className="mt-2.5 text-center text-[11px] text-[#8D7A7C]">
                Timer: {countdownSec}s · {activeFrame.name}
              </p>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Choose your booth — strictly text-only cards as requested */}
      <section className="max-w-7xl mx-auto px-4 sm:px-8 py-12 sm:py-20 border-t border-[#E8DAD2]/80">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8 sm:mb-10">
          <div className="min-w-0">
            <p className="text-xs font-medium text-[#6E1B30] mb-1.5">Two ways to capture together</p>
            <h2 className="font-display italic text-3xl sm:text-4xl font-medium text-[#231819]">
              Choose your booth
            </h2>
          </div>
          <p className="text-sm text-[#6F5A5C] max-w-md">
            Take spontaneous strips right from your camera or open a private real-time room with someone miles away.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6 items-stretch">
          <div className="min-w-0 bg-white rounded-[24px] border border-[#E8DAD2] p-6 sm:p-8 flex flex-col">
            <p className="text-xs font-medium text-[#6E1B30] mb-2">Same place · Instant capture</p>
            <h3 className="font-display italic text-2xl sm:text-3xl font-medium text-[#231819]">
              Local Booth
            </h3>
            <p className="mt-3 text-sm text-[#6F5A5C] leading-relaxed flex-1">
              Use your front or rear camera with mirror mode, customizable 3s, 5s, or 10s countdowns, sequential shooting, instant retakes, and optional photo uploads.
            </p>
            <button
              type="button"
              onClick={() => onStartMode('local')}
              className="mt-6 self-start inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-[#6E1B30] hover:bg-[#571425] text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              <span>Open Local Booth</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="min-w-0 bg-white rounded-[24px] border border-[#E8DAD2] p-6 sm:p-8 flex flex-col">
            <p className="text-xs font-medium text-[#6E1B30] mb-2">Long distance · Real-time sync</p>
            <h3 className="font-display italic text-2xl sm:text-3xl font-medium text-[#231819]">
              LDR Booth
            </h3>
            <p className="mt-3 text-sm text-[#6F5A5C] leading-relaxed flex-1">
              Create a private room, share a code or QR link, see each other live over WebRTC, snap together on a synchronized countdown, and download the exact same merged collage.
            </p>
            <button
              type="button"
              onClick={() => onStartMode('ldr')}
              className="mt-6 self-start inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-[#FAF0ED] hover:bg-[#F3DCE2] text-[#6E1B30] border border-[#E8DAD2] text-sm font-semibold transition-colors cursor-pointer"
            >
              <span>Open LDR Booth</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </section>

      {/* All 12 Layouts (A–L) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-8 py-12 sm:py-20 border-t border-[#E8DAD2]/80">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8 sm:mb-10">
          <div className="min-w-0">
            <p className="text-xs font-medium text-[#6E1B30] mb-1.5">6×2 (Strip) &amp; 6×4 (4R)</p>
            <h2 className="font-display italic text-3xl sm:text-4xl font-medium text-[#231819]">
              All 12 layouts (A–L)
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('collage')}
            className="self-start sm:self-auto inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-white hover:bg-[#FAF0ED] border border-[#E8DAD2] text-[#231819] text-sm font-semibold transition-colors cursor-pointer"
          >
            <LayoutGrid className="w-4 h-4 text-[#6E1B30]" />
            <span>Open Frame Lab</span>
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5">
          {LAYOUT_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => onPickLayout(preset.id)}
              className="min-w-0 group bg-white hover:bg-[#FAF0ED]/60 border border-[#E8DAD2] hover:border-[#D9A1AF] rounded-2xl p-3.5 sm:p-4 flex flex-col items-center text-center transition-colors cursor-pointer"
            >
              <p className="text-sm font-semibold text-[#231819] group-hover:text-[#6E1B30] transition-colors truncate w-full">
                {preset.name}
              </p>
              <p className="text-[11px] text-[#6F5A5C] mb-3.5 truncate w-full">{preset.sizeLabel}</p>
              <div className="flex-1 flex items-center justify-center w-full min-h-[104px] sm:min-h-[112px]">
                <LayoutThumbnail
                  preset={preset}
                  maxHeight={preset.orientation === 'landscape' ? 88 : 104}
                />
              </div>
              <span className="mt-3 text-[11px] font-semibold text-[#6E1B30]">
                Use {preset.name}
              </span>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
};
