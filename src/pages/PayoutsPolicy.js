import React from 'react';
import { Link } from 'react-router-dom';
import './TermsOfService.css';

const LAST_UPDATED = 'November 8, 2026';

const PayoutsPolicy = () => {
  return (
    <div className="terms-page">
      <div className="terms-container">
        <div className="terms-header">
          <Link to="/" className="back-link">
            &larr; Back to Homepage
          </Link>
          <h1 className="terms-heading">KRE8 Payout &amp; Fees Policy</h1>
          <p className="terms-subheading">
            Last updated: {LAST_UPDATED}
          </p>
        </div>

        <div className="terms-content">
          <section className="terms-section">
            <h2>1. Scope</h2>
            <p>
              This policy explains how creators earn money on KRE8 and how payouts work. It forms part of, and
              should be read together with, our <Link to="/creator-agreement">Creator Agreement</Link> and{' '}
              <Link to="/terms">Terms of Service</Link>.
            </p>
          </section>

          <section className="terms-section">
            <h2>2. Your Balance</h2>
            <p>
              When a viewer unlocks one of your Drops, your share of that sale is credited to your creator balance.
              Your balance reflects amounts earned from completed, non-refunded sales.
            </p>
          </section>

          <section className="terms-section">
            <h2>3. Commission &amp; Fees</h2>
            <ul>
              <li><strong>Platform commission:</strong> KRE8 charges 10% of the gross price of each Drop sold.</li>
              <li><strong>Your share:</strong> the remaining 90% is credited to your creator balance.</li>
              <li><strong>Rate lock:</strong> the commission rate applied to a transaction is fixed at the time of purchase.</li>
              <li>
                <strong>Third-party charges:</strong> any charges applied by your bank or by our payment processor
                (Paystack) in the course of a payout are not set by KRE8 and are your responsibility.
              </li>
            </ul>
          </section>

          <section className="terms-section">
            <h2>4. Minimum Payout</h2>
            <p>
              The minimum payout is <strong>₦100</strong>. Balances below this amount are held in your wallet until
              the minimum is reached.
            </p>
          </section>

          <section className="terms-section">
            <h2>5. Bank Account Requirements</h2>
            <ul>
              <li>Payouts are made to a nominated Nigerian bank account through Paystack.</li>
              <li>You must provide accurate account details and keep them up to date.</li>
              <li>Payouts sent to incorrect details you provided are not the responsibility of KRE8.</li>
            </ul>
          </section>

          <section className="terms-section">
            <h2>6. When Payouts Are Processed</h2>
            <p>
              Payouts are processed on request, or automatically once your balance meets the minimum payout. We may
              review a payout before processing it — for example to confirm it complies with this policy and the
              Creator Agreement.
            </p>
          </section>

          <section className="terms-section">
            <h2>7. Refunds &amp; Adjustments</h2>
            <p>
              If a purchase is refunded, the corresponding amount, including the platform commission, may be
              deducted from your balance. See our <Link to="/refunds">Refund &amp; Cancellation Policy</Link> for the
              cases in which refunds are issued.
            </p>
          </section>

          <section className="terms-section">
            <h2>8. Taxes</h2>
            <p>
              You are responsible for any taxes, levies, and reporting obligations on your earnings. Where required
              by law, we may deduct or withhold applicable taxes.
            </p>
          </section>

          <section className="terms-section">
            <h2>9. Failed Payouts</h2>
            <p>
              If a payout fails — for example due to incorrect bank details — the amount returns to your balance and
              you may correct your details and request it again.
            </p>
          </section>

          <section className="terms-section">
            <h2>10. Changes &amp; Contact</h2>
            <p>
              We may update this policy from time to time. The "Last updated" date above shows the current version.
              Questions about earnings or payouts? Contact us at{' '}
              <a href="mailto:use.kre8@gmail.com">use.kre8@gmail.com</a>.
            </p>
          </section>
        </div>

        <div className="terms-footer">
          <p className="terms-note">
            This Payout &amp; Fees Policy explains how creators earn and get paid on KRE8.
          </p>
          <div className="terms-actions">
            <Link to="/creator-agreement" className="btn btn-secondary">
              Creator Agreement
            </Link>
            <Link to="/refunds" className="btn btn-secondary">
              Refund Policy
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PayoutsPolicy;
