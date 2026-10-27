import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { toast } from 'react-toastify';
import { useUser } from '../../context/UserContext';
import { buildApiUrl } from '../../utils/api';
import { loginPath } from '../../utils/authRedirect';
import { nairaToKobo, formatNaira } from '../../utils/money';
import { DROP_CATEGORY_DEFAULT } from '../../constants/dropCategories';
import { fetchBanks, getSavedBank, saveBank, resolveBankAccount } from '../../utils/walletApi';
import PhotoUploader from '../../components/PhotoUploader';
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
    priceNaira: '',
    saleEndsAt: '',
  });
  const [contentFile, setContentFile] = useState(null);
  const [coverFile, setCoverFile] = useState(null);
  const [contentType, setContentType] = useState('video');
  const [photoFiles, setPhotoFiles] = useState([]);

  const [showBankModal, setShowBankModal] = useState(false);
  const [banks, setBanks] = useState([]);
  const [bankForm, setBankForm] = useState({
    bankCode: '',
    bankName: '',
    accountNumber: '',
    accountName: '',
  });
  const [bankQuery, setBankQuery] = useState('');
  const [bankListOpen, setBankListOpen] = useState(false);
  const [bankLoading, setBankLoading] = useState(false);
  const [hasBankAccount, setHasBankAccount] = useState(false);
  const bankSearchRef = useRef(null);

  React.useEffect(() => {
    if (authLoading) return;
    if (!isAuthenticated) navigate(loginPath('/drops/create'));
  }, [authLoading, isAuthenticated, navigate]);

  useEffect(() => {
    const loadBankInfo = async () => {
      try {
        const [banksRes, bankRes] = await Promise.all([fetchBanks(), getSavedBank()]);
        if (banksRes.success) setBanks(banksRes.banks || []);
        if (bankRes.success) {
          setHasBankAccount(!!bankRes.bank);
          if (bankRes.bank) {
            setBankForm({
              bankCode: bankRes.bank.bankCode || '',
              bankName: bankRes.bank.bankName || '',
              accountNumber: bankRes.bank.accountNumber || '',
              accountName: bankRes.bank.accountName || '',
            });
            setBankQuery(bankRes.bank.bankName || '');
          }
        }
      } catch (err) {
        console.error('Failed to load bank info:', err);
      }
    };
    loadBankInfo();
  }, []);

  useEffect(() => {
    if (!bankListOpen) return undefined;
    const onDoc = (e) => {
      if (bankSearchRef.current && !bankSearchRef.current.contains(e.target)) {
        setBankListOpen(false);
      }
    };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, [bankListOpen]);

  const filteredBanks = useMemo(() => {
    const q = bankQuery.trim().toLowerCase();
    if (!q) return banks.slice(0, 40);
    return banks
      .filter((b) => String(b.name || '').toLowerCase().includes(q))
      .slice(0, 40);
  }, [banks, bankQuery]);

  const selectBank = (b) => {
    setBankForm((f) => ({
      ...f,
      bankCode: b.code,
      bankName: b.name || '',
      accountName: '',
    }));
    setBankQuery(b.name || '');
    setBankListOpen(false);
  };

  const update = (key, val) => setForm((f) => ({ ...f, [key]: val }));

  const resolvedPriceNaira =
    form.priceNaira === '' || form.priceNaira === null
      ? 0
      : Math.max(0, Number(form.priceNaira) || 0);
  const isFree = resolvedPriceNaira === 0;
  const showCoverField = !isFree;

  const createDraft = async () => {
    if (!form.title.trim() || !form.description.trim()) {
      toast.error('Title and description are required');
      return null;
    }
    if (form.priceNaira !== '' && Number(form.priceNaira) < 0) {
      toast.error('Price cannot be negative');
      return null;
    }

    const body = {
      title: form.title.trim(),
      description: form.description.trim(),
      category: DROP_CATEGORY_DEFAULT,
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

  const uploadAsset = async (dropId, file, assetType, accessLevel, sortOrder) => {
    const fd = new FormData();
    fd.append('file', file);
    fd.append('assetType', assetType);
    if (accessLevel) fd.append('accessLevel', accessLevel);
    if (sortOrder !== undefined) fd.append('sortOrder', sortOrder);
    const res = await fetch(buildApiUrl(`/drops/${dropId}/assets`), {
      method: 'POST',
      headers: { Authorization: `Bearer ${localStorage.getItem('kre8_token')}` },
      body: fd,
    });
    return res.json();
  };

  const handleSubmit = async (publishAfter) => {
    if (publishAfter && !hasBankAccount) {
      setShowBankModal(true);
      return;
    }

    if (contentType === 'photos' && photoFiles.length === 0 && publishAfter) {
      toast.error('Add at least one photo before publishing');
      return;
    }

    if (contentType !== 'photos' && !contentFile && publishAfter) {
      toast.error('Add a content file before publishing');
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

      if (showCoverField && coverFile && contentType !== 'photos') {
        const up = await uploadAsset(dropId, coverFile, 'cover');
        if (!up.success) toast.warn(up.message || 'Cover upload failed');
      }

      if (contentType === 'photos' && photoFiles.length > 0) {
        for (let i = 0; i < photoFiles.length; i++) {
          const photo = photoFiles[i];
          const up = await uploadAsset(dropId, photo, 'content', 'private', i);
          if (!up.success) {
            toast.error(`Photo ${i + 1} upload failed: ${up.message || 'Unknown error'}`);
            return;
          }
        }
      } else if (contentFile) {
        const up = await uploadAsset(dropId, contentFile, 'content');
        if (!up.success) {
          toast.error(up.message || 'Content upload failed');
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
        setHasBankAccount(true);
        toast.success('Bank account saved');
        setShowBankModal(false);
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
            ? 'Free Drops play or open on KRE8 — add your main content file to publish.'
            : 'Paid Drops use Paystack. Platform keeps 10%. Optional cover for the listing; content is required to publish.'}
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

          <label>
            Content type
            <select
              value={contentType}
              onChange={(e) => {
                setContentType(e.target.value);
                setContentFile(null);
                setPhotoFiles([]);
              }}
            >
              <option value="video">Video</option>
              <option value="audio">Audio</option>
              <option value="photos">Photos (up to 5)</option>
            </select>
          </label>

          {contentType === 'photos' ? (
            <PhotoUploader
              photos={photoFiles}
              onChange={setPhotoFiles}
              disabled={submitting || uploading}
            />
          ) : (
            <>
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

          {isFree && (
            <p style={{ fontSize: '0.85rem', color: 'var(--color-muted, #6B6A66)', margin: 0 }}>
              Free drops don’t need a cover — the content file is what people open.
            </p>
          )}

          <label>
            Content file (required to publish)
            <input
              type="file"
              accept={contentType === 'audio' ? 'audio/*' : contentType === 'video' ? 'video/*' : '*/*'}
              onChange={(e) => setContentFile(e.target.files?.[0] || null)}
            />
            {contentFile && (
              <span style={{ fontSize: '0.8rem', color: 'var(--color-leaf)' }}>{contentFile.name}</span>
            )}
          </label>
            </>
          )}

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

          <p className="drops-publish-legal">
            By selecting Publish Drop you confirm you have the rights to sell this content on KRE8.
          </p>
        </div>
      </div>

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
                To receive payments for your Drops, add a Nigerian bank account. Your earnings (90% of
                each sale) will be sent here.
              </p>
              <div className="bank-form">
                <label ref={bankSearchRef} className="bank-search-label">
                  Bank
                  <input
                    type="text"
                    value={bankQuery}
                    onChange={(e) => {
                      setBankQuery(e.target.value);
                      setBankListOpen(true);
                      setBankForm((f) => ({ ...f, bankCode: '', bankName: '', accountName: '' }));
                    }}
                    onFocus={() => setBankListOpen(true)}
                    placeholder="Search bank name…"
                    autoComplete="off"
                    aria-autocomplete="list"
                    aria-expanded={bankListOpen}
                  />
                  {bankListOpen && (
                    <ul className="bank-search-list" role="listbox">
                      {filteredBanks.length === 0 ? (
                        <li className="bank-search-empty">No banks match</li>
                      ) : (
                        filteredBanks.map((b) => (
                          <li key={b.code}>
                            <button
                              type="button"
                              className={
                                'bank-search-option' +
                                (bankForm.bankCode === b.code ? ' is-selected' : '')
                              }
                              onClick={() => selectBank(b)}
                            >
                              {b.name}
                            </button>
                          </li>
                        ))
                      )}
                    </ul>
                  )}
                  {bankForm.bankCode ? (
                    <span className="bank-search-picked">Selected: {bankForm.bankName}</span>
                  ) : null}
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
                  <button type="button" onClick={handleResolveBank} disabled={bankLoading}>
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
