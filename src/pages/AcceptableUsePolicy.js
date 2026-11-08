import React from 'react';
import { Link } from 'react-router-dom';
import './TermsOfService.css';

const LAST_UPDATED = 'November 8, 2026';

const AcceptableUsePolicy = () => {
  return (
    <div className="terms-page">
      <div className="terms-container">
        <div className="terms-header">
          <Link to="/" className="back-link">
            &larr; Back to Homepage
          </Link>
          <h1 className="terms-heading">KRE8 Community Guidelines</h1>
          <p className="terms-subheading">
            Acceptable Use Policy &middot; Last updated: {LAST_UPDATED}
          </p>
        </div>

        <div className="terms-content">
          <section className="terms-section">
            <h2>1. Purpose</h2>
            <p>
              KRE8 is a platform where creators publish and sell exclusive digital content ("Drops") to an adult
              audience. These Community Guidelines set out what is and is not allowed on the Platform, so that
              everyone can use it safely and lawfully. They form part of, and should be read together with, our{' '}
              <Link to="/terms">Terms of Service</Link>.
            </p>
          </section>

          <section className="terms-section">
            <h2>2. Who This Applies To</h2>
            <p>
              These guidelines apply to everyone who uses KRE8, including viewers, creators, and anyone who
              uploads, publishes, unlocks, or shares content on the Platform.
            </p>
          </section>

          <section className="terms-section">
            <h2>3. Prohibited Content</h2>
            <p>You may not upload, publish, or share content that:</p>
            <ul>
              <li>is unlawful, or promotes unlawful activity</li>
              <li>infringes the copyright, trademark, or other rights of any person</li>
              <li>is sexually explicit, obscene, or pornographic, or otherwise unlawful under Nigerian law</li>
              <li>sexualises or endangers minors in any way — this is strictly prohibited and reported to authorities</li>
              <li>depicts or encourages violence, self-harm, or terrorism</li>
              <li>constitutes harassment, bullying, or hate speech against any person or group</li>
              <li>shares another person's private information without consent (doxxing)</li>
              <li>is defamatory, fraudulent, or intended to scam or mislead</li>
              <li>contains malware, spyware, or other harmful code</li>
              <li>is non-consensual or was obtained unlawfully</li>
            </ul>
            <p>
              KRE8 is intended for users aged 18 and over, but it is <strong>not</strong> an adult-content
              platform. Sexually explicit or pornographic content is not permitted. If you are unsure whether
              content is appropriate, do not publish it.
            </p>
          </section>

          <section className="terms-section">
            <h2>4. Payment &amp; Access Integrity</h2>
            <p>To keep monetisation fair for creators, you may not:</p>
            <ul>
              <li>attempt to bypass, unlock, or access paid content without paying</li>
              <li>share your account, unlock links, or purchased content with others</li>
              <li>re-upload, resell, or redistribute content you unlocked from another creator</li>
              <li>misuse the payment system, including fraudulent chargebacks or payment disputes</li>
            </ul>
          </section>

          <section className="terms-section">
            <h2>5. Rights in Content</h2>
            <p>
              You may only publish content you own or are authorised to use. If you use music, video, images, or
              other material owned by someone else, you must have permission or a valid licence. See our{' '}
              <Link to="/copyright">Copyright Policy</Link> for how we handle infringement reports.
            </p>
          </section>

          <section className="terms-section">
            <h2>6. Enforcement</h2>
            <p>
              When we find content or behaviour that breaks these guidelines, we may take action including:
            </p>
            <ul>
              <li>removing or restricting the content</li>
              <li>issuing a warning</li>
              <li>temporarily suspending or permanently terminating the account</li>
              <li>withholding payouts relating to offending content, where appropriate</li>
              <li>reporting to law enforcement or other authorities where required</li>
            </ul>
            <p>
              Serious violations — especially anything involving minors or illegality — may result in immediate
              termination without prior notice.
            </p>
          </section>

          <section className="terms-section">
            <h2>7. Reporting a Violation</h2>
            <p>
              If you see content or behaviour that breaks these guidelines, report it to{' '}
              <a href="mailto:use.kre8@gmail.com">use.kre8@gmail.com</a> with a description and, where possible,
              a link. We review reports and take action where warranted.
            </p>
          </section>

          <section className="terms-section">
            <h2>8. Appeals</h2>
            <p>
              If you believe we have made a mistake — for example, content was removed in error — you may appeal
              by contacting us at the email above. We will review your appeal and respond.
            </p>
          </section>
        </div>

        <div className="terms-footer">
          <p className="terms-note">
            By using KRE8 you agree to follow these Community Guidelines as part of our Terms of Service.
          </p>
          <div className="terms-actions">
            <Link to="/terms" className="btn btn-secondary">
              Terms of Service
            </Link>
            <Link to="/copyright" className="btn btn-secondary">
              Copyright Policy
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AcceptableUsePolicy;
