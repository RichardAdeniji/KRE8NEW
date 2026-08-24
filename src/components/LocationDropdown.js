import React from 'react';
import { NIGERIAN_STATES } from '../constants/nigerianStates';
import './LocationDropdown.css';

const LocationDropdown = ({ 
  value, 
  onChange, 
  name = 'location',
  label = 'Location',
  placeholder = 'Select a state',
  required = false,
  disabled = false,
  includeNigeria = true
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
        className="location-dropdown"
      >
        <option value="">{placeholder}</option>
        {NIGERIAN_STATES.map((state) => (
          <option key={state} value={includeNigeria ? `${state}, Nigeria` : state}>
            {includeNigeria ? `${state}, Nigeria` : state}
          </option>
        ))}
      </select>
    </div>
  );
};

export default LocationDropdown;
