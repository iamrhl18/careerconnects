import React, { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Bookmark, Check, ChevronDown, GitFork, BookOpen, Circle, Trophy } from 'lucide-react';
import { paths, questions } from './prepareData';
import './prepare.css';
import { Dsa, Companies } from './Study';
import Aptitude from './Aptitude';

const storage = 'careerconnect.prepare.v1';
function readProgress() {
  try {
    const saved = JSON.parse(localStorage.getItem(storage));
    return saved && typeof saved === 'object' && !Array.isArray(saved) ? saved : {};
  } catch { return {}; }
}

function Meter({ value, total, label }) {
  const percent = Math.round(100 * value / total);
  return <div className="prep-meter">
    <strong>{value} of {total} {label}</strong><span>{percent}%</span>
    <progress aria-label={label} value={value} max={total}/>
  </div>;
}

function Tree({ path, progress, save }) {
  const { root, branches, finish, topic } = paths[path];
  const nodes = [root, ...branches.flat(), finish];
  const key = node => path + '/' + node[0];
  const done = node => !!progress[key(node)];
  const count = nodes.filter(done).length;
  const next = nodes.find(node => !done(node));
  const [selected, select] = useState(next || finish);
  const task = React.useRef(null);
  function openStep(item) {
    select(item);
    if (window.matchMedia('(max-width: 940px)').matches) {
      task.current?.scrollIntoView({ block: 'center' });
    }
  }
  function node(item) {
    const Icon = done(item) ? Check : item === finish ? Trophy : Circle;
    return <button key={item[0]} className={'prep-node' + (done(item) ? ' complete' : '')}
      aria-pressed={item === selected} onClick={() => openStep(item)}>
      <Icon size={17} aria-hidden="true"/>{item[0]}
      <span className="prep-hidden">{done(item) ? 'Completed' : 'Incomplete'}</span>
    </button>;
  }
  return <>
    <Meter value={count} total={nodes.length} label="steps completed"/>
    <div className="prep-map">
      <div className="prep-tree">
        {node(root)}
        <div className="prep-branches">
          {branches.map(branch => <div className="prep-branch" key={branch[0][0]}>{branch.map(node)}</div>)}
        </div>
        {node(finish)}
      </div>
      <aside ref={task} className="prep-task" aria-live="polite">
        <p className="eyebrow">{selected === finish ? 'Final project' : selected === root ? 'Start here' : 'Practice task'}</p>
        <h2>{selected[0]}</h2><p>{selected[1]}</p>
        <button className="button primary" onClick={() => save({ [key(selected)]: !done(selected) })}>
          {done(selected) ? 'Mark incomplete' : <><Check size={17}/>Mark complete</>}
        </button>
        {next && next !== selected && <button className="button secondary" onClick={() => select(next)}>Continue with {next[0]}</button>}
        {!next && <strong>Roadmap complete! Try a practice interview.</strong>}
        <Link to={'/prepare?topic=' + encodeURIComponent(topic)}>Practice {topic} questions →</Link>
        {count > 0 && <button className="prep-reset" onClick={() => {
          if (window.confirm('Reset completed steps for this roadmap only?')) {
            save(Object.fromEntries(nodes.map(item => [key(item), false])));
            select(root);
          }
        }}>Reset this roadmap</button>}
      </aside>
    </div>
  </>;
}

function Practice({ progress, save, topic, setTopic }) {
  const [query, setQuery] = useState('');
  const [level, setLevel] = useState('');
  const [filter, setFilter] = useState('');
  const topics = [...new Set(questions.map(q => q[1]))];
  const results = questions.filter(([id, group, difficulty, prompt, answer]) =>
    (!topic || group === topic) && (!level || level === difficulty) &&
    (!filter || (filter === 'saved' ? progress['save/' + id] : !progress[id])) &&
    (prompt + ' ' + answer).toLowerCase().includes(query.trim().toLowerCase()));
  return <>
    <Meter value={questions.filter(([id]) => progress[id]).length} total={questions.length} label="questions reviewed"/>
    <div className="prep-filters">
      <input type="search" aria-label="Search questions" placeholder="Search questions and answers" value={query} onChange={e => setQuery(e.target.value)}/>
      <select aria-label="Topic" value={topic} onChange={e => setTopic(e.target.value)}>
        <option value="">All topics</option>{topics.map(t => <option key={t}>{t}</option>)}
      </select>
      <select aria-label="Difficulty" value={level} onChange={e => setLevel(e.target.value)}>
        <option value="">All levels</option><option>Easy</option><option>Medium</option><option>Hard</option>
      </select>
      <select aria-label="Study list" value={filter} onChange={e => setFilter(e.target.value)}>
        <option value="">All questions</option><option value="saved">Bookmarked</option><option value="pending">To review</option>
      </select>
    </div>
    <p role="status">{results.length ? results.length + (results.length === 1 ? ' question' : ' questions') : 'No matches. Try changing your filters.'}</p>
    {results.map(([id, group, difficulty, prompt, answer]) => {
      const bookmark = 'save/' + id;
      return <div key={id} className="prep-question">
        <details>
          <summary><small>{group} · {difficulty}{progress[id] && ' · Reviewed'}</small>
            <span>{prompt}<ChevronDown size={18}/></span>
          </summary>
          <p>{answer}</p>
          <button className="button secondary" onClick={() => save({ [id]: !progress[id] })}>
            {progress[id] ? 'Review again' : 'Mark reviewed'}
          </button>
        </details>
        <button className="prep-bookmark" aria-label={'Bookmark ' + prompt} aria-pressed={!!progress[bookmark]}
          onClick={() => save({ [bookmark]: !progress[bookmark] })}>
          <Bookmark size={20} fill={progress[bookmark] ? 'currentColor' : 'none'}/>
        </button>
      </div>;
    })}
  </>;
}

export default function Prepare() {
  const [params, setParams] = useSearchParams();
  const [progress, setProgress] = useState(readProgress);
  const [failed, setFailed] = useState(false);
  const path = params.get('path');
  const dsa = params.get('study') === 'dsa';
  const companies = params.get('study') === 'companies';
  const quiz = !dsa && !companies && params.get('test') === 'aptitude';
  const roadmap = !dsa && !companies && !quiz && Object.hasOwn(paths, path);
  function save(change) {
    const updated = { ...progress, ...change };
    setProgress(updated);
    try { localStorage.setItem(storage, JSON.stringify(updated)); setFailed(false); }
    catch { setFailed(true); }
  }
  return <main className="shell standalone prep">
    <p className="eyebrow">Placement preparation</p>
    <h1>{dsa ? 'DSA practice' : companies ? 'Company preparation' : quiz ? 'Aptitude tests' : roadmap ? 'Career roadmaps' : 'Interview practice'}</h1>
    <p>{dsa ? 'Try a problem, compare your approach with the solution and mark it solved when ready.' : companies ? 'Choose a company and track your preparation checklist.' : quiz ? 'Practice under time pressure and review every answer.' : roadmap ? 'Select a step to see its task. Follow each branch at your own pace.' : 'Try answering out loud before opening the answer.'}</p>
    <nav aria-label="Preparation tools">
      <Link aria-current={!companies && !dsa && !quiz && !roadmap ? 'page' : undefined} to="/prepare"><BookOpen size={17}/>Interview questions</Link>
      <Link aria-current={roadmap ? 'page' : undefined} to={roadmap ? '/prepare?path=' + path : '/prepare?path=frontend'}><GitFork size={17}/>Roadmaps</Link>
      <Link aria-current={quiz ? 'page' : undefined} to="/prepare?test=aptitude">Aptitude tests</Link>
      <Link aria-current={dsa ? 'page' : undefined} to="/prepare?study=dsa">DSA practice</Link>
      <Link aria-current={companies ? 'page' : undefined} to="/prepare?study=companies">Companies</Link>
    </nav>
    {!quiz && <small role="status">{failed ? 'Storage unavailable. Changes will last only while this page stays open.' : 'Progress and bookmarks are saved in this browser.'}</small>}
    {dsa ? <Dsa progress={progress} save={save}/> : companies ? <Companies progress={progress} save={save}/> : quiz ? <Aptitude/> : roadmap ? <>
      <div className="prep-paths">{Object.entries(paths).map(([id, item]) =>
        <Link key={id} aria-current={id === path ? 'page' : undefined} to={'/prepare?path=' + id}>{item.name}</Link>)}</div>
      <Tree key={path} path={path} progress={progress} save={save}/>
    </> : <Practice progress={progress} save={save} topic={params.get('topic') || ''} setTopic={topic => setParams(topic ? { topic } : {})}/>}
  </main>;
}
