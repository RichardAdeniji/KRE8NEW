import React, { useCallback, useEffect, useState } from 'react';
import { LuSearch } from 'react-icons/lu';
import { buildApiUrl } from '../../utils/api';
import { formatNaira } from '../../utils/money';
import { useUser } from '../../context/UserContext';

const PERIODS = [
  { id: '7d', label: '7 days' },
  { id: '30d', label: '30 days' },
  { id: '90d', label: '90 days' },
  { id: 'all', label: 'All time' },
];

const STATUSES = [
  { id: 'all', label: 'All' },
  { id: 'success', label: 'Success' },
  { id: 'pending', label: 'Pending' },
  { id: 'failed', label: 'Failed' },
  { id: 'refunded', label: 'Refunded' },
];

const CONFIRM_PHRASE = 'WIPE_DROPS_AND_EARNINGS';

function formatWhen(iso) {
  if (!iso) return '—';
  try {
    return new Date(iso).toLocaleString();
  } catch {
    return '—';
  }
}

function isSuperAdmin(user) {
  if (!user) return false;
  const role = String(user.role || '').toLowerCase();
  const userType = String(user.userType || '').toLowerCase();
  return role === 'super_admin' || userType === 'super_admin';
}

const AdminDropSales = () => {
  const { user } = useUser();
  const superAdmin = isSuperAdmin(user);

  const [sales, setSales] = useState([]);
  const [summary, setSummary] = useState(null);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, totalCount: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [period, setPeriod] = useState('30d');
  const [status, setStatus] = useState('all');
  const [search, setSearch] = useState('');
  const [debounced, setDebounced] = useState('');
  const [page, setPage] = useState(1);

  const [resetPreview, setResetPreview] = useState(null);
  const [resetConfirm, setResetConfirm] = useState('');
  const [resetBusy, setResetBusy] = useState(false);
  const [resetMsg, setResetMsg] = useState('');
  const [resetErr, setResetErr] = useState('');

  useEffect(() => {
    const t = setTimeout(() => setDebounced(search.trim()), 300);
    return () => clearTimeout(t);
  }, [search]);

  useEffect(() => {
    setPage(1);
  }, [period, status, debounced]);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const token = localStorage.getItem('kre8_token');
      const params = new URLSearchParams({
        page: String(page),
        limit: '50',
        period,
        status,
      });
      if (debounced) params.set('search', debounced);

      const res = await fetch(buildApiUrl(`/admin/drops-sales?${params}`), {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        setError(data.message || 'Failed to load sales');
        setSales([]);
        return;
      }
      setSales(data.sales || []);
      setSummary(data.summary || null);
      setPagination(data.pagination || { page: 1, totalPages: 1, totalCount: 0 });
    } catch {
      setError('Network error');
      setSales([]);
    } finally {
      setLoading(false);
    }
  }, [page, period, status, debounced]);

  useEffect(() => {
    load();
  }, [load]);

  const loadResetPreview = useCallback(async () => {
    if (!superAdmin) return;
    try {
      const token = localStorage.getItem('kre8_token');
      const res = await fetch(buildApiUrl('/admin/commerce/reset-preview'), {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.success) {
        setResetPreview(data.before || null);
      }
    } catch {
      /* ignore preview errors */
    }
  }, [superAdmin]);

  useEffect(() => {
    loadResetPreview();
  }, [loadResetPreview]);

  const runCommerceReset = async ({ dryRun }) => {
    setResetBusy(true);
    setResetMsg('');
    setResetErr('');
    try {
      const token = localStorage.getItem('kre8_token');
      const body = dryRun
        ? { dryRun: true, clearPayoutHistory: true }
        : {
            confirm: CONFIRM_PHRASE,
            clearPayoutHistory: true,
            dryRun: false,
          };

      if (!dryRun && resetConfirm.trim() !== CONFIRM_PHRASE) {
        setResetErr(`Type ${CONFIRM_PHRASE} exactly to confirm.`);
        setResetBusy(false);
        return;
      }

      if (!dryRun) {
        const ok = window.confirm(
          'This permanently deletes ALL drops, purchases, and payout history, and zeros every creator wallet.\n\nUsers and bank accounts stay.\n\nContinue?'
        );
        if (!ok) {
          setResetBusy(false);
          return;
        }
      }

      const res = await fetch(buildApiUrl('/admin/commerce/reset'), {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(body),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        setResetErr(data.message || 'Reset failed');
        return;
      }

      if (dryRun) {
        setResetPreview(data.before || null);
        setResetMsg(
          `Dry run OK — would remove ${data.before?.drops ?? '?'} drops, ${data.before?.dropPurchases ?? '?'} purchases, zero ${data.before?.creatorBalances ?? '?'} balances.`
        );
      } else {
        setResetMsg(
          `Wiped: ${data.deleted?.drops ?? 0} drops, ${data.deleted?.dropPurchases ?? 0} purchases, ${data.deleted?.creatorPayouts ?? 0} payouts; ${data.deleted?.balancesZeroed ?? 0} wallets zeroed.`
        );
        setResetConfirm('');
        setResetPreview(data.after || null);
        await load();
        await loadResetPreview();
      }
    } catch {
      setResetErr('Network error');
    } finally {
      setResetBusy(false);
    }
  };

  return (
    <div className="admin-drop-sales">
      <div className="admin-header">
        <h1>Drop sales</h1>
        <p>Platform-wide purchase history · 10% commission · amounts in NGN</p>
      </div>

      {summary && (
        <div className="stats-grid admin-drop-sales-stats">
          <div className="stat-card">
            <span className="stat-label">Successful sales</span>
            <span className="stat-value">{summary.salesCount}</span>
          </div>
          <div className="stat-card">
            <span className="stat-label">Gross volume</span>
            <span className="stat-value">{formatNaira(summary.grossAmount)}</span>
          </div>
          <div className="stat-card">
            <span className="stat-label">Platform fees (10%)</span>
            <span className="stat-value">{formatNaira(summary.commissionAmount)}</span>
          </div>
          <div className="stat-card">
            <span className="stat-label">Creator net</span>
            <span className="stat-value">{formatNaira(summary.creatorNet)}</span>
          </div>
        </div>
      )}

      <div className="data-table-container">
        <div className="table-controls">
          <div className="search-bar">
            <LuSearch className="search-icon" />
            <input
              type="search"
              placeholder="Search drop, buyer, reference…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="filter-options admin-drop-sales-filters">
            <select
              className="table-select"
              value={period}
              onChange={(e) => setPeriod(e.target.value)}
              aria-label="Period"
            >
              {PERIODS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
            </select>
            <select
              className="table-select"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              aria-label="Status"
            >
              {STATUSES.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {loading && (
          <div className="empty-state">
            <p>Loading sales…</p>
          </div>
        )}

        {!loading && error && (
          <div className="empty-state">
            <p style={{ color: '#b91c1c' }}>{error}</p>
          </div>
        )}

        {!loading && !error && sales.length === 0 && (
          <div className="empty-state">
            <p>No Drop sales in this filter yet.</p>
          </div>
        )}

        {!loading && sales.length > 0 && (
          <div className="admin-table-scroll">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>When</th>
                  <th>Drop</th>
                  <th>Buyer</th>
                  <th>Creator</th>
                  <th>Gross</th>
                  <th>Fee</th>
                  <th>Creator net</th>
                  <th>Status</th>
                  <th>Reference</th>
                </tr>
              </thead>
              <tbody>
                {sales.map((row) => {
                  const tx = row.transaction;
                  return (
                    <tr key={row.id}>
                      <td>{formatWhen(row.paidAt || row.createdAt)}</td>
                      <td>
                        <div className="user-cell">
                          {row.drop?.coverImage ? (
                            <img
                              src={row.drop.coverImage}
                              alt=""
                              className="user-avatar-sm"
                              style={{ objectFit: 'cover' }}
                            />
                          ) : (
                            <div className="user-avatar-sm">D</div>
                          )}
                          <div>
                            <div className="user-name-cell">{row.drop?.title || '—'}</div>
                            <div style={{ fontSize: '0.8rem', color: 'var(--color-muted, #6B6A66)' }}>
                              {row.drop?.category}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td>
                        <div className="user-name-cell">{row.buyer?.fullName || '—'}</div>
                        <div style={{ fontSize: '0.8rem', color: 'var(--color-muted, #6B6A66)' }}>
                          {row.buyer?.username ? `@${row.buyer.username}` : row.buyer?.email}
                        </div>
                      </td>
                      <td>
                        <div className="user-name-cell">{row.drop?.creator?.fullName || '—'}</div>
                        <div style={{ fontSize: '0.8rem', color: 'var(--color-muted, #6B6A66)' }}>
                          {row.drop?.creator?.username
                            ? `@${row.drop.creator.username}`
                            : row.drop?.creator?.email}
                        </div>
                      </td>
                      <td>{formatNaira(tx?.grossAmount ?? row.amount)}</td>
                      <td>{formatNaira(tx?.commissionAmount)}</td>
                      <td>{formatNaira(tx?.creatorNet)}</td>
                      <td>
                        <span className={`status-pill ${row.paymentStatus}`}>
                          {row.paymentStatus}
                        </span>
                      </td>
                      <td
                        style={{
                          fontFamily: 'ui-monospace, monospace',
                          fontSize: '0.75rem',
                          maxWidth: 140,
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                        title={row.providerReference || row.idempotencyKey || ''}
                      >
                        {row.providerReference || row.idempotencyKey || '—'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {pagination.totalPages > 1 && (
          <div className="admin-table-pagination">
            <button
              type="button"
              className="admin-pagination-btn"
              disabled={page <= 1 || loading}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              Previous
            </button>
            <span className="admin-pagination-info">
              Page {pagination.page} of {pagination.totalPages} · {pagination.totalCount} total
            </span>
            <button
              type="button"
              className="admin-pagination-btn"
              disabled={page >= pagination.totalPages || loading}
              onClick={() => setPage((p) => p + 1)}
            >
              Next
            </button>
          </div>
        )}
      </div>

      {summary && summary.refundedCount > 0 && (
        <p style={{ marginTop: '1rem', color: 'var(--color-muted, #6B6A66)', fontSize: '0.85rem' }}>
          Refunded in period: <strong>{summary.refundedCount}</strong>
        </p>
      )}

      {superAdmin && (
        <div
          className="admin-commerce-reset"
          style={{
            marginTop: '2rem',
            padding: '1.25rem 1.35rem',
            background: '#EAE5DF',
            border: '3px solid #1A1A1A',
            borderRadius: 18,
            boxShadow: '4px 4px 0 #1A1A1A',
          }}
        >
          <h2
            style={{
              margin: '0 0 0.35rem',
              fontSize: '1.15rem',
              fontWeight: 800,
              letterSpacing: '-0.02em',
              color: '#1A1A1A',
            }}
          >
            Danger zone · Commerce reset
          </h2>
          <p style={{ margin: '0 0 1rem', fontSize: '0.9rem', lineHeight: 1.5, color: '#3D3D3D' }}>
            Deletes <strong>all drops</strong>, purchases, entitlements, and payout history, and zeros
            every creator wallet. Users and bank accounts are kept. R2 / Stream files are not deleted.
          </p>

          {resetPreview && (
            <p
              style={{
                margin: '0 0 1rem',
                fontSize: '0.85rem',
                fontFamily: 'ui-monospace, monospace',
                color: '#1A1A1A',
              }}
            >
              Now: {resetPreview.drops} drops · {resetPreview.dropPurchases} purchases ·{' '}
              {resetPreview.creatorPayouts} payouts · balances{' '}
              {formatNaira(
                (resetPreview.balanceTotalsKobo?.pending || 0) +
                  (resetPreview.balanceTotalsKobo?.available || 0) +
                  (resetPreview.balanceTotalsKobo?.paid || 0)
              )}
            </p>
          )}

          <label
            style={{
              display: 'block',
              fontSize: '0.8rem',
              fontWeight: 700,
              marginBottom: 6,
              color: '#1A1A1A',
            }}
          >
            Type <code>{CONFIRM_PHRASE}</code> to enable wipe
          </label>
          <input
            type="text"
            value={resetConfirm}
            onChange={(e) => setResetConfirm(e.target.value)}
            placeholder={CONFIRM_PHRASE}
            autoComplete="off"
            spellCheck={false}
            disabled={resetBusy}
            style={{
              width: '100%',
              maxWidth: 420,
              padding: '10px 12px',
              border: '3px solid #1A1A1A',
              borderRadius: 12,
              fontSize: '0.9rem',
              marginBottom: '0.85rem',
              boxSizing: 'border-box',
            }}
          />

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
            <button
              type="button"
              disabled={resetBusy}
              onClick={() => runCommerceReset({ dryRun: true })}
              style={{
                padding: '10px 16px',
                fontWeight: 800,
                border: '3px solid #1A1A1A',
                borderRadius: 999,
                background: '#fff',
                boxShadow: '3px 3px 0 #1A1A1A',
                cursor: resetBusy ? 'wait' : 'pointer',
              }}
            >
              Dry run
            </button>
            <button
              type="button"
              disabled={resetBusy || resetConfirm.trim() !== CONFIRM_PHRASE}
              onClick={() => runCommerceReset({ dryRun: false })}
              style={{
                padding: '10px 16px',
                fontWeight: 800,
                border: '3px solid #1A1A1A',
                borderRadius: 999,
                background: resetConfirm.trim() === CONFIRM_PHRASE ? '#F87171' : '#c4c0ba',
                color: '#1A1A1A',
                boxShadow: '3px 3px 0 #1A1A1A',
                cursor:
                  resetBusy || resetConfirm.trim() !== CONFIRM_PHRASE ? 'not-allowed' : 'pointer',
              }}
            >
              {resetBusy ? 'Working…' : 'Wipe all drops & earnings'}
            </button>
          </div>

          {resetMsg && (
            <p style={{ margin: '0.85rem 0 0', fontSize: '0.9rem', color: '#238550', fontWeight: 600 }}>
              {resetMsg}
            </p>
          )}
          {resetErr && (
            <p style={{ margin: '0.85rem 0 0', fontSize: '0.9rem', color: '#b91c1c', fontWeight: 600 }}>
              {resetErr}
            </p>
          )}
        </div>
      )}
    </div>
  );
};

export default AdminDropSales;
