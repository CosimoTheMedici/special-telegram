// Copyright (c) 2026 Refours System. All rights reserved.
import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { get, post, put, overridable } from '../api.js';
import { useApp } from '../App.jsx';
import DataTable from '../components/DataTable.jsx';
import Field from '../components/Field.jsx';
import Icon from '../components/Icons.jsx';
import PageHead from '../components/PageHead.jsx';

const OPTS = {
  type: ['asset', 'liability', 'equity', 'income', 'expense'], kind: ['raw', 'finished', 'byproduct'], grain: ['wheat', 'maize'],
  role: ['admin', 'clerk', 'accountant', 'manager', 'auditor'], dept: ['production', 'admin'], active: ['1', '0'], vat_code: ['Z', 'S', 'E'],
};
const SKIP = new Set(['id', 'balance', 'stock', 'stock_qty', 'stock_value', 'value', 'failed', 'locked']);
const BLURB = { accounts: 'Review the chart of accounts and posting rules.', customers: 'Review customer records, KRA PINs and agreed credit terms.', suppliers: 'Review supplier records, KRA PINs and payment terms.', items: 'Review grain, raw materials and finished products.', employees: 'Review employee records and payroll details.', users: 'Manage user accounts and roles.' };
const SINGULAR = { accounts: 'Account', customers: 'Customer', suppliers: 'Supplier', items: 'Item', employees: 'Employee', users: 'User' };
const TITLES = { accounts: 'Chart of accounts', customers: 'Customers', suppliers: 'Suppliers', items: 'Items (grain and products)', employees: 'Employees', users: 'Users' };

export function Masters() {
  const { name } = useParams(); const { toast, role } = useApp();
  const [d, setD] = useState(null); const [editing, setEditing] = useState(null); const [vals, setVals] = useState({});
  const [q, setQ] = useState(''); const [st, setSt] = useState('');
  const canEdit = role === 'admin' || (role === 'accountant' && name !== 'users');
  const load = () => get(`/masters/${name}`).then(setD).catch(() => setD({ columns: [], rows: [] }));
  useEffect(() => { setD(null); setEditing(null); setQ(''); setSt(''); load(); }, [name]); // eslint-disable-line
  if (!d) return <div className="empty">Loading…</div>;
  const hasActive = d.columns.some(([k]) => k === 'active');
  const shown = d.rows.filter(r => (!q || JSON.stringify(Object.values(r)).toLowerCase().includes(q.toLowerCase()))
    && (!st || String(r.active === true ? 1 : r.active === false ? 0 : r.active) === st));
  const cols = d.columns.filter(([k]) => !SKIP.has(k));
  const toField = ([k, l, f]) => (OPTS[k]
    ? { name: k, label: l, type: 'select', options: OPTS[k].map(o => [o, o]), required: k !== 'active' }
    : { name: k, label: f === 'm' ? `${l} (KES)` : l, type: f === 'm' || /^n|q|p/.test(f) ? 'number' : 'text' });
  const fields = cols.map(toField); if (name === 'users' && !editing) fields.push({ name: 'password', label: 'Password', type: 'text', required: true });
  if (name === 'users' && editing) fields.push({ name: 'password', label: 'New password (leave blank to keep)', type: 'text' });
  const open = row => {
    const v = {};
    cols.forEach(([k, , f]) => { v[k] = row ? (f === 'm' && row[k] != null ? (row[k] / 100).toFixed(2) : row[k] ?? '') : ''; });
    if (row) v.active = String(row.active ?? 1); else v.active = '1';
    setVals(v); setEditing(row || {});
  };
  const save = async e => {
    e.preventDefault();
    try {
      if (editing.id) await put(`/masters/${name}/${editing.id}`, vals); else await post(`/masters/${name}`, vals);
      toast('Saved'); setEditing(null); load();
    } catch (_) { /* toast shown */ }
  };
  return (
    <>
      <PageHead eyebrow="MASTER DATA" title={TITLES[name] || name} sub={BLURB[name]}>{canEdit && !editing && <button className="btn primary" onClick={() => open(null)}>+ New</button>}</PageHead>
      {editing && <form className="card" onSubmit={save}>
        <h3>{editing.id ? 'Edit' : 'New'}</h3>
        <div className="formgrid">{fields.map(f => <Field key={f.name} f={f} value={vals[f.name]} onChange={v => setVals(s => ({ ...s, [f.name]: v }))} />)}</div>
        <div className="actions"><button className="btn primary">Save</button><button type="button" className="btn" onClick={() => setEditing(null)}>Cancel</button></div>
      </form>}
      <div className="card tcard">
        <div className="toolbar">
          <h2>{SINGULAR[name] || 'Record'} register <span className="count">{shown.length} {shown.length === 1 ? (SINGULAR[name] || 'record').toLowerCase() : (TITLES[name] === 'Chart of accounts' ? 'accounts' : (SINGULAR[name] || 'record').toLowerCase() + 's')}</span></h2>
          <div className="tools">
            <label className="search"><Icon n="search" size={15} /><input value={q} onChange={e => setQ(e.target.value)} placeholder={`Search ${(TITLES[name] || name).toLowerCase()}`} aria-label="Search" /></label>
            {hasActive && <label className="filter"><Icon n="filter" size={15} /><select value={st} onChange={e => setSt(e.target.value)} aria-label="Filter by status"><option value="">All statuses</option><option value="1">Active</option><option value="0">Inactive</option></select></label>}
          </div>
        </div>
        <DataTable columns={d.columns} rows={shown} onRow={canEdit ? open : undefined} empty={q || st ? 'No matches' : 'No records'} />
      </div>
    </>
  );
}

export function Periods() {
  const { toast, role } = useApp(); const [rows, setRows] = useState(null);
  const load = () => get('/periods').then(r => setRows(Array.isArray(r) ? r : r.rows || [])).catch(() => setRows([]));
  useEffect(() => { load(); }, []);
  const act = async (p, a) => { try { await overridable(x => post(`/periods/${p}/${a}`, x)); toast(`Period ${p} ${a === 'close' ? 'closed' : 'reopened'}`); load(); } catch (_) { /* toast shown */ } };
  const can = ['admin', 'accountant', 'manager'].includes(role);
  if (!rows) return <div className="empty">Loading…</div>;
  return (
    <>
      <div className="head"><h1>Accounting periods</h1></div>
      <p className="muted">Closed periods reject all postings. Reopening is recorded in the audit log.</p>
      <div className="card"><div className="tw"><table>
        <thead><tr><th>Period</th><th>Status</th><th>Closed at</th><th>Closed by</th><th /></tr></thead>
        <tbody>{rows.map(r => <tr key={r.period}><td>{r.period}</td><td><span className={`pill ${r.status}`}>{r.status}</span></td><td>{r.closed_at || ''}</td><td>{r.closed_by || ''}</td>
          <td>{can && (r.status === 'open' ? <button className="btn sm" onClick={() => act(r.period, 'close')}>Close</button> : <button className="btn sm danger" onClick={() => { if (window.confirm(`Reopen ${r.period}?`)) act(r.period, 'reopen'); }}>Reopen</button>)}</td></tr>)}</tbody></table></div></div>
    </>
  );
}

const SET_LABELS = {
  company: 'Company name', currency: 'Currency', labour_rate_hr: 'Labour rate per hour (KES)', power_rate_kwh: 'Power rate per kWh (KES)', overhead_per_tonne: 'Overhead per tonne (KES)',
  normal_loss_pct: 'Normal milling loss %', approval_limit: 'Approval limit (KES)', backdate_days: 'Back-dating tolerance (days)', yield_tol_pp: 'Yield tolerance (pp)',
  price_tol_pct: 'Price tolerance %', vat_standard: 'Standard VAT %', paye_bands: 'PAYE bands (JSON)', personal_relief: 'Personal relief (KES)', nssf_rate: 'NSSF rate %',
  nssf_lel: 'NSSF lower limit', nssf_uel: 'NSSF upper limit', shif_rate: 'SHIF rate %', shif_min: 'SHIF minimum', housing_rate: 'Housing levy %', stale_days: 'Stale document days', large_journal: 'Large journal threshold (KES)',
};
export function Settings() {
  const { toast, role } = useApp(); const [s, setS] = useState(null);
  useEffect(() => { get('/settings').then(setS).catch(() => setS({})); }, []);
  if (!s) return <div className="empty">Loading…</div>;
  const ro = role !== 'admin';
  const save = async e => { e.preventDefault(); try { await put('/settings', s); toast('Settings saved'); } catch (_) { /* toast shown */ } };
  return (
    <>
      <div className="head"><h1>Settings</h1></div>
      <p className="muted">Statutory rates (VAT, PAYE, NSSF, SHIF, Housing Levy) must be confirmed against current KRA and statutory rates before real use.</p>
      <form className="card" onSubmit={save}>
        <div className="formgrid">{Object.keys(s).map(k => <Field key={k} f={{ name: k, label: SET_LABELS[k] || k, type: k === 'paye_bands' ? 'textarea' : 'text' }} value={s[k]} onChange={v => !ro && setS(x => ({ ...x, [k]: v }))} />)}</div>
        {!ro && <div className="actions"><button className="btn primary">Save settings</button></div>}
        {ro && <p className="muted small">Only an administrator can change settings.</p>}
      </form>
    </>
  );
}
