import React, { useRef, useState } from 'react';

// Simple video component without synchronization
export const VideoProvider = ({ children }) => {
  return children;
};

export const useVideoSync = () => ({ registerVideo: () => {}, syncVideos: () => {} });

// Simple video component
export const SynchronizedVideo = ({ className, id = 'hero-video' }) => {
  const videoRef = useRef(null);
  const [hasError, setHasError] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  const handlePlayClick = () => {
    const video = videoRef.current;
    if (video) {
      video.play().catch(e => console.error('Play failed:', e));
    }
  };

  return (
    <div className="video-container" style={{ position: 'relative', width: '100%', height: '100%' }}>
      {isLoading && (
        <div style={{ 
          position: 'absolute', 
          top: '50%', 
          left: '50%', 
          transform: 'translate(-50%, -50%)',
          color: '#666',
          textAlign: 'center'
        }}>
          Loading video...
        </div>
      )}
      
      {hasError && (
        <div style={{ 
          position: 'absolute', 
          top: '50%', 
          left: '50%', 
          transform: 'translate(-50%, -50%)',
          color: '#666',
          textAlign: 'center',
          cursor: 'pointer'
        }} onClick={handlePlayClick}>
          Click to play video
        </div>
      )}
      
      <video
        ref={videoRef}
        className={className}
        autoPlay
        muted
        loop
        playsInline
        onError={(e) => {
          console.error('Video failed to load:', e);
          setHasError(true);
          setIsLoading(false);
        }}
        onLoadedData={() => {
          console.log(`Video ${id} loaded successfully`);
          setIsLoading(false);
        }}
      >
        <source src="/hero-demo.mp4" type="video/mp4" />
        <div style={{ padding: '20px', textAlign: 'center', color: '#666' }}>
          Video preview not available
        </div>
      </video>
    </div>
  );
};
