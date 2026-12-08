// Copyright (c) 2026 Refours System. All rights reserved.
import React from 'react';

/** Page heading used across the app: small eyebrow, big title, optional description and right-hand actions. */
export default function PageHead({ eyebrow, title, sub, children }) {
  return (
    <div className="head">
      <div className="head-main">
        {eyebrow && <div className="eyebrow">{eyebrow}</div>}
        <h1>{title}</h1>
        {sub && <p className="head-sub">{sub}</p>}
      </div>
      {children && <div className="head-actions">{children}</div>}
    </div>
  );
}
