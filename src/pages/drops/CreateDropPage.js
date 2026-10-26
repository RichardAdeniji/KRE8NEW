import React, { useMemo, useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { toast } from 'react-toastify';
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
import { fetchBanks, getSavedBank, saveBank, resolveBankAccount } from '../../utils/walletApi';
import './drops-shared.css';

const CreateDropPage = () => {
  const navigate = useNavigate();
  const { isAuthenticated, loading: authLoading, user } = useUser();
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
  const [photoFiles, setPhotoFiles] = useState([]);
  const [coverFile, setCoverFile] = useState(null);
  
  // Bank account modal state
  const [showBankModal, setShowBankModal] = useState(false);
  const [banks, setBanks] = useState([]);
  const [savedBank, setSavedBank] = useState(null);
  const [bankForm, setBankForm] = useState({
    bankCode: '',
    bankName: '',
    accountNumber: '',
    accountName: '',
  });
  const [bankLoading, setBankLoading] = useState(false);
  const [hasBankAccount, setHasBankAccount] = useState(false);

  React.useEffect(() => {
    if (authLoading) return;
    if (!isAuthenticated) navigate(loginPath('/drops/create'));
  }, [authLoading, isAuthenticated, navigate]);

  // Load banks and check for saved bank account
  useEffect(() => {
    const loadBankInfo = async () => {
      try {
        const [banksRes, bankRes] = await Promise.all([
          fetchBanks(),
          getSavedBank(),
        ]);
        if (banksRes.success) setBanks(banksRes.banks || []);
        if (bankRes.success) {
          setSavedBank(bankRes.bank);
          setHasBankAccount(!!bankRes.bank);
          if (bankRes.bank) {
            setBankForm({
              bankCode: bankRes.bank.bankCode || '',
              bankName: bankRes.bank.bankName || '',
              accountNumber: bankRes.bank.accountNumber || '',
              accountName: bankRes.bank.accountName || '',
            });
          }
        }
      } catch (err) {
        console.error('Failed to load bank info:', err);
      }
    };
    loadBankInfo();
  }, []);

  const update = (key, val) => setForm((f) => ({ ...f, [key]: val }));
  const updateExtra = (key, val) => setExtras((e) => ({ ...e, [key]: val }));

  const extraFields = useMemo(
    () => CATEGORY_EXTRA_FIELDS[form.categoryPreset] || [],
    [form.categoryPreset]
  );

  const resolvedPriceNaira =
    form.priceNaira === '' || form.priceNaira === null
      ? 0
      : Math.max(0, Number(form.priceNaira) || 0);
  const isFree = resolvedPriceNaira === 0;
  const isPhotos = form.categoryPreset === 'Photos';
  const isVideoOrMusic =
    form.categoryPreset === 'Video content' || form.categoryPreset === 'Music';
  const showCoverField = !isFree && !isPhotos;

  const createDraft = async () => {
    if (!form.title.trim() || !form.description.trim()) {
      toast.error('Title and description are required');
      return null;
    }
    if (form.categoryPreset === DROP_CATEGORY_OTHER && !form.customCategory.trim()) {
      toast.error('Write your custom category');
      return null;
    }
    if (form.priceNaira !== '' && Number(form.priceNaira) < 0) {
      toast.error('Price cannot be negative');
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
      price: resolvedPriceNaira,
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

  const uploadAsset = async (dropId, file, assetType, accessLevel) => {
    const fd = new FormData();
    fd.append('file', file);
    fd.append('assetType', assetType);
    if (accessLevel) fd.append('accessLevel', accessLevel);
    const res = await fetch(buildApiUrl(`/drops/${dropId}/assets`), {
      method: 'POST',
      headers: { Authorization: `Bearer ${localStorage.getItem('kre8_token')}` },
      body: fd,
    });
    return res.json();
  };

  const handleSubmit = async (publishAfter) => {
    // Check if user has bank account before publishing first drop
    if (publishAfter && !hasBankAccount) {
      setShowBankModal(true);
      return;
    }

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

      if (isPhotos) {
        const files = photoFiles.length ? photoFiles : contentFile ? [contentFile] : [];
        if (!files.length && publishAfter) {
          toast.error('Add at least one photo before publishing');
          return;
        }
        for (let i = 0; i < files.length; i += 1) {
          const file = files[i];
          if (isFree) {
            const up = await uploadAsset(dropId, file, i === 0 ? 'cover' : 'content', 'public');
            if (!up.success) {
              toast.error(up.message || `Photo ${i + 1} upload failed`);
              return;
            }
          } else if (i === 0) {
            const up = await uploadAsset(dropId, file, 'cover', 'public');
            if (!up.success) {
              toast.error(up.message || 'Cover photo upload failed');
              return;
            }
            const up2 = await uploadAsset(dropId, file, 'content', 'private');
            if (!up2.success) toast.warn(up2.message || 'Could not add first photo to content set');
          } else {
            const up = await uploadAsset(dropId, file, 'content', 'private');
            if (!up.success) {
              toast.error(up.message || `Photo ${i + 1} upload failed`);
              return;
            }
          }
        }
      } else {
        if (showCoverField && coverFile) {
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
        toast.success(isFree ? 'Free Drop is live' : 'Drop is live');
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

  const handleResolveBank = async () => {
    if (!bankForm.bankCode || !bankForm.accountNumber) {
      toast.error('Select a bank and enter account number');
      return;
    }
    setBankLoading(true);
    try {
      const data = await resolveBankAccount(bankForm.accountNumber, bankForm.bankCode);
      if (data.success) {
        setBankForm((f) => ({
          ...f,
          accountNumber: data.accountNumber || f.accountNumber,
          accountName: data.accountName || f.accountName,
        }));
        toast.success(`Account name: ${data.accountName}`);
      } else toast.error(data.error || data.message || 'Could not resolve account');
    } catch {
      toast.error('Resolve failed');
    } finally {
      setBankLoading(false);
    }
  };

  const handleSaveBank = async () => {
    setBankLoading(true);
    try {
      const data = await saveBank(bankForm);
      if (data.success) {
        setSavedBank(data.bank);
        setHasBankAccount(true);
        toast.success('Bank account saved');
        setShowBankModal(false);
        // Continue with publishing
        handleSubmit(true);
      } else toast.error(data.error || data.message || 'Could not save bank');
    } catch {
      toast.error('Save failed');
    } finally {
      setBankLoading(false);
    }
  };

  if (authLoading) {
    return (
      <div className="drops-page">
        <div className="drops-container drops-empty">Loading…</div>
      </div>
    );
  }

  const pricePreview = formatNaira(nairaToKobo(resolvedPriceNaira));

  return (
    <div className="drops-page">
      <Helmet>
        <title>Create Drop</title>
      </Helmet>
      <div className="drops-container drops-container--form">
        <Link to="/my-drops" className="drops-back">
          ← My Drops
        </Link>
        <h1 className="drops-headline">
          Create a <span className="drops-headline-highlight">Drop</span>
        </h1>
        <p className="drops-lead">
          {isFree
            ? isPhotos
              ? 'Free photo sets play as a swipeable gallery on KRE8 — no separate cover needed.'
              : isVideoOrMusic
                ? 'Free video & audio autoplay on the feed — no cover photo.'
                : 'Free Drops autoplay or open on-platform — cover is optional for paid only.'
            : isPhotos
              ? 'Upload a photo set. Buyers swipe the full gallery; the first image is the public preview.'
              : 'Paid video teasers loop the first 7%. Cover is for paid listings only.'}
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
                setPhotoFiles([]);
                setContentFile(null);
                setCoverFile(null);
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
            Price (₦) — leave blank for Free
            <input
              type="number"
              min="0"
              step="1"
              value={form.priceNaira}
              onChange={(e) => update('priceNaira', e.target.value)}
              placeholder="Free if empty"
            />
            <span style={{ fontSize: '0.8rem', color: 'var(--color-leaf)' }}>
              {isFree
                ? 'Listed as Free · no Paystack checkout'
                : `You list at ${pricePreview} · platform keeps 10%`}
            </span>
          </label>

          <label>
            Sale ends (optional)
            <input
              type="datetime-local"
              value={form.saleEndsAt}
              onChange={(e) => update('saleEndsAt', e.target.value)}
            />
          </label>

          {showCoverField && (
            <label>
              Cover / preview (image or video)
              <input
                type="file"
                accept="image/*,video/mp4,video/webm,video/quicktime"
                onChange={(e) => setCoverFile(e.target.files?.[0] || null)}
              />
              {coverFile && (
                <span style={{ fontSize: '0.8rem', color: 'var(--color-leaf)' }}>{coverFile.name}</span>
              )}
            </label>
          )}

          {isFree && !isPhotos && (
            <p style={{ fontSize: '0.85rem', color: 'var(--color-muted, #6B6A66)', margin: 0 }}>
              Free drops don’t use a cover photo — the content file plays on KRE8.
            </p>
          )}

          {isPhotos ? (
            <label>
              Photos (select multiple — required to publish)
              <input
                type="file"
                accept="image/*"
                multiple
                onChange={(e) => setPhotoFiles(Array.from(e.target.files || []))}
              />
              {photoFiles.length > 0 && (
                <span style={{ fontSize: '0.8rem', color: 'var(--color-leaf)' }}>
                  {photoFiles.length} photo{photoFiles.length === 1 ? '' : 's'} selected
                </span>
              )}
            </label>
          ) : (
            <label>
              Content file (required to publish)
              <input type="file" onChange={(e) => setContentFile(e.target.files?.[0] || null)} />
              {contentFile && (
                <span style={{ fontSize: '0.8rem', color: 'var(--color-leaf)' }}>{contentFile.name}</span>
              )}
            </label>
          )}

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

      {/* Bank Account Modal */}
      {showBankModal && (
        <div className="modal-overlay" onClick={() => setShowBankModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Add Bank Account</h2>
              <button
                type="button"
                className="modal-close"
                onClick={() => setShowBankModal(false)}
              >
                ×
              </button>
            </div>
            <div className="modal-body">
              <p className="modal-description">
                To receive payments for your Drops, you need to add a Nigerian bank account. Your earnings (90% of each sale) will be sent here.
              </p>
              <div className="bank-form">
                <label>
                  Bank
                  <select
                    value={bankForm.bankCode}
                    onChange={(e) => {
                      const found = banks.find((b) => b.code === e.target.value);
                      setBankForm((f) => ({
                        ...f,
                        bankCode: e.target.value,
                        bankName: found?.name || f.bankName,
                      }));
                    }}
                  >
                    <option value="">Select bank</option>
                    {banks.map((b) => (
                      <option key={b.code} value={b.code}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Account number
                  <input
                    value={bankForm.accountNumber}
                    onChange={(e) =>
                      setBankForm((f) => ({
                        ...f,
                        accountNumber: e.target.value.replace(/\D/g, '').slice(0, 10),
                      }))
                    }
                    placeholder="0123456789"
                    inputMode="numeric"
                  />
                </label>
                <label>
                  Account name
                  <input
                    value={bankForm.accountName}
                    onChange={(e) => setBankForm((f) => ({ ...f, accountName: e.target.value }))}
                    placeholder="Click 'Verify name' to confirm"
                    readOnly
                  />
                </label>
                <div className="bank-form-actions">
                  <button
                    type="button"
                    onClick={handleResolveBank}
                    disabled={bankLoading}
                  >
                    Verify name
                  </button>
                  <button
                    type="button"
                    className="primary"
                    onClick={handleSaveBank}
                    disabled={bankLoading || !bankForm.accountName}
                  >
                    Save & Publish
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CreateDropPage;
