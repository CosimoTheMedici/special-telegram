// Copyright (c) 2026 Refours System. All rights reserved.
import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { get, post, overridable } from '../api.js';
import { useApp } from '../App.jsx';
import { SalePanel, PaymentPanel } from './Integrations.jsx';
import DataTable from '../components/DataTable.jsx';
import Field from '../components/Field.jsx';
import { cell, money } from '../format.js';
import PageHead from '../components/PageHead.jsx';

const STATUSES = ['', 'pending', 'posted', 'rejected'];

export function DocList() {
  const { kind } = useParams(); const { meta } = useApp(); const nav = useNavigate();
  const [status, setStatus] = useState(''); const [d, setD] = useState(null);
  useEffect(() => { setD(null); get(`/docs/${kind}${status ? `?status=${status}` : ''}`).then(setD).catch(() => setD({ columns: [], rows: [] })); }, [kind, status]);
  const title = (meta.kinds[kind] && meta.kinds[kind].title) || kind;
  return (
    <>
      <PageHead eyebrow="TRANSACTIONS" title={title} sub="Create, review and approve documents."><Link className="btn primary" to={`/docs/${kind}/new`}>+ New</Link></PageHead>
      <div className="chips" style={{ marginBottom: 10 }}>{STATUSES.map(s => <button key={s} className={`chip ${status === s ? 'on' : ''}`} onClick={() => setStatus(s)} style={{ border: 0, cursor: 'pointer' }}>{s || 'All'}</button>)}</div>
      <div className="card">{!d ? <div className="empty">Loading…</div> : <DataTable columns={d.columns} rows={d.rows} onRow={r => nav(`/docs/${kind}/${r.id}`)} />}</div>
    </>
  );
}

export function DocNew() {
  const { kind } = useParams(); const { meta, toast } = useApp(); const nav = useNavigate();
  const [fields, setFields] = useState(null); const [vals, setVals] = useState({}); const [busy, setBusy] = useState(false);
  useEffect(() => {
    get(`/docs/${kind}/new-form`).then(r => {
      setFields(r.fields);
      const init = {}; const t = new Date().toISOString().slice(0, 10);
      r.fields.forEach(f => { if (f.type === 'date') init[f.name] = f.default || t; else if (f.default !== undefined) init[f.name] = f.default; });
      setVals(init);
    }).catch(() => setFields([]));
  }, [kind]);
  const submit = async e => {
    e.preventDefault(); setBusy(true);
    try { const r = await post(`/docs/${kind}`, vals); toast(`${r.no || 'Document'} submitted for approval`); nav(`/docs/${kind}/${r.id}`); }
    catch (_) { /* toast shown */ } finally { setBusy(false); }
  };
  if (!fields) return <div className="empty">Loading…</div>;
  const title = (meta.kinds[kind] && meta.kinds[kind].title) || kind;
  // group the milling-run output quantities so they read as one block
  const outs = fields.filter(f => /^out_/.test(f.name)); const rest = fields.filter(f => !/^out_/.test(f.name));
  const F = f => <Field key={f.name} f={f} value={vals[f.name]} onChange={v => setVals(s => ({ ...s, [f.name]: v }))} />;
  return (
    <>
      <div className="head"><h1>New: {title}</h1><Link className="btn" to={`/docs/${kind}`}>Cancel</Link></div>
      <form className="card" onSubmit={submit}>
        <div className="formgrid">{rest.map(F)}</div>
        {outs.length > 0 && <><h3>Outputs (kg) — enter only the products of the grain milled</h3><div className="formgrid">{outs.map(F)}</div></>}
        <div className="actions"><button className="btn primary" disabled={busy}>{busy ? 'Saving…' : 'Submit for approval'}</button></div>
      </form>
    </>
  );
}

export function DocDetail() {
  const { kind, id } = useParams(); const { toast, meta } = useApp(); const nav = useNavigate();
  const [d, setD] = useState(null); const [busy, setBusy] = useState(false);
  const load = () => get(`/docs/${kind}/${id}`).then(setD).catch(() => setD(false));
  useEffect(() => { setD(null); load(); }, [kind, id]); // eslint-disable-line
  if (d === null) return <div className="empty">Loading…</div>;
  if (d === false) return <div className="card empty">Document not found</div>;
  const act = async (a, body, msg) => {
    setBusy(true);
    try { await overridable(x => post(`/docs/${kind}/${id}/${a}`, { ...body, ...x })); toast(msg); await load(); } catch (_) { /* toast shown */ } finally { setBusy(false); }
  };
  const A = d.actions || {};
  const title = (meta.kinds[kind] && meta.kinds[kind].title) || kind;
  return (
    <>
      <div className="head"><h1>{title} {d.doc.no} <span className={`pill ${String(d.doc.status).toLowerCase()}`}>{d.doc.status}</span></h1><Link className="btn" to={`/docs/${kind}`}>Back to list</Link></div>
      <div className="card">
        <dl className="kv">{(d.fields || []).map(([l, v]) => <React.Fragment key={l}><dt>{l}</dt><dd>{String(v ?? '')}</dd></React.Fragment>)}</dl>
        <div className="actions">
          {A.approve && <button className="btn primary" disabled={busy} onClick={() => act('approve', {}, 'Approved and posted')}>Approve &amp; post</button>}
          {A.reject && <button className="btn danger" disabled={busy} onClick={() => { const reason = window.prompt('Reason for rejection?'); if (reason) act('reject', { reason }, 'Rejected'); }}>Reject</button>}
          {A.reverse && <button className="btn danger" disabled={busy} onClick={() => {
            const date = window.prompt('Reversal date (YYYY-MM-DD)', new Date().toISOString().slice(0, 10)); if (!date) return;
            const memo = window.prompt('Reason / memo for the reversal', '') || ''; act('reverse', { date, memo }, 'Reversal posted');
          }}>Reverse</button>}
        </div>
      </div>
      {kind === 'sale' && <SalePanel id={id} status={d.doc.status} />}
      {kind === 'payment' && <PaymentPanel id={id} status={d.doc.status} kind={d.doc.kind} />}
      {d.lines && d.lines.rows && d.lines.rows.length > 0 && <div className="card"><h3>Lines</h3><DataTable paginate={false} columns={d.lines.columns} rows={d.lines.rows} /></div>}
      {d.journal && <div className="card"><h3>Journal J{d.journal.no}</h3>
        <div className="tw"><table><thead><tr><th>Account</th><th className="r">Debit</th><th className="r">Credit</th><th>Memo</th></tr></thead>
          <tbody>{(d.journal.lines || []).map((l, i) => <tr key={i}><td>{l.account || `${l.code || ''} ${l.name || ''}`}</td><td className="r num">{l.debit ? money(l.debit) : ''}</td><td className="r num">{l.credit ? money(l.credit) : ''}</td><td>{l.memo}</td></tr>)}</tbody></table></div></div>}
      {d.trail && d.trail.length > 0 && <div className="card"><h3>Audit trail</h3>
        <div className="tw"><table><thead><tr><th>When</th><th>User</th><th>Action</th><th>Detail</th></tr></thead>
          <tbody>{d.trail.map((t, i) => <tr key={i}><td>{t.ts}</td><td>{t.usr || t.user}</td><td>{t.action}</td><td className="small muted">{typeof t.detail === 'string' ? t.detail : JSON.stringify(t.detail)}</td></tr>)}</tbody></table></div></div>}
    </>
  );
}
