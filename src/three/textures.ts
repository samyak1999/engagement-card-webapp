import * as THREE from 'three';
import {
  ATTACHED_CARD_IMAGE_URL,
  isOriginalArtworkTextUnchanged,
  type InvitationData,
  type StationeryTheme,
} from '../types/invitation';

// Deterministic PRNG for consistent procedural paper/marble textures
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Cached loaded HTMLImageElements keyed by src
const imageCache = new Map<string, HTMLImageElement>();

export function loadCardImage(url: string): Promise<HTMLImageElement> {
  const cached = imageCache.get(url);
  if (cached && cached.complete && cached.naturalWidth > 0) {
    return Promise.resolve(cached);
  }
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      imageCache.set(url, img);
      resolve(img);
    };
    img.onerror = (err) => reject(err);
    img.src = url;
  });
}

/**
 * Generates a tileable silk-cotton paper bump map (linear data texture).
 */
export function createCottonPaperBumpTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const rand = mulberry32(104729);
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, size, size);

  const imgData = ctx.getImageData(0, 0, size, size);
  const data = imgData.data;
  for (let i = 0; i < size * size; i++) {
    const n = (rand() - 0.5) * 24;
    const v = Math.max(0, Math.min(255, 128 + n));
    const idx = i * 4;
    data[idx] = v;
    data[idx + 1] = v;
    data[idx + 2] = v;
    data[idx + 3] = 255;
  }
  ctx.putImageData(imgData, 0, 0);

  // Fine woven silk-linen micro-fibers
  ctx.lineWidth = 0.8;
  for (let i = 0; i < 650; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const len = 6 + rand() * 18;
    const ang = rand() * Math.PI * 2;
    ctx.strokeStyle = rand() > 0.5 ? 'rgba(210,210,210,0.16)' : 'rgba(65,65,65,0.14)';
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2.5, 2.5);
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates a luxury veined obsidian/amethyst or travertine marble studio desk texture.
 */
export function createStudioMarbleTextures(
  theme: StationeryTheme,
  maxAnisotropy: number,
): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const size = 512;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const ctx = colorCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;

  const rand = mulberry32(8821);
  ctx.fillStyle = theme.stoneColor;
  ctx.fillRect(0, 0, size, size);

  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  // Subtle organic mineral clouding
  for (let i = 0; i < 36; i++) {
    const cx = rand() * size;
    const cy = rand() * size;
    const r = 45 + rand() * 110;
    const grad = ctx.createRadialGradient(cx, cy, 4, cx, cy, r);
    const lightAlpha = theme.isDarkStudio ? 0.045 : 0.06;
    const darkAlpha = theme.isDarkStudio ? 0.07 : 0.04;
    if (rand() > 0.45) {
      grad.addColorStop(0, `rgba(255, 245, 232, ${lightAlpha})`);
      grad.addColorStop(1, 'rgba(255, 245, 232, 0)');
    } else {
      grad.addColorStop(0, `rgba(6, 4, 14, ${darkAlpha})`);
      grad.addColorStop(1, 'rgba(6, 4, 14, 0)');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }

  // Delicate gold-tinted architectural marble veins
  ctx.strokeStyle = theme.stoneVeinColor;
  bCtx.strokeStyle = 'rgba(100,100,100,0.28)';
  for (let v = 0; v < 14; v++) {
    let x = rand() * size;
    let y = rand() * size;
    ctx.lineWidth = 0.6 + rand() * 1.4;
    bCtx.lineWidth = ctx.lineWidth;
    ctx.beginPath();
    bCtx.beginPath();
    ctx.moveTo(x, y);
    bCtx.moveTo(x, y);
    let ang = rand() * Math.PI * 2;
    for (let s = 0; s < 14; s++) {
      ang += (rand() - 0.5) * 0.75;
      x += Math.cos(ang) * 26;
      y += Math.sin(ang) * 26;
      ctx.lineTo(x, y);
      bCtx.lineTo(x, y);
    }
    ctx.stroke();
    bCtx.stroke();
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(5, 5);
  map.anisotropy = maxAnisotropy;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(5, 5);
  bumpMap.anisotropy = maxAnisotropy;

  return { map, bumpMap };
}

/**
 * Soft radial contact shadow plane texture.
 */
export function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(
    size / 2,
    size / 2,
    size * 0.08,
    size / 2,
    size / 2,
    size * 0.49,
  );
  grad.addColorStop(0, 'rgba(6, 4, 12, 0.72)');
  grad.addColorStop(0.45, 'rgba(6, 4, 12, 0.36)');
  grad.addColorStop(0.76, 'rgba(6, 4, 12, 0.12)');
  grad.addColorStop(1, 'rgba(6, 4, 12, 0.0)');

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates an intricate botanical art-deco gold-foil inner envelope liner texture.
 */
export function createEnvelopeLinerTexture(
  theme: StationeryTheme,
  maxAnisotropy: number,
): { map: THREE.CanvasTexture; roughnessMap: THREE.CanvasTexture } {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const rCanvas = document.createElement('canvas');
  rCanvas.width = size;
  rCanvas.height = size;
  const rCtx = rCanvas.getContext('2d')!;

  ctx.fillStyle = theme.envelopeInsideColor;
  ctx.fillRect(0, 0, size, size);

  rCtx.fillStyle = 'rgb(215,215,215)';
  rCtx.fillRect(0, 0, size, size);

  const drawPattern = (
    targetCtx: CanvasRenderingContext2D,
    strokeColor: string,
    lineWidth: number,
  ) => {
    targetCtx.strokeStyle = strokeColor;
    targetCtx.lineWidth = lineWidth;

    const step = 128;
    for (let row = -1; row <= size / step + 1; row++) {
      for (let col = -1; col <= size / step + 1; col++) {
        const cx = col * step + (row % 2 === 0 ? 0 : step / 2);
        const cy = row * (step * 0.65);

        for (let r = 18; r <= 62; r += 14) {
          targetCtx.beginPath();
          targetCtx.arc(cx, cy, r, Math.PI * 1.12, Math.PI * 1.88);
          targetCtx.stroke();
        }

        for (let a = -3; a <= 3; a++) {
          const angle = -Math.PI / 2 + a * 0.19;
          targetCtx.beginPath();
          targetCtx.moveTo(cx + Math.cos(angle) * 18, cy + Math.sin(angle) * 18);
          targetCtx.lineTo(cx + Math.cos(angle) * 58, cy + Math.sin(angle) * 58);
          targetCtx.stroke();
        }

        targetCtx.beginPath();
        targetCtx.moveTo(cx, cy - 8);
        targetCtx.lineTo(cx + 5, cy - 2);
        targetCtx.lineTo(cx, cy + 4);
        targetCtx.lineTo(cx - 5, cy - 2);
        targetCtx.closePath();
        targetCtx.stroke();
      }
    }
  };

  drawPattern(ctx, theme.foilColor, 2.3);
  drawPattern(rCtx, 'rgb(48,48,48)', 3.2);

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = maxAnisotropy;

  const roughnessMap = new THREE.CanvasTexture(rCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.anisotropy = maxAnisotropy;

  return { map, roughnessMap };
}

/**
 * Generates custom embossed monogram color & bump maps for the 3D wax seal.
 */
export function createWaxSealMonogramTextures(
  monogram: string,
  theme: StationeryTheme,
  maxAnisotropy: number,
): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const size = 512;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const ctx = colorCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;

  const cx = size / 2;
  const cy = size / 2;

  const grad = ctx.createRadialGradient(cx, cy, 20, cx, cy, size * 0.48);
  grad.addColorStop(0, theme.waxColor);
  grad.addColorStop(0.76, theme.waxColor);
  grad.addColorStop(1, '#1a0c06');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  bCtx.fillStyle = '#5a5a5a';
  bCtx.fillRect(0, 0, size, size);

  const drawSealRelief = (target: CanvasRenderingContext2D, color: string, isBump: boolean) => {
    target.strokeStyle = color;
    target.fillStyle = color;

    target.lineWidth = isBump ? 10 : 7;
    target.beginPath();
    target.arc(cx, cy, 186, 0, Math.PI * 2);
    target.stroke();

    target.lineWidth = isBump ? 4 : 3;
    target.beginPath();
    target.arc(cx, cy, 166, 0, Math.PI * 2);
    target.stroke();

    for (let i = -3; i <= 3; i++) {
      if (i === 0) continue;
      const angle = Math.PI / 2 + i * 0.16;
      const lx = cx + Math.cos(angle) * 142;
      const ly = cy + Math.sin(angle) * 142;
      target.beginPath();
      target.ellipse(lx, ly, 10, 4.5, angle + Math.PI / 2, 0, Math.PI * 2);
      target.fill();
    }

    target.beginPath();
    target.moveTo(cx, cy - 152);
    target.lineTo(cx + 8, cy - 140);
    target.lineTo(cx, cy - 128);
    target.lineTo(cx - 8, cy - 140);
    target.closePath();
    target.fill();

    const cleanText = (monogram.trim() || 'S & A').slice(0, 9);
    const fontSize = cleanText.length > 5 ? 86 : 112;
    target.font = `600 ${fontSize}px "Cormorant Garamond", Georgia, serif`;
    target.textAlign = 'center';
    target.textBaseline = 'middle';
    target.fillText(cleanText, cx, cy + 4);
  };

  drawSealRelief(ctx, '#f2d99b', false);
  drawSealRelief(bCtx, '#ffffff', true);

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = maxAnisotropy;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.anisotropy = maxAnisotropy;

  return { map, bumpMap };
}

function drawFittedFont(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  baseSize: number,
  fontSpec: (size: number) => string,
  minSize = 24,
) {
  let size = baseSize;
  ctx.font = fontSpec(size);
  while (ctx.measureText(text).width > maxWidth && size > minSize) {
    size -= 2;
    ctx.font = fontSpec(size);
  }
  ctx.fillText(text, x, y);
}

function drawTrackedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  centerX: number,
  y: number,
  tracking: number,
  maxWidth?: number,
) {
  let activeTracking = tracking;
  const chars = Array.from(text);
  const measureTotal = (tr: number) =>
    chars.reduce((sum, ch) => sum + ctx.measureText(ch).width, 0) +
    Math.max(0, chars.length - 1) * tr;

  if (maxWidth) {
    let total = measureTotal(activeTracking);
    while (total > maxWidth && activeTracking > 1) {
      activeTracking -= 0.5;
      total = measureTotal(activeTracking);
    }
  }

  const widths = chars.map((ch) => ctx.measureText(ch).width);
  const totalWidth =
    widths.reduce((sum, w) => sum + w, 0) + Math.max(0, chars.length - 1) * activeTracking;
  let cursorX = centerX - totalWidth / 2;
  ctx.textAlign = 'left';
  for (let i = 0; i < chars.length; i++) {
    ctx.fillText(chars[i], cursorX, y);
    cursorX += widths[i] + activeTracking;
  }
  ctx.textAlign = 'center';
}

function drawCornerFlourish(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  flipX: number,
  flipY: number,
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(flipX, flipY);
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(0, 44);
  ctx.lineTo(0, 14);
  ctx.arcTo(0, 0, 14, 0, 14);
  ctx.lineTo(44, 0);
  ctx.stroke();

  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(10, 60);
  ctx.quadraticCurveTo(10, 10, 60, 10);
  ctx.stroke();
  ctx.restore();
}

/**
 * Renders the Royal Silk attached invitation artwork (1240x1748 logical space),
 * intelligently compositing ONLY customized zones cleanly over the silk & floral art
 * while keeping the gold Ganesha crest, 3D rings, watercolor florals, and silk sheen intact!
 */
function renderRoyalSilkArtwork(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  data: InvitationData,
  baseImage: HTMLImageElement | null,
  mode: 'color' | 'foilMask',
): void {
  const cx = W / 2;
  const isMask = mode === 'foilMask';
  const { headerUnchanged, namesUnchanged, lowerUnchanged } = isOriginalArtworkTextUnchanged(data);

  if (isMask) {
    // Black = matte silk/paper, White = shimmering 24k metallic gold foil highlights
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, W, H);

    // Subtle sheen on Ganesha crest, medallion rim, gold rings, and date rule bars
    ctx.fillStyle = '#dcdcdc';
    ctx.beginPath();
    ctx.ellipse(cx, H * 0.088, 60, 52, 0, 0, Math.PI * 2);
    ctx.fill();

    // Medallion ring metallic highlight
    ctx.strokeStyle = '#999999';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(cx, H * 0.445, W * 0.278, 0, Math.PI * 2);
    ctx.stroke();

    // Golden rings highlight
    ctx.fillStyle = '#e8e8e8';
    ctx.beginPath();
    ctx.ellipse(cx, H * 0.556, 178, 64, 0, 0, Math.PI * 2);
    ctx.fill();

    // Date horizontal gold rule bars
    ctx.fillStyle = '#f2f2f2';
    ctx.fillRect(W * 0.21, H * 0.722, W * 0.205, 8);
    ctx.fillRect(W * 0.21, H * 0.77, W * 0.205, 8);
    ctx.fillRect(W * 0.573, H * 0.722, W * 0.205, 8);
    ctx.fillRect(W * 0.573, H * 0.77, W * 0.205, 8);

    // Metallic sheen over couple names
    ctx.fillStyle = '#cfcfcf';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const fontSpec =
      data.nameStyle === 'script'
        ? (sz: number) => `400 ${sz}px "Great Vibes", "Cormorant Garamond", cursive`
        : (sz: number) => `600 italic ${sz}px "Cormorant Garamond", Georgia, serif`;
    drawFittedFont(ctx, data.partnerOne || 'Sam', cx, H * 0.34, W * 0.42, 134, fontSpec, 54);
    ctx.font = fontSpec(114);
    ctx.fillText('&', cx, H * 0.405);
    drawFittedFont(ctx, data.partnerTwo || 'Arch', cx, H * 0.466, W * 0.42, 134, fontSpec, 54);
    return;
  }

  // 1. Draw the authentic Royal Violet Silk Invitation Artwork
  if (baseImage && baseImage.complete && baseImage.naturalWidth > 0) {
    ctx.drawImage(baseImage, 0, 0, W, H);
  } else {
    // Rich silk fallback gradient while image loads
    const grad = ctx.createLinearGradient(0, 0, W, H);
    grad.addColorStop(0, '#443294');
    grad.addColorStop(0.35, '#25175c');
    grad.addColorStop(0.7, '#6b5bb0');
    grad.addColorStop(1, '#58499c');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);
  }

  // 2. Patch Header Zone ONLY if introLine or eventTitle was customized
  if (!headerUnchanged) {
    ctx.save();
    const headerGrad = ctx.createLinearGradient(0, H * 0.115, 0, H * 0.238);
    headerGrad.addColorStop(0, 'rgba(34, 21, 90, 0)');
    headerGrad.addColorStop(0.18, 'rgba(34, 21, 90, 0.96)');
    headerGrad.addColorStop(0.84, 'rgba(29, 17, 79, 0.96)');
    headerGrad.addColorStop(1, 'rgba(29, 17, 79, 0)');
    ctx.fillStyle = headerGrad;
    ctx.fillRect(W * 0.04, H * 0.115, W * 0.92, H * 0.125);

    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(12, 6, 36, 0.55)';
    ctx.shadowBlur = 8;

    ctx.font = '600 32px "Cormorant Garamond", Georgia, serif';
    drawTrackedText(
      ctx,
      (data.introLine || "YOU'RE INVITED TO THE").toUpperCase(),
      cx,
      H * 0.138,
      7.5,
      W * 0.84,
    );

    let titleSize = 62;
    const upperTitle = (data.eventTitle || 'ENGAGEMENT CEREMONY').toUpperCase();
    ctx.font = `600 ${titleSize}px "Cormorant Garamond", Georgia, serif`;
    while (ctx.measureText(upperTitle).width + upperTitle.length * 7 > W * 0.88 && titleSize > 34) {
      titleSize -= 2;
      ctx.font = `600 ${titleSize}px "Cormorant Garamond", Georgia, serif`;
    }
    drawTrackedText(ctx, upperTitle, cx, H * 0.182, 8.5, W * 0.88);

    ctx.font = '600 28px "Cormorant Garamond", Georgia, serif';
    drawTrackedText(ctx, 'OF', cx, H * 0.222, 7);
    ctx.restore();
  }

  // 3. Patch Couple Names inside the pearl-lavender circular medallion ONLY if customized
  if (!namesUnchanged) {
    ctx.save();
    // Clip strictly to the upper pearl interior of the medallion, ABOVE the rings & watercolor blooms!
    const medCy = H * 0.447;
    const medR = W * 0.268;
    ctx.beginPath();
    ctx.arc(cx, medCy, medR, Math.PI * 0.98, Math.PI * 2.02, false);
    ctx.lineTo(cx + medR, H * 0.506);
    ctx.quadraticCurveTo(cx, H * 0.495, cx - medR, H * 0.506);
    ctx.closePath();
    ctx.clip();

    // Soft pearl-lavender medallion backdrop matching the original image tone
    const medGrad = ctx.createRadialGradient(cx, medCy - 40, 20, cx, medCy, medR * 1.1);
    medGrad.addColorStop(0, '#f9f6fd');
    medGrad.addColorStop(1, '#f3eef9');
    ctx.fillStyle = medGrad;
    ctx.fillRect(cx - medR - 6, medCy - medR - 6, medR * 2 + 12, medR * 1.5);

    // Calligraphic / editorial couple names in rich metallic gold
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = data.nameAccentColor || '#8c6d1f';

    const nameFont =
      data.nameStyle === 'script'
        ? (sz: number) => `400 ${sz}px "Great Vibes", "Cormorant Garamond", cursive`
        : (sz: number) => `600 italic ${sz}px "Cormorant Garamond", Georgia, serif`;

    const p1 = data.partnerOne.trim() || 'Sam';
    const p2 = data.partnerTwo.trim() || 'Arch';
    const maxW = medR * 1.56;

    drawFittedFont(
      ctx,
      p1,
      cx,
      H * 0.336,
      maxW,
      data.nameStyle === 'script' ? 136 : 98,
      nameFont,
      46,
    );

    ctx.font = nameFont(data.nameStyle === 'script' ? 110 : 72);
    ctx.fillText('&', cx, H * 0.398);

    drawFittedFont(
      ctx,
      p2,
      cx,
      H * 0.456,
      maxW,
      data.nameStyle === 'script' ? 136 : 98,
      nameFont,
      46,
    );
    ctx.restore();
  }

  // 4. Patch Lower Date / Time / Venue Silk Zone ONLY if customized (preserves bottom corner roses!)
  if (!lowerUnchanged) {
    ctx.save();
    // Feathered silk twill patch covering strictly the center date & address typography
    const boxX = W * 0.175;
    const boxY = H * 0.704;
    const boxW = W * 0.65;
    const boxH = H * 0.192;

    // Soft radial/linear silk gradient matching the local woven violet silk luminance
    const silkGrad = ctx.createLinearGradient(boxX, boxY, boxX, boxY + boxH);
    silkGrad.addColorStop(0, 'rgba(116, 102, 181, 0)');
    silkGrad.addColorStop(0.09, 'rgba(116, 102, 181, 0.98)');
    silkGrad.addColorStop(0.55, 'rgba(108, 94, 174, 0.99)');
    silkGrad.addColorStop(0.88, 'rgba(104, 90, 170, 0.96)');
    silkGrad.addColorStop(1, 'rgba(104, 90, 170, 0)');

    ctx.fillStyle = silkGrad;
    ctx.beginPath();
    ctx.roundRect(boxX, boxY, boxW, boxH, 28);
    ctx.fill();

    // Subtle woven diagonal twill lines so the patched silk blends seamlessly
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(boxX + 10, boxY + 14, boxW - 20, boxH - 28, 20);
    ctx.clip();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.045)';
    ctx.lineWidth = 1.2;
    for (let d = -boxH; d < boxW + boxH; d += 7) {
      ctx.beginPath();
      ctx.moveTo(boxX + d, boxY);
      ctx.lineTo(boxX + d - boxH * 0.65, boxY + boxH);
      ctx.stroke();
    }
    ctx.restore();

    // Gold horizontal rule bars matching original layout
    const barColor = '#e2b84c';
    ctx.fillStyle = barColor;
    ctx.fillRect(W * 0.21, H * 0.723, W * 0.205, 5.5);
    ctx.fillRect(W * 0.21, H * 0.77, W * 0.205, 5.5);
    ctx.fillRect(W * 0.574, H * 0.723, W * 0.205, 5.5);
    ctx.fillRect(W * 0.574, H * 0.77, W * 0.205, 5.5);

    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(25, 16, 66, 0.38)';
    ctx.shadowBlur = 5;

    // Left Time
    drawFittedFont(
      ctx,
      (data.timeText || '11.30 AM').toUpperCase(),
      W * 0.312,
      H * 0.748,
      W * 0.2,
      42,
      (sz) => `700 ${sz}px "Cormorant Garamond", Georgia, serif`,
      22,
    );

    // Center Day Number
    drawFittedFont(
      ctx,
      data.dayNumber || '17',
      cx,
      H * 0.749,
      W * 0.14,
      86,
      (sz) => `700 ${sz}px "Cormorant Garamond", Georgia, serif`,
      44,
    );

    // Right Weekday
    drawFittedFont(
      ctx,
      (data.dayOfWeek || 'SUNDAY').toUpperCase(),
      W * 0.677,
      H * 0.748,
      W * 0.2,
      40,
      (sz) => `700 ${sz}px "Cormorant Garamond", Georgia, serif`,
      22,
    );

    // Month & Year
    ctx.font = '700 38px "Cormorant Garamond", Georgia, serif';
    drawTrackedText(
      ctx,
      (data.monthYear || 'NOVEMBER, 2030').toUpperCase(),
      cx,
      H * 0.798,
      5.5,
      W * 0.6,
    );

    // Venue Address Line 1 & 2
    ctx.font = '700 30px "Cormorant Garamond", Georgia, serif';
    if (data.venueLine1.trim()) {
      drawTrackedText(ctx, data.venueLine1.trim().toUpperCase(), cx, H * 0.836, 4.2, W * 0.62);
    }
    if (data.venueLine2.trim()) {
      drawTrackedText(ctx, data.venueLine2.trim().toUpperCase(), cx, H * 0.862, 4.2, W * 0.62);
    }
    if (data.footerNote.trim()) {
      ctx.font = 'italic 500 25px "Cormorant Garamond", Georgia, serif';
      ctx.fillStyle = '#f2e4ba';
      ctx.fillText(data.footerNote.trim(), cx, H * 0.892);
    }
    ctx.restore();
  }
}

/**
 * Renders an alternate Bespoke Gilded Cotton Letterpress card when admin switches style.
 */
function renderBespokeCottonCard(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  data: InvitationData,
  theme: StationeryTheme,
  mode: 'color' | 'foilMask',
): void {
  const cx = W / 2;
  const isMask = mode === 'foilMask';

  ctx.fillStyle = isMask ? '#000000' : theme.cardPaperColor;
  ctx.fillRect(0, 0, W, H);

  const foilStroke = isMask ? '#ffffff' : theme.foilColor;
  const inkFill = isMask ? '#000000' : theme.cardInkColor;
  const mutedInk = isMask ? '#000000' : theme.cardMutedInkColor;

  ctx.strokeStyle = foilStroke;
  ctx.fillStyle = foilStroke;
  ctx.lineWidth = 3.2;
  ctx.strokeRect(66, 66, W - 132, H - 132);
  ctx.lineWidth = 1.4;
  ctx.strokeRect(90, 90, W - 180, H - 180);

  drawCornerFlourish(ctx, 104, 104, 1, 1);
  drawCornerFlourish(ctx, W - 104, 104, -1, 1);
  drawCornerFlourish(ctx, 104, H - 104, 1, -1);
  drawCornerFlourish(ctx, W - 104, H - 104, -1, -1);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  if (!isMask) {
    ctx.fillStyle = mutedInk;
    ctx.font = '500 26px "Plus Jakarta Sans", sans-serif';
    drawTrackedText(ctx, (data.introLine || "YOU'RE INVITED TO THE").toUpperCase(), cx, 260, 5.5, W - 260);
  }

  ctx.fillStyle = foilStroke;
  ctx.font = '600 40px "Cormorant Garamond", Georgia, serif';
  drawTrackedText(ctx, (data.eventTitle || 'ENGAGEMENT CEREMONY').toUpperCase(), cx, 338, 7.5, W - 240);

  const nameFont =
    data.nameStyle === 'script'
      ? (sz: number) => `400 ${sz}px "Great Vibes", "Cormorant Garamond", cursive`
      : (sz: number) => `500 ${sz}px "Cormorant Garamond", Georgia, serif`;

  if (!isMask) {
    ctx.fillStyle = data.nameAccentColor || inkFill;
    drawFittedFont(ctx, data.partnerOne || 'Sam', cx, 555, W - 240, 152, nameFont, 58);
  }

  ctx.fillStyle = foilStroke;
  ctx.font = 'italic 400 84px "Cormorant Garamond", Georgia, serif';
  ctx.fillText('&', cx, 675);

  if (!isMask) {
    ctx.fillStyle = data.nameAccentColor || inkFill;
    drawFittedFont(ctx, data.partnerTwo || 'Arch', cx, 795, W - 240, 152, nameFont, 58);
  }

  // Gold horizontal bars framing Time / Day / Weekday
  ctx.fillStyle = foilStroke;
  ctx.fillRect(W * 0.18, 1020, W * 0.21, 3);
  ctx.fillRect(W * 0.18, 1110, W * 0.21, 3);
  ctx.fillRect(W * 0.61, 1020, W * 0.21, 3);
  ctx.fillRect(W * 0.61, 1110, W * 0.21, 3);

  if (!isMask) {
    ctx.fillStyle = inkFill;
    ctx.font = '600 38px "Cormorant Garamond", Georgia, serif';
    ctx.fillText((data.timeText || '11.30 AM').toUpperCase(), W * 0.285, 1066);
    ctx.font = '600 88px "Cormorant Garamond", Georgia, serif';
    ctx.fillText(data.dayNumber || '17', cx, 1066);
    ctx.font = '600 38px "Cormorant Garamond", Georgia, serif';
    ctx.fillText((data.dayOfWeek || 'SUNDAY').toUpperCase(), W * 0.715, 1066);

    ctx.fillStyle = mutedInk;
    ctx.font = '600 36px "Cormorant Garamond", Georgia, serif';
    drawTrackedText(ctx, (data.monthYear || 'NOVEMBER, 2030').toUpperCase(), cx, 1190, 5.5, W - 240);

    ctx.fillStyle = inkFill;
    ctx.font = '600 34px "Cormorant Garamond", Georgia, serif';
    drawTrackedText(ctx, (data.venueLine1 || '').toUpperCase(), cx, 1320, 4, W - 240);
    ctx.fillStyle = mutedInk;
    ctx.font = '500 30px "Cormorant Garamond", Georgia, serif';
    drawTrackedText(ctx, (data.venueLine2 || '').toUpperCase(), cx, 1378, 4, W - 240);

    if (data.footerNote.trim()) {
      ctx.font = 'italic 400 30px "Cormorant Garamond", Georgia, serif';
      ctx.fillText(data.footerNote.trim(), cx, 1510);
    }
  }
}

/**
 * Draws the invitation card front onto any target 2D canvas at logical 1240x1748 coordinates.
 */
export function renderInvitationCardToCanvas(
  canvas: HTMLCanvasElement,
  data: InvitationData,
  theme: StationeryTheme,
  mode: 'color' | 'foilMask' = 'color',
  loadedArtwork?: HTMLImageElement | null,
): void {
  const W = 1240;
  const H = 1748;
  const ctx = canvas.getContext('2d')!;
  ctx.save();
  ctx.scale(canvas.width / W, canvas.height / H);

  if (data.cardStyle === 'custom-upload' && loadedArtwork && loadedArtwork.complete && loadedArtwork.naturalWidth > 0) {
    if (mode === 'foilMask') {
      ctx.fillStyle = '#222222';
      ctx.fillRect(0, 0, W, H);
    } else {
      // Cover-fit custom uploaded client artwork cleanly
      const imgRatio = loadedArtwork.naturalWidth / loadedArtwork.naturalHeight;
      const cardRatio = W / H;
      let sx = 0;
      let sy = 0;
      let sw = loadedArtwork.naturalWidth;
      let sh = loadedArtwork.naturalHeight;
      if (imgRatio > cardRatio) {
        sw = loadedArtwork.naturalHeight * cardRatio;
        sx = (loadedArtwork.naturalWidth - sw) / 2;
      } else {
        sh = loadedArtwork.naturalWidth / cardRatio;
        sy = (loadedArtwork.naturalHeight - sh) / 2;
      }
      ctx.drawImage(loadedArtwork, sx, sy, sw, sh, 0, 0, W, H);
    }
  } else if (data.cardStyle === 'bespoke-cotton') {
    renderBespokeCottonCard(ctx, W, H, data, theme, mode);
  } else {
    renderRoyalSilkArtwork(ctx, W, H, data, loadedArtwork ?? imageCache.get(ATTACHED_CARD_IMAGE_URL) ?? null, mode);
  }

  ctx.restore();
}

/**
 * Draws a royal satin-textured back face with centered gold monogram medallion.
 */
function renderInvitationBackToCanvas(
  canvas: HTMLCanvasElement,
  data: InvitationData,
  theme: StationeryTheme,
): void {
  const W = canvas.width;
  const H = canvas.height;
  const ctx = canvas.getContext('2d')!;
  const cx = W / 2;
  const cy = H / 2;

  const grad = ctx.createLinearGradient(0, 0, W, H);
  grad.addColorStop(0, theme.envelopeColor);
  grad.addColorStop(1, theme.envelopeInsideColor);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  ctx.strokeStyle = theme.foilColor;
  ctx.lineWidth = 2.5;
  ctx.strokeRect(56, 56, W - 112, H - 112);

  ctx.lineWidth = 1.2;
  ctx.strokeRect(72, 72, W - 144, H - 144);

  ctx.beginPath();
  ctx.arc(cx, cy - 18, 128, 0, Math.PI * 2);
  ctx.stroke();

  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(cx, cy - 18, 114, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = theme.foilColor;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '600 72px "Cormorant Garamond", Georgia, serif';
  ctx.fillText((data.monogram || 'S & A').slice(0, 9), cx, cy - 14);

  ctx.fillStyle = '#e7dff5';
  ctx.font = 'italic 400 32px "Cormorant Garamond", Georgia, serif';
  ctx.fillText(`${data.monthYear || 'NOVEMBER, 2030'}`, cx, cy + 168);
}

export interface InvitationCardTextureSet {
  frontMap: THREE.CanvasTexture;
  frontMetalnessMap: THREE.CanvasTexture;
  frontRoughnessMap: THREE.CanvasTexture;
  backMap: THREE.CanvasTexture;
  update: (data: InvitationData, theme: StationeryTheme) => void;
  dispose: () => void;
}

export function createInvitationCardTextures(
  initialData: InvitationData,
  initialTheme: StationeryTheme,
  maxAnisotropy: number,
): InvitationCardTextureSet {
  const W = 1240;
  const H = 1748;

  const frontCanvas = document.createElement('canvas');
  frontCanvas.width = W;
  frontCanvas.height = H;

  const foilMaskCanvas = document.createElement('canvas');
  foilMaskCanvas.width = W;
  foilMaskCanvas.height = H;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = W;
  roughCanvas.height = H;

  const backCanvas = document.createElement('canvas');
  backCanvas.width = 744;
  backCanvas.height = 1048;

  const frontMap = new THREE.CanvasTexture(frontCanvas);
  frontMap.colorSpace = THREE.SRGBColorSpace;
  frontMap.anisotropy = maxAnisotropy;

  const frontMetalnessMap = new THREE.CanvasTexture(foilMaskCanvas);
  frontMetalnessMap.anisotropy = maxAnisotropy;

  const frontRoughnessMap = new THREE.CanvasTexture(roughCanvas);
  frontRoughnessMap.anisotropy = maxAnisotropy;

  const backMap = new THREE.CanvasTexture(backCanvas);
  backMap.colorSpace = THREE.SRGBColorSpace;
  backMap.anisotropy = maxAnisotropy;

  let latestData = initialData;
  let latestTheme = initialTheme;
  let disposed = false;

  const paintAll = (data: InvitationData, theme: StationeryTheme, img: HTMLImageElement | null) => {
    if (disposed) return;
    renderInvitationCardToCanvas(frontCanvas, data, theme, 'color', img);
    renderInvitationCardToCanvas(foilMaskCanvas, data, theme, 'foilMask', img);

    // Derive roughness map: satin paper (~0.62) vs shimmering gold foil (~0.2)
    const rCtx = roughCanvas.getContext('2d')!;
    const maskCtx = foilMaskCanvas.getContext('2d')!;
    const maskImg = maskCtx.getImageData(0, 0, W, H);
    const roughImg = rCtx.createImageData(W, H);
    const m = maskImg.data;
    const r = roughImg.data;
    const baseRough = data.cardStyle === 'royal-silk' ? 158 : 216;
    for (let i = 0; i < m.length; i += 4) {
      const f = m[i] / 255;
      const val = Math.round(baseRough * (1 - f) + 52 * f);
      r[i] = val;
      r[i + 1] = val;
      r[i + 2] = val;
      r[i + 3] = 255;
    }
    rCtx.putImageData(roughImg, 0, 0);

    renderInvitationBackToCanvas(backCanvas, data, theme);

    frontMap.needsUpdate = true;
    frontMetalnessMap.needsUpdate = true;
    frontRoughnessMap.needsUpdate = true;
    backMap.needsUpdate = true;
  };

  const update = (data: InvitationData, theme: StationeryTheme) => {
    latestData = data;
    latestTheme = theme;

    const targetUrl =
      data.cardStyle === 'custom-upload' && data.customImageUrl
        ? data.customImageUrl
        : data.cardStyle === 'royal-silk'
          ? ATTACHED_CARD_IMAGE_URL
          : null;

    if (!targetUrl) {
      paintAll(data, theme, null);
      return;
    }

    const cached = imageCache.get(targetUrl);
    if (cached && cached.complete && cached.naturalWidth > 0) {
      paintAll(data, theme, cached);
    } else {
      // Paint immediate base, then refresh crisp texture as soon as image finishes loading
      paintAll(data, theme, null);
      loadCardImage(targetUrl)
        .then((img) => {
          if (!disposed && latestData === data && latestTheme === theme) {
            paintAll(latestData, latestTheme, img);
          }
        })
        .catch(() => {
          // Keep fallback render
        });
    }
  };

  update(initialData, initialTheme);

  const dispose = () => {
    disposed = true;
    frontMap.dispose();
    frontMetalnessMap.dispose();
    frontRoughnessMap.dispose();
    backMap.dispose();
  };

  return {
    frontMap,
    frontMetalnessMap,
    frontRoughnessMap,
    backMap,
    update,
    dispose,
  };
}
