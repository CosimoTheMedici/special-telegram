export function money(c, blankZero = false) {
  if (c == null || c === '') return '';
  c = Number(c);
  if (c === 0 && blankZero) return '-';
  const s = (Math.abs(c) / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return c < 0 ? `(${s})` : s;
}
export const num = (v, d = 1) => (v == null || v === '' ? '' : Number(v).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d }));
export function cell(v, fmt) {
  switch (fmt) {
    case 'm': return money(v);
    case 'q': return num(v, 1);
    case 'p': return v == null || v === '' ? '' : `${num(v, 1)}%`;
    case 'n0': return num(v, 0);
    case 'n1': return num(v, 1);
    case 'n2': return num(v, 2);
    default: return v == null ? '' : String(v);
  }
}
export const isNumFmt = f => ['m', 'q', 'p', 'n0', 'n1', 'n2'].includes(f);
export const dateOnly = s => (s ? String(s).slice(0, 10) : '');
