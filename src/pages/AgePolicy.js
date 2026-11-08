import React from 'react';
import { Link } from 'react-router-dom';
import './TermsOfService.css';

const LAST_UPDATED = 'November 8, 2026';

const AgePolicy = () => {
  return (
    <div className="terms-page">
      <div className="terms-container">
        <div className="terms-header">
          <Link to="/" className="back-link">
            &larr; Back to Homepage
          </Link>
          <h1 className="terms-heading">KRE8 Age Restriction &amp; Content Policy</h1>
          <p className="terms-subheading">
            Last updated: {LAST_UPDATED}
          </p>
        </div>

        <div className="terms-content">
          <section className="terms-section">
            <h2>1. 18+ Only</h2>
            <p>
              KRE8 is intended for adults. You must be at least 18 years old to create an account, unlock or view
              Drops, or publish content. By registering, you confirm that you are 18 or older.
            </p>
          </section>

          <section className="terms-section">
            <h2>2. How We Enforce This</h2>
            <ul>
              <li>Sign-up requires an explicit confirmation that you are 18 or older, for both email and Google registration.</li>
              <li>We record the date you confirmed your age on your account.</li>
              <li>Accounts we have reason to believe belong to a person under 18 are suspended and the associated personal data is deleted.</li>
            </ul>
          </section>

          <section className="terms-section">
            <h2>3. KRE8 Is Not an Adult-Content Platform</h2>
            <p>
              Although KRE8 is restricted to users aged 18 and over, it is <strong>not</strong> an adult-content
              platform. Sexually explicit or pornographic content is not permitted. See our{' '}
              <Link to="/guidelines">Community Guidelines</Link> for the full list of prohibited content.
            </p>
          </section>

          <section className="terms-section">
            <h2>4. Reporting an Underage Account</h2>
            <p>
              If you believe an account belongs to someone under 18, please report it to{' '}
              <a href="mailto:use.kre8@gmail.com">use.kre8@gmail.com</a> with the details. We will investigate and
              take appropriate action, which may include suspending the account and removing associated data.
            </p>
          </section>

          <section className="terms-section">
            <h2>5. Content Suitability</h2>
            <p>
              Creators are responsible for ensuring their content complies with this policy and our{' '}
              <Link to="/guidelines">Community Guidelines</Link>. We may remove content that is unsuitable, or
              restrict it from being shown.
            </p>
          </section>

          <section className="terms-section">
            <h2>6. Changes &amp; Contact</h2>
            <p>
              We may update this policy from time to time. The "Last updated" date above shows the current version.
              Questions? Contact us at <a href="mailto:use.kre8@gmail.com">use.kre8@gmail.com</a>.
            </p>
          </section>
        </div>

        <div className="terms-footer">
          <p className="terms-note">
            KRE8 is for users aged 18 and over, and is not an adult-content platform.
          </p>
          <div className="terms-actions">
            <Link to="/guidelines" className="btn btn-secondary">
              Community Guidelines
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

export default AgePolicy;
