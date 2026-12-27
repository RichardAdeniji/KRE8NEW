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

/** Physical framed-print: address → total → save address → Paystack */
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
  const [step, setStep] = useState('address');
  const [quoting, setQuoting] = useState(false);
  const [submitting, setSubmitting] = useState(false);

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
    return () => { cancelled = true; };
  }, [dropId]);

  const selectedQuote = quotes.find((q) => q.id === selectedQuoteId) || quotes[0];
  const printPrice = drop && drop.physicalPrice != null ? Number(drop.physicalPrice) : 0;
  const digitalPrice = includeDigital && drop && Number(drop.price) > 0 ? Number(drop.price) : 0;
  const shipFee = selectedQuote ? Number(selectedQuote.feeKobo) : 0;
  const total = printPrice + digitalPrice + shipFee;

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
          includeDigital,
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
      <div className="drops-page" aria-busy="true">
        <div className="drops-container" style={{ padding: 24 }}>
          <h1 className="drops-headline" style={{ fontSize: '1.5rem' }}>Checkout</h1>
          <p className="drops-lead">Loading…</p>
        </div>
      </div>
    );
  }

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
        <p>This Drop is not set up for framed print delivery.</p>
        <button type="button" className="drops-btn" onClick={() => navigate(-1)}>Back</button>
      </div>
    );
  }

  return (
    <div className="drops-page">
      <Helmet>
        <title>Checkout — {drop.title}</title>
      </Helmet>
      <div className="drops-container drops-container--form" style={{ maxWidth: 560, padding: 20 }}>
        <h1 className="drops-headline" style={{ fontSize: '1.5rem' }}>Framed print checkout</h1>
        <p className="drops-lead">{drop.title}</p>
        <p style={{ fontSize: 14, color: '#6b6a66', lineHeight: 1.45 }}>
          Pay the framed print price the creator set, plus delivery. Size/frame details are in the Drop description.
          After you pay, we use your saved address for dispatch.
        </p>

        {step === 'address' ? (
          <section style={{ marginTop: 16 }}>
            <h2 style={{ fontSize: '1rem' }}>1. Delivery address</h2>
            <div className="drops-form">
              <label>Full name<input value={address.fullName} onChange={(e) => setAddress((a) => ({ ...a, fullName: e.target.value }))} autoComplete="name" /></label>
              <label>Phone<input value={address.phone} onChange={(e) => setAddress((a) => ({ ...a, phone: e.target.value }))} autoComplete="tel" /></label>
              <label>State<select value={address.state} onChange={(e) => setAddress((a) => ({ ...a, state: e.target.value }))}>{NIGERIA_STATES.map((s) => (<option key={s} value={s}>{s}</option>))}</select></label>
              <label>City<input value={address.city} onChange={(e) => setAddress((a) => ({ ...a, city: e.target.value }))} /></label>
              <label>Street / address<input value={address.street} onChange={(e) => setAddress((a) => ({ ...a, street: e.target.value }))} /></label>
              <label>Landmark (optional)<input value={address.landmark} onChange={(e) => setAddress((a) => ({ ...a, landmark: e.target.value }))} /></label>
            </div>
            <button type="button" className="drops-btn drops-btn-primary" style={{ marginTop: 16, width: '100%' }} disabled={quoting} aria-busy={quoting ? 'true' : undefined} onClick={continueToSummary}>
              {quoting ? 'Saving address & getting total…' : 'Continue to total'}
            </button>
          </section>
        ) : (
          <section style={{ marginTop: 16 }}>
            <h2 style={{ fontSize: '1rem' }}>2. Order total</h2>
            <p style={{ fontSize: 13, color: '#6b6a66' }}>
              Delivering to {address.fullName}, {address.street}, {address.city}, {address.state}
              {address.phone ? ` · ${address.phone}` : ''}
            </p>
            <ul style={{ listStyle: 'none', padding: 0, fontSize: 15, margin: '12px 0' }}>
              <li style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                <span>Framed print</span><strong>{formatNaira(printPrice)}</strong>
              </li>
              <li style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                <span>Delivery ({selectedQuote ? selectedQuote.serviceName : '—'})</span>
                <strong>{selectedQuote ? formatNaira(shipFee) : '—'}</strong>
              </li>
              {Number(drop.price) > 0 ? (
                <li style={{ marginBottom: 8 }}>
                  <label style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                    <input type="checkbox" checked={includeDigital} onChange={(e) => setIncludeDigital(e.target.checked)} />
                    Also unlock digital ({formatNaira(drop.price)})
                  </label>
                </li>
              ) : null}
              <li style={{ display: 'flex', justifyContent: 'space-between', borderTop: '2px solid #1c1c1c', paddingTop: 10, marginTop: 8, fontSize: 17 }}>
                <span>Total</span><strong>{formatNaira(total)}</strong>
              </li>
            </ul>
            {quoteNote ? <p style={{ fontSize: 12, color: '#6b6a66' }}>{quoteNote}</p> : null}
            <div style={{ display: 'flex', gap: 10, marginTop: 12 }}>
              <button type="button" className="drops-btn drops-btn-secondary" onClick={() => setStep('address')} disabled={submitting}>Edit address</button>
              <button type="button" className="drops-btn drops-btn-primary" style={{ flex: 1 }} disabled={submitting || !selectedQuote} aria-busy={submitting ? 'true' : undefined} onClick={pay}>
                {submitting ? 'Opening Paystack…' : `Pay ${formatNaira(total)} with Paystack`}
              </button>
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
