import React from 'react';
import { Link } from 'react-router-dom';
import './TermsOfService.css';

const LAST_UPDATED = 'November 8, 2026';

const CreatorAgreement = () => {
  return (
    <div className="terms-page">
      <div className="terms-container">
        <div className="terms-header">
          <Link to="/" className="back-link">
            &larr; Back to Homepage
          </Link>
          <h1 className="terms-heading">KRE8 Creator Agreement</h1>
          <p className="terms-subheading">
            Last updated: {LAST_UPDATED}
          </p>
        </div>

        <div className="terms-content">
          <section className="terms-section">
            <h2>1. Scope</h2>
            <p>
              This Creator Agreement applies to any user who publishes Drops and earns money on KRE8. It forms part
              of, and should be read together with, our <Link to="/terms">Terms of Service</Link>. Where this
              agreement and the Terms conflict on earnings or payouts, this agreement controls.
            </p>
          </section>

          <section className="terms-section">
            <h2>2. Eligibility</h2>
            <p>
              You must be at least 18 years old to publish Drops and receive payouts. By publishing, you confirm
              that you meet this requirement.
            </p>
          </section>

          <section className="terms-section">
            <h2>3. Publishing &amp; Warranties</h2>
            <p>By publishing a Drop, you represent and warrant that:</p>
            <ul>
              <li>you own the content, or have all rights, licences, and consents needed to sell it</li>
              <li>the content does not infringe anyone's copyright, trademark, or other rights</li>
              <li>the content complies with our <Link to="/guidelines">Community Guidelines</Link> and applicable law</li>
              <li>any people featured in the content have consented to its publication and sale</li>
            </ul>
          </section>

          <section className="terms-section">
            <h2>4. Pricing &amp; Commission</h2>
            <p>
              You set the price of each Drop. KRE8 charges a platform commission of <strong>10%</strong> of the
              gross price of each Drop sold, and the remaining <strong>90%</strong> is credited to your creator
              balance. The commission rate applied to a transaction is fixed at the time of purchase.
            </p>
          </section>

          <section className="terms-section">
            <h2>5. Payouts</h2>
            <ul>
              <li>Balances are paid out to your nominated Nigerian bank account through Paystack.</li>
              <li>Payouts are processed on request, or automatically once your balance reaches the minimum payout of <strong>₦100</strong>.</li>
              <li>Balances below the minimum are held in your wallet until the minimum is reached.</li>
              <li>You are responsible for keeping your bank account details accurate and up to date.</li>
              <li>We may review payouts before processing them, for example to confirm compliance with this agreement.</li>
            </ul>
          </section>

          <section className="terms-section">
            <h2>6. Taxes</h2>
            <p>
              You are solely responsible for any taxes, levies, and reporting obligations arising from your
              earnings on KRE8. Where required by law, we may deduct or withhold applicable taxes.
            </p>
          </section>

          <section className="terms-section">
            <h2>7. Refunds &amp; Disputes</h2>
            <p>
              Unlocked digital content is non-refundable except where a charge fails after payment was taken, or
              where a viewer is charged more than once for the same Drop. Where we issue a refund for such a case,
              the corresponding amount (including commission) may be deducted from your balance.
            </p>
          </section>

          <section className="terms-section">
            <h2>8. Licence to KRE8</h2>
            <p>
              You retain ownership of your content. By publishing, you grant KRE8 a worldwide, non-exclusive,
              royalty-free licence to host, store, display, and distribute your content as necessary to operate and
              promote the Platform.
            </p>
          </section>

          <section className="terms-section">
            <h2>9. Suspension &amp; Termination</h2>
            <p>
              We may suspend or terminate your creator account, and remove content, if you breach this agreement or
              our <Link to="/guidelines">Community Guidelines</Link>. Where lawful and appropriate, any balance
              properly owed to you for compliant sales may still be paid out, subject to review.
            </p>
          </section>

          <section className="terms-section">
            <h2>10. Independent Contractor</h2>
            <p>
              You act as an independent creator. Nothing in this agreement creates an employment, agency, or
              partnership relationship between you and KRE8.
            </p>
          </section>

          <section className="terms-section">
            <h2>11. Changes</h2>
            <p>
              We may update this Creator Agreement from time to time. If a change is material, we will provide
              reasonable notice. The "Last updated" date above shows the current version.
            </p>
          </section>

          <section className="terms-section">
            <h2>12. Governing Law &amp; Contact</h2>
            <p>
              This agreement is between you and MONARCHLTD Limited (trading as KRE8), and is governed by the laws
              of the Federal Republic of Nigeria. Questions? Contact us at{' '}
              <a href="mailto:use.kre8@gmail.com">use.kre8@gmail.com</a>.
            </p>
          </section>
        </div>

        <div className="terms-footer">
          <p className="terms-note">
            This Creator Agreement applies to creators who earn money on KRE8.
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

export default CreatorAgreement;
