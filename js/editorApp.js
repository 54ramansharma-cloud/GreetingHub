/**
 * js/editorApp.js
 * GreetingHub 3-Column Photo Editor controller with Undo/Redo history,
 * Photo Upload & Cropper, 16 Occasion Templates, Live Canvas Dragging, and Export/Share.
 */

import { TEMPLATES, FONT_OPTIONS, getTemplateById } from './templates.js';
import { renderGreetingCard } from './cardRenderer.js';
import { loadAndOptimizePhotoFile, loadImageFromUrl, PhotoCropperModal } from './photoCropper.js';
import {
  downloadCard,
  shareCardNative,
  shareOnWhatsApp,
  shareOnFacebook,
  copyToClipboard,
  formatGreetingText,
  buildShareableCardLink,
  parseShareableCardLink,
} from './share.js';
import { recordSavedDesign, recordDownload, getSavedDesignById, ensureTemplateUnlockedForExport } from './store.js';
import { initSharedNav, showSharedToast } from './sharedUI.js';

const PRESETS = {
  warm: { heading: 'Happy New Year 2027!', message: 'May this new year bring happiness, peace, success and new opportunities into your life.' },
  birthday: { heading: 'Happy Birthday!', message: 'Wishing you a joyful year ahead filled with warm mornings, good health, and unforgettable celebrations.' },
  wedding: { heading: 'Together Forever', message: 'With joyful hearts, we invite you to celebrate our love, laughter, and the beginning of our forever.' },
  romantic: { heading: 'Always & Forever', message: 'Thank you for turning ordinary days into my favorite memories. Here is to every chapter ahead.' },
  professional: { heading: 'Season’s Greetings & Best Wishes', message: 'Thank you for your continued trust and partnership. Wishing you and your team a prosperous year ahead.' },
};

const state = {
  templateId: 'premium-gold',
  heading: 'Happy New Year 2027!',
  message: 'May this new year bring happiness, peace, success and new opportunities into your life.',
  receiverName: '',
  senderName: 'With warm wishes, Aarav',
  fontFamily: 'Playfair Display',
  textSize: 1,
  textAlign: 'center',
  customTextColor: null,
  textPosition: 'bottom',
  textOffsetX: 0,
  textOffsetY: 0,
  rawPhotoImage: null,
  photoImage: null,
  photoZoom: 1,
  photoOffsetX: 0,
  photoOffsetY: 0,
  dragMode: 'photo',
};

const undoStack = [];
const redoStack = [];
let previewRaf = null;
let cropperModal = null;

function takeSnapshot() {
  return JSON.stringify({
    templateId: state.templateId,
    heading: state.heading,
    message: state.message,
    receiverName: state.receiverName,
    senderName: state.senderName,
    fontFamily: state.fontFamily,
    textSize: state.textSize,
    textAlign: state.textAlign,
    customTextColor: state.customTextColor,
    textPosition: state.textPosition,
    textOffsetX: state.textOffsetX,
    textOffsetY: state.textOffsetY,
    photoZoom: state.photoZoom,
    photoOffsetX: state.photoOffsetX,
    photoOffsetY: state.photoOffsetY,
  });
}

function pushUndoSnapshot(prevSnap) {
  if (!prevSnap) return;
  if (undoStack[undoStack.length - 1] === prevSnap) return;
  undoStack.push(prevSnap);
  if (undoStack.length > 25) undoStack.shift();
  redoStack.length = 0;
  updateUndoRedoButtons();
}

function updateUndoRedoButtons() {
  const u = document.getElementById('undoBtn');
  const r = document.getElementById('redoBtn');
  if (u) u.disabled = undoStack.length === 0;
  if (r) r.disabled = redoStack.length === 0;
}

function applySnapshot(snapStr) {
  try {
    const data = JSON.parse(snapStr);
    Object.assign(state, data);
    syncControlsFromState();
    updateActiveTemplates();
    schedulePreviewRender();
  } catch {
    // Ignore malformed snapshot
  }
}

function schedulePreviewRender() {
  if (previewRaf) cancelAnimationFrame(previewRaf);
  previewRaf = requestAnimationFrame(() => {
    const canvas = document.getElementById('livePreviewCanvas');
    if (canvas) renderGreetingCard(canvas, state);
  });
}

function activateTab(tabName) {
  document.querySelectorAll('[data-studio-tab]').forEach(t => {
    const active = t.dataset.studioTab === tabName;
    t.classList.toggle('is-active', active);
    t.setAttribute('aria-selected', String(active));
  });
  document.querySelectorAll('[data-studio-panel]').forEach(p => {
    p.classList.toggle('is-active', p.dataset.studioPanel === tabName);
  });
}

function renderTemplateMiniGrid() {
  const grid = document.getElementById('studioTemplateGrid');
  if (!grid) return;
  grid.innerHTML = '';

  TEMPLATES.forEach(tpl => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `studio-tpl-btn${tpl.id === state.templateId ? ' is-active' : ''}`;
    btn.dataset.studioTpl = tpl.id;

    const c = document.createElement('canvas');
    c.width = 300;
    c.height = 400;
    renderGreetingCard(c, {
      templateId: tpl.id,
      heading: tpl.defaultHeading || 'Happy New Year 2027',
      message: 'Wishing you joy & peace.',
      senderName: 'Warmly',
      fontFamily: tpl.defaultFont,
      textSize: 1,
      textAlign: tpl.textLayout.align || 'center',
      textPosition: tpl.textLayout.defaultPos || 'bottom',
      photoImage: null,
    });

    const lbl = document.createElement('span');
    lbl.className = 'studio-tpl-name';
    lbl.textContent = tpl.name;

    btn.append(c, lbl);
    btn.addEventListener('click', () => {
      pushUndoSnapshot(takeSnapshot());
      state.templateId = tpl.id;
      syncControlsFromState();
      updateActiveTemplates();
      schedulePreviewRender();
      showSharedToast(`Switched to ${tpl.name}`);
    });
    grid.appendChild(btn);
  });
}

function updateActiveTemplates() {
  document.querySelectorAll('[data-studio-tpl]').forEach(el => {
    el.classList.toggle('is-active', el.dataset.studioTpl === state.templateId);
  });
  renderColorSwatches();
}

function renderFontOptions() {
  const select = document.getElementById('fontSelect');
  if (!select) return;
  select.innerHTML = '';
  FONT_OPTIONS.forEach(f => {
    const opt = document.createElement('option');
    opt.value = f.id;
    opt.textContent = `${f.label} — ${f.style}`;
    select.appendChild(opt);
  });
}

function renderColorSwatches() {
  const container = document.getElementById('colorSwatches');
  if (!container) return;
  const tpl = getTemplateById(state.templateId);
  container.innerHTML = '';

  const autoBtn = document.createElement('button');
  autoBtn.type = 'button';
  autoBtn.className = `preset-chip${state.customTextColor === null ? ' is-active' : ''}`;
  autoBtn.textContent = 'Auto Ink';
  autoBtn.addEventListener('click', () => {
    pushUndoSnapshot(takeSnapshot());
    state.customTextColor = null;
    syncControlsFromState();
    renderColorSwatches();
    schedulePreviewRender();
  });
  container.appendChild(autoBtn);

  tpl.swatches.forEach(hex => {
    const sw = document.createElement('button');
    sw.type = 'button';
    sw.className = `color-swatch${state.customTextColor === hex ? ' is-active' : ''}`;
    sw.style.backgroundColor = hex;
    sw.setAttribute('aria-label', `Color ${hex}`);
    sw.addEventListener('click', () => {
      pushUndoSnapshot(takeSnapshot());
      state.customTextColor = hex;
      syncControlsFromState();
      renderColorSwatches();
      schedulePreviewRender();
    });
    container.appendChild(sw);
  });
}

function syncControlsFromState() {
  const map = {
    headingInput: state.heading,
    messageInput: state.message,
    receiverInput: state.receiverName,
    senderInput: state.senderName,
    fontSelect: state.fontFamily,
    textSizeRange: String(state.textSize),
    textOffsetXRange: String(state.textOffsetX),
    textOffsetYRange: String(state.textOffsetY),
    photoZoomRange: String(state.photoZoom),
    photoOffsetXRange: String(state.photoOffsetX),
    photoOffsetYRange: String(state.photoOffsetY),
  };
  Object.entries(map).forEach(([id, val]) => {
    const el = document.getElementById(id);
    if (el && el.value !== val) el.value = val;
  });

  const tsz = document.getElementById('textSizeVal');
  if (tsz) tsz.textContent = `${Math.round(state.textSize * 100)}%`;
  const pzm = document.getElementById('photoZoomVal');
  if (pzm) pzm.textContent = `${Number(state.photoZoom).toFixed(2)}×`;

  document.querySelectorAll('[data-align-btn]').forEach(b => b.classList.toggle('is-active', b.dataset.alignBtn === state.textAlign));
  document.querySelectorAll('[data-pos-btn]').forEach(b => b.classList.toggle('is-active', b.dataset.posBtn === state.textPosition));

  const hasPhoto = Boolean(state.photoImage);
  const box = document.getElementById('photoControlsBox');
  const rem = document.getElementById('removePhotoBtn');
  const crp = document.getElementById('openCropperBtn');
  if (box) box.hidden = !hasPhoto;
  if (rem) rem.disabled = !hasPhoto;
  if (crp) crp.disabled = !hasPhoto;

  const picker = document.getElementById('customTextColorInput');
  if (picker) picker.value = state.customTextColor || getTemplateById(state.templateId).defaultInk;
}

async function handlePhotoFile(file) {
  if (!file) return;
  const loader = document.getElementById('photoUploadLoading');
  try {
    if (loader) loader.hidden = false;
    const img = await loadAndOptimizePhotoFile(file);
    state.rawPhotoImage = img;
    state.photoImage = img;
    state.photoZoom = 1;
    state.photoOffsetX = 0;
    state.photoOffsetY = 0;
    syncControlsFromState();
    schedulePreviewRender();
    showSharedToast('Photo loaded locally! Drag on canvas or use Crop & Zoom.');
  } catch (err) {
    showSharedToast(err.message || 'Could not load photo.');
  } finally {
    if (loader) loader.hidden = true;
  }
}

function initBindings() {
  document.querySelectorAll('[data-studio-tab]').forEach(t => {
    t.addEventListener('click', () => activateTab(t.dataset.studioTab));
  });

  document.getElementById('undoBtn')?.addEventListener('click', () => {
    if (!undoStack.length) return;
    redoStack.push(takeSnapshot());
    applySnapshot(undoStack.pop());
    updateUndoRedoButtons();
  });

  document.getElementById('redoBtn')?.addEventListener('click', () => {
    if (!redoStack.length) return;
    undoStack.push(takeSnapshot());
    applySnapshot(redoStack.pop());
    updateUndoRedoButtons();
  });

  document.getElementById('saveDesignBtn')?.addEventListener('click', () => {
    const tpl = getTemplateById(state.templateId);
    recordSavedDesign({ ...state, occasion: tpl.occasion });
    showSharedToast('Design saved to your Customer Dashboard!');
  });

  document.getElementById('previewEditorBtn')?.addEventListener('click', () => {
    const modal = document.getElementById('fullPreviewModal');
    const c = document.getElementById('fullPreviewCanvas');
    if (c) renderGreetingCard(c, state);
    modal?.classList.add('is-open');
    modal?.setAttribute('aria-hidden', 'false');
  });

  document.getElementById('fullPreviewClose')?.addEventListener('click', () => {
    const m = document.getElementById('fullPreviewModal');
    m?.classList.remove('is-open');
    m?.setAttribute('aria-hidden', 'true');
  });

  // Photo & Cropper
  cropperModal = new PhotoCropperModal(
    {
      backdrop: document.getElementById('cropperModal'),
      canvas: document.getElementById('cropperCanvas'),
      zoomInput: document.getElementById('cropZoomInput'),
      zoomLabel: document.getElementById('cropZoomVal'),
      aspectSelect: document.getElementById('cropAspectSelect'),
      rotateBtn: document.getElementById('cropRotateBtn'),
      resetBtn: document.getElementById('cropResetBtn'),
      cancelBtn: document.getElementById('cropCancelBtn'),
      closeBtn: document.getElementById('cropCloseBtn'),
      applyBtn: document.getElementById('cropApplyBtn'),
    },
    cropped => {
      state.photoImage = cropped;
      state.photoZoom = 1;
      state.photoOffsetX = 0;
      state.photoOffsetY = 0;
      syncControlsFromState();
      schedulePreviewRender();
      showSharedToast('Photo crop applied!');
    }
  );

  const fileInput = document.getElementById('photoFileInput');
  const dropzone = document.getElementById('photoDropzone');
  document.getElementById('uploadPhotoBtn')?.addEventListener('click', () => fileInput?.click());
  dropzone?.addEventListener('click', () => fileInput?.click());
  fileInput?.addEventListener('change', e => {
    if (e.target.files?.[0]) handlePhotoFile(e.target.files[0]);
    fileInput.value = '';
  });
  dropzone?.addEventListener('dragover', e => { e.preventDefault(); dropzone.classList.add('is-dragover'); });
  dropzone?.addEventListener('dragleave', () => dropzone.classList.remove('is-dragover'));
  dropzone?.addEventListener('drop', e => {
    e.preventDefault();
    dropzone.classList.remove('is-dragover');
    if (e.dataTransfer?.files?.[0]) handlePhotoFile(e.dataTransfer.files[0]);
  });

  document.getElementById('openCropperBtn')?.addEventListener('click', () => {
    const src = state.rawPhotoImage || state.photoImage;
    if (!src) return;
    const f = getTemplateById(state.templateId).photoFrame;
    cropperModal.open(src, f.w / f.h);
  });

  document.getElementById('removePhotoBtn')?.addEventListener('click', () => {
    state.rawPhotoImage = null;
    state.photoImage = null;
    syncControlsFromState();
    schedulePreviewRender();
  });

  document.getElementById('resetPhotoPosBtn')?.addEventListener('click', () => {
    pushUndoSnapshot(takeSnapshot());
    state.photoZoom = 1;
    state.photoOffsetX = 0;
    state.photoOffsetY = 0;
    syncControlsFromState();
    schedulePreviewRender();
  });

  document.querySelectorAll('[data-sample-photo]').forEach(btn => {
    btn.addEventListener('click', async () => {
      const img = await loadImageFromUrl(btn.dataset.samplePhoto).catch(() => null);
      if (img) {
        state.rawPhotoImage = img;
        state.photoImage = img;
        state.photoZoom = 1;
        state.photoOffsetX = 0;
        state.photoOffsetY = 0;
        syncControlsFromState();
        schedulePreviewRender();
        showSharedToast('Sample photo added!');
      }
    });
  });

  // Text & Style controls with Undo tracking
  const bindText = (id, key) => {
    const el = document.getElementById(id);
    if (!el) return;
    let snapBefore = null;
    el.addEventListener('focus', () => { snapBefore = takeSnapshot(); });
    el.addEventListener('input', e => {
      state[key] = e.target.value;
      schedulePreviewRender();
    });
    el.addEventListener('blur', () => {
      if (snapBefore && snapBefore !== takeSnapshot()) pushUndoSnapshot(snapBefore);
      snapBefore = null;
    });
  };
  bindText('headingInput', 'heading');
  bindText('messageInput', 'message');
  bindText('receiverInput', 'receiverName');
  bindText('senderInput', 'senderName');

  document.querySelectorAll('[data-msg-preset]').forEach(btn => {
    btn.addEventListener('click', () => {
      const p = PRESETS[btn.dataset.msgPreset];
      if (!p) return;
      pushUndoSnapshot(takeSnapshot());
      state.heading = p.heading;
      state.message = p.message;
      syncControlsFromState();
      schedulePreviewRender();
    });
  });

  document.getElementById('fontSelect')?.addEventListener('change', e => {
    pushUndoSnapshot(takeSnapshot());
    state.fontFamily = e.target.value;
    schedulePreviewRender();
  });

  document.getElementById('textSizeRange')?.addEventListener('input', e => {
    state.textSize = Number(e.target.value);
    const v = document.getElementById('textSizeVal');
    if (v) v.textContent = `${Math.round(state.textSize * 100)}%`;
    schedulePreviewRender();
  });
  document.getElementById('photoZoomRange')?.addEventListener('input', e => {
    state.photoZoom = Number(e.target.value);
    const v = document.getElementById('photoZoomVal');
    if (v) v.textContent = `${state.photoZoom.toFixed(2)}×`;
    schedulePreviewRender();
  });
  document.getElementById('photoOffsetXRange')?.addEventListener('input', e => {
    state.photoOffsetX = Number(e.target.value);
    schedulePreviewRender();
  });
  document.getElementById('photoOffsetYRange')?.addEventListener('input', e => {
    state.photoOffsetY = Number(e.target.value);
    schedulePreviewRender();
  });
  document.getElementById('textOffsetXRange')?.addEventListener('input', e => {
    state.textOffsetX = Number(e.target.value);
    schedulePreviewRender();
  });
  document.getElementById('textOffsetYRange')?.addEventListener('input', e => {
    state.textOffsetY = Number(e.target.value);
    schedulePreviewRender();
  });
  document.getElementById('resetTextPosBtn')?.addEventListener('click', () => {
    pushUndoSnapshot(takeSnapshot());
    state.textOffsetX = 0;
    state.textOffsetY = 0;
    syncControlsFromState();
    schedulePreviewRender();
  });
  document.querySelectorAll('[data-align-btn]').forEach(b => {
    b.addEventListener('click', () => {
      pushUndoSnapshot(takeSnapshot());
      state.textAlign = b.dataset.alignBtn;
      syncControlsFromState();
      schedulePreviewRender();
    });
  });
  document.querySelectorAll('[data-pos-btn]').forEach(b => {
    b.addEventListener('click', () => {
      pushUndoSnapshot(takeSnapshot());
      state.textPosition = b.dataset.posBtn;
      state.textOffsetX = 0;
      state.textOffsetY = 0;
      syncControlsFromState();
      schedulePreviewRender();
    });
  });
  document.getElementById('customTextColorInput')?.addEventListener('input', e => {
    state.customTextColor = e.target.value;
    renderColorSwatches();
    schedulePreviewRender();
  });

  // Canvas Dragging
  const canvas = document.getElementById('livePreviewCanvas');
  let dragging = false;
  let startClient = { x: 0, y: 0 };
  let startPhoto = { x: 0, y: 0 };
  let startText = { x: 0, y: 0 };
  document.querySelectorAll('[data-drag-mode]').forEach(b => {
    b.addEventListener('click', () => {
      state.dragMode = b.dataset.dragMode;
      document.querySelectorAll('[data-drag-mode]').forEach(x => x.classList.toggle('is-active', x.dataset.dragMode === state.dragMode));
    });
  });
  canvas?.addEventListener('pointerdown', e => {
    dragging = true;
    canvas.setPointerCapture(e.pointerId);
    startClient = { x: e.clientX, y: e.clientY };
    startPhoto = { x: state.photoOffsetX, y: state.photoOffsetY };
    startText = { x: state.textOffsetX, y: state.textOffsetY };
  });
  canvas?.addEventListener('pointermove', e => {
    if (!dragging) return;
    const rect = canvas.getBoundingClientRect();
    const dx = (e.clientX - startClient.x) / Math.max(rect.width, 1);
    const dy = (e.clientY - startClient.y) / Math.max(rect.height, 1);
    if (state.dragMode === 'photo' && state.photoImage) {
      state.photoOffsetX = Math.max(-1, Math.min(1, startPhoto.x + dx * 2.2));
      state.photoOffsetY = Math.max(-1, Math.min(1, startPhoto.y + dy * 2.2));
    } else {
      state.textOffsetX = Math.max(-180, Math.min(180, Math.round(startText.x + dx * 1200)));
      state.textOffsetY = Math.max(-220, Math.min(220, Math.round(startText.y + dy * 1600)));
    }
    syncControlsFromState();
    schedulePreviewRender();
  });
  canvas?.addEventListener('pointerup', () => { dragging = false; });
  canvas?.addEventListener('pointercancel', () => { dragging = false; });

  // Export & Share
  const doDownload = async fmt => {
    try {
      const tpl = getTemplateById(state.templateId);
      const access = ensureTemplateUnlockedForExport(tpl);
      if (!access.unlocked) {
        showSharedToast(`Need ${access.creditCost} credits to export this Premium design (you have ${access.balance}). Visit Pricing!`);
        return;
      }
      await downloadCard(state, fmt);
      recordDownload(`greetinghub-${state.templateId}.${fmt}`, fmt, fmt === 'png' ? '1.8 MB' : '420 KB');
      if (access.justUnlocked) {
        showSharedToast(`Unlocked ${tpl.name} (${access.creditCost} cr) & downloaded ${fmt.toUpperCase()}!`);
      } else {
        showSharedToast(`Card downloaded as ${fmt.toUpperCase()}!`);
      }
    } catch (err) {
      showSharedToast(err.message || 'Export failed.');
    }
  };
  document.getElementById('quickDownloadPng')?.addEventListener('click', () => doDownload('png'));
  document.getElementById('fullPreviewDownloadPng')?.addEventListener('click', () => doDownload('png'));
  document.getElementById('downloadPngBtn')?.addEventListener('click', () => doDownload('png'));
  document.getElementById('downloadJpgBtn')?.addEventListener('click', () => doDownload('jpg'));
  document.getElementById('nativeShareBtn')?.addEventListener('click', async () => {
    const r = await shareCardNative(state);
    if (r.unsupported) {
      await copyToClipboard(buildShareableCardLink(state));
      showSharedToast('Share link copied!');
    }
  });
  document.getElementById('whatsappShareBtn')?.addEventListener('click', () => shareOnWhatsApp(state));
  document.getElementById('facebookShareBtn')?.addEventListener('click', () => shareOnFacebook(state));
  document.getElementById('copyMessageBtn')?.addEventListener('click', async () => {
    await copyToClipboard(formatGreetingText(state));
    showSharedToast('Message copied!');
  });
  document.getElementById('copyLinkBtn')?.addEventListener('click', async () => {
    await copyToClipboard(buildShareableCardLink(state));
    showSharedToast('Shareable link copied!');
  });
}

document.addEventListener('DOMContentLoaded', () => {
  initSharedNav();
  renderFontOptions();

  // Check URL ?design=, ?template=, or #card= hash
  const params = new URLSearchParams(window.location.search);
  const designParam = params.get('design');
  const savedDesign = designParam ? getSavedDesignById(designParam) : null;
  if (savedDesign) {
    Object.assign(state, savedDesign);
  }

  const tplParam = params.get('template');
  if (tplParam) {
    const tpl = getTemplateById(tplParam);
    state.templateId = tpl.id;
    state.fontFamily = tpl.defaultFont;
    state.textAlign = tpl.textLayout.align || 'center';
    state.textPosition = tpl.textLayout.defaultPos || 'bottom';
    if (tpl.defaultHeading) state.heading = tpl.defaultHeading;
    if (tpl.defaultMessage) state.message = tpl.defaultMessage;
  }

  const parsedHash = parseShareableCardLink(window.location.hash);
  if (parsedHash) Object.assign(state, parsedHash);

  renderTemplateMiniGrid();
  renderColorSwatches();
  syncControlsFromState();
  initBindings();
  updateUndoRedoButtons();
  schedulePreviewRender();

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => {
      renderTemplateMiniGrid();
      schedulePreviewRender();
    });
  }
});
