import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { useUser } from '../context/UserContext';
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
        const response = await fetch('http://localhost:5000/api/stats/users');
        if (response.ok) {
          const data = await response.json();
          setUserCount(data.count);
        } else {
          setUserCount(0);
        }
      } catch (error) {
        console.error('Error fetching user count:', error);
        setUserCount(0);
      } finally {
        setLoading(false);
      }
    };

    fetchUserCount();
  }, []);

  const handleExploreClick = () => {
    navigate('/explore');
  };

  const handlePostGigClick = () => {
    if (isAuthenticated) {
      navigate('/create-gig');
    } else {
      toast.warning('Please log in to post a gig');
      setTimeout(() => navigate('/login', { state: { from: '/create-gig' } }), 1500);
    }
  };

  return (
    <section className="hero">
      <div className="hero-container">
        <div className="hero-content">
          <div className="badge">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
              <path d="M8 1l2 5h5l-4 3 2 5-5-3-5 3 2-5-4-3h5l2-5z"/>
            </svg>
            The Creator Revolution is Here
          </div>

          <h1 className="hero-title">
            <span className="title-line">Create.</span>
            <span className="title-line">Collaborate.</span>
            <span className="title-line highlight">Cash Out.</span>
          </h1>

          <p className="hero-description">
            The ultimate Freelancer marketplace for global talent. 
            Turn your creativity into cash flow with gigs, collaborations, and community.
          </p>

          <div className="hero-actions">
            <button className="explore-btn" onClick={handleExploreClick}>
              Explore Creators
              <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
                <path d="M8 1l1 1-5 5h11v2H4l5 5-1 1-7-7 7-7z" transform="rotate(180 8 8)"/>
              </svg>
            </button>
            <button className="post-gig-btn-hero" onClick={handlePostGigClick}>Post a Gig</button>
          </div>

          <div className="hero-quote">
            "You don't wait for opportunities. You <span className="quote-highlight">KRE8</span> them."
          </div>
        </div>

        <div className="hero-images">
          <div className="image-card large">
            <div className="image-placeholder">
              <div className="placeholder-content">
                <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
                  <circle cx="9" cy="7" r="4"/>
                  <path d="M23 21v-2a4 4 0 0 0-3-3.87"/>
                  <path d="M16 3.13a4 4 0 0 1 0 7.75"/>
                </svg>
              </div>
            </div>
            <div className="stats-badge">
              <div className="stats-number">
                {loading ? '...' : userCount > 0 ? `${userCount.toLocaleString()}+` : '0'}
              </div>
              <div className="stats-label">Active Users</div>
            </div>
          </div>

          <div className="image-card small">
            <video
              className="card-video"
              autoPlay
              muted
              loop
              playsInline
              onError={(e) => {
                console.error('Video failed to load:', e);
              }}
              onLoadedData={() => {
                console.log('Video loaded successfully');
              }}
            >
              <source src="/hero-demo.mp4" type="video/mp4" />
              <div style={{ padding: '20px', textAlign: 'center', color: '#666' }}>
                Video preview not available
              </div>
            </video>
          </div>
        </div>
      </div>
    </section>
  );
};

export default Hero;
