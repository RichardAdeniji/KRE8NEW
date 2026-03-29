import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { useUser } from '../context/UserContext';
import { buildApiUrl } from '../utils/api';
import { SynchronizedVideo } from './VideoSync';
import './Hero.css';

const Hero = () => {
  const navigate = useNavigate();
  const { isAuthenticated } = useUser();
  const [userCount, setUserCount] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Fetch real-time user count from backend
    const fetchUserCount = async () => {
      try {
        const response = await fetch(buildApiUrl('/stats/users'));
        if (response.ok) {
          const data = await response.json();
          setUserCount(data.count);
        } else {
          console.warn('Failed to fetch user count, using fallback');
          setUserCount(0);
        }
      } catch (error) {
        console.error('Error fetching user count:', error);
        // Don't set error state, just use fallback
        setUserCount(0);
      } finally {
        setLoading(false);
      }
    };

    fetchUserCount();
  }, []);

  
  const handlePostGigClick = () => {
    if (isAuthenticated) {
      navigate('/create-gig');
    } else {
      toast.warning('Please log in to post a gig');
      setTimeout(() => navigate('/login', { state: { from: '/create-gig' } }), 1500);
    }
  };

  const handleFindJobClick = () => {
    navigate('/gigs');
  };

  return (
    <section className="hero">
      <div className="hero-container">
        <div className="hero-content">
        {/* badge removed */}

          <h1 className="hero-title">
            <span className="title-line">Create.</span>
            <span className="title-line">Collaborate.</span>
            <span className="title-line highlight">Capitalize.</span>
          </h1>

          <p className="hero-description">
           Discover jobs and opportunities built for your skills. 
            Turn your skills and specialties into income through gigs, freelancing, collaborations, and an effective job hub community.
          </p>

          <div className="hero-actions">
            <button className="find-gig-btn" onClick={handleFindJobClick}>
              Find Gigs
              <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
                <path d="M8 1l1 1-5 5h11v2H4l5 5-1 1-7-7 7-7z" transform="rotate(180 8 8)"/>
              </svg>
            </button>
            <button className="post-gig-btn" onClick={handlePostGigClick}>
              Post a Gig
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M12 2L2 7v10c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V7l-10-5z"/>
                <path d="M12 22V8"/>
                <path d="M12 8H2"/>
              </svg>
            </button>
          </div>

          <div className="hero-quote">
            "You don't wait for opportunities. You <span className="quote-highlight">KRE8</span> them."
          </div>
        </div>

        <div className="hero-images">
          <div className="image-card large">
            <SynchronizedVideo className="card-video" id="hero-video-desktop" />
            <div className="stats-badge">
              <div className="stats-number">
                {loading ? '...' : userCount > 0 ? `${(userCount * 10).toLocaleString()}+` : '0'}
              </div>
              <div className="stats-label">Active Users</div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default Hero;
