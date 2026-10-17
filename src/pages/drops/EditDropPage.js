import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { toast } from 'react-toastify';
import Navbar from '../../components/Navbar';
import { useUser } from '../../context/UserContext';
import { buildApiUrl } from '../../utils/api';
import { fetchDrop } from '../../utils/dropsApi';
import { formatNaira, nairaToKobo } from '../../utils/money';
import { loginPath } from '../../utils/authRedirect';
import {
  DROP_CATEGORY_PRESETS,
  DROP_CATEGORY_OTHER,
  CATEGORY_EXTRA_FIELDS,
  resolveDropCategory,
  splitDropCategory,
} from '../../constants/dropCategories';
import './drops-shared.css';

const EditDropPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated, loading: authLoading, user } = useUser();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    title: '',
    description: '',
    categoryPreset: DROP_CATEGORY_PRESETS[0],
    customCategory: '',
    priceNaira: '',
    saleEndsAt: '',
  });
  const [extras, setExtras] = useState({});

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
          navigate('/my-drops');
          return;
        }
        const d = data.drop;
        if (user && d.creatorId && d.creatorId !== user.id && d.creator?.id !== user.id) {
          toast.error('Not your Drop');
          navigate('/my-drops');
          return;
        }
        if (!['draft', 'scheduled'].includes(d.status)) {
          toast.info('Only draft or scheduled Drops can be fully edited');
        }
        const { preset, customOther } = splitDropCategory(d.category);
        setForm({
          title: d.title || '',
          description: d.description || '',
          categoryPreset: preset,
          customCategory: customOther,
          priceNaira: String((d.price || 0) / 100),
          saleEndsAt: d.saleEndsAt
            ? new Date(d.saleEndsAt).toISOString().slice(0, 16)
            : '',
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
  const updateExtra = (k, v) => setExtras((e) => ({ ...e, [k]: v }));

  const extraFields = useMemo(
    () => CATEGORY_EXTRA_FIELDS[form.categoryPreset] || [],
    [form.categoryPreset]
  );

  const handleSave = async () => {
    if (form.categoryPreset === DROP_CATEGORY_OTHER && !form.customCategory.trim()) {
      toast.error('Write your custom category');
      return;
    }
    setSaving(true);
    try {
      const category = resolveDropCategory(form.categoryPreset, form.customCategory);
      const res = await fetch(buildApiUrl(`/drops/${id}`), {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('kre8_token')}`,
        },
        body: JSON.stringify({
          title: form.title.trim(),
          description: form.description.trim(),
          category,
          price: Number(form.priceNaira),
          saleEndsAt: form.saleEndsAt || null,
        }),
      });
      const data = await res.json();
      if (!data.success) {
        toast.error(data.error || data.message || 'Save failed');
        return;
      }
      toast.success('Drop updated');
      navigate('/my-drops');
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
        <Navbar />
        <div className="drops-container drops-empty">Loading…</div>
      </div>
    );
  }

  return (
    <div className="drops-page">
      <Helmet>
        <title>Edit Drop</title>
      </Helmet>
      <Navbar />
      <div className="drops-container" style={{ maxWidth: 560 }}>
        <Link to="/my-drops" className="drops-back">
          ← My Drops
        </Link>
        <div className="drops-kicker">
          <div className="drops-kicker-rule" />
          <span className="drops-kicker-text">Edit</span>
        </div>
        <h1 className="drops-headline">Update Drop</h1>
        <p className="drops-lead">Price changes only affect new buyers.</p>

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
            Category
            <select
              value={form.categoryPreset}
              onChange={(e) => {
                update('categoryPreset', e.target.value);
                setExtras({});
              }}
            >
              {DROP_CATEGORY_PRESETS.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
              <option value={DROP_CATEGORY_OTHER}>Other</option>
            </select>
          </label>
          {form.categoryPreset === DROP_CATEGORY_OTHER && (
            <label>
              Your category
              <input
                value={form.customCategory}
                onChange={(e) => update('customCategory', e.target.value)}
                placeholder="Type a category…"
                maxLength={80}
              />
            </label>
          )}
          {extraFields.map((f) => (
            <label key={f.key}>
              {f.label}
              <input
                value={extras[f.key] || ''}
                onChange={(e) => updateExtra(f.key, e.target.value)}
                placeholder={f.placeholder}
                maxLength={120}
              />
            </label>
          ))}
          <label>
            Price (₦)
            <input
              type="number"
              min="0"
              value={form.priceNaira}
              onChange={(e) => update('priceNaira', e.target.value)}
            />
            {form.priceNaira !== '' && (
              <span style={{ fontSize: '0.8rem', color: 'var(--color-leaf)' }}>
                Lists at {formatNaira(nairaToKobo(form.priceNaira))}
              </span>
            )}
          </label>
          <label>
            Sale ends
            <input
              type="datetime-local"
              value={form.saleEndsAt}
              onChange={(e) => update('saleEndsAt', e.target.value)}
            />
          </label>
          <div className="drops-form-actions">
            <Link to="/my-drops" className="drops-btn drops-btn-secondary drops-btn-sm">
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
