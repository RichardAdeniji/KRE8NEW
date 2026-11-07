/**
 * Opens sound on the gesture the visitor already made (sign-in, a tap, the
 * finger that starts a scroll). play() from a later effect is too late.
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
    if (role === 'idle') continue;
    try {
      el.playsInline = true;
      applyUnmuted(el);
      var pending = el.play();
      if (role !== 'active' && pending && pending.then) {
        (function (node, record, playPromise) {
          playPromise
            .then(function () {
              if (record.getRole() !== 'active') {
                try {
                  node.pause();
                } catch (err) {
                  /* ignore */
                }
              }
            })
            .catch(function () {});
        })(el, entry, pending);
      } else if (pending && pending.catch) {
        pending.catch(function () {});
      }
    } catch (err2) {
      /* ignore */
    }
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
