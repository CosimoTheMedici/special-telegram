// Copyright (c) 2026 Refours System. All rights reserved.
let csrf = '';
let onToast = () => {};
let onUnauth = () => {};
export const setToast = f => { onToast = f; };
export const setUnauth = f => { onUnauth = f; };
export const setCsrf = t => { csrf = t || ''; };

export async function api(path, { method = 'GET', body, quiet = false } = {}) {
  const opts = { method, credentials: 'same-origin', headers: {} };
  if (method !== 'GET') opts.headers['X-CSRF-Token'] = csrf;
  if (body !== undefined) { opts.headers['Content-Type'] = 'application/json'; opts.body = JSON.stringify(body); }
  let res;
  try { res = await fetch('/api' + path, opts); } catch (e) {
    if (!quiet) onToast('Cannot reach the server', 'error');
    throw e;
  }
  let data = null;
  try { data = await res.json(); } catch (_) { /* empty */ }
  if (res.status === 401) { onUnauth(); const e = new Error('Not signed in'); e.status = 401; throw e; }
  if (!res.ok) {
    const e = new Error((data && data.error) || `Request failed (${res.status})`);
    e.status = res.status;
    if (data && data.override_required) e.overridable = true;
    if (!quiet && !e.overridable) onToast(e.message, 'error');
    throw e;
  }
  return data;
}
export const get = (p, o) => api(p, o);
export const post = (p, body, o) => api(p, { method: 'POST', body: body || {}, ...o });
export const put = (p, body, o) => api(p, { method: 'PUT', body, ...o });
export const del = (p, o) => api(p, { method: 'DELETE', ...o });
/** Run fn(extra); if the server says a super user may override the control, ask for the reason and retry with it. */
export async function overridable(fn) {
  try { return await fn({}); } catch (e) {
    if (!e.overridable) throw e;
    const reason = window.prompt(`${e.message}\n\nYou have super rights, so you may override this control. The override is recorded with your name and reason and flagged for audit review.\n\nReason (at least 10 characters):`);
    if (!reason || reason.trim().length < 10) { onToast(e.message, 'error'); throw e; }
    return fn({ override_reason: reason.trim() });
  }
}
