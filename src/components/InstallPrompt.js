import React, { useEffect, useState, useCallback } from 'react';
import './InstallPrompt.css';

const STORAGE_KEY = 'kre8_install_prompt_dismissed';
const DISMISS_DAYS = 21;

function isStandalone() {
  if (typeof window === 'undefined') return true;
  if (window.matchMedia('(display-mode: standalone)').matches) return true;
  if (window.navigator.standalone === true) return true; // iOS Safari
  return false;
}

function isIosSafari() {
  const ua = navigator.userAgent || '';
  const iOS =
    /iPhone|iPad|iPod/i.test(ua) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const webkit = /WebKit/i.test(ua);
  const notOther = !/CriOS|FxiOS|EdgiOS|OPiOS|Chrome|Firefox|Edg/i.test(ua);
  return iOS && webkit && (notOther || /Safari/i.test(ua));
}

function isDesktopSafari() {
  const ua = navigator.userAgent || '';
  const isSafari =
    /Safari/i.test(ua) &&
    !/Chrome|Chromium|CriOS|Edg|OPR|Firefox|FxiOS/i.test(ua);
  const isIos =
    /iPhone|iPad|iPod/i.test(ua) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  return isSafari && !isIos;
}

function wasDismissedRecently() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return false;
    const at = Number(raw);
    if (!Number.isFinite(at)) return false;
    return Date.now() - at < DISMISS_DAYS * 24 * 60 * 60 * 1000;
  } catch {
    return false;
  }
}

function markDismissed() {
  try {
    localStorage.setItem(STORAGE_KEY, String(Date.now()));
  } catch {
    /* ignore */
  }
}

/**
 * Install / Add to Home Screen prompt — mobile + desktop.
 * - Chromium (Android + desktop): beforeinstallprompt → Install button
 * - iOS Safari: Share → Add to Home Screen steps
 * - Desktop Safari / other: soft tip pointing to browser install UI
 */
export default function InstallPrompt() {
  const [visible, setVisible] = useState(false);
  const [mode, setMode] = useState(null); // 'install' | 'ios' | 'desktop-tip'
  const [deferred, setDeferred] = useState(null);
  const [showHelp, setShowHelp] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    if (isStandalone()) return undefined;
    if (wasDismissedRecently()) return undefined;

    let cancelled = false;

    const onBip = (e) => {
      e.preventDefault();
      setDeferred(e);
      if (!cancelled) {
        setMode('install');
        setVisible(true);
      }
    };

    window.addEventListener('beforeinstallprompt', onBip);

    const ios = isIosSafari();
    const desktopSafari = isDesktopSafari();
    let timer;

    if (ios) {
      timer = setTimeout(() => {
        if (cancelled || isStandalone()) return;
        setMode('ios');
        setVisible(true);
      }, 4500);
    } else if (desktopSafari) {
      // Safari desktop has no beforeinstallprompt — show tip after delay
      timer = setTimeout(() => {
        if (cancelled || isStandalone()) return;
        setMode('desktop-tip');
        setVisible(true);
      }, 6000);
    }
    // Chromium: wait for beforeinstallprompt; no fallback spam if browser never fires it

    return () => {
      cancelled = true;
      window.removeEventListener('beforeinstallprompt', onBip);
      if (timer) clearTimeout(timer);
    };
  }, []);

  const dismiss = useCallback(() => {
    markDismissed();
    setVisible(false);
    setShowHelp(false);
  }, []);

  const runInstall = useCallback(async () => {
    if (!deferred) {
      dismiss();
      return;
    }
    try {
      deferred.prompt();
      await deferred.userChoice;
      markDismissed();
    } catch {
      markDismissed();
    }
    setDeferred(null);
    setVisible(false);
  }, [deferred, dismiss]);

  if (!visible || !mode) return null;

  const subtitle =
    mode === 'ios'
      ? 'Add to your Home Screen for faster access'
      : mode === 'desktop-tip'
        ? 'Install KRE8 from your browser for quicker access'
        : 'Open KRE8 like an app — faster, full screen';

  return (
    <div className="kre8-install" role="dialog" aria-label="Install KRE8">
      <div className="kre8-install-inner">
        <img
          src="/Logo.png?v=20261029"
          alt=""
          className="kre8-install-logo"
          width={40}
          height={40}
        />
        <div className="kre8-install-copy">
          <strong>Install KRE8</strong>
          <span>{subtitle}</span>
        </div>
        <div className="kre8-install-actions">
          {mode === 'install' && (
            <button type="button" className="kre8-install-btn" onClick={runInstall}>
              Install
            </button>
          )}
          {(mode === 'ios' || mode === 'desktop-tip') && (
            <button
              type="button"
              className="kre8-install-btn"
              onClick={() => setShowHelp((v) => !v)}
            >
              {showHelp ? 'Hide' : 'How'}
            </button>
          )}
          <button type="button" className="kre8-install-x" onClick={dismiss} aria-label="Dismiss">
            ×
          </button>
        </div>
      </div>

      {mode === 'ios' && showHelp && (
        <ol className="kre8-install-ios-steps">
          <li>
            Tap the <b>Share</b> button in Safari
          </li>
          <li>
            Scroll and tap <b>Add to Home Screen</b>
          </li>
          <li>
            Tap <b>Add</b> — KRE8 opens full screen next time
          </li>
        </ol>
      )}

      {mode === 'desktop-tip' && showHelp && (
        <ol className="kre8-install-ios-steps">
          <li>
            In Safari: <b>File → Add to Dock</b> (or Share → Add to Dock)
          </li>
          <li>
            In Chrome / Edge: use the install icon in the address bar, or the browser menu →{' '}
            <b>Install KRE8</b>
          </li>
        </ol>
      )}
    </div>
  );
}
