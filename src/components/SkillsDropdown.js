import React from 'react';
import { SKILLS } from '../constants/skills';
import './SkillsDropdown.css';

const SkillsDropdown = ({ 
  value, 
  onChange, 
  name = 'skill',
  label = 'Skill',
  placeholder = 'Select a skill',
  required = false,
  disabled = false
}) => {
  return (
    <div className="form-group">
      <label htmlFor={name}>
        {label}
        {required && <span className="required">*</span>}
      </label>
      <select
        id={name}
        name={name}
        value={value}
        onChange={onChange}
        required={required}
        disabled={disabled}
        className="skills-dropdown"
      >
        <option value="">{placeholder}</option>
        {SKILLS.map((skill) => (
          <option key={skill} value={skill}>
            {skill}
          </option>
        ))}
      </select>
    </div>
  );
};

export default SkillsDropdown;
