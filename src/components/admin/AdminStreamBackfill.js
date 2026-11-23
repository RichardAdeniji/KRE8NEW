import React, { useCallback, useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import { buildApiUrl } from '../../utils/api';

export default function AdminStreamBackfill() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [running, setRunning] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [progress, setProgress] = useState(null);

  const authHeaders = () => ({
    Authorization: `Bearer ${localStorage.getItem('kre8_token')}`,
    'Content-Type': 'application/json',
  });

  const loadStatus = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(buildApiUrl('/admin/stream/backfill-status'), {
        headers: authHeaders(),
      });
      const json = await res.json();
      if (res.ok && json.success) {
        setStats(json);
      } else {
        setStats({ success: false, message: json.message || 'Could not load status' });
      }
    } catch (e) {
      setStats({ success: false, message: 'Network error loading Stream status' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStatus();
  }, [loadStatus]);

  const syncStatus = async () => {
    if (syncing || running) return;
    setSyncing(true);
    try {
      const res = await fetch(buildApiUrl('/admin/stream/sync-status'), {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({ limit: 50 }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        toast.error(json.message || 'Could not sync status from Cloudflare');
        return;
      }
      if (json.stats) setStats(json.stats);
      else await loadStatus();

      const ready = Number(json.becameReady) || 0;
      const pending = Number(json.stillPending) || 0;
      const errored = Number(json.errored) || 0;
      if (ready > 0) {
        toast.success(`${ready} video(s) now ready for HLS`);
      } else if (errored > 0) {
        toast.warn(`${errored} failed on Stream · ${pending} still encoding`);
      } else {
        toast.info(
          pending
            ? `Still encoding (${pending}). Check again in a few minutes.`
            : 'Nothing pending to sync'
        );
      }
    } catch (e) {
      toast.error('Network error while syncing Stream status');
    } finally {
      setSyncing(false);
    }
  };

  const runAll = async () => {
    if (running) return;
    if (!stats?.streamConfigured) {
      toast.error('Stream is not configured on the server (env vars).');
      return;
    }
    const need = Number(stats.needsBackfill) || 0;
    if (need <= 0) {
      toast.info('Nothing left to send — all videos are already on Stream (or none exist).');
      return;
    }
    if (
      !window.confirm(
        `Send ${need} existing video(s) to Cloudflare Stream?\n\nThis runs in batches and is safe to repeat. Videos keep playing from R2 until encoding finishes.`
      )
    ) {
      return;
    }

    setRunning(true);
    setProgress({ done: 0, failed: 0, remaining: need, message: 'Starting…' });

    let totalEnqueued = 0;
    let totalFailed = 0;
    let safety = 0;
    const maxRounds = 100;

    try {
      while (safety < maxRounds) {
        safety += 1;
        const res = await fetch(buildApiUrl('/admin/stream/backfill'), {
          method: 'POST',
          headers: authHeaders(),
          body: JSON.stringify({ limit: 25 }),
        });
        const json = await res.json();
        if (!res.ok || !json.success) {
          toast.error(json.message || 'Backfill batch failed');
          break;
        }

        totalEnqueued += Number(json.enqueued) || 0;
        totalFailed += Number(json.failed) || 0;
        const remaining = Number(json.remaining ?? json.stats?.needsBackfill) || 0;

        setProgress({
          done: totalEnqueued,
          failed: totalFailed,
          remaining,
          message: `Processed batch ${safety}… ${remaining} left`,
        });

        if (json.stats) setStats(json.stats);

        if ((Number(json.processed) || 0) === 0 || remaining <= 0) break;
      }

      await loadStatus();
      toast.success(
        totalFailed
          ? `Done: ${totalEnqueued} queued, ${totalFailed} failed. You can run again for failures.`
          : `Done: ${totalEnqueued} video(s) sent to Stream. Use "Sync encoding status" after a few minutes.`
      );
    } catch (e) {
      toast.error('Network error while backfilling');
    } finally {
      setRunning(false);
      setProgress(null);
    }
  };

  if (loading && !stats) {
    return (
      <div className="admin-stream-backfill">
        <p className="admin-stream-backfill__muted">Checking Stream backfill status…</p>
      </div>
    );
  }

  const configured = !!stats?.streamConfigured;
  const needs = Number(stats?.needsBackfill) || 0;
  const onStream = Number(stats?.alreadyOnStream) || 0;
  const ready = Number(stats?.ready) || 0;
  const pending = Number(stats?.pending) || 0;
  const total = Number(stats?.videoTotal) || 0;
  const errors = Number(stats?.errorCount) || 0;

  return (
    <div className="admin-stream-backfill">
      <div className="admin-stream-backfill__head">
        <div>
          <h3 className="admin-stream-backfill__title">Cloudflare Stream</h3>
          <p className="admin-stream-backfill__desc">
            Send existing Drop videos to Stream for smoother playback. New uploads already go
            automatically. If ready stays at 0 after encoding, use <strong>Sync encoding status</strong>.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button
            type="button"
            className="admin-ghost-btn"
            onClick={syncStatus}
            disabled={running || syncing || !configured || onStream <= 0}
          >
            {syncing ? 'Syncing…' : 'Sync encoding status'}
          </button>
          <button
            type="button"
            className="admin-primary-btn"
            onClick={runAll}
            disabled={running || syncing || !configured || needs <= 0}
          >
            {running
              ? 'Working…'
              : needs > 0
                ? `Send ${needs} old video${needs === 1 ? '' : 's'} to Stream`
                : 'All caught up'}
          </button>
        </div>
      </div>

      {!configured && (
        <p className="admin-stream-backfill__warn">
          Stream is not configured on the server. Add CF_STREAM_* env vars on Render and redeploy.
        </p>
      )}

      <div className="admin-stream-backfill__stats">
        <span>
          <strong>{total}</strong> videos total
        </span>
        <span>
          <strong>{onStream}</strong> on Stream
        </span>
        <span>
          <strong>{ready}</strong> ready
        </span>
        <span>
          <strong>{pending}</strong> encoding
        </span>
        {errors > 0 && (
          <span>
            <strong>{errors}</strong> error
          </span>
        )}
        <span>
          <strong>{needs}</strong> still need send
        </span>
      </div>

      {progress && (
        <p className="admin-stream-backfill__progress">
          {progress.message}
          {progress.done != null ? ` · queued ${progress.done}` : ''}
          {progress.failed ? ` · failed ${progress.failed}` : ''}
        </p>
      )}

      <button type="button" className="admin-ghost-btn" onClick={loadStatus} disabled={running || syncing}>
        Refresh counts
      </button>
    </div>
  );
}
