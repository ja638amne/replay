// Single source of truth for listing vocabularies used across pages.

export const BRANDS = ['Transformer', 'Gundam', 'LEGO', 'Hot Wheels', 'Beyblade', 'Tamagotchi', 'Digimon', 'Furby', 'Other'];

export const CONDITIONS = [
  { val: 'brand_new',  label: 'Brand new' },
  { val: 'like_new',   label: 'Like new' },
  { val: 'good',       label: 'Good' },
  { val: 'fair',       label: 'Fair' },
  { val: 'parts_only', label: 'Parts only' },
];

export const CONDITION_LABEL = Object.fromEntries(CONDITIONS.map(c => [c.val, c.label]));

export const LISTING_TYPES = [
  { val: '',           label: 'All' },
  { val: 'whole_toy',  label: 'Whole toys' },
  { val: 'spare_part', label: 'Spare parts' },
];

export const TOY_SUBTYPES = [
  { val: '',                label: 'All' },
  { val: 'limited_edition', label: 'Limited edition' },
  { val: 'discontinued',    label: 'Discontinued' },
  { val: 'in_production',   label: 'In production' },
];

export const SUBTYPE_LABEL = Object.fromEntries(TOY_SUBTYPES.filter(s => s.val).map(s => [s.val, s.label]));

export const REPORT_REASONS = [
  'Counterfeit or fake item', 'Misleading description or photos', 'Prohibited or unsafe item',
  'Suspected scam', 'Duplicate listing', 'Other',
];

export const COURIERS = ['Pos Laju', 'J&T Express', 'DHL eCommerce', 'Ninja Van', 'City-Link', 'GDex', 'Shopee Xpress', 'Other'];

export function timeAgo(v) {
  const t = v?.seconds ? v.seconds * 1000 : v?._seconds ? v._seconds * 1000 : v ? new Date(v).getTime() : 0;
  if (!t) return '';
  const s = Math.max(1, Math.round((Date.now() - t) / 1000));
  if (s < 60) return 'just now';
  const m = Math.round(s / 60); if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60); if (h < 24) return `${h} h ago`;
  const d = Math.round(h / 24); if (d < 7) return `${d} d ago`;
  return new Date(t).toLocaleDateString('en-MY', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function formatRM(value) {
  return `RM ${Number(value || 0).toLocaleString('en-MY', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}
