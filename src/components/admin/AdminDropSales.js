import React, { useCallback, useEffect, useState } from 'react';
import { buildApiUrl } from '../../utils/api';
import { formatNaira } from '../../utils/money';
import './AdminDropSales.css';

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

function formatWhen(iso) {
  if (!iso) return '—';
  try {
    return new Date(iso).toLocaleString();
  } catch {
    return '—';
  }
}

const AdminDropSales = () => {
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

  return (
    <div className="admin-drop-sales">
      <div className="admin-drop-sales-header">
        <div>
          <h2>Drop sales</h2>
          <p className="admin-drop-sales-sub">
            Platform-wide purchase history · 10% commission · amounts in NGN
          </p>
        </div>
      </div>

      {summary && (
        <div className="admin-drop-sales-summary">
          <div className="ads-stat">
            <span>Successful sales</span>
            <strong>{summary.salesCount}</strong>
          </div>
          <div className="ads-stat">
            <span>Gross volume</span>
            <strong>{formatNaira(summary.grossAmount)}</strong>
          </div>
          <div className="ads-stat">
            <span>Platform fees (10%)</span>
            <strong>{formatNaira(summary.commissionAmount)}</strong>
          </div>
          <div className="ads-stat">
            <span>Creator net</span>
            <strong>{formatNaira(summary.creatorNet)}</strong>
          </div>
          <div className="ads-stat">
            <span>Refunded</span>
            <strong>{summary.refundedCount}</strong>
          </div>
        </div>
      )}

      <div className="admin-drop-sales-filters">
        <input
          type="search"
          placeholder="Search drop, buyer, reference…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="ads-search"
        />
        <div className="ads-chips" role="group" aria-label="Period">
          {PERIODS.map((p) => (
            <button
              key={p.id}
              type="button"
              className={period === p.id ? 'active' : ''}
              onClick={() => setPeriod(p.id)}
            >
              {p.label}
            </button>
          ))}
        </div>
        <div className="ads-chips" role="group" aria-label="Status">
          {STATUSES.map((s) => (
            <button
              key={s.id}
              type="button"
              className={status === s.id ? 'active' : ''}
              onClick={() => setStatus(s.id)}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      {loading && <p className="ads-muted">Loading sales…</p>}
      {!loading && error && <p className="ads-error">{error}</p>}
      {!loading && !error && sales.length === 0 && (
        <p className="ads-muted">No Drop sales in this filter yet.</p>
      )}

      {!loading && sales.length > 0 && (
        <div className="ads-table-wrap">
          <table className="ads-table">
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
                      <div className="ads-drop-cell">
                        {row.drop?.coverImage ? (
                          <img src={row.drop.coverImage} alt="" />
                        ) : (
                          <div className="ads-drop-ph" />
                        )}
                        <div>
                          <div className="ads-strong">{row.drop?.title || '—'}</div>
                          <div className="ads-muted">{row.drop?.category}</div>
                        </div>
                      </div>
                    </td>
                    <td>
                      <div className="ads-strong">{row.buyer?.fullName || '—'}</div>
                      <div className="ads-muted">
                        {row.buyer?.username ? `@${row.buyer.username}` : row.buyer?.email}
                      </div>
                    </td>
                    <td>
                      <div className="ads-strong">{row.drop?.creator?.fullName || '—'}</div>
                      <div className="ads-muted">
                        {row.drop?.creator?.username
                          ? `@${row.drop.creator.username}`
                          : row.drop?.creator?.email}
                      </div>
                    </td>
                    <td>{formatNaira(tx?.grossAmount ?? row.amount)}</td>
                    <td>{formatNaira(tx?.commissionAmount)}</td>
                    <td>{formatNaira(tx?.creatorNet)}</td>
                    <td>
                      <span className={`ads-status ads-status--${row.paymentStatus}`}>
                        {row.paymentStatus}
                      </span>
                    </td>
                    <td className="ads-ref">{row.providerReference || row.idempotencyKey || '—'}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {pagination.totalPages > 1 && (
        <div className="ads-pager">
          <button
            type="button"
            disabled={page <= 1 || loading}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
          >
            Previous
          </button>
          <span>
            Page {pagination.page} of {pagination.totalPages} · {pagination.totalCount} total
          </span>
          <button
            type="button"
            disabled={page >= pagination.totalPages || loading}
            onClick={() => setPage((p) => p + 1)}
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
};

export default AdminDropSales;
