import React from 'react';
import { Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import './LegalIndex.css';

const DOCS = [
  {
    to: '/terms',
    title: 'Terms of Service',
    blurb: 'Rules for using KRE8 — accounts, Drops, and platform use.',
  },
  {
    to: '/artwork-terms',
    title: 'Artwork Purchase Terms',
    blurb: 'Buyer and seller agreement for artwork sales on KRE8 (Nigeria).',
  },
  {
    to: '/privacy',
    title: 'Privacy Policy',
    blurb: 'How we collect, use, and protect your data.',
  },
  {
    to: '/guidelines',
    title: 'Community Guidelines',
    blurb: 'Acceptable use and what is not allowed on KRE8.',
  },
  {
    to: '/creator-agreement',
    title: 'Creator Agreement',
    blurb: 'Terms for publishing and selling Drops on KRE8.',
  },
  {
    to: '/refunds',
    title: 'Refund Policy',
    blurb: 'When refunds apply for paid Drops.',
  },
  {
    to: '/payouts',
    title: 'Payouts & Fees',
    blurb: 'Creator payouts, platform fees, and bank transfers.',
  },
  {
    to: '/copyright',
    title: 'Copyright Policy',
    blurb: 'IP ownership, licensing, and infringement reports.',
  },
  {
    to: '/age-policy',
    title: 'Age Policy',
    blurb: 'Age requirements to use and sell on KRE8.',
  },
  {
    to: '/cookies',
    title: 'Cookie Policy',
    blurb: 'Cookies and similar tech we use on the site.',
  },
  {
    to: '/security',
    title: 'Security Policy',
    blurb: 'How we protect accounts and report security issues.',
  },
  {
    to: '/grievance',
    title: 'Grievance & Contact',
    blurb: 'How to raise a complaint or contact us about a dispute.',
  },
];

const LegalIndex = () => (
  <div className="legal-hub">
    <Helmet>
      <title>Legal</title>
      <meta
        name="description"
        content="KRE8 legal documents: terms, privacy, creator agreement, payouts, refunds, and more."
      />
    </Helmet>

    <div className="legal-hub-inner">
      <header className="legal-hub-header">
        <p className="legal-hub-kicker">KRE8</p>
        <h1>Legal</h1>
        <p className="legal-hub-lead">
          Policies that govern the platform, Drops, payments, and your data. Read the ones that apply to you before you publish or buy.
        </p>
      </header>

      <ul className="legal-hub-list">
        {DOCS.map((doc) => (
          <li key={doc.to}>
            <Link to={doc.to} className="legal-hub-card">
              <span className="legal-hub-card-title">{doc.title}</span>
              <span className="legal-hub-card-blurb">{doc.blurb}</span>
            </Link>
          </li>
        ))}
      </ul>

      <p className="legal-hub-foot">
        Questions? <Link to="/contact">Contact us</Link> or email{' '}
        <a href="mailto:use.kre8@gmail.com">use.kre8@gmail.com</a>.
      </p>
    </div>
  </div>
);

export default LegalIndex;
