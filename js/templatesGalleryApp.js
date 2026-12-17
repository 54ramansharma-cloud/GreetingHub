/**
 * js/templatesGalleryApp.js
 * Editorial Template Gallery with live photo-filled thumbnails,
 * Occasion filters, Free/Premium filter, keyword search, and Quick Preview modal.
 */

import { TEMPLATES } from './templates.js';
import { renderGreetingCard } from './cardRenderer.js';
import { loadImageFromUrl } from './photoCropper.js';
import { initSharedNav } from './sharedUI.js';

let activeOccasion = 'All';
let activeTier = 'All';
let searchTerm = '';
const photoCache = new Map();

function getSampleUrl(tpl) {
  if (tpl.occasion === 'Wedding' || tpl.occasion === 'Love' || tpl.id === 'romantic-greeting' || tpl.id === 'royal-black-gold') {
    return './assets/samples/couple.jpg';
  }
  if (tpl.occasion === 'Birthday' || tpl.occasion === 'Party & Events' || tpl.occasion === 'Travel & Tour' || tpl.id === 'friends-greeting') {
    return './assets/samples/friends.jpg';
  }
  return './assets/samples/family.jpg';
}

async function getCachedPhotos() {
  const urls = ['./assets/samples/family.jpg', './assets/samples/friends.jpg', './assets/samples/couple.jpg'];
  await Promise.all(
    urls.map(async u => {
      if (!photoCache.has(u)) {
        const img = await loadImageFromUrl(u).catch(() => null);
        if (img) photoCache.set(u, img);
      }
    })
  );
}

async function openPreview(tpl) {
  const modal = document.getElementById('tplPreviewModal');
  const canvas = document.getElementById('tplPreviewCanvas');
  const title = document.getElementById('tplPreviewTitle');
  const badge = document.getElementById('tplPreviewBadge');
  const desc = document.getElementById('tplPreviewDesc');
  const link = document.getElementById('tplPreviewCustomize');
  if (!modal || !canvas) return;

  await getCachedPhotos();

  title.textContent = tpl.name;
  badge.textContent = tpl.tier === 'Premium' ? `Premium · $${tpl.price}` : 'Free';
  badge.className = `tier-badge ${tpl.tier === 'Premium' ? 'tier-badge-premium' : 'tier-badge-free'}`;
  desc.textContent = tpl.description;
  link.href = `./editor.html?template=${encodeURIComponent(tpl.id)}`;

  renderGreetingCard(canvas, {
    templateId: tpl.id,
    heading: tpl.defaultHeading || 'Happy New Year 2027!',
    message: tpl.defaultMessage || 'Wishing you warmth, joy, and bright moments ahead.',
    senderName: 'With warm wishes',
    fontFamily: tpl.defaultFont,
    textSize: 1,
    textAlign: tpl.textLayout.align || 'center',
    textPosition: tpl.textLayout.defaultPos || 'bottom',
    photoImage: photoCache.get(getSampleUrl(tpl)) || null,
  });

  modal.classList.add('is-open');
  modal.setAttribute('aria-hidden', 'false');
}

async function renderGallery() {
  const grid = document.getElementById('galleryGrid');
  if (!grid) return;

  await getCachedPhotos();

  const q = searchTerm.trim().toLowerCase();
  const filtered = TEMPLATES.filter(t => {
    if (activeOccasion !== 'All' && t.occasion !== activeOccasion) return false;
    if (activeTier !== 'All' && t.tier !== activeTier) return false;
    if (q && !`${t.name} ${t.occasion} ${t.category} ${t.description}`.toLowerCase().includes(q)) return false;
    return true;
  });

  grid.innerHTML = '';

  if (!filtered.length) {
    grid.innerHTML = '<p style="grid-column:1/-1; color:var(--ink-muted);">No designs match that filter yet. Try clearing search or choosing All Occasions.</p>';
    return;
  }

  filtered.forEach(tpl => {
    const card = document.createElement('article');
    card.className = 'template-card';

    const thumb = document.createElement('div');
    thumb.className = 'template-thumb-wrap';
    const canvas = document.createElement('canvas');
    canvas.width = 450;
    canvas.height = 600;
    canvas.setAttribute('aria-label', `${tpl.name} template thumbnail`);
    thumb.appendChild(canvas);

    renderGreetingCard(canvas, {
      templateId: tpl.id,
      heading: tpl.defaultHeading || 'Happy New Year 2027!',
      message: tpl.defaultMessage || 'May this new year bring peace, health, and bright opportunities.',
      senderName: 'With warm wishes',
      fontFamily: tpl.defaultFont,
      textSize: 1,
      textAlign: tpl.textLayout.align || 'center',
      textPosition: tpl.textLayout.defaultPos || 'bottom',
      photoImage: photoCache.get(getSampleUrl(tpl)) || null,
    });

    const priceLabel = tpl.tier === 'Premium' ? `Premium · $${tpl.price}` : 'Free';
    const badgeCls = tpl.tier === 'Premium' ? 'tier-badge-premium' : 'tier-badge-free';

    const meta = document.createElement('div');
    meta.className = 'template-meta';
    meta.innerHTML = `
      <div class="template-card-top">
        <span class="template-category">${tpl.occasion}</span>
        <span class="tier-badge ${badgeCls}">${priceLabel}</span>
      </div>
      <h2 class="template-title">${tpl.name}</h2>
      <p class="template-desc">${tpl.description}</p>
    `;

    const actions = document.createElement('div');
    actions.className = 'card-actions-split';

    const prevBtn = document.createElement('button');
    prevBtn.type = 'button';
    prevBtn.className = 'btn btn-secondary btn-sm';
    prevBtn.textContent = 'Preview';
    prevBtn.addEventListener('click', () => openPreview(tpl));

    const cust = document.createElement('a');
    cust.href = `./editor.html?template=${encodeURIComponent(tpl.id)}`;
    cust.className = 'btn btn-primary btn-sm';
    cust.textContent = 'Customize';

    actions.append(prevBtn, cust);
    card.append(thumb, meta, actions);
    grid.appendChild(card);
  });
}

document.addEventListener('DOMContentLoaded', () => {
  initSharedNav();

  const params = new URLSearchParams(window.location.search);
  const catParam = params.get('category');
  if (catParam) {
    activeOccasion = catParam;
    document.querySelectorAll('[data-occ]').forEach(p => {
      p.classList.toggle('is-active', p.dataset.occ === activeOccasion);
    });
  }

  document.querySelectorAll('[data-occ]').forEach(pill => {
    pill.addEventListener('click', () => {
      activeOccasion = pill.dataset.occ;
      document.querySelectorAll('[data-occ]').forEach(p => p.classList.toggle('is-active', p === pill));
      renderGallery();
    });
  });

  document.getElementById('tierFilterSelect')?.addEventListener('change', e => {
    activeTier = e.target.value;
    renderGallery();
  });

  document.getElementById('gallerySearchInput')?.addEventListener('input', e => {
    searchTerm = e.target.value;
    renderGallery();
  });

  const modal = document.getElementById('tplPreviewModal');
  const close = () => {
    modal?.classList.remove('is-open');
    modal?.setAttribute('aria-hidden', 'true');
  };
  document.getElementById('tplPreviewClose')?.addEventListener('click', close);
  document.getElementById('tplPreviewCancel')?.addEventListener('click', close);
  modal?.addEventListener('click', e => { if (e.target === modal) close(); });

  renderGallery();
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(renderGallery);
  }
});
