import React, { useEffect, useRef, useState } from 'react';
import { FaLock, FaPlay, FaMusic, FaPause, FaVolumeMute, FaVolumeUp } from 'react-icons/fa';
import { formatDropPrice } from '../../utils/money';
import './DropMediaPreview.css';

const PREVIEW_SECONDS = 5;
const DOUBLE_TAP_MS = 280;
const TIMEUPDATE_THROTTLE_MS = 250;

const MIN_RATIO = 0.25;
const MAX_RATIO = 4.0;
const FALLBACK_RATIO = 9 / 16;

/** Session preference: user unmuted once → keep sound on across feed videos. */
var sessionSoundOn = false;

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
}) {
  poster = poster || '';
  alt = alt || '';
  price = price || 0;
  hasAccess = !!hasAccess;
  className = className || '';
  aspect = aspect || 'feed';
  autoplayFull = !!autoplayFull;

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
  var [ratio, setRatio] = useState(FALLBACK_RATIO);
  var [ratioKnown, setRatioKnown] = useState(false);
  var [userPaused, setUserPaused] = useState(false);
  var [tapFlash, setTapFlash] = useState(null);
  var [soundOn, setSoundOn] = useState(function () {
    return sessionSoundOn;
  });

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

  var mediaSrc = isPlayable && (inView || !isReel) ? src : '';

  useEffect(
    function () {
      setKind(detectKind(src, forceKind));
      setLocked(false);
      setRatio(FALLBACK_RATIO);
      setRatioKnown(false);
      setUserPaused(false);
      setTapFlash(null);
      setSoundOn(sessionSoundOn);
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

  // Playback: always attempt autoplay muted first (mobile policy),
  // then apply session sound preference after a successful start.
  useEffect(
    function () {
      var m = mediaRef.current;
      if (!m || !isPlayable) return undefined;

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

      if (!inView) {
        m.pause();
        return undefined;
      }

      if (userPaused) {
        m.pause();
        return undefined;
      }

      var playSafe = async function () {
        try {
          m.volume = 1;
          // Start muted so autoplay is allowed on iOS/Android
          m.muted = true;
          m.defaultMuted = true;
          await m.play();
          // After play starts, apply user sound preference (requires prior gesture in session)
          if (sessionSoundOn && kind === 'video') {
            m.muted = false;
            m.defaultMuted = false;
            try {
              await m.play();
            } catch (errUnmute) {
              m.muted = true;
              sessionSoundOn = false;
              setSoundOn(false);
            }
          } else if (kind === 'audio' && sessionSoundOn) {
            m.muted = false;
            try {
              await m.play();
            } catch (errA) {
              m.muted = true;
            }
          }
        } catch (err) {
          try {
            m.muted = true;
            await m.play();
          } catch (err2) {
            /* ignore */
          }
        }
      };

      playSafe();
      return function () {};
    },
    [isPlayable, mediaSrc, fullPlayback, shouldGate, locked, inView, kind, userPaused, soundOn]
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

  var applyMuteState = function (on) {
    sessionSoundOn = !!on;
    setSoundOn(!!on);
    var m = mediaRef.current;
    if (!m) return;
    m.muted = !on;
    m.defaultMuted = !on;
    if (on) {
      m.volume = 1;
      m.play().catch(function () {
        m.muted = true;
        sessionSoundOn = false;
        setSoundOn(false);
      });
    }
  };

  var toggleSound = function (e) {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    applyMuteState(!soundOn);
  };

  var togglePausePlay = async function () {
    var m = mediaRef.current;
    if (!m || !isPlayable) return;

    if (locked && shouldGate) {
      setLocked(false);
      setUserPaused(false);
      try {
        m.currentTime = 0;
        m.muted = !sessionSoundOn;
        await m.play();
        flashIcon('play');
      } catch (e) {
        try {
          m.muted = true;
          await m.play();
          flashIcon('play');
        } catch (e2) {
          /* ignore */
        }
      }
      return;
    }

    if (m.paused || userPaused) {
      setUserPaused(false);
      try {
        m.muted = !sessionSoundOn;
        await m.play();
        flashIcon('play');
      } catch (e2) {
        try {
          m.muted = true;
          await m.play();
          flashIcon('play');
        } catch (e3) {
          /* ignore */
        }
      }
    } else {
      m.pause();
      setUserPaused(true);
      flashIcon('pause');
    }
  };

  var fireDouble = function () {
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
    try {
      m.currentTime = 0;
      m.muted = !sessionSoundOn;
      await m.play();
    } catch (err) {
      try {
        m.muted = true;
        await m.play();
      } catch (err2) {
        /* ignore */
      }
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
              preload="metadata"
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
          {!mediaSrc && poster ? (
            <img
              src={poster}
              alt=""
              className={
                'drop-media-img drop-media-img--natural' +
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
              playsInline
              webkit-playsinline="true"
              muted
              autoPlay={fullPlayback || shouldGate}
              loop={fullPlayback}
              preload={inView ? 'auto' : 'none'}
              controls={fullPlayback && !tappable && hasAccess}
              onLoadedMetadata={function (e) {
                setKind('video');
                handleMediaMeta(e);
              }}
            />
          ) : null}
        </>
      )}

      {kind === 'video' && isPlayable && (
        <button
          type="button"
          className={'drop-media-sound-btn' + (soundOn ? ' is-on' : '')}
          onClick={toggleSound}
          aria-label={soundOn ? 'Mute' : 'Unmute'}
          aria-pressed={soundOn}
        >
          {soundOn ? <FaVolumeUp aria-hidden /> : <FaVolumeMute aria-hidden />}
        </button>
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

      {kind === 'audio' && fullPlayback && inView && !locked && !userPaused && (
        <div className="drop-media-now-playing" aria-hidden>
          <span className="drop-media-eq" />
          Playing
        </div>
      )}

      {isPlayable && isReel && !userPaused && (
        <div className="drop-media-tap-hint drop-media-tap-hint--gestures" aria-hidden>
          Tap pause · Double-tap like & pay
        </div>
      )}
    </div>
  );
});

export default DropMediaPreview;
export { isVideoUrl, isAudioUrl, PREVIEW_SECONDS };
