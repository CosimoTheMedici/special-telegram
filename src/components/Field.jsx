// Copyright (c) 2026 Refours System. All rights reserved. Proprietary and confidential; see LICENSE.
import React from 'react';

export function LinesEditor({ value, onChange, options }) {
  const rows = value && value.length ? value : [{ account: '', debit: '', credit: '', memo: '' }, { account: '', debit: '', credit: '', memo: '' }];
  const set = (i, k, v) => onChange(rows.map((r, j) => (j === i ? { ...r, [k]: v } : r)));
  const tot = k => rows.reduce((s, r) => s + (parseFloat(String(r[k] || '0').replace(/,/g, '')) || 0), 0);
  return (
    <div className="tw"><table className="lines">
      <thead><tr><th>Account</th><th className="r">Debit (KES)</th><th className="r">Credit (KES)</th><th>Memo</th><th /></tr></thead>
      <tbody>{rows.map((r, i) => (
        <tr key={i}>
          <td>{options && options.length
            ? <select value={r.account} onChange={e => set(i, 'account', e.target.value)}><option value="">Select…</option>{options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
            : <input value={r.account} onChange={e => set(i, 'account', e.target.value)} placeholder="Code e.g. 6200" />}</td>
          <td><input className="r" value={r.debit} onChange={e => set(i, 'debit', e.target.value)} inputMode="decimal" /></td>
          <td><input className="r" value={r.credit} onChange={e => set(i, 'credit', e.target.value)} inputMode="decimal" /></td>
          <td><input value={r.memo} onChange={e => set(i, 'memo', e.target.value)} /></td>
          <td><button type="button" className="btn sm" onClick={() => onChange(rows.filter((_, j) => j !== i))} disabled={rows.length <= 2}>✕</button></td>
        </tr>))}
        <tr><td><button type="button" className="btn sm" onClick={() => onChange([...rows, { account: '', debit: '', credit: '', memo: '' }])}>+ Add line</button></td>
          <td className="r num"><b>{tot('debit').toLocaleString('en-US', { minimumFractionDigits: 2 })}</b></td>
          <td className="r num"><b>{tot('credit').toLocaleString('en-US', { minimumFractionDigits: 2 })}</b></td>
          <td colSpan="2" className={Math.abs(tot('debit') - tot('credit')) < 0.005 ? 'muted' : 'neg'}>{Math.abs(tot('debit') - tot('credit')) < 0.005 ? 'Balanced' : 'Out of balance'}</td></tr>
      </tbody>
    </table></div>
  );
}

export default function Field({ f, value, onChange }) {
  const v = value ?? '';
  let input;
  switch (f.type) {
    case 'select':
      input = <select value={v} onChange={e => onChange(e.target.value)} required={f.required}>
        <option value="">{f.required ? 'Select…' : '—'}</option>
        {(f.options || []).map(([ov, ol]) => <option key={ov} value={ov}>{ol}</option>)}</select>;
      break;
    case 'textarea': input = <textarea rows="3" value={v} onChange={e => onChange(e.target.value)} />; break;
    case 'lines': return <div className="fld" style={{ gridColumn: '1/-1' }}><span>{f.label}</span><LinesEditor value={value} onChange={onChange} options={f.options} />{f.help && <span className="help">{f.help}</span>}</div>;
    case 'date': input = <input type="date" value={v} onChange={e => onChange(e.target.value)} required={f.required} />; break;
    case 'number': input = <input type="text" inputMode="decimal" value={v} onChange={e => onChange(e.target.value)} required={f.required} />; break;
    default: input = <input value={v} onChange={e => onChange(e.target.value)} required={f.required} />;
  }
  return <label className="fld"><span>{f.label}{f.required ? ' *' : ''}</span>{input}{f.help && <span className="help">{f.help}</span>}</label>;
}
