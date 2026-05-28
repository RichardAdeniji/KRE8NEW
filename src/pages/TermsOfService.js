import React from 'react';
import { Link } from 'react-router-dom';
import './TermsOfService.css';

const TermsOfService = () => {
  return (
    <div className="terms-page">
      <div className="terms-container">
        <div className="terms-header">
          <Link to="/" className="back-link">
            &larr; Back to Homepage
          </Link>
          <h1 className="terms-heading">KRE8 Terms of Service</h1>
          <p className="terms-subheading">
            Last updated: {new Date().toLocaleDateString()}
          </p>
        </div>

        <div className="terms-content">
          <section className="terms-section">
            <h2>1. Acceptance of Terms</h2>
            <p>
              By accessing and using KRE8 ("the Platform"), you accept and agree to be bound by the terms and provision of this agreement. 
              If you do not agree to abide by the above, please do not use this service.
            </p>
          </section>

          <section className="terms-section">
            <h2>2. Description of Service</h2>
            <p>
              KRE8 is a creator marketplace platform that connects freelancers with clients seeking creative services. 
              Our platform facilitates project postings, proposals, and collaboration between creators and businesses.
            </p>
          </section>

          <section className="terms-section">
            <h2>3. User Accounts</h2>
            <div className="terms-subsection">
              <h3>3.1 Account Creation</h3>
              <p>
                Users must create an account to access certain features of the Platform. You are responsible for maintaining 
                the confidentiality of your account credentials.
              </p>
            </div>
            <div className="terms-subsection">
              <h3>3.2 User Types</h3>
              <p>
                The Platform supports three types of users:
              </p>
              <ul>
                <li><strong>Freelancers:</strong> Creators offering services to clients</li>
                <li><strong>Companies:</strong> Businesses seeking creative services</li>
                <li><strong>Administrators:</strong> Platform management personnel</li>
              </ul>
            </div>
            <div className="terms-subsection">
              <h3>3.3 Account Responsibilities</h3>
              <p>
                You are responsible for all activities that occur under your account. You must notify us immediately 
                of any unauthorized use of your account.
              </p>
            </div>
          </section>

          <section className="terms-section">
            <h2>4. User Conduct</h2>
            <div className="terms-subsection">
              <h3>4.1 Prohibited Activities</h3>
              <p>
                Users may not engage in the following activities on the Platform:
              </p>
              <ul>
                <li>Posting false, misleading, or fraudulent information</li>
                <li>Violating any applicable laws or regulations</li>
                <li>Infringing on intellectual property rights</li>
                <li>Engaging in harassment, abuse, or threatening behavior</li>
                <li>Distributing malware or malicious code</li>
                <li>Spamming or sending unsolicited communications</li>
              </ul>
            </div>
            <div className="terms-subsection">
              <h3>4.2 Content Standards</h3>
              <p>
                All content posted on the Platform must be professional, respectful, and relevant to the services offered. 
                We reserve the right to remove content that violates these standards.
              </p>
            </div>
          </section>

          <section className="terms-section">
            <h2>5. Services and Payments</h2>
            <div className="terms-subsection">
              <h3>5.1 Service Transactions</h3>
              <p>
                KRE8 facilitates connections between freelancers and clients. Payment terms are negotiated 
                between the parties, and the Platform may charge service fees for completed transactions.
              </p>
            </div>
            <div className="terms-subsection">
              <h3>5.2 Payment Processing</h3>
              <p>
                All payments are processed through secure third-party payment processors. KRE8 is not responsible 
                for payment disputes between users and clients.
              </p>
            </div>
          </section>

          <section className="terms-section">
            <h2>6. Intellectual Property</h2>
            <div className="terms-subsection">
              <h3>6.1 User Content</h3>
              <p>
                Users retain ownership of content they post on the Platform. By posting content, you grant 
                KRE8 a license to use, display, and distribute such content for Platform operation.
              </p>
            </div>
            <div className="terms-subsection">
              <h3>6.2 Platform Content</h3>
              <p>
                The Platform and its original content, features, and functionality are owned by KRE8 
                and are protected by copyright, trademark, and other intellectual property laws.
              </p>
            </div>
          </section>

          <section className="terms-section">
            <h2>7. Privacy</h2>
            <p>
              Your privacy is important to us. Please review our Privacy Policy, which also governs your 
              use of the Platform, to understand our practices regarding the collection and use of your information.
            </p>
          </section>

          <section className="terms-section">
            <h2>8. Disclaimers</h2>
            <p>
              The Platform is provided on an "AS IS" and "AS AVAILABLE" basis. KRE8 makes no warranties, 
              expressed or implied, and hereby disclaims all other warranties including, without limitation, 
              implied warranties or conditions of merchantability, fitness for a particular purpose, or non-infringement.
            </p>
          </section>

          <section className="terms-section">
            <h2>9. Limitation of Liability</h2>
            <p>
              In no event shall KRE8, our directors, employees, partners, agents, suppliers, or affiliates be 
              liable for any indirect, incidental, special, consequential, or punitive damages, including without 
              limitation, loss of profits, data, use, goodwill, or other intangible losses.
            </p>
          </section>

          <section className="terms-section">
            <h2>10. Termination</h2>
            <p>
              We may terminate or suspend your account and bar access to the service immediately, without prior 
              notice or liability, under our sole discretion, for any reason whatsoever and without limitation.
            </p>
          </section>

          <section className="terms-section">
            <h2>11. Changes to Terms</h2>
            <p>
              We reserve the right, at our sole discretion, to modify or replace these Terms at any time. 
              If a revision is material, we will provide at least 30 days notice prior to any new terms taking effect.
            </p>
          </section>

          <section className="terms-section">
            <h2>12. Contact Information</h2>
            <p>
              If you have any questions about these Terms of Service, please contact us at:
            </p>
            <div className="contact-info">
              <p><strong>Email:</strong> <a href="mailto:use.kre8@gmail.com">use.kre8@gmail.com</a></p>
              <p><strong>Website:</strong> www.kre8.ng</p>
            </div>
          </section>
        </div>

        <div className="terms-footer">
          <p className="terms-note">
            By using KRE8, you acknowledge that you have read and understood these Terms of Service 
            and agree to be bound by them.
          </p>
          <div className="terms-actions">
            <Link to="/signup" className="btn btn-primary">
              Sign Up
            </Link>
            <Link to="/login" className="btn btn-secondary">
              Login
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TermsOfService;
