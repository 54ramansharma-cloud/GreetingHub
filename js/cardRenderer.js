/**
 * js/cardRenderer.js
 * Unified high-DPI HTML5 Canvas 2D renderer for Live Preview, Thumbnails, and PNG/JPG Export.
 */

import {
  CARD_WIDTH,
  CARD_HEIGHT,
  getTemplateById,
  getFontStack,
  tracePhotoFramePath,
} from './templates.js';

/**
 * Word-wrap text into lines respecting explicit newlines and maxWidth.
 */
function wrapTextLines(ctx, text, maxWidth) {
  if (!text) return [];
  const paragraphs = String(text).split(/\r?\n/);
  const lines = [];

  for (const para of paragraphs) {
    const trimmed = para.trimEnd();
    if (!trimmed) {
      lines.push('');
      continue;
    }
    const words = trimmed.split(/\s+/);
    let current = '';

    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (ctx.measureText(candidate).width <= maxWidth) {
        current = candidate;
      } else {
        if (current) lines.push(current);
        // Handle single very long word gracefully
        if (ctx.measureText(word).width > maxWidth) {
          let chunk = '';
          for (const ch of word) {
            if (ctx.measureText(chunk + ch).width > maxWidth && chunk) {
              lines.push(chunk);
              chunk = ch;
            } else {
              chunk += ch;
            }
          }
          current = chunk;
        } else {
          current = word;
        }
      }
    }
    if (current) lines.push(current);
  }
  return lines;
}

/**
 * Compute contrast scrim color if text overlaps a photo.
 */
function isDarkColor(hex) {
  const clean = (hex || '#000000').replace('#', '');
  if (clean.length !== 6) return true;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return lum < 0.52;
}

/**
 * Render the complete greeting card state onto a target canvas.
 * Always draws in canonical 1200x1600 coordinates, scaled to fit target canvas dimensions.
 */
export function renderGreetingCard(canvas, state) {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const targetW = canvas.width;
  const targetH = canvas.height;
  const scaleX = targetW / CARD_WIDTH;
  const scaleY = targetH / CARD_HEIGHT;

  ctx.save();
  ctx.clearRect(0, 0, targetW, targetH);
  ctx.scale(scaleX, scaleY);

  const template = getTemplateById(state.templateId);
  const frame = template.photoFrame;
  const photoImg = state.photoImage || null;
  const hasPhoto = Boolean(photoImg && photoImg.complete && photoImg.naturalWidth > 0);

  // 1. Background & Mat
  template.drawBackground(ctx, CARD_WIDTH, CARD_HEIGHT);

  // 2. Photo Frame Decor (backdrops, shadows, or monogram if no photo)
  template.drawPhotoDecor(ctx, frame, hasPhoto);

  // 3. Draw Uploaded/Cropped Photo inside template's custom shape
  if (hasPhoto) {
    ctx.save();
    tracePhotoFramePath(ctx, frame);
    ctx.clip();

    const imgW = photoImg.naturalWidth || photoImg.width;
    const imgH = photoImg.naturalHeight || photoImg.height;
    const coverScale = Math.max(frame.w / imgW, frame.h / imgH);
    const zoom = Math.max(0.8, Math.min(3.2, Number(state.photoZoom ?? 1)));
    const drawW = imgW * coverScale * zoom;
    const drawH = imgH * coverScale * zoom;

    const offsetX = Number(state.photoOffsetX ?? 0) * (frame.w * 0.5);
    const offsetY = Number(state.photoOffsetY ?? 0) * (frame.h * 0.5);

    const drawX = frame.x + (frame.w - drawW) / 2 + offsetX;
    const drawY = frame.y + (frame.h - drawH) / 2 + offsetY;

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(photoImg, drawX, drawY, drawW, drawH);
    ctx.restore();

    // Subtle crisp inner hairline around photo edge
    ctx.save();
    tracePhotoFramePath(ctx, frame);
    ctx.strokeStyle = 'rgba(20, 20, 20, 0.12)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }

  // 4. Foreground ornaments (dividers, wax seals, lotus)
  if (template.drawForegroundOrnaments) {
    template.drawForegroundOrnaments(ctx, CARD_WIDTH, CARD_HEIGHT);
  }

  // 5. Typography Block
  drawGreetingTypography(ctx, template, state, hasPhoto);

  ctx.restore();
}

function drawGreetingTypography(ctx, template, state, hasPhoto) {
  const fontId = state.fontFamily || template.defaultFont;
  const fontStack = getFontStack(fontId);
  const inkColor = state.customTextColor || template.defaultInk;
  const accentColor = state.customTextColor || template.accentInk;
  const textScale = Math.max(0.72, Math.min(1.42, Number(state.textSize ?? 1)));
  const align = state.textAlign || template.textLayout.align || 'center';
  const posKey = state.textPosition || template.textLayout.defaultPos || 'bottom';

  const basePosY = template.textLayout.positions[posKey] ?? template.textLayout.positions.bottom;
  const offsetX = Number(state.textOffsetX ?? 0);
  const offsetY = Number(state.textOffsetY ?? 0);

  const safeLeft = template.id === 'professional-wishes' ? 180 : 140;
  const safeRight = CARD_WIDTH - 140;
  const maxWidth = template.textLayout.maxWidth || (safeRight - safeLeft);

  let anchorX = CARD_WIDTH / 2;
  if (align === 'left') anchorX = safeLeft;
  else if (align === 'right') anchorX = safeRight;
  anchorX += offsetX;

  let cursorY = basePosY + offsetY;

  const receiver = (state.receiverName || '').trim();
  const heading = (state.heading || '').trim();
  const message = (state.message || '').trim();
  const sender = (state.senderName || '').trim();

  // Measure lines first so we can draw a gentle readability scrim if overlapping photo
  const isScript = fontId === 'Great Vibes';
  const receiverSize = Math.round(28 * textScale);
  const headingSize = Math.round((isScript ? 76 : 58) * textScale);
  const messageSize = Math.round(31 * textScale);
  const senderSize = Math.round(30 * textScale);

  ctx.save();
  ctx.textAlign = align;
  ctx.textBaseline = 'top';

  ctx.font = `${isScript ? '400' : '600'} ${headingSize}px ${fontStack}`;
  const headingLines = wrapTextLines(ctx, heading, maxWidth);

  ctx.font = `400 ${messageSize}px "Lora", Georgia, serif`;
  const messageLines = wrapTextLines(ctx, message, maxWidth);

  // Estimate total height for optional scrim
  let totalH = 0;
  if (receiver) totalH += receiverSize + 18;
  if (headingLines.length) totalH += headingLines.length * (headingSize * 1.16) + 20;
  if (messageLines.length) totalH += messageLines.length * (messageSize * 1.44) + 24;
  if (sender) totalH += senderSize + 12;

  // If text is placed over photo (top/middle), add a soft frosted/tinted backing band for effortless legibility
  if (hasPhoto && (posKey === 'top' || posKey === 'middle') && totalH > 0) {
    const padX = 44;
    const padY = 28;
    const bandW = maxWidth + padX * 2;
    const bandX = (CARD_WIDTH - bandW) / 2 + offsetX;
    const bandY = cursorY - padY;
    const bandH = totalH + padY * 2;
    const useDarkBackdrop = !isDarkColor(inkColor);

    ctx.save();
    ctx.fillStyle = useDarkBackdrop ? 'rgba(15, 20, 30, 0.62)' : 'rgba(252, 249, 243, 0.84)';
    ctx.beginPath();
    ctx.roundRect(bandX, bandY, bandW, bandH, 14);
    ctx.fill();
    ctx.restore();
  }

  // Draw Receiver
  if (receiver) {
    ctx.fillStyle = accentColor;
    ctx.font = `600 ${receiverSize}px "Plus Jakarta Sans", sans-serif`;
    const label = /^dear\b|^to\b/i.test(receiver) ? receiver : `Dear ${receiver},`;
    ctx.fillText(label, anchorX, cursorY);
    cursorY += receiverSize + 18;
  }

  // Draw Heading
  if (headingLines.length) {
    ctx.fillStyle = inkColor;
    ctx.font = `${isScript ? '400' : '700'} ${headingSize}px ${fontStack}`;
    const lineH = Math.round(headingSize * 1.15);
    for (const line of headingLines) {
      ctx.fillText(line, anchorX, cursorY);
      cursorY += lineH;
    }
    cursorY += 20;
  }

  // Draw Personal Message
  if (messageLines.length) {
    ctx.fillStyle = inkColor;
    ctx.globalAlpha = 0.92;
    ctx.font = `400 ${messageSize}px "Lora", Georgia, serif`;
    const lineH = Math.round(messageSize * 1.45);
    for (const line of messageLines) {
      if (line) {
        ctx.fillText(line, anchorX, cursorY);
        cursorY += lineH;
      } else {
        cursorY += Math.round(lineH * 0.55);
      }
    }
    ctx.globalAlpha = 1;
    cursorY += 24;
  }

  // Draw Sender Sign-off
  if (sender) {
    ctx.fillStyle = accentColor;
    ctx.font = `italic 600 ${senderSize}px ${fontStack}`;
    const signOff = /^[—\-–]/.test(sender) ? sender : `— ${sender}`;
    ctx.fillText(signOff, anchorX, cursorY);
  }

  ctx.restore();
}

/**
 * Render card at full 1200x1600 resolution into a downloadable Blob (image/png or image/jpeg).
 */
export async function exportCardToBlob(state, mimeType = 'image/png', quality = 0.94) {
  if (document.fonts && document.fonts.ready) {
    await document.fonts.ready;
  }
  const offscreen = document.createElement('canvas');
  offscreen.width = CARD_WIDTH;
  offscreen.height = CARD_HEIGHT;

  if (mimeType === 'image/jpeg') {
    const ctx = offscreen.getContext('2d');
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT);
  }

  renderGreetingCard(offscreen, state);

  return new Promise((resolve, reject) => {
    offscreen.toBlob(
      blob => {
        if (blob) resolve(blob);
        else reject(new Error('Could not generate card image.'));
      },
      mimeType,
      quality
    );
  });
}
