import React from 'react';
import { Helmet } from 'react-helmet-async';
import HomepageCTA from '../components/HomepageCTA';
import { LuTarget, LuUsers, LuRocket, LuZap, LuStar, LuMail, LuMapPin, LuPhone } from 'react-icons/lu';
import './Contact.css';

const About = () => {
  return (
    <div className="contact-page-wrapper">
      <Helmet>
        <title>About KRE8 — Create. Share. Get Paid.</title>
        <meta
          name="description"
          content="KRE8 is a creator-first marketplace in Nigeria. Publish Drops — music, video, photos, and digital work — sell to your audience, and get paid."
        />
        <meta property="og:title" content="About KRE8 — Create. Share. Get Paid." />
        <meta
          property="og:description"
          content="KRE8 is a creator-first marketplace in Nigeria. Publish Drops, sell to your audience, and get paid."
        />
        <meta property="og:url" content="https://kre8.ng/about" />
        <meta name="twitter:title" content="About KRE8 — Create. Share. Get Paid." />
        <meta
          name="twitter:description"
          content="KRE8 is a creator-first marketplace in Nigeria. Publish Drops, sell to your audience, and get paid."
        />
      </Helmet>
      <main className="contact-main">
        <div className="contact-container">
          <div className="contact-grid">
            <div className="contact-info-col">
              <h1 className="contact-title">About KRE8</h1>

              <div className="contact-subtitle">
                <p>
                  KRE8 is a creator-first marketplace for Nigeria. You publish a{' '}
                  <strong>Drop</strong> — music, video, photos, or other digital work — and people buy
                  it on the feed. We handle checkout and pay you out to your bank.
                </p>

                <p>Create. Share. Get Paid.</p>

                <p>
                  This is not a job board. It is a place to sell what you already make to the audience
                  you are building — without waiting on a brief or a middleman.
                </p>
              </div>

              <div className="contact-info-list">
                <div className="info-item">
                  <div className="info-icon-box">
                    <LuTarget />
                  </div>
                  <div className="info-text">
                    <label>Our Mission</label>
                    <span>
                      Give Nigerian creators a simple way to monetise digital work: publish a Drop,
                      get paid in naira, and keep control of price and content.
                    </span>
                  </div>
                </div>

                <div className="info-item">
                  <div className="info-icon-box">
                    <LuUsers />
                  </div>
                  <div className="info-text">
                    <label>Who it’s for</label>
                    <span>
                      Musicians, video editors, photographers, designers, and anyone shipping digital
                      work. Buyers discover Drops on the home feed, preview what is public, and unlock
                      the rest after payment.
                    </span>
                  </div>
                </div>

                <div className="info-item">
                  <div className="info-icon-box">
                    <LuRocket />
                  </div>
                  <div className="info-text">
                    <label>How money works</label>
                    <span>
                      Checkout runs on Paystack. Creators verify a Nigerian bank account before their
                      first Drop. After a sale, the bulk of the list price is paid out to that account;
                      the platform keeps a small share to run the product.
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="contact-form-col">
              <div className="contact-card">
                <div className="contact-form-styled">
                  <h3 className="features-title">Why KRE8</h3>

                  <div className="features-list">
                    <div className="feature-item">
                      <div className="feature-icon">
                        <LuStar />
                      </div>
                      <div className="feature-content">
                        <h4>Your work, your price</h4>
                        <p>
                          Set free or paid Drops. Paid media can preview on the feed, then lock until
                          the buyer unlocks.
                        </p>
                      </div>
                    </div>

                    <div className="feature-item">
                      <div className="feature-icon">
                        <LuUsers />
                      </div>
                      <div className="feature-content">
                        <h4>Feed-first discovery</h4>
                        <p>
                          Drops live on the home feed. Share a link and it opens that Drop in context —
                          no dead catalog page in the way.
                        </p>
                      </div>
                    </div>

                    <div className="feature-item">
                      <div className="feature-icon">
                        <LuZap />
                      </div>
                      <div className="feature-content">
                        <h4>Built for Nigeria</h4>
                        <p>
                          Naira pricing, local bank payouts, and a product designed around how creators
                          here actually ship and get paid.
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="contact-info-section">
                    <h4>Get in Touch</h4>
                    <div className="mini-contact-info">
                      <div className="mini-info-item">
                        <LuMail className="mini-icon" />
                        <a href="mailto:use.kre8@gmail.com">use.kre8@gmail.com</a>
                      </div>
                      <div className="mini-info-item">
                        <LuPhone className="mini-icon" />
                        <span>07054304225</span>
                      </div>
                      <div className="mini-info-item">
                        <LuMapPin className="mini-icon" />
                        <span>Abuja, Nigeria</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
        <HomepageCTA />
      </main>
    </div>
  );
};

export default About;
