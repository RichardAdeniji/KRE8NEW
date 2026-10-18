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
 * Cover image or video.
 * Free / hasAccess / autoplayFull: full clip autoplays WITH SOUND when in view.
 * Paid + no access: muted 5s teaser then lock.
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
  autoplayFull = false,
}) => {
  const rootRef = useRef(null);
  const videoRef = useRef(null);
  const [locked, setLocked] = useState(false);
  const [isVideo, setIsVideo] = useState(() => isVideoUrl(src));
  const [inView, setInView] = useState(aspect !== 'feed');
  const [soundBlocked, setSoundBlocked] = useState(false);

  const isFree = !(Number(price) > 0);
  const fullPlayback = isFree || hasAccess || autoplayFull;
  const shouldGate = !fullPlayback;
  const wantSound = fullPlayback; // free claims / owned — not muted
  const clickable = typeof onMediaClick === 'function';

  useEffect(() => {
    setIsVideo(isVideoUrl(src));
    setLocked(false);
    setSoundBlocked(false);
  }, [src]);

  useEffect(() => {
    if (aspect !== 'feed' || !isVideo) {
      setInView(true);
      return undefined;
    }
    const el = rootRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setInView(true);
      return undefined;
    }
    const obs = new IntersectionObserver(
      (entries) => {
        setInView(!!entries[0]?.isIntersecting);
      },
      { threshold: 0.35, rootMargin: '40px 0px' }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [aspect, isVideo, src]);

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
    return () => {
      v.removeEventListener('timeupdate', onTimeUpdate);
      v.removeEventListener('ended', onEnded);
    };
  }, [isVideo, src, shouldGate]);

  // Autoplay with sound for free/full; muted only for paid teasers
  useEffect(() => {
    const v = videoRef.current;
    if (!v || !isVideo) return undefined;

    v.playsInline = true;
    v.loop = fullPlayback;

    if (locked && shouldGate) {
      v.pause();
      return undefined;
    }

    if (!inView) {
      v.pause();
      return undefined;
    }

    let cancelled = false;

    const playWithPreference = async () => {
      if (wantSound) {
        v.muted = false;
        v.defaultMuted = false;
        v.removeAttribute('muted');
        try {
          await v.play();
          if (!cancelled) setSoundBlocked(false);
          return;
        } catch {
          // Browsers often block unmuted autoplay until a user gesture
          if (!cancelled) setSoundBlocked(true);
          try {
            v.muted = true;
            await v.play();
          } catch {
            /* still blocked */
          }
        }
      } else {
        v.muted = true;
        v.defaultMuted = true;
        try {
          await v.play();
        } catch {
          /* ignore */
        }
      }
    };

    playWithPreference();

    // After any user tap on the page, retry unmuted for free clips
    const unlockSound = () => {
      if (!wantSound || cancelled) return;
      const vid = videoRef.current;
      if (!vid || !inView) return;
      vid.muted = false;
      vid.defaultMuted = false;
      vid.play()
        .then(() => setSoundBlocked(false))
        .catch(() => {});
    };

    if (wantSound) {
      document.addEventListener('pointerdown', unlockSound, { once: true, passive: true });
      document.addEventListener('touchstart', unlockSound, { once: true, passive: true });
      document.addEventListener('keydown', unlockSound, { once: true });
    }

    return () => {
      cancelled = true;
      document.removeEventListener('pointerdown', unlockSound);
      document.removeEventListener('touchstart', unlockSound);
      document.removeEventListener('keydown', unlockSound);
    };
  }, [isVideo, src, fullPlayback, shouldGate, locked, inView, wantSound]);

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

  const handleEnableSound = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    const v = videoRef.current;
    if (!v) return;
    try {
      v.muted = false;
      v.defaultMuted = false;
      await v.play();
      setSoundBlocked(false);
    } catch {
      /* ignore */
    }
  };

  const handleMediaActivate = (e) => {
    if (!clickable) return;
    if (e.target.closest && e.target.closest('button')) return;
    e.preventDefault();
    onMediaClick();
  };

  const rootClass = [
    'drop-media',
    `drop-media--${aspect}`,
    clickable ? 'drop-media--clickable' : '',
    fullPlayback && isVideo ? 'drop-media--free-play' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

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
        className: rootClass,
      }
    : { className: rootClass };

  if (!src) {
    return (
      <div ref={rootRef} {...rootProps}>
        <span className="drop-media-empty-label">KRE8 Drop</span>
      </div>
    );
  }

  if (!isVideo) {
    return (
      <div ref={rootRef} {...rootProps}>
        <img src={src} alt={alt} className="drop-media-img" loading="lazy" />
      </div>
    );
  }

  return (
    <div ref={rootRef} {...rootProps}>
      <video
        ref={videoRef}
        className="drop-media-video"
        src={src}
        playsInline
        muted={!wantSound}
        autoPlay={fullPlayback || shouldGate}
        loop={fullPlayback}
        preload={fullPlayback ? 'auto' : 'metadata'}
        controls={fullPlayback && !clickable && hasAccess}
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

      {fullPlayback && isFree && aspect === 'feed' && (
        <div className="drop-media-badge drop-media-badge--free">Free</div>
      )}

      {wantSound && soundBlocked && inView && !locked && (
        <button
          type="button"
          className="drop-media-sound-btn"
          onClick={handleEnableSound}
          aria-label="Turn sound on"
        >
          Tap for sound
        </button>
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
