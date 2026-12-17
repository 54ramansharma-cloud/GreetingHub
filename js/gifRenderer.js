/**
 * js/gifRenderer.js
 * Renders animated frames (t in [0, 1)) for 8 Photo-to-GIF New Year 2027 styles,
 * keeping uploaded faces crisp and recognizable while animating frames, fireworks,
 * sparkles, transitions, and celebratory 2027 typography.
 */

import { getFontStack } from './templates.js';
import { encodeAnimatedGIF } from './gifEncoder.js';

export const GIF_CANON_W = 720;
export const GIF_CANON_H = 960;

export const ANIMATION_STYLES = [
  { id: 'fireworks-bg', name: 'Fireworks Background', category: 'Fireworks & Sparkles', desc: 'Festive fireworks blooming behind your framed portrait.' },
  { id: 'golden-sparkle', name: 'Golden Sparkle Effect', category: 'Fireworks & Sparkles', desc: 'Twinkling gold sparkles around the frame while keeping faces crystal clear.' },
  { id: 'zoom-in-out', name: 'Zoom In and Zoom Out', category: 'Zoom & Float', desc: 'Gentle Ken Burns zoom breathing smoothly in and out.' },
  { id: 'floating-photo', name: 'Floating Photo Animation', category: 'Zoom & Float', desc: 'Soft levitating keepsake frame with subtle tilt and drifting motes.' },
  { id: 'smooth-fade', name: 'Smooth Fade Animation', category: 'Slideshow & Transitions', desc: 'Silky cross-dissolve between photos with warm ambient shimmer.' },
  { id: 'slide-transition', name: 'Slide Photo Transition', category: 'Slideshow & Transitions', desc: 'Eased horizontal gallery slide across your uploaded memories.' },
  { id: 'animated-frame', name: 'Animated Photo Frame', category: 'Animated Frames', desc: 'Traveling metallic gold sweep and pulsing Art-Deco corners.' },
  { id: 'cinematic-slideshow', name: 'Cinematic Photo Slideshow', category: 'Slideshow & Transitions', desc: 'Film-mat reel with gentle pan, dissolve, and 2027 title treatment.' },
];

export const GIF_THEMES = {
  'midnight-gold': {
    name: 'Midnight & Gold',
    bgTop: '#101624',
    bgBottom: '#1C253B',
    ink: '#F8F3E6',
    accent: '#E7C873',
    frameMat: '#FBF7EE',
    border: '#C99E4C',
    isDark: true,
  },
  'ivory-foil': {
    name: 'Warm Ivory Foil',
    bgTop: '#FAF6EE',
    bgBottom: '#EFE5D3',
    ink: '#1E242E',
    accent: '#9E7429',
    frameMat: '#FFFFFF',
    border: '#C49A45',
    isDark: false,
  },
  'festive-crimson': {
    name: 'Festive Crimson',
    bgTop: '#7D171E',
    bgBottom: '#4A0B10',
    ink: '#FFF8EE',
    accent: '#F4CF74',
    frameMat: '#FFF9F0',
    border: '#E0B454',
    isDark: true,
  },
  'royal-emerald': {
    name: 'Royal Emerald',
    bgTop: '#123128',
    bgBottom: '#0A1E18',
    ink: '#F6F3EB',
    accent: '#E2C174',
    frameMat: '#FAF6EE',
    border: '#C8A559',
    isDark: true,
  },
  'indian-marigold': {
    name: 'Indian Marigold',
    bgTop: '#FFF7E6',
    bgBottom: '#F9E6C4',
    ink: '#5C1315',
    accent: '#B85D08',
    frameMat: '#FFFFFF',
    border: '#D97706',
    isDark: false,
  },
};

function easeInOutSine(x) {
  return -(Math.cos(Math.PI * x) - 1) / 2;
}

function easeInOutCubic(x) {
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

function drawRoundedRect(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

function drawSparkleStar(ctx, cx, cy, size, color, alpha) {
  if (alpha <= 0.02 || size <= 0.5) return;
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const r = i % 2 === 0 ? size : size * 0.24;
    const ang = (i * Math.PI) / 4;
    const px = cx + Math.cos(ang) * r;
    const py = cy + Math.sin(ang) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/**
 * Draw deterministic looping fireworks behind the photo frame.
 */
function drawLoopingFireworks(ctx, t, W, H, accentColor) {
  const bursts = [
    { cx: 125, cy: 135, phase: 0.0, r: 92, rays: 14, color: accentColor },
    { cx: 595, cy: 165, phase: 0.34, r: 82, rays: 12, color: '#F59E7A' },
    { cx: 110, cy: 525, phase: 0.62, r: 70, rays: 12, color: '#F6DC8C' },
    { cx: 615, cy: 500, phase: 0.18, r: 88, rays: 14, color: accentColor },
  ];

  bursts.forEach(b => {
    const localT = (t + b.phase) % 1;
    // Expand smoothly from 0..0.75, fade out cleanly 0.6..1.0 so loop is seamless
    const expand = easeInOutSine(Math.min(1, localT / 0.78));
    const fade = localT < 0.15 ? localT / 0.15 : localT > 0.62 ? Math.max(0, 1 - (localT - 0.62) / 0.38) : 1;

    ctx.save();
    ctx.globalAlpha = fade * 0.85;
    for (let i = 0; i < b.rays; i++) {
      const ang = (i * Math.PI * 2) / b.rays;
      const dist = b.r * expand;
      const px = b.cx + Math.cos(ang) * dist;
      const py = b.cy + Math.sin(ang) * dist + expand * expand * 16;

      // Subtle trailing line
      const tailDist = Math.max(0, dist - 20 * (1 - expand * 0.4));
      ctx.strokeStyle = b.color;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(b.cx + Math.cos(ang) * tailDist, b.cy + Math.sin(ang) * tailDist + expand * expand * 12);
      ctx.lineTo(px, py);
      ctx.stroke();

      ctx.fillStyle = '#FFFDF5';
      ctx.beginPath();
      ctx.arc(px, py, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  });
}

/**
 * Draw twinkling golden sparkles around outer margins (never covering faces in center).
 */
function drawLoopingSparkles(ctx, t, W, H, color) {
  const spots = [
    [68, 92, 13, 0.0], [652, 98, 15, 0.25], [82, 290, 10, 0.5], [642, 310, 12, 0.75],
    [64, 520, 14, 0.15], [656, 515, 11, 0.6], [115, 895, 12, 0.4], [608, 890, 13, 0.85],
    [220, 74, 9, 0.3], [500, 78, 10, 0.7],
  ];
  spots.forEach(([sx, sy, maxR, phase]) => {
    const wave = Math.sin(((t + phase) % 1) * Math.PI * 2) * 0.5 + 0.5;
    drawSparkleStar(ctx, sx, sy, maxR * (0.45 + wave * 0.65), color, 0.25 + wave * 0.75);
  });
}

function drawImageCover(ctx, img, x, y, w, h, zoom = 1, panX = 0, panY = 0) {
  if (!img || !img.naturalWidth) return;
  const imgW = img.naturalWidth;
  const imgH = img.naturalHeight;
  const baseScale = Math.max(w / imgW, h / imgH);
  const drawW = imgW * baseScale * zoom;
  const drawH = imgH * baseScale * zoom;
  const dx = x + (w - drawW) / 2 + panX;
  const dy = y + (h - drawH) / 2 + panY;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, dx, dy, drawW, drawH);
}

function wrapText(ctx, text, maxW) {
  if (!text) return [];
  const words = String(text).trim().split(/\s+/);
  const lines = [];
  let cur = '';
  for (const w of words) {
    const next = cur ? `${cur} ${w}` : w;
    if (ctx.measureText(next).width <= maxW) {
      cur = next;
    } else {
      if (cur) lines.push(cur);
      cur = w;
    }
  }
  if (cur) lines.push(cur);
  return lines;
}

/**
 * Render a single frame at normalized progress t in [0, 1) onto target canvas.
 */
export function renderGifFrame(canvas, state, photos, t) {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const scaleX = canvas.width / GIF_CANON_W;
  const scaleY = canvas.height / GIF_CANON_H;
  const W = GIF_CANON_W;
  const H = GIF_CANON_H;

  const theme = GIF_THEMES[state.themeId] || GIF_THEMES['midnight-gold'];
  const anim = state.animationStyle || 'fireworks-bg';
  const validPhotos = (photos || []).filter(p => p && p.complete && p.naturalWidth > 0);

  ctx.save();
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.scale(scaleX, scaleY);

  // 1. Background Gradient (solid-clean with gentle subtle gradient, zero noisy grain)
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, theme.bgTop);
  bg.addColorStop(1, theme.bgBottom);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Double fine stationery border
  ctx.strokeStyle = theme.border;
  ctx.globalAlpha = 0.52;
  ctx.lineWidth = 2;
  ctx.strokeRect(24, 24, W - 48, H - 48);
  ctx.globalAlpha = 0.24;
  ctx.lineWidth = 1;
  ctx.strokeRect(34, 34, W - 68, H - 68);
  ctx.globalAlpha = 1;

  // 2. Looping Fireworks along outer margins & sky
  if (anim === 'fireworks-bg' || state.enableFireworks) {
    drawLoopingFireworks(ctx, t, W, H, theme.accent);
  }

  // 3. Top Header Lockup ("· 2027 ·")
  ctx.save();
  ctx.fillStyle = theme.accent;
  ctx.textAlign = 'center';
  ctx.font = '600 20px "Cinzel", Georgia, serif';
  ctx.fillText('·  2027  ·', W / 2, 72);
  ctx.font = '500 11px "Plus Jakarta Sans", sans-serif';
  ctx.globalAlpha = 0.78;
  ctx.fillText('HAPPY NEW YEAR', W / 2, 92);
  ctx.restore();

  // 4. Balanced Photo Frame Geometry & Motion
  let frameX = 88;
  let frameY = 114;
  let frameW = 544;
  let frameH = 476;
  let floatY = 0;
  let floatRot = 0;

  if (anim === 'cinematic-slideshow') {
    frameX = 68;
    frameY = 130;
    frameW = 584;
    frameH = 438;
  } else if (anim === 'floating-photo') {
    floatY = Math.sin(t * Math.PI * 2) * 9;
    floatRot = Math.sin(t * Math.PI * 2) * 0.014;
  }

  ctx.save();
  ctx.translate(frameX + frameW / 2, frameY + frameH / 2 + floatY);
  ctx.rotate(floatRot);
  ctx.translate(-(frameX + frameW / 2), -(frameY + frameH / 2));

  // Mat Shadow & Frame Backing
  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.32)';
  ctx.shadowBlur = 22;
  ctx.shadowOffsetY = 10;
  drawRoundedRect(ctx, frameX - 14, frameY - 14, frameW + 28, frameH + 28, 12);
  ctx.fillStyle = theme.frameMat;
  ctx.fill();
  ctx.restore();

  // Draw Photo(s) inside crisp clipped window
  ctx.save();
  drawRoundedRect(ctx, frameX, frameY, frameW, frameH, 8);
  ctx.clip();

  if (validPhotos.length === 0) {
    ctx.fillStyle = theme.isDark ? '#1D273B' : '#EFE7D8';
    ctx.fillRect(frameX, frameY, frameW, frameH);
    ctx.fillStyle = theme.accent;
    ctx.font = '600 72px "Cormorant Garamond", Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('2027', frameX + frameW / 2, frameY + frameH / 2 + 24);
  } else {
    const count = validPhotos.length;
    const slot = t * count;
    const idxA = Math.floor(slot) % count;
    const idxB = (idxA + 1) % count;
    const localProgress = slot - Math.floor(slot);

    // Transition window during last 30% of each photo's slot
    const transStart = 0.68;
    const transT = count > 1 && localProgress > transStart
      ? easeInOutCubic((localProgress - transStart) / (1 - transStart))
      : 0;

    if (anim === 'zoom-in-out') {
      const zoomWave = 1 + 0.12 * (0.5 - 0.5 * Math.cos(t * Math.PI * 2));
      drawImageCover(ctx, validPhotos[idxA], frameX, frameY, frameW, frameH, zoomWave);
      if (transT > 0) {
        ctx.save();
        ctx.globalAlpha = transT;
        drawImageCover(ctx, validPhotos[idxB], frameX, frameY, frameW, frameH, zoomWave);
        ctx.restore();
      }
    } else if (anim === 'slide-transition') {
      if (count === 1) {
        const pan = Math.sin(t * Math.PI * 2) * 14;
        drawImageCover(ctx, validPhotos[0], frameX, frameY, frameW, frameH, 1.07, pan, 0);
      } else {
        const shift = transT * frameW;
        drawImageCover(ctx, validPhotos[idxA], frameX - shift, frameY, frameW, frameH, 1.02);
        if (transT > 0) {
          drawImageCover(ctx, validPhotos[idxB], frameX + frameW - shift, frameY, frameW, frameH, 1.02);
        }
      }
    } else if (anim === 'cinematic-slideshow') {
      const panA = (localProgress - 0.5) * -22;
      drawImageCover(ctx, validPhotos[idxA], frameX, frameY, frameW, frameH, 1.08, panA, 0);
      if (transT > 0) {
        ctx.save();
        ctx.globalAlpha = transT;
        drawImageCover(ctx, validPhotos[idxB], frameX, frameY, frameW, frameH, 1.08, 10, 0);
        ctx.restore();
      }
      // Subtle top & bottom film letterbox bars
      ctx.fillStyle = 'rgba(10, 14, 22, 0.72)';
      ctx.fillRect(frameX, frameY, frameW, 20);
      ctx.fillRect(frameX, frameY + frameH - 20, frameW, 20);
    } else {
      // Smooth fade (also used when multiple photos are in fireworks/sparkle/floating/animated-frame)
      const zoom = 1 + 0.04 * Math.sin(t * Math.PI * 2);
      drawImageCover(ctx, validPhotos[idxA], frameX, frameY, frameW, frameH, zoom);
      if (transT > 0) {
        ctx.save();
        ctx.globalAlpha = transT;
        drawImageCover(ctx, validPhotos[idxB], frameX, frameY, frameW, frameH, zoom);
        ctx.restore();
      }
    }
  }
  ctx.restore(); // end photo clip

  // Animated Frame Light-Sweep & Corner Ornaments
  if (anim === 'animated-frame' || state.enableAnimatedFrame) {
    const sweepPos = t;
    const grad = ctx.createLinearGradient(
      frameX - 100 + sweepPos * (frameW + 200),
      frameY,
      frameX + 100 + sweepPos * (frameW + 200),
      frameY + frameH
    );
    grad.addColorStop(0, theme.border);
    grad.addColorStop(0.5, '#FFF5CC');
    grad.addColorStop(1, theme.border);

    ctx.strokeStyle = grad;
    ctx.lineWidth = 4;
    drawRoundedRect(ctx, frameX - 8, frameY - 8, frameW + 16, frameH + 16, 10);
    ctx.stroke();

    const pulse = 0.6 + 0.4 * Math.sin(t * Math.PI * 2);
    drawSparkleStar(ctx, frameX - 12, frameY - 12, 10 * pulse + 4, '#FFF2B8', 0.9);
    drawSparkleStar(ctx, frameX + frameW + 12, frameY - 12, 10 * pulse + 4, '#FFF2B8', 0.9);
    drawSparkleStar(ctx, frameX - 12, frameY + frameH + 12, 10 * pulse + 4, '#FFF2B8', 0.9);
    drawSparkleStar(ctx, frameX + frameW + 12, frameY + frameH + 12, 10 * pulse + 4, '#FFF2B8', 0.9);
  } else {
    ctx.strokeStyle = theme.border;
    ctx.lineWidth = 2;
    drawRoundedRect(ctx, frameX - 5, frameY - 5, frameW + 10, frameH + 10, 9);
    ctx.stroke();
  }

  ctx.restore(); // end float transform

  // 5. Golden Sparkles Overlay
  if (anim === 'golden-sparkle' || state.enableSparkles) {
    drawLoopingSparkles(ctx, t, W, H, theme.accent);
  }

  // 6. Ornamental Divider between Photo & Greeting
  ctx.save();
  ctx.strokeStyle = theme.border;
  ctx.globalAlpha = 0.6;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(150, 628);
  ctx.lineTo(324, 628);
  ctx.moveTo(396, 628);
  ctx.lineTo(570, 628);
  ctx.stroke();
  drawSparkleStar(ctx, W / 2, 628, 9, theme.accent, 0.9);
  ctx.restore();

  // 7. Animated Greeting Typography
  drawAnimatedTypography(ctx, state, theme, t, W, H);

  ctx.restore();
}

function drawAnimatedTypography(ctx, state, theme, t, W, H) {
  const fontStack = getFontStack(state.fontFamily || 'Playfair Display');
  const ink = state.customTextColor || theme.ink;
  const accent = state.customTextColor || theme.accent;
  const effect = state.textEffect || 'fade-rise';
  const isScript = state.fontFamily === 'Great Vibes';

  // Seamless gentle motion for text
  let textAlpha = 1;
  let riseY = 0;
  let textScale = 1;

  if (effect === 'fade-rise') {
    const wave = Math.sin(t * Math.PI * 2);
    riseY = -wave * 4;
    textAlpha = 0.88 + 0.12 * (0.5 + 0.5 * Math.cos(t * Math.PI * 2));
  } else if (effect === 'pop') {
    textScale = 1 + 0.025 * Math.sin(t * Math.PI * 2);
  }

  const baseY = state.textPosition === 'top' ? 625 : 656;
  const receiver = (state.receiverName || '').trim();
  const heading = (state.heading || 'Happy New Year 2027!').trim();
  const message = (state.message || '').trim();
  const sender = (state.senderName || '').trim();

  ctx.save();
  ctx.globalAlpha = textAlpha;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.translate(W / 2, baseY + riseY);
  ctx.scale(textScale, textScale);

  let cy = 0;

  if (receiver) {
    ctx.fillStyle = accent;
    ctx.font = '600 19px "Plus Jakarta Sans", sans-serif';
    const rLabel = /^dear\b|^to\b/i.test(receiver) ? receiver : `Dear ${receiver},`;
    ctx.fillText(rLabel, 0, cy);
    cy += 30;
  }

  // Heading with optional shimmer highlight
  const headingSize = isScript ? 54 : 42;
  ctx.font = `${isScript ? '400' : '700'} ${headingSize}px ${fontStack}`;
  const headingLines = wrapText(ctx, heading, 580);

  if (effect === 'shimmer') {
    const sx = -260 + ((t * 1.4) % 1.4) * 520;
    const shGrad = ctx.createLinearGradient(sx - 80, 0, sx + 80, 0);
    shGrad.addColorStop(0, ink);
    shGrad.addColorStop(0.5, theme.accent);
    shGrad.addColorStop(1, ink);
    ctx.fillStyle = shGrad;
  } else {
    ctx.fillStyle = ink;
  }

  for (const line of headingLines) {
    ctx.fillText(line, 0, cy);
    cy += Math.round(headingSize * 1.15);
  }
  cy += 16;

  if (message) {
    ctx.fillStyle = ink;
    ctx.globalAlpha = textAlpha * 0.92;
    ctx.font = '400 22px "Lora", Georgia, serif';
    const msgLines = wrapText(ctx, message, 570).slice(0, 4);
    for (const line of msgLines) {
      ctx.fillText(line, 0, cy);
      cy += 32;
    }
    cy += 18;
  }

  if (sender) {
    ctx.globalAlpha = textAlpha;
    ctx.fillStyle = accent;
    ctx.font = `italic 600 23px ${fontStack}`;
    const sLabel = /^[—\-–]/.test(sender) ? sender : `— ${sender}`;
    ctx.fillText(sLabel, 0, cy);
  }

  ctx.restore();
}

/**
 * Render all animation frames and encode a real animated GIF89a Blob.
 */
export async function generateAnimatedGifBlob(state, photos, options = {}) {
  if (document.fonts && document.fonts.ready) {
    await document.fonts.ready;
  }

  const width = options.width || 480;
  const height = options.height || 640;
  const durationSec = Math.max(1.8, Math.min(6.5, Number(state.durationSec ?? 3.2)));
  const speed = Math.max(0.5, Math.min(2.0, Number(state.speed ?? 1)));
  const fps = options.fps || 8;
  const effectiveDuration = durationSec / speed;
  const frameCount = options.frameCount || Math.max(12, Math.min(28, Math.round(effectiveDuration * fps)));
  const delayMs = Math.max(40, Math.round((effectiveDuration * 1000) / frameCount));

  const workCanvas = document.createElement('canvas');
  workCanvas.width = width;
  workCanvas.height = height;
  const ctx = workCanvas.getContext('2d', { willReadFrequently: true });

  const rgbaFrames = [];
  for (let i = 0; i < frameCount; i++) {
    const t = i / frameCount;
    renderGifFrame(workCanvas, state, photos, t);
    const imgData = ctx.getImageData(0, 0, width, height);
    rgbaFrames.push(imgData.data);
    if (options.onRenderProgress) {
      options.onRenderProgress((i + 1) / frameCount);
    }
    await new Promise(r => setTimeout(r, 0));
  }

  const blob = await encodeAnimatedGIF({
    width,
    height,
    frames: rgbaFrames,
    delayMs,
    onProgress: options.onEncodeProgress,
  });

  return {
    blob,
    width,
    height,
    frameCount,
    delayMs,
  };
}
