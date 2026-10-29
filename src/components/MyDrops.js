import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'react-toastify';
import { buildApiUrl } from '../utils/api';
import { fetchMyDrops, deleteDrop } from '../utils/dropsApi';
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

function isFreeDrop(drop) {
  if (!drop) return true;
  if (drop.isFree === true) return true;
  return !(Number(drop.price) > 0);
}

const MyDrops = () => {
  const [drops, setDrops] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);

  const load = async () => {
    setLoading(true);
    try {
      const d = await fetchMyDrops({ limit: 50 });
      if (d.success) setDrops(d.drops || []);
      else toast.error(d.message || 'Failed to load Drops');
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

      {loading && <p className="muted">Loading…</p>}

      {!loading && drops.length === 0 && (
        <div className="my-drops-empty">
          <p>No Drops yet.</p>
          <Link to="/drops/create" className="my-drops-create">
            Create your first Drop
          </Link>
        </div>
      )}

      {!loading && drops.length > 0 && (
        <ul className="my-drops-list">
          {drops.map((drop) => {
            const free = isFreeDrop(drop);
            return (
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
                      {free ? (
                        <span className="my-drops-free-label">Free</span>
                      ) : (
                        <>
                          {formatNaira(drop.price)}
                          {' · '}
                          {drop._count?.purchases ?? 0} sales
                        </>
                      )}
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
            );
          })}
        </ul>
      )}
    </div>
  );
};

export default MyDrops;
