/**
 * Demo data so the dashboard renders instantly before Supabase is configured.
 * Mirrors the shapes returned by the reporting views in @slipp/api.
 * Swap each screen's `DEMO_*` usage for the real `@slipp/api` call once a project is linked.
 */
export const DEMO_BUSINESS = { name: 'Acme Traders Ltd', currency: 'KES', vat_registered: true };

export const DEMO_MONTHLY = [
  { label: 'Jun', total: 58000 }, { label: 'Jul', total: 72000 }, { label: 'Aug', total: 65000 },
  { label: 'Sep', total: 88000 }, { label: 'Oct', total: 74000 }, { label: 'Nov', total: 93900 },
  { label: 'Dec', total: 86400 },
];

export const DEMO_CATEGORIES_BY_MONTH: Record<string, Array<{ name: string; color: string; spend: number; budget: number; prevSpend: number }>> = {
  Oct: [
    { name: 'Groceries', color: '#F2641E', spend: 31200, budget: 30000, prevSpend: 29000 },
    { name: 'Fuel', color: '#2F6BD6', spend: 22400, budget: 25000, prevSpend: 20000 },
    { name: 'Utilities', color: '#B5760B', spend: 12100, budget: 15000, prevSpend: 11500 },
    { name: 'Meals', color: '#17A673', spend: 7900, budget: 10000, prevSpend: 7000 },
  ],
  Nov: [
    { name: 'Groceries', color: '#F2641E', spend: 28600, budget: 30000, prevSpend: 31200 },
    { name: 'Fuel', color: '#2F6BD6', spend: 25100, budget: 25000, prevSpend: 22400 },
    { name: 'Utilities', color: '#B5760B', spend: 13400, budget: 15000, prevSpend: 12100 },
    { name: 'Meals', color: '#17A673', spend: 9200, budget: 10000, prevSpend: 7900 },
  ],
  Dec: [
    { name: 'Groceries', color: '#F2641E', spend: 26900, budget: 30000, prevSpend: 28600 },
    { name: 'Fuel', color: '#2F6BD6', spend: 27300, budget: 25000, prevSpend: 25100 },
    { name: 'Utilities', color: '#B5760B', spend: 14700, budget: 15000, prevSpend: 13400 },
    { name: 'Meals', color: '#17A673', spend: 11500, budget: 10000, prevSpend: 9200 },
  ],
};

export const DEMO_VAT = { reclaimable: 11904, validCount: 14, nonCompliantCount: 6, recoverableVat: 2100 };

/* ---- Additional demo data for Analytics / Budgets / Receipts / VAT / Reports / Integrations ---- */

export const DEMO_TREND = [
  { label: 'Mar', thisYear: 50, lastYear: 44 }, { label: 'Apr', thisYear: 62, lastYear: 55 },
  { label: 'May', thisYear: 58, lastYear: 60 }, { label: 'Jun', thisYear: 70, lastYear: 52 },
  { label: 'Jul', thisYear: 80, lastYear: 66 }, { label: 'Aug', thisYear: 72, lastYear: 70 },
  { label: 'Sep', thisYear: 92, lastYear: 74 }, { label: 'Oct', thisYear: 78, lastYear: 80 },
  { label: 'Nov', thisYear: 96, lastYear: 84 }, { label: 'Dec', thisYear: 88, lastYear: 78 },
];

export const DEMO_MERCHANTS = [
  { name: 'Naivas', initials: 'NA', amount: 'KSh 54,200', count: '18×', pct: 90 },
  { name: 'Total Energies', initials: 'TE', amount: 'KSh 41,800', count: '12×', pct: 72 },
  { name: 'Kenya Power', initials: 'KP', amount: 'KSh 28,600', count: '3×', pct: 50 },
  { name: 'Java House', initials: 'JH', amount: 'KSh 19,400', count: '14×', pct: 34 },
  { name: 'Text Book Centre', initials: 'TB', amount: 'KSh 12,100', count: '6×', pct: 22 },
];

export const DEMO_CATEGORY_SPLIT = [
  { name: 'Groceries', color: '#F2641E', pct: 34 },
  { name: 'Fuel', color: '#2F6BD6', pct: 28 },
  { name: 'Utilities', color: '#B5760B', pct: 20 },
  { name: 'Meals', color: '#17A673', pct: 18 },
];

export const DEMO_BUDGET_ROWS = [
  { name: 'Groceries', color: '#F2641E', bar: '#F2641E', spent: 'KSh 26,900', cap: 'KSh 35,000', pct: 77, status: 'KSh 8,100 left', over: false },
  { name: 'Fuel & transport', color: '#2F6BD6', bar: '#C0392B', spent: 'KSh 27,300', cap: 'KSh 25,000', pct: 100, status: 'Over KSh 2,300', over: true },
  { name: 'Utilities', color: '#B5760B', bar: '#B5760B', spent: 'KSh 14,700', cap: 'KSh 20,000', pct: 74, status: 'KSh 5,300 left', over: false },
  { name: 'Meals', color: '#17A673', bar: '#17A673', spent: 'KSh 11,500', cap: 'KSh 15,000', pct: 77, status: 'KSh 3,500 left', over: false },
  { name: 'Office supplies', color: '#7C53D9', bar: '#7C53D9', spent: 'KSh 6,000', cap: 'KSh 10,000', pct: 60, status: 'KSh 4,000 left', over: false },
];

export type DemoReceipt = {
  ab: string; name: string; ref: string; date: string; cat: string; color: string;
  vat: string; kind: 'tax' | 'receipt'; total: string; synced: boolean;
};
export const DEMO_RECEIPTS: DemoReceipt[] = [
  { ab: 'NA', name: 'Naivas Supermarket', ref: 'INV-0092418', date: '09 Dec', cat: 'Groceries', color: '#F2641E', vat: 'KSh 586', kind: 'tax', total: 'KSh 4,250', synced: true },
  { ab: 'TE', name: 'Total Energies', ref: 'RCPT-55210', date: '09 Dec', cat: 'Fuel', color: '#2F6BD6', vat: 'KSh 414', kind: 'tax', total: 'KSh 3,000', synced: false },
  { ab: 'KP', name: 'Kenya Power', ref: 'KPLC-88123', date: '08 Dec', cat: 'Utilities', color: '#B5760B', vat: 'KSh 1,191', kind: 'tax', total: 'KSh 8,640', synced: false },
  { ab: 'TB', name: 'Text Book Centre', ref: 'INV-7781', date: '08 Dec', cat: 'Office', color: '#7C53D9', vat: 'KSh 163', kind: 'tax', total: 'KSh 1,180', synced: true },
  { ab: 'JH', name: 'Java House', ref: '—', date: '07 Dec', cat: 'Meals', color: '#17A673', vat: '—', kind: 'receipt', total: 'KSh 1,560', synced: true },
  { ab: 'SA', name: 'Safaricom', ref: 'INV-33021', date: '06 Dec', cat: 'Airtime', color: '#D14D6B', vat: 'KSh 138', kind: 'tax', total: 'KSh 1,000', synced: true },
  { ab: 'CB', name: 'Chandarana', ref: 'RCPT-9910', date: '05 Dec', cat: 'Groceries', color: '#F2641E', vat: 'KSh 324', kind: 'receipt', total: 'KSh 2,350', synced: true },
];

export const DEMO_VAT_SUMMARY = { outputVat: 'KSh 18,240', netPayable: 'KSh 6,336', due: 'Due 20 Jan 2027', compliantPct: 70 };

export type DemoVatInvoice = { name: string; etims: string; pin: string; net: string; vat: string; status: 'valid' | 'invalid' | 'review' };
export const DEMO_VAT_INVOICES: DemoVatInvoice[] = [
  { name: 'Naivas Supermarket', etims: '0240081234000045', pin: 'P051987654Z', net: 'KSh 3,664', vat: 'KSh 586', status: 'valid' },
  { name: 'Kenya Power', etims: '0240081299000112', pin: 'P000600314T', net: 'KSh 7,449', vat: 'KSh 1,191', status: 'valid' },
  { name: 'Text Book Centre', etims: '0240081201000078', pin: 'P051456789Q', net: 'KSh 1,017', vat: 'KSh 163', status: 'valid' },
  { name: 'Safaricom PLC', etims: '0240081255000210', pin: 'P051100000A', net: 'KSh 862', vat: 'KSh 138', status: 'valid' },
  { name: 'Mama Mboga Stall', etims: '—', pin: '—', net: 'KSh 1,900', vat: '—', status: 'invalid' },
  { name: 'Total Energies', etims: 'pending', pin: 'P051333222B', net: 'KSh 2,586', vat: 'KSh 414', status: 'review' },
];

export const DEMO_EXPORTS = [
  { ext: 'PDF', bg: '#FDE7E5', fg: '#C0392B', name: 'Expense summary — Nov 2026', meta: 'PDF · 1.2 MB · 2 Dec' },
  { ext: 'CSV', bg: '#E3F5EC', fg: '#17A673', name: 'Receipt register — Q3 2026', meta: 'CSV · 86 rows · 1 Oct' },
  { ext: 'PDF', bg: '#FDE7E5', fg: '#C0392B', name: 'VAT input report — Oct 2026', meta: 'PDF · 420 KB · 20 Nov' },
  { ext: 'CSV', bg: '#E3F5EC', fg: '#17A673', name: 'Per-merchant totals — 2026', meta: 'CSV · 34 rows · 15 Nov' },
];

export const DEMO_CATEGORY_MAPPING: Array<{ name: string; color: string; account: string | null }> = [
  { name: 'Groceries', color: '#F2641E', account: 'Cost of Goods Sold' },
  { name: 'Fuel & transport', color: '#2F6BD6', account: 'Motor Vehicle Expenses' },
  { name: 'Utilities', color: '#B5760B', account: 'Utilities' },
  { name: 'Meals', color: '#17A673', account: null },
  { name: 'Office supplies', color: '#7C53D9', account: 'Office Expenses' },
];

export const DEMO_SYNC_HISTORY: Array<{ name: string; time: string; result: 'synced' | 'failed' | 'queued' }> = [
  { name: 'Naivas Supermarket', time: 'Today 14:33', result: 'synced' },
  { name: 'Total Energies', time: 'Today 14:30', result: 'failed' },
  { name: 'Kenya Power', time: 'Today 09:11', result: 'queued' },
  { name: 'Text Book Centre', time: 'Yesterday', result: 'synced' },
  { name: 'Java House', time: 'Yesterday', result: 'synced' },
];

export const DEMO_CATEGORY_RULES = [
  { name: 'Groceries', color: '#F2641E', rule: 'Naivas, Chandarana →' },
  { name: 'Fuel & transport', color: '#2F6BD6', rule: 'Total, Shell →' },
  { name: 'Utilities', color: '#B5760B', rule: 'Kenya Power →' },
  { name: 'Meals & entertainment', color: '#17A673', rule: 'Java House →' },
  { name: 'Office supplies', color: '#7C53D9', rule: 'Text Book Centre →' },
];
