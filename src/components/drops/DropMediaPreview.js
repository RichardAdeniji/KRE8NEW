import React, { useEffect, useRef, useState } from 'react';
import { FaLock, FaPlay } from 'react-icons/fa';
import { formatDropPrice } from '../../utils/money';
import './DropMediaPreview.css';

const PREVIEW_SECONDS = 5;

function isVideoUrl(url = '') {
  if (!url) return false;
  const clean = url.split('?')[0].toLowerCase();
  return /\.(mp4|webm|mov|m4v|ogg)$/i.test(clean) || clean.includes('/video');
}

/**
 * Cover image, or muted looping video.
 * Paid + no access: loops first PREVIEW_SECONDS as teaser.
 * onMediaClick — whole cover navigates (e.g. open Drop page).
 */
const DropMediaPreview = ({
  src,
  alt = '',
  price = 0,
  hasAccess = false,
  className = '',
  aspect = 'feed',
  onUnlockClick,
  onMediaClick,
}) => {
  const videoRef = useRef(null);
  const [locked, setLocked] = useState(false);
  const [isVideo, setIsVideo] = useState(() => isVideoUrl(src));

  const requiresPayment = Number(price) > 0;
  const shouldGate = requiresPayment && !hasAccess;
  const clickable = typeof onMediaClick === 'function';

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
        try {
          v.currentTime = 0.05;
        } catch {
          /* ignore */
        }
        setLocked(true);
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
    try {
      v.currentTime = 0;
      v.muted = true;
      await v.play();
    } catch {
      /* ignore */
    }
  };

  const handleMediaActivate = (e) => {
    if (!clickable) return;
    // Ignore if user hit a control button inside lock overlay
    if (e.target.closest && e.target.closest('button')) return;
    e.preventDefault();
    onMediaClick();
  };

  const rootProps = clickable
    ? {
        role: 'link',
        tabIndex: 0,
        onClick: handleMediaActivate,
        onKeyDown: (e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onMediaClick();
          }
        },
        className: `drop-media drop-media--${aspect} drop-media--clickable ${className}`.trim(),
      }
    : {
        className: `drop-media drop-media--${aspect} ${className}`.trim(),
      };

  if (!src) {
    return (
      <div {...rootProps}>
        <span className="drop-media-empty-label">KRE8 Drop</span>
      </div>
    );
  }

  if (!isVideo) {
    return (
      <div {...rootProps}>
        <img src={src} alt={alt} className="drop-media-img" loading="lazy" />
      </div>
    );
  }

  return (
    <div {...rootProps}>
      <video
        ref={videoRef}
        className="drop-media-video"
        src={src}
        playsInline
        muted
        loop={!shouldGate}
        preload="metadata"
        controls={hasAccess && !shouldGate && !clickable}
        onLoadedMetadata={() => setIsVideo(true)}
      />

      {locked && shouldGate && (
        <div className="drop-media-lock">
          <FaLock className="drop-media-lock-icon" />
          <p className="drop-media-lock-title">Preview ended</p>
          <p className="drop-media-lock-sub">
            Unlock full video for {formatDropPrice(price)}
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
            {clickable && !onUnlockClick && (
              <button
                type="button"
                className="drop-media-btn drop-media-btn--primary"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  onMediaClick();
                }}
              >
                Open Drop
              </button>
            )}
          </div>
        </div>
      )}

      {!locked && shouldGate && (
        <div className="drop-media-badge">{PREVIEW_SECONDS}s loop</div>
      )}

      {clickable && !locked && (
        <div className="drop-media-tap-hint" aria-hidden>
          Tap to open
        </div>
      )}
    </div>
  );
};

export default DropMediaPreview;
export { isVideoUrl, PREVIEW_SECONDS };
