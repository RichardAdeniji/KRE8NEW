import React, { useEffect, useState } from 'react';
import DropMediaPreview, { isAudioUrl, isVideoUrl } from './DropMediaPreview';
import DropPhotoCarousel from './DropPhotoCarousel';
import { getAssetStreamUrl, getAssetDownloadUrl } from '../../utils/dropsApi';
import { isPhotoDrop } from '../../utils/feedClassify';
import { getCachedStream, markUrlVisited, preloadImage } from '../../utils/feedPreload';

function initials(name = '') {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

function isFreeDrop(drop) {
  return drop?.isFree === true || !(Number(drop?.price) > 0);
}

function resolveImagePoster(drop) {
  // Prefer generated first-frame / stored thumbnail when available
  const primary = drop.primaryContent;
  if (primary?.thumbnailUrl && !isVideoUrl(primary.thumbnailUrl) && !isAudioUrl(primary.thumbnailUrl)) {
    return primary.thumbnailUrl;
  }
  const assets = drop.assets || [];
  for (let i = 0; i < assets.length; i++) {
    const t = assets[i] && assets[i].thumbnailUrl;
    if (t && !isVideoUrl(t) && !isAudioUrl(t)) return t;
  }
  const cover = drop.coverImage || '';
  if (cover && !isAudioUrl(cover) && !isVideoUrl(cover)) return cover;
  return '';
}

function isVideoDrop(drop) {
  if (isPhotoDrop(drop)) return false;
  const primary = drop.primaryContent;
  if (primary?.mediaKind === 'video') return true;
  if (isVideoUrl(drop.coverImage || '')) return true;
  if (isVideoUrl(drop.previewUrl || '')) return true;
  return false;
}

function isAudioDrop(drop) {
  if (isPhotoDrop(drop)) return false;
  const primary = drop.primaryContent;
  if (primary?.mediaKind === 'audio') return true;
  if (isAudioUrl(drop.coverImage || '')) return true;
  if (isAudioUrl(drop.previewUrl || '')) return true;
  return false;
}

function resolvePublicVideoSrc(drop) {
  const cover = drop.coverImage || '';
  const preview = drop.previewUrl || '';
  if (isVideoUrl(cover)) return cover;
  if (isVideoUrl(preview)) return preview;
  return '';
}

function photoAssetList(drop) {
  if (Array.isArray(drop.photos) && drop.photos.length) return drop.photos;
  const assets = (drop.assets || []).filter(
    (a) =>
      (a.contentType && String(a.contentType).startsWith('image/')) ||
      /\.(jpe?g|png|gif|webp|avif)$/i.test(a.fileName || '')
  );
  return assets.sort((a, b) => {
    const orderA = a.sortOrder ?? 0;
    const orderB = b.sortOrder ?? 0;
    return orderA - orderB;
  });
}

const PhotoFeedCard = React.memo(function PhotoFeedCard({ drop, free, playFull, onOpen, onDoubleActivate }) {
  const [urls, setUrls] = useState([]);
  const [lockedCount, setLockedCount] = useState(0);
  const canSeeAll = free || playFull;
  const isLocked = !canSeeAll;

  useEffect(() => {
    let cancelled = false;
    const assets = photoAssetList(drop);

    (async () => {
      const resolved = [];
      if (canSeeAll && assets.length) {
        // Parallel signed URL fetches — sequential was the bottleneck for multi-image posts
        const results = await Promise.all(
          assets.map(async (a) => {
            try {
              const dl = await getAssetDownloadUrl(drop.id, a.id);
              if (dl?.success && dl.url) return dl.url;
            } catch {
              /* skip */
            }
            return null;
          })
        );
        for (const u of results) {
          if (u) resolved.push(u);
        }
      }
      if (!resolved.length && drop.coverImage && !isVideoUrl(drop.coverImage) && !isAudioUrl(drop.coverImage)) {
        resolved.push(drop.coverImage);
      }
      if (!cancelled) {
        setUrls(resolved);
        setLockedCount(canSeeAll ? 0 : Math.max(0, assets.length || 1));
        if (resolved[0]) preloadImage(resolved[0]);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [drop, free, playFull, canSeeAll]);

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
      />
    );
  }

  if (!urls.length) {
    return <div className="tt-post-media-loading" aria-hidden />;
  }

  const photoCount = urls.length;

  return (
    <>
      <DropPhotoCarousel
        images={urls}
        alt={drop.title}
        aspect="reel"
        onOpen={open}
        lockedCount={0}
      />
      {photoCount > 1 && (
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
  drop,
  free,
  playFull,
  onOpen,
  onDoubleActivate,
}) {
  const primary = drop.primaryContent;
  const photoDrop = isPhotoDrop(drop);
  const videoDrop = isVideoDrop(drop);
  const audioDrop = isAudioDrop(drop);
  const openHandler = free ? undefined : onOpen;
  const imagePoster = resolveImagePoster(drop);

  useEffect(() => {
    if (imagePoster) preloadImage(imagePoster);
  }, [imagePoster]);

  const wantsStream =
    !photoDrop &&
    primary?.id &&
    ((videoDrop && primary.mediaKind === 'video') ||
      (free && audioDrop && primary.mediaKind === 'audio') ||
      (!free && audioDrop && primary.mediaKind === 'audio'));

  const cached =
    wantsStream && primary?.id ? getCachedStream(drop.id, primary.id) : null;

  const [streamSrc, setStreamSrc] = useState(() => (cached && cached.url) || '');
  const [streamKind, setStreamKind] = useState(
    () => (cached && (cached.mediaKind || primary?.mediaKind)) || null
  );
  const [streamTried, setStreamTried] = useState(() => !!cached);

  useEffect(() => {
    let cancelled = false;

    if (!wantsStream || !primary?.id) {
      setStreamSrc('');
      setStreamKind(null);
      setStreamTried(true);
      return undefined;
    }

    const hit = getCachedStream(drop.id, primary.id);
    if (hit && hit.url) {
      setStreamSrc(hit.url);
      setStreamKind(hit.mediaKind || primary.mediaKind);
      setStreamTried(true);
      markUrlVisited(hit.url);
      return undefined;
    }

    setStreamSrc('');
    setStreamKind(null);
    setStreamTried(false);

    getAssetStreamUrl(drop.id, primary.id)
      .then((data) => {
        if (cancelled) return;
        if (data?.success && data.url) {
          setStreamSrc(data.url);
          setStreamKind(data.mediaKind || primary.mediaKind);
          markUrlVisited(data.url);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setStreamTried(true);
      });

    return () => {
      cancelled = true;
    };
  }, [wantsStream, drop.id, primary?.id, primary?.mediaKind]);

  if (photoDrop) {
    return (
      <PhotoFeedCard
        drop={drop}
        free={free}
        playFull={playFull}
        onOpen={openHandler}
        onDoubleActivate={onDoubleActivate}
      />
    );
  }

  if (videoDrop) {
    const videoSrc = streamSrc || (streamTried ? resolvePublicVideoSrc(drop) : '');
    if (!videoSrc && !streamTried) {
      // Show poster while stream URL is resolving — avoids empty black frame
      return (
        <DropMediaPreview
          src=""
          poster={imagePoster}
          mediaKind="video"
          alt={drop.title}
          price={drop.price}
          hasAccess={playFull}
          aspect="reel"
          onMediaClick={openHandler}
          onUnlockClick={openHandler}
          onDoubleActivate={onDoubleActivate}
        />
      );
    }
    if (!videoSrc) {
      return (
        <DropMediaPreview
          src=""
          poster={imagePoster}
          mediaKind="video"
          alt={drop.title}
          price={drop.price}
          hasAccess={playFull}
          aspect="reel"
          onMediaClick={openHandler}
          onUnlockClick={openHandler}
          onDoubleActivate={onDoubleActivate}
        />
      );
    }

    return (
      <DropMediaPreview
        src={videoSrc}
        poster={imagePoster}
        mediaKind="video"
        alt={drop.title}
        price={drop.price}
        hasAccess={playFull}
        autoplayFull={free || playFull}
        aspect="reel"
        onMediaClick={openHandler}
        onUnlockClick={openHandler}
        onDoubleActivate={onDoubleActivate}
      />
    );
  }

  if (streamSrc && streamKind === 'audio') {
    return (
      <DropMediaPreview
        src={streamSrc}
        poster={imagePoster}
        mediaKind="audio"
        alt={drop.title}
        price={drop.price}
        hasAccess={playFull || free}
        autoplayFull={free || playFull}
        aspect="reel"
        onMediaClick={openHandler}
        onUnlockClick={openHandler}
        onDoubleActivate={onDoubleActivate}
      />
    );
  }

  const cover = drop.coverImage || drop.previewUrl || '';
  let mediaKind;
  if (isAudioUrl(cover)) mediaKind = 'audio';
  else if (isVideoUrl(cover)) mediaKind = 'video';

  return (
    <DropMediaPreview
      src={cover}
      poster={imagePoster}
      mediaKind={mediaKind}
      alt={drop.title}
      price={drop.price}
      hasAccess={playFull}
      autoplayFull={free}
      aspect="reel"
      onMediaClick={openHandler}
      onUnlockClick={openHandler}
      onDoubleActivate={onDoubleActivate}
    />
  );
});

export { initials, isFreeDrop, FeedMediaCard };
