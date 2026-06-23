import React from 'react';
import { splitDescriptionParagraphs } from '../utils/formatDescription';

const FormattedDescription = ({ text, className = 'formatted-job-description' }) => {
  const paragraphs = splitDescriptionParagraphs(text);

  if (!paragraphs.length) return null;

  return (
    <div className={className}>
      {paragraphs.map((paragraph, index) => (
        <p key={index}>{paragraph}</p>
      ))}
    </div>
  );
};

export default FormattedDescription;
