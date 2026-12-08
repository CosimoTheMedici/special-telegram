// Copyright (c) 2026 Refours System. All rights reserved. Proprietary and confidential; see LICENSE.
import React from 'react';
export default function Toasts({ toasts }) {
  return <div className="toasts" role="status">{toasts.map(t => <div key={t.id} className={`toast ${t.kind}`}>{t.msg}</div>)}</div>;
}
