// Copyright (c) 2026 Refours System. All rights reserved.
import React, { useMemo, useState } from 'react';
import Icon from '../components/Icons.jsx';

function Waves() {
  const lines = useMemo(() => Array.from({ length: 22 }, (_, i) => {
    const pts = [];
    for (let x = 0; x <= 100; x += 2) {
      const t = x / 100;
      const y = 78 - i * 1.15 - 22 * Math.sin(t * 3.1 + i * 0.045) * (0.35 + t * 0.9) - t * 6;
      pts.push(`${x === 0 ? 'M' : 'L'}${(x * 5).toFixed(1)},${(y * 3).toFixed(1)}`);
    }
    return pts.join(' ');
  }), []);
  return (
    <svg className="waves" viewBox="0 0 500 300" preserveAspectRatio="none" aria-hidden="true">
      {lines.map((d, i) => <path key={i} d={d} fill="none" stroke="#8fb39a" strokeOpacity={0.18 + (i % 4) * 0.07} strokeWidth="0.6" />)}
    </svg>
  );
}

export default function Login({ onLogin }) {
  const [u, setU] = useState(''); const [p, setP] = useState(''); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false); const [show, setShow] = useState(false);
  const submit = async e => {
    e.preventDefault(); setBusy(true); setErr('');
    try { await onLogin(u, p); } catch (x) { setErr(x.message); } finally { setBusy(false); }
  };
  return (
    <div className="login">
      <section className="login-hero">
        <div className="brand"><span className="logo"><Icon n="sprout" size={22} /></span><span><b>Refours</b><small>PRODUCTION SYSTEM</small></span></div>
        <div className="hero-copy">
          <span className="tag"><i />WHEAT OR MAIZE</span>
          <h1>Refours System of Production</h1>
          <p>Financial management, cost accounting and internal audit for grain milling.</p>
        </div>
        <div className="hero-foot"><small>BUILT FOR GRAIN MILLING</small><span>Finance <i>/</i> Production <i>/</i> Assurance</span></div>
        <Waves />
      </section>
      <section className="login-pane">
        <form className="login-card" onSubmit={submit}>
          <div className="eyebrow">ACCOUNT ACCESS</div>
          <h2>Sign in</h2>
          <p className="muted">Enter your credentials to access Refours.</p>
          <label className="fld"><span>Username</span>
            <span className="inwrap"><Icon n="user" size={15} /><input value={u} onChange={e => setU(e.target.value)} autoFocus required autoComplete="username" placeholder="Enter your username" /></span></label>
          <label className="fld"><span>Password</span>
            <span className="inwrap"><Icon n="lock" size={15} /><input type={show ? 'text' : 'password'} value={p} onChange={e => setP(e.target.value)} required autoComplete="current-password" placeholder="Enter your password" />
              <button type="button" className="eye" onClick={() => setShow(s => !s)} aria-label={show ? 'Hide password' : 'Show password'}><Icon n={show ? 'eyeOff' : 'eye'} size={15} /></button></span></label>
          {err && <p className="neg" role="alert">{err}</p>}
          <button className="btn primary block" disabled={busy}>{busy ? 'Signing in…' : <>Sign in <Icon n="arrowRight" size={15} /></>}</button>
          <div className="secnote"><Icon n="shieldCheck" size={16} /><span>Every sign-in, approval and change is recorded in a tamper-evident audit log.</span></div>
        </form>
        <p className="login-foot">© 2026 Refours System. All rights reserved.</p>
      </section>
    </div>
  );
}
