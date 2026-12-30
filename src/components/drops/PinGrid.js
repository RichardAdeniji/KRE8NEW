import React, { useEffect, useState } from 'react';
import { resolveImagePoster } from './HomeFeedMedia';
import { formatDropPrice } from '../../utils/money';
import './PinGrid.css';

function columnsFor(width) {
  if (width >= 1500) return 4;
  if (width >= 1024) return 3;
  return 2;
}

export function useColumns() {
  const [cols, setCols] = useState(() => columnsFor(window.innerWidth));
  useEffect(() => {
    const onResize = () => setCols(columnsFor(window.innerWidth));
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);
  return cols;
}

/** Items are dealt left to right, so loading more never reshuffles earlier pins. */
export default function PinGrid({ drops, onOpen }) {
  const cols = useColumns();
  return (
    <div className="pin-grid">
      {Array.from({ length: cols }, (_, col) => (
        <div className="pin-col" key={col}>
          {drops.filter((_, i) => i % cols === col).map((drop) => {
            const poster = resolveImagePoster(drop);
            const creator = drop.creator || {};
            const price = drop.sold ? 'Sold' : Number(drop.price) > 0 ? formatDropPrice(drop.price) : 'Free';
            return (
              <button type="button" className="pin" key={drop.id} data-drop-id={drop.id} onClick={() => onOpen(drop.id)}>
                <span className="pin-media">
                  {poster ? (
                    <img src={poster} alt="" loading="lazy" decoding="async" />
                  ) : (
                    <span className="pin-blank">{drop.category || 'Drop'}</span>
                  )}
                  <span className="pin-price">{price}</span>
                </span>
                <span className="pin-title">{drop.title}</span>
                <span className="pin-creator">{creator.username || creator.fullName || 'Creator'}</span>
              </button>
            );
          })}
        </div>
      ))}
    </div>
  );
}
