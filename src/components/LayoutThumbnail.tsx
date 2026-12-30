import React from 'react';
import { CollageLayoutPreset } from '../types/photobooth';

interface LayoutThumbnailProps {
  preset: CollageLayoutPreset;
  maxHeight?: number;
  className?: string;
}

/**
 * Crisp black-and-white miniature schematic of a photobooth layout
 * matching the Layout A–L reference sheet.
 */
export const LayoutThumbnail: React.FC<LayoutThumbnailProps> = ({
  preset,
  maxHeight = 96,
  className = '',
}) => {
  const ratio = preset.canvasWidth / preset.canvasHeight;
  const padTopPct = (preset.padding.top / preset.canvasHeight) * 100;
  const padRightPct = (preset.padding.right / preset.canvasWidth) * 100;
  const padBottomPct = (preset.padding.bottom / preset.canvasHeight) * 100;
  const padLeftPct = (preset.padding.left / preset.canvasWidth) * 100;
  const heightPx = maxHeight;
  const widthPx = Math.round(heightPx * ratio);

  return (
    <div
      className={`relative bg-[#0D0D0D] shadow-[0_6px_14px_rgba(13,13,13,0.18)] shrink-0 overflow-hidden ${className}`}
      style={{
        width: `${Math.min(widthPx, Math.round(maxHeight * 1.55))}px`,
        aspectRatio: `${preset.canvasWidth} / ${preset.canvasHeight}`,
      }}
      aria-hidden="true"
    >
      {/* Inner photo slot cut-outs (white blocks matching reference sheet) */}
      <div
        className="absolute"
        style={{
          top: `${padTopPct}%`,
          right: `${padRightPct}%`,
          bottom: `${padBottomPct}%`,
          left: `${padLeftPct}%`,
        }}
      >
        {preset.defaultSlots.map((slot, idx) => (
          <div
            key={idx}
            className="absolute bg-white"
            style={{
              left: `${slot.x * 100}%`,
              top: `${slot.y * 100}%`,
              width: `${slot.w * 100}%`,
              height: `${slot.h * 100}%`,
            }}
          />
        ))}
      </div>

      {/* Tiny senéa mark inside the exact reserved text zone */}
      {preset.textZone && (
        <div
          className={`pointer-events-none absolute flex items-center text-white/90 font-hand leading-none ${
            preset.textZone.align === 'left' ? 'justify-start pl-[4%]' : 'justify-center'
          }`}
          style={{
            left: `${preset.textZone.x * 100}%`,
            top: `${preset.textZone.y * 100}%`,
            width: `${preset.textZone.w * 100}%`,
            height: `${preset.textZone.h * 100}%`,
            fontSize:
              preset.orientation === 'landscape'
                ? '9px'
                : preset.canvasWidth / preset.canvasHeight < 0.45
                ? '5.5px'
                : '7px',
          }}
        >
          senéa
        </div>
      )}
    </div>
  );
};
