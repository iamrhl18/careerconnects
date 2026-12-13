import React, { useState } from 'react';
import { FileDown, Plus, Save } from 'lucide-react';
import './resume.css';

const key = 'careerconnect.resume.v1';
const fields = ['Full name', 'Target role', 'Email', 'Phone', 'Location', 'Portfolio or LinkedIn', 'Summary'];
const initial = {
  template: 'Modern',
  personal: {},
  sections: ['Education', 'Experience', 'Projects', 'Skills'].map(title => ({ title, body: '' }))
};

function loadDraft() {
  try {
    const data = JSON.parse(localStorage.getItem(key));
    if (data && ['Modern', 'Classic'].includes(data.template) &&
        fields.every(field => typeof (data.personal[field] ?? '') === 'string') &&
        Array.isArray(data.sections) && data.sections.every(section =>
          typeof section.title === 'string' && typeof section.body === 'string')) return data;
  } catch { /* Storage may be unavailable in private browsing. */ }
  return initial;
}

function Preview({ personal, sections, template }) {
  const contact = fields.slice(2, 6).map(field => personal[field]?.trim()).filter(Boolean);
  return <article className={'resume-sheet ' + template} aria-label="Resume preview">
    <div className="resume-identity">
      <h2>{personal['Full name'] || 'Your name'}</h2>
      <strong>{personal['Target role']}</strong>
      <div>{contact.join('  ·  ')}</div>
    </div>
    {personal.Summary?.trim() && <p>{personal.Summary}</p>}
    {sections.map(({ title, body }, index) => body.trim() && <section key={index}>
      {title.trim() && <h3>{title}</h3>}
      <p>{body}</p>
    </section>)}
  </article>;
}

export default function ResumeBuilder() {
  const [draft, setDraft] = useState(loadDraft);
  const [message, setMessage] = useState(draft === initial ? '' : 'Draft restored from this browser.');
  const { personal, sections, template } = draft;
  function update(change) {
    setDraft({ ...draft, ...change });
    setMessage('Unsaved changes');
  }
  function editSection(index, change) {
    update({ sections: sections.map((item, i) => i === index ? { ...item, ...change } : item) });
  }
  function storeDraft(clear) {
    if (clear && !window.confirm('Clear all fields and delete the saved draft on this browser?')) return;
    try {
      if (clear) {
        localStorage.removeItem(key);
        setDraft(initial);
      } else localStorage.setItem(key, JSON.stringify(draft));
      setMessage(clear ? 'Draft cleared.' : 'Saved in this browser.');
    } catch {
      setMessage('Browser storage unavailable. Export your work before leaving.');
    }
  }
  return <main className="resume-builder">
    <div className="resume-bar">
      <h1>Resume builder</h1>
      <button onClick={() => storeDraft(false)}><Save size={16}/>Save draft</button>
      <button className="resume-export" disabled={!personal['Full name']?.trim()} onClick={() => window.print()}>
        <FileDown size={17}/>Save as PDF
      </button>
    </div>
    <p>Enter your name to enable export. Choose “Save as PDF” in the print dialog and turn off headers and footers.</p>
    <div className="resume-layout">
      <div className="resume-editor">
        <div className="resume-bar"><h2>Your details</h2><button onClick={() => storeDraft(true)}>Clear all</button></div>
        <small>One draft per browser, shared across accounts. Save only on a personal device.</small>
        <div role="status">{message}</div>
        {fields.map(field => {
          const Control = field === 'Summary' ? 'textarea' : 'input';
          return <label key={field}>{field}
            <Control value={personal[field] || ''} onChange={e => update({ personal: { ...personal, [field]: e.target.value } })}/>
          </label>;
        })}
        <h2>Sections</h2>
        <small>Rename any section. Empty sections stay out of your PDF.</small>
        {sections.map(({ title, body }, i) => <div className="resume-block" key={i}>
          <input aria-label={'Section ' + (i + 1) + ' title'} value={title} onChange={e => editSection(i, { title: e.target.value })}/>
          <textarea aria-label={'Section ' + (i + 1) + ' details'} rows={4} value={body}
            placeholder="Add details, dates and achievements on separate lines"
            onChange={e => editSection(i, { body: e.target.value })}/>
          <div className="resume-bar">
            {i > 0 && <button onClick={() => {
              const next = [...sections];
              [next[i - 1], next[i]] = [next[i], next[i - 1]];
              update({ sections: next });
            }}>Move up</button>}
            <button onClick={() => {
              if (!body || window.confirm('Remove this section and its contents?'))
                update({ sections: sections.filter((_, j) => j !== i) });
            }}>Remove</button>
          </div>
        </div>)}
        <button onClick={() => update({ sections: [...sections, { title: 'New section', body: '' }] })}>
          <Plus size={16}/>Add section
        </button>
      </div>
      <div className="resume-preview">
        <div className="resume-bar"><h2>Live preview</h2>
          {['Modern', 'Classic'].map(name => <button key={name} aria-pressed={template === name}
            onClick={() => update({ template: name })}>{name}</button>)}
        </div>
        <Preview {...draft}/>
      </div>
    </div>
  </main>;
}
