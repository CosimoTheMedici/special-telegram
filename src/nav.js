// Copyright (c) 2026 Refours System. All rights reserved.
/** Navigation model shared by the sidebar and the "Browse modules" page. */
export function buildNav({ me, meta, role }) {
  const kinds = Object.keys((meta && meta.kinds) || {});
  const kindLabel = k => (meta.kinds[k] && meta.kinds[k].title) || k;
  const tx = ['bill', 'sale', 'payment', 'run', 'payroll', 'depn', 'asset', 'mj'].filter(k => kinds.includes(k)).map(k => [`/docs/${k}`, kindLabel(k)]);
  const masters = [['accounts', 'Chart of accounts'], ['customers', 'Customers'], ['suppliers', 'Suppliers'], ['items', 'Items (grain & products)'], ['employees', 'Employees']].map(([n, l]) => [`/masters/${n}`, l]);
  const restricted = role === 'employee' || role === 'hr';
  const isSup = !!me.super, isHr = role === 'hr' || isSup;
  const hrView = ['hr', 'manager', 'accountant', 'auditor'].includes(role) || isSup;
  const hrItems = [['/hr', 'HR dashboard'], ...(isHr ? [['/hr/employees', 'Employees'], ['/hr/leave', 'Leave']] : []), ['/hr/pay-changes', 'Pay changes'], ['/hr/payroll', 'Payroll runs'],
    ['/hr/payslips', 'Payslips & P9'], ['/hr/reports', 'Statutory reports'], ...(role === 'auditor' || isSup || ['admin', 'owner'].includes(role) ? [['/hr/overrides', 'Overrides log']] : [])];
  const items = [];
  if (!restricted) {
    items.push({ id: 'dash', label: 'Dashboard', icon: 'dashboard', to: '/', end: true });
    items.push({ id: 'tx', label: 'Transactions', icon: 'transactions', children: tx });
    items.push({ id: 'md', label: 'Master data', icon: 'database', children: masters });
    items.push({ id: 'rep', label: 'Reports', icon: 'reports', to: '/reports' });
    if (role !== 'clerk') items.push({ id: 'int', label: 'Integrations', icon: 'plug', to: '/integrations' });
    items.push({ id: 'aud', label: 'Internal audit', icon: 'shield', children: [['/audit', 'Audit tests'], ['/audit/findings', 'Findings'], ['/audit/log', 'Audit log']] });
  }
  if (hrView) items.push({ id: 'hr', label: 'HR & payroll', icon: 'users', children: hrItems });
  if (me.employee_id) items.push({ id: 'my', label: 'My pay', icon: 'wallet', children: [['/my', 'My summary'], ['/my/payslips', 'My payslips'], ['/my/p9', 'My P9'], ['/my/leave', 'My leave']] });
  if (!restricted) items.push({ id: 'adm', label: 'Admin', icon: 'cpu', children: [['/periods', 'Periods'], ['/settings', 'Settings'], ...(['admin', 'owner'].includes(role) ? [['/users', 'Users & roles']] : [])] });
  return { items, restricted };
}

/** breadcrumb trail for the top bar: [group, page] */
export function crumbs(pathname, nav) {
  if (pathname === '/') return ['Workspace', 'Dashboard'];
  if (pathname === '/modules') return ['Workspace', 'Modules'];
  if (pathname === '/account') return ['Workspace', 'Account'];
  if (pathname === '/reports') return ['Workspace', 'Reports'];
  if (pathname.startsWith('/reports/')) return ['Reports', 'Report'];
  if (pathname === '/integrations') return ['Workspace', 'Integrations'];
  if (pathname.startsWith('/integrations/')) return ['Integrations', pathname.split('/')[2].replace(/^./, c => c.toUpperCase())];
  let best = null;
  for (const it of nav.items) for (const [to, label] of it.children || []) {
    if ((pathname === to || pathname.startsWith(to + '/')) && (!best || to.length > best.to.length)) best = { to, group: it.label, label };
  }
  if (best) return [best.group, best.label];
  return ['Workspace', 'Page'];
}
