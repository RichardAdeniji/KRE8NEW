import React, { useEffect, useState } from 'react';
import { useParams, useSearchParams, Link, useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { FaCheckCircle, FaTimesCircle, FaSpinner } from 'react-icons/fa';
import Navbar from '../../components/Navbar';
import { useUser } from '../../context/UserContext';
import { verifyPurchase } from '../../utils/dropsApi';
import { loginPath } from '../../utils/authRedirect';
import './DropDetailPage.css';

const DropSuccessPage = () => {
  const { slug } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { isAuthenticated, loading: authLoading } = useUser();
  const reference = searchParams.get('reference') || searchParams.get('trxref');

  const [status, setStatus] = useState('checking'); // checking | success | failed
  const [message, setMessage] = useState('Confirming your payment…');

  useEffect(() => {
    if (authLoading) return;

    if (!isAuthenticated) {
      navigate(loginPath(`/drops/${slug}/success?reference=${reference || ''}`));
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
          setMessage(
            result.alreadyProcessed
              ? 'Payment already confirmed. Access is in your Library.'
              : 'Payment confirmed. Access granted.'
          );
          toast.success('Drop unlocked');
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
  }, [authLoading, isAuthenticated, reference, slug, navigate]);

  return (
    <div className="drop-detail-page">
      <Navbar />
      <div className="drop-detail-container" style={{ maxWidth: 520, textAlign: 'center', paddingTop: '4rem' }}>
        {status === 'checking' && (
          <>
            <FaSpinner className="spin" style={{ fontSize: '2rem', color: 'var(--color-leaf)' }} />
            <h1 className="font-display" style={{ marginTop: '1rem' }}>Confirming payment</h1>
            <p className="muted">{message}</p>
          </>
        )}
        {status === 'success' && (
          <>
            <FaCheckCircle style={{ fontSize: '2.5rem', color: 'var(--color-leaf)' }} />
            <h1 className="font-display" style={{ marginTop: '1rem' }}>You’re in</h1>
            <p className="muted">{message}</p>
            <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'center', marginTop: '1.5rem', flexWrap: 'wrap' }}>
              <Link to="/library" className="drop-btn drop-btn--primary">
                Open Library
              </Link>
              <Link to={`/drops/${slug}`} className="drop-btn drop-btn--ghost">
                Back to Drop
              </Link>
            </div>
          </>
        )}
        {status === 'failed' && (
          <>
            <FaTimesCircle style={{ fontSize: '2.5rem', color: '#c0392b' }} />
            <h1 className="font-display" style={{ marginTop: '1rem' }}>Payment not confirmed</h1>
            <p className="muted">{message}</p>
            <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'center', marginTop: '1.5rem', flexWrap: 'wrap' }}>
              <Link to={`/drops/${slug}`} className="drop-btn drop-btn--primary">
                Try again
              </Link>
              <Link to="/library" className="drop-btn drop-btn--ghost">
                Check Library
              </Link>
            </div>
          </>
        )}
      </div>
      <style>{`
        .spin { animation: drop-spin 0.9s linear infinite; }
        @keyframes drop-spin { to { transform: rotate(360deg); } }
      `}</style>
    </div>
  );
};

export default DropSuccessPage;
