import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { toast } from 'react-toastify';
import { useUser } from '../context/UserContext';
import { buildApiUrl } from '../utils/api';
import './Blog.css';

// TEMP: Blog body restored in next commit if this stub is visible
const Blog = () => {
  const { user } = useUser();
  return (
    <div className="blog-page">
      <Helmet><title>Blog - KRE8</title></Helmet>
      <main className="blog-wrap" style={{ padding: '2rem' }}>
        <h1>Blog</h1>
        <p>Loading… Please refresh. Navbar is now universal via App layout.</p>
        <Link to="/">Home</Link>
      </main>
    </div>
  );
};

export default Blog;
