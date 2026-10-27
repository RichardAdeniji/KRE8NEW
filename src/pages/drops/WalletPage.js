import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { toast } from 'react-toastify';
import { useUser } from '../../context/UserContext';
import { fetchEarnings } from '../../utils/dropsApi';
import {
  fetchBanks,
  getSavedBank,
  saveBank,
  resolveBankAccount,
  withdraw,
  fetchPayouts,
} from '../../utils/walletApi';
import { formatNaira } from '../../utils/money';
import { loginPath } from '../../utils/authRedirect';
import '../../components/MyDrops.css';
import './drops-shared.css';

const WalletPage = () => {
  const navigate = useNavigate();
  const { isAuthenticated, loading: authLoading } = useUser();
  const [loading, setLoading] = useState(true);
  const [earnings, setEarnings] = useState(null);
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

  useEffect(() => {
    if (authLoading) return;
    if (!isAuthenticated) {
      navigate(loginPath('/wallet'));
      return;
    }

    (async () => {
      setLoading(true);
      try {
        const [e, b, s, p] = await Promise.all([
          fetchEarnings(),
          fetchBanks(),
          getSavedBank(),
          fetchPayouts({ limit: 10 }),
        ]);
        if (e.success) setEarnings(e);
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
        toast.error('Failed to load wallet');
      } finally {
        setLoading(false);
      }
    })();
  }, [authLoading, isAuthenticated, navigate]);

  const reloadBalances = async () => {
    const [e, p] = await Promise.all([fetchEarnings(), fetchPayouts({ limit: 10 })]);
    if (e.success) setEarnings(e);
    if (p.success) {
      setPayouts(p.payouts || []);
      if (p.minWithdrawalKobo) setMinWithdrawal(p.minWithdrawalKobo);
    }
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
        await reloadBalances();
      } else toast.error(data.error || data.message || 'Withdrawal failed');
    } catch {
      toast.error('Withdrawal failed');
    } finally {
      setWalletBusy(false);
    }
  };

  if (authLoading || loading) {
    return (
      <div className="drops-page">
        <div className="drops-container drops-empty">Loading wallet…</div>
      </div>
    );
  }

  return (
    <div className="drops-page">
      <Helmet>
        <title>Wallet</title>
      </Helmet>
      <div className="drops-container" style={{ maxWidth: 720 }}>
        <h1 className="drops-headline">
          Your <span className="drops-headline-highlight">Wallet</span>
        </h1>
        <p className="drops-lead">
          Creator earnings from Drops · 90% of each sale · withdraw to a Nigerian bank.
        </p>

        <div className="my-drops-wallet">
          {earnings && (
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
          )}

          <div className="wallet-section">
            <h3 className="font-display">Bank account</h3>
            <p className="muted small">
              Nigerian NUBAN account for withdrawals. We verify the name with Paystack.
            </p>
            <div className="wallet-form">
              <label>
                Bank
                <select value={bankForm.bankCode} onChange={(e) => onBankSelect(e.target.value)}>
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
              Automatic withdrawals: When your available balance reaches ₦1,000 or more, it's automatically sent to your bank account. 90% of each sale lands in Available immediately after payment succeeds.
            </p>
            <button
              type="button"
              className="my-drops-create"
              onClick={handleWithdraw}
              disabled={
                walletBusy ||
                !bank ||
                (earnings?.balance?.availableBalance || 0) < minWithdrawal
              }
            >
              Withdraw {formatNaira(earnings?.balance?.availableBalance || 0)}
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

        <p className="muted" style={{ marginTop: '1.5rem', fontSize: '0.9rem' }}>
          Manage listings on{' '}
          <Link to="/my-drops" style={{ color: 'var(--color-leaf)' }}>
            My Drops
          </Link>
          .
        </p>
      </div>
    </div>
  );
};

export default WalletPage;
