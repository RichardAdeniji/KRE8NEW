import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { toast } from 'react-toastify';
import { useUser } from '../../context/UserContext';
import { buildApiUrl } from '../../utils/api';
import { loginPath } from '../../utils/authRedirect';
import { nairaToKobo, formatNaira } from '../../utils/money';
import { DROP_CATEGORY_DEFAULT } from '../../constants/dropCategories';
import { fetchBanks, getSavedBank, saveBank, resolveBankAccount } from '../../utils/walletApi';
import PhotoUploader from '../../components/PhotoUploader';
import {
  DropUploadList,
  DropUploadTray,
  makeUploadItem,
  uploadFileWithProgress,
  useUploadBeforeUnload,
  announceUpload,
  MAX_UPLOAD_MB,
} from '../../components/drops/DropUploadProgress';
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
  const [form, setForm] = useState({ title: '', description: '', priceNaira: '' });
  const [contentFile, setContentFile] = useState(null);
  const [coverFile, setCoverFile] = useState(null);
  const [photoFiles, setPhotoFiles] = useState([]);
  const [uploads, setUploads] = useState([]);
  const [showBankModal, setShowBankModal] = useState(false);
  const [bankChecked, setBankChecked] = useState(false);
  const [banks, setBanks] = useState([]);
  const [bankForm, setBankForm] = useState({ bankCode: '', bankName: '', accountNumber: '', accountName: '' });
  const [bankQuery, setBankQuery] = useState('');
  const [bankListOpen, setBankListOpen] = useState(false);
  const [bankLoading, setBankLoading] = useState(false);
  const [hasBankAccount, setHasBankAccount] = useState(false);
  /** True when getSavedBank/fetchBanks failed (network) — not the same as "no bank". */
  const [bankLoadError, setBankLoadError] = useState(false);
  const [bankRefreshing, setBankRefreshing] = useState(false);
  const bankSearchRef = useRef(null);
  const abortMapRef = useRef({});
  const formTopRef = useRef(null);

  useUploadBeforeUnload(uploads);

  useEffect(() => {
    if (authLoading) return;
    if (!isAuthenticated) navigate(loginPath('/drops/create'));
  }, [authLoading, isAuthenticated, navigate]);

  const applyBankResponse = useCallback((bankRes) => {
    if (!bankRes || !bankRes.success) return false;
    const ok = !!(
      bankRes.bank &&
      bankRes.bank.accountNumber &&
      bankRes.bank.bankCode &&
      (bankRes.bank.payoutReady || bankRes.bank.paystackRecipientCode)
    );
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
    return ok;
  }, []);

  const refreshBankStatus = useCallback(async ({ openModalIfMissing = true } = {}) => {
    setBankRefreshing(true);
    setBankLoadError(false);
    try {
      const [banksRes, bankRes] = await Promise.all([fetchBanks(), getSavedBank()]);
      if (banksRes && banksRes.success) setBanks(banksRes.banks || []);

      if (bankRes && bankRes.success) {
        const ok = applyBankResponse(bankRes);
        if (!ok && openModalIfMissing) setShowBankModal(true);
        if (ok) setShowBankModal(false);
        return { ok: true, hasBank: ok };
      }

      // API answered but not success — treat as load error (not confirmed "no bank")
      setBankLoadError(true);
      if (openModalIfMissing) setShowBankModal(true);
      return { ok: false, hasBank: false };
    } catch (e) {
      setBankLoadError(true);
      if (openModalIfMissing) setShowBankModal(true);
      return { ok: false, hasBank: false, network: true };
    } finally {
      setBankRefreshing(false);
      setBankChecked(true);
    }
  }, [applyBankResponse]);

  useEffect(() => {
    refreshBankStatus({ openModalIfMissing: true });
  }, [refreshBankStatus]);

  const filteredBanks = useMemo(() => {
    const q = bankQuery.trim().toLowerCase();
    if (!q) return banks.slice(0, 40);
    return banks.filter((b) => String(b.name || '').toLowerCase().includes(q)).slice(0, 40);
  }, [banks, bankQuery]);

  const update = (key, val) => setForm((f) => ({ ...f, [key]: val }));
  const resolvedPriceNaira = form.priceNaira === '' || form.priceNaira === null ? 0 : Math.max(0, Number(form.priceNaira) || 0);
  const isFree = resolvedPriceNaira === 0;
  const isAudio = !!(contentFile && isAudioFile(contentFile));

  const patchUpload = useCallback((id, patch) => {
    setUploads((prev) => prev.map((u) => (u.id === id ? { ...u, ...patch } : u)));
  }, []);

  const rebuildUploadList = useCallback((content, cover, photos) => {
    setUploads((prev) => {
      prev.forEach((u) => { if (u.thumb) try { URL.revokeObjectURL(u.thumb); } catch (e) {} });
      const next = [];
      if (content) next.push(makeUploadItem(content, 'content'));
      if (cover && content && isAudioFile(content)) next.push(makeUploadItem(cover, 'cover'));
      (photos || []).forEach((p, i) => next.push(makeUploadItem(p, `photo-${i}`)));
      return next;
    });
  }, []);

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
    const body = {
      title: form.title.trim(),
      description: form.description.trim(),
      category: DROP_CATEGORY_DEFAULT,
      price: resolvedPriceNaira,
      rightsConfirmed: true,
    };
    const res = await fetch(buildApiUrl('/drops'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${localStorage.getItem('kre8_token')}` },
      body: JSON.stringify(body),
    });
    const data = await res.json();
    if (!data.success) {
      if (data.code === 'BANK_REQUIRED') { setHasBankAccount(false); setShowBankModal(true); }
      toast.error(data.error || data.message || 'Could not create Drop');
      return null;
    }
    return data.drop;
  };

  const runOneUpload = async (dropId, item) => {
    const controller = new AbortController();
    abortMapRef.current[item.id] = controller;
    patchUpload(item.id, { status: 'uploading', pct: 0, loaded: 0, msg: '', t0: performance.now(), said: 0 });
    announceUpload(`${item.name} uploading`);
    let assetType = 'content';
    let accessLevel;
    let sortOrder;
    if (item.role === 'cover') { assetType = 'cover'; accessLevel = 'public'; }
    else if (String(item.role).startsWith('photo-')) {
      assetType = 'content'; accessLevel = 'private';
      sortOrder = parseInt(String(item.role).split('-')[1], 10) || 0;
    }
    try {
      const body = await uploadFileWithProgress({
        url: buildApiUrl(`/drops/${dropId}/assets`),
        file: item.file,
        fields: { assetType, accessLevel, sortOrder },
        token: localStorage.getItem('kre8_token'),
        signal: controller.signal,
        onProgress: ({ loaded, total, pct }) => {
          setUploads((prev) => prev.map((u) => {
            if (u.id !== item.id) return u;
            let said = u.said || 0;
            for (const q of [25, 50, 75]) {
              if (pct >= q && said < q) { said = q; announceUpload(`${u.name} ${q} percent uploaded`); }
            }
            return { ...u, loaded, pct, said };
          }));
        },
      });
      delete abortMapRef.current[item.id];
      if (!body || !body.success) {
        const msg = (body && (body.error || body.message)) || 'Upload failed. Try again.';
        patchUpload(item.id, { status: 'error', msg, retry: true });
        return { success: false, message: msg };
      }
      patchUpload(item.id, { status: 'processing', pct: 100, loaded: item.size });
      await new Promise((r) => setTimeout(r, 900));
      patchUpload(item.id, { status: 'done', pct: 100 });
      announceUpload(`${item.name} is ready`);
      return { success: true };
    } catch (err) {
      delete abortMapRef.current[item.id];
      if (err && err.message === 'Upload cancelled') return { success: false, cancelled: true };
      const msg = (err && err.message) || 'Connection lost. Try again.';
      patchUpload(item.id, { status: 'error', msg, retry: true });
      return { success: false, message: msg };
    }
  };

  const onContentFileChange = (e) => {
    const file = e.target.files && e.target.files[0] ? e.target.files[0] : null;
    e.target.value = '';
    if (!file) return;
    if (isImageFile(file)) {
      setPhotoFiles([file]); setContentFile(null); setCoverFile(null);
      rebuildUploadList(null, null, [file]);
      return;
    }
    if (file.size > MAX_UPLOAD_MB * 1048576) {
      toast.error(`Too large. The limit is ${MAX_UPLOAD_MB} MB.`);
      setUploads([makeUploadItem(file, 'content')]);
      return;
    }
    setContentFile(file);
    setPhotoFiles([]);
    if (!isAudioFile(file)) setCoverFile(null);
    rebuildUploadList(file, isAudioFile(file) ? coverFile : null, []);
  };

  const handlePublish = async () => {
    if (!requireBankOrBlock()) return;
    const hasPhotos = photoFiles.length > 0;
    const hasAv = !!contentFile;
    if (!hasPhotos && !hasAv) { toast.error('Add a video, audio, or photos before publishing'); return; }
    setSubmitting(true);
    try {
      let dropId = createdId;
      if (!dropId) {
        const drop = await createDropRecord();
        if (!drop) return;
        dropId = drop.id; setCreatedId(dropId);
      }
      setUploading(true);
      let queue = uploads;
      if (!queue.length) {
        const built = [];
        if (hasPhotos) photoFiles.forEach((p, i) => built.push(makeUploadItem(p, `photo-${i}`)));
        else if (contentFile) {
          built.push(makeUploadItem(contentFile, 'content'));
          if (isAudioFile(contentFile) && coverFile) built.push(makeUploadItem(coverFile, 'cover'));
        }
        setUploads(built); queue = built;
      }
      for (const item of queue.filter((u) => u.status !== 'done' && u.retry !== false && u.file)) {
        const result = await runOneUpload(dropId, item);
        if (!result.success) {
          if (!result.cancelled) toast.error(result.message || 'Upload failed');
          return;
        }
      }
      const res = await fetch(buildApiUrl(`/drops/${dropId}/publish`), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${localStorage.getItem('kre8_token')}` },
      });
      const data = await res.json();
      if (!data.success) {
        toast.error(data.error || data.message || 'Publish failed');
        return;
      }
      toast.success(isFree ? 'Free Drop is live' : 'Drop is live');
      navigate(`/home?focus=${encodeURIComponent(data.drop?.id || data.drop?.slug || dropId)}`);
    } catch (err) {
      toast.error('Something went wrong');
    } finally {
      setSubmitting(false); setUploading(false);
    }
  };

  if (authLoading || !bankChecked) {
    return <div className="drops-page"><div className="drops-container drops-empty">Loading…</div></div>;
  }

  const pricePreview = formatNaira(nairaToKobo(resolvedPriceNaira));
  const uploadsBusy = uploads.some((u) => u.status === 'uploading' || u.status === 'processing');

  return (
    <div className="drops-page">
      <Helmet><title>Create Drop</title></Helmet>
      <div className="drops-container drops-container--form" ref={formTopRef}>
        <h1 className="drops-headline">Create a <span className="drops-headline-highlight">Drop</span></h1>
        <p className="drops-lead">
          {isFree
            ? 'Free Drops play or open on KRE8 — add video, audio, or photos to publish.'
            : 'Paid Drops use Paystack (platform keeps 10%). Video/audio: first 5 seconds on the feed, then locked. Cover image is available for audio Drops only.'}
        </p>
        {!hasBankAccount && (
          <div style={{ marginBottom: '1rem', padding: '12px 14px', borderRadius: 12, border: '1.5px solid rgba(36, 132, 79, 0.35)', background: 'rgba(36, 132, 79, 0.08)', fontSize: '0.9rem' }}>
            {bankLoadError
              ? 'Could not load your bank details. Check your connection and try again.'
              : 'Verify a Nigerian bank account before creating a Drop.'}
            {' '}
            {bankLoadError ? (
              <button
                type="button"
                className="drops-btn drops-btn-primary"
                style={{ marginLeft: 8, padding: '6px 12px' }}
                disabled={bankRefreshing}
                onClick={() => refreshBankStatus({ openModalIfMissing: true })}
              >
                {bankRefreshing ? 'Checking…' : 'Try again'}
              </button>
            ) : null}
            <button type="button" className="drops-btn drops-btn-primary" style={{ marginLeft: 8, padding: '6px 12px' }} onClick={() => { setBankLoadError(false); setShowBankModal(true); }}>
              Add bank
            </button>
          </div>
        )}
        <div className="drops-form" style={{ opacity: hasBankAccount ? 1 : 0.55, pointerEvents: hasBankAccount ? 'auto' : 'none' }}>
          <label>Title<input value={form.title} onChange={(e) => update('title', e.target.value)} placeholder="e.g. Abuja Night LUT Pack" maxLength={120} /></label>
          <label>Description<textarea value={form.description} onChange={(e) => update('description', e.target.value)} rows={5} maxLength={4000} /></label>
          <label>Price (₦) — leave blank for Free
            <input type="number" min="0" step="1" value={form.priceNaira} onChange={(e) => update('priceNaira', e.target.value)} placeholder="Free if empty" />
            <span style={{ fontSize: '0.8rem', color: 'var(--color-leaf)' }}>{isFree ? 'Listed as Free' : `You list at ${pricePreview} · platform keeps 10%`}</span>
          </label>
          <label>
            Video or audio (one file)
            <input type="file" accept="video/*,audio/*" onChange={onContentFileChange} disabled={submitting || uploading || uploadsBusy} />
            {contentFile ? (
              <span style={{
                display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginTop: 6,
                padding: '8px 10px', border: '2px solid var(--color-ink, #1c1c1c)', borderRadius: 12,
                background: 'rgba(36, 132, 79, 0.08)', fontSize: '0.85rem', fontWeight: 600,
                color: 'var(--color-ink, #1c1c1c)',
              }}>
                <span aria-hidden>✓</span>
                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', flex: 1, minWidth: 0 }}>
                  {contentFile.name}
                </span>
                <span style={{ fontWeight: 500, color: 'var(--color-muted, #6B6A66)', whiteSpace: 'nowrap' }}>
                  {contentFile.size >= 1048576
                    ? `${(contentFile.size / 1048576).toFixed(1)} MB`
                    : `${Math.max(1, Math.round(contentFile.size / 1024))} KB`}
                </span>
                <button
                  type="button"
                  className="drops-btn"
                  style={{ padding: '4px 10px', fontSize: '0.8rem' }}
                  disabled={submitting || uploading || uploadsBusy}
                  onClick={() => {
                    setContentFile(null);
                    setCoverFile(null);
                    setUploads((prev) => prev.filter((u) => u.role !== 'content' && u.role !== 'cover'));
                  }}
                >
                  Clear
                </button>
              </span>
            ) : (
              <span style={{ fontSize: '0.8rem', color: 'var(--color-muted, #6B6A66)' }}>
                One video or audio · up to {MAX_UPLOAD_MB} MB
              </span>
            )}
          </label>
          {isAudio && (
            <label>
              Cover image (audio only)
              <input type="file" accept="image/*" onChange={(e) => {
                const f = e.target.files && e.target.files[0] ? e.target.files[0] : null;
                e.target.value = '';
                if (f && isImageFile(f)) { setCoverFile(f); rebuildUploadList(contentFile, f, []); }
              }} disabled={submitting || uploading || uploadsBusy} />
              {coverFile ? (
                <span style={{ display: 'block', marginTop: 6, fontSize: '0.85rem', fontWeight: 600, color: 'var(--color-leaf, #24844F)' }}>
                  ✓ {coverFile.name}
                </span>
              ) : null}
            </label>
          )}
          <div>
            <p style={{ fontSize: '0.85rem', margin: '0 0 0.5rem', color: 'var(--color-muted, #6B6A66)' }}>Or photos (up to 5).</p>
            <PhotoUploader photos={photoFiles} onChange={(files) => {
              setPhotoFiles(files || []);
              if (files && files.length) { setContentFile(null); setCoverFile(null); rebuildUploadList(null, null, files); }
            }} disabled={submitting || uploading || uploadsBusy} />
          </div>
          {uploads.length > 0 && (
            <div style={{ width: '100%', maxWidth: '100%', boxSizing: 'border-box' }}>
              <p style={{ fontSize: '0.85rem', margin: '0 0 0.35rem', fontWeight: 600 }}>
                {uploading || uploadsBusy ? 'Publishing…' : 'Ready to publish'}
              </p>
              <DropUploadList items={uploads} onCancel={(item) => {
                const c = abortMapRef.current[item.id]; if (c) try { c.abort(); } catch (e) {}
                setUploads((prev) => prev.filter((u) => u.id !== item.id));
                if (item.role === 'content') setContentFile(null);
                if (item.role === 'cover') setCoverFile(null);
              }} onRetry={async (item) => {
                if (!createdId) { toast.info('Press Publish to start the upload'); return; }
                setUploading(true); await runOneUpload(createdId, item); setUploading(false);
              }} onRemove={(item) => {
                setUploads((prev) => prev.filter((u) => u.id !== item.id));
                if (item.role === 'content') setContentFile(null);
                if (item.role === 'cover') setCoverFile(null);
              }} />
            </div>
          )}
          <div className="drops-form-actions">
            <button type="button" className="drops-btn drops-btn-primary" disabled={submitting || uploading || uploadsBusy || !hasBankAccount} onClick={handlePublish}>
              {uploading || uploadsBusy ? 'Uploading…' : submitting ? 'Publishing…' : 'Publish Drop'}
            </button>
          </div>
          <p className="drops-publish-legal">By selecting Publish Drop you confirm you have the rights to sell this content on KRE8.</p>
        </div>
      </div>
      <DropUploadTray items={uploads} onClick={() => formTopRef.current && formTopRef.current.scrollIntoView({ behavior: 'smooth' })} />
      {showBankModal && (
        <div className="modal-overlay">
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Verify bank account</h2>
              <button
                type="button"
                className="modal-close"
                aria-label="Close"
                onClick={() => {
                  // Always allow dismiss on load error; otherwise only after bank is saved
                  if (hasBankAccount || bankLoadError) setShowBankModal(false);
                }}
              >
                ×
              </button>
            </div>
            <div className="modal-body">
              <p className="modal-description">Add a Nigerian bank account so sales can pay you automatically.</p>
              {bankLoadError ? (
                <div
                  role="alert"
                  style={{
                    marginBottom: '0.85rem',
                    padding: '10px 12px',
                    borderRadius: 12,
                    border: '2px solid var(--color-ink, #1c1c1c)',
                    background: 'rgba(255, 200, 80, 0.2)',
                    fontSize: '0.9rem',
                  }}
                >
                  Could not reach the server to check your bank. You can try again, or enter details below if you already know them.
                  <div style={{ marginTop: 10 }}>
                    <button
                      type="button"
                      className="drops-btn drops-btn-primary"
                      style={{ padding: '6px 12px' }}
                      disabled={bankRefreshing}
                      onClick={async () => {
                        const res = await refreshBankStatus({ openModalIfMissing: false });
                        if (res && res.hasBank) {
                          toast.success('Bank account found');
                        } else if (res && res.ok && !res.hasBank) {
                          setBankLoadError(false);
                          toast.info('No payout bank on file yet — add one below');
                        } else {
                          toast.error("Still can't reach the server. Try again in a moment.");
                        }
                      }}
                    >
                      {bankRefreshing ? 'Checking…' : 'Try again'}
                    </button>
                  </div>
                </div>
              ) : null}
              <div className="bank-form">
                <label ref={bankSearchRef} className="bank-search-label">Bank
                  <input type="text" value={bankQuery} onChange={(e) => { setBankQuery(e.target.value); setBankListOpen(true); }} onFocus={() => setBankListOpen(true)} placeholder="Search bank name…" />
                  {bankListOpen && (
                    <ul className="bank-search-list" role="listbox">
                      {filteredBanks.length === 0 ? (
                        <li className="bank-search-empty">No banks match</li>
                      ) : filteredBanks.map((b) => (
                        <li key={b.code}>
                          <button type="button" className={'bank-search-option' + (bankForm.bankCode === b.code ? ' is-selected' : '')} onClick={() => {
                            setBankForm((f) => ({ ...f, bankCode: b.code, bankName: b.name || '', accountName: '' }));
                            setBankQuery(b.name || '');
                            setBankListOpen(false);
                          }}>{b.name}</button>
                        </li>
                      ))}
                    </ul>
                  )}
                  {bankForm.bankCode ? <span className="bank-search-picked">Selected: {bankForm.bankName}</span> : null}
                </label>
                <label>Account number
                  <input value={bankForm.accountNumber} onChange={(e) => setBankForm((f) => ({ ...f, accountNumber: e.target.value.replace(/\D/g, '').slice(0, 10), accountName: '' }))} placeholder="10 digits" inputMode="numeric" maxLength={10} />
                </label>
                <label>Account name
                  <input value={bankForm.accountName} onChange={(e) => setBankForm((f) => ({ ...f, accountName: e.target.value }))} placeholder="Filled when verified" />
                </label>
                <div className="bank-form-actions">
                  <button type="button" disabled={bankLoading} onClick={async () => {
                    if (!bankForm.bankCode || !bankForm.accountNumber) { toast.error('Select a bank and enter account number'); return; }
                    setBankLoading(true);
                    try {
                      const data = await resolveBankAccount(bankForm.accountNumber, bankForm.bankCode);
                      if (data.success) {
                        setBankForm((f) => ({ ...f, accountNumber: data.accountNumber || f.accountNumber, accountName: data.accountName || f.accountName }));
                        toast.success(`Account name: ${data.accountName}`);
                      } else toast.error(data.error || data.message || 'Could not resolve account');
                    } catch { toast.error('Resolve failed'); }
                    finally { setBankLoading(false); }
                  }}>Verify name</button>
                  <button type="button" className="primary" disabled={bankLoading} onClick={async () => {
                    setBankLoading(true);
                    try {
                      const data = await saveBank(bankForm);
                      if (data.success) {
                        setHasBankAccount(true);
                        setBankLoadError(false);
                        setShowBankModal(false);
                        toast.success('Bank account saved');
                      } else toast.error(data.error || data.message || 'Could not save bank');
                    } catch { toast.error('Save failed'); }
                    finally { setBankLoading(false); }
                  }}>Save bank</button>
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
