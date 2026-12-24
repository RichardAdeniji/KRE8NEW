import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { useNavigate, useParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import { buildApiUrl } from '../../utils/api';
import { formatNaira } from '../../utils/money';

function readFixedSize(drop) {
  if (!drop) return null;
  try {
    const raw = drop.physicalSizeCodes;
    const arr = typeof raw === 'string' ? JSON.parse(raw) : raw;
    if (Array.isArray(arr) && arr[0]) return String(arr[0]).toUpperCase();
  } catch (e) {}
  return null;
}

/** Physical checkout — print size is fixed by the seller on the Drop. */
export default function PhysicalCheckoutPage() {
  const { dropId } = useParams();
  const navigate = useNavigate();
  const [drop, setDrop] = useState(null);
  const [address, setAddress] = useState({
    fullName: '', phone: '', state: '', city: '', street: '', landmark: '',
  });
  const [quotes, setQuotes] = useState([]);
  const [quoteNote, setQuoteNote] = useState('');
  const [selectedQuoteId, setSelectedQuoteId] = useState('');
  const [artworkKobo, setArtworkKobo] = useState(0);
  const [includeDigital, setIncludeDigital] = useState(true);
  const [loading, setLoading] = useState(true);
  const [quoting, setQuoting] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [order, setOrder] = useState(null);

  const token = () => localStorage.getItem('kre8_token');
  const sizeCode = useMemo(() => readFixedSize(drop), [drop]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        const res = await fetch(buildApiUrl('/drops/' + dropId), {
          headers: { Authorization: 'Bearer ' + token() },
        });
        const json = await res.json();
        if (!cancelled) setDrop(json.drop || json.data || null);
      } catch (e) {
        toast.error('Could not load checkout');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [dropId]);

  const requestQuote = useCallback(async () => {
    if (!sizeCode) {
      toast.error('This print has no size set by the seller');
      return;
    }
    setQuoting(true);
    setQuotes([]);
    setSelectedQuoteId('');
    try {
      const res = await fetch(buildApiUrl('/shipping/quotes'), {
        method: 'POST',
        headers: { Authorization: 'Bearer ' + token(), 'Content-Type': 'application/json' },
        body: JSON.stringify({ dropId, sizeCode, address }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.message || data.error || 'No delivery options');
      setQuotes(data.quotes || []);
      setQuoteNote(data.note || '');
      setArtworkKobo(data.artworkAmountKobo || 0);
      if (data.quotes && data.quotes[0]) setSelectedQuoteId(data.quotes[0].id);
    } catch (e) {
      toast.error(e.message || 'Quote failed');
    } finally {
      setQuoting(false);
    }
  }, [dropId, sizeCode, address]);

  const selectedQuote = quotes.find((q) => q.id === selectedQuoteId);
  const digitalKobo = includeDigital && drop && drop.price > 0 ? drop.price : 0;
  const shippingKobo = selectedQuote ? selectedQuote.feeKobo : 0;
  const totalKobo = artworkKobo + digitalKobo + shippingKobo;

  const placeOrder = async () => {
    if (!selectedQuoteId) { toast.error('Select a delivery option'); return; }
    setSubmitting(true);
    try {
      const res = await fetch(buildApiUrl('/shipping/orders'), {
        method: 'POST',
        headers: { Authorization: 'Bearer ' + token(), 'Content-Type': 'application/json' },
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
      toast.success('Order created — Paystack step next');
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
  if (!drop.physicalEnabled) {
    return (
      <div className="drops-container" style={{ padding: 24 }}>
        <h1>Physical delivery not available</h1>
        <button type="button" className="drops-btn drops-btn-primary" onClick={() => navigate('/home')}>Back to feed</button>
      </div>
    );
  }

  return (
    <div className="drops-container drops-container--form" style={{ maxWidth: 560, margin: '0 auto', padding: '24px 16px 48px' }}>
      <Helmet><title>Checkout — framed print</title></Helmet>
      <h1 style={{ fontFamily: "'Bricolage Grotesque', Georgia, sans-serif" }}>Physical checkout</h1>
      <p style={{ color: '#6b6a66' }}>
        Framed print of <strong>{drop.title}</strong>, shipped from Abuja.
      </p>

      <section style={{ marginTop: 20, padding: 16, border: '3px solid #1c1c1c', borderRadius: 16, background: '#fff', boxShadow: '4px 4px 0 rgba(36,132,79,0.18)' }}>
        <h2 style={{ marginTop: 0, fontSize: '1rem' }}>What you&apos;re getting</h2>
        <ul style={{ margin: 0, paddingLeft: 18 }}>
          <li>
            1× framed print — <strong>{sizeCode || 'size TBC'}</strong>
            <span style={{ display: 'block', fontSize: 12, color: '#6b6a66' }}>
              Size is set by the creator for this piece
            </span>
          </li>
          {includeDigital && drop.price > 0 ? <li>Digital unlock of this Drop</li> : null}
          <li>Delivery within Nigeria</li>
        </ul>
        {drop.price > 0 ? (
          <label style={{ display: 'flex', gap: 8, marginTop: 12, alignItems: 'center' }}>
            <input type="checkbox" checked={includeDigital} onChange={(e) => setIncludeDigital(e.target.checked)} />
            Include paid digital unlock ({formatNaira(drop.price)})
          </label>
        ) : null}
      </section>

      <section style={{ marginTop: 16, display: 'grid', gap: 10 }}>
        <h2 style={{ fontSize: '1rem', margin: 0 }}>Delivery address</h2>
        {[
          ['fullName', 'Full name'],
          ['phone', 'Phone'],
          ['state', 'State'],
          ['city', 'City / LGA'],
          ['street', 'Street address'],
          ['landmark', 'Landmark (recommended)'],
        ].map(([field, label]) => (
          <label key={field} style={{ display: 'grid', gap: 4, fontSize: 13, fontWeight: 600 }}>
            {label}
            <input
              value={address[field] || ''}
              onChange={(e) => setAddress((a) => ({ ...a, [field]: e.target.value }))}
              style={{ padding: 10, border: '2px solid #1c1c1c', borderRadius: 10 }}
            />
          </label>
        ))}
        <button type="button" className="drops-btn drops-btn-primary" disabled={quoting || !sizeCode} onClick={requestQuote}>
          {quoting ? 'Getting delivery options…' : 'Get delivery cost'}
        </button>
      </section>

      {quotes.length ? (
        <section style={{ marginTop: 16 }}>
          <h2 style={{ fontSize: '1rem' }}>Delivery options</h2>
          {quoteNote ? <p style={{ fontSize: 13, color: '#6b6a66' }}>{quoteNote}</p> : null}
          {quotes.map((q) => (
            <label
              key={q.id}
              style={{
                display: 'flex',
                gap: 10,
                alignItems: 'center',
                padding: 12,
                border: selectedQuoteId === q.id ? '3px solid #24844f' : '2px solid #1c1c1c',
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
          <h2 style={{ marginTop: 0, fontSize: '1rem' }}>Order summary</h2>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
            <span>Framed print ({sizeCode})</span>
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
            {submitting ? 'Creating order…' : 'Confirm order'}
          </button>
          <p style={{ fontSize: 12, color: '#6b6a66' }}>Paystack for this total is next. Quotes last 30 minutes.</p>
        </section>
      ) : null}

      {order ? (
        <section style={{ marginTop: 16, padding: 16, border: '3px solid #24844f', borderRadius: 16 }}>
          <h2 style={{ marginTop: 0 }}>Order {order.orderNumber}</h2>
          <p>Status: {order.status}</p>
          <p>Size: {order.sizeCode}</p>
          <p>Total: {formatNaira(order.totalKobo)}</p>
        </section>
      ) : null}
    </div>
  );
}
