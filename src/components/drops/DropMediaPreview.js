import React, { useEffect, useRef, useState } from 'react';
import { FaLock, FaPlay, FaMusic, FaPause } from 'react-icons/fa';
import { formatDropPrice } from '../../utils/money';
import './DropMediaPreview.css';

/** Legacy audio / non-video gated preview length */
const PREVIEW_SECONDS = 5;
/** Paid video on feed: loop only this fraction of duration */
const PAID_VIDEO_PREVIEW_RATIO = 0.07;
const PAID_VIDEO_PREVIEW_MIN_SEC = 0.75;
/** Double-tap window (ms) — second tap within this opens purchase */
const DOUBLE_TAP_MS = 280;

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
 * Tap behaviour (playable media):
 * - single tap → pause / play
 * - double tap → onMediaClick / onUnlockClick (purchase / open Drop)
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
  const singleTapTimerRef = useRef(null);
  const [locked, setLocked] = useState(false);
  const [kind, setKind] = useState(() => detectKind(src, forceKind));
  const isReel = aspect === 'reel';
  const [inView, setInView] = useState(aspect !== 'feed' && aspect !== 'reel');
  const [soundBlocked, setSoundBlocked] = useState(false);
  const [ratio, setRatio] = useState(FALLBACK_RATIO);
  const [userPaused, setUserPaused] = useState(false);
  const [tapFlash, setTapFlash] = useState(null); // 'pause' | 'play'

  const isFree = !(Number(price) > 0);
  const fullPlayback = isFree || hasAccess || autoplayFull;
  const shouldGate = !fullPlayback;
  const videoPercentLoop = shouldGate && kind === 'video';
  const wantSound = fullPlayback;
  const openDrop = onMediaClick || onUnlockClick;
  const isPlayable = kind === 'video' || kind === 'audio';
  const dynamicAspect = aspect === 'feed' || aspect === 'detail';
  const tappable = isPlayable || typeof openDrop === 'function';

  useEffect(() => {
    setKind(detectKind(src, forceKind));
    setLocked(false);
    setSoundBlocked(false);
    setRatio(FALLBACK_RATIO);
    setUserPaused(false);
    setTapFlash(null);
    if (singleTapTimerRef.current) {
      clearTimeout(singleTapTimerRef.current);
      singleTapTimerRef.current = null;
    }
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
      (entries) => {
        const visible = !!entries[0]?.isIntersecting;
        setInView(visible);
        // Leaving the viewport clears manual pause so next scroll-in autoplays
        if (!visible) setUserPaused(false);
      },
      { threshold: isReel ? 0.55 : 0.35, rootMargin: isReel ? '0px' : '40px 0px' }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [aspect, isPlayable, src, isReel]);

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
          if (!userPaused) m.play().catch(() => {});
        } catch {
          /* ignore */
        }
        return;
      }
      try {
        m.currentTime = 0;
        if (!userPaused) m.play().catch(() => {});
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
  }, [isPlayable, src, shouldGate, kind, userPaused]);

  useEffect(() => {
    const m = mediaRef.current;
    if (!m || !isPlayable) return undefined;

    if (kind === 'video') m.playsInline = true;
    m.loop = fullPlayback;

    if (locked && shouldGate && !videoPercentLoop) {
      m.pause();
      return undefined;
    }

    if (!inView) {
      m.pause();
      return undefined;
    }

    if (userPaused) {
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
      if (!el || !inView || userPaused) return;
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
  }, [
    isPlayable,
    src,
    fullPlayback,
    shouldGate,
    locked,
    inView,
    wantSound,
    kind,
    videoPercentLoop,
    userPaused,
  ]);

  useEffect(
    () => () => {
      if (singleTapTimerRef.current) clearTimeout(singleTapTimerRef.current);
    },
    []
  );

  const flashIcon = (mode) => {
    setTapFlash(mode);
    window.setTimeout(() => {
      setTapFlash((cur) => (cur === mode ? null : cur));
    }, 450);
  };

  const togglePausePlay = async () => {
    const m = mediaRef.current;
    if (!m || !isPlayable) return;

    if (locked && shouldGate && !videoPercentLoop) {
      // Replay preview path
      setLocked(false);
      setUserPaused(false);
      try {
        m.currentTime = 0;
        m.muted = kind === 'video';
        await m.play();
        flashIcon('play');
      } catch {
        /* ignore */
      }
      return;
    }

    if (m.paused || userPaused) {
      setUserPaused(false);
      try {
        if (wantSound) {
          m.muted = false;
        }
        await m.play();
        flashIcon('play');
      } catch {
        try {
          m.muted = true;
          await m.play();
          flashIcon('play');
        } catch {
          /* ignore */
        }
      }
    } else {
      m.pause();
      setUserPaused(true);
      flashIcon('pause');
    }
  };

  const goToPurchase = () => {
    if (typeof openDrop === 'function') openDrop();
  };

  const handleMediaActivate = (e) => {
    if (e.target.closest && e.target.closest('button')) return;
    e.preventDefault();
    e.stopPropagation();

    // Images / non-playable: single tap opens when handler exists
    if (!isPlayable) {
      if (typeof openDrop === 'function') openDrop();
      return;
    }

    // Double-tap → purchase / open Drop; single-tap → pause/play
    if (singleTapTimerRef.current) {
      clearTimeout(singleTapTimerRef.current);
      singleTapTimerRef.current = null;
      goToPurchase();
      return;
    }

    singleTapTimerRef.current = setTimeout(() => {
      singleTapTimerRef.current = null;
      togglePausePlay();
    }, DOUBLE_TAP_MS);
  };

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
    setUserPaused(false);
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
      setUserPaused(false);
    } catch {
      /* ignore */
    }
  };

  const rootClass = [
    'drop-media',
    `drop-media--${aspect}`,
    dynamicAspect && !isReel ? 'drop-media--dynamic' : '',
    tappable ? 'drop-media--clickable' : '',
    fullPlayback && isPlayable ? 'drop-media--free-play' : '',
    videoPercentLoop ? 'drop-media--paid-preview' : '',
    kind === 'audio' ? 'drop-media--audio' : '',
    userPaused ? 'drop-media--user-paused' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  const style =
    dynamicAspect && !isReel && ratio
      ? { aspectRatio: String(ratio), maxHeight: 'min(78vh, 720px)' }
      : undefined;

  const rootProps = tappable
    ? {
        role: 'button',
        tabIndex: 0,
        onClick: handleMediaActivate,
        onKeyDown: (e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            togglePausePlay();
          }
        },
        className: rootClass,
        style,
        'aria-label': isPlayable
          ? userPaused
            ? 'Play. Double-tap to open Drop'
            : 'Pause. Double-tap to open Drop'
          : 'Open Drop',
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
            controls={fullPlayback && !tappable && hasAccess}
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
          controls={fullPlayback && !tappable && hasAccess}
          onLoadedMetadata={(e) => {
            setKind('video');
            handleMediaMeta(e);
          }}
        />
      )}

      {/* TikTok-style pause / play flash */}
      {tapFlash && (
        <div className={`drop-media-tap-flash drop-media-tap-flash--${tapFlash}`} aria-hidden>
          {tapFlash === 'pause' ? <FaPause /> : <FaPlay />}
        </div>
      )}

      {userPaused && !tapFlash && isPlayable && (
        <div className="drop-media-paused-hint" aria-hidden>
          <FaPlay />
        </div>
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
            {openDrop && (
              <button
                type="button"
                className="drop-media-btn drop-media-btn--primary"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  goToPurchase();
                }}
              >
                Unlock
              </button>
            )}
          </div>
        </div>
      )}

      {videoPercentLoop && <div className="drop-media-badge">7% preview</div>}

      {!locked && shouldGate && !videoPercentLoop && (
        <div className="drop-media-badge">{PREVIEW_SECONDS}s loop</div>
      )}

      {fullPlayback && isFree && (aspect === 'feed' || isReel) && (
        <div className="drop-media-badge drop-media-badge--free">Free</div>
      )}

      {kind === 'audio' && fullPlayback && inView && !locked && !userPaused && (
        <div className="drop-media-now-playing" aria-hidden>
          <span className="drop-media-eq" />
          Playing
        </div>
      )}

      {wantSound && soundBlocked && inView && !locked && !userPaused && (
        <button
          type="button"
          className="drop-media-sound-btn"
          onClick={handleEnableSound}
          aria-label="Turn sound on"
        >
          Tap for sound
        </button>
      )}

      {isPlayable && isReel && !userPaused && (
        <div className="drop-media-tap-hint drop-media-tap-hint--gestures" aria-hidden>
          Tap pause · Double-tap open
        </div>
      )}
    </div>
  );
};

export default DropMediaPreview;
export { isVideoUrl, isAudioUrl, PREVIEW_SECONDS, PAID_VIDEO_PREVIEW_RATIO };
