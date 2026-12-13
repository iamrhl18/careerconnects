import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Sparkles, BadgeCheck } from 'lucide-react';
import { api, types, workplaces } from './api';
import './employers.css';
import { Summary, FilterBar } from './Workspace';

const session = 'careerconnect.employer';
const profileFields = [
  ['company','Company name',180], ['website','Company website',500,'url'],
  ['contact','Contact name',120], ['designation','Designation',120],
  ['phone','Phone',30,'tel'], ['location','Company location',240],
  ['industry','Industry',120], ['size','Employee count or range',50],
  ['about','About the company',3000,'textarea'], ['linkedin','LinkedIn company URL',500,'url',true],
  ['logo','Logo URL',500,'url',true], ['registration','GST or CIN',80,'text',true]
];
const jobFields = [
  ['title','Job title',240], ['location','Job location',240],
  ['skills','Required skills',600], ['experience','Experience required',180],
  ['eligibility','Eligibility',500,'text',true], ['batch','Graduation batches',120,'text',true],
  ['pay','Salary or stipend',180,'text',true], ['deadline','Application deadline',10,'date'],
  ['applyUrl','Company application URL',2048,'url']
];

function Fields({ fields, values, update }) {
  return fields.map(([key,label,limit,type='text',optional]) => {
    const Control = type === 'textarea' ? 'textarea' : 'input';
    return <label key={key} className={type === 'textarea' ? 'emp-wide' : ''}>{label}{optional && ' (optional)'}
      <Control type={type} name={key} value={values[key] || ''} required={!optional} maxLength={limit}
        placeholder={type === 'url' ? 'https://…' : undefined}
        onChange={e => update({ ...values, [key]: e.target.value })}/>
    </label>;
  });
}

function Auth({ login }) {
  const [signup, setSignup] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit(event) {
    event.preventDefault();
    setBusy(true); setError('');
    try {
      const body = Object.fromEntries(new FormData(event.currentTarget));
      const { token } = await api('/auth/employer/' + (signup ? 'signup' : 'login'), { body });
      login(token);
    } catch (e) { setError(e.message); }
    finally { setBusy(false); }
  }
  return <div className="emp-intro">
    <div><p className="eyebrow">For employers</p><h1>Hire through CareerConnect</h1>
      <p>Post jobs and internships with your company’s verified profile.</p>
      <ol><li>Register with a company email.</li><li>Submit company details for admin review.</li>
        <li>Once approved, publish roles with a link to your careers site.</li></ol>
    </div>
    <form className="panel" onSubmit={submit}>
      <h2>{signup ? 'Register as an employer' : 'Employer sign-in'}</h2>
      <label>Work email<input name="email" type="email" autoComplete="username" required maxLength={320}/></label>
      <label>Password<input name="password" type="password" autoComplete={signup ? 'new-password' : 'current-password'} minLength={10} maxLength={72} required/></label>
      {signup && <small>At least 10 characters. Use a work email matching your website domain.</small>}
      {error && <p className="error" role="alert">{error}</p>}
      <button className="button primary" disabled={busy}>{signup ? 'Create employer account' : 'Sign in as employer'}</button>
      <button className="button secondary" type="button" disabled={busy} onClick={() => { setSignup(!signup); setError(''); }}>
        {signup ? 'Already registered? Sign in' : 'Register as employer'}
      </button>
    </form>
  </div>;
}

function Position({ post, auth, submit, cancel, busy }) {
  const [job, update] = useState(post.job || { type:'JOB', workplace:'ONSITE' });
  const [generating, setGenerating] = useState(false);
  const [draft, setDraft] = useState('');
  const [notice, setNotice] = useState('');
  async function generate() {
    setGenerating(true); setDraft(''); setNotice('');
    const { title, type, location, skills, experience, eligibility, workplace } = job;
    try {
      const result = await api('/employer/description', { auth, body: { title, type, location, skills, experience, eligibility, workplace } });
      setDraft(result.description);
    } catch (e) { setNotice(e.status === 429 ? 'Please wait a minute before generating again.' : 'AI unavailable. Use the template or write the description manually.'); }
    finally { setGenerating(false); }
  }
  return <form className="panel" onSubmit={event => {
    event.preventDefault();
    submit('/employer/jobs' + (post.id ? '?jobId=' + post.id : ''), job);
  }}>
    <h2>{post.id ? 'Edit and publish' : 'New opportunity'}</h2>
    <p>Use an HTTPS application link on your company domain or a subdomain. Applications go directly to your website.</p>
    <fieldset className="emp-fields" disabled={busy || generating}>
      {[['type','Listing type',types],['workplace','Work arrangement',workplaces]].map(([name,label,options]) =>
        <label key={name}>{label}<select value={job[name]} onChange={e => update({...job,[name]:e.target.value})}>
          {Object.entries(options).map(([k,v]) => <option key={k} value={k}>{v}</option>)}
        </select></label>)}
      <Fields fields={jobFields} values={job} update={update}/>
      <div className="emp-wide">
        <div className="emp-row">
          <button type="button" className="button secondary" disabled={!job.title?.trim() || !job.skills?.trim()} onClick={generate}>
            <Sparkles size={16}/>{generating ? 'Drafting…' : 'Draft with AI'}
          </button>
          <button type="button" className="button secondary" disabled={!job.title?.trim() || !job.skills?.trim()} onClick={() => {
            setNotice('');
            setDraft('We are hiring for ' + job.title + (job.location ? ' in ' + job.location : '') + '.\n\nResponsibilities\n• Apply ' + job.skills + ' to day-to-day work.\n• Collaborate with the team and document outcomes.');
          }}>Use template</button>
        </div>
        <small>Enter a title and skills first. AI sends company name, role, skills, location, work arrangement, experience and eligibility to Groq. Check every suggestion before using it.</small>
        {notice && <p role="status">{notice}</p>}
        {draft && <div className="emp-draft">
          <label>Suggested description<textarea value={draft} onChange={e => setDraft(e.target.value)}/></label>
          <div className="emp-row">
            <button type="button" className="button secondary" onClick={() => { update({...job,description:draft}); setDraft(''); }}>Use this draft</button>
            <button type="button" className="button secondary" onClick={() => setDraft('')}>Dismiss</button>
          </div>
        </div>}
      </div>
      <label className="emp-wide">Job description<textarea value={job.description || ''} maxLength={20000} required
        onChange={e => update({...job,description:e.target.value})}/></label>
    </fieldset>
    <small>Skills, experience, eligibility, batches and pay are added below the description automatically.</small>
    <div className="emp-row"><button className="button primary" disabled={busy || generating || !!draft}>Publish listing</button>
      <button type="button" className="button secondary" disabled={busy} onClick={cancel}>Cancel</button></div>
  </form>;
}

export default function Employers() {
  const [token, setToken] = useState(() => sessionStorage.getItem(session));
  const [data, setData] = useState(null);
  const [profile, setProfile] = useState(null);
  const [filter, setFilter] = useState('');
  const [query, setQuery] = useState('');
  const [post, setPost] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const auth = 'Bearer ' + token;
  function login(value) {
    if (value) sessionStorage.setItem(session,value);
    else sessionStorage.removeItem(session);
    setToken(value); setData(null); setProfile(null); setPost(null); setError(''); setNotice('');
  }
  async function refresh() {
    setError('');
    const result = await api('/employer/dashboard', { auth });
    setData(result);
    setProfile(result.employer.status === 'DRAFT' ? {} : null);
    setPost(null);
  }
  useEffect(() => { if (token) refresh().catch(e => setError(e.message)); }, [token]);
  async function submit(path, body, method = 'POST') {
    setBusy(true); setError(''); setNotice('');
    try {
      await api(path, { auth, body, method });
      setPost(null); setProfile(null); setFilter(''); setQuery('');
      setNotice(method === 'PUT' ? 'Profile submitted for review.' : 'Listing updated.');
      await refresh();
    } catch (e) { setError(e.message); }
    finally { setBusy(false); }
  }
  if (!token) return <main className="shell standalone emp"><Auth login={login}/></main>;
  const account = data?.employer;
  const jobs = data?.jobs || [];
  const visible = jobs.filter(row => (!filter || row.status === filter) &&
    [row.job.title, row.job.location, row.job.skills].join(' ').toLowerCase().includes(query.trim().toLowerCase()));
  const approved = account?.status === 'APPROVED';
  const cancel = () => { setProfile(null); setPost(null); setError(''); };
  return <main className="shell standalone emp">
    <div className="workspace-banner">
      <div><p className="eyebrow">Employer workspace</p>
        <h1>{account?.profile.company || 'Employer dashboard'}</h1>
        {account && <p>{account.email} &middot; <strong>{account.status}</strong></p>}
      </div>
      <button className="button secondary" disabled={busy} onClick={() => login(null)}>Employer sign out</button>
    </div>
    {notice && <p className="notice" role="status">{notice}</p>}
    {account && (profile ? <form className="panel" onSubmit={event => {
      event.preventDefault();
      if (!approved || window.confirm('Submit for another review? All published listings will close until you republish them after approval.'))
        submit('/employer/profile',profile,'PUT');
    }}>
      <h2>Company profile</h2>
      <p>Enter the main company website matching your work email. An admin will review the details before you can post.</p>
      <fieldset className="emp-fields" disabled={busy}><Fields fields={profileFields} values={profile} update={setProfile}/></fieldset>
      {approved && <strong>Submitting changes closes your listings and requires new approval.</strong>}
      <div className="emp-row"><button className="button primary" disabled={busy}>Submit for verification</button>
        {account.status !== 'DRAFT' && <button className="button secondary" type="button" onClick={cancel}>Cancel</button>}
      </div>
    </form> : post ? <Position {...{post,auth,submit,busy,cancel}}/> : <>
      <section className="panel employer-controls">
        {approved ? <h2><BadgeCheck size={22}/> Approved employer</h2> : <h2>{{PENDING:'Awaiting admin review',REJECTED:'Changes requested',SUSPENDED:'Posting suspended'}[account.status]}</h2>}
        {account.reason && <p>{account.reason}</p>}
        {!approved && <p>Posting is disabled until admin approval. Check back here for updates.</p>}
        <div className="emp-row">
          {approved && <button className="button primary" onClick={() => { setNotice(''); setPost({}); }}>Post a job or internship</button>}
          {account.status !== 'SUSPENDED' && <button className="button secondary" onClick={() => { setNotice(''); setProfile(account.profile); }}>Edit company profile</button>}
          <button className="button secondary" onClick={() => refresh().catch(e => setError(e.message))}>Refresh status</button>
        </div>
      </section>
      {(approved || jobs.length > 0) && <>
        <Summary values={[['All',jobs.length],...['Active','Closed','Expired'].map(status => [status,jobs.filter(row => row.status === status).length])]}/>
        <h2>Your listings ({jobs.length})</h2>
        {jobs.length > 0 && <FilterBar label="your listings" options={{Active:'Active',Closed:'Closed',Expired:'Expired'}} value={filter} change={setFilter} text={query} search={setQuery}/>}
        {!visible.length && <div className="state">{jobs.length ? 'No listings match these filters.' : 'Post your first opportunity to get started.'}</div>}
      </>}
      {visible.map(row => <article className="panel employer-job" key={row.id}>
        <div className="emp-row"><h3>{row.job.title}</h3><span className="pill" data-status={row.status}>{row.status}</span></div>
        <p>{types[row.job.type]} · {row.job.location} · Apply by {row.job.deadline}</p>
        {approved && <div className="emp-row">
          {row.status === 'Active' && <Link className="button primary" to={(row.job.type === 'JOB' ? '/jobs/' : '/internships/') + row.id}>View listing</Link>}
          <button className="button secondary" disabled={busy} onClick={() => { setPost(row); setNotice(''); }}>Edit and publish</button>
          {row.status === 'Active' && <button className="button secondary" disabled={busy} onClick={() => {
            if (window.confirm('Close this listing?')) submit('/employer/jobs/' + row.id + '/close',{});
          }}>Close listing</button>}
          <button className="button secondary" disabled={busy} onClick={() => {
            if (window.confirm('Remove this listing from your dashboard and public search?')) submit('/employer/jobs/' + row.id + '/delete',{});
          }}>Delete</button>
        </div>}
      </article>)}
    </>)}
    {!account && !error && <p>Loading dashboard…</p>}
    {error && <p role="alert" className="error">{error}</p>}
  </main>;
}

export function EmployerReview({ auth }) {
  const [filter, setFilter] = useState('');
  const [query, setQuery] = useState('');
  const [accounts, setAccounts] = useState([]);
  const visible = accounts.filter(e => (!filter || e.status === filter) &&
    [e.profile.company, e.email, e.id].join(' ').toLowerCase().includes(query.trim().toLowerCase()));
  const [reports, setReports] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function load(path, body) {
    setBusy(true); setError('');
    try {
      if (path) await api(path, { auth, body });
      const [people, issues] = await Promise.all([api('/admin/employers',{auth}),api('/admin/reports',{auth})]);
      setAccounts(people); setReports(issues);
    } catch (e) { setError(e.message); }
    finally { setBusy(false); }
  }
  useEffect(() => { load(); }, []);
  function decide(e, status) {
    const negative = ['REJECTED','SUSPENDED'].includes(status);
    const reason = negative ? window.prompt('Reason shown to the employer')?.trim() : '';
    if (negative && !reason) return;
    if (!window.confirm(status + ' · ' + e.profile.company + '?')) return;
    load('/admin/employers/' + e.id, {status,reason,revision:e.revision});
  }
  return <main className="shell standalone emp">
    <div className="emp-row"><Link to="/admin">← Manage listings</Link>
      <button className="button secondary" disabled={busy} onClick={() => load()}>Refresh</button></div>
    <div className="workspace-banner"><div><p className="eyebrow">Administration</p><h1>Employer reviews</h1></div>
      <strong>{accounts.filter(e => e.status === 'PENDING').length} pending</strong></div>
    {error && <p className="error" role="alert">{error}</p>}
    <h2>Reports ({reports.length})</h2>
    {reports.map(r => <article key={r.listing_id + '-' + r.user_id} className="panel">
      <strong>{r.title} · {r.company} · Listing #{r.listing_id} {r.employer_id && '· Employer #' + r.employer_id}</strong>
      <p>{r.reason}</p>
      <div className="emp-row">
        {!r.hidden && !r.closed && <Link className="button secondary" target="_blank" rel="noopener" to={(r.type === 'JOB' ? '/jobs/' : '/internships/') + r.listing_id}>View listing</Link>}
        <button className="button secondary" disabled={busy} onClick={() => load('/admin/reports/' + r.listing_id + '/' + r.user_id,{})}>Resolve report</button>
      </div>
    </article>)}
    <h2>Companies ({accounts.length})</h2>
    <p>Verify the recruiter independently using official company contact details. Email ownership is not confirmed automatically.</p>
    <FilterBar label="companies" options={{PENDING:'Pending',APPROVED:'Approved',REJECTED:'Rejected',SUSPENDED:'Suspended'}} value={filter} change={setFilter} text={query} search={setQuery}/>
    {!visible.length && !busy && <p>No matching companies.</p>}
    {visible.map(e => <details className="panel" key={e.id + '-' + e.revision}>
      <summary>#{e.id} · {e.profile.company} · {e.status}{e.duplicates > 0 && ' · Possible duplicate'}</summary>
      <p>{e.email}</p>
      {e.reason && <p>{e.reason}</p>}
      <dl className="emp-fields">{profileFields.map(([key,label]) => e.profile[key] &&
        <div key={key}><dt>{label}</dt><dd>{e.profile[key]}</dd></div>)}</dl>
      <div className="emp-row">
        {e.status === 'PENDING' && <>
          <button className="button primary" disabled={busy} onClick={() => decide(e,'APPROVED')}>Approve</button>
          <button className="button secondary" disabled={busy} onClick={() => decide(e,'REJECTED')}>Reject</button>
        </>}
        {['PENDING','APPROVED'].includes(e.status) && <button className="button secondary" disabled={busy} onClick={() => decide(e,'SUSPENDED')}>Suspend and close listings</button>}
        {e.status === 'SUSPENDED' && <button className="button secondary" disabled={busy} onClick={() => decide(e,'PENDING')}>Return to review</button>}
      </div>
    </details>)}
  </main>;
}

export function ReportListing({ auth, id }) {
  const [message,setMessage] = useState('');
  async function report() {
    const reason = window.prompt('What looks suspicious about this listing?')?.trim();
    if (!reason) return;
    try {
      await api('/me/report/' + id, { auth:'Bearer ' + auth.token, body:{reason} });
      setMessage('Reported to the admin.');
    } catch (e) { setMessage(e.message); }
  }
  return <div className="emp-report">{auth ? <button onClick={report}>Report listing</button> : <Link to="/login">Sign in to report a listing</Link>}
    <span role="status">{message}</span></div>;
}
