import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { DEFAULT_TITLE, DEFAULT_DESCRIPTION, SITE_URL, DEFAULT_OG_IMAGE } from '../seo/siteSeo';
import './Landing.css';

const WAVE_HEIGHTS = [60, 110, 80, 150, 100, 170, 90, 130, 70, 120, 95, 60];

function formatNaira(n) {
  return '₦' + Number(n).toLocaleString('en-NG');
}

function starBurstPoints() {
  const pts = [];
  for (let i = 0; i < 28; i += 1) {
    const r = i % 2 ? 62 : 76;
    const a = (Math.PI * i) / 14 - Math.PI / 2;
    pts.push(`${(80 + r * Math.cos(a)).toFixed(1)},${(80 + r * Math.sin(a)).toFixed(1)}`);
  }
  return pts.join(' ');
}

const MARQUEE =
  'Create. Share. <em>Earn.</em><span>★</span>Your fans already love you. <em>Now they can support you.</em><span>★</span>₦5 a view. A million views. <em>Do the maths.</em><span>★</span>';

const Landing = () => {
  const [unlocks, setUnlocks] = useState(1000000);
  const [price, setPrice] = useState(5);
  const burstPoints = useMemo(() => starBurstPoints(), []);
  const total = unlocks * price;

  useEffect(() => {
    document.documentElement.style.scrollBehavior = 'smooth';
    return () => {
      document.documentElement.style.scrollBehavior = '';
    };
  }, []);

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
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter+Tight:wght@500;700;800&family=Instrument+Sans:wght@500;600&display=swap"
          rel="stylesheet"
        />
      </Helmet>

      <nav className="lp-nav" aria-label="Landing">
        <div className="wrap">
          <Link className="logo" to="/" aria-label="KRE8 home">
            kre<b>8</b>
          </Link>
          <ul>
            <li>
              <a href="#how">How it works</a>
            </li>
            <li>
              <a href="#fans">For fans</a>
            </li>
            <li>
              <a href="#join">Join Kre8</a>
            </li>
          </ul>
          <Link className="btn pri" to="/auth?mode=signup" style={{ padding: '10px 22px', fontSize: 16 }}>
            Start earning
          </Link>
        </div>
      </nav>

      <header className="lp-hero">
        <div className="wrap grid">
          <div>
            <span className="eyebrow">Real talk</span>
            <h1>
              Views don’t <span className="g">pay rent.</span>
            </h1>
            <p className="lead">
              You already post on TikTok for free. Kre8 turns the content you already make into paid
              drops, so your fans can finally support you.
            </p>
            <div className="ctas">
              <Link className="btn pri" to="/auth?mode=signup">
                Start earning →
              </Link>
              <a className="btn sec" href="#fans">
                I’m a fan →
              </a>
            </div>
            <p className="note">Free to join · Paid in naira · Bank or wallet payouts</p>
          </div>
          <div className="stack" aria-hidden="true">
            <svg className="burst" width="130" height="130" viewBox="0 0 160 160">
              <polygon points={burstPoints} fill="#31C48D" stroke="#1A1A1A" strokeWidth="3" />
              <text x="80" y="87" textAnchor="middle" fill="#1A1A1A">
                Creators
              </text>
              <text x="80" y="108" textAnchor="middle" fill="#1A1A1A">
                first
              </text>
            </svg>
            <div className="fcard a">
              <small>Your audience</small>
              <h4>Already watching</h4>
              <div className="faces">
                <i />
                <i />
                <i />
              </div>
            </div>
            <div className="fcard b">
              <small>Your earnings</small>
              <div className="big">₦</div>
              <h4 style={{ margin: 0 }}>Real earnings</h4>
            </div>
          </div>
        </div>
      </header>

      <div className="lp-marq" aria-hidden="true">
        <div dangerouslySetInnerHTML={{ __html: MARQUEE + MARQUEE + MARQUEE + MARQUEE }} />
      </div>

      <section id="how">
        <div className="wrap">
          <span className="eyebrow">For creators earning from drops</span>
          <h2>Three steps. That’s it.</h2>
          <p className="lead">Here’s how a drop earns for you.</p>
          <div className="steps">
            <div className="step">
              <span className="tag">New</span>
              <div className="n">1</div>
              <h3>Share a preview</h3>
              <p>Post the teaser on TikTok, Instagram, X or WhatsApp. Stop it right before the good part.</p>
            </div>
            <div className="step">
              <div className="n">2</div>
              <h3>Fans unlock it</h3>
              <p>The full video stays locked on Kre8 until they pay. It can cost as little as ₦5.</p>
            </div>
            <div className="step">
              <div className="n">3</div>
              <h3>You get paid</h3>
              <p>The money goes into your Kre8 wallet. Cash out in naira to your bank.</p>
            </div>
          </div>
        </div>
      </section>

      <section style={{ paddingTop: 0 }}>
        <div className="wrap calc">
          <div>
            <span className="eyebrow">The ₦5 lever</span>
            <h2>
              Small price. <span className="g">Big reach.</span>
            </h2>
            <p className="lead">
              Nobody will miss ₦5. But if a million fans pay it, that’s ₦5 million. Use the sliders to
              see what your numbers could look like.
            </p>
            <div className="cmp">
              <div className="row">
                <span>1M views on TikTok</span>
                <b>₦0</b>
              </div>
              <div className="row hi">
                <span>1M paid views on Kre8</span>
                <b>{formatNaira(total)}</b>
              </div>
            </div>
          </div>
          <div className="panel">
            <label htmlFor="lp-u">
              Paid unlocks this month <span>{Number(unlocks).toLocaleString('en-NG')}</span>
            </label>
            <input
              id="lp-u"
              type="range"
              min={1000}
              max={1000000}
              step={1000}
              value={unlocks}
              onChange={(e) => setUnlocks(Number(e.target.value))}
            />
            <label htmlFor="lp-p">
              Price per unlock <span>{formatNaira(price)}</span>
            </label>
            <input
              id="lp-p"
              type="range"
              min={5}
              max={500}
              step={5}
              value={price}
              onChange={(e) => setPrice(Number(e.target.value))}
            />
            <p style={{ marginTop: 28, fontWeight: 600 }}>What fans would pay</p>
            <div className="total">{formatNaira(total)}</div>
            <p className="fine">
              This total is before Kre8’s fee and only counts fans who actually unlock. Your results
              will depend on your audience. This is an example, not a promise.
            </p>
          </div>
        </div>
      </section>

      <section style={{ paddingTop: 0 }}>
        <div className="wrap">
          <span className="eyebrow">Ways to earn</span>
          <h2>
            One app. <span className="g">Four paydays.</span>
          </h2>
          <div className="four">
            <div className="pay">
              <div className="ic">↓</div>
              <h3>Drops</h3>
              <p>Paid unlocks for full videos, early releases and behind-the-scenes.</p>
            </div>
            <div className="pay">
              <div className="ic">♥</div>
              <h3>Tips</h3>
              <p>Fans can tip any video in one tap, whenever they want to show love.</p>
            </div>
            <div className="pay">
              <div className="ic">↻</div>
              <h3>Subs</h3>
              <p>Monthly support from your day ones. You set the price.</p>
            </div>
            <div className="pay">
              <div className="ic">✉</div>
              <h3>Paid DMs</h3>
              <p>Fans pay to talk to you directly, because your time has value.</p>
            </div>
          </div>
        </div>
      </section>

      <section style={{ paddingTop: 0 }}>
        <div className="wrap two">
          <div>
            <span className="eyebrow">Create on Kre8</span>
            <h2>
              Make it here. <span className="g">Sell it here.</span>
            </h2>
            <p className="lead">
              Shoot, edit and post without switching apps. Cut your teaser for TikTok, then make the
              full video free or paid with one tap.
            </p>
            <div className="chips">
              <span className="chip">✓ Music</span>
              <span className="chip">✓ Videos</span>
              <span className="chip">✓ Samples</span>
              <span className="chip">✓ Templates</span>
            </div>
          </div>
          <div className="ccard">
            <span
              className="chip"
              style={{
                background: '#2E2E2E',
                color: '#fff',
                borderColor: '#2E2E2E',
                fontSize: 14,
                padding: '5px 14px',
              }}
            >
              Locked
            </span>
            <div className="art">
              {WAVE_HEIGHTS.map((h, i) => (
                <i key={i} style={{ height: h }} />
              ))}
              <div className="lock">
                <svg
                  width="34"
                  height="34"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="#1A1A1A"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <rect x="4" y="11" width="16" height="10" rx="2" />
                  <path d="M8 11V7a4 4 0 0 1 8 0v4" />
                </svg>
              </div>
            </div>
            <h4>Full drop</h4>
            <Link className="btn" to="/auth?mode=signup">
              Unlock for ₦5
            </Link>
          </div>
        </div>
      </section>

      <section id="fans" style={{ paddingTop: 0 }}>
        <div className="wrap two">
          <div>
            <span className="eyebrow">For fans</span>
            <h2>
              Back the creators <span className="g">you love.</span>
            </h2>
            <p className="lead">
              Scroll for free. Unlock the full video when the preview hooks you. Most of what you pay
              goes straight to the creator, not an ad network.
            </p>
          </div>
          <div className="pays">
            <div>✓ Naira debit card</div>
            <div>✓ Bank transfer</div>
            <div>✓ Mobile money & wallets</div>
            <div>✓ Foreign cards, from London to Houston</div>
          </div>
        </div>
      </section>

      <section className="lp-payday">
        <div className="wrap two">
          <div>
            <span className="eyebrow" style={{ background: 'var(--cream)', color: 'var(--ink)' }}>
              Prove them wrong
            </span>
            <h2>They said content isn’t a real job. Show them your payout.</h2>
          </div>
          <div className="alert">
            <div className="top">
              <h4 style={{ fontSize: 26 }}>Payday</h4>
              <div className="ok">✓</div>
            </div>
            <small>Kre8 payout · sent to your bank</small>
            <div className="amt">₦ — — — —</div>
            <p className="fine">Your number goes here.</p>
          </div>
        </div>
      </section>

      <section id="join" className="lp-cta-sec">
        <div className="wrap">
          <h2>
            Ready to earn from <span className="g">your art?</span>
          </h2>
          <div className="pass">
            <small>CREATOR PASS</small>
            <h3>Welcome, creative.</h3>
            <p>Built for creatives who are ready to get paid for what they make.</p>
            <p style={{ font: "800 20px 'Inter Tight',system-ui,sans-serif", marginTop: 14 }}>
              Create. Share. Earn.
            </p>
            <p style={{ font: "800 20px 'Inter Tight',system-ui,sans-serif" }}>kre8.ng</p>
            <div className="live">
              <span>NOW ONBOARDING • NOW ONBOARDING •</span>
              <span>↗</span>
            </div>
            <Link className="btn" to="/auth?mode=signup">
              Join us at kre8.ng →
            </Link>
          </div>
        </div>
      </section>

      <section style={{ paddingTop: 0 }}>
        <div className="wrap">
          <span className="eyebrow">Questions</span>
          <h2>Good to know.</h2>
          <div className="faq">
            <details>
              <summary>Is Kre8 free to join?</summary>
              <p>Yes. Signing up costs nothing for creators or fans. Kre8 only takes a share when you earn.</p>
            </details>
            <details>
              <summary>How do I get paid?</summary>
              <p>
                Your earnings build up in your Kre8 wallet. You can cash out in naira to your bank
                account whenever you like.
              </p>
            </details>
            <details>
              <summary>Do I need a big following?</summary>
              <p>
                No. You can start with your first drop. A small, loyal audience that unlocks your
                videos is worth more than a big one that only scrolls past.
              </p>
            </details>
            <details>
              <summary>Can fans outside Nigeria pay me?</summary>
              <p>Yes. Fans abroad pay with their own cards, and you still get paid in naira.</p>
            </details>
            <details>
              <summary>Who can earn on Kre8?</summary>
              <p>
                Anyone aged 18 or over who passes ID verification. Verification protects your money
                and keeps your fans safe.
              </p>
            </details>
          </div>
        </div>
      </section>

      <footer className="lp-footer">
        <div className="wrap">
          <Link className="logo" to="/">
            kre<b>8</b>
          </Link>
          <span>Create. Share. Earn. · kre8.ng</span>
        </div>
      </footer>
    </div>
  );
};

export default Landing;
