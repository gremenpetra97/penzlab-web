export function toNum(v: unknown): number | null {
  if (typeof v === 'number') return Number.isFinite(v) ? v : null;
  if (typeof v !== 'string') return null;
  let s = v.replace(/[\s$€%Ft]/g, '').replace(/ /g, '');
  if (/^-?[\d.]+,\d+$/.test(s)) s = s.replace(/\./g, '').replace(',', '.'); // 1.234,56
  else s = s.replace(/,/g, ''); // 1,234.56
  const n = Number(s);
  return s !== '' && Number.isFinite(n) ? n : null;
}

export function money(n: number, currency = 'USD') {
  return new Intl.NumberFormat('hu-HU', { style: 'currency', currency, maximumFractionDigits: 2 }).format(n);
}

export function pct(n: number) {
  return `${n > 0 ? '+' : ''}${n.toLocaleString('hu-HU', { maximumFractionDigits: 2 })}%`;
}

export function signClass(n: number | null) {
  if (n === null || n === 0) return '';
  return n > 0 ? 'pos' : 'neg';
}

export function huDate(iso: string) {
  return new Date(iso).toLocaleDateString('hu-HU', { year: 'numeric', month: 'long', day: 'numeric' });
}
