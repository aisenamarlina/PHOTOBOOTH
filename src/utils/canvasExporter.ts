import { getFrameById, getFramePaddingPct, getFrameVariant, isCustomFullFrame } from '../data/frames';
import { getLayoutById } from '../data/layouts';
import { buildStickerDataUrl, getStickerById } from '../data/stickers';
import {
  CapturedPhoto,
  CollageConfig,
  DEFAULT_ADJUSTMENT,
  FrameTemplate,
  PhotoAdjustment,
  PlacedSticker,
  TextOverlay,
} from '../types/photobooth';

export interface RenderCompositionOptions {
  frameId: string;
  frameVariantId: string;
  config: CollageConfig;
  photos: Array<CapturedPhoto | null>;
  globalAdjustment: PhotoAdjustment;
  stickers: PlacedSticker[];
  textOverlays: TextOverlay[];
  scale?: number;
}

export function formatStudioDate(date: Date, format: FrameTemplate['dateFormat'] = 'dot'): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  if (format === 'slash') return `${y}/${m}/${d}`;
  if (format === 'word') {
    return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: '2-digit' }).toUpperCase();
  }
  return `${y}.${m}.${d}`;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}

function roundedRectPath(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function drawHeart(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, color: string) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 20, size / 20);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, 7);
  ctx.bezierCurveTo(-12, -2, -11, -12, -4, -12);
  ctx.bezierCurveTo(-1, -12, 0, -9, 0, -7);
  ctx.bezierCurveTo(0, -9, 1, -12, 4, -12);
  ctx.bezierCurveTo(11, -12, 12, -2, 0, 7);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawSparkle(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, color: string) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, -size);
  ctx.quadraticCurveTo(size * 0.22, -size * 0.22, size, 0);
  ctx.quadraticCurveTo(size * 0.22, size * 0.22, 0, size);
  ctx.quadraticCurveTo(-size * 0.22, size * 0.22, -size, 0);
  ctx.quadraticCurveTo(-size * 0.22, -size * 0.22, 0, -size);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawBow(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, color: string) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(-size * 0.55, 0, size * 0.5, size * 0.32, -0.35, 0, Math.PI * 2);
  ctx.ellipse(size * 0.55, 0, size * 0.5, size * 0.32, 0.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, 0, size * 0.22, 0, Math.PI * 2);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(1.5, size * 0.08);
  ctx.stroke();
  ctx.restore();
}

function drawDaisy(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, accent: string) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#FFFFFF';
  for (let i = 0; i < 6; i++) {
    ctx.save();
    ctx.rotate((Math.PI * 2 * i) / 6);
    ctx.beginPath();
    ctx.ellipse(0, -size * 0.58, size * 0.28, size * 0.45, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.arc(0, 0, size * 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawBunnyHead(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, color: string) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(1.5, size * 0.09);
  // Ears
  ctx.beginPath();
  ctx.ellipse(-size * 0.35, -size * 0.72, size * 0.2, size * 0.46, -0.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(size * 0.35, -size * 0.72, size * 0.2, size * 0.46, 0.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Head
  ctx.beginPath();
  ctx.ellipse(0, 0, size * 0.65, size * 0.52, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Eyes
  ctx.fillStyle = '#43322E';
  ctx.beginPath();
  ctx.arc(-size * 0.22, -size * 0.04, size * 0.07, 0, Math.PI * 2);
  ctx.arc(size * 0.22, -size * 0.04, size * 0.07, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawGinghamPattern(
  ctx: CanvasRenderingContext2D,
  baseColor: string,
  checkColor: string,
  width: number,
  height: number
) {
  ctx.save();
  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, width, height);

  const cell = 26;
  ctx.fillStyle = checkColor;
  // Horizontal woven stripes
  ctx.globalAlpha = 0.42;
  for (let y = 0; y < height; y += cell * 2) {
    ctx.fillRect(0, y, width, cell);
  }
  // Vertical woven stripes (overlap creates authentic deeper gingham squares)
  ctx.globalAlpha = 0.42;
  for (let x = 0; x < width; x += cell * 2) {
    ctx.fillRect(x, 0, cell, height);
  }
  // Subtle linen texture lines
  ctx.globalAlpha = 0.08;
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 1;
  for (let i = 0; i < height; i += 6) {
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(width, i);
    ctx.stroke();
  }
  ctx.restore();
}

function drawDriedBouquet(ctx: CanvasRenderingContext2D, x: number, y: number, scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  // Subtle shadow beneath bouquet
  ctx.save();
  ctx.fillStyle = 'rgba(67, 50, 46, 0.14)';
  ctx.beginPath();
  ctx.ellipse(8, 22, 42, 16, -0.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Golden dried stems fanning upward
  const stems = [
    { angle: -0.68, len: 92, color: '#9E7F5F' },
    { angle: -0.45, len: 108, color: '#8C6E52' },
    { angle: -0.22, len: 98, color: '#AD8D6D' },
    { angle: 0.05, len: 86, color: '#9E7F5F' },
    { angle: 0.28, len: 74, color: '#B59B82' },
  ];
  stems.forEach((s) => {
    ctx.save();
    ctx.rotate(s.angle);
    ctx.strokeStyle = s.color;
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 26);
    ctx.lineTo(0, -s.len);
    ctx.stroke();

    // Dried wheat / Craspedia buds
    ctx.fillStyle = '#E5C69A';
    ctx.strokeStyle = '#B89568';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(0, -s.len, 6.5, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#F2DDC0';
    ctx.beginPath();
    ctx.arc(-5, -s.len + 14, 4.5, 0, Math.PI * 2);
    ctx.arc(5, -s.len + 20, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });

  // Baby's breath delicate white clusters
  const whiteClusters = [
    { cx: 18, cy: -52 }, { cx: 28, cy: -42 }, { cx: 12, cy: -40 },
    { cx: 24, cy: -28 }, { cx: 36, cy: -32 }, { cx: 4, cy: -60 },
    { cx: 14, cy: -64 }, { cx: 34, cy: -54 }, { cx: 42, cy: -42 },
    { cx: -6, cy: -34 }, { cx: 6, cy: -24 },
  ];
  whiteClusters.forEach((p) => {
    ctx.fillStyle = '#FFFDF9';
    ctx.strokeStyle = 'rgba(141,113,107,0.22)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(p.cx, p.cy, 5.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  });

  // Kraft paper mini ribbon bow tying stems
  ctx.save();
  ctx.translate(2, 16);
  ctx.rotate(-0.2);
  ctx.fillStyle = '#EBD8C3';
  ctx.strokeStyle = '#C4A586';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.ellipse(-14, 0, 14, 8, -0.35, 0, Math.PI * 2);
  ctx.ellipse(14, 0, 14, 8, 0.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-4, 4);
  ctx.lineTo(-16, 26);
  ctx.lineTo(-8, 22);
  ctx.closePath();
  ctx.moveTo(4, 4);
  ctx.lineTo(18, 25);
  ctx.lineTo(10, 21);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, 0, 5.5, 0, Math.PI * 2);
  ctx.fillStyle = '#D6B798';
  ctx.fill();
  ctx.restore();

  ctx.restore();
}

function drawCoquetteBowCanvas(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, color: string, stroke: string) {
  ctx.save();
  ctx.translate(x, y);
  const s = w / 120;
  ctx.scale(s, s);
  ctx.fillStyle = color;
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 3;
  ctx.lineJoin = 'round';
  // Left & right loops
  ctx.beginPath();
  ctx.moveTo(-4, -2);
  ctx.bezierCurveTo(-40, -34, -74, -24, -68, 4);
  ctx.bezierCurveTo(-62, 26, -28, 16, -4, 4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(4, -2);
  ctx.bezierCurveTo(40, -34, 74, -24, 68, 4);
  ctx.bezierCurveTo(62, 26, 28, 16, 4, 4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Flowing tails
  ctx.beginPath();
  ctx.moveTo(-6, 4);
  ctx.bezierCurveTo(-24, 28, -36, 44, -52, 58);
  ctx.lineTo(-36, 56);
  ctx.lineTo(-4, 10);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(6, 4);
  ctx.bezierCurveTo(24, 28, 36, 44, 52, 58);
  ctx.lineTo(36, 56);
  ctx.lineTo(4, 10);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Center knot
  ctx.beginPath();
  ctx.ellipse(0, 2, 11, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawCherriesCanvas(ctx: CanvasRenderingContext2D, x: number, y: number, size: number) {
  ctx.save();
  ctx.translate(x, y);
  const s = size / 60;
  ctx.scale(s, s);
  ctx.strokeStyle = '#5A7245';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(8, -28);
  ctx.quadraticCurveTo(-8, -8, -14, 12);
  ctx.moveTo(8, -28);
  ctx.quadraticCurveTo(14, -6, 16, 16);
  ctx.stroke();
  ctx.fillStyle = '#6F8C56';
  ctx.beginPath();
  ctx.ellipse(20, -20, 10, 5, 0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#C41E3A';
  ctx.beginPath();
  ctx.arc(-14, 18, 14, 0, Math.PI * 2);
  ctx.arc(16, 22, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.beginPath();
  ctx.arc(-19, 13, 3.5, 0, Math.PI * 2);
  ctx.arc(11, 17, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawTulipClusterCanvas(ctx: CanvasRenderingContext2D, x: number, y: number, color: string, stem: string, size = 100) {
  ctx.save();
  ctx.translate(x, y);
  const s = size / 100;
  ctx.scale(s, s);
  ctx.strokeStyle = stem;
  ctx.lineWidth = 3.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 44);
  ctx.quadraticCurveTo(-18, 10, -26, -24);
  ctx.moveTo(2, 44);
  ctx.quadraticCurveTo(4, 10, 8, -32);
  ctx.moveTo(4, 44);
  ctx.quadraticCurveTo(22, 12, 30, -14);
  ctx.stroke();
  [[-26, -26, -0.3], [8, -34, 0.08], [30, -16, 0.35]].forEach(([bx, by, rot]) => {
    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate(rot);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(0, 0, 12, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });
  ctx.restore();
}

function drawFrameDecorations(
  ctx: CanvasRenderingContext2D,
  frame: FrameTemplate,
  accent: string,
  borderColor: string,
  width: number,
  height: number
) {
  // 0. The Garut Times — Vintage Newspaper Edition (Kota Intan / Swiss van Java)
  if (frame.decoration === 'garut-newspaper') {
    const padX = Math.max(30, width * 0.065);
    const innerW = width - padX * 2;
    const isNarrow = width < 760;

    // Subtle newsprint paper grain speckles
    ctx.save();
    ctx.fillStyle = borderColor;
    ctx.globalAlpha = 0.035;
    for (let i = 0; i < 420; i++) {
      const gx = (i * 173) % width;
      const gy = (i * 251) % height;
      ctx.fillRect(gx, gy, 2, 2);
    }
    ctx.restore();

    // Outer subtle border
    ctx.save();
    ctx.strokeStyle = borderColor;
    ctx.globalAlpha = 0.25;
    ctx.lineWidth = 2;
    ctx.strokeRect(14, 14, width - 28, height - 28);
    ctx.restore();

    // Top masthead
    ctx.save();
    ctx.fillStyle = borderColor;
    ctx.textBaseline = 'middle';
    const metaY = 18;
    ctx.font = `600 ${isNarrow ? 11 : 13}px "Plus Jakarta Sans", system-ui, sans-serif`;
    ctx.textAlign = 'left';
    ctx.fillText('VOL. 04 · GARUT', padX, metaY);
    ctx.textAlign = 'center';
    ctx.fillText('SWISS VAN JAVA', width / 2, metaY);
    ctx.textAlign = 'right';
    ctx.fillText('RP 2.000', width - padX, metaY);

    ctx.strokeStyle = borderColor;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(padX, metaY + 10);
    ctx.lineTo(padX + innerW, metaY + 10);
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.font = `700 ${isNarrow ? 34 : 42}px "Fraunces", Georgia, serif`;
    ctx.fillText('THE GARUT TIMES', width / 2, 46);

    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(padX, 64);
    ctx.lineTo(padX + innerW, 64);
    ctx.moveTo(padX, 68);
    ctx.lineTo(padX + innerW, 68);
    ctx.stroke();
    ctx.restore();

    // Bottom editorial column
    ctx.save();
    const bottomTop = height - 118;
    ctx.strokeStyle = borderColor;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(padX, bottomTop);
    ctx.lineTo(padX + innerW, bottomTop);
    ctx.stroke();

    ctx.fillStyle = borderColor;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.font = `700 ${isNarrow ? 22 : 28}px "Fraunces", Georgia, serif`;
    ctx.fillText('Edisi Spesial Kota Intan', padX, bottomTop + 14);

    ctx.font = `500 ${isNarrow ? 13 : 16}px "Plus Jakarta Sans", system-ui, sans-serif`;
    ctx.globalAlpha = 0.78;
    ctx.fillText('Papandayan · Cikuray · Cerita hangat dari Garut', padX, bottomTop + (isNarrow ? 44 : 50));
    ctx.globalAlpha = 1;

    // Angled ink stamp seal
    ctx.save();
    ctx.translate(width - padX - 48, bottomTop + 42);
    ctx.rotate(-0.12);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2.5;
    ctx.strokeRect(-44, -18, 88, 36);
    ctx.fillStyle = accent;
    ctx.font = '700 16px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('GARUT', 0, 1);
    ctx.restore();

    // Bottom dateline strip
    const footLineY = height - 34;
    ctx.strokeStyle = borderColor;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(padX, footLineY);
    ctx.lineTo(padX + innerW, footLineY);
    ctx.stroke();

    ctx.font = `600 ${isNarrow ? 10 : 12}px "Plus Jakarta Sans", system-ui, sans-serif`;
    ctx.textBaseline = 'middle';
    ctx.globalAlpha = 0.75;
    ctx.textAlign = 'left';
    ctx.fillText('JAWA BARAT, ID', padX, height - 19);
    ctx.textAlign = 'right';
    ctx.font = `600 ${isNarrow ? 10 : 12}px "Plus Jakarta Sans", system-ui, sans-serif`;
    ctx.fillText('EST. KOTA INTAN', width - padX, height - 19);
    ctx.restore();
  }

  // Full woven gingham plaid + dried flower bouquet (Vintage Check)
  if (frame.decoration === 'gingham-dried-flower') {
    drawDriedBouquet(ctx, Math.max(76, width * 0.14), height - 52, Math.min(1.25, Math.max(0.85, width / 560)));
  }

  // Coquette & editorial film artwork
  if (frame.decoration === 'pink-film-split') {
    ctx.save();
    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.font = '700 84px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText('인생', 66, 48);
    ctx.fillText('네컷', 66, 134);
    ctx.font = '600 18px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText('LIFE FOUR CUTS', 70, 228);
    ctx.restore();
  }

  if (frame.decoration === 'photism-noir') {
    ctx.save();
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2;
    roundedRectPath(ctx, 46, 28, 92, 30, 15);
    ctx.stroke();
    ctx.restore();
  }

  if (frame.decoration === 'coquette-burgundy' || frame.decoration === 'coquette-tulip') {
    const mainCol = frame.decoration === 'coquette-burgundy' ? '#7D1B2C' : accent;
    ctx.save();
    ctx.strokeStyle = frame.decoration === 'coquette-burgundy' ? '#7D1B2C' : borderColor;
    ctx.lineWidth = 3;
    ctx.strokeRect(24, 24, width - 48, height - 48);
    ctx.restore();
    drawCoquetteBowCanvas(ctx, width / 2, 46, Math.min(280, width * 0.42), mainCol, 'rgba(67,50,46,0.22)');
    drawTulipClusterCanvas(ctx, 74, height - 92, mainCol, '#5E6B4F', 110);
    drawHeart(ctx, 30, height * 0.34, 14, mainCol);
    drawHeart(ctx, width - 30, height * 0.56, 14, mainCol);
  }

  if (frame.decoration === 'coquette-cherry' || frame.decoration === 'coquette-cherry-gingham') {
    drawCoquetteBowCanvas(ctx, width / 2, 42, Math.min(220, width * 0.35), '#EFA8BE', '#A8566D');
    drawCherriesCanvas(ctx, width - 68, 98, 72);
    if (frame.decoration === 'coquette-cherry-gingham') {
      drawCherriesCanvas(ctx, 64, height - 150, 74);
    } else {
      drawCoquetteBowCanvas(ctx, 96, height - 76, 130, '#F0BCCB', '#A86175');
    }
    drawHeart(ctx, 32, height * 0.42, 13, '#C41E3A');
  }

  if (frame.decoration === 'coquette-lavender') {
    drawCoquetteBowCanvas(ctx, width / 2, 44, Math.min(240, width * 0.38), '#C2B1DF', '#756199');
    drawTulipClusterCanvas(ctx, 72, height - 90, '#9D87C9', '#6D805B', 100);
    drawSparkle(ctx, width - 42, height * 0.24, 14, '#FFFFFF');
    drawHeart(ctx, width - 34, height * 0.52, 13, '#7D66A8');
  }

  if (frame.decoration === 'coquette-botanical' || frame.decoration === 'coquette-olive-vine') {
    const bowCol = frame.decoration === 'coquette-botanical' ? '#EAB5C4' : '#B8B590';
    drawCoquetteBowCanvas(ctx, width / 2, 42, Math.min(220, width * 0.36), bowCol, '#8C8966');
    drawDaisy(ctx, 42, height * 0.32, 13, '#E8C97D');
    drawDaisy(ctx, width - 42, height * 0.62, 13, '#E8C97D');
  }

  if (frame.decoration === 'coquette-pink-ribbon') {
    ctx.save();
    ctx.strokeStyle = 'rgba(214,146,168,0.65)';
    ctx.lineWidth = 3;
    roundedRectPath(ctx, 22, 22, width - 44, height - 44, 24);
    ctx.stroke();
    ctx.restore();
    drawCoquetteBowCanvas(ctx, width * 0.72, 46, Math.min(220, width * 0.34), '#C98A9E', '#8A5263');
    drawTulipClusterCanvas(ctx, width - 72, height - 92, '#CF829A', '#6D805B', 102);
  }

  if (frame.decoration === 'coquette-velvet-rose') {
    ctx.save();
    ctx.strokeStyle = 'rgba(248,220,226,0.7)';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(24, 24, width - 48, height - 48);
    ctx.restore();
    drawCoquetteBowCanvas(ctx, width * 0.3, 46, Math.min(230, width * 0.36), '#C97B8D', '#F8DCE2');
    drawTulipClusterCanvas(ctx, 74, height - 94, '#B8243E', '#4D6644', 108);
    drawHeart(ctx, width - 34, height * 0.34, 14, '#FFFFFF');
  }

  if (frame.decoration === 'coquette-teddy') {
    ctx.save();
    ctx.fillStyle = '#EBD9C8';
    ctx.strokeStyle = '#B8967B';
    ctx.lineWidth = 2;
    roundedRectPath(ctx, width - 190, 26, 150, 38, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#6E483C';
    ctx.font = '700 22px "Caveat", cursive';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Good Vibes ♡', width - 115, 45);
    ctx.restore();
    drawCoquetteBowCanvas(ctx, width / 2, height - 48, 130, '#EBB4C1', '#A86B74');
    drawHeart(ctx, 32, height * 0.28, 13, '#C7657A');
    drawHeart(ctx, 32, height * 0.62, 13, '#C7657A');
  }

  if (frame.decoration === 'coquette-sky-cloud') {
    drawCoquetteBowCanvas(ctx, width / 2, 44, Math.min(240, width * 0.38), '#AABCE3', '#5F76A8');
    drawSparkle(ctx, 42, height * 0.3, 12, '#FFFFFF');
    drawSparkle(ctx, width - 42, height * 0.56, 14, '#FFFFFF');
    drawCoquetteBowCanvas(ctx, 90, height - 76, 120, '#BDD0F2', '#5F76A8');
  }

  // Retro checkered top/bottom band
  if (frame.decoration === 'retro-checker') {
    const sq = 18;
    const cols = Math.ceil(width / sq);
    ctx.save();
    ctx.fillStyle = accent;
    ctx.globalAlpha = 0.26;
    for (let c = 0; c < cols; c++) {
      if (c % 2 === 0) {
        ctx.fillRect(c * sq, 0, sq, sq);
        ctx.fillRect(c * sq, height - sq, sq, sq);
      } else {
        ctx.fillRect(c * sq, sq, sq, sq);
        ctx.fillRect(c * sq, height - sq * 2, sq, sq);
      }
    }
    ctx.restore();
  }

  // Vintage 35mm film sprocket holes
  if (frame.decoration === 'film-sprockets') {
    ctx.save();
    ctx.fillStyle = 'rgba(255, 249, 242, 0.28)';
    if (borderColor === '#D6C2AA' || borderColor === '#C5D0BE') {
      ctx.fillStyle = 'rgba(67, 50, 46, 0.16)';
    }
    const holeW = 16;
    const holeH = 24;
    for (let y = 32; y < height - 32; y += 54) {
      roundedRectPath(ctx, 14, y, holeW, holeH, 4);
      ctx.fill();
      roundedRectPath(ctx, width - 30, y, holeW, holeH, 4);
      ctx.fill();
    }
    ctx.restore();
  }

  // Decorative outer hairline borders
  if (frame.outerBorderStyle === 'solid') {
    ctx.save();
    ctx.strokeStyle = borderColor;
    ctx.lineWidth = 4;
    ctx.strokeRect(14, 14, width - 28, height - 28);
    ctx.restore();
  } else if (frame.outerBorderStyle === 'double') {
    ctx.save();
    ctx.strokeStyle = borderColor;
    ctx.lineWidth = 2.5;
    ctx.strokeRect(14, 14, width - 28, height - 28);
    ctx.lineWidth = 1.5;
    ctx.strokeRect(24, 24, width - 48, height - 48);
    ctx.restore();
  } else if (frame.outerBorderStyle === 'dashed') {
    ctx.save();
    ctx.strokeStyle = borderColor;
    ctx.lineWidth = 2.5;
    ctx.setLineDash([10, 8]);
    ctx.strokeRect(18, 18, width - 36, height - 36);
    ctx.restore();
  }

  // Corner motifs
  if (frame.decoration === 'hearts') {
    drawHeart(ctx, 48, 44, 18, accent);
    drawHeart(ctx, width - 48, 44, 14, accent);
    drawHeart(ctx, 56, height - 56, 16, accent);
    drawHeart(ctx, width - 56, height - 52, 20, accent);
  } else if (frame.decoration === 'sparkles' || frame.decoration === 'lavender-clouds') {
    drawSparkle(ctx, 48, 42, 14, accent);
    drawSparkle(ctx, width - 54, 48, 11, accent);
    drawSparkle(ctx, 52, height - 62, 12, accent);
    drawSparkle(ctx, width - 48, height - 56, 16, accent);
  } else if (frame.decoration === 'ribbons') {
    drawBow(ctx, width / 2, 34, 24, accent);
    drawBow(ctx, 58, height - 58, 18, accent);
    drawBow(ctx, width - 58, height - 58, 18, accent);
  } else if (frame.decoration === 'daisy') {
    drawDaisy(ctx, 52, 46, 18, '#F2CF78');
    drawDaisy(ctx, width - 54, height - 62, 20, '#F2CF78');
    drawDaisy(ctx, 56, height - 58, 14, '#F2CF78');
  } else if (frame.decoration === 'bunny') {
    drawBunnyHead(ctx, 56, 48, 22, accent);
    drawHeart(ctx, width - 48, 44, 13, accent);
    drawBunnyHead(ctx, width - 58, height - 56, 22, accent);
  } else if (frame.decoration === 'birthday') {
    const confettiColors = ['#E58FB0', '#F2C97D', '#B8A3DC', '#8CBCE6'];
    for (let i = 0; i < 24; i++) {
      const cx = 36 + ((i * 197) % (width - 72));
      const cy = i % 2 === 0 ? 18 + (i * 13) % 40 : height - 22 - ((i * 17) % 86);
      ctx.save();
      ctx.fillStyle = confettiColors[i % confettiColors.length];
      ctx.globalAlpha = 0.65;
      ctx.beginPath();
      ctx.arc(cx, cy, 3.5 + (i % 3), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  } else if (frame.decoration === 'anniversary') {
    drawSparkle(ctx, width / 2 - 120, height - 54, 8, accent);
    drawSparkle(ctx, width / 2 + 120, height - 54, 8, accent);
  }
}

export async function renderCompositionToCanvas(options: RenderCompositionOptions): Promise<HTMLCanvasElement> {
  const { frameId, frameVariantId, config, photos, globalAdjustment, stickers, textOverlays, scale = 1.5 } = options;
  const frame = getFrameById(frameId);
  const variant = getFrameVariant(frame, frameVariantId);
  const layout = getLayoutById(config.layoutId);

  const hasImageFrame = Boolean(frame.backgroundImageUrl || frame.overlayImageUrl);
  const useExactFrame = Boolean(hasImageFrame && frame.exactSlots);
  const width = useExactFrame && frame.fixedAspect ? frame.fixedAspect.width : config.canvasWidth;
  const height = useExactFrame && frame.fixedAspect ? frame.fixedAspect.height : config.canvasHeight;

  const canvas = document.createElement('canvas');
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);

  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');
  ctx.scale(scale, scale);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  const bgColor = config.bgColor || variant.bgColor;
  // Fill background (with full gingham plaid for Vintage Check, Cherry Gingham & Sky Blue Check)
  if (
    frame.decoration === 'gingham-dried-flower' ||
    frame.decoration === 'coquette-cherry-gingham' ||
    frame.decoration === 'sky-check'
  ) {
    drawGinghamPattern(ctx, bgColor, variant.accentColor, width, height);
  } else {
    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, width, height);
  }

  // Exact uploaded PNG background frame when present
  if (frame.backgroundImageUrl) {
    try {
      const bgImg = await loadImage(frame.backgroundImageUrl);
      ctx.drawImage(bgImg, 0, 0, width, height);
    } catch {
      // fall back to solid bgColor if asset fails to load
    }
  }

  // Inner ticket/paper backdrop behind photo slots
  if (!hasImageFrame) {
    if (frame.decoration === 'theater-show') {
      ctx.fillStyle = '#FDF6EC';
      ctx.fillRect(width * 0.055, height * 0.018, width * 0.89, height * 0.964);
      ctx.strokeStyle = variant.accentColor;
      ctx.lineWidth = 2.5;
      ctx.strokeRect(width * 0.055, height * 0.018, width * 0.89, height * 0.964);
      ctx.save();
      ctx.globalAlpha = 0.72;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(width * 0.072, height * 0.025, width * 0.856, height * 0.95);
      ctx.restore();
    } else if (frame.decoration === 'moment-ticket') {
      roundedRectPath(ctx, width * 0.052, height * 0.034, width * 0.896, height * 0.938, 22);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
    }
  }

  const isCustomTicket = isCustomFullFrame(frame);

  // Legacy decorative background elements (skipped for new ticket/film/image/classic/cute-overlay frames)
  const isCuteOverlayFrame =
    frame.decoration === 'strawberry-milk' ||
    frame.decoration === 'coquette-ribbon' ||
    frame.decoration === 'lavender-cloud' ||
    frame.decoration === 'butter-daisy' ||
    frame.decoration === 'matcha-teddy' ||
    frame.decoration === 'sky-check';
  if (
    !isCustomTicket &&
    frame.decoration !== 'custom' &&
    frame.decoration !== 'pure-white' &&
    frame.decoration !== 'no-frame' &&
    !isCuteOverlayFrame
  ) {
    drawFrameDecorations(ctx, frame, variant.accentColor, variant.borderColor, width, height);
  }

  // Compute exact photo inner area
  const padPct = useExactFrame ? { top: 0, right: 0, bottom: 0, left: 0 } : getFramePaddingPct(frame, layout);
  const innerX = (padPct.left / 100) * width;
  const innerY = (padPct.top / 100) * height;
  const innerW = width * (1 - (padPct.left + padPct.right) / 100);
  const innerH = height * (1 - (padPct.top + padPct.bottom) / 100);

  const slots = useExactFrame ? frame.exactSlots! : config.customSlots.length > 0 ? config.customSlots : layout.defaultSlots;

  // Load images in parallel
  const loadedImages = await Promise.all(
    slots.map(async (_, idx) => {
      const photo = photos[idx];
      if (!photo?.dataUrl) return null;
      try {
        return await loadImage(photo.dataUrl);
      } catch {
        return null;
      }
    })
  );

  // Draw each slot
  slots.forEach((slot, idx) => {
    const gapAdjust = useExactFrame ? 0 : config.gap * 0.15;
    const sx = innerX + slot.x * innerW + gapAdjust * 0.5;
    const sy = innerY + slot.y * innerH + gapAdjust * 0.5;
    const sw = Math.max(20, slot.w * innerW - gapAdjust);
    const sh = Math.max(20, slot.h * innerH - gapAdjust);
    const cx = sx + sw / 2;
    const cy = sy + sh / 2;
    const img = loadedImages[idx];
    const photoAdj: PhotoAdjustment = {
      ...DEFAULT_ADJUSTMENT,
      ...globalAdjustment,
      ...(photos[idx]?.adjustment ?? {}),
    };

    ctx.save();
    ctx.translate(cx, cy);
    if (slot.rotate) {
      ctx.rotate((slot.rotate * Math.PI) / 180);
    }

    // Subtle polaroid drop shadow for freestyle layout
    if (layout.kind === 'freestyle' && !useExactFrame) {
      ctx.save();
      ctx.shadowColor = 'rgba(67, 50, 46, 0.18)';
      ctx.shadowBlur = 18;
      ctx.shadowOffsetY = 8;
      ctx.fillStyle = '#FFFFFF';
      roundedRectPath(ctx, -sw / 2 - 8, -sh / 2 - 8, sw + 16, sh + 28, config.cornerRadius + 4);
      ctx.fill();
      ctx.restore();
    }

    // Slot clipping path with slight bleed so transparent overlay frames never reveal a 1px white seam
    const bleed = frame.overlayImageUrl ? 3 : useExactFrame ? 1.5 : 0.75;
    const effectiveRadius = useExactFrame
      ? 0
      : frame.alternatingShapes && idx % 2 === 1
      ? Math.min(sw, sh) * 0.24
      : config.cornerRadius;
    roundedRectPath(ctx, -sw / 2 - bleed, -sh / 2 - bleed, sw + bleed * 2, sh + bleed * 2, effectiveRadius);
    ctx.save();
    ctx.clip();

    if (img) {
      const effectiveGrayscale = frame.forceGrayscale ? 100 : photoAdj.grayscale;
      const effectiveContrast = frame.forceGrayscale ? Math.max(108, photoAdj.contrast) : photoAdj.contrast;
      const smooth = photoAdj.smooth ?? 0;
      const blurVal = smooth > 0 ? (smooth / 100) * 1.8 : 0;
      const brightnessBoost = smooth > 0 ? 1 + (smooth / 100) * 0.04 : 1;
      const contrastAdj = smooth > 0 ? 1 - (smooth / 100) * 0.06 : 1;
      let filterStr = `brightness(${photoAdj.brightness * brightnessBoost}%) contrast(${effectiveContrast * contrastAdj}%) saturate(${photoAdj.saturation}%) grayscale(${effectiveGrayscale}%) sepia(${photoAdj.sepia}%)`;
      if (blurVal > 0.1) {
        filterStr += ` blur(${blurVal.toFixed(2)}px)`;
      }
      ctx.filter = filterStr;
      const targetW = sw + bleed * 2;
      const targetH = sh + bleed * 2;
      const imgRatio = img.naturalWidth / img.naturalHeight;
      const slotRatio = targetW / targetH;
      let drawW = targetW;
      let drawH = targetH;
      if (imgRatio > slotRatio) {
        drawH = targetH;
        drawW = targetH * imgRatio;
      } else {
        drawW = targetW;
        drawH = targetW / imgRatio;
      }
      ctx.save();
      ctx.translate((photoAdj.offsetX / 100) * sw, (photoAdj.offsetY / 100) * sh);
      ctx.rotate((photoAdj.rotation * Math.PI) / 180);
      ctx.scale(photoAdj.zoom, photoAdj.zoom);
      ctx.drawImage(img, -drawW / 2 - 1, -drawH / 2 - 1, drawW + 2, drawH + 2);
      ctx.restore();
      ctx.filter = 'none';

      if (photoAdj.tintColor) {
        ctx.fillStyle = photoAdj.tintColor;
        ctx.fillRect(-sw / 2 - bleed, -sh / 2 - bleed, sw + bleed * 2, sh + bleed * 2);
      }
      const vignette = photoAdj.vignette ?? 0;
      if (vignette > 0) {
        const radiusOuter = Math.max(sw, sh) * 0.72;
        const grad = ctx.createRadialGradient(0, 0, radiusOuter * 0.42, 0, 0, radiusOuter);
        grad.addColorStop(0, 'rgba(20, 12, 12, 0)');
        grad.addColorStop(1, `rgba(20, 12, 12, ${(vignette / 100) * 0.65})`);
        ctx.fillStyle = grad;
        ctx.fillRect(-sw / 2 - bleed, -sh / 2 - bleed, sw + bleed * 2, sh + bleed * 2);
      }
      const grain = photoAdj.grain ?? 0;
      if (grain > 0) {
        ctx.save();
        const dotCount = Math.round(((sw * sh) / 240) * (grain / 100));
        const alpha = Math.min(0.22, (grain / 100) * 0.24);
        for (let gIdx = 0; gIdx < dotCount; gIdx++) {
          const rx = ((Math.sin(gIdx * 12.9898 + idx * 78.233) * 43758.5453) % 1 + 1) % 1;
          const ry = ((Math.sin(gIdx * 93.9898 + idx * 19.133) * 28471.3127) % 1 + 1) % 1;
          ctx.fillStyle = gIdx % 2 === 0 ? `rgba(255,255,255,${alpha})` : `rgba(28,18,16,${alpha})`;
          ctx.fillRect(-sw / 2 + rx * sw, -sh / 2 + ry * sh, 1.5, 1.5);
        }
        ctx.restore();
      }
    } else {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
      ctx.fillRect(-sw / 2, -sh / 2, sw, sh);
      ctx.fillStyle = variant.subTextColor;
      ctx.font = '500 20px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`Photo ${idx + 1}`, 0, 0);
    }

    ctx.restore();

    // Slot border
    if (config.borderWidth > 0) {
      roundedRectPath(ctx, -sw / 2, -sh / 2, sw, sh, config.cornerRadius);
      ctx.strokeStyle = config.borderColor || variant.borderColor;
      ctx.lineWidth = config.borderWidth;
      ctx.stroke();
    }

    ctx.restore();
  });

  // Exact transparent-cutout overlay PNG rendered crisply over user photos (flowers/hearts/filigree/polaroid)
  if (frame.overlayImageUrl) {
    try {
      const overlayImg = await loadImage(frame.overlayImageUrl);
      ctx.drawImage(overlayImg, 0, 0, width, height);
    } catch {
      // skip if overlay fails to load
    }
  }

  // Special Ticket & Film Overlays (drawn crisply over margins)
  if (frame.decoration === 'theater-show') {
    const accent = variant.accentColor;
    const now = new Date();
    const dayStr = now.toLocaleDateString('en-US', { weekday: 'long' });
    const dateStr = now.toLocaleDateString('en-GB', { day: '2-digit', month: 'long' });
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');

    // Left & right scalloped cutouts matching burgundy outer border
    const notchCount = 24;
    const startY = height * 0.055;
    const endY = height * 0.945;
    ctx.fillStyle = bgColor;
    for (let i = 0; i < notchCount; i++) {
      const ny = startY + (i / (notchCount - 1)) * (endY - startY);
      ctx.beginPath();
      ctx.arc(width * 0.055, ny, width * 0.021, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(width * 0.945, ny, width * 0.021, 0, Math.PI * 2);
      ctx.fill();
    }
    // Corner concave cutouts
    const cornerR = width * 0.048;
    [
      [width * 0.055, height * 0.018],
      [width * 0.945, height * 0.018],
      [width * 0.055, height * 0.982],
      [width * 0.945, height * 0.982],
    ].forEach(([cx, cy]) => {
      ctx.beginPath();
      ctx.arc(cx, cy, cornerR, 0, Math.PI * 2);
      ctx.fill();
    });

    // Top stars & italic Theater Show heading
    ctx.save();
    ctx.fillStyle = accent;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `700 ${Math.round(width * 0.036)}px "Fraunces", Georgia, serif`;
    ctx.fillText('★', width * 0.5, height * 0.047);
    ctx.font = `700 ${Math.round(width * 0.024)}px "Fraunces", Georgia, serif`;
    ctx.fillText('★', width * 0.445, height * 0.05);
    ctx.fillText('★', width * 0.555, height * 0.05);

    ctx.font = `italic 600 ${Math.round(width * 0.095)}px "Fraunces", Georgia, serif`;
    ctx.fillText('Theater Show', width * 0.5, height * 0.088);

    // Metadata grid box
    const bx = width * 0.098;
    const bw = width * 0.804;
    const byTop = height * 0.118;
    const byBot = height * 0.172;
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(bx, byTop);
    ctx.lineTo(bx + bw, byTop);
    ctx.moveTo(bx, byBot);
    ctx.lineTo(bx + bw, byBot);
    const col1X = bx + bw * 0.25;
    const col2X = bx + bw * 0.5;
    ctx.moveTo(col1X, byTop);
    ctx.lineTo(col1X, byBot);
    ctx.moveTo(col2X, byTop);
    ctx.lineTo(col2X, byBot);
    const midRightY = (byTop + byBot) / 2;
    ctx.moveTo(col2X, midRightY);
    ctx.lineTo(bx + bw, midRightY);
    ctx.stroke();

    ctx.font = `500 ${Math.round(width * 0.032)}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillText('Row', bx + bw * 0.125, byTop + (byBot - byTop) * 0.28);
    ctx.fillText('Show', bx + bw * 0.375, byTop + (byBot - byTop) * 0.28);
    ctx.fillText(`${dayStr}, ${dateStr}`, col2X + bw * 0.25, byTop + (byBot - byTop) * 0.26);

    ctx.font = `700 ${Math.round(width * 0.058)}px "Fraunces", Georgia, serif`;
    ctx.fillText('B2', bx + bw * 0.125, byTop + (byBot - byTop) * 0.7);
    ctx.fillText('02', bx + bw * 0.375, byTop + (byBot - byTop) * 0.7);
    ctx.font = `700 ${Math.round(width * 0.044)}px "Fraunces", Georgia, serif`;
    ctx.fillText(`${hh}.${mm}`, col2X + bw * 0.25, byTop + (byBot - byTop) * 0.75);

    // Bottom ruled tagline & senéa. wordmark
    const fTop = height * 0.896;
    const fBot = height * 0.916;
    ctx.beginPath();
    ctx.moveTo(bx, fTop);
    ctx.lineTo(bx + bw, fTop);
    ctx.moveTo(bx, fBot);
    ctx.lineTo(bx + bw, fBot);
    ctx.stroke();

    ctx.font = `500 ${Math.round(width * 0.025)}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillText('SAVE THE BEST MOMENT ★ SAVE THE BEST MOMENT', width * 0.5, (fTop + fBot) / 2);
    ctx.restore();
  } else if (frame.decoration === 'moment-ticket') {
    const accent = variant.accentColor;
    ctx.save();

    // Vertical barcode graphic
    const barcodePattern = [
      3, 1, 2, 1, 4, 1, 1, 2, 3, 1, 2, 2, 1, 3, 1, 1, 4, 2, 1, 2,
      1, 3, 2, 1, 1, 2, 4, 1, 2, 1, 3, 1, 2, 2, 1, 4, 1, 2, 1, 3,
      1, 2, 1, 1, 3, 2, 2, 1, 3, 1, 4, 1, 2, 1, 2, 3, 1, 1, 2, 2,
    ];
    const barTotal = barcodePattern.reduce((a, w, i) => a + w + (i % 2 === 0 ? 1 : 0.8), 0);
    const barStartX = width * 0.105;
    const barWidth = width * 0.79;
    const barY = height * 0.048;
    const barH = height * 0.062;
    let cursor = 0;
    ctx.fillStyle = '#181514';
    barcodePattern.forEach((w, idx) => {
      const px = barStartX + (cursor / barTotal) * barWidth;
      const pw = (w / barTotal) * barWidth;
      if (idx % 2 === 0) ctx.fillRect(px, barY, pw, barH);
      cursor += w + (idx % 2 === 0 ? 1 : 0.8);
    });

    // Side punch notches & dashed horizontal tear lines
    const upperY = height * 0.126;
    const lowerY = height * 0.848;
    ctx.fillStyle = bgColor;
    [upperY, lowerY].forEach((ny) => {
      ctx.beginPath();
      ctx.arc(width * 0.052, ny, width * 0.036, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(width * 0.948, ny, width * 0.036, 0, Math.PI * 2);
      ctx.fill();
    });
    // Bottom center notch
    ctx.beginPath();
    ctx.arc(width * 0.5, height * 0.972, width * 0.042, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = accent;
    ctx.lineWidth = 2.5;
    ctx.setLineDash([12, 8]);
    ctx.beginPath();
    ctx.moveTo(width * 0.105, upperY);
    ctx.lineTo(width * 0.895, upperY);
    ctx.moveTo(width * 0.105, lowerY);
    ctx.lineTo(width * 0.895, lowerY);
    ctx.stroke();
    ctx.setLineDash([]);

    // Typewriter ticket metadata lines
    ctx.fillStyle = accent;
    ctx.textAlign = 'left';
    ctx.font = `500 ${Math.round(width * 0.034)}px "Courier New", monospace`;
    ctx.fillText('Valid: For Every Moment', width * 0.105, height * 0.888);
    ctx.fillText('Time : Happiness', width * 0.105, height * 0.918);

    // Sparkling stars bottom right
    drawSparkle(ctx, width * 0.82, height * 0.918, width * 0.04, accent);
    drawSparkle(ctx, width * 0.77, height * 0.944, width * 0.022, accent);
    drawSparkle(ctx, width * 0.86, height * 0.948, width * 0.016, accent);
    ctx.restore();
  } else if (frame.decoration === 'timecode-film') {
    ctx.save();
    ctx.fillStyle = variant.textColor;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `600 ${Math.round(width * 0.034)}px "Courier New", monospace`;
    const stamps = 5;
    for (let i = 0; i < stamps; i++) {
      const sy = height * (0.1 + (i / (stamps - 1)) * 0.72);
      ctx.save();
      ctx.translate(width * 0.055, sy);
      ctx.rotate(Math.PI / 2);
      ctx.fillText('14 02 00', 0, 0);
      ctx.restore();
      ctx.save();
      ctx.translate(width * 0.945, sy);
      ctx.rotate(Math.PI / 2);
      ctx.fillText('14 02 00', 0, 0);
      ctx.restore();
    }
    ctx.restore();
  } else if (frame.decoration === 'super-react') {
    const accent = variant.accentColor;
    ctx.save();
    // Top reaction pill
    const px = width * 0.055;
    const pw = width * 0.89;
    const py = height * 0.018;
    const ph = height * 0.062;
    roundedRectPath(ctx, px, py, pw, ph, ph / 2);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.strokeStyle = '#EAEAEA';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#555555';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `500 ${Math.round(width * 0.028)}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillText('Tap and hold to super react', width * 0.5, py + ph * 0.3);

    const emojis = ['♡', '🫧', '🎀', '🍥', '💿', '🍡', '+'];
    ctx.font = `500 ${Math.round(width * 0.052)}px "Plus Jakarta Sans", sans-serif`;
    emojis.forEach((em, idx) => {
      const ex = px + pw * (0.09 + (idx / (emojis.length - 1)) * 0.82);
      ctx.fillStyle = idx === 0 ? '#DCDCDC' : '#555555';
      ctx.fillText(em, ex, py + ph * 0.68);
    });

    // Bottom left minimal line camera icon (no watermark)
    const camCx = width * 0.24;
    const camCy = height * 0.91;
    const cw = width * 0.14;
    const ch = cw * 0.68;
    ctx.strokeStyle = accent;
    ctx.lineWidth = Math.max(2.5, width * 0.0055);
    ctx.lineJoin = 'round';
    roundedRectPath(ctx, camCx - cw / 2, camCy - ch / 2, cw, ch, 12);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(camCx - cw * 0.24, camCy - ch / 2);
    ctx.lineTo(camCx - cw * 0.16, camCy - ch * 0.72);
    ctx.lineTo(camCx + cw * 0.16, camCy - ch * 0.72);
    ctx.lineTo(camCx + cw * 0.24, camCy - ch / 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(camCx, camCy + ch * 0.03, ch * 0.28, 0, Math.PI * 2);
    ctx.stroke();

    // Bottom right DM menu card
    const mx = width * 0.505;
    const mw = width * 0.44;
    const my = height * 0.835;
    const mh = height * 0.145;
    roundedRectPath(ctx, mx, my, mw, mh, 18);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.strokeStyle = '#EAEAEA';
    ctx.lineWidth = 2;
    ctx.stroke();

    const rows = [
      { label: '1:22 AM', icon: '', color: '#8E8E8E' },
      { label: 'Reply', icon: '↩', color: '#222222' },
      { label: 'Save', icon: '↓', color: '#222222' },
      { label: 'Forward', icon: '➤', color: '#222222' },
      { label: 'Unsend', icon: '⊘', color: '#C61D3B' },
    ];
    const rowH = mh / rows.length;
    ctx.font = `500 ${Math.round(width * 0.032)}px "Plus Jakarta Sans", sans-serif`;
    rows.forEach((row, i) => {
      const ry = my + rowH * i + rowH / 2;
      if (i > 0) {
        ctx.strokeStyle = '#F1F1F1';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(mx, my + rowH * i);
        ctx.lineTo(mx + mw, my + rowH * i);
        ctx.stroke();
      }
      ctx.fillStyle = row.color;
      ctx.textAlign = 'left';
      ctx.fillText(row.label, mx + 22, ry);
      if (row.icon) {
        ctx.textAlign = 'right';
        ctx.fillText(row.icon, mx + mw - 22, ry);
      }
    });
    ctx.restore();
  } else if (layout.textZone && !hasImageFrame && !isCustomTicket) {
    // Optional user-entered caption & date stamp (no default senéa watermark)
    const tz = layout.textZone;
    const zx = tz.x * width;
    const zy = tz.y * height;
    const zw = tz.w * width;
    const zh = tz.h * height;
    const zcx = zx + zw / 2;
    const zcy = zy + zh / 2;
    const caption = config.customCaption.trim();
    const dateStr = formatStudioDate(new Date(), frame.dateFormat);

    if (caption || config.showDateStamp) {
      ctx.save();
      ctx.textBaseline = 'middle';

      if (tz.compact) {
        if (caption) {
          ctx.textAlign = 'left';
          ctx.fillStyle = variant.textColor;
          ctx.font = `700 ${Math.round(Math.min(zh * 0.42, 54))}px "Caveat", cursive`;
          ctx.fillText(caption, zx + 20, zcy);
        }

        if (config.showDateStamp) {
          ctx.textAlign = caption ? 'right' : 'center';
          ctx.fillStyle = variant.subTextColor;
          ctx.font = `500 ${Math.round(Math.min(zh * 0.18, 24))}px "Plus Jakarta Sans", sans-serif`;
          ctx.fillText(dateStr, caption ? zx + zw - 20 : zcx, zcy);
        }
      } else {
        ctx.textAlign = 'center';
        const titleSize = Math.round(Math.min(zw * 0.16, zh * 0.34, 86));
        if (caption) {
          ctx.fillStyle = variant.textColor;
          ctx.font = `700 ${titleSize}px "Caveat", cursive`;
          ctx.fillText(caption, zcx, config.showDateStamp ? zcy - titleSize * 0.2 : zcy);
        }

        if (config.showDateStamp) {
          ctx.fillStyle = variant.subTextColor;
          ctx.font = `500 ${Math.round(Math.min(titleSize * 0.36, 26))}px "Plus Jakarta Sans", sans-serif`;
          ctx.fillText(dateStr, zcx, caption ? zcy + titleSize * 0.36 : zcy);
        }
      }

      if (layout.id === 'layout-j' && config.showDateStamp) {
        ctx.globalAlpha = 0.9;
        ctx.textAlign = 'center';
        ctx.fillStyle = variant.subTextColor;
        ctx.font = '500 26px "Plus Jakarta Sans", sans-serif';
        ctx.fillText(dateStr, width / 2, height * 0.915);
      }
      ctx.restore();
    }
  }

  // Cute aesthetic vector overlays (drawn over slots & margins to match FrameArtworkOverlay)
  if (isCuteOverlayFrame) {
    const accent = variant.accentColor;
    const border = variant.borderColor;
    const minSide = Math.min(width, height);
    ctx.save();

    if (frame.decoration === 'strawberry-milk') {
      ctx.strokeStyle = border;
      ctx.lineWidth = Math.max(2, minSide * 0.004);
      roundedRectPath(ctx, width * 0.02, height * 0.02, width * 0.96, height * 0.96, 18);
      ctx.stroke();
      ctx.setLineDash([8, 6]);
      ctx.lineWidth = Math.max(1.5, minSide * 0.0025);
      roundedRectPath(ctx, width * 0.034, height * 0.034, width * 0.932, height * 0.932, 14);
      ctx.stroke();
      ctx.setLineDash([]);

      const drawBerry = (bx: number, by: number, size: number, rot: number) => {
        ctx.save();
        ctx.translate(bx, by);
        ctx.rotate(rot);
        ctx.scale(size / 36, size / 36);
        ctx.fillStyle = accent;
        ctx.beginPath();
        ctx.moveTo(0, -8);
        ctx.bezierCurveTo(-11, -8, -14, 1, -11, 9);
        ctx.bezierCurveTo(-8, 16, -2, 20, 0, 20);
        ctx.bezierCurveTo(2, 20, 8, 16, 11, 9);
        ctx.bezierCurveTo(14, 1, 11, -8, 0, -8);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#6D9B63';
        ctx.beginPath();
        ctx.moveTo(0, -8);
        ctx.quadraticCurveTo(-8, -16, -11, -12);
        ctx.quadraticCurveTo(-6, -8, 0, -8);
        ctx.moveTo(0, -8);
        ctx.quadraticCurveTo(8, -16, 11, -12);
        ctx.quadraticCurveTo(6, -8, 0, -8);
        ctx.fill();
        ctx.fillStyle = '#FFF3E0';
        [[-5, 2], [4, 1], [0, 7], [-5, 10], [5, 9], [0, 14]].forEach(([sx, sy]) => {
          ctx.beginPath();
          ctx.arc(sx, sy, 1.4, 0, Math.PI * 2);
          ctx.fill();
        });
        ctx.restore();
      };
      const bSize = Math.max(32, minSide * 0.085);
      drawBerry(width * 0.06, height * 0.045, bSize, -0.2);
      drawBerry(width * 0.94, height * 0.94, bSize, 0.2);
      drawHeart(ctx, width * 0.94, height * 0.045, Math.max(10, minSide * 0.02), accent);
      drawHeart(ctx, width * 0.06, height * 0.945, Math.max(10, minSide * 0.02), accent);
    } else if (frame.decoration === 'coquette-ribbon') {
      ctx.strokeStyle = border;
      ctx.lineWidth = Math.max(2, minSide * 0.0035);
      roundedRectPath(ctx, width * 0.026, height * 0.026, width * 0.948, height * 0.948, 12);
      ctx.stroke();
      drawCoquetteBowCanvas(ctx, width * 0.5, height * 0.036, Math.max(96, width * 0.28), accent, '#FFFFFF');
      drawSparkle(ctx, width * 0.065, height * 0.055, Math.max(8, minSide * 0.018), accent);
      drawSparkle(ctx, width * 0.935, height * 0.055, Math.max(8, minSide * 0.018), accent);
      drawHeart(ctx, width * 0.065, height * 0.945, Math.max(9, minSide * 0.018), accent);
      drawHeart(ctx, width * 0.935, height * 0.945, Math.max(9, minSide * 0.018), accent);
    } else if (frame.decoration === 'lavender-cloud') {
      const drawCloud = (cx: number, cy: number, cw: number) => {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.scale(cw / 80, cw / 80);
        ctx.fillStyle = 'rgba(255,255,255,0.94)';
        ctx.beginPath();
        ctx.moveTo(-22, 16);
        ctx.lineTo(22, 16);
        ctx.bezierCurveTo(32, 16, 36, 9, 34, 2);
        ctx.bezierCurveTo(32, -5, 26, -8, 20, -7);
        ctx.bezierCurveTo(17, -15, 9, -20, 0, -19);
        ctx.bezierCurveTo(-9, -18, -16, -12, -17, -4);
        ctx.bezierCurveTo(-26, -4, -34, 2, -32, 10);
        ctx.bezierCurveTo(-30, 14, -26, 16, -22, 16);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      };
      drawCloud(width * 0.09, height * 0.036, Math.max(80, width * 0.22));
      drawCloud(width * 0.9, height * 0.945, Math.max(92, width * 0.26));
      drawCloud(width * 0.96, height * 0.48, Math.max(58, width * 0.14));
      ctx.fillStyle = accent;
      ctx.font = `600 ${Math.round(Math.max(20, minSide * 0.048))}px "Plus Jakarta Sans", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('☾', width * 0.92, height * 0.045);
      drawSparkle(ctx, width * 0.055, height * 0.26, Math.max(8, minSide * 0.018), '#FFFFFF');
      drawSparkle(ctx, width * 0.065, height * 0.935, Math.max(10, minSide * 0.02), accent);
    } else if (frame.decoration === 'butter-daisy') {
      ctx.strokeStyle = border;
      ctx.lineWidth = Math.max(2, minSide * 0.004);
      ctx.setLineDash([4, 8]);
      roundedRectPath(ctx, width * 0.024, height * 0.024, width * 0.952, height * 0.952, 18);
      ctx.stroke();
      ctx.setLineDash([]);
      const dBig = Math.max(18, minSide * 0.044);
      const dSm = Math.max(14, minSide * 0.033);
      drawDaisy(ctx, width * 0.065, height * 0.042, dBig, accent);
      drawDaisy(ctx, width * 0.935, height * 0.045, dSm, accent);
      drawDaisy(ctx, width * 0.065, height * 0.945, dSm, accent);
      drawDaisy(ctx, width * 0.935, height * 0.942, dBig, accent);
    } else if (frame.decoration === 'matcha-teddy') {
      ctx.strokeStyle = border;
      ctx.lineWidth = Math.max(1.8, minSide * 0.003);
      roundedRectPath(ctx, width * 0.022, height * 0.022, width * 0.956, height * 0.956, 14);
      ctx.stroke();
      // Good Vibes sticker
      ctx.save();
      ctx.translate(width * 0.82, height * 0.04);
      ctx.rotate(-0.04);
      const sw = Math.max(116, width * 0.28);
      const sh = Math.max(28, sw * 0.24);
      ctx.fillStyle = '#FFFDF8';
      ctx.strokeStyle = border;
      ctx.lineWidth = 2;
      roundedRectPath(ctx, -sw / 2, -sh / 2, sw, sh, 6);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = variant.textColor;
      ctx.font = `700 ${Math.round(sh * 0.62)}px "Caveat", cursive`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('Good Vibes ♡', 0, 1);
      ctx.restore();
      // Cute teddy bear
      const tx = width * 0.91;
      const ty = height * 0.935;
      const ts = Math.max(36, minSide * 0.095) / 48;
      ctx.save();
      ctx.translate(tx, ty);
      ctx.scale(ts, ts);
      ctx.fillStyle = '#C9A27E';
      ctx.strokeStyle = '#7A5A42';
      ctx.lineWidth = 2;
      [[-11, -13], [11, -13]].forEach(([ex, ey]) => {
        ctx.beginPath();
        ctx.arc(ex, ey, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#EBD3BC';
        ctx.beginPath();
        ctx.arc(ex, ey, 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#C9A27E';
      });
      ctx.beginPath();
      ctx.ellipse(0, 0, 16, 14, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#F2E2D0';
      ctx.beginPath();
      ctx.ellipse(0, 4, 6.5, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#43322E';
      ctx.beginPath();
      ctx.arc(-6, -2, 2, 0, Math.PI * 2);
      ctx.arc(6, -2, 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(0, 2.2, 2.2, 1.6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      drawHeart(ctx, width * 0.06, height * 0.945, Math.max(10, minSide * 0.02), accent);
    } else if (frame.decoration === 'sky-check') {
      drawCoquetteBowCanvas(ctx, width * 0.5, height * 0.036, Math.max(96, width * 0.28), '#FFFFFF', border);
      drawSparkle(ctx, width * 0.065, height * 0.05, Math.max(9, minSide * 0.02), '#FFFFFF');
      drawSparkle(ctx, width * 0.935, height * 0.05, Math.max(9, minSide * 0.02), '#FFFFFF');
      drawHeart(ctx, width * 0.065, height * 0.945, Math.max(9, minSide * 0.018), variant.textColor);
      drawHeart(ctx, width * 0.935, height * 0.945, Math.max(9, minSide * 0.018), variant.textColor);
    }

    ctx.restore();
  }

  // Placed stickers
  for (const placed of stickers) {
    const def = getStickerById(placed.stickerId);
    if (!def) continue;
    const px = placed.x * width;
    const py = placed.y * height;

    ctx.save();
    ctx.translate(px, py);
    ctx.rotate((placed.rotation * Math.PI) / 180);

    if (def.kind === 'svg' && def.svgMarkup) {
      try {
        const img = await loadImage(buildStickerDataUrl(def, placed.color));
        const size = 92 * placed.scale;
        ctx.drawImage(img, -size / 2, -size / 2, size, size);
      } catch {
        // skip failed SVG draw
      }
    } else if (def.kind === 'text' && def.text) {
      ctx.fillStyle = placed.color ?? def.color ?? variant.accentColor;
      ctx.font = `700 ${Math.round(36 * placed.scale)}px "Caveat", cursive`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(def.text, 0, 0);
    }
    ctx.restore();
  }

  // Custom text overlays
  for (const overlay of textOverlays) {
    ctx.save();
    ctx.translate(overlay.x * width, overlay.y * height);
    ctx.rotate((overlay.rotation * Math.PI) / 180);
    ctx.fillStyle = overlay.color;
    const fontSpec =
      overlay.font === 'Fraunces'
        ? `600 ${overlay.size}px "Fraunces", Georgia, serif`
        : overlay.font === 'Caveat'
        ? `700 ${overlay.size}px "Caveat", cursive`
        : `600 ${overlay.size}px "Plus Jakarta Sans", sans-serif`;
    ctx.font = fontSpec;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(overlay.text, 0, 0);
    ctx.restore();
  }

  return canvas;
}

export async function exportCompositionDataUrl(
  options: RenderCompositionOptions,
  format: 'png' | 'jpeg' = 'png',
  quality = 0.94
): Promise<string> {
  const canvas = await renderCompositionToCanvas({ ...options, scale: options.scale ?? 1.5 });
  return format === 'jpeg' ? canvas.toDataURL('image/jpeg', quality) : canvas.toDataURL('image/png');
}

export function triggerDownload(dataUrl: string, filename: string): void {
  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
