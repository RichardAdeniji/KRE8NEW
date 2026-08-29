import { buildApiUrl } from './api';

let started = false;

/** Fire-and-forget ping so Render starts the API as soon as kre8.ng loads. */
export function wakeBackend() {
  if (started) return;
  started = true;
  fetch(buildApiUrl('/health'), {
    method: 'GET',
    cache: 'no-store',
    mode: 'cors'
  }).catch(() => {});
}

/** Poll /health until the backend is actually up, or timeout. */
export async function waitForBackend(timeoutMs = 60000) {
  const start = Date.now();

  while (Date.now() - start < timeoutMs) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 10000);
      const res = await fetch(buildApiUrl('/health'), {
        method: 'GET',
        cache: 'no-store',
        mode: 'cors',
        signal: controller.signal
      });
      clearTimeout(timer);
      if (res.ok) return true;
    } catch (_) {
      // still sleeping / network error — retry
    }
    await new Promise((resolve) => setTimeout(resolve, 2000));
  }

  return false;
}
