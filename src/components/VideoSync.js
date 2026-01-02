import React, { useRef, createContext, useContext } from 'react';

// Create a context for video synchronization
const VideoContext = createContext();

// Video provider component to manage shared video state
export const VideoProvider = ({ children }) => {
  const videoRefs = useRef({});
  const syncInterval = useRef(null);

  const registerVideo = (id, ref) => {
    videoRefs.current[id] = ref;
  };

  const syncVideos = () => {
    const videos = Object.values(videoRefs.current).filter(Boolean);
    if (videos.length > 1) {
      const masterVideo = videos[0];
      const time = masterVideo.currentTime;
      
      videos.forEach(video => {
        if (video !== masterVideo && Math.abs(video.currentTime - time) > 0.5) {
          video.currentTime = time;
        }
      });
    }
  };

  // Start continuous sync
  React.useEffect(() => {
    syncInterval.current = setInterval(() => {
      syncVideos();
    }, 100); // Sync every 100ms

    return () => {
      if (syncInterval.current) {
        clearInterval(syncInterval.current);
      }
    };
  }, []);

  return (
    <VideoContext.Provider value={{ registerVideo, syncVideos }}>
      {children}
    </VideoContext.Provider>
  );
};

export const useVideoSync = () => useContext(VideoContext);

// Synchronized video component
export const SynchronizedVideo = ({ className, id = 'hero-video' }) => {
  const videoRef = useRef(null);
  const { registerVideo, syncVideos } = useVideoSync();

  React.useEffect(() => {
    if (videoRef.current) {
      registerVideo(id, videoRef.current);
    }
  }, [id, registerVideo]);

  React.useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const handleTimeUpdate = () => {
      syncVideos();
    };

    const handlePlay = () => {
      syncVideos();
    };

    video.addEventListener('timeupdate', handleTimeUpdate);
    video.addEventListener('play', handlePlay);

    return () => {
      video.removeEventListener('timeupdate', handleTimeUpdate);
      video.removeEventListener('play', handlePlay);
    };
  }, [syncVideos]);

  return (
    <video
      ref={videoRef}
      className={className}
      autoPlay
      muted
      loop
      playsInline
      onError={(e) => {
        console.error('Video failed to load:', e);
      }}
      onLoadedData={() => {
        console.log(`Video ${id} loaded successfully`);
        syncVideos();
      }}
    >
      <source src="/hero-demo.mp4" type="video/mp4" />
      <div style={{ padding: '20px', textAlign: 'center', color: '#666' }}>
        Video preview not available
      </div>
    </video>
  );
};
