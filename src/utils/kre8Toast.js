/**
 * KRE8 toast notifications
 * API: toast.success|error|info|warning|loading(title, { message, duration, icon })
 * Loading handle: t.success / t.error / t.info / t.warning / t.dismiss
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

function esc(s) {
  return String(s ?? '').replace(/[&<"]/g, (c) =>
    ({ '&': '&', '<': '<', '>': '>', '"': '"' }[c])
  );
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
  // react-toastify sometimes passes (content, options) where content is React node
  if (title != null && typeof title === 'object' && !Array.isArray(title) && title.props) {
    return { title: String(title.props?.children || 'Done'), opts: opts || {} };
  }
  if (typeof title === 'string') {
    const o = opts && typeof opts === 'object' ? { ...opts } : {};
    // support toast.success('x', { message: 'y' }) and plain string
    return { title, opts: o };
  }
  return { title: String(title ?? ''), opts: opts && typeof opts === 'object' ? { ...opts } : {} };
}

function fill(el, type, title, o) {
  el.className = 'kt ' + type;
  el.setAttribute('role', type === 'error' ? 'alert' : 'status');
  el._k = type + '|' + title;
  el._o = o;
  const icon = o.icon && PATHS[o.icon] ? o.icon : type;
  const glyph = PATHS[icon] || PATHS.info;
  el.innerHTML =
    '<span class="kt-i"><svg viewBox="0 0 24 24" aria-hidden="true">' +
    glyph +
    '</svg></span><div class="kt-b"><div class="kt-t">' +
    esc(title) +
    '</div>' +
    (o.message ? '<div class="kt-m">' + esc(o.message) + '</div>' : '') +
    '</div>';
}

function run(el, ms) {
  clearTimeout(el._t);
  if (!ms) return;
  el._left = ms;
  el._at = Date.now();
  el._t = setTimeout(() => close(el), ms);
}

function pause(el) {
  if (el._t && el._at) {
    clearTimeout(el._t);
    el._left -= Date.now() - el._at;
    el._at = 0;
  }
}

function resume(el) {
  if (el._left > 0 && !el._at && !el._out && el._o.duration !== 0 && el._type !== 'loading') {
    el._at = Date.now();
    el._t = setTimeout(() => close(el), el._left);
  }
}

function close(el) {
  if (!el || el._out) return;
  el._out = true;
  clearTimeout(el._t);
  el.classList.add('out');
  setTimeout(() => {
    if (el.parentNode) el.parentNode.removeChild(el);
  }, 190);
}

function make(type, title, o) {
  const el = document.createElement('div');
  fill(el, type, title, o);
  el._type = type;
  return el;
}

function wire(el) {
  el.addEventListener('click', () => close(el));
  el.addEventListener('mouseenter', () => pause(el));
  el.addEventListener('focusin', () => pause(el));
  el.addEventListener('mouseleave', () => resume(el));
  el.addEventListener('focusout', () => resume(el));

  let y0 = null;
  el.addEventListener('pointerdown', (e) => {
    y0 = e.clientY;
    pause(el);
    try {
      el.setPointerCapture(e.pointerId);
    } catch (_) {}
  });
  el.addEventListener('pointermove', (e) => {
    if (y0 !== null) el.style.transform = 'translateY(' + Math.min(0, e.clientY - y0) + 'px)';
  });
  const end = (e) => {
    if (y0 === null) return;
    const dy = e.clientY - y0;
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
  const h = {
    dismiss: () => close(el),
    update: (type, title, o = {}) => {
      if (el._out) return h;
      fill(el, type, title, o);
      el._type = type;
      run(el, o.duration === 0 ? 0 : o.duration ?? DUR[type]);
      return h;
    },
  };
  ['success', 'error', 'info', 'warning'].forEach((t) => {
    h[t] = (title, o) => h.update(t, title, o || {});
  });
  return h;
}

function show(type, title, o = {}) {
  const w = root();
  const existing = [...w.children].find((e) => !e._out && e._k === type + '|' + title);
  if (existing) {
    existing.classList.remove('shake');
    void existing.offsetWidth;
    existing.classList.add('shake');
    run(existing, o.duration ?? DUR[type]);
    return existing._h;
  }
  const el = make(type, title, o);
  wire(el);
  w.prepend(el);
  while ([...w.children].filter((e) => !e._out).length > MAX) {
    close([...w.children].filter((e) => !e._out).pop());
  }
  run(el, type === 'loading' ? 0 : o.duration ?? DUR[type]);
  el._h = handle(el);
  return el._h;
}

if (typeof document !== 'undefined') {
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && wrap) {
      const t = [...wrap.children].find((x) => !x._out);
      if (t) close(t);
    }
  });
}

export const kre8Toast = {
  success(title, opts) {
    const { title: t, opts: o } = normalizeArgs(title, opts);
    return show('success', t, o);
  },
  error(title, opts) {
    const { title: t, opts: o } = normalizeArgs(title, opts);
    return show('error', t, o);
  },
  info(title, opts) {
    const { title: t, opts: o } = normalizeArgs(title, opts);
    return show('info', t, o);
  },
  warning(title, opts) {
    const { title: t, opts: o } = normalizeArgs(title, opts);
    return show('warning', t, o);
  },
  loading(title, opts) {
    const { title: t, opts: o } = normalizeArgs(title, opts);
    return show('loading', t, o);
  },
  dismiss() {
    if (!wrap) return;
    [...wrap.children].forEach(close);
  },
};

/**
 * Redirect react-toastify's toast.* methods to KRE8 toasts so existing imports keep working.
 */
export function bindKre8ToToastify(toastifyToast) {
  if (!toastifyToast || toastifyToast.__kre8Bound) return;

  const mapType = (type) => (msg, opts) => {
    let title = msg;
    let o = opts && typeof opts === 'object' ? { ...opts } : {};
    if (typeof msg === 'string') {
      title = msg;
    } else if (msg != null) {
      title = String(msg);
    }
    // react-toastify options use autoClose; map to duration
    if (o.autoClose === false || o.autoClose === 0) o.duration = 0;
    else if (typeof o.autoClose === 'number') o.duration = o.autoClose;
    return kre8Toast[type](title, o);
  };

  toastifyToast.success = mapType('success');
  toastifyToast.error = mapType('error');
  toastifyToast.info = mapType('info');
  toastifyToast.warn = mapType('warning');
  toastifyToast.warning = mapType('warning');
  toastifyToast.loading = mapType('loading');
  toastifyToast.dismiss = () => kre8Toast.dismiss();
  toastifyToast.__kre8Bound = true;
}

export default kre8Toast;
