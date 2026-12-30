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
    adj: {
      brightness: 100,
      contrast: 100,
      saturation: 100,
      grayscale: 0,
      sepia: 0,
      smooth: 0,
      vignette: 0,
      grain: 0,
      tintColor: undefined,
    },
  },
  {
    id: 'soft-film',
    label: 'Soft Film',
    swatch: '#DECBC0',
    adj: {
      brightness: 106,
      contrast: 93,
      saturation: 92,
      grayscale: 0,
      sepia: 14,
      smooth: 14,
      vignette: 12,
      grain: 10,
      tintColor: 'rgba(255, 240, 224, 0.08)',
    },
  },
  {
    id: 'warm-cream',
    label: 'Warm Cream',
    swatch: '#F0DFC2',
    adj: {
      brightness: 107,
      contrast: 97,
      saturation: 110,
      grayscale: 0,
      sepia: 20,
      smooth: 16,
      vignette: 10,
      grain: 0,
      tintColor: 'rgba(255, 218, 168, 0.1)',
    },
  },
  {
    id: 'blush-rose',
    label: 'Blush Rose',
    swatch: '#EAC7CB',
    adj: {
      brightness: 106,
      contrast: 97,
      saturation: 115,
      grayscale: 0,
      sepia: 8,
      smooth: 24,
      vignette: 8,
      grain: 0,
      tintColor: 'rgba(255, 182, 198, 0.12)',
    },
  },
  {
    id: 'bw-classic',
    label: 'Nostalgic B&W',
    swatch: '#4E5563',
    adj: {
      brightness: 104,
      contrast: 118,
      saturation: 0,
      grayscale: 100,
      sepia: 0,
      smooth: 16,
      vignette: 26,
      grain: 18,
      tintColor: undefined,
    },
  },
  {
    id: 'beauty-glow',
    label: 'Beauty Glow',
    swatch: '#F5D6CE',
    adj: {
      brightness: 108,
      contrast: 95,
      saturation: 104,
      grayscale: 0,
      sepia: 4,
      smooth: 44,
      vignette: 0,
      grain: 0,
      tintColor: 'rgba(255, 224, 214, 0.1)',
    },
  },
  {
    id: 'sunset-warm',
    label: 'Sunset Warm',
    swatch: '#E89D7A',
    adj: {
      brightness: 105,
      contrast: 106,
      saturation: 122,
      grayscale: 0,
      sepia: 28,
      smooth: 12,
      vignette: 18,
      grain: 0,
      tintColor: 'rgba(255, 152, 86, 0.14)',
    },
  },
  {
    id: 'cool-dream',
    label: 'Cool Dream',
    swatch: '#9EC1DE',
    adj: {
      brightness: 104,
      contrast: 107,
      saturation: 95,
      grayscale: 0,
      sepia: 0,
      smooth: 12,
      vignette: 14,
      grain: 0,
      tintColor: 'rgba(130, 185, 245, 0.14)',
    },
  },
  {
    id: 'cinematic-film',
    label: 'Cinematic',
    swatch: '#4A5568',
    adj: {
      brightness: 98,
      contrast: 120,
      saturation: 92,
      grayscale: 0,
      sepia: 12,
      smooth: 8,
      vignette: 42,
      grain: 15,
      tintColor: 'rgba(22, 42, 68, 0.1)',
    },
  },
  {
    id: 'vintage-sepia',
    label: 'Vintage 90s',
    swatch: '#B88B61',
    adj: {
      brightness: 102,
      contrast: 98,
      saturation: 82,
      grayscale: 0,
      sepia: 55,
      smooth: 12,
      vignette: 34,
      grain: 32,
      tintColor: 'rgba(196, 138, 78, 0.12)',
    },
  },
];

export function getFilterById(filterId?: string): StudioFilterPreset {
  return STUDIO_FILTERS.find((f) => f.id === filterId) ?? STUDIO_FILTERS[0];
}

export function buildCssFilter(adj?: Partial<PhotoAdjustment>, forceGrayscale = false): string | undefined {
  if (!adj && !forceGrayscale) return undefined;
  const b = adj?.brightness ?? 100;
  const c = forceGrayscale ? Math.max(108, adj?.contrast ?? 100) : adj?.contrast ?? 100;
  const s = adj?.saturation ?? 100;
  const g = forceGrayscale ? 100 : adj?.grayscale ?? 0;
  const sep = adj?.sepia ?? 0;
  const smooth = adj?.smooth ?? 0;
  const blurVal = smooth > 0 ? (smooth / 100) * 1.8 : 0;
  const brightnessBoost = smooth > 0 ? 1 + (smooth / 100) * 0.04 : 1;
  const contrastAdj = smooth > 0 ? 1 - (smooth / 100) * 0.06 : 1;

  let filters = `brightness(${b * brightnessBoost}%) contrast(${c * contrastAdj}%) saturate(${s}%) grayscale(${g}%) sepia(${sep}%)`;
  if (blurVal > 0.1) {
    filters += ` blur(${blurVal.toFixed(2)}px)`;
  }
  return filters;
}

export const FILM_GRAIN_SVG_URI = `url("data:image/svg+xml,%3Csvg viewBox='0 0 160 160' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.55'/%3E%3C/svg%3E")`;
