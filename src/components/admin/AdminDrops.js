import React, { useCallback, useEffect, useState } from 'react';
import { LuSearch, LuPencil, LuTrash2, LuX } from 'react-icons/lu';
import { buildApiUrl } from '../../utils/api';
import { formatNaira } from '../../utils/money';
import { toast } from 'react-toastify';

const STATUSES = [
  { id: 'all', label: 'All' },
  { id: 'live', label: 'Live' },
  { id: 'draft', label: 'Draft' },
  { id: 'scheduled', label: 'Scheduled' },
  { id: 'closed', label: 'Closed' },
  { id: 'removed', label: 'Removed' },
];

const FRAME_SIZES = ['A4', 'A3', 'A2', 'A1'];

function formatWhen(iso) {
  if (!iso) return '—';
  try {
    return new Date(iso).toLocaleString();
  } catch {
    return '—';
  }
}

function formatPrice(price) {
  return formatNaira(Number(price) || 0, { freeLabel: 'Free' });
}

function parseSizeCode(d) {
  try {
    const raw = d && d.physicalSizeCodes;
    if (!raw) return 'A3';
    const arr = typeof raw === 'string' ? JSON.parse(raw) : raw;
    if (Array.isArray(arr) && arr[0]) return String(arr[0]).toUpperCase();
  } catch (e) {
    /* ignore */
  }
  return 'A3';
}

const AdminDrops = () => {
  const [drops, setDrops] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, totalCount: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [status, setStatus] = useState('all');
  const [search, setSearch] = useState('');
  const [debounced, setDebounced] = useState('');
  const [page, setPage] = useState(1);

  const [editDrop, setEditDrop] = useState(null);
  const [editForm, setEditForm] = useState({
    title: '',
    price: '',
    status: 'live',
    adminNotes: '',
    physicalEnabled: false,
    physicalPrice: '',
    physicalSizeCode: 'A3',
  });
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  useEffect(() => {
    const t = setTimeout(() => setDebounced(search.trim()), 300);
    return () => clearTimeout(t);
  }, [search]);

  useEffect(() => {
    setPage(1);
  }, [status, debounced]);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const token = localStorage.getItem('kre8_token');
      const params = new URLSearchParams({
        page: String(page),
        limit: '40',
        status,
      });
      if (debounced) params.set('q', debounced);
      const res = await fetch(buildApiUrl(`/admin/drops?${params}`), {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Failed to load drops');
      }
      setDrops(data.drops || []);
      setPagination(data.pagination || { page: 1, totalPages: 1, totalCount: 0 });
    } catch (err) {
      setError(err.message || 'Failed to load drops');
      setDrops([]);
    } finally {
      setLoading(false);
    }
  }, [page, status, debounced]);

  useEffect(() => {
    load();
  }, [load]);

  const openEdit = (d) => {
    setEditDrop(d);
    setEditForm({
      title: d.title || '',
      price: d.price > 0 ? String((Number(d.price) / 100).toFixed(2)) : '0',
      status: d.status || 'live',
      adminNotes: d.adminNotes || '',
      physicalEnabled: !!d.physicalEnabled,
      physicalPrice:
        d.physicalPrice != null && Number(d.physicalPrice) > 0
          ? String(Number(d.physicalPrice) / 100)
          : '',
      physicalSizeCode: parseSizeCode(d),
    });
  };

  const saveEdit = async () => {
    if (!editDrop) return;
    if (editForm.physicalEnabled && !editForm.physicalSizeCode) {
      toast.error('Pick a frame size');
      return;
    }
    setSaving(true);
    try {
      const token = localStorage.getItem('kre8_token');
      const priceNaira = parseFloat(editForm.price);
      const body = {
        title: editForm.title.trim(),
        status: editForm.status,
        adminNotes: editForm.adminNotes,
        price: Number.isFinite(priceNaira) ? priceNaira : 0,
        priceIsKobo: false,
        physicalEnabled: !!editForm.physicalEnabled,
        physicalPrice: editForm.physicalEnabled
          ? editForm.physicalPrice === ''
            ? 0
            : Number(editForm.physicalPrice) || 0
          : null,
        physicalSizeCode: editForm.physicalEnabled
          ? editForm.physicalSizeCode || 'A3'
          : null,
      };
      const res = await fetch(buildApiUrl(`/admin/drops/${editDrop.id}`), {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || data.error || 'Update failed');
      }
      toast.success('Drop updated');
      setEditDrop(null);
      load();
    } catch (err) {
      toast.error(err.message || 'Update failed');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (d) => {
    if (!d || deletingId) return;
    const ok = window.confirm(
      `Delete "${d.title || 'this Drop'}"?\n\nIf it has sales it will be soft-removed (buyers keep access). Otherwise it is permanently deleted.`
    );
    if (!ok) return;
    setDeletingId(d.id);
    try {
      const token = localStorage.getItem('kre8_token');
      const res = await fetch(buildApiUrl(`/admin/drops/${d.id}`), {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Delete failed');
      }
      toast.success(data.message || 'Drop deleted');
      load();
    } catch (err) {
      toast.error(err.message || 'Delete failed');
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="admin-drops-panel">
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center', marginBottom: 16 }}>
        <h2 style={{ margin: 0, flex: 1 }}>All Drops</h2>
        <span style={{ color: '#6b6a66', fontSize: 14 }}>{pagination.totalCount} total</span>
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginBottom: 16 }}>
        <div style={{ position: 'relative', flex: '1 1 220px' }}>
          <LuSearch style={{ position: 'absolute', left: 10, top: 12, opacity: 0.5 }} />
          <input
            type="search"
            placeholder="Search title, creator, email…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="table-select"
            style={{ width: '100%', paddingLeft: 32 }}
          />
        </div>
        <select className="table-select" value={status} onChange={(e) => setStatus(e.target.value)}>
          {STATUSES.map((s) => (
            <option key={s.id} value={s.id}>
              {s.label}
            </option>
          ))}
        </select>
      </div>

      {error ? <div style={{ marginBottom: 12, color: '#b42318' }}>{error}</div> : null}

      {loading ? (
        <div style={{ minHeight: 120, display: 'grid', placeItems: 'center' }}>Loading drops…</div>
      ) : drops.length === 0 ? (
        <div style={{ padding: 24, textAlign: 'center', border: '2px dashed #1c1c1c', borderRadius: 16 }}>
          <h3 style={{ marginTop: 0 }}>No drops found</h3>
          <p style={{ color: '#6b6a66' }}>Try another filter or search.</p>
        </div>
      ) : (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Drop</th>
                <th>Creator</th>
                <th>Price</th>
                <th>Status</th>
                <th>Sales</th>
                <th>Likes</th>
                <th>Created</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {drops.map((d) => {
                const creator = d.creator || {};
                const sales = (d._count && d._count.purchases) || 0;
                const likes = (d._count && d._count.likes) || 0;
                return (
                  <tr key={d.id}>
                    <td>
                      <div style={{ fontWeight: 700 }}>{d.title || 'Untitled'}</div>
                      <div style={{ fontSize: 12, color: '#6b6a66' }}>
                        {d.category || '—'} · {d.slug || d.id.slice(0, 8)}
                        {d.physicalEnabled ? ' · Print' : ''}
                      </div>
                    </td>
                    <td>
                      <div>{creator.fullName || creator.username || '—'}</div>
                      <div style={{ fontSize: 12, color: '#6b6a66' }}>
                        @{creator.username || '—'} · {creator.email || ''}
                      </div>
                    </td>
                    <td>{formatPrice(d.price)}</td>
                    <td>{d.status}</td>
                    <td>{sales}</td>
                    <td>{likes}</td>
                    <td style={{ whiteSpace: 'nowrap' }}>{formatWhen(d.createdAt)}</td>
                    <td>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button
                          type="button"
                          className="cp-bt"
                          title="Edit"
                          onClick={() => openEdit(d)}
                          style={{ padding: '6px 10px' }}
                        >
                          <LuPencil />
                        </button>
                        <button
                          type="button"
                          className="cp-bt"
                          title="Delete"
                          disabled={deletingId === d.id}
                          onClick={() => handleDelete(d)}
                          style={{ padding: '6px 10px', color: '#b42318' }}
                        >
                          <LuTrash2 />
                        </button>
                      </div>
                    </td>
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
              Page {pagination.page} / {pagination.totalPages}
            </span>
            <button
              type="button"
              className="cp-bt"
              disabled={page >= pagination.totalPages}
              onClick={() => setPage((p) => p + 1)}
            >
              Next
            </button>
          </div>
        </div>
      )}

      {editDrop ? (
        <div
          role="presentation"
          onClick={() => !saving && setEditDrop(null)}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 12000,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 20,
            background: 'rgba(28,28,28,0.45)',
          }}
        >
          <div
            style={{
              width: 'min(420px, 100%)',
              background: '#fff',
              border: '3px solid #1c1c1c',
              borderRadius: 16,
              boxShadow: '6px 6px 0 #1c1c1c',
              maxHeight: '90vh',
              overflow: 'auto',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '12px 14px',
              }}
            >
              <strong>Edit drop</strong>
              <button
                type="button"
                onClick={() => setEditDrop(null)}
                aria-label="Close"
                style={{ border: 0, background: 'transparent', cursor: 'pointer' }}
              >
                <LuX />
              </button>
            </div>
            <label style={{ display: 'block', padding: '6px 14px', fontSize: 13 }}>
              Title
              <input
                className="table-select"
                style={{ width: '100%', marginTop: 4 }}
                value={editForm.title}
                onChange={(e) => setEditForm((f) => ({ ...f, title: e.target.value }))}
              />
            </label>
            <label style={{ display: 'block', padding: '6px 14px', fontSize: 13 }}>
              Digital price (₦)
              <input
                className="table-select"
                style={{ width: '100%', marginTop: 4 }}
                type="number"
                min="0"
                step="0.01"
                value={editForm.price}
                onChange={(e) => setEditForm((f) => ({ ...f, price: e.target.value }))}
              />
            </label>
            <label style={{ display: 'block', padding: '6px 14px', fontSize: 13 }}>
              Status
              <select
                className="table-select"
                style={{ width: '100%', marginTop: 4 }}
                value={editForm.status}
                onChange={(e) => setEditForm((f) => ({ ...f, status: e.target.value }))}
              >
                {STATUSES.filter((s) => s.id !== 'all').map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label}
                  </option>
                ))}
              </select>
            </label>

            <label
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                padding: '10px 14px',
                fontSize: 13,
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              <input
                type="checkbox"
                checked={!!editForm.physicalEnabled}
                onChange={(e) =>
                  setEditForm((f) => ({
                    ...f,
                    physicalEnabled: e.target.checked,
                    physicalSizeCode: f.physicalSizeCode || 'A3',
                  }))
                }
              />
              Physical delivery (framed print)
            </label>
            {editForm.physicalEnabled ? (
              <div style={{ padding: '0 14px 8px' }}>
                <div style={{ fontSize: 13, marginBottom: 6, fontWeight: 600 }}>Frame size</div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                  {FRAME_SIZES.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setEditForm((f) => ({ ...f, physicalSizeCode: s }))}
                      style={{
                        padding: '8px 10px',
                        borderRadius: 10,
                        border:
                          editForm.physicalSizeCode === s
                            ? '3px solid #24844f'
                            : '2px solid #1c1c1c',
                        background: editForm.physicalSizeCode === s ? '#e8f6ee' : '#f4f1ec',
                        cursor: 'pointer',
                        fontWeight: 700,
                        fontFamily: 'inherit',
                      }}
                    >
                      {s}
                    </button>
                  ))}
                </div>
                <label style={{ display: 'block', marginTop: 10, fontSize: 13 }}>
                  Framed print price (₦)
                  <input
                    className="table-select"
                    style={{ width: '100%', marginTop: 4 }}
                    type="number"
                    min="0"
                    step="1"
                    value={editForm.physicalPrice}
                    onChange={(e) => setEditForm((f) => ({ ...f, physicalPrice: e.target.value }))}
                  />
                </label>
              </div>
            ) : null}

            <label style={{ display: 'block', padding: '6px 14px', fontSize: 13 }}>
              Admin notes
              <textarea
                className="table-select"
                style={{ width: '100%', marginTop: 4, minHeight: 72 }}
                value={editForm.adminNotes}
                onChange={(e) => setEditForm((f) => ({ ...f, adminNotes: e.target.value }))}
              />
            </label>
            <div style={{ display: 'flex', gap: 8, padding: 14 }}>
              <button type="button" className="cp-bt" onClick={() => setEditDrop(null)} disabled={saving}>
                Cancel
              </button>
              <button type="button" className="cp-bt cp-bt--p" onClick={saveEdit} disabled={saving}>
                {saving ? 'Saving…' : 'Save'}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
};

export default AdminDrops;
