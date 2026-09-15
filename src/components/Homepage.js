import React, { useState, useRef, useEffect } from 'react';
import { Link } from 'react-router-dom';
import './Homepage.css';

const Homepage = () => {
  const [currentVideo, setCurrentVideo] = useState(0);
  const [isAnimating, setIsAnimating] = useState(false);
  const videoRefs = useRef([]);

  const videos = [
    {
      src: '/hero-demo.mp4',
      poster: '/hero-poster.jpg',
      alt: 'Platform demo video showing how to use KRE8'
    },
    {
      src: '/hero-demo2.mp4',
      poster: '/hero-poster2.jpg',
      alt: 'Creator success stories and platform features'
    }
  ];

  const categories = [
    { name: 'Design', slug: 'design' },
    { name: 'Development', slug: 'development' },
    { name: 'Marketing', slug: 'marketing' },
    { name: 'Video Editing', slug: 'video-editing' },
    { name: 'Photography', slug: 'photography' }
  ];

  const nextVideo = () => {
    if (isAnimating) return;
    setIsAnimating(true);

    requestAnimationFrame(() => {
      const currentSlide = document.querySelector('.homepage-video-slide.active');
      if (currentSlide) {
        currentSlide.classList.add('slide-out-left');
      }

      setTimeout(() => {
        setCurrentVideo((prev) => (prev + 1) % videos.length);
        setTimeout(() => setIsAnimating(false), 100);
      }, 500);
    });
  };

  const prevVideo = () => {
    if (isAnimating) return;
    setIsAnimating(true);

    requestAnimationFrame(() => {
      const currentSlide = document.querySelector('.homepage-video-slide.active');
      if (currentSlide) {
        currentSlide.classList.add('slide-out-right');
      }

      setTimeout(() => {
        setCurrentVideo((prev) => (prev - 1 + videos.length) % videos.length);
        setTimeout(() => setIsAnimating(false), 100);
      }, 500);
    });
  };

  const handleVideoEnd = () => {
    nextVideo();
  };

  useEffect(() => {
    videoRefs.current = videoRefs.current.slice(0, videos.length);
  }, [videos.length]);

  useEffect(() => {
    const currentVideoEl = videoRefs.current[currentVideo];
    if (currentVideoEl) {
      requestAnimationFrame(() => {
        currentVideoEl.currentTime = 0;
        currentVideoEl.play().catch(console.error);
      });
    }
  }, [currentVideo]);

  return (
    <div className="homepage">
      <section className="homepage-hero" aria-label="Hero section">
        <div className="homepage-container">
          <div className="homepage-hero-grid">
            {/* Left Column */}
            <div className="homepage-hero-left">
              <div className="homepage-kicker">
                <div className="homepage-kicker-rule" aria-hidden="true"></div>
                <span className="homepage-kicker-text">Looking for a Job?</span>
              </div>
              
              <h1 className="homepage-headline">
                Become<br />
                <span className="homepage-headline-highlight">Visible.</span>
              </h1>
              
              <p className="homepage-description">
                Nigeria's premium marketplace for creative jobs. 
                Find freelance gigs, and showcase your portfolio to top companies.
              </p>
              
              <div className="homepage-cta-buttons">
                <Link to="/gigs" className="homepage-btn homepage-btn-primary">
                  Find Work 
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ marginLeft: '0.5rem' }}>
                    <path d="M5 12h14M12 5l7 7-7 7"/>
                  </svg>
                </Link>
                <Link to="/hire-talent" className="homepage-btn homepage-btn-secondary">
                  Hire Creatives
                </Link>
              </div>
              
              <div className="homepage-stats">
                <span className="homepage-stat">100+ Users</span>
                <span className="homepage-stat-separator" aria-hidden="true">·</span>
                <span className="homepage-stat">1k+ Jobs</span>
                <span className="homepage-stat-separator" aria-hidden="true">·</span>
                <span className="homepage-stat">5+ Companies</span>
              </div>
            </div>
            
            {/* Right Column */}
            <div className="homepage-hero-right">
              <div className="homepage-video-card">
                <div className="homepage-video-carousel">
                  {videos.map((video, index) => (
                    <div
                      key={index}
                      className={`homepage-video-slide ${index === currentVideo ? 'active' : ''}`}
                    >
                      <video
                        ref={(el) => (videoRefs.current[index] = el)}
                        className="homepage-video"
                        autoPlay={index === currentVideo}
                        muted
                        loop={false}
                        playsInline
                        controls={index === currentVideo}
                        poster={video.poster}
                        aria-label={video.alt}
                        onEnded={index === currentVideo ? handleVideoEnd : undefined}
                      >
                        <source src={video.src} type="video/mp4" />
                        Your browser does not support the video tag.
                      </video>
                    </div>
                  ))}

                  <button
                    type="button"
                    className="homepage-carousel-button homepage-carousel-button--prev"
                    onClick={prevVideo}
                    aria-label="Previous video"
                  >
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M15 18l-6-6 6-6"/>
                    </svg>
                  </button>

                  <button
                    type="button"
                    className="homepage-carousel-button homepage-carousel-button--next"
                    onClick={nextVideo}
                    aria-label="Next video"
                  >
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M9 18l6-6-6-6"/>
                    </svg>
                  </button>

                  <div className="homepage-carousel-indicators">
                    {videos.map((_, index) => (
                      <button
                        key={index}
                        type="button"
                        className={`homepage-carousel-indicator ${index === currentVideo ? 'active' : ''}`}
                        onClick={() => setCurrentVideo(index)}
                        aria-label={`Go to video ${index + 1}`}
                      />
                    ))}
                  </div>
                </div>
              </div>

              <nav className="homepage-categories" aria-label="Browse by category">
                {categories.map((category) => (
                  <Link
                    key={category.slug}
                    to={`/gigs?category=${category.slug}`}
                    className="homepage-category-chip"
                  >
                    {category.name}
                  </Link>
                ))}
              </nav>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Homepage;