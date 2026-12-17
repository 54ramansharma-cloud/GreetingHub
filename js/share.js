/**
 * js/share.js
 * High-resolution PNG/JPG downloads, Web Share API, WhatsApp & Facebook sharing,
 * clipboard copy, and privacy-safe stateless URL-hash greeting link encoding.
 */

import { exportCardToBlob } from './cardRenderer.js';

export function formatGreetingText(state) {
  const parts = [];
  if (state.receiverName && state.receiverName.trim()) {
    const r = state.receiverName.trim();
    parts.push(/^dear\b|^to\b/i.test(r) ? r : `Dear ${r},`);
  }
  if (state.heading && state.heading.trim()) {
    parts.push(state.heading.trim());
  }
  if (state.message && state.message.trim()) {
    parts.push(state.message.trim());
  }
  if (state.senderName && state.senderName.trim()) {
    const s = state.senderName.trim();
    parts.push(/^[—\-–]/.test(s) ? s : `— ${s}`);
  }
  return parts.join('\n\n');
}

function triggerBlobDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.rel = 'noopener';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export async function downloadCard(state, format = 'png') {
  const isJpg = format === 'jpg' || format === 'jpeg';
  const mime = isJpg ? 'image/jpeg' : 'image/png';
  const ext = isJpg ? 'jpg' : 'png';
  const blob = await exportCardToBlob(state, mime, 0.94);
  const safeSlug = (state.templateId || 'new-year-2027').replace(/[^a-z0-9-]/gi, '-');
  triggerBlobDownload(blob, `happy-new-year-2027-${safeSlug}.${ext}`);
}

export async function shareCardNative(state) {
  const text = formatGreetingText(state);
  const shareUrl = buildShareableCardLink(state);

  if (navigator.share) {
    try {
      const blob = await exportCardToBlob(state, 'image/png', 1);
      const file = new File([blob], 'happy-new-year-2027.png', { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: state.heading || 'Happy New Year 2027!',
          text,
          files: [file],
        });
        return { method: 'file' };
      }
    } catch (err) {
      if (err && err.name === 'AbortError') return { aborted: true };
      // Fall through to URL/text share
    }

    try {
      await navigator.share({
        title: state.heading || 'Happy New Year 2027!',
        text,
        url: shareUrl,
      });
      return { method: 'link' };
    } catch (err) {
      if (err && err.name === 'AbortError') return { aborted: true };
    }
  }
  return { unsupported: true };
}

export function buildShareableCardLink(state) {
  const payload = {
    t: state.templateId,
    h: state.heading,
    m: state.message,
    s: state.senderName,
    r: state.receiverName,
    f: state.fontFamily,
    sz: state.textSize,
    al: state.textAlign,
    cl: state.customTextColor || '',
    tp: state.textPosition,
  };
  const json = JSON.stringify(payload);
  const bytes = new TextEncoder().encode(json);
  let binary = '';
  bytes.forEach(b => {
    binary += String.fromCharCode(b);
  });
  const base64url = btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const baseUrl = `${window.location.origin}${window.location.pathname}`;
  return `${baseUrl}#card=${base64url}`;
}

export function parseShareableCardLink(hashStr) {
  try {
    if (!hashStr || !hashStr.includes('card=')) return null;
    const match = hashStr.match(/card=([A-Za-z0-9\-_]+)/);
    if (!match) return null;
    let b64 = match[1].replace(/-/g, '+').replace(/_/g, '/');
    while (b64.length % 4) b64 += '=';
    const binary = atob(b64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    const json = new TextDecoder().decode(bytes);
    const data = JSON.parse(json);
    return {
      templateId: data.t,
      heading: data.h,
      message: data.m,
      senderName: data.s,
      receiverName: data.r,
      fontFamily: data.f,
      textSize: Number(data.sz) || 1,
      textAlign: data.al || 'center',
      customTextColor: data.cl || null,
      textPosition: data.tp || 'bottom',
    };
  } catch {
    return null;
  }
}

export function shareOnWhatsApp(state) {
  const text = formatGreetingText(state);
  const link = buildShareableCardLink(state);
  const full = `${text}\n\nOpen greeting card: ${link}`;
  const url = `https://wa.me/?text=${encodeURIComponent(full)}`;
  window.open(url, '_blank', 'noopener,noreferrer');
}

export function shareOnFacebook(state) {
  const link = buildShareableCardLink(state);
  const quote = formatGreetingText(state);
  const url = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(link)}&quote=${encodeURIComponent(quote)}`;
  window.open(url, '_blank', 'noopener,noreferrer');
}

export async function copyToClipboard(text) {
  if (navigator.clipboard && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fall through to execCommand fallback
    }
  }
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.setAttribute('readonly', '');
  ta.style.position = 'fixed';
  ta.style.top = '-9999px';
  ta.style.opacity = '0';
  document.body.appendChild(ta);
  ta.select();
  let ok = false;
  try {
    ok = document.execCommand('copy');
  } catch {
    ok = false;
  }
  document.body.removeChild(ta);
  return ok;
}
