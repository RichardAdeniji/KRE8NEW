import React, { useRef, useState, useCallback, useEffect } from 'react';
import { FaLock } from 'react-icons/fa';
import { formatDropPrice } from '../../utils/money';
import './DropPhotoCarousel.css';

/**
 * Horizontal swipe carousel for photo sets.
 * images: string[] of resolvable URLs (order = display order)
 * locked: when true (paid, no access), show pay overlay immediately — no free browse.
 */
const DropPhotoCarousel = ({
  images = [],
  alt = '',
  aspect = 'reel',
  onOpen,
  lockedCount = 0,
  locked = false,
  unlockBusy = false,
  price = 0,
  playing = false,
}) => {
  const trackRef = useRef(null);
  const [index, setIndex] = useState(0);
  const list = (images || []).filter(Boolean);

  const syncIndex = useCallback(() => {
    const el = trackRef.current;
    if (!el || !list.length) return;
    const w = el.clientWidth || 1;
    const i = Math.round(el.scrollLeft / w);
    setIndex(Math.max(0, Math.min(list.length - 1, i)));
  }, [list.length]);

  useEffect(() => {
    const el = trackRef.current;
    if (!el) return undefined;
    const onScroll = () => syncIndex();
    el.addEventListener('scroll', onScroll, { passive: true });
    return () => el.removeEventListener('scroll', onScroll);
  }, [syncIndex]);

  useEffect(() => {
    setIndex(0);
    if (trackRef.current) trackRef.current.scrollLeft = 0;
  }, [list.join('|')]);

  useEffect(() => {
    if (!playing || locked || list.length < 2) return undefined;
    const timer = window.setInterval(() => {
      const el = trackRef.current;
      if (!el) return;
      const w = el.clientWidth || 1;
      const i = Math.round(el.scrollLeft / w);
      const next = (i + 1) % list.length;
      el.scrollTo({ left: next * w, behavior: 'smooth' });
    }, 2800);
    return () => window.clearInterval(timer);
  }, [playing, locked, list.length]);

  const handleActivate = (e) => {
    if (typeof onOpen !== 'function') return;
    if (unlockBusy) return;
    if (e.target.closest && e.target.closest('button')) return;
    onOpen();
  };

  if (!list.length && !locked) {
    return (
      <div className={`drop-photo-carousel drop-photo-carousel--${aspect} drop-photo-carousel--empty`}>
        <span>No photos</span>
      </div>
    );
  }

  if (locked) {
    return (
      <div
        className={`drop-photo-carousel drop-photo-carousel--${aspect} drop-photo-carousel--locked`}
        onClick={handleActivate}
        role={onOpen ? 'button' : undefined}
        tabIndex={onOpen ? 0 : undefined}
        onKeyDown={
          onOpen
            ? (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  if (!unlockBusy) onOpen();
                }
              }
            : undefined
        }
      >
        {list[0] ? (
          <img
            src={list[0]}
            alt={alt || 'Paid photos'}
            className="drop-photo-locked-blur"
            draggable={false}
            loading="eager"
            decoding="async"
          />
        ) : (
          <div className="drop-photo-locked-placeholder" aria-hidden />
        )}
        <div className="drop-photo-lock">
          <FaLock className="drop-photo-lock-icon" />
          <p className="drop-photo-lock-title">Pay to view photos</p>
          <p className="drop-photo-lock-sub">{formatDropPrice(price)}</p>
          {onOpen && (
            <button
              type="button"
              className={'drop-photo-lock-btn' + (unlockBusy ? ' drop-photo-lock-btn--busy' : '')}
              disabled={!!unlockBusy}
              aria-busy={unlockBusy ? 'true' : undefined}
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                if (unlockBusy) return;
                onOpen();
              }}
            >
              {unlockBusy ? (
                <span className="drop-media-unlock-busy">
                  <span className="drop-media-unlock-spinner" aria-hidden />
                  Opening Paystack…
                </span>
              ) : (
                'Pay to unlock'
              )}
            </button>
          )}
        </div>
        <div className="drop-media-badge drop-media-badge--paid">Paid</div>
      </div>
    );
  }

  return (
    <div
      className={`drop-photo-carousel drop-photo-carousel--${aspect}`}
      onClick={handleActivate}
      role={onOpen ? 'link' : undefined}
      tabIndex={onOpen ? 0 : undefined}
      onKeyDown={
        onOpen
          ? (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onOpen();
              }
            }
          : undefined
      }
    >
      <div className="drop-photo-track" ref={trackRef} data-horizontal-scroll>
        {list.map((src, i) => (
          <div className="drop-photo-slide" key={`${src}-${i}`}>
            <img
              src={src}
              alt={alt ? `${alt} (${i + 1})` : `Photo ${i + 1}`}
              draggable={false}
              loading={i === 0 ? 'eager' : 'lazy'}
              decoding="async"
            />
          </div>
        ))}
      </div>

      {list.length > 1 && (
        <>
          <div className="drop-photo-dots" aria-hidden>
            {list.map((_, i) => (
              <span key={i} className={i === index ? 'is-active' : ''} />
            ))}
          </div>
          <div className="drop-photo-count">
            {index + 1}/{list.length}
            {lockedCount > 0 ? ` · +${lockedCount}` : ''}
          </div>
        </>
      )}
    </div>
  );
};

export default DropPhotoCarousel;
