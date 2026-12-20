import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { formatDropPrice } from '../utils/money';
import { getAssetStreamUrl } from '../utils/dropsApi';
import { buildApiUrl } from '../utils/api';

export function displayUsername(value) {
  return String(value || '').replace(/^@+/, '').trim() || 'user';
}

export function sameUser(a, b) {
  if (!a || !b) return false;
  if (a.id != null && b.id != null && String(a.id) === String(b.id)) return true;
  if (a.email && b.email && String(a.email).toLowerCase() === String(b.email).toLowerCase()) return true;
  if (a.username && b.username && String(a.username).toLowerCase() === String(b.username).toLowerCase()) return true;
  return false;
}

export async function fetchUserProfile(identifier) {
  const token = localStorage.getItem('kre8_token');
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = 'Bearer ' + token;
  const url = buildApiUrl('/users/' + encodeURIComponent(identifier));
  console.log('Fetching profile from:', url, 'identifier:', identifier);
  const res = await fetch(url, { headers });
  const data = await res.json().catch(() => ({}));
  console.log('Profile fetch response:', { status: res.status, success: data.success, hasUser: !!data.user });
  if (res.ok && data.success && data.user) return { ok: true, user: data.user, stats: data.stats || null };
  return {
    ok: false,
    status: res.status,
    message: data.message || (res.status === 404 ? 'Profile not found' : 'Failed to load profile'),
  };
}

function isVideoUrl(url) {
  const s = String(url || '').split('?')[0].toLowerCase();
  if (!s) return false;
  return /\.(mp4|webm|mov|m4v|mkv)$/i.test(s) || s.indexOf('/video') !== -1 || s.indexOf('/stream') !== -1;
}

function isImageUrl(url) {
  const s = String(url || '').split('?')[0].toLowerCase();
  if (!s) return false;
  if (isVideoUrl(s)) return false;
  return /\.(jpe?g|png|gif|webp|avif|bmp)$/i.test(s) || s.indexOf('/image') !== -1 || s.indexOf('/photo') !== -1 || s.indexOf('thumbnail') !== -1;
}

/** Prefer first-frame / static covers — never use private video streams as the grid face. */
function resolveImageThumb(drop) {
  const list = [
    drop.primaryContent && drop.primaryContent.thumbnailUrl,
    drop.primaryContent && drop.primaryContent.thumbnail,
    drop.thumbnail,
    drop.thumbUrl,
    drop.poster,
  ];
  const assets = drop.assets || drop.photos || [];
  for (let i = 0; i < assets.length; i++) {
    if (assets[i] && assets[i].thumbnailUrl) list.push(assets[i].thumbnailUrl);
  }
  list.push(drop.coverImage);
  list.push(drop.primaryContent && drop.primaryContent.poster);
  list.push(drop.primaryContent && drop.primaryContent.coverUrl);
  list.push(drop.previewUrl);

  for (let i = 0; i < list.length; i++) {
    const u = list[i];
    if (!u) continue;
    if (isVideoUrl(u)) continue;
    if (isImageUrl(u) || !/\.(mp3|wav|m4a|aac)$/i.test(u)) return u;
  }
  return '';
}

function resolvePublicVideoSrc(drop) {
  const list = [
    drop.coverImage,
    drop.previewUrl,
    drop.primaryContent && drop.primaryContent.url,
    drop.primaryContent && drop.primaryContent.fileUrl,
    drop.primaryContent && drop.primaryContent.mediaUrl,
    drop.primaryContent && drop.primaryContent.storageUrl,
    drop.videoUrl,
    drop.mediaUrl,
  ].filter(Boolean);
  for (let i = 0; i < list.length; i++) {
    if (isVideoUrl(list[i])) return list[i];
  }
  if (drop.primaryContent && drop.primaryContent.mediaKind === 'video') return list[0] || '';
  return '';
}

function isVideoDrop(drop) {
  if (drop.primaryContent && drop.primaryContent.mediaKind === 'video') return true;
  if (isVideoUrl(drop.coverImage) || isVideoUrl(drop.previewUrl) || isVideoUrl(drop.videoUrl)) return true;
  return false;
}

function isPaidLocked(drop, { viewerOwns = false } = {}) {
  if (viewerOwns) return false;
  const free = drop.isFree === true || !(Number(drop.price) > 0);
  if (free) return false;
  if (drop.hasAccess === true) return false;
  // Paid and not entitled — blur on profile grid (photos + video covers)
  return !!(Number(drop.price) > 0);
}

function DropThumb({ drop, viewerOwns = false }) {
  const cellRef = useRef(null);
  const videoRef = useRef(null);
  const imageThumb = resolveImageThumb(drop);
  const [near, setNear] = useState(false);
  const [frameUrl, setFrameUrl] = useState('');
  const [streamSrc, setStreamSrc] = useState('');
  const [failed, setFailed] = useState(false);
  const [useStoredThumb, setUseStoredThumb] = useState(true);
  const capturingRef = useRef(false);
  const allowClientFrame = !isPaidLocked(drop, { viewerOwns });
  const needsVideoFrame =
    allowClientFrame && (!imageThumb || (!useStoredThumb && isVideoDrop(drop)));

  useEffect(() => {
    if (!needsVideoFrame) return undefined;
    const el = cellRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setNear(true);
      return undefined;
    }
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries[0] && entries[0].isIntersecting) {
          setNear(true);
          obs.disconnect();
        }
      },
      { rootMargin: '200px 0px', threshold: 0.01 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [needsVideoFrame, drop.id]);

  useEffect(() => {
    if (!needsVideoFrame || !near || frameUrl || failed) return undefined;
    let cancelled = false;
    const primary = drop.primaryContent;
    (async () => {
      const publicSrc = resolvePublicVideoSrc(drop);
      if (publicSrc) {
        if (!cancelled) setStreamSrc(publicSrc);
        return;
      }
      if (primary && primary.id && drop.id && !isPaidLocked(drop, { viewerOwns })) {
        try {
          const data = await getAssetStreamUrl(drop.id, primary.id);
          if (!cancelled && data && data.success && data.url) {
            setStreamSrc(data.url);
            return;
          }
        } catch (e) {
          /* fall through */
        }
      }
      if (!cancelled) setFailed(true);
    })();
    return () => {
      cancelled = true;
    };
  }, [needsVideoFrame, near, drop, frameUrl, failed, viewerOwns]);

  useEffect(() => {
    if (!streamSrc || frameUrl || capturingRef.current) return undefined;
    const v = videoRef.current;
    if (!v) return undefined;
    const capture = () => {
      if (capturingRef.current || frameUrl) return;
      try {
        if (v.videoWidth < 2 || v.videoHeight < 2) return;
        capturingRef.current = true;
        const canvas = document.createElement('canvas');
        const w = Math.min(v.videoWidth, 480);
        const h = Math.round((v.videoHeight / v.videoWidth) * w);
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          capturingRef.current = false;
          return;
        }
        ctx.drawImage(v, 0, 0, w, h);
        setFrameUrl(canvas.toDataURL('image/jpeg', 0.82));
        try {
          v.pause();
          v.removeAttribute('src');
          v.load();
        } catch (e2) {
          /* ignore */
        }
      } catch (e) {
        capturingRef.current = false;
        setFailed(true);
      }
    };
    const pin = () => {
      try {
        if (v.readyState >= 2) {
          if (v.currentTime < 0.05) v.currentTime = 0.08;
          else capture();
        }
      } catch (e3) {
        /* seek may fail */
      }
    };
    const onSeeked = () => capture();
    const onLoaded = () => pin();
    const onError = () => setFailed(true);
    v.addEventListener('loadeddata', onLoaded);
    v.addEventListener('loadedmetadata', onLoaded);
    v.addEventListener('seeked', onSeeked);
    v.addEventListener('error', onError);
    if (v.readyState >= 2) pin();
    return () => {
      v.removeEventListener('loadeddata', onLoaded);
      v.removeEventListener('loadedmetadata', onLoaded);
      v.removeEventListener('seeked', onSeeked);
      v.removeEventListener('error', onError);
    };
  }, [streamSrc, frameUrl]);

  const showImg = imageThumb && useStoredThumb;
  const showVideoFrame = frameUrl || (needsVideoFrame && streamSrc && !failed);
  const locked = isPaidLocked(drop, { viewerOwns });

  return (
    <div className={'cp-ce-media' + (locked ? ' cp-ce-media--locked' : '')} ref={cellRef}>
      {showImg ? (
        <img
          src={imageThumb}
          alt=""
          loading="lazy"
          decoding="async"
          onError={() => setUseStoredThumb(false)}
        />
      ) : showVideoFrame ? (
        <>
          {frameUrl ? (
            <img src={frameUrl} alt="" loading="lazy" decoding="async" />
          ) : (
            <video
              ref={videoRef}
              src={streamSrc}
              muted
              playsInline
              preload="metadata"
              crossOrigin="anonymous"
              aria-hidden
            />
          )}
        </>
      ) : (
        <div className="cp-ce-empty">{drop.title || 'Drop'}</div>
      )}
      {locked && <div className="cp-ce-lock-veil" aria-hidden />}
    </div>
  );
}

export function DropCell({ drop, viewerOwns = false }) {
  const href = '/drops/' + (drop.slug || drop.id);
  const free = drop.isFree === true || !(Number(drop.price) > 0);
  const locked = isPaidLocked(drop, { viewerOwns });
  const label = free
    ? 'Open drop'
    : locked
      ? 'Paid drop, ' + formatDropPrice(drop.price) + ' — unlock on open'
      : 'Open drop, ' + formatDropPrice(drop.price);
  return (
    <Link
      to={href}
      className={'cp-ce' + (locked ? ' cp-ce--locked' : '')}
      aria-label={label}
    >
      <DropThumb drop={drop} viewerOwns={viewerOwns} />
      {!free && <span className="cp-bd cp-bd--pr">{formatDropPrice(drop.price)}</span>}
      {locked && (
        <span className="cp-bd cp-bd--lock" aria-hidden>
          <svg viewBox="0 0 24 24" width="12" height="12" fill="currentColor">
            <path d="M17 8h-1V6a4 4 0 0 0-8 0v2H7a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-8a2 2 0 0 0-2-2zm-7-2a2 2 0 0 1 4 0v2h-4V6zm7 12H7v-8h10v8z" />
          </svg>
        </span>
      )}
    </Link>
  );
}

export { DropThumb, isPaidLocked };

export function IconPlus() {
  return (
    <svg viewBox="0 0 24 24">
      <path d="M12 5v14M5 12h14" />
    </svg>
  );
}

export function IconShare() {
  return (
    <svg viewBox="0 0 24 24">
      <path d="M12 3v12M7 8l5-5 5 5M5 14v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5" />
    </svg>
  );
}

export function IconPin() {
  return (
    <svg viewBox="0 0 24 24">
      <path d="M12 21s7-6.2 7-12a7 7 0 0 0-14 0c0 5.8 7 12 7 12z" />
      <circle cx="12" cy="9" r="2.5" />
    </svg>
  );
}
