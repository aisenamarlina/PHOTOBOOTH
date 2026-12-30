import { StickerCategory, StickerDefinition } from '../types/photobooth';

export const STICKER_CATEGORIES: Array<'All' | StickerCategory> = [
  'All',
  'Hearts',
  'Stars',
  'Bows',
  'Flowers',
  'Teddy',
  'Bunny',
  'Sparkles',
  'Korean Doodles',
  'Handwritten',
];

export const STICKERS: StickerDefinition[] = [
  // Hearts
  {
    id: 'heart-soft',
    name: 'Soft Heart',
    category: 'Hearts',
    kind: 'svg',
    color: '#E58FB0',
    viewBox: '0 0 100 100',
    svgMarkup: `<path d="M50 85 C20 63 8 47 8 30 C8 16 19 8 32 8 C41 8 47 13 50 20 C53 13 59 8 68 8 C81 8 92 16 92 30 C92 47 80 63 50 85 Z" fill="CURRENT_COLOR" stroke="#FFFFFF" stroke-width="5" stroke-linejoin="round"/>`,
  },
  {
    id: 'heart-double',
    name: 'Double Hearts',
    category: 'Hearts',
    kind: 'svg',
    color: '#D97C9F',
    viewBox: '0 0 100 100',
    svgMarkup: `<path d="M36 68 C16 53 9 43 9 32 C9 22 16 16 25 16 C31 16 34 20 36 25 C38 20 41 16 47 16 C56 16 63 22 63 32 C63 43 56 53 36 68 Z" fill="CURRENT_COLOR" stroke="#FFFFFF" stroke-width="4"/><path d="M68 84 C54 73 48 66 48 58 C48 51 53 47 60 47 C64 47 67 50 68 53 C69 50 72 47 76 47 C83 47 88 51 88 58 C88 66 82 73 68 84 Z" fill="#F2B8CD" stroke="#FFFFFF" stroke-width="4"/>`,
  },
  {
    id: 'heart-outline',
    name: 'Doodle Heart',
    category: 'Hearts',
    kind: 'svg',
    color: '#8D716B',
    viewBox: '0 0 100 100',
    svgMarkup: `<path d="M51 83 C24 64 14 48 15 31 C16 19 25 13 35 14 C44 15 48 21 51 28 C54 20 60 14 70 15 C81 16 88 24 87 35 C86 50 74 66 51 83 Z" fill="none" stroke="CURRENT_COLOR" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round"/>`,
  },

  // Stars
  {
    id: 'star-puffy',
    name: 'Puffy Star',
    category: 'Stars',
    kind: 'svg',
    color: '#F2C97D',
    viewBox: '0 0 100 100',
    svgMarkup: `<path d="M50 10 L62 35 L90 39 L70 59 L75 87 L50 73 L25 87 L30 59 L10 39 L38 35 Z" fill="CURRENT_COLOR" stroke="#FFFFFF" stroke-width="5" stroke-linejoin="round"/>`,
  },
  {
    id: 'star-lavender',
    name: 'Dream Star',
    category: 'Stars',
    kind: 'svg',
    color: '#B8A3DC',
    viewBox: '0 0 100 100',
    svgMarkup: `<path d="M50 8 C54 34 66 46 92 50 C66 54 54 66 50 92 C46 66 34 54 8 50 C34 46 46 34 50 8 Z" fill="CURRENT_COLOR" stroke="#FFFFFF" stroke-width="4" stroke-linejoin="round"/>`,
  },

  // Bows
  {
    id: 'bow-ribbon',
    name: 'Satin Bow',
    category: 'Bows',
    kind: 'svg',
    color: '#E89EB8',
    viewBox: '0 0 120 90',
    svgMarkup: `<path d="M56 42 C32 14 10 18 14 40 C18 60 40 52 56 44 Z" fill="CURRENT_COLOR" stroke="#FFFFFF" stroke-width="4" stroke-linejoin="round"/><path d="M64 42 C88 14 110 18 106 40 C102 60 80 52 64 44 Z" fill="CURRENT_COLOR" stroke="#FFFFFF" stroke-width="4" stroke-linejoin="round"/><path d="M56 46 L40 82 L51 76 L59 50 Z" fill="CURRENT_COLOR" stroke="#FFFFFF" stroke-width="3"/><path d="M64 46 L80 82 L69 76 L61 50 Z" fill="CURRENT_COLOR" stroke="#FFFFFF" stroke-width="3"/><circle cx="60" cy="43" r="9" fill="#F6DCE7" stroke="#FFFFFF" stroke-width="4"/>`,
  },
  {
    id: 'bow-sketch',
    name: 'Coquette Bow',
    category: 'Bows',
    kind: 'svg',
    color: '#8D716B',
    viewBox: '0 0 120 90',
    svgMarkup: `<path d="M58 40 C34 14 10 20 15 41 C19 56 42 49 58 42" fill="none" stroke="CURRENT_COLOR" stroke-width="4.5" stroke-linecap="round"/><path d="M62 40 C86 14 110 20 105 41 C101 56 78 49 62 42" fill="none" stroke="CURRENT_COLOR" stroke-width="4.5" stroke-linecap="round"/><path d="M57 44 C50 60 44 72 34 80" fill="none" stroke="CURRENT_COLOR" stroke-width="4.5" stroke-linecap="round"/><path d="M63 44 C70 60 76 72 86 80" fill="none" stroke="CURRENT_COLOR" stroke-width="4.5" stroke-linecap="round"/><circle cx="60" cy="41" r="6" fill="CURRENT_COLOR"/>`,
  },

  // Flowers
  {
    id: 'flower-daisy',
    name: 'Chamomile',
    category: 'Flowers',
    kind: 'svg',
    color: '#FFFFFF',
    viewBox: '0 0 100 100',
    svgMarkup: `<g fill="CURRENT_COLOR" stroke="#E5D6CE" stroke-width="2.5"><ellipse cx="50" cy="23" rx="11" ry="18"/><ellipse cx="50" cy="77" rx="11" ry="18"/><ellipse cx="23" cy="50" rx="18" ry="11"/><ellipse cx="77" cy="50" rx="18" ry="11"/><ellipse cx="31" cy="31" rx="11" ry="16" transform="rotate(-45 31 31)"/><ellipse cx="69" cy="31" rx="11" ry="16" transform="rotate(45 69 31)"/><ellipse cx="31" cy="69" rx="11" ry="16" transform="rotate(45 31 69)"/><ellipse cx="69" cy="69" rx="11" ry="16" transform="rotate(-45 69 69)"/></g><circle cx="50" cy="50" r="14" fill="#F2CF78" stroke="#E0B655" stroke-width="2"/>`,
  },
  {
    id: 'flower-sakura',
    name: 'Blossom',
    category: 'Flowers',
    kind: 'svg',
    color: '#F4C1D4',
    viewBox: '0 0 100 100',
    svgMarkup: `<g fill="CURRENT_COLOR" stroke="#FFFFFF" stroke-width="3"><circle cx="50" cy="26" r="16"/><circle cx="73" cy="43" r="16"/><circle cx="64" cy="70" r="16"/><circle cx="36" cy="70" r="16"/><circle cx="27" cy="43" r="16"/></g><circle cx="50" cy="50" r="10" fill="#FFF3D1"/>`,
  },

  // Teddy
  {
    id: 'teddy-bear',
    name: 'Cream Bear',
    category: 'Teddy',
    kind: 'svg',
    color: '#C79F88',
    viewBox: '0 0 100 100',
    svgMarkup: `<circle cx="28" cy="28" r="14" fill="CURRENT_COLOR" stroke="#FFFFFF" stroke-width="4"/><circle cx="72" cy="28" r="14" fill="CURRENT_COLOR" stroke="#FFFFFF" stroke-width="4"/><circle cx="28" cy="28" r="7" fill="#E8CEBE"/><circle cx="72" cy="28" r="7" fill="#E8CEBE"/><ellipse cx="50" cy="56" rx="34" ry="30" fill="CURRENT_COLOR" stroke="#FFFFFF" stroke-width="4"/><ellipse cx="50" cy="65" rx="14" ry="10" fill="#F9EEE4"/><circle cx="38" cy="51" r="3.5" fill="#43322E"/><circle cx="62" cy="51" r="3.5" fill="#43322E"/><ellipse cx="50" cy="61" rx="4" ry="3" fill="#43322E"/><path d="M46 66 Q50 70 54 66" fill="none" stroke="#43322E" stroke-width="2.5" stroke-linecap="round"/><ellipse cx="30" cy="60" rx="6" ry="3.5" fill="#F0B6C5" opacity="0.7"/><ellipse cx="70" cy="60" rx="6" ry="3.5" fill="#F0B6C5" opacity="0.7"/>`,
  },

  // Bunny
  {
    id: 'bunny-tokki',
    name: 'White Tokki',
    category: 'Bunny',
    kind: 'svg',
    color: '#FFFFFF',
    viewBox: '0 0 100 110',
    svgMarkup: `<ellipse cx="35" cy="28" rx="11" ry="24" transform="rotate(-10 35 28)" fill="CURRENT_COLOR" stroke="#E5CFCB" stroke-width="3.5"/><ellipse cx="65" cy="28" rx="11" ry="24" transform="rotate(10 65 28)" fill="CURRENT_COLOR" stroke="#E5CFCB" stroke-width="3.5"/><ellipse cx="35" cy="30" rx="5.5" ry="15" transform="rotate(-10 35 30)" fill="#F6DCE7"/><ellipse cx="65" cy="30" rx="5.5" ry="15" transform="rotate(10 65 30)" fill="#F6DCE7"/><ellipse cx="50" cy="69" rx="34" ry="29" fill="CURRENT_COLOR" stroke="#E5CFCB" stroke-width="3.5"/><circle cx="38" cy="66" r="3.5" fill="#43322E"/><circle cx="62" cy="66" r="3.5" fill="#43322E"/><ellipse cx="50" cy="73" rx="3.5" ry="2.5" fill="#E598B2"/><path d="M46 77 Q50 81 54 77" fill="none" stroke="#43322E" stroke-width="2.5" stroke-linecap="round"/><ellipse cx="29" cy="74" rx="6" ry="3.5" fill="#F6DCE7"/><ellipse cx="71" cy="74" rx="6" ry="3.5" fill="#F6DCE7"/>`,
  },

  // Sparkles
  {
    id: 'sparkle-trio',
    name: 'Tiny Sparkles',
    category: 'Sparkles',
    kind: 'svg',
    color: '#E59CB8',
    viewBox: '0 0 100 100',
    svgMarkup: `<path d="M44 12 C47 32 54 39 74 42 C54 45 47 52 44 72 C41 52 34 45 14 42 C34 39 41 32 44 12 Z" fill="CURRENT_COLOR" stroke="#FFFFFF" stroke-width="3"/><path d="M77 56 C78 67 82 71 93 72 C82 73 78 77 77 88 C76 77 72 73 61 72 C72 71 76 67 77 56 Z" fill="#F2CF78"/><circle cx="24" cy="76" r="5" fill="#C6B2E6"/>`,
  },
  {
    id: 'sparkle-cloud',
    name: 'Soft Cloud',
    category: 'Sparkles',
    kind: 'svg',
    color: '#FFFFFF',
    viewBox: '0 0 120 80',
    svgMarkup: `<path d="M26 62 H94 C106 62 112 52 108 42 C105 33 95 29 86 31 C82 17 69 10 56 14 C46 16 39 24 38 34 C25 32 14 40 14 50 C14 58 20 62 26 62 Z" fill="CURRENT_COLOR" stroke="#DFD2E8" stroke-width="4" stroke-linejoin="round"/><circle cx="48" cy="44" r="2.6" fill="#5D4D66"/><circle cx="72" cy="44" r="2.6" fill="#5D4D66"/><path d="M56 49 Q60 53 64 49" fill="none" stroke="#5D4D66" stroke-width="2.2" stroke-linecap="round"/><ellipse cx="40" cy="49" rx="4.5" ry="2.5" fill="#F6DCE7"/><ellipse cx="80" cy="49" rx="4.5" ry="2.5" fill="#F6DCE7"/>`,
  },

  // Korean Doodles
  {
    id: 'kr-chaltak',
    name: '찰칵! (Snap)',
    category: 'Korean Doodles',
    kind: 'text',
    color: '#8D716B',
    text: '찰칵! ♡',
  },
  {
    id: 'kr-cute',
    name: '귀여워 (Cute)',
    category: 'Korean Doodles',
    kind: 'text',
    color: '#C76D8E',
    text: '귀여워 ✦',
  },
  {
    id: 'kr-pretty',
    name: '예뻐 (Pretty)',
    category: 'Korean Doodles',
    kind: 'text',
    color: '#8E6EB8',
    text: '오늘 너무 예뻐',
  },
  {
    id: 'kr-record',
    name: '기록 (Record)',
    category: 'Korean Doodles',
    kind: 'text',
    color: '#6E5650',
    text: '우리의 기록',
  },

  // Handwritten
  {
    id: 'hw-ourday',
    name: 'our little day',
    category: 'Handwritten',
    kind: 'text',
    color: '#8D716B',
    text: 'our little day',
  },
  {
    id: 'hw-forever',
    name: 'forever & always',
    category: 'Handwritten',
    kind: 'text',
    color: '#C76D8E',
    text: 'forever & always',
  },
  {
    id: 'hw-besties',
    name: 'besties',
    category: 'Handwritten',
    kind: 'text',
    color: '#8A73A8',
    text: 'besties ♡',
  },
  {
    id: 'hw-xoxo',
    name: 'xoxo',
    category: 'Handwritten',
    kind: 'text',
    color: '#D27D9B',
    text: 'xoxo',
  },
  {
    id: 'hw-samesky',
    name: 'same sky',
    category: 'Handwritten',
    kind: 'text',
    color: '#735B55',
    text: 'under the same sky',
  },
];

export function getStickerById(id: string): StickerDefinition | undefined {
  return STICKERS.find((s) => s.id === id);
}

export function buildStickerDataUrl(sticker: StickerDefinition, colorOverride?: string): string {
  const color = colorOverride ?? sticker.color ?? '#D98FA9';
  const body = (sticker.svgMarkup ?? '').replaceAll('CURRENT_COLOR', color);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${sticker.viewBox ?? '0 0 100 100'}">${body}</svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}
