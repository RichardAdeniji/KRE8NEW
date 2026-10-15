import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { toast } from 'react-toastify';
import { FaArrowLeft, FaLock, FaCheckCircle, FaClock } from 'react-icons/fa';
import Navbar from '../../components/Navbar';
import { useUser } from '../../context/UserContext';
import { fetchDrop, startCheckout, canPurchase } from '../../utils/dropsApi';
import { formatNaira } from '../../utils/money';
import { loginPath } from '../../utils/authRedirect';
import './DropDetailPage.css';

function Countdown({ endsAt }) {
  const [left, setLeft] = useState('');

  useEffect(() => {
    if (!endsAt) return undefined;
    const tick = () => {
      const ms = new Date(endsAt) - Date.now();
      if (ms <= 0) {
        setLeft('Sale ended');
        return;
      }
      const d = Math.floor(ms / 86400000);
      const h = Math.floor((ms % 86400000) / 3600000);
      const m = Math.floor((ms % 3600000) / 60000);
      const s = Math.floor((ms % 60000) / 1000);
      if (d > 0) setLeft(`${d}d ${h}h ${m}m`);
      else if (h > 0) setLeft(`${h}h ${m}m ${s}s`);
      else setLeft(`${m}m ${s}s`);
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [endsAt]);

  if (!endsAt) return null;
  return (
    <div className="drop-countdown">
      <FaClock /> <span>{left}</span>
    </div>
  );
}

const DropDetailPage = () => {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { user, isAuthenticated, loading: authLoading } = useUser();
  const [drop, setDrop] = useState(null);
  const [loading, setLoading] = useState(true);
  const [buying, setBuying] = useState(false);
  const [purchaseState, setPurchaseState] = useState(null); // null | can | own | already | closed

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchDrop(slug);
      if (!data.success || !data.drop) {
        toast.error(data.error || data.message || 'Drop not found');
        navigate('/drops');
        return;
      }
      setDrop(data.drop);

      if (data.drop.hasAccess) {
        setPurchaseState('already');
      } else if (!data.drop.onSale) {
        setPurchaseState('closed');
      } else if (isAuthenticated && user) {
        const check = await canPurchase(data.drop.id);
        if (check.canPurchase) setPurchaseState('can');
        else if (check.reason === 'own_drop') setPurchaseState('own');
        else if (check.reason === 'already_owned') setPurchaseState('already');
        else setPurchaseState('closed');
      } else {
        setPurchaseState('can');
      }
    } catch (err) {
      console.error(err);
      toast.error('Failed to load Drop');
    } finally {
      setLoading(false);
    }
  }, [slug, navigate, isAuthenticated, user]);

  useEffect(() => {
    if (authLoading) return;
    load();
  }, [authLoading, load]);

  const handleBuy = async () => {
    if (!isAuthenticated || !user) {
      toast.info('Log in to purchase this Drop');
      navigate(loginPath(`/drops/${slug}`));
      return;
    }
    if (!drop) return;

    setBuying(true);
    try {
      const callbackUrl = `${window.location.origin}/drops/${drop.slug || drop.id}/success?reference={reference}`;
      const result = await startCheckout(drop.id, callbackUrl);
      if (!result.success || !result.authorizationUrl) {
        toast.error(result.error || result.message || 'Could not start checkout');
        return;
      }
      window.location.href = result.authorizationUrl;
    } catch (err) {
      console.error(err);
      toast.error('Checkout failed. Try again.');
    } finally {
      setBuying(false);
    }
  };

  if (loading || authLoading) {
    return (
      <div className="drop-detail-page">
        <Navbar />
        <div className="drop-detail-loading">Loading Drop…</div>
      </div>
    );
  }

  if (!drop) return null;

  const previewAssets = (drop.assets || []).filter(
    (a) => a.accessLevel === 'public' || a.accessLevel === 'preview'
  );
  const contentAssets = (drop.assets || []).filter((a) => a.accessLevel === 'private');

  return (
    <div className="drop-detail-page">
      <Helmet>
        <title>{drop.title}</title>
        <meta name="description" content={drop.description?.slice(0, 160)} />
      </Helmet>
      <Navbar />

      <div className="drop-detail-container">
        <button type="button" className="drop-back" onClick={() => navigate(-1)}>
          <FaArrowLeft /> Back
        </button>

        <div className="drop-detail-grid">
          <div className="drop-detail-media">
            {drop.coverImage ? (
              <img src={drop.coverImage} alt={drop.title} className="drop-cover" />
            ) : (
              <div className="drop-cover drop-cover--placeholder">KRE8 Drop</div>
            )}
            {previewAssets.length > 0 && (
              <div className="drop-previews">
                {previewAssets.map((a) => (
                  <div key={a.id} className="drop-preview-chip">
                    {a.fileName}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="drop-detail-info">
            <span className="drop-category-pill">{drop.category}</span>
            <h1 className="drop-title font-display">{drop.title}</h1>

            {drop.creator && (
              <Link
                to={`/profile/${drop.creator.username || drop.creator.id}`}
                className="drop-creator"
              >
                {drop.creator.profilePicture ? (
                  <img src={drop.creator.profilePicture} alt="" className="drop-creator-avatar" />
                ) : (
                  <span className="drop-creator-avatar drop-creator-avatar--fallback">
                    {(drop.creator.fullName || '?')[0]}
                  </span>
                )}
                <span>
                  <strong>{drop.creator.fullName}</strong>
                  {drop.creator.username && <span className="muted"> @{drop.creator.username}</span>}
                </span>
              </Link>
            )}

            <div className="drop-price-row">
              <span className="drop-price">{formatNaira(drop.price)}</span>
              {drop.saleEndsAt && drop.onSale && <Countdown endsAt={drop.saleEndsAt} />}
            </div>

            <div className="drop-cta">
              {purchaseState === 'already' && (
                <Link to="/library" className="drop-btn drop-btn--primary">
                  <FaCheckCircle /> Open in Library
                </Link>
              )}
              {purchaseState === 'own' && (
                <button type="button" className="drop-btn drop-btn--ghost" disabled>
                  This is your Drop
                </button>
              )}
              {purchaseState === 'closed' && (
                <button type="button" className="drop-btn drop-btn--ghost" disabled>
                  Sale ended
                </button>
              )}
              {purchaseState === 'can' && (
                <button
                  type="button"
                  className="drop-btn drop-btn--primary"
                  onClick={handleBuy}
                  disabled={buying}
                >
                  {buying ? 'Redirecting…' : `Buy · ${formatNaira(drop.price)}`}
                </button>
              )}
            </div>

            {contentAssets.length > 0 && (
              <div className="drop-includes">
                <h3>What’s included</h3>
                <ul>
                  {contentAssets.map((a) => (
                    <li key={a.id}>
                      <FaLock className="lock-icon" />
                      <span>{a.fileName}</span>
                      <span className="muted small">
                        {(a.fileSize / (1024 * 1024)).toFixed(1)} MB
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="drop-description">
              <h3>About this Drop</h3>
              <p>{drop.description}</p>
            </div>

            <p className="drop-rights-note">
              Buying grants personal access under the creator’s stated licence. Refunds follow KRE8
              policy (technical failure or rights issues within 7 days).
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DropDetailPage;
