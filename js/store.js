/**
 * js/store.js
 * Client-side GreetingHub store (localStorage-backed) for Customer Dashboard,
 * Admin Dashboard, Pricing credits, and Auth demo flows.
 * Photos remain strictly local in memory/browser and are never uploaded externally.
 */

const STORAGE_KEY = 'greetinghub_store_v1';

const DEFAULT_STORE = {
  user: {
    signedIn: true,
    name: 'Aarav Mehta',
    email: 'aarav@greetinghub.example',
    role: 'customer', // 'customer' | 'admin'
    defaultSignature: 'With warm wishes, Aarav',
    emailUpdates: true,
    credits: 120,
  },
  myDesigns: [
    {
      id: 'des-1',
      title: 'Family New Year 2027 Keepsake',
      templateId: 'family-greeting',
      occasion: 'New Year',
      updatedAt: 'Today, 3:15 PM',
      heading: 'Warm Wishes for 2027',
      message: 'May our homes stay filled with laughter, good health, and grateful hearts.',
      senderName: 'The Mehta Family',
    },
    {
      id: 'des-2',
      title: 'Maya Birthday Botanical Card',
      templateId: 'birthday-confetti',
      occasion: 'Birthday',
      updatedAt: 'Yesterday',
      heading: 'Happy Birthday, Maya!',
      message: 'Wishing you a joyful year ahead filled with warm mornings and bright milestones.',
      senderName: 'Aarav',
    },
  ],
  myDownloads: [
    { id: 'dl-1', name: 'happy-new-year-2027-premium-gold.png', format: 'PNG', size: '1.8 MB', date: 'Dec 17, 2026' },
    { id: 'dl-2', name: 'new-year-2027-fireworks.gif', format: 'GIF', size: '1.4 MB', date: 'Dec 17, 2026' },
  ],
  purchasedTemplates: ['royal-black-gold', 'wedding-ivory-crest'],
  transactions: [
    { id: 'TXN-2041', item: 'Starter Welcome Credits (+120)', amount: '$0.00', status: 'Completed', date: 'Dec 15, 2026' },
    { id: 'TXN-2058', item: 'Royal Black and Gold License', amount: '$4.00', status: 'Completed', date: 'Dec 16, 2026' },
    { id: 'TXN-2074', item: 'Ivory Botanical Wedding Suite', amount: '$6.00', status: 'Completed', date: 'Dec 17, 2026' },
  ],
  adminSettings: {
    siteTitle: 'GreetingHub',
    creditPriceUsd: 5,
    allowGuestExports: true,
    featuredOccasion: 'New Year',
  },
  adminOrders: [
    { id: 'ORD-901', customer: 'Priya Nair', item: 'Festival Celebration Pack', amount: '$12.00', status: 'Paid', date: 'Dec 17' },
    { id: 'ORD-902', customer: 'Liam O’Connor', item: 'Royal Black & Gold', amount: '$4.00', status: 'Paid', date: 'Dec 17' },
    { id: 'ORD-903', customer: 'Elena Rostova', item: 'Creator Credits (250)', amount: '$9.00', status: 'Paid', date: 'Dec 16' },
    { id: 'ORD-904', customer: 'Kabir Verma', item: 'Wedding Ivory Crest', amount: '$6.00', status: 'Pending', date: 'Dec 16' },
    { id: 'ORD-905', customer: 'Sofia Alvarez', item: 'Pro Annual Studio', amount: '$29.00', status: 'Paid', date: 'Dec 15' },
  ],
  templateOverrides: {},
};

export function loadStore() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(DEFAULT_STORE);
    const parsed = JSON.parse(raw);
    return {
      ...structuredClone(DEFAULT_STORE),
      ...parsed,
      user: { ...DEFAULT_STORE.user, ...(parsed.user || {}) },
      adminSettings: { ...DEFAULT_STORE.adminSettings, ...(parsed.adminSettings || {}) },
    };
  } catch {
    return structuredClone(DEFAULT_STORE);
  }
}

export function saveStore(store) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function recordSavedDesign(design) {
  const store = loadStore();
  const id = design.id || `des-${Date.now()}`;
  const entry = {
    id,
    title: design.heading || 'Untitled Greeting',
    templateId: design.templateId,
    occasion: design.occasion || 'New Year',
    updatedAt: 'Just now',
    heading: design.heading || '',
    message: design.message || '',
    receiverName: design.receiverName || '',
    senderName: design.senderName || '',
    fontFamily: design.fontFamily || 'Playfair Display',
    textSize: design.textSize || 1,
    textAlign: design.textAlign || 'center',
    customTextColor: design.customTextColor || null,
    textPosition: design.textPosition || 'bottom',
  };
  store.myDesigns = [entry, ...store.myDesigns.filter(d => d.id !== id)].slice(0, 12);
  saveStore(store);
  return entry;
}

export function getSavedDesignById(id) {
  if (!id) return null;
  const store = loadStore();
  return store.myDesigns.find(d => d.id === id) || null;
}

export function ensureTemplateUnlockedForExport(tpl) {
  if (!tpl || tpl.tier !== 'Premium') return { unlocked: true, justUnlocked: false };
  const store = loadStore();
  if (store.purchasedTemplates.includes(tpl.id)) return { unlocked: true, justUnlocked: false };
  const creditCost = (tpl.price || 4) * 10;
  if ((store.user.credits || 0) < creditCost) {
    return { unlocked: false, creditCost, balance: store.user.credits || 0 };
  }
  store.user.credits -= creditCost;
  store.purchasedTemplates.unshift(tpl.id);
  store.transactions.unshift({
    id: `TXN-${Math.floor(2100 + Math.random() * 800)}`,
    item: `Unlocked ${tpl.name} (${creditCost} cr)`,
    amount: `${creditCost} cr`,
    status: 'Completed',
    date: 'Today',
  });
  saveStore(store);
  return { unlocked: true, justUnlocked: true, creditCost, balance: store.user.credits };
}

export function recordDownload(filename, format, sizeLabel = '1.2 MB') {
  const store = loadStore();
  store.myDownloads = [
    {
      id: `dl-${Date.now()}`,
      name: filename,
      format: format.toUpperCase(),
      size: sizeLabel,
      date: 'Today',
    },
    ...store.myDownloads,
  ].slice(0, 15);
  saveStore(store);
}

export function addCreditsOrPurchase(label, creditsDelta, amountStr, templateId = null) {
  const store = loadStore();
  store.user.credits = Math.max(0, (store.user.credits || 0) + creditsDelta);
  if (templateId && !store.purchasedTemplates.includes(templateId)) {
    store.purchasedTemplates.unshift(templateId);
  }
  store.transactions.unshift({
    id: `TXN-${Math.floor(2100 + Math.random() * 800)}`,
    item: label,
    amount: amountStr,
    status: 'Completed',
    date: 'Today',
  });
  saveStore(store);
  return store;
}
