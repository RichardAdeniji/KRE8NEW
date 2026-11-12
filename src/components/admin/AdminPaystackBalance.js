import React, { useCallback, useEffect, useState } from 'react';
import { LuWallet, LuUsers, LuPackage } from 'react-icons/lu';
import { buildApiUrl } from '../../utils/api';
import { formatNaira } from '../../utils/money';
import './AdminPaystackBalance.css';

/**
 * Live Paystack integration balance vs KRE8 creator liability.
 * Uses GET /api/admin/finance/reconciliation
 */
const AdminPaystackBalance = () => {
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const token = localStorage.getItem('kre8_token');
      const res = await fetch(buildApiUrl('/admin/finance/reconciliation'), {
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = await res.json();
      if (res.ok && json.success) {
        setReport(json);
      } else {
        setReport(json?.kre8 ? json : null);
        setError(json?.error || json?.message || 'Could not load Paystack balance');
      }
    } catch (err) {
      setError('Could not reach finance reconciliation');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const balance = report?.paystack?.balance ?? 0;
  const liability =
    report?.comparison?.creatorLiability ?? report?.kre8?.creatorLiability ?? 0;
  const surplus = report?.comparison?.paystackMinusLiability ?? 0;
  const canCover = report?.comparison?.canCoverCreatorLiability;
  const commission = report?.kre8?.lifetimeLedger?.commissionAmount ?? 0;
  const salesCount = report?.kre8?.lifetimeLedger?.salesCount ?? 0;

  return (
    <section className="admin-finance-block" aria-label="Paystack balance">
      <div className="admin-finance-head">
        <div>
          <h2 className="admin-finance-title">Paystack balance</h2>
          <p className="admin-finance-sub">
            Live integration balance from Paystack vs what KRE8 still owes creators.
          </p>
        </div>
        <button
          type="button"
          className="admin-finance-refresh"
          disabled={loading}
          onClick={load}
        >
          {loading ? 'Refreshing…' : 'Refresh balance'}
        </button>
      </div>

      {error ? (
        <div className="admin-finance-alert" role="alert">
          {error}
          <span className="admin-finance-alert-note">
            Check PAYSTACK_SECRET_KEY and that the secret key matches live vs test mode.
          </span>
        </div>
      ) : null}

      <div className="stats-grid admin-finance-grid">
        <div className="stat-card stat-card--finance">
          <div className="stat-icon-wrapper green">
            <LuWallet />
          </div>
          <span className="stat-value">
            {loading && !report ? '…' : formatNaira(balance)}
          </span>
          <span className="stat-label">Paystack balance</span>
          <span className="stat-note">
            Confirmed NGN on your Paystack integration
            {report?.at
              ? ` · ${new Date(report.at).toLocaleString('en-NG', {
                  dateStyle: 'medium',
                  timeStyle: 'short',
                })}`
              : ''}
          </span>
        </div>

        <div className="stat-card stat-card--finance">
          <div className="stat-icon-wrapper orange">
            <LuUsers />
          </div>
          <span className="stat-value">
            {loading && !report ? '…' : formatNaira(liability)}
          </span>
          <span className="stat-label">Creator liability</span>
          <span className="stat-note">
            Available + pending + open payouts still owed on-platform
          </span>
        </div>

        <div
          className={
            'stat-card stat-card--finance' +
            (canCover === false
              ? ' stat-card--warn'
              : canCover
                ? ' stat-card--ok'
                : '')
          }
        >
          <div className="stat-icon-wrapper purple">
            <LuWallet />
          </div>
          <span className="stat-value">
            {loading && !report ? '…' : formatNaira(surplus)}
          </span>
          <span className="stat-label">{surplus < 0 ? 'Shortfall' : 'Surplus'}</span>
          <span
            className={
              'stat-note' +
              (canCover === false
                ? ' stat-note--danger'
                : canCover
                  ? ' stat-note--ok'
                  : '')
            }
          >
            {canCover === false
              ? 'Paystack cannot cover creator liability — check failed transfers or withdrawals'
              : canCover
                ? 'Balance covers what creators are still owed'
                : 'Compare Paystack cash to on-platform obligations'}
          </span>
        </div>

        <div className="stat-card stat-card--finance">
          <div className="stat-icon-wrapper blue">
            <LuPackage />
          </div>
          <span className="stat-value">
            {loading && !report ? '…' : formatNaira(commission)}
          </span>
          <span className="stat-label">Lifetime commission</span>
          <span className="stat-note">{salesCount} successful sales on ledger</span>
        </div>
      </div>
    </section>
  );
};

export default AdminPaystackBalance;
