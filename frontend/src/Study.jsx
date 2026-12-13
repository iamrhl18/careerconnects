import React, { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Bookmark, ExternalLink } from 'lucide-react';
import { problems, solution } from './dsaData';
import './study.css';

const guides = [
  ['TCS', 'India NQT hiring', 'The linked 2024–2026 batch guide covers numerical, verbal and reasoning skills alongside advanced coding.', 'https://www.tcs.com/careers/india/tcs-all-india-nqt-hiring',
    'Try the mixed aptitude test, then redo every skipped calculation without a timer.', 'test=aptitude', 'pair', 'lower', 'Explain your approach to the interviewer before writing the loop. Trace a duplicate-value example.'],
  ['Infosys', 'HackWithInfy', 'The 2026 sample booklet includes optimization problems with constraints and worked examples.', 'https://www.infosys.com/careers/hackwithinfy/2026/sample-questions_hwi.pdf',
    'Review the Java questions and explain how you would store a large collection of numbers.', 'topic=Java', 'coins', 'water', 'Pick a sample from the official booklet. Write down the constraints, a brute-force approach and one way to reduce its running time.'],
  ['Amazon', 'Software development', 'Amazon provides preparation material for coding, system design and its Leadership Principles.', 'https://amazon.jobs/content/en-gb/how-we-hire/interview-prep/software-development-topics',
    'Use the HR prompts to prepare a story about a decision you owned and its measurable outcome.', 'topic=HR', 'window', 'route', 'Sketch a job alerts service. Explain how you would prevent duplicate notifications and handle retries.'],
  ['Microsoft', 'Technical interviews', 'Microsoft highlights problem solving, implementation, testing and complexity analysis.', 'https://careers.microsoft.com/v2/global/en/hiring-tips/technical-interviewing.html',
    'Practice explaining a Python implementation and its trade-offs aloud.', 'topic=Python', 'merge', 'levels', 'Write a boundary case and a stress case for each solution. Explain what could break and how you would detect it.'],
  ['Atlassian', 'Engineering interviews', 'The engineering handbook covers coding decisions, system design and collaboration.', 'https://www.atlassian.com/company/careers/resources/interviewing/engineering',
    'Use the HR prompts to rehearse explaining a technical disagreement and how you resolved it.', 'topic=HR', 'courses', 'cycle', 'Design a task tracker with dependencies. Explain how you would reject a circular dependency and notify collaborators.']
];

function Progress({ done, total }) {
  return <div className="prep-meter"><strong>{done} of {total} complete</strong>
    <span>{Math.round(done * 100 / total)}%</span>
    <progress aria-label="Completion" value={done} max={total}/></div>;
}

export function Companies({ progress, save }) {
  const [params] = useSearchParams();
  const [name, focus, summary, url, task, target, first, second, final] =
    guides.find(item => item[0] === params.get('company')) || guides[0];
  const steps = [
    ['source', 'Read the official guide and check your own invitation for the role and assessment format.', url, 'Official ' + focus + ' guide'],
    ['practice', task, '/prepare?' + target, 'Open practice'],
    ...[first, second].map(id => {
      const problem = problems.find(item => item[0] === id);
      return [id, problem[3] + ' · ' + problem[1], '/prepare?study=dsa&problem=' + id, 'Open problem'];
    }),
    ['mock', final]
  ];
  const key = id => 'company/' + name + '/' + id;
  const checked = id => !!progress[key(id)];
  return <>
    <div className="prep-paths">{guides.map(([company]) =>
      <Link key={company} aria-current={name === company ? 'page' : undefined}
        to={'/prepare?study=companies&company=' + company}>{company}</Link>)}</div>
    <article className="prep-task study-guide">
      <h2>{name} · {focus}</h2>
      <p>{summary} <a href={url} target="_blank" rel="noopener noreferrer">Source <ExternalLink size={13}/></a></p>
      <h3>CareerConnect practice plan</h3>
      <small>These are suggested exercises. Actual questions and rounds vary by role and hiring cycle.</small>
      <Progress done={steps.filter(([id]) => checked(id)).length} total={steps.length}/>
      {steps.map(([id, text, link, title]) => <div className="study-step" key={key(id)}>
        <label><input type="checkbox" checked={checked(id)} onChange={() => save({ [key(id)]: !checked(id) })}/>
          <span>{text}{progress['dsa/' + id] && <small> · Solved in DSA</small>}</span></label>
        {link && (id === 'source' ? <a href={link} target="_blank" rel="noopener noreferrer">{title} ↗</a> : <Link to={link}>{title} →</Link>)}
      </div>)}
    </article>
  </>;
}

function Problem({ item, progress, save }) {
  const [id, topic, difficulty, title, prompt, example, hint] = item;
  const done = 'dsa/' + id;
  const star = 'star/' + id;
  const [notes, setNotes] = useState(progress['notes/' + id] || '');
  return <article className="prep-task study-problem">
    <div className="study-row">
      <small>{topic} · {difficulty}</small>
      <button className="prep-bookmark" aria-label={'Bookmark ' + title} aria-pressed={!!progress[star]}
        onClick={() => save({ [star]: !progress[star] })}><Bookmark size={20} fill={progress[star] ? 'currentColor' : 'none'}/></button>
    </div>
    <h2>{title}</h2><p>{prompt}</p>
    <code>{example}</code>
    <label>Your approach or code
      <textarea rows={6} maxLength={6000} spellCheck={false} placeholder="Describe the algorithm and test an edge case. Code is saved locally and is not executed."
        value={notes} onChange={e => {
          setNotes(e.target.value);
          save({ ['notes/' + id]: e.target.value });
        }}/>
    </label>
    <details><summary>Show hint</summary><p>{hint}</p></details>
    <details><summary>Python solution and complexity</summary>
      <pre>{solution(item)}</pre><p>{item[9]}</p>
    </details>
    <button className="button primary" onClick={() => save({ [done]: !progress[done] })}>{progress[done] ? 'Mark unsolved' : 'Mark solved'}</button>
  </article>;
}

export function Dsa({ progress, save }) {
  const [params, setParams] = useSearchParams();
  const [search, setSearch] = useState('');
  const [topic, setTopic] = useState('');
  const [level, setLevel] = useState('');
  const [status, setStatus] = useState('');
  const filtered = problems.filter(([id, group, difficulty, title]) =>
    (!topic || topic === group) && (!level || difficulty === level) &&
    (!status || (status === 'saved' ? progress['star/' + id] : status === 'solved' ? progress['dsa/' + id] : !progress['dsa/' + id])) &&
    (group + ' ' + title).toLowerCase().includes(search.trim().toLowerCase()));
  const selected = filtered.find(item => item[0] === params.get('problem')) || filtered[0];
  return <>
    <Progress done={problems.filter(([id]) => progress['dsa/' + id]).length} total={problems.length}/>
    <div className="prep-filters">
      <input type="search" aria-label="Search problems" placeholder="Search problems" value={search} onChange={e => setSearch(e.target.value)}/>
      <select aria-label="DSA topic" value={topic} onChange={e => setTopic(e.target.value)}>
        <option value="">All topics</option>{[...new Set(problems.map(p => p[1]))].map(t => <option key={t}>{t}</option>)}
      </select>
      <select aria-label="Difficulty" value={level} onChange={e => setLevel(e.target.value)}>
        <option value="">All levels</option><option>Easy</option><option>Medium</option><option>Hard</option>
      </select>
      <select aria-label="Problem status" value={status} onChange={e => setStatus(e.target.value)}>
        <option value="">All problems</option><option value="pending">Unsolved</option><option value="solved">Solved</option><option value="saved">Bookmarked</option>
      </select>
    </div>
    {!selected ? <p>No matching problems. Try a different filter.</p> : <div className="study-layout">
      <div className="study-list">
        {filtered.map(([id, group, difficulty, title]) => <button key={id} aria-pressed={selected[0] === id}
          onClick={() => setParams({ study: 'dsa', problem: id }, { replace: true })}>
          <small>{group} · {difficulty}</small>{title}{progress['dsa/' + id] && ' ✓'}
        </button>)}
      </div>
      <select className="study-mobile" aria-label="Choose problem" value={selected[0]}
        onChange={e => setParams({ study: 'dsa', problem: e.target.value }, { replace: true })}>
        {filtered.map(([id,,,title]) => <option value={id} key={id}>{title}{progress['dsa/' + id] && ' ✓'}</option>)}
      </select>
      <Problem key={selected[0]} item={selected} progress={progress} save={save}/>
    </div>}
  </>;
}
