// Copyright (c) 2026 Michael Ngaru. All rights reserved. Proprietary and confidential; see LICENSE.
import React from 'react';
import { cell, isNumFmt } from '../format.js';

/** columns: [[key,label,fmt]] ; rows: objects ; row flags: _b bold, _i indent */
export default function DataTable({ columns, rows, onRow, empty = 'No records' }) {
  if (!rows || !rows.length) return <div className="empty">{empty}</div>;
  return (
    <div className="tw"><table>
      <thead><tr>{columns.map(([k, l, f]) => <th key={k} className={isNumFmt(f) ? 'r' : ''}>{l}</th>)}</tr></thead>
      <tbody>{rows.map((r, i) => (
        <tr key={r.id ?? i} className={`${r._b ? 'b' : ''} ${r._i ? 'i' : ''} ${onRow ? 'click' : ''}`} onClick={onRow ? () => onRow(r) : undefined}>
          {columns.map(([k, , f]) => {
            const v = r[k];
            const neg = f === 'm' && typeof v === 'number' && v < 0;
            if (k === 'status' && v) return <td key={k}><span className={`pill ${String(v).toLowerCase()}`}>{v}</span></td>;
            return <td key={k} className={`${isNumFmt(f) ? 'r num' : ''} ${neg ? 'neg' : ''}`}>{cell(v, f)}</td>;
          })}
        </tr>))}
      </tbody>
    </table></div>
  );
}
