import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { toast } from 'react-toastify';
import { FaExternalLinkAlt, FaPlay, FaTimes, FaDownload } from 'react-icons/fa';
import { useUser } from '../../context/UserContext';
import {
  fetchLibrary,
  getAssetStreamUrl,
  getAssetDownloadUrl,
  fetchDrop,
} from '../../utils/dropsApi';
import { formatDropPrice } from '../../utils/money';
import { isStreamOnlyAsset, mediaKind } from '../../utils/mediaKind';
import { loginPath } from '../../utils/authRedirect';
import './drops-shared.css';
import './LibraryPage.css';

const LibraryPage = () => {
  const navigate = useNavigate();
  const { isAuthenticated, loading: authLoading } = useUser();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [player, setPlayer] = useState(null);

  useEffect(() => {
    if (authLoading) return;
    if (!isAuthenticated) {
      navigate(loginPath('/library'));
      return;
    }

    (async () => {
      setLoading(true);
      try {
        const data = await fetchLibrary({ page: 1, limit: 50 });
        if (data.success) setItems(data.items || []);
        else toast.error(data.message || 'Failed to load library');
      } catch (err) {
        console.error(err);
        toast.error('Failed to load library');
      } finally {
        setLoading(false);
      }
    })();
  }, [authLoading, isAuthenticated, navigate]);

  const loadContentAssets = async (dropId) => {
    const detail = await fetchDrop(dropId);
    if (!detail.success || !detail.drop) {
      toast.error('Could not load Drop content');
      return null;
    }
    const privateAssets = (detail.drop.assets || []).filter(
      (a) => a.accessLevel === 'private' || a.assetType === 'content'
    );
    return { drop: detail.drop, assets: privateAssets };
  };

  const handlePlay = async (drop) => {
    setBusyId(drop.id);
    try {
      const loaded = await loadContentAssets(drop.id);
      if (!loaded) return;
      const media = loaded.assets.find((a) => isStreamOnlyAsset(a));
      if (!media) {
        toast.info('Use Download for files, or open View on the feed');
        return;
      }
      const stream = await getAssetStreamUrl(drop.id, media.id);
      if (!stream.success || !stream.url) {
        toast.error(stream.message || 'Could not start playback');
        return;
      }
      setPlayer({
        url: stream.url,
        kind: stream.mediaKind || mediaKind(media),
        title: loaded.drop.title || drop.title,
      });
    } catch (err) {
      console.error(err);
      toast.error('Playback failed');
    } finally {
      setBusyId(null);
    }
  };

  const handleDownload = async (drop) => {
    setBusyId('dl-' + drop.id);
    try {
      const loaded = await loadContentAssets(drop.id);
      if (!loaded) return;
      const assets = loaded.assets || [];
      if (!assets.length) {
        toast.info('No files to download for this Drop');
        return;
      }
      let downloaded = 0;
      for (const asset of assets) {
        try {
          const dl = await getAssetDownloadUrl(drop.id, asset.id);
          if (dl && dl.success && dl.url) {
            const a = document.createElement('a');
            a.href = dl.url;
            a.download = dl.fileName || asset.fileName || 'kre8-file';
            a.rel = 'noopener';
            a.target = '_blank';
            document.body.appendChild(a);
            a.click();
            a.remove();
            downloaded += 1;
          }
        } catch (e) {
          console.error(e);
        }
      }
      if (downloaded === 0) {
        toast.error('Download not available');
      } else {
        toast.success(downloaded === 1 ? 'Download started' : `${downloaded} downloads started`);
      }
    } catch (err) {
      console.error(err);
      toast.error('Download failed');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="drops-page">
      <Helmet>
        <title>My Library</title>
      </Helmet>

      <div className="drops-container">
        <h1 className="drops-headline">
          My <span className="drops-headline-highlight">Library</span>
        </h1>
        <p className="drops-lead">
          Digital purchases can be streamed on KRE8 and downloaded to your device.
        </p>

        {loading && <div className="drops-empty">Loading…</div>}

        {!loading && items.length === 0 && (
          <div className="drops-empty">
            <p>No purchases yet.</p>
            <Link to="/home" className="drops-btn drops-btn-primary" style={{ marginTop: 12 }}>
              Browse Drops
            </Link>
          </div>
        )}

        {!loading && items.length > 0 && (
          <div className="drops-grid">
            {items.map((ent) => {
              const drop = ent.drop || {};
              return (
                <article key={ent.id} className="drops-card drops-card-static lib-card">
                  {drop.coverImage ? (
                    <img src={drop.coverImage} alt="" className="lib-cover" />
                  ) : (
                    <div className="lib-cover lib-cover--ph">Drop</div>
                  )}
                  <div className="lib-body">
                    <h2 className="lib-title">{drop.title}</h2>
                    {drop.creator && (
                      <p className="drops-muted lib-meta">by {drop.creator.fullName}</p>
                    )}
                    {ent.purchase?.paidAt && (
                      <p className="drops-muted lib-meta">
                        {new Date(ent.purchase.paidAt).toLocaleDateString()} ·{' '}
                        {formatDropPrice(ent.purchase.amount)}
                      </p>
                    )}
                    <div className="lib-actions">
                      <button
                        type="button"
                        className="drops-btn drops-btn-primary drops-btn-sm"
                        onClick={() => handlePlay(drop)}
                        disabled={busyId === drop.id}
                      >
                        <FaPlay /> {busyId === drop.id ? 'Loading…' : 'Watch / Listen'}
                      </button>
                      <button
                        type="button"
                        className="drops-btn drops-btn-secondary drops-btn-sm"
                        onClick={() => handleDownload(drop)}
                        disabled={busyId === 'dl-' + drop.id}
                      >
                        <FaDownload /> {busyId === 'dl-' + drop.id ? '…' : 'Download'}
                      </button>
                      <Link
                        to={`/home?focus=${encodeURIComponent(drop.id || drop.slug || '')}`}
                        className="drops-btn drops-btn-secondary drops-btn-sm"
                      >
                        <FaExternalLinkAlt /> View
                      </Link>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {player && (
        <div
          className="lib-player-overlay"
          role="dialog"
          aria-modal="true"
          aria-label={player.title}
          onClick={() => setPlayer(null)}
        >
          <div className="lib-player" onClick={(e) => e.stopPropagation()}>
            <div className="lib-player-bar">
              <span className="lib-player-title">{player.title}</span>
              <button
                type="button"
                className="lib-player-close"
                onClick={() => setPlayer(null)}
                aria-label="Close"
              >
                <FaTimes />
              </button>
            </div>
            {player.kind === 'audio' ? (
              <audio className="lib-player-media" src={player.url} controls autoPlay />
            ) : (
              <video
                className="lib-player-media lib-player-video"
                src={player.url}
                controls
                playsInline
                autoPlay
              />
            )}
            <p className="lib-player-note">Streaming on KRE8 · use Download for offline files</p>
          </div>
        </div>
      )}
    </div>
  );
};

export default LibraryPage;
