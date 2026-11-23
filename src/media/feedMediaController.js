/**
 * Lean feed media controller.
 * Exactly one playable element may hold a live src / play at a time.
 * No neighbor preloading — Cloudflare Stream + on-demand tickets handle delivery.
 */

var activeKey = null;
var registry = new Map(); // key -> HTMLMediaElement

export function mediaKey(dropId, assetId) {
  return String(dropId || '') + ':' + String(assetId || '');
}

export function registerMedia(key, el) {
  if (!key || !el) return function () {};
  registry.set(key, el);
  return function () {
    if (registry.get(key) === el) registry.delete(key);
    if (activeKey === key) activeKey = null;
  };
}

function hardStop(el) {
  if (!el) return;
  try {
    el.pause();
  } catch (e) {
    /* ignore */
  }
  try {
    el.removeAttribute('src');
    el.load();
  } catch (e2) {
    /* ignore */
  }
}

/** Make this key the only live player. Stops everyone else. */
export function setActiveKey(key) {
  if (activeKey === key) return;
  var prev = activeKey;
  activeKey = key || null;
  registry.forEach(function (el, k) {
    if (k !== activeKey) hardStop(el);
  });
  if (prev && prev !== activeKey) {
    var old = registry.get(prev);
    if (old) hardStop(old);
  }
}

export function getActiveKey() {
  return activeKey;
}

export function silenceAll() {
  activeKey = null;
  registry.forEach(function (el) {
    hardStop(el);
  });
}
