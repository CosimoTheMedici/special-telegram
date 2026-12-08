// Copyright (c) 2026 Refours System. All rights reserved.
import React from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useApp } from '../App.jsx';
import { buildNav, crumbs } from '../nav.js';
import Icon from './Icons.jsx';

function Group({ item, pathname, onGo }) {
  const active = (item.children || []).some(([to]) => pathname === to || pathname.startsWith(to + '/'));
  const [open, setOpen] = React.useState(active);
  React.useEffect(() => { if (active) setOpen(true); }, [active]);
  return (
    <div className="ngroup">
      <button type="button" className={`nitem ${active ? 'on' : ''}`} aria-expanded={open} onClick={() => setOpen(o => !o)}>
        <Icon n={item.icon} /><span>{item.label}</span><Icon n={open ? 'chevronDown' : 'chevronRight'} size={15} className="chev" />
      </button>
      {open && <div className="nsub">
        {item.children.map(([to, label]) => (
          <NavLink key={to} to={to} end className={({ isActive }) => `nsubitem ${isActive || pathname.startsWith(to + '/') ? 'on' : ''}`} onClick={onGo}>{label}</NavLink>))}
      </div>}
    </div>
  );
}

export default function Layout({ children }) {
  const ctx = useApp(); const { me, company, logout } = ctx;
  const loc = useLocation(); const nav = useNavigate();
  const [drawer, setDrawer] = React.useState(false);
  const model = React.useMemo(() => buildNav(ctx), [ctx.me, ctx.meta, ctx.role]); // eslint-disable-line
  const trail = crumbs(loc.pathname, model);
  const onModules = loc.pathname === '/modules';
  React.useEffect(() => { setDrawer(false); window.scrollTo(0, 0); }, [loc.pathname]);
  React.useEffect(() => {
    const k = e => { if (e.key === 'Escape') setDrawer(false); };
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k);
  }, []);
  const go = () => setDrawer(false);
  const initials = (me.full_name || '?').split(/\s+/).map(s => s[0]).slice(0, 2).join('').toUpperCase();
  return (
    <div className={`app ${drawer ? 'drawer-open' : ''}`}>
      <aside className="side noprint" aria-label="Main navigation">
        <div className="side-top">
          <Link to="/" className="brand" onClick={go}><span className="logo"><Icon n="sprout" size={22} /></span>
            <span><b>Refours</b><small>PRODUCTION SYSTEM</small></span></Link>
          <button type="button" className="icon-btn side-close" onClick={() => setDrawer(false)} aria-label="Close menu"><Icon n="x" /></button>
        </div>
        <div className="workspace"><small>WORKSPACE</small><b>{company || 'Refours'}</b></div>
        <div className="side-label">MODULES</div>
        <nav className="side-nav">
          {model.items.map(it => it.children
            ? <Group key={it.id} item={it} pathname={loc.pathname} onGo={go} />
            : <NavLink key={it.id} to={it.to} end={!!it.end} className={({ isActive }) => `nitem ${isActive ? 'on' : ''}`} onClick={go}><Icon n={it.icon} /><span>{it.label}</span></NavLink>)}
        </nav>
        <div className="side-foot"><small>WHEAT OR MAIZE</small><span>Refours System of Production</span></div>
      </aside>
      <div className="scrim noprint" onClick={() => setDrawer(false)} />
      <div className="content">
        <header className="topbar noprint">
          <button type="button" className="icon-btn burger" onClick={() => setDrawer(true)} aria-label="Open menu"><Icon n="menu" /></button>
          <nav className="crumbs" aria-label="Breadcrumb"><span className="c1">{trail[0]}</span><Icon n="chevronRight" size={13} className="csep" /><b>{trail[1]}</b></nav>
          <div className="top-right">
            <button type="button" className={`modules-btn ${onModules ? 'on' : ''}`} onClick={() => (onModules ? nav(-1) : nav('/modules'))}><Icon n="menu" size={15} /><span>Modules</span></button>
            <span className="vsep" />
            <div className="who"><span className="avatar">{initials}</span>
              <span className="who-t"><b>{me.full_name}</b><small>{({ admin: 'Administrator', accountant: 'Finance Manager', manager: 'Manager', auditor: 'Auditor', clerk: 'Clerk', hr: 'HR', employee: 'Employee', owner: 'Owner' })[me.role] || me.role}{me.super ? ' · super' : ''}</small></span></div>
            <Link className="toplink" to="/account">Account</Link>
            <button type="button" className="toplink" onClick={logout}><Icon n="logout" size={14} /><span>Sign out</span></button>
          </div>
        </header>
        {me.must_change_pw && <div className="flash warn noprint">Your password was set by an administrator. <Link to="/account">Change it now</Link>.</div>}
        <main>{children}</main>
        <footer className="foot muted small">© 2026 Refours System. All rights reserved. Refours is a proprietary system; unauthorised copying or distribution is prohibited.</footer>
      </div>
    </div>
  );
}
