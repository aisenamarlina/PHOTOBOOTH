import React, { useMemo, useRef, useState } from 'react';
import { ArrowRight, Check, ChevronLeft, ChevronRight, Heart, LayoutGrid } from 'lucide-react';
import { FRAME_CATEGORIES, FRAMES } from '../data/frames';
import { getBestLayoutForCount } from '../data/layouts';
import { FrameCategory, FrameTemplate } from '../types/photobooth';
import { PhotostripPreview } from './PhotostripPreview';

interface FrameGalleryProps {
  selectedFrameId: string;
  selectedVariantId: string;
  onSelectFrame: (frameId: string, variantId: string, goNext?: boolean, preferredSlotCount?: number) => void;
}

export const FrameGallery: React.FC<FrameGalleryProps> = ({
  selectedFrameId,
  selectedVariantId,
  onSelectFrame,
}) => {
  const [activeCategory, setActiveCategory] = useState<'All' | FrameCategory>('All');
  const [slotFilter, setSlotFilter] = useState<number | 'all'>('all');
  const [spotlightId, setSpotlightId] = useState<string>(selectedFrameId);
  const [variantChoices, setVariantChoices] = useState<Record<string, string>>({
    [selectedFrameId]: selectedVariantId,
  });
  const [carouselPage, setCarouselPage] = useState(0);
  const railRef = useRef<HTMLDivElement | null>(null);

  const filteredFrames = useMemo(() => {
    return FRAMES.filter((frame) => {
      const catMatch = activeCategory === 'All' || frame.category === activeCategory;
      const slotMatch = slotFilter === 'all' || frame.supportedSlots.includes(slotFilter);
      return catMatch && slotMatch;
    });
  }, [activeCategory, slotFilter]);

  const getActiveVariant = (frame: FrameTemplate) => {
    return variantChoices[frame.id] ?? frame.variants[0].id;
  };

  const spotlightFrame =
    filteredFrames.find((f) => f.id === spotlightId) ??
    filteredFrames[0] ??
    FRAMES[0];

  const spotlightVariantId = spotlightFrame ? getActiveVariant(spotlightFrame) : '';
  const isSpotlightWide = Boolean(
    spotlightFrame?.fixedAspect && spotlightFrame.fixedAspect.width > spotlightFrame.fixedAspect.height
  );

  const pageCount = Math.max(1, Math.ceil(filteredFrames.length / 4));

  const scrollRail = (dir: -1 | 1) => {
    const el = railRef.current;
    if (!el) return;
    const step = Math.max(260, el.clientWidth * 0.78);
    el.scrollBy({ left: dir * step, behavior: 'smooth' });
    setCarouselPage((p) => Math.max(0, Math.min(pageCount - 1, p + dir)));
  };

  if (FRAMES.length === 0) {
    return (
      <div className="max-w-4xl mx-auto px-5 sm:px-8 py-16 sm:py-24">
        <div className="text-center bg-white rounded-[28px] border border-[#EBDCD8] px-6 py-16 sm:py-20">
          <div className="w-12 h-12 mx-auto rounded-2xl bg-[#FAF0ED] text-[#6E1B30] flex items-center justify-center mb-5">
            <LayoutGrid className="w-6 h-6" />
          </div>
          <h1 className="font-display italic text-3xl sm:text-4xl font-medium text-[#231819]">
            Belum ada frame
          </h1>
          <p className="mt-3 text-sm sm:text-base text-[#6F5A5C] max-w-md mx-auto">
            Kamu tetap bisa memotret dan mengatur warna, sudut, stiker, serta teks di editor.
          </p>
          <button
            type="button"
            onClick={() => onSelectFrame('studio-classic', 'black', true)}
            className="mt-8 inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-[#6E1B30] hover:bg-[#571425] text-white text-sm font-semibold cursor-pointer"
          >
            Lanjut ke Studio
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-studio-canvas min-h-[calc(100vh-4rem)]">
      <div className="max-w-7xl mx-auto px-4 sm:px-8 py-8 sm:py-12">
        {/* Asymmetric Top Gallery Showcase matching mockup */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          {/* Left side: Header + Category pills + Carousel */}
          <div className="lg:col-span-7 min-w-0 w-full">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div className="min-w-0">
                <h1 className="font-display italic text-3xl sm:text-5xl font-medium text-[#231819] flex flex-wrap items-center gap-2">
                  <span>Frame Gallery</span>
                  <Heart className="w-6 h-6 sm:w-7 sm:h-7 stroke-[1.5] text-[#231819] shrink-0" aria-hidden="true" />
                </h1>
                <p className="mt-1.5 text-sm text-[#6F5A5C] inline-flex items-center gap-1.5">
                  <span>Choose your favorite frame</span>
                  <Heart className="w-3.5 h-3.5 stroke-[1.8]" aria-hidden="true" />
                </p>
              </div>

              {/* Compact slot count filter */}
              <div className="inline-flex items-center p-1 bg-white border border-[#EBDCD8] rounded-full self-start overflow-x-auto no-scrollbar max-w-full min-w-0">
                {(['all', 1, 2, 3, 4, 5, 6, 7, 8] as const).map((count) => (
                  <button
                    key={String(count)}
                    type="button"
                    onClick={() => {
                      setSlotFilter(count);
                      setCarouselPage(0);
                    }}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      slotFilter === count
                        ? 'bg-[#6E1B30] text-white'
                        : 'text-[#6F5A5C] hover:text-[#231819]'
                    }`}
                  >
                    {count === 'all' ? 'All' : `${count}`}
                  </button>
                ))}
              </div>
            </div>

            {/* Category filter tabs */}
            <div className="mt-5 sm:mt-6 w-full max-w-full flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
              {FRAME_CATEGORIES.map((category) => {
                const active = activeCategory === category;
                return (
                  <button
                    key={category}
                    type="button"
                    onClick={() => {
                      setActiveCategory(category);
                      setCarouselPage(0);
                    }}
                    className={`px-4 py-1.5 rounded-full text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 cursor-pointer border transition-colors ${
                      active
                        ? 'bg-[#6E1B30] text-white border-[#6E1B30]'
                        : 'bg-white text-[#231819] border-[#EBDCD8] hover:border-[#D9A1AF]'
                    }`}
                  >
                    {category}
                  </button>
                );
              })}
            </div>

            {/* Horizontal carousel cards */}
            {filteredFrames.length === 0 ? (
              <div className="mt-8 py-16 text-center bg-white rounded-3xl border border-[#EBDCD8]">
                <p className="font-display italic text-2xl text-[#231819]">No frames match that filter</p>
                <button
                  type="button"
                  onClick={() => {
                    setActiveCategory('All');
                    setSlotFilter('all');
                  }}
                  className="mt-4 px-6 py-2.5 rounded-full bg-[#6E1B30] text-white text-xs font-semibold cursor-pointer"
                >
                  Reset Filters
                </button>
              </div>
            ) : (
              <>
                <div className="relative mt-7">
                  <div
                    ref={railRef}
                    className="flex gap-3.5 sm:gap-4 overflow-x-auto no-scrollbar snap-x snap-mandatory pb-2"
                  >
                    {filteredFrames.map((frame) => {
                      const activeVarId = getActiveVariant(frame);
                      const isSpotlight = spotlightFrame?.id === frame.id;
                      const isSelected = selectedFrameId === frame.id;
                      const hasExactImg = Boolean(frame.backgroundImageUrl || frame.overlayImageUrl);
                      const isWideImg = Boolean(
                        frame.fixedAspect && frame.fixedAspect.width > frame.fixedAspect.height
                      );

                      const previewLayoutId =
                        slotFilter === 'all'
                          ? (frame.recommendedLayoutId ?? 'layout-c')
                          : getBestLayoutForCount(slotFilter, slotFilter <= 4).id;

                      return (
                        <button
                          key={frame.id}
                          type="button"
                          onClick={() => setSpotlightId(frame.id)}
                          className={`group relative snap-start shrink-0 w-[164px] sm:w-[190px] bg-white rounded-[20px] p-3 border flex flex-col items-center justify-between transition-all cursor-pointer ${
                            isSpotlight
                              ? 'border-[#6E1B30] ring-2 ring-[#F3DCE2] -translate-y-0.5'
                              : 'border-[#EBDCD8] hover:border-[#D9A1AF]'
                          }`}
                        >
                          {isSelected && (
                            <span
                              title="Currently active frame"
                              className="absolute top-2.5 right-2.5 z-30 w-5 h-5 rounded-full bg-[#6E1B30] text-white inline-flex items-center justify-center shadow-xs"
                            >
                              <Check className="w-3 h-3 stroke-[2.6]" />
                            </span>
                          )}
                          <div className="flex-1 w-full flex items-center justify-center min-h-[225px] sm:min-h-[255px] py-2">
                            <PhotostripPreview
                              frameId={frame.id}
                              frameVariantId={activeVarId}
                              layoutId={previewLayoutId}
                              lockLayout={slotFilter !== 'all' && !hasExactImg}
                              showDate={false}
                              className={
                                hasExactImg
                                  ? isWideImg
                                    ? 'w-full max-w-[154px]'
                                    : frame.fixedAspect && frame.fixedAspect.width / frame.fixedAspect.height > 0.72
                                    ? 'w-full max-w-[138px]'
                                    : 'w-[106px] sm:w-[120px]'
                                  : slotFilter === 1 || slotFilter === 5 || slotFilter === 6
                                  ? 'w-full max-w-[148px]'
                                  : 'w-[104px] sm:w-[116px]'
                              }
                            />
                          </div>
                          <span className="mt-1.5 text-xs font-semibold text-[#231819] truncate max-w-full">
                            {frame.name}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Pagination dots + prev/next controls */}
                <div className="mt-4 flex items-center justify-center gap-3">
                  <button
                    type="button"
                    aria-label="Scroll frames left"
                    onClick={() => scrollRail(-1)}
                    className="w-7 h-7 rounded-full bg-white border border-[#EBDCD8] hover:border-[#6E1B30] text-[#6F5A5C] inline-flex items-center justify-center cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <div className="flex items-center gap-1.5">
                    {Array.from({ length: pageCount }).map((_, idx) => (
                      <button
                        key={idx}
                        type="button"
                        aria-label={`Page ${idx + 1}`}
                        onClick={() => {
                          setCarouselPage(idx);
                          railRef.current?.scrollTo({
                            left: idx * (railRef.current.clientWidth * 0.8),
                            behavior: 'smooth',
                          });
                        }}
                        className={`h-2 rounded-full transition-all cursor-pointer ${
                          carouselPage === idx ? 'w-5 bg-[#6E1B30]' : 'w-2 bg-[#E3CDD1]'
                        }`}
                      />
                    ))}
                  </div>
                  <button
                    type="button"
                    aria-label="Scroll frames right"
                    onClick={() => scrollRail(1)}
                    className="w-7 h-7 rounded-full bg-white border border-[#EBDCD8] hover:border-[#6E1B30] text-[#6F5A5C] inline-flex items-center justify-center cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </>
            )}
          </div>

          {/* Right side: Large tilted Spotlight Preview + Select Frame CTA */}
          {spotlightFrame && (
            <div className="min-w-0 w-full lg:col-span-5 flex flex-col sm:flex-row lg:flex-row items-center justify-center gap-6 sm:gap-7 pt-2 lg:pt-6">
              <div className="rotate-2 hover:rotate-0 transition-transform duration-300 shrink-0">
                <PhotostripPreview
                  frameId={spotlightFrame.id}
                  frameVariantId={spotlightVariantId}
                  layoutId={
                    slotFilter === 'all'
                      ? (spotlightFrame.recommendedLayoutId ?? 'layout-c')
                      : getBestLayoutForCount(slotFilter, slotFilter <= 4).id
                  }
                  lockLayout={slotFilter !== 'all' && !(spotlightFrame.backgroundImageUrl || spotlightFrame.overlayImageUrl)}
                  showDate={false}
                  className={
                    isSpotlightWide || slotFilter === 5 || slotFilter === 6 || slotFilter === 1
                      ? 'w-[240px] sm:w-[270px] rounded-md shadow-[0_22px_50px_rgba(35,24,25,0.16)]'
                      : 'w-[175px] sm:w-[200px] rounded-md shadow-[0_22px_50px_rgba(35,24,25,0.16)]'
                  }
                />
              </div>

              <div className="text-center sm:text-left max-w-[220px]">
                <h2 className="font-display italic text-2xl sm:text-3xl font-medium text-[#231819] leading-tight">
                  {spotlightFrame.name}
                </h2>
                <p className="mt-2 text-xs sm:text-sm text-[#6F5A5C] leading-relaxed">
                  {spotlightFrame.description}
                </p>

                {/* Color swatches */}
                {spotlightFrame.variants.length > 1 && (
                  <div className="mt-4 flex items-center justify-center sm:justify-start gap-2 flex-wrap">
                    {spotlightFrame.variants.map((variant) => {
                      const active = variant.id === spotlightVariantId;
                      return (
                        <button
                          key={variant.id}
                          type="button"
                          title={variant.label}
                          aria-label={`${spotlightFrame.name} ${variant.label} color`}
                          onClick={() =>
                            setVariantChoices((prev) => ({
                              ...prev,
                              [spotlightFrame.id]: variant.id,
                            }))
                          }
                          className={`w-6 h-6 rounded-full border cursor-pointer transition-transform ${
                            active
                              ? 'scale-110 ring-2 ring-[#6E1B30] ring-offset-2 border-white'
                              : 'border-[#EBDCD8] hover:scale-105'
                          }`}
                          style={{ backgroundColor: variant.bgColor }}
                        />
                      );
                    })}
                  </div>
                )}

                <button
                  type="button"
                  onClick={() =>
                    onSelectFrame(
                      spotlightFrame.id,
                      spotlightVariantId,
                      true,
                      slotFilter === 'all' ? undefined : slotFilter
                    )
                  }
                  className="mt-5 inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#6E1B30] hover:bg-[#571425] text-white text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap shadow-[0_8px_20px_rgba(110,27,48,0.22)]"
                >
                  <span>Select Frame</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Full Responsive Grid of all matching frames below */}
        {filteredFrames.length > 0 && (
          <div className="mt-14 pt-10 border-t border-[#EBDCD8]/80">
            <div className="flex items-center justify-between mb-6">
              <h2 className="font-display italic text-2xl text-[#231819]">All {filteredFrames.length} frames</h2>
              <span className="text-xs text-[#6F5A5C]">Tap any frame to preview or select</span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-5">
              {filteredFrames.map((frame) => {
                const activeVarId = getActiveVariant(frame);
                const isSelected = selectedFrameId === frame.id && selectedVariantId === activeVarId;
                const hasExactImg = Boolean(frame.backgroundImageUrl || frame.overlayImageUrl);
                const isWideImg = Boolean(
                  frame.fixedAspect && frame.fixedAspect.width > frame.fixedAspect.height
                );

                return (
                  <div
                    key={frame.id}
                    onClick={() => setSpotlightId(frame.id)}
                    className={`min-w-0 bg-white rounded-[20px] p-2.5 sm:p-3.5 border flex flex-col cursor-pointer transition-all ${
                      isSelected
                        ? 'border-[#6E1B30] ring-1 ring-[#6E1B30]'
                        : 'border-[#EBDCD8] hover:border-[#D9A1AF]'
                    }`}
                  >
                    <div className="bg-[#FDF6F2] rounded-xl p-2 sm:p-3 flex items-center justify-center min-h-[215px] sm:min-h-[255px]">
                      <PhotostripPreview
                        frameId={frame.id}
                        frameVariantId={activeVarId}
                        layoutId={
                          slotFilter === 'all'
                            ? (frame.recommendedLayoutId ?? 'layout-c')
                            : getBestLayoutForCount(slotFilter, slotFilter <= 4).id
                        }
                        lockLayout={slotFilter !== 'all' && !hasExactImg}
                        showDate={false}
                        className={
                          hasExactImg
                            ? isWideImg
                              ? 'w-full max-w-[210px]'
                              : frame.fixedAspect && frame.fixedAspect.width / frame.fixedAspect.height > 0.65
                              ? 'w-full max-w-[172px]'
                              : 'w-[108px] sm:w-[126px]'
                            : slotFilter === 1 || slotFilter === 5 || slotFilter === 6
                            ? 'w-full max-w-[186px]'
                            : 'w-[106px] sm:w-[122px]'
                        }
                      />
                    </div>
                    <p className="mt-2.5 text-xs sm:text-sm font-semibold text-[#231819] truncate">
                      {frame.name}
                    </p>
                    <p className="text-[11px] text-[#6F5A5C] truncate">
                      {frame.category} · {frame.supportedSlots.slice(0, 3).join(', ')} cuts
                    </p>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectFrame(
                          frame.id,
                          activeVarId,
                          true,
                          slotFilter === 'all' ? undefined : slotFilter
                        );
                      }}
                      className={`mt-2.5 w-full py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-[#F3DCE2] text-[#6E1B30]'
                          : 'bg-[#6E1B30] hover:bg-[#571425] text-white'
                      }`}
                    >
                      {isSelected ? 'Selected' : 'Use Frame'}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
