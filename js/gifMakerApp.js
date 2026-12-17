/**
 * js/gifMakerApp.js
 * Interactive Photo-to-Animated-GIF New Year 2027 Studio.
 */

import { FONT_OPTIONS } from './templates.js';
import { loadAndOptimizePhotoFile, loadImageFromUrl, PhotoCropperModal } from './photoCropper.js';
import {
  ANIMATION_STYLES,
  GIF_THEMES,
  renderGifFrame,
  generateAnimatedGifBlob,
} from './gifRenderer.js';
import { GIF_DEMOS } from './gifDemos.js';
import { copyToClipboard } from './share.js';
import { recordDownload } from './store.js';
import { initSharedNav } from './sharedUI.js';

const gifState = {
  animationStyle: 'fireworks-bg',
  themeId: 'midnight-gold',
  heading: 'Happy New Year 2027!',
  message: 'May this new year bring happiness, peace, success and new opportunities into your life.',
  receiverName: '',
  senderName: 'With warm wishes, Aarav',
  fontFamily: 'Playfair Display',
  textEffect: 'fade-rise',
  textPosition: 'bottom',
  customTextColor: null,
  enableFireworks: true,
  enableSparkles: true,
  enableAnimatedFrame: false,
  durationSec: 3.2,
  speed: 1.0,
  sizePreset: '480x640', // '360x480' | '480x640' | '600x800'
};

let uploadedPhotos = []; // Array<{ id, img, src, label }>
let isPlaying = true;
let previewTime = 0;
let lastTs = 0;
let generatedGifBlob = null;
let generatedGifUrl = null;
let isEncoding = false;
let toastTimer = null;
let gifCropper = null;
let croppingPhotoIdx = -1;

function showToast(msg) {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = msg;
  el.classList.add('is-visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('is-visible'), 3400);
}

function invalidateGeneratedGif() {
  if (generatedGifUrl) {
    URL.revokeObjectURL(generatedGifUrl);
    generatedGifUrl = null;
  }
  generatedGifBlob = null;
  const resultBox = document.getElementById('gifResultBox');
  const dlBtn = document.getElementById('downloadGifBtn');
  const shareBtn = document.getElementById('shareGifNativeBtn');
  if (resultBox) resultBox.hidden = true;
  if (dlBtn) dlBtn.disabled = true;
  if (shareBtn) shareBtn.disabled = true;
}

function renderPhotoList() {
  const list = document.getElementById('gifPhotoList');
  const countBadge = document.getElementById('gifPhotoCount');
  if (!list) return;

  list.innerHTML = '';
  if (countBadge) {
    countBadge.textContent = `${uploadedPhotos.length} photo${uploadedPhotos.length === 1 ? '' : 's'} added`;
  }

  uploadedPhotos.forEach((item, idx) => {
    const row = document.createElement('div');
    row.className = 'gif-photo-chip';

    const thumb = document.createElement('img');
    thumb.src = item.src;
    thumb.alt = item.label || `Photo ${idx + 1}`;

    const info = document.createElement('div');
    info.className = 'gif-photo-chip-info';
    info.innerHTML = `<strong>Photo ${idx + 1}</strong><span>${item.label || 'Uploaded photo'}</span>`;

    const actions = document.createElement('div');
    actions.className = 'gif-photo-chip-actions';

    if (uploadedPhotos.length > 1) {
      const upBtn = document.createElement('button');
      upBtn.type = 'button';
      upBtn.className = 'btn btn-ghost btn-sm';
      upBtn.textContent = '↑';
      upBtn.disabled = idx === 0;
      upBtn.setAttribute('aria-label', 'Move photo earlier');
      upBtn.addEventListener('click', () => {
        [uploadedPhotos[idx - 1], uploadedPhotos[idx]] = [uploadedPhotos[idx], uploadedPhotos[idx - 1]];
        invalidateGeneratedGif();
        renderPhotoList();
      });
      actions.appendChild(upBtn);
    }

    const cropBtn = document.createElement('button');
    cropBtn.type = 'button';
    cropBtn.className = 'btn btn-secondary btn-sm';
    cropBtn.textContent = 'Crop';
    cropBtn.style.minHeight = '32px';
    cropBtn.style.padding = '4px 10px';
    cropBtn.addEventListener('click', () => {
      if (!gifCropper) return;
      croppingPhotoIdx = idx;
      gifCropper.open(item.rawImg || item.img, 544 / 476);
    });
    actions.appendChild(cropBtn);

    const delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.className = 'btn btn-ghost btn-sm';
    delBtn.textContent = '×';
    delBtn.setAttribute('aria-label', 'Remove photo');
    delBtn.addEventListener('click', () => {
      uploadedPhotos.splice(idx, 1);
      invalidateGeneratedGif();
      renderPhotoList();
      showToast('Photo removed.');
    });
    actions.appendChild(delBtn);

    row.append(thumb, info, actions);
    list.appendChild(row);
  });
  renderTimelineStrip();
}

function renderTimelineStrip() {
  const strip = document.getElementById('gifTimelineStrip');
  if (!strip) return;
  strip.innerHTML = '';
  const durPerPhoto = uploadedPhotos.length ? (gifState.durationSec / uploadedPhotos.length).toFixed(1) : '0.0';
  uploadedPhotos.forEach((item, idx) => {
    const node = document.createElement('div');
    node.className = 'timeline-frame-node';
    node.dataset.tlIdx = String(idx);
    node.innerHTML = `<img src="${item.src}" alt="Frame ${idx + 1}"><span>#${idx + 1} · ${durPerPhoto}s</span>`;
    strip.appendChild(node);
  });
}

async function addFiles(fileList) {
  const files = Array.from(fileList || []);
  if (!files.length) return;
  const remaining = Math.max(0, 6 - uploadedPhotos.length);
  if (remaining === 0) {
    showToast('Maximum 6 photos per GIF slideshow for fast sharing.');
    return;
  }

  const loader = document.getElementById('gifPhotoLoading');
  if (loader) loader.hidden = false;

  try {
    for (const file of files.slice(0, remaining)) {
      try {
        const img = await loadAndOptimizePhotoFile(file);
        uploadedPhotos.push({
          id: `${Date.now()}-${Math.random()}`,
          rawImg: img,
          img,
          src: img.src,
          label: file.name,
        });
      } catch (err) {
        showToast(err.message || 'Could not load one of the images.');
      }
    }
    invalidateGeneratedGif();
    renderPhotoList();
    if (uploadedPhotos.length > 0) {
      showToast(`Added! ${uploadedPhotos.length} photo(s) ready in your animation.`);
    }
  } finally {
    if (loader) loader.hidden = true;
  }
}

async function loadSampleSet(urls, labels) {
  uploadedPhotos = [];
  for (let i = 0; i < urls.length; i++) {
    const img = await loadImageFromUrl(urls[i]).catch(() => null);
    if (img) {
      uploadedPhotos.push({
        id: `sample-${i}`,
        img,
        src: urls[i],
        label: labels[i] || 'Sample photo',
      });
    }
  }
  invalidateGeneratedGif();
  renderPhotoList();
}

function populateControls() {
  const styleGrid = document.getElementById('animStyleGrid');
  if (styleGrid) {
    styleGrid.innerHTML = '';
    ANIMATION_STYLES.forEach(st => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `anim-style-card${gifState.animationStyle === st.id ? ' is-active' : ''}`;
      btn.dataset.animStyle = st.id;
      btn.innerHTML = `<strong>${st.name}</strong><span>${st.desc}</span>`;
      btn.addEventListener('click', () => {
        gifState.animationStyle = st.id;
        // Enable style-appropriate effects cleanly
        if (st.id === 'fireworks-bg') gifState.enableFireworks = true;
        if (st.id === 'golden-sparkle') gifState.enableSparkles = true;
        if (st.id === 'animated-frame') gifState.enableAnimatedFrame = true;
        syncControlsFromState();
        invalidateGeneratedGif();
      });
      styleGrid.appendChild(btn);
    });
  }

  const themeSelect = document.getElementById('gifThemeSelect');
  if (themeSelect) {
    themeSelect.innerHTML = '';
    Object.entries(GIF_THEMES).forEach(([id, theme]) => {
      const opt = document.createElement('option');
      opt.value = id;
      opt.textContent = theme.name;
      themeSelect.appendChild(opt);
    });
  }

  const fontSelect = document.getElementById('gifFontSelect');
  if (fontSelect) {
    fontSelect.innerHTML = '';
    FONT_OPTIONS.forEach(f => {
      const opt = document.createElement('option');
      opt.value = f.id;
      opt.textContent = `${f.label} — ${f.style}`;
      fontSelect.appendChild(opt);
    });
  }
}

function syncControlsFromState() {
  document.querySelectorAll('[data-anim-style]').forEach(btn => {
    btn.classList.toggle('is-active', btn.dataset.animStyle === gifState.animationStyle);
  });

  const setVal = (id, val) => {
    const el = document.getElementById(id);
    if (el && el.value !== String(val)) el.value = String(val);
  };
  setVal('gifThemeSelect', gifState.themeId);
  setVal('gifHeadingInput', gifState.heading);
  setVal('gifMessageInput', gifState.message);
  setVal('gifReceiverInput', gifState.receiverName);
  setVal('gifSenderInput', gifState.senderName);
  setVal('gifFontSelect', gifState.fontFamily);
  setVal('gifTextEffectSelect', gifState.textEffect);
  setVal('gifDurationRange', gifState.durationSec);
  setVal('gifSpeedRange', gifState.speed);
  setVal('gifSizeSelect', gifState.sizePreset);

  const chkFw = document.getElementById('chkFireworks');
  const chkSp = document.getElementById('chkSparkles');
  const chkFr = document.getElementById('chkAnimatedFrame');
  if (chkFw) chkFw.checked = Boolean(gifState.enableFireworks);
  if (chkSp) chkSp.checked = Boolean(gifState.enableSparkles);
  if (chkFr) chkFr.checked = Boolean(gifState.enableAnimatedFrame);

  const durLbl = document.getElementById('gifDurationVal');
  const spdLbl = document.getElementById('gifSpeedVal');
  if (durLbl) durLbl.textContent = `${Number(gifState.durationSec).toFixed(1)}s`;
  if (spdLbl) spdLbl.textContent = `${Number(gifState.speed).toFixed(1)}×`;
}

function bindEvents() {
  document.querySelectorAll('[data-gif-tab]').forEach(tab => {
    tab.addEventListener('click', () => {
      const name = tab.dataset.gifTab;
      document.querySelectorAll('[data-gif-tab]').forEach(t => {
        const active = t.dataset.gifTab === name;
        t.classList.toggle('is-active', active);
        t.setAttribute('aria-selected', String(active));
      });
      document.querySelectorAll('[data-gif-panel]').forEach(p => {
        p.classList.toggle('is-active', p.dataset.gifPanel === name);
      });
    });
  });

  const fileInput = document.getElementById('gifFileInput');
  const dropzone = document.getElementById('gifDropzone');
  document.getElementById('gifUploadBtn')?.addEventListener('click', () => fileInput?.click());
  dropzone?.addEventListener('click', () => fileInput?.click());
  dropzone?.addEventListener('keydown', e => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      fileInput?.click();
    }
  });
  fileInput?.addEventListener('change', e => {
    if (e.target.files?.length) addFiles(e.target.files);
    fileInput.value = '';
  });
  dropzone?.addEventListener('dragover', e => {
    e.preventDefault();
    dropzone.classList.add('is-dragover');
  });
  dropzone?.addEventListener('dragleave', () => dropzone.classList.remove('is-dragover'));
  dropzone?.addEventListener('drop', e => {
    e.preventDefault();
    dropzone.classList.remove('is-dragover');
    if (e.dataTransfer?.files?.length) addFiles(e.dataTransfer.files);
  });

  document.getElementById('gifClearPhotosBtn')?.addEventListener('click', () => {
    uploadedPhotos = [];
    invalidateGeneratedGif();
    renderPhotoList();
    showToast('Cleared all photos.');
  });

  document.getElementById('loadSampleSingleBtn')?.addEventListener('click', async () => {
    await loadSampleSet(['./assets/samples/family.jpg'], ['Family Toast']);
    showToast('Loaded sample family photo.');
  });

  document.getElementById('loadSampleMultiBtn')?.addEventListener('click', async () => {
    await loadSampleSet(
      ['./assets/samples/family.jpg', './assets/samples/friends.jpg', './assets/samples/couple.jpg'],
      ['Family Toast', 'Friends Sparklers', 'Evening Couple']
    );
    showToast('Loaded 3-photo slideshow samples!');
  });

  // Form bindings
  const bindInput = (id, key, isNum = false) => {
    document.getElementById(id)?.addEventListener('input', e => {
      gifState[key] = isNum ? Number(e.target.value) : e.target.value;
      invalidateGeneratedGif();
      syncControlsFromState();
    });
  };
  bindInput('gifHeadingInput', 'heading');
  bindInput('gifMessageInput', 'message');
  bindInput('gifReceiverInput', 'receiverName');
  bindInput('gifSenderInput', 'senderName');
  bindInput('gifDurationRange', 'durationSec', true);
  bindInput('gifSpeedRange', 'speed', true);

  document.getElementById('gifThemeSelect')?.addEventListener('change', e => {
    gifState.themeId = e.target.value;
    invalidateGeneratedGif();
  });
  document.getElementById('gifFontSelect')?.addEventListener('change', e => {
    gifState.fontFamily = e.target.value;
    invalidateGeneratedGif();
  });
  document.getElementById('gifTextEffectSelect')?.addEventListener('change', e => {
    gifState.textEffect = e.target.value;
    invalidateGeneratedGif();
  });
  document.getElementById('gifSizeSelect')?.addEventListener('change', e => {
    gifState.sizePreset = e.target.value;
    invalidateGeneratedGif();
  });

  document.getElementById('chkFireworks')?.addEventListener('change', e => {
    gifState.enableFireworks = e.target.checked;
    invalidateGeneratedGif();
  });
  document.getElementById('chkSparkles')?.addEventListener('change', e => {
    gifState.enableSparkles = e.target.checked;
    invalidateGeneratedGif();
  });
  document.getElementById('chkAnimatedFrame')?.addEventListener('change', e => {
    gifState.enableAnimatedFrame = e.target.checked;
    invalidateGeneratedGif();
  });

  // Play / Pause live canvas preview
  const playBtn = document.getElementById('gifPlayPauseBtn');
  playBtn?.addEventListener('click', () => {
    isPlaying = !isPlaying;
    playBtn.textContent = isPlaying ? 'Pause Preview' : 'Play Preview';
  });

  // Generate real GIF89a Blob
  document.getElementById('generateGifBtn')?.addEventListener('click', handleGenerateGif);

  // Download generated GIF
  document.getElementById('downloadGifBtn')?.addEventListener('click', () => {
    if (!generatedGifBlob) return;
    const fname = `greetinghub-${gifState.animationStyle}.gif`;
    const url = URL.createObjectURL(generatedGifBlob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fname;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    recordDownload(fname, 'GIF', `${Math.round(generatedGifBlob.size / 1024)} KB`);
    showToast('Animated GIF downloaded!');
  });

  // Timeline Scrubber
  document.getElementById('gifTimelineScrubber')?.addEventListener('input', e => {
    isPlaying = false;
    const playBtnEl = document.getElementById('gifPlayPauseBtn');
    if (playBtnEl) playBtnEl.textContent = 'Play Preview';
    previewTime = Number(e.target.value) || 0;
  });

  // Native Share GIF
  document.getElementById('shareGifNativeBtn')?.addEventListener('click', async () => {
    if (!generatedGifBlob) return;
    const text = `${gifState.heading}\n\n${gifState.message}\n\n— ${gifState.senderName}`;
    if (navigator.share) {
      try {
        const file = new File([generatedGifBlob], 'happy-new-year-2027.gif', { type: 'image/gif' });
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          await navigator.share({ title: gifState.heading, text, files: [file] });
          showToast('GIF shared!');
          return;
        }
      } catch (err) {
        if (err && err.name === 'AbortError') return;
      }
    }
    await copyToClipboard(text);
    showToast('Direct file share is unavailable here — greeting message copied! Download the GIF to attach it.');
  });

  // WhatsApp share
  document.getElementById('shareGifWhatsAppBtn')?.addEventListener('click', () => {
    const text = `${gifState.receiverName ? `Dear ${gifState.receiverName},\n\n` : ''}${gifState.heading}\n\n${gifState.message}${gifState.senderName ? `\n\n— ${gifState.senderName}` : ''}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
    showToast('Opening WhatsApp — attach your downloaded .gif to send the animation!');
  });

  // Copy Greeting Message
  document.getElementById('copyGifMessageBtn')?.addEventListener('click', async () => {
    const text = `${gifState.receiverName ? `Dear ${gifState.receiverName},\n\n` : ''}${gifState.heading}\n\n${gifState.message}${gifState.senderName ? `\n\n— ${gifState.senderName}` : ''}`;
    const ok = await copyToClipboard(text);
    showToast(ok ? 'Greeting message copied!' : 'Could not access clipboard automatically.');
  });

  // Mobile Menu
  const toggle = document.getElementById('menuToggle');
  const drawer = document.getElementById('mobileDrawer');
  toggle?.addEventListener('click', () => {
    const open = drawer.classList.toggle('is-open');
    toggle.setAttribute('aria-expanded', String(open));
  });
}

async function handleGenerateGif() {
  if (isEncoding) return;
  isEncoding = true;

  const genBtn = document.getElementById('generateGifBtn');
  const statusEl = document.getElementById('gifEncodeStatus');
  const progressBar = document.getElementById('gifEncodeProgress');
  const resultBox = document.getElementById('gifResultBox');
  const resultImg = document.getElementById('gifOutputImg');
  const metaEl = document.getElementById('gifOutputMeta');
  const dlBtn = document.getElementById('downloadGifBtn');
  const shareBtn = document.getElementById('shareGifNativeBtn');

  if (genBtn) genBtn.disabled = true;
  if (statusEl) statusEl.textContent = 'Rendering animated frames...';
  if (progressBar) {
    progressBar.hidden = false;
    progressBar.value = 0;
  }

  try {
    const [wStr, hStr] = (gifState.sizePreset || '480x640').split('x');
    const width = Number(wStr) || 480;
    const height = Number(hStr) || 640;
    const photos = uploadedPhotos.map(p => p.img);

    const res = await generateAnimatedGifBlob(gifState, photos, {
      width,
      height,
      fps: 7,
      onRenderProgress: p => {
        if (progressBar) progressBar.value = Math.round(p * 35);
      },
      onEncodeProgress: p => {
        if (progressBar) progressBar.value = 35 + Math.round(p * 65);
        if (statusEl) statusEl.textContent = `Compressing real GIF89a (${Math.round(p * 100)}%)...`;
      },
    });

    if (generatedGifUrl) URL.revokeObjectURL(generatedGifUrl);
    generatedGifBlob = res.blob;
    generatedGifUrl = URL.createObjectURL(res.blob);

    const kb = Math.round(res.blob.size / 1024);
    const sizeText = kb >= 1024 ? `${(kb / 1024).toFixed(2)} MB` : `${kb} KB`;

    if (resultImg) resultImg.src = generatedGifUrl;
    if (metaEl) metaEl.textContent = `Real Animated GIF89a · ${res.width}×${res.height}px · ${res.frameCount} frames · ${sizeText}`;
    if (resultBox) resultBox.hidden = false;
    if (dlBtn) dlBtn.disabled = false;
    if (shareBtn) shareBtn.disabled = false;
    if (statusEl) statusEl.textContent = `Ready! ${sizeText} animated GIF generated.`;
    showToast(`Your ${sizeText} animated GIF is ready to download!`);
  } catch (err) {
    if (statusEl) statusEl.textContent = err.message || 'Could not encode GIF.';
    showToast(err.message || 'GIF encoding failed.');
  } finally {
    isEncoding = false;
    if (genBtn) genBtn.disabled = false;
    if (progressBar) progressBar.hidden = true;
  }
}

function startPreviewLoop() {
  const canvas = document.getElementById('gifPreviewCanvas');
  if (!canvas) return;

  const tick = ts => {
    if (!lastTs) lastTs = ts;
    const dt = (ts - lastTs) / 1000;
    lastTs = ts;

    if (isPlaying) {
      const effectiveDur = Math.max(1.2, gifState.durationSec / gifState.speed);
      previewTime = (previewTime + dt / effectiveDur) % 1;
      const scrubber = document.getElementById('gifTimelineScrubber');
      if (scrubber) scrubber.value = String(previewTime.toFixed(2));
    }

    const clock = document.getElementById('gifTimelineClock');
    if (clock) clock.textContent = `${(previewTime * gifState.durationSec).toFixed(1)}s / ${Number(gifState.durationSec).toFixed(1)}s`;

    const activeSlot = uploadedPhotos.length ? Math.floor(previewTime * uploadedPhotos.length) % uploadedPhotos.length : -1;
    document.querySelectorAll('.timeline-frame-node').forEach(node => {
      node.classList.toggle('is-active', Number(node.dataset.tlIdx) === activeSlot);
    });

    renderGifFrame(canvas, gifState, uploadedPhotos.map(p => p.img), previewTime);
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

async function applyDemoFromQuery() {
  const params = new URLSearchParams(window.location.search);
  const demoId = params.get('demo');
  if (!demoId) {
    await loadSampleSet(['./assets/samples/family.jpg'], ['Family Sample']);
    return;
  }
  const found = GIF_DEMOS.find(d => d.id === demoId);
  if (!found) {
    await loadSampleSet(['./assets/samples/family.jpg'], ['Family Sample']);
    return;
  }

  Object.assign(gifState, found.state);
  await loadSampleSet(
    found.photos,
    found.photos.map((_, idx) => `${found.title} #${idx + 1}`)
  );
  syncControlsFromState();
  showToast(`Loaded "${found.title}" — upload your own photo(s) or edit text!`);
}

document.addEventListener('DOMContentLoaded', async () => {
  initSharedNav();
  gifCropper = new PhotoCropperModal(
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
    croppedImg => {
      if (croppingPhotoIdx >= 0 && uploadedPhotos[croppingPhotoIdx]) {
        uploadedPhotos[croppingPhotoIdx].img = croppedImg;
        uploadedPhotos[croppingPhotoIdx].src = croppedImg.src;
        invalidateGeneratedGif();
        renderPhotoList();
        showToast('Photo crop applied to GIF timeline!');
      }
      croppingPhotoIdx = -1;
    }
  );
  populateControls();
  bindEvents();
  await applyDemoFromQuery();
  syncControlsFromState();
  startPreviewLoop();
});
