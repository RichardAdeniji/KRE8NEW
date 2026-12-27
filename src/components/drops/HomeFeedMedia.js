import React, { useEffect, useState } from 'react';
import DropMediaPreview, { isAudioUrl, isVideoUrl } from './DropMediaPreview';
import DropPhotoCarousel from './DropPhotoCarousel';
import { getAssetStreamUrl } from '../../utils/dropsApi';
import { getCachedStream } from '../../utils/feedPreload';
import { isPhotoDrop } from '../../utils/feedClassify';

function initials(name = '') {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

function isFreeDrop(drop) {
  return drop?.isFree === true || !(Number(drop?.price) > 0);
}

function isAudioDrop(drop) {
  if (isPhotoDrop(drop)) return false;
  const primary = drop.primaryContent;
  if (primary?.mediaKind === 'audio') return true;
  if (primary?.contentType && String(primary.contentType).startsWith('audio/')) return true;
  const assets = drop.assets || [];
  return assets.some(
    (a) =>
      a.mediaKind === 'audio' ||
      (a.contentType && String(a.contentType).startsWith('audio/')) ||
      isAudioUrl(a.fileName || '')
  );
}

function resolveImagePoster(drop) {
  const primary = drop.primaryContent;
  if (
    primary?.thumbnailUrl &&
    !isVideoUrl(primary.thumbnailUrl) &&
    !isAudioUrl(primary.thumbnailUrl)
  ) {
    return primary.thumbnailUrl;
  }
  const assets = drop.assets || [];

  if (isAudioDrop(drop)) {
    for (let i = 0; i < assets.length; i++) {
      const a = assets[i];
      const t = String(a.assetType || '').toLowerCase();
      if (t === 'cover' || t === 'preview') {
        const u = a.thumbnailUrl || a.url || a.publicUrl;
        if (u && !isVideoUrl(u) && !isAudioUrl(u)) return u;
      }
    }
    if (drop.coverImage && !isVideoUrl(drop.coverImage) && !isAudioUrl(drop.coverImage)) {
      return drop.coverImage;
    }
  }

  for (let i = 0; i < assets.length; i++) {
    const t = assets[i] && assets[i].thumbnailUrl;
    if (t && !isVideoUrl(t) && !isAudioUrl(t)) return t;
  }
  return '';
}

function isVideoDrop(drop) {
  if (isPhotoDrop(drop)) return false;
  const primary = drop.primaryContent;
  if (primary?.mediaKind === 'video') return true;
  if (primary?.contentType && String(primary.contentType).startsWith('video/')) return true;
  const assets = drop.assets || [];
  return assets.some(
    (a) =>
      a.mediaKind === 'video' ||
      (a.contentType && String(a.contentType).startsWith('video/')) ||
      isVideoUrl(a.fileName || '')
  );
}

function photoAssetList(drop) {
  if (Array.isArray(drop.photos) && drop.photos.length) return drop.photos;
  const assets = (drop.assets || []).filter(
    (a) =>
      a.assetType === 'content' ||
      a.assetType === 'image' ||
      (a.contentType && String(a.contentType).startsWith('image/')) ||
      /\.(jpe?g|png|gif|webp|avif)$/i.test(a.fileName || '')
  );
  const filtered = assets.filter((a) => {
    const t = String(a.assetType || '').toLowerCase();
    if (t === 'cover' || t === 'preview' || t === 'thumbnail') return false;
    return true;
  });
  const list = filtered.length ? filtered : assets;
  return list.sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
}

const PhotoFeedCard = React.memo(function PhotoFeedCard({
  drop,
  free,
  playFull,
  onOpen,
  onDoubleActivate,
  playing,
  unlockBusy = false,
}) {
  const [urls, setUrls] = useState([]);
  const [lockedCount, setLockedCount] = useState(0);
  const canSeeAll = free || playFull;
  const isLocked = !canSeeAll;

  useEffect(() => {
    let cancelled = false;
    const assets = photoAssetList(drop);

    (async () => {
      const resolved = [];
      if (canSeeAll && assets.length && playing) {
        const results = await Promise.all(
          assets.map(async (a) => {
            try {
              const stream = await getAssetStreamUrl(drop.id, a.id);
              if (stream?.success && stream.url) return stream.url;
            } catch {
              /* skip */
            }
            return a.thumbnailUrl || a.url || a.publicUrl || null;
          })
        );
        for (const u of results) {
          if (u) resolved.push(u);
        }
      }
      if (!resolved.length) {
        const poster = resolveImagePoster(drop);
        if (poster) resolved.push(poster);
      }
      if (!cancelled) {
        setUrls(resolved);
        setLockedCount(canSeeAll ? 0 : Math.max(0, assets.length || 1));
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [drop, free, playFull, canSeeAll, playing]);

  const open = onDoubleActivate || onOpen;

  if (isLocked) {
    return (
      <DropPhotoCarousel
        images={urls}
        alt={drop.title}
        aspect="reel"
        onOpen={open}
        locked
        price={drop.price}
        lockedCount={lockedCount}
        playing={!!playing}
        unlockBusy={unlockBusy}
      />
    );
  }

  if (!urls.length) {
    return <div className="tt-post-media-loading" aria-hidden />;
  }

  return (
    <>
      <DropPhotoCarousel
        images={urls}
        alt={drop.title}
        aspect="reel"
        onOpen={open}
        lockedCount={0}
        playing={!!playing}
      />
      {urls.length > 1 && (
        <div className="tt-carousel-indicator" aria-hidden>
          <svg viewBox="0 0 24 24" width="16" height="16">
            <rect x="3" y="5" width="4" height="14" rx="1" fill="currentColor" />
            <rect x="10" y="5" width="4" height="14" rx="1" fill="currentColor" />
            <rect x="17" y="5" width="4" height="14" rx="1" fill="currentColor" />
          </svg>
        </div>
      )}
    </>
  );
});

const FeedMediaCard = React.memo(function FeedMediaCard({
  unlockBusy = false,
  drop,
  free,
  playFull,
  onOpen,
  onDoubleActivate,
  playing,
}) {
  const primary = drop.primaryContent;
  const photoDrop = isPhotoDrop(drop);
  const videoDrop = isVideoDrop(drop);
  const audioDrop = isAudioDrop(drop);
  const openHandler = free ? undefined : onOpen;
  const imagePoster = resolveImagePoster(drop);
  const isActive = !!playing;

  const wantsStream = isActive && !photoDrop && primary?.id && (videoDrop || audioDrop);

  const cached =
    wantsStream && primary?.id ? getCachedStream(drop.id, primary.id) : null;

  const [streamSrc, setStreamSrc] = useState(function () {
    return (cached && cached.url) || '';
  });
  const [playbackKind, setPlaybackKind] = useState(function () {
    return (cached && (cached.kind || cached.protocol)) || 'progressive';
  });

  useEffect(() => {
    let cancelled = false;

    if (!wantsStream || !primary?.id) {
      setStreamSrc('');
      setPlaybackKind('progressive');
      return undefined;
    }

    const hit = getCachedStream(drop.id, primary.id);
    if (hit && hit.url) {
      setStreamSrc(hit.url);
      setPlaybackKind(hit.kind || hit.protocol || 'progressive');
      return undefined;
    }

    getAssetStreamUrl(drop.id, primary.id)
      .then((data) => {
        if (cancelled) return;
        if (data?.success && data.url) {
          setStreamSrc(data.url);
          setPlaybackKind(data.kind || data.protocol || 'progressive');
        }
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [wantsStream, drop.id, primary?.id]);

  if (photoDrop) {
    return (
      <PhotoFeedCard
        drop={drop}
        free={free}
        playFull={playFull}
        onOpen={openHandler}
        onDoubleActivate={onDoubleActivate}
        playing={isActive}
        unlockBusy={unlockBusy}
      />
    );
  }

  if (videoDrop) {
    return (
      <DropMediaPreview
        src={isActive && streamSrc ? streamSrc : ''}
        playbackKind={playbackKind}
        poster={imagePoster}
        mediaKind="video"
        alt={drop.title}
        price={drop.price}
        hasAccess={playFull}
        autoplayFull={free || playFull}
        playing={isActive && !!streamSrc}
        aspect="reel"
        onMediaClick={openHandler}
        onUnlockClick={openHandler}
        unlockBusy={unlockBusy}
        onDoubleActivate={onDoubleActivate}
      />
    );
  }

  if (audioDrop) {
    return (
      <DropMediaPreview
        src={isActive && streamSrc ? streamSrc : ''}
        playbackKind="progressive"
        poster={imagePoster}
        mediaKind="audio"
        alt={drop.title}
        price={drop.price}
        hasAccess={playFull || free}
        autoplayFull
        playing={isActive && !!streamSrc}
        aspect="reel"
        onMediaClick={openHandler}
        onUnlockClick={openHandler}
        unlockBusy={unlockBusy}
        onDoubleActivate={onDoubleActivate}
      />
    );
  }

  return (
    <DropMediaPreview
      src=""
      poster={imagePoster}
      alt={drop.title}
      price={drop.price}
      hasAccess={playFull}
      playing={false}
      aspect="reel"
      onMediaClick={openHandler}
      onUnlockClick={openHandler}
      unlockBusy={unlockBusy}
      onDoubleActivate={onDoubleActivate}
    />
  );
});

export { initials, isFreeDrop, FeedMediaCard, resolveImagePoster };
