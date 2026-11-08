import React from 'react';
import { Link } from 'react-router-dom';
import './TermsOfService.css';

const LAST_UPDATED = 'November 8, 2026';

const RefundPolicy = () => {
  return (
    <div className="terms-page">
      <div className="terms-container">
        <div className="terms-header">
          <Link to="/" className="back-link">
            &larr; Back to Homepage
          </Link>
          <h1 className="terms-heading">KRE8 Refund &amp; Cancellation Policy</h1>
          <p className="terms-subheading">
            Last updated: {LAST_UPDATED}
          </p>
        </div>

        <div className="terms-content">
          <section className="terms-section">
            <h2>1. Scope</h2>
            <p>
              This Refund &amp; Cancellation Policy explains when purchases of Drops on KRE8 can be refunded. It
              forms part of, and should be read together with, our <Link to="/terms">Terms of Service</Link>.
            </p>
          </section>

          <section className="terms-section">
            <h2>2. Digital Content &amp; Immediate Delivery</h2>
            <p>
              Drops are digital content that is delivered immediately when you unlock them. Once you have unlocked
              and accessed a Drop, the purchase is generally final and non-refundable, because the content cannot be
              returned or "un-delivered".
            </p>
          </section>

          <section className="terms-section">
            <h2>3. When We Will Issue a Refund</h2>
            <p>We will issue a refund in the following limited circumstances:</p>
            <ul>
              <li><strong>Failed charge after payment:</strong> where your payment was taken but the unlock failed to complete on our side.</li>
              <li><strong>Duplicate charge:</strong> where you were charged more than once for the same Drop.</li>
              <li><strong>Unauthorised transaction:</strong> where a payment was made from your account without your authorisation and this is confirmed with our payment processor.</li>
              <li><strong>Non-delivery:</strong> where a Drop you paid for is not accessible and we are unable to make it accessible.</li>
            </ul>
          </section>

          <section className="terms-section">
            <h2>4. When We Will Not Issue a Refund</h2>
            <ul>
              <li>You changed your mind after unlocking a Drop.</li>
              <li>You did not like the content, or it did not meet your expectations.</li>
              <li>You already accessed or downloaded the content.</li>
              <li>You claim a refund simply because the content is also available elsewhere.</li>
            </ul>
          </section>

          <section className="terms-section">
            <h2>5. How to Request a Refund</h2>
            <p>
              To request a refund, email <a href="mailto:use.kre8@gmail.com">use.kre8@gmail.com</a> with your
              transaction reference, the Drop concerned, and the reason for your request. Please make your request
              promptly, and where possible within 14 days of the transaction. We will review each request and aim to
              respond within a reasonable time.
            </p>
          </section>

          <section className="terms-section">
            <h2>6. Chargebacks &amp; Payment Disputes</h2>
            <p>
              If you raise a chargeback or dispute with your bank or card issuer instead of contacting us first, we
              may suspend your account while the dispute is investigated. We encourage you to contact us before
              raising a dispute so we can resolve the issue directly.
            </p>
          </section>

          <section className="terms-section">
            <h2>7. Effect on Creator Earnings</h2>
            <p>
              Where we refund a purchase, the corresponding amount — including any platform commission — may be
              deducted from the creator's balance, in line with the <Link to="/creator-agreement">Creator
              Agreement</Link>.
            </p>
          </section>

          <section className="terms-section">
            <h2>8. Your Statutory Rights</h2>
            <p>
              Nothing in this policy is intended to exclude or limit any right you have under applicable Nigerian
              consumer protection law, including the Federal Competition and Consumer Protection Act. Where the law
              gives you a right that conflicts with this policy, the law prevails.
            </p>
          </section>

          <section className="terms-section">
            <h2>9. Changes &amp; Contact</h2>
            <p>
              We may update this policy from time to time. The "Last updated" date above shows the current version.
              Questions? Contact us at <a href="mailto:use.kre8@gmail.com">use.kre8@gmail.com</a>.
            </p>
          </section>
        </div>

        <div className="terms-footer">
          <p className="terms-note">
            This Refund &amp; Cancellation Policy explains when purchases of Drops on KRE8 can be refunded.
          </p>
          <div className="terms-actions">
            <Link to="/terms" className="btn btn-secondary">
              Terms of Service
            </Link>
            <Link to="/creator-agreement" className="btn btn-secondary">
              Creator Agreement
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RefundPolicy;
