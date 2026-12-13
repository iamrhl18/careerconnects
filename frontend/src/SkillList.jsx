import React from 'react';
import { Plus, X } from 'lucide-react';

export default function SkillList({ value, onChange }) {
  const rows = value.split('\n');
  return <div className="skill-list">
    <strong>Skills</strong>
    {rows.map((skill, i) => <div key={i}>
      <input aria-label={'Skill ' + (i + 1)} placeholder="e.g. Java" value={skill}
        maxLength={Math.max(0, 1500 - value.length + skill.length)}
        onChange={e => onChange(rows.map((item, j) => j === i ? e.target.value : item).join('\n'))}/>
      <button type="button" aria-label={'Remove skill ' + (i + 1)}
        onClick={() => onChange(rows.filter((_, j) => j !== i).join('\n'))}><X size={16}/></button>
    </div>)}
    <button type="button" disabled={!rows.at(-1).trim() || value.length >= 1499}
      onClick={() => onChange(value + '\n')}><Plus size={15}/>Add skill</button>
  </div>;
}
