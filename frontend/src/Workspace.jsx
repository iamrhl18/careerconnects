import React from 'react';
import { Search, MapPin, CalendarDays, Building2, Monitor, BadgeCheck, Bookmark, Send, Layers, GraduationCap, Clock, BriefcaseBusiness, Archive, MessagesSquare, Trophy } from 'lucide-react';
import { detectSkills } from './resumeMatch.mjs';
import { workplaces } from './api';

const icons = {
  total: Layers, jobs: BriefcaseBusiness, internships: GraduationCap, old: Clock,
  Saved: Bookmark, Applied: Send, Interviews: MessagesSquare, Offers: Trophy,
  Active: BriefcaseBusiness, Closed: Archive, Expired: Clock, All: Layers
};

export function Summary({ values }) {
  return <div className="workspace-metrics">{values.map(([name,value,label]) => {
    const Icon = icons[name];
    return <div key={name}><Icon size={20} aria-hidden="true"/><span>{label || name}</span><strong>{value ?? '—'}</strong></div>;
  })}</div>;
}

export function FilterBar({ label, options, value, change, text, search }) {
  return <div className="workspace-filter">
    <label><Search size={17}/><input type="search" placeholder={'Search ' + label} aria-label={'Search ' + label}
      value={text} onChange={e => search(e.target.value)}/></label>
    <select aria-label={'Filter ' + label + ' by status'} value={value} onChange={e => change(e.target.value)}>
      <option value="">All statuses</option>
      {Object.entries(options).map(([key,name]) => <option value={key} key={key}>{name}</option>)}
    </select>
  </div>;
}

export const sourceNames = {
  MANUAL:'CareerConnect', LEVER:'Lever', GREENHOUSE:'Greenhouse', SMARTRECRUITERS:'SmartRecruiters',
  RECRUITEE:'Recruitee', ASHBY:'Ashby', EMPLOYER:'Verified employer'
};

export function RoleFacts({ listing }) {
  const skills = React.useMemo(() => detectSkills(listing.title + ' ' + listing.description).slice(0,8), [listing]);
  const facts = [
    [MapPin,'Location',listing.location || 'Unspecified'],
    [Monitor,'Work arrangement',workplaces[listing.workplace]],
    [listing.source === 'EMPLOYER' ? BadgeCheck : Building2,'Source',sourceNames[listing.source] || listing.source],
    [CalendarDays,'Apply by',listing.deadline && new Date(listing.deadline + 'T00:00:00').toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'})]
  ];
  return <>
    <dl className="role-facts">{facts.map(([Icon,label,value]) => value && <div key={label}>
      <dt><Icon size={15}/>{label}</dt><dd>{value}</dd>
    </div>)}</dl>
    {skills.length > 0 && <div className="role-tags"><strong>Skills mentioned</strong>{skills.map(skill => <span key={skill}>{skill}</span>)}</div>}
  </>;
}
