import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { toast } from 'react-toastify';
import { useUser } from '../../context/UserContext';
import { buildApiUrl } from '../../utils/api';
import { formatNaira } from '../../utils/money';
import { loginPath } from '../../utils/authRedirect';
import '../drops/drops-shared.css';

const NIGERIA_STATES = [
  'Abia', 'Adamawa', 'Akwa Ibom', 'Anambra', 'Bauchi', 'Bayelsa', 'Benue', 'Borno',
  'Cross River', 'Delta', 'Ebonyi', 'Edo', 'Ekiti', 'Enugu', 'FCT', 'Gombe', 'Imo',
  'Jigawa', 'Kaduna', 'Kano', 'Katsina', 'Kebbi', 'Kogi', 'Kwara', 'Lagos', 'Nasarawa',
  'Niger', 'Ogun', 'Ondo', 'Osun', 'Oyo', 'Plateau', 'Rivers', 'Sokoto', 'Taraba',
  'Yobe', 'Zamfara',
];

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
  const [includeDigital, setIncludeDigital] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [quoting, setQuoting] = useState(false);
  const [order, setOrder] = useState(null);

  useEffect(() => {
    if (authLoading) return;
    if (!isAuthenticated) {
      navigate(loginPath(`/checkout/physical/${dropId}`));
    }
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
          if (!data.drop.physicalEnabled) {
            toast.error('This Drop does not offer physical delivery');
          }
        }
      } catch (e) {
        if (!cancelled) toast.error('Could not load Drop');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [dropId]);

  const selectedQuote = quotes.find((q) => q.id === selectedQuoteId) || quotes[0];

  const requestQuote = useCallback(async () => {
    if (!address.fullName || !address.phone || !address.state || !address.city || !address.street) {
      toast.error('Fill in name, phone, state, city and street');
      return;
    }
    setQuoting(true);
    try {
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
        throw new Error(data.message || data.error || 'Could not get delivery quote');
      }
      setQuotes(data.quotes || []);
      setSelectedQuoteId((data.quotes && data.quotes[0] && data.quotes[0].id) || '');
      setQuoteNote(data.note || '');
      toast.success('Delivery quote ready');
    } catch (e) {
      toast.error(e.message || 'Quote failed');
      setQuotes([]);
    } finally {
      setQuoting(false);
    }
  }, [address, dropId]);

  const pay = async () => {
    if (!selectedQuoteId && !(quotes[0] && quotes[0].id)) {
      toast.error('Get a delivery quote first');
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
          includeDigital,
          idempotencyKey: 'phys-' + dropId + '-' + qid + '-' + Date.now(),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.message || data.error || 'Could not create order');
      setOrder(data.order);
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
      toast.error(e.message || 'Order failed');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <div className="drops-container" style={{ padding: 24 }}>Loading checkout…</div>;
  if (!drop) {
    return (
      <div className="drops-container" style={{ padding: 24 }}>
        <p>Drop not found.</p>
        <button type="button" className="drops-btn" onClick={() => navigate(-1)}>Back</button>
      </div>
    );
  }

  const printPrice = drop.physicalPrice != null ? drop.physicalPrice : 0;
  const digitalPrice = includeDigital && drop.price > 0 ? drop.price : 0;
  const shipFee = selectedQuote ? selectedQuote.feeKobo : 0;
  const total = printPrice + digitalPrice + shipFee;

  return (
    <div className="drops-page">
      <Helmet>
        <title>Order framed print — {drop.title}</title>
      </Helmet>
      <div className="drops-container drops-container--form" style={{ maxWidth: 560, padding: 20 }}>
        <h1 className="drops-headline" style={{ fontSize: '1.5rem' }}>
          Order framed print
        </h1>
        <p className="drops-lead">{drop.title}</p>
        <p style={{ fontSize: 14, color: '#6b6a66' }}>
          Print size is as the creator described. You pay for the framed print + delivery on Paystack.
        </p>

        <section style={{ marginTop: 16 }}>
          <h2 style={{ fontSize: '1rem' }}>1. Delivery address</h2>
          <div className="drops-form">
            <label>
              Full name
              <input
                value={address.fullName}
                onChange={(e) => setAddress((a) => ({ ...a, fullName: e.target.value }))}
              />
            </label>
            <label>
              Phone
              <input
                value={address.phone}
                onChange={(e) => setAddress((a) => ({ ...a, phone: e.target.value }))}
              />
            </label>
            <label>
              State
              <select
                value={address.state}
                onChange={(e) => setAddress((a) => ({ ...a, state: e.target.value }))}
              >
                {NIGERIA_STATES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </label>
            <label>
              City
              <input
                value={address.city}
                onChange={(e) => setAddress((a) => ({ ...a, city: e.target.value }))}
              />
            </label>
            <label>
              Street / address
              <input
                value={address.street}
                onChange={(e) => setAddress((a) => ({ ...a, street: e.target.value }))}
              />
            </label>
            <label>
              Landmark (optional)
              <input
                value={address.landmark}
                onChange={(e) => setAddress((a) => ({ ...a, landmark: e.target.value }))}
              />
            </label>
          </div>
          <button
            type="button"
            className="drops-btn drops-btn-primary"
            style={{ marginTop: 12 }}
            disabled={quoting || !drop.physicalEnabled}
            onClick={requestQuote}
          >
            {quoting ? 'Getting quote…' : 'Get delivery quote'}
          </button>
        </section>

        {quotes.length > 0 ? (
          <section style={{ marginTop: 20 }}>
            <h2 style={{ fontSize: '1rem' }}>2. Delivery</h2>
            {quotes.map((q) => (
              <label key={q.id} style={{ display: 'flex', gap: 10, alignItems: 'center', marginBottom: 8 }}>
                <input
                  type="radio"
                  name="quote"
                  checked={selectedQuoteId === q.id}
                  onChange={() => setSelectedQuoteId(q.id)}
                />
                <span>
                  {q.serviceName} — {formatNaira(q.feeKobo)}
                  {q.etaText ? ` · ${q.etaText}` : ''}
                </span>
              </label>
            ))}
            {quoteNote ? <p style={{ fontSize: 13, color: '#6b6a66' }}>{quoteNote}</p> : null}
          </section>
        ) : null}

        <section style={{ marginTop: 20 }}>
          <h2 style={{ fontSize: '1rem' }}>3. Order summary</h2>
          <ul style={{ listStyle: 'none', padding: 0, fontSize: 15 }}>
            <li style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
              <span>Framed print</span>
              <strong>{formatNaira(printPrice)}</strong>
            </li>
            {drop.price > 0 ? (
              <li style={{ marginBottom: 6 }}>
                <label style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  <input
                    type="checkbox"
                    checked={includeDigital}
                    onChange={(e) => setIncludeDigital(e.target.checked)}
                  />
                  Also unlock digital ({formatNaira(drop.price)})
                </label>
              </li>
            ) : null}
            <li style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
              <span>Delivery</span>
              <strong>{selectedQuote ? formatNaira(shipFee) : '—'}</strong>
            </li>
            <li style={{ display: 'flex', justifyContent: 'space-between', borderTop: '2px solid #1c1c1c', paddingTop: 8, marginTop: 8 }}>
              <span>Total</span>
              <strong>{selectedQuote ? formatNaira(total) : '—'}</strong>
            </li>
          </ul>
          <button
            type="button"
            className="drops-btn drops-btn-primary"
            style={{ marginTop: 12, width: '100%' }}
            disabled={submitting || !selectedQuote}
            onClick={pay}
          >
            {submitting ? 'Redirecting to Paystack…' : 'Pay with Paystack'}
          </button>
        </section>
      </div>
    </div>
  );
}
