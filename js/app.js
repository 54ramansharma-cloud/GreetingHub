/**
 * js/app.js
 * GreetingHub Homepage controller: Hero Collage, Showcase Slideshow,
 * Editorial Featured Categories, Trending Designs, Finished Examples, and Preview Modal.
 */

import { TEMPLATES, OCCASIONS, getTemplateById } from './templates.js';
import { renderGreetingCard } from './cardRenderer.js';
import { renderGifFrame } from './gifRenderer.js';
import { GIF_DEMOS } from './gifDemos.js';
import { loadImageFromUrl } from './photoCropper.js';
import { initSharedNav } from './sharedUI.js';

const sampleImageCache = new Map();
let activeOccasionFilter = 'All';

async function getSampleImage(url) {
  if (sampleImageCache.has(url)) return sampleImageCache.get(url);
  const img = await loadImageFromUrl(url);
  sampleImageCache.set(url, img);
  return img;
}

async function renderHeroCollage() {
  const [fam, couple, friends] = await Promise.all([
    getSampleImage('./assets/samples/family.jpg').catch(() => null),
    getSampleImage('./assets/samples/couple.jpg').catch(() => null),
    getSampleImage('./assets/samples/friends.jpg').catch(() => null),
  ]);

  const specs = [
    {
      id: 'collageCard1',
      state: {
        templateId: 'premium-gold',
        heading: 'Happy New Year 2027!',
        message: 'Warmth and bright beginnings.',
        senderName: 'The Mehta Family',
        fontFamily: 'Playfair Display',
        textSize: 1,
        textAlign: 'center',
        textPosition: 'bottom',
        photoImage: fam,
      },
    },
    {
      id: 'collageCard2',
      state: {
        templateId: 'wedding-ivory-crest',
        heading: 'Together Forever',
        message: 'Celebrate our wedding weekend.',
        senderName: 'Ananya & Kabir',
        fontFamily: 'Cormorant Garamond',
        textSize: 1,
        textAlign: 'center',
        textPosition: 'bottom',
        photoImage: couple,
      },
    },
    {
      id: 'collageCard3',
      state: {
        templateId: 'birthday-confetti',
        heading: 'Happy Birthday!',
        message: 'Wishing you joy and laughter.',
        senderName: 'With love, Riya',
        fontFamily: 'Playfair Display',
        textSize: 1,
        textAlign: 'center',
        textPosition: 'bottom',
        photoImage: friends,
      },
    },
    {
      id: 'collageCard4',
      state: {
        templateId: 'love-letter-keepsake',
        heading: 'Always & Forever',
        message: 'Every year shines brighter with you.',
        senderName: 'Elena & Liam',
        fontFamily: 'Great Vibes',
        textSize: 1,
        textAlign: 'center',
        textPosition: 'bottom',
        photoImage: couple,
      },
    },
  ];

  specs.forEach(s => {
    const c = document.getElementById(s.id);
    if (c) renderGreetingCard(c, s.state);
  });
}

function renderFeaturedCategories() {
  const grid = document.getElementById('featuredCategoriesGrid');
  if (!grid) return;
  grid.innerHTML = '';

  const spans = [
    'cat-tile-wide',
    'cat-tile-med',
    'cat-tile-std',
    'cat-tile-std',
    'cat-tile-std',
    'cat-tile-std',
    'cat-tile-std',
  ];

  const tints = {
    'Birthday': '#FFF3F0',
    'Wedding': '#FBF5E8',
    'Love': '#F2EEFA',
    'Festivals': '#FEF4E2',
    'New Year': '#EDF1F8',
    'Party & Events': '#F6EEFA',
    'Travel & Tour': '#EAF5F1',
  };

  OCCASIONS.forEach((occ, idx) => {
    const count = TEMPLATES.filter(t => t.occasion === occ.id).length;
    const card = document.createElement('a');
    card.href = `./templates.html?category=${encodeURIComponent(occ.id)}`;
    card.className = `cat-tile ${spans[idx] || 'cat-tile-med'}`;
    card.style.setProperty('--cat-tint', tints[occ.id] || '#FFFFFF');
    card.innerHTML = `
      <div>
        <div class="cat-tile-accent" style="background:${occ.accent};"></div>
        <h3 style="margin-top:14px;">${occ.name}</h3>
        <p>${occ.tagline}</p>
      </div>
      <div class="cat-tile-foot">
        <span>${count} Design${count === 1 ? '' : 's'}</span>
        <span>Explore &rarr;</span>
      </div>
    `;
    grid.appendChild(card);
  });
}

function getSampleUrlForTemplate(tpl) {
  if (tpl.occasion === 'Wedding' || tpl.occasion === 'Love' || tpl.id === 'romantic-greeting' || tpl.id === 'royal-black-gold') {
    return './assets/samples/couple.jpg';
  }
  if (tpl.occasion === 'Birthday' || tpl.occasion === 'Party & Events' || tpl.occasion === 'Travel & Tour' || tpl.id === 'friends-greeting') {
    return './assets/samples/friends.jpg';
  }
  return './assets/samples/family.jpg';
}

async function openTemplatePreviewModal(tpl) {
  const backdrop = document.getElementById('tplPreviewModal');
  const canvas = document.getElementById('tplPreviewCanvas');
  const title = document.getElementById('tplPreviewTitle');
  const badge = document.getElementById('tplPreviewBadge');
  const desc = document.getElementById('tplPreviewDesc');
  const link = document.getElementById('tplPreviewCustomize');
  if (!backdrop || !canvas) return;

  if (title) title.textContent = tpl.name;
  if (badge) {
    badge.textContent = tpl.tier === 'Premium' ? `Premium · $${tpl.price}` : 'Free';
    badge.className = `tier-badge ${tpl.tier === 'Premium' ? 'tier-badge-premium' : 'tier-badge-free'}`;
  }
  if (desc) desc.textContent = tpl.description;
  if (link) link.href = `./editor.html?template=${encodeURIComponent(tpl.id)}`;

  const sampleImg = await getSampleImage(getSampleUrlForTemplate(tpl)).catch(() => null);
  renderGreetingCard(canvas, {
    templateId: tpl.id,
    heading: tpl.defaultHeading || 'Happy New Year 2027!',
    message: tpl.defaultMessage || 'May this new year bring peace, health, and bright opportunities.',
    senderName: 'With warm wishes',
    fontFamily: tpl.defaultFont,
    textSize: 1,
    textAlign: tpl.textLayout.align || 'center',
    textPosition: tpl.textLayout.defaultPos || 'bottom',
    photoImage: sampleImg,
  });

  backdrop.classList.add('is-open');
  backdrop.setAttribute('aria-hidden', 'false');
}

async function renderTrendingTemplates() {
  const grid = document.getElementById('templatesGrid');
  if (!grid) return;

  const list =
    activeOccasionFilter === 'All'
      ? [
          getTemplateById('premium-gold'),
          getTemplateById('birthday-confetti'),
          getTemplateById('wedding-ivory-crest'),
          getTemplateById('royal-black-gold'),
          getTemplateById('love-letter-keepsake'),
          getTemplateById('festival-diya-glow'),
          getTemplateById('red-gold-celebration'),
          getTemplateById('travel-postcard-stamp'),
        ]
      : TEMPLATES.filter(t => t.occasion === activeOccasionFilter);

  const [fam, friends, couple] = await Promise.all([
    getSampleImage('./assets/samples/family.jpg').catch(() => null),
    getSampleImage('./assets/samples/friends.jpg').catch(() => null),
    getSampleImage('./assets/samples/couple.jpg').catch(() => null),
  ]);
  const photoMap = {
    './assets/samples/family.jpg': fam,
    './assets/samples/friends.jpg': friends,
    './assets/samples/couple.jpg': couple,
  };

  grid.innerHTML = '';

  list.forEach(tpl => {
    const card = document.createElement('article');
    card.className = 'template-card';

    const thumbWrap = document.createElement('div');
    thumbWrap.className = 'template-thumb-wrap';
    const canvas = document.createElement('canvas');
    canvas.width = 450;
    canvas.height = 600;
    canvas.setAttribute('aria-label', `${tpl.name} template preview`);
    thumbWrap.appendChild(canvas);

    renderGreetingCard(canvas, {
      templateId: tpl.id,
      heading: tpl.defaultHeading || 'Happy New Year 2027!',
      message: tpl.defaultMessage || 'May this new year bring peace, health, and bright opportunities.',
      senderName: 'With warm wishes',
      fontFamily: tpl.defaultFont,
      textSize: 1,
      textAlign: tpl.textLayout.align || 'center',
      textPosition: tpl.textLayout.defaultPos || 'bottom',
      photoImage: photoMap[getSampleUrlForTemplate(tpl)] || null,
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
      <h3 class="template-title">${tpl.name}</h3>
      <p class="template-desc">${tpl.description}</p>
    `;

    const actions = document.createElement('div');
    actions.className = 'card-actions-split';

    const prevBtn = document.createElement('button');
    prevBtn.type = 'button';
    prevBtn.className = 'btn btn-secondary btn-sm';
    prevBtn.textContent = 'Preview';
    prevBtn.addEventListener('click', () => openTemplatePreviewModal(tpl));

    const editLink = document.createElement('a');
    editLink.href = `./editor.html?template=${encodeURIComponent(tpl.id)}`;
    editLink.className = 'btn btn-primary btn-sm';
    editLink.textContent = 'Customize';

    actions.append(prevBtn, editLink);
    card.append(thumbWrap, meta, actions);
    grid.appendChild(card);
  });
}

async function renderFinishedExamples() {
  const grid = document.getElementById('examplesGrid');
  if (!grid) return;
  grid.innerHTML = '';

  const examples = [
    {
      title: 'Family New Year Keepsake',
      subtitle: 'Family New Year Greeting · Polaroid keepsake layout',
      samplePhoto: './assets/samples/family.jpg',
      templateId: 'family-greeting',
      state: {
        templateId: 'family-greeting',
        heading: 'Warm Wishes for 2027',
        message: 'May our homes stay filled with laughter, good health, and grateful hearts.',
        receiverName: 'Neha & Vikram',
        senderName: 'The Kapoor Family',
        fontFamily: 'Lora',
        textSize: 1,
        textAlign: 'center',
        textPosition: 'bottom',
      },
    },
    {
      title: 'Midnight Sparklers Celebration',
      subtitle: 'Friends New Year Greeting · Instant-film navy layout',
      samplePhoto: './assets/samples/friends.jpg',
      templateId: 'friends-greeting',
      state: {
        templateId: 'friends-greeting',
        heading: 'Cheers to 2027!',
        message: 'Here is to new cities, long dinners, and unforgettable nights together.',
        receiverName: 'Sam, Tara & Dev',
        senderName: 'Rohan',
        fontFamily: 'Montserrat',
        textSize: 0.98,
        textAlign: 'center',
        textPosition: 'bottom',
      },
    },
    {
      title: 'Ivory Botanical Wedding Suite',
      subtitle: 'Wedding · Hand-drawn botanical crest layout',
      samplePhoto: './assets/samples/couple.jpg',
      templateId: 'wedding-ivory-crest',
      state: {
        templateId: 'wedding-ivory-crest',
        heading: 'Together Forever',
        message: 'With joyful hearts, join us as we celebrate love, laughter, and our forever.',
        receiverName: 'Elena & Liam',
        senderName: 'December 2027',
        fontFamily: 'Cormorant Garamond',
        textSize: 1,
        textAlign: 'center',
        textPosition: 'bottom',
      },
    },
  ];

  for (const ex of examples) {
    const card = document.createElement('article');
    card.className = 'example-card';

    const wrap = document.createElement('div');
    wrap.className = 'example-canvas-wrap';
    const canvas = document.createElement('canvas');
    canvas.width = 600;
    canvas.height = 800;
    canvas.setAttribute('aria-label', `${ex.title} finished card example`);
    wrap.appendChild(canvas);

    const photo = await getSampleImage(ex.samplePhoto).catch(() => null);
    renderGreetingCard(canvas, { ...ex.state, photoImage: photo });

    const cap = document.createElement('div');
    cap.className = 'example-caption';
    cap.innerHTML = `<h3>${ex.title}</h3><p>${ex.subtitle}</p>`;

    const useLink = document.createElement('a');
    useLink.href = `./editor.html?template=${encodeURIComponent(ex.templateId)}`;
    useLink.className = 'btn btn-secondary btn-sm';
    useLink.textContent = 'Customize This Style';

    cap.appendChild(useLink);
    card.append(wrap, cap);
    grid.appendChild(card);
  }
}

function initShowcaseSlideshow() {
  const canvas = document.getElementById('slideshowCanvas');
  const titleEl = document.getElementById('slideTitle');
  const badgeEl = document.getElementById('slideBadge');
  const descEl = document.getElementById('slideDesc');
  const tryBtn = document.getElementById('slideTryBtn');
  const pillsBox = document.getElementById('slidePills');
  const prevBtn = document.getElementById('slidePrevBtn');
  const nextBtn = document.getElementById('slideNextBtn');
  const playBtn = document.getElementById('slidePlayBtn');
  if (!canvas) return;

  const slides = [
    {
      type: 'gif',
      badge: 'Animated Photo GIF · Fireworks',
      title: 'Fireworks & Golden Sparkle Photo GIF',
      desc: 'Turn any family or couple photo into a real looping .gif with bursting fireworks, twinkling edges, and animated 2027 wishes.',
      demoId: 'midnight-fireworks-family',
      ctaText: 'Create This Animated GIF',
      href: './gif-maker.html?demo=midnight-fireworks-family',
    },
    {
      type: 'gif',
      badge: 'Multi-Photo Slideshow GIF',
      title: 'Cinematic Multi-Photo 2027 Reel',
      desc: 'Combine up to 6 photos with smooth transitions, custom wishes, and WhatsApp-ready GIF compression.',
      demoId: 'friends-sparkler-slideshow',
      ctaText: 'Make a Multi-Photo GIF',
      href: './gif-maker.html?demo=friends-sparkler-slideshow',
    },
    {
      type: 'card',
      badge: 'Print-Ready Stationery Card',
      title: 'Ivory Botanical Wedding Suite',
      desc: 'Fine ivory deckled border with hand-drawn olive sprigs, oval portrait framing, and instant PNG or JPG export.',
      templateId: 'wedding-ivory-crest',
      samplePhoto: './assets/samples/couple.jpg',
      heading: 'Together Forever',
      message: 'Join us for an evening of celebration and warm company.',
      senderName: 'Elena & Liam',
      ctaText: 'Open in Photo Editor',
      href: './editor.html?template=wedding-ivory-crest',
    },
    {
      type: 'card',
      badge: 'Heritage & Cultural Card',
      title: 'Traditional Indian New Year Design',
      desc: 'Marigold toran garlands, mandala corners, and scalloped arch framing ready to customize in our editor.',
      templateId: 'traditional-indian',
      samplePhoto: './assets/samples/family.jpg',
      heading: 'Shubh Nava Varsha 2027',
      message: 'Wishing your home light, harmony, and prosperity throughout the new year.',
      senderName: 'The Sharma Family',
      ctaText: 'Open in Photo Editor',
      href: './editor.html?template=traditional-indian',
    },
  ];

  let activeIdx = 0;
  let playing = true;
  let animT = 0;
  let lastTs = 0;
  let slideElapsed = 0;

  const updateSlideUI = () => {
    const s = slides[activeIdx];
    if (badgeEl) badgeEl.textContent = s.badge;
    if (titleEl) titleEl.textContent = s.title;
    if (descEl) descEl.textContent = s.desc;
    if (tryBtn) {
      tryBtn.textContent = s.ctaText;
      tryBtn.href = s.href;
    }
    pillsBox?.querySelectorAll('.slide-pill').forEach((p, idx) => {
      p.classList.toggle('is-active', idx === activeIdx);
    });
  };

  if (pillsBox) {
    pillsBox.innerHTML = '';
    slides.forEach((s, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `slide-pill${idx === 0 ? ' is-active' : ''}`;
      btn.textContent = `0${idx + 1}. ${s.type === 'gif' ? 'GIF' : 'Card'}`;
      btn.addEventListener('click', () => {
        activeIdx = idx;
        slideElapsed = 0;
        animT = 0;
        updateSlideUI();
      });
      pillsBox.appendChild(btn);
    });
  }

  prevBtn?.addEventListener('click', () => {
    activeIdx = (activeIdx - 1 + slides.length) % slides.length;
    slideElapsed = 0;
    animT = 0;
    updateSlideUI();
  });

  nextBtn?.addEventListener('click', () => {
    activeIdx = (activeIdx + 1) % slides.length;
    slideElapsed = 0;
    animT = 0;
    updateSlideUI();
  });

  playBtn?.addEventListener('click', () => {
    playing = !playing;
    playBtn.textContent = playing ? 'Pause' : 'Play';
  });

  const loadedMap = new Map();
  Promise.all([
    getSampleImage('./assets/samples/family.jpg').then(i => loadedMap.set('./assets/samples/family.jpg', i)).catch(() => {}),
    getSampleImage('./assets/samples/friends.jpg').then(i => loadedMap.set('./assets/samples/friends.jpg', i)).catch(() => {}),
    getSampleImage('./assets/samples/couple.jpg').then(i => loadedMap.set('./assets/samples/couple.jpg', i)).catch(() => {}),
  ]);

  updateSlideUI();

  const loop = ts => {
    if (!lastTs) lastTs = ts;
    const dt = Math.min(0.1, (ts - lastTs) / 1000);
    lastTs = ts;

    if (playing && !document.hidden) {
      animT = (animT + dt / 3.4) % 1;
      slideElapsed += dt;
      if (slideElapsed >= 5.2) {
        slideElapsed = 0;
        activeIdx = (activeIdx + 1) % slides.length;
        updateSlideUI();
      }
    }

    const s = slides[activeIdx];
    if (s.type === 'gif') {
      const demo = GIF_DEMOS.find(d => d.id === s.demoId) || GIF_DEMOS[0];
      const photos = demo.photos.map(u => loadedMap.get(u)).filter(Boolean);
      renderGifFrame(canvas, demo.state, photos, animT);
    } else {
      const tpl = getTemplateById(s.templateId);
      const photoImg = loadedMap.get(s.samplePhoto) || null;
      renderGreetingCard(canvas, {
        templateId: tpl.id,
        heading: s.heading,
        message: s.message,
        senderName: s.senderName,
        fontFamily: tpl.defaultFont,
        textSize: 1,
        textAlign: tpl.textLayout.align || 'center',
        textPosition: tpl.textLayout.defaultPos || 'bottom',
        photoImage: photoImg,
        photoZoom: 1 + 0.04 * Math.sin(animT * Math.PI * 2),
      });
    }

    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}

function initHeroConfetti() {
  const canvas = document.getElementById('heroConfettiCanvas');
  if (!canvas || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const ctx = canvas.getContext('2d');
  let width = 0;
  let height = 0;
  const resize = () => {
    const rect = canvas.parentElement.getBoundingClientRect();
    width = canvas.width = Math.max(rect.width, 320);
    height = canvas.height = Math.max(rect.height, 300);
  };
  resize();
  window.addEventListener('resize', resize);

  const count = window.innerWidth < 768 ? 10 : 20;
  const motes = Array.from({ length: count }, (_, i) => ({
    x: (i / count) * width + Math.random() * 40,
    y: Math.random() * height,
    r: 1.5 + Math.random() * 2.1,
    vy: 0.16 + Math.random() * 0.24,
    vx: (Math.random() - 0.5) * 0.18,
    alpha: 0.14 + Math.random() * 0.22,
    isCoral: i % 5 === 0,
  }));

  const tick = () => {
    if (!document.hidden) {
      ctx.clearRect(0, 0, width, height);
      for (const m of motes) {
        m.y += m.vy;
        m.x += m.vx;
        if (m.y > height + 8) { m.y = -8; m.x = Math.random() * width; }
        if (m.x < -8) m.x = width + 8;
        if (m.x > width + 8) m.x = -8;
        ctx.globalAlpha = m.alpha;
        ctx.fillStyle = m.isCoral ? '#F07868' : '#D5B16D';
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

document.addEventListener('DOMContentLoaded', () => {
  initSharedNav();
  renderFeaturedCategories();
  renderTrendingTemplates();
  renderHeroCollage();
  renderFinishedExamples();
  initShowcaseSlideshow();
  initHeroConfetti();

  document.querySelectorAll('[data-category-filter]').forEach(pill => {
    pill.addEventListener('click', () => {
      activeOccasionFilter = pill.dataset.categoryFilter;
      document.querySelectorAll('[data-category-filter]').forEach(p => {
        p.classList.toggle('is-active', p === pill);
      });
      renderTrendingTemplates();
    });
  });

  const modal = document.getElementById('tplPreviewModal');
  const closeModal = () => {
    modal?.classList.remove('is-open');
    modal?.setAttribute('aria-hidden', 'true');
  };
  document.getElementById('tplPreviewClose')?.addEventListener('click', closeModal);
  document.getElementById('tplPreviewCancel')?.addEventListener('click', closeModal);
  modal?.addEventListener('click', e => {
    if (e.target === modal) closeModal();
  });

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => {
      renderHeroCollage();
      renderTrendingTemplates();
      renderFinishedExamples();
    });
  }
});
