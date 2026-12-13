import React, { useEffect, useState } from 'react';
import { Clock, Flag } from 'lucide-react';
import { tests } from './aptitudeData';
import './aptitude.css';

const key = 'careerconnect.aptitude.v1';
const topics = Object.keys(tests);
const modes = [...topics, 'Mixed'];
const question = ([topic, index]) => tests[topic][index];
const correct = (run, i) => run.answers[i] === question(run.order[i])[2];
const count = run => run.order.filter((_, i) => correct(run, i)).length;
const shuffle = list => {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
};

function start(mode) {
  const sets = mode === 'Mixed' ? topics : [mode];
  const order = shuffle(sets.flatMap(topic =>
    shuffle(tests[topic].map((_, i) => [topic, i])).slice(0, sets.length > 1 ? 5 : 10)));
  return { mode, order, deadline: Date.now() + order.length * 60000, answers: {}, flags: {}, index: 0 };
}

function restore() {
  try {
    const state = JSON.parse(localStorage.getItem(key));
    const run = state?.run;
    if (state?.best && (!run || (modes.includes(run.mode) && run.answers && run.flags &&
        Number.isFinite(run.deadline) && run.order[run.index] && run.order.every(item => question(item))))) return state;
  } catch { /* Use in-memory progress when storage is blocked. */ }
  return { best: {}, run: null };
}

function finish(state, expired) {
  const { best, run } = state;
  return {
    run: { ...run, finished: true, expired },
    best: { ...best, [run.mode]: Math.max(best[run.mode] || 0, count(run)) }
  };
}

export default function Aptitude() {
  const [state, setState] = useState(restore);
  const [failed, setFailed] = useState(false);
  const [now, setNow] = useState(Date.now);
  const { run, best } = state;
  const active = run && !run.finished;

  useEffect(() => {
    if (!active) return;
    function tick() {
      const time = Date.now();
      setNow(time);
      setState(prev => prev.run && !prev.run.finished && time >= prev.run.deadline ? finish(prev, true) : prev);
    }
    tick();
    const timer = setInterval(tick, 500);
    document.addEventListener('visibilitychange', tick);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', tick);
    };
  }, [active]);

  useEffect(() => {
    try { localStorage.setItem(key, JSON.stringify(state)); }
    catch { setFailed(true); }
  }, [state]);

  function begin(mode) {
    setNow(Date.now());
    setState({ best, run: start(mode) });
  }
  function change(patch) {
    setState(prev => {
      if (prev.run.finished) return prev;
      if (Date.now() >= prev.run.deadline) return finish(prev, true);
      return { ...prev, run: { ...prev.run, ...patch } };
    });
  }

  return <section className="apt">
    {failed && <p role="alert">Storage unavailable. Keep this page open to finish your test.</p>}
    {!run ? <>
      <h2>Choose your test</h2>
      <p>One point per correct answer. No penalty for wrong or skipped answers. The clock keeps running if you leave. Answers submit automatically at zero.</p>
      <div className="apt-cards">{modes.map(mode => {
        const size = mode === 'Mixed' ? 15 : 10;
        return <article key={mode}>
          <h3>{mode}</h3>
          <p>{{ Quantitative: 'Percentages, ratios and probability', Logical: 'Patterns, ordering and deductions', Verbal: 'Grammar, vocabulary and comprehension', Mixed: 'Five questions from each topic' }[mode]}</p>
          <strong>{size} questions · {size} min</strong>
          <small>{best[mode] == null ? 'No attempts yet' : 'Best score ' + best[mode] + '/' + size}</small>
          <button className="button primary" aria-label={'Start ' + mode} onClick={() => begin(mode)}>Start test</button>
        </article>;
      })}</div>
    </> : run.finished ? <Results run={run} best={best[run.mode]} retry={() => begin(run.mode)} exit={() => setState({ best, run: null })}/> :
      <Attempt run={run} now={now} change={change} submit={() => setState(prev => finish(prev, Date.now() >= prev.run.deadline))}/>}
  </section>;
}

function Attempt({ run, now, change, submit }) {
  const { index, order, flags, answers } = run;
  const [prompt, options] = question(order[index]);
  const seconds = Math.max(0, Math.ceil((run.deadline - now) / 1000));
  const remaining = order.length - Object.keys(answers).length;
  const [confirm, setConfirm] = useState(false);
  return <>
    <div className="apt-row">
      <h2>{run.mode} test</h2>
      <strong role="timer" className={seconds <= 60 ? 'apt-low' : ''}><Clock size={18}/>
        {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2,'0')} left
      </strong>
    </div>
    <div className="apt-body">
      <article>
        <small>{order[index][0]} · Question {index + 1} of {order.length}</small>
        <fieldset key={index}><legend>{prompt}</legend>
          {options.map((choice, i) => <label key={i}>
            <input type="radio" name="answer" checked={answers[index] === i}
              onChange={() => change({ answers: { ...answers, [index]: i } })}/>{choice}
          </label>)}
        </fieldset>
        <div className="apt-row">
          <button className="button secondary" disabled={!index} onClick={() => change({ index: index - 1 })}>Previous</button>
          <button className="button secondary" aria-pressed={!!flags[index]} onClick={() => change({ flags: { ...flags, [index]: !flags[index] } })}>
            <Flag size={15}/>{flags[index] ? 'Unflag' : 'Flag for review'}
          </button>
          <button className="button primary" disabled={index === order.length - 1} onClick={() => change({ index: index + 1 })}>Next</button>
        </div>
      </article>
      <article>
        <strong>{order.length - remaining} of {order.length} answered</strong>
        <div className="apt-jump">{order.map((_, i) => <button key={i} className={answers[i] != null ? 'answered' : ''}
          aria-current={i === index ? 'step' : undefined} aria-label={'Question ' + (i+1) + (answers[i] != null ? ', answered' : ', unanswered') + (flags[i] ? ', flagged' : '')}
          onClick={() => change({ index: i })}>{i+1}{flags[i] && <Flag size={11}/>}</button>)}</div>
        <p>{remaining} unanswered · {Object.values(flags).filter(Boolean).length} flagged</p>
        {confirm ? <div role="group" aria-label="Confirm submission">
          <p>Submit now? Skipped questions earn zero points.</p>
          <div className="apt-row"><button className="button secondary" onClick={() => setConfirm(false)}>Go back</button>
          <button className="button primary" onClick={submit}>Finish test</button></div>
        </div> : <button className="button primary" onClick={() => setConfirm(true)}>Submit test</button>}
      </article>
    </div>
  </>;
}

function Results({ run, best, retry, exit }) {
  const total = run.order.length;
  const score = count(run);
  const answered = Object.keys(run.answers).length;
  const [mistakes, setMistakes] = useState(false);
  return <>
    <article>
      <p className="eyebrow">{run.expired ? 'Time up · auto-submitted' : 'Test submitted'} · {run.mode}</p>
      <h2 role="status">{score}/{total} correct · {Math.round(100 * score / total)}%</h2>
      <p>{answered - score} incorrect · {total - answered} skipped · Personal best {best}/{total}</p>
      {run.mode === 'Mixed' && <p>{topics.map(topic => topic + ' ' + run.order.filter(([group], i) => group === topic && correct(run,i)).length + '/5').join(' · ')}</p>}
      <div className="apt-row"><button className="button primary" onClick={retry}>Retake test</button>
        <button className="button secondary" onClick={exit}>Choose another test</button></div>
    </article>
    <div className="apt-row"><h2>Review answers</h2>
      <label><input type="checkbox" checked={mistakes} onChange={e => setMistakes(e.target.checked)}/> Incorrect and skipped only</label>
    </div>
    {mistakes && score === total && <p>All answers were correct.</p>}
    {run.order.map((item,i) => {
      const [prompt, choices, answer, reason] = question(item);
      const choice = run.answers[i];
      const right = correct(run,i);
      if (mistakes && right) return null;
      return <details className="prep-question" key={i}>
        <summary><small>{i+1} · {item[0]} · {right ? 'Correct' : choice == null ? 'Skipped' : 'Incorrect'}</small><span>{prompt}</span></summary>
        <p>Your answer: {choices[choice] ?? 'Skipped'}</p>
        <strong>Correct answer: {choices[answer]}</strong>
        <p>{reason}</p>
      </details>;
    })}
  </>;
}
