import React from 'react';
import { Link } from 'react-router-dom';
import './TermsOfService.css';

const LAST_UPDATED = 'November 8, 2026';

const CookiePolicy = () => {
  return (
    <div className="terms-page">
      <div className="terms-container">
        <div className="terms-header">
          <Link to="/" className="back-link">
            &larr; Back to Homepage
          </Link>
          <h1 className="terms-heading">KRE8 Cookie Policy</h1>
          <p className="terms-subheading">
            Last updated: {LAST_UPDATED}
          </p>
        </div>

        <div className="terms-content">
          <section className="terms-section">
            <h2>1. What Are Cookies</h2>
            <p>
              Cookies are small text files placed on your device when you visit a website. They help the site
              remember your actions and preferences over time. We also use similar technologies such as local
              storage. This policy should be read together with our <Link to="/privacy">Privacy Policy</Link>.
            </p>
          </section>

          <section className="terms-section">
            <h2>2. How We Use Cookies</h2>
            <p>We use the following categories of cookies:</p>
            <ul>
              <li><strong>Essential cookies:</strong> required for authentication, security, and core functionality, such as keeping you signed in.</li>
              <li><strong>Preference cookies:</strong> remember your settings and choices, so you do not have to re-enter them.</li>
              <li><strong>Analytics cookies:</strong> help us understand how the Platform is used so we can improve it.</li>
            </ul>
          </section>

          <section className="terms-section">
            <h2>3. Third-Party Cookies</h2>
            <p>
              Some cookies are set by our service providers — for example our payment processor (Paystack) to keep
              payments secure. These providers have their own privacy and cookie policies.
            </p>
          </section>

          <section className="terms-section">
            <h2>4. Managing Cookies</h2>
            <p>
              On your first visit we show a notice seeking your acknowledgement of our use of cookies. You can also
              control or delete cookies at any time through your browser settings. Please note that disabling
              essential cookies may stop parts of the Platform from working, such as staying signed in.
            </p>
          </section>

          <section className="terms-section">
            <h2>5. Changes to This Policy</h2>
            <p>
              We may update this Cookie Policy from time to time. The "Last updated" date above shows the current
              version.
            </p>
          </section>

          <section className="terms-section">
            <h2>6. Contact</h2>
            <p>
              If you have questions about our use of cookies, contact us at{' '}
              <a href="mailto:use.kre8@gmail.com">use.kre8@gmail.com</a>.
            </p>
          </section>
        </div>

        <div className="terms-footer">
          <p className="terms-note">
            This Cookie Policy explains how KRE8 uses cookies and similar technologies.
          </p>
          <div className="terms-actions">
            <Link to="/privacy" className="btn btn-secondary">
              Privacy Policy
            </Link>
            <Link to="/terms" className="btn btn-secondary">
              Terms of Service
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CookiePolicy;
