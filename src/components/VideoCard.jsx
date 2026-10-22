import React, { useRef } from 'react';
import './VideoCard.css';

const VideoCard = () => {
  const containerRef = useRef(null);

  const handleMeta = (e) => {
    const v = e.currentTarget;
    if (!v?.videoWidth || !v?.videoHeight || !containerRef.current) return;
    const r = v.videoWidth / v.videoHeight;
    if (Number.isFinite(r) && r > 0.2 && r < 5) {
      containerRef.current.style.aspectRatio = String(r);
    }
  };

  return (
    <div className="video-card">
      <div className="video-container" ref={containerRef}>
        <video
          className="hero-video"
          autoPlay
          loop
          muted
          playsInline
          preload="metadata"
          onLoadedMetadata={handleMeta}
        >
          <source src="/hero-demo.mp4" type="video/mp4" />
          Your browser does not support the video tag.
        </video>
      </div>
      <div className="video-overlay">
        <div className="video-badge">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <polygon points="5 3 19 12 5 21 5 3"></polygon>
          </svg>
          <span>See KRE8 in Action</span>
        </div>
        <p className="video-description">
          The difference between you and other jobseekers is that you are here, and thats why you will find that job you are looking for.
        </p>
      </div>
    </div>
  );
};

export default VideoCard;
