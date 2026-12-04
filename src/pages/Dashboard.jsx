// Copyright (c) 2026 Michael Ngaru. All rights reserved. Proprietary and confidential; see LICENSE.
import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { get } from '../api.js';
import { money, num } from '../format.js';

function Chart({ months }) {
  if (!months || !months.length) return <div className="empty">No data yet</div>;
  const mx = Math.max(1, ...months.map(m => Math.max(Math.abs(m[1]), Math.abs(m[2]))));
  return (
    <>
      <svg viewBox={`0 0 ${70 * months.length + 20} 170`} className="chart" role="img" aria-label="Monthly revenue and net profit">
        {months.map((m, i) => {
          const x = 20 + i * 70; const h1 = Math.round(m[1] / mx * 120); const h2 = Math.abs(Math.round(m[2] / mx * 120));
          return <g key={m[0]}>
            <rect x={x} y={130 - h1} width="26" height={Math.max(h1, 0)} className="b1"><title>Revenue {money(m[1])}</title></rect>
            <rect x={x + 28} y={m[2] >= 0 ? 130 - h2 : 130} width="26" height={h2} className={m[2] >= 0 ? 'b2' : 'b3'}><title>Net profit {money(m[2])}</title></rect>
            <text x={x + 27} y="150" textAnchor="middle">{m[0]}</text></g>;
        })}
      </svg>
      <p className="muted small"><span className="key k1" /> Revenue <span className="key k2" /> Net profit</p>
    </>
  );
}

export default function Dashboard() {
  const [d, setD] = useState(null);
  useEffect(() => { get('/dashboard').then(setD).catch(() => {}); }, []);
  if (!d) return <div className="empty">Loading…</div>;
  const K = ({ l, v, cls }) => <div className="kpi"><span>{l}</span><b className={cls}>{v}</b></div>;
  const a = d.audit || {};
  return (
    <>
      <div className="head"><h1>Dashboard</h1><span className="muted">As at {d.asof}</span></div>
      <div className="kpis">
        <K l="Cash and bank" v={money(d.cash)} /><K l="Receivables" v={money(d.receivables)} /><K l="Payables" v={money(d.payables)} />
        <K l="Inventories" v={money(d.inventory)} /><K l="Revenue YTD" v={money(d.revenue_ytd)} />
        <K l="Gross margin YTD" v={`${num(d.gross_margin_pct, 1)}%`} /><K l="Net profit YTD" v={money(d.net_profit_ytd)} cls={d.net_profit_ytd < 0 ? 'neg' : ''} />
        <K l="Balance sheet check" v={d.balance_check === 0 ? 'Balanced' : `Off by ${money(d.balance_check)}`} cls={d.balance_check === 0 ? '' : 'neg'} />
      </div>
      <div className="grid2">
        <div className="card"><h3>Revenue and net profit by month (KES)</h3><Chart months={d.months} /></div>
        <div className="card"><h3>Internal audit status</h3>
          <p className="muted">{a.last_run ? `Last run ${a.last_run}` : 'No audit run yet.'}</p>
          <div className="chips"><span className="pill high">High {a.high ?? 0}</span><span className="pill medium">Medium {a.medium ?? 0}</span><span className="pill">Low {a.low ?? 0}</span><span className="muted">open findings</span></div>
          <p><Link className="btn" to="/audit">Open internal audit</Link></p>
        </div>
      </div>
    </>
  );
}
