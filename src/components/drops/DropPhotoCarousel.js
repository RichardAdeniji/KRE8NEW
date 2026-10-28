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
  price = 0,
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

  const handleActivate = (e) => {
    if (typeof onOpen !== 'function') return;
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
                  onOpen();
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
              className="drop-photo-lock-btn"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onOpen();
              }}
            >
              Pay to unlock
            </button>
          )}
        </div>
        <div className="drop-media-badge drop-media-badge--paid">Paid</div>
      </div>
    );
  }

  const go = (dir) => {
    const el = trackRef.current;
    if (!el) return;
    const w = el.clientWidth;
    const next = Math.max(0, Math.min(list.length - 1, index + dir));
    el.scrollTo({ left: next * w, behavior: 'smooth' });
    setIndex(next);
  };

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
          <button
            type="button"
            className="drop-photo-nav drop-photo-nav--prev"
            onClick={(e) => {
              e.stopPropagation();
              go(-1);
            }}
            aria-label="Previous photo"
            disabled={index === 0}
          >
            ‹
          </button>
          <button
            type="button"
            className="drop-photo-nav drop-photo-nav--next"
            onClick={(e) => {
              e.stopPropagation();
              go(1);
            }}
            aria-label="Next photo"
            disabled={index >= list.length - 1}
          >
            ›
          </button>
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
