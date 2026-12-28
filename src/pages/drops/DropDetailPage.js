import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { toast } from 'react-toastify';
import { FaArrowLeft, FaLock, FaCheckCircle, FaClock } from 'react-icons/fa';
import DropMediaPreview, { isAudioUrl, isVideoUrl } from '../../components/drops/DropMediaPreview';
import DropPhotoCarousel from '../../components/drops/DropPhotoCarousel';
import { useUser } from '../../context/UserContext';
import {
  fetchDrop,
  startCheckout,
  canPurchase,
  getAssetStreamUrl,
  deleteDrop,
} from '../../utils/dropsApi';
import { formatDropPrice, formatNaira } from '../../utils/money';
import { FLAT_DELIVERY_FEE_KOBO } from '../../constants/commerce';
import { loginPath } from '../../utils/authRedirect';
import { isPhotoDrop } from '../../utils/feedClassify';
import './drops-shared.css';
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

function DetailPhotoGallery({ drop, hasAccess }) {
  const [urls, setUrls] = useState([]);
  const [lockedCount, setLockedCount] = useState(0);
  const free = drop?.isFree === true || !(Number(drop?.price) > 0);
  const canSee = hasAccess || free;

  useEffect(() => {
    let cancelled = false;
    const assets = (drop.photos || drop.assets || []).filter(
      (a) =>
        (a.contentType && String(a.contentType).startsWith('image/')) ||
        /\.(jpe?g|png|gif|webp|avif)$/i.test(a.fileName || '')
    );

    (async () => {
      const resolved = [];
      if (canSee && assets.length) {
        for (const a of assets) {
          try {
            const stream = await getAssetStreamUrl(drop.id, a.id);
            if (stream?.success && stream.url) resolved.push(stream.url);
            else if (a.thumbnailUrl) resolved.push(a.thumbnailUrl);
          } catch {
            /* skip */
          }
        }
      }
      if (!resolved.length && drop.coverImage && !isVideoUrl(drop.coverImage) && !isAudioUrl(drop.coverImage)) {
        resolved.push(drop.coverImage);
      }
      if (!cancelled) {
        setUrls(resolved);
        setLockedCount(canSee ? 0 : Math.max(0, assets.length - (resolved.length ? 1 : 0)));
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [drop, canSee]);

  return (
    <DropPhotoCarousel
      images={urls}
      alt={drop.title}
      aspect="detail"
      lockedCount={lockedCount}
    />
  );
}

const DropDetailPage = () => {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { user, isAuthenticated, loading: authLoading } = useUser();
  const [drop, setDrop] = useState(null);
  const [loading, setLoading] = useState(true);
  const [buying, setBuying] = useState(false);
  const [ownerBusy, setOwnerBusy] = useState(false);
  const [purchaseState, setPurchaseState] = useState(null);
  const [showFormatChoice, setShowFormatChoice] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchDrop(slug);
      if (!data.success || !data.drop) {
        toast.error(data.error || data.message || 'Drop not found');
        navigate('/home');
        return;
      }
      setDrop(data.drop);

      const sold =
        data.drop.sold === true ||
        data.drop.status === 'closed' ||
        (Number(data.drop._count?.purchases) > 0 && !data.drop.hasAccess);

      if (data.drop.hasAccess) {
        setPurchaseState('already');
      } else if (sold || !data.drop.onSale) {
        setPurchaseState(sold ? 'sold' : 'closed');
      } else if (isAuthenticated && user) {
        const check = await canPurchase(data.drop.id);
        if (check.canPurchase) setPurchaseState('can');
        else if (check.reason === 'own_drop') setPurchaseState('own');
        else if (check.reason === 'already_owned') setPurchaseState('already');
        else if (check.reason === 'sold' || check.reason === 'not_on_sale') setPurchaseState('sold');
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

  const buyDigital = async () => {
    if (!isAuthenticated || !user) {
      toast.info('Log in to get this Drop');
      navigate(loginPath(`/drops/${slug}`));
      return;
    }
    if (!drop) return;

    if (!drop.price || drop.price <= 0) {
      setPurchaseState('already');
      setDrop((d) => (d ? { ...d, hasAccess: true } : d));
      return;
    }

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

  const handleBuyClick = () => {
    if (!isAuthenticated || !user) {
      toast.info('Log in to get this Drop');
      navigate(loginPath(`/drops/${slug}`));
      return;
    }
    if (!drop) return;

    if (drop.physicalEnabled) {
      setShowFormatChoice(true);
      return;
    }

    buyDigital();
  };

  const handleOwnerDelete = async () => {
    if (!drop) return;
    const sales = drop._count?.purchases || drop.salesCount || 0;
    const msg =
      sales > 0
        ? `Remove "${drop.title}"? It will leave public listings. Existing buyers keep access.`
        : `Delete "${drop.title}" permanently? This cannot be undone.`;
    if (!window.confirm(msg)) return;

    setOwnerBusy(true);
    try {
      const data = await deleteDrop(drop.id);
      if (data.success) {
        toast.success(data.message || 'Drop deleted');
        navigate('/profile', { replace: true });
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

  if (loading || authLoading) {
    return (
      <div className="drops-page drop-detail-page">
        <div className="drop-detail-shell drops-empty">Loading Drop…</div>
      </div>
    );
  }

  if (!drop) return null;

  const contentAssets = (drop.assets || []).filter((a) => a.accessLevel === 'private');
  const mediaSrc = drop.coverImage || drop.previewUrl;
  const hasAccess = !!drop.hasAccess || purchaseState === 'already' || purchaseState === 'own';
  const priceLabel = formatDropPrice(drop.price);
  const isFree = !(Number(drop.price) > 0);
  const photoSet = isPhotoDrop(drop);
  const isOwner = purchaseState === 'own';
  const frameKobo = drop.physicalPrice != null ? Number(drop.physicalPrice) : 0;
  // Print package only — delivery is calculated after address at checkout
  const printPackageKobo = Number(drop.price || 0) + frameKobo;

  const primaryLabel = buying
    ? isFree
      ? 'Adding…'
      : 'Preparing Bill...'
    : isFree
      ? 'Add to Library'
      : drop.physicalEnabled
        ? 'Buy this piece'
        : `Buy · ${priceLabel}`;

  const cta = (
    <>
      {purchaseState === 'already' && (
        <Link to="/library" className="drops-btn drops-btn-primary drop-cta-btn">
          <FaCheckCircle /> View in Library
        </Link>
      )}
      {isOwner && (
        <div className="drop-owner-actions">
          {drop.status !== 'removed' && (
            <Link
              to={`/drops/${drop.id}/edit`}
              className="drops-btn drops-btn-primary drop-cta-btn"
            >
              Edit Drop
            </Link>
          )}
          <button
            type="button"
            className="drops-btn drops-btn-secondary drop-cta-btn drop-cta-btn--danger"
            onClick={handleOwnerDelete}
            disabled={ownerBusy}
          >
            {ownerBusy ? 'Deleting…' : 'Delete'}
          </button>
        </div>
      )}
      {(purchaseState === 'sold' || purchaseState === 'closed') && (
        <button type="button" className="drops-btn drops-btn-secondary drop-cta-btn" disabled>
          {purchaseState === 'sold' ? 'Sold' : 'Sale ended'}
        </button>
      )}
      {purchaseState === 'can' && (
        <button
          type="button"
          className="drops-btn drops-btn-primary drop-cta-btn"
          onClick={handleBuyClick}
          disabled={buying}
        >
          {primaryLabel}
        </button>
      )}
    </>
  );

  return (
    <div className="drops-page drop-detail-page">
      <Helmet>
        <title>{drop.title}</title>
        <meta name="description" content={drop.description?.slice(0, 160)} />
      </Helmet>

      <div className="drop-detail-shell">
        <button type="button" className="drops-back drop-detail-back" onClick={() => navigate(-1)}>
          <FaArrowLeft /> Back
        </button>

        <div className="drop-detail-grid">
          <div className="drop-detail-media">
            <div className="drop-cover-frame">
              {photoSet ? (
                <DetailPhotoGallery drop={drop} hasAccess={hasAccess} />
              ) : (
                <DropMediaPreview
                  src={mediaSrc}
                  alt={drop.title}
                  price={drop.price}
                  hasAccess={hasAccess}
                  aspect="detail"
                  onUnlockClick={purchaseState === 'can' ? handleBuyClick : undefined}
                />
              )}
            </div>
          </div>

          <div className="drop-detail-info">
            <div className="drops-kicker">
              <div className="drops-kicker-rule" />
              <span className="drops-kicker-text">{drop.category}</span>
              {(purchaseState === 'sold' || drop.status === 'closed') && !isOwner ? (
                <span className="drop-sold-badge">Sold</span>
              ) : null}
            </div>
            <h1 className="drop-detail-title">{drop.title}</h1>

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
                  {drop.creator.username && (
                    <span className="drops-muted"> @{drop.creator.username}</span>
                  )}
                </span>
              </Link>
            )}

            <div className="drop-price-row drop-price-row--body">
              <span className="drops-gold drop-price-value">{priceLabel}</span>
              {drop.physicalEnabled && purchaseState === 'can' ? (
                <span className="drop-price-hint drops-muted">
                  Print + frame from {formatNaira(printPackageKobo)} · delivery after address
                </span>
              ) : null}
              {drop.saleEndsAt && drop.onSale && <Countdown endsAt={drop.saleEndsAt} />}
            </div>

            <div className="drop-cta drop-cta--desktop">{cta}</div>

            {contentAssets.length > 0 && !photoSet && (
              <div className="drop-includes">
                <h3>What is included</h3>
                <ul>
                  {contentAssets.map((a) => (
                    <li key={a.id}>
                      <FaLock className="lock-icon" />
                      <span className="drop-includes-name">{a.fileName}</span>
                      {a.fileSize ? (
                        <span className="drops-muted drop-includes-size">
                          {(a.fileSize / (1024 * 1024)).toFixed(1)} MB
                        </span>
                      ) : null}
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
              Digital purchase grants personal access under the creator licence — stream on KRE8 and
              download files from your Library. Physical print (printing & framing) is delivery only — no digital
              file. Each piece is 1-of-1: once sold, it cannot be bought again.
            </p>
          </div>
        </div>
      </div>

      <div className="drop-sticky-bar" aria-label={isOwner ? 'Manage Drop' : 'Purchase'}>
        <div className="drop-sticky-cta">{cta}</div>
      </div>

      {showFormatChoice && drop && (
        <div className="drop-format-overlay" role="dialog" aria-modal="true" aria-label="Choose format">
          <div className="drop-format-sheet">
            <button
              type="button"
              className="drop-format-close"
              onClick={() => setShowFormatChoice(false)}
              aria-label="Close"
            >
              ×
            </button>
            <h2 className="drop-format-title">How do you want it?</h2>
            <p className="drop-format-sub drops-muted">
              One piece only — after the first sale this Drop shows Sold.
            </p>

            <button
              type="button"
              className="drop-format-option"
              disabled={buying}
              onClick={() => {
                setShowFormatChoice(false);
                buyDigital();
              }}
            >
              <strong>Digital copy</strong>
              <span className="drop-format-price">{formatDropPrice(drop.price)}</span>
              <span className="drop-format-desc drops-muted">Stream + download from Library</span>
            </button>

            <button
              type="button"
              className="drop-format-option drop-format-option--physical"
              onClick={() => {
                setShowFormatChoice(false);
                navigate('/checkout/physical/' + drop.id);
              }}
            >
              <strong>Physical print (printed &amp; framed)</strong>
              <span className="drop-format-price">{formatNaira(printPackageKobo)}</span>
              <span className="drop-format-desc drops-muted">
                Drop + printing & framing · delivery after address · physical only
              </span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default DropDetailPage;
