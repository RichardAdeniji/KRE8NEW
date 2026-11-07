import React, { useEffect, useRef, useState } from 'react';
import { FaLock, FaPlay, FaMusic, FaPause, FaVolumeUp } from 'react-icons/fa';
import { formatDropPrice } from '../../utils/money';
import './DropMediaPreview.css';

const PREVIEW_SECONDS = 5;
const DOUBLE_TAP_MS = 280;
const TIMEUPDATE_THROTTLE_MS = 250;

const MIN_RATIO = 0.25;
const MAX_RATIO = 4.0;
const FALLBACK_RATIO = 9 / 16;

/** After any trusted user gesture, unmuted playback is allowed for the session. */
var sessionUnlocked = false;
var unlockListenersBound = false;
var unlockWaiters = [];

function notifyUnlocked() {
  sessionUnlocked = true;
  var list = unlockWaiters.slice();
  unlockWaiters = [];
  for (var i = 0; i < list.length; i++) {
    try {
      list[i]();
    } catch (e) {
      /* ignore */
    }
  }
}

function onSessionUnlock(cb) {
  if (sessionUnlocked) {
    cb();
    return function () {};
  }
  unlockWaiters.push(cb);
  return function () {
    unlockWaiters = unlockWaiters.filter(function (fn) {
      return fn !== cb;
    });
  };
}

function bindGlobalUnlock() {
  if (unlockListenersBound || typeof window === 'undefined') return;
  unlockListenersBound = true;
  var unlock = function () {
    notifyUnlocked();
  };
  // Capture early gestures anywhere on the page (nav, like, scroll container, etc.)
  window.addEventListener('pointerdown', unlock, { capture: true, passive: true });
  window.addEventListener('touchstart', unlock, { capture: true, passive: true });
  window.addEventListener('keydown', unlock, { capture: true });
  window.addEventListener('click', unlock, { capture: true, passive: true });
}

if (typeof window !== 'undefined') {
  bindGlobalUnlock();
}

function isVideoUrl(url) {
  if (!url) return false;
  var clean = String(url).split('?')[0].toLowerCase();
  return /\.(mp4|webm|mov|m4v|mkv|avi)$/i.test(clean) || clean.indexOf('/video') !== -1;
}

function isAudioUrl(url) {
  if (!url) return false;
  var clean = String(url).split('?')[0].toLowerCase();
  return (
    /\.(mp3|wav|m4a|aac|flac|ogg|opus)$/i.test(clean) ||
    clean.indexOf('/audio') !== -1 ||
    clean.indexOf('/music') !== -1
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
  var r = w / h;
  if (r < MIN_RATIO) return MIN_RATIO;
  if (r > MAX_RATIO) return MAX_RATIO;
  return r;
}

function orientationFromRatio(r) {
  if (!r || !Number.isFinite(r)) return 'portrait';
  if (r > 1.15) return 'landscape';
  if (r < 0.9) return 'portrait';
  return 'square';
}

function applyUnmuted(m) {
  if (!m) return;
  m.volume = 1;
  m.muted = false;
  m.defaultMuted = false;
  try {
    m.removeAttribute('muted');
  } catch (e) {
    /* ignore */
  }
}

const DropMediaPreview = React.memo(function DropMediaPreview({
  src,
  poster,
  alt,
  price,
  hasAccess,
  className,
  aspect,
  onUnlockClick,
  onMediaClick,
  onDoubleActivate,
  autoplayFull,
  mediaKind: forceKind,
  warm,
  playing,
}) {
  poster = poster || '';
  alt = alt || '';
  price = price || 0;
  hasAccess = !!hasAccess;
  className = className || '';
  aspect = aspect || 'feed';
  autoplayFull = !!autoplayFull;
  warm = !!warm;

  var rootRef = useRef(null);
  var mediaRef = useRef(null);
  var singleTapTimerRef = useRef(null);
  var lastTimeUpdateRef = useRef(0);
  var [locked, setLocked] = useState(false);
  var [kind, setKind] = useState(function () {
    return detectKind(src, forceKind);
  });
  var isReel = aspect === 'reel';
  var [inView, setInView] = useState(aspect !== 'feed' && aspect !== 'reel');
  var active = typeof playing === 'boolean' ? !!playing : inView;
  var prevActiveRef = useRef(false);
  var [ratio, setRatio] = useState(FALLBACK_RATIO);
  var [ratioKnown, setRatioKnown] = useState(false);
  var [userPaused, setUserPaused] = useState(false);
  var [tapFlash, setTapFlash] = useState(null);
  var [needsSoundTap, setNeedsSoundTap] = useState(false);

  var isFree = !(Number(price) > 0);
  var fullPlayback = isFree || hasAccess || autoplayFull;
  var shouldGate = !fullPlayback;
  var openDrop = onMediaClick || onUnlockClick;
  var isPlayable = kind === 'video' || kind === 'audio';
  var dynamicAspect = aspect === 'feed' || aspect === 'detail';
  var tappable = isPlayable || typeof openDrop === 'function' || typeof onDoubleActivate === 'function';
  var orientation = orientationFromRatio(ratio);
  var showBlurBackdrop =
    (isReel || dynamicAspect) &&
    kind === 'video' &&
    ratioKnown &&
    orientation !== 'portrait' &&
    !!poster;

  var mediaSrc = isPlayable && (active || warm || !isReel) ? src : '';

  useEffect(
    function () {
      setKind(detectKind(src, forceKind));
      setLocked(false);
      setRatio(FALLBACK_RATIO);
      setRatioKnown(false);
      setUserPaused(false);
      setTapFlash(null);
      setNeedsSoundTap(false);
      if (singleTapTimerRef.current) {
        clearTimeout(singleTapTimerRef.current);
        singleTapTimerRef.current = null;
      }
    },
    [src, forceKind, poster]
  );

  useEffect(
    function () {
      var cancelled = false;

      var apply = function (w, h) {
        if (cancelled || !w || !h) return;
        setRatio(clampRatio(w, h));
        setRatioKnown(true);
      };

      var measureImage = function (url) {
        if (!url) return;
        var img = new Image();
        img.onload = function () {
          apply(img.naturalWidth, img.naturalHeight);
        };
        img.src = url;
      };

      var k = detectKind(src, forceKind);
      if (k === 'image') {
        measureImage(poster || src);
      } else if (k === 'audio') {
        measureImage(poster || (isAudioUrl(src) ? '' : src));
      } else if (k === 'video') {
        if (poster) measureImage(poster);
      }

      return function () {
        cancelled = true;
      };
    },
    [src, poster, forceKind]
  );

  useEffect(
    function () {
      if (aspect !== 'feed' && aspect !== 'reel') {
        setInView(true);
        return undefined;
      }
      if (!isPlayable) {
        setInView(true);
        return undefined;
      }
      var el = rootRef.current;
      if (!el || typeof IntersectionObserver === 'undefined') {
        setInView(true);
        return undefined;
      }
      var obs = new IntersectionObserver(
        function (entries) {
          var visible = !!(entries[0] && entries[0].isIntersecting);
          setInView(visible);
          if (!visible) setUserPaused(false);
        },
        { threshold: isReel ? 0.55 : 0.25, rootMargin: isReel ? '0px' : '120px 0px' }
      );
      obs.observe(el);
      return function () {
        obs.disconnect();
      };
    },
    [aspect, isPlayable, src, isReel]
  );

  useEffect(
    function () {
      var m = mediaRef.current;
      if (!m || !isPlayable || !mediaSrc) return undefined;

      var onTimeUpdate = function () {
        if (!shouldGate) return;
        var now = Date.now();
        if (now - lastTimeUpdateRef.current < TIMEUPDATE_THROTTLE_MS) return;
        lastTimeUpdateRef.current = now;

        if (m.currentTime >= PREVIEW_SECONDS) {
          try {
            m.pause();
            m.currentTime = 0.05;
          } catch (e2) {
            /* ignore */
          }
          setLocked(true);
        }
      };

      var onEnded = function () {
        if (!shouldGate) return;
        try {
          m.pause();
          m.currentTime = 0;
          setLocked(true);
        } catch (e4) {
          setLocked(true);
        }
      };

      m.addEventListener('timeupdate', onTimeUpdate);
      m.addEventListener('ended', onEnded);
      return function () {
        m.removeEventListener('timeupdate', onTimeUpdate);
        m.removeEventListener('ended', onEnded);
      };
    },
    [isPlayable, mediaSrc, shouldGate, kind, userPaused]
  );

  useEffect(
    function () {
      var m = mediaRef.current;
      if (!m || !isPlayable) return undefined;

      var justActivated = active && !prevActiveRef.current;
      prevActiveRef.current = active;
      if (justActivated && userPaused) setUserPaused(false);
      var holdPause = userPaused && !justActivated;

      if (!mediaSrc) {
        m.pause();
        try {
          m.removeAttribute('src');
          m.load();
        } catch (e) {
          /* ignore */
        }
        return undefined;
      }

      if (kind === 'video') {
        m.playsInline = true;
        m.setAttribute('playsinline', '');
        m.setAttribute('webkit-playsinline', '');
      }
      m.loop = fullPlayback;

      if (locked && shouldGate) {
        m.pause();
        return undefined;
      }

      if (!active) {
        m.pause();
        return undefined;
      }

      if (holdPause) {
        m.pause();
        return undefined;
      }

      var cancelled = false;

      var startPlayback = async function () {
        if (cancelled || !mediaRef.current) return;
        var el = mediaRef.current;
        if (!el.paused && !el.muted && sessionUnlocked) {
          setNeedsSoundTap(false);
          return;
        }

        el.playsInline = true;
        el.muted = true;
        el.defaultMuted = true;
        try {
          await el.play();
        } catch (err) {
          return;
        }
        if (cancelled || !mediaRef.current) return;

        if (!sessionUnlocked) {
          setNeedsSoundTap(true);
          return;
        }

        applyUnmuted(el);
        try {
          await el.play();
          if (!el.muted) {
            setNeedsSoundTap(false);
            return;
          }
        } catch (err2) {
          el.muted = true;
          el.defaultMuted = true;
          try {
            await el.play();
          } catch (err3) {
            /* keep trying from the interval */
          }
          if (!cancelled) setNeedsSoundTap(true);
        }
      };

      startPlayback();

      var onReady = function () {
        if (!cancelled && mediaRef.current && mediaRef.current.paused) startPlayback();
      };
      m.addEventListener('canplay', onReady);
      m.addEventListener('loadeddata', onReady);

      var offUnlock = onSessionUnlock(function () {
        if (cancelled || !mediaRef.current) return;
        startPlayback();
      });

      var guard = window.setInterval(function () {
        var v = mediaRef.current;
        if (!v || cancelled || holdPause) return;
        if (v.paused) {
          startPlayback();
          return;
        }
        if (sessionUnlocked && v.muted) {
          applyUnmuted(v);
          setNeedsSoundTap(false);
          v.play().catch(function () {
            v.muted = true;
            v.play().catch(function () {});
          });
        }
      }, 700);

      return function () {
        cancelled = true;
        window.clearInterval(guard);
        m.removeEventListener('canplay', onReady);
        m.removeEventListener('loadeddata', onReady);
        if (typeof offUnlock === 'function') offUnlock();
      };
    },
    [isPlayable, mediaSrc, fullPlayback, shouldGate, locked, active, kind, userPaused]
  );

  useEffect(
    function () {
      return function () {
        if (singleTapTimerRef.current) clearTimeout(singleTapTimerRef.current);
        var m = mediaRef.current;
        if (m) {
          try {
            m.pause();
            m.removeAttribute('src');
            m.load();
          } catch (e) {
            /* ignore */
          }
        }
      };
    },
    []
  );

  var flashIcon = function (mode) {
    setTapFlash(mode);
    window.setTimeout(function () {
      setTapFlash(function (cur) {
        return cur === mode ? null : cur;
      });
    }, 450);
  };

  var forceUnmute = function (m) {
    notifyUnlocked();
    applyUnmuted(m);
    setNeedsSoundTap(false);
  };

  var enableSoundNow = async function (e) {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    var m = mediaRef.current;
    forceUnmute(m);
    if (!m) return;
    try {
      if (m.paused) await m.play();
      else {
        // bounce play to satisfy some mobile policies after unmute
        m.pause();
        await m.play();
      }
    } catch (err) {
      /* ignore */
    }
  };

  var togglePausePlay = async function () {
    var m = mediaRef.current;
    if (!m || !isPlayable) return;

    forceUnmute(m);

    if (locked && shouldGate) {
      setLocked(false);
      setUserPaused(false);
      try {
        m.currentTime = 0;
        await m.play();
        flashIcon('play');
      } catch (e) {
        /* ignore */
      }
      return;
    }

    if (m.paused || userPaused) {
      setUserPaused(false);
      try {
        await m.play();
        flashIcon('play');
      } catch (e2) {
        /* ignore */
      }
    } else {
      m.pause();
      setUserPaused(true);
      flashIcon('pause');
    }
  };

  var fireDouble = function () {
    var m = mediaRef.current;
    forceUnmute(m);
    if (typeof onDoubleActivate === 'function') {
      onDoubleActivate();
      return;
    }
    if (typeof openDrop === 'function') openDrop();
  };

  var handleMediaActivate = function (e) {
    if (e.target.closest && e.target.closest('button')) return;
    e.preventDefault();
    e.stopPropagation();

    // Any tap on media unlocks sound for the whole session
    forceUnmute(mediaRef.current);

    if (!isPlayable) {
      fireDouble();
      return;
    }

    if (singleTapTimerRef.current) {
      clearTimeout(singleTapTimerRef.current);
      singleTapTimerRef.current = null;
      fireDouble();
      return;
    }

    singleTapTimerRef.current = setTimeout(function () {
      singleTapTimerRef.current = null;
      togglePausePlay();
    }, DOUBLE_TAP_MS);
  };

  var handleMediaMeta = function (e) {
    var el = (e && e.currentTarget) || mediaRef.current;
    if (!el) return;
    if (kind === 'video' && el.videoWidth && el.videoHeight) {
      setRatio(clampRatio(el.videoWidth, el.videoHeight));
      setRatioKnown(true);
    }
  };

  var handleImageLoad = function (e) {
    var el = e.currentTarget;
    if (el && el.naturalWidth && el.naturalHeight) {
      setRatio(clampRatio(el.naturalWidth, el.naturalHeight));
      setRatioKnown(true);
    }
  };

  var handleReplayPreview = async function (e) {
    e.preventDefault();
    e.stopPropagation();
    var m = mediaRef.current;
    if (!m) return;
    setLocked(false);
    setUserPaused(false);
    forceUnmute(m);
    try {
      m.currentTime = 0;
      await m.play();
    } catch (err) {
      /* ignore */
    }
  };

  var rootClass = [
    'drop-media',
    'drop-media--' + aspect,
    dynamicAspect ? 'drop-media--dynamic' : '',
    isReel ? 'drop-media--adaptive-reel' : '',
    ratioKnown ? 'drop-media--' + orientation : 'drop-media--ratio-pending',
    tappable ? 'drop-media--clickable' : '',
    fullPlayback && isPlayable ? 'drop-media--free-play' : '',
    locked && shouldGate ? 'drop-media--locked' : '',
    kind === 'audio' ? 'drop-media--audio' : '',
    userPaused ? 'drop-media--user-paused' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  var style =
    dynamicAspect && ratio
      ? {
          aspectRatio: String(ratio),
          maxHeight: 'min(85dvh, 85vh, 800px)',
          maxWidth: '100%',
        }
      : undefined;

  var rootProps = tappable
    ? {
        role: 'button',
        tabIndex: 0,
        onClick: handleMediaActivate,
        onKeyDown: function (e) {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            togglePausePlay();
          }
        },
        className: rootClass,
        style: style,
        'aria-label': isPlayable
          ? userPaused
            ? 'Play. Double-tap to like and open checkout'
            : 'Pause. Double-tap to like and open checkout'
          : 'Open Drop',
      }
    : { className: rootClass, style: style };

  if (!src && !poster) {
    return (
      <div ref={rootRef} {...rootProps}>
        <span className="drop-media-empty-label">KRE8 Drop</span>
      </div>
    );
  }

  if (kind === 'image' || (!isPlayable && !isAudioUrl(src) && !isVideoUrl(src))) {
    var imgSrc = poster || src;
    return (
      <div ref={rootRef} {...rootProps}>
        {imgSrc ? (
          <img
            src={imgSrc}
            alt={alt}
            className="drop-media-img drop-media-img--natural"
            loading="lazy"
            decoding="async"
            onLoad={handleImageLoad}
          />
        ) : (
          <span className="drop-media-empty-label">KRE8 Drop</span>
        )}
        {!isFree && (aspect === 'feed' || isReel) && (
          <div className="drop-media-badge drop-media-badge--paid">Paid</div>
        )}
      </div>
    );
  }

  return (
    <div ref={rootRef} {...rootProps} data-orientation={orientation}>
      {showBlurBackdrop && (
        <div
          className="drop-media-backdrop"
          style={{ backgroundImage: 'url(' + poster + ')' }}
          aria-hidden
        />
      )}

      {kind === 'audio' && (
        <>
          {poster ? (
            <img
              src={poster}
              alt={alt}
              className={
                'drop-media-img drop-media-img--natural' +
                (locked && shouldGate ? ' drop-media--blurred' : '')
              }
              loading="lazy"
              decoding="async"
              onLoad={handleImageLoad}
            />
          ) : (
            <div className={'drop-media-audio-art' + (locked && shouldGate ? ' drop-media--blurred' : '')}>
              <FaMusic className="drop-media-audio-icon" />
            </div>
          )}
          {mediaSrc ? (
            <audio
              ref={mediaRef}
              className="drop-media-audio"
              src={mediaSrc}
              loop={fullPlayback}
              autoPlay={active}
              preload={active || warm ? 'auto' : 'none'}
              playsInline
              onLoadedMetadata={function () {
                setKind('audio');
              }}
            />
          ) : null}
        </>
      )}

      {kind === 'video' && (
        <>
          {poster ? (
            <img
              src={poster}
              alt=""
              className={
                'drop-media-img drop-media-img--natural drop-media-poster' +
                (mediaSrc ? ' drop-media-poster--under' : '') +
                (locked && shouldGate ? ' drop-media--blurred' : '')
              }
              loading="lazy"
              decoding="async"
              aria-hidden
            />
          ) : null}
          {mediaSrc ? (
            <video
              ref={mediaRef}
              className={
                'drop-media-video drop-media-video--natural' +
                (locked && shouldGate ? ' drop-media--blurred' : '')
              }
              src={mediaSrc}
              poster={poster || undefined}
              playsInline
              webkit-playsinline="true"
              autoPlay={active}
              loop={fullPlayback}
              preload={active || warm ? 'auto' : 'none'}
              controls={fullPlayback && !tappable && hasAccess}
              onLoadedMetadata={function (e) {
                setKind('video');
                handleMediaMeta(e);
              }}
            />
          ) : null}
        </>
      )}

      {tapFlash && (
        <div className={'drop-media-tap-flash drop-media-tap-flash--' + tapFlash} aria-hidden>
          {tapFlash === 'pause' ? <FaPause /> : <FaPlay />}
        </div>
      )}

      {userPaused && !tapFlash && isPlayable && (
        <div className="drop-media-paused-hint" aria-hidden>
          <FaPlay />
        </div>
      )}

      {needsSoundTap && !userPaused && !locked && isPlayable && (
        <button
          type="button"
          className="drop-media-sound-cta"
          onClick={enableSoundNow}
          aria-label="Turn sound on"
        >
          <FaVolumeUp aria-hidden />
          Tap for sound
        </button>
      )}

      {locked && shouldGate && (
        <div className="drop-media-lock">
          <FaLock className="drop-media-lock-icon" />
          <p className="drop-media-lock-title">Pay to continue viewing</p>
          <p className="drop-media-lock-sub">{formatDropPrice(price)}</p>
          <div className="drop-media-lock-actions">
            <button type="button" className="drop-media-btn drop-media-btn--ghost" onClick={handleReplayPreview}>
              <FaPlay /> Replay {PREVIEW_SECONDS}s
            </button>
            {openDrop && (
              <button
                type="button"
                className="drop-media-btn drop-media-btn--primary"
                onClick={function (e) {
                  e.preventDefault();
                  e.stopPropagation();
                  openDrop();
                }}
              >
                Pay to unlock
              </button>
            )}
          </div>
        </div>
      )}

      {!isFree && (aspect === 'feed' || isReel) && (
        <div className="drop-media-badge drop-media-badge--paid">Paid</div>
      )}

      {kind === 'audio' && fullPlayback && active && !locked && !userPaused && (
        <div className="drop-media-now-playing" aria-hidden>
          <span className="drop-media-eq" />
          Playing
        </div>
      )}

      {isPlayable && isReel && !userPaused && !needsSoundTap && (
        <div className="drop-media-tap-hint drop-media-tap-hint--gestures" aria-hidden>
          Tap pause · Double-tap like & pay
        </div>
      )}
    </div>
  );
});

export default DropMediaPreview;
export { isVideoUrl, isAudioUrl, PREVIEW_SECONDS };
