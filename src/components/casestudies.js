import React, { useState } from 'react';
import { Link, useHistory, useLocation } from 'react-router-dom';
import DiagramView from './diagrams';
import { CASES, CATEGORIES } from './casestudies_data';
import './casestudies.css';

function CaseList({ filter, setFilter }) {
  const items = CASES.filter(c => filter === 'All' || c.category === filter);
  return (
    <div className="cs-wrap">
      <h2 className="cs-title">Case studies</h2>
      <p className="cs-lede">
        Systems I have designed and built, drawn as conceptual architectures: where trust boundaries sit,
        what happens when a step fails, and what is deliberately left to deterministic code.
        These are pattern-level reconstructions, not internal diagrams.
      </p>
      <div className="cs-filters">
        {CATEGORIES.map(c => (
          <button key={c} type="button" className={c === filter ? 'active' : ''} onClick={() => setFilter(c)}>{c}</button>
        ))}
      </div>
      <div className="cs-grid">
        {items.map((c, i) => (
          <Link key={c.id} className="cs-card" to={`/casestudies?case=${c.id}`}>
            <span className="cs-card-top">{String(CASES.indexOf(c) + 1).padStart(2, '0')} / {c.category.toUpperCase()}</span>
            <h3>{c.name}</h3>
            <p>{c.subtitle}</p>
            <div className="cs-tags">{c.tags.slice(0, 3).map(t => <span key={t}>{t}</span>)}</div>
            <span className="cs-card-foot">
              <em className={c.status.startsWith('Design') ? 'cs-status-proposed' : ''}>{c.status}</em>
              {c.diagrams.length} diagrams →
            </span>
          </Link>
        ))}
      </div>
    </div>
  );
}

function CaseDetail({ c }) {
  const [di, setDi] = useState(0);
  const idx = CASES.indexOf(c);
  const next = CASES[(idx + 1) % CASES.length];
  const d = c.diagrams[di];
  return (
    <div className="cs-wrap">
      <Link className="cs-back" to="/casestudies">← All case studies</Link>
      <span className="cs-card-top">{String(idx + 1).padStart(2, '0')} / {c.category.toUpperCase()}</span>
      <h2 className="cs-title">{c.name}</h2>
      <p className="cs-lede">{c.subtitle}</p>
      <div className="cs-meta">
        <span className={c.status.startsWith('Design') ? 'cs-status-proposed' : ''}>{c.status}</span>
        {c.tags.map(t => <span key={t}>{t}</span>)}
      </div>

      <div className="cs-two">
        <section><h4>The problem</h4><p>{c.problem}</p></section>
        <section><h4>My role</h4><p>{c.role}</p></section>
      </div>

      <h4 className="cs-h">Architecture</h4>
      <div className="cs-tabs">
        {c.diagrams.map((x, i) => (
          <button key={x.id} type="button" className={i === di ? 'active' : ''} onClick={() => setDi(i)}>
            {x.title}
          </button>
        ))}
      </div>
      <DiagramView key={`${c.id}-${d.id}`} diagram={{ ...d, id: `${c.id}-${d.id}` }} />

      <h4 className="cs-h">Key decisions</h4>
      <div className="cs-decisions">
        {c.decisions.map(([t, b], i) => (
          <div key={t}><span>0{i + 1}</span><strong>{t}</strong><p>{b}</p></div>
        ))}
      </div>

      <h4 className="cs-h">Tradeoffs</h4>
      {c.tradeoffs.map(([t, b]) => (
        <div key={t} className="cs-tradeoff"><strong>{t}</strong><p>{b}</p></div>
      ))}
      <blockquote className="cs-lesson">{c.lesson}</blockquote>

      <div className="cs-next">
        <span>Next</span>
        <Link to={`/casestudies?case=${next.id}`}>{next.name} →</Link>
      </div>
      <p className="cs-note">
        Conceptual, simplified diagram for public viewing. Internal names, interfaces, schemas, topology and metrics are intentionally omitted.
      </p>
    </div>
  );
}

export default function CaseStudies() {
  const { search } = useLocation();
  const history = useHistory();
  const [filter, setFilter] = useState('All');
  const id = new URLSearchParams(search).get('case');
  const c = CASES.find(x => x.id === id);
  React.useEffect(() => { window.scrollTo(0, 0); }, [id]);
  if (id && !c) history.replace('/casestudies');
  return c ? <CaseDetail key={c.id} c={c} /> : <CaseList filter={filter} setFilter={setFilter} />;
}
