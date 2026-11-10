import React, { useEffect, useMemo, useRef } from 'react';
import './DropUploadProgress.css';

export const MAX_UPLOAD_MB = 200;

function formatBytes(n) {
  if (n >= 1048576) return (n / 1048576).toFixed(1) + ' MB';
  return Math.max(1, Math.round(n / 1024)) + ' KB';
}

function timeLeft(seconds) {
  if (!isFinite(seconds) || seconds < 0) return '';
  if (seconds < 60) return Math.max(1, Math.round(seconds)) + 's left';
  return Math.ceil(seconds / 60) + ' min left';
}

function fileKind(type) {
  if (!type) return 'vid';
  if (type.startsWith('video/')) return 'vid';
  if (type.startsWith('audio/')) return 'au';
  if (type.startsWith('image/')) return 'im';
  return 'vid';
}

const IconVideo = () => (
  <svg viewBox="0 0 24 24" aria-hidden>
    <path fill="currentColor" d="M8 5v14l11-7z" />
  </svg>
);
const IconAudio = () => (
  <svg viewBox="0 0 24 24" aria-hidden>
    <path fill="currentColor" d="M9 4v11.2A3.5 3.5 0 1 0 11 18V8h6V4z" />
  </svg>
);
const IconImage = () => (
  <svg viewBox="0 0 24 24" aria-hidden>
    <path fill="currentColor" d="M3 5h18v14H3zM6 16l4-5 3 3.5 2-2.5 3 4z" />
  </svg>
);
const IconCheck = () => (
  <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden>
    <path
      d="m5 12 5 5 9-10"
      fill="none"
      stroke="currentColor"
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);
const IconX = () => (
  <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden>
    <path
      d="M6 6l12 12M18 6 6 18"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.6"
      strokeLinecap="round"
    />
  </svg>
);

export function validateUploadFile(file) {
  if (!file) return { ok: false, msg: 'No file selected' };
  const t = file.type || '';
  if (!t.startsWith('video/') && !t.startsWith('audio/') && !t.startsWith('image/')) {
    return { ok: false, msg: 'Unsupported file type. Use video, audio or an image.' };
  }
  if (file.size > MAX_UPLOAD_MB * 1048576) {
    return { ok: false, msg: `Too large. The limit is ${MAX_UPLOAD_MB} MB.` };
  }
  return { ok: true };
}

export function makeUploadItem(file, role = 'content') {
  const id = `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
  const check = validateUploadFile(file);
  const item = {
    id,
    file,
    name: file.name,
    size: file.size,
    type: file.type || '',
    status: check.ok ? 'queued' : 'error',
    pct: 0,
    loaded: 0,
    msg: check.ok ? '' : check.msg,
    retry: check.ok,
    role,
    thumb: null,
    t0: 0,
    said: 0,
  };
  if (check.ok && file.type && file.type.startsWith('image/')) {
    try {
      item.thumb = URL.createObjectURL(file);
    } catch (e) {
      /* ignore */
    }
  }
  return item;
}

export function uploadFileWithProgress({
  url,
  file,
  fields = {},
  token,
  onProgress,
  signal,
}) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    const fd = new FormData();
    fd.append('file', file);
    Object.keys(fields).forEach((k) => {
      if (fields[k] !== undefined && fields[k] !== null) fd.append(k, String(fields[k]));
    });

    xhr.open('POST', url);
    if (token) xhr.setRequestHeader('Authorization', `Bearer ${token}`);

    xhr.upload.onprogress = (e) => {
      if (!e.lengthComputable) return;
      const pct = Math.min(100, Math.floor((e.loaded / e.total) * 100));
      if (onProgress) onProgress({ loaded: e.loaded, total: e.total, pct });
    };

    xhr.onload = () => {
      let body = null;
      try {
        body = JSON.parse(xhr.responseText || '{}');
      } catch (err) {
        body = { success: false, message: 'Invalid server response' };
      }
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve(body);
      } else {
        const err = new Error((body && (body.error || body.message)) || 'Upload failed. Try again.');
        err.body = body;
        err.status = xhr.status;
        reject(err);
      }
    };

    xhr.onerror = () => reject(new Error('Connection lost. Try again.'));
    xhr.onabort = () => reject(new Error('Upload cancelled'));

    if (signal) {
      if (signal.aborted) {
        xhr.abort();
        reject(new Error('Upload cancelled'));
        return;
      }
      signal.addEventListener('abort', () => xhr.abort());
    }

    xhr.send(fd);
  });
}

function Row({ item, onCancel, onRetry, onRemove }) {
  const k = fileKind(item.type);
  const er = item.status === 'error';
  const live = item.status === 'uploading';
  const pr = item.status === 'processing';
  const dn = item.status === 'done';
  const queued = item.status === 'queued' || !item.status;

  let meta;
  if (live) {
    const elapsed = item.t0 ? (performance.now() - item.t0) / 1000 : 0;
    const speed = item.loaded / Math.max(0.1, elapsed);
    const left = timeLeft((item.size - item.loaded) / speed);
    meta = (
      <>
        {formatBytes(item.loaded)} of {formatBytes(item.size)}
        {left && item.loaded > 0 ? ` · ${left}` : ''}
      </>
    );
  } else if (pr) {
    meta = 'Processing… making your preview';
  } else if (dn) {
    meta = (
      <span className="dup-done">
        <IconCheck /> Uploaded · {formatBytes(item.size)}
      </span>
    );
  } else if (queued) {
    meta = (
      <span className="dup-meta-ready">
        Ready · {formatBytes(item.size)} · publishes when you press Publish
      </span>
    );
  } else if (er) {
    meta = <span className="dup-meta-err">{item.msg || 'Something went wrong'}</span>;
  } else {
    meta = <span className="dup-meta-ready">{formatBytes(item.size)}</span>;
  }

  // Hide empty progress bar for queued / pure error-with-no-progress
  const showBar = live || pr || dn || (er && item.pct > 0);
  const barClass =
    'dup-bar' + (live ? ' dup-bar--live' : pr ? ' dup-bar--ind' : er ? ' dup-bar--bad' : '');

  return (
    <div className={'dup-row' + (er ? ' dup-row--err' : '')} data-id={item.id}>
      <div className="dup-top">
        <div
          className={
            'dup-tile' +
            (k === 'au' ? ' dup-tile--audio' : k === 'im' ? ' dup-tile--image' : '')
          }
        >
          {item.thumb ? (
            <img src={item.thumb} alt="" />
          ) : k === 'au' ? (
            <IconAudio />
          ) : k === 'im' ? (
            <IconImage />
          ) : (
            <IconVideo />
          )}
        </div>
        <div className="dup-info">
          <div className="dup-name" title={item.name}>
            {item.name}
          </div>
          <div className="dup-meta">{meta}</div>
        </div>
        {live ? <div className="dup-pct">{item.pct}%</div> : null}
        {live ? (
          <button
            type="button"
            className="dup-act"
            aria-label={`Cancel upload of ${item.name}`}
            onClick={() => onCancel && onCancel(item)}
          >
            Cancel
          </button>
        ) : null}
        {er && item.retry ? (
          <>
            <button type="button" className="dup-act dup-act--retry" onClick={() => onRetry && onRetry(item)}>
              Retry
            </button>
            <button
              type="button"
              className="dup-act"
              aria-label={`Remove ${item.name}`}
              onClick={() => onRemove && onRemove(item)}
            >
              <IconX />
            </button>
          </>
        ) : null}
        {(dn || (er && !item.retry) || queued) && !live && !pr ? (
          <button
            type="button"
            className="dup-act"
            aria-label={`Remove ${item.name}`}
            onClick={() => onRemove && onRemove(item)}
          >
            <IconX />
          </button>
        ) : null}
      </div>
      {showBar ? (
        <div
          className={barClass}
          role="progressbar"
          aria-label={`${er ? 'Failed ' : dn ? 'Uploaded ' : pr ? 'Processing ' : 'Uploading '}${item.name}`}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={dn || pr ? 100 : item.pct}
          style={{ '--p': `${dn ? 100 : item.pct}%` }}
        >
          <i className="dup-bar-fill" />
        </div>
      ) : null}
    </div>
  );
}

export function DropUploadList({ items, onCancel, onRetry, onRemove }) {
  if (!items || !items.length) {
    return <p className="dup-empty">No files yet.</p>;
  }
  return (
    <div className="dup-list" aria-label="Uploads">
      {items.map((item) => (
        <Row
          key={item.id}
          item={item}
          onCancel={onCancel}
          onRetry={onRetry}
          onRemove={onRemove}
        />
      ))}
    </div>
  );
}

export function DropUploadTray({ items, onClick }) {
  const active = useMemo(
    () => (items || []).filter((u) => u.status === 'uploading' || u.status === 'processing'),
    [items]
  );

  if (!active.length) return null;

  const tot = active.reduce((a, u) => a + (u.size || 0), 0) || 1;
  const ld = active.reduce(
    (a, u) => a + (u.status === 'processing' ? u.size : u.loaded || 0),
    0
  );
  const pct = Math.min(100, Math.floor((ld / tot) * 100));

  return (
    <button type="button" className="dup-tray" onClick={onClick}>
      <div className="dup-tray-row">
        <b>
          Uploading {active.length} {active.length > 1 ? 'files' : 'file'}
        </b>
        <span>{pct}%</span>
      </div>
      <div className="dup-bar dup-bar--live" style={{ '--p': `${pct}%` }}>
        <i className="dup-bar-fill" />
      </div>
    </button>
  );
}

export function useUploadBeforeUnload(items) {
  const ref = useRef(items);
  ref.current = items;
  useEffect(() => {
    const onBefore = (e) => {
      const busy = (ref.current || []).some(
        (u) => u.status === 'uploading' || u.status === 'processing'
      );
      if (busy) {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', onBefore);
    return () => window.removeEventListener('beforeunload', onBefore);
  }, []);
}

export function announceUpload(message) {
  let el = document.getElementById('dup-live');
  if (!el) {
    el = document.createElement('div');
    el.id = 'dup-live';
    el.className = 'dup-live';
    el.setAttribute('aria-live', 'polite');
    el.setAttribute('role', 'status');
    document.body.appendChild(el);
  }
  el.textContent = '';
  window.setTimeout(() => {
    el.textContent = message;
  }, 40);
}
