import React, { useEffect, useRef, useState } from 'react';
import { FaLock, FaPlay, FaMusic } from 'react-icons/fa';
import { formatDropPrice } from '../../utils/money';
import './DropMediaPreview.css';

/** Legacy audio / non-video gated preview length */
const PREVIEW_SECONDS = 5;
/** Paid video on feed: loop only this fraction of duration */
const PAID_VIDEO_PREVIEW_RATIO = 0.07;
const PAID_VIDEO_PREVIEW_MIN_SEC = 0.75;

/** Clamp extreme ratios so the feed stays readable */
const MIN_RATIO = 0.55;
const MAX_RATIO = 1.95;
const FALLBACK_RATIO = 4 / 5;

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

function clampRatio(w, h) {
  if (!w || !h) return FALLBACK_RATIO;
  const r = w / h;
  if (r < MIN_RATIO) return MIN_RATIO;
  if (r > MAX_RATIO) return MAX_RATIO;
  return r;
}

function paidVideoLimit(duration) {
  if (!duration || !Number.isFinite(duration) || duration <= 0) return PAID_VIDEO_PREVIEW_MIN_SEC;
  return Math.max(PAID_VIDEO_PREVIEW_MIN_SEC, duration * PAID_VIDEO_PREVIEW_RATIO);
}

/**
 * Cover image, video, or music/audio.
 * aspect: feed | detail | card | reel (full-screen TikTok)
 *
 * Video rules:
 * - free / hasAccess: full autoplay loop
 * - paid gated: loop first 7% of duration (no static cover required)
 * Audio gated: still uses fixed PREVIEW_SECONDS (unchanged)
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
  mediaKind: forceKind,
}) => {
  const rootRef = useRef(null);
  const mediaRef = useRef(null);
  const [locked, setLocked] = useState(false);
  const [kind, setKind] = useState(() => detectKind(src, forceKind));
  const isReel = aspect === 'reel';
  const [inView, setInView] = useState(aspect !== 'feed' && aspect !== 'reel');
  const [soundBlocked, setSoundBlocked] = useState(false);
  const [ratio, setRatio] = useState(FALLBACK_RATIO);

  const isFree = !(Number(price) > 0);
  const fullPlayback = isFree || hasAccess || autoplayFull;
  const shouldGate = !fullPlayback;
  /** Paid video: continuous 7% loop — never freeze on a lock screen */
  const videoPercentLoop = shouldGate && kind === 'video';
  const wantSound = fullPlayback;
  const clickable = typeof onMediaClick === 'function';
  const isPlayable = kind === 'video' || kind === 'audio';
  const dynamicAspect = aspect === 'feed' || aspect === 'detail';

  useEffect(() => {
    setKind(detectKind(src, forceKind));
    setLocked(false);
    setSoundBlocked(false);
    setRatio(FALLBACK_RATIO);
  }, [src, forceKind, poster]);

  useEffect(() => {
    if (!dynamicAspect || isReel) return undefined;

    let cancelled = false;

    const apply = (w, h) => {
      if (cancelled || !w || !h) return;
      setRatio(clampRatio(w, h));
    };

    const measureImage = (url) => {
      if (!url) return;
      const img = new Image();
      img.onload = () => apply(img.naturalWidth, img.naturalHeight);
      img.src = url;
    };

    const k = detectKind(src, forceKind);
    if (k === 'image') {
      measureImage(poster || src);
    } else if (k === 'audio') {
      measureImage(poster || (isAudioUrl(src) ? '' : src));
    } else if (k === 'video') {
      // Prefer intrinsic video dimensions; optional poster only if provided
      if (poster) measureImage(poster);
    }

    return () => {
      cancelled = true;
    };
  }, [src, poster, forceKind, dynamicAspect, isReel]);

  useEffect(() => {
    if (aspect !== 'feed' && aspect !== 'reel') {
      setInView(true);
      return undefined;
    }
    if (!isPlayable) {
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
      { threshold: isReel ? 0.55 : 0.35, rootMargin: isReel ? '0px' : '40px 0px' }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [aspect, isPlayable, src, isReel]);

  // Gated preview window: video = first 7% loop; audio = fixed seconds then lock
  useEffect(() => {
    const m = mediaRef.current;
    if (!m || !isPlayable) return undefined;

    const onTimeUpdate = () => {
      if (!shouldGate) return;

      if (kind === 'video') {
        const limit = paidVideoLimit(m.duration);
        if (m.currentTime >= limit) {
          try {
            m.currentTime = 0.05;
          } catch {
            /* ignore */
          }
        }
        return;
      }

      // Audio (and any non-video gated): fixed seconds then soft-lock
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
      if (!shouldGate) return;
      if (kind === 'video') {
        try {
          m.currentTime = 0.05;
          m.play().catch(() => {});
        } catch {
          /* ignore */
        }
        return;
      }
      try {
        m.currentTime = 0;
        m.play().catch(() => {});
      } catch {
        setLocked(true);
      }
    };

    m.addEventListener('timeupdate', onTimeUpdate);
    m.addEventListener('ended', onEnded);
    return () => {
      m.removeEventListener('timeupdate', onTimeUpdate);
      m.removeEventListener('ended', onEnded);
    };
  }, [isPlayable, src, shouldGate, kind]);

  useEffect(() => {
    const m = mediaRef.current;
    if (!m || !isPlayable) return undefined;

    if (kind === 'video') m.playsInline = true;
    // Native loop only for full playback; gated video is manual 7% seek-loop
    m.loop = fullPlayback;

    if (locked && shouldGate && !videoPercentLoop) {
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
        // Gated video preview: muted by default (autoplay policies)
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
  }, [isPlayable, src, fullPlayback, shouldGate, locked, inView, wantSound, kind, videoPercentLoop]);

  const handleMediaMeta = (e) => {
    if (isReel) return;
    const el = e?.currentTarget || mediaRef.current;
    if (!el) return;
    if (kind === 'video' && el.videoWidth && el.videoHeight) {
      setRatio(clampRatio(el.videoWidth, el.videoHeight));
    }
  };

  const handleImageLoad = (e) => {
    if (isReel) return;
    const el = e.currentTarget;
    if (el?.naturalWidth && el?.naturalHeight) {
      setRatio(clampRatio(el.naturalWidth, el.naturalHeight));
    }
  };

  const handleReplayPreview = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    const m = mediaRef.current;
    if (!m) return;
    setLocked(false);
    try {
      m.currentTime = 0;
      m.muted = kind === 'video';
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
    dynamicAspect && !isReel ? 'drop-media--dynamic' : '',
    clickable ? 'drop-media--clickable' : '',
    fullPlayback && isPlayable ? 'drop-media--free-play' : '',
    videoPercentLoop ? 'drop-media--paid-preview' : '',
    kind === 'audio' ? 'drop-media--audio' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  const style =
    dynamicAspect && !isReel && ratio
      ? { aspectRatio: String(ratio), maxHeight: 'min(78vh, 720px)' }
      : undefined;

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
        style,
      }
    : { className: rootClass, style };

  if (!src && !poster) {
    return (
      <div ref={rootRef} {...rootProps}>
        <span className="drop-media-empty-label">KRE8 Drop</span>
      </div>
    );
  }

  if (kind === 'image' || (!isPlayable && !isAudioUrl(src) && !isVideoUrl(src))) {
    const imgSrc = poster || src;
    return (
      <div ref={rootRef} {...rootProps}>
        {imgSrc ? (
          <img
            src={imgSrc}
            alt={alt}
            className="drop-media-img drop-media-img--natural"
            loading="lazy"
            onLoad={handleImageLoad}
          />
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
            <img
              src={poster}
              alt={alt}
              className="drop-media-img drop-media-img--natural"
              loading="lazy"
              onLoad={handleImageLoad}
            />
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
          className="drop-media-video drop-media-video--natural"
          src={src}
          playsInline
          muted={!wantSound}
          autoPlay={fullPlayback || shouldGate}
          loop={fullPlayback}
          preload="auto"
          controls={fullPlayback && !clickable && hasAccess}
          onLoadedMetadata={(e) => {
            setKind('video');
            handleMediaMeta(e);
          }}
        />
      )}

      {locked && shouldGate && !videoPercentLoop && (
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

      {videoPercentLoop && (
        <div className="drop-media-badge">7% preview</div>
      )}

      {!locked && shouldGate && !videoPercentLoop && (
        <div className="drop-media-badge">{PREVIEW_SECONDS}s loop</div>
      )}

      {fullPlayback && isFree && (aspect === 'feed' || isReel) && (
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

      {clickable && !locked && !isReel && (
        <div className="drop-media-tap-hint" aria-hidden>
          Tap to open
        </div>
      )}
    </div>
  );
};

export default DropMediaPreview;
export { isVideoUrl, isAudioUrl, PREVIEW_SECONDS, PAID_VIDEO_PREVIEW_RATIO };
