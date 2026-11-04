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

function isImageFile(file) {
  return file && file.type && String(file.type).startsWith('image/');
}

function isAudioFile(file) {
  return file && file.type && String(file.type).startsWith('audio/');
}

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
  });
  const [contentFile, setContentFile] = useState(null);
  const [photoFiles, setPhotoFiles] = useState([]);
  const [coverFile, setCoverFile] = useState(null);

  const [showBankModal, setShowBankModal] = useState(false);
  const [bankChecked, setBankChecked] = useState(false);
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
          const ok = !!(bankRes.bank && bankRes.bank.accountNumber && bankRes.bank.bankCode);
          setHasBankAccount(ok);
          if (bankRes.bank) {
            setBankForm({
              bankCode: bankRes.bank.bankCode || '',
              bankName: bankRes.bank.bankName || '',
              accountNumber: bankRes.bank.accountNumber || '',
              accountName: bankRes.bank.accountName || '',
            });
            setBankQuery(bankRes.bank.bankName || '');
          }
          if (!ok) setShowBankModal(true);
        } else {
          setShowBankModal(true);
        }
      } catch (err) {
        console.error('Failed to load bank info:', err);
        setShowBankModal(true);
      } finally {
        setBankChecked(true);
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
  const isAudio = !!(contentFile && isAudioFile(contentFile));

  const requireBankOrBlock = () => {
    if (hasBankAccount) return true;
    setShowBankModal(true);
    toast.error('Verify and save your bank account before creating a Drop');
    return false;
  };

  const createDropRecord = async () => {
    if (!requireBankOrBlock()) return null;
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
      if (data.code === 'BANK_REQUIRED') {
        setHasBankAccount(false);
        setShowBankModal(true);
      }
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

  const onContentFileChange = (e) => {
    const file = e.target.files && e.target.files[0] ? e.target.files[0] : null;
    setContentFile(file);
    if (file && isImageFile(file)) {
      setPhotoFiles([file]);
      setContentFile(null);
      setCoverFile(null);
    } else if (file) {
      setPhotoFiles([]);
      if (!isAudioFile(file)) setCoverFile(null);
    }
    e.target.value = '';
  };

  const handlePublish = async () => {
    if (!requireBankOrBlock()) return;

    const hasPhotos = photoFiles.length > 0;
    const hasAv = !!contentFile;

    if (!hasPhotos && !hasAv) {
      toast.error('Add a video, audio, or photos before publishing');
      return;
    }

    setSubmitting(true);
    try {
      let dropId = createdId;
      if (!dropId) {
        const drop = await createDropRecord();
        if (!drop) return;
        dropId = drop.id;
        setCreatedId(dropId);
      }

      setUploading(true);

      if (hasPhotos) {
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
        if (isAudioFile(contentFile) && coverFile && isImageFile(coverFile)) {
          const coverUp = await uploadAsset(dropId, coverFile, 'cover', 'public');
          if (!coverUp.success) {
            toast.error(coverUp.message || 'Cover upload failed');
            return;
          }
        }
      }

      setUploading(false);

      const res = await fetch(buildApiUrl(`/drops/${dropId}/publish`), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('kre8_token')}`,
        },
      });
      const data = await res.json();
      if (!data.success) {
        if (data.code === 'BANK_REQUIRED') {
          setHasBankAccount(false);
          setShowBankModal(true);
        }
        toast.error(data.error || data.message || 'Publish failed');
        return;
      }
      toast.success(isFree ? 'Free Drop is live' : 'Drop is live');
      const focus = data.drop?.id || data.drop?.slug || dropId;
      navigate(`/home?focus=${encodeURIComponent(focus)}`);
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
        toast.success('Bank account verified and saved');
        setShowBankModal(false);
      } else toast.error(data.error || data.message || 'Could not save bank');
    } catch {
      toast.error('Save failed');
    } finally {
      setBankLoading(false);
    }
  };

  if (authLoading || !bankChecked) {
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
        <Link to="/profile" className="drops-back">
          ← Profile
        </Link>
        <h1 className="drops-headline">
          Create a <span className="drops-headline-highlight">Drop</span>
        </h1>
        <p className="drops-lead">
          {isFree
            ? 'Free Drops play or open on KRE8 — add video, audio, or photos to publish.'
            : 'Paid Drops use Paystack (platform keeps 10%). Video/audio: first 5 seconds on the feed, then locked. Photos: locked from the start. Cover image is only for audio.'}
        </p>

        {!hasBankAccount && (
          <div
            style={{
              marginBottom: '1rem',
              padding: '12px 14px',
              borderRadius: 12,
              border: '1.5px solid rgba(36, 132, 79, 0.35)',
              background: 'rgba(36, 132, 79, 0.08)',
              fontSize: '0.9rem',
            }}
          >
            You must verify a Nigerian bank account before creating a Drop so sales can pay you
            automatically.{' '}
            <button
              type="button"
              className="drops-btn drops-btn-primary"
              style={{ marginLeft: 8, padding: '6px 12px' }}
              onClick={() => setShowBankModal(true)}
            >
              Add bank
            </button>
          </div>
        )}

        <div className="drops-form" style={{ opacity: hasBankAccount ? 1 : 0.55, pointerEvents: hasBankAccount ? 'auto' : 'none' }}>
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
            Video or audio file
            <input
              type="file"
              accept="video/*,audio/*"
              onChange={onContentFileChange}
              disabled={submitting || uploading}
            />
            {contentFile && (
              <span style={{ fontSize: '0.8rem', color: 'var(--color-leaf)' }}>{contentFile.name}</span>
            )}
          </label>

          {isAudio && (
            <label>
              Cover photo (audio only)
              <input
                type="file"
                accept="image/*"
                onChange={(e) => {
                  const f = e.target.files && e.target.files[0] ? e.target.files[0] : null;
                  setCoverFile(f && isImageFile(f) ? f : null);
                  e.target.value = '';
                }}
                disabled={submitting || uploading}
              />
              {coverFile && (
                <span style={{ fontSize: '0.8rem', color: 'var(--color-leaf)' }}>{coverFile.name}</span>
              )}
            </label>
          )}

          <div>
            <p style={{ fontSize: '0.85rem', margin: '0 0 0.5rem', color: 'var(--color-muted, #6B6A66)' }}>
              Or photos (up to 5). Order is kept as you set it.
            </p>
            <PhotoUploader
              photos={photoFiles}
              onChange={(files) => {
                setPhotoFiles(files);
                if (files && files.length) {
                  setContentFile(null);
                  setCoverFile(null);
                }
              }}
              disabled={submitting || uploading}
            />
          </div>

          <div className="drops-form-actions">
            <button
              type="button"
              className="drops-btn drops-btn-primary"
              disabled={submitting || uploading || !hasBankAccount}
              onClick={() => handlePublish()}
            >
              {submitting || uploading ? 'Publishing…' : 'Publish Drop'}
            </button>
          </div>

          <p className="drops-publish-legal">
            By selecting Publish Drop you confirm you have the rights to sell this content on KRE8.
          </p>
        </div>
      </div>

      {showBankModal && (
        <div className="modal-overlay">
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Verify bank account</h2>
              {hasBankAccount ? (
                <button type="button" className="modal-close" onClick={() => setShowBankModal(false)}>
                  ×
                </button>
              ) : (
                <Link to="/wallet" className="modal-close" style={{ textDecoration: 'none' }} title="Open wallet">
                  ×
                </Link>
              )}
            </div>
            <div className="modal-body">
              <p className="modal-description">
                Before your first Drop, add a Nigerian bank account (bank + 10-digit number). We verify
                the account name with Paystack so 90% of each sale can be paid to you automatically.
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
                    Save bank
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
