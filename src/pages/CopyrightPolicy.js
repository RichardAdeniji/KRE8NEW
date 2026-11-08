import React from 'react';
import { Link } from 'react-router-dom';
import './TermsOfService.css';

const LAST_UPDATED = 'November 8, 2026';

const CopyrightPolicy = () => {
  return (
    <div className="terms-page">
      <div className="terms-container">
        <div className="terms-header">
          <Link to="/" className="back-link">
            &larr; Back to Homepage
          </Link>
          <h1 className="terms-heading">KRE8 Copyright Policy</h1>
          <p className="terms-subheading">
            Copyright &amp; Takedown Policy &middot; Last updated: {LAST_UPDATED}
          </p>
        </div>

        <div className="terms-content">
          <section className="terms-section">
            <h2>1. Overview</h2>
            <p>
              KRE8, operated by MONARCHLTD Limited, respects the intellectual property rights of others and expects users to do the same. Creators
              may only publish content they own or are licensed to use. This policy explains how to report
              infringing content and how we respond. It forms part of our{' '}
              <Link to="/terms">Terms of Service</Link>.
            </p>
          </section>

          <section className="terms-section">
            <h2>2. Reporting Copyright Infringement</h2>
            <p>
              If you believe content on KRE8 infringes your copyright (or the rights of someone you represent),
              send us a written notice to <a href="mailto:use.kre8@gmail.com">use.kre8@gmail.com</a> including:
            </p>
            <ul>
              <li>your name, address, and contact details (email and phone)</li>
              <li>a description of the copyrighted work you say has been infringed</li>
              <li>the location of the infringing content on KRE8 (e.g. a link or Drop name)</li>
              <li>a statement that you have a good-faith belief the use is not authorised by the owner, its agent, or the law</li>
              <li>a statement that the information in your notice is accurate, and that you are the owner or authorised to act on the owner's behalf</li>
              <li>your physical or electronic signature</li>
            </ul>
          </section>

          <section className="terms-section">
            <h2>3. Our Process</h2>
            <p>When we receive a valid notice, we will:</p>
            <ul>
              <li>review the notice and the content identified</li>
              <li>remove or restrict access to the content where appropriate</li>
              <li>notify the user who posted the content</li>
            </ul>
          </section>

          <section className="terms-section">
            <h2>4. Counter-Notice</h2>
            <p>
              If your content was removed and you believe this was a mistake or misidentification, you may submit a
              counter-notice to the same email address, explaining why the content is lawful. We will review it and
              may restore the content where appropriate.
            </p>
          </section>

          <section className="terms-section">
            <h2>5. Repeat Infringers</h2>
            <p>
              We may suspend or terminate the accounts of users who repeatedly infringe the rights of others.
            </p>
          </section>

          <section className="terms-section">
            <h2>6. Creator Responsibility</h2>
            <p>
              Creators are responsible for ensuring they have the rights to everything they publish — including
              music, video, images, and any third-party material. If you are unsure whether you have the necessary
              rights, do not publish the content.
            </p>
          </section>

          <section className="terms-section">
            <h2>7. Contact</h2>
            <p>
              Copyright notices and counter-notices should be sent to:{' '}
              <a href="mailto:use.kre8@gmail.com">use.kre8@gmail.com</a>.
            </p>
          </section>
        </div>

        <div className="terms-footer">
          <p className="terms-note">
            We act on valid copyright notices and protect the rights of content owners.
          </p>
          <div className="terms-actions">
            <Link to="/terms" className="btn btn-secondary">
              Terms of Service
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

export default CopyrightPolicy;
