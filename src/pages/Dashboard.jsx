// Copyright (c) 2026 Refours System. All rights reserved. Proprietary and confidential; see LICENSE.
import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { get } from '../api.js';
import { money, num } from '../format.js';
import Icon from '../components/Icons.jsx';
import PageHead from '../components/PageHead.jsx';

const fmtDate = s => { const t = new Date(`${String(s).slice(0, 10)}T00:00:00`); return isNaN(t) ? s : t.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }); };

function Chart({ months }) {
  if (!months || !months.length) return <div className="empty">No data yet</div>;
  const mx = Math.max(1, ...months.map(m => Math.max(Math.abs(m[1]), Math.abs(m[2]))));
  const W = Math.max(4, months.length) * 100 + 20; const base = 150; const H = 120;
  return (
    <svg viewBox={`0 0 ${W} 180`} className="chart" role="img" aria-label="Monthly revenue and net profit">
      {[0, 1, 2, 3, 4].map(i => <line key={i} x1="0" x2={W} y1={base - i * H / 4} y2={base - i * H / 4} className="grid" />)}
      {months.map((m, i) => {
        const x = 20 + i * 100 + (Math.max(4, months.length) - months.length) * 50; const h1 = Math.round(Math.max(m[1], 0) / mx * H); const h2 = Math.abs(Math.round(m[2] / mx * H));
        return <g key={m[0]}>
          <rect x={x} y={base - h1} width="30" height={h1} rx="2" className="b1"><title>Revenue {money(m[1])}</title></rect>
          <rect x={x + 33} y={m[2] >= 0 ? base - h2 : base} width="30" height={h2} rx="2" className={m[2] >= 0 ? 'b2' : 'b3'}><title>Net profit {money(m[2])}</title></rect>
          <text x={x + 31} y={base + 20} textAnchor="middle">{m[0]}</text></g>;
      })}
    </svg>
  );
}

export default function Dashboard() {
  const [d, setD] = useState(null);
  useEffect(() => { get('/dashboard').then(setD).catch(() => {}); }, []);
  if (!d) return <div className="empty">Loading…</div>;
  const K = ({ l, v, cls, hl, children }) => <div className={`kpi ${hl ? 'hl' : ''}`}><span>{l}</span>{children || <b className={cls}>{v}</b>}{!children && /^[\d(]/.test(String(v)) && String(v).includes('.') && !String(v).includes('%') && <small>KES</small>}</div>;
  const a = d.audit || {};
  return (
    <>
      <PageHead eyebrow="FINANCIAL OVERVIEW" title="Dashboard" sub="Monitor balances, profitability and internal audit at a glance.">
        <span className="datechip"><Icon n="calendar" size={15} /> As at {fmtDate(d.asof)}</span>
      </PageHead>
      <div className="kpis">
        <K l="Cash and bank" v={money(d.cash)} /><K l="Receivables" v={money(d.receivables)} /><K l="Payables" v={money(d.payables)} /><K l="Inventories" v={money(d.inventory)} />
        <K l="Revenue YTD" v={money(d.revenue_ytd)} hl /><K l="Gross margin YTD" v={`${num(d.gross_margin_pct, 1)}%`} />
        <K l="Net profit YTD" v={money(d.net_profit_ytd)} cls={d.net_profit_ytd < 0 ? 'neg' : ''} />
        <K l="Balance sheet check"><span className={`pill ${d.balance_check === 0 ? 'posted' : 'high'}`}>{d.balance_check === 0 ? <><Icon n="check" size={13} /> Balanced</> : `Off by ${money(d.balance_check)}`}</span></K>
      </div>
      <div className="dashgrid">
        <div className="card"><div className="chart-head"><div><h3>Revenue and net profit by month</h3><p className="muted small">{String(d.asof || '').slice(0, 4)} · KES</p></div>
          <p className="legend"><span className="key k1" /> Revenue <span className="key k2" /> Net profit</p></div><Chart months={d.months} /></div>
        <div className="card audit-card"><div className="audit-title"><span className="mod-ic"><Icon n="shield" /></span><h3>Internal audit status</h3></div>
          <div className="soft">{a.last_run ? <><b>Last run {a.last_run}</b></> : <><b>No audit run yet</b><span className="muted small">Findings will appear here after an audit is run.</span></>}</div>
          <small className="label">OPEN FINDINGS</small>
          <div className="chips"><span className="pill high">High {a.high ?? 0}</span><span className="pill medium">Medium {a.medium ?? 0}</span><span className="pill">Low {a.low ?? 0}</span></div>
          <p><Link className="btn primary" to="/audit">Open internal audit <Icon n="arrowRight" size={14} /></Link></p>
        </div>
      </div>
    </>
  );
}
