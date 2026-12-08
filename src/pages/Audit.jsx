// Copyright (c) 2026 Refours System. All rights reserved.
import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { get, post } from '../api.js';
import { useApp } from '../App.jsx';
import DataTable from '../components/DataTable.jsx';

const FIND_COLS = [['id', 'ID', 'n0'], ['severity', 'Severity', 't'], ['test_code', 'Test', 't'], ['test_name', 'Name', 't'], ['ref', 'Reference', 't'], ['message', 'Finding', 't'], ['status', 'Status', 't']];

export function Audit() {
  const { toast, role } = useApp(); const [d, setD] = useState(null); const [busy, setBusy] = useState(false); const [ver, setVer] = useState(null);
  const load = () => get('/audit').then(setD).catch(() => setD({ tests: [] }));
  useEffect(() => { load(); }, []);
  const run = async () => { setBusy(true); try { await post('/audit/run'); toast('Audit run complete'); await load(); } catch (_) { /* toast */ } finally { setBusy(false); } };
  const verify = async () => { try { setVer(await get('/audit/verify')); } catch (_) { /* toast */ } };
  if (!d) return <div className="empty">Loading…</div>;
  const c = d.counts || {};
  return (
    <>
      <div className="head"><h1>Internal audit</h1><div className="actions" style={{ margin: 0 }}>
        {['auditor', 'admin', 'accountant', 'manager'].includes(role) && <button className="btn primary" disabled={busy} onClick={run}>{busy ? 'Running…' : 'Run audit now'}</button>}
        <button className="btn" onClick={verify}>Verify hash chains</button><Link className="btn" to="/audit/findings">Findings</Link><Link className="btn" to="/audit/log">Audit log</Link></div></div>
      <p className="muted">{d.last_run ? `Last run: ${d.last_run.ts || d.last_run} by ${d.last_run.usr || ''}` : 'No audit run yet.'}
        {' '}<span className="pill high">High {c.high ?? 0}</span> <span className="pill medium">Medium {c.medium ?? 0}</span> <span className="pill">Low {c.low ?? 0}</span></p>
      {ver && <div className={`note ${ver.ok === false ? 'bad' : ''}`}>
        {ver.ok === false ? 'Hash chain verification FAILED. ' : 'Hash chains intact. '}{ver.message || ''}
        {ver.journals != null && ` Journals checked: ${ver.journals}.`}{ver.log != null && ` Log entries checked: ${ver.log}.`}</div>}
      <div className="card"><DataTable columns={[['code', 'Code', 't'], ['name', 'Test', 't'], ['description', 'What it checks', 't'], ['open', 'Open findings', 'n0']]} rows={d.tests} /></div>
    </>
  );
}

export function Findings() {
  const nav = useNavigate(); const [sp, setSp] = useSearchParams(); const status = sp.get('status') || 'open'; const [rows, setRows] = useState(null);
  useEffect(() => { setRows(null); get(`/audit/findings?status=${status}`).then(r => setRows(Array.isArray(r) ? r : r.rows || [])).catch(() => setRows([])); }, [status]);
  return (
    <>
      <div className="head"><h1>Audit findings</h1><Link className="btn" to="/audit">Audit tests</Link></div>
      <div className="chips" style={{ marginBottom: 10 }}>{['open', 'responded', 'closed', 'cleared', 'all'].map(s => <button key={s} className={`chip ${status === s ? 'on' : ''}`} style={{ border: 0, cursor: 'pointer' }} onClick={() => setSp({ status: s })}>{s}</button>)}</div>
      <div className="card">{!rows ? <div className="empty">Loading…</div> : <DataTable columns={FIND_COLS} rows={rows} onRow={r => nav(`/audit/findings/${r.id}`)} empty="No findings" />}</div>
    </>
  );
}

export function Finding() {
  const { id } = useParams(); const { toast, role } = useApp(); const [f, setF] = useState(null); const [resp, setResp] = useState('');
  const load = () => get(`/audit/findings/${id}`).then(r => setF(r.finding || r)).catch(() => setF(false));
  useEffect(() => { load(); }, [id]); // eslint-disable-line
  if (f === null) return <div className="empty">Loading…</div>;
  if (f === false) return <div className="card empty">Finding not found</div>;
  const act = async (a, body, msg) => { try { await post(`/audit/findings/${id}/${a}`, body); toast(msg); load(); } catch (_) { /* toast */ } };
  const canRespond = ['manager', 'accountant', 'admin'].includes(role) && ['open', 'responded'].includes(f.status);
  const canClose = role === 'auditor' && f.status !== 'closed' && f.status !== 'cleared';
  return (
    <>
      <div className="head"><h1>Finding #{f.id} <span className={`pill ${f.severity}`}>{f.severity}</span> <span className={`pill ${f.status}`}>{f.status}</span></h1><Link className="btn" to="/audit/findings">Back</Link></div>
      <div className="card"><dl className="kv">
        <dt>Test</dt><dd>{f.test_code} {f.test_name}</dd><dt>Reference</dt><dd>{f.ref}</dd><dt>Finding</dt><dd>{f.message}</dd>
        <dt>First / last run</dt><dd>#{f.first_run} / #{f.last_run}</dd>
        {f.response && <><dt>Management response</dt><dd>{f.response} <span className="muted small">({f.response_by}, {f.response_at})</span></dd></>}
        {f.closed_by && <><dt>Closed</dt><dd>{f.closed_by}, {f.closed_at}</dd></>}</dl></div>
      {canRespond && <div className="card"><h3>Management response</h3>
        <label className="fld"><span>Response and corrective action</span><textarea rows="3" value={resp} onChange={e => setResp(e.target.value)} /></label>
        <button className="btn primary" disabled={!resp.trim()} onClick={() => act('respond', { response: resp }, 'Response recorded')}>Submit response</button></div>}
      {canClose && <div className="actions"><button className="btn primary" onClick={() => act('close', {}, 'Finding closed')}>Close finding (auditor sign-off)</button></div>}
    </>
  );
}

export function AuditLog() {
  const [off, setOff] = useState(0); const [d, setD] = useState(null); const limit = 50;
  useEffect(() => { setD(null); get(`/audit/log?limit=${limit}&offset=${off}`).then(r => setD(Array.isArray(r) ? { rows: r } : r)).catch(() => setD({ rows: [] })); }, [off]);
  return (
    <>
      <div className="head"><h1>Audit log</h1><Link className="btn" to="/audit">Audit tests</Link></div>
      <div className="card">{!d ? <div className="empty">Loading…</div> :
        <DataTable columns={[['id', '#', 'n0'], ['ts', 'When', 't'], ['usr', 'User', 't'], ['action', 'Action', 't'], ['entity', 'Entity', 't'], ['entity_id', 'ID', 't'], ['detail', 'Detail', 't']]}
          rows={(d.rows || []).map(r => ({ ...r, usr: r.usr ?? r.user, detail: typeof r.detail === 'string' ? r.detail : JSON.stringify(r.detail) }))} />}
        <div className="actions"><button className="btn" disabled={off === 0} onClick={() => setOff(Math.max(0, off - limit))}>Newer</button>
          <button className="btn" disabled={!d || (d.rows || []).length < limit} onClick={() => setOff(off + limit)}>Older</button></div></div>
    </>
  );
}
