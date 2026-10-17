import React, { useEffect, useRef, useState } from 'react';
import { FaLock, FaPlay } from 'react-icons/fa';
import { formatNaira } from '../../utils/money';
import './DropMediaPreview.css';

const PREVIEW_SECONDS = 5;

function isVideoUrl(url = '') {
  if (!url) return false;
  const clean = url.split('?')[0].toLowerCase();
  return /\.(mp4|webm|mov|m4v|ogg)$/i.test(clean) || clean.includes('/video');
}

/**
 * Cover image, or muted looping video.
 * Paid + no access: loops only the first PREVIEW_SECONDS as a teaser, then can unlock.
 * Free / owned: full clip loops.
 */
const DropMediaPreview = ({
  src,
  alt = '',
  price = 0,
  hasAccess = false,
  className = '',
  aspect = 'feed',
  onUnlockClick,
}) => {
  const videoRef = useRef(null);
  const [locked, setLocked] = useState(false);
  const [isVideo, setIsVideo] = useState(() => isVideoUrl(src));
  const [teaserCycles, setTeaserCycles] = useState(0);

  const requiresPayment = Number(price) > 0;
  const shouldGate = requiresPayment && !hasAccess;

  useEffect(() => {
    setIsVideo(isVideoUrl(src));
    setLocked(false);
    setTeaserCycles(0);
  }, [src]);

  useEffect(() => {
    const v = videoRef.current;
    if (!v || !isVideo) return undefined;

    const onTimeUpdate = () => {
      if (!shouldGate) return;
      if (v.currentTime >= PREVIEW_SECONDS) {
        // Loop the teaser window
        try {
          v.currentTime = 0.05;
        } catch {
          /* ignore */
        }
        setTeaserCycles((c) => {
          const next = c + 1;
          // After a couple of loops, show soft lock so buy is obvious — still can replay
          if (next >= 2) setLocked(true);
          return next;
        });
      }
    };

    const onEnded = () => {
      if (shouldGate) {
        try {
          v.currentTime = 0;
          v.play().catch(() => {});
        } catch {
          setLocked(true);
        }
      }
      // free / owned: native loop attribute handles it
    };

    v.addEventListener('timeupdate', onTimeUpdate);
    v.addEventListener('ended', onEnded);

    const play = async () => {
      try {
        v.muted = true;
        v.loop = !shouldGate;
        await v.play();
      } catch {
        /* autoplay blocked */
      }
    };
    play();

    return () => {
      v.removeEventListener('timeupdate', onTimeUpdate);
      v.removeEventListener('ended', onEnded);
    };
  }, [isVideo, src, shouldGate]);

  useEffect(() => {
    const v = videoRef.current;
    if (!v || !locked || !shouldGate) return;
    v.pause();
  }, [locked, shouldGate]);

  const handleReplayPreview = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    const v = videoRef.current;
    if (!v) return;
    setLocked(false);
    setTeaserCycles(0);
    try {
      v.currentTime = 0;
      v.muted = true;
      await v.play();
    } catch {
      /* ignore */
    }
  };

  if (!src) {
    return (
      <div className={`drop-media drop-media--empty drop-media--${aspect} ${className}`}>
        <span>KRE8 Drop</span>
      </div>
    );
  }

  if (!isVideo) {
    return (
      <div className={`drop-media drop-media--${aspect} ${className}`}>
        <img src={src} alt={alt} className="drop-media-img" loading="lazy" />
      </div>
    );
  }

  return (
    <div className={`drop-media drop-media--video drop-media--${aspect} ${className}`}>
      <video
        ref={videoRef}
        className="drop-media-video"
        src={src}
        playsInline
        muted
        loop={!shouldGate}
        preload="metadata"
        controls={hasAccess && !shouldGate}
        onLoadedMetadata={() => setIsVideo(true)}
      />

      {locked && shouldGate && (
        <div className="drop-media-lock">
          <FaLock className="drop-media-lock-icon" />
          <p className="drop-media-lock-title">Preview loop</p>
          <p className="drop-media-lock-sub">
            Unlock full video for {formatNaira(price)}
          </p>
          <div className="drop-media-lock-actions">
            <button type="button" className="drop-media-btn drop-media-btn--ghost" onClick={handleReplayPreview}>
              <FaPlay /> Replay {PREVIEW_SECONDS}s
            </button>
            {onUnlockClick && (
              <button
                type="button"
                className="drop-media-btn drop-media-btn--primary"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  onUnlockClick();
                }}
              >
                Unlock
              </button>
            )}
          </div>
        </div>
      )}

      {!locked && shouldGate && (
        <div className="drop-media-badge">{PREVIEW_SECONDS}s loop</div>
      )}
    </div>
  );
};

export default DropMediaPreview;
export { isVideoUrl, PREVIEW_SECONDS };
