import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import DropMediaPreview, { isAudioUrl, isVideoUrl } from './drops/DropMediaPreview';
import DropPhotoCarousel from './drops/DropPhotoCarousel';
import { isPhotoDrop } from '../utils/feedClassify';
import { getAssetDownloadUrl, getAssetStreamUrl, deleteDrop } from '../utils/dropsApi';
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

/**
 * Fullscreen drop viewer (home-feed style).
 * Used from profile for free / owned content. Owner gets Edit + Delete.
 */
const DropPreviewModal = ({ isOpen, onClose, drop, user, isOwner = false, onDeleted }) => {
  const navigate = useNavigate();
  const [streamSrc, setStreamSrc] = useState('');
  const [photoUrls, setPhotoUrls] = useState([]);
  const [loading, setLoading] = useState(true);
  const [ownerBusy, setOwnerBusy] = useState(false);

  const free = drop?.isFree === true || !(Number(drop?.price) > 0);
  const hasAccess = !!(drop?.hasAccess || free || isOwner);
  const playFull = hasAccess;
  const photoDrop = isPhotoDrop(drop);
  const videoDrop = isVideoDrop(drop);
  const audioDrop = isAudioDrop(drop);
  const primary = drop?.primaryContent;
  const imagePoster = resolveImagePoster(drop);

  useEffect(() => {
    if (!isOpen || !drop) {
      setStreamSrc('');
      setPhotoUrls([]);
      setLoading(false);
      return undefined;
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
              else if (a.thumbnailUrl) resolved.push(a.thumbnailUrl);
            } catch {
              /* skip */
            }
          }
        }
        if (
          !resolved.length &&
          drop.coverImage &&
          !isVideoUrl(drop.coverImage) &&
          !isAudioUrl(drop.coverImage)
        ) {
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
            setLoading(false);
          }
          return;
        }

        if (primary?.id && drop.id) {
          try {
            const data = await getAssetStreamUrl(drop.id, primary.id);
            if (!cancelled && data?.success && data.url) {
              setStreamSrc(data.url);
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

  useEffect(() => {
    if (!isOpen) return undefined;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [isOpen]);

  const handleKeyDown = (e) => {
    if (e.key === 'Escape') onClose();
  };

  const handleEdit = () => {
    if (!drop?.id) return;
    onClose();
    navigate(`/drops/${drop.id}/edit`);
  };

  const handleDelete = async () => {
    if (!drop?.id || ownerBusy) return;
    const sales = drop._count?.purchases || drop.salesCount || 0;
    const msg =
      sales > 0
        ? `Remove “${drop.title}”? It will leave public listings. Existing buyers keep access.`
        : `Delete “${drop.title}” permanently? This cannot be undone.`;
    if (!window.confirm(msg)) return;

    setOwnerBusy(true);
    try {
      const data = await deleteDrop(drop.id);
      if (data.success) {
        toast.success(data.message || 'Drop deleted');
        onClose();
        if (typeof onDeleted === 'function') onDeleted(drop.id);
      } else {
        toast.error(data.error || data.message || 'Delete failed');
      }
    } catch (err) {
      console.error(err);
      toast.error('Delete failed');
    } finally {
      setOwnerBusy(false);
    }
  };

  if (!isOpen || !drop) return null;

  const caption =
    drop.description && drop.description.length > 140
      ? drop.description.slice(0, 140).trim() + '…'
      : drop.description;

  return (
    <div
      className="dpv"
      onKeyDown={handleKeyDown}
      role="dialog"
      aria-modal="true"
      aria-label={drop.title || 'Drop'}
      tabIndex={-1}
    >
      <button type="button" className="dpv-close" onClick={onClose} aria-label="Close">
        <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden>
          <path
            d="M18 6L6 18M6 6l12 12"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        </svg>
      </button>

      <div className="dpv-media">
        {loading ? (
          <div className="dpv-loading">Loading…</div>
        ) : photoDrop ? (
          photoUrls.length > 0 ? (
            <DropPhotoCarousel images={photoUrls} alt={drop.title} aspect="feed" lockedCount={0} />
          ) : (
            <div className="dpv-loading">No images available</div>
          )
        ) : videoDrop ? (
          streamSrc ? (
            <DropMediaPreview
              src={streamSrc}
              poster={imagePoster}
              mediaKind="video"
              alt={drop.title}
              price={drop.price}
              hasAccess={playFull}
              autoplayFull
              aspect="feed"
            />
          ) : (
            <div className="dpv-loading">Video not available</div>
          )
        ) : audioDrop ? (
          streamSrc ? (
            <DropMediaPreview
              src={streamSrc}
              poster={imagePoster}
              mediaKind="audio"
              alt={drop.title}
              price={drop.price}
              hasAccess={playFull}
              autoplayFull
              aspect="feed"
            />
          ) : (
            <div className="dpv-loading">Audio not available</div>
          )
        ) : (
          <div className="dpv-loading">Content not available</div>
        )}
      </div>

      <div className="dpv-caption">
        <p className="dpv-title">{drop.title}</p>
        {caption ? <p className="dpv-body">{caption}</p> : null}

        {isOwner ? (
          <div className="dpv-owner-actions">
            {drop.status !== 'removed' ? (
              <button type="button" className="dpv-btn dpv-btn--primary" onClick={handleEdit}>
                Edit
              </button>
            ) : null}
            <button
              type="button"
              className="dpv-btn dpv-btn--danger"
              onClick={handleDelete}
              disabled={ownerBusy}
            >
              {ownerBusy ? 'Deleting…' : 'Delete'}
            </button>
          </div>
        ) : null}
      </div>
    </div>
  );
};

export default DropPreviewModal;
