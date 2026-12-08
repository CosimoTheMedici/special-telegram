// Copyright (c) 2026 Refours System. All rights reserved. Proprietary and confidential; see LICENSE.
import React, { useCallback, useEffect, useState } from 'react';
import { Link, NavLink, useParams } from 'react-router-dom';
import { get, post, put, api } from '../api.js';
import { useApp } from '../App.jsx';
import DataTable from '../components/DataTable.jsx';
import Field from '../components/Field.jsx';
import { money } from '../format.js';

// ---------- small helpers ----------
function useLoad(path) {
  const [d, setD] = useState(null); const [err, setErr] = useState(null);
  const load = useCallback(() => get(path, { quiet: true }).then(x => { setD(x); setErr(null); }).catch(e => { setErr(e); setD(false); }), [path]);
  useEffect(() => { setD(null); load(); }, [load]);
  return [d, load, err];
}
function useAct() {
  const { toast } = useApp(); const [busy, setBusy] = useState(false);
  const run = async (fn, okMsg) => { setBusy(true); try { const r = await fn(); if (okMsg) toast(typeof okMsg === 'function' ? okMsg(r) : okMsg); return r; } catch (_) { return undefined; } finally { setBusy(false); } };
  return [busy, run];
}
const Mode = ({ mode, enabled }) => <span className={`pill mode-${mode} ${enabled ? 'on' : 'off'}`}>{mode}{enabled ? '' : ' (off)'}</span>;
const Status = ({ v }) => <span className={`pill st-${String(v).toLowerCase()}`}>{v}</span>;
const Json = ({ text }) => { let t = text; try { t = JSON.stringify(JSON.parse(text), null, 2); } catch (_) { /* raw */ } return <pre className="json">{t || ''}</pre>; };
const when = s => (s ? String(s).replace('T', ' ').slice(0, 16) : '');
const Tabs = ({ tabs, value, onChange }) => <div className="tabs">{tabs.map(([k, l]) => <button key={k} className={`tab ${value === k ? 'on' : ''}`} onClick={() => onChange(k)}>{l}</button>)}</div>;

export function IntegrationsNav() {
  const { role } = useApp();
  const items = [['/integrations', 'Overview'], ['/integrations/activity', 'Activity'], ['/integrations/mpesa', 'M-Pesa'], ['/integrations/etims', 'KRA eTIMS'], ['/integrations/banks', 'Banks'], ['/integrations/webhooks', 'Webhooks & API keys']];
  return <div className="tabs">{items.filter(([to]) => role === 'clerk' ? false : true).map(([to, l]) => <NavLink key={to} to={to} end className={({ isActive }) => `tab ${isActive ? 'on' : ''}`}>{l}</NavLink>)}</div>;
}
const Warn = ({ list }) => {
  const risky = (list || []).filter(i => i.enabled && i.mode !== 'production');
  if (!risky.length) return null;
  return <div className="flash warn">Not live: {risky.map(i => `${i.title} is in ${i.mode} mode`).join('; ')}. {risky.some(i => i.mode === 'simulator') ? 'Simulator mode uses built-in fake servers: no real money or tax records are involved.' : ''}</div>;
};

// ---------- overview ----------
export function Integrations() {
  const { toast } = useApp(); const [list, load] = useLoad('/integrations'); const [busy, run] = useAct();
  if (list === null) return <div className="empty">Loading…</div>;
  if (list === false) return <div className="card empty">You do not have access to integrations.</div>;
  const link = { mpesa: '/integrations/mpesa', etims: '/integrations/etims', bank: '/integrations/banks', webhooks: '/integrations/webhooks' };
  return (
    <>
      <div className="head"><h1>Integrations</h1></div><IntegrationsNav /><Warn list={list} />
      <div className="grid2">{list.map(i => (
        <div className="card" key={i.id}>
          <div className="head"><h3>{i.title}</h3><Mode mode={i.mode} enabled={i.enabled} /></div>
          <p className="muted small">{i.description}</p>
          <div className="chips">
            <span className="chip">Queued {(i.stats.pending || 0) + (i.stats.failed || 0)}</span>
            <span className={`chip ${(i.stats.dead || 0) ? 'bad' : ''}`}>Dead {i.stats.dead || 0}</span>
            <span className={`chip ${i.attention ? 'bad' : ''}`}>Needs attention {i.attention}</span>
          </div>
          <p className="small muted">{i.last_activity ? `Last activity ${when(i.last_activity.ts)}: ${i.last_activity.action} (${i.last_activity.ok ? 'ok' : 'failed'})` : 'No activity yet'}</p>
          <div className="actions">
            <Link className="btn primary" to={link[i.id]}>Open</Link>
            <Link className="btn" to={`/integrations/config/${i.id}`}>{i.canEdit ? 'Configure' : 'View settings'}</Link>
            <button className="btn" disabled={busy} onClick={() => run(() => post(`/integrations/${i.id}/test`), r => r.message || (r.ok ? 'Connection OK' : 'Failed')).then(r => r && !r.ok && toast(r.message || 'Test failed', 'error'))}>Test connection</button>
          </div>
        </div>))}</div>
    </>
  );
}

// ---------- configuration ----------
const HOOKS = { mpesa: ['c2b-validation', 'c2b-confirmation', 'stk-callback', 'b2c-result', 'b2c-timeout', 'balance-result'], bank: ['credit-notification'], etims: [], webhooks: [] };
export function IntegrationConfig() {
  const { id } = useParams(); const { toast } = useApp();
  const [list, load] = useLoad('/integrations'); const [vals, setVals] = useState(null); const [mode, setMode] = useState('simulator'); const [enabled, setEnabled] = useState(false);
  const [busy, run] = useAct();
  const it = list && list.find(x => x.id === id);
  useEffect(() => { if (it) { setVals({ ...it.config }); setMode(it.mode); setEnabled(it.enabled); } }, [list]); // eslint-disable-line
  if (list === null) return <div className="empty">Loading…</div>;
  if (!it) return <div className="card empty">Unknown integration</div>;
  const ro = !it.canEdit;
  const base = (vals && vals.public_url) || window.location.origin;
  return (
    <>
      <div className="head"><h1>{it.title}: settings</h1><Link className="btn" to="/integrations">Back</Link></div>
      {mode !== 'production' && <div className="flash warn">{mode === 'simulator' ? 'Simulator: built-in fake server, no credentials needed and nothing real happens.' : 'Sandbox: the provider\'s test environment.'}</div>}
      <form className="card" onSubmit={e => { e.preventDefault(); run(() => put(`/integrations/${id}`, { mode, enabled, config: vals }), 'Settings saved').then(load); }}>
        <div className="formgrid">
          <label className="fld"><span>Mode</span><select value={mode} disabled={ro} onChange={e => setMode(e.target.value)}>{it.modes.map(m => <option key={m} value={m}>{m}</option>)}</select></label>
          <label className="fld"><span>Switched on</span><select value={enabled ? '1' : '0'} disabled={ro} onChange={e => setEnabled(e.target.value === '1')}><option value="0">Off</option><option value="1">On</option></select></label>
          {it.fields.map(f => f.type === 'checkbox'
            ? <label key={f.key} className="fld check"><span>{f.label}</span><input type="checkbox" disabled={ro} checked={!!(vals && vals[f.key])} onChange={e => setVals(s => ({ ...s, [f.key]: e.target.checked }))} />{f.help && <span className="help">{f.help}</span>}</label>
            : <Field key={f.key} f={{ ...f, required: f.required && mode !== 'simulator', type: f.type === 'password' ? 'text' : f.type }} value={vals && vals[f.key]} onChange={v => !ro && !f.readonly && setVals(s => ({ ...s, [f.key]: v }))} />)}
        </div>
        {!ro && <div className="actions"><button className="btn primary" disabled={busy}>Save settings</button></div>}
        {ro && <p className="muted small">Only an administrator can change these settings.</p>}
      </form>
      {it.config.webhook_secret && HOOKS[id].length > 0 && <div className="card"><h3>Callback URLs</h3>
        <p className="muted small">Give these to {it.title.split(' ')[0]}. They contain a secret, so share them only with the provider and use HTTPS in production. Set “Public URL” above if this server is behind a proxy.</p>
        <table><tbody>{HOOKS[id].map(h => <tr key={h}><td>{h}</td><td className="small"><code>{`${base.replace(/\/$/, '')}/hooks/${id}/${it.config.webhook_secret}/${h}`}</code></td></tr>)}</tbody></table></div>}
    </>
  );
}

// ---------- activity ----------
export function Activity() {
  const { role } = useApp(); const [tab, setTab] = useState('outbox'); const [prov, setProv] = useState('');
  const [d, load] = useLoad(`/integrations/_/${tab}${prov ? `?provider=${prov}` : ''}`); const [sel, setSel] = useState(null); const [busy, run] = useAct();
  const ops = ['admin', 'manager'].includes(role);
  const open = async r => { setSel(null); if (tab === 'log') setSel(await get(`/integrations/_/log/${r.id}`)); if (tab === 'outbox') setSel(await get(`/integrations/_/outbox/${r.id}`)); };
  return (
    <>
      <div className="head"><h1>Integration activity</h1>{ops && tab === 'outbox' && <button className="btn" disabled={busy} onClick={() => run(() => post('/integrations/_/outbox/run'), r => `Processed ${r.processed} job(s)`).then(load)}>Run due jobs now</button>}</div>
      <IntegrationsNav />
      <div className="card">
        <div className="actions"><Tabs tabs={[['outbox', 'Outbox (queued work)'], ['inbox', 'Inbox (callbacks)'], ['log', 'Request log']]} value={tab} onChange={t => { setTab(t); setSel(null); }} />
          <select value={prov} onChange={e => setProv(e.target.value)}><option value="">All providers</option>{['mpesa', 'etims', 'bank', 'webhooks'].map(p => <option key={p}>{p}</option>)}</select></div>
        {d === null ? <div className="empty">Loading…</div> : (
          <DataTable onRow={open} rows={d.rows || []} columns={tab === 'outbox'
            ? [['id', '#'], ['provider', 'Provider'], ['action', 'Action'], ['entity', 'Entity'], ['entity_id', 'Id'], ['status', 'Status'], ['attempts', 'Tries', 'n0'], ['next_try_at', 'Next try'], ['last_error', 'Last error']]
            : tab === 'inbox' ? [['id', '#'], ['provider', 'Provider'], ['kind', 'Kind'], ['event_id', 'Event'], ['status', 'Status'], ['note', 'Note'], ['created_at', 'Received']]
              : [['id', '#'], ['ts', 'Time'], ['provider', 'Provider'], ['direction', 'Dir'], ['action', 'Action'], ['http_status', 'HTTP', 'n0'], ['ok', 'OK'], ['duration_ms', 'ms', 'n0'], ['ref', 'Ref']]} />)}
      </div>
      {sel && <div className="card"><div className="head"><h3>{tab === 'log' ? `Log #${sel.id}` : `Job #${sel.id}`}</h3>
        <div className="actions">{tab === 'outbox' && ops && ['failed', 'dead'].includes(sel.status) && <button className="btn primary" onClick={() => run(() => post(`/integrations/_/outbox/${sel.id}/retry`), 'Queued for retry').then(() => { load(); setSel(null); })}>Retry</button>}
          {tab === 'outbox' && ops && ['pending', 'failed'].includes(sel.status) && <button className="btn danger" onClick={() => run(() => post(`/integrations/_/outbox/${sel.id}/cancel`), 'Cancelled').then(() => { load(); setSel(null); })}>Cancel</button>}
          <button className="btn" onClick={() => setSel(null)}>Close</button></div></div>
        {tab === 'log' ? <><h4>Request</h4><Json text={sel.request} /><h4>Response</h4><Json text={sel.response} /></> : <><p className="small">{sel.last_error}</p><h4>Payload</h4><Json text={sel.payload} />{sel.result && <><h4>Result</h4><Json text={sel.result} /></>}</>}</div>}
    </>
  );
}

// ---------- M-Pesa ----------
export function Mpesa() {
  const { role, toast } = useApp(); const [busy, run] = useAct();
  const [c2b, loadC] = useLoad('/integrations/mpesa/c2b?status=unmatched'); const [stk, loadS] = useLoad('/integrations/mpesa/stk'); const [b2c, loadB] = useLoad('/integrations/mpesa/b2c');
  const [alloc, setAlloc] = useState(null); const [cust, setCust] = useState(''); const [customers] = useLoad('/masters/customers');
  const canAlloc = ['admin', 'accountant', 'manager'].includes(role);
  const refresh = () => { loadC(); loadS(); loadB(); };
  return (
    <>
      <div className="head"><h1>M-Pesa</h1>
        <div className="actions">{role === 'admin' && <><button className="btn" disabled={busy} onClick={() => run(() => post('/integrations/mpesa/register-urls'), r => r.message)}>Register paybill URLs</button>
          <button className="btn" disabled={busy} onClick={() => run(() => post('/integrations/mpesa/balance'), r => r.message)}>Request balance</button></>}
          <button className="btn" onClick={refresh}>Refresh</button></div></div>
      <IntegrationsNav />
      <div className="card"><h3>Paybill payments waiting for allocation</h3>
        <p className="muted small">Payments whose account number did not match an invoice or customer code. Allocating creates receipts that a checker must still approve.</p>
        {c2b === null ? <div className="empty">Loading…</div> : <DataTable rows={c2b.rows || []} empty="Nothing waiting" columns={[['trans_id', 'M-Pesa ref'], ['trans_time', 'Time'], ['amount', 'Amount', 'm'], ['msisdn', 'Phone'], ['name', 'Name'], ['bill_ref', 'Account no.'], ['status', 'Status'], ['note', 'Note']]}
          onRow={canAlloc ? r => { setAlloc(r); setCust(''); } : undefined} />}
        {alloc && <div className="card inner"><h4>Allocate {alloc.trans_id} (KES {money(alloc.amount)})</h4>
          <div className="actions"><select value={cust} onChange={e => setCust(e.target.value)}><option value="">Choose customer…</option>{((customers && customers.rows) || []).map(c => <option key={c.id} value={c.id}>{c.code} {c.name}</option>)}</select>
            <button className="btn primary" disabled={!cust || busy} onClick={() => run(() => post(`/integrations/mpesa/c2b/${alloc.id}/allocate`, { customer_id: cust }), 'Receipts created, awaiting approval').then(() => { setAlloc(null); refresh(); })}>Allocate to oldest invoices</button>
            <button className="btn danger" disabled={busy} onClick={() => { const reason = window.prompt('Why ignore this payment?'); if (reason) run(() => post(`/integrations/mpesa/c2b/${alloc.id}/ignore`, { reason }), 'Ignored').then(() => { setAlloc(null); refresh(); }); }}>Ignore</button>
            <button className="btn" onClick={() => setAlloc(null)}>Cancel</button></div></div>}
      </div>
      <div className="card"><h3>Customer prompts (STK push)</h3>
        {stk === null ? <div className="empty">Loading…</div> : <DataTable rows={stk.rows || []} empty="No STK requests yet. Use “Request M-Pesa payment” on a posted invoice." columns={[['id', '#'], ['sale_no', 'Invoice'], ['phone', 'Phone'], ['amount', 'Amount', 'm'], ['status', 'Status'], ['receipt', 'M-Pesa ref'], ['result_desc', 'Result'], ['created_at', 'Requested']]}
          onRow={r => r.status === 'pending' && run(() => post(`/integrations/mpesa/stk/${r.id}/query`), 'Status refreshed').then(loadS)} />}</div>
      <div className="card"><h3>Supplier payouts (B2C)</h3>
        {b2c === null ? <div className="empty">Loading…</div> : <DataTable rows={b2c.rows || []} empty="No payouts yet. Use “Send via M-Pesa” on a posted supplier payment." columns={[['id', '#'], ['payment_no', 'Payment'], ['phone', 'Phone'], ['amount', 'Amount', 'm'], ['status', 'Status'], ['transaction_id', 'M-Pesa ref'], ['result_desc', 'Result'], ['created_at', 'Requested']]} />}</div>
    </>
  );
}

// ---------- eTIMS ----------
export function Etims() {
  const { role } = useApp(); const [busy, run] = useAct(); const [st, setSt] = useState('');
  const [docs, load] = useLoad(`/integrations/etims/documents${st ? `?status=${st}` : ''}`); const [pend, loadP] = useLoad('/integrations/etims/pending'); const [map, loadM] = useLoad('/integrations/etims/items-map');
  const [sel, setSel] = useState(null); const ops = ['admin', 'accountant', 'manager'].includes(role);
  const refresh = () => { load(); loadP(); loadM(); };
  return (
    <>
      <div className="head"><h1>KRA eTIMS</h1>
        <div className="actions">{role === 'admin' && <button className="btn" disabled={busy} onClick={() => run(() => post('/integrations/etims/init'), r => r.message).then(refresh)}>Initialise device</button>}
          {ops && <button className="btn" disabled={busy} onClick={() => run(() => post('/integrations/etims/sync-items'), r => `${r.registered} item(s) registered${r.failed.length ? `, ${r.failed.length} failed: ${r.failed[0].error}` : ''}`).then(refresh)}>Sync items</button>}
          {ops && <button className="btn primary" disabled={busy} onClick={() => run(() => post('/integrations/etims/submit-pending'), r => `${r.queued} invoice(s) queued`).then(refresh)}>Submit pending invoices ({pend && pend.rows ? pend.rows.length : '…'})</button>}</div></div>
      <IntegrationsNav />
      <div className="flash warn">KRA must certify the integration and the device before invoices count for tax purposes. Until then use sandbox/simulator.</div>
      <div className="card"><div className="actions"><h3>Documents sent to KRA</h3>
        <select value={st} onChange={e => setSt(e.target.value)}><option value="">All</option>{['pending', 'accepted', 'rejected', 'error'].map(s => <option key={s}>{s}</option>)}</select></div>
        {docs === null ? <div className="empty">Loading…</div> : <DataTable rows={docs.rows || []} empty="Nothing submitted yet" onRow={async r => setSel(await get(`/integrations/etims/documents/${r.id}`))}
          columns={[['doc_no', 'Document'], ['doc_type', 'Type'], ['inv_no', 'Inv. no', 'n0'], ['status', 'Status'], ['rcpt_no', 'KRA receipt'], ['sdc_datetime', 'SDC time'], ['result_msg', 'Message'], ['attempts', 'Tries', 'n0']]} />}</div>
      {sel && <div className="card"><div className="head"><h3>{sel.doc_type} #{sel.doc_id}: <Status v={sel.status} /></h3>
        <div className="actions">{ops && sel.status !== 'accepted' && <button className="btn primary" disabled={busy} onClick={() => run(() => post(`/integrations/etims/documents/${sel.id}/retry`), 'Queued for retry').then(() => { setSel(null); refresh(); })}>Retry</button>}<button className="btn" onClick={() => setSel(null)}>Close</button></div></div>
        {sel.qr_text && <p className="small">Verification link: <code>{sel.qr_text}</code></p>}
        <h4>Request</h4><Json text={sel.request} /><h4>Response</h4><Json text={sel.response} /></div>}
      <div className="card"><h3>Item mapping</h3><p className="muted small">Each product must be registered with KRA using its classification code, unit codes and tax type. Edit then press “Sync items”.</p>
        {map === null ? <div className="empty">Loading…</div> : <ItemMap rows={map.rows || []} editable={ops} onSaved={loadM} />}</div>
    </>
  );
}
function ItemMap({ rows, editable, onSaved }) {
  const [edit, setEdit] = useState({}); const [busy, run] = useAct();
  const val = (r, k) => (edit[r.id] && edit[r.id][k] !== undefined ? edit[r.id][k] : r[k] || '');
  const set = (r, k, v) => setEdit(s => ({ ...s, [r.id]: { ...(s[r.id] || {}), [k]: v } }));
  return <div className="tw"><table><thead><tr><th>Item</th><th>VAT</th><th>Classification code</th><th>Type</th><th>Pkg unit</th><th>Qty unit</th><th>KRA item code</th><th>Registered</th><th /></tr></thead>
    <tbody>{rows.map(r => <tr key={r.id}><td>{r.code} {r.name}</td><td>{r.vat_code}</td>
      {['etims_cls_cd', 'etims_type', 'etims_pkg_unit', 'etims_qty_unit'].map(k => <td key={k}>{editable ? <input size={k === 'etims_cls_cd' ? 12 : 4} value={val(r, k)} onChange={e => set(r, k, e.target.value)} /> : r[k]}</td>)}
      <td className="small">{r.etims_item_cd}</td><td>{r.etims_registered ? 'Yes' : 'No'}</td>
      <td>{editable && edit[r.id] && <button className="btn sm" disabled={busy} onClick={() => run(() => put(`/integrations/etims/items-map/${r.id}`, { etims_cls_cd: val(r, 'etims_cls_cd'), etims_type: val(r, 'etims_type'), etims_pkg_unit: val(r, 'etims_pkg_unit'), etims_qty_unit: val(r, 'etims_qty_unit') }), 'Saved').then(() => { setEdit(s => { const n = { ...s }; delete n[r.id]; return n; }); onSaved(); })}>Save</button>}</td></tr>)}</tbody></table></div>;
}

// ---------- Banks ----------
export function Banks() {
  const { role, toast } = useApp(); const [busy, run] = useAct(); const ops = ['admin', 'accountant', 'manager'].includes(role);
  const [accs, loadA] = useLoad('/integrations/bank/accounts'); const [accId, setAccId] = useState(''); const [status, setStatus] = useState('unmatched');
  const id = accId || (accs && accs.rows[0] && accs.rows[0].id) || '';
  const [lines, loadL] = useLoad(id ? `/integrations/bank/lines?bank_account_id=${id}${status ? `&status=${status}` : ''}` : '/integrations/bank/accounts');
  const [rec, setRec] = useState(null); const [asof, setAsof] = useState(new Date().toISOString().slice(0, 10)); const [fmt, setFmt] = useState('csv'); const [res, setRes] = useState(null); const [newAcc, setNewAcc] = useState(null);
  const [act, setAct] = useState(null); const [cands, setCands] = useState(null); const [customers] = useLoad('/masters/customers'); const [suppliers] = useLoad('/masters/suppliers');
  const refresh = () => { loadA(); loadL(); setRec(null); };
  const onFile = e => {
    const f = e.target.files[0]; if (!f) return; const rd = new FileReader();
    rd.onload = () => run(() => post('/integrations/bank/import', { bank_account_id: id, format: /\.(sta|mt940|940)$/i.test(f.name) ? 'mt940' : fmt, filename: f.name, content: rd.result }), r => `${r.added} new line(s), ${r.duplicates} duplicate(s); ${r.auto_match ? r.auto_match.matched : 0} auto-matched`).then(r => { setRes(r); refresh(); });
    rd.readAsText(f); e.target.value = '';
  };
  const lineAct = async (l, kind) => { setAct({ l, kind }); setCands(null); if (kind === 'match') setCands((await get(`/integrations/bank/lines/${l.id}/candidates`)).rows); };
  if (accs === null) return <div className="empty">Loading…</div>;
  return (
    <>
      <div className="head"><h1>Banks and reconciliation</h1>{ops && <button className="btn" onClick={() => setNewAcc({ name: '', bank: '', account_no: '', gl_account_id: '' })}>+ Bank account</button>}</div>
      <IntegrationsNav />
      {newAcc && <form className="card" onSubmit={e => { e.preventDefault(); run(() => post('/integrations/bank/accounts', newAcc), 'Bank account added').then(() => { setNewAcc(null); loadA(); }); }}>
        <div className="formgrid">{[['name', 'Name'], ['bank', 'Bank'], ['account_no', 'Account number']].map(([k, l]) => <Field key={k} f={{ label: l, required: k === 'name' }} value={newAcc[k]} onChange={v => setNewAcc(s => ({ ...s, [k]: v }))} />)}
          <Field f={{ label: 'Ledger account', type: 'select', required: true, options: accs.gl_options.map(a => [a.id, `${a.code} ${a.name}`]) }} value={newAcc.gl_account_id} onChange={v => setNewAcc(s => ({ ...s, gl_account_id: v }))} /></div>
        <div className="actions"><button className="btn primary">Save</button><button type="button" className="btn" onClick={() => setNewAcc(null)}>Cancel</button></div></form>}
      {!accs.rows.length ? <div className="card empty">No bank accounts yet. Add one linked to its ledger account.</div> : (
        <>
          <div className="card"><div className="actions">
            <select value={id} onChange={e => { setAccId(e.target.value); setRec(null); }}>{accs.rows.map(a => <option key={a.id} value={a.id}>{a.name} ({a.gl_code}) {a.unmatched ? `· ${a.unmatched} unmatched` : ''}</option>)}</select>
            {ops && <><select value={fmt} onChange={e => setFmt(e.target.value)}><option value="csv">CSV statement</option><option value="mt940">MT940</option></select>
              <label className="btn primary">Import statement<input type="file" accept=".csv,.txt,.sta,.mt940,.940" hidden onChange={onFile} /></label>
              <button className="btn" disabled={busy} onClick={() => run(() => post('/integrations/bank/auto-match', { bank_account_id: id }), r => `${r.matched} matched, ${r.remaining} left`).then(refresh)}>Auto-match</button>
              <a className="btn" href={`/api/integrations/bank/payment-file?bank_account_id=${id}`}>Supplier payment file (CSV)</a></>}</div>
            {res && <p className="small muted">Last import: {res.added} new, {res.duplicates} duplicate; statement balance {res.closing != null ? money(res.closing) : 'not in file'}.{res.warnings && res.warnings.length ? ` Warnings: ${res.warnings.slice(0, 3).join('; ')}` : ''}</p>}</div>
          <div className="card"><div className="actions"><h3>Statement lines</h3><select value={status} onChange={e => setStatus(e.target.value)}><option value="">All</option>{['unmatched', 'matched', 'ignored'].map(s => <option key={s}>{s}</option>)}</select></div>
            {lines === null || !lines.rows ? <div className="empty">Loading…</div> :
              <div className="tw"><table><thead><tr><th>Date</th><th>Reference</th><th>Description</th><th className="r">Amount</th><th className="r">Balance</th><th>Status</th><th>Matched to</th><th /></tr></thead>
                <tbody>{lines.rows.map(l => <tr key={l.id}><td>{l.txn_date}</td><td>{l.ref}</td><td>{l.description}</td><td className={`r num ${l.amount < 0 ? 'neg' : ''}`}>{money(l.amount)}</td><td className="r num">{l.balance != null ? money(l.balance) : ''}</td>
                  <td><Status v={l.status} /></td><td className="small">{l.payment_no}{l.payment_status === 'pending' ? ' (awaiting approval)' : ''} <span className="muted">{l.status === 'matched' ? '' : l.note}</span></td>
                  <td className="nowrap">{ops && l.status === 'unmatched' && <>
                    <button className="btn sm" onClick={() => lineAct(l, 'match')}>Match</button>{' '}
                    <button className="btn sm" onClick={() => lineAct(l, l.amount > 0 ? 'receipt' : 'payment')}>{l.amount > 0 ? 'Receipt' : 'Payment'}</button>{' '}
                    <button className="btn sm" onClick={() => { const reason = window.prompt('Reason for ignoring this line?'); if (reason) run(() => post(`/integrations/bank/lines/${l.id}/ignore`, { reason }), 'Ignored').then(refresh); }}>Ignore</button></>}
                    {ops && l.status !== 'unmatched' && <button className="btn sm" onClick={() => run(() => post(`/integrations/bank/lines/${l.id}/unmatch`), 'Unmatched').then(refresh)}>Undo</button>}</td></tr>)}</tbody></table>{!lines.rows.length && <div className="empty">No lines</div>}</div>}</div>
          {act && <div className="card inner"><div className="head"><h4>{act.kind === 'match' ? 'Match to a posted entry' : act.kind === 'receipt' ? 'Create receipt' : 'Create payment'}: {act.l.description} ({money(act.l.amount)})</h4><button className="btn sm" onClick={() => setAct(null)}>Close</button></div>
            {act.kind === 'match' && (cands === null ? <div className="empty">Loading…</div> : !cands.length ? <p className="muted">No candidate payments found. Create one instead.</p> :
              <DataTable rows={cands} columns={[['no', 'Payment'], ['date', 'Date'], ['kind', 'Kind'], ['party', 'Party'], ['amount', 'Amount', 'm'], ['ref', 'Ref']]} onRow={p => run(() => post(`/integrations/bank/lines/${act.l.id}/match`, { type: 'payment', id: p.id }), 'Matched').then(() => { setAct(null); refresh(); })} />)}
            {act.kind === 'receipt' && <PartyForm label="Customer" list={(customers && customers.rows) || []} onGo={cid => run(() => post(`/integrations/bank/lines/${act.l.id}/create-receipt`, { customer_id: cid }), 'Receipt created, awaiting approval').then(() => { setAct(null); refresh(); })} />}
            {act.kind === 'payment' && <PartyForm label="Supplier" list={(suppliers && suppliers.rows) || []} note="Creates a payment for the supplier's oldest unpaid bill via the Payments screen; for other payments use Transactions → Payments." onGo={null} />}
          </div>}
          <div className="card"><div className="actions"><h3>Reconciliation</h3><input type="date" value={asof} onChange={e => setAsof(e.target.value)} />
            <button className="btn primary" onClick={() => get(`/integrations/bank/reconciliation?bank_account_id=${id}&asof=${asof}`).then(setRec)}>Run</button>{rec && <button className="btn" onClick={() => window.print()}>Print</button>}</div>
            {rec && <Rec r={rec} />}</div>
        </>)}
    </>
  );
}
function PartyForm({ label, list, onGo, note }) {
  const [v, setV] = useState('');
  return <div className="actions"><select value={v} onChange={e => setV(e.target.value)}><option value="">Choose {label.toLowerCase()}…</option>{list.map(c => <option key={c.id} value={c.id}>{c.code} {c.name}</option>)}</select>
    {onGo && <button className="btn primary" disabled={!v} onClick={() => onGo(v)}>Create (oldest invoices first)</button>}{note && <span className="muted small">{note}</span>}</div>;
}
function Rec({ r }) {
  const ok = r.difference === 0;
  return <>
    <dl className="kv"><dt>Ledger balance ({r.account.gl_code})</dt><dd className="num">{money(r.gl_balance)}</dd>
      <dt>Statement balance</dt><dd className="num">{r.statement_balance == null ? 'No balance in the imported statement' : `${money(r.statement_balance)} (${r.statement_balance_date})`}</dd>
      <dt>Ledger items not on statement</dt><dd className="num">{money(r.ledger_unmatched_net)}</dd><dt>Statement items not in ledger</dt><dd className="num">{money(r.statement_unmatched_net)}</dd>
      <dt>Unexplained difference</dt><dd className={`num ${ok ? '' : 'neg'}`}><b>{r.difference == null ? 'n/a' : money(r.difference)}</b> {ok ? '✔ reconciled' : r.difference == null ? '' : '✖ check opening balances'}</dd></dl>
    <p className="muted small">{r.note}</p>
    <div className="grid2"><div><h4>In the ledger, not on the statement</h4><DataTable rows={r.ledger_unmatched} empty="None" columns={[['kind', 'Type'], ['no', 'No.'], ['date', 'Date'], ['party', 'Party / memo'], ['amount', 'Amount', 'm']]} /></div>
      <div><h4>On the statement, not in the ledger</h4><DataTable rows={r.statement_unmatched} empty="None" columns={[['txn_date', 'Date'], ['ref', 'Ref'], ['description', 'Description'], ['amount', 'Amount', 'm']]} /></div></div></>;
}

// ---------- Webhooks and API keys ----------
export function Webhooks() {
  const { role, toast } = useApp(); const [busy, run] = useAct(); const admin = role === 'admin';
  const [subs, loadS] = useLoad('/integrations/webhooks/subscriptions'); const [evs] = useLoad('/integrations/webhooks/events'); const [keys, loadK] = useLoad(admin ? '/integrations/webhooks/api-keys' : '/integrations/_/enabled');
  const [form, setForm] = useState(null); const [shown, setShown] = useState(null); const [kname, setKname] = useState('');
  const toggle = e => setForm(f => ({ ...f, events: f.events.includes(e) ? f.events.filter(x => x !== e) : [...f.events, e] }));
  return (
    <>
      <div className="head"><h1>Webhooks and API keys</h1>{admin && <button className="btn" onClick={() => setForm({ name: '', url: '', events: [] })}>+ Webhook</button>}</div>
      <IntegrationsNav />
      {shown && <div className="flash ok"><b>{shown.title}</b><br /><code className="secret">{shown.value}</code><br /><span className="small">{shown.note} </span><button className="btn sm" onClick={() => { navigator.clipboard && navigator.clipboard.writeText(shown.value); toast('Copied'); }}>Copy</button> <button className="btn sm" onClick={() => setShown(null)}>I have saved it</button></div>}
      {form && <form className="card" onSubmit={e => { e.preventDefault(); run(() => post('/integrations/webhooks/subscriptions', form)).then(r => { if (r) { setShown({ title: 'Signing secret (shown once)', value: r.secret, note: 'Use it to verify the X-Refours-Signature header (HMAC-SHA256 of the body).' }); setForm(null); loadS(); } }); }}>
        <div className="formgrid"><Field f={{ label: 'Name', required: true }} value={form.name} onChange={v => setForm(f => ({ ...f, name: v }))} /><Field f={{ label: 'Receiver URL', required: true, help: 'https://…' }} value={form.url} onChange={v => setForm(f => ({ ...f, url: v }))} /></div>
        <h4>Events</h4><div className="chips">{evs && evs.events.map(e => <label key={e.key} className="chip pick"><input type="checkbox" checked={form.events.includes(e.key)} onChange={() => toggle(e.key)} /> {e.label} <span className="muted small">({e.key})</span></label>)}</div>
        <div className="actions"><button className="btn primary" disabled={busy || !form.events.length}>Create webhook</button><button type="button" className="btn" onClick={() => setForm(null)}>Cancel</button></div></form>}
      <div className="card"><h3>Webhooks</h3>
        {subs === null ? <div className="empty">Loading…</div> : !subs.rows ? <div className="empty">Not available</div> : <div className="tw"><table><thead><tr><th>Name</th><th>URL</th><th>Events</th><th>Active</th><th /></tr></thead>
          <tbody>{subs.rows.map(s => <tr key={s.id}><td>{s.name}</td><td className="small">{s.url}</td><td className="small">{s.events}</td><td>{s.active ? 'Yes' : 'No'}</td>
            <td>{admin && <><button className="btn sm" disabled={busy} onClick={() => run(() => post(`/integrations/webhooks/subscriptions/${s.id}/test`)).then(r => r && (r.ok ? toast('Test delivered') : toast(`Test failed: ${r.error}`, 'error')))}>Send test</button>{' '}
              {s.active && <button className="btn sm danger" onClick={() => run(() => api(`/integrations/webhooks/subscriptions/${s.id}`, { method: 'DELETE' }), 'Disabled').then(loadS)}>Disable</button>}</>}</td></tr>)}</tbody></table>{!subs.rows.length && <div className="empty">No webhooks</div>}</div>}</div>
      {admin && <div className="card"><h3>API keys (read-only)</h3><p className="muted small">Other systems send <code>Authorization: Bearer rk_…</code> on GET requests (reports, documents). Keys cannot change anything.</p>
        <form className="actions" onSubmit={e => { e.preventDefault(); run(() => post('/integrations/webhooks/api-keys', { name: kname })).then(r => { if (r) { setShown({ title: 'API key (shown once)', value: r.key, note: r.note }); setKname(''); loadK(); } }); }}><input placeholder="Who or what will use it?" value={kname} onChange={e => setKname(e.target.value)} /><button className="btn primary" disabled={!kname || busy}>Create key</button></form>
        {keys === null ? <div className="empty">Loading…</div> : !keys.rows ? null : <div className="tw"><table><thead><tr><th>Name</th><th>Prefix</th><th>Created</th><th>Last used</th><th>Active</th><th /></tr></thead>
          <tbody>{keys.rows.map(k => <tr key={k.id}><td>{k.name}</td><td><code>{k.prefix}…</code></td><td className="small">{when(k.created_at)}</td><td className="small">{when(k.last_used_at)}</td><td>{k.active ? 'Yes' : 'Revoked'}</td>
            <td>{k.active ? <button className="btn sm danger" onClick={() => run(() => post(`/integrations/webhooks/api-keys/${k.id}/revoke`), 'Revoked').then(loadK)}>Revoke</button> : null}</td></tr>)}</tbody></table></div>}</div>}
    </>
  );
}

// ---------- panels shown on document detail screens ----------
export function useEnabled() { const [e, setE] = useState({}); useEffect(() => { get('/integrations/_/enabled', { quiet: true }).then(setE).catch(() => {}); }, []); return e; }

export function SalePanel({ id, status }) {
  const en = useEnabled(); const { role } = useApp(); const [busy, run] = useAct();
  const [et, loadE] = useLoad(`/integrations/etims/status?doc_type=sale&doc_id=${id}`); const [stk, loadS] = useLoad(`/integrations/mpesa/stk?sale_id=${id}`);
  const [dlg, setDlg] = useState(null); const ops = ['admin', 'accountant', 'manager'].includes(role);
  if (status !== 'posted' || !(en.etims && en.etims.enabled) && !(en.mpesa && en.mpesa.enabled)) return null;
  return (
    <div className="grid2">
      {en.etims && en.etims.enabled && <div className="card"><div className="head"><h3>KRA eTIMS</h3>{et && et.status && <Status v={et.status === 'not_submitted' ? 'not sent' : et.status} />}</div>
        {et && et.status === 'accepted' ? <dl className="kv"><dt>KRA receipt no.</dt><dd>{et.rcpt_no}</dd><dt>Invoice no.</dt><dd>{et.inv_no}</dd><dt>Signed</dt><dd>{et.sdc_datetime}</dd><dt>Verify</dt><dd className="small"><code>{et.qr_text}</code></dd></dl>
          : <p className="muted small">{et && et.result_msg ? `Last message: ${et.result_msg}` : 'Not yet accepted by KRA.'}</p>}
        {ops && et && et.status !== 'accepted' && <button className="btn primary" disabled={busy} onClick={() => run(() => post('/integrations/etims/submit', { doc_type: 'sale', doc_id: id }), 'Queued for KRA').then(() => setTimeout(loadE, 1500))}>{et.status === 'not_submitted' ? 'Submit to eTIMS' : 'Retry'}</button>}</div>}
      {en.mpesa && en.mpesa.enabled && <div className="card"><div className="head"><h3>M-Pesa</h3><button className="btn primary" onClick={() => setDlg({ phone: '', amount: '' })}>Request M-Pesa payment</button></div>
        {dlg && <form className="actions" onSubmit={e => { e.preventDefault(); run(() => post('/integrations/mpesa/stk', { sale_id: id, phone: dlg.phone, amount: dlg.amount || undefined }), r => r.message).then(r => { if (r) { setDlg(null); loadS(); setTimeout(loadS, 3000); } }); }}>
          <input placeholder="Customer phone 07XX XXX XXX" value={dlg.phone} onChange={e => setDlg(d => ({ ...d, phone: e.target.value }))} required /><input placeholder="Amount (blank = balance)" value={dlg.amount} onChange={e => setDlg(d => ({ ...d, amount: e.target.value }))} />
          <button className="btn primary" disabled={busy}>Send prompt</button><button type="button" className="btn" onClick={() => setDlg(null)}>Cancel</button></form>}
        {stk && stk.rows && stk.rows.length > 0 ? <DataTable rows={stk.rows} columns={[['created_at', 'When'], ['phone', 'Phone'], ['amount', 'Amount', 'm'], ['status', 'Status'], ['receipt', 'M-Pesa ref']]} /> : <p className="muted small">No prompts sent yet. A successful payment creates a receipt for approval.</p>}</div>}
    </div>
  );
}
export function PaymentPanel({ id, status, kind }) {
  const en = useEnabled(); const { role } = useApp(); const [busy, run] = useAct(); const [dlg, setDlg] = useState(null);
  const [b2c, load] = useLoad('/integrations/mpesa/b2c');
  if (status !== 'posted' || kind === 'receipt' || !(en.mpesa && en.mpesa.enabled) || !['admin', 'manager'].includes(role)) return null;
  const mine = b2c && b2c.rows ? b2c.rows.filter(x => String(x.payment_id) === String(id)) : [];
  return <div className="card"><div className="head"><h3>Pay via M-Pesa</h3>{!mine.some(x => ['pending', 'submitted', 'success'].includes(x.status)) && <button className="btn primary" onClick={() => setDlg({ phone: '' })}>Send via M-Pesa</button>}</div>
    {dlg && <form className="actions" onSubmit={e => { e.preventDefault(); if (!window.confirm('Send this payment to the phone number now? This moves real money in production.')) return; run(() => post('/integrations/mpesa/b2c', { payment_id: id, phone: dlg.phone }), 'Payout queued').then(r => { if (r) { setDlg(null); load(); setTimeout(load, 3000); } }); }}>
      <input placeholder="Recipient phone 07XX XXX XXX" value={dlg.phone} onChange={e => setDlg({ phone: e.target.value })} required /><button className="btn danger" disabled={busy}>Send</button><button type="button" className="btn" onClick={() => setDlg(null)}>Cancel</button></form>}
    {mine.length > 0 ? <DataTable rows={mine} columns={[['created_at', 'When'], ['phone', 'Phone'], ['amount', 'Amount', 'm'], ['status', 'Status'], ['transaction_id', 'M-Pesa ref'], ['result_desc', 'Result']]} /> : <p className="muted small">Not sent via M-Pesa.</p>}</div>;
}
