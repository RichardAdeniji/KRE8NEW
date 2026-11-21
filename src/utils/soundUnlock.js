/**
 * Opens sound on the gesture the visitor already made (sign-in, a tap, the
 * finger that starts a scroll). play() from a later effect is too late.
 *
 * Only ONE feed media element may play at a time.
 * We re-assert that on scroll/touchmove and on a short interval so React
 * role lag cannot leave a neighbor playing with sound.
 */

var sessionUnlocked = false;
var listenersBound = false;
var unlockWaiters = [];
var feedMedia = [];
/** @type {HTMLMediaElement|null} */
var activeMediaEl = null;
var primerEl = null;
var enforceTimer = null;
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
    if (!m.paused) m.pause();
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
  ensureEnforceLoop();
  return function () {
    feedMedia = feedMedia.filter(function (item) {
      return item !== entry;
    });
    if (activeMediaEl === el) {
      activeMediaEl = null;
    }
  };
}

export function setActiveFeedMedia(el) {
  if (el && activeMediaEl && activeMediaEl !== el) {
    hardPause(activeMediaEl);
  }
  activeMediaEl = el || null;
  silenceNonActiveFeedMedia();
}

function silenceStrayFeedDomMedia(exceptEl) {
  if (typeof document === 'undefined') return;
  var nodes = document.querySelectorAll(
    '.tt-feed video, .tt-feed audio, .tt-post video, .tt-post audio, .drop-media video, .drop-media audio'
  );
  for (var i = 0; i < nodes.length; i++) {
    var el = nodes[i];
    if (exceptEl && el === exceptEl) continue;
    hardPause(el);
  }
}

/**
 * Pick at most one active media element and hard-pause everything else.
 * Handles the React lag where two posts briefly both report role === 'active'.
 */
export function silenceNonActiveFeedMedia() {
  var actives = [];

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
    if (role === 'active') {
      actives.push(el);
    } else {
      hardPause(el);
    }
  }

  var keep = null;
  if (actives.length === 1) {
    keep = actives[0];
  } else if (actives.length > 1) {
    // Prefer previously pinned element if it still claims active; else last claimant
    if (activeMediaEl && actives.indexOf(activeMediaEl) !== -1) {
      keep = activeMediaEl;
    } else {
      keep = actives[actives.length - 1];
    }
    for (var j = 0; j < actives.length; j++) {
      if (actives[j] !== keep) hardPause(actives[j]);
    }
  } else if (activeMediaEl) {
    // Nobody claims active — kill the pin too
    hardPause(activeMediaEl);
    keep = null;
  }

  activeMediaEl = keep;
  silenceStrayFeedDomMedia(keep);

  // Extra: any media that is playing while not keep must die
  if (typeof document !== 'undefined') {
    var playing = document.querySelectorAll('.tt-feed video, .tt-feed audio');
    for (var k = 0; k < playing.length; k++) {
      var node = playing[k];
      if (keep && node === keep) continue;
      if (!node.paused || (node.muted === false && node.volume > 0)) {
        hardPause(node);
      }
    }
  }
}

function ensureEnforceLoop() {
  if (enforceTimer || typeof window === 'undefined') return;
  enforceTimer = window.setInterval(function () {
    if (!feedMedia.length) return;
    silenceNonActiveFeedMedia();
  }, 200);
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
  silenceNonActiveFeedMedia();

  var el = activeMediaEl;
  if (!el) return;

  silenceStrayFeedDomMedia(el);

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

function onScrollOrMove() {
  silenceNonActiveFeedMedia();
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
  window.addEventListener('scroll', onScrollOrMove, { capture: true, passive: true });
  window.addEventListener('touchmove', onScrollOrMove, { capture: true, passive: true });
  ensureEnforceLoop();
}

bindSoundUnlock();
