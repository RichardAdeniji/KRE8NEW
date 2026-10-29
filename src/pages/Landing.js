import React from 'react';
import { Link } from 'react-router-dom';
import Homepage from '../components/Homepage';
import SkillsMarquee from '../components/SkillsMarquee';
import HomepageHowItWorks from '../components/HomepageHowItWorks';
import HomepageFeatures from '../components/HomepageFeatures';
import FinalCTA from '../components/FinalCTA';
import './Landing.css';

const Landing = () => {
  return (
    <div>
      <div className="landing-desktop">
        <Homepage />
        <SkillsMarquee />

        <section className="landing-copy-block" aria-labelledby="problem-heading">
          <div className="landing-copy-inner">
            <p className="landing-copy-kicker">The problem</p>
            <h2 id="problem-heading" className="landing-copy-title">
              Your audience is growing. Your income should too.
            </h2>
            <p className="landing-copy-body">
              You spend hours creating. You put your work out there. People watch, listen, share, and
              ask for more. But attention doesn’t always pay the bills.
            </p>
            <p className="landing-copy-body">
              You shouldn’t have to depend entirely on brand deals, sponsorships, client work, or
              platform payouts to make money from your creativity. Your audience already sees the
              value in what you do. Give them a way to pay for it.
            </p>
            <p className="landing-copy-body landing-copy-emphasis">
              KRE8 is built to help you turn the work you create into something you can earn from.
            </p>
          </div>
        </section>

        <HomepageHowItWorks />

        <section className="landing-copy-block landing-copy-block--alt" aria-labelledby="monetise-heading">
          <div className="landing-copy-inner">
            <p className="landing-copy-kicker">Creator monetisation</p>
            <h2 id="monetise-heading" className="landing-copy-title">
              Don’t just post it. Put a value on it.
            </h2>
            <p className="landing-copy-body">
              Not everything you create has to be free. Your next song. An exclusive video. A tutorial
              you’ve spent weeks developing. A resource your audience can actually use.
            </p>
            <p className="landing-copy-body">
              With KRE8, you can build a way to earn from the content you create, rather than relying
              on views and engagement alone.
            </p>
            <p className="landing-copy-emphasis">Your content. Your price. Your opportunity.</p>
            <Link to="/auth?mode=signup" className="landing-copy-cta">
              Turn Your Content Into Income
            </Link>
          </div>
        </section>

        <HomepageFeatures />

        <section className="landing-copy-block" aria-labelledby="support-heading">
          <div className="landing-copy-inner">
            <p className="landing-copy-kicker">Direct audience support</p>
            <h2 id="support-heading" className="landing-copy-title">
              They want more. Give them a way to pay for it.
            </h2>
            <p className="landing-copy-body">
              Your audience isn’t just a number on a screen. They’re the people who replay your songs,
              share your videos, follow your journey, and ask when you’re releasing something new.
              Some of them are willing to pay for more of what you create.
            </p>
            <p className="landing-copy-body">
              KRE8 helps you connect that demand to a direct purchase, making it easier for supporters
              to unlock exclusive content from the creators they care about.
            </p>
            <p className="landing-copy-emphasis">Let your work do more for you.</p>
          </div>
        </section>

        <section className="landing-copy-block landing-copy-block--alt" aria-labelledby="control-heading">
          <div className="landing-copy-inner">
            <p className="landing-copy-kicker">Creator control</p>
            <h2 id="control-heading" className="landing-copy-title">
              Your creativity. Your terms.
            </h2>
            <p className="landing-copy-body">
              You decide what you create. You choose which content to make exclusive. You set the
              price for access to your paid content. You don’t need to wait until you’re famous to
              start thinking about income.
            </p>
            <p className="landing-copy-emphasis">
              Start with your skill. Build from your audience. Earn from your work.
            </p>
            <Link to="/auth?mode=signup" className="landing-copy-cta">
              Create Your KRE8 Page
            </Link>
          </div>
        </section>

        <section className="landing-copy-block" aria-labelledby="bigger-heading">
          <div className="landing-copy-inner">
            <p className="landing-copy-kicker">The bigger picture</p>
            <h2 id="bigger-heading" className="landing-copy-title">
              You don’t need an employer to create an income.
            </h2>
            <p className="landing-copy-body">
              You already have something valuable: your skill, your knowledge, your ideas, or your
              ability to create things people want. What you need is a way to turn that value into an
              opportunity to earn.
            </p>
            <p className="landing-copy-body">
              Not just creating for exposure. Not just posting for engagement. Not just waiting for
              someone to notice.
            </p>
            <p className="landing-copy-emphasis">Create value. Sell it. Earn from it.</p>
          </div>
        </section>

        <FinalCTA />
      </div>
    </div>
  );
};

export default Landing;
