// Copyright (c) 2026 Refours System. All rights reserved.
import React, { useEffect, useMemo, useState } from 'react';
import { cell, isNumFmt } from '../format.js';
import Icon from './Icons.jsx';

const SIZES = [10, 25, 50, 100];
const KEY = 'refours.pageSize';
const loadSize = fallback => { try { const v = Number(localStorage.getItem(KEY)); return SIZES.includes(v) ? v : fallback; } catch (_) { return fallback; } };

/** compact page list with ellipses: 1 … 4 5 6 … 20 */
function pageList(cur, total) {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const out = [1]; const lo = Math.max(2, cur - 1), hi = Math.min(total - 1, cur + 1);
  if (lo > 2) out.push('…a'); for (let i = lo; i <= hi; i++) out.push(i); if (hi < total - 1) out.push('…b'); out.push(total);
  return out;
}

/**
 * columns: [[key,label,fmt]] ; rows: objects ; row flags: _b bold, _i indent
 * paginate (default true): shows a pager when there are more rows than the smallest page size.
 * Rows outside the current page are only hidden on screen, so printing still gives the whole table.
 */
export default function DataTable({ columns, rows, onRow, empty = 'No records', paginate = true, pageSize = 10 }) {
  const [size, setSize] = useState(() => loadSize(pageSize));
  const [page, setPage] = useState(1);
  const total = rows ? rows.length : 0;
  const pages = Math.max(1, Math.ceil(total / size));
  const cur = Math.min(page, pages);
  useEffect(() => { setPage(1); }, [total]);
  const changeSize = n => { setSize(n); setPage(1); try { localStorage.setItem(KEY, String(n)); } catch (_) { /* ignore */ } };
  const list = useMemo(() => pageList(cur, pages), [cur, pages]);
  if (!rows || !rows.length) return <div className="empty">{empty}</div>;
  const pager = paginate && total > SIZES[0];
  const from = (cur - 1) * size, to = Math.min(total, from + size);
  return (
    <>
      <div className="tw"><table>
        <thead><tr>{columns.map(([k, l, f]) => <th key={k} className={isNumFmt(f) ? 'r' : ''}>{l}</th>)}</tr></thead>
        <tbody>{rows.map((r, i) => (
          <tr key={r.id ?? i} className={`${r._b ? 'b' : ''} ${r._i ? 'i' : ''} ${onRow ? 'click' : ''} ${pager && (i < from || i >= to) ? 'pg-hide' : ''}`} onClick={onRow ? () => onRow(r) : undefined}>
            {columns.map(([k, , f]) => {
              const v = r[k];
              const neg = f === 'm' && typeof v === 'number' && v < 0;
              if (k === 'status' && v) return <td key={k}><span className={`pill ${String(v).toLowerCase()}`}>{v}</span></td>;
              if (k === 'active' && v !== undefined && v !== null && v !== '') {
                const on = [1, '1', true, 'yes', 'Yes', 'active', 'Active'].includes(v);
                const off = [0, '0', false, 'no', 'No', 'inactive', 'Inactive'].includes(v);
                if (on || off) return <td key={k}><span className={`pill ${on ? 'posted' : 'closed-off'}`}><i className="dot" />{on ? 'Active' : 'Inactive'}</span></td>;
              }
              return <td key={k} className={`${isNumFmt(f) ? 'r num' : ''} ${neg ? 'neg' : ''}`}>{cell(v, f)}</td>;
            })}
          </tr>))}
        </tbody>
      </table></div>
      {pager ? (
        <div className="pager noprint" role="navigation" aria-label="Table pagination">
          <div className="pager-info">Showing <b>{from + 1}–{to}</b> of <b>{total}</b></div>
          <div className="pager-ctl">
            <label className="pager-size"><span>Rows</span>
              <select value={size} onChange={e => changeSize(Number(e.target.value))} aria-label="Rows per page">{SIZES.map(n => <option key={n} value={n}>{n}</option>)}</select></label>
            <div className="pager-pages">
              <button type="button" className="pg" onClick={() => setPage(cur - 1)} disabled={cur <= 1} aria-label="Previous page"><Icon n="chevronRight" size={15} className="flip" /></button>
              {list.map(p => (typeof p === 'number'
                ? <button type="button" key={p} className={`pg ${p === cur ? 'on' : ''}`} onClick={() => setPage(p)} aria-current={p === cur ? 'page' : undefined} aria-label={`Page ${p}`}>{p}</button>
                : <span key={p} className="pg gap">…</span>))}
              <button type="button" className="pg" onClick={() => setPage(cur + 1)} disabled={cur >= pages} aria-label="Next page"><Icon n="chevronRight" size={15} /></button>
            </div>
          </div>
        </div>
      ) : <div className="tfoot">{paginate ? `Showing all ${total} ${total === 1 ? 'record' : 'records'}` : ''}</div>}
    </>
  );
}
