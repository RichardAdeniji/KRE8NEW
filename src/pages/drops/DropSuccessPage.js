import React, { useEffect, useState } from 'react';
import { useParams, useSearchParams, Link, useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { FaCheckCircle, FaTimesCircle, FaSpinner } from 'react-icons/fa';
import { useUser } from '../../context/UserContext';
import { verifyPurchase, fetchDrop, startCheckout } from '../../utils/dropsApi';
import { loginPath } from '../../utils/authRedirect';
import './drops-shared.css';

const DropSuccessPage = () => {
  const { slug: dropSlug, dropId: printDropId } = useParams();
  const slug = dropSlug || printDropId;
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { isAuthenticated, loading: authLoading } = useUser();
  const reference = searchParams.get('reference') || searchParams.get('trxref');

  const [status, setStatus] = useState('checking');
  const [message, setMessage] = useState('Confirming your payment…');
  const [retrying, setRetrying] = useState(false);

  const dropHref = `/home?focus=${encodeURIComponent(slug || '')}`;

  const retryCheckout = async () => {
    if (printDropId) {
      navigate(`/checkout/physical/${printDropId}`);
      return;
    }
    setRetrying(true);
    try {
      const detail = await fetchDrop(slug);
      const dropId = detail?.drop?.id;
      if (!detail?.success || !dropId) {
        toast.error(detail?.message || 'Could not find that Drop');
        return;
      }
      const callbackUrl = `${window.location.origin}/drops/${encodeURIComponent(slug)}/success?reference={reference}`;
      const result = await startCheckout(dropId, callbackUrl);
      if (!result?.success || !result.authorizationUrl) {
        toast.error(result?.error || result?.message || 'Could not start checkout');
        return;
      }
      window.location.href = result.authorizationUrl;
    } catch (err) {
      console.error(err);
      toast.error('Checkout failed. Try again.');
    } finally {
      setRetrying(false);
    }
  };

  useEffect(() => {
    if (authLoading) return;

    if (!isAuthenticated) {
      navigate(loginPath(printDropId
        ? `/checkout/physical/${printDropId}/success?reference=${reference || ''}`
        : `/drops/${slug}/success?reference=${reference || ''}`));
      return;
    }

    if (!reference) {
      setStatus('failed');
      setMessage('Missing payment reference. If you paid, open Library or contact support.');
      return;
    }

    let cancelled = false;

    (async () => {
      try {
        const result = await verifyPurchase(reference);
        if (cancelled) return;

        if (result.success) {
          setStatus('success');
          setMessage(printDropId
            ? 'Payment confirmed. Your framed print order is in.'
            : result.alreadyProcessed
              ? 'Payment already confirmed. Access is in your Library.'
              : 'Payment confirmed. Access granted.'
          );
          toast.success(printDropId ? 'Print ordered' : 'Drop unlocked');
        } else {
          setStatus('failed');
          setMessage(result.error || result.message || 'Could not confirm payment');
        }
      } catch (err) {
        if (cancelled) return;
        console.error(err);
        setStatus('failed');
        setMessage('Verification failed. Try Library or contact support with your receipt.');
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [authLoading, isAuthenticated, reference, slug, printDropId, navigate]);

  return (
    <div className="drops-page">
      <div className="drops-container" style={{ maxWidth: 480, textAlign: 'center', paddingTop: '3rem' }}>
        {status === 'checking' && (
          <>
            <FaSpinner style={{ fontSize: '2rem', color: 'var(--color-leaf)', animation: 'spin 0.9s linear infinite' }} />
            <h1 className="drops-headline" style={{ marginTop: '1rem', fontSize: '1.75rem' }}>
              Confirming payment
            </h1>
            <p className="drops-muted">{message}</p>
          </>
        )}
        {status === 'success' && (
          <>
            <FaCheckCircle style={{ fontSize: '2.5rem', color: 'var(--color-leaf)' }} />
            <h1 className="drops-headline" style={{ marginTop: '1rem', fontSize: '1.75rem' }}>
              You're <span className="drops-headline-highlight">in</span>
            </h1>
            <p className="drops-muted">{message}</p>
            <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'center', marginTop: '1.5rem', flexWrap: 'wrap' }}>
              {!printDropId && (
                <Link to="/library" className="drops-btn drops-btn-primary">
                  Open Library
                </Link>
              )}
              <Link to={dropHref} className="drops-btn drops-btn-secondary">
                Back to Drop
              </Link>
            </div>
          </>
        )}
        {status === 'failed' && (
          <>
            <FaTimesCircle style={{ fontSize: '2.5rem', color: '#c0392b' }} />
            <h1 className="drops-headline" style={{ marginTop: '1rem', fontSize: '1.75rem' }}>
              Not confirmed
            </h1>
            <p className="drops-muted">{message}</p>
            <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'center', marginTop: '1.5rem', flexWrap: 'wrap' }}>
              <button type="button" className="drops-btn drops-btn-primary" onClick={retryCheckout} disabled={retrying}>
                {retrying ? 'Starting checkout…' : 'Try again'}
              </button>
              <Link to="/library" className="drops-btn drops-btn-secondary">
                Check Library
              </Link>
            </div>
          </>
        )}
      </div>
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
};

export default DropSuccessPage;
