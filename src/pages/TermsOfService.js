import React from 'react';
import { Link } from 'react-router-dom';
import './TermsOfService.css';

const LAST_UPDATED = 'November 8, 2026';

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
            Last updated: {LAST_UPDATED}
          </p>
        </div>

        <div className="terms-content">
          <section className="terms-section">
            <h2>1. Acceptance of Terms</h2>
            <p>
              These Terms of Service ("Terms") govern your access to and use of KRE8 ("the Platform", "we", "us"),
              a video-first platform that lets creators publish and sell exclusive digital content ("Drops") to
              their audience. KRE8 is operated by MONARCHLTD Limited. By creating an account or using the Platform, you agree to be bound by these Terms
              and by our Privacy Policy. If you do not agree, please do not use the Platform.
            </p>
          </section>

          <section className="terms-section">
            <h2>2. Eligibility</h2>
            <p>
              You must be at least 18 years old to create an account or use the Platform. By registering, you
              confirm that you are 18 years of age or older, and we record that confirmation on your account. If we
              learn that an account belongs to a person under 18, we will suspend the account and delete the
              associated personal data.
            </p>
          </section>

          <section className="terms-section">
            <h2>3. Description of Service</h2>
            <p>
              KRE8 is a creator monetisation platform. Creators publish exclusive music, videos and other digital
              content as Drops, which their audience can unlock by paying the price set for each Drop. Payments are
              collected on the Platform and a share is paid out to the creator. KRE8 is not a party to any
              arrangement between creators and their audience and does not guarantee sales or earnings.
            </p>
          </section>

          <section className="terms-section">
            <h2>4. User Accounts</h2>
            <div className="terms-subsection">
              <h3>4.1 Account Creation</h3>
              <p>
                Users must create an account to access certain features of the Platform. You must provide accurate
                information, keep it up to date, and are responsible for maintaining the confidentiality of your
                account credentials.
              </p>
            </div>
            <div className="terms-subsection">
              <h3>4.2 User Types</h3>
              <p>
                The Platform supports the following types of users:
              </p>
              <ul>
                <li><strong>Creators:</strong> Users who publish Drops and earn from unlocks</li>
                <li><strong>Viewers:</strong> Users who unlock and view Drops</li>
                <li><strong>Administrators:</strong> Platform management personnel</li>
              </ul>
            </div>
            <div className="terms-subsection">
              <h3>4.3 Account Responsibilities</h3>
              <p>
                You are responsible for all activities that occur under your account. You must notify us immediately
                of any unauthorised use of your account.
              </p>
            </div>
          </section>

          <section className="terms-section">
            <h2>5. User Conduct</h2>
            <div className="terms-subsection">
              <h3>5.1 Prohibited Activities</h3>
              <p>
                Users may not engage in the following activities on the Platform:
              </p>
              <ul>
                <li>Posting false, misleading, or fraudulent information</li>
                <li>Violating any applicable laws or regulations</li>
                <li>Infringing on intellectual property rights</li>
                <li>Uploading content you do not have the rights to distribute or sell</li>
                <li>Engaging in harassment, abuse, or threatening behaviour</li>
                <li>Distributing malware or malicious code</li>
                <li>Spamming or sending unsolicited communications</li>
                <li>Attempting to bypass payment, unlock, or access controls</li>
              </ul>
            </div>
            <div className="terms-subsection">
              <h3>5.2 Content Standards</h3>
              <p>
                All content posted on the Platform must be lawful and must not infringe the rights of others. You
                are solely responsible for the content you publish. We reserve the right to remove content that
                violates these Terms or applicable law.
              </p>
            </div>
          </section>

          <section className="terms-section">
            <h2>6. Purchases, Payments &amp; Refunds</h2>
            <div className="terms-subsection">
              <h3>6.1 Unlocking Drops</h3>
              <p>
                Viewers pay the price displayed for a Drop at the time of purchase to unlock access to it. Prices
                are shown in Nigerian Naira (NGN). An unlock grants you a personal, non-transferable, non-exclusive
                licence to access the Drop; you do not acquire ownership of the underlying content.
              </p>
            </div>
            <div className="terms-subsection">
              <h3>6.2 Payment Processing</h3>
              <p>
                Payments are processed securely by our third-party payment processor (Paystack). We do not store
                your full card details. By making a purchase, you also agree to the payment processor's terms.
              </p>
            </div>
            <div className="terms-subsection">
              <h3>6.3 Refunds</h3>
              <p>
                Unlocked digital content is delivered immediately and is non-refundable. We will issue a refund only
                where a charge fails after payment was taken, or where you are charged more than once for the same
                Drop. If you believe you are entitled to a refund, contact us with your transaction reference and we
                will review it.
              </p>
            </div>
          </section>

          <section className="terms-section">
            <h2>7. Creator Earnings, Commission &amp; Payouts</h2>
            <div className="terms-subsection">
              <h3>7.1 Commission</h3>
              <p>
                KRE8 charges a platform commission of 10% of the gross price of each Drop sold. The remaining 90% is
                credited to the creator's balance. The commission rate applied to a transaction is fixed at the time
                of purchase.
              </p>
            </div>
            <div className="terms-subsection">
              <h3>7.2 Payouts</h3>
              <p>
                Creator balances are paid out to the creator's nominated Nigerian bank account through Paystack.
                Payouts are processed on request, or automatically where the balance meets the minimum payout of
                ₦100. Balances below the minimum are held in your wallet until the minimum is reached. We may review
                payouts before processing them.
              </p>
            </div>
            <div className="terms-subsection">
              <h3>7.3 Taxes</h3>
              <p>
                Creators are responsible for any taxes, levies, or reporting obligations arising from their
                earnings. Where required by law, we may deduct or withhold applicable taxes.
              </p>
            </div>
          </section>

          <section className="terms-section">
            <h2>8. Intellectual Property</h2>
            <div className="terms-subsection">
              <h3>8.1 User Content</h3>
              <p>
                Creators retain ownership of the content they publish. By publishing content, you grant KRE8 a
                worldwide, non-exclusive, royalty-free licence to host, store, display, and distribute that content
                as necessary to operate and promote the Platform. You represent that you own or have all rights,
                licences, and consents needed to publish and sell the content.
              </p>
            </div>
            <div className="terms-subsection">
              <h3>8.2 Platform Content</h3>
              <p>
                The Platform and its original content, features, and functionality are owned by KRE8 and are
                protected by copyright, trademark, and other intellectual property laws.
              </p>
            </div>
            <div className="terms-subsection">
              <h3>8.3 Copyright Complaints</h3>
              <p>
                If you believe content on the Platform infringes your copyright, send a notice to{' '}
                <a href="mailto:use.kre8@gmail.com">use.kre8@gmail.com</a> identifying the work, the infringing
                content, your contact details, and a statement that you have a good-faith belief the use is
                unauthorised. We will review and remove infringing content where appropriate and may suspend repeat
                infringers.
              </p>
            </div>
          </section>

          <section className="terms-section">
            <h2>9. Privacy</h2>
            <p>
              Your privacy is important to us. Please review our <Link to="/privacy">Privacy Policy</Link>, which
              also governs your use of the Platform, to understand how we collect, use, and protect your
              information.
            </p>
          </section>

          <section className="terms-section">
            <h2>10. Disclaimers</h2>
            <p>
              The Platform is provided on an "AS IS" and "AS AVAILABLE" basis. KRE8 makes no warranties, expressed
              or implied, and hereby disclaims all other warranties including, without limitation, implied
              warranties or conditions of merchantability, fitness for a particular purpose, or non-infringement.
            </p>
          </section>

          <section className="terms-section">
            <h2>11. Limitation of Liability</h2>
            <p>
              In no event shall KRE8, our directors, employees, partners, agents, suppliers, or affiliates be liable
              for any indirect, incidental, special, consequential, or punitive damages, including without
              limitation, loss of profits, data, use, goodwill, or other intangible losses.
            </p>
          </section>

          <section className="terms-section">
            <h2>12. Termination</h2>
            <p>
              We may terminate or suspend your account and bar access to the service immediately, without prior
              notice or liability, if you breach these Terms. You may stop using the Platform and request closure of
              your account at any time.
            </p>
          </section>

          <section className="terms-section">
            <h2>13. Governing Law &amp; Dispute Resolution</h2>
            <p>
              These Terms are governed by the laws of the Federal Republic of Nigeria. Any dispute arising from or
              relating to these Terms or the Platform shall be subject to the exclusive jurisdiction of the courts
              of the Federal Capital Territory, Abuja, Nigeria.
            </p>
          </section>

          <section className="terms-section">
            <h2>14. Changes to Terms</h2>
            <p>
              We reserve the right, at our sole discretion, to modify or replace these Terms at any time. If a
              revision is material, we will provide reasonable notice before the new terms take effect. The "Last
              updated" date at the top of this page shows the current version.
            </p>
          </section>

          <section className="terms-section">
            <h2>15. Contact Information</h2>
            <p>
              If you have any questions about these Terms of Service, please contact us at:
            </p>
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
