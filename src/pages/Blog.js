import React from 'react';
import { Helmet } from 'react-helmet-async';
import { useUser } from '../context/UserContext';
import BlogContent from './BlogContent';
import './Blog.css';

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

const Blog = () => {
  const { user, loading: authLoading } = useUser();
  const staff = isStaffUser(user);

  return (
    <div className="blog-page">
      <Helmet>
        <title>Blog – KRE8</title>
        <meta
          name="description"
          content="Stories, tips and guides for Nigerian creatives and the people who hire them."
        />
        <meta property="og:title" content="Blog – KRE8" />
        <meta property="og:url" content="https://kre8.ng/blog" />
      </Helmet>

      {authLoading ? (
        <div className="blog-coming-soon">
          <div className="blog-coming-soon-card blog-coming-soon-card--loading">
            <div className="blog-skeleton" style={{ height: 24, width: 120, margin: '0 auto 16px' }} />
            <div className="blog-skeleton" style={{ height: 48, width: '60%', margin: '0 auto 12px' }} />
            <div className="blog-skeleton" style={{ height: 16, width: '80%', margin: '0 auto' }} />
          </div>
        </div>
      ) : (
        <BlogContent user={user} staff={staff} />
      )}
    </div>
  );
};

export default Blog;
