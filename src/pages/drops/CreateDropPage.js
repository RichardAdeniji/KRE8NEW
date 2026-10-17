import React, { useMemo, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { toast } from 'react-toastify';
import Navbar from '../../components/Navbar';
import { useUser } from '../../context/UserContext';
import { buildApiUrl } from '../../utils/api';
import { loginPath } from '../../utils/authRedirect';
import { nairaToKobo, formatNaira } from '../../utils/money';
import {
  DROP_CATEGORY_PRESETS,
  DROP_CATEGORY_OTHER,
  CATEGORY_EXTRA_FIELDS,
  resolveDropCategory,
  appendCategoryExtras,
} from '../../constants/dropCategories';
import './drops-shared.css';

const CreateDropPage = () => {
  const navigate = useNavigate();
  const { isAuthenticated, loading: authLoading } = useUser();
  const [submitting, setSubmitting] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [createdId, setCreatedId] = useState(null);
  const [form, setForm] = useState({
    title: '',
    description: '',
    categoryPreset: DROP_CATEGORY_PRESETS[0],
    customCategory: '',
    priceNaira: '',
    saleEndsAt: '',
    rightsConfirmed: false,
  });
  const [extras, setExtras] = useState({});
  const [contentFile, setContentFile] = useState(null);
  const [coverFile, setCoverFile] = useState(null);

  React.useEffect(() => {
    if (authLoading) return;
    if (!isAuthenticated) navigate(loginPath('/drops/create'));
  }, [authLoading, isAuthenticated, navigate]);

  const update = (key, val) => setForm((f) => ({ ...f, [key]: val }));
  const updateExtra = (key, val) => setExtras((e) => ({ ...e, [key]: val }));

  const extraFields = useMemo(
    () => CATEGORY_EXTRA_FIELDS[form.categoryPreset] || [],
    [form.categoryPreset]
  );

  const createDraft = async () => {
    if (!form.title.trim() || !form.description.trim()) {
      toast.error('Title and description are required');
      return null;
    }
    if (form.categoryPreset === DROP_CATEGORY_OTHER && !form.customCategory.trim()) {
      toast.error('Write your custom category');
      return null;
    }
    if (!form.priceNaira || Number(form.priceNaira) < 0) {
      toast.error('Enter a valid price in naira');
      return null;
    }
    if (!form.rightsConfirmed) {
      toast.error('Confirm you have rights to sell this content');
      return null;
    }

    const category = resolveDropCategory(form.categoryPreset, form.customCategory);
    const description = appendCategoryExtras(
      form.description.trim(),
      form.categoryPreset,
      extras
    );

    const body = {
      title: form.title.trim(),
      description,
      category,
      price: Number(form.priceNaira),
      rightsConfirmed: true,
      saleEndsAt: form.saleEndsAt || null,
    };

    const res = await fetch(buildApiUrl('/drops'), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${localStorage.getItem('kre8_token')}`,
      },
      body: JSON.stringify(body),
    });
    const data = await res.json();
    if (!data.success) {
      toast.error(data.error || data.message || 'Could not create Drop');
      return null;
    }
    return data.drop;
  };

  const uploadAsset = async (dropId, file, assetType) => {
    const fd = new FormData();
    fd.append('file', file);
    fd.append('assetType', assetType);
    const res = await fetch(buildApiUrl(`/drops/${dropId}/assets`), {
      method: 'POST',
      headers: { Authorization: `Bearer ${localStorage.getItem('kre8_token')}` },
      body: fd,
    });
    return res.json();
  };

  const handleSubmit = async (publishAfter) => {
    setSubmitting(true);
    try {
      let dropId = createdId;
      if (!dropId) {
        const drop = await createDraft();
        if (!drop) return;
        dropId = drop.id;
        setCreatedId(dropId);
      }

      setUploading(true);
      if (coverFile) {
        const up = await uploadAsset(dropId, coverFile, 'cover');
        if (!up.success) toast.warn(up.message || 'Cover upload failed');
      }
      if (contentFile) {
        const up = await uploadAsset(dropId, contentFile, 'content');
        if (!up.success) {
          toast.error(up.message || 'Content upload failed');
          return;
        }
      } else if (publishAfter) {
        toast.error('Add a content file before publishing');
        return;
      }
      setUploading(false);

      if (publishAfter) {
        const res = await fetch(buildApiUrl(`/drops/${dropId}/publish`), {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${localStorage.getItem('kre8_token')}`,
          },
        });
        const data = await res.json();
        if (!data.success) {
          toast.error(data.error || data.message || 'Publish failed');
          navigate('/my-drops');
          return;
        }
        toast.success('Drop is live');
        navigate(`/drops/${data.drop.slug || data.drop.id}`);
      } else {
        toast.success('Draft saved');
        navigate('/my-drops');
      }
    } catch (err) {
      console.error(err);
      toast.error('Something went wrong');
    } finally {
      setSubmitting(false);
      setUploading(false);
    }
  };

  if (authLoading) {
    return (
      <div className="drops-page">
        <Navbar />
        <div className="drops-container drops-empty">Loading…</div>
      </div>
    );
  }

  const pricePreview =
    form.priceNaira !== '' && !Number.isNaN(Number(form.priceNaira))
      ? formatNaira(nairaToKobo(form.priceNaira))
      : null;

  return (
    <div className="drops-page">
      <Helmet>
        <title>Create Drop</title>
      </Helmet>
      <Navbar />
      <div className="drops-container" style={{ maxWidth: 560 }}>
        <Link to="/my-drops" className="drops-back">
          ← My Drops
        </Link>
        <div className="drops-kicker">
          <div className="drops-kicker-rule" />
          <span className="drops-kicker-text">Creator</span>
        </div>
        <h1 className="drops-headline">
          Create a <span className="drops-headline-highlight">Drop</span>
        </h1>
        <p className="drops-lead">
          Sell a limited digital product. Cover video loops on the feed; paid Drops teaser-loop the
          first 5 seconds until purchase.
        </p>

        <div className="drops-form">
          <label>
            Title
            <input
              value={form.title}
              onChange={(e) => update('title', e.target.value)}
              placeholder="e.g. Abuja Night LUT Pack"
              maxLength={120}
            />
          </label>

          <label>
            Description
            <textarea
              value={form.description}
              onChange={(e) => update('description', e.target.value)}
              placeholder="What is included, how to use it, licence notes…"
              rows={5}
              maxLength={4000}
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
                required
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
              step="1"
              value={form.priceNaira}
              onChange={(e) => update('priceNaira', e.target.value)}
              placeholder="5000"
            />
            {pricePreview && (
              <span style={{ fontSize: '0.8rem', color: 'var(--color-leaf)' }}>
                You list at {pricePreview} · platform keeps 10%
              </span>
            )}
          </label>

          <label>
            Sale ends (optional)
            <input
              type="datetime-local"
              value={form.saleEndsAt}
              onChange={(e) => update('saleEndsAt', e.target.value)}
            />
          </label>

          <label>
            Cover / preview (image or video)
            <input
              type="file"
              accept="image/*,video/mp4,video/webm,video/quicktime"
              onChange={(e) => setCoverFile(e.target.files?.[0] || null)}
            />
            <span style={{ fontSize: '0.8rem', color: 'var(--color-muted)' }}>
              Video covers loop (muted). Paid drops teaser-loop the first 5 seconds.
            </span>
            {coverFile && (
              <span style={{ fontSize: '0.8rem', color: 'var(--color-leaf)' }}>{coverFile.name}</span>
            )}
          </label>

          <label>
            Content file (required to publish — full file after purchase)
            <input type="file" onChange={(e) => setContentFile(e.target.files?.[0] || null)} />
            {contentFile && (
              <span style={{ fontSize: '0.8rem', color: 'var(--color-leaf)' }}>{contentFile.name}</span>
            )}
          </label>

          <label className="drops-rights">
            <input
              type="checkbox"
              checked={form.rightsConfirmed}
              onChange={(e) => update('rightsConfirmed', e.target.checked)}
            />
            <span>I confirm I have the rights to sell this content on KRE8.</span>
          </label>

          <div className="drops-form-actions">
            <button
              type="button"
              className="drops-btn drops-btn-secondary"
              disabled={submitting || uploading}
              onClick={() => handleSubmit(false)}
            >
              Save draft
            </button>
            <button
              type="button"
              className="drops-btn drops-btn-primary"
              disabled={submitting || uploading}
              onClick={() => handleSubmit(true)}
            >
              {submitting || uploading ? 'Working…' : 'Publish Drop'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CreateDropPage;
