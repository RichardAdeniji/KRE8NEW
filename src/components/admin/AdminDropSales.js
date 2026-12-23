import React, { useCallback, useEffect, useState } from 'react';
import { LuSearch } from 'react-icons/lu';
import { buildApiUrl } from '../../utils/api';
import { formatNaira } from '../../utils/money';
import { useUser } from '../../context/UserContext';
import AdminDrops from './AdminDrops';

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
  const [salesView, setSalesView] = useState('sales');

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
    if (salesView !== 'sales') return;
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
      setSales(data.sales || data.purchases || []);
      setSummary(data.summary || null);
      setPagination(data.pagination || { page: 1, totalPages: 1, totalCount: 0 });
    } catch (e) {
      setError(e.message || 'Failed to load sales');
      setSales([]);
    } finally {
      setLoading(false);
    }
  }, [page, period, status, debounced, salesView]);

  useEffect(() => {
    load();
  }, [load]);

  const loadResetPreview = async () => {
    setResetErr('');
    setResetMsg('');
    try {
      const token = localStorage.getItem('kre8_token');
      const res = await fetch(buildApiUrl('/admin/commerce/reset-preview'), {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        setResetErr(data.message || 'Could not load reset preview');
        return;
      }
      setResetPreview(data.before || data);
    } catch (e) {
      setResetErr(e.message || 'Could not load reset preview');
    }
  };

  const runReset = async (dryRun) => {
    if (!dryRun && resetConfirm !== CONFIRM_PHRASE) {
      setResetErr(`Type ${CONFIRM_PHRASE} to confirm`);
      return;
    }
    setResetBusy(true);
    setResetErr('');
    setResetMsg('');
    try {
      const token = localStorage.getItem('kre8_token');
      const res = await fetch(buildApiUrl('/admin/commerce/reset'), {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          confirm: CONFIRM_PHRASE,
          dryRun: !!dryRun,
          clearPayoutHistory: true,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        setResetErr(data.message || 'Reset failed');
        return;
      }
      setResetMsg(dryRun ? 'Dry run OK — no changes written' : 'Commerce wipe completed');
      if (!dryRun) {
        setResetConfirm('');
        load();
      }
    } catch (e) {
      setResetErr(e.message || 'Reset failed');
    } finally {
      setResetBusy(false);
    }
  };

  return (
    <>
      <div style={{ display: 'flex', gap: 8, marginBottom: 16, flexWrap: 'wrap' }}>
        <button
          type="button"
          className={'cp-bt' + (salesView === 'sales' ? ' cp-bt--p' : '')}
          onClick={() => setSalesView('sales')}
        >
          Sales
        </button>
        <button
          type="button"
          className={'cp-bt' + (salesView === 'all' ? ' cp-bt--p' : '')}
          onClick={() => setSalesView('all')}
        >
          All drops
        </button>
      </div>

      {salesView === 'all' ? (
        <AdminDrops />
      ) : (
        <div className="admin-drop-sales">
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginBottom: 16 }}>
            <div style={{ position: 'relative', flex: '1 1 220px' }}>
              <LuSearch style={{ position: 'absolute', left: 10, top: 12, opacity: 0.5 }} />
              <input
                type="search"
                placeholder="Search drop, buyer…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="table-select"
                style={{ width: '100%', paddingLeft: 32 }}
              />
            </div>
            <select className="table-select" value={period} onChange={(e) => setPeriod(e.target.value)}>
              {PERIODS.map((p) => (
                <option key={p.id} value={p.id}>{p.label}</option>
              ))}
            </select>
            <select className="table-select" value={status} onChange={(e) => setStatus(e.target.value)}>
              {STATUSES.map((s) => (
                <option key={s.id} value={s.id}>{s.label}</option>
              ))}
            </select>
          </div>

          {summary ? (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginBottom: 16 }}>
              <div className="stat-card" style={{ minWidth: 140 }}>
                <div className="stat-label">Gross</div>
                <div className="stat-value">{formatNaira(summary.grossKobo || summary.gross || 0)}</div>
              </div>
              <div className="stat-card" style={{ minWidth: 140 }}>
                <div className="stat-label">Sales</div>
                <div className="stat-value">{summary.count || pagination.totalCount || 0}</div>
              </div>
            </div>
          ) : null}

          {error ? <div style={{ color: '#b42318', marginBottom: 12 }}>{error}</div> : null}

          {loading ? (
            <div style={{ minHeight: 100, display: 'grid', placeItems: 'center' }}>Loading sales…</div>
          ) : (
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>When</th>
                    <th>Drop</th>
                    <th>Buyer</th>
                    <th>Amount</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {(sales || []).map((row) => {
                    const drop = row.drop || {};
                    const buyer = row.buyer || row.user || {};
                    return (
                      <tr key={row.id}>
                        <td style={{ whiteSpace: 'nowrap' }}>{formatWhen(row.createdAt || row.paidAt)}</td>
                        <td>{drop.title || row.dropTitle || '—'}</td>
                        <td>{buyer.email || buyer.fullName || buyer.username || '—'}</td>
                        <td>{formatNaira(row.amountKobo || row.amount || 0)}</td>
                        <td>{row.status || '—'}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              <div className="admin-table-pagination">
                <button type="button" className="cp-bt" disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>
                  Prev
                </button>
                <span>
                  Page {pagination.page || page} / {pagination.totalPages || 1}
                </span>
                <button
                  type="button"
                  className="cp-bt"
                  disabled={page >= (pagination.totalPages || 1)}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next
                </button>
              </div>
            </div>
          )}

          {superAdmin ? (
            <div style={{ marginTop: 28, padding: 16, border: '2px solid #b91c1c', borderRadius: 12 }}>
              <h3 style={{ marginTop: 0, color: '#b91c1c' }}>Danger zone</h3>
              <p style={{ color: '#6b6a66', fontSize: 14 }}>
                Wipe all drops and earnings. Type <code>{CONFIRM_PHRASE}</code> to confirm.
              </p>
              <button type="button" className="cp-bt" onClick={loadResetPreview} style={{ marginRight: 8 }}>
                Preview counts
              </button>
              {resetPreview ? (
                <pre style={{ fontSize: 12, background: '#f4f1ec', padding: 10, borderRadius: 8 }}>
                  {JSON.stringify(resetPreview, null, 2)}
                </pre>
              ) : null}
              <input
                className="table-select"
                style={{ width: '100%', margin: '10px 0' }}
                placeholder={CONFIRM_PHRASE}
                value={resetConfirm}
                onChange={(e) => setResetConfirm(e.target.value)}
              />
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <button type="button" className="cp-bt" disabled={resetBusy} onClick={() => runReset(true)}>
                  Dry run
                </button>
                <button
                  type="button"
                  className="cp-bt"
                  disabled={resetBusy || resetConfirm !== CONFIRM_PHRASE}
                  onClick={() => runReset(false)}
                  style={{ color: '#b91c1c' }}
                >
                  Wipe for real
                </button>
              </div>
              {resetMsg ? (
                <p style={{ margin: '0.85rem 0 0', fontSize: '0.9rem', color: '#238550', fontWeight: 600 }}>
                  {resetMsg}
                </p>
              ) : null}
              {resetErr ? (
                <p style={{ margin: '0.85rem 0 0', fontSize: '0.9rem', color: '#b91c1c', fontWeight: 600 }}>
                  {resetErr}
                </p>
              ) : null}
            </div>
          ) : null}
        </div>
      )}
    </>
  );
};

export default AdminDropSales;
