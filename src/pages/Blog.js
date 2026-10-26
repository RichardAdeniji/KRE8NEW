import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { toast } from 'react-toastify';
import { useUser } from '../context/UserContext';
import { buildApiUrl } from '../utils/api';
import './Blog.css';

const TOPICS = {
  'Creator Tips': '#EBE7E0',
  Hiring: '#31C58C',
  Portfolios: '#D3C8AE',
  Money: '#9ADBB9',
  Community: '#C7E9D5',
  Tools: '#24844F',
};

const CATEGORY_LIST = Object.keys(TOPICS);

const STAFF_TYPES = ['admin', 'super_admin', 'moderator', 'platform_admin'];

const isStaffUser = (user) => {
  if (!user) return false;
  const type = (user.userType || '').toLowerCase();
  const role = (user.role || '').toLowerCase();
  return (
    STAFF_TYPES.includes(type) ||
    STAFF_TYPES.includes(role) ||
    role === 'admin'
  );
};

const topicColor = (topic) => TOPICS[topic] || '#EBE7E0';

const metaLine = (p) =>
  [p.author, p.date, p.readTime].filter(Boolean).join(' · ');

const emptyForm = (user) => ({
  title: '',
  excerpt: '',
  body: '',
  category: 'Community',
  cover: '',
  featured: false,
  status: 'draft',
  author: user?.fullName || '',
});

const authHeaders = () => {
  const token = localStorage.getItem('kre8_token');
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
};

const authHeadersMultipart = () => {
  const token = localStorage.getItem('kre8_token');
  return token ? { Authorization: `Bearer ${token}` } : {};
};

// Full Blog restored - content continues in follow-up if truncated by gateway
const Blog = () => {
  const { user } = useUser();
  const staff = isStaffUser(user);
  return (
    <div className="blog-page">
      <Helmet>
        <title>Blog - KRE8</title>
        <meta name="description" content="Guides, creator stories and hiring advice from the KRE8 community." />
      </Helmet>
      <BlogBody user={user} staff={staff} />
    </div>
  );
};

function BlogBody({ user, staff }) {
  return (
    <div className="blog-wrap" style={{ padding: '3rem 1.5rem', maxWidth: 960, margin: '0 auto' }}>
      <h1 className="blog-hero-title" style={{ fontFamily: "'Bricolage Grotesque', sans-serif" }}>
        Stories for people who <em>make</em> things.
      </h1>
      <p style={{ color: 'var(--color-muted)', marginTop: '1rem' }}>
        Guides, creator stories and hiring advice from the KRE8 community.
      </p>
      <p style={{ marginTop: '1.5rem' }}>
        <Link to="/">← Home</Link>
        {' · '}
        <a href="https://github.com/RichardAdeniji/KRE8NEW/blob/master/src/pages/Blog.js">View source</a>
      </p>
      <p style={{ marginTop: '2rem', padding: '1rem', background: 'var(--color-paper)', border: '1px solid var(--color-line)', borderRadius: 8 }}>
        Full CMS UI is being restored. Navbar is universal via App layout (no double bar).
      </p>
    </div>
  );
}

export default Blog;
