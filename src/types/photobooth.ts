export type AppPage =
  | 'home'
  | 'modes'
  | 'frames'
  | 'collage'
  | 'camera'
  | 'ldr'
  | 'editor'
  | 'memories'
  | 'about';

export type BoothMode = 'local' | 'ldr';

export type FrameCategory =
  | 'Korean Classic'
  | 'Pink Love'
  | 'Cute Bunny'
  | 'Vintage Film'
  | 'Retro'
  | 'Minimalist'
  | 'Friendship'
  | 'Couple'
  | 'Anniversary'
  | 'Birthday'
  | 'Seasonal'
  | 'Black & White'
  | 'Lavender Dream'
  | 'Custom Frame';

export type FrameDecorationStyle =
  | 'classic-minimal'
  | 'hearts'
  | 'bunny'
  | 'film-sprockets'
  | 'retro-checker'
  | 'gingham-dried-flower'
  | 'mono-strip-classic'
  | 'pink-film-split'
  | 'photism-noir'
  | 'coquette-burgundy'
  | 'coquette-tulip'
  | 'coquette-cherry'
  | 'coquette-lavender'
  | 'coquette-botanical'
  | 'coquette-pink-ribbon'
  | 'coquette-velvet-rose'
  | 'coquette-teddy'
  | 'coquette-sky-cloud'
  | 'coquette-cherry-gingham'
  | 'coquette-olive-vine'
  | 'garut-newspaper'
  | 'ribbons'
  | 'sparkles'
  | 'daisy'
  | 'anniversary'
  | 'birthday'
  | 'seasonal-snow'
  | 'mono-editorial'
  | 'lavender-clouds'
  | 'theater-show'
  | 'moment-ticket'
  | 'timecode-film'
  | 'polka-lace'
  | 'gingham-cam'
  | 'super-react'
  | 'strawberry-milk'
  | 'coquette-ribbon'
  | 'lavender-cloud'
  | 'butter-daisy'
  | 'matcha-teddy'
  | 'sky-check'
  | 'onestep-polaroid'
  | 'favorite-person'
  | 'crimson-film'
  | 'heart-polaroid'
  | 'gingham-bouquet'
  | 'no-frame'
  | 'pure-white'
  | 'custom';

export interface FrameVariant {
  id: string;
  label: string;
  bgColor: string;
  borderColor: string;
  textColor: string;
  accentColor: string;
  subTextColor: string;
}

export interface FrameTemplate {
  id: string;
  name: string;
  category: FrameCategory;
  description: string;
  supportedSlots: number[];
  decoration: FrameDecorationStyle;
  footerLabel: string;
  headerBadgeText?: string;
  dateFormat?: 'dot' | 'slash' | 'word';
  defaultRadius: number;
  variants: FrameVariant[];
  outerBorderStyle?: 'none' | 'solid' | 'double' | 'dashed';
  forceGrayscale?: boolean;
  alternatingShapes?: boolean;
  recommendedLayoutId?: string;
  /** Optional exact uploaded frame PNG displayed behind photo cutouts */
  backgroundImageUrl?: string;
  /** Optional transparent-cutout frame PNG rendered above photo slots so stickers/flowers overlap photos */
  overlayImageUrl?: string;
  /** Exact canvas pixel aspect ratio for image-backed frames */
  fixedAspect?: { width: number; height: number };
  /** Exact full-canvas normalized (0..1) photo slot coordinates */
  exactSlots?: SlotRect[];
}

export type LayoutKind =
  | 'strip-vertical'
  | 'strip-horizontal'
  | 'grid-2x2'
  | 'grid-2x3'
  | 'grid-3x2'
  | 'grid-3x3'
  | 'asymmetric'
  | 'freestyle'
  | 'custom';

export interface SlotRect {
  /** Normalized coordinates (0..1) inside the inner photo area */
  x: number;
  y: number;
  w: number;
  h: number;
  rotate?: number;
}

export interface LayoutTextZone {
  /** Normalized coordinates (0..1) inside the full canvas */
  x: number;
  y: number;
  w: number;
  h: number;
  align?: 'center' | 'left';
  compact?: boolean;
}

export interface CollageLayoutPreset {
  id: string;
  name: string;
  sizeLabel?: string;
  kind: LayoutKind;
  slotCount: number;
  orientation: 'portrait' | 'landscape' | 'square';
  canvasWidth: number;
  canvasHeight: number;
  /** Padding inside frame: top, right, bottom, left in normalized canvas px */
  padding: { top: number; right: number; bottom: number; left: number };
  gap: number;
  defaultSlots: SlotRect[];
  textZone?: LayoutTextZone;
}

export interface PhotoAdjustment {
  zoom: number;
  offsetX: number;
  offsetY: number;
  rotation: number;
  brightness: number;
  contrast: number;
  saturation: number;
  grayscale: number;
  sepia: number;
  smooth: number;
  vignette?: number;
  grain?: number;
  tintColor?: string;
}

export interface CapturedPhoto {
  id: string;
  dataUrl: string;
  createdAt: number;
  source?: 'camera' | 'upload' | 'ldr' | 'sample';
  participantName?: string;
  participantId?: string;
  adjustment?: Partial<PhotoAdjustment>;
}

export type StickerCategory =
  | 'Hearts'
  | 'Stars'
  | 'Bows'
  | 'Flowers'
  | 'Teddy'
  | 'Bunny'
  | 'Sparkles'
  | 'Korean Doodles'
  | 'Handwritten';

export interface StickerDefinition {
  id: string;
  name: string;
  category: StickerCategory;
  kind: 'svg' | 'text';
  color?: string;
  text?: string;
  svgPath?: string;
  viewBox?: string;
  svgMarkup?: string;
}

export interface PlacedSticker {
  id: string;
  stickerId: string;
  /** Normalized center position (0..1) on canvas */
  x: number;
  y: number;
  scale: number;
  rotation: number;
  color?: string;
}

export interface TextOverlay {
  id: string;
  text: string;
  font: 'Fraunces' | 'Plus Jakarta Sans' | 'Caveat';
  color: string;
  size: number;
  /** Normalized center position (0..1) on canvas */
  x: number;
  y: number;
  rotation: number;
}

export interface CollageConfig {
  layoutId: string;
  slotCount: number;
  orientation: 'portrait' | 'landscape' | 'square';
  canvasWidth: number;
  canvasHeight: number;
  gap: number;
  cornerRadius: number;
  borderWidth: number;
  borderColor: string;
  bgColor: string;
  showDateStamp: boolean;
  retroGrain?: boolean;
  handwritingText?: boolean;
  customCaption: string;
  customSlots: SlotRect[];
}

export interface SavedMemory {
  id: string;
  title: string;
  mode: BoothMode;
  frameName: string;
  layoutName: string;
  photoCount: number;
  dataUrl: string;
  createdAt: number;
}

export interface LdrParticipant {
  id: string;
  name: string;
  role: 'host' | 'guest';
  connected: boolean;
  cameraReady: boolean;
  joinedAt: number;
}

export interface LdrRoomPhoto {
  id: string;
  participantId: string;
  participantName: string;
  slotIndex: number;
  round: number;
  url: string;
  createdAt: number;
}

export interface LdrRoomState {
  code: string;
  phase: 'lobby' | 'countdown' | 'editor' | 'ended';
  serverNow: number;
  settings: {
    frameId: string;
    frameVariantId: string;
    layoutId: string;
    slotCount: number;
    countdownSec: 3 | 5 | 10;
    captureMode: 'simultaneous' | 'alternating';
  };
  activeCountdown: {
    targetTimestamp: number;
    countdownSec: number;
    round: number;
    slotAssignments: Record<string, number>;
    startedBy: string;
  } | null;
  sharedEditorState: {
    frameId?: string;
    frameVariantId?: string;
    layoutId?: string;
    customCaption?: string;
    bgColor?: string;
  } | null;
  participants: LdrParticipant[];
  photos: LdrRoomPhoto[];
}

export const DEFAULT_ADJUSTMENT: PhotoAdjustment = {
  zoom: 1,
  offsetX: 0,
  offsetY: 0,
  rotation: 0,
  brightness: 100,
  contrast: 100,
  saturation: 100,
  grayscale: 0,
  sepia: 0,
  smooth: 0,
  vignette: 0,
  grain: 0,
};
