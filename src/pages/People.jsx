// Copyright (c) 2026 Refours System. All rights reserved. Proprietary and confidential; see LICENSE.
import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { get, post, put, del, overridable } from '../api.js';
import { useApp } from '../App.jsx';
import DataTable from '../components/DataTable.jsx';
import { money, dateOnly } from '../format.js';

function useLoad(path) {
  const [d, setD] = useState(null);
  const load = useCallback(() => get(path, { quiet: true }).then(setD).catch(e => setD({ error: e.message })), [path]);
  useEffect(() => { setD(null); load(); }, [load]);
  return [d, load];
}
const Wait = ({ d, children }) => (d === null ? <div className="empty">Loading…</div> : d.error ? <div className="card empty">{d.error}</div> : children(d));
const In = ({ label, help, children }) => <label className="fld"><span>{label}</span>{children}{help && <span className="help">{help}</span>}</label>;
const Pill = ({ v }) => <span className={`pill st-${String(v).toLowerCase()}`}>{v}</span>;
const yr = () => String(new Date().getFullYear());
const mon = () => new Date().toISOString().slice(0, 7);

// ================= Users & roles (admin / owner) =================
export function UsersAdmin() {
  const { toast, me } = useApp();
  const [d, load] = useLoad('/users');
  const [f, setF] = useState(null);
  const save = async () => {
    try {
      if (f.id) await put(`/users/${f.id}`, { role: f.role, super: !!f.super, full_name: f.full_name, employee_id: f.employee_id || null, ...(f.password ? { password: f.password } : {}) });
      else await post('/users', { ...f, employee_id: f.employee_id || null });
      toast('Saved'); setF(null); load();
    } catch (_) { /* toast */ }
  };
  const act = async (u, body, msg) => { try { await put(`/users/${u.id}`, body); toast(msg); load(); } catch (_) { /* toast */ } };
  const remove = async u => { if (!window.confirm(`Delete login "${u.username}"? Logins with activity cannot be deleted; deactivate them instead.`)) return; try { await del(`/users/${u.id}`); toast('Deleted'); load(); } catch (_) { /* toast */ } };
  return <Wait d={d}>{d => (
    <div>
      <div className="actions noprint"><h2 style={{ margin: 0, flex: 1 }}>Users & roles</h2><button className="btn primary" onClick={() => setF({ role: 'clerk', super: false })}>+ New user</button></div>
      <p className="muted small">Roles decide what a person can do. <b>Super rights</b> let a trusted person (normally the owner) override a blocked control, such as approving their own entry, with a written reason. Every override is logged and reviewed by the auditor.</p>
      {f && <div className="card">
        <h3>{f.id ? `Edit ${f.username}` : 'New user'}</h3>
        <div className="formgrid">
          {!f.id && <In label="Username"><input value={f.username || ''} onChange={e => setF({ ...f, username: e.target.value })} /></In>}
          <In label="Full name"><input value={f.full_name || ''} onChange={e => setF({ ...f, full_name: e.target.value })} /></In>
          <In label="Role" help={(d.roles.find(r => r.role === f.role) || {}).help}><select value={f.role} onChange={e => setF({ ...f, role: e.target.value })}>{d.roles.map(r => <option key={r.role} value={r.role}>{r.label}</option>)}</select></In>
          <In label="Linked employee" help="Lets the person see their own payslips, P9 and leave."><select value={f.employee_id || ''} onChange={e => setF({ ...f, employee_id: e.target.value })}>
            <option value="">— none —</option>{d.employees.map(e => <option key={e.id} value={e.id}>{e.no} {e.name}</option>)}{f.employee_id && !d.employees.some(e => e.id === f.employee_id) && <option value={f.employee_id}>{f.employee_no} {f.employee_name}</option>}</select></In>
          <In label={f.id ? 'New password (leave blank to keep)' : 'Temporary password (8+ characters)'}><input type="text" value={f.password || ''} onChange={e => setF({ ...f, password: e.target.value })} autoComplete="off" /></In>
          <label className="fld check"><input type="checkbox" checked={!!f.super} onChange={e => setF({ ...f, super: e.target.checked })} /> <span>Super rights (may override controls with a reason)</span></label>
        </div>
        <div className="actions"><button className="btn primary" onClick={save}>Save</button><button className="btn" onClick={() => setF(null)}>Cancel</button></div>
      </div>}
      <div className="card"><div className="tw"><table>
        <thead><tr><th>Username</th><th>Name</th><th>Role</th><th>Super</th><th>Employee</th><th>Status</th><th>Last login</th><th /></tr></thead>
        <tbody>{d.rows.map(u => <tr key={u.id}>
          <td>{u.username}</td><td>{u.full_name}</td><td>{u.role}</td><td>{u.super ? <span className="pill review">super</span> : ''}</td><td>{u.employee_no ? `${u.employee_no} ${u.employee_name}` : ''}</td>
          <td>{!u.active ? <Pill v="inactive" /> : u.locked ? <Pill v="failed" /> : <Pill v="active" />}</td><td>{dateOnly(u.last_login)}</td>
          <td className="actions" style={{ margin: 0 }}>
            <button className="btn sm" onClick={() => setF({ ...u, password: '' })}>Edit</button>
            {u.locked && <button className="btn sm" onClick={() => act(u, { unlock: true }, 'Unlocked')}>Unlock</button>}
            {u.id !== me.id && <button className="btn sm" onClick={() => act(u, { active: !u.active }, u.active ? 'Deactivated' : 'Activated')}>{u.active ? 'Deactivate' : 'Activate'}</button>}
            {u.id !== me.id && <button className="btn sm danger" onClick={() => remove(u)}>Delete</button>}
          </td></tr>)}</tbody></table></div></div>
    </div>)}</Wait>;
}

// ================= Account (everyone) =================
export function Account() {
  const { me, toast } = useApp();
  const [v, setV] = useState({ current: '', password: '', again: '' });
  const submit = async e => {
    e.preventDefault();
    if (v.password !== v.again) return toast('The new passwords do not match', 'error');
    try { await post('/me/password', { current: v.current, password: v.password }); toast('Password changed'); setV({ current: '', password: '', again: '' }); window.location.reload(); } catch (_) { /* toast */ }
  };
  return <div className="card" style={{ maxWidth: 460 }}>
    <h2>My account</h2><p className="muted">{me.full_name} · {me.username} · {me.role}{me.super ? ' · super rights' : ''}</p>
    <form onSubmit={submit}>
      <In label="Current password"><input type="password" value={v.current} onChange={e => setV({ ...v, current: e.target.value })} /></In>
      <In label="New password (8+ characters)"><input type="password" value={v.password} onChange={e => setV({ ...v, password: e.target.value })} /></In>
      <In label="Repeat new password"><input type="password" value={v.again} onChange={e => setV({ ...v, again: e.target.value })} /></In>
      <button className="btn primary">Change password</button>
    </form></div>;
}

// ================= payslip / P9 documents (printable) =================
const PrintBar = ({ back }) => <div className="actions noprint"><Link className="btn" to={back}>← Back</Link><button className="btn primary" onClick={() => window.print()}>Print / save as PDF</button></div>;
const Head = ({ c, title, sub }) => <div className="rh"><h1>{c.name}</h1><div className="muted small">{c.address} {c.pin && `· PIN ${c.pin}`}</div><h2>{title}</h2><div className="muted">{sub}</div></div>;
const Row = ({ l, v, b }) => <tr className={b ? 'b' : ''}><td>{l}</td><td className="r num">{money(v)}</td></tr>;

export function PayslipView({ self }) {
  const { id, run } = useParams();
  const [d] = useLoad(self ? `/self/payslips/${run}` : `/hr/employees/${id}/payslips/${run}`);
  return <Wait d={d}>{p => (<div className="card payslip">
    <PrintBar back={self ? '/my/payslips' : `/hr/employees/${id}`} />
    <Head c={p.company} title="PAYSLIP" sub={`Pay period ${p.run.period} · ${p.run.no}`} />
    <dl className="kv"><dt>Employee</dt><dd>{p.employee.name} ({p.employee.no})</dd><dt>Job title</dt><dd>{p.employee.job_title || ''} {p.employee.dept && `· ${p.employee.dept}`}</dd>
      <dt>KRA PIN</dt><dd>{p.employee.kra_pin || ''}</dd><dt>National ID</dt><dd>{p.employee.national_id || ''}</dd><dt>NSSF / SHIF no.</dt><dd>{p.employee.nssf_no || ''} / {p.employee.shif_no || ''}</dd>
      <dt>Paid to</dt><dd>{p.employee.bank_name || ''} {p.employee.bank_account || ''}</dd></dl>
    <div className="grid2" style={{ marginTop: 12 }}>
      <div><h3>Earnings (KES)</h3><table><tbody><Row l="Basic salary" v={p.earnings.basic} /><Row l="Allowances" v={p.earnings.allowances} /><Row l="Gross pay" v={p.earnings.gross} b /></tbody></table></div>
      <div><h3>Deductions (KES)</h3><table><tbody><Row l="PAYE" v={p.deductions.paye} /><Row l="NSSF" v={p.deductions.nssf} /><Row l="SHIF" v={p.deductions.shif} /><Row l="Affordable housing levy" v={p.deductions.housing} /><Row l="Total deductions" v={p.deductions.total} b /></tbody></table></div>
    </div>
    <h2 style={{ textAlign: 'right' }}>Net pay: KES {money(p.net)}</h2>
    <div className="grid2">
      <div><h3>Tax computation</h3><table><tbody><Row l="Taxable pay" v={p.tax.taxable} /><Row l="Tax charged" v={p.tax.charged} /><Row l="Less personal relief" v={p.tax.relief} /><Row l="PAYE" v={p.tax.paye} b /></tbody></table></div>
      <div><h3>Year to date ({p.run.period.slice(0, 4)})</h3><table><tbody><Row l="Gross pay" v={p.ytd.gross} /><Row l="Taxable pay" v={p.ytd.taxable} /><Row l="PAYE" v={p.ytd.paye} /><Row l="NSSF" v={p.ytd.nssf} /><Row l="Net pay" v={p.ytd.net} b /></tbody></table></div>
    </div>
    <p className="muted small">Employer contributions this month: NSSF {money(p.employer.nssf)}, housing levy {money(p.employer.housing)}. Computer generated; no signature required.</p>
  </div>)}</Wait>;
}

export function P9View({ self }) {
  const { id } = useParams(); const [sp, setSp] = useSearchParams(); const year = sp.get('year') || yr();
  const [d] = useLoad(self ? `/self/p9?year=${year}` : `/hr/employees/${id}/p9?year=${year}`);
  const cols = [['basic', 'A Basic'], ['benefits', 'B Benefits'], ['quarters', 'C Quarters'], ['gross', 'D Gross'], ['nssf', 'E1 NSSF'], ['e2', 'E2 30%'], ['e3', 'E3 20,000'], ['e', 'E Lowest'], ['g', 'G Allowed'], ['shif', 'SHIF'], ['housing', 'AHL'],
    ['chargeable', 'H Chargeable'], ['tax_charged', 'J Tax'], ['relief', 'K Relief'], ['insurance_relief', 'L Ins.'], ['paye', 'M PAYE']];
  return <Wait d={d}>{p => (<div className="card p9">
    <PrintBar back={self ? '/my' : `/hr/employees/${id}`} />
    <div className="noprint params"><In label="Tax year"><select value={year} onChange={e => setSp({ year: e.target.value })}>{[...new Set([...(p.years || []), year])].sort().reverse().map(y => <option key={y}>{y}</option>)}</select></In></div>
    <Head c={p.company} title={`TAX DEDUCTION CARD (P9A) — YEAR ${p.year}`} sub="Amounts in KES" />
    <dl className="kv"><dt>Employee</dt><dd>{p.employee.name}</dd><dt>Employee PIN</dt><dd>{p.employee.kra_pin}</dd><dt>Employer PIN</dt><dd>{p.company.pin}</dd></dl>
    <div className="tw"><table style={{ fontSize: 11 }}>
      <thead><tr><th>Month</th>{cols.map(([k, l]) => <th key={k} className="r">{l}</th>)}</tr></thead>
      <tbody>{p.months.map(m => <tr key={m.month}><td>{m.month}</td>{cols.map(([k]) => <td key={k} className="r num">{m.empty ? '' : money(m[k], true)}</td>)}</tr>)}
        <tr className="b"><td>Total</td>{cols.map(([k]) => <td key={k} className="r num">{money(p.totals[k], true)}</td>)}</tr></tbody></table></div>
    <p className="muted small">{p.note}</p>
  </div>)}</Wait>;
}

// ================= self-service =================
export function MyHome() {
  const [d] = useLoad('/self/profile'); const [ps] = useLoad('/self/payslips'); const [lv] = useLoad(`/self/leave?year=${yr()}`);
  return <Wait d={d}>{d => (<div>
    <h2>Welcome, {d.employee.name}</h2>
    <div className="grid3">
      <div className="card"><h3>Latest payslip</h3>{ps && ps.rows && ps.rows[0] ? <><p>{ps.rows[0].period}: net <b>KES {money(ps.rows[0].net)}</b></p><Link className="btn primary" to={`/my/payslips/${ps.rows[0].run_id}`}>View & print</Link></> : <p className="muted">No payslips yet.</p>}</div>
      <div className="card"><h3>Tax (P9)</h3><p className="muted">Annual tax deduction card for your returns.</p><Link className="btn" to="/my/p9">Open P9</Link></div>
      <div className="card"><h3>Leave</h3>{lv && lv.balances && lv.balances.filter(b => b.entitlement).slice(0, 2).map(b => <div key={b.code}>{b.name}: <b>{b.balance}</b> days left</div>)}<Link className="btn" to="/my/leave">Request leave</Link></div>
    </div>
    <div className="card"><h3>My details</h3><dl className="kv"><dt>Employee no.</dt><dd>{d.employee.no}</dd><dt>Job title</dt><dd>{d.employee.job_title}</dd><dt>Hired</dt><dd>{d.employee.hire_date}</dd><dt>KRA PIN</dt><dd>{d.employee.kra_pin}</dd><dt>Bank</dt><dd>{d.employee.bank_name} {d.employee.bank_account}</dd></dl></div>
  </div>)}</Wait>;
}
export function MyPayslips() {
  const [d] = useLoad('/self/payslips'); const nav = useNavigate();
  return <Wait d={d}>{d => <div className="card"><h2>My payslips</h2><DataTable columns={[['period', 'Period'], ['run_no', 'Run'], ['gross', 'Gross', 'm'], ['paye', 'PAYE', 'm'], ['net', 'Net pay', 'm']]} rows={d.rows} onRow={r => nav(`/my/payslips/${r.run_id}`)} empty="No payslips yet" /></div>}</Wait>;
}
function LeaveForm({ types, onSubmit, employees }) {
  const [v, setV] = useState({ type_id: types[0] ? types[0].id : '', start_date: '', end_date: '', reason: '' });
  return <form className="card inner" onSubmit={async e => { e.preventDefault(); if (await onSubmit(v)) setV({ ...v, start_date: '', end_date: '', reason: '' }); }}>
    <div className="formgrid">
      {employees && <In label="Employee"><select value={v.employee_id || ''} onChange={e => setV({ ...v, employee_id: e.target.value })} required><option value="">Select…</option>{employees.map(e => <option key={e.id} value={e.id}>{e.no} {e.name}</option>)}</select></In>}
      <In label="Leave type"><select value={v.type_id} onChange={e => setV({ ...v, type_id: e.target.value })}>{types.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}</select></In>
      <In label="From"><input type="date" value={v.start_date} onChange={e => setV({ ...v, start_date: e.target.value })} required /></In>
      <In label="To"><input type="date" value={v.end_date} onChange={e => setV({ ...v, end_date: e.target.value })} required /></In>
      <In label="Reason"><input value={v.reason} onChange={e => setV({ ...v, reason: e.target.value })} /></In>
    </div><button className="btn primary">Submit request</button></form>;
}
export function MyLeave() {
  const { toast } = useApp(); const [d, load] = useLoad(`/self/leave?year=${yr()}`);
  const submit = async v => { try { const r = await post('/self/leave', v); toast(`Request sent (${r.days} working days)`); load(); return true; } catch (_) { return false; } };
  const cancel = async id => { try { await post(`/self/leave/${id}/cancel`); load(); } catch (_) { /* toast */ } };
  return <Wait d={d}>{d => (<div>
    <h2>My leave {d.year}</h2>
    <div className="card"><DataTable columns={[['name', 'Type'], ['entitlement', 'Entitlement', 'n0'], ['taken', 'Taken', 'n0'], ['pending', 'Pending', 'n0'], ['balance', 'Balance', 'n0']]} rows={d.balances} /></div>
    <h3>New request</h3><LeaveForm types={d.types} onSubmit={submit} />
    <div className="card"><h3>My requests</h3><div className="tw"><table><thead><tr><th>Type</th><th>From</th><th>To</th><th className="r">Days</th><th>Status</th><th>Note</th><th /></tr></thead>
      <tbody>{d.requests.map(q => <tr key={q.id}><td>{q.type_name}</td><td>{q.start_date}</td><td>{q.end_date}</td><td className="r">{q.days}</td><td><Pill v={q.status} /></td><td>{q.decision_note}</td>
        <td>{q.status === 'pending' && <button className="btn sm" onClick={() => cancel(q.id)}>Cancel</button>}</td></tr>)}</tbody></table></div></div>
  </div>)}</Wait>;
}

// ================= HR portal =================
export function HrHome() {
  const [d] = useLoad('/hr/dashboard');
  return <Wait d={d}>{d => (<div>
    <h2>HR portal</h2>
    <div className="grid3">
      <div className="card"><h3>Headcount</h3><b style={{ fontSize: 28 }}>{d.headcount}</b><div className="muted small">{d.by_dept.map(x => `${x.n} ${x.dept}`).join(' · ')} · {d.terminated} left · {d.hires_this_year} hired this year</div></div>
      <div className="card"><h3>Awaiting action</h3><div><Link to="/hr/leave">{d.pending_leave} leave request(s)</Link></div><div><Link to="/hr/pay-changes">{d.pending_pay_changes} pay change(s)</Link></div><div className="muted small">{d.without_login} staff without a login · {d.missing_details} with missing statutory details</div></div>
      <div className="card"><h3>Last payroll</h3>{d.last_payroll ? <><div>{d.last_payroll.period}: {d.last_payroll.n} staff</div><div>Gross {money(d.last_payroll.gross)}</div><div>Net {money(d.last_payroll.net)}</div></> : <span className="muted">None posted</span>}</div>
    </div>
    <div className="grid2">
      <div className="card"><h3>On leave today</h3>{d.on_leave_today.length ? d.on_leave_today.map(q => <div key={q.id}>{q.employee_name} ({q.type_name}, to {q.end_date})</div>) : <span className="muted">Nobody</span>}</div>
      <div className="card"><h3>Contracts ending in 60 days</h3>{d.contracts_expiring.length ? d.contracts_expiring.map(e => <div key={e.id}><Link to={`/hr/employees/${e.id}`}>{e.name}</Link> — {e.contract_end}</div>) : <span className="muted">None</span>}</div>
    </div>
    <div className="card"><h3>Birthdays this month</h3>{d.birthdays.length ? d.birthdays.map(e => <span key={e.id} className="chip">{e.name} {e.dob.slice(8)}</span>) : <span className="muted">None</span>}</div>
  </div>)}</Wait>;
}

const EMP_FIELDS = [['name', 'Full name'], ['job_title', 'Job title'], ['dept', 'Department', 'dept'], ['contract_type', 'Contract', 'contract'], ['hire_date', 'Hire date', 'date'], ['contract_end', 'Contract end', 'date'], ['dob', 'Date of birth', 'date'],
  ['national_id', 'National ID'], ['kra_pin', 'KRA PIN'], ['nssf_no', 'NSSF no.'], ['shif_no', 'SHIF no.'], ['phone', 'Phone'], ['email', 'Email'], ['bank_name', 'Bank'], ['bank_account', 'Bank account'], ['kin_name', 'Next of kin'], ['kin_phone', 'Kin phone']];
function EmpForm({ init, isNew, onSaved, onCancel }) {
  const { toast } = useApp(); const [v, setV] = useState(init);
  const save = async () => { try { const r = isNew ? await post('/hr/employees', v) : await put(`/hr/employees/${v.id}`, v); toast('Saved'); onSaved(r); } catch (_) { /* toast */ } };
  return <div className="card"><div className="formgrid">
    {EMP_FIELDS.map(([k, l, t]) => <In key={k} label={l}>{t === 'dept' ? <select value={v[k] || ''} onChange={e => setV({ ...v, [k]: e.target.value })}><option value="">Select…</option><option>production</option><option>admin</option></select>
      : t === 'contract' ? <select value={v[k] || 'permanent'} onChange={e => setV({ ...v, [k]: e.target.value })}>{['permanent', 'contract', 'casual', 'intern'].map(x => <option key={x}>{x}</option>)}</select>
      : <input type={t === 'date' ? 'date' : 'text'} value={v[k] || ''} onChange={e => setV({ ...v, [k]: e.target.value })} />}</In>)}
    {isNew && <><In label="Basic pay (KES / month)"><input value={v.basic || ''} onChange={e => setV({ ...v, basic: e.target.value })} inputMode="decimal" /></In><In label="Allowances (KES / month)"><input value={v.allowances || ''} onChange={e => setV({ ...v, allowances: e.target.value })} inputMode="decimal" /></In></>}
  </div><div className="actions"><button className="btn primary" onClick={save}>Save</button><button className="btn" onClick={onCancel}>Cancel</button></div>
  {!isNew && <p className="muted small">Pay changes go through <Link to="/hr/pay-changes">Pay changes</Link> so finance approves them.</p>}</div>;
}
export function HrEmployees() {
  const nav = useNavigate(); const [st, setSt] = useState('active'); const [q, setQ] = useState(''); const [adding, setAdding] = useState(false);
  const [d, load] = useLoad(`/hr/employees?status=${st}&q=${encodeURIComponent(q)}`);
  return <div>
    <div className="actions noprint"><h2 style={{ margin: 0, flex: 1 }}>Employees</h2>
      <input placeholder="Search name, no., title" value={q} onChange={e => setQ(e.target.value)} />
      <select value={st} onChange={e => setSt(e.target.value)}><option value="active">Active</option><option value="terminated">Left</option><option value="all">All</option></select>
      <a className="btn" href="/api/hr/reports/staff">Export CSV</a><button className="btn primary" onClick={() => setAdding(true)}>+ New employee</button></div>
    {adding && <EmpForm isNew init={{ dept: '', contract_type: 'permanent' }} onSaved={r => { setAdding(false); nav(`/hr/employees/${r.id}`); }} onCancel={() => setAdding(false)} />}
    <Wait d={d}>{d => <div className="card"><DataTable columns={[['no', 'No.'], ['name', 'Name'], ['job_title', 'Title'], ['dept', 'Dept'], ['contract_type', 'Contract'], ['hire_date', 'Hired'], ['basic', 'Basic', 'm'], ['login', 'Login']]} rows={d.rows} onRow={r => nav(`/hr/employees/${r.id}`)} /></div>}</Wait>
  </div>;
}
export function HrEmployee() {
  const { id } = useParams(); const nav = useNavigate(); const { toast } = useApp(); const [d, load] = useLoad(`/hr/employees/${id}`);
  const [edit, setEdit] = useState(false);
  const mk = async () => { const password = window.prompt('Temporary password for the new login (8+ characters). The employee must change it at first sign-in.'); if (!password) return; try { const r = await post(`/hr/employees/${id}/login`, { password }); toast(`Login "${r.username}" created`); load(); } catch (_) { /* toast */ } };
  const reset = async () => { const password = window.prompt('New temporary password (8+ characters)'); if (!password) return; try { await post(`/hr/employees/${id}/reset-password`, { password }); toast('Password reset'); } catch (_) { /* toast */ } };
  const term = async () => { const term_date = window.prompt('Leaving date (YYYY-MM-DD)', new Date().toISOString().slice(0, 10)); if (!term_date) return; const reason = window.prompt('Reason for leaving'); if (!reason) return;
    try { await post(`/hr/employees/${id}/terminate`, { term_date, reason }); toast('Employee marked as left; login disabled'); load(); } catch (_) { /* toast */ } };
  return <Wait d={d}>{d => { const e = d.employee; return (<div>
    <div className="actions noprint"><Link className="btn" to="/hr/employees">← Employees</Link><h2 style={{ margin: 0, flex: 1 }}>{e.no} {e.name} {!e.active && <Pill v="left" />}</h2>
      <button className="btn" onClick={() => setEdit(!edit)}>Edit details</button>
      {e.active && (d.login ? <button className="btn" onClick={reset}>Reset password</button> : <button className="btn" onClick={mk}>Create login</button>)}
      <Link className="btn" to={`/hr/employees/${id}/p9`}>P9</Link>
      {e.active && <button className="btn danger" onClick={term}>Terminate</button>}</div>
    {edit && <EmpForm init={e} onSaved={() => { setEdit(false); load(); }} onCancel={() => setEdit(false)} />}
    <div className="grid2">
      <div className="card"><h3>Profile</h3><dl className="kv"><dt>Job title</dt><dd>{e.job_title}</dd><dt>Department</dt><dd>{e.dept}</dd><dt>Contract</dt><dd>{e.contract_type} {e.contract_end && `until ${e.contract_end}`}</dd><dt>Hired</dt><dd>{e.hire_date}</dd>
        <dt>National ID / PIN</dt><dd>{e.national_id} / {e.kra_pin}</dd><dt>NSSF / SHIF</dt><dd>{e.nssf_no} / {e.shif_no}</dd><dt>Bank</dt><dd>{e.bank_name} {e.bank_account}</dd><dt>Phone / email</dt><dd>{e.phone} {e.email}</dd><dt>Next of kin</dt><dd>{e.kin_name} {e.kin_phone}</dd>
        <dt>Pay</dt><dd>Basic {money(e.basic)} + allowances {money(e.allowances)}</dd><dt>Login</dt><dd>{d.login ? `${d.login.username} (${d.login.active ? 'active' : 'inactive'})` : 'none'}</dd>{!e.active && <><dt>Left</dt><dd>{e.term_date}: {e.term_reason}</dd></>}</dl></div>
      <div className="card"><h3>Leave balances {yr()}</h3><DataTable columns={[['name', 'Type'], ['entitlement', 'Ent.', 'n0'], ['taken', 'Taken', 'n0'], ['balance', 'Balance', 'n0']]} rows={d.balances} /></div>
    </div>
    <div className="card"><h3>Payslips</h3><DataTable columns={[['period', 'Period'], ['gross', 'Gross', 'm'], ['paye', 'PAYE', 'm'], ['net', 'Net', 'm']]} rows={d.payslips} onRow={r => nav(`/hr/employees/${id}/payslips/${r.run_id}`)} empty="No payslips" /></div>
    <div className="card"><h3>Pay history</h3><DataTable columns={[['effective', 'Effective'], ['old_basic', 'Old basic', 'm'], ['new_basic', 'New basic', 'm'], ['reason', 'Reason'], ['status', 'Status']]} rows={d.pay_changes} empty="No changes" /></div>
  </div>); }}</Wait>;
}
export function HrLeave() {
  const { toast } = useApp(); const [d, load] = useLoad('/hr/leave/requests'); const [t] = useLoad('/hr/leave/types'); const [emps] = useLoad('/hr/employees'); const [bal] = useLoad(`/hr/leave/balances?year=${yr()}`);
  const decide = async (q, a) => {
    let body = {}; if (a === 'reject') { const note = window.prompt('Reason for rejecting'); if (!note) return; body = { note }; }
    try { await overridable(x => post(`/hr/leave/requests/${q.id}/${a}`, { ...body, ...x })); toast(a === 'approve' ? 'Approved' : 'Rejected'); load(); } catch (_) { /* toast */ }
  };
  const submit = async v => { try { await post('/hr/leave/requests', v); toast('Recorded'); load(); return true; } catch (_) { return false; } };
  return <div>
    <h2>Leave</h2>
    <Wait d={d}>{d => <div className="card"><div className="tw"><table><thead><tr><th>Employee</th><th>Type</th><th>From</th><th>To</th><th className="r">Days</th><th>Reason</th><th>Status</th><th /></tr></thead>
      <tbody>{d.rows.map(q => <tr key={q.id}><td>{q.employee_no} {q.employee_name}</td><td>{q.type_name}</td><td>{q.start_date}</td><td>{q.end_date}</td><td className="r">{q.days}</td><td>{q.reason}</td><td><Pill v={q.status} /></td>
        <td className="actions" style={{ margin: 0 }}>{q.status === 'pending' && <><button className="btn sm primary" onClick={() => decide(q, 'approve')}>Approve</button><button className="btn sm danger" onClick={() => decide(q, 'reject')}>Reject</button></>}</td></tr>)}</tbody></table></div></div>}</Wait>
    {t && t.rows && emps && emps.rows && <><h3>Record leave for a staff member</h3><LeaveForm types={t.rows.filter(x => x.active)} employees={emps.rows} onSubmit={submit} /></>}
    {bal && bal.rows && <div className="card"><h3>Balances {bal.year}</h3><div className="tw"><table><thead><tr><th>Employee</th>{bal.types.filter(x => x.days_per_year).map(x => <th key={x.id} className="r">{x.name}</th>)}</tr></thead>
      <tbody>{bal.rows.map(r => <tr key={r.id}><td>{r.no} {r.name}</td>{r.balances.filter(b => b.entitlement).map(b => <td key={b.code} className="r">{b.balance}</td>)}</tr>)}</tbody></table></div></div>}
  </div>;
}
export function HrPayChanges() {
  const { toast, me } = useApp(); const [d, load] = useLoad('/hr/pay-changes'); const [emps] = useLoad('/hr/employees'); const [f, setF] = useState(null);
  const submit = async () => { try { await post('/hr/pay-changes', f); toast('Sent for approval'); setF(null); load(); } catch (_) { /* toast */ } };
  const decide = async (p, a) => {
    let body = {}; if (a === 'reject') { const reason = window.prompt('Reason for rejecting'); if (!reason) return; body = { reason }; }
    try { await overridable(x => post(`/hr/pay-changes/${p.id}/${a}`, { ...body, ...x })); toast(a === 'approve' ? 'Pay change applied' : 'Rejected'); load(); } catch (_) { /* toast */ }
  };
  return <div>
    <div className="actions noprint"><h2 style={{ margin: 0, flex: 1 }}>Pay changes</h2>{(me.role === 'hr' || me.super) && <button className="btn primary" onClick={() => setF({ effective: new Date().toISOString().slice(0, 10) })}>+ Propose change</button>}</div>
    <p className="muted small">HR proposes; a finance manager or accountant approves. Approved pay applies to the next payroll run you prepare.</p>
    {f && <div className="card"><div className="formgrid">
      <In label="Employee"><select value={f.employee_id || ''} onChange={e => setF({ ...f, employee_id: e.target.value })}><option value="">Select…</option>{emps && emps.rows && emps.rows.map(e => <option key={e.id} value={e.id}>{e.no} {e.name} (basic {money(e.basic)})</option>)}</select></In>
      <In label="New basic (KES)"><input value={f.new_basic || ''} onChange={e => setF({ ...f, new_basic: e.target.value })} /></In>
      <In label="New allowances (KES)"><input value={f.new_allowances || ''} onChange={e => setF({ ...f, new_allowances: e.target.value })} /></In>
      <In label="Effective"><input type="date" value={f.effective} onChange={e => setF({ ...f, effective: e.target.value })} /></In>
      <In label="Reason"><input value={f.reason || ''} onChange={e => setF({ ...f, reason: e.target.value })} /></In></div>
      <div className="actions"><button className="btn primary" onClick={submit}>Submit</button><button className="btn" onClick={() => setF(null)}>Cancel</button></div></div>}
    <Wait d={d}>{d => <div className="card"><div className="tw"><table><thead><tr><th>Employee</th><th className="r">Basic: old → new</th><th className="r">Allowances: old → new</th><th>Effective</th><th>Reason</th><th>By</th><th>Status</th><th /></tr></thead>
      <tbody>{d.rows.map(p => <tr key={p.id}><td>{p.employee_no} {p.employee_name}</td><td className="r num">{money(p.old_basic)} → {money(p.new_basic)}</td><td className="r num">{money(p.old_allowances)} → {money(p.new_allowances)}</td><td>{p.effective}</td><td>{p.reason}</td><td>{p.created_by}</td><td><Pill v={p.status} /></td>
        <td className="actions" style={{ margin: 0 }}>{p.status === 'pending' && ['hr', 'manager', 'accountant'].includes(me.role) || (p.status === 'pending' && me.super) ? <><button className="btn sm primary" onClick={() => decide(p, 'approve')}>Approve</button><button className="btn sm danger" onClick={() => decide(p, 'reject')}>Reject</button></> : null}</td></tr>)}</tbody></table></div></div>}</Wait>
  </div>;
}
export function HrPayroll() {
  const { toast, me } = useApp(); const [d, load] = useLoad('/hr/payroll'); const [period, setPeriod] = useState(mon());
  const prep = async () => { try { await post('/hr/payroll', { period }); toast('Payroll prepared and sent for approval'); load(); } catch (_) { /* toast */ } };
  return <div>
    <h2>Payroll runs</h2>
    {(me.role === 'hr' || me.super) && <div className="card params"><In label="Month"><input type="month" value={period} onChange={e => setPeriod(e.target.value)} /></In><button className="btn primary" onClick={prep}>Prepare payroll</button>
      <span className="muted small">Computes PAYE, NSSF, SHIF and housing levy for all active staff. An accountant or manager approves it under Transactions → Payroll runs; it then posts to the ledger.</span></div>}
    <Wait d={d}>{d => <div className="card"><DataTable columns={[['no', 'Run'], ['period', 'Period'], ['staff', 'Staff', 'n0'], ['gross', 'Gross', 'm'], ['paye', 'PAYE', 'm'], ['net', 'Net', 'm'], ['created_by', 'Prepared by'], ['approved_by', 'Approved by'], ['status', 'Status']]} rows={d.rows} /></div>}</Wait>
  </div>;
}
export function HrPayslips() {
  const nav = useNavigate(); const [sp, setSp] = useSearchParams(); const [d] = useLoad(`/hr/payslips?period=${sp.get('period') || ''}`); const [y, setY] = useState(yr()); const [p9] = useLoad(`/hr/p9?year=${y}`);
  return <div>
    <h2>Payslips & P9</h2><p className="muted small">Opening another person's payslip or P9 is recorded in the audit log.</p>
    <Wait d={d}>{d => <div className="card"><div className="params"><In label="Pay period"><select value={d.run ? d.run.period : ''} onChange={e => setSp({ period: e.target.value })}>{d.runs.map(r => <option key={r.id}>{r.period}</option>)}</select></In></div>
      <DataTable paginate={false} columns={[['no', 'No.'], ['name', 'Employee'], ['gross', 'Gross', 'm'], ['paye', 'PAYE', 'm'], ['net', 'Net', 'm']]} rows={d.rows} onRow={r => nav(`/hr/employees/${r.employee_id}/payslips/${d.run.id}`)} /></div>}</Wait>
    <div className="card"><div className="params"><In label="Tax year"><input value={y} onChange={e => setY(e.target.value)} maxLength={4} /></In></div>
      {p9 && p9.rows ? <DataTable paginate={false} columns={[['no', 'No.'], ['name', 'Employee'], ['kra_pin', 'KRA PIN'], ['months', 'Months', 'n0'], ['gross', 'Gross', 'm'], ['paye', 'PAYE', 'm'], ['net', 'Net', 'm']]} rows={p9.rows} onRow={r => nav(`/hr/employees/${r.employee_id}/p9?year=${y}`)} empty="No posted payroll for this year" /> : <div className="empty">Loading…</div>}</div>
  </div>;
}
export function HrReports() {
  const [period, setPeriod] = useState(mon()); const [y, setY] = useState(yr()); const [d] = useLoad(`/hr/reports/statutory?period=${period}`);
  return <div>
    <h2>Statutory reports</h2>
    <div className="card"><div className="params"><In label="Month"><input type="month" value={period} onChange={e => setPeriod(e.target.value)} /></In>
      <a className="btn" href={`/api/hr/reports/statutory?period=${period}&format=csv`}>Download CSV (PAYE, NSSF, SHIF, AHL)</a></div>
      {d && d.totals ? <><DataTable paginate={false} columns={[['no', 'No.'], ['name', 'Employee'], ['kra_pin', 'KRA PIN'], ['gross', 'Gross', 'm'], ['paye', 'PAYE', 'm'], ['nssf_ee', 'NSSF (ee)', 'm'], ['nssf_er', 'NSSF (er)', 'm'], ['shif', 'SHIF', 'm'], ['housing_ee', 'AHL (ee)', 'm'], ['housing_er', 'AHL (er)', 'm']]} rows={d.rows} empty="No posted payroll for this month" />
        <p>Totals — PAYE {money(d.totals.paye)} · NSSF {money(d.totals.nssf)} · SHIF {money(d.totals.shif)} · Housing levy {money(d.totals.housing)}</p></> : null}</div>
    <div className="card"><div className="params"><In label="Year"><input value={y} onChange={e => setY(e.target.value)} maxLength={4} /></In><a className="btn" href={`/api/hr/reports/p10?year=${y}&format=csv`}>Download annual P10 working (CSV)</a></div>
      <p className="muted small">The CSVs support your iTax, NSSF, SHA and housing levy returns; check them against each portal's current format before uploading.</p></div>
  </div>;
}
export function HrOverrides() {
  const [d] = useLoad('/audit/overrides');
  return <Wait d={d}>{d => <div className="card"><h2>Super-user overrides</h2><p className="muted small">Every time a super user went past a control, with the reason they gave.</p>
    <DataTable columns={[['ts', 'When'], ['usr', 'Who'], ['action', 'Action'], ['entity', 'Entity'], ['entity_id', 'Id'], ['rule', 'Control'], ['reason', 'Reason']]} rows={d.rows} empty="No overrides recorded" /></div>}</Wait>;
}
