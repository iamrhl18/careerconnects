import React, { useState } from 'react';

const years = Array.from({ length: 13 }, (_, i) => new Date().getFullYear() + 5 - i);

export function BatchSelect({ value, onChange, label }) {
  return <select aria-label={label} value={value} onChange={event => onChange(event.target.value)}>
    <option value="">{label}</option>
    {years.map(year => <option key={year}>{year}</option>)}
  </select>;
}

function compare(text, criteria, batch, experience, cgpa) {
  const results = [];
  const years = criteria.batches.flatMap(part => part.match(/20\d{2}/g) || []);
  if (batch) {
    results.push(['Graduation', !years.length ? 'No batch detected' :
      (years.includes(batch) ? 'Year listed' : 'Year not explicitly listed') + ' — ' + criteria.batches.join(', ')]);
  }
  if (experience !== '') {
    const min = text.match(/\b(?:minimum(?: of)?|at least|min\.?)\s*(\d{1,2})\+?\s*(?:years?|yrs?)\b|\b(\d{1,2})\+\s*(?:years?|yrs?)\b/i);
    const required = min && Number(min[1] || min[2]);
    results.push(['Experience', Number(experience) === 0 && criteria.excludesFreshers ? 'Listing excludes freshers' :
      min ? (Number(experience) >= required ? 'Meets' : 'Below') + ' stated minimum of ' + required + ' years' :
      criteria.fresher ? 'Entry-level wording found' : 'No minimum detected']);
  }
  if (cgpa !== '') {
    const match = text.match(/(?:minimum|min\.?|at least)\s*(?:cgpa(?:\s+of)?\s*[:=]?\s*(\d(?:\.\d+)?)|(\d(?:\.\d+)?)\s*cgpa)\b/i);
    const required = match && Number(match[1] || match[2]);
    results.push(['CGPA', match ? (Number(cgpa) >= required ? 'Meets' : 'Below') + ' stated minimum of ' + required : 'No minimum detected']);
  }
  return results;
}

export default function Eligibility({ listing, criteria }) {
  const [batch, setBatch] = useState('');
  const [experience, setExperience] = useState('');
  const [cgpa, setCgpa] = useState('');
  const [results, setResults] = useState([]);
  return <details className="eligibility">
    <summary>Check my eligibility</summary>
    <p>Compare your details with the listing text. These answers stay on this page.</p>
    <form onChange={() => setResults([])} onSubmit={event => {
      event.preventDefault();
      setResults(compare(listing.description, criteria, batch, experience, cgpa));
    }}>
      <label>Graduation year<BatchSelect label="Select year" value={batch} onChange={setBatch}/></label>
      <label>Years of experience<input type="number" min="0" step="0.1" placeholder="0 for fresher" value={experience} onChange={e => setExperience(e.target.value)}/></label>
      <label>CGPA out of 10<input type="number" min="0" max="10" step="0.01" value={cgpa} onChange={e => setCgpa(e.target.value)}/></label>
      <button disabled={!batch && !experience && !cgpa} className="button secondary">Check requirements</button>
    </form>
    <div aria-live="polite">
      {results.map(([label, value]) => <p key={label}><strong>{label}</strong> · {value}</p>)}
      {!!results.length && <small>Text matches can miss exceptions. Confirm the full criteria, degree, branch and backlog rules with the employer.</small>}
    </div>
  </details>;
}
