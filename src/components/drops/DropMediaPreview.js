import React, { useEffect, useRef, useState } from 'react';
import { FaLock, FaPlay, FaMusic, FaPause, FaVolumeUp } from 'react-icons/fa';
import { formatDropPrice } from '../../utils/money';
import {
  applyUnmuted,
  isSessionUnlocked,
  onSessionUnlock,
  registerFeedMedia,
} from '../../utils/soundUnlock';
import { attachPlayback, detachPlayback } from '../../media/attachPlayback';
import './DropMediaPreview.css';

const PREVIEW_SECONDS = 5;
const DOUBLE_TAP_MS = 280;
const TIMEUPDATE_THROTTLE_MS = 250;
const MIN_RATIO = 0.25;
const MAX_RATIO = 4.0;
const FALLBACK_RATIO = 9 / 16;

export function isVideoUrl(url) {
  if (!url) return false;
  var clean = String(url).split('?')[0].toLowerCase();
  return /\.(mp4|webm|mov|m4v|mkv|avi|m3u8)$/i.test(clean) || clean.indexOf('/video') !== -1;
}

export function isAudioUrl(url) {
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
  playbackKind,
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
  playing,
}) {
  poster = poster || '';
  alt = alt || '';
  price = price || 0;
  hasAccess = !!hasAccess;
  className = className || '';
  aspect = aspect || 'feed';
  autoplayFull = !!autoplayFull;
  playbackKind = playbackKind || 'progressive';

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
  var roleRef = useRef('idle');
  roleRef.current = active ? 'active' : 'idle';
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

  // Active-only: never attach media src for inactive/warm neighbors
  var mediaSrc = isPlayable && active ? src : '';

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
      if (k === 'image') measureImage(poster || src);
      else if (k === 'audio') measureImage(poster);
      else if (k === 'video' && poster) measureImage(poster);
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
      if (!isPlayable || typeof playing === 'boolean') {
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
    [aspect, isPlayable, src, isReel, playing]
  );

  // Attach / detach progressive or HLS source when active
  useEffect(
    function () {
      var m = mediaRef.current;
      if (!m || !isPlayable) return undefined;

      var cancelled = false;

      if (!mediaSrc) {
        detachPlayback(m);
        try {
          m.pause();
        } catch (e) {
          /* ignore */
        }
        return undefined;
      }

      if (kind === 'video') {
        m.playsInline = true;
        m.setAttribute('playsinline', '');
        m.setAttribute('webkit-playsinline', '');
        attachPlayback(m, { kind: playbackKind, url: mediaSrc }).catch(function () {});
      } else {
        m.src = mediaSrc;
      }

      m.loop = fullPlayback;

      return function () {
        cancelled = true;
        detachPlayback(m);
      };
    },
    [isPlayable, mediaSrc, kind, playbackKind, fullPlayback]
  );

  // Preview gate for paid content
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
        } catch (e4) {
          /* ignore */
        }
        setLocked(true);
      };

      m.addEventListener('timeupdate', onTimeUpdate);
      m.addEventListener('ended', onEnded);
      return function () {
        m.removeEventListener('timeupdate', onTimeUpdate);
        m.removeEventListener('ended', onEnded);
      };
    },
    [isPlayable, mediaSrc, shouldGate]
  );

  // Play / pause when active — no setInterval retries
  useEffect(
    function () {
      var m = mediaRef.current;
      if (!m || !isPlayable) return undefined;

      var justActivated = active && !prevActiveRef.current;
      prevActiveRef.current = active;
      if (justActivated && userPaused) setUserPaused(false);
      var holdPause = userPaused && !justActivated;

      if (!mediaSrc || !active || (locked && shouldGate) || holdPause) {
        try {
          m.pause();
        } catch (e) {
          /* ignore */
        }
        return undefined;
      }

      var cancelled = false;

      var startPlayback = async function () {
        if (cancelled || !mediaRef.current) return;
        var el = mediaRef.current;
        el.playsInline = true;

        if (isSessionUnlocked()) {
          applyUnmuted(el);
          try {
            await el.play();
            if (!cancelled && !el.muted) {
              setNeedsSoundTap(false);
              return;
            }
          } catch (err) {
            /* need muted fallback */
          }
        }

        if (cancelled || !mediaRef.current) return;
        el.muted = true;
        el.defaultMuted = true;
        try {
          await el.play();
          if (!cancelled && !isSessionUnlocked()) setNeedsSoundTap(true);
        } catch (err2) {
          /* ignore */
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

      return function () {
        cancelled = true;
        m.removeEventListener('canplay', onReady);
        m.removeEventListener('loadeddata', onReady);
        if (typeof offUnlock === 'function') offUnlock();
      };
    },
    [isPlayable, mediaSrc, fullPlayback, shouldGate, locked, active, kind, userPaused]
  );

  useEffect(
    function () {
      var el = mediaRef.current;
      if (!el || !isPlayable || !mediaSrc) return undefined;
      return registerFeedMedia(el, function () {
        return roleRef.current;
      });
    },
    [isPlayable, mediaSrc]
  );

  useEffect(
    function () {
      return function () {
        if (singleTapTimerRef.current) clearTimeout(singleTapTimerRef.current);
        detachPlayback(mediaRef.current);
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
    forceUnmute(mediaRef.current);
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
            ? 'Play'
            : 'Pause'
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
              loop={fullPlayback}
              preload="none"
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
              poster={poster || undefined}
              playsInline
              webkit-playsinline="true"
              loop={fullPlayback}
              preload="none"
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
        <button type="button" className="drop-media-sound-btn" onClick={enableSoundNow}>
          <FaVolumeUp aria-hidden /> Tap for sound
        </button>
      )}

      {locked && shouldGate && (
        <div className="drop-media-lock-overlay">
          <FaLock aria-hidden />
          <span>Unlock for full access</span>
          {Number(price) > 0 && <span className="drop-media-lock-price">{formatDropPrice(price)}</span>}
          <button type="button" className="drop-media-replay-preview" onClick={handleReplayPreview}>
            Replay preview
          </button>
          {typeof openDrop === 'function' && (
            <button
              type="button"
              className="drop-media-unlock-btn"
              onClick={function (e) {
                e.preventDefault();
                e.stopPropagation();
                openDrop();
              }}
            >
              Unlock
            </button>
          )}
        </div>
      )}

      {!isFree && !locked && (aspect === 'feed' || isReel) && (
        <div className="drop-media-badge drop-media-badge--paid">Paid</div>
      )}
    </div>
  );
});

export default DropMediaPreview;
