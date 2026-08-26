import React from 'react';

export const MAX_ADDITIONAL_SKILLS = 3;

export function parseAdditionalSkills(value) {
  const raw = Array.isArray(value)
    ? value
    : String(value || '').split(/[,|\n]/);

  const skills = raw.map((skill) => String(skill || '').trim()).filter(Boolean);
  return [...skills.slice(0, MAX_ADDITIONAL_SKILLS), '', '', ''].slice(0, MAX_ADDITIONAL_SKILLS);
}

export function joinAdditionalSkills(skills) {
  return parseAdditionalSkills(skills).filter(Boolean).join(', ');
}

const AdditionalSkillsInputs = ({ values, onChange }) => {
  const skills = parseAdditionalSkills(values);

  return (
    <div className="form-group">
      <label>Additional Skills</label>
      <small style={{ display: 'block', color: 'var(--text-muted, #6b7280)', fontSize: '0.8rem', margin: '0 0 0.6rem' }}>
        Add up to 3 extra skills. Leave a box empty if you do not need it.
      </small>
      <div className="additional-skills-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '0.6rem' }}>
        {skills.map((skill, index) => (
          <input
            key={`additional-skill-${index}`}
            type="text"
            value={skill}
            maxLength={40}
            placeholder={`Skill ${index + 1}`}
            onChange={(e) => {
              const next = [...skills];
              next[index] = e.target.value;
              onChange(next);
            }}
            aria-label={`Additional skill ${index + 1}`}
          />
        ))}
      </div>
    </div>
  );
};

export default AdditionalSkillsInputs;
