import React, { useState, useEffect } from 'react';
import DropMediaPreview, { isAudioUrl, isVideoUrl } from './drops/DropMediaPreview';
import DropPhotoCarousel from './drops/DropPhotoCarousel';
import { formatDropPrice } from '../utils/money';
import { isPhotoDrop } from '../utils/feedClassify';
import { getAssetDownloadUrl, getAssetStreamUrl } from '../utils/dropsApi';
import './DropPreviewModal.css';

function resolveImagePoster(drop) {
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

const DropPreviewModal = ({ isOpen, onClose, drop, user }) => {
  const [streamSrc, setStreamSrc] = useState('');
  const [streamKind, setStreamKind] = useState(null);
  const [photoUrls, setPhotoUrls] = useState([]);
  const [loading, setLoading] = useState(true);

  const free = drop?.isFree === true || !(Number(drop?.price) > 0);
  const hasAccess = drop?.hasAccess || free;
  const playFull = hasAccess;
  const photoDrop = isPhotoDrop(drop);
  const videoDrop = isVideoDrop(drop);
  const audioDrop = isAudioDrop(drop);
  const primary = drop?.primaryContent;
  const imagePoster = resolveImagePoster(drop);

  useEffect(() => {
    if (!isOpen || !drop) {
      setStreamSrc('');
      setStreamKind(null);
      setPhotoUrls([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    let cancelled = false;

    const loadContent = async () => {
      if (photoDrop) {
        const assets = photoAssetList(drop);
        const resolved = [];
        if (hasAccess && assets.length) {
          for (const a of assets) {
            try {
              const dl = await getAssetDownloadUrl(drop.id, a.id);
              if (dl?.success && dl.url) resolved.push(dl.url);
            } catch {
              /* skip */
            }
          }
        }
        if (!resolved.length && drop.coverImage && !isVideoUrl(drop.coverImage) && !isAudioUrl(drop.coverImage)) {
          resolved.push(drop.coverImage);
        }
        if (!cancelled) {
          setPhotoUrls(resolved);
          setLoading(false);
        }
        return;
      }

      if (videoDrop) {
        const publicSrc = resolvePublicVideoSrc(drop);
        if (publicSrc) {
          if (!cancelled) {
            setStreamSrc(publicSrc);
            setStreamKind('video');
            setLoading(false);
          }
          return;
        }

        if (primary?.id && drop.id) {
          try {
            const data = await getAssetStreamUrl(drop.id, primary.id);
            if (!cancelled && data?.success && data.url) {
              setStreamSrc(data.url);
              setStreamKind(data.mediaKind || primary.mediaKind);
            }
          } catch (e) {
            console.error('Failed to load stream:', e);
          }
        }
        if (!cancelled) setLoading(false);
        return;
      }

      if (audioDrop && primary?.id && drop.id) {
        try {
          const data = await getAssetStreamUrl(drop.id, primary.id);
          if (!cancelled && data?.success && data.url) {
            setStreamSrc(data.url);
            setStreamKind(data.mediaKind || primary.mediaKind);
          }
        } catch (e) {
          console.error('Failed to load stream:', e);
        }
      }

      if (!cancelled) setLoading(false);
    };

    loadContent();

    return () => {
      cancelled = true;
    };
  }, [isOpen, drop, photoDrop, videoDrop, audioDrop, hasAccess, primary]);

  const handleBackdropClick = (e) => {
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Escape') {
      onClose();
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="drop-preview-modal-overlay"
      onClick={handleBackdropClick}
      onKeyDown={handleKeyDown}
      role="dialog"
      aria-modal="true"
      aria-labelledby="drop-preview-title"
    >
      <div className="drop-preview-modal-content">
        <button
          type="button"
          className="drop-preview-modal-close"
          onClick={onClose}
          aria-label="Close"
        >
          <svg viewBox="0 0 24 24" width="24" height="24">
            <path d="M18 6L6 18M6 6l12 12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
        </button>

        <div className="drop-preview-modal-header">
          <h2 id="drop-preview-title" className="drop-preview-modal-title">
            {drop?.title || 'Drop'}
          </h2>
          {!free && (
            <span className="drop-preview-modal-price">
              {formatDropPrice(drop?.price)}
            </span>
          )}
        </div>

        <div className="drop-preview-modal-media">
          {loading ? (
            <div className="drop-preview-modal-loading">Loading...</div>
          ) : photoDrop ? (
            photoUrls.length > 0 ? (
              <DropPhotoCarousel
                images={photoUrls}
                alt={drop?.title}
                aspect="detail"
                lockedCount={hasAccess ? 0 : Math.max(0, photoAssetList(drop).length - photoUrls.length)}
              />
            ) : (
              <div className="drop-preview-modal-empty">No images available</div>
            )
          ) : videoDrop ? (
            streamSrc ? (
              <DropMediaPreview
                src={streamSrc}
                poster={imagePoster}
                mediaKind="video"
                alt={drop?.title}
                price={drop?.price}
                hasAccess={playFull}
                autoplayFull={free || playFull}
                aspect="detail"
              />
            ) : (
              <div className="drop-preview-modal-empty">Video not available</div>
            )
          ) : audioDrop ? (
            streamSrc ? (
              <DropMediaPreview
                src={streamSrc}
                poster={free ? '' : imagePoster}
                mediaKind="audio"
                alt={drop?.title}
                price={drop?.price}
                hasAccess={playFull}
                autoplayFull={playFull}
                aspect="detail"
              />
            ) : (
              <div className="drop-preview-modal-empty">Audio not available</div>
            )
          ) : (
            <div className="drop-preview-modal-empty">Content not available</div>
          )}
        </div>

        {drop?.description && (
          <div className="drop-preview-modal-description">
            <p>{drop.description}</p>
          </div>
        )}

        <div className="drop-preview-modal-footer">
          <button
            type="button"
            className="drop-preview-modal-btn drop-preview-modal-btn--primary"
            onClick={() => {
              onClose();
              window.location.href = `/drops/${drop?.slug || drop?.id}`;
            }}
          >
            {free ? 'View Drop' : `Buy for ${formatDropPrice(drop?.price)}`}
          </button>
        </div>
      </div>
    </div>
  );
};

export default DropPreviewModal;
