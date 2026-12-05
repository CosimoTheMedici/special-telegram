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
  const restricted = role === 'employee' || role === 'hr';
  const isSup = !!me.super, isHr = role === 'hr' || isSup;
  const hrView = ['hr', 'manager', 'accountant', 'auditor'].includes(role) || isSup;
  const hrItems = [['/hr', 'HR dashboard'], ...(isHr ? [['/hr/employees', 'Employees'], ['/hr/leave', 'Leave']] : []), ['/hr/pay-changes', 'Pay changes'], ['/hr/payroll', 'Payroll runs'],
    ['/hr/payslips', 'Payslips & P9'], ['/hr/reports', 'Statutory reports'], ...(role === 'auditor' || isSup || ['admin', 'owner'].includes(role) ? [['/hr/overrides', 'Overrides log']] : [])];
  return (
    <>
      <header className="top">
        <Link to="/" className="brand"><img src="/logo.svg" alt="Refours logo" />
          <div><b>Refours System of Production: Wheat or Maize</b><span>{company}</span></div></Link>
        <nav>
          {!restricted && <NavLink to="/" end>Dashboard</NavLink>}
          {!restricted && <Menu title="Transactions" items={tx} />}
          {!restricted && <Menu title="Master data" items={masters.map(([n, l]) => [`/masters/${n}`, l])} />}
          {!restricted && <NavLink to="/reports">Reports</NavLink>}
          {!restricted && role !== 'clerk' && <NavLink to="/integrations">Integrations</NavLink>}
          {!restricted && <Menu title="Internal audit" items={[['/audit', 'Audit tests'], ['/audit/findings', 'Findings'], ['/audit/log', 'Audit log']]} />}
          {hrView && <Menu title="HR & payroll" items={hrItems} />}
          {me.employee_id && <Menu title="My pay" items={[['/my', 'My summary'], ['/my/payslips', 'My payslips'], ['/my/p9', 'My P9'], ['/my/leave', 'My leave']]} />}
          {!restricted && <Menu title="Admin" items={[['/periods', 'Periods'], ['/settings', 'Settings'], ...(['admin', 'owner'].includes(role) ? [['/users', 'Users & roles']] : [])]} />}
        </nav>
        <div className="who">{me.full_name} ({me.role}{me.super ? ', super' : ''}) <Link className="btn sm" to="/account">Account</Link> <button className="btn sm" onClick={logout}>Sign out</button></div>
      </header>
      {me.must_change_pw && <div className="flash warn noprint" style={{ margin: '8px 16px' }}>Your password was set by an administrator. <Link to="/account">Change it now</Link>.</div>}
      <main>{children}</main>
      <footer className="foot muted small">© 2026 Michael Ngaru. All rights reserved. Refours is a proprietary system; unauthorised copying or distribution is prohibited.</footer>
    </>
  );
}
