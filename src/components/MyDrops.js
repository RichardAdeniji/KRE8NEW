import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'react-toastify';
import { buildApiUrl } from '../utils/api';
import { fetchMyDrops, fetchEarnings, deleteDrop } from '../utils/dropsApi';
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

  useEffect(() => {
    load();
  }, []);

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
          Earnings
        </button>
      </div>

      {loading && <p className="muted">Loading…</p>}

      {!loading && tab === 'earnings' && earnings && (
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
              {earnings.lifetime?.salesCount || 0} · {formatNaira(earnings.lifetime?.creatorNet)}
            </strong>
          </div>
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
                <div>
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
                {['draft', 'scheduled'].includes(drop.status) && (
                  <>
                    <Link to={`/drops/${drop.id}/edit`}>Edit</Link>
                    <button
                      type="button"
                      onClick={() => handlePublish(drop.id)}
                      disabled={busyId === drop.id}
                    >
                      Publish
                    </button>
                  </>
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
