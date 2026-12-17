/**
 * js/gifEncoder.js
 * Clean, high-fidelity browser-local GIF89a animated GIF encoder.
 * Upgrades:
 *  - Per-frame 256-color Local Color Tables (each frame & photo gets full 256 colors)
 *  - Population-weighted Median Cut palette quantization (preserves skin tones & gradients)
 *  - Deadband serpentine Floyd-Steinberg dithering (eliminates checkerboard background texture)
 *  - Fast hash-table LZW compression with NETSCAPE2.0 infinite looping
 */

function buildWeightedMedianCutPalette(rgba, maxColors = 256) {
  const pixelCount = rgba.length >> 2;
  const targetSamples = Math.min(pixelCount, 24000);
  const step = Math.max(1, Math.floor(pixelCount / targetSamples));
  const samples = [];

  for (let i = 0; i < pixelCount; i += step) {
    const idx = i << 2;
    samples.push([rgba[idx], rgba[idx + 1], rgba[idx + 2]]);
  }

  const boxes = [samples];

  while (boxes.length < maxColors) {
    let bestIdx = -1;
    let bestScore = -1;
    let bestChannel = 0;

    for (let b = 0; b < boxes.length; b++) {
      const box = boxes[b];
      if (box.length < 2) continue;

      let rMin = 255, rMax = 0, gMin = 255, gMax = 0, bMin = 255, bMax = 0;
      for (let i = 0; i < box.length; i++) {
        const [r, g, bl] = box[i];
        if (r < rMin) rMin = r; if (r > rMax) rMax = r;
        if (g < gMin) gMin = g; if (g > gMax) gMax = g;
        if (bl < bMin) bMin = bl; if (bl > bMax) bMax = bl;
      }

      const rSpan = rMax - rMin;
      const gSpan = gMax - gMin;
      const bSpan = bMax - bMin;
      const maxSpan = Math.max(rSpan, gSpan, bSpan);
      if (maxSpan <= 1) continue;

      // Population-weighted score keeps smooth backgrounds & skin tones well represented
      const score = maxSpan * Math.sqrt(box.length);
      if (score > bestScore) {
        bestScore = score;
        bestIdx = b;
        bestChannel = gSpan >= rSpan && gSpan >= bSpan ? 1 : rSpan >= bSpan ? 0 : 2;
      }
    }

    if (bestIdx === -1) break;

    const box = boxes[bestIdx];
    box.sort((a, b) => a[bestChannel] - b[bestChannel]);
    const mid = box.length >> 1;
    boxes.splice(bestIdx, 1, box.slice(0, mid), box.slice(mid));
  }

  const palette = new Uint8Array(256 * 3);
  const actualCount = Math.min(256, boxes.length);
  for (let i = 0; i < actualCount; i++) {
    const box = boxes[i];
    let sr = 0, sg = 0, sb = 0;
    for (let p = 0; p < box.length; p++) {
      sr += box[p][0];
      sg += box[p][1];
      sb += box[p][2];
    }
    const n = Math.max(1, box.length);
    palette[i * 3] = Math.round(sr / n);
    palette[i * 3 + 1] = Math.round(sg / n);
    palette[i * 3 + 2] = Math.round(sb / n);
  }

  return { palette, count: actualCount };
}

/**
 * Quantize RGBA frame to palette indices using smooth deadband serpentine Floyd-Steinberg
 * dithering so solid backgrounds stay 100% clean (zero grid texture) while gradients stay smooth.
 */
function quantizeFrameSmooth(rgba, width, height, palette, colorCount) {
  const indices = new Uint8Array(width * height);
  const lut = new Int16Array(32768).fill(-1);

  const findNearest = (r, g, b) => {
    const cr = r < 0 ? 0 : r > 255 ? 255 : r;
    const cg = g < 0 ? 0 : g > 255 ? 255 : g;
    const cb = b < 0 ? 0 : b > 255 ? 255 : b;
    const key = ((cr >> 3) << 10) | ((cg >> 3) << 5) | (cb >> 3);
    const cached = lut[key];
    if (cached !== -1) return cached;

    let best = 0;
    let bestDist = Infinity;
    for (let c = 0; c < colorCount; c++) {
      const off = c * 3;
      const dr = cr - palette[off];
      const dg = cg - palette[off + 1];
      const db = cb - palette[off + 2];
      const dist = dr * dr * 2 + dg * dg * 4 + db * db * 3;
      if (dist < bestDist) {
        bestDist = dist;
        best = c;
      }
    }
    lut[key] = best;
    return best;
  };

  // Two-row floating error buffers for serpentine scanline diffusion
  let errCurR = new Float32Array(width + 2);
  let errCurG = new Float32Array(width + 2);
  let errCurB = new Float32Array(width + 2);
  let errNxtR = new Float32Array(width + 2);
  let errNxtG = new Float32Array(width + 2);
  let errNxtB = new Float32Array(width + 2);

  const clampErr = v => (v < -22 ? -22 : v > 22 ? 22 : v);

  for (let y = 0; y < height; y++) {
    errNxtR.fill(0);
    errNxtG.fill(0);
    errNxtB.fill(0);

    const reverse = (y & 1) === 1;
    const xStart = reverse ? width - 1 : 0;
    const xEnd = reverse ? -1 : width;
    const xStep = reverse ? -1 : 1;

    for (let x = xStart; x !== xEnd; x += xStep) {
      const p = y * width + x;
      const idx = p << 2;
      const bx = x + 1;

      const r = Math.max(0, Math.min(255, Math.round(rgba[idx] + errCurR[bx])));
      const g = Math.max(0, Math.min(255, Math.round(rgba[idx + 1] + errCurG[bx])));
      const b = Math.max(0, Math.min(255, Math.round(rgba[idx + 2] + errCurB[bx])));

      const palIdx = findNearest(r, g, b);
      indices[p] = palIdx;

      const po = palIdx * 3;
      const dr = r - palette[po];
      const dg = g - palette[po + 1];
      const db = b - palette[po + 2];

      // Deadband: skip diffusing tiny error on flat backgrounds/solids -> zero texture
      if (Math.abs(dr) + Math.abs(dg) + Math.abs(db) <= 10) continue;

      const er = clampErr(dr * 0.65);
      const eg = clampErr(dg * 0.65);
      const eb = clampErr(db * 0.65);

      const dir = xStep;
      errCurR[bx + dir] += er * 0.4375;
      errCurG[bx + dir] += eg * 0.4375;
      errCurB[bx + dir] += eb * 0.4375;

      errNxtR[bx - dir] += er * 0.1875;
      errNxtG[bx - dir] += eg * 0.1875;
      errNxtB[bx - dir] += eb * 0.1875;

      errNxtR[bx] += er * 0.3125;
      errNxtG[bx] += eg * 0.3125;
      errNxtB[bx] += eb * 0.3125;

      errNxtR[bx + dir] += er * 0.0625;
      errNxtG[bx + dir] += eg * 0.0625;
      errNxtB[bx + dir] += eb * 0.0625;
    }

    [errCurR, errNxtR] = [errNxtR, errCurR];
    [errCurG, errNxtG] = [errNxtG, errCurG];
    [errCurB, errNxtB] = [errNxtB, errCurB];
  }

  return indices;
}

function encodeLZW(indices) {
  const minCodeSize = 8;
  const clearCode = 1 << minCodeSize;
  const eoiCode = clearCode + 1;

  const out = [];
  let subBlock = [];
  let curBits = 0;
  let curBitCount = 0;

  const pushByte = b => {
    subBlock.push(b);
    if (subBlock.length === 255) {
      out.push(255, ...subBlock);
      subBlock = [];
    }
  };

  const writeCode = (code, bits) => {
    curBits |= code << curBitCount;
    curBitCount += bits;
    while (curBitCount >= 8) {
      pushByte(curBits & 0xff);
      curBits >>= 8;
      curBitCount -= 8;
    }
  };

  const HASH_SIZE = 5003;
  const htab = new Int32Array(HASH_SIZE);
  const codetab = new Int32Array(HASH_SIZE);

  let codeSize = minCodeSize + 1;
  let nextCode = eoiCode + 1;
  let maxCode = (1 << codeSize) - 1;

  const resetTable = () => {
    htab.fill(-1);
    codeSize = minCodeSize + 1;
    nextCode = eoiCode + 1;
    maxCode = (1 << codeSize) - 1;
  };

  resetTable();
  writeCode(clearCode, codeSize);

  let prefix = indices[0];

  for (let i = 1; i < indices.length; i++) {
    const k = indices[i];
    const fcode = (k << 12) + prefix;
    let hash = ((k << 4) ^ prefix) % HASH_SIZE;
    if (hash < 0) hash += HASH_SIZE;

    let found = false;
    while (htab[hash] !== -1) {
      if (htab[hash] === fcode) {
        prefix = codetab[hash];
        found = true;
        break;
      }
      hash -= 17;
      if (hash < 0) hash += HASH_SIZE;
    }

    if (!found) {
      writeCode(prefix, codeSize);
      if (nextCode < 4096) {
        codetab[hash] = nextCode++;
        htab[hash] = fcode;
        if (nextCode > maxCode + 1 && codeSize < 12) {
          codeSize++;
          maxCode = (1 << codeSize) - 1;
        }
      } else {
        writeCode(clearCode, codeSize);
        resetTable();
      }
      prefix = k;
    }
  }

  writeCode(prefix, codeSize);
  writeCode(eoiCode, codeSize);

  if (curBitCount > 0) pushByte(curBits & 0xff);
  if (subBlock.length > 0) out.push(subBlock.length, ...subBlock);
  out.push(0);

  return new Uint8Array(out);
}

/**
 * Encode RGBA frames into a clean, smooth GIF89a Blob with per-frame 256-color palettes.
 */
export async function encodeAnimatedGIF({ width, height, frames, delayMs, onProgress }) {
  if (!frames || !frames.length) {
    throw new Error('No frames provided for GIF encoding.');
  }

  const chunks = [];

  // 1. GIF89a Header
  chunks.push(new Uint8Array([0x47, 0x49, 0x46, 0x38, 0x39, 0x61]));

  // 2. Logical Screen Descriptor (no global color table; each frame brings its own 256 colors)
  const lsd = new Uint8Array(7);
  lsd[0] = width & 0xff;
  lsd[1] = (width >> 8) & 0xff;
  lsd[2] = height & 0xff;
  lsd[3] = (height >> 8) & 0xff;
  lsd[4] = 0x70; // Color resolution 8-bit, no global color table
  lsd[5] = 0;
  lsd[6] = 0;
  chunks.push(lsd);

  // 3. NETSCAPE2.0 Infinite Loop Extension
  chunks.push(new Uint8Array([
    0x21, 0xff, 0x0b,
    0x4e, 0x45, 0x54, 0x53, 0x43, 0x41, 0x50, 0x45, 0x32, 0x2e, 0x30,
    0x03, 0x01, 0x00, 0x00, 0x00,
  ]));

  const delayCs = Math.max(2, Math.round(delayMs / 10));

  for (let f = 0; f < frames.length; f++) {
    const { palette, count } = buildWeightedMedianCutPalette(frames[f], 256);

    // Graphic Control Extension
    chunks.push(new Uint8Array([
      0x21, 0xf9, 0x04,
      0x04,
      delayCs & 0xff,
      (delayCs >> 8) & 0xff,
      0x00,
      0x00,
    ]));

    // Image Descriptor with Local Color Table (256 colors => 0x87)
    const imgDesc = new Uint8Array(10);
    imgDesc[0] = 0x2c;
    imgDesc[5] = width & 0xff;
    imgDesc[6] = (width >> 8) & 0xff;
    imgDesc[7] = height & 0xff;
    imgDesc[8] = (height >> 8) & 0xff;
    imgDesc[9] = 0x87; // Local Color Table flag (1), size 7 (256 colors)
    chunks.push(imgDesc);

    chunks.push(palette);
    chunks.push(new Uint8Array([8]));

    const indices = quantizeFrameSmooth(frames[f], width, height, palette, count);
    chunks.push(encodeLZW(indices));

    if (onProgress) onProgress((f + 1) / frames.length);
    if (f < frames.length - 1) await new Promise(r => setTimeout(r, 0));
  }

  chunks.push(new Uint8Array([0x3b]));
  return new Blob(chunks, { type: 'image/gif' });
}
