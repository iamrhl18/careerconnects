import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowUpRight, ArrowRight, BriefcaseBusiness, GraduationCap, Search, MapPin, Code2, ChartNoAxesCombined, BrainCircuit, PenTool, Cloud, Megaphone, Landmark, ShieldCheck, Pause, Play } from 'lucide-react';

export const categories = [
  ['software','Software development',Code2], ['data','Data & analytics',ChartNoAxesCombined],
  ['ai','AI & machine learning',BrainCircuit], ['design','Design & UX',PenTool],
  ['cloud','Cloud & DevOps',Cloud], ['marketing','Marketing',Megaphone],
  ['finance','Finance',Landmark], ['security','Cybersecurity',ShieldCheck]
];

function Preview({ item, internship }) {
  const Icon = internship ? GraduationCap : BriefcaseBusiness;
  const path = internship ? '/internships' : '/jobs';
  return <Link className="orbit-card" to={item ? path + '/' + item.id : path}>
    <span><Icon size={21}/></span>
    <div><small>{internship ? 'Internship' : 'Job'}{item && ' · ' + item.company}</small>
      <strong>{item?.title || (internship ? 'Explore internships' : 'Browse open roles')}</strong>
      {item?.location && <small><MapPin size={12}/> {item.location}</small>}
    </div><ArrowUpRight size={18}/>
  </Link>;
}

const words = ['opportunity.', 'internship.', 'dream job.'];
export function Hero({ job, internship, paused, toggle }) {
  const [index, setIndex] = useState(0);
  const navigate = useNavigate();
  useEffect(() => {
    if (paused) return;
    const timer = setInterval(() => setIndex(i => (i + 1) % words.length), 3600);
    return () => clearInterval(timer);
  }, [paused]);
  function move(e) {
    if (paused || e.pointerType !== 'mouse') return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;
    e.currentTarget.style.setProperty('--glow', x * 100 + '% ' + y * 100 + '%');
    e.currentTarget.style.setProperty('--mx', (x - .5) * 22 + 'px');
    e.currentTarget.style.setProperty('--my', (y - .5) * 18 + 'px');
  }
  return <section className="launch" onPointerMove={move}>
    <div className="launch-copy">
      <div className="launch-kicker"><i/> Jobs & internships</div>
      <h1 aria-label="Find your next opportunity"><span aria-hidden="true">Find your next<br/><em key={index}>{words[index]}</em></span></h1>
      <p>Explore open roles, build your resume and prepare for interviews in one place.</p>
      <form className="launch-search" role="search" onSubmit={e => {
        e.preventDefault();
        const fields = new FormData(e.currentTarget);
        navigate('/jobs?' + new URLSearchParams({ q: fields.get('q').trim(), city: fields.get('city').trim() }));
      }}>
        <div><Search size={18}/><input type="search" name="q" placeholder="Job title or company" aria-label="Job title or company"/></div>
        <div><MapPin size={18}/><input name="city" placeholder="Location" aria-label="Location"/></div>
        <button>Search jobs <ArrowRight size={16}/></button>
      </form>
      <div className="launch-links">
        <Link to="/jobs?fresher=true">Fresher jobs</Link><Link to="/jobs?workplace=REMOTE">Remote jobs</Link>
        <Link to="/internships">Internships <ArrowUpRight size={13}/></Link>
      </div>
    </div>
    <div className="launch-scene">
      <svg viewBox="0 0 440 400" aria-hidden="true">
        <defs><linearGradient id="rose" x1="0" x2="1" y1="1" y2="0">
          <stop stopColor="#ff3973"/><stop offset=".52" stopColor="#ff879e"/><stop offset="1" stopColor="#ffe4cd"/>
        </linearGradient></defs>
        {[150,175,199].map(r => <circle key={r} cx="220" cy="200" r={r} fill="none" stroke="#ffadc733"/>)}
        <path d="M36 334 C140 322 85 190 230 205 S330 128 387 49" fill="none" stroke="url(#rose)" strokeWidth="3" strokeDasharray="7 7" className="flight-line"/>
        <path d="M345 44 L414 25 392 95 379 61Z" fill="url(#rose)"/><path d="M379 61 L414 25 369 56 369 77Z" fill="#ed4278"/>
        {[[64,190],[270,90],[337,343],[146,347],[410,199]].map(([x,y]) => <path key={x} transform={'translate('+x+' '+y+')'} d="M0 -10 Q1 -1 9 0 Q1 1 0 10 Q-1 1 -9 0 Q-1 -1 0 -10" fill="#ffe2ec"/>)}
      </svg>
      <Preview item={job}/><Preview item={internship} internship/>
    </div>
    <button className="motion-toggle" aria-label={paused ? 'Play homepage animations' : 'Pause homepage animations'} onClick={toggle}>
      {paused ? <Play size={14}/> : <Pause size={14}/>}
    </button>
  </section>;
}

export function CompanyStrip({ data, paused }) {
  const windowRef = React.useRef(null);
  useEffect(() => {
    const strip = windowRef.current;
    if (paused || !strip || strip.scrollWidth <= strip.clientWidth && data?.companies?.length === 1) return;
    let direction = 1;
    let previous = 0;
    let frame;
    function scroll(now) {
      const max = strip.scrollWidth - strip.clientWidth;
      if (max > 0 && strip.getBoundingClientRect().bottom > 0 && now - previous >= 35 && !strip.matches(':hover, :focus-within')) {
        if (strip.scrollLeft >= max - 1) direction = -1;
        if (strip.scrollLeft <= 0) direction = 1;
        strip.scrollLeft += direction;
        previous = now;
      }
      frame = requestAnimationFrame(scroll);
    }
    frame = requestAnimationFrame(scroll);
    return () => cancelAnimationFrame(frame);
  }, [paused, data]);
  if (!data?.companies?.length) return null;
  const companies = data.companies;
  return <section className="company-strip" aria-label="Companies hiring now">
    <strong>Hiring now</strong>
    <div className="company-window" ref={windowRef}><div className="company-track">
      {companies.map(({company, openings}) => <Link key={company} to={'/jobs?' + new URLSearchParams({company})}>
        {company} <small>{openings}</small></Link>)}
    </div></div>
  </section>;
}

export function Categories({ data }) {
  if (!data?.counts) return null;
  return <section className="section">
    <div className="section-heading"><h2>Explore by category</h2><Link to="/jobs">All {data.counts.total} jobs <ArrowRight size={16}/></Link></div>
    <div className="category-grid">{categories.map(([id, label, Icon]) => {
      const count = data.counts[id];
      return <Link key={id} to={'/jobs?category=' + id}>
        <span><Icon size={21}/></span><ArrowUpRight size={17}/>
        <strong>{label}</strong><small>{count === 1 ? '1 open job' : count + ' open jobs'}</small>
      </Link>;
    })}</div>
  </section>;
}
