import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { toast } from 'react-toastify';
import { FaDownload, FaExternalLinkAlt } from 'react-icons/fa';
import Navbar from '../../components/Navbar';
import { useUser } from '../../context/UserContext';
import { fetchLibrary, getAssetDownloadUrl, fetchDrop } from '../../utils/dropsApi';
import { formatNaira } from '../../utils/money';
import { loginPath } from '../../utils/authRedirect';
import './drops-shared.css';

const LibraryPage = () => {
  const navigate = useNavigate();
  const { isAuthenticated, loading: authLoading } = useUser();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(null);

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

  const handleDownload = async (dropId) => {
    setDownloading(dropId);
    try {
      const detail = await fetchDrop(dropId);
      if (!detail.success || !detail.drop) {
        toast.error('Could not load Drop content');
        return;
      }
      const privateAssets = (detail.drop.assets || []).filter(
        (a) => a.accessLevel === 'private' || a.assetType === 'content'
      );
      if (privateAssets.length === 0) {
        toast.info('No downloadable files on this Drop');
        return;
      }
      const asset = privateAssets[0];
      const dl = await getAssetDownloadUrl(dropId, asset.id);
      if (!dl.success || !dl.url) {
        toast.error(dl.message || 'Download failed');
        return;
      }
      window.open(dl.url, '_blank', 'noopener,noreferrer');
    } catch (err) {
      console.error(err);
      toast.error('Download failed');
    } finally {
      setDownloading(null);
    }
  };

  return (
    <div className="drops-page">
      <Helmet>
        <title>My Library</title>
      </Helmet>
      <Navbar />

      <div className="drops-container">
        <div className="drops-kicker">
          <div className="drops-kicker-rule" />
          <span className="drops-kicker-text">Purchases</span>
        </div>
        <h1 className="drops-headline">
          My <span className="drops-headline-highlight">Library</span>
        </h1>
        <p className="drops-lead">Drops you’ve unlocked — access stays after the sale closes.</p>

        {loading && <div className="drops-empty">Loading…</div>}

        {!loading && items.length === 0 && (
          <div className="drops-empty">
            <p>No purchases yet.</p>
            <Link to="/drops" className="drops-btn drops-btn-primary" style={{ marginTop: 12 }}>
              Browse Drops
            </Link>
          </div>
        )}

        {!loading && items.length > 0 && (
          <div className="drops-grid">
            {items.map((ent) => {
              const drop = ent.drop || {};
              return (
                <article key={ent.id} className="drops-card drops-card-static">
                  {drop.coverImage ? (
                    <img
                      src={drop.coverImage}
                      alt=""
                      style={{ width: '100%', aspectRatio: '16/10', objectFit: 'cover' }}
                    />
                  ) : (
                    <div
                      style={{
                        width: '100%',
                        aspectRatio: '16/10',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        background: 'linear-gradient(135deg,#24844F,#1C1C1C)',
                        color: '#fff',
                        fontWeight: 700,
                      }}
                    >
                      Drop
                    </div>
                  )}
                  <div style={{ padding: '1rem 1.1rem 1.15rem' }}>
                    <h2
                      style={{
                        margin: 0,
                        fontSize: '1.05rem',
                        fontFamily: "'Bricolage Grotesque', Georgia, sans-serif",
                      }}
                    >
                      {drop.title}
                    </h2>
                    {drop.creator && (
                      <p className="drops-muted" style={{ fontSize: '0.85rem', margin: '0.25rem 0' }}>
                        by {drop.creator.fullName}
                      </p>
                    )}
                    {ent.purchase?.paidAt && (
                      <p className="drops-muted" style={{ fontSize: '0.8rem', margin: 0 }}>
                        {new Date(ent.purchase.paidAt).toLocaleDateString()} ·{' '}
                        {formatNaira(ent.purchase.amount)}
                      </p>
                    )}
                    <div style={{ display: 'flex', gap: 8, marginTop: 12, flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        className="drops-btn drops-btn-primary drops-btn-sm"
                        onClick={() => handleDownload(drop.id)}
                        disabled={downloading === drop.id}
                      >
                        <FaDownload /> {downloading === drop.id ? 'Preparing…' : 'Download'}
                      </button>
                      <Link
                        to={`/drops/${drop.slug || drop.id}`}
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
    </div>
  );
};

export default LibraryPage;
