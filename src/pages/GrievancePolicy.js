import React from 'react';
import { Link } from 'react-router-dom';
import './TermsOfService.css';

const LAST_UPDATED = 'November 8, 2026';

const GrievancePolicy = () => {
  return (
    <div className="terms-page">
      <div className="terms-container">
        <div className="terms-header">
          <Link to="/" className="back-link">
            &larr; Back to Homepage
          </Link>
          <h1 className="terms-heading">KRE8 Contact, Grievance &amp; Data Protection</h1>
          <p className="terms-subheading">
            Last updated: {LAST_UPDATED}
          </p>
        </div>

        <div className="terms-content">
          <section className="terms-section">
            <h2>1. General Contact</h2>
            <p>
              For general questions about the Platform, email us at{' '}
              <a href="mailto:use.kre8@gmail.com">use.kre8@gmail.com</a>. For account, payment, or payout issues,
              please include relevant details such as your username and any transaction reference.
            </p>
          </section>

          <section className="terms-section">
            <h2>2. Making a Complaint</h2>
            <p>
              If you are unhappy with any aspect of the Platform — including content, another user's conduct, a
              purchase, or a payout — you can raise a complaint with us. Please email{' '}
              <a href="mailto:use.kre8@gmail.com">use.kre8@gmail.com</a> with:
            </p>
            <ul>
              <li>your name and username</li>
              <li>a clear description of the issue</li>
              <li>any relevant transaction reference, link, or screenshot</li>
              <li>the outcome you are seeking</li>
            </ul>
          </section>

          <section className="terms-section">
            <h2>3. How We Handle Complaints</h2>
            <p>
              We will acknowledge your complaint and review it. We aim to respond within a reasonable time and will
              tell you the outcome and any action we have taken. We may ask for more information to help us
              investigate.
            </p>
          </section>

          <section className="terms-section">
            <h2>4. Data Protection Enquiries</h2>
            <p>
              Under the Nigeria Data Protection Act, you have rights over your personal data — including the right
              to access, correct, or delete your data, and to object to or restrict certain processing. See our{' '}
              <Link to="/privacy">Privacy Policy</Link> for details.
            </p>
            <p>
              To exercise any of these rights, email{' '}
              <a href="mailto:use.kre8@gmail.com">use.kre8@gmail.com</a> with the subject "Data Protection
              Request", describing what you would like us to do. We will respond within the timeframes required by
              law.
            </p>
          </section>

          <section className="terms-section">
            <h2>5. Copyright Complaints</h2>
            <p>
              To report content you believe infringes your copyright, follow the process in our{' '}
              <Link to="/copyright">Copyright Policy</Link>.
            </p>
          </section>

          <section className="terms-section">
            <h2>6. Reporting Content or Users</h2>
            <p>
              To report content that breaches our rules, or a user's conduct, see our{' '}
              <Link to="/guidelines">Community Guidelines</Link>. You can also email us directly at{' '}
              <a href="mailto:use.kre8@gmail.com">use.kre8@gmail.com</a>.
            </p>
          </section>

          <section className="terms-section">
            <h2>7. Escalating to a Regulator</h2>
            <p>
              If you are not satisfied with how we have handled a data protection complaint, you have the right to
              lodge a complaint with the Nigeria Data Protection Commission (NDPC). For consumer matters, you may
              also have recourse under Nigerian consumer protection law.
            </p>
          </section>

          <section className="terms-section">
            <h2>8. Contact Information</h2>
            <div className="contact-info">
              <p><strong>MONARCHLTD Limited (trading as KRE8)</strong></p>
              <p><strong>Location:</strong> Abuja, Nigeria</p>
              <p><strong>Email:</strong> <a href="mailto:use.kre8@gmail.com">use.kre8@gmail.com</a></p>
              <p><strong>Website:</strong> www.kre8.ng</p>
            </div>
          </section>
        </div>

        <div className="terms-footer">
          <p className="terms-note">
            How to contact KRE8, raise a complaint, or exercise your data protection rights.
          </p>
          <div className="terms-actions">
            <Link to="/privacy" className="btn btn-secondary">
              Privacy Policy
            </Link>
            <Link to="/guidelines" className="btn btn-secondary">
              Community Guidelines
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default GrievancePolicy;
