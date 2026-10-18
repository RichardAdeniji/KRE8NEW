import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'react-toastify';
import { buildApiUrl } from '../utils/api';
import { fetchMyDrops, fetchEarnings, deleteDrop } from '../utils/dropsApi';
import {
  fetchBanks,
  getSavedBank,
  saveBank,
  resolveBankAccount,
  withdraw,
  fetchPayouts,
} from '../utils/walletApi';
import { formatNaira } from '../utils/money';
import './MyDrops.css';

async function postAction(path) {
  const res = await fetch(buildApiUrl(path), {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${localStorage.getItem('kre8_token')}`,
    },
  });
  return res.json();
}

const STATUS_LABEL = {
  draft: 'Draft',
  scheduled: 'Scheduled',
  live: 'Live',
  closed: 'Closed',
  suspended: 'Suspended',
  removed: 'Removed',
};

const MyDrops = () => {
  const [drops, setDrops] = useState([]);
  const [earnings, setEarnings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('drops');
  const [busyId, setBusyId] = useState(null);

  const [banks, setBanks] = useState([]);
  const [bank, setBank] = useState(null);
  const [payouts, setPayouts] = useState([]);
  const [minWithdrawal, setMinWithdrawal] = useState(100000);
  const [bankForm, setBankForm] = useState({
    bankCode: '',
    bankName: '',
    accountNumber: '',
    accountName: '',
  });
  const [walletBusy, setWalletBusy] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const [d, e] = await Promise.all([fetchMyDrops({ limit: 50 }), fetchEarnings()]);
      if (d.success) setDrops(d.drops || []);
      else toast.error(d.message || 'Failed to load Drops');
      if (e.success) setEarnings(e);
    } catch (err) {
      console.error(err);
      toast.error('Failed to load Drops');
    } finally {
      setLoading(false);
    }
  };

  const loadWallet = async () => {
    try {
      const [b, s, p] = await Promise.all([
        fetchBanks(),
        getSavedBank(),
        fetchPayouts({ limit: 10 }),
      ]);
      if (b.success) setBanks(b.banks || []);
      if (s.success) {
        setBank(s.bank);
        if (s.bank) {
          setBankForm({
            bankCode: s.bank.bankCode || '',
            bankName: s.bank.bankName || '',
            accountNumber: s.bank.accountNumber || '',
            accountName: s.bank.accountName || '',
          });
        }
      }
      if (p.success) {
        setPayouts(p.payouts || []);
        if (p.minWithdrawalKobo) setMinWithdrawal(p.minWithdrawalKobo);
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    load();
  }, []);

  useEffect(() => {
    if (tab === 'earnings') loadWallet();
  }, [tab]);

  const handlePublish = async (id) => {
    setBusyId(id);
    try {
      const data = await postAction(`/drops/${id}/publish`);
      if (data.success) {
        toast.success('Drop published');
        load();
      } else toast.error(data.error || data.message || 'Publish failed');
    } catch {
      toast.error('Publish failed');
    } finally {
      setBusyId(null);
    }
  };

  const handleClose = async (id) => {
    if (!window.confirm('Close this Drop for new sales? Buyers keep access.')) return;
    setBusyId(id);
    try {
      const data = await postAction(`/drops/${id}/close`);
      if (data.success) {
        toast.success('Drop closed');
        load();
      } else toast.error(data.error || data.message || 'Close failed');
    } catch {
      toast.error('Close failed');
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (drop) => {
    const sales = drop._count?.purchases || 0;
    const msg =
      sales > 0
        ? `Remove “${drop.title}”? It will leave public listings. ${sales} buyer(s) keep access.`
        : `Delete “${drop.title}” permanently? This cannot be undone.`;
    if (!window.confirm(msg)) return;

    setBusyId(drop.id);
    try {
      const data = await deleteDrop(drop.id);
      if (data.success) {
        toast.success(data.message || 'Drop deleted');
        setDrops((list) => list.filter((d) => d.id !== drop.id));
      } else toast.error(data.error || data.message || 'Delete failed');
    } catch {
      toast.error('Delete failed');
    } finally {
      setBusyId(null);
    }
  };

  const copyLink = (drop) => {
    const url = `${window.location.origin}/drops/${drop.slug || drop.id}`;
    navigator.clipboard.writeText(url).then(
      () => toast.success('Link copied'),
      () => toast.info(url)
    );
  };

  const onBankSelect = (code) => {
    const found = banks.find((b) => b.code === code);
    setBankForm((f) => ({
      ...f,
      bankCode: code,
      bankName: found?.name || f.bankName,
    }));
  };

  const handleResolve = async () => {
    if (!bankForm.bankCode || !bankForm.accountNumber) {
      toast.error('Select a bank and enter account number');
      return;
    }
    setWalletBusy(true);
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
      setWalletBusy(false);
    }
  };

  const handleSaveBank = async () => {
    setWalletBusy(true);
    try {
      const data = await saveBank(bankForm);
      if (data.success) {
        setBank(data.bank);
        toast.success('Bank account saved');
      } else toast.error(data.error || data.message || 'Could not save bank');
    } catch {
      toast.error('Save failed');
    } finally {
      setWalletBusy(false);
    }
  };

  const handleWithdraw = async () => {
    const available = earnings?.balance?.availableBalance || 0;
    if (available < minWithdrawal) {
      toast.error(`Minimum withdrawal is ${formatNaira(minWithdrawal)}`);
      return;
    }
    if (!bank) {
      toast.error('Save a bank account first');
      return;
    }
    if (
      !window.confirm(
        `Withdraw ${formatNaira(available)} to ${bank.accountName} (${bank.accountNumber})?`
      )
    ) {
      return;
    }
    setWalletBusy(true);
    try {
      const data = await withdraw();
      if (data.success) {
        toast.success(data.message || 'Payout submitted');
        await load();
        await loadWallet();
      } else toast.error(data.error || data.message || 'Withdrawal failed');
    } catch {
      toast.error('Withdrawal failed');
    } finally {
      setWalletBusy(false);
    }
  };

  return (
    <div className="my-drops">
      <div className="my-drops-header">
        <div>
          <h2 className="font-display">Your Drops</h2>
          <p className="muted">Limited-time digital products · 10% platform fee</p>
        </div>
        <Link to="/drops/create" className="my-drops-create">
          Create Drop
        </Link>
      </div>

      <div className="my-drops-tabs">
        <button
          type="button"
          className={tab === 'drops' ? 'active' : ''}
          onClick={() => setTab('drops')}
        >
          Drops
        </button>
        <button
          type="button"
          className={tab === 'earnings' ? 'active' : ''}
          onClick={() => setTab('earnings')}
        >
          Wallet
        </button>
      </div>

      {loading && <p className="muted">Loading…</p>}

      {!loading && tab === 'earnings' && earnings && (
        <div className="my-drops-wallet">
          <div className="my-drops-earnings">
            <div className="earn-card">
              <span className="earn-label">Pending</span>
              <strong>{formatNaira(earnings.balance?.pendingBalance)}</strong>
            </div>
            <div className="earn-card">
              <span className="earn-label">Available</span>
              <strong>{formatNaira(earnings.balance?.availableBalance)}</strong>
            </div>
            <div className="earn-card">
              <span className="earn-label">Paid out</span>
              <strong>{formatNaira(earnings.balance?.paidBalance)}</strong>
            </div>
            <div className="earn-card earn-card--wide">
              <span className="earn-label">Lifetime sales</span>
              <strong>
                {earnings.lifetime?.salesCount || 0} ·{' '}
                {formatNaira(earnings.lifetime?.creatorNet)}
              </strong>
            </div>
          </div>

          <div className="wallet-section">
            <h3 className="font-display">Bank account</h3>
            <p className="muted small">
              Nigerian NUBAN account for withdrawals. We verify the name with Paystack.
            </p>
            <div className="wallet-form">
              <label>
                Bank
                <select
                  value={bankForm.bankCode}
                  onChange={(e) => onBankSelect(e.target.value)}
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
                  onChange={(e) =>
                    setBankForm((f) => ({ ...f, accountName: e.target.value }))
                  }
                  placeholder="Resolved after verify"
                />
              </label>
              <div className="wallet-form-actions">
                <button type="button" onClick={handleResolve} disabled={walletBusy}>
                  Verify name
                </button>
                <button type="button" className="primary" onClick={handleSaveBank} disabled={walletBusy}>
                  Save bank
                </button>
              </div>
              {bank && (
                <p className="muted small">
                  Saved: {bank.accountName} · {bank.accountNumber}
                  {bank.bankName ? ` · ${bank.bankName}` : ''}
                </p>
              )}
            </div>
          </div>

          <div className="wallet-section">
            <h3 className="font-display">Withdraw</h3>
            <p className="muted small">
              Min {formatNaira(minWithdrawal)}. 90% of each sale lands in Available after payment
              succeeds.
            </p>
            <button
              type="button"
              className="my-drops-create"
              onClick={handleWithdraw}
              disabled={
                walletBusy ||
                !bank ||
                (earnings.balance?.availableBalance || 0) < minWithdrawal
              }
            >
              Withdraw {formatNaira(earnings.balance?.availableBalance || 0)}
            </button>
          </div>

          {payouts.length > 0 && (
            <div className="wallet-section">
              <h3 className="font-display">Payout history</h3>
              <ul className="wallet-payouts">
                {payouts.map((p) => (
                  <li key={p.id}>
                    <span>{formatNaira(p.amount)}</span>
                    <span className={`status-pill status-${p.status}`}>{p.status}</span>
                    <span className="muted small">
                      {p.createdAt ? new Date(p.createdAt).toLocaleString() : ''}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {!loading && tab === 'drops' && drops.length === 0 && (
        <div className="my-drops-empty">
          <p>No Drops yet.</p>
          <Link to="/drops/create" className="my-drops-create">
            Create your first Drop
          </Link>
        </div>
      )}

      {!loading && tab === 'drops' && drops.length > 0 && (
        <ul className="my-drops-list">
          {drops.map((drop) => (
            <li key={drop.id} className="my-drops-item">
              <div className="my-drops-item-main">
                {drop.coverImage ? (
                  <img src={drop.coverImage} alt="" className="my-drops-thumb" />
                ) : (
                  <div className="my-drops-thumb my-drops-thumb--ph" />
                )}
                <div className="my-drops-item-copy">
                  <h3>{drop.title}</h3>
                  <p className="muted small">
                    <span className={`status-pill status-${drop.status}`}>
                      {STATUS_LABEL[drop.status] || drop.status}
                    </span>
                    {' · '}
                    {formatNaira(drop.price)}
                    {' · '}
                    {drop._count?.purchases ?? 0} sales
                  </p>
                </div>
              </div>
              <div className="my-drops-item-actions">
                {(drop.status === 'live' || drop.status === 'closed') && (
                  <button type="button" onClick={() => copyLink(drop)}>
                    Copy link
                  </button>
                )}
                <Link to={`/drops/${drop.slug || drop.id}`}>View</Link>
                {drop.status !== 'removed' && (
                  <Link to={`/drops/${drop.id}/edit`}>Edit</Link>
                )}
                {['draft', 'scheduled'].includes(drop.status) && (
                  <button
                    type="button"
                    onClick={() => handlePublish(drop.id)}
                    disabled={busyId === drop.id}
                  >
                    Publish
                  </button>
                )}
                {drop.status === 'live' && (
                  <button
                    type="button"
                    className="danger"
                    onClick={() => handleClose(drop.id)}
                    disabled={busyId === drop.id}
                  >
                    Close
                  </button>
                )}
                <button
                  type="button"
                  className="danger"
                  onClick={() => handleDelete(drop)}
                  disabled={busyId === drop.id}
                >
                  Delete
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default MyDrops;
