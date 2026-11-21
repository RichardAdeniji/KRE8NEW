import React, { useEffect, useMemo, useRef, useState } from 'react';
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
import './drops-shared.css';
import './WalletPage.css';

const WalletPage = () => {
  const navigate = useNavigate();
  const { isAuthenticated, loading: authLoading } = useUser();
  const [loading, setLoading] = useState(true);
  const [earnings, setEarnings] = useState(null);
  const [banks, setBanks] = useState([]);
  const [bank, setBank] = useState(null);
  const [payouts, setPayouts] = useState([]);
  const [minWithdrawal, setMinWithdrawal] = useState(10000);
  const [bankForm, setBankForm] = useState({
    bankCode: '',
    bankName: '',
    accountNumber: '',
    accountName: '',
  });
  const [bankQuery, setBankQuery] = useState('');
  const [bankListOpen, setBankListOpen] = useState(false);
  const [walletBusy, setWalletBusy] = useState(false);
  const bankSearchRef = useRef(null);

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
            setBankQuery(s.bank.bankName || '');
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

  const reloadBalances = async () => {
    const [e, p] = await Promise.all([fetchEarnings(), fetchPayouts({ limit: 10 })]);
    if (e.success) setEarnings(e);
    if (p.success) {
      setPayouts(p.payouts || []);
      if (p.minWithdrawalKobo) setMinWithdrawal(p.minWithdrawalKobo);
    }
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
    const residual = earnings?.balance?.availableBalance || 0;
    if (residual < minWithdrawal) {
      toast.error(`Minimum withdrawal is ${formatNaira(minWithdrawal)}`);
      return;
    }
    if (!bank) {
      toast.error('Save a bank account first');
      return;
    }
    if (
      !window.confirm(
        `Withdraw ${formatNaira(residual)} to ${bank.accountName} (${bank.accountNumber})?`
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

  const residualAvailable = earnings?.balance?.availableBalance || 0;
  const totalEarned =
    earnings?.lifetime?.creatorNet != null
      ? Number(earnings.lifetime.creatorNet) || 0
      : Number(earnings?.balance?.totalEarned) ||
        (Number(earnings?.balance?.pendingBalance) || 0) +
          residualAvailable +
          (Number(earnings?.balance?.paidBalance) || 0);
  const canWithdraw = !walletBusy && !!bank && residualAvailable >= minWithdrawal;
  let why = '';
  if (!bank) why = 'Save a bank account so sales can be paid out automatically.';
  else if (residualAvailable < minWithdrawal && residualAvailable > 0) {
    why = `Residual balance is below the ${formatNaira(minWithdrawal)} minimum.`;
  } else if (residualAvailable <= 0) {
    why = 'Sales are paid to your bank automatically when a bank account is saved.';
  }

  if (authLoading || loading) {
    return (
      <div className="drops-page wallet-page" aria-busy="true" aria-label="Loading wallet">
        <Helmet>
          <title>Wallet · KRE8</title>
        </Helmet>
        <div className="drops-container">
          <h1 className="drops-headline">
            Your <span className="drops-headline-highlight">Wallet</span>
          </h1>
          <p className="drops-lead">Loading your balances…</p>
          <div className="wallet-bal" role="presentation">
            <div className="wallet-earn wallet-earn--av">
              <div className="wallet-earn-l">Total earned</div>
              <div className="wallet-earn-v" style={{ opacity: 0.35 }}>— —</div>
            </div>
            <div className="wallet-earn">
              <div className="wallet-earn-l">Sales</div>
              <div className="wallet-earn-v" style={{ opacity: 0.35 }}>—</div>
            </div>
            <div className="wallet-earn wallet-earn--life">
              <div className="wallet-earn-l">In wallet</div>
              <div className="wallet-earn-v" style={{ opacity: 0.35 }}>— —</div>
            </div>
          </div>
          <section className="wallet-sec">
            <h2>Bank account</h2>
            <div className="wallet-card" style={{ minHeight: 120, opacity: 0.55 }} />
          </section>
        </div>
      </div>
    );
  }

  return (
    <div className="drops-page wallet-page">
      <Helmet>
        <title>Wallet · KRE8</title>
      </Helmet>
      <div className="drops-container">
        <h1 className="drops-headline">
          Your <span className="drops-headline-highlight">Wallet</span>
        </h1>
        <p className="drops-lead">
          You keep 90% of every Drop sale. With a bank account saved, your share is sent to your bank
          automatically after each sale.
        </p>

        <div className="wallet-bal" role="list" aria-label="Balances">
          <div className="wallet-earn wallet-earn--av" role="listitem">
            <div className="wallet-earn-l">Total earned</div>
            <div className="wallet-earn-v">{formatNaira(totalEarned)}</div>
          </div>
          <div className="wallet-earn" role="listitem">
            <div className="wallet-earn-l">Sales</div>
            <div className="wallet-earn-v">{earnings?.lifetime?.salesCount || 0}</div>
          </div>
          <div className="wallet-earn wallet-earn--life" role="listitem">
            <div className="wallet-earn-l">In wallet</div>
            <div className="wallet-earn-v">{formatNaira(residualAvailable)}</div>
          </div>
        </div>

        <section className="wallet-sec" aria-labelledby="h-bank">
          <h2 id="h-bank">Bank account</h2>
          <p className="wallet-help">
            Save a Nigerian account (NUBAN) so KRE8 can pay your 90% share after each sale. Your name
            is verified with Paystack.
          </p>
          <div className="wallet-card">
            <label className="wallet-fl bank-search-label" ref={bankSearchRef}>
              <span>Bank</span>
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
                disabled={walletBusy}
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
            <label className="wallet-fl">
              <span>Account number</span>
              <input
                value={bankForm.accountNumber}
                onChange={(e) =>
                  setBankForm((f) => ({
                    ...f,
                    accountNumber: e.target.value.replace(/\D/g, '').slice(0, 10),
                  }))
                }
                placeholder="10 digits"
                inputMode="numeric"
                maxLength={10}
                disabled={walletBusy}
              />
            </label>
            <label className="wallet-fl">
              <span>Account name</span>
              <input
                value={bankForm.accountName}
                onChange={(e) => setBankForm((f) => ({ ...f, accountName: e.target.value }))}
                placeholder="Filled in when you verify"
                disabled={walletBusy}
              />
            </label>
            <div className="wallet-acts">
              <button
                type="button"
                className="wallet-btn"
                onClick={handleResolve}
                disabled={walletBusy}
              >
                Verify name
              </button>
              <button
                type="button"
                className="wallet-btn wallet-btn--p"
                onClick={handleSaveBank}
                disabled={walletBusy}
              >
                Save bank
              </button>
            </div>
            {bank ? (
              <p className="wallet-saved">
                Saved: {bank.accountName} · {bank.accountNumber}
                {bank.bankName ? ` · ${bank.bankName}` : ''}
              </p>
            ) : null}
          </div>
        </section>

        {residualAvailable > 0 ? (
          <section className="wallet-sec" aria-labelledby="h-wd">
            <h2 id="h-wd">Residual balance</h2>
            <p className="wallet-help">
              Amount still in your KRE8 wallet (for example before a bank was saved, or under the
              auto-payout minimum). You can withdraw when it reaches {formatNaira(minWithdrawal)}.
            </p>
            <div className="wallet-card">
              <button
                type="button"
                className="wallet-btn wallet-btn--p wallet-btn--big"
                onClick={handleWithdraw}
                disabled={!canWithdraw}
              >
                Withdraw {formatNaira(residualAvailable)}
              </button>
              {why ? <p className="wallet-why">{why}</p> : null}
            </div>
          </section>
        ) : null}

        {payouts.length > 0 ? (
          <section className="wallet-sec" aria-labelledby="h-ph">
            <h2 id="h-ph" style={{ marginBottom: 12 }}>
              Payout history
            </h2>
            <div className="wallet-card">
              <ul className="wallet-pay">
                {payouts.map((p) => {
                  const status = String(p.status || '').toLowerCase();
                  return (
                    <li key={p.id}>
                      <b>{formatNaira(p.amount)}</b>
                      <span className={`wallet-pill wallet-pill--${status}`}>{status}</span>
                      <span className="wallet-when">
                        {p.createdAt ? new Date(p.createdAt).toLocaleString() : ''}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>
          </section>
        ) : null}

        <p className="wallet-foot">
          Manage your Drops from your <Link to="/profile">profile</Link>.
        </p>
      </div>
    </div>
  );
};

export default WalletPage;
