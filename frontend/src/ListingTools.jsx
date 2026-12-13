import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarPlus, Copy, History, Linkedin, MessageCircle } from 'lucide-react';
import { types } from './api';
import './listing-tools.css';

const key = 'careerconnect.recent.v1';
const pathFor = item => (item.type === 'INTERNSHIP' ? '/internships/' : '/jobs/') + item.id;

function active(date) {
  if (!date) return true;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return new Date(date + 'T00:00:00') >= today;
}

function recent() {
  try {
    const items = JSON.parse(localStorage.getItem(key) || '[]');
    return items.filter(item => item && Number.isSafeInteger(item.id) &&
      typeof item.title === 'string' && typeof item.company === 'string' &&
      ['JOB', 'INTERNSHIP'].includes(item.type) && active(item.deadline)).slice(0, 6);
  } catch { return []; }
}

export function RecentlyViewed({ type }) {
  const [history, setHistory] = useState(recent);
  const [failed, setFailed] = useState(false);
  const items = history.filter(item => !type || item.type === type);
  if (!items.length) return null;
  function clear() {
    try {
      localStorage.removeItem(key);
      setHistory([]);
    } catch { setFailed(true); }
  }
  return <section className="section recent-listings" aria-label="Recently viewed">
    <div className="section-heading">
      <h2><History size={22}/> Recently viewed</h2>
      <button onClick={clear}>Clear all recent listings</button>
    </div>
    {failed && <p role="alert">Could not clear recent listings.</p>}
    <div>{items.map(item => <Link key={item.id} to={pathFor(item)}>
      <small>{types[item.type]}</small><strong>{item.title}</strong>{item.company}
    </Link>)}</div>
  </section>;
}

function calendarLink(listing, url) {
  if (!listing.deadline || !active(listing.deadline)) return null;
  const end = new Date(listing.deadline + 'T00:00:00Z');
  end.setUTCDate(end.getUTCDate() + 1);
  const dates = (listing.deadline + '/' + end.toISOString().slice(0, 10)).replaceAll('-', '');
  return 'https://calendar.google.com/calendar/render?' + new URLSearchParams({
    action: 'TEMPLATE', text: 'Apply by today: ' + listing.title + ' at ' + listing.company,
    dates, details: 'Review the employer’s closing time and apply here:\n' + url
  });
}

export function ListingTools({ listing }) {
  const [copy, setCopy] = useState('');
  const url = window.location.origin + pathFor(listing);
  const calendar = calendarLink(listing, url);
  const message = listing.title + ' at ' + listing.company + '\n' + url;
  useEffect(() => {
    const { id, title, company, type, deadline } = listing;
    const items = recent().filter(item => item.id !== id);
    items.unshift({ id, title, company, type, deadline });
    try { localStorage.setItem(key, JSON.stringify(items.slice(0, 6))); }
    catch { /* Browsing still works when storage is disabled. */ }
  }, [listing]);

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(url);
      setCopy('Copied!');
    } catch { setCopy('manual'); }
  }

  return <div className="listing-tools">
    {calendar && <a className="button secondary" href={calendar} target="_blank" rel="noopener noreferrer">
      <CalendarPlus size={17}/> Add deadline to Google Calendar
    </a>}
    <strong>Share this {types[listing.type].toLowerCase()}</strong>
    <div className="share-actions">
      <a href={'https://wa.me/?text=' + encodeURIComponent(message)} target="_blank" rel="noopener noreferrer"><MessageCircle size={16}/>WhatsApp</a>
      <a href={'https://www.linkedin.com/sharing/share-offsite/?url=' + encodeURIComponent(url)} target="_blank" rel="noopener noreferrer"><Linkedin size={16}/>LinkedIn</a>
      <button onClick={copyLink} aria-live="polite"><Copy size={16}/>{copy === 'Copied!' ? copy : 'Copy link'}</button>
    </div>
    {copy === 'manual' && <label>Copy this link manually<input readOnly value={url} onFocus={e => e.target.select()}/></label>}
  </div>;
}
