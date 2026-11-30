export const DEFAULT_GOLD_ITEMS = [
  'J Tops',
  'Bali',
  'Jhumka',
  'Baali',
  'Chain',
  'Ring',
  'Haar',
  'Mangalsutra',
  'Payal (Gold)',
  'Other',
];

export const DEFAULT_GOLD_STAMPS = [
  { id: 'stamp-rr', name: 'RR', touch: 91.6, labour: 0 },
  { id: 'stamp-dg', name: 'DG', touch: 0, labour: 0 },
  { id: 'stamp-hm', name: 'HM', touch: 0, labour: 0 },
  { id: 'stamp-arbi', name: 'ARBI', touch: 0, labour: 0 },
];

export const DEFAULT_SILVER_ITEMS = [
  { id: 'silver-payal', name: 'Payal', touch: 0, labour: 0 },
  { id: 'silver-bichhiya', name: 'Bichhiya', touch: 0, labour: 0 },
  { id: 'silver-kada', name: 'Kada', touch: 0, labour: 0 },
  { id: 'silver-chain', name: 'Chain', touch: 0, labour: 0 },
  { id: 'silver-bracelet', name: 'Bracelet', touch: 0, labour: 0 },
  { id: 'silver-other', name: 'Other', touch: 0, labour: 0 },
];

export const DEFAULT_DIBBA_ITEMS = [
  'J Tops Dibba',
  'Bali Dibba',
  'Jhumka Dibba',
  'Chain Dibba',
  'Ring Dibba',
  'Haar Box',
  'Payal Dibba',
  'Bichhiya Dibba',
  'Velvet Box',
  'Other',
];

export const DEFAULT_LEDGER_DATA = {
  version: 1,
  goldItems: DEFAULT_GOLD_ITEMS,
  goldStamps: DEFAULT_GOLD_STAMPS,
  silverItems: DEFAULT_SILVER_ITEMS,
  dibbaItems: DEFAULT_DIBBA_ITEMS,
  customers: [],
  transactions: [],
  lastRates: {
    goldRatePer10g: '',
    silverRatePerKg: '',
  },
};

export function getTodayIsoDate() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getCurrentTimeString() {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}
