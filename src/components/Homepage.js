import React, { useState, useRef, useEffect } from 'react';
import { Link } from 'react-router-dom';
import './Homepage.css';

const Homepage = React.memo(() => {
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
      <svg className="homepage-scroll-arrow" viewBox="0 0 80 400" fill="none" aria-hidden>
        <path d="M40 0 Q20 100 40 200 Q60 300 40 380" stroke="rgba(31, 138, 76, 0.4)" strokeWidth="3" strokeDasharray="8 6" strokeLinecap="round"/>
        <circle cx="40" cy="385" r="8" fill="rgba(31, 138, 76, 0.4)"/>
        <path d="M35 378 L40 390 L45 378" stroke="rgba(31, 138, 76, 0.4)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/>
      </svg>

      <section className="homepage-hero" aria-label="Hero section">
        <div className="homepage-container">
          <div className="homepage-hero-grid">
            <div className="homepage-hero-left">
              <div className="homepage-kicker">
                <div className="homepage-kicker-rule" aria-hidden="true"></div>
                <span className="homepage-kicker-text">For creators ready to earn</span>
              </div>

              <h1 className="homepage-headline">
                Your creativity<br />
                <span className="homepage-headline-highlight">has value.</span>
              </h1>

              <p className="homepage-description">
                You make the music. Create the videos. Share the knowledge. Build the audience.
                Now, give people a way to pay for more. KRE8 helps creators turn their content into
                income by selling exclusive music, videos, educational content, and other digital
                creations directly to the people who want them.
              </p>

              <div className="homepage-cta-buttons">
                <Link to="/auth?mode=signup" className="homepage-btn homepage-btn-primary">
                  Start Creating
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ marginLeft: '0.5rem' }}>
                    <path d="M5 12h14M12 5l7 7-7 7"/>
                  </svg>
                </Link>
                <Link to="/browse-creatives" className="homepage-btn homepage-btn-secondary">
                  Explore Creators
                </Link>
              </div>

              <div className="homepage-stats">
                <span className="homepage-stat">Your talent deserves to pay you</span>
                <span className="homepage-stat-separator" aria-hidden="true">·</span>
                <span className="homepage-stat">Create. Share. Get Paid.</span>
              </div>
            </div>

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
                        preload={index === currentVideo ? 'auto' : 'metadata'}
                        aria-label={video.alt}
                        onEnded={index === currentVideo ? handleVideoEnd : undefined}
                      >
                        <source src={video.src} type="video/mp4" />
                        Your browser does not support the video tag.
                      </video>
                    </div>
                  ))}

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
            </div>
          </div>
        </div>
      </section>
    </div>
  );
});

export default Homepage;
