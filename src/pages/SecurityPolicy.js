import React from 'react';
import { Link } from 'react-router-dom';
import './TermsOfService.css';

const LAST_UPDATED = 'November 8, 2026';

const SecurityPolicy = () => {
  return (
    <div className="terms-page">
      <div className="terms-container">
        <div className="terms-header">
          <Link to="/" className="back-link">
            &larr; Back to Homepage
          </Link>
          <h1 className="terms-heading">KRE8 Security &amp; Data Breach Policy</h1>
          <p className="terms-subheading">
            Last updated: {LAST_UPDATED}
          </p>
        </div>

        <div className="terms-content">
          <section className="terms-section">
            <h2>1. Our Approach</h2>
            <p>
              We take the security of your account, content, and personal data seriously. This policy explains, in
              broad terms, how we protect data and what we do if something goes wrong. It should be read together
              with our <Link to="/privacy">Privacy Policy</Link>.
            </p>
          </section>

          <section className="terms-section">
            <h2>2. How We Protect Data</h2>
            <ul>
              <li><strong>Passwords:</strong> account passwords are stored in hashed form, not as plain text.</li>
              <li><strong>Encryption in transit:</strong> traffic between your device and KRE8 is served over HTTPS.</li>
              <li><strong>Media storage:</strong> media assets such as Drops and profile images are stored on Cloudflare R2, which encrypts data at rest.</li>
              <li><strong>Access controls:</strong> administrative functions are restricted to authorised staff accounts.</li>
            </ul>
          </section>

          <section className="terms-section">
            <h2>3. Payment Security</h2>
            <p>
              Payments are handled by our payment processor (Paystack). We do not store your full card details on
              our servers.
            </p>
          </section>

          <section className="terms-section">
            <h2>4. Data Breach Response</h2>
            <p>
              If we become aware of a personal data breach, we will investigate promptly and take steps to contain
              and remediate it. Where a breach is likely to result in a risk to your rights and freedoms, we will
              notify the Nigeria Data Protection Commission and affected users, in line with the Nigeria Data
              Protection Act.
            </p>
          </section>

          <section className="terms-section">
            <h2>5. Your Responsibilities</h2>
            <ul>
              <li>Keep your password confidential and do not share your account.</li>
              <li>Use a strong, unique password for KRE8.</li>
              <li>Notify us immediately if you suspect unauthorised access to your account.</li>
            </ul>
          </section>

          <section className="terms-section">
            <h2>6. Reporting a Security Issue</h2>
            <p>
              If you believe you have found a security vulnerability, please report it responsibly to{' '}
              <a href="mailto:use.kre8@gmail.com">use.kre8@gmail.com</a> with enough detail for us to reproduce the
              issue. Please do not exploit the issue or access data that is not yours.
            </p>
          </section>

          <section className="terms-section">
            <h2>7. Changes &amp; Contact</h2>
            <p>
              We may update this policy from time to time. The "Last updated" date above shows the current version.
              Questions? Contact us at <a href="mailto:use.kre8@gmail.com">use.kre8@gmail.com</a>.
            </p>
          </section>
        </div>

        <div className="terms-footer">
          <p className="terms-note">
            This Security &amp; Data Breach Policy explains how KRE8 protects data and responds to incidents.
          </p>
          <div className="terms-actions">
            <Link to="/privacy" className="btn btn-secondary">
              Privacy Policy
            </Link>
            <Link to="/grievance" className="btn btn-secondary">
              Contact &amp; Grievance
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SecurityPolicy;
