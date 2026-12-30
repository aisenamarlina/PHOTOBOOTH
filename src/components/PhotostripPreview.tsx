import React from 'react';
import { FILM_GRAIN_SVG_URI } from '../data/filters';
import { getFrameById, getFramePaddingPct, getFrameVariant, isCustomFullFrame } from '../data/frames';
import { getLayoutById } from '../data/layouts';
import { SAMPLE_PHOTO_LIST } from '../data/samples';
import { formatStudioDate } from '../utils/canvasExporter';
import { SlotRect } from '../types/photobooth';
import { FrameArtworkBackdrop, FrameArtworkOverlay } from './FrameArtworkOverlay';

interface PhotostripPreviewProps {
  frameId: string;
  frameVariantId?: string;
  layoutId?: string;
  photos?: string[];
  customSlots?: SlotRect[];
  bgColor?: string;
  borderColor?: string;
  borderWidth?: number;
  cornerRadius?: number;
  gap?: number;
  caption?: string;
  className?: string;
  showDate?: boolean;
  grayscale?: boolean;
  /** If true, always honor the explicit layoutId instead of frame.recommendedLayoutId */
  lockLayout?: boolean;
  /** Optional CSS filter string applied to photos */
  filterCss?: string;
  effectTint?: string;
  effectVignette?: number;
  effectGrain?: number;
}

export const PhotostripPreview: React.FC<PhotostripPreviewProps> = ({
  frameId,
  frameVariantId,
  layoutId = 'layout-c',
  photos,
  customSlots,
  bgColor,
  borderColor,
  borderWidth = 0,
  cornerRadius,
  gap,
  caption,
  className = '',
  showDate = true,
  grayscale = false,
  lockLayout = false,
  filterCss,
  effectTint,
  effectVignette = 0,
  effectGrain = 0,
}) => {
  const frame = getFrameById(frameId);
  const variant = getFrameVariant(frame, frameVariantId);
  const effectiveLayoutId = lockLayout ? layoutId : (layoutId || frame.recommendedLayoutId || 'layout-c');
  const layout = getLayoutById(effectiveLayoutId);
  const hasImageFrame = Boolean(frame.backgroundImageUrl || frame.overlayImageUrl);
  const useExactFrame = Boolean(hasImageFrame && frame.exactSlots && !lockLayout);
  const slots = useExactFrame ? frame.exactSlots! : customSlots && customSlots.length > 0 ? customSlots : layout.defaultSlots;
  const resolvedBg = bgColor || variant.bgColor;
  const resolvedBorder = borderColor || variant.borderColor;
  const isNoFrame = frame.decoration === 'no-frame';
  const isPureWhite = frame.decoration === 'pure-white';
  const resolvedRadius = isNoFrame ? 0 : (cornerRadius ?? frame.defaultRadius);
  const resolvedGap = useExactFrame ? 0 : isNoFrame ? (gap ?? 0) : (gap ?? 6);
  const isMono = grayscale || Boolean(frame.forceGrayscale);
  const isCustomTicket = isCustomFullFrame(frame);

  const aspectW = useExactFrame && frame.fixedAspect ? frame.fixedAspect.width : layout.canvasWidth;
  const aspectH = useExactFrame && frame.fixedAspect ? frame.fixedAspect.height : layout.canvasHeight;
  const pad = useExactFrame || isNoFrame ? { top: 0, right: 0, bottom: 0, left: 0 } : getFramePaddingPct(frame, layout);
  const textZone = isNoFrame ? undefined : layout.textZone;
  const isCompactBar = Boolean(textZone?.compact);
  const isLandscape = aspectW > aspectH;

  return (
    <div
      className={`relative overflow-hidden shadow-[0_14px_38px_rgba(67,50,46,0.14)] select-none ${
        isPureWhite ? 'ring-1 ring-[#EBDCD8]' : ''
      } ${className}`}
      style={{
        backgroundColor: resolvedBg,
        backgroundImage:
          frame.decoration === 'sky-check'
            ? `linear-gradient(90deg, ${variant.accentColor}70 50%, transparent 50%), linear-gradient(${variant.accentColor}70 50%, transparent 50%)`
            : undefined,
        backgroundSize: frame.decoration === 'sky-check' ? '18px 18px' : undefined,
        aspectRatio: `${aspectW} / ${aspectH}`,
        borderRadius: isCustomTicket ? (isNoFrame ? '0px' : '4px') : '6px',
      }}
    >
      {/* Exact uploaded PNG background frame when present */}
      {frame.backgroundImageUrl && (
        <img
          src={frame.backgroundImageUrl}
          alt={frame.name}
          className="pointer-events-none absolute inset-0 w-full h-full object-cover z-0"
          draggable={false}
        />
      )}

      {/* Ticket / paper inner card backdrop behind photos */}
      {!hasImageFrame && <FrameArtworkBackdrop frame={frame} variant={variant} compact />}

      {/* Inner photo slots */}
      <div
        className="absolute z-10"
        style={{
          top: `${pad.top}%`,
          right: `${pad.right}%`,
          bottom: `${pad.bottom}%`,
          left: `${pad.left}%`,
        }}
      >
        {slots.map((slot, idx) => {
          const hasPhotosArray = Array.isArray(photos);
          const src = hasPhotosArray
            ? photos![idx] || null
            : SAMPLE_PHOTO_LIST[idx % SAMPLE_PHOTO_LIST.length];
          return (
            <div
              key={idx}
              className="absolute overflow-hidden"
              style={{
                left: `${slot.x * 100}%`,
                top: `${slot.y * 100}%`,
                width: `${slot.w * 100}%`,
                height: `${slot.h * 100}%`,
                padding: useExactFrame || isNoFrame ? 0 : `${Math.max(0, resolvedGap * 0.12)}px`,
                transform: slot.rotate ? `rotate(${slot.rotate}deg)` : undefined,
              }}
            >
              <div
                className={`relative w-full h-full overflow-hidden flex items-center justify-center ${
                  src ? 'bg-transparent' : 'bg-[#F4ECE9]'
                }`}
                style={{
                  borderRadius: useExactFrame ? '0px' : `${resolvedRadius}px`,
                  border: !useExactFrame && borderWidth > 0 ? `${borderWidth}px solid ${resolvedBorder}` : undefined,
                }}
              >
                {src ? (
                  <>
                    <img
                      src={src}
                      alt={`Preview slot ${idx + 1}`}
                      referrerPolicy="no-referrer"
                      className={`w-full h-full object-cover ${useExactFrame ? 'scale-[1.03]' : 'scale-[1.02]'}`}
                      style={{
                        filter: isMono
                          ? 'grayscale(100%) contrast(1.08)'
                          : filterCss,
                      }}
                    />
                    {effectTint && (
                      <div
                        className="pointer-events-none absolute inset-0"
                        style={{ backgroundColor: effectTint }}
                      />
                    )}
                    {effectVignette > 0 && (
                      <div
                        className="pointer-events-none absolute inset-0"
                        style={{
                          background: `radial-gradient(circle, transparent 42%, rgba(20, 12, 12, ${(effectVignette / 100) * 0.65}) 100%)`,
                        }}
                      />
                    )}
                    {effectGrain > 0 && (
                      <div
                        className="pointer-events-none absolute inset-0 mix-blend-overlay"
                        style={{
                          backgroundImage: FILM_GRAIN_SVG_URI,
                          opacity: Math.min(0.6, (effectGrain / 100) * 0.75),
                        }}
                      />
                    )}
                  </>
                ) : (
                  <span className="text-[10px] font-medium text-[#9B8688] tabular-nums">
                    {idx + 1}
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Exact transparent-cutout overlay PNG rendered above photo slots */}
      {frame.overlayImageUrl && (
        <img
          src={frame.overlayImageUrl}
          alt={frame.name}
          className="pointer-events-none absolute inset-0 w-full h-full object-fill z-[15]"
          draggable={false}
        />
      )}

      {/* Special Ticket / Film / Super React overlays */}
      {!hasImageFrame && <FrameArtworkOverlay frame={frame} variant={variant} compact />}

      {/* Optional user-entered caption & date stamp (no default senéa watermark) */}
      {!isCustomTicket && textZone && (caption || showDate) && (
        <div
          className={`pointer-events-none absolute z-20 flex flex-col justify-center px-1.5 ${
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
            <div className="w-full flex items-center justify-between gap-2 px-1">
              {caption ? (
                <span
                  className={`font-hand font-bold leading-none truncate ${
                    isLandscape ? 'text-sm sm:text-base' : 'text-xs'
                  }`}
                  style={{ color: variant.textColor }}
                >
                  {caption}
                </span>
              ) : (
                <span />
              )}
              {showDate && (
                <span
                  className="text-[7px] sm:text-[8px] tracking-widest tabular-nums shrink-0 opacity-85"
                  style={{ color: variant.subTextColor }}
                >
                  {formatStudioDate(new Date(), frame.dateFormat)}
                </span>
              )}
            </div>
          ) : (
            <>
              {caption && (
                <span
                  className="font-hand font-bold leading-none truncate max-w-full"
                  style={{
                    color: variant.textColor,
                    fontSize: isLandscape ? '18px' : '15px',
                  }}
                >
                  {caption}
                </span>
              )}
              {showDate && (
                <span
                  className="text-[7px] sm:text-[8px] tracking-[0.14em] tabular-nums mt-0.5 opacity-80"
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
      {!isCustomTicket && layout.id === 'layout-j' && showDate && (
        <div
          className="pointer-events-none absolute bottom-[3.2%] left-[5%] right-[5%] z-20 flex items-center justify-center text-[8px] tracking-widest"
          style={{ color: variant.subTextColor }}
        >
          <span className="tabular-nums">{formatStudioDate(new Date(), frame.dateFormat)}</span>
        </div>
      )}
    </div>
  );
};
