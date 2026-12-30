import { CollageLayoutPreset, SlotRect } from '../types/photobooth';

function buildGridSlots(cols: number, rows: number, count: number, gapRatio = 0.03): SlotRect[] {
  const slots: SlotRect[] = [];
  const totalGapX = gapRatio * (cols - 1);
  const totalGapY = gapRatio * (rows - 1);
  const cellW = (1 - totalGapX) / cols;
  const cellH = (1 - totalGapY) / rows;

  for (let i = 0; i < count; i++) {
    const r = Math.floor(i / cols);
    const c = i % cols;
    slots.push({
      x: c * (cellW + gapRatio),
      y: r * (cellH + gapRatio),
      w: cellW,
      h: cellH,
    });
  }
  return slots;
}

export function generateDynamicGridSlots(count: number, orientation: 'portrait' | 'landscape' | 'square'): SlotRect[] {
  const clamped = Math.max(1, Math.min(16, Math.round(count)));
  if (clamped === 1) return [{ x: 0, y: 0, w: 1, h: 1 }];
  if (clamped === 2) {
    return orientation === 'landscape'
      ? buildGridSlots(2, 1, 2, 0.03)
      : buildGridSlots(1, 2, 2, 0.03);
  }
  if (clamped === 3) {
    return orientation === 'landscape'
      ? buildGridSlots(3, 1, 3, 0.03)
      : buildGridSlots(1, 3, 3, 0.025);
  }
  if (clamped === 4) {
    return orientation === 'portrait'
      ? buildGridSlots(1, 4, 4, 0.02)
      : buildGridSlots(2, 2, 4, 0.03);
  }
  if (clamped === 5) {
    return [
      { x: 0, y: 0, w: 0.485, h: 0.485 },
      { x: 0.515, y: 0, w: 0.485, h: 0.485 },
      { x: 0, y: 0.515, w: 0.313, h: 0.485 },
      { x: 0.343, y: 0.515, w: 0.313, h: 0.485 },
      { x: 0.687, y: 0.515, w: 0.313, h: 0.485 },
    ];
  }
  if (clamped === 6) {
    return orientation === 'landscape'
      ? buildGridSlots(3, 2, 6, 0.03)
      : buildGridSlots(2, 3, 6, 0.025);
  }
  if (clamped === 7) {
    return [
      { x: 0, y: 0, w: 0.64, h: 0.485 },
      { x: 0.67, y: 0, w: 0.33, h: 0.23 },
      { x: 0.67, y: 0.255, w: 0.33, h: 0.23 },
      { x: 0, y: 0.515, w: 0.2275, h: 0.485 },
      { x: 0.2575, y: 0.515, w: 0.2275, h: 0.485 },
      { x: 0.515, y: 0.515, w: 0.2275, h: 0.485 },
      { x: 0.7725, y: 0.515, w: 0.2275, h: 0.485 },
    ];
  }
  if (clamped === 8) {
    return orientation === 'landscape'
      ? buildGridSlots(4, 2, 8, 0.025)
      : buildGridSlots(2, 4, 8, 0.022);
  }
  if (clamped === 9) return buildGridSlots(3, 3, 9, 0.025);
  if (clamped === 10) {
    return orientation === 'landscape'
      ? buildGridSlots(5, 2, 10, 0.022)
      : buildGridSlots(2, 5, 10, 0.018);
  }
  const cols = orientation === 'landscape' ? Math.ceil(Math.sqrt(clamped * 1.3)) : Math.max(2, Math.floor(Math.sqrt(clamped)));
  const rows = Math.ceil(clamped / cols);
  return buildGridSlots(cols, rows, clamped, 0.022);
}

/**
 * Exact Layout A – Layout L matching the 6x2 (Strip) and 6x4 (4R) reference sheet.
 * Every layout uses normalized photo coordinates inside its inner padded box
 * plus an exact `textZone` on the full canvas for the brand/date/caption block.
 */
export const LAYOUT_PRESETS: CollageLayoutPreset[] = [
  {
    id: 'layout-a',
    name: 'Layout A',
    sizeLabel: 'Size: 6x2 (Strip) 3 Pose',
    kind: 'strip-vertical',
    slotCount: 3,
    orientation: 'portrait',
    canvasWidth: 600,
    canvasHeight: 1800,
    padding: { top: 44, right: 36, bottom: 320, left: 36 },
    gap: 14,
    defaultSlots: buildGridSlots(1, 3, 3, 0.016),
    textZone: { x: 0.06, y: 0.835, w: 0.88, h: 0.145, align: 'center' },
  },
  {
    id: 'layout-b',
    name: 'Layout B',
    sizeLabel: 'Size: 6x2 (Strip) 3 Pose',
    kind: 'strip-vertical',
    slotCount: 3,
    orientation: 'portrait',
    canvasWidth: 600,
    canvasHeight: 1800,
    padding: { top: 290, right: 36, bottom: 96, left: 36 },
    gap: 14,
    defaultSlots: buildGridSlots(1, 3, 3, 0.016),
    textZone: { x: 0.06, y: 0.02, w: 0.88, h: 0.13, align: 'center' },
  },
  {
    id: 'layout-c',
    name: 'Layout C',
    sizeLabel: 'Size: 6x2 (Strip) 4 Pose',
    kind: 'strip-vertical',
    slotCount: 4,
    orientation: 'portrait',
    canvasWidth: 600,
    canvasHeight: 1800,
    padding: { top: 42, right: 36, bottom: 260, left: 36 },
    gap: 12,
    defaultSlots: buildGridSlots(1, 4, 4, 0.014),
    textZone: { x: 0.06, y: 0.865, w: 0.88, h: 0.12, align: 'center' },
  },
  {
    id: 'layout-d',
    name: 'Layout D',
    sizeLabel: 'Size: 6x2 (Strip) 4 Pose',
    kind: 'strip-vertical',
    slotCount: 4,
    orientation: 'portrait',
    canvasWidth: 600,
    canvasHeight: 1800,
    padding: { top: 245, right: 36, bottom: 52, left: 36 },
    gap: 12,
    defaultSlots: buildGridSlots(1, 4, 4, 0.014),
    textZone: { x: 0.06, y: 0.018, w: 0.88, h: 0.11, align: 'center' },
  },
  {
    id: 'layout-e',
    name: 'Layout E',
    sizeLabel: 'Size: 6x4 (4R) 4 Pose',
    kind: 'asymmetric',
    slotCount: 4,
    orientation: 'landscape',
    canvasWidth: 1800,
    canvasHeight: 1200,
    padding: { top: 48, right: 48, bottom: 48, left: 48 },
    gap: 18,
    defaultSlots: [
      { x: 0, y: 0, w: 0.565, h: 0.615 },
      { x: 0, y: 0.648, w: 0.318, h: 0.352 },
      { x: 0.341, y: 0.648, w: 0.318, h: 0.352 },
      { x: 0.682, y: 0.648, w: 0.318, h: 0.352 },
    ],
    textZone: { x: 0.59, y: 0.04, w: 0.38, h: 0.565, align: 'center' },
  },
  {
    id: 'layout-f',
    name: 'Layout F',
    sizeLabel: 'Size: 6x4 (4R) 4 Pose',
    kind: 'grid-2x2',
    slotCount: 4,
    orientation: 'landscape',
    canvasWidth: 1800,
    canvasHeight: 1200,
    padding: { top: 48, right: 52, bottom: 188, left: 52 },
    gap: 18,
    defaultSlots: buildGridSlots(2, 2, 4, 0.02),
    textZone: { x: 0.03, y: 0.855, w: 0.94, h: 0.125, align: 'center', compact: true },
  },
  {
    id: 'layout-g',
    name: 'Layout G',
    sizeLabel: 'Size: 6x4 (4R) 3 Pose',
    kind: 'asymmetric',
    slotCount: 3,
    orientation: 'landscape',
    canvasWidth: 1800,
    canvasHeight: 1200,
    padding: { top: 48, right: 48, bottom: 48, left: 48 },
    gap: 18,
    defaultSlots: [
      { x: 0, y: 0, w: 0.488, h: 0.482 },
      { x: 0.512, y: 0, w: 0.488, h: 0.482 },
      { x: 0, y: 0.518, w: 0.488, h: 0.482 },
    ],
    textZone: { x: 0.512, y: 0.518, w: 0.46, h: 0.44, align: 'center' },
  },
  {
    id: 'layout-h',
    name: 'Layout H',
    sizeLabel: 'Size: 6x4 (4R) 3 Pose',
    kind: 'asymmetric',
    slotCount: 3,
    orientation: 'landscape',
    canvasWidth: 1800,
    canvasHeight: 1200,
    padding: { top: 48, right: 48, bottom: 48, left: 48 },
    gap: 18,
    defaultSlots: [
      { x: 0, y: 0, w: 0.488, h: 0.482 },
      { x: 0, y: 0.518, w: 0.488, h: 0.482 },
      { x: 0.512, y: 0.518, w: 0.488, h: 0.482 },
    ],
    textZone: { x: 0.512, y: 0.04, w: 0.46, h: 0.44, align: 'center' },
  },
  {
    id: 'layout-i',
    name: 'Layout I',
    sizeLabel: 'Size: 6x4 (4R) 2 Pose',
    kind: 'asymmetric',
    slotCount: 2,
    orientation: 'landscape',
    canvasWidth: 1800,
    canvasHeight: 1200,
    padding: { top: 48, right: 48, bottom: 48, left: 48 },
    gap: 18,
    defaultSlots: [
      { x: 0, y: 0, w: 0.488, h: 0.482 },
      { x: 0, y: 0.518, w: 0.488, h: 0.482 },
    ],
    textZone: { x: 0.515, y: 0.06, w: 0.455, h: 0.88, align: 'center' },
  },
  {
    id: 'layout-j',
    name: 'Layout J',
    sizeLabel: 'Size: 6x4 (4R) 2 Pose',
    kind: 'strip-horizontal',
    slotCount: 2,
    orientation: 'landscape',
    canvasWidth: 1800,
    canvasHeight: 1200,
    padding: { top: 248, right: 52, bottom: 210, left: 52 },
    gap: 20,
    defaultSlots: buildGridSlots(2, 1, 2, 0.022),
    textZone: { x: 0.04, y: 0.035, w: 0.92, h: 0.16, align: 'center', compact: true },
  },
  {
    id: 'layout-k',
    name: 'Layout K',
    sizeLabel: 'Size: 6x4 (4R) 2 Pose',
    kind: 'strip-vertical',
    slotCount: 2,
    orientation: 'portrait',
    canvasWidth: 1200,
    canvasHeight: 1800,
    padding: { top: 56, right: 56, bottom: 268, left: 56 },
    gap: 20,
    defaultSlots: buildGridSlots(1, 2, 2, 0.02),
    textZone: { x: 0.05, y: 0.86, w: 0.9, h: 0.125, align: 'center' },
  },
  {
    id: 'layout-l',
    name: 'Layout L',
    sizeLabel: 'Size: 6x4 (4R) 1 Pose',
    kind: 'grid-2x2',
    slotCount: 1,
    orientation: 'landscape',
    canvasWidth: 1800,
    canvasHeight: 1200,
    padding: { top: 52, right: 56, bottom: 196, left: 56 },
    gap: 12,
    defaultSlots: [{ x: 0, y: 0, w: 1, h: 1 }],
    textZone: { x: 0.04, y: 0.848, w: 0.92, h: 0.135, align: 'left', compact: true },
  },
];

export function getLayoutById(id: string): CollageLayoutPreset {
  const exact = LAYOUT_PRESETS.find((l) => l.id === id);
  if (exact) return exact;
  const customMatch = /^custom-(\d+)(?:-(p|l))?$/.exec(id);
  if (customMatch) {
    const count = Number(customMatch[1]);
    const preferPortrait = customMatch[2] === 'p';
    return getBestLayoutForCount(count, preferPortrait);
  }
  return LAYOUT_PRESETS.find((l) => l.id === 'layout-c')!;
}

/**
 * Picks a well-proportioned preset layout matching the requested photo count.
 */
export function getBestLayoutForCount(count: number, preferPortrait = false): CollageLayoutPreset {
  const clamped = Math.max(1, Math.min(12, Math.round(count)));
  if (clamped === 1) return getLayoutById('layout-l');
  if (clamped === 2) return getLayoutById(preferPortrait ? 'layout-k' : 'layout-j');
  if (clamped === 3) return getLayoutById(preferPortrait ? 'layout-a' : 'layout-g');
  if (clamped === 4) return getLayoutById(preferPortrait ? 'layout-c' : 'layout-f');

  const cols = preferPortrait ? 2 : 3;
  const rows = Math.ceil(clamped / cols);
  const cellW = preferPortrait ? 440 : 480;
  const cellH = preferPortrait ? 520 : 380;
  const padX = 48;
  const padTop = 48;
  const padBottom = 128;
  const gap = 18;
  return {
    id: `custom-${clamped}-${preferPortrait ? 'p' : 'l'}`,
    name: `${clamped} Pose`,
    sizeLabel: `${clamped} Pose ${preferPortrait ? 'Portrait' : 'Landscape'}`,
    kind: 'custom',
    slotCount: clamped,
    orientation: preferPortrait ? 'portrait' : 'landscape',
    canvasWidth: padX * 2 + cols * cellW + (cols - 1) * gap,
    canvasHeight: padTop + padBottom + rows * cellH + (rows - 1) * gap,
    padding: { top: padTop, right: padX, bottom: padBottom, left: padX },
    gap,
    defaultSlots: generateDynamicGridSlots(clamped, preferPortrait ? 'portrait' : 'landscape'),
    textZone: { x: 0.05, y: 0.905, w: 0.9, h: 0.08, align: 'center', compact: true },
  };
}

export const STUDIO_BG_COLORS = [
  { label: 'Classic Black', hex: '#0D0D0D' },
  { label: 'Film Black', hex: '#141414' },
  { label: 'Burgundy', hex: '#5A0F14' },
  { label: 'Cocoa Brown', hex: '#6E3828' },
  { label: 'Pure White', hex: '#FFFFFF' },
  { label: 'Warm Cream', hex: '#FFF9F2' },
  { label: 'Soft Pink', hex: '#F6DCE7' },
  { label: 'Baby Pink', hex: '#F9EAF0' },
  { label: 'Lavender', hex: '#EAE3F5' },
  { label: 'Soft Brown', hex: '#8D716B' },
];
