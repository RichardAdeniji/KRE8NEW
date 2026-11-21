/**
 * Opens sound on the gesture the visitor already made (sign-in, a tap, the
 * finger that starts a scroll). play() from a later effect is too late.
 *
 * Critical: only the *active* feed media element may play with sound.
 * Warm/idle neighbors must stay muted and paused so scroll never leaves
 * ghost audio on another post.
 */

var sessionUnlocked = false;
var listenersBound = false;
var unlockWaiters = [];
var feedMedia = [];
var primerEl = null;
var SILENT_WAV =
  'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';

export function isSessionUnlocked() {
  return sessionUnlocked;
}

export function applyUnmuted(m) {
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

function applyMuted(m) {
  if (!m) return;
  try {
    m.muted = true;
    m.defaultMuted = true;
    m.volume = 0;
  } catch (e) {
    /* ignore */
  }
}

function hardPause(m) {
  if (!m) return;
  try {
    m.pause();
  } catch (e) {
    /* ignore */
  }
  applyMuted(m);
}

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

export function onSessionUnlock(cb) {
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

export function registerFeedMedia(el, getRole) {
  var entry = { el: el, getRole: getRole };
  feedMedia.push(entry);
  return function () {
    feedMedia = feedMedia.filter(function (item) {
      return item !== entry;
    });
  };
}

/** Pause + mute every registered feed media that is not the active reel. */
export function silenceNonActiveFeedMedia() {
  for (var i = 0; i < feedMedia.length; i++) {
    var entry = feedMedia[i];
    var el = entry.el;
    if (!el) continue;
    var role = 'idle';
    try {
      role = entry.getRole();
    } catch (e) {
      role = 'idle';
    }
    if (role !== 'active') {
      hardPause(el);
    }
  }
}

function primeSilent() {
  try {
    if (!primerEl) {
      primerEl = document.createElement('audio');
      primerEl.setAttribute('playsinline', '');
      primerEl.setAttribute('webkit-playsinline', '');
      primerEl.src = SILENT_WAV;
      primerEl.loop = true;
    }
    primerEl.muted = false;
    primerEl.volume = 0.001;
    var pending = primerEl.play();
    if (pending && pending.then) {
      pending
        .then(function () {
          try {
            primerEl.pause();
          } catch (e2) {
            /* ignore */
          }
        })
        .catch(function () {});
    }
  } catch (e) {
    /* ignore */
  }
}

export function primeFeedSound() {
  notifyUnlocked();
  primeSilent();

  // Always kill sound on anything that is not the centered post first.
  silenceNonActiveFeedMedia();

  var activeEntry = null;
  for (var i = 0; i < feedMedia.length; i++) {
    var entry = feedMedia[i];
    var role = 'idle';
    try {
      role = entry.getRole();
    } catch (e) {
      role = 'idle';
    }
    if (role === 'active') {
      activeEntry = entry;
      break;
    }
  }

  if (!activeEntry || !activeEntry.el) return;

  var el = activeEntry.el;
  try {
    el.playsInline = true;
    applyUnmuted(el);
    var pending = el.play();
    if (pending && pending.catch) {
      pending.catch(function () {});
    }
  } catch (err2) {
    /* ignore */
  }
}

export function bindSoundUnlock() {
  if (listenersBound || typeof window === 'undefined') return;
  listenersBound = true;
  var unlock = function () {
    primeFeedSound();
  };
  window.addEventListener('pointerdown', unlock, { capture: true, passive: true });
  window.addEventListener('touchstart', unlock, { capture: true, passive: true });
  window.addEventListener('keydown', unlock, { capture: true });
  window.addEventListener('click', unlock, { capture: true, passive: true });
}

bindSoundUnlock();
