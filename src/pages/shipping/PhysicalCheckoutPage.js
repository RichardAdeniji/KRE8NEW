import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { toast } from 'react-toastify';
import { useUser } from '../../context/UserContext';
import { buildApiUrl } from '../../utils/api';
import { formatNaira } from '../../utils/money';
import { loginPath } from '../../utils/authRedirect';
import './PhysicalCheckoutPage.css';

const NIGERIA_STATES = [
  'Abia', 'Adamawa', 'Akwa Ibom', 'Anambra', 'Bauchi', 'Bayelsa', 'Benue', 'Borno',
  'Cross River', 'Delta', 'Ebonyi', 'Edo', 'Ekiti', 'Enugu', 'FCT', 'Gombe', 'Imo',
  'Jigawa', 'Kaduna', 'Kano', 'Katsina', 'Kebbi', 'Kogi', 'Kwara', 'Lagos', 'Nasarawa',
  'Niger', 'Ogun', 'Ondo', 'Osun', 'Oyo', 'Plateau', 'Rivers', 'Sokoto', 'Taraba',
  'Yobe', 'Zamfara',
];

/** Physical framed-print checkout — neo-brutalist + two-column order summary */
export default function PhysicalCheckoutPage() {
  const { dropId } = useParams();
  const navigate = useNavigate();
  const { user, isAuthenticated, loading: authLoading } = useUser();
  const [drop, setDrop] = useState(null);
  const [loading, setLoading] = useState(true);
  const [address, setAddress] = useState({
    fullName: '',
    phone: '',
    state: 'FCT',
    city: 'Abuja',
    street: '',
    landmark: '',
  });
  const [quotes, setQuotes] = useState([]);
  const [quoteNote, setQuoteNote] = useState('');
  const [selectedQuoteId, setSelectedQuoteId] = useState('');
  const [step, setStep] = useState('address');
  const [quoting, setQuoting] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);

  useEffect(() => {
    if (authLoading) return;
    if (!isAuthenticated) navigate(loginPath(`/checkout/physical/${dropId}`));
  }, [authLoading, isAuthenticated, navigate, dropId]);

  useEffect(() => {
    if (user && user.fullName) {
      setAddress((a) => ({ ...a, fullName: a.fullName || user.fullName || '' }));
    }
  }, [user]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        const res = await fetch(buildApiUrl(`/drops/${dropId}`), {
          headers: { Authorization: `Bearer ${localStorage.getItem('kre8_token')}` },
        });
        const data = await res.json();
        if (!cancelled && data.success && data.drop) {
          setDrop(data.drop);
          if (!data.drop.physicalEnabled) toast.error('This Drop does not offer framed print delivery');
        }
      } catch (e) {
        if (!cancelled) toast.error('Could not load Drop');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [dropId]);

  const selectedQuote = quotes.find((q) => q.id === selectedQuoteId) || quotes[0];
  const dropPrice = drop && Number(drop.price) > 0 ? Number(drop.price) : 0;
  const framePrice = drop && drop.physicalPrice != null ? Number(drop.physicalPrice) : 0;
  const shipFee = selectedQuote ? Number(selectedQuote.feeKobo) : 0;
  const total = dropPrice + framePrice + shipFee;
  const poster =
    (drop && (drop.coverImage || drop.previewUrl || (drop.creator && drop.creator.profilePicture))) || null;

  const continueToSummary = useCallback(async () => {
    if (!address.fullName || !address.phone || !address.state || !address.city || !address.street) {
      toast.error('Fill in name, phone, state, city and street');
      return;
    }
    setQuoting(true);
    try {
      const saveRes = await fetch(buildApiUrl('/shipping/addresses'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer ' + localStorage.getItem('kre8_token'),
        },
        body: JSON.stringify({ ...address, isDefault: true }),
      });
      const saveData = await saveRes.json().catch(() => ({}));
      if (!saveRes.ok || !saveData.success) {
        throw new Error(saveData.message || saveData.error || 'Could not save delivery address');
      }
      const res = await fetch(buildApiUrl('/shipping/quotes'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer ' + localStorage.getItem('kre8_token'),
        },
        body: JSON.stringify({ dropId, address }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || data.error || 'Could not get delivery price');
      }
      setQuotes(data.quotes || []);
      setSelectedQuoteId((data.quotes && data.quotes[0] && data.quotes[0].id) || '');
      setQuoteNote(data.note || '');
      setStep('summary');
    } catch (e) {
      toast.error(e.message || 'Could not continue');
    } finally {
      setQuoting(false);
    }
  }, [address, dropId]);

  const pay = async () => {
    if (!acceptedTerms) {
      toast.error('Accept the Artwork Purchase Terms to continue');
      return;
    }
    if (!selectedQuote && !(quotes[0] && quotes[0].id)) {
      toast.error('Delivery price missing — go back and try again');
      return;
    }
    const qid = selectedQuoteId || quotes[0].id;
    setSubmitting(true);
    try {
      const res = await fetch(buildApiUrl('/shipping/orders'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer ' + localStorage.getItem('kre8_token'),
        },
        body: JSON.stringify({
          dropId,
          quoteId: qid,
          idempotencyKey: 'phys-' + dropId + '-' + qid + '-' + Date.now(),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.message || data.error || 'Could not create order');

      const payRes = await fetch(buildApiUrl('/shipping/orders/' + data.order.id + '/pay'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer ' + localStorage.getItem('kre8_token'),
        },
        body: JSON.stringify({
          email: (user && user.email) || undefined,
          callbackUrl:
            window.location.origin +
            '/checkout/physical/' +
            dropId +
            '/success?reference={reference}',
        }),
      });
      const payData = await payRes.json();
      if (!payRes.ok || !payData.success || !payData.authorizationUrl) {
        throw new Error(payData.message || payData.error || 'Could not start payment');
      }
      window.location.href = payData.authorizationUrl;
    } catch (e) {
      toast.error(e.message || 'Payment failed');
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="pc-page" aria-busy="true">
        <div className="pc-shell">
          <p className="pc-muted">Loading checkout…</p>
        </div>
      </div>
    );
  }

  if (!drop) {
    return (
      <div className="pc-page">
        <div className="pc-shell">
          <p>Drop not found.</p>
          <button type="button" className="pc-btn pc-btn--ghost" onClick={() => navigate(-1)}>
            Back
          </button>
        </div>
      </div>
    );
  }

  if (!drop.physicalEnabled) {
    return (
      <div className="pc-page">
        <div className="pc-shell">
          <p>This Drop is not set up for framed print delivery.</p>
          <button type="button" className="pc-btn pc-btn--ghost" onClick={() => navigate(-1)}>
            Back
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="pc-page">
      <Helmet>
        <title>Checkout — {drop.title}</title>
      </Helmet>

      <div className="pc-shell">
        <button type="button" className="pc-back" onClick={() => navigate(-1)}>
          ← Back
        </button>

        <div className="pc-steps" aria-label="Checkout steps">
          <span className={'pc-step' + (step === 'address' ? ' pc-step--on' : '')}>
            <span className="pc-step-dot" /> Customer information
          </span>
          <span className="pc-step-line" aria-hidden />
          <span className={'pc-step' + (step === 'summary' ? ' pc-step--on' : '')}>
            <span className="pc-step-dot" /> Payment
          </span>
        </div>

        <div className="pc-grid">
          <div className="pc-main">
            {step === 'address' ? (
              <section className="pc-card">
                <h1 className="pc-title">Check out your print</h1>
                <p className="pc-muted">
                  Enter delivery details. Delivery fee is calculated after your address — then total (drop + print &amp; frame + delivery) before Paystack.
                </p>

                <div className="pc-fields">
                  <label className="pc-field pc-field--full">
                    <span>Full name</span>
                    <input
                      value={address.fullName}
                      onChange={(e) => setAddress((a) => ({ ...a, fullName: e.target.value }))}
                      autoComplete="name"
                      placeholder="As on your package"
                    />
                  </label>
                  <label className="pc-field pc-field--full">
                    <span>Phone</span>
                    <input
                      value={address.phone}
                      onChange={(e) => setAddress((a) => ({ ...a, phone: e.target.value }))}
                      autoComplete="tel"
                      placeholder="080…"
                    />
                  </label>
                  <label className="pc-field">
                    <span>State</span>
                    <select
                      value={address.state}
                      onChange={(e) => setAddress((a) => ({ ...a, state: e.target.value }))}
                    >
                      {NIGERIA_STATES.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="pc-field">
                    <span>City</span>
                    <input
                      value={address.city}
                      onChange={(e) => setAddress((a) => ({ ...a, city: e.target.value }))}
                    />
                  </label>
                  <label className="pc-field pc-field--full">
                    <span>Street / address</span>
                    <input
                      value={address.street}
                      onChange={(e) => setAddress((a) => ({ ...a, street: e.target.value }))}
                      placeholder="House number, street, area"
                    />
                  </label>
                  <label className="pc-field pc-field--full">
                    <span>Landmark (optional)</span>
                    <input
                      value={address.landmark}
                      onChange={(e) => setAddress((a) => ({ ...a, landmark: e.target.value }))}
                    />
                  </label>
                </div>

                <button
                  type="button"
                  className="pc-btn pc-btn--primary pc-btn--block"
                  disabled={quoting}
                  aria-busy={quoting ? 'true' : undefined}
                  onClick={continueToSummary}
                >
                  {quoting ? 'Saving address…' : 'Continue to payment'}
                </button>
              </section>
            ) : (
              <section className="pc-card">
                <h1 className="pc-title">Confirm & pay</h1>
                <p className="pc-muted">
                  Delivering to <strong>{address.fullName}</strong> · {address.street}, {address.city},{' '}
                  {address.state}
                  {address.phone ? ` · ${address.phone}` : ''}
                </p>

                <div className="pc-pay-note">
                  <span className="pc-pay-badge">Paystack</span>
                  Card payment only. Amount charged is the total on the right.
                </div>

                <label className="pc-terms">
                  <input
                    type="checkbox"
                    checked={acceptedTerms}
                    onChange={(e) => setAcceptedTerms(e.target.checked)}
                  />
                  <span>
                    I have read and accept the{' '}
                    <Link to="/artwork-terms" target="_blank" rel="noopener noreferrer">
                      Artwork Purchase Terms &amp; Conditions
                    </Link>
                    {' '}(buyer &amp; seller agreement).
                  </span>
                </label>

                <div className="pc-actions-row">
                  <button
                    type="button"
                    className="pc-btn pc-btn--ghost"
                    onClick={() => setStep('address')}
                    disabled={submitting}
                  >
                    Edit address
                  </button>
                  <button
                    type="button"
                    className="pc-btn pc-btn--primary"
                    disabled={submitting || !selectedQuote || !acceptedTerms}
                    aria-busy={submitting ? 'true' : undefined}
                    onClick={pay}
                  >
                    {submitting ? 'Preparing Bill...' : `Pay ${formatNaira(total)}`}
                  </button>
                </div>
              </section>
            )}
          </div>

          <aside className="pc-aside" aria-label="Current order">
            <div className="pc-order">
              <h2 className="pc-order-title">Current order</h2>
              <p className="pc-order-sub">Drop + printing &amp; framing + delivery</p>

              <div className="pc-order-item">
                {poster ? (
                  <img src={poster} alt="" className="pc-order-thumb" />
                ) : (
                  <div className="pc-order-thumb pc-order-thumb--empty" aria-hidden />
                )}
                <div className="pc-order-meta">
                  <strong className="pc-order-name">{drop.title}</strong>
                  <span className="pc-order-sku">Physical print · printed &amp; framed</span>
                </div>
              </div>

              <ul className="pc-order-lines">
                <li>
                  <span>Drop</span>
                  <strong>{formatNaira(dropPrice)}</strong>
                </li>
                <li>
                  <span>Printing &amp; framing</span>
                  <strong>{formatNaira(framePrice)}</strong>
                </li>
                <li>
                  <span>
                    Delivery
                    {selectedQuote ? ` (${selectedQuote.serviceName})` : step === 'summary' ? '' : ' (after address)'}
                  </span>
                  <strong>{selectedQuote ? formatNaira(shipFee) : '—'}</strong>
                </li>
              </ul>

              {quoteNote ? <p className="pc-order-note">{quoteNote}</p> : null}

              <div className="pc-order-total">
                <span>Total</span>
                <strong>{formatNaira(total)}</strong>
              </div>

              {step === 'summary' ? (
                <button
                  type="button"
                  className="pc-btn pc-btn--primary pc-btn--block"
                  disabled={submitting || !selectedQuote || !acceptedTerms}
                  aria-busy={submitting ? 'true' : undefined}
                  onClick={pay}
                >
                  {submitting ? 'Preparing Bill...' : `Pay ${formatNaira(total)}`}
                </button>
              ) : (
                <p className="pc-order-hint">Enter your address to unlock delivery fee and pay.</p>
              )}
            </div>
          </aside>
        </div>

        <p className="pc-footer-link">
          <Link to="/home">← Back to feed</Link>
        </p>
      </div>
    </div>
  );
}
