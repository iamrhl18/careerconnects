import React from 'react';
import SkillList from './SkillList';

const schemas = {
  Education: ['Degree or class', 'School or college', 'Percentage or CGPA', 'Year', 'Date', 'Details', 'Achievements'],
  Projects: ['Project title', 'Technologies', 'Start date', 'End date', 'Details'],
  Experience: ['Role', 'Company', 'Start date', 'End date', 'Details'],
  Achievements: ['Achievement', 'Date', 'Details']
};

export function newSection(title) {
  return { title, kind: schemas[title] || title === 'Skills' ? title : 'Text', body: '', entries: [{}] };
}

export function migrate(section, version) {
  if (version !== 3 && section.title === 'Projects' && (!section.kind || section.kind === 'Text')) {
    const [title, ...notes] = section.body.split('\n');
    return { ...newSection('Projects'), entries: [{ 'Project title': title, Details: notes.join('\n') }] };
  }
  const base = newSection(section.title);
  if (section.kind) return section;
  if (!schemas[section.title]) return { ...base, body: section.body };
  return { ...base, entries: [{ Details: section.body }] };
}

export const skillsText = value => value.split('\n').map(s => s.trim()).filter(Boolean).join(', ');

export function Entries({ section, change }) {
  const { kind, entries, body } = section;
  if (kind === 'Skills') return <SkillList value={body} onChange={body => change({ body })}/>;
  if (!schemas[kind]) return <textarea aria-label={section.title + ' details'} rows={4}
    value={body} onChange={e => change({ body: e.target.value })}/>;
  function edit(i, patch) {
    change({ entries: entries.map((row, j) => i === j ? { ...row, ...patch } : row) });
  }
  const label = { Education: 'education', Experience: 'experience', Projects: 'project', Achievements: 'achievement' }[kind];
  return <>
    {entries.map((row, i) => <fieldset key={i}>
      <legend>{kind} {i + 1}</legend>
      {schemas[kind].map(name => {
        const Control = ['Details', 'Achievements'].includes(name) ? 'textarea' : 'input';
        const date = name.toLowerCase().endsWith('date');
        return <React.Fragment key={name}>
          <label>{name}<Control type={date ? 'date' : undefined} value={row[name] || ''}
            placeholder={name === 'Details' ? 'One bullet per line' : undefined}
            min={name === 'End date' ? row['Start date'] : undefined}
            disabled={name === 'End date' && row.current}
            onChange={e => edit(i, { [name]: e.target.value })}/></label>
          {name === 'End date' && <label><input type="checkbox" checked={!!row.current}
            onChange={e => edit(i, { current: e.target.checked, 'End date': '' })}/> {kind === 'Projects' ? 'Ongoing project' : 'Currently working here'}</label>}
        </React.Fragment>;
      })}
      {entries.length > 1 && <button onClick={() => {
        if (window.confirm('Remove this entry?')) change({ entries: entries.filter((_, j) => i !== j) });
      }}>Remove entry</button>}
    </fieldset>)}
    <button onClick={() => change({ entries: [...entries, {}] })}>+ Add {label}</button>
  </>;
}

const join = (...parts) => parts.filter(Boolean).join(' \u00b7 ');
const format = date => date && new Date(date + 'T00:00:00').toLocaleDateString('en-US', {
  month: 'short', year: 'numeric'
});

export function SectionPreview({ section }) {
  const { title, kind, body, entries } = section;
  const rows = entries.filter(row => Object.values(row).some(value => String(value || '').trim()));
  if (!body.trim() && !rows.length) return null;
  return <section>
    {title.trim() && <h3>{title}</h3>}
    {body.trim() && <p>{kind === 'Skills' ? skillsText(body) : body}</p>}
    {rows.map((row, i) => {
      const school = row['School or college'];
      const heading = school || row['Degree or class'] || row.Role || row['Project title'] || row.Achievement;
      const subtitle = join(school && row['Degree or class'], row['Percentage or CGPA'], row.Company);
      const period = [format(row['Start date']), row.current ? 'Present' : format(row['End date'])].filter(Boolean).join(' \u2013 ');
      const bullets = [row.Details, row.Achievements].filter(Boolean).join('\n').split('\n')
        .map(line => line.trim().replace(/^[-*\u2022]\s+/, '')).filter(Boolean);
      return <div className="resume-entry" key={i}>
        <div className="resume-row">
          <div><strong>{heading}</strong>{row.Technologies && <em>{heading && ' | '}{row.Technologies}</em>}</div>
          <span>{join(row.Year, format(row.Date), period)}</span>
        </div>
        {subtitle && <em>{subtitle}</em>}
        {!!bullets.length && <ul>{bullets.map((line, j) => <li key={j}>{line}</li>)}</ul>}
      </div>;
    })}
  </section>;
}
