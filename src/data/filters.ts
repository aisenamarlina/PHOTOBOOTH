import { PhotoAdjustment } from '../types/photobooth';

export interface StudioFilterPreset {
  id: string;
  label: string;
  swatch: string;
  adj: Partial<PhotoAdjustment>;
}

export const STUDIO_FILTERS: StudioFilterPreset[] = [
  {
    id: 'original',
    label: 'Original',
    swatch: '#D8C7C4',
    adj: { brightness: 100, contrast: 100, saturation: 100, grayscale: 0, sepia: 0, smooth: 0 },
  },
  {
    id: 'soft-film',
    label: 'Soft Film',
    swatch: '#DECBC0',
    adj: { brightness: 106, contrast: 93, saturation: 92, grayscale: 0, sepia: 14, smooth: 12 },
  },
  {
    id: 'warm-cream',
    label: 'Warm Cream',
    swatch: '#F0DFC2',
    adj: { brightness: 107, contrast: 96, saturation: 108, grayscale: 0, sepia: 18, smooth: 15 },
  },
  {
    id: 'blush-rose',
    label: 'Blush Rose',
    swatch: '#EAC7CB',
    adj: { brightness: 105, contrast: 96, saturation: 112, grayscale: 0, sepia: 8, smooth: 20 },
  },
  {
    id: 'cinematic-film',
    label: 'Cinematic Film',
    swatch: '#4A5568',
    adj: { brightness: 102, contrast: 112, saturation: 95, grayscale: 0, sepia: 10, smooth: 10 },
  },
  {
    id: 'bw-classic',
    label: 'B&W Film',
    swatch: '#8E8384',
    adj: { brightness: 104, contrast: 114, saturation: 0, grayscale: 100, sepia: 0, smooth: 15 },
  },
];

export function buildCssFilter(adj?: Partial<PhotoAdjustment>, forceGrayscale = false): string | undefined {
  if (!adj && !forceGrayscale) return undefined;
  const b = adj?.brightness ?? 100;
  const c = forceGrayscale ? Math.max(108, adj?.contrast ?? 100) : adj?.contrast ?? 100;
  const s = adj?.saturation ?? 100;
  const g = forceGrayscale ? 100 : adj?.grayscale ?? 0;
  const sep = adj?.sepia ?? 0;
  const smooth = adj?.smooth ?? 0;
  // Use blur / contrast / brightness combination for skin smoothing effect
  const blurVal = smooth > 0 ? (smooth / 100) * 1.8 : 0;
  const brightnessBoost = smooth > 0 ? 1 + (smooth / 100) * 0.04 : 1;
  const contrastAdj = smooth > 0 ? 1 - (smooth / 100) * 0.06 : 1;

  let filters = `brightness(${b * brightnessBoost}%) contrast(${c * contrastAdj}%) saturate(${s}%) grayscale(${g}%) sepia(${sep}%)`;
  if (blurVal > 0.1) {
    filters += ` blur(${blurVal.toFixed(2)}px)`;
  }
  return filters;
}
