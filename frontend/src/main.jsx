import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Link, Route, Routes, useLocation, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, ArrowUpRight, BookOpen, ExternalLink, Search } from 'lucide-react';
import { api, listingsPath, types, workplaces } from './api';
import { articles } from './articles';
import Employers, { ReportListing } from './Employers';
import Admin from './Admin';
import Pager from './Pager';
import { AuthPage, ProfilePage } from './Account';
import './style.css';
import { OpportunityCard, OpportunitySwitch, Tracker } from './OpportunityCards';
import { Hero, CompanyStrip, Categories, categories } from './Discover';
import { CareerFooter, CareerHeader, useCareerReveals } from './CareerDesign';
import './career-design.css';
import ResumeMatch from './ResumeMatch.jsx';
import Eligibility, { BatchSelect } from './Eligibility';
import { ListingTools, RecentlyViewed } from './ListingTools';
const Prepare = React.lazy(() => import('./Prepare'));
import ResumeBuilder from './ResumeBuilder';
import './discovery.css';
import { Loading, PrepGrid, Statistics } from './HomeExtras';
import './motion.css';

// Only keep recent public result pages in memory while fetching fresh listings.
const pages = new Map();

function useData(path) {
  const [result, setResult] = useState(null);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    api(path, { signal: controller.signal })
      .then(data => {
        if (controller.signal.aborted) return;
        if (path.startsWith('/jobs?')) {
          pages.delete(path);
          pages.set(path, { data, at: Date.now() });
          if (pages.size > 6) pages.delete(pages.keys().next().value);
        }
        setResult({ path, attempt, data });
      })
      .catch(error => {
        if (!controller.signal.aborted) setResult({ path, attempt, error: error instanceof TypeError ? 'The backend could not be reached. Try again shortly.' : error.message });
      });
    return () => controller.abort();
  }, [path, attempt]);
  const cached = pages.get(path);
  const pending = cached && Date.now() - cached.at < 60000 ? { data: cached.data, refreshing:true } : {};
  return { ...(result?.path === path && result.attempt === attempt ? result : pending), retry: () => setAttempt(value => value + 1) };
}

function PageIntro({ title, description, children }) {
  return <div className="intro">{children}<h1>{title}</h1><p>{description}</p></div>;
}

function SearchBar({ initialTerm = '', onSearch, children }) {
  function submit(event) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    onSearch(fields.get('q').trim(), fields.get('workplace') || '');
  }
  return <form className="search" onSubmit={submit} role="search">
    <Search size={21} aria-hidden="true" />
    <input type="search" aria-label="Search listings" name="q" defaultValue={initialTerm} placeholder="Job title, company, or location" />
    {children}<button className="button primary">Search <ArrowRight size={17} /></button>
  </form>;
}

function ListingResults({ request, limit }) {
  if (request.error) return <div className="state" role="alert"><p>{request.error}</p><button className="button secondary" onClick={request.retry}>Try again</button></div>;
  if (!request.data) return <Loading/>;
  if (!request.data.items.length) return <div className="state"><strong>No listings found</strong><p>Try another search or check back for new listings.</p></div>;
  return <>
    {request.refreshing && <small role="status">Refreshing listings...</small>}
    <div className="listing-grid">{request.data.items.slice(0, limit).map((listing, index) => <OpportunityCard key={listing.id} listing={listing} index={index} />)}</div>
  </>;
}

function ArticleCards() {
  return <div className="article-grid">{articles.map((article, index) => <Link key={article.slug} to={'/blogs/' + article.slug} className="article-card">
    <span className={'tile-icon ' + ['mint', 'lavender', 'peach'][index]}><BookOpen size={20} /></span>
    <small>{article.tag} · {article.time}</small><h3>{article.title}</h3><p>{article.summary}</p><span className="read">Read guide <ArrowUpRight size={16} /></span>
  </Link>)}</div>;
}

function Home() {
  useCareerReveals();
  const jobs = useData(listingsPath('/jobs', { type: 'JOB' }));
  const internships = useData(listingsPath('/jobs', { type: 'INTERNSHIP' }));
  const discovery = useData('/jobs/discovery');
  const [paused, setPaused] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  return <main className={'shell cc-home' + (paused ? ' motion-off' : '')}>
    <Hero job={jobs.data?.items[0]} internship={internships.data?.items[0]} paused={paused} toggle={() => setPaused(!paused)}/>
    <Statistics request={discovery} paused={paused}/>
    <CompanyStrip data={discovery.data} paused={paused}/>
    <OpportunitySwitch jobs={jobs} internships={internships} Results={ListingResults}/>
    <Categories data={discovery.data}/>
    <PrepGrid/>
    <RecentlyViewed />
    <section className="section"><div className="section-heading"><h2>Career advice</h2><Link to="/blogs">Visit the blog <ArrowRight size={17} /></Link></div><ArticleCards /></section>
  </main>;
}

function Browse({ type }) {
  const [params, setParams] = useSearchParams();
  const keyword = params.get('q') || '';
  const workplace = params.get('workplace') || '';
  const page = Math.max(0, Math.min(10000, Number.parseInt(params.get('page') || '0', 10) || 0));
  const batch = params.get('batch') || '';
  const fresher = params.get('fresher') === 'true';
  const filters = { batch, fresher: String(fresher) };
  for (const key of ['city','category','company']) {
    if (params.get(key)) filters[key] = params.get(key);
  }
  const request = useData(listingsPath('/jobs', { type, q: keyword, workplace, ...filters, page }));
  return <main className="shell standalone">
    <PageIntro title={type === 'JOB' ? 'Find your next job' : 'Find an internship'} description={type === 'JOB' ? 'Explore open roles and see what each team is looking for.' : 'Explore opportunities to build experience and put your skills to work.'} />
    <SearchBar key={type + ':' + keyword} initialTerm={keyword} onSearch={(q, selectedWorkplace) => setParams({ q, workplace: selectedWorkplace, ...filters })}>
      <select name="workplace" aria-label="Work arrangement" value={workplace} onChange={event => event.currentTarget.form.requestSubmit()}>
        <option value="">All work arrangements</option>
        {Object.entries(workplaces).filter(([id]) => id !== 'UNSPECIFIED').map(([id, label]) => <option value={id} key={id}>{label}</option>)}
      </select>
    </SearchBar>
    <div className="career-filters">
      {['city','category','company'].map(key => filters[key] && <button className="discovery-chip" key={key} onClick={() => {
        const next = new URLSearchParams(params);
        next.delete(key);
        next.delete('page');
        setParams(next);
      }}>{key === 'category' ? categories.find(([id]) => id === filters[key])?.[1] || filters[key] : filters[key]} &times;</button>)}
      <BatchSelect label="All graduation years" value={batch} onChange={year => setParams({ q: keyword, workplace, ...filters, batch: year })}/>
      <label><input type="checkbox" checked={fresher} onChange={event => setParams({ q: keyword, workplace, ...filters, fresher: String(event.target.checked) })}/> Fresher friendly</label>
      {(batch || fresher) && <button onClick={() => setParams({ q: keyword, workplace, ...filters, batch: '', fresher: 'false' })}>Reset career filters</button>}
    </div>
    {(batch || fresher) && <small>Matches explicit graduation years or entry-level wording in titles and descriptions. Check the full requirements with the employer.</small>}
    <div className="browse-results"><ListingResults request={request} /></div>
    <Pager page={page} hasMore={request.data?.hasMore} onPage={value => setParams({ q: keyword, workplace, ...filters, page: value })} />
    <RecentlyViewed type={type} />
  </main>;
}

function RoleDescription({ text }) {
  const lines = text.split(/\r\n?|\n/).map(line => line.replace(/[\u200b\ufeff]/g, '').trim()).filter(Boolean);
  const heading = /^(?:about (?:us|the (?:company|team|role|position))|(?:key |your )?(?:duties (?:&|and) )?responsibilities|(?:minimum |basic |preferred |required |desired )?(?:qualifications|skills|requirements|experience)|what (?:you.ll do|we offer|you bring|we.re looking for)|benefits|job description|\u4ed5\u4e8b\u5185\u5bb9|\u5fdc\u52df\u8cc7\u683c|\u696d\u52d9\u5185\u5bb9)[:\uff1a]?$/i;
  return <div className="description">{lines.map((line, i) =>
    heading.test(line) ? <h3 key={i}>{line}</h3> : <p key={i}>{line}</p>
  )}</div>;
}

function Detail({ auth }) {
  const { id } = useParams();
  const { pathname } = useLocation();
  const back = pathname.startsWith('/internships') ? '/internships' : '/jobs';
  const request = useData('/jobs/' + encodeURIComponent(id));
  const listing = request.data;
  const matches = useData(listingsPath('/jobs/matches', { id }));
  const [tracking, setTracking] = useState('');
  const [trackingError, setTrackingError] = useState('');
  const tracker = React.useContext(Tracker);
  async function track(status) {
    setTracking(status); setTrackingError('');
    try {
      const bearer = 'Bearer ' + auth.token;
      await api(`/me/applications/${id}`, { auth: bearer, body: {} });
      tracker.add(listing.id);
      if (status === 'APPLIED') await api(`/me/applications/${id}/status`, { auth: bearer, body: { status } });
      setTracking(status === 'APPLIED' ? 'Applied' : 'Saved to your tracker');
    } catch (failure) { setTrackingError(failure.message); }
  }
  return <main className="shell standalone">
    <Link className="back" to={back}><ArrowLeft size={17} /> {back === '/jobs' ? 'Back to jobs' : 'Back to internships'}</Link>
    {request.error ? <div className="state" role="alert">{request.error} <button className="button secondary" onClick={request.retry}>Try again</button></div> :
      !listing ? <Loading label="listing" single/> :
      <article className="detail-main">
        <div className="detail-layout">
          <div>
            <PageIntro title={listing.title} description={listing.company}><span className="pill">{types[listing.type]}</span></PageIntro>
            <dl className="role-facts">
              <div><dt>Location</dt><dd>{listing.location || 'Unspecified'}</dd></div>
              <div><dt>Work arrangement</dt><dd>{workplaces[listing.workplace]}</dd></div>
              {listing.deadline && <div><dt>Apply by</dt><dd>{new Date(listing.deadline + 'T00:00:00').toLocaleDateString()}</dd></div>}
              <div><dt>Source</dt><dd>{({ EMPLOYER: 'Verified employer', LEVER: 'Lever', GREENHOUSE: 'Greenhouse', MANUAL: 'CareerConnect', SMARTRECRUITERS: 'SmartRecruiters', ASHBY: 'Ashby', RECRUITEE: 'Recruitee' })[listing.source] || listing.source}</dd></div>
            </dl>
          </div>
          <aside className="detail-aside">
            {listing.applyUrl && <a className="button primary" href={listing.applyUrl} target="_blank" rel="noopener noreferrer">Apply on employer site <ExternalLink size={17} /></a>}
            {auth ? <div className="track-actions">
              <button className="button secondary" onClick={() => track('SAVED')}>Save to my tracker</button>
              <button className="button secondary" onClick={() => track('APPLIED')}>Mark as applied</button>
              {tracking && <p className="notice" role="status">{tracking}</p>}
              {trackingError && <p className="error" role="alert">{trackingError}</p>}
            </div> : <p className="track-hint"><Link to="/login">Sign in</Link> to save this listing and track your application.</p>}
          </aside>
        </div>
        <ListingTools key={listing.id} listing={listing}/>
        <div className="role-checks">
          <ResumeMatch key={listing.id + '-match'} listing={listing}/>
          {matches.data?.criteria && <Eligibility key={'check-' + id} listing={listing} criteria={matches.data.criteria}/>}
          {matches.error && <button className="button secondary" onClick={matches.retry}>Retry eligibility and similar roles</button>}
        </div>
        <h2>About the role</h2>
        <RoleDescription text={listing.description || ''}/>
        <ReportListing key={listing.id} auth={auth} id={listing.id}/>
      </article>}
    {listing && !!matches.data?.similar?.length && <section className="section">
      <div className="section-heading"><h2>Similar {listing.type === 'JOB' ? 'jobs' : 'internships'}</h2></div>
      <ListingResults request={{ data: { items: matches.data.similar } }}/>
    </section>}
  </main>;
}

function Blog() {
  return <main className="shell standalone"><PageIntro title="Career advice" description="Practical guides for finding work, preparing for interviews, and starting your career." /><ArticleCards /></main>;
}

function Article() {
  const { slug } = useParams();
  const article = articles.find(item => item.slug === slug);
  if (!article) return <Missing />;
  return <main className="shell standalone">
    <Link className="back" to="/blogs"><ArrowLeft size={17} /> Back to the blog</Link>
    <article className="reading">
      <PageIntro title={article.title} description={article.summary}><span className="pill">{article.tag} · {article.time}</span></PageIntro>
      {article.sections.map(([title, copy]) => <section key={title}><h2>{title}</h2><p>{copy}</p></section>)}
    </article>
  </main>;
}

function Missing() {
  return <main className="shell standalone"><PageIntro title="Page unavailable" description="Check the address or return to the home page." /><Link className="button primary" to="/">Go home <ArrowRight size={17} /></Link></main>;
}

function TrackerProvider({ auth, children }) {
  const [ids, setIds] = useState([]);
  useEffect(() => {
    if (!auth) return;
    const controller = new AbortController();
    api('/me/applications', { auth: 'Bearer ' + auth.token, signal: controller.signal })
      .then(rows => setIds(existing => [...new Set([...existing, ...rows.map(row => row.listingId)])]))
      .catch(() => {});
    return () => controller.abort();
  }, [auth]);
  return <Tracker.Provider value={auth && { token: auth.token, ids, add: id => setIds(old => [...new Set([...old,id])]) }}>
    {children}
  </Tracker.Provider>;
}

function useButtonMotion() {
  useEffect(() => {
    const enabled = window.matchMedia('(hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference)');
    let active;
    function reset() {
      active?.style.removeProperty('--nudge');
      active = null;
    }
    function move(event) {
      const button = event.target.closest?.('button.primary, a.button.primary');
      if (active !== button) reset();
      if (!enabled.matches || !button || button.disabled || button.closest('.motion-off')) return;
      active = button;
      const rect = button.getBoundingClientRect();
      const x = ((event.clientX - rect.left) / rect.width - .5) * 5;
      button.style.setProperty('--nudge', x + 'px');
    }
    document.addEventListener('pointermove', move);
    document.addEventListener('pointerleave', reset);
    return () => {
      document.removeEventListener('pointermove', move);
      document.removeEventListener('pointerleave', reset);
      reset();
    };
  }, []);
}

function App() {
  useButtonMotion();
  const [auth, setAuth] = useState(() => {
    try { return JSON.parse(sessionStorage.getItem('careerconnect.account') || 'null'); }
    catch { return null; }
  });
  function login(result) {
    const next = { token: result.token, account: result.account };
    sessionStorage.setItem('careerconnect.account', JSON.stringify(next));
    setAuth(next);
  }
  function logout() {
    sessionStorage.removeItem('careerconnect.account');
    setAuth(null);
  }
  function updateAccount(account) {
    if (!auth) return;
    const next = { ...auth, account };
    sessionStorage.setItem('careerconnect.account', JSON.stringify(next));
    setAuth(next);
  }
  const { pathname, search } = useLocation();
  React.useLayoutEffect(() => {
    const page = document.querySelector('#root > main');
    if (page && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      page.animate([{ opacity: .55, transform:'translateY(7px)' }, { opacity:1, transform:'none' }],
        { duration:240, easing:'ease-out' });
    }
  }, [pathname]);
  useEffect(() => { window.scrollTo({ top: 0, behavior: 'instant' }); }, [pathname, search]);
  return <TrackerProvider auth={auth} key={auth?.account?.id}><div className="reading-meter" aria-hidden="true"/><CareerHeader accountPath={auth ? "/profile" : "/login"} accountLabel={auth ? "My profile" : "Sign in"} /><Routes>
    <Route path="/" element={<Home />} /><Route path="/jobs" element={<Browse type="JOB" />} /><Route path="/internships" element={<Browse type="INTERNSHIP" />} />
    <Route path="/jobs/:id" element={<Detail auth={auth} />} /><Route path="/internships/:id" element={<Detail auth={auth} />} />
    <Route path="/resume-builder" element={<ResumeBuilder auth={auth} />} />
    <Route path="/prepare" element={<React.Suspense fallback={<main className="shell standalone"><Loading label="preparation tools" single/></main>}><Prepare /></React.Suspense>} />
    <Route path="/blogs" element={<Blog />} /><Route path="/blogs/:slug" element={<Article />} />
    <Route path="/login" element={<AuthPage mode="login" onLogin={login} />} /><Route path="/signup" element={<AuthPage mode="signup" onLogin={login} />} />
    <Route path="/profile" element={<ProfilePage auth={auth} onLogout={logout} onAccount={updateAccount} />} />
    <Route path="/employers" element={<Employers/>} />
    <Route path="/admin/*" element={<Admin />} /><Route path="*" element={<Missing />} />
  </Routes><CareerFooter /></TrackerProvider>;
}

createRoot(document.getElementById('root')).render(<BrowserRouter><App /></BrowserRouter>);
