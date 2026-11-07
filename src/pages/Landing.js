import React from 'react';
import { Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { FaInstagram, FaXTwitter, FaEnvelope, FaWhatsapp } from 'react-icons/fa6';
import { DEFAULT_TITLE, DEFAULT_DESCRIPTION, SITE_URL, DEFAULT_OG_IMAGE } from '../seo/siteSeo';
import './Landing.css';

const LOGO_SRC = '/Logo.png?v=20261029';
const LOGO_TEXT_SRC = '/logotext.png?v=20261029';

const Landing = () => {
  const year = new Date().getFullYear();

  return (
    <div className="lp">
      <Helmet>
        <title>{DEFAULT_TITLE}</title>
        <meta name="description" content={DEFAULT_DESCRIPTION} />
        <link rel="canonical" href={`${SITE_URL}/`} />
        <meta property="og:title" content={DEFAULT_TITLE} />
        <meta property="og:description" content={DEFAULT_DESCRIPTION} />
        <meta property="og:url" content={`${SITE_URL}/`} />
        <meta property="og:image" content={DEFAULT_OG_IMAGE} />
        <meta name="twitter:title" content={DEFAULT_TITLE} />
        <meta name="twitter:description" content={DEFAULT_DESCRIPTION} />
        <meta name="twitter:image" content={DEFAULT_OG_IMAGE} />
      </Helmet>

      <nav className="lp-nav" aria-label="Landing">
        <div className="lp-wrap lp-nav-inner">
          <Link to="/" className="lp-logo" aria-label="KRE8 home">
            <img src={LOGO_SRC} alt="KRE8" className="lp-logo-img" />
          </Link>
          <Link to="/auth?mode=signup" className="lp-btn lp-btn-sm">
            Start Creating
          </Link>
        </div>
      </nav>

      <main id="top">
        <header className="lp-wrap lp-hero">
          <div>
            <span className="lp-tag">For Nigerian creators</span>
            <h1 className="lp-h1">
              Create what they love. <em>Get paid for it.</em>
            </h1>
            <p className="lp-lead">
              Is that idea or concept too good for people to experience for free? Give them a way to pay for it. KRE8 has built
              a simpler way for creators to share exclusive music, videos and other content with fans
              who want access.
            </p>
            <div className="lp-cta">
              <Link to="/auth?mode=signup" className="lp-btn">
                Start Creating
              </Link>
              <Link to="/browse-creatives" className="lp-btn lp-btn-o">
                Browse Creatives
              </Link>
            </div>
          </div>

          <div className="lp-stage" aria-hidden="true">
            <div className="lp-pc lp-a">
              <svg className="lp-art" viewBox="0 0 200 330" preserveAspectRatio="xMidYMid slice">
                <rect width="200" height="330" fill="#1C1C1C" />
                <g fill="#31C58C">
                  <rect x="20" y="130" width="12" height="60" />
                  <rect x="42" y="105" width="12" height="110" />
                  <rect x="64" y="120" width="12" height="80" />
                  <rect x="86" y="85" width="12" height="150" />
                </g>
                <g fill="#31C58C" opacity=".28">
                  <rect x="108" y="112" width="12" height="96" />
                  <rect x="130" y="98" width="12" height="124" />
                  <rect x="152" y="132" width="12" height="56" />
                  <rect x="174" y="120" width="12" height="80" />
                </g>
              </svg>
              <span className="lp-st">
                <svg viewBox="0 0 24 24">
                  <path d="M8 5v14l11-7z" />
                </svg>
                Preview
              </span>
              <div className="lp-cp">
                New single<span>Full track</span>
              </div>
            </div>

            <div className="lp-pc lp-b">
              <svg className="lp-art" viewBox="0 0 200 250" preserveAspectRatio="xMidYMid slice">
                <rect width="200" height="250" fill="#24844F" />
                <circle cx="100" cy="115" r="46" fill="#EBE7E0" />
                <path d="M88 94v42l36-21z" fill="#1C1C1C" />
              </svg>
              <span className="lp-st">
                <svg viewBox="0 0 24 24">
                  <rect x="5" y="11" width="14" height="9" rx="2" />
                  <path d="M8 11V8a4 4 0 0 1 8 0v3" />
                </svg>
                Locked
              </span>
              <div className="lp-cp">
                Full video<span>Pay to unlock</span>
              </div>
            </div>

            <div className="lp-pc lp-c">
              <svg className="lp-art" viewBox="0 0 200 250" preserveAspectRatio="xMidYMid slice">
                <rect width="200" height="250" fill="#EBE7E0" />
                <rect
                  x="36"
                  y="34"
                  width="128"
                  height="116"
                  rx="14"
                  fill="#fff"
                  stroke="#1C1C1C"
                  strokeWidth="4"
                />
                <path
                  d="M58 72h84M58 96h84M58 120h52"
                  stroke="#24844F"
                  strokeWidth="8"
                  strokeLinecap="round"
                />
              </svg>
              <span className="lp-st lp-st-u">
                <svg viewBox="0 0 24 24">
                  <path d="m5 12 5 5 9-10" />
                </svg>
                Unlocked
              </span>
              <div className="lp-cp">
                Exclusive content<span>Yours</span>
              </div>
            </div>
          </div>
        </header>

        <div className="lp-strip" aria-hidden="true">
          <div>
            <span>
              Create. Share. Get Paid.<b>·</b>
            </span>
            <span>
              Create. Share. Get Paid.<b>·</b>
            </span>
            <span>
              Create. Share. Get Paid.<b>·</b>
            </span>
            <span>
              Create. Share. Get Paid.<b>·</b>
            </span>
            <span>
              Create. Share. Get Paid.<b>·</b>
            </span>
            <span>
              Create. Share. Get Paid.<b>·</b>
            </span>
            <span>
              Create. Share. Get Paid.<b>·</b>
            </span>
            <span>
              Create. Share. Get Paid.<b>·</b>
            </span>
          </div>
        </div>

        <section className="lp-wrap lp-sup" id="how" aria-labelledby="sup-h">
          <h2 id="sup-h" className="lp-h2">
            Turn your audience into <em>paying supporters.</em>
          </h2>
          <p className="lp-intro">
            You already put time into making music, videos and other creative work. KRE8 helps you
            earn directly from the people who want more of it.
          </p>
          <ol className="lp-steps">
            <li className="lp-step">
              <b>1</b>
              <h3>Share a preview.</h3>
              <p>Give your audience a reason to look forward to your next release.</p>
            </li>
            <li className="lp-step">
              <b>2</b>
              <h3>Publish the full content.</h3>
              <p>Bring interested fans to your dedicated creator page on KRE8.</p>
            </li>
            <li className="lp-step">
              <b>3</b>
              <h3>Get paid for access.</h3>
              <p>Let fans pay to unlock the music, video or exclusive content they came for.</p>
            </li>
          </ol>
          <div className="lp-choose">You choose what to share, what to charge and when to release it.</div>
        </section>

        <div className="lp-wrap">
          <section className="lp-band" aria-labelledby="band-h">
            <div>
              <h2 id="band-h" className="lp-h2">
                Your audience wants more. <em>Let them pay for it.</em>
              </h2>
              <p>Create. Share. Get Paid.</p>
            </div>
            <div className="lp-cta">
              <Link to="/auth?mode=signup" className="lp-btn">
                Start Creating
              </Link>
              <Link to="/browse-creatives" className="lp-btn lp-btn-o">
                Browse Creatives
              </Link>
            </div>
          </section>
        </div>
      </main>

      <footer className="lp-footer">
        <div className="lp-wrap lp-fg">
          <div className="lp-fg-brand">
            <Link to="/" className="lp-logo" aria-label="KRE8 home">
              <img src={LOGO_SRC} alt="KRE8" className="lp-logo-img lp-logo-img--foot" />
            </Link>
            <p>
              Create. Share. Get Paid. A simpler way for Nigerian content creators to earn from the
              music, videos and other content their fans want.
            </p>
            <ul className="lp-social" aria-label="Contact and social links">
              <li>
                <a href="mailto:use.kre8@gmail.com" aria-label="Email us">
                  <FaEnvelope aria-hidden="true" />
                </a>
              </li>
              <li>
                <a
                  href="https://instagram.com/try.kre8"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Instagram"
                >
                  <FaInstagram aria-hidden="true" />
                </a>
              </li>
              <li>
                <a
                  href="https://x.com/usekre8"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="X"
                >
                  <FaXTwitter aria-hidden="true" />
                </a>
              </li>
              <li>
                <a
                  href="https://wa.me/2347054304225"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="WhatsApp"
                >
                  <FaWhatsapp aria-hidden="true" />
                </a>
              </li>
            </ul>
          </div>

          <nav className="lp-fg-col" aria-label="Explore">
            <h4>Explore</h4>
            <ul>
              <li>
                <Link to="/browse-creatives">Browse Creatives</Link>
              </li>
              <li>
                <Link to="/blog">Blog</Link>
              </li>
              <li>
                <Link to="/auth?mode=signup">Sign Up</Link>
              </li>
              <li>
                <a href="#how">How it works</a>
              </li>
            </ul>
          </nav>

          <nav className="lp-fg-col" aria-label="Company">
            <h4>Company</h4>
            <ul>
              <li>
                <Link to="/about">About Us</Link>
              </li>
              <li>
                <Link to="/meet-the-team">Meet the Team</Link>
              </li>
              <li>
                <Link to="/contact">Contact</Link>
              </li>
            </ul>
          </nav>

          <nav className="lp-fg-col" aria-label="Legal">
            <h4>Legal</h4>
            <ul>
              <li>
                <Link to="/terms">Terms of Service</Link>
              </li>
              <li>
                <Link to="/privacy">Privacy Policy</Link>
              </li>
            </ul>
          </nav>
        </div>

        <div className="lp-wrap lp-big-wrap">
          <img
            src={LOGO_TEXT_SRC}
            alt=""
            className="lp-big"
            aria-hidden="true"
            draggable="false"
          />
        </div>
        <div className="lp-legal">
          <div className="lp-wrap">
            © {year} KRE8 by MONARCHLTD. All rights reserved. KRE8® is a registered trademark of
            MONARCHLTD Limited.
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Landing;
