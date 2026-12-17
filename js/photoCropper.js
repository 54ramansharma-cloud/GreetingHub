/**
 * js/photoCropper.js
 * Browser-local photo loading, downscale optimization (JPG, PNG, WebP),
 * and interactive Crop / Zoom / Rotate modal.
 */

const ALLOWED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_DIMENSION = 1800;

export function isSupportedImageFile(file) {
  if (!file) return false;
  if (ALLOWED_TYPES.has(file.type)) return true;
  return /\.(jpe?g|png|webp)$/i.test(file.name || '');
}

/**
 * Load an image file locally in the browser and optimize oversized mobile photos
 * down to max 1800px edge while keeping crisp high-DPI quality.
 */
export function loadAndOptimizePhotoFile(file) {
  return new Promise((resolve, reject) => {
    if (!isSupportedImageFile(file)) {
      reject(new Error('Please select a JPG, PNG, or WebP photo.'));
      return;
    }

    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        const w = img.naturalWidth;
        const h = img.naturalHeight;
        if (!w || !h) {
          URL.revokeObjectURL(objectUrl);
          reject(new Error('This image file could not be decoded.'));
          return;
        }

        if (w <= MAX_DIMENSION && h <= MAX_DIMENSION) {
          URL.revokeObjectURL(objectUrl);
          // Re-encode via data URL or keep original cleanly
          const c = document.createElement('canvas');
          c.width = w;
          c.height = h;
          const ctx = c.getContext('2d');
          ctx.drawImage(img, 0, 0);
          const out = new Image();
          out.onload = () => resolve(out);
          out.onerror = () => reject(new Error('Failed to prepare image.'));
          out.src = c.toDataURL('image/png');
          return;
        }

        const scale = MAX_DIMENSION / Math.max(w, h);
        const targetW = Math.round(w * scale);
        const targetH = Math.round(h * scale);

        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, 0, 0, targetW, targetH);

        URL.revokeObjectURL(objectUrl);

        const optimized = new Image();
        optimized.onload = () => resolve(optimized);
        optimized.onerror = () => reject(new Error('Failed to optimize photo.'));
        optimized.src = canvas.toDataURL('image/jpeg', 0.92);
      } catch (err) {
        URL.revokeObjectURL(objectUrl);
        reject(err);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Could not read the selected image file.'));
    };
    img.src = objectUrl;
  });
}

export function loadImageFromUrl(url) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not load sample image.'));
    img.src = url;
  });
}

/**
 * Interactive Crop & Zoom modal controller.
 */
export class PhotoCropperModal {
  constructor(elements, onConfirm) {
    this.backdrop = elements.backdrop;
    this.canvas = elements.canvas;
    this.zoomInput = elements.zoomInput;
    this.zoomLabel = elements.zoomLabel;
    this.aspectSelect = elements.aspectSelect;
    this.rotateBtn = elements.rotateBtn;
    this.resetBtn = elements.resetBtn;
    this.cancelBtn = elements.cancelBtn;
    this.closeBtn = elements.closeBtn;
    this.applyBtn = elements.applyBtn;
    this.onConfirm = onConfirm;

    this.sourceImage = null;
    this.zoom = 1;
    this.rotation = 0; // 0, 90, 180, 270
    this.panX = 0;
    this.panY = 0;
    this.aspectRatio = 1; // width / height of crop box

    this.isDragging = false;
    this.dragStart = { x: 0, y: 0 };
    this.panStart = { x: 0, y: 0 };

    this._bindEvents();
  }

  _bindEvents() {
    this.zoomInput?.addEventListener('input', () => {
      this.zoom = Number(this.zoomInput.value);
      if (this.zoomLabel) this.zoomLabel.textContent = `${this.zoom.toFixed(2)}×`;
      this._draw();
    });

    this.aspectSelect?.addEventListener('change', () => {
      this.aspectRatio = Number(this.aspectSelect.value) || 1;
      this._draw();
    });

    this.rotateBtn?.addEventListener('click', () => {
      this.rotation = (this.rotation + 90) % 360;
      this._draw();
    });

    this.resetBtn?.addEventListener('click', () => {
      this.zoom = 1;
      this.rotation = 0;
      this.panX = 0;
      this.panY = 0;
      if (this.zoomInput) this.zoomInput.value = '1';
      if (this.zoomLabel) this.zoomLabel.textContent = '1.00×';
      this._draw();
    });

    this.cancelBtn?.addEventListener('click', () => this.close());
    this.closeBtn?.addEventListener('click', () => this.close());
    this.backdrop?.addEventListener('click', e => {
      if (e.target === this.backdrop) this.close();
    });

    this.applyBtn?.addEventListener('click', () => {
      const cropped = this._exportCroppedImage();
      if (cropped) {
        cropped.onload = () => {
          this.onConfirm(cropped);
          this.close();
        };
      }
    });

    // Pointer panning
    this.canvas?.addEventListener('pointerdown', e => {
      this.isDragging = true;
      this.canvas.setPointerCapture(e.pointerId);
      this.dragStart = { x: e.clientX, y: e.clientY };
      this.panStart = { x: this.panX, y: this.panY };
    });

    this.canvas?.addEventListener('pointermove', e => {
      if (!this.isDragging) return;
      const rect = this.canvas.getBoundingClientRect();
      const scale = this.canvas.width / Math.max(rect.width, 1);
      this.panX = this.panStart.x + (e.clientX - this.dragStart.x) * scale;
      this.panY = this.panStart.y + (e.clientY - this.dragStart.y) * scale;
      this._draw();
    });

    const endDrag = () => {
      this.isDragging = false;
    };
    this.canvas?.addEventListener('pointerup', endDrag);
    this.canvas?.addEventListener('pointercancel', endDrag);
  }

  open(image, defaultAspect = 1) {
    if (!image) return;
    this.sourceImage = image;
    this.zoom = 1;
    this.rotation = 0;
    this.panX = 0;
    this.panY = 0;
    this.aspectRatio = defaultAspect || 1;

    if (this.zoomInput) this.zoomInput.value = '1';
    if (this.zoomLabel) this.zoomLabel.textContent = '1.00×';
    if (this.aspectSelect) {
      // Pick closest option
      const options = Array.from(this.aspectSelect.options);
      let best = options[0]?.value;
      let bestDiff = Infinity;
      for (const opt of options) {
        const diff = Math.abs(Number(opt.value) - this.aspectRatio);
        if (diff < bestDiff) {
          bestDiff = diff;
          best = opt.value;
        }
      }
      if (best) this.aspectSelect.value = best;
      this.aspectRatio = Number(this.aspectSelect.value) || 1;
    }

    this.backdrop.classList.add('is-open');
    this.backdrop.setAttribute('aria-hidden', 'false');
    this._draw();
  }

  close() {
    this.backdrop.classList.remove('is-open');
    this.backdrop.setAttribute('aria-hidden', 'true');
  }

  _getCropRect(W, H) {
    const maxW = W * 0.84;
    const maxH = H * 0.84;
    let cw = maxW;
    let ch = cw / this.aspectRatio;
    if (ch > maxH) {
      ch = maxH;
      cw = ch * this.aspectRatio;
    }
    return {
      x: (W - cw) / 2,
      y: (H - ch) / 2,
      w: cw,
      h: ch,
    };
  }

  _draw() {
    if (!this.canvas || !this.sourceImage) return;
    const ctx = this.canvas.getContext('2d');
    const W = this.canvas.width;
    const H = this.canvas.height;
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#181C24';
    ctx.fillRect(0, 0, W, H);

    const crop = this._getCropRect(W, H);
    const imgW = this.rotation % 180 === 0 ? this.sourceImage.naturalWidth : this.sourceImage.naturalHeight;
    const imgH = this.rotation % 180 === 0 ? this.sourceImage.naturalHeight : this.sourceImage.naturalWidth;

    const baseScale = Math.max(crop.w / imgW, crop.h / imgH);
    const scale = baseScale * this.zoom;

    ctx.save();
    ctx.translate(W / 2 + this.panX, H / 2 + this.panY);
    ctx.rotate((this.rotation * Math.PI) / 180);
    ctx.scale(scale, scale);
    ctx.drawImage(
      this.sourceImage,
      -this.sourceImage.naturalWidth / 2,
      -this.sourceImage.naturalHeight / 2
    );
    ctx.restore();

    // Darken outside crop box
    ctx.save();
    ctx.fillStyle = 'rgba(10, 13, 20, 0.58)';
    ctx.beginPath();
    ctx.rect(0, 0, W, H);
    ctx.rect(crop.x, crop.y, crop.w, crop.h);
    ctx.fill('evenodd');

    // Crop guide frame & rule-of-thirds grid
    ctx.strokeStyle = '#E7CF8B';
    ctx.lineWidth = 2;
    ctx.strokeRect(crop.x, crop.y, crop.w, crop.h);

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
    ctx.lineWidth = 1;
    for (let i = 1; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(crop.x + (crop.w * i) / 3, crop.y);
      ctx.lineTo(crop.x + (crop.w * i) / 3, crop.y + crop.h);
      ctx.moveTo(crop.x, crop.y + (crop.h * i) / 3);
      ctx.lineTo(crop.x + crop.w, crop.y + (crop.h * i) / 3);
      ctx.stroke();
    }
    ctx.restore();
  }

  _exportCroppedImage() {
    if (!this.sourceImage) return null;
    const W = this.canvas.width;
    const H = this.canvas.height;
    const crop = this._getCropRect(W, H);

    // Export at crisp 1200px long side
    const outW = this.aspectRatio >= 1 ? 1200 : Math.round(1200 * this.aspectRatio);
    const outH = this.aspectRatio >= 1 ? Math.round(1200 / this.aspectRatio) : 1200;

    const outCanvas = document.createElement('canvas');
    outCanvas.width = outW;
    outCanvas.height = outH;
    const ctx = outCanvas.getContext('2d');

    const imgW = this.rotation % 180 === 0 ? this.sourceImage.naturalWidth : this.sourceImage.naturalHeight;
    const imgH = this.rotation % 180 === 0 ? this.sourceImage.naturalHeight : this.sourceImage.naturalWidth;
    const baseScale = Math.max(crop.w / imgW, crop.h / imgH);
    const stageToOut = outW / crop.w;
    const scale = baseScale * this.zoom * stageToOut;

    ctx.save();
    ctx.translate(outW / 2 + this.panX * stageToOut, outH / 2 + this.panY * stageToOut);
    ctx.rotate((this.rotation * Math.PI) / 180);
    ctx.scale(scale, scale);
    ctx.drawImage(
      this.sourceImage,
      -this.sourceImage.naturalWidth / 2,
      -this.sourceImage.naturalHeight / 2
    );
    ctx.restore();

    const resultImg = new Image();
    resultImg.src = outCanvas.toDataURL('image/jpeg', 0.94);
    return resultImg;
  }
}
