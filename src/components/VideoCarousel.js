import React, { useState, useRef } from 'react';

const VideoCarousel = () => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isHovered, setIsHovered] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const videoRefs = useRef([]);

  // Videos from public folder - just add new videos here
  const videos = [
    '/hero-demo.mp4',
    '/hero-demo2.mp4',
    // Add more videos like '/video3.mp4', '/video4.mp4', etc.
  ];

  const handleVideoEnd = () => {
    if (videos.length > 1) {
      setCurrentIndex((prevIndex) => (prevIndex + 1) % videos.length);
    }
  };

  const handleMouseEnter = () => {
    setIsHovered(true);
    if (videoRefs.current[currentIndex]) {
      videoRefs.current[currentIndex].volume = 1.0;
    }
  };

  const handleMouseLeave = () => {
    setIsHovered(false);
    if (videoRefs.current[currentIndex]) {
      videoRefs.current[currentIndex].volume = 0.2;
    }
  };

  const handleVideoClick = () => {
    if (videoRefs.current[currentIndex]) {
      if (isPaused) {
        videoRefs.current[currentIndex].play();
        setIsPaused(false);
      } else {
        videoRefs.current[currentIndex].pause();
        setIsPaused(true);
      }
    }
  };

  // Auto-play current video with low volume
  React.useEffect(() => {
    if (videoRefs.current[currentIndex]) {
      videoRefs.current[currentIndex].volume = isHovered ? 1.0 : 0.2;
      if (!isPaused) {
        videoRefs.current[currentIndex].play().catch(console.error);
      }
    }
  }, [currentIndex, isHovered, isPaused]);

  if (videos.length === 0) {
    return null;
  }

  return (
    <div style={{
      position: 'relative',
      width: '100%',
      maxWidth: '1200px',
      margin: '0 auto'
    }}>
      {/* Video Card Container */}
      <div
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        style={{
          position: 'relative',
          width: '100%',
          height: '70vh',
          backgroundColor: '#ffffff',
          borderRadius: '15px',
        overflow: 'hidden'
      }}>
        {/* Video Slides */}
        <div style={{
          display: 'flex',
          width: '100%',
          height: '100%',
          transition: 'transform 0.5s ease-in-out',
          transform: `translateX(-${currentIndex * 100}%)`
        }}>
          {videos.map((video, index) => (
            <div
              key={index}
              style={{
                minWidth: '100%',
                height: '100%',
                position: 'relative',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
            >
              <video
                ref={(el) => (videoRefs.current[index] = el)}
                src={video}
                autoPlay={index === currentIndex}
                onEnded={handleVideoEnd}
                onClick={handleVideoClick}
                style={{
                  width: 'auto',
                  height: '100%',
                  display: 'block',
                  borderRadius: '15px',
                  cursor: 'pointer'
                }}
                className="carousel-video"
              />
            </div>
          ))}
        </div>
      </div>

    </div>
  );
};

export default VideoCarousel;
