import React from 'react';
import { Link } from 'react-router-dom';
import { LuShield, LuEye, LuDatabase, LuUserCheck, LuClock, LuMail } from 'react-icons/lu';
import './PrivacyPolicy.css';

const LAST_UPDATED = 'November 8, 2026';

const PrivacyPolicy = () => {
  return (
    <div className="privacy-policy-container">
      {/* Header */}
      <header className="privacy-header">
        <div className="privacy-header-content">
          <Link to="/" className="back-link">
            ← Back to Homepage
          </Link>
          <div className="privacy-title-section">
            <h1>Privacy Policy</h1>
            <p className="privacy-subtitle">Your privacy is our priority. Learn how we collect, use, and protect your information.</p>
            <p className="privacy-updated">Last updated: {LAST_UPDATED}</p>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="privacy-main">
        <div className="privacy-content">
          
          {/* Information We Collect */}
          <section className="privacy-section">
            <div className="section-header">
              <LuShield className="section-icon" />
              <h2>Information We Collect</h2>
            </div>
            <div className="section-content">
              <h3>Personal Information</h3>
              <p>When you create an account or use our services, we collect information that identifies you, including:</p>
              <ul>
                <li>Full name, email address, and phone number</li>
                <li>Profile information (username, bio, profile picture, location, social links)</li>
                <li>Content you publish or unlock, and your purchase history on the Platform</li>
                <li>Payout details such as your bank account name, number, and bank code (creators only)</li>
                <li>Payment information for transactions (processed securely by our payment provider)</li>
                <li>Communication history with other users and with our support team</li>
                <li>Usage data and preferences</li>
              </ul>

              <h3>Automatically Collected Information</h3>
              <p>We automatically collect certain technical information when you visit our platform:</p>
              <ul>
                <li>IP address and device information</li>
                <li>Browser type and operating system</li>
                <li>Pages visited and time spent on our platform</li>
                <li>Cookies and similar tracking technologies</li>
              </ul>
            </div>
          </section>

          {/* How We Use Your Information */}
          <section className="privacy-section">
            <div className="section-header">
              <LuEye className="section-icon" />
              <h2>How We Use Your Information</h2>
            </div>
            <div className="section-content">
              <p>We use the information we collect to provide, maintain, and improve our services:</p>
              
              <div className="use-case">
                <h4>Service Provision</h4>
                <p>Create and manage your profile, publish and unlock Drops, process payments, credit creator balances, and facilitate communications between users.</p>
              </div>

              <div className="use-case">
                <h4>Personalization</h4>
                <p>Customize your experience, show relevant Drops and creators, and provide personalized recommendations.</p>
              </div>

              <div className="use-case">
                <h4>Communication</h4>
                <p>Send you important updates, security alerts, and support messages related to your account and transactions.</p>
              </div>

              <div className="use-case">
                <h4>Analytics & Improvement</h4>
                <p>Analyze usage patterns to improve our platform, develop new features, and optimize user experience.</p>
              </div>
            </div>
          </section>

          {/* Information Sharing & Disclosure */}
          <section className="privacy-section">
            <div className="section-header">
              <LuDatabase className="section-icon" />
              <h2>Information Sharing & Disclosure</h2>
            </div>
            <div className="section-content">
              <p>We do not sell your personal information. We only share information in limited circumstances:</p>
              
              <h3>With Other Users</h3>
              <ul>
                <li>Your profile information is visible to other users for platform functionality</li>
                <li>Communication between users is visible to participants in conversations</li>
                <li>Transaction information is shared between relevant parties</li>
              </ul>

              <h3>Service Providers</h3>
              <p>We share information with service providers who process it on our behalf, including:</p>
              <ul>
                <li><strong>Paystack</strong> — payment processing and bank payouts</li>
                <li><strong>Cloudflare R2</strong> — media and asset storage</li>
                <li><strong>Render</strong> — cloud hosting and infrastructure</li>
                <li>Email delivery and analytics providers that support platform operations</li>
              </ul>

              <h3>Legal Requirements</h3>
              <p>We may disclose information when required by law or to protect our rights, property, or safety.</p>

              <h3>Business Transfers</h3>
              <p>If the business is reorganised, merged, or sold, information may be transferred as part of that transaction, subject to this policy.</p>
            </div>
          </section>

          {/* Cookies & Tracking */}
          <section className="privacy-section">
            <div className="section-header">
              <LuShield className="section-icon" />
              <h2>Cookies &amp; Tracking</h2>
            </div>
            <div className="section-content">
              <p>We use cookies and similar technologies to keep you signed in, remember your preferences, measure how the Platform is used, and keep it secure.</p>
              <ul>
                <li><strong>Essential cookies:</strong> required for authentication, security, and core functionality</li>
                <li><strong>Preference cookies:</strong> remember settings such as your session choices</li>
                <li><strong>Analytics cookies:</strong> help us understand usage so we can improve the Platform</li>
              </ul>
              <p>On your first visit we show a notice seeking your acknowledgement of our use of cookies. You can also control or delete cookies through your browser settings, though disabling essential cookies may affect platform functionality.</p>
            </div>
          </section>

          {/* Data Security */}
          <section className="privacy-section">
            <div className="section-header">
              <LuUserCheck className="section-icon" />
              <h2>Data Security</h2>
            </div>
            <div className="section-content">
              <p>We implement industry-standard security measures to protect your information:</p>
              <ul>
                <li><strong>Encryption:</strong> Data is encrypted in transit and at rest</li>
                <li><strong>Access Controls:</strong> Limited access to user data on need-to-know basis</li>
                <li><strong>Regular Audits:</strong> Security assessments and vulnerability testing</li>
                <li><strong>Secure Infrastructure:</strong> Protected servers and network security</li>
                <li><strong>Payment Security:</strong> Payments are handled by a PCI-compliant payment processor</li>
              </ul>
            </div>
          </section>

          {/* Your Rights & Choices */}
          <section className="privacy-section">
            <div className="section-header">
              <LuUserCheck className="section-icon" />
              <h2>Your Rights & Choices</h2>
            </div>
            <div className="section-content">
              <p>Subject to applicable law, including the Nigeria Data Protection Act, you have the right to:</p>

              <h3>Access and Correction</h3>
              <p>You can access, update, or delete your personal information through your account settings at any time.</p>

              <h3>Data Portability</h3>
              <p>You can request a copy of your data in a machine-readable format.</p>

              <h3>Objection and Restriction</h3>
              <p>You can object to or request that we restrict certain processing of your personal information.</p>

              <h3>Marketing Communications</h3>
              <p>You can opt out of marketing emails while receiving essential account communications.</p>

              <h3>Lodge a Complaint</h3>
              <p>You have the right to lodge a complaint with the Nigeria Data Protection Commission (NDPC) if you believe your data has been handled unlawfully.</p>

              <h3>Cookies</h3>
              <p>You can control cookies through your browser settings, though this may affect platform functionality.</p>
            </div>
          </section>

          {/* Data Retention */}
          <section className="privacy-section">
            <div className="section-header">
              <LuClock className="section-icon" />
              <h2>Data Retention</h2>
            </div>
            <div className="section-content">
              <p>We retain your information only as long as necessary for the purposes outlined in this policy:</p>
              <ul>
                <li><strong>Active Accounts:</strong> Retained while you use our services</li>
                <li><strong>Legal Requirements:</strong> Retained as required by applicable laws</li>
                <li><strong>Deleted Accounts:</strong> Information is deleted within 30 days, except as required by law</li>
                <li><strong>Transaction Data:</strong> Retained for 7 years for tax and legal compliance</li>
              </ul>
            </div>
          </section>

          {/* Children's Privacy */}
          <section className="privacy-section">
            <div className="section-header">
              <LuShield className="section-icon" />
              <h2>Children's Privacy</h2>
            </div>
            <div className="section-content">
              <p>Our services are not intended for anyone under 18. Registration requires you to confirm that you are 18 years of age or older, and we record that confirmation on your account. We do not knowingly collect personal information from anyone under 18. If we become aware that we have collected information from a person under 18, we will take steps to delete such information and close the account.</p>
            </div>
          </section>

          {/* Changes to This Policy */}
          <section className="privacy-section">
            <div className="section-header">
              <LuClock className="section-icon" />
              <h2>Changes to This Policy</h2>
            </div>
            <div className="section-content">
              <p>We may update this privacy policy from time to time. We will notify you of any material changes by:</p>
              <ul>
                <li>Posting the updated policy on our platform</li>
                <li>Sending email notifications to registered users</li>
                <li>Displaying prominent notices on our platform</li>
              </ul>
              <p>The "Last updated" date at the top of this page shows the current version. Your continued use of our services after any changes constitutes acceptance of the updated policy.</p>
            </div>
          </section>

          {/* Contact Information */}
          <section className="privacy-section contact-section">
            <div className="section-header">
              <LuMail className="section-icon" />
              <h2>Contact Us</h2>
            </div>
            <div className="section-content">
              <p>If you have questions about this Privacy Policy or our data practices, please contact us:</p>
              <div className="contact-info">
                <div className="contact-item">
                  <strong>Data Controller:</strong> MONARCHLTD Limited (trading as KRE8), Abuja, Nigeria
                </div>
                <div className="contact-item">
                  <strong>Email:</strong> <a href="mailto:use.kre8@gmail.com">use.kre8@gmail.com</a>
                </div>
                <div className="contact-item">
                  <strong>General Inquiries:</strong> <a href="mailto:use.kre8@gmail.com">use.kre8@gmail.com</a>
                </div>
                <div className="contact-item">
                  <strong>Response Time:</strong> We respond to privacy inquiries within 30 days
                </div>
              </div>
            </div>
          </section>

        </div>
      </main>
    </div>
  );
};

export default PrivacyPolicy;
