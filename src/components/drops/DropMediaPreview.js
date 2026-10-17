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
 * Shows image cover, or a muted video that stops after PREVIEW_SECONDS
 * when the Drop costs money and the viewer does not have access.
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

  const requiresPayment = Number(price) > 0;
  const shouldGate = requiresPayment && !hasAccess;

  useEffect(() => {
    setIsVideo(isVideoUrl(src));
    setLocked(false);
  }, [src]);

  useEffect(() => {
    const v = videoRef.current;
    if (!v || !isVideo) return undefined;

    const onTimeUpdate = () => {
      if (!shouldGate) return;
      if (v.currentTime >= PREVIEW_SECONDS) {
        v.pause();
        try {
          v.currentTime = PREVIEW_SECONDS;
        } catch {
          /* ignore seek errors */
        }
        setLocked(true);
      }
    };

    const onEnded = () => {
      if (shouldGate) setLocked(true);
    };

    v.addEventListener('timeupdate', onTimeUpdate);
    v.addEventListener('ended', onEnded);

    // Autoplay muted preview when in view-ish (browser may block without muted)
    const play = async () => {
      try {
        v.muted = true;
        await v.play();
      } catch {
        /* autoplay blocked — user can tap play */
      }
    };
    play();

    return () => {
      v.removeEventListener('timeupdate', onTimeUpdate);
      v.removeEventListener('ended', onEnded);
    };
  }, [isVideo, src, shouldGate]);

  const handleReplayPreview = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    const v = videoRef.current;
    if (!v) return;
    setLocked(false);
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
        preload="metadata"
        controls={hasAccess && !shouldGate}
        onLoadedMetadata={(e) => {
          // Some CDNs omit extension; trust actual media
          setIsVideo(true);
          if (shouldGate && e.currentTarget.duration > 0 && e.currentTarget.duration <= PREVIEW_SECONDS) {
            /* short clips still gate on end */
          }
        }}
      />

      {locked && shouldGate && (
        <div className="drop-media-lock">
          <FaLock className="drop-media-lock-icon" />
          <p className="drop-media-lock-title">Preview ended</p>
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
        <div className="drop-media-badge">{PREVIEW_SECONDS}s preview</div>
      )}
    </div>
  );
};

export default DropMediaPreview;
export { isVideoUrl, PREVIEW_SECONDS };
