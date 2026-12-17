/**
 * js/templates.js
 * 10 distinct, bespoke Happy New Year 2027 stationery templates.
 * Canonical Canvas Size: 1200 x 1600 (3:4 portrait, print-inspired).
 */

export const CARD_WIDTH = 1200;
export const CARD_HEIGHT = 1600;

export const FONT_OPTIONS = [
  { id: 'Playfair Display', label: 'Playfair Display', style: 'Classic Serif', stack: '"Playfair Display", Georgia, serif' },
  { id: 'Cormorant Garamond', label: 'Cormorant Garamond', style: 'Editorial Luxury', stack: '"Cormorant Garamond", Georgia, serif' },
  { id: 'Cinzel', label: 'Cinzel', style: 'Engraved Roman', stack: '"Cinzel", Georgia, serif' },
  { id: 'Lora', label: 'Lora', style: 'Warm Bookish', stack: '"Lora", Georgia, serif' },
  { id: 'Great Vibes', label: 'Great Vibes', style: 'Calligraphy Script', stack: '"Great Vibes", cursive' },
  { id: 'Plus Jakarta Sans', label: 'Plus Jakarta Sans', style: 'Clean Modern', stack: '"Plus Jakarta Sans", sans-serif' },
  { id: 'Montserrat', label: 'Montserrat', style: 'Geometric Sans', stack: '"Montserrat", sans-serif' },
  { id: 'Rozha One', label: 'Rozha One', style: 'Festive Heritage', stack: '"Rozha One", Georgia, serif' },
];

export function getFontStack(fontId) {
  const found = FONT_OPTIONS.find(f => f.id === fontId);
  return found ? found.stack : FONT_OPTIONS[0].stack;
}

/* ---------- Shared Vector Drawing Helpers ---------- */

function createGoldGradient(ctx, x0, y0, x1, y1, light = '#F2DC9B', mid = '#C89B3C', dark = '#8F6B24') {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  g.addColorStop(0, dark);
  g.addColorStop(0.32, mid);
  g.addColorStop(0.55, light);
  g.addColorStop(0.8, mid);
  g.addColorStop(1, dark);
  return g;
}

function drawRoundedRectPath(ctx, x, y, w, h, r) {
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

export function tracePhotoFramePath(ctx, frame) {
  const { x, y, w, h, shape } = frame;
  ctx.beginPath();
  if (shape === 'circle') {
    const r = Math.min(w, h) / 2;
    ctx.arc(x + w / 2, y + h / 2, r, 0, Math.PI * 2);
    ctx.closePath();
    return;
  }
  if (shape === 'oval') {
    ctx.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, Math.PI * 2);
    ctx.closePath();
    return;
  }
  if (shape === 'arch') {
    const archR = w / 2;
    ctx.moveTo(x, y + h);
    ctx.lineTo(x, y + archR);
    ctx.arc(x + archR, y + archR, archR, Math.PI, 0, false);
    ctx.lineTo(x + w, y + h);
    ctx.closePath();
    return;
  }
  if (shape === 'mughal') {
    // Scalloped Indian heritage arch
    const cx = x + w / 2;
    const archTop = y;
    const shoulderY = y + h * 0.34;
    ctx.moveTo(x, y + h);
    ctx.lineTo(x, shoulderY);
    ctx.quadraticCurveTo(x + w * 0.04, y + h * 0.22, x + w * 0.16, y + h * 0.19);
    ctx.quadraticCurveTo(x + w * 0.22, y + h * 0.09, x + w * 0.36, y + h * 0.09);
    ctx.quadraticCurveTo(cx, archTop - h * 0.03, cx, archTop);
    ctx.quadraticCurveTo(cx, archTop - h * 0.03, x + w * 0.64, y + h * 0.09);
    ctx.quadraticCurveTo(x + w * 0.78, y + h * 0.09, x + w * 0.84, y + h * 0.19);
    ctx.quadraticCurveTo(x + w * 0.96, y + h * 0.22, x + w, shoulderY);
    ctx.lineTo(x + w, y + h);
    ctx.closePath();
    return;
  }
  drawRoundedRectPath(ctx, x, y, w, h, frame.radius || 8);
}

function drawPaperSpeckles() {
  // Intentionally clean velvety finish without dot/speckle noise
}

function drawStarburst(ctx, cx, cy, outerR, innerR, points, color, alpha = 1) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (i * Math.PI) / points - Math.PI / 2;
    const px = cx + Math.cos(angle) * r;
    const py = cy + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawBotanicalSprig(ctx, x, y, scale, angleDeg, leafColor, blossomColor, goldColor) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate((angleDeg * Math.PI) / 180);
  ctx.scale(scale, scale);

  // Main curving stem
  ctx.strokeStyle = leafColor;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(25, -60, 70, -110, 125, -155);
  ctx.stroke();

  // Leaves along stem
  const leaves = [
    { lx: 22, ly: -38, rot: -0.9, len: 38, wid: 14 },
    { lx: 40, ly: -65, rot: 0.45, len: 42, wid: 15 },
    { lx: 64, ly: -92, rot: -0.8, len: 36, wid: 13 },
    { lx: 90, ly: -120, rot: 0.35, len: 34, wid: 12 },
    { lx: 115, ly: -146, rot: -0.3, len: 28, wid: 10 },
  ];

  leaves.forEach(lf => {
    ctx.save();
    ctx.translate(lf.lx, lf.ly);
    ctx.rotate(lf.rot);
    ctx.fillStyle = leafColor;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(lf.len * 0.5, -lf.wid, lf.len, 0);
    ctx.quadraticCurveTo(lf.len * 0.5, lf.wid, 0, 0);
    ctx.fill();
    ctx.restore();
  });

  // Delicate blossom
  const drawFlower = (fx, fy, r) => {
    ctx.save();
    ctx.translate(fx, fy);
    ctx.fillStyle = blossomColor;
    for (let p = 0; p < 5; p++) {
      ctx.save();
      ctx.rotate((p * Math.PI * 2) / 5);
      ctx.beginPath();
      ctx.ellipse(0, -r * 0.7, r * 0.45, r * 0.7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = goldColor;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.32, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  drawFlower(42, -55, 22);
  drawFlower(92, -118, 16);

  // Gold berries
  ctx.fillStyle = goldColor;
  [[62, -72], [75, -80], [110, -135]].forEach(([bx, by]) => {
    ctx.beginPath();
    ctx.arc(bx, by, 5, 0, Math.PI * 2);
    ctx.fill();
  });

  ctx.restore();
}

function drawMandalaCorner(ctx, cx, cy, radius, goldColor, crimsonColor) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = goldColor;
  ctx.lineWidth = 2;

  for (let ring = 0.4; ring <= 1; ring += 0.3) {
    ctx.beginPath();
    ctx.arc(0, 0, radius * ring, 0, Math.PI * 2);
    ctx.stroke();
  }

  const petals = 12;
  for (let i = 0; i < petals; i++) {
    ctx.save();
    ctx.rotate((i * Math.PI * 2) / petals);
    ctx.beginPath();
    ctx.moveTo(0, -radius * 0.42);
    ctx.quadraticCurveTo(radius * 0.16, -radius * 0.72, 0, -radius * 0.98);
    ctx.quadraticCurveTo(-radius * 0.16, -radius * 0.72, 0, -radius * 0.42);
    ctx.fillStyle = i % 2 === 0 ? 'rgba(217, 119, 6, 0.22)' : 'rgba(155, 28, 28, 0.16)';
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  ctx.fillStyle = crimsonColor;
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.18, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/* ---------- 10 Bespoke Templates ---------- */

export const OCCASIONS = [
  { id: 'Birthday', name: 'Birthday', tagline: 'Ribbon keepsakes & celebratory wishes', accent: '#F07868' },
  { id: 'Wedding', name: 'Wedding', tagline: 'Ivory botanical suites & vows', accent: '#D5B16D' },
  { id: 'Love', name: 'Love', tagline: 'Intimate notes, wax seals & keepsakes', accent: '#E06D53' },
  { id: 'Festivals', name: 'Festivals', tagline: 'Diya light, marigolds & heritage motifs', accent: '#D97706' },
  { id: 'New Year', name: 'New Year', tagline: 'Ten original 2027 stationery editions', accent: '#17243A' },
  { id: 'Party & Events', name: 'Party & Events', tagline: 'Gala invitations & evening RSVP cards', accent: '#7C62B5' },
  { id: 'Travel & Tour', name: 'Travel & Tour', tagline: 'Postcard stamps & memory dispatches', accent: '#2D6A5B' },
];

export const TEMPLATES = [
  {
    id: 'premium-gold',
    name: 'Premium Gold New Year 2027',
    category: 'Classic',
    occasion: 'New Year',
    tier: 'Free',
    price: 0,
    description: 'Warm ivory cardstock with antique gold arch frame and engraved Art-Deco corners.',
    defaultFont: 'Playfair Display',
    defaultInk: '#1D232E',
    accentInk: '#9E7429',
    bgSample: '#FBF7EE',
    swatches: ['#1D232E', '#9E7429', '#5A4217', '#7A2326', '#2D3E35'],
    photoFrame: { x: 260, y: 205, w: 680, h: 680, shape: 'arch' },
    textLayout: {
      align: 'center',
      x: 600,
      maxWidth: 920,
      positions: { top: 230, middle: 740, bottom: 965 },
      defaultPos: 'bottom',
    },
    drawBackground(ctx, W, H) {
      ctx.fillStyle = '#FBF7EE';
      ctx.fillRect(0, 0, W, H);
      drawPaperSpeckles(ctx, W, H, 'rgba(140, 108, 45, 0.045)', 320);

      // Subtle inner warm glow
      const radial = ctx.createRadialGradient(W / 2, H * 0.42, 60, W / 2, H * 0.45, 760);
      radial.addColorStop(0, 'rgba(255,255,255,0.65)');
      radial.addColorStop(1, 'rgba(235, 224, 198, 0.25)');
      ctx.fillStyle = radial;
      ctx.fillRect(0, 0, W, H);

      const gold = createGoldGradient(ctx, 0, 0, W, H);
      // Outer hairline double border
      ctx.strokeStyle = gold;
      ctx.lineWidth = 4;
      ctx.strokeRect(48, 48, W - 96, H - 96);
      ctx.lineWidth = 1.5;
      ctx.strokeRect(64, 64, W - 128, H - 128);

      // Art-Deco clipped corner brackets
      const cLen = 58;
      [[64, 64, 1, 1], [W - 64, 64, -1, 1], [64, H - 64, 1, -1], [W - 64, H - 64, -1, -1]].forEach(([cx, cy, dx, dy]) => {
        ctx.save();
        ctx.strokeStyle = gold;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(cx, cy + dy * cLen);
        ctx.lineTo(cx + dx * 18, cy + dy * 18);
        ctx.lineTo(cx + dx * cLen, cy);
        ctx.stroke();
        ctx.restore();
      });

      // Top engraved 2027 crest
      ctx.save();
      ctx.fillStyle = '#9E7429';
      ctx.font = '600 32px "Cinzel", Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('·  2027  ·', W / 2, 134);
      ctx.font = '500 18px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = '#7A6845';
      ctx.fillText('CELEBRATING A NEW CHAPTER', W / 2, 168);
      ctx.restore();
    },
    drawPhotoDecor(ctx, frame, hasPhoto) {
      const gold = createGoldGradient(ctx, frame.x, frame.y, frame.x + frame.w, frame.y + frame.h);
      ctx.save();
      tracePhotoFramePath(ctx, { x: frame.x - 10, y: frame.y - 10, w: frame.w + 20, h: frame.h + 20, shape: 'arch' });
      ctx.strokeStyle = gold;
      ctx.lineWidth = 3;
      ctx.stroke();

      if (!hasPhoto) {
        tracePhotoFramePath(ctx, frame);
        ctx.fillStyle = '#F3EBDA';
        ctx.fill();
        ctx.fillStyle = '#9E7429';
        ctx.font = '600 108px "Cormorant Garamond", Georgia, serif';
        ctx.textAlign = 'center';
        ctx.fillText('2027', frame.x + frame.w / 2, frame.y + frame.h * 0.56);
        ctx.font = '500 22px "Plus Jakarta Sans", sans-serif';
        ctx.fillStyle = '#7C6D50';
        ctx.fillText('ADD YOUR PHOTO OR KEEP MONOGRAM', frame.x + frame.w / 2, frame.y + frame.h * 0.67);
      }
      ctx.restore();
    },
    drawForegroundOrnaments(ctx, W, H) {
      const gold = createGoldGradient(ctx, 200, 910, 1000, 910);
      ctx.save();
      ctx.strokeStyle = gold;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(310, 922);
      ctx.lineTo(540, 922);
      ctx.moveTo(660, 922);
      ctx.lineTo(890, 922);
      ctx.stroke();
      drawStarburst(ctx, W / 2, 922, 14, 5, 4, '#C89B3C', 0.9);
      ctx.restore();
    },
  },

  {
    id: 'royal-black-gold',
    name: 'Royal Black and Gold',
    category: 'Classic',
    occasion: 'New Year',
    tier: 'Premium',
    price: 4,
    description: 'Deep obsidian velvet backdrop paired with 24k gold corner brackets and bold gala typography.',
    defaultFont: 'Cinzel',
    defaultInk: '#F6F0E1',
    accentInk: '#E7C873',
    bgSample: '#12151C',
    swatches: ['#F6F0E1', '#E7C873', '#FFFFFF', '#D9B664', '#E5B4A8'],
    photoFrame: { x: 220, y: 245, w: 760, h: 610, shape: 'rect', radius: 4 },
    textLayout: {
      align: 'center',
      x: 600,
      maxWidth: 940,
      positions: { top: 210, middle: 710, bottom: 940 },
      defaultPos: 'bottom',
    },
    drawBackground(ctx, W, H) {
      const bg = ctx.createLinearGradient(0, 0, W, H);
      bg.addColorStop(0, '#0E1117');
      bg.addColorStop(0.5, '#171C26');
      bg.addColorStop(1, '#0B0D12');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      drawPaperSpeckles(ctx, W, H, 'rgba(231, 200, 115, 0.04)', 220);

      const gold = createGoldGradient(ctx, 0, 0, W, H, '#F7E3A1', '#D4AF37', '#8E6B1E');
      ctx.strokeStyle = gold;
      ctx.lineWidth = 2;
      ctx.strokeRect(56, 56, W - 112, H - 112);

      // Subtle architectural 2027 watermark at top
      ctx.save();
      ctx.fillStyle = 'rgba(212, 175, 55, 0.14)';
      ctx.font = '700 138px "Cinzel", Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('2027', W / 2, 196);

      ctx.fillStyle = '#E7C873';
      ctx.font = '500 22px "Cinzel", Georgia, serif';
      ctx.fillText('HAPPY NEW YEAR', W / 2, 134);
      ctx.restore();
    },
    drawPhotoDecor(ctx, frame, hasPhoto) {
      const gold = createGoldGradient(ctx, frame.x, frame.y, frame.x + frame.w, frame.y + frame.h, '#F7E3A1', '#D4AF37', '#8E6B1E');
      ctx.save();
      ctx.strokeStyle = gold;
      ctx.lineWidth = 3;
      ctx.strokeRect(frame.x - 14, frame.y - 14, frame.w + 28, frame.h + 28);

      // Corner brass L-brackets
      const b = 34;
      ctx.lineWidth = 6;
      [
        [frame.x - 22, frame.y - 22, 1, 1],
        [frame.x + frame.w + 22, frame.y - 22, -1, 1],
        [frame.x - 22, frame.y + frame.h + 22, 1, -1],
        [frame.x + frame.w + 22, frame.y + frame.h + 22, -1, -1],
      ].forEach(([bx, by, dx, dy]) => {
        ctx.beginPath();
        ctx.moveTo(bx, by + dy * b);
        ctx.lineTo(bx, by);
        ctx.lineTo(bx + dx * b, by);
        ctx.stroke();
      });

      if (!hasPhoto) {
        ctx.fillStyle = '#181E29';
        ctx.fillRect(frame.x, frame.y, frame.w, frame.h);
        drawStarburst(ctx, frame.x + frame.w / 2, frame.y + frame.h * 0.42, 46, 16, 8, '#D4AF37', 0.85);
        ctx.fillStyle = '#D4AF37';
        ctx.font = '600 32px "Cinzel", Georgia, serif';
        ctx.textAlign = 'center';
        ctx.fillText('MMXXVII', frame.x + frame.w / 2, frame.y + frame.h * 0.68);
      }
      ctx.restore();
    },
    drawForegroundOrnaments(ctx, W, H) {
      ctx.save();
      const gold = createGoldGradient(ctx, 280, 895, 920, 895, '#F7E3A1', '#D4AF37', '#8E6B1E');
      ctx.strokeStyle = gold;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(280, 895);
      ctx.lineTo(920, 895);
      ctx.stroke();
      ctx.restore();
    },
  },

  {
    id: 'red-gold-celebration',
    name: 'Red and Golden Celebration',
    category: 'Celebration',
    occasion: 'New Year',
    tier: 'Premium',
    price: 4,
    description: 'Rich festive crimson mat with celebratory golden starbursts and ribbon banner.',
    defaultFont: 'Playfair Display',
    defaultInk: '#2B1416',
    accentInk: '#8B1E24',
    bgSample: '#7A171D',
    swatches: ['#2B1416', '#8B1E24', '#9E7429', '#1D232E', '#57282A'],
    photoFrame: { x: 240, y: 205, w: 720, h: 615, shape: 'rect', radius: 12 },
    textLayout: {
      align: 'center',
      x: 600,
      maxWidth: 860,
      positions: { top: 245, middle: 740, bottom: 965 },
      defaultPos: 'bottom',
    },
    drawBackground(ctx, W, H) {
      const crimson = ctx.createLinearGradient(0, 0, 0, H);
      crimson.addColorStop(0, '#8A1C22');
      crimson.addColorStop(1, '#581014');
      ctx.fillStyle = crimson;
      ctx.fillRect(0, 0, W, H);

      // Subtle golden starbursts on the crimson mat
      [[115, 130, 26], [1085, 145, 22], [100, 1450, 22], [1095, 1440, 28], [190, 95, 12], [1010, 95, 14]].forEach(([sx, sy, sr]) => {
        drawStarburst(ctx, sx, sy, sr, sr * 0.34, 8, '#F2CF78', 0.45);
      });

      // Warm parchment inner card panel
      ctx.save();
      ctx.shadowColor = 'rgba(20, 4, 6, 0.35)';
      ctx.shadowBlur = 30;
      ctx.shadowOffsetY = 12;
      drawRoundedRectPath(ctx, 88, 92, W - 176, H - 184, 14);
      ctx.fillStyle = '#FFF9F1';
      ctx.fill();
      ctx.restore();

      ctx.strokeStyle = '#D9AC54';
      ctx.lineWidth = 3;
      drawRoundedRectPath(ctx, 104, 108, W - 208, H - 216, 10);
      ctx.stroke();

      // Top festive banner pill
      ctx.save();
      drawRoundedRectPath(ctx, 370, 62, 460, 64, 32);
      ctx.fillStyle = '#D9AC54';
      ctx.fill();
      ctx.strokeStyle = '#FFF9F1';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.fillStyle = '#4E0E12';
      ctx.font = '700 26px "Cinzel", Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('CELEBRATE 2027', W / 2, 103);
      ctx.restore();
    },
    drawPhotoDecor(ctx, frame, hasPhoto) {
      ctx.save();
      ctx.strokeStyle = '#8A1C22';
      ctx.lineWidth = 4;
      drawRoundedRectPath(ctx, frame.x - 10, frame.y - 10, frame.w + 20, frame.h + 20, 16);
      ctx.stroke();
      if (!hasPhoto) {
        drawRoundedRectPath(ctx, frame.x, frame.y, frame.w, frame.h, 12);
        ctx.fillStyle = '#F7EBDD';
        ctx.fill();
        drawStarburst(ctx, frame.x + frame.w / 2, frame.y + frame.h * 0.43, 52, 18, 8, '#C9963B', 0.85);
        ctx.fillStyle = '#8A1C22';
        ctx.font = '700 68px "Playfair Display", Georgia, serif';
        ctx.textAlign = 'center';
        ctx.fillText('2027', frame.x + frame.w / 2, frame.y + frame.h * 0.68);
      }
      ctx.restore();
    },
    drawForegroundOrnaments(ctx, W, H) {
      ctx.save();
      drawStarburst(ctx, W / 2, 890, 18, 6, 8, '#8A1C22', 0.85);
      ctx.strokeStyle = '#D9AC54';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(260, 890);
      ctx.lineTo(560, 890);
      ctx.moveTo(640, 890);
      ctx.lineTo(940, 890);
      ctx.stroke();
      ctx.restore();
    },
  },

  {
    id: 'floral-new-year',
    name: 'Beautiful Floral New Year',
    category: 'Personal',
    occasion: 'New Year',
    tier: 'Free',
    price: 0,
    description: 'Hand-drawn botanical sprigs, blush blossoms and oval cameo frame on soft blush linen.',
    defaultFont: 'Cormorant Garamond',
    defaultInk: '#2F3D34',
    accentInk: '#B26762',
    bgSample: '#FAF5F0',
    swatches: ['#2F3D34', '#B26762', '#8F6B24', '#4A3B39', '#1D232E'],
    photoFrame: { x: 290, y: 185, w: 620, h: 680, shape: 'oval' },
    textLayout: {
      align: 'center',
      x: 600,
      maxWidth: 900,
      positions: { top: 210, middle: 740, bottom: 960 },
      defaultPos: 'bottom',
    },
    drawBackground(ctx, W, H) {
      ctx.fillStyle = '#FAF5F0';
      ctx.fillRect(0, 0, W, H);
      drawPaperSpeckles(ctx, W, H, 'rgba(93, 116, 97, 0.045)', 280);

      ctx.strokeStyle = '#D6C5B2';
      ctx.lineWidth = 2;
      drawRoundedRectPath(ctx, 56, 56, W - 112, H - 112, 24);
      ctx.stroke();

      // Botanical corner flourishes
      drawBotanicalSprig(ctx, 90, 290, 1.15, 10, '#5D7461', '#D48C86', '#C29A49');
      drawBotanicalSprig(ctx, 1110, 290, 1.15, 80, '#5D7461', '#D48C86', '#C29A49');
      drawBotanicalSprig(ctx, 110, 1480, 1.05, -20, '#5D7461', '#D48C86', '#C29A49');
      drawBotanicalSprig(ctx, 1090, 1480, 1.05, -160, '#5D7461', '#D48C86', '#C29A49');

      ctx.save();
      ctx.fillStyle = '#5D7461';
      ctx.font = '600 26px "Cormorant Garamond", Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('WISHING YOU A BLOOMING 2027', W / 2, 128);
      ctx.restore();
    },
    drawPhotoDecor(ctx, frame, hasPhoto) {
      ctx.save();
      tracePhotoFramePath(ctx, { x: frame.x - 12, y: frame.y - 12, w: frame.w + 24, h: frame.h + 24, shape: 'oval' });
      ctx.strokeStyle = '#C29A49';
      ctx.lineWidth = 3;
      ctx.stroke();

      if (!hasPhoto) {
        tracePhotoFramePath(ctx, frame);
        ctx.fillStyle = '#F2EAE1';
        ctx.fill();
        ctx.fillStyle = '#5D7461';
        ctx.font = '600 98px "Cormorant Garamond", Georgia, serif';
        ctx.textAlign = 'center';
        ctx.fillText('2027', frame.x + frame.w / 2, frame.y + frame.h * 0.54);
      }
      ctx.restore();
    },
    drawForegroundOrnaments(ctx, W, H) {
      ctx.save();
      ctx.strokeStyle = '#C29A49';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(390, 912);
      ctx.lineTo(810, 912);
      ctx.stroke();
      ctx.restore();
    },
  },

  {
    id: 'family-greeting',
    name: 'Family New Year Greeting',
    category: 'Personal',
    occasion: 'New Year',
    tier: 'Free',
    price: 0,
    description: 'Heirloom keepsake Polaroid frame with stitched linen border and warm hearth tones.',
    defaultFont: 'Lora',
    defaultInk: '#2E251F',
    accentInk: '#A34F37',
    bgSample: '#F5EDE2',
    swatches: ['#2E251F', '#A34F37', '#2B4639', '#8C6726', '#1D232E'],
    photoFrame: { x: 185, y: 215, w: 830, h: 600, shape: 'rect', radius: 4 },
    textLayout: {
      align: 'center',
      x: 600,
      maxWidth: 920,
      positions: { top: 230, middle: 740, bottom: 970 },
      defaultPos: 'bottom',
    },
    drawBackground(ctx, W, H) {
      ctx.fillStyle = '#F5EDE2';
      ctx.fillRect(0, 0, W, H);
      drawPaperSpeckles(ctx, W, H, 'rgba(70, 50, 30, 0.04)', 260);

      // Dashed stitched warm border
      ctx.save();
      ctx.setLineDash([12, 10]);
      ctx.strokeStyle = '#C8B8A2';
      ctx.lineWidth = 2.5;
      drawRoundedRectPath(ctx, 56, 56, W - 112, H - 112, 14);
      ctx.stroke();
      ctx.restore();

      // Keepsake header
      ctx.save();
      ctx.fillStyle = '#2B4639';
      ctx.font = '600 22px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('FROM OUR HOME TO YOURS · 2027', W / 2, 130);
      ctx.restore();
    },
    drawPhotoDecor(ctx, frame, hasPhoto) {
      // Polaroid white paper frame behind photo
      ctx.save();
      ctx.shadowColor = 'rgba(46, 37, 31, 0.16)';
      ctx.shadowBlur = 24;
      ctx.shadowOffsetY = 10;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(frame.x - 28, frame.y - 28, frame.w + 56, frame.h + 98);
      ctx.restore();

      // Washi tape accents on top corners
      ctx.save();
      ctx.fillStyle = 'rgba(181, 93, 67, 0.55)';
      ctx.translate(frame.x + 24, frame.y - 24);
      ctx.rotate(-0.35);
      ctx.fillRect(-55, -18, 110, 36);
      ctx.restore();

      ctx.save();
      ctx.fillStyle = 'rgba(47, 75, 62, 0.45)';
      ctx.translate(frame.x + frame.w - 24, frame.y - 24);
      ctx.rotate(0.32);
      ctx.fillRect(-55, -18, 110, 36);
      ctx.restore();

      if (!hasPhoto) {
        ctx.fillStyle = '#EFE6DA';
        ctx.fillRect(frame.x, frame.y, frame.w, frame.h);
        ctx.fillStyle = '#A34F37';
        ctx.font = '700 84px "Lora", Georgia, serif';
        ctx.textAlign = 'center';
        ctx.fillText('2027', frame.x + frame.w / 2, frame.y + frame.h * 0.55);
      }

      // Handwritten Polaroid caption line
      ctx.save();
      ctx.fillStyle = '#6B5C50';
      ctx.font = 'italic 500 28px "Lora", Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('New Year Memories · 2027', frame.x + frame.w / 2, frame.y + frame.h + 44);
      ctx.restore();
    },
    drawForegroundOrnaments() {},
  },

  {
    id: 'friends-greeting',
    name: 'Friends New Year Greeting',
    category: 'Celebration',
    occasion: 'New Year',
    tier: 'Free',
    price: 0,
    description: 'Midnight navy backdrop, coral & amber confetti bursts, and angled instant-film frame.',
    defaultFont: 'Montserrat',
    defaultInk: '#FFFFFF',
    accentInk: '#F4C95D',
    bgSample: '#1B2A4A',
    swatches: ['#FFFFFF', '#F4C95D', '#F28F79', '#DCE8FF', '#1D232E'],
    photoFrame: { x: 215, y: 215, w: 770, h: 610, shape: 'rect', radius: 10 },
    textLayout: {
      align: 'center',
      x: 600,
      maxWidth: 920,
      positions: { top: 205, middle: 710, bottom: 945 },
      defaultPos: 'bottom',
    },
    drawBackground(ctx, W, H) {
      const navy = ctx.createLinearGradient(0, 0, W, H);
      navy.addColorStop(0, '#1B2A4A');
      navy.addColorStop(1, '#121D35');
      ctx.fillStyle = navy;
      ctx.fillRect(0, 0, W, H);

      // Playful geometric confetti pills & dots
      const confetti = [
        [130, 150, '#E06D53', 14], [1050, 175, '#F4C95D', 16],
        [110, 880, '#F4C95D', 12], [1080, 920, '#E06D53', 14],
        [165, 1430, '#85B6FF', 13], [1030, 1410, '#F4C95D', 15],
      ];
      confetti.forEach(([cx, cy, col, r]) => {
        drawStarburst(ctx, cx, cy, r * 1.4, r * 0.45, 6, col, 0.85);
      });

      ctx.save();
      ctx.fillStyle = '#F4C95D';
      ctx.font = '700 26px "Montserrat", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('CHEERS TO 2027!', W / 2, 126);
      ctx.restore();
    },
    drawPhotoDecor(ctx, frame, hasPhoto) {
      // Polaroid tilted backing frame behind upright photo
      ctx.save();
      ctx.translate(frame.x + frame.w / 2, frame.y + frame.h / 2);
      ctx.rotate(-0.025);
      ctx.fillStyle = '#F4C95D';
      drawRoundedRectPath(ctx, -frame.w / 2 - 14, -frame.h / 2 - 14, frame.w + 28, frame.h + 28, 14);
      ctx.fill();
      ctx.restore();

      ctx.save();
      ctx.fillStyle = '#FFFFFF';
      drawRoundedRectPath(ctx, frame.x - 16, frame.y - 16, frame.w + 32, frame.h + 32, 12);
      ctx.fill();
      if (!hasPhoto) {
        drawRoundedRectPath(ctx, frame.x, frame.y, frame.w, frame.h, 8);
        ctx.fillStyle = '#253860';
        ctx.fill();
        ctx.fillStyle = '#F4C95D';
        ctx.font = '700 96px "Montserrat", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('2027', frame.x + frame.w / 2, frame.y + frame.h * 0.56);
      }
      ctx.restore();
    },
    drawForegroundOrnaments(ctx, W, H) {
      ctx.save();
      ctx.fillStyle = '#E06D53';
      drawRoundedRectPath(ctx, W / 2 - 60, 882, 120, 6, 3);
      ctx.fill();
      ctx.restore();
    },
  },

  {
    id: 'romantic-greeting',
    name: 'Romantic New Year Greeting',
    category: 'Personal',
    occasion: 'New Year',
    tier: 'Free',
    price: 0,
    description: 'Deep burgundy love-letter layout with oval vignette, rose-gold lines and wax seal.',
    defaultFont: 'Great Vibes',
    defaultInk: '#FDEEE8',
    accentInk: '#E8B8A8',
    bgSample: '#3B131D',
    swatches: ['#FDEEE8', '#E8B8A8', '#F2D096', '#FFFFFF', '#D8969C'],
    photoFrame: { x: 295, y: 185, w: 610, h: 660, shape: 'oval' },
    textLayout: {
      align: 'center',
      x: 600,
      maxWidth: 920,
      positions: { top: 210, middle: 740, bottom: 955 },
      defaultPos: 'bottom',
    },
    drawBackground(ctx, W, H) {
      const wine = ctx.createRadialGradient(W / 2, H * 0.35, 80, W / 2, H * 0.5, 900);
      wine.addColorStop(0, '#531B29');
      wine.addColorStop(1, '#2B0D14');
      ctx.fillStyle = wine;
      ctx.fillRect(0, 0, W, H);

      ctx.strokeStyle = 'rgba(232, 197, 184, 0.45)';
      ctx.lineWidth = 2;
      drawRoundedRectPath(ctx, 60, 60, W - 120, H - 120, 28);
      ctx.stroke();

      ctx.save();
      ctx.fillStyle = '#E8C5B8';
      ctx.font = '500 22px "Cormorant Garamond", Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('ANOTHER YEAR TOGETHER · 2027', W / 2, 128);
      ctx.restore();
    },
    drawPhotoDecor(ctx, frame, hasPhoto) {
      ctx.save();
      tracePhotoFramePath(ctx, { x: frame.x - 14, y: frame.y - 14, w: frame.w + 28, h: frame.h + 28, shape: 'oval' });
      ctx.strokeStyle = '#E8C5B8';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      if (!hasPhoto) {
        tracePhotoFramePath(ctx, frame);
        ctx.fillStyle = '#491723';
        ctx.fill();
        ctx.fillStyle = '#E8C5B8';
        ctx.font = '400 110px "Great Vibes", cursive';
        ctx.textAlign = 'center';
        ctx.fillText('2027', frame.x + frame.w / 2, frame.y + frame.h * 0.55);
      }
      ctx.restore();
    },
    drawForegroundOrnaments(ctx, W, H) {
      // Wax seal at bottom of oval frame
      const sx = W / 2;
      const sy = 858;
      ctx.save();
      ctx.fillStyle = '#8E2837';
      ctx.beginPath();
      ctx.arc(sx, sy, 36, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#E8C5B8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(sx, sy, 28, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#FDEEE8';
      ctx.font = '600 22px "Cormorant Garamond", Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('27', sx, sy + 8);
      ctx.restore();
    },
  },

  {
    id: 'professional-wishes',
    name: 'Professional New Year Wishes',
    category: 'Formal',
    occasion: 'New Year',
    tier: 'Free',
    price: 0,
    description: 'Executive asymmetric slate-navy and crisp white grid tailored for clients and teams.',
    defaultFont: 'Plus Jakarta Sans',
    defaultInk: '#162238',
    accentInk: '#A37E3E',
    bgSample: '#FFFFFF',
    swatches: ['#162238', '#A37E3E', '#2F4368', '#4A5568', '#0F172A'],
    photoFrame: { x: 180, y: 175, w: 880, h: 610, shape: 'rect', radius: 6 },
    textLayout: {
      align: 'left',
      x: 180,
      maxWidth: 880,
      positions: { top: 200, middle: 700, bottom: 895 },
      defaultPos: 'bottom',
    },
    drawBackground(ctx, W, H) {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, W, H);

      // Left architectural slate-navy column stripe
      ctx.fillStyle = '#162238';
      ctx.fillRect(0, 0, 108, H);

      // Brushed brass hairline divider
      ctx.fillStyle = '#B08D57';
      ctx.fillRect(108, 0, 6, H);

      // Top metadata line
      ctx.save();
      ctx.fillStyle = '#64748B';
      ctx.font = '600 18px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('SEASON’S GREETINGS & BEST WISHES', 180, 112);

      ctx.fillStyle = '#B08D57';
      ctx.font = '700 28px "Cinzel", Georgia, serif';
      ctx.textAlign = 'right';
      ctx.fillText('2027', W - 140, 114);
      ctx.restore();
    },
    drawPhotoDecor(ctx, frame, hasPhoto) {
      ctx.save();
      ctx.strokeStyle = '#E2E8F0';
      ctx.lineWidth = 2;
      drawRoundedRectPath(ctx, frame.x - 1, frame.y - 1, frame.w + 2, frame.h + 2, 6);
      ctx.stroke();

      if (!hasPhoto) {
        drawRoundedRectPath(ctx, frame.x, frame.y, frame.w, frame.h, 6);
        ctx.fillStyle = '#F1F5F9';
        ctx.fill();
        ctx.fillStyle = '#162238';
        ctx.font = '700 84px "Plus Jakarta Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('2027', frame.x + frame.w / 2, frame.y + frame.h * 0.56);
      }
      ctx.restore();
    },
    drawForegroundOrnaments(ctx, W, H) {
      ctx.save();
      ctx.fillStyle = '#B08D57';
      ctx.fillRect(180, 838, 96, 4);
      ctx.restore();
    },
  },

  {
    id: 'minimal-white-gold',
    name: 'Minimal White and Gold',
    category: 'Formal',
    occasion: 'New Year',
    tier: 'Free',
    price: 0,
    description: 'Museum-grade gallery mat with generous whitespace, fine gold rule and clean serif poise.',
    defaultFont: 'Cormorant Garamond',
    defaultInk: '#1A1A1A',
    accentInk: '#A37D34',
    bgSample: '#FFFFFF',
    swatches: ['#1A1A1A', '#A37D34', '#4B5563', '#131A26', '#7A2326'],
    photoFrame: { x: 310, y: 230, w: 580, h: 580, shape: 'rect', radius: 2 },
    textLayout: {
      align: 'center',
      x: 600,
      maxWidth: 840,
      positions: { top: 220, middle: 740, bottom: 945 },
      defaultPos: 'bottom',
    },
    drawBackground(ctx, W, H) {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, W, H);

      // Wide gallery mat subtle frame
      ctx.strokeStyle = '#EDE9E0';
      ctx.lineWidth = 2;
      ctx.strokeRect(86, 86, W - 172, H - 172);

      ctx.save();
      ctx.fillStyle = '#A37D34';
      ctx.font = '500 20px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('2027', W / 2, 168);
      ctx.restore();
    },
    drawPhotoDecor(ctx, frame, hasPhoto) {
      ctx.save();
      ctx.strokeStyle = '#C8A760';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(frame.x - 16, frame.y - 16, frame.w + 32, frame.h + 32);

      if (!hasPhoto) {
        ctx.fillStyle = '#FAF8F4';
        ctx.fillRect(frame.x, frame.y, frame.w, frame.h);
        ctx.fillStyle = '#A37D34';
        ctx.font = '500 92px "Cormorant Garamond", Georgia, serif';
        ctx.textAlign = 'center';
        ctx.fillText('27', frame.x + frame.w / 2, frame.y + frame.h * 0.56);
      }
      ctx.restore();
    },
    drawForegroundOrnaments(ctx, W, H) {
      ctx.save();
      ctx.strokeStyle = '#C8A760';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(520, 882);
      ctx.lineTo(680, 882);
      ctx.stroke();
      ctx.restore();
    },
  },

  {
    id: 'traditional-indian',
    name: 'Traditional Indian New Year Design',
    category: 'Cultural',
    occasion: 'New Year',
    tier: 'Premium',
    price: 4,
    description: 'Sandalwood cream, marigold toran garland, mandala corners and auspicious Mughal arch frame.',
    defaultFont: 'Rozha One',
    defaultInk: '#5C1315',
    accentInk: '#B85D08',
    bgSample: '#FFF7E8',
    swatches: ['#5C1315', '#B85D08', '#8F5B12', '#1F2937', '#7F1D1D'],
    photoFrame: { x: 270, y: 215, w: 660, h: 655, shape: 'mughal' },
    textLayout: {
      align: 'center',
      x: 600,
      maxWidth: 900,
      positions: { top: 245, middle: 740, bottom: 960 },
      defaultPos: 'bottom',
    },
    drawBackground(ctx, W, H) {
      ctx.fillStyle = '#FFF7E8';
      ctx.fillRect(0, 0, W, H);
      drawPaperSpeckles(ctx, W, H, 'rgba(184, 93, 8, 0.045)', 300);

      // Rich vermilion outer frame
      ctx.strokeStyle = '#9B1C1C';
      ctx.lineWidth = 18;
      ctx.strokeRect(32, 32, W - 64, H - 64);

      // Temple gold inner border
      ctx.strokeStyle = '#D97706';
      ctx.lineWidth = 4;
      ctx.strokeRect(56, 56, W - 112, H - 112);

      // 4 Mandala corners
      drawMandalaCorner(ctx, 98, 98, 68, '#D97706', '#9B1C1C');
      drawMandalaCorner(ctx, W - 98, 98, 68, '#D97706', '#9B1C1C');
      drawMandalaCorner(ctx, 98, H - 98, 68, '#D97706', '#9B1C1C');
      drawMandalaCorner(ctx, W - 98, H - 98, 68, '#D97706', '#9B1C1C');

      // Hanging marigold toran garland along top edge
      ctx.save();
      for (let gx = 200; gx <= 1000; gx += 160) {
        ctx.strokeStyle = '#2F6B3B';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(gx - 80, 62);
        ctx.quadraticCurveTo(gx, 118, gx + 80, 62);
        ctx.stroke();

        // Marigold blooms
        [gx - 42, gx, gx + 42].forEach((fx, idx) => {
          const fy = idx === 1 ? 92 : 80;
          ctx.fillStyle = idx === 1 ? '#D97706' : '#F59E0B';
          ctx.beginPath();
          ctx.arc(fx, fy, idx === 1 ? 15 : 11, 0, Math.PI * 2);
          ctx.fill();
        });
      }

      ctx.fillStyle = '#9B1C1C';
      ctx.font = '600 22px "Cinzel", Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('SHUBH NAVA VARSHA · 2027', W / 2, 162);
      ctx.restore();
    },
    drawPhotoDecor(ctx, frame, hasPhoto) {
      ctx.save();
      tracePhotoFramePath(ctx, { x: frame.x - 10, y: frame.y - 10, w: frame.w + 20, h: frame.h + 20, shape: 'mughal' });
      ctx.strokeStyle = '#D97706';
      ctx.lineWidth = 5;
      ctx.stroke();

      if (!hasPhoto) {
        tracePhotoFramePath(ctx, frame);
        ctx.fillStyle = '#FCECD2';
        ctx.fill();
        ctx.fillStyle = '#9B1C1C';
        ctx.font = '400 104px "Rozha One", Georgia, serif';
        ctx.textAlign = 'center';
        ctx.fillText('2027', frame.x + frame.w / 2, frame.y + frame.h * 0.56);
      }
      ctx.restore();
    },
    drawForegroundOrnaments(ctx, W, H) {
      // Auspicious lotus divider
      ctx.save();
      const lx = W / 2;
      const ly = 910;
      ctx.strokeStyle = '#D97706';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(260, ly);
      ctx.lineTo(540, ly);
      ctx.moveTo(660, ly);
      ctx.lineTo(940, ly);
      ctx.stroke();

      ctx.fillStyle = '#9B1C1C';
      for (let a = -2; a <= 2; a++) {
        ctx.save();
        ctx.translate(lx, ly + 4);
        ctx.rotate(a * 0.35);
        ctx.beginPath();
        ctx.ellipse(0, -14, 7, 15, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();
    },
  },

  {
    id: 'birthday-confetti',
    name: 'Coral Ribbon Birthday',
    category: 'Celebration',
    occasion: 'Birthday',
    tier: 'Free',
    price: 0,
    defaultHeading: 'Happy Birthday!',
    defaultMessage: 'Wishing you a joyful year ahead filled with warm mornings, good health, and unforgettable celebrations.',
    description: 'Warm cream stationery with coral ribbon arch, delicate confetti stars, and playful serif lockup.',
    defaultFont: 'Playfair Display',
    defaultInk: '#17243A',
    accentInk: '#DC5F4F',
    bgSample: '#FFF9F1',
    swatches: ['#17243A', '#DC5F4F', '#B48E49', '#252B35', '#5C438A'],
    photoFrame: { x: 250, y: 195, w: 700, h: 660, shape: 'arch' },
    textLayout: {
      align: 'center',
      x: 600,
      maxWidth: 900,
      positions: { top: 230, middle: 740, bottom: 955 },
      defaultPos: 'bottom',
    },
    drawBackground(ctx, W, H) {
      ctx.fillStyle = '#FFF9F1';
      ctx.fillRect(0, 0, W, H);

      // Coral & muted gold celebratory border
      ctx.strokeStyle = '#F07868';
      ctx.lineWidth = 4;
      ctx.strokeRect(48, 48, W - 96, H - 96);
      ctx.strokeStyle = '#D5B16D';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(64, 64, W - 128, H - 128);

      // Crisp corner confetti stars
      [[115, 118, '#F07868'], [1085, 118, '#D5B16D'], [115, 1482, '#D5B16D'], [1085, 1482, '#F07868']].forEach(([sx, sy, col]) => {
        drawStarburst(ctx, sx, sy, 20, 7, 8, col, 0.85);
      });

      ctx.save();
      ctx.fillStyle = '#DC5F4F';
      ctx.font = '600 22px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('MAKE A WISH · CELEBRATE TODAY', W / 2, 134);
      ctx.restore();
    },
    drawPhotoDecor(ctx, frame, hasPhoto) {
      ctx.save();
      tracePhotoFramePath(ctx, { x: frame.x - 10, y: frame.y - 10, w: frame.w + 20, h: frame.h + 20, shape: 'arch' });
      ctx.strokeStyle = '#F07868';
      ctx.lineWidth = 3;
      ctx.stroke();

      if (!hasPhoto) {
        tracePhotoFramePath(ctx, frame);
        ctx.fillStyle = '#FDECE9';
        ctx.fill();
        drawStarburst(ctx, frame.x + frame.w / 2, frame.y + frame.h * 0.42, 46, 16, 8, '#F07868', 0.8);
        ctx.fillStyle = '#17243A';
        ctx.font = '700 68px "Playfair Display", Georgia, serif';
        ctx.textAlign = 'center';
        ctx.fillText('HAPPY DAY', frame.x + frame.w / 2, frame.y + frame.h * 0.66);
      }
      ctx.restore();
    },
    drawForegroundOrnaments(ctx, W, H) {
      ctx.save();
      ctx.strokeStyle = '#D5B16D';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(350, 905);
      ctx.lineTo(850, 905);
      ctx.stroke();
      ctx.restore();
    },
  },

  {
    id: 'wedding-ivory-crest',
    name: 'Ivory Botanical Wedding Suite',
    category: 'Formal',
    occasion: 'Wedding',
    tier: 'Premium',
    price: 6,
    defaultHeading: 'Together Forever',
    defaultMessage: 'With joyful hearts, we invite you to celebrate our love, laughter, and the beginning of our forever.',
    description: 'Fine ivory deckled stationery with hand-drawn olive & blossom sprigs and oval keepsake crest.',
    defaultFont: 'Cormorant Garamond',
    defaultInk: '#17243A',
    accentInk: '#B48E49',
    bgSample: '#FFFDF9',
    swatches: ['#17243A', '#B48E49', '#3D5245', '#6B5248', '#252B35'],
    photoFrame: { x: 295, y: 190, w: 610, h: 660, shape: 'oval' },
    textLayout: {
      align: 'center',
      x: 600,
      maxWidth: 880,
      positions: { top: 215, middle: 740, bottom: 950 },
      defaultPos: 'bottom',
    },
    drawBackground(ctx, W, H) {
      ctx.fillStyle = '#FFFDF9';
      ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = '#D5B16D';
      ctx.lineWidth = 2;
      ctx.strokeRect(58, 58, W - 116, H - 116);
      drawBotanicalSprig(ctx, 110, 270, 1.15, 12, '#536A58', '#E7B6AE', '#D5B16D');
      drawBotanicalSprig(ctx, 1090, 270, 1.15, 78, '#536A58', '#E7B6AE', '#D5B16D');
      drawBotanicalSprig(ctx, 120, 1490, 1.0, -20, '#536A58', '#E7B6AE', '#D5B16D');
      drawBotanicalSprig(ctx, 1080, 1490, 1.0, -160, '#536A58', '#E7B6AE', '#D5B16D');

      ctx.save();
      ctx.fillStyle = '#B48E49';
      ctx.font = '600 22px "Cinzel", Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('SAVE THE DATE & CELEBRATE', W / 2, 130);
      ctx.restore();
    },
    drawPhotoDecor(ctx, frame, hasPhoto) {
      ctx.save();
      tracePhotoFramePath(ctx, { x: frame.x - 14, y: frame.y - 14, w: frame.w + 28, h: frame.h + 28, shape: 'oval' });
      ctx.strokeStyle = '#D5B16D';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      if (!hasPhoto) {
        tracePhotoFramePath(ctx, frame);
        ctx.fillStyle = '#F7F1E5';
        ctx.fill();
        ctx.fillStyle = '#B48E49';
        ctx.font = '600 78px "Cormorant Garamond", Georgia, serif';
        ctx.textAlign = 'center';
        ctx.fillText('A & M', frame.x + frame.w / 2, frame.y + frame.h * 0.55);
      }
      ctx.restore();
    },
    drawForegroundOrnaments(ctx, W) {
      ctx.save();
      ctx.strokeStyle = '#D5B16D';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(410, 902);
      ctx.lineTo(790, 902);
      ctx.stroke();
      ctx.restore();
    },
  },

  {
    id: 'love-letter-keepsake',
    name: 'Lavender & Coral Love Note',
    category: 'Personal',
    occasion: 'Love',
    tier: 'Free',
    price: 0,
    defaultHeading: 'Always & Forever',
    defaultMessage: 'Thank you for turning ordinary days into my favorite memories. Here is to every chapter still ahead of us.',
    description: 'Soft lavender paper mat, coral wax-seal emblem, and gentle oval keepsake portrait.',
    defaultFont: 'Great Vibes',
    defaultInk: '#17243A',
    accentInk: '#DC5F4F',
    bgSample: '#EEE9F8',
    swatches: ['#17243A', '#DC5F4F', '#6B4C9A', '#B48E49', '#252B35'],
    photoFrame: { x: 295, y: 190, w: 610, h: 635, shape: 'oval' },
    textLayout: {
      align: 'center',
      x: 600,
      maxWidth: 880,
      positions: { top: 220, middle: 740, bottom: 945 },
      defaultPos: 'bottom',
    },
    drawBackground(ctx, W, H) {
      ctx.fillStyle = '#EEE9F8';
      ctx.fillRect(0, 0, W, H);
      drawRoundedRectPath(ctx, 74, 74, W - 148, H - 148, 18);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.strokeStyle = '#D5B16D';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.save();
      ctx.fillStyle = '#777D87';
      ctx.font = '600 18px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('A PERSONAL LOVE NOTE', W / 2, 134);
      ctx.restore();
    },
    drawPhotoDecor(ctx, frame, hasPhoto) {
      ctx.save();
      tracePhotoFramePath(ctx, { x: frame.x - 10, y: frame.y - 10, w: frame.w + 20, h: frame.h + 20, shape: 'oval' });
      ctx.strokeStyle = '#F07868';
      ctx.lineWidth = 2.5;
      ctx.stroke();
      if (!hasPhoto) {
        tracePhotoFramePath(ctx, frame);
        ctx.fillStyle = '#FDECE9';
        ctx.fill();
        ctx.fillStyle = '#DC5F4F';
        ctx.font = '400 112px "Great Vibes", cursive';
        ctx.textAlign = 'center';
        ctx.fillText('Love', frame.x + frame.w / 2, frame.y + frame.h * 0.56);
      }
      ctx.restore();
    },
    drawForegroundOrnaments(ctx, W) {
      ctx.save();
      ctx.fillStyle = '#F07868';
      ctx.beginPath();
      ctx.arc(W / 2, 845, 28, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '600 24px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('♥', W / 2, 853);
      ctx.restore();
    },
  },

  {
    id: 'festival-diya-glow',
    name: 'Golden Diya Festival Card',
    category: 'Cultural',
    occasion: 'Festivals',
    tier: 'Free',
    price: 0,
    defaultHeading: 'Warm Festival Greetings!',
    defaultMessage: 'May glowing lamps, sweet gatherings, and heartfelt blessings brighten your home and heart this festive season.',
    description: 'Deep navy & warm cream festival edition framed with lotus mandalas and golden diya light.',
    defaultFont: 'Rozha One',
    defaultInk: '#FFF9F1',
    accentInk: '#D5B16D',
    bgSample: '#17243A',
    swatches: ['#FFF9F1', '#D5B16D', '#F07868', '#FFFFFF', '#F7E3A1'],
    photoFrame: { x: 265, y: 205, w: 670, h: 645, shape: 'mughal' },
    textLayout: {
      align: 'center',
      x: 600,
      maxWidth: 900,
      positions: { top: 230, middle: 740, bottom: 950 },
      defaultPos: 'bottom',
    },
    drawBackground(ctx, W, H) {
      ctx.fillStyle = '#17243A';
      ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = '#D5B16D';
      ctx.lineWidth = 3;
      ctx.strokeRect(52, 52, W - 104, H - 104);
      drawMandalaCorner(ctx, 94, 94, 62, '#D5B16D', '#F07868');
      drawMandalaCorner(ctx, W - 94, 94, 62, '#D5B16D', '#F07868');
      drawMandalaCorner(ctx, 94, H - 94, 62, '#D5B16D', '#F07868');
      drawMandalaCorner(ctx, W - 94, H - 94, 62, '#D5B16D', '#F07868');

      ctx.save();
      ctx.fillStyle = '#D5B16D';
      ctx.font = '600 22px "Cinzel", Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('JOYOUS FESTIVAL BLESSINGS', W / 2, 146);
      ctx.restore();
    },
    drawPhotoDecor(ctx, frame, hasPhoto) {
      ctx.save();
      tracePhotoFramePath(ctx, { x: frame.x - 10, y: frame.y - 10, w: frame.w + 20, h: frame.h + 20, shape: 'mughal' });
      ctx.strokeStyle = '#D5B16D';
      ctx.lineWidth = 3.5;
      ctx.stroke();
      if (!hasPhoto) {
        tracePhotoFramePath(ctx, frame);
        ctx.fillStyle = '#223352';
        ctx.fill();
        drawStarburst(ctx, frame.x + frame.w / 2, frame.y + frame.h * 0.45, 56, 18, 12, '#D5B16D', 0.9);
      }
      ctx.restore();
    },
    drawForegroundOrnaments(ctx, W) {
      ctx.save();
      drawStarburst(ctx, W / 2, 900, 18, 6, 8, '#D5B16D', 0.95);
      ctx.restore();
    },
  },

  {
    id: 'party-midnight-invite',
    name: 'Midnight Gala Invitation',
    category: 'Celebration',
    occasion: 'Party & Events',
    tier: 'Premium',
    price: 4,
    defaultHeading: 'You’re Invited!',
    defaultMessage: 'Join us for an evening of good music, warm company, and midnight toasts. Saturday at 8:00 PM · RSVP soon.',
    description: 'Sleek deep-navy event invitation with coral & gold ribbon accents and sharp portrait framing.',
    defaultFont: 'Montserrat',
    defaultInk: '#FFF9F1',
    accentInk: '#F07868',
    bgSample: '#17243A',
    swatches: ['#FFF9F1', '#F07868', '#D5B16D', '#FFFFFF', '#EEE9F8'],
    photoFrame: { x: 215, y: 195, w: 770, h: 615, shape: 'rect', radius: 10 },
    textLayout: {
      align: 'center',
      x: 600,
      maxWidth: 920,
      positions: { top: 220, middle: 740, bottom: 925 },
      defaultPos: 'bottom',
    },
    drawBackground(ctx, W, H) {
      ctx.fillStyle = '#17243A';
      ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = 'rgba(213, 177, 109, 0.55)';
      ctx.lineWidth = 2;
      ctx.strokeRect(56, 56, W - 112, H - 112);

      ctx.save();
      drawRoundedRectPath(ctx, 390, 86, 420, 48, 24);
      ctx.fillStyle = '#F07868';
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '700 20px "Montserrat", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('EVENING CELEBRATION', W / 2, 117);
      ctx.restore();
    },
    drawPhotoDecor(ctx, frame, hasPhoto) {
      ctx.save();
      ctx.strokeStyle = '#D5B16D';
      ctx.lineWidth = 3;
      drawRoundedRectPath(ctx, frame.x - 10, frame.y - 10, frame.w + 20, frame.h + 20, 14);
      ctx.stroke();
      if (!hasPhoto) {
        drawRoundedRectPath(ctx, frame.x, frame.y, frame.w, frame.h, 10);
        ctx.fillStyle = '#223352';
        ctx.fill();
        ctx.fillStyle = '#D5B16D';
        ctx.font = '700 72px "Montserrat", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('RSVP', frame.x + frame.w / 2, frame.y + frame.h * 0.55);
      }
      ctx.restore();
    },
    drawForegroundOrnaments(ctx, W) {
      ctx.save();
      ctx.fillStyle = '#F07868';
      drawRoundedRectPath(ctx, W / 2 - 55, 865, 110, 5, 3);
      ctx.fill();
      ctx.restore();
    },
  },

  {
    id: 'travel-postcard-stamp',
    name: 'Vintage Postcard Dispatch',
    category: 'Personal',
    occasion: 'Travel & Tour',
    tier: 'Free',
    price: 0,
    defaultHeading: 'Greetings From Afar!',
    defaultMessage: 'Collecting sunlit mornings, winding streets, and stories to bring back home. Thinking of you along the journey.',
    description: 'Clean postcard layout with airmail stamp crest, warm cream mat, and landscape memory frame.',
    defaultFont: 'Lora',
    defaultInk: '#17243A',
    accentInk: '#2D6A5B',
    bgSample: '#FFF9F1',
    swatches: ['#17243A', '#2D6A5B', '#DC5F4F', '#B48E49', '#252B35'],
    photoFrame: { x: 170, y: 205, w: 860, h: 615, shape: 'rect', radius: 6 },
    textLayout: {
      align: 'left',
      x: 170,
      maxWidth: 860,
      positions: { top: 225, middle: 730, bottom: 920 },
      defaultPos: 'bottom',
    },
    drawBackground(ctx, W, H) {
      ctx.fillStyle = '#FFF9F1';
      ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = '#D5CBB9';
      ctx.lineWidth = 2;
      ctx.strokeRect(52, 52, W - 104, H - 104);

      // Postcard postage stamp top-right
      ctx.save();
      ctx.strokeStyle = '#2D6A5B';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 4]);
      ctx.strokeRect(W - 210, 78, 124, 96);
      ctx.setLineDash([]);
      ctx.fillStyle = '#2D6A5B';
      ctx.font = '700 18px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('POSTCARD', W - 148, 124);
      ctx.font = '500 15px "Lora", Georgia, serif';
      ctx.fillText('AIR MAIL', W - 148, 148);

      ctx.fillStyle = '#777D87';
      ctx.font = '600 19px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('TRAVEL & MEMORY DISPATCH', 170, 128);
      ctx.restore();
    },
    drawPhotoDecor(ctx, frame, hasPhoto) {
      ctx.save();
      ctx.fillStyle = '#FFFFFF';
      ctx.shadowColor = 'rgba(23, 36, 58, 0.14)';
      ctx.shadowBlur = 22;
      ctx.shadowOffsetY = 8;
      ctx.fillRect(frame.x - 18, frame.y - 18, frame.w + 36, frame.h + 36);
      ctx.restore();

      if (!hasPhoto) {
        ctx.fillStyle = '#EFE9DD';
        ctx.fillRect(frame.x, frame.y, frame.w, frame.h);
        ctx.fillStyle = '#2D6A5B';
        ctx.font = '700 64px "Lora", Georgia, serif';
        ctx.textAlign = 'center';
        ctx.fillText('BON VOYAGE', frame.x + frame.w / 2, frame.y + frame.h * 0.55);
      }
    },
    drawForegroundOrnaments(ctx) {
      ctx.save();
      ctx.fillStyle = '#F07868';
      ctx.fillRect(170, 868, 88, 4);
      ctx.restore();
    },
  },
];

export function getTemplateById(id) {
  return TEMPLATES.find(t => t.id === id) || TEMPLATES[0];
}
