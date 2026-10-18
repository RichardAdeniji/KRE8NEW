import React, { useEffect, useRef, useState } from 'react';
import { FaLock, FaPlay, FaMusic } from 'react-icons/fa';
import { formatDropPrice } from '../../utils/money';
import './DropMediaPreview.css';

const PREVIEW_SECONDS = 5;

function isVideoUrl(url = '') {
  if (!url) return false;
  const clean = String(url).split('?')[0].toLowerCase();
  return /\.(mp4|webm|mov|m4v|mkv|avi)$/i.test(clean) || clean.includes('/video');
}

function isAudioUrl(url = '') {
  if (!url) return false;
  const clean = String(url).split('?')[0].toLowerCase();
  return (
    /\.(mp3|wav|m4a|aac|flac|ogg|opus)$/i.test(clean) ||
    clean.includes('/audio') ||
    clean.includes('/music')
  );
}

function detectKind(src, forceKind) {
  if (forceKind === 'audio' || forceKind === 'video' || forceKind === 'image') return forceKind;
  if (isAudioUrl(src)) return 'audio';
  if (isVideoUrl(src)) return 'video';
  return 'image';
}

/**
 * Cover image, video, or music/audio.
 * Free / hasAccess / autoplayFull: full playback WITH SOUND when in view.
 * Paid + no access: muted/short teaser then lock.
 *
 * For music with an image cover, pass poster={cover} and src={audioUrl}.
 */
const DropMediaPreview = ({
  src,
  poster = '',
  alt = '',
  price = 0,
  hasAccess = false,
  className = '',
  aspect = 'feed',
  onUnlockClick,
  onMediaClick,
  autoplayFull = false,
  /** 'audio' | 'video' | 'image' — optional override */
  mediaKind: forceKind,
}) => {
  const rootRef = useRef(null);
  const mediaRef = useRef(null);
  const [locked, setLocked] = useState(false);
  const [kind, setKind] = useState(() => detectKind(src, forceKind));
  const [inView, setInView] = useState(aspect !== 'feed');
  const [soundBlocked, setSoundBlocked] = useState(false);

  const isFree = !(Number(price) > 0);
  const fullPlayback = isFree || hasAccess || autoplayFull;
  const shouldGate = !fullPlayback;
  const wantSound = fullPlayback;
  const clickable = typeof onMediaClick === 'function';
  const isPlayable = kind === 'video' || kind === 'audio';

  useEffect(() => {
    setKind(detectKind(src, forceKind));
    setLocked(false);
    setSoundBlocked(false);
  }, [src, forceKind]);

  useEffect(() => {
    if (aspect !== 'feed' || !isPlayable) {
      setInView(true);
      return undefined;
    }
    const el = rootRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setInView(true);
      return undefined;
    }
    const obs = new IntersectionObserver(
      (entries) => setInView(!!entries[0]?.isIntersecting),
      { threshold: 0.35, rootMargin: '40px 0px' }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [aspect, isPlayable, src]);

  useEffect(() => {
    const m = mediaRef.current;
    if (!m || !isPlayable) return undefined;

    const onTimeUpdate = () => {
      if (!shouldGate) return;
      if (m.currentTime >= PREVIEW_SECONDS) {
        try {
          m.currentTime = 0.05;
        } catch {
          /* ignore */
        }
        setLocked(true);
      }
    };

    const onEnded = () => {
      if (shouldGate) {
        try {
          m.currentTime = 0;
          m.play().catch(() => {});
        } catch {
          setLocked(true);
        }
      }
    };

    m.addEventListener('timeupdate', onTimeUpdate);
    m.addEventListener('ended', onEnded);
    return () => {
      m.removeEventListener('timeupdate', onTimeUpdate);
      m.removeEventListener('ended', onEnded);
    };
  }, [isPlayable, src, shouldGate, kind]);

  // Autoplay: free/music/owned with sound; paid teasers muted
  useEffect(() => {
    const m = mediaRef.current;
    if (!m || !isPlayable) return undefined;

    if (kind === 'video') m.playsInline = true;
    m.loop = fullPlayback;

    if (locked && shouldGate) {
      m.pause();
      return undefined;
    }

    if (!inView) {
      m.pause();
      return undefined;
    }

    let cancelled = false;

    const playWithPreference = async () => {
      if (wantSound) {
        m.muted = false;
        m.defaultMuted = false;
        m.removeAttribute('muted');
        try {
          await m.play();
          if (!cancelled) setSoundBlocked(false);
          return;
        } catch {
          if (!cancelled) setSoundBlocked(true);
          // Audio almost never autoplays muted meaningfully for music — still try muted video fallback
          if (kind === 'video') {
            try {
              m.muted = true;
              await m.play();
            } catch {
              /* ignore */
            }
          }
        }
      } else {
        m.muted = true;
        m.defaultMuted = true;
        try {
          await m.play();
        } catch {
          /* ignore */
        }
      }
    };

    playWithPreference();

    const unlockSound = () => {
      if (!wantSound || cancelled) return;
      const el = mediaRef.current;
      if (!el || !inView) return;
      el.muted = false;
      el.defaultMuted = false;
      el.play()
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
  }, [isPlayable, src, fullPlayback, shouldGate, locked, inView, wantSound, kind]);

  const handleReplayPreview = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    const m = mediaRef.current;
    if (!m) return;
    setLocked(false);
    try {
      m.currentTime = 0;
      m.muted = kind === 'video'; // paid teaser stays muted for video
      await m.play();
    } catch {
      /* ignore */
    }
  };

  const handleEnableSound = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    const m = mediaRef.current;
    if (!m) return;
    try {
      m.muted = false;
      m.defaultMuted = false;
      await m.play();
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
    fullPlayback && isPlayable ? 'drop-media--free-play' : '',
    kind === 'audio' ? 'drop-media--audio' : '',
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

  if (!src && !poster) {
    return (
      <div ref={rootRef} {...rootProps}>
        <span className="drop-media-empty-label">KRE8 Drop</span>
      </div>
    );
  }

  // Static image only (no video/audio src)
  if (kind === 'image' || (!isPlayable && !isAudioUrl(src) && !isVideoUrl(src))) {
    const imgSrc = poster || src;
    return (
      <div ref={rootRef} {...rootProps}>
        {imgSrc ? (
          <img src={imgSrc} alt={alt} className="drop-media-img" loading="lazy" />
        ) : (
          <span className="drop-media-empty-label">KRE8 Drop</span>
        )}
      </div>
    );
  }

  const lockLabel = kind === 'audio' ? 'Unlock full track' : 'Unlock full video';

  return (
    <div ref={rootRef} {...rootProps}>
      {kind === 'audio' && (
        <>
          {poster ? (
            <img src={poster} alt={alt} className="drop-media-img" loading="lazy" />
          ) : (
            <div className="drop-media-audio-art">
              <FaMusic className="drop-media-audio-icon" />
            </div>
          )}
          <audio
            ref={mediaRef}
            className="drop-media-audio"
            src={src}
            loop={fullPlayback}
            preload={fullPlayback ? 'auto' : 'metadata'}
            controls={fullPlayback && !clickable && hasAccess}
            onLoadedMetadata={() => setKind('audio')}
          />
        </>
      )}

      {kind === 'video' && (
        <video
          ref={mediaRef}
          className="drop-media-video"
          src={src}
          playsInline
          muted={!wantSound}
          autoPlay={fullPlayback || shouldGate}
          loop={fullPlayback}
          preload={fullPlayback ? 'auto' : 'metadata'}
          controls={fullPlayback && !clickable && hasAccess}
          onLoadedMetadata={() => setKind('video')}
        />
      )}

      {locked && shouldGate && (
        <div className="drop-media-lock">
          <FaLock className="drop-media-lock-icon" />
          <p className="drop-media-lock-title">Preview ended</p>
          <p className="drop-media-lock-sub">
            {lockLabel} for {formatDropPrice(price)}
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

      {kind === 'audio' && fullPlayback && inView && !locked && (
        <div className="drop-media-now-playing" aria-hidden>
          <span className="drop-media-eq" />
          Playing
        </div>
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
export { isVideoUrl, isAudioUrl, PREVIEW_SECONDS };
