/**
 * KRE8 toast notifications (site-wide)
 * Matches design: paper card, ink border, variant disc, top mobile / top-right desktop
 *
 * Wording:
 * - Staff (admin/moderator or /admin routes): full technical messages
 * - Users / creators: friendly copy; technical or ops-only text is rewritten
 *
 * API: toast.success|error|info|warning|loading(title, { message, duration, icon, audience })
 * audience override: 'user' | 'staff'  (default from document.documentElement.dataset.kre8ToastAudience)
 */

const PATHS = {
  success: '<path d="m5 12 5 5 9-10"/>',
  error: '<path d="M6 6l12 12M18 6 6 18"/>',
  info: '<path d="M12 11v6M12 7h.01"/>',
  warning: '<path d="M12 8v5M12 17h.01"/>',
  loading: '<path d="M12 4a8 8 0 1 0 8 8"/>',
  heart:
    '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>',
  card: '<rect x="3" y="6" width="18" height="12" rx="2"/><path d="M3 10h18"/>',
};

const DUR = {
  success: 3500,
  info: 4000,
  warning: 5000,
  error: 6500,
};

const MAX = 3;
let wrap = null;

/** Patterns / phrases that should not surface to end users. */
var STAFF_ONLY = [
  /prisma/i,
  /validationerror/i,
  /ECONNREFUSED/i,
  /ENOTFOUND/i,
  /ETIMEDOUT/i,
  /stack trace/i,
  /at\s+[\w.]+\s*\(/i,
  /node_modules/i,
  /\/opt\/render\//i,
  /migration/i,
  /webhook/i,
  /recipient code/i,
  /transfer\.success/i,
  /idempotenc/i,
  /sourceReference/i,
  /SQLSTATE/i,
  /relation\s+"/i,
  /column\s+"/i,
  /foreign key/i,
  /unique constraint/i,
  /PAYSTACK_/i,
  /API key/i,
  /secret/i,
  /Bearer\s/i,
  /status code\s*\d{3}/i,
  /Request failed with status/i,
  /Internal Server Error/i,
  /\b500\b.*server/i,
  /Unhandled/i,
  /TypeError/i,
  /ReferenceError/i,
  /Cannot read propert/i,
  /undefined is not/i,
  /null is not/i,
  /JSON\.parse/i,
  /cors/i,
  /Origin/i,
  /reconciliation/i,
  /NGN balance/i,
  /admin\/finance/i,
];

var USER_FALLBACK = {
  success: 'Done',
  error: 'Something went wrong. Please try again.',
  info: 'Update',
  warning: 'Please check and try again.',
  loading: 'Working…',
};

/** Friendly rewrites for common product strings (partial match, case-insensitive). */
var USER_REWRITE = [
  { test: /bank_required|verify.*bank|bank account before/i, text: 'Add and verify your bank account to continue.' },
  { test: /could not create drop/i, text: 'Could not create your Drop. Please try again.' },
  { test: /publish failed/i, text: 'Could not publish. Please try again.' },
  { test: /content upload failed|photo \d+ upload failed/i, text: 'Upload failed. Check your connection and try again.' },
  { test: /network error|failed to fetch/i, text: 'Network error. Check your connection and try again.' },
  { test: /unauthorized|401|not authenticated|please log in|sign in/i, text: 'Please sign in to continue.' },
  { test: /forbidden|403|not allowed|permission/i, text: 'You don’t have permission to do that.' },
  { test: /not found|404/i, text: 'We couldn’t find that.' },
  { test: /payment.*(fail|error|cancel)|paystack/i, text: 'Payment didn’t go through. You can try again.' },
  { test: /already purchased|already own/i, text: 'You already have access to this Drop.' },
  { test: /rate limit|too many request/i, text: 'Slow down a bit and try again.' },
  { test: /file too large|payload too large/i, text: 'That file is too large. Try a smaller one.' },
  { test: /invalid file|unsupported (type|format)/i, text: 'That file type isn’t supported.' },
  { test: /title and description are required/i, text: 'Add a title and description to continue.' },
  { test: /price cannot be negative/i, text: 'Price can’t be negative.' },
  { test: /add a video, audio, or photos before publishing/i, text: 'Add a video, audio, or photos before publishing.' },
  { test: /draft saved/i, text: 'Saved.' },
];

function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
    if (c === '&') return '&';
    if (c === '<') return '<';
    if (c === '>') return '>';
    if (c === '"') return '"';
    return c;
  });
}

function resolveAudience(o) {
  var a = o && o.audience;
  if (a === 'staff' || a === 'user') return a;
  try {
    var d =
      typeof document !== 'undefined' &&
      document.documentElement &&
      document.documentElement.dataset
        ? document.documentElement.dataset.kre8ToastAudience
        : '';
    if (d === 'staff' || d === 'user') return d;
  } catch (e) {}
  return 'user';
}

function looksStaffOnly(text) {
  var s = String(text || '');
  if (!s.trim()) return false;
  for (var i = 0; i < STAFF_ONLY.length; i++) {
    if (STAFF_ONLY[i].test(s)) return true;
  }
  // Long raw exception dumps
  if (s.length > 180 && /Error:|Exception|\bat\s/.test(s)) return true;
  return false;
}

function rewriteForUser(type, text) {
  var s = String(text == null ? '' : text).trim();
  if (!s) return USER_FALLBACK[type] || USER_FALLBACK.info;

  for (var i = 0; i < USER_REWRITE.length; i++) {
    if (USER_REWRITE[i].test.test(s)) return USER_REWRITE[i].text;
  }

  if (looksStaffOnly(s)) return USER_FALLBACK[type] || USER_FALLBACK.error;

  // Strip trailing HTTP codes / bracketed codes for consumers
  s = s.replace(/\s*\[(BANK_REQUIRED|E\d+)\]\s*$/i, '').trim();
  s = s.replace(/\s*\(\d{3}\)\s*$/g, '').trim();

  return s || USER_FALLBACK[type] || USER_FALLBACK.info;
}

function shapeCopy(type, title, o, audience) {
  if (audience === 'staff') {
    return {
      title: String(title == null ? '' : title),
      message: o && o.message != null ? String(o.message) : '',
    };
  }
  var t = rewriteForUser(type, title);
  var m = o && o.message != null ? rewriteForUser(type, o.message) : '';
  // Avoid duplicate title/message for users
  if (m && m.toLowerCase() === t.toLowerCase()) m = '';
  return { title: t, message: m };
}

function root() {
  if (wrap && document.body.contains(wrap)) return wrap;
  wrap = document.createElement('div');
  wrap.className = 'kt-wrap';
  wrap.setAttribute('role', 'region');
  wrap.setAttribute('aria-label', 'Notifications');
  document.body.appendChild(wrap);
  return wrap;
}

function normalizeArgs(title, opts) {
  if (title != null && typeof title === 'object' && !Array.isArray(title) && title.props) {
    return { title: String(title.props.children || 'Done'), opts: opts || {} };
  }
  if (typeof title === 'string') {
    var o = opts && typeof opts === 'object' ? Object.assign({}, opts) : {};
    return { title: title, opts: o };
  }
  return {
    title: String(title == null ? '' : title),
    opts: opts && typeof opts === 'object' ? Object.assign({}, opts) : {},
  };
}

function fill(el, type, title, o, audience) {
  var copy = shapeCopy(type, title, o, audience);
  el.className = 'kt ' + type;
  el.setAttribute('role', type === 'error' ? 'alert' : 'status');
  el._k = type + '|' + copy.title;
  el._o = o;
  el._audience = audience;
  var icon = o.icon && PATHS[o.icon] ? o.icon : type;
  var glyph = PATHS[icon] || PATHS.info;
  el.innerHTML =
    '<span class="kt-i"><svg viewBox="0 0 24 24" aria-hidden="true">' +
    glyph +
    '</svg></span><div class="kt-b"><div class="kt-t">' +
    esc(copy.title) +
    '</div>' +
    (copy.message ? '<div class="kt-m">' + esc(copy.message) + '</div>' : '') +
    '</div>';
}

function run(el, ms) {
  clearTimeout(el._t);
  if (!ms) return;
  el._left = ms;
  el._at = Date.now();
  el._t = setTimeout(function () {
    close(el);
  }, ms);
}

function pause(el) {
  if (el._t && el._at) {
    clearTimeout(el._t);
    el._left -= Date.now() - el._at;
    el._at = 0;
  }
}

function resume(el) {
  if (
    el._left > 0 &&
    !el._at &&
    !el._out &&
    el._o.duration !== 0 &&
    el._type !== 'loading'
  ) {
    el._at = Date.now();
    el._t = setTimeout(function () {
      close(el);
    }, el._left);
  }
}

function close(el) {
  if (!el || el._out) return;
  el._out = true;
  clearTimeout(el._t);
  el.classList.add('out');
  setTimeout(function () {
    if (el.parentNode) el.parentNode.removeChild(el);
  }, 190);
}

function make(type, title, o, audience) {
  var el = document.createElement('div');
  fill(el, type, title, o, audience);
  el._type = type;
  return el;
}

function wire(el) {
  el.addEventListener('click', function () {
    close(el);
  });
  el.addEventListener('mouseenter', function () {
    pause(el);
  });
  el.addEventListener('focusin', function () {
    pause(el);
  });
  el.addEventListener('mouseleave', function () {
    resume(el);
  });
  el.addEventListener('focusout', function () {
    resume(el);
  });

  var y0 = null;
  el.addEventListener('pointerdown', function (e) {
    y0 = e.clientY;
    pause(el);
    try {
      el.setPointerCapture(e.pointerId);
    } catch (err) {}
  });
  el.addEventListener('pointermove', function (e) {
    if (y0 !== null) el.style.transform = 'translateY(' + Math.min(0, e.clientY - y0) + 'px)';
  });
  var end = function (e) {
    if (y0 === null) return;
    var dy = e.clientY - y0;
    y0 = null;
    if (dy < -30) close(el);
    else {
      el.style.transform = '';
      resume(el);
    }
  };
  el.addEventListener('pointerup', end);
  el.addEventListener('pointercancel', end);
}

function handle(el) {
  var h = {
    dismiss: function () {
      close(el);
    },
    update: function (type, title, o) {
      if (el._out) return h;
      o = o || {};
      var audience = resolveAudience(o) || el._audience || 'user';
      fill(el, type, title, o, audience);
      el._type = type;
      run(el, o.duration === 0 ? 0 : o.duration != null ? o.duration : DUR[type]);
      return h;
    },
  };
  ['success', 'error', 'info', 'warning'].forEach(function (t) {
    h[t] = function (title, o) {
      return h.update(t, title, o || {});
    };
  });
  return h;
}

function show(type, title, o) {
  o = o || {};
  var audience = resolveAudience(o);
  var w = root();
  var shaped = shapeCopy(type, title, o, audience);
  var key = type + '|' + shaped.title;
  var existing = Array.prototype.slice.call(w.children).find(function (e) {
    return !e._out && e._k === key;
  });
  if (existing) {
    existing.classList.remove('shake');
    void existing.offsetWidth;
    existing.classList.add('shake');
    run(existing, o.duration != null ? o.duration : DUR[type]);
    return existing._h;
  }
  var el = make(type, title, o, audience);
  wire(el);
  w.insertBefore(el, w.firstChild);
  while (
    Array.prototype.slice.call(w.children).filter(function (e) {
      return !e._out;
    }).length > MAX
  ) {
    var oldest = Array.prototype.slice
      .call(w.children)
      .filter(function (e) {
        return !e._out;
      })
      .pop();
    close(oldest);
  }
  run(el, type === 'loading' ? 0 : o.duration != null ? o.duration : DUR[type]);
  el._h = handle(el);
  return el._h;
}

if (typeof document !== 'undefined') {
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && wrap) {
      var t = Array.prototype.slice.call(wrap.children).find(function (x) {
        return !x._out;
      });
      if (t) close(t);
    }
  });
}

/** Call when auth / route changes so wording mode matches audience. */
export function setToastAudience(audience) {
  var a = audience === 'staff' ? 'staff' : 'user';
  try {
    if (typeof document !== 'undefined' && document.documentElement) {
      document.documentElement.dataset.kre8ToastAudience = a;
    }
  } catch (e) {}
}

export var kre8Toast = {
  success: function (title, opts) {
    var n = normalizeArgs(title, opts);
    return show('success', n.title, n.opts);
  },
  error: function (title, opts) {
    var n = normalizeArgs(title, opts);
    return show('error', n.title, n.opts);
  },
  info: function (title, opts) {
    var n = normalizeArgs(title, opts);
    return show('info', n.title, n.opts);
  },
  warning: function (title, opts) {
    var n = normalizeArgs(title, opts);
    return show('warning', n.title, n.opts);
  },
  loading: function (title, opts) {
    var n = normalizeArgs(title, opts);
    return show('loading', n.title, n.opts);
  },
  dismiss: function () {
    if (!wrap) return;
    Array.prototype.slice.call(wrap.children).forEach(close);
  },
  setAudience: setToastAudience,
};

/** Redirect react-toastify toast.* to KRE8 UI for all existing imports. */
export function bindKre8ToToastify(toastifyToast) {
  if (!toastifyToast || toastifyToast.__kre8Bound) return;

  function mapType(type) {
    return function (msg, opts) {
      var title = typeof msg === 'string' ? msg : String(msg == null ? '' : msg);
      var o = opts && typeof opts === 'object' ? Object.assign({}, opts) : {};
      if (o.autoClose === false || o.autoClose === 0) o.duration = 0;
      else if (typeof o.autoClose === 'number') o.duration = o.autoClose;
      return kre8Toast[type](title, o);
    };
  }

  toastifyToast.success = mapType('success');
  toastifyToast.error = mapType('error');
  toastifyToast.info = mapType('info');
  toastifyToast.warn = mapType('warning');
  toastifyToast.warning = mapType('warning');
  toastifyToast.loading = mapType('loading');
  toastifyToast.dismiss = function () {
    kre8Toast.dismiss();
  };
  toastifyToast.__kre8Bound = true;
}

export default kre8Toast;
