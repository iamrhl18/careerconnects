import React, { useEffect, useState } from 'react';
import { Link, Route, Routes, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, LockKeyhole, Plus, RefreshCw, Sparkles, Trash2 } from 'lucide-react';
import { api, listingsPath, types, workplaces } from './api';
import { EmployerReview } from './Employers';
import { Summary, sourceNames } from './Workspace';
import Pager from './Pager';

const initialDraft = {
  title: '', company: '', location: '', type: 'JOB', workplace: 'UNSPECIFIED', description: '', applyUrl: '', deadline: '',
};

function Login({ onLogin }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const { username, password } = Object.fromEntries(new FormData(event.currentTarget));
      const credentials = new TextEncoder().encode(username + ':' + password);
      const auth = 'Basic ' + btoa(Array.from(credentials, byte => String.fromCharCode(byte)).join(''));
      await api('/admin/stats', { auth });
      onLogin(auth);
    } catch (failure) {
      setError(failure.message);
    } finally {
      setBusy(false);
    }
  }
  return <main className="shell standalone">
    <form className="panel login" onSubmit={submit}>
      <span className="tile-icon mint"><LockKeyhole size={22} /></span><h1>Admin sign-in</h1>
      <label>Username<input name="username" autoComplete="username" required /></label>
      <label>Password<input name="password" type="password" autoComplete="current-password" required /></label>
      {error && <p className="error" role="alert">{error}</p>}
      <button className="button primary" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'} <ArrowRight size={17} /></button>
    </form>
  </main>;
}

function Dashboard({ auth, onLogout }) {
  const [stats, setStats] = useState({});
  const [rows, setRows] = useState(null);
  const [page, setPage] = useState(0);
  const [old, setOld] = useState(false);
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState(new Set());
  const [refresh, setRefresh] = useState(0);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [sync, setSync] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    const options = { auth, signal: controller.signal };
    Promise.all([api('/admin/stats', options), api(listingsPath('/admin/jobs', { page, old, q: query }), options)])
      .then(([totals, results]) => {
        if (controller.signal.aborted) return;
        if (!results.items.length && page) setPage(value => Math.max(0, value - 1));
        setStats(totals);
        setRows(results);
      })
      .catch(failure => { if (!controller.signal.aborted) setError(failure.message); });
    return () => controller.abort();
  }, [auth, page, old, query, refresh]);

  useEffect(() => {
    const controller = new AbortController();
    let timer;
    async function poll(wasRunning = false) {
      try {
        const result = await api('/admin/sync', { auth, signal: controller.signal });
        if (controller.signal.aborted) return;
        setSync(result);
        if (result.running) timer = setTimeout(() => poll(true), 1500);
        else if (wasRunning) setRefresh(value => value + 1);
      } catch (failure) {
        if (!controller.signal.aborted) {
          setError(failure.message);
          if (wasRunning && failure.status !== 401) timer = setTimeout(() => poll(true), 3500);
        }
      }
    }
    poll();
    return () => { controller.abort(); clearTimeout(timer); };
  }, [auth, refresh]);

  async function startSync() {
    setBusy(true);
    setError('');
    setNotice('');
    try {
      setSync(await api('/admin/sync', { auth, body: {} }));
      setRefresh(value => value + 1);
    } catch (failure) {
      setError(failure.message);
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!window.confirm(`Remove ${selected.size} selected listing(s)? Imported listings will stay suppressed on future syncs.`)) return;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const result = await api('/admin/jobs/delete', { auth, body: { ids: [...selected] } });
      setSelected(new Set());
      setNotice(`Removed ${result.removed} listing(s).`);
      setRefresh(value => value + 1);
    } catch (failure) {
      setError(failure.message);
    } finally {
      setBusy(false);
    }
  }

  function updateFilters(change) {
    setRows(null);
    setSelected(new Set());
    change();
  }

  function toggle(id) {
    setSelected(previous => {
      const next = new Set(previous);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  const allSelected = Boolean(rows?.items.length && rows.items.every(row => selected.has(row.id)));
  return <main className="shell standalone admin-main">
    <div className="admin-heading workspace-banner"><div><p className="eyebrow">Administration</p><h1>Manage listings</h1><p>Review listings, import from employer boards, and publish new roles.</p></div>
      <Link className="button secondary" to="/admin/employers">Employers and reports</Link>
      <button className="button secondary" onClick={onLogout}>Sign out</button></div>
    <Summary values={Object.entries({total:'Total listings',jobs:'Jobs',internships:'Internships',old:'Old or closed'})
      .map(([key,label]) => [key,stats[key],label])}/>
    {error && <p className="error" role="alert">{error}</p>}{notice && <p className="notice" role="status">{notice}</p>}
    <section className="panel dashboard">
      <div className="toolbar"><h2>Listings</h2><div className="actions">
        <button className="button secondary" onClick={startSync} disabled={busy || sync?.running}><RefreshCw size={17} className={sync?.running ? 'spin' : ''} /> {sync?.running ? 'Syncing…' : 'Sync boards'}</button>
        <Link className="button primary" to="/admin/new"><Plus size={17} /> Add listing</Link>
      </div></div>
      {sync?.boards.length > 0 && <div className="sync-status" role="status">
        <strong>{sync.message}</strong>
        <ul>{sync.boards.map(board => <li key={board.source + board.company}>{board.company} ({sourceNames[board.source] || board.source}) — {board.error || `${board.processed} listings processed`}</li>)}</ul>
      </div>}
      <div className="filters">
        <input type="search" aria-label="Filter listings" placeholder="Search listings" value={query} onChange={event => updateFilters(() => { setPage(0); setQuery(event.target.value); })} />
        <label className="checkbox"><input type="checkbox" checked={old} onChange={event => updateFilters(() => { setPage(0); setOld(event.target.checked); })} /> Old or closed only</label>
        <button className="button danger" onClick={remove} disabled={busy || !selected.size}><Trash2 size={16} /> Delete selected ({selected.size})</button>
      </div>
      <div className="table-wrap">
        <table><thead><tr><th><input type="checkbox" aria-label="Select all listings on this page" checked={allSelected} disabled={!rows?.items.length} onChange={() => setSelected(allSelected ? new Set() : new Set(rows.items.map(row => row.id)))} /></th><th>Role</th><th>Type</th><th>Source</th><th>Listed</th><th>Status</th></tr></thead>
          <tbody>{rows?.items.map(row => <tr key={row.id}>
            <td><input type="checkbox" aria-label={`Select ${row.title} at ${row.company}`} checked={selected.has(row.id)} onChange={() => toggle(row.id)} /></td>
            <td><strong>{row.title}</strong><small>{row.company}</small></td><td data-label="Type">{types[row.type]}</td>
            <td data-label="Source">{row.source === 'MANUAL' ? 'Manual' : sourceNames[row.source] || row.source}</td>
            <td data-label="Listed">{new Date(row.listedAt).toLocaleDateString()}</td><td data-label="Status"><span className={'pill ' + (row.old ? 'outdated' : '')}>{row.old ? 'Old / closed' : 'Current'}</span></td>
          </tr>)}</tbody>
        </table>
        {!rows && <div className="state" role="status">{error ? 'Listings could not be loaded.' : 'Loading listings…'}</div>}
        {rows && !rows.items.length && <div className="state">No matching listings.</div>}
      </div>
      <Pager page={page} hasMore={rows?.hasMore} onPage={value => updateFilters(() => setPage(value))} />
    </section>
  </main>;
}

function ListingForm({ auth }) {
  const [draft, setDraft] = useState(initialDraft);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const navigate = useNavigate();

  async function extract() {
    if (Object.keys(initialDraft).some(key => draft[key] !== initialDraft[key]) && !window.confirm('Replace the current form fields with an AI draft?')) return;
    setBusy('extract');
    setError('');
    setMessage('');
    try {
      const result = await api('/admin/extract', { auth, body: { text } });
      const form = Object.fromEntries(Object.entries(initialDraft).map(([key, value]) => [key, typeof result[key] === 'string' ? result[key] : value]));
      if (!Object.hasOwn(types, form.type)) form.type = 'JOB';
      if (!Object.hasOwn(workplaces, form.workplace)) form.workplace = 'UNSPECIFIED';
      setDraft(form);
      setMessage('Draft filled. Review the details and complete any missing fields before publishing.');
    } catch (failure) {
      setError(failure.message);
    } finally {
      setBusy('');
    }
  }

  async function publish(event) {
    event.preventDefault();
    setBusy('publish');
    setError('');
    setMessage('');
    try {
      await api('/admin/jobs', { auth, body: draft });
      navigate('/admin');
    } catch (failure) {
      setError(failure.message);
    } finally {
      setBusy('');
    }
  }

  const input = key => ({ value: draft[key], onChange: event => setDraft(previous => ({ ...previous, [key]: event.target.value })) });
  return <main className="shell standalone admin-main">
    <Link className="back" to="/admin"><ArrowLeft size={17} /> Back to listings</Link>
    <div className="admin-heading workspace-banner"><div><p className="eyebrow">Administration</p><h1>Add a listing</h1><p>Paste a job post to prefill the form, or enter the details yourself.</p></div></div>
    <div className="form-layout">
      <section className="panel assistant-panel">
        <span className="tile-icon lavender"><Sparkles size={22} /></span>
        <h2>Fill with AI</h2>
        <label>Original job post<textarea rows={10} maxLength={20000} value={text} onChange={event => setText(event.target.value)} placeholder="Paste the original job or internship announcement here…" disabled={!!busy} /></label>
        <p className="muted">The pasted text is sent to Groq for extraction.</p>
        <button className="button primary" type="button" disabled={!text.trim() || !!busy} onClick={extract}><Sparkles size={16} /> {busy === 'extract' ? 'Extracting…' : 'Fill form'}</button>
      </section>
      <form className="panel listing-form" onSubmit={publish}>
        <h2>Listing details</h2>
        {error && <p className="error" role="alert">{error}</p>}{message && <p className="notice" role="status">{message}</p>}
        <fieldset disabled={!!busy}>
          <label>Job title<input {...input('title')} required maxLength={240} /></label>
          <label>Company<input {...input('company')} required maxLength={180} /></label>
          <label>Location<input {...input('location')} maxLength={240} /></label>
          <label>Deadline<input type="date" {...input('deadline')} /></label>
          <label>Listing type<select {...input('type')}>{Object.entries(types).map(([key, name]) => <option value={key} key={key}>{name}</option>)}</select></label>
          <label>Work arrangement<select {...input('workplace')}>{Object.entries(workplaces).map(([key, name]) => <option value={key} key={key}>{name}</option>)}</select></label>
          <label className="wide">Application URL<input type="url" {...input('applyUrl')} placeholder="https://…" maxLength={2048} /></label>
          <label className="wide">Description<textarea rows={9} {...input('description')} required maxLength={100000} /></label>
        </fieldset>
        <button className="button primary" disabled={!!busy}>{busy === 'publish' ? 'Publishing…' : 'Publish listing'} <ArrowRight size={17} /></button>
      </form>
    </div>
  </main>;
}

export default function Admin() {
  const [auth, setAuth] = useState('');
  if (!auth) return <Login onLogin={setAuth} />;
  return <Routes>
    <Route index element={<Dashboard auth={auth} onLogout={() => setAuth('')} />} />
    <Route path="employers" element={<EmployerReview auth={auth}/>} />
    <Route path="new" element={<ListingForm auth={auth} />} />
    <Route path="*" element={<main className="shell standalone"><Link to="/admin">Back to listings</Link></main>} />
  </Routes>;
}
