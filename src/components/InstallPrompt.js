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

function isMobileDevice() {
  if (typeof window === 'undefined') return false;
  const ua = navigator.userAgent || '';
  const touch =
    'ontouchstart' in window ||
    (navigator.maxTouchPoints && navigator.maxTouchPoints > 1);
  const mobileUa = /Android|iPhone|iPad|iPod|Mobile|webOS|BlackBerry|IEMobile|Opera Mini/i.test(
    ua
  );
  // iPadOS 13+ reports as Mac — treat large touch Mac as tablet/mobile for prompt
  const iPadOs =
    navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
  return (mobileUa || iPadOs) && touch;
}

function isIosSafari() {
  const ua = navigator.userAgent || '';
  const iOS = /iPhone|iPad|iPod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const webkit = /WebKit/i.test(ua);
  const notOther = !/CriOS|FxiOS|EdgiOS|OPiOS|Chrome|Firefox|Edg/i.test(ua);
  // Chrome iOS still has CriOS; pure Safari is webkit without those
  return iOS && webkit && (notOther || /Safari/i.test(ua));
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
 * Mobile-only install / Add to Home Screen prompt.
 * - Android Chrome: uses beforeinstallprompt when available
 * - iOS Safari: shows Share → Add to Home Screen steps (Apple does not allow auto-install)
 * - Desktop: never shown
 */
export default function InstallPrompt() {
  const [visible, setVisible] = useState(false);
  const [mode, setMode] = useState(null); // 'android' | 'ios'
  const [deferred, setDeferred] = useState(null);
  const [showIosHelp, setShowIosHelp] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    if (isStandalone()) return undefined;
    if (!isMobileDevice()) return undefined;
    if (wasDismissedRecently()) return undefined;

    let cancelled = false;

    const onBip = (e) => {
      e.preventDefault();
      setDeferred(e);
      if (!cancelled) {
        setMode('android');
        setVisible(true);
      }
    };

    window.addEventListener('beforeinstallprompt', onBip);

    // iOS Safari: no beforeinstallprompt — show guided banner after a short delay
    const ios = isIosSafari();
    let timer;
    if (ios) {
      timer = setTimeout(() => {
        if (cancelled) return;
        if (isStandalone()) return;
        setMode('ios');
        setVisible(true);
      }, 4500);
    }

    return () => {
      cancelled = true;
      window.removeEventListener('beforeinstallprompt', onBip);
      if (timer) clearTimeout(timer);
    };
  }, []);

  const dismiss = useCallback(() => {
    markDismissed();
    setVisible(false);
    setShowIosHelp(false);
  }, []);

  const installAndroid = useCallback(async () => {
    if (!deferred) {
      dismiss();
      return;
    }
    try {
      deferred.prompt();
      const choice = await deferred.userChoice;
      if (choice && choice.outcome === 'accepted') {
        markDismissed();
      } else {
        markDismissed();
      }
    } catch {
      markDismissed();
    }
    setDeferred(null);
    setVisible(false);
  }, [deferred, dismiss]);

  if (!visible || !mode) return null;

  return (
    <div className="kre8-install" role="dialog" aria-label="Install KRE8">
      <div className="kre8-install-inner">
        <img src="/Logo.png?v=20261029" alt="" className="kre8-install-logo" width={40} height={40} />
        <div className="kre8-install-copy">
          <strong>Install KRE8</strong>
          <span>
            {mode === 'ios'
              ? 'Add to your Home Screen for faster access'
              : 'Get the app-like experience on your phone'}
          </span>
        </div>
        <div className="kre8-install-actions">
          {mode === 'android' && (
            <button type="button" className="kre8-install-btn" onClick={installAndroid}>
              Install
            </button>
          )}
          {mode === 'ios' && (
            <button
              type="button"
              className="kre8-install-btn"
              onClick={() => setShowIosHelp((v) => !v)}
            >
              {showIosHelp ? 'Hide' : 'How'}
            </button>
          )}
          <button type="button" className="kre8-install-x" onClick={dismiss} aria-label="Dismiss">
            ×
          </button>
        </div>
      </div>
      {mode === 'ios' && showIosHelp && (
        <ol className="kre8-install-ios-steps">
          <li>
            Tap the <b>Share</b> button{' '}
            <span className="kre8-install-share" aria-hidden>
              ⎋
            </span>{' '}
            in Safari
          </li>
          <li>
            Scroll and tap <b>Add to Home Screen</b>
          </li>
          <li>
            Tap <b>Add</b> — KRE8 opens full screen next time
          </li>
        </ol>
      )}
    </div>
  );
}
