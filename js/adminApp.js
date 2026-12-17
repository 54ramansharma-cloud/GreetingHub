/**
 * js/adminApp.js
 * GreetingHub Admin Dashboard: Canvas Charts, Filterable Templates Table,
 * Orders Management, and Platform Settings.
 */

import { TEMPLATES } from './templates.js';
import { loadStore, saveStore } from './store.js';
import { showSharedToast } from './sharedUI.js';

function drawBarChart() {
  const c = document.getElementById('adminBarChart');
  if (!c) return;
  const ctx = c.getContext('2d');
  const W = c.width;
  const H = c.height;
  ctx.clearRect(0, 0, W, H);

  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const vals = [1420, 1890, 1740, 2150, 2480, 2790, 2350];
  const maxV = 3000;
  const padL = 42;
  const padB = 34;
  const chartH = H - padB - 20;
  const barW = (W - padL - 24) / days.length;

  ctx.strokeStyle = '#EAE1D4';
  ctx.lineWidth = 1;
  [0.25, 0.5, 0.75, 1].forEach(r => {
    const y = 20 + chartH * (1 - r);
    ctx.beginPath();
    ctx.moveTo(padL, y);
    ctx.lineTo(W - 14, y);
    ctx.stroke();
  });

  days.forEach((d, i) => {
    const bh = (vals[i] / maxV) * chartH;
    const x = padL + i * barW + barW * 0.22;
    const y = 20 + chartH - bh;
    const w = barW * 0.56;

    ctx.fillStyle = i === 5 ? '#F07868' : '#17243A';
    ctx.beginPath();
    ctx.roundRect(x, y, w, bh, [4, 4, 0, 0]);
    ctx.fill();

    ctx.fillStyle = '#777D87';
    ctx.font = '500 12px "Inter", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(d, x + w / 2, H - 12);
  });
}

function drawDonutChart() {
  const c = document.getElementById('adminDonutChart');
  if (!c) return;
  const ctx = c.getContext('2d');
  const W = c.width;
  const H = c.height;
  ctx.clearRect(0, 0, W, H);

  const slices = [
    { label: 'New Year', pct: 0.42, color: '#17243A' },
    { label: 'Birthday', pct: 0.22, color: '#F07868' },
    { label: 'Wedding', pct: 0.16, color: '#D5B16D' },
    { label: 'Festivals', pct: 0.2, color: '#8F7CC4' },
  ];

  const cx = 100;
  const cy = H / 2;
  const r = 74;
  let ang = -Math.PI / 2;

  slices.forEach(s => {
    const next = ang + s.pct * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, r, ang, next);
    ctx.closePath();
    ctx.fillStyle = s.color;
    ctx.fill();
    ang = next;
  });

  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(cx, cy, 42, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#252B35';
  ctx.font = '600 14px "Inter", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('14.8k', cx, cy + 5);

  // Legend
  ctx.textAlign = 'left';
  slices.forEach((s, idx) => {
    const ly = 64 + idx * 34;
    ctx.fillStyle = s.color;
    ctx.fillRect(198, ly - 10, 12, 12);
    ctx.fillStyle = '#252B35';
    ctx.font = '500 13px "Inter", sans-serif';
    ctx.fillText(`${s.label} (${Math.round(s.pct * 100)}%)`, 218, ly);
  });
}

function renderTemplatesTable() {
  const store = loadStore();
  const body = document.getElementById('adminTplTableBody');
  const occ = document.getElementById('adminOccFilter')?.value || 'All';
  const q = (document.getElementById('adminTplSearch')?.value || '').trim().toLowerCase();
  if (!body) return;

  body.innerHTML = '';
  TEMPLATES.filter(t => {
    if (occ !== 'All' && t.occasion !== occ) return false;
    if (q && !`${t.name} ${t.occasion}`.toLowerCase().includes(q)) return false;
    return true;
  }).forEach(t => {
    const tier = store.templateOverrides[t.id] || t.tier;
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td data-label="Template"><strong>${t.name}</strong></td>
      <td data-label="Occasion">${t.occasion}</td>
      <td data-label="Tier"><span class="tier-badge ${tier === 'Premium' ? 'tier-badge-premium' : 'tier-badge-free'}">${tier}</span></td>
      <td data-label="Action"></td>
    `;
    const toggleBtn = document.createElement('button');
    toggleBtn.type = 'button';
    toggleBtn.className = 'btn btn-secondary btn-sm';
    toggleBtn.textContent = tier === 'Premium' ? 'Set Free' : 'Set Premium';
    toggleBtn.addEventListener('click', () => {
      const next = loadStore();
      next.templateOverrides[t.id] = tier === 'Premium' ? 'Free' : 'Premium';
      saveStore(next);
      renderTemplatesTable();
      showSharedToast(`Updated ${t.name} to ${next.templateOverrides[t.id]}`);
    });
    tr.lastElementChild.appendChild(toggleBtn);
    body.appendChild(tr);
  });
}

function renderOrdersTable() {
  const store = loadStore();
  const body = document.getElementById('adminOrdersTableBody');
  if (!body) return;
  body.innerHTML = '';

  store.adminOrders.forEach(ord => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td data-label="Order ID">${ord.id}</td>
      <td data-label="Customer">${ord.customer}</td>
      <td data-label="Item">${ord.item}</td>
      <td data-label="Amount">${ord.amount}</td>
      <td data-label="Status"><span class="tier-badge ${ord.status === 'Paid' ? 'tier-badge-free' : 'tier-badge-premium'}">${ord.status}</span></td>
      <td data-label="Action"></td>
    `;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn btn-ghost btn-sm';
    btn.textContent = ord.status === 'Paid' ? 'Mark Pending' : 'Mark Paid';
    btn.addEventListener('click', () => {
      const next = loadStore();
      const target = next.adminOrders.find(o => o.id === ord.id);
      if (target) target.status = target.status === 'Paid' ? 'Pending' : 'Paid';
      saveStore(next);
      renderOrdersTable();
      showSharedToast(`Order ${ord.id} updated.`);
    });
    tr.lastElementChild.appendChild(btn);
    body.appendChild(tr);
  });
}

document.addEventListener('DOMContentLoaded', () => {
  const store = loadStore();
  document.getElementById('admSiteTitle').value = store.adminSettings.siteTitle;
  document.getElementById('admFeaturedOcc').value = store.adminSettings.featuredOccasion;
  document.getElementById('admAllowGuest').checked = store.adminSettings.allowGuestExports;

  const sidebar = document.getElementById('adminSidebar');
  const menuBtn = document.getElementById('adminMenuBtn');
  menuBtn?.addEventListener('click', () => {
    const open = sidebar.classList.toggle('is-open');
    menuBtn.setAttribute('aria-expanded', String(open));
  });

  document.querySelectorAll('[data-admin-section]').forEach(btn => {
    btn.addEventListener('click', () => {
      const target = btn.dataset.adminSection;
      document.querySelectorAll('[data-admin-section]').forEach(b => b.classList.toggle('is-active', b === btn));
      document.querySelectorAll('[data-admin-panel]').forEach(p => {
        p.hidden = p.dataset.adminPanel !== target;
      });
      sidebar.classList.remove('is-open');
    });
  });

  document.getElementById('adminOccFilter')?.addEventListener('change', renderTemplatesTable);
  document.getElementById('adminTplSearch')?.addEventListener('input', renderTemplatesTable);

  document.getElementById('adminSettingsForm')?.addEventListener('submit', e => {
    e.preventDefault();
    const next = loadStore();
    next.adminSettings.siteTitle = document.getElementById('admSiteTitle').value.trim() || 'GreetingHub';
    next.adminSettings.featuredOccasion = document.getElementById('admFeaturedOcc').value;
    next.adminSettings.allowGuestExports = document.getElementById('admAllowGuest').checked;
    saveStore(next);
    showSharedToast('Admin settings saved!');
  });

  drawBarChart();
  drawDonutChart();
  renderTemplatesTable();
  renderOrdersTable();
});
