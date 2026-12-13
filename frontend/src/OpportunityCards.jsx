import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, BriefcaseBusiness, GraduationCap, MapPin } from 'lucide-react';
import { types, workplaces } from './api';
import './opportunity-cards.css';

const sourceNames = {
  EMPLOYER: 'Verified employer', MANUAL: 'CareerConnect', GREENHOUSE: 'Greenhouse', LEVER: 'Lever',
  ASHBY: 'Ashby', RECRUITEE: 'Recruitee', SMARTRECRUITERS: 'SmartRecruiters',
};

export function OpportunityCard({ listing, index }) {
  const card = useRef(null);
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
    event.currentTarget.style.setProperty('--op-pointer-x', (event.clientX - bounds.left) + 'px');
    event.currentTarget.style.setProperty('--op-pointer-y', (event.clientY - bounds.top) + 'px');
  }

  return <div ref={card} className={'op-card-slot' + (entered ? ' op-card-enter' : '')}
    style={{ '--op-delay': `${(index % 3) * 85}ms` }} onPointerMove={moveHighlight}>
    <article className={'op-card' + (internship ? ' op-card-intern' : '')}>
      <div className="op-card-banner">
        <span className="op-avatar" aria-hidden="true">{initials}</span>
        <span className="op-kind">{internship ? <GraduationCap size={15} /> : <BriefcaseBusiness size={14} />}{types[listing.type]}</span>
      </div>
      <div className="op-card-body">
        <p className="op-company">{listing.company}{listing.source === 'EMPLOYER' && <span className="emp-verified">Verified employer</span>}</p>
        <h3>{listing.title}</h3>
        <p className="op-location"><MapPin size={15} aria-hidden="true" />{listing.location || 'Location unspecified'}</p>
        <div className="op-card-bottom">
          <span className="op-workplace">{arrangement}</span>
          <Link className="op-details" aria-label={`View details for ${listing.title} at ${listing.company}`} to={`/${section}/${listing.id}`}>
            View details <ArrowUpRight size={17} aria-hidden="true" />
          </Link>
        </div>
      </div>
    </article>
  </div>;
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
