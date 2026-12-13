import React, { useMemo, useState } from 'react';
import { compareSkills, detectSkills } from './resumeMatch.mjs';

async function extract(file) {
  if (!/\.pdf$/i.test(file.name) || file.size > 5 * 1024 * 1024)
    throw new Error('Choose a PDF up to 5 MB.');
  const [pdf, worker] = await Promise.all([
    import('pdfjs-dist/build/pdf.mjs'),
    import('pdfjs-dist/build/pdf.worker.min.mjs?url')
  ]);
  pdf.GlobalWorkerOptions.workerSrc = worker.default;
  const task = pdf.getDocument({ data: await file.arrayBuffer(), isEvalSupported: false });
  try {
    const doc = await task.promise;
    if (doc.numPages > 10) throw new Error('Choose a PDF with 10 pages or fewer.');
    const pages = [];
    for (let i = 1; i <= doc.numPages; i++) {
      const page = await doc.getPage(i);
      const content = await page.getTextContent();
      pages.push(content.items.map(item => item.str).join(' '));
      page.cleanup();
    }
    return pages.join('\n').trim();
  } finally { await task.destroy(); }
}

function savedText() {
  const { personal, sections } = JSON.parse(localStorage.getItem('careerconnect.resume.v1'));
  return [personal['Target role'], personal.Summary, ...sections.flatMap(section => [
    section.title, section.body, ...(section.entries || []).flatMap(row => Object.values(row))
  ])].filter(value => typeof value === 'string').join('\n').trim();
}

export default function ResumeMatch({ listing }) {
  const required = useMemo(() => detectSkills(listing.title + ' ' + listing.description), [listing]);
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);

  function change(value) {
    setText(value);
    setResult(null);
    setError('');
  }

  async function read(event) {
    const file = event.target.files[0];
    event.target.value = '';
    if (!file) return;
    setBusy(true);
    change('');
    try {
      const value = await extract(file);
      if (value) change(value);
      else setError('No readable text found. For scanned PDFs, paste your resume below.');
    } catch (failure) {
      setError(failure.message?.startsWith('Choose a PDF') ? failure.message :
        'Could not read this PDF. Try an unlocked text PDF or paste the text below.');
    } finally { setBusy(false); }
  }

  return <details className="eligibility resume-match">
    <summary>Resume match score</summary>
    {!required.length ? <p>No recognized skills in this listing. Review the description directly.</p> : <>
      <p>Compare your resume with {required.length} skill keywords in this listing. Your resume stays in this tab.</p>
      <div className="match-workspace">
        <form onSubmit={e => { e.preventDefault(); setResult(compareSkills(required, text)); }}>
          <label>PDF · up to 5 MB and 10 pages<input disabled={busy} type="file" accept=".pdf,application/pdf" onChange={read}/></label>
          <button type="button" className="button secondary" disabled={busy} onClick={() => {
            try { change(savedText()); }
            catch { setError('No saved Resume Builder draft found in this browser.'); }
          }}>Use saved resume draft</button>
          <label>Paste or review resume text<textarea rows={5} value={text} disabled={busy} autoComplete="off"
            spellCheck={false} onChange={e => change(e.target.value)}/></label>
          <div role="status">{busy ? 'Reading PDF…' : error}</div>
          <button className="button primary" disabled={!text.trim() || busy}>Check match</button>
          {text && <button type="button" className="button secondary" onClick={() => change('')}>Clear resume text</button>}
        </form>
        {result && <div role="status">
          <h3>{result.score}% keyword match</h3>
          <progress value={result.matched.length} max={required.length}/>
          <p>{result.matched.length} of {required.length} recognized skills found</p>
          <strong>Matched</strong><p>{result.matched.join(', ') || 'None found'}</p>
          <strong>Missing from text</strong><p>{result.missing.join(', ') || 'None'}</p>
          <small>Each detected skill counts once, including optional skills. This score cannot predict hiring outcomes. Only add skills you can demonstrate.</small>
        </div>}
      </div>
    </>}
  </details>;
}
