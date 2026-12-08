// Copyright (c) 2026 Refours System. All rights reserved.
import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useApp } from '../App.jsx';
import { buildNav } from '../nav.js';
import Icon from '../components/Icons.jsx';
import PageHead from '../components/PageHead.jsx';

export default function Modules() {
  const ctx = useApp(); const nav = useNavigate();
  const { items } = buildNav(ctx);
  const groups = items.filter(i => i.children);
  const direct = items.filter(i => !i.children);
  return (
    <>
      <PageHead eyebrow="WORKSPACE DIRECTORY" title="Browse modules" sub="Find transaction workflows, master records and administrative tools.">
        <button type="button" className="btn" onClick={() => nav(-1)}><Icon n="x" size={14} /> Close modules</button>
      </PageHead>
      <div className="modgrid">
        {groups.map(g => (
          <section className="card mod" key={g.id}>
            <header><span className="mod-ic"><Icon n={g.icon} /></span><h3>{g.label}</h3><span className="count">{g.children.length}</span></header>
            <ul>{g.children.map(([to, label]) => <li key={to}><Link to={to}><span>{label}</span><Icon n="chevronRight" size={14} /></Link></li>)}</ul>
          </section>))}
      </div>
      <div className="direct"><small>DIRECT LINKS</small>
        {direct.map(d => <Link className="btn sm" key={d.id} to={d.to}>{d.label} <Icon n="arrowRight" size={13} /></Link>)}</div>
    </>
  );
}
