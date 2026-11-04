import React, { useEffect, useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { toast } from 'react-toastify';
import { useUser } from '../../context/UserContext';
import { buildApiUrl } from '../../utils/api';
import { fetchDrop } from '../../utils/dropsApi';
import { formatNaira, nairaToKobo } from '../../utils/money';
import { loginPath } from '../../utils/authRedirect';
import './drops-shared.css';

const EditDropPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated, loading: authLoading, user } = useUser();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState('');
  const [form, setForm] = useState({
    title: '',
    description: '',
    priceNaira: '',
  });

  useEffect(() => {
    if (authLoading) return;
    if (!isAuthenticated) {
      navigate(loginPath(`/drops/${id}/edit`));
      return;
    }

    (async () => {
      setLoading(true);
      try {
        const data = await fetchDrop(id);
        if (!data.success || !data.drop) {
          toast.error('Drop not found');
          navigate('/profile');
          return;
        }
        const d = data.drop;
        if (user && d.creatorId && d.creatorId !== user.id && d.creator?.id !== user.id) {
          toast.error('Not your Drop');
          navigate('/profile');
          return;
        }
        if (d.status === 'removed') {
          toast.error('Removed Drops cannot be edited');
          navigate('/profile');
          return;
        }
        setStatus(d.status || '');
        const naira = (d.price || 0) / 100;
        setForm({
          title: d.title || '',
          description: d.description || '',
          priceNaira: naira > 0 ? String(naira) : '',
        });
      } catch (e) {
        console.error(e);
        toast.error('Failed to load Drop');
      } finally {
        setLoading(false);
      }
    })();
  }, [id, authLoading, isAuthenticated, navigate, user]);

  const update = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const resolvedPriceNaira =
    form.priceNaira === '' || form.priceNaira === null
      ? 0
      : Math.max(0, Number(form.priceNaira) || 0);

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await fetch(buildApiUrl(`/drops/${id}`), {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('kre8_token')}`,
        },
        body: JSON.stringify({
          title: form.title.trim(),
          description: form.description.trim(),
          price: resolvedPriceNaira,
          saleEndsAt: null,
        }),
      });
      const data = await res.json();
      if (!data.success) {
        toast.error(data.error || data.message || 'Save failed');
        return;
      }
      toast.success('Drop updated');
      navigate('/profile');
    } catch (e) {
      console.error(e);
      toast.error('Save failed');
    } finally {
      setSaving(false);
    }
  };

  if (authLoading || loading) {
    return (
      <div className="drops-page">
        <div className="drops-container drops-empty">Loading…</div>
      </div>
    );
  }

  return (
    <div className="drops-page">
      <Helmet>
        <title>Edit Drop</title>
      </Helmet>
      <div className="drops-container drops-container--form">
        <Link to="/profile" className="drops-back">
          ← Profile
        </Link>
        <h1 className="drops-headline">Update Drop</h1>
        <p className="drops-lead">
          Status: {status || '—'}. Price changes apply to new buyers only. Leave price blank for Free.
        </p>

        <div className="drops-form">
          <label>
            Title
            <input value={form.title} onChange={(e) => update('title', e.target.value)} />
          </label>
          <label>
            Description
            <textarea
              rows={5}
              value={form.description}
              onChange={(e) => update('description', e.target.value)}
            />
          </label>
          <label>
            Price (₦) — leave blank for Free
            <input
              type="number"
              min="0"
              value={form.priceNaira}
              onChange={(e) => update('priceNaira', e.target.value)}
              placeholder="Free if empty"
            />
            <span style={{ fontSize: '0.8rem', color: 'var(--color-leaf)' }}>
              Lists as {formatNaira(nairaToKobo(resolvedPriceNaira))}
            </span>
          </label>
          <div className="drops-form-actions">
            <Link to="/profile" className="drops-btn drops-btn-secondary drops-btn-sm">
              Cancel
            </Link>
            <button
              type="button"
              className="drops-btn drops-btn-primary drops-btn-sm"
              disabled={saving}
              onClick={handleSave}
            >
              {saving ? 'Saving…' : 'Save changes'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default EditDropPage;
