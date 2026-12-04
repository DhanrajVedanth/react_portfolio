import React, { useEffect, useState } from 'react';

const KIND = {
  user: { fill: '#2a3a52', stroke: '#7fa6d6', name: 'Human' },
  app: { fill: '#1f3a4d', stroke: '#6dbad4', name: 'Application' },
  agent: { fill: '#26403c', stroke: '#8fd3b2', name: 'Model-driven (untrusted)' },
  service: { fill: '#243550', stroke: '#6f9fd0', name: 'Service' },
  data: { fill: '#322f4f', stroke: '#b3a4f4', name: 'Data / state' },
  infra: { fill: '#3a2f33', stroke: '#e7b88f', name: 'Infrastructure' },
  control: { fill: '#363b24', stroke: '#d3f56c', name: 'Control / policy in code' },
  artifact: { fill: '#2f3650', stroke: '#a8b5d6', name: 'Artifact' },
};

const EDGE = {
  sync: { stroke: '#8aa7c4', dash: null, name: 'Request / data flow' },
  async: { stroke: '#8aa7c4', dash: '2 5', name: 'Asynchronous' },
  fail: { stroke: '#f08a7e', dash: '7 5', name: 'Failure / rejection path' },
  feedback: { stroke: '#d3f56c', dash: '7 5', name: 'Feedback / retry' },
};

const ZONE = {
  neutral: { stroke: '#6c7f94', fill: 'rgba(120,140,165,.06)', text: '#9db0c4' },
  trust: { stroke: '#8fd3b2', fill: 'rgba(143,211,178,.06)', text: '#8fd3b2' },
  deadline: { stroke: '#f2c06b', fill: 'rgba(242,192,107,.06)', text: '#f2c06b' },
  restricted: { stroke: '#f08a7e', fill: 'rgba(240,138,126,.06)', text: '#f08a7e' },
  proposed: { stroke: '#b3a4f4', fill: 'rgba(179,164,244,.06)', text: '#b3a4f4' },
};

const NW = 190;
const NH = 78;
const GX = 84;
const GY = 72;
const M = 58;

const wrap = (s, max) => {
  const words = String(s).split(' ');
  const lines = [''];
  words.forEach(w => {
    const i = lines.length - 1;
    if ((lines[i] + ' ' + w).trim().length > max && lines.length < 2) lines.push(w);
    else lines[i] = (lines[i] + ' ' + w).trim();
  });
  return lines;
};

const labelBox = (x, y, text, color = '#cfe0f2') => {
  const w = text.length * 6.1 + 12;
  return (
    <g pointerEvents="none">
      <rect x={x - w / 2} y={y - 10} width={w} height={19} rx={4} fill="#141b27" opacity=".92" />
      <text x={x} y={y + 4} textAnchor="middle" fontSize="11" fill={color}>{text}</text>
    </g>
  );
};

function layoutFlow(d) {
  const pos = {};
  d.nodes.forEach(n => { pos[n.id] = { x: M + n.col * (NW + GX), y: M + n.row * (NH + GY) }; });
  const maxCol = Math.max(...d.nodes.map(n => n.col));
  const maxBottom = Math.max(...d.nodes.map(n => pos[n.id].y + NH));
  const colOf = Object.fromEntries(d.nodes.map(n => [n.id, n.col]));
  const rowOf = Object.fromEntries(d.nodes.map(n => [n.id, n.row]));
  let back = 0;
  const seenPair = {};
  const edges = d.edges.map(e => {
    const A = pos[e.from];
    const B = pos[e.to];
    const key = [e.from, e.to].sort().join('|');
    const k = (seenPair[key] = (seenPair[key] || 0) + 1) - 1;
    const off = k * 14;
    const ca = colOf[e.from];
    const cb = colOf[e.to];
    let path;
    let lx;
    let ly;
    if (ca === cb) {
      const down = rowOf[e.to] > rowOf[e.from];
      const sx = A.x + NW / 2 + off - 7;
      const sy = down ? A.y + NH : A.y;
      const ex = B.x + NW / 2 + off - 7;
      const ey = down ? B.y : B.y + NH;
      path = `M ${sx} ${sy} L ${ex} ${ey}`;
      lx = sx + 4;
      ly = (sy + ey) / 2;
    } else if (cb > ca && rowOf[e.from] === rowOf[e.to] && cb - ca > 1) {
      const ax = A.x + NW / 2;
      const bx = B.x + NW / 2;
      const ty = A.y - 46;
      path = `M ${ax} ${A.y} C ${ax} ${ty}, ${bx} ${ty}, ${bx} ${B.y}`;
      lx = (ax + bx) / 2;
      ly = A.y - 35;
    } else if (cb > ca) {
      const sx = A.x + NW;
      const sy = A.y + NH / 2 + off;
      const ex = B.x;
      const ey = B.y + NH / 2 + off;
      const kk = Math.max(30, (ex - sx) * 0.5);
      path = `M ${sx} ${sy} C ${sx + kk} ${sy}, ${ex - kk} ${ey}, ${ex} ${ey}`;
      lx = (sx + ex) / 2;
      ly = (sy + ey) / 2;
    } else if (ca - cb === 1) {
      const sx = A.x;
      const sy = A.y + NH / 2 + 12 + off;
      const ex = B.x + NW;
      const ey = B.y + NH / 2 + 12 + off;
      const kk = Math.max(30, (sx - ex) * 0.5);
      path = `M ${sx} ${sy} C ${sx - kk} ${sy}, ${ex + kk} ${ey}, ${ex} ${ey}`;
      lx = (sx + ex) / 2;
      ly = (sy + ey) / 2 + 14;
    } else {
      const yU = maxBottom + 30 + back * 26;
      back += 1;
      const ax = A.x + NW / 2 + off;
      const bx = B.x + NW / 2 + off;
      const r = 12;
      path = `M ${ax} ${A.y + NH} L ${ax} ${yU - r} Q ${ax} ${yU} ${ax - r} ${yU} L ${bx + r} ${yU} Q ${bx} ${yU} ${bx} ${yU - r} L ${bx} ${B.y + NH}`;
      lx = (ax + bx) / 2;
      ly = yU;
    }
    return { ...e, path, lx, ly };
  });
  const zones = (d.zones || []).map(z => {
    const ps = z.nodes.map(id => pos[id]);
    const pad = z.pad || 24;
    const x0 = Math.min(...ps.map(p => p.x)) - pad;
    const y0 = Math.min(...ps.map(p => p.y)) - pad - 16;
    const x1 = Math.max(...ps.map(p => p.x + NW)) + pad;
    const y1 = Math.max(...ps.map(p => p.y + NH)) + pad;
    return { ...z, x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
  });
  const width = M * 2 + (maxCol + 1) * NW + maxCol * GX;
  const height = maxBottom + 30 + back * 26 + 36;
  return { pos, edges, zones, width, height };
}

function FlowSvg({ d, focus, selected, onSelect }) {
  const L = layoutFlow(d);
  const dim = focus && focus.length;
  return (
    <svg className="cs-svg" viewBox={`0 0 ${L.width} ${L.height}`} role="img" aria-label={d.title}>
      <defs>
        {Object.keys(EDGE).map(k => (
          <marker key={k} id={`arr-${d.id}-${k}`} markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
            <path d="M0 0 L8 4 L0 8 z" fill={EDGE[k].stroke} />
          </marker>
        ))}
      </defs>
      {L.zones.map((z, i) => {
        const t = ZONE[z.tone || 'neutral'];
        return (
          <g key={i} pointerEvents="none">
            <rect x={z.x} y={z.y} width={z.w} height={z.h} rx={16} fill={t.fill} stroke={t.stroke} strokeDasharray="6 5" strokeOpacity=".7" />
            <text x={z.x + 14} y={z.y + 19} fontSize="11" letterSpacing=".9" fill={t.text}>{z.label.toUpperCase()}</text>
          </g>
        );
      })}
      {L.edges.map((e, i) => {
        const st = EDGE[e.style || 'sync'];
        const active = !dim || focus.includes(e.from) || focus.includes(e.to);
        return (
          <g key={i} opacity={active ? 1 : 0.22}>
            <path d={e.path} fill="none" stroke={st.stroke} strokeWidth={active && dim ? 2.2 : 1.6} strokeDasharray={st.dash || undefined} markerEnd={`url(#arr-${d.id}-${e.style || 'sync'})`} />
            {e.label && labelBox(e.lx, e.ly, e.label, st.stroke)}
          </g>
        );
      })}
      {d.nodes.map(n => {
        const p = L.pos[n.id];
        const k = KIND[n.kind] || KIND.service;
        const lines = wrap(n.label, 22);
        const on = !dim || focus.includes(n.id);
        const sel = selected === n.id;
        return (
          <g
            key={n.id}
            className="cs-node"
            opacity={on ? 1 : 0.35}
            role="button"
            tabIndex={0}
            aria-label={`Inspect ${n.label}`}
            onClick={() => onSelect(n.id)}
            onKeyDown={ev => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); onSelect(n.id); } }}
          >
            <rect x={p.x} y={p.y} width={NW} height={NH} rx={10} fill={k.fill} stroke={sel ? '#ffffff' : k.stroke} strokeWidth={sel ? 2.4 : 1.3} />
            <rect x={p.x} y={p.y + 10} width={4} height={NH - 20} rx={2} fill={k.stroke} />
            <text x={p.x + 16} y={p.y + (lines.length === 1 ? 33 : 27)} fontSize="14" fontWeight="700" fill="#f2f6fb">
              {lines.map((ln, i) => <tspan key={i} x={p.x + 16} dy={i ? 17 : 0}>{ln}</tspan>)}
            </text>
            {n.sub && <text x={p.x + 16} y={p.y + NH - 12} fontSize="10" letterSpacing=".8" fill={k.stroke}>{n.sub.toUpperCase()}</text>}
          </g>
        );
      })}
    </svg>
  );
}

const ROW = 52;
function SequenceSvg({ d, cursor, onCursor }) {
  const n = d.lanes.length;
  const W = Math.max(900, n * 200);
  const laneX = i => 90 + (i * (W - 180)) / (n - 1);
  const y = i => 112 + i * ROW;
  const H = y(d.messages.length) + 20;
  const idx = Object.fromEntries(d.lanes.map((l, i) => [l.id, i]));
  return (
    <svg className="cs-svg" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={d.title}>
      <defs>
        {Object.keys(EDGE).map(k => (
          <marker key={k} id={`seq-${d.id}-${k}`} markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
            <path d="M0 0 L8 4 L0 8 z" fill={EDGE[k].stroke} />
          </marker>
        ))}
      </defs>
      {(d.groups || []).map((g, i) => {
        const t = ZONE[g.tone || 'neutral'];
        const top = y(g.from) - 30;
        return (
          <g key={i} pointerEvents="none">
            <rect x={20} y={top} width={W - 40} height={y(g.to) - top + 22} rx={12} fill={t.fill} stroke={t.stroke} strokeDasharray="6 5" strokeOpacity=".7" />
            <text x={W - 34} y={top + 15} textAnchor="end" fontSize="11" letterSpacing=".9" fill={t.text}>{g.label.toUpperCase()}</text>
          </g>
        );
      })}
      {d.lanes.map((l, i) => {
        const k = KIND[l.kind] || KIND.service;
        const lines = wrap(l.label, 20);
        return (
          <g key={l.id}>
            <line x1={laneX(i)} y1={64} x2={laneX(i)} y2={H - 8} stroke="#4a5b70" strokeDasharray="3 6" />
            <rect x={laneX(i) - 80} y={14} width={160} height={50} rx={10} fill={k.fill} stroke={k.stroke} />
            <text x={laneX(i)} y={lines.length === 1 ? 44 : 36} textAnchor="middle" fontSize="13" fontWeight="700" fill="#f2f6fb">
              {lines.map((ln, j) => <tspan key={j} x={laneX(i)} dy={j ? 15 : 0}>{ln}</tspan>)}
            </text>
          </g>
        );
      })}
      {d.messages.map((m, i) => {
        const st = EDGE[m.style === 'return' ? 'async' : m.style || 'sync'];
        const sx = laneX(idx[m.from]);
        const ex = laneX(idx[m.to]);
        const on = cursor === null || i <= cursor;
        const cur = cursor === i;
        const dir = ex > sx ? -1 : 1;
        return (
          <g key={i} opacity={on ? 1 : 0.2} className="cs-msg" onClick={() => onCursor(i)} style={{ cursor: 'pointer' }}>
            <rect x={Math.min(sx, ex) - 6} y={y(i) - 24} width={Math.abs(ex - sx) + 12} height={36} fill="transparent" />
            <line x1={sx} y1={y(i)} x2={ex + dir * 6} y2={y(i)} stroke={st.stroke} strokeWidth={cur ? 2.6 : 1.7} strokeDasharray={st.dash || undefined} markerEnd={`url(#seq-${d.id}-${m.style === 'return' ? 'async' : m.style || 'sync'})`} />
            <circle cx={sx} cy={y(i)} r={9} fill={cur ? '#ffffff' : '#141b27'} stroke={st.stroke} />
            <text x={sx} y={y(i) + 3.5} textAnchor="middle" fontSize="10" fontWeight="700" fill={cur ? '#141b27' : st.stroke}>{i + 1}</text>
            {labelBox((sx + ex) / 2 + (ex > sx ? 8 : -8), y(i) - 12, m.label, cur ? '#ffffff' : st.stroke)}
          </g>
        );
      })}
    </svg>
  );
}

export default function DiagramView({ diagram: d }) {
  const isSeq = d.kind === 'sequence';
  const count = isSeq ? d.messages.length : d.steps.length;
  const [step, setStep] = useState(-1);
  const [node, setNode] = useState(null);
  const [playing, setPlaying] = useState(false);

  useEffect(() => { setStep(-1); setNode(null); setPlaying(false); }, [d.id]);
  useEffect(() => {
    if (!playing) return undefined;
    const t = setInterval(() => setStep(s => (s + 1) % count), 2600);
    return () => clearInterval(t);
  }, [playing, count]);

  const cur = step < 0 ? null : isSeq ? d.messages[step] : d.steps[step];
  const selNode = !isSeq && node ? d.nodes.find(n => n.id === node) : null;
  const used = isSeq
    ? { kinds: d.lanes.map(l => l.kind), edges: d.messages.map(m => (m.style === 'return' ? 'async' : m.style || 'sync')) }
    : { kinds: d.nodes.map(n => n.kind), edges: d.edges.map(e => e.style || 'sync') };

  return (
    <div className="cs-diagram">
      <p className="cs-diagram-desc">
        {d.proposed && <span className="cs-badge cs-badge-proposed">PROPOSED — NOT SHIPPED</span>}
        {d.description}
      </p>
      <div className="cs-board">
        {isSeq
          ? <SequenceSvg d={d} cursor={step < 0 ? null : step} onCursor={i => { setPlaying(false); setStep(i); }} />
          : <FlowSvg d={d} focus={cur && cur.focus} selected={node} onSelect={id => { setPlaying(false); setNode(id); }} />}
      </div>
      <div className="cs-legend">
        {[...new Set(used.kinds)].map(k => (
          <span key={k}><i style={{ background: KIND[k].fill, borderColor: KIND[k].stroke }} />{KIND[k].name}</span>
        ))}
        {[...new Set(used.edges)].map(k => (
          <span key={k}><b style={{ borderTopColor: EDGE[k].stroke, borderTopStyle: EDGE[k].dash ? 'dashed' : 'solid' }} />{EDGE[k].name}</span>
        ))}
      </div>
      <div className="cs-controls">
        <button type="button" onClick={() => { setPlaying(false); setStep(step <= 0 ? count - 1 : step - 1); }} aria-label="Previous step">‹</button>
        <button type="button" onClick={() => setPlaying(!playing)}>{playing ? 'Pause' : 'Play walkthrough'}</button>
        <button type="button" onClick={() => { setPlaying(false); setStep((step + 1) % count); }} aria-label="Next step">›</button>
        <span className="cs-stepno">{step < 0 ? 'Overview' : `${isSeq ? 'Message' : 'Step'} ${step + 1} / ${count}`}</span>
      </div>
      <div className="cs-readout">
        <div>
          {cur ? (
            <>
              <strong>{isSeq ? `${step + 1}. ${cur.label}` : `${step + 1}. ${cur.title}`}</strong>
              <p>{isSeq ? cur.note : cur.text}</p>
            </>
          ) : (
            <>
              <strong>Overview</strong>
              <p>{isSeq ? 'Click a message, or play the walkthrough, to step through the exchange.' : 'Play the walkthrough to step through the flow, or click any component.'}</p>
            </>
          )}
        </div>
        {selNode && (
          <div className="cs-node-detail">
            <strong>{selNode.label}</strong>
            <p>{selNode.detail}</p>
          </div>
        )}
        
      </div>
      {d.failures && (
        <div className="cs-failures">
          <h5>When things go wrong</h5>
          <div className="cs-failure-grid">
            {d.failures.map((f, i) => (
              <div key={i} className="cs-failure"><span>IF</span> {f.when}<br /><span>THEN</span> {f.then}</div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
