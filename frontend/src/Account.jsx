import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, BriefcaseBusiness, CircleUserRound, LogOut, Save } from 'lucide-react';
import { Summary, FilterBar } from './Workspace';
import SkillList from './SkillList';
import { api } from './api';

export const applicationStatuses = {
  SAVED: 'Saved', APPLIED: 'Applied', ASSESSMENT: 'Assessment', INTERVIEW: 'Interview',
  OFFER: 'Offer', REJECTED: 'Rejected', WITHDRAWN: 'Withdrawn',
};

export function AuthPage({ mode, onLogin }) {
  const signup = mode === 'signup';
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    const fields = Object.fromEntries(new FormData(event.currentTarget));
    try {
      const result = await api('/auth/' + (signup ? 'signup' : 'login'), { body: fields });
      onLogin(result);
      navigate('/profile');
    } catch (failure) {
      setError(failure.message);
    } finally {
      setBusy(false);
    }
  }

  return <main className="shell standalone account-page">
    <form className="panel login account-form" onSubmit={submit}>
      <span className="tile-icon mint"><CircleUserRound size={23} /></span>
      <h1>{signup ? 'Create your account' : 'Welcome back'}</h1>
      <p>{signup ? 'Save roles and keep your job search organized.' : 'Sign in to see your profile and tracked listings.'}</p>
      {signup && <label>Full name<input name="fullName" autoComplete="name" required maxLength={120} /></label>}
      <label>Email<input name="email" type="email" autoComplete="email" required maxLength={320} /></label>
      <label>Password<input name="password" type="password" autoComplete={signup ? 'new-password' : 'current-password'} required minLength={signup ? 10 : 1} maxLength={100} /></label>
      {signup && <small className="muted">Use at least 10 characters. Email verification is not enabled yet.</small>}
      {error && <p className="error" role="alert">{error}</p>}
      <button className="button primary" disabled={busy}>{busy ? 'Please wait…' : signup ? 'Create account' : 'Sign in'} <ArrowRight size={17} /></button>
      <p className="account-switch">{signup ? 'Already registered?' : 'New to CareerConnect?'} <Link to={signup ? '/login' : '/signup'}>{signup ? 'Sign in' : 'Create an account'}</Link></p>
    </form>
  </main>;
}

export function ProfilePage({ auth, onLogout, onAccount }) {
  const [account, setAccount] = useState(null);
  const [applications, setApplications] = useState([]);
  const [draft, setDraft] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [filter, setFilter] = useState('');
  const [query, setQuery] = useState('');
  const [changing, setChanging] = useState(false);
  const visible = applications.filter(item => (!filter || filter === item.status) &&
    [item.title, item.company, item.location].join(' ').toLowerCase().includes(query.trim().toLowerCase()));
  const count = status => applications.filter(item => item.status === status).length;
  const navigate = useNavigate();

  useEffect(() => {
    if (!auth) { navigate('/login'); return; }
    const controller = new AbortController();
    Promise.all([
      api('/me', { auth: 'Bearer ' + auth.token, signal: controller.signal }),
      api('/me/applications', { auth: 'Bearer ' + auth.token, signal: controller.signal }),
    ]).then(([profile, tracked]) => {
      setAccount(profile);
      setDraft({ fullName: profile.fullName, location: profile.location, headline: profile.headline, bio: profile.bio, skills: profile.skills || '', photoUrl: profile.photoUrl });
      setApplications(tracked);
    }).catch(failure => { if (!controller.signal.aborted) setError(failure.message); });
    return () => controller.abort();
  }, [auth?.token, navigate]);

  async function saveProfile(event) {
    event.preventDefault();
    setBusy(true); setError(''); setNotice('');
    try {
      const saved = await api('/me', { auth: 'Bearer ' + auth.token, body: draft, method: 'PUT' });
      setAccount(saved); setDraft({ fullName: saved.fullName, location: saved.location, headline: saved.headline, bio: saved.bio, skills: saved.skills || '', photoUrl: saved.photoUrl });
      onAccount(saved); setNotice('Profile saved.');
    } catch (failure) { setError(failure.message); }
    finally { setBusy(false); }
  }

  async function updateStatus(listingId, status) {
    setChanging(true);
    setError(''); setNotice('');
    try {
      await api(`/me/applications/${listingId}/status`, { auth: 'Bearer ' + auth.token, body: { status } });
      setNotice('Application status updated.');
      setApplications(rows => rows.map(item => item.listingId === listingId ? { ...item, status } : item));
    } catch (failure) { setError(failure.message); }
    finally { setChanging(false); }
  }

  if (!auth) return null;
  return <main className="shell standalone profile-page">
    <div className="admin-heading profile-heading workspace-banner">
      <div className="profile-identity">
        {account?.photoUrl ? <img className="profile-avatar" src={account.photoUrl} alt="Profile" /> : <span className="profile-avatar avatar-initial">{account?.fullName?.charAt(0)?.toUpperCase() || 'C'}</span>}
        <div><p className="eyebrow">Your CareerConnect account</p><h1>{account?.fullName || 'My profile'}</h1><p>{account?.email}</p></div>
      </div>
      <div className="actions"><Link className="button primary" to="/resume-builder">Build resume <ArrowRight size={16}/></Link><button className="button secondary" onClick={onLogout}><LogOut size={16} /> Sign out</button></div>
    </div>
    {account && <Summary values={['SAVED','APPLIED','INTERVIEW','OFFER'].map((status, i) =>
      [['Saved','Applied','Interviews','Offers'][i], count(status)])}/>}
    {error && <p className="error" role="alert">{error}</p>}{notice && <p className="notice" role="status">{notice}</p>}
    <div className="profile-layout">
      <form className="panel profile-form" onSubmit={saveProfile}>
        <h2>Profile details</h2>
        {draft && <fieldset disabled={busy}>
          <label>Full name<input required maxLength={120} value={draft.fullName} onChange={e => setDraft({ ...draft, fullName: e.target.value })} /></label>
          <label>Headline<input maxLength={180} placeholder="Java developer seeking backend roles" value={draft.headline} onChange={e => setDraft({ ...draft, headline: e.target.value })} /></label>
          <label>Location<input maxLength={240} placeholder="Noida, India" value={draft.location} onChange={e => setDraft({ ...draft, location: e.target.value })} /></label>
          <label>Profile photo URL<input type="url" maxLength={2048} placeholder="https://…" value={draft.photoUrl} onChange={e => setDraft({ ...draft, photoUrl: e.target.value })} /></label>
          <SkillList value={draft.skills} onChange={skills => setDraft({ ...draft, skills })}/>
          <label>About you<textarea rows={5} maxLength={2000} value={draft.bio} onChange={e => setDraft({ ...draft, bio: e.target.value })} /></label>
        </fieldset>}
        <button className="button primary" disabled={busy || !draft}><Save size={16} /> {busy ? 'Saving…' : 'Save profile'}</button>
      </form>
      <section className="panel application-panel">
        <div className="section-heading"><div><h2>My job tracker</h2><p>{applications.length} tracked listing{applications.length === 1 ? '' : 's'}</p></div><BriefcaseBusiness size={21} /></div>
        {applications.length > 0 && <FilterBar label="tracker" options={applicationStatuses} value={filter} change={setFilter} text={query} search={setQuery}/>}
        {!account ? <p role="status">{error ? 'Tracker unavailable' : 'Loading tracker...'}</p> : !applications.length ? <div className="state"><strong>Your tracker is empty</strong><p>Save a listing from its detail page to track your progress.</p><Link className="button secondary" to="/jobs">Explore jobs <ArrowRight size={16} /></Link></div> :
          !visible.length ? <p className="state">No tracked roles match your filters.</p> : <div className="tracked-list">{visible.map(item => <article className="tracked-card" key={item.id}>
            <div className="tracked-title"><div><Link to={`/${item.type === 'INTERNSHIP' ? 'internships' : 'jobs'}/${item.listingId}`}><strong>{item.title}</strong></Link><small>{item.company}{item.location ? ` · ${item.location}` : ''}</small></div><span className="pill" data-status={item.status}>{applicationStatuses[item.status] || item.status}</span></div>
            <div className="tracked-actions"><label>Update status<select disabled={changing} value={item.status} onChange={e => updateStatus(item.listingId, e.target.value)}>{Object.entries(applicationStatuses).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
              {item.applyUrl && <a className="button secondary" href={item.applyUrl} target="_blank" rel="noopener noreferrer">Open application</a>}
            </div>
          </article>)}</div>}
      </section>
    </div>
  </main>;
}
