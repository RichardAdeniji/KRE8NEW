import React, { useCallback, useEffect, useState } from 'react';
import { LuSearch } from 'react-icons/lu';
import { buildApiUrl } from '../../utils/api';
import { formatNaira } from '../../utils/money';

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
    </div>
  );
};

export default AdminDropSales;
