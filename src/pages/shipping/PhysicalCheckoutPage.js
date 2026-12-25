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
  const [sizeCode, setSizeCode] = useState('');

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
        toast.error('Could not load Drop');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [dropId]);

  const getQuote = useCallback(async () => {
    if (!address.fullName || !address.phone || !address.state || !address.city || !address.street) {
      toast.error('Fill in your full delivery address');
      return;
    }
    setQuoting(true);
    setQuotes([]);
    setSelectedQuoteId('');
    try {
      const res = await fetch(buildApiUrl('/shipping/quotes'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('kre8_token')}`,
        },
        body: JSON.stringify({ dropId, address }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.message || data.error || 'Quote failed');
      setQuotes(data.quotes || []);
      setQuoteNote(data.note || '');
      setSizeCode(data.sizeCode || '');
      if (data.quotes && data.quotes[0]) setSelectedQuoteId(data.quotes[0].id);
    } catch (e) {
      toast.error(e.message || 'Could not get delivery quote');
    } finally {
      setQuoting(false);
    }
  }, [address, dropId]);

  const selectedQuote = quotes.find((q) => q.id === selectedQuoteId);
  const artworkKobo = drop && drop.physicalPrice != null ? Number(drop.physicalPrice) : 0;
  const digitalKobo = includeDigital && drop && drop.price > 0 ? Number(drop.price) : 0;
  const shippingKobo = selectedQuote ? selectedQuote.feeKobo : 0;
  const totalKobo = artworkKobo + digitalKobo + shippingKobo;

  const placeOrder = async () => {
    if (!selectedQuoteId) {
      toast.error('Select a delivery option');
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch(buildApiUrl('/shipping/orders'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('kre8_token')}`,
        },
        body: JSON.stringify({
          dropId,
          quoteId: selectedQuoteId,
          includeDigital,
          idempotencyKey: 'phys-' + dropId + '-' + selectedQuoteId + '-' + Date.now(),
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
          Size is set by the creator{sizeCode ? ` (${sizeCode})` : ''}. You pay print + delivery on Paystack.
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
                inputMode="tel"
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
              Street / area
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
            <button type="button" className="drops-btn drops-btn-primary" disabled={quoting} onClick={getQuote}>
              {quoting ? 'Getting quote…' : 'Get delivery price'}
            </button>
          </div>
        </section>

        {drop.price > 0 ? (
          <label style={{ display: 'flex', gap: 8, alignItems: 'center', marginTop: 16 }}>
            <input type="checkbox" checked={includeDigital} onChange={(e) => setIncludeDigital(e.target.checked)} />
            Also unlock digital access ({formatNaira(drop.price)})
          </label>
        ) : null}

        {quotes.length ? (
          <section style={{ marginTop: 16 }}>
            <h2 style={{ fontSize: '1rem' }}>2. Delivery</h2>
            {quoteNote ? <p style={{ fontSize: 13, color: '#6b6a66' }}>{quoteNote}</p> : null}
            {quotes.map((q) => (
              <label
                key={q.id}
                style={{
                  display: 'flex',
                  gap: 10,
                  alignItems: 'center',
                  padding: 12,
                  border: '2px solid #1c1c1c',
                  borderRadius: 12,
                  marginBottom: 8,
                  cursor: 'pointer',
                  background: '#fff',
                }}
              >
                <input type="radio" name="quote" checked={selectedQuoteId === q.id} onChange={() => setSelectedQuoteId(q.id)} />
                <span style={{ flex: 1 }}>
                  <strong>{q.serviceName}</strong>
                  {q.etaText ? <span style={{ display: 'block', fontSize: 12, color: '#6b6a66' }}>{q.etaText}</span> : null}
                </span>
                <strong>{formatNaira(q.feeKobo)}</strong>
              </label>
            ))}
          </section>
        ) : null}

        {selectedQuote ? (
          <section style={{ marginTop: 16, padding: 16, border: '3px solid #1c1c1c', borderRadius: 16, background: '#f4f1ec' }}>
            <h2 style={{ marginTop: 0, fontSize: '1rem' }}>3. Order summary</h2>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
              <span>Framed print ({sizeCode || 'fixed size'})</span>
              <span>{formatNaira(artworkKobo)}</span>
            </div>
            {digitalKobo > 0 ? (
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                <span>Digital unlock</span>
                <span>{formatNaira(digitalKobo)}</span>
              </div>
            ) : null}
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>Delivery</span>
              <span>{formatNaira(shippingKobo)}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 8, fontWeight: 800, fontSize: '1.1rem' }}>
              <span>Total</span>
              <span>{formatNaira(totalKobo)}</span>
            </div>
            <button type="button" className="drops-btn drops-btn-primary" style={{ width: '100%', marginTop: 14 }} disabled={submitting} onClick={placeOrder}>
              {submitting ? 'Redirecting to Paystack…' : 'Pay with Paystack'}
            </button>
            <p style={{ fontSize: 12, color: '#6b6a66' }}>
              You will pay this total on Paystack. Delivery quotes last 30 minutes.
            </p>
          </section>
        ) : null}

        {order ? (
          <section style={{ marginTop: 16, padding: 16, border: '3px solid #24844f', borderRadius: 16 }}>
            <h2 style={{ marginTop: 0 }}>Order {order.orderNumber}</h2>
            <p>Opening Paystack…</p>
          </section>
        ) : null}
      </div>
    </div>
  );
}
