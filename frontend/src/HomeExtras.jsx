import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, ArrowRight, BriefcaseBusiness, GraduationCap, Building2, Laptop, Check, Sparkles } from 'lucide-react';

const metrics = [
  ['total', 'Open jobs', BriefcaseBusiness],
  ['internships', 'Internships', GraduationCap],
  ['employers', 'Companies hiring', Building2],
  ['remote', 'Remote openings', Laptop]
];

export function Statistics({ request, paused }) {
  const counts = request.data?.counts;
  const panel = useRef(null);
  const [fraction, setFraction] = useState(0);
  useEffect(() => {
    if (!counts) return;
    if (paused || !window.IntersectionObserver) { setFraction(1); return; }
    let frame;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      const start = performance.now();
      function animate(now) {
        const t = Math.min(1, Math.max(0, (now - start) / 950));
        setFraction(1 - (1 - t) ** 3);
        if (t < 1) frame = requestAnimationFrame(animate);
      }
      frame = requestAnimationFrame(animate);
    });
    observer.observe(panel.current);
    return () => { observer.disconnect(); cancelAnimationFrame(frame); };
  }, [counts, paused]);
  if (request.error) return <div className="state">Opening counts are unavailable. <button className="button secondary" onClick={request.retry}>Retry</button></div>;
  return <section className="cc-metrics" aria-label="Current openings on CareerConnect" ref={panel}>
    {metrics.map(([field, label, Icon]) => {
      const value = counts?.[field];
      return <div key={field}>
        <Icon size={22} aria-hidden="true"/>
        <strong aria-label={value == null ? 'Loading' : String(value)}>
          {value == null ? '—' : Math.round(value * (paused ? 1 : fraction)).toLocaleString('en-IN')}
        </strong>
        <span>{label}</span>
      </div>;
    })}
  </section>;
}

function MiniTree() {
  return <svg className="mini-tree" aria-hidden="true" viewBox="0 0 360 222">
    <path d="M180 39V184 M49 98V70H311V98 M49 130V155H311V130" stroke="#ff93ae" strokeWidth="2" fill="none"/>
    <path className="tree-trace" d="M180 39V70H49V155H180V184" stroke="#ffe5c9" strokeWidth="3" fill="none" strokeDasharray="8 7"/>
    {[[180,23,'Foundations'],[49,113,'HTML'],[180,113,'JavaScript'],[311,113,'React'],[180,199,'Project']].map(([x,y,label],i) =>
      <g key={label} transform={'translate(' + x + ' ' + y + ')'}>
        <rect x={i === 0 ? -67 : -48} y="-19" width={i === 0 ? 134 : 96} height="38" rx="12" fill={i === 0 ? '#ffafc4' : '#331e30'} stroke="#ffb6cb"/>
        <text textAnchor="middle" y="5" fontWeight="700" fontSize="14" fill={i === 0 ? '#411027' : '#fff'}>{label}</text>
      </g>)}
  </svg>;
}

function MiniArt({ kind }) {
  if (kind === 'road') return <MiniTree/>;
  return <div className={'mini-art mini-' + kind} aria-hidden="true">
    {kind === 'talk' && <><span>•••</span><span><Check size={20}/></span></>}
    {kind === 'time' && <div><i/></div>}
    {kind === 'code' && <div>&lt;/&gt;<i/></div>}
    {kind === 'resume' && <><div><i/><i/><i/></div><Sparkles size={26}/></>}
  </div>;
}

const tools = [
  ['road','/prepare?path=frontend','Career roadmaps','Choose a path, follow each branch and track your progress.'],
  ['talk','/prepare','Interview practice','Rehearse answers by topic.'],
  ['time','/prepare?test=aptitude','Aptitude tests','Beat the clock and review mistakes.'],
  ['code','/prepare?study=dsa','DSA practice','Solve problems with guided hints.'],
  ['resume','/resume-builder','Resume builder','Draft, preview and export a PDF.']
];

export function PrepGrid() {
  return <section className="section prep-showcase">
    <div className="section-heading"><h2>Prepare for your next role</h2>
      <Link to="/prepare?study=companies">Company guides <ArrowRight size={16}/></Link>
    </div>
    <div className="prep-tiles">{tools.map(([kind,path,title,copy]) =>
      <Link className={'prep-tile tile-' + kind} to={path} key={kind}>
        <ArrowUpRight className="tile-arrow" size={20} aria-hidden="true"/>
        <MiniArt kind={kind}/>
        <h3>{title}</h3><p>{copy}</p>
      </Link>)}</div>
  </section>;
}

export function Loading({ label = 'listings', single = false }) {
  const [slow,setSlow] = useState(false);
  useEffect(() => {
    const timeout = setTimeout(() => setSlow(true), 4500);
    return () => clearTimeout(timeout);
  }, []);
  return <div className="cc-loading" role="status">
    <div className={single ? 'single-placeholder' : 'listing-grid'} aria-hidden="true">
      {Array.from({length:single ? 1 : 3}, (_,i) => <div className="cc-placeholder" key={i}>
        <i/><i/><i/><i/><i/>
      </div>)}
    </div>
    <span><i/>{slow ? 'Still loading ' + label + '. The service may be waking up.' : 'Loading ' + label + '…'}</span>
  </div>;
}
