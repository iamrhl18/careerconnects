import React, { useState } from 'react';
import { api } from './api';
import { Entries, SectionPreview, migrate, newSection, skillsText } from './ResumeEntries';
import { Sparkles, FileDown, Save } from 'lucide-react';
import './resume.css';

const key = 'careerconnect.resume.v1';
const fields = ['Full name', 'Target role', 'Email', 'Phone', 'Location', 'Portfolio or LinkedIn', 'GitHub', 'Summary'];
const initial = {
  template: 'Jake',
  personal: {},
  sections: ['Education', 'Experience', 'Projects', 'Skills', 'Achievements'].map(newSection)
};

function loadDraft() {
  try {
    const data = JSON.parse(localStorage.getItem(key));
    if (data && ['Jake', 'Modern', 'Classic'].includes(data.template) &&
        fields.every(field => typeof (data.personal[field] ?? '') === 'string') &&
        Array.isArray(data.sections) && data.sections.every(section =>
          typeof section.title === 'string' && typeof section.body === 'string')) {
      const sections = data.sections.map(section => migrate(section, data.version));
      if (!data.version && !sections.some(item => item.kind === 'Achievements')) sections.push(newSection('Achievements'));
      return { ...data, template: data.version === 3 ? data.template : 'Jake', sections };
    }
  } catch { /* Storage may be unavailable in private browsing. */ }
  return initial;
}

function Preview({ personal, sections, template }) {
  const contact = ['Phone', 'Email', 'Location', 'Portfolio or LinkedIn', 'GitHub'].map(field => {
    const value = personal[field]?.trim();
    if (!value) return null;
    let href;
    if (field === 'Email') href = 'mailto:' + value;
    if (field === 'GitHub' || field === 'Portfolio or LinkedIn') {
      const url = /^https?:\/\//i.test(value) ? value : 'https://' + value;
      if (URL.canParse(url)) href = url;
    }
    return <span key={field}>{href ? <a href={href}>{value}</a> : value}</span>;
  });
  return <article className={'resume-sheet ' + template} aria-label="Resume preview">
    <div className="resume-identity">
      <h2>{personal['Full name'] || 'Your name'}</h2>
      <strong>{personal['Target role']}</strong>
      <div className="resume-contact">{contact}</div>
    </div>
    {personal.Summary?.trim() && <p>{personal.Summary}</p>}
    {sections.map((section, i) => <SectionPreview key={i} section={section}/>)}
  </article>;
}

export default function ResumeBuilder({ auth }) {
  const [draft, setDraft] = useState(loadDraft);
  const [message, setMessage] = useState(draft === initial ? '' : 'Draft restored from this browser.');
  const { personal, sections, template } = draft;
  const [busy, setBusy] = useState(false);
  const [suggestion, setSuggestion] = useState('');
  const [notice, setNotice] = useState('');
  const skills = skillsText(sections.find(item => item.kind === 'Skills')?.body || '');
  const headline = personal['Target role']?.trim() || '';
  const about = personal.About?.trim() || personal.Summary?.trim() || '';

  async function useProfile() {
    setBusy(true);
    setNotice('');
    try {
      const profile = await api('/me', { auth: 'Bearer ' + auth.token });
      const filled = { ...personal };
      const values = { 'Full name': profile.fullName, Email: profile.email, Location: profile.location,
        'Target role': profile.headline, About: profile.bio };
      for (const [name, value] of Object.entries(values)) {
        if (!filled[name]?.trim() && value) filled[name] = value;
      }
      const next = [...sections];
      if (profile.skills && !skills) {
        const i = next.findIndex(item => item.kind === 'Skills');
        if (i < 0) next.push({ ...newSection('Skills'), body: profile.skills });
        else next[i] = { ...next[i], body: profile.skills };
      }
      update({ personal: filled, sections: next });
      setNotice('Profile loaded into empty fields. Review your details before generating.');
    } catch { setNotice('Could not load your profile. Sign in again or try later.'); }
    finally { setBusy(false); }
  }

  async function generate(ai) {
    if (!headline && !about && !skills) {
      setNotice('Enter a target role, background or skills first.');
      return;
    }
    setNotice('');
    setSuggestion('');
    if (!ai) {
      setSuggestion([headline && 'Target role: ' + headline + '.', about, skills && 'Skills: ' + skills + '.'].filter(Boolean).join(' '));
      return;
    }
    setBusy(true);
    try {
      const result = await api('/me/resume-summary', {
        auth: 'Bearer ' + auth.token, body: { headline, about, skills }
      });
      setSuggestion(result.summary);
    } catch (error) {
      setNotice(error.status === 429 ? 'AI limit reached. Try again in a minute.' :
        'AI unavailable. Try the local template or check your sign-in and input lengths.');
    } finally { setBusy(false); }
  }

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
        setSuggestion('');
        setNotice('');
      } else localStorage.setItem(key, JSON.stringify({ ...draft, version: 3 }));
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
      <fieldset disabled={busy} className="resume-editor">
        {auth && <button onClick={useProfile}>Use profile ? fill empty fields</button>}
        <div className="resume-bar"><h2>Your details</h2><button onClick={() => storeDraft(true)}>Clear all</button></div>
        <small>One draft per browser, shared across accounts. Save only on a personal device.</small>
        <div role="status">{message}</div>
        {fields.slice(0, -1).map(field => {
          const Control = field === 'Summary' ? 'textarea' : 'input';
          return <label key={field}>{field}
            <Control value={personal[field] || ''} onChange={e => update({ personal: { ...personal, [field]: e.target.value } })}/>
          </label>;
        })}
        <label>About you (summary notes only)
          <textarea rows={3} maxLength={2000} value={personal.About || ''}
            onChange={e => update({ personal: { ...personal, About: e.target.value } })}/>
        </label>
        <div className="resume-bar">
          <label htmlFor="resume-summary">Summary</label>
          <button disabled={!auth} onClick={() => generate(true)}><Sparkles size={15}/>Generate with AI</button>
        </div>
        <textarea id="resume-summary" rows={5} value={personal.Summary || ''}
          onChange={e => update({ personal: { ...personal, Summary: e.target.value } })}/>
        <div className="resume-bar">
          <button onClick={() => generate(false)}>Use template</button>
        </div>
        <small>{!auth && 'Sign in to use AI. '}AI sends your target role, skills and About notes (or current summary if notes are empty) to Groq. The template runs locally.</small>
        <p role="status">{busy ? 'Working?' : notice}</p>
        {suggestion && <div className="resume-block">
          <label>Suggested summary<textarea rows={5} value={suggestion} onChange={e => setSuggestion(e.target.value)}/></label>
          <button onClick={() => {
            update({ personal: { ...personal, Summary: suggestion } });
            setSuggestion('');
          }}>Use summary</button>
          <button onClick={() => setSuggestion('')}>Dismiss</button>
        </div>}
        <h2>Sections</h2>
        <small>Rename any section. Empty sections stay out of your PDF.</small>
        {sections.map(({ title, body }, i) => <div className="resume-block" key={i}>
          <input aria-label={'Section ' + (i + 1) + ' title'} value={title} onChange={e => editSection(i, { title: e.target.value })}/>
          <Entries section={sections[i]} change={patch => editSection(i, patch)}/>
          <div className="resume-bar">
            {i > 0 && <button onClick={() => {
              const next = [...sections];
              [next[i - 1], next[i]] = [next[i], next[i - 1]];
              update({ sections: next });
            }}>Move up</button>}
            <button onClick={() => {
              if ((!body && !sections[i].entries.some(row => Object.values(row).some(Boolean))) || window.confirm('Remove this section and its contents?'))
                update({ sections: sections.filter((_, j) => j !== i) });
            }}>Remove</button>
          </div>
        </div>)}
        <select aria-label="Add section" value="" onChange={e => update({ sections: [...sections, newSection(e.target.value)] })}>
          <option value="" disabled>+ Add section</option>
          {['New section', 'Education', 'Experience', 'Projects', 'Skills', 'Achievements'].filter(name =>
            name !== 'Skills' || !sections.some(item => item.kind === name)).map(name => <option key={name}>{name}</option>)}
        </select>
      </fieldset>
      <div className="resume-preview">
        <div className="resume-bar"><h2>Live preview</h2>
          {['Jake', 'Modern', 'Classic'].map(name => <button key={name} aria-pressed={template === name}
            onClick={() => update({ template: name })}>{name === 'Jake' ? 'Jake Fresher' : name}</button>)}
        </div>
        <Preview {...draft}/>
      </div>
    </div>
  </main>;
}
