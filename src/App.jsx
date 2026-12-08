// Copyright (c) 2026 Refours System. All rights reserved.
import React, { useEffect, useState, useCallback, createContext, useContext } from 'react';
import { Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import { get, post, setCsrf, setToast, setUnauth } from './api.js';
import Layout from './components/Layout.jsx';
import Toasts from './components/Toasts.jsx';
import Login from './pages/Login.jsx';
import Modules from './pages/Modules.jsx';
import Dashboard from './pages/Dashboard.jsx';
import { DocList, DocNew, DocDetail } from './pages/Docs.jsx';
import { Masters, Periods, Settings } from './pages/Admin.jsx';
import { ReportsIndex, Report } from './pages/Reports.jsx';
import { Audit, Findings, Finding, AuditLog } from './pages/Audit.jsx';
import { UsersAdmin, Account, MyHome, MyPayslips, PayslipView, P9View, MyLeave, HrHome, HrEmployees, HrEmployee, HrLeave, HrPayChanges, HrPayroll, HrPayslips, HrReports, HrOverrides } from './pages/People.jsx';
import { Integrations, IntegrationConfig, Activity, Mpesa, Etims, Banks, Webhooks } from './pages/Integrations.jsx';

export const Ctx = createContext(null);
export const useApp = () => useContext(Ctx);

export default function App() {
  const [me, setMe] = useState(undefined); // undefined = loading, null = signed out
  const [meta, setMeta] = useState(null);
  const [toasts, setToasts] = useState([]);
  const nav = useNavigate();

  const toast = useCallback((msg, kind = 'ok') => {
    const id = Math.random();
    setToasts(t => [...t, { id, msg, kind }]);
    setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), 5000);
  }, []);

  useEffect(() => {
    setToast(toast);
    setUnauth(() => { setMe(null); setMeta(null); });
  }, [toast]);

  const loadSession = useCallback(async () => {
    try {
      const r = await get('/me', { quiet: true });
      setCsrf(r.csrf);
      setMe(r.user ? { ...r.user, company: r.company } : null);
      if (r.user) setMeta(['employee', 'hr'].includes(r.user.role) ? { kinds: {}, company: r.company } : await get('/meta', { quiet: true }));
    } catch (_) { setMe(null); }
  }, []);
  useEffect(() => { loadSession(); }, [loadSession]);

  const login = async (username, password) => {
    const r = await post('/login', { username, password });
    setCsrf(r.csrf);
    await loadSession();
    nav('/');
  };
  const logout = async () => { try { await post('/logout'); } catch (_) { /* ignore */ } setMe(null); setMeta(null); nav('/login'); };

  if (me === undefined) return <div className="empty">Loading…</div>;
  const ctx = { me, meta, toast, logout, role: me && me.role, company: (meta && meta.company) || (me && me.company) || '' };
  return (
    <Ctx.Provider value={ctx}>
      {me === null ? (
        <Routes><Route path="*" element={<Login onLogin={login} />} /></Routes>
      ) : !meta ? <div className="empty">Loading…</div> : (
        <Layout>
          <Routes>
            <Route path="/" element={me.role === 'employee' ? <Navigate to="/my" replace /> : me.role === 'hr' ? <Navigate to="/hr" replace /> : <Dashboard />} />
            <Route path="/modules" element={<Modules />} />
            <Route path="/account" element={<Account />} />
            <Route path="/users" element={<UsersAdmin />} />
            <Route path="/my" element={<MyHome />} />
            <Route path="/my/payslips" element={<MyPayslips />} />
            <Route path="/my/payslips/:run" element={<PayslipView self />} />
            <Route path="/my/p9" element={<P9View self />} />
            <Route path="/my/leave" element={<MyLeave />} />
            <Route path="/hr" element={<HrHome />} />
            <Route path="/hr/employees" element={<HrEmployees />} />
            <Route path="/hr/employees/:id" element={<HrEmployee />} />
            <Route path="/hr/employees/:id/payslips/:run" element={<PayslipView />} />
            <Route path="/hr/employees/:id/p9" element={<P9View />} />
            <Route path="/hr/leave" element={<HrLeave />} />
            <Route path="/hr/pay-changes" element={<HrPayChanges />} />
            <Route path="/hr/payroll" element={<HrPayroll />} />
            <Route path="/hr/payslips" element={<HrPayslips />} />
            <Route path="/hr/reports" element={<HrReports />} />
            <Route path="/hr/overrides" element={<HrOverrides />} />
            <Route path="/login" element={<Navigate to="/" replace />} />
            <Route path="/docs/:kind" element={<DocList />} />
            <Route path="/docs/:kind/new" element={<DocNew />} />
            <Route path="/docs/:kind/:id" element={<DocDetail />} />
            <Route path="/masters/:name" element={<Masters />} />
            <Route path="/periods" element={<Periods />} />
            <Route path="/settings" element={<Settings />} />
            <Route path="/reports" element={<ReportsIndex />} />
            <Route path="/reports/:key" element={<Report />} />
            <Route path="/audit" element={<Audit />} />
            <Route path="/audit/findings" element={<Findings />} />
            <Route path="/audit/findings/:id" element={<Finding />} />
            <Route path="/audit/log" element={<AuditLog />} />
            <Route path="/integrations" element={<Integrations />} />
            <Route path="/integrations/config/:id" element={<IntegrationConfig />} />
            <Route path="/integrations/activity" element={<Activity />} />
            <Route path="/integrations/mpesa" element={<Mpesa />} />
            <Route path="/integrations/etims" element={<Etims />} />
            <Route path="/integrations/banks" element={<Banks />} />
            <Route path="/integrations/webhooks" element={<Webhooks />} />
            <Route path="*" element={<div className="card empty">Page not found</div>} />
          </Routes>
        </Layout>
      )}
      <Toasts toasts={toasts} />
    </Ctx.Provider>
  );
}
