import React from 'react';
import { FrameTemplate, FrameVariant } from '../types/photobooth';

interface FrameArtworkOverlayProps {
  frame: FrameTemplate;
  variant: FrameVariant;
  compact?: boolean;
}

const BARCODE_PATTERN = [
  3, 1, 2, 1, 4, 1, 1, 2, 3, 1, 2, 2, 1, 3, 1, 1, 4, 2, 1, 2,
  1, 3, 2, 1, 1, 2, 4, 1, 2, 1, 3, 1, 2, 2, 1, 4, 1, 2, 1, 3,
  1, 2, 1, 1, 3, 2, 2, 1, 3, 1, 4, 1, 2, 1, 2, 3, 1, 1, 2, 2,
];

const BarcodeSvg: React.FC<{ color: string; className?: string }> = ({ color, className = '' }) => {
  const totalWidth = BARCODE_PATTERN.reduce((acc, w, i) => acc + w + (i % 2 === 0 ? 1 : 0.8), 0);
  let cursor = 0;
  return (
    <svg
      viewBox={`0 0 ${totalWidth} 38`}
      preserveAspectRatio="none"
      className={className}
      aria-hidden="true"
    >
      {BARCODE_PATTERN.map((width, idx) => {
        const x = cursor;
        cursor += width + (idx % 2 === 0 ? 1 : 0.8);
        if (idx % 2 !== 0) return null;
        return <rect key={idx} x={x} y={0} width={width} height={38} fill={color} />;
      })}
    </svg>
  );
};

const SparkleClusterSvg: React.FC<{ color: string; className?: string }> = ({ color, className = '' }) => (
  <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
    <path
      d="M34 8 C35 22 40 27 54 28 C40 29 35 34 34 48 C33 34 28 29 14 28 C28 27 33 22 34 8 Z"
      fill={color}
    />
    <path
      d="M16 36 C17 42 19 44 25 45 C19 46 17 48 16 54 C15 48 13 46 7 45 C13 44 15 42 16 36 Z"
      fill={color}
    />
    <path
      d="M48 44 C48.5 48 50 49.5 54 50 C50 50.5 48.5 52 48 56 C47.5 52 46 50.5 42 50 C46 49.5 47.5 48 48 44 Z"
      fill={color}
    />
  </svg>
);

export const FrameArtworkBackdrop: React.FC<FrameArtworkOverlayProps> = ({ frame, variant }) => {
  if (frame.decoration === 'theater-show') {
    return (
      <>
        {/* Inner cream ticket sheet behind photo slots */}
        <div
          className="pointer-events-none absolute top-[1.8%] bottom-[1.8%] left-[5.5%] right-[5.5%] z-0"
          style={{
            backgroundColor: '#FDF6EC',
            boxShadow: `inset 0 0 0 1.5px ${variant.accentColor}`,
          }}
        />
        {/* Inner thin ticket border inset */}
        <div
          className="pointer-events-none absolute top-[2.5%] bottom-[2.5%] left-[7.2%] right-[7.2%] z-0 border"
          style={{ borderColor: variant.accentColor, opacity: 0.72 }}
        />
      </>
    );
  }

  if (frame.decoration === 'moment-ticket') {
    return (
      <div
        className="pointer-events-none absolute top-[3.4%] bottom-[2.8%] left-[5.2%] right-[5.2%] z-0 rounded-[12px] bg-white"
      />
    );
  }

  return null;
};

export const FrameArtworkOverlay: React.FC<FrameArtworkOverlayProps> = ({ frame, variant, compact = false }) => {
  const deco = frame.decoration;

  // 1. Theater Show — burgundy scalloped ticket with stars, schedule table & senéa wordmark
  if (deco === 'theater-show') {
    const now = new Date();
    const dayStr = now.toLocaleDateString('en-US', { weekday: 'long' });
    const dateStr = now.toLocaleDateString('en-GB', { day: '2-digit', month: 'long' });
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    const accent = variant.accentColor;
    const scallops = Array.from({ length: 24 });

    return (
      <>
        {/* Scalloped outer punch notches along left & right edges */}
        <div className="pointer-events-none absolute left-[3.5%] top-[5%] bottom-[5%] flex flex-col justify-between z-20">
          {scallops.map((_, i) => (
            <span
              key={`l-${i}`}
              className="rounded-full"
              style={{
                width: compact ? '6px' : '11px',
                height: compact ? '6px' : '11px',
                backgroundColor: variant.bgColor,
              }}
            />
          ))}
        </div>
        <div className="pointer-events-none absolute right-[3.5%] top-[5%] bottom-[5%] flex flex-col justify-between z-20">
          {scallops.map((_, i) => (
            <span
              key={`r-${i}`}
              className="rounded-full"
              style={{
                width: compact ? '6px' : '11px',
                height: compact ? '6px' : '11px',
                backgroundColor: variant.bgColor,
              }}
            />
          ))}
        </div>

        {/* Corner concave ticket cutouts */}
        {[
          'top-[0.6%] left-[3.5%]',
          'top-[0.6%] right-[3.5%]',
          'bottom-[0.6%] left-[3.5%]',
          'bottom-[0.6%] right-[3.5%]',
        ].map((pos, idx) => (
          <span
            key={idx}
            className={`pointer-events-none absolute ${pos} rounded-full z-20`}
            style={{
              width: compact ? '14px' : '26px',
              height: compact ? '14px' : '26px',
              backgroundColor: variant.bgColor,
            }}
          />
        ))}

        {/* Top Theater Header */}
        <div
          className="pointer-events-none absolute top-[3.1%] left-[9.8%] right-[9.8%] z-20 flex flex-col items-center text-center select-none"
          style={{ color: accent }}
        >
          <div
            className="flex items-center gap-1 leading-none"
            style={{ fontSize: compact ? '5px' : '9px' }}
          >
            <span>★</span>
            <span style={{ fontSize: compact ? '7px' : '13px' }}>★</span>
            <span>★</span>
          </div>
          <div
            className={`font-display italic font-semibold tracking-tight leading-none ${
              compact ? 'text-[10px] mt-[1px]' : 'text-[22px] sm:text-[26px] mt-0.5'
            }`}
          >
            Theater Show
          </div>

          {/* Divided Ticket Metadata Box */}
          <div
            className={`w-full grid grid-cols-12 mt-1 border-y ${
              compact ? 'text-[4px] py-[1px]' : 'text-[7.5px] sm:text-[9px] py-0.5'
            }`}
            style={{ borderColor: accent }}
          >
            <div className="col-span-3 flex flex-col items-center justify-center border-r pr-0.5" style={{ borderColor: accent }}>
              <span className="opacity-85 leading-tight">Row</span>
              <span className={`font-display font-bold leading-none ${compact ? 'text-[7px]' : 'text-[13px] sm:text-[16px]'}`}>
                B2
              </span>
            </div>
            <div className="col-span-3 flex flex-col items-center justify-center border-r px-0.5" style={{ borderColor: accent }}>
              <span className="opacity-85 leading-tight">Show</span>
              <span className={`font-display font-bold leading-none ${compact ? 'text-[7px]' : 'text-[13px] sm:text-[16px]'}`}>
                02
              </span>
            </div>
            <div className="col-span-6 flex flex-col items-center justify-center pl-0.5">
              <span className="leading-tight truncate w-full text-center border-b pb-[1px]" style={{ borderColor: `${accent}88` }}>
                {dayStr}, {dateStr}
              </span>
              <span className={`font-display font-bold leading-tight tabular-nums ${compact ? 'text-[6px]' : 'text-[11px] sm:text-[13px]'}`}>
                {hh}.{mm}
              </span>
            </div>
          </div>
        </div>

        {/* Bottom Theater Footer */}
        <div
          className="pointer-events-none absolute bottom-[3%] left-[9.8%] right-[9.8%] z-20 flex flex-col items-center text-center select-none"
          style={{ color: accent }}
        >
          <div
            className={`w-full border-y tracking-[0.06em] font-medium whitespace-nowrap overflow-hidden text-ellipsis ${
              compact ? 'text-[3.5px] py-[1px]' : 'text-[6.5px] sm:text-[7.5px] py-0.5'
            }`}
            style={{ borderColor: accent }}
          >
            SAVE THE BEST MOMENT ★ SAVE THE BEST MOMENT
          </div>
        </div>
      </>
    );
  }

  // 2. Moment Ticket — warm cocoa outer card, white inner ticket, barcode, punch notches & typewriter info
  if (deco === 'moment-ticket') {
    const accent = variant.accentColor;
    return (
      <>
        {/* Vertical barcode */}
        <div className="pointer-events-none absolute top-[4.8%] left-[10.5%] right-[10.5%] h-[6.2%] z-20">
          <BarcodeSvg color="#181514" className="w-full h-full" />
        </div>

        {/* Upper semicircular punch notches + dashed tear line */}
        <span
          className="pointer-events-none absolute left-[2.2%] top-[12.6%] -translate-y-1/2 rounded-full z-20"
          style={{
            width: compact ? '10px' : '22px',
            height: compact ? '10px' : '22px',
            backgroundColor: variant.bgColor,
          }}
        />
        <span
          className="pointer-events-none absolute right-[2.2%] top-[12.6%] -translate-y-1/2 rounded-full z-20"
          style={{
            width: compact ? '10px' : '22px',
            height: compact ? '10px' : '22px',
            backgroundColor: variant.bgColor,
          }}
        />
        <div
          className="pointer-events-none absolute top-[12.6%] left-[10%] right-[10%] border-t-[1.5px] border-dashed z-20"
          style={{ borderColor: accent }}
        />

        {/* Lower semicircular punch notches + dashed tear line */}
        <span
          className="pointer-events-none absolute left-[2.2%] bottom-[15.2%] translate-y-1/2 rounded-full z-20"
          style={{
            width: compact ? '10px' : '22px',
            height: compact ? '10px' : '22px',
            backgroundColor: variant.bgColor,
          }}
        />
        <span
          className="pointer-events-none absolute right-[2.2%] bottom-[15.2%] translate-y-1/2 rounded-full z-20"
          style={{
            width: compact ? '10px' : '22px',
            height: compact ? '10px' : '22px',
            backgroundColor: variant.bgColor,
          }}
        />
        <div
          className="pointer-events-none absolute bottom-[15.2%] left-[10%] right-[10%] border-t-[1.5px] border-dashed z-20"
          style={{ borderColor: accent }}
        />

        {/* Typewriter ticket info footer */}
        <div
          className={`pointer-events-none absolute bottom-[5.8%] left-[10%] right-[10%] z-20 font-mono leading-[1.45] select-none ${
            compact ? 'text-[4px]' : 'text-[8.5px] sm:text-[10.5px]'
          }`}
          style={{ color: accent }}
        >
          <div>Valid: For Every Moment</div>
          <div>Time : Happiness</div>
        </div>

        {/* Sparkling stars cluster on bottom-right */}
        <SparkleClusterSvg
          color={accent}
          className={`pointer-events-none absolute bottom-[4.6%] right-[9.5%] z-20 ${
            compact ? 'w-4 h-4' : 'w-9 h-9 sm:w-11 sm:h-11'
          }`}
        />

        {/* Bottom center semicircular punch notch */}
        <span
          className="pointer-events-none absolute bottom-[1.4%] left-1/2 -translate-x-1/2 rounded-full z-20"
          style={{
            width: compact ? '11px' : '24px',
            height: compact ? '11px' : '24px',
            backgroundColor: variant.bgColor,
          }}
        />
      </>
    );
  }

  // 3. Timecode Film — repeating vertical 14 02 00 film timestamps + senéa studio mark
  if (deco === 'timecode-film') {
    const stamps = ['14 02 00', '14 02 00', '14 02 00', '14 02 00', '14 02 00'];
    return (
      <>
        <div className="pointer-events-none absolute left-[1.6%] top-[6%] bottom-[12%] z-20 flex flex-col justify-between items-center select-none">
          {stamps.map((ts, i) => (
            <span
              key={`tl-${i}`}
              className={`font-mono tracking-[0.14em] tabular-nums [writing-mode:vertical-rl] opacity-90 ${
                compact ? 'text-[4px]' : 'text-[8px] sm:text-[10px]'
              }`}
              style={{ color: variant.textColor }}
            >
              {ts}
            </span>
          ))}
        </div>
        <div className="pointer-events-none absolute right-[1.6%] top-[6%] bottom-[12%] z-20 flex flex-col justify-between items-center select-none">
          {stamps.map((ts, i) => (
            <span
              key={`tr-${i}`}
              className={`font-mono tracking-[0.14em] tabular-nums [writing-mode:vertical-rl] opacity-90 ${
                compact ? 'text-[4px]' : 'text-[8px] sm:text-[10px]'
              }`}
              style={{ color: variant.textColor }}
            >
              {ts}
            </span>
          ))}
        </div>
      </>
    );
  }

  // 4. Super React DM — top reaction emoji pill + bottom camera icon & Reply/Save/Forward/Unsend menu
  if (deco === 'super-react') {
    const accent = variant.accentColor;
    return (
      <>
        {/* Top "Tap and hold to super react" pill */}
        <div
          className={`pointer-events-none absolute top-[1.8%] left-[5.5%] right-[5.5%] z-20 bg-white rounded-full shadow-[0_2px_10px_rgba(0,0,0,0.06)] flex flex-col items-center justify-center border border-[#ECECEC] select-none ${
            compact ? 'py-1 px-1.5' : 'py-2 px-3'
          }`}
        >
          <span
            className={`font-medium text-[#555555] leading-tight ${
              compact ? 'text-[4px]' : 'text-[8.5px] sm:text-[10px]'
            }`}
          >
            Tap and hold to super react
          </span>
          <div
            className={`flex items-center justify-between w-full mt-0.5 px-1 ${
              compact ? 'text-[6px]' : 'text-[14px] sm:text-[16px]'
            }`}
          >
            <span className="text-[#DCDCDC]">♥</span>
            <span>🫧</span>
            <span>🎀</span>
            <span>🍥</span>
            <span>💿</span>
            <span>🍡</span>
            <span className="text-[#555555] font-light leading-none">+</span>
          </div>
        </div>

        {/* Bottom Left minimal line camera icon (no watermark) */}
        <div
          className="pointer-events-none absolute bottom-[5.8%] left-[8%] w-[32%] z-20 flex items-center justify-center select-none"
          style={{ color: accent }}
        >
          <svg
            viewBox="0 0 36 26"
            fill="none"
            className={compact ? 'w-6 h-4' : 'w-14 h-10'}
            aria-hidden="true"
          >
            <rect x="2" y="6" width="32" height="18" rx="4" stroke={accent} strokeWidth="1.5" />
            <path d="M11 6 L14 2 H22 L25 6" stroke={accent} strokeWidth="1.5" strokeLinejoin="round" />
            <circle cx="18" cy="15" r="5.5" stroke={accent} strokeWidth="1.5" />
            <circle cx="18" cy="15" r="2.8" stroke={accent} strokeWidth="1" opacity="0.55" />
          </svg>
        </div>

        {/* Bottom Right DM Menu Card */}
        <div
          className={`pointer-events-none absolute bottom-[2%] right-[5.5%] w-[44%] z-20 bg-white rounded-xl shadow-[0_4px_18px_rgba(0,0,0,0.08)] border border-[#EAEAEA] overflow-hidden select-none text-[#222222] ${
            compact ? 'text-[4px]' : 'text-[9px] sm:text-[10.5px]'
          }`}
        >
          <div className={`border-b border-[#F1F1F1] text-[#8E8E8E] ${compact ? 'px-1 py-0.5' : 'px-2.5 py-1'}`}>
            1:22 AM
          </div>
          {[
            { label: 'Reply', icon: '↩', red: false },
            { label: 'Save', icon: '↓', red: false },
            { label: 'Forward', icon: '➤', red: false },
            { label: 'Unsend', icon: '⊘', red: true },
          ].map((item) => (
            <div
              key={item.label}
              className={`flex items-center justify-between border-b last:border-b-0 border-[#F1F1F1] font-medium ${
                compact ? 'px-1 py-[1.5px]' : 'px-2.5 py-1.5'
              } ${item.red ? 'text-[#C61D3B]' : 'text-[#222222]'}`}
            >
              <span>{item.label}</span>
              <span className="opacity-85">{item.icon}</span>
            </div>
          ))}
        </div>
      </>
    );
  }

  // 5. Strawberry Milk — double rounded border, mini strawberries & tiny hearts
  if (deco === 'strawberry-milk') {
    const accent = variant.accentColor;
    const border = variant.borderColor;
    const BerrySvg: React.FC<{ className?: string }> = ({ className = '' }) => (
      <svg viewBox="0 0 36 40" className={className} aria-hidden="true">
        <path d="M18 11 C9 11 5 18 7 26 C9 33 15 37 18 37 C21 37 27 33 29 26 C31 18 27 11 18 11 Z" fill={accent} />
        <path d="M18 11 C15 6 10 5 8 7 C11 9 13 11 15 12 Z" fill="#6D9B63" />
        <path d="M18 11 C21 6 26 5 28 7 C25 9 23 11 21 12 Z" fill="#6D9B63" />
        <path d="M18 12 L18 5" stroke="#5A8552" strokeWidth="2" strokeLinecap="round" />
        <circle cx="13" cy="20" r="1.2" fill="#FFF3E0" />
        <circle cx="21" cy="19" r="1.2" fill="#FFF3E0" />
        <circle cx="17" cy="25" r="1.2" fill="#FFF3E0" />
        <circle cx="12" cy="28" r="1.1" fill="#FFF3E0" />
        <circle cx="23" cy="27" r="1.1" fill="#FFF3E0" />
        <circle cx="18" cy="31" r="1.1" fill="#FFF3E0" />
      </svg>
    );
    return (
      <>
        <div
          className="pointer-events-none absolute inset-[2%] z-20 rounded-[10px]"
          style={{ border: `${compact ? '1px' : '1.8px'} solid ${border}` }}
        />
        <div
          className="pointer-events-none absolute inset-[3.4%] z-20 rounded-[8px]"
          style={{ border: `1px dashed ${border}`, opacity: 0.7 }}
        />
        <BerrySvg className={`pointer-events-none absolute top-[1.2%] left-[2.2%] z-20 -rotate-12 drop-shadow-xs ${compact ? 'w-3 h-3.5' : 'w-7 h-8 sm:w-8 sm:h-9'}`} />
        <BerrySvg className={`pointer-events-none absolute bottom-[2%] right-[2.5%] z-20 rotate-12 drop-shadow-xs ${compact ? 'w-3 h-3.5' : 'w-7 h-8 sm:w-8 sm:h-9'}`} />
        <span className={`pointer-events-none absolute top-[2%] right-[4%] z-20 leading-none select-none ${compact ? 'text-[5px]' : 'text-xs'}`} style={{ color: accent }}>♥</span>
        <span className={`pointer-events-none absolute bottom-[3.2%] left-[4%] z-20 leading-none select-none ${compact ? 'text-[5px]' : 'text-xs'}`} style={{ color: accent }}>♥</span>
      </>
    );
  }

  // 6. Coquette Ribbon — draped satin bow at top center, thin border & tiny sparkles
  if (deco === 'coquette-ribbon') {
    const accent = variant.accentColor;
    const border = variant.borderColor;
    return (
      <>
        <div
          className="pointer-events-none absolute inset-[2.6%] z-20 rounded-[6px]"
          style={{ border: `${compact ? '1px' : '1.5px'} solid ${border}`, opacity: 0.85 }}
        />
        <svg
          viewBox="0 0 140 72"
          className={`pointer-events-none absolute top-[0.5%] left-1/2 -translate-x-1/2 z-20 drop-shadow-xs ${compact ? 'w-9' : 'w-24 sm:w-28'}`}
          aria-hidden="true"
        >
          <path d="M68 24 C42 -2 10 4 14 26 C18 44 48 36 68 26 Z" fill={accent} stroke="#FFFFFF" strokeWidth="1.2" opacity="0.95" />
          <path d="M72 24 C98 -2 130 4 126 26 C122 44 92 36 72 26 Z" fill={accent} stroke="#FFFFFF" strokeWidth="1.2" opacity="0.95" />
          <path d="M66 28 C54 44 44 56 34 68 L45 64 L68 33 Z" fill={accent} opacity="0.92" />
          <path d="M74 28 C86 44 96 56 106 68 L95 64 L72 33 Z" fill={accent} opacity="0.92" />
          <ellipse cx="70" cy="25" rx="9" ry="7" fill={accent} stroke="#FFFFFF" strokeWidth="1.5" />
        </svg>
        <span className={`pointer-events-none absolute top-[3.5%] left-[5%] z-20 leading-none select-none ${compact ? 'text-[5px]' : 'text-xs'}`} style={{ color: accent }}>✦</span>
        <span className={`pointer-events-none absolute top-[3.5%] right-[5%] z-20 leading-none select-none ${compact ? 'text-[5px]' : 'text-xs'}`} style={{ color: accent }}>✦</span>
        <span className={`pointer-events-none absolute bottom-[3%] left-[5%] z-20 leading-none select-none ${compact ? 'text-[5px]' : 'text-xs'}`} style={{ color: accent }}>♥</span>
        <span className={`pointer-events-none absolute bottom-[3%] right-[5%] z-20 leading-none select-none ${compact ? 'text-[5px]' : 'text-xs'}`} style={{ color: accent }}>♥</span>
      </>
    );
  }

  // 7. Lavender Cloud — fluffy pastel white clouds, crescent moon & twinkle sparkles
  if (deco === 'lavender-cloud') {
    const accent = variant.accentColor;
    const CloudSvg: React.FC<{ className?: string }> = ({ className = '' }) => (
      <svg viewBox="0 0 80 44" className={className} aria-hidden="true">
        <path
          d="M18 36 H62 C70 36 75 31 75 24 C75 18 70 13 64 13 C62 7 56 3 49 3 C41 3 34 8 32 15 C29 14 26 14 23 15 C14 16 8 22 8 29 C8 33 12 36 18 36 Z"
          fill="#FFFFFF"
          opacity="0.94"
        />
      </svg>
    );
    return (
      <>
        <CloudSvg className={`pointer-events-none absolute top-[1.2%] left-[-2%] z-20 drop-shadow-xs ${compact ? 'w-7' : 'w-16 sm:w-20'}`} />
        <CloudSvg className={`pointer-events-none absolute bottom-[2%] right-[-2%] z-20 drop-shadow-xs ${compact ? 'w-8' : 'w-20 sm:w-24'}`} />
        <CloudSvg className={`pointer-events-none absolute top-[46%] right-[-3%] z-20 opacity-85 ${compact ? 'w-5' : 'w-12'}`} />
        <span className={`pointer-events-none absolute top-[2%] right-[5%] z-20 leading-none select-none ${compact ? 'text-[6px]' : 'text-base'}`} style={{ color: accent }}>☾</span>
        <span className={`pointer-events-none absolute top-[24%] left-[3%] z-20 leading-none select-none ${compact ? 'text-[5px]' : 'text-xs'}`} style={{ color: '#FFFFFF' }}>✦</span>
        <span className={`pointer-events-none absolute bottom-[5%] left-[5%] z-20 leading-none select-none ${compact ? 'text-[5px]' : 'text-sm'}`} style={{ color: accent }}>✦</span>
      </>
    );
  }

  // 8. Butter Daisy — cheerful chamomile daisies on corners & warm dotted border
  if (deco === 'butter-daisy') {
    const accent = variant.accentColor;
    const border = variant.borderColor;
    const DaisySvg: React.FC<{ className?: string }> = ({ className = '' }) => (
      <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
        {[0, 60, 120, 180, 240, 300].map((deg) => (
          <ellipse
            key={deg}
            cx="20"
            cy="10"
            rx="5.2"
            ry="8.5"
            fill="#FFFFFF"
            stroke="#EFE4C4"
            strokeWidth="0.6"
            transform={`rotate(${deg} 20 20)`}
          />
        ))}
        <circle cx="20" cy="20" r="5.6" fill={accent} />
      </svg>
    );
    return (
      <>
        <div
          className="pointer-events-none absolute inset-[2.4%] z-20 rounded-[10px]"
          style={{ border: `${compact ? '1px' : '1.6px'} dotted ${border}` }}
        />
        <DaisySvg className={`pointer-events-none absolute top-[1.2%] left-[2%] z-20 drop-shadow-xs ${compact ? 'w-3.5 h-3.5' : 'w-8 h-8 sm:w-9 sm:h-9'}`} />
        <DaisySvg className={`pointer-events-none absolute top-[2%] right-[2.5%] z-20 drop-shadow-xs ${compact ? 'w-3 h-3' : 'w-6 h-6 sm:w-7 sm:h-7'}`} />
        <DaisySvg className={`pointer-events-none absolute bottom-[2%] left-[2.5%] z-20 drop-shadow-xs ${compact ? 'w-3 h-3' : 'w-6 h-6 sm:w-7 sm:h-7'}`} />
        <DaisySvg className={`pointer-events-none absolute bottom-[1.4%] right-[2%] z-20 drop-shadow-xs ${compact ? 'w-3.5 h-3.5' : 'w-8 h-8 sm:w-9 sm:h-9'}`} />
      </>
    );
  }

  // 9. Matcha Teddy — cream "Good Vibes ♡" label sticker + minimalist cute teddy bear
  if (deco === 'matcha-teddy') {
    const accent = variant.accentColor;
    const border = variant.borderColor;
    return (
      <>
        <div
          className="pointer-events-none absolute inset-[2.2%] z-20 rounded-[8px]"
          style={{ border: `${compact ? '1px' : '1.4px'} solid ${border}`, opacity: 0.75 }}
        />
        <div
          className={`pointer-events-none absolute top-[1.6%] right-[4%] z-20 bg-[#FFFDF8] border rounded-[4px] shadow-xs font-hand font-bold leading-none select-none -rotate-2 ${
            compact ? 'text-[4px] px-1 py-[1.5px]' : 'text-[10px] sm:text-xs px-2 py-1'
          }`}
          style={{ borderColor: border, color: variant.textColor }}
        >
          Good Vibes ♡
        </div>
        <svg
          viewBox="0 0 48 44"
          className={`pointer-events-none absolute bottom-[1.8%] right-[3.2%] z-20 drop-shadow-xs ${compact ? 'w-4 h-4' : 'w-10 h-9 sm:w-11 sm:h-10'}`}
          aria-hidden="true"
        >
          <circle cx="13" cy="11" r="6" fill="#C9A27E" stroke="#7A5A42" strokeWidth="1.4" />
          <circle cx="35" cy="11" r="6" fill="#C9A27E" stroke="#7A5A42" strokeWidth="1.4" />
          <circle cx="13" cy="11" r="3" fill="#EBD3BC" />
          <circle cx="35" cy="11" r="3" fill="#EBD3BC" />
          <ellipse cx="24" cy="24" rx="16" ry="14" fill="#C9A27E" stroke="#7A5A42" strokeWidth="1.4" />
          <ellipse cx="24" cy="28" rx="6.5" ry="5" fill="#F2E2D0" />
          <circle cx="18" cy="22" r="1.9" fill="#43322E" />
          <circle cx="30" cy="22" r="1.9" fill="#43322E" />
          <ellipse cx="24" cy="26.2" rx="2.2" ry="1.6" fill="#43322E" />
          <path d="M21 29.5 Q24 31.8 27 29.5" stroke="#43322E" strokeWidth="1.2" fill="none" strokeLinecap="round" />
        </svg>
        <span className={`pointer-events-none absolute bottom-[3.2%] left-[4%] z-20 leading-none select-none ${compact ? 'text-[5px]' : 'text-xs'}`} style={{ color: accent }}>♥</span>
      </>
    );
  }

  // 10. Sky Blue Check — crisp white satin bow at top center & twinkling sparkles
  if (deco === 'sky-check') {
    const border = variant.borderColor;
    return (
      <>
        <svg
          viewBox="0 0 140 72"
          className={`pointer-events-none absolute top-[0.5%] left-1/2 -translate-x-1/2 z-20 drop-shadow-sm ${compact ? 'w-9' : 'w-24 sm:w-28'}`}
          aria-hidden="true"
        >
          <path d="M68 24 C42 -2 10 4 14 26 C18 44 48 36 68 26 Z" fill="#FFFFFF" stroke={border} strokeWidth="1.8" />
          <path d="M72 24 C98 -2 130 4 126 26 C122 44 92 36 72 26 Z" fill="#FFFFFF" stroke={border} strokeWidth="1.8" />
          <path d="M66 28 C54 44 44 56 34 68 L45 64 L68 33 Z" fill="#FFFFFF" stroke={border} strokeWidth="1.4" />
          <path d="M74 28 C86 44 96 56 106 68 L95 64 L72 33 Z" fill="#FFFFFF" stroke={border} strokeWidth="1.4" />
          <ellipse cx="70" cy="25" rx="9" ry="7" fill="#FFFFFF" stroke={border} strokeWidth="1.8" />
        </svg>
        <span className={`pointer-events-none absolute top-[3%] left-[5%] z-20 leading-none select-none drop-shadow-xs ${compact ? 'text-[5px]' : 'text-xs'}`} style={{ color: '#FFFFFF' }}>✦</span>
        <span className={`pointer-events-none absolute top-[3%] right-[5%] z-20 leading-none select-none drop-shadow-xs ${compact ? 'text-[5px]' : 'text-xs'}`} style={{ color: '#FFFFFF' }}>✦</span>
        <span className={`pointer-events-none absolute bottom-[2.6%] left-[5%] z-20 leading-none select-none ${compact ? 'text-[5px]' : 'text-xs'}`} style={{ color: variant.textColor }}>♥</span>
        <span className={`pointer-events-none absolute bottom-[2.6%] right-[5%] z-20 leading-none select-none ${compact ? 'text-[5px]' : 'text-xs'}`} style={{ color: variant.textColor }}>♥</span>
      </>
    );
  }

  return null;
};
