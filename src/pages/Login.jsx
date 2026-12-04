import React, { useState } from 'react';
export default function Login({ onLogin }) {
  const [u, setU] = useState(''); const [p, setP] = useState(''); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  const submit = async e => {
    e.preventDefault(); setBusy(true); setErr('');
    try { await onLogin(u, p); } catch (x) { setErr(x.message); } finally { setBusy(false); }
  };
  return (
    <div className="login">
      <img src="/logo.svg" alt="Refours logo" />
      <h1>Refours System of Production: Wheat or Maize</h1>
      <p className="muted">Financial management, cost accounting and internal audit for grain milling</p>
      <form onSubmit={submit}>
        <label className="fld"><span>Username</span><input value={u} onChange={e => setU(e.target.value)} autoFocus required autoComplete="username" /></label>
        <label className="fld"><span>Password</span><input type="password" value={p} onChange={e => setP(e.target.value)} required autoComplete="current-password" /></label>
        {err && <p className="neg" role="alert">{err}</p>}
        <button className="btn primary" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
      </form>
      <p className="muted small">Every sign-in, approval and change is recorded in a tamper-evident audit log.</p>
      <p className="muted small">© 2026 Michael Ngaru. All rights reserved.</p>
    </div>
  );
}
