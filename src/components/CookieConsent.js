import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import './CookieConsent.css';

const STORAGE_KEY = 'kre8_cookie_consent';

/**
 * Lightweight first-visit cookie notice. Stores the acknowledgement in
 * localStorage so it only shows once per browser.
 */
const CookieConsent = () => {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    try {
      if (!localStorage.getItem(STORAGE_KEY)) setVisible(true);
    } catch {
      // localStorage unavailable — fail open and don't block the app
    }
  }, []);

  const accept = () => {
    try {
      localStorage.setItem(STORAGE_KEY, 'accepted');
    } catch {
      // ignore write failures
    }
    setVisible(false);
  };

  if (!visible) return null;

  return (
    <div className="cookie-consent" role="dialog" aria-label="Cookie notice" aria-live="polite">
      <p className="cookie-consent-text">
        We use cookies to keep you signed in, remember your preferences, and improve KRE8. See our{' '}
        <Link to="/cookies" className="cookie-consent-link">Cookie Policy</Link>.
      </p>
      <button type="button" className="cookie-consent-btn" onClick={accept}>
        Accept
      </button>
    </div>
  );
};

export default CookieConsent;
