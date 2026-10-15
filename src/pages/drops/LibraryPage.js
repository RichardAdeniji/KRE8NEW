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
import './LibraryPage.css';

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
        if (data.success) {
          setItems(data.items || []);
        } else {
          toast.error(data.message || 'Failed to load library');
        }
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
      // Fetch drop to get private asset ids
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

      // Download first content asset (MVP); multi-file can expand later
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
    <div className="library-page">
      <Helmet>
        <title>My Library</title>
      </Helmet>
      <Navbar />

      <div className="library-container">
        <header className="library-header">
          <h1 className="font-display">My Library</h1>
          <p className="muted">Drops you’ve unlocked — access stays after the sale closes.</p>
        </header>

        {loading && <div className="library-empty">Loading…</div>}

        {!loading && items.length === 0 && (
          <div className="library-empty">
            <p>No purchases yet.</p>
            <Link to="/drops" className="drop-btn drop-btn--primary">
              Browse Drops
            </Link>
          </div>
        )}

        {!loading && items.length > 0 && (
          <div className="library-grid">
            {items.map((ent) => {
              const drop = ent.drop || {};
              return (
                <article key={ent.id} className="library-card">
                  {drop.coverImage ? (
                    <img src={drop.coverImage} alt="" className="library-cover" />
                  ) : (
                    <div className="library-cover library-cover--ph">Drop</div>
                  )}
                  <div className="library-body">
                    <h2>{drop.title}</h2>
                    {drop.creator && (
                      <p className="muted small">
                        by {drop.creator.fullName}
                        {drop.creator.username ? ` · @${drop.creator.username}` : ''}
                      </p>
                    )}
                    {ent.purchase?.paidAt && (
                      <p className="muted small">
                        Purchased {new Date(ent.purchase.paidAt).toLocaleDateString()} ·{' '}
                        {formatNaira(ent.purchase.amount)}
                      </p>
                    )}
                    <div className="library-actions">
                      <button
                        type="button"
                        className="drop-btn drop-btn--primary library-btn"
                        onClick={() => handleDownload(drop.id)}
                        disabled={downloading === drop.id}
                      >
                        <FaDownload /> {downloading === drop.id ? 'Preparing…' : 'Download'}
                      </button>
                      <Link
                        to={`/drops/${drop.slug || drop.id}`}
                        className="drop-btn drop-btn--ghost library-btn"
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
