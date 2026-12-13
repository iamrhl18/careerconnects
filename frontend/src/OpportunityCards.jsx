import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { detectSkills } from './resumeMatch.mjs';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, X, Bookmark, Check, BriefcaseBusiness, GraduationCap, MapPin } from 'lucide-react';
import { api, types, workplaces } from './api';
import './opportunity-cards.css';

const sourceNames = {
  EMPLOYER: 'Verified employer', MANUAL: 'CareerConnect', GREENHOUSE: 'Greenhouse', LEVER: 'Lever',
  ASHBY: 'Ashby', RECRUITEE: 'Recruitee', SMARTRECRUITERS: 'SmartRecruiters',
};

export const Tracker = React.createContext(null);

function SaveListing({ listing }) {
  const navigate = useNavigate();
  const tracker = React.useContext(Tracker);
  const [status, setStatus] = useState('');
  const saved = tracker?.ids.includes(listing.id);
  async function save() {
    if (!tracker) return navigate('/login');
    if (saved) return navigate('/profile');
    setStatus('busy');
    try {
      await api('/me/applications/' + listing.id, { auth: 'Bearer ' + tracker.token, body: {} });
      tracker.add(listing.id);
      setStatus('');
    } catch { setStatus('error'); }
  }
  const label = saved ? 'Saved - open tracker' : tracker ? 'Save to tracker' : 'Sign in to save';
  return <button className="op-save" aria-label={label + ': ' + listing.title} title={label}
    disabled={status === 'busy'} onClick={save}>
    {status === 'error' ? 'Retry' : saved ? <Check size={18}/> : <Bookmark size={18}/>}
  </button>;
}

export function OpportunityCard({ listing, index }) {
  const card = useRef(null);
  const [preview, setPreview] = useState(false);
  const skills = React.useMemo(() => detectSkills(listing.title + ' ' + listing.description).slice(0,3), [listing]);
  const posted = new Date(listing.listedAt);
  const when = Number.isNaN(posted.getTime()) ? '' : posted.toDateString() === new Date().toDateString()
    ? 'Listed today' : 'Listed ' + posted.toLocaleDateString('en-GB', { day:'numeric', month:'short', year:'numeric' });
  const [entered, setEntered] = useState(false);
  const internship = listing.type === 'INTERNSHIP';
  const section = internship ? 'internships' : 'jobs';
  const initials = listing.company.trim().split(/\s+/).slice(0, 2).map(word => word[0]).join('').toUpperCase();
  const workplace = workplaces[listing.workplace];
  const arrangement = workplace && workplace !== 'Unspecified' ? workplace : sourceNames[listing.source] || 'Listing';

  useEffect(() => {
    const element = card.current;
    if (!element || !('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setEntered(true);
        observer.disconnect();
      }
    }, { threshold: 0.12 });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  function moveHighlight(event) {
    if (event.pointerType !== 'mouse') return;
    const bounds = event.currentTarget.getBoundingClientRect();
    event.currentTarget.style.setProperty('--tilt', ((event.clientX - bounds.left) / bounds.width - .5) * 5 + 'deg');
    event.currentTarget.style.setProperty('--op-pointer-x', (event.clientX - bounds.left) + 'px');
    event.currentTarget.style.setProperty('--op-pointer-y', (event.clientY - bounds.top) + 'px');
  }

  return <div ref={card} className={'op-card-slot' + (entered ? ' op-card-enter' : '')}
    style={{ '--op-delay': `${(index % 3) * 85}ms` }} onPointerMove={moveHighlight}>
    <article className={'op-card' + (internship ? ' op-card-intern' : '')}>
      <div className="op-card-banner">
        <span className="op-avatar" aria-hidden="true">{initials}</span>
        <SaveListing listing={listing}/>
        <span className="op-kind">{internship ? <GraduationCap size={15} /> : <BriefcaseBusiness size={14} />}{types[listing.type]}</span>
      </div>
      <div className="op-card-body">
        <p className="op-company">{listing.company}{listing.source === 'EMPLOYER' && <span className="emp-verified">Verified employer</span>}</p>
        <h3>{listing.title}</h3>
        <p className="op-location"><MapPin size={15} aria-hidden="true" />{listing.location || 'Location unspecified'}</p>
        <div className="op-tags"><span className="op-workplace">{arrangement}</span>{skills.map(skill => <span key={skill}>{skill}</span>)}</div>
        <div className="op-card-bottom">
          <div className="op-meta"><small>{when}</small><button type="button" onClick={() => setPreview(true)}
            aria-haspopup="dialog" aria-label={'Quick view: ' + listing.title}>Quick view</button></div>
          <Link className="op-details" aria-label={`View details for ${listing.title} at ${listing.company}`} to={`/${section}/${listing.id}`}>
            View details <ArrowUpRight size={17} aria-hidden="true" />
          </Link>
        </div>
      </div>
    </article>
    {preview && createPortal(<PreviewDialog listing={listing} section={section} close={() => setPreview(false)}/>, document.body)}
  </div>;
}

function PreviewDialog({ listing, section, close }) {
  const ref = useRef(null);
  const id = React.useId();
  const description = listing.description.trim().replace(/\s+/g, ' ');
  useEffect(() => {
    const panel = ref.current;
    panel.showModal();
    return () => panel.close();
  }, []);
  return <dialog className="op-dialog" ref={ref} aria-labelledby={id} onClose={close}
    onClick={event => { if (event.target === event.currentTarget) ref.current.close(); }}>
    <div>
      <button type="button" className="icon-button" aria-label="Close preview" onClick={() => ref.current.close()}><X size={18}/></button>
      <small>{types[listing.type]} &middot; {listing.company}</small>
      <h2 id={id}>{listing.title}</h2>
      <strong>{[listing.location, workplaces[listing.workplace]].filter(Boolean).join(' / ')}</strong>
      <p>{description.slice(0,500)}{description.length > 500 && '...'}</p>
      <Link className="button primary" to={'/' + section + '/' + listing.id} onClick={close}>Full listing <ArrowRight size={16}/></Link>
    </div>
  </dialog>;
}

export function OpportunitySwitch({ jobs, internships, Results }) {
  const [showInternships, setShowInternships] = useState(false);
  const selection = showInternships ? 'internships' : 'jobs';

  return <section className={'section op-section' + (showInternships ? ' op-section-intern' : '')} aria-labelledby="op-heading">
    <div className="op-section-header">
      <h2 id="op-heading">Latest opportunities</h2>
      <div className="op-switch" role="group" aria-label="Opportunity type">
        <span className="op-switch-slider" aria-hidden="true" />
        <button type="button" aria-pressed={!showInternships} aria-controls="op-results" onClick={() => setShowInternships(false)}>
          <BriefcaseBusiness size={17} /> Jobs
        </button>
        <button type="button" aria-pressed={showInternships} aria-controls="op-results" onClick={() => setShowInternships(true)}>
          <GraduationCap size={19} /> Internships
        </button>
      </div>
    </div>
    <div id="op-results" aria-label={showInternships ? 'Latest internships' : 'Latest jobs'}>
      <Results key={selection} request={showInternships ? internships : jobs} limit={3} />
    </div>
    <Link className="op-view-all" to={'/' + selection}>View all {selection} <ArrowRight size={17} aria-hidden="true" /></Link>
  </section>;
}
