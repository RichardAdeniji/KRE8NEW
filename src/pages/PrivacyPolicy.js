import React from 'react';
import { Link } from 'react-router-dom';
import { LuShield, LuEye, LuDatabase, LuUserCheck, LuClock, LuMail } from 'react-icons/lu';
import './PrivacyPolicy.css';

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
                <li>Profile information (skills, portfolio, bio, location)</li>
                <li>Payment information for transactions (processed securely)</li>
                <li>Communication history with other users</li>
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
                <p>Create and manage your profile, connect you with opportunities, process payments, and facilitate communications between users.</p>
              </div>

              <div className="use-case">
                <h4>Personalization</h4>
                <p>Customize your experience, show relevant gigs and creators, and provide personalized recommendations.</p>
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
              <ul>
                <li>Payment processors for transaction handling</li>
                <li>Cloud hosting providers for data storage</li>
                <li>Analytics providers for platform optimization</li>
                <li>Communication services for user notifications</li>
              </ul>

              <h3>Legal Requirements</h3>
              <p>We may disclose information when required by law or to protect our rights, property, or safety.</p>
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
                <li><strong>Payment Security:</strong> PCI-compliant payment processing</li>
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
              <h3>Access and Correction</h3>
              <p>You can access, update, or delete your personal information through your account settings at any time.</p>

              <h3>Data Portability</h3>
              <p>You can request a copy of your data in a machine-readable format.</p>

              <h3>Marketing Communications</h3>
              <p>You can opt out of marketing emails while receiving essential account communications.</p>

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
              <p>Our services are not intended for children under 18. We do not knowingly collect personal information from children under 18. If we become aware that we have collected information from a child under 18, we will take steps to delete such information immediately.</p>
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
              <p>Your continued use of our services after any changes constitutes acceptance of the updated policy.</p>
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
