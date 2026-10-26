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
  const res = await fetch(buildApiUrl('/users/' + encodeURIComponent(identifier)), { headers });
  const data = await res.json().catch(() => ({}));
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
  return /\.(jpe?g|png|gif|webp|avif|bmp)$/i.test(s) || s.indexOf('/image') !== -1 || s.indexOf('/photo') !== -1;
}

function resolveImageThumb(drop) {
  const list = [
    drop.primaryContent && drop.primaryContent.thumbnailUrl,
    drop.primaryContent && drop.primaryContent.thumbnail,
    drop.thumbnail, drop.thumbUrl, drop.poster, drop.coverImage,
    drop.primaryContent && drop.primaryContent.poster,
    drop.primaryContent && drop.primaryContent.coverUrl,
    drop.previewUrl,
  ].filter(Boolean);
  for (let i = 0; i < list.length; i++) {
    if (isImageUrl(list[i])) return list[i];
    if (!isVideoUrl(list[i]) && !/\.(mp3|wav|m4a|aac)$/i.test(list[i])) return list[i];
  }
  return '';
}

function resolvePublicVideoSrc(drop) {
  const list = [
    drop.coverImage, drop.previewUrl,
    drop.primaryContent && drop.primaryContent.url,
    drop.primaryContent && drop.primaryContent.fileUrl,
    drop.primaryContent && drop.primaryContent.mediaUrl,
    drop.primaryContent && drop.primaryContent.storageUrl,
    drop.videoUrl, drop.mediaUrl,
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

function DropThumb({ drop }) {
  const cellRef = useRef(null);
  const videoRef = useRef(null);
  const imageThumb = resolveImageThumb(drop);
  const [near, setNear] = useState(false);
  const [frameUrl, setFrameUrl] = useState('');
  const [streamSrc, setStreamSrc] = useState('');
  const [failed, setFailed] = useState(false);
  const [useStoredThumb, setUseStoredThumb] = useState(true);
  const capturingRef = useRef(false);
  const needsVideoFrame = !imageThumb || (!useStoredThumb && isVideoDrop(drop));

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
      if (primary && primary.id && drop.id) {
        try {
          const data = await getAssetStreamUrl(drop.id, primary.id);
          if (!cancelled && data && data.success && data.url) {
            setStreamSrc(data.url);
            return;
          }
        } catch (e) { /* fall through */ }
      }
      if (!cancelled) setFailed(true);
    })();
    return () => { cancelled = true; };
  }, [needsVideoFrame, near, drop, frameUrl, failed]);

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
        if (!ctx) { capturingRef.current = false; return; }
        ctx.drawImage(v, 0, 0, w, h);
        setFrameUrl(canvas.toDataURL('image/jpeg', 0.82));
        try { v.pause(); v.removeAttribute('src'); v.load(); } catch (e2) { /* ignore */ }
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
      } catch (e3) { /* seek may fail */ }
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

  return (
    <div className="cp-ce-media" ref={cellRef}>
      {showImg ? (
        <img src={imageThumb} alt="" loading="lazy" decoding="async" onError={() => setUseStoredThumb(false)} />
      ) : showVideoFrame ? (
        <>
          {frameUrl ? (
            <img src={frameUrl} alt="" loading="lazy" decoding="async" />
          ) : (
            <video ref={videoRef} src={streamSrc} muted playsInline preload="metadata" crossOrigin="anonymous" aria-hidden />
          )}
        </>
      ) : (
        <div className="cp-ce-empty">{drop.title || 'Drop'}</div>
      )}
    </div>
  );
}

export function DropCell({ drop }) {
  const href = '/drops/' + (drop.slug || drop.id);
  const free = drop.isFree === true || !(Number(drop.price) > 0);
  const isVid = isVideoDrop(drop);
  const label = free ? 'Open drop' : 'Open drop, ' + formatDropPrice(drop.price);
  return (
    <Link to={href} className="cp-ce" aria-label={label}>
      <DropThumb drop={drop} />
      {!free && <span className="cp-bd cp-bd--pr">{formatDropPrice(drop.price)}</span>}
      {isVid && (
        <span className="cp-bd cp-bd--v" aria-hidden>
          <svg viewBox="0 0 10 10"><path d="M2 1l7 4-7 4z" /></svg>
        </span>
      )}
    </Link>
  );
}

export { DropThumb };

export function IconPlus() {
  return (
    <svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14" /></svg>
  );
}

export function IconShare() {
  return (
    <svg viewBox="0 0 24 24"><path d="M12 3v12M7 8l5-5 5 5M5 14v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5" /></svg>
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
