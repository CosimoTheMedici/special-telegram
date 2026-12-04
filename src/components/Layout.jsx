// Copyright (c) 2026 Michael Ngaru. All rights reserved.
import React from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { useApp } from '../App.jsx';

function Menu({ title, items }) {
  const loc = useLocation();
  const ref = React.useRef(null);
  React.useEffect(() => { if (ref.current) ref.current.open = false; }, [loc.pathname]);
  return (
    <details ref={ref}><summary>{title}</summary>
      <div className="menu">{items.map(([to, label]) => <Link key={to} to={to}>{label}</Link>)}</div>
    </details>
  );
}

export default function Layout({ children }) {
  const { me, meta, company, logout, role } = useApp();
  const kinds = Object.keys(meta.kinds || {});
  const kindLabel = k => (meta.kinds[k] && meta.kinds[k].title) || k;
  const tx = ['bill', 'sale', 'payment', 'run', 'payroll', 'depn', 'asset', 'mj'].filter(k => kinds.includes(k)).map(k => [`/docs/${k}`, kindLabel(k)]);
  const masters = [['accounts', 'Chart of accounts'], ['customers', 'Customers'], ['suppliers', 'Suppliers'], ['items', 'Items (grain & products)'], ['employees', 'Employees']];
  if (role === 'admin') masters.push(['users', 'Users']);
  return (
    <>
      <header className="top">
        <Link to="/" className="brand"><img src="/logo.svg" alt="Refours logo" />
          <div><b>Refours System of Production: Wheat or Maize</b><span>{company}</span></div></Link>
        <nav>
          <NavLink to="/" end>Dashboard</NavLink>
          <Menu title="Transactions" items={tx} />
          <Menu title="Master data" items={masters.map(([n, l]) => [`/masters/${n}`, l])} />
          <NavLink to="/reports">Reports</NavLink>
          <Menu title="Internal audit" items={[['/audit', 'Audit tests'], ['/audit/findings', 'Findings'], ['/audit/log', 'Audit log']]} />
          <Menu title="Admin" items={[['/periods', 'Periods'], ['/settings', 'Settings']]} />
        </nav>
        <div className="who">{me.full_name} ({me.role}) <button className="btn sm" onClick={logout}>Sign out</button></div>
      </header>
      <main>{children}</main>
      <footer className="foot muted small">© 2026 Michael Ngaru. All rights reserved. Refours is a proprietary system; unauthorised copying or distribution is prohibited.</footer>
    </>
  );
}
