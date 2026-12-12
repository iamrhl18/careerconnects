import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Link, NavLink, Route, Routes, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowDownRight, ArrowLeft, ArrowRight, ArrowUpRight, BookOpen, BriefcaseBusiness, ExternalLink, GraduationCap, MapPin, Menu, Search, X } from 'lucide-react';
import { api, listingsPath, types, workplaces } from './api';
import { articles } from './articles';
import Admin from './Admin';
import Pager from './Pager';
import { AuthPage, ProfilePage } from './Account';
import './style.css';

function useData(path) {
  const [result, setResult] = useState(null);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    api(path, { signal: controller.signal })
      .then(data => setResult({ path, attempt, data }))
      .catch(error => {
        if (!controller.signal.aborted) setResult({ path, attempt, error: error instanceof TypeError ? 'The backend could not be reached. Try again shortly.' : error.message });
      });
    return () => controller.abort();
  }, [path, attempt]);
  return { ...(result?.path === path && result.attempt === attempt ? result : {}), retry: () => setAttempt(value => value + 1) };
}

function Brand() {
  return <Link className="brand" to="/" aria-label="CareerConnect home">
    <span className="brand-mark"><img src="/logo.webp" alt="" /></span>
    <span>Career<span className="brand-connect">Connect</span></span>
  </Link>;
}

function Header({ auth }) {
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  useEffect(() => setOpen(false), [pathname]);
  return <header className="header"><div className="shell header-inner">
    <Brand />
    <button type="button" className="icon-button mobile-menu" aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open} onClick={() => setOpen(!open)}>{open ? <X /> : <Menu />}</button>
    <nav className={open ? 'navigation expanded' : 'navigation'} aria-label="Main navigation">
      <NavLink end to="/">Home</NavLink><NavLink to="/jobs">Jobs</NavLink><NavLink to="/internships">Internships</NavLink><NavLink to="/blogs">Blog</NavLink>
      <NavLink to={auth ? '/profile' : '/login'}>{auth ? 'My profile' : 'Sign in'}</NavLink>
      <NavLink className="admin-link" to="/admin">Admin <ArrowUpRight size={15} /></NavLink>
    </nav>
  </div></header>;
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

function Hero() {
  const navigate = useNavigate();
  return <section className="hero">
    <div className="hero-content">
      <p className="eyebrow"><span className="dot" /> A job board for your next move</p>
      <h1>Find work<br />worth <em>doing.</em></h1>
      <p className="hero-copy">Discover jobs and internships that fit where you are and where you want to go.</p>
      <SearchBar onSearch={q => navigate('/jobs?' + new URLSearchParams({ q }))} />
      <div className="quick-links"><span>Explore</span><Link to="/jobs?workplace=REMOTE">Remote jobs <ArrowUpRight size={13} /></Link><Link to="/internships">Internships <ArrowUpRight size={13} /></Link></div>
    </div>
    <div className="hero-art" aria-hidden="true">
      <div className="grid-art" />
      <span className="art-cross cross-top">+</span><span className="art-cross cross-bottom">+</span>
      <div className="orbit orbit-one" /><div className="orbit orbit-two" /><div className="orbit orbit-three" />
      <div className="art-arrow"><ArrowUpRight strokeWidth={1.25} /></div>
      <div className="art-card art-job"><span className="art-icon"><BriefcaseBusiness size={20} /></span><span><b>Find a job</b><small>Build what’s next</small></span></div>
      <div className="art-card art-intern"><span className="art-icon"><GraduationCap size={22} /></span><span><b>Land an internship</b><small>Get your first experience</small></span></div>
      <div className="art-caption"><span /> CAREERCONNECT</div>
    </div>
  </section>;
}

function Pathways() {
  const links = [
    { url: '/jobs', title: 'Find a job', label: 'Explore open roles across teams and industries.', Icon: BriefcaseBusiness, tone: 'mint' },
    { url: '/internships', title: 'Find an internship', label: 'Build experience and put your skills to work.', Icon: GraduationCap, tone: 'lavender' },
    { url: '/blogs', title: 'Get career advice', label: 'Read practical guides for your job search.', Icon: BookOpen, tone: 'peach' },
  ];
  return <section className="pathways" aria-label="Explore CareerConnect">{links.map(({ url, title, label, Icon, tone }) =>
    <Link className="pathway" to={url} key={url}><span className={'tile-icon ' + tone}><Icon size={23} /></span><span><strong>{title}</strong><small>{label}</small></span><ArrowUpRight className="pathway-arrow" size={19} /></Link>
  )}</section>;
}

function ListingCard({ listing, index }) {
  const internship = listing.type === 'INTERNSHIP';
  const initials = listing.company.split(/\s+/).slice(0, 2).map(word => word[0]).join('').toUpperCase();
  return <article className={'listing-card ' + (internship ? 'intern-card' : 'job-card')} style={{ '--delay': `${(index % 8) * 45}ms` }}>
    <div className="card-top"><span className="company-icon">{initials}</span><span className="pill">{types[listing.type]}</span></div>
    <p className="company">{listing.company}</p>
    <h3>{listing.title}</h3>
    <p className="location"><MapPin size={16} /> {listing.location || 'Location unspecified'}</p>
    <div className="card-bottom">
      <span>{workplaces[listing.workplace] === 'Unspecified' ? listing.source === 'MANUAL' ? 'CareerConnect' : listing.source === 'LEVER' ? 'Lever' : 'Greenhouse' : workplaces[listing.workplace]}</span>
      <Link aria-label={`View details for ${listing.title} at ${listing.company}`} to={`/${internship ? 'internships' : 'jobs'}/${listing.id}`}>View details <ArrowUpRight size={16} /></Link>
    </div>
  </article>;
}

function ListingResults({ request, limit }) {
  if (request.error) return <div className="state" role="alert"><p>{request.error}</p><button className="button secondary" onClick={request.retry}>Try again</button></div>;
  if (!request.data) return <div className="state" role="status">Loading listings…</div>;
  if (!request.data.items.length) return <div className="state"><strong>No listings found</strong><p>Try another search or check back for new listings.</p></div>;
  return <div className="listing-grid">{request.data.items.slice(0, limit).map((listing, index) => <ListingCard key={listing.id} listing={listing} index={index} />)}</div>;
}

function Latest({ type, title, url }) {
  const request = useData(listingsPath('/jobs', { type }));
  return <section className="section">
    <div className="section-heading"><h2>{title}</h2><Link to={url}>View all <ArrowRight size={17} /></Link></div>
    <ListingResults request={request} limit={3} />
  </section>;
}

function ArticleCards() {
  return <div className="article-grid">{articles.map((article, index) => <Link key={article.slug} to={'/blogs/' + article.slug} className="article-card">
    <span className={'tile-icon ' + ['mint', 'lavender', 'peach'][index]}><BookOpen size={20} /></span>
    <small>{article.tag} · {article.time}</small><h3>{article.title}</h3><p>{article.summary}</p><span className="read">Read guide <ArrowUpRight size={16} /></span>
  </Link>)}</div>;
}

function Home() {
  return <main className="shell">
    <Hero /><Pathways />
    <Latest type="JOB" title="Latest jobs" url="/jobs" />
    <Latest type="INTERNSHIP" title="Latest internships" url="/internships" />
    <section className="section"><div className="section-heading"><h2>Career advice</h2><Link to="/blogs">Visit the blog <ArrowRight size={17} /></Link></div><ArticleCards /></section>
  </main>;
}

function Browse({ type }) {
  const [params, setParams] = useSearchParams();
  const keyword = params.get('q') || '';
  const workplace = params.get('workplace') || '';
  const page = Math.max(0, Math.min(10000, Number.parseInt(params.get('page') || '0', 10) || 0));
  const request = useData(listingsPath('/jobs', { type, q: keyword, workplace, page }));
  return <main className="shell standalone">
    <PageIntro title={type === 'JOB' ? 'Find your next job' : 'Find an internship'} description={type === 'JOB' ? 'Explore open roles and see what each team is looking for.' : 'Explore opportunities to build experience and put your skills to work.'} />
    <SearchBar key={type + ':' + keyword} initialTerm={keyword} onSearch={(q, selectedWorkplace) => setParams({ q, workplace: selectedWorkplace })}>
      <select name="workplace" aria-label="Work arrangement" value={workplace} onChange={event => event.currentTarget.form.requestSubmit()}>
        <option value="">All work arrangements</option>
        {Object.entries(workplaces).filter(([id]) => id !== 'UNSPECIFIED').map(([id, label]) => <option value={id} key={id}>{label}</option>)}
      </select>
    </SearchBar>
    <div className="browse-results"><ListingResults request={request} /></div>
    <Pager page={page} hasMore={request.data?.hasMore} onPage={value => setParams({ q: keyword, workplace, page: value })} />
  </main>;
}

function Detail({ auth }) {
  const { id } = useParams();
  const { pathname } = useLocation();
  const back = pathname.startsWith('/internships') ? '/internships' : '/jobs';
  const request = useData('/jobs/' + encodeURIComponent(id));
  const listing = request.data;
  const [tracking, setTracking] = useState('');
  const [trackingError, setTrackingError] = useState('');
  async function track(status) {
    setTracking(status); setTrackingError('');
    try {
      const bearer = 'Bearer ' + auth.token;
      await api(`/me/applications/${id}`, { auth: bearer, body: {} });
      if (status === 'APPLIED') await api(`/me/applications/${id}/status`, { auth: bearer, body: { status } });
      setTracking(status === 'APPLIED' ? 'Applied' : 'Saved to your tracker');
    } catch (failure) { setTrackingError(failure.message); }
  }
  return <main className="shell standalone">
    <Link className="back" to={back}><ArrowLeft size={17} /> {back === '/jobs' ? 'Back to jobs' : 'Back to internships'}</Link>
    {request.error ? <div className="state" role="alert">{request.error} <button className="button secondary" onClick={request.retry}>Try again</button></div> :
      !listing ? <div className="state" role="status">Loading listing…</div> :
      <div className="detail-layout">
        <article className="detail-main">
          <PageIntro title={listing.title} description={listing.company}><span className="pill">{types[listing.type]}</span></PageIntro>
          <h2>About the role</h2><div className="description">{listing.description}</div>
        </article>
        <aside className="detail-aside">
          <h2>Listing details</h2>
          <dl><dt>Location</dt><dd>{listing.location || 'Unspecified'}</dd><dt>Work arrangement</dt><dd>{workplaces[listing.workplace]}</dd>
            {listing.deadline && <><dt>Apply by</dt><dd>{new Date(listing.deadline + 'T00:00:00').toLocaleDateString()}</dd></>}
            <dt>Source</dt><dd>{({ LEVER: 'Lever', GREENHOUSE: 'Greenhouse', MANUAL: 'CareerConnect' })[listing.source]}</dd>
          </dl>
          {listing.applyUrl && <a className="button primary" href={listing.applyUrl} target="_blank" rel="noopener noreferrer">Apply on employer site <ExternalLink size={17} /></a>}
          {auth ? <div className="track-actions">
            <button className="button secondary" onClick={() => track('SAVED')}>Save to my tracker</button>
            <button className="button secondary" onClick={() => track('APPLIED')}>Mark as applied</button>
            {tracking && <p className="notice" role="status">{tracking}</p>}
            {trackingError && <p className="error" role="alert">{trackingError}</p>}
          </div> : <p className="track-hint"><Link to="/login">Sign in</Link> to save this listing and track your application.</p>}
        </aside>
      </div>}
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

function App() {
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
  useEffect(() => { window.scrollTo({ top: 0, behavior: 'instant' }); }, [pathname, search]);
  return <><Header auth={auth} /><Routes>
    <Route path="/" element={<Home />} /><Route path="/jobs" element={<Browse type="JOB" />} /><Route path="/internships" element={<Browse type="INTERNSHIP" />} />
    <Route path="/jobs/:id" element={<Detail auth={auth} />} /><Route path="/internships/:id" element={<Detail auth={auth} />} />
    <Route path="/blogs" element={<Blog />} /><Route path="/blogs/:slug" element={<Article />} />
    <Route path="/login" element={<AuthPage mode="login" onLogin={login} />} /><Route path="/signup" element={<AuthPage mode="signup" onLogin={login} />} />
    <Route path="/profile" element={<ProfilePage auth={auth} onLogout={logout} onAccount={updateAccount} />} />
    <Route path="/admin/*" element={<Admin />} /><Route path="*" element={<Missing />} />
  </Routes><footer><div className="shell footer-inner"><Brand /><p>Find your next move.</p><Link to="/jobs">Explore jobs <ArrowDownRight size={16} /></Link></div></footer></>;
}

createRoot(document.getElementById('root')).render(<BrowserRouter><App /></BrowserRouter>);
