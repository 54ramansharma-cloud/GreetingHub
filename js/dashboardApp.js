/**
 * js/dashboardApp.js
 * GreetingHub Customer Dashboard controller.
 */

import { getTemplateById } from './templates.js';
import { renderGreetingCard } from './cardRenderer.js';
import { loadStore, saveStore } from './store.js';
import { initSharedNav, showSharedToast } from './sharedUI.js';

function renderDashboard() {
  const store = loadStore();
  const user = store.user;

  document.getElementById('dashWelcomeTitle').textContent = `Welcome back, ${user.name}`;
  document.getElementById('kpiCredits').textContent = String(user.credits);
  document.getElementById('kpiDesigns').textContent = String(store.myDesigns.length);
  document.getElementById('kpiDownloads').textContent = String(store.myDownloads.length);
  document.getElementById('kpiPurchased').textContent = String(store.purchasedTemplates.length);

  // My Designs
  const grid = document.getElementById('myDesignsGrid');
  grid.innerHTML = '';
  store.myDesigns.forEach(des => {
    const tpl = getTemplateById(des.templateId);
    const card = document.createElement('article');
    card.className = 'template-card';

    const wrap = document.createElement('div');
    wrap.className = 'template-thumb-wrap';
    const canvas = document.createElement('canvas');
    canvas.width = 450;
    canvas.height = 600;
    wrap.appendChild(canvas);
    renderGreetingCard(canvas, {
      templateId: tpl.id,
      heading: des.heading || tpl.defaultHeading || 'Happy New Year 2027',
      message: des.message || tpl.defaultMessage || '',
      senderName: des.senderName || user.defaultSignature,
      fontFamily: tpl.defaultFont,
      textSize: 1,
      textAlign: tpl.textLayout.align || 'center',
      textPosition: tpl.textLayout.defaultPos || 'bottom',
    });

    const meta = document.createElement('div');
    meta.className = 'template-meta';
    meta.innerHTML = `
      <span class="template-category">${des.occasion || tpl.occasion} · ${des.updatedAt}</span>
      <h3 class="template-title">${des.title}</h3>
    `;

    const actions = document.createElement('div');
    actions.className = 'card-actions-split';
    const editLink = document.createElement('a');
    editLink.href = `./editor.html?design=${encodeURIComponent(des.id)}`;
    editLink.className = 'btn btn-primary btn-sm';
    editLink.textContent = 'Open Editor';

    const delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.className = 'btn btn-ghost btn-sm';
    delBtn.textContent = 'Delete';
    delBtn.addEventListener('click', () => {
      const next = loadStore();
      next.myDesigns = next.myDesigns.filter(d => d.id !== des.id);
      saveStore(next);
      renderDashboard();
      showSharedToast('Design removed.');
    });

    actions.append(editLink, delBtn);
    card.append(wrap, meta, actions);
    grid.appendChild(card);
  });

  // Downloads Table
  const dlBody = document.getElementById('downloadsTableBody');
  dlBody.innerHTML = store.myDownloads
    .map(
      d => `<tr>
      <td data-label="File">${d.name}</td>
      <td data-label="Format"><span class="tier-badge tier-badge-free">${d.format}</span></td>
      <td data-label="Size">${d.size}</td>
      <td data-label="Date">${d.date}</td>
    </tr>`
    )
    .join('');

  // Transactions Table
  const txBody = document.getElementById('transactionsTableBody');
  txBody.innerHTML = store.transactions
    .map(
      t => `<tr>
      <td data-label="ID">${t.id}</td>
      <td data-label="Description">${t.item}</td>
      <td data-label="Amount">${t.amount}</td>
      <td data-label="Status"><span class="tier-badge tier-badge-premium">${t.status}</span></td>
    </tr>`
    )
    .join('');

  // Purchased Templates
  const purch = document.getElementById('purchasedList');
  purch.innerHTML = '';
  store.purchasedTemplates.forEach(tid => {
    const tpl = getTemplateById(tid);
    const row = document.createElement('div');
    row.className = 'gif-photo-chip';
    row.innerHTML = `
      <div class="gif-photo-chip-info">
        <strong>${tpl.name}</strong>
        <span>${tpl.occasion} · Unlocked License</span>
      </div>
      <a href="./editor.html?template=${encodeURIComponent(tpl.id)}" class="btn btn-secondary btn-sm">Use</a>
    `;
    purch.appendChild(row);
  });

  // Settings form
  document.getElementById('accName').value = user.name;
  document.getElementById('accEmail').value = user.email;
  document.getElementById('accSig').value = user.defaultSignature || '';
}

document.addEventListener('DOMContentLoaded', () => {
  initSharedNav();
  renderDashboard();

  document.getElementById('accountSettingsForm')?.addEventListener('submit', e => {
    e.preventDefault();
    const store = loadStore();
    store.user.name = document.getElementById('accName').value.trim() || store.user.name;
    store.user.email = document.getElementById('accEmail').value.trim() || store.user.email;
    store.user.defaultSignature = document.getElementById('accSig').value.trim();
    saveStore(store);
    renderDashboard();
    showSharedToast('Account settings saved!');
  });
});
