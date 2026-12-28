import React from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { formatDropPrice, formatNaira } from '../../utils/money';
import { FLAT_DELIVERY_FEE_KOBO } from '../../constants/commerce';
import '../../pages/drops/drops-shared.css';
import '../../pages/drops/DropDetailPage.css';

/** Digital vs framed print choice for Drops with physical turned on */
export default function FormatChoiceSheet({ drop, onDigital, onClose }) {
  const navigate = useNavigate();
  const frame = Number(drop.physicalPrice || 0);
  const total = Number(drop.price || 0) + frame + FLAT_DELIVERY_FEE_KOBO;
  const stop = (e) => e.stopPropagation();
  // On the feed, center inside the viewing frame on desktop
  const frameEl = window.innerWidth >= 768 ? document.querySelector('.tt-shell') : null;

  return createPortal(
    <div className={'drop-format-overlay' + (frameEl ? ' drop-format-overlay--framed' : '')} role="dialog" aria-modal="true" aria-label="Choose format" onClick={stop}>
      <div className="drop-format-sheet">
        <button type="button" className="drop-format-close" aria-label="Close" onClick={onClose}>×</button>
        <h2 className="drop-format-title">How do you want it?</h2>
        <p className="drop-format-sub drops-muted">One piece only. After the first sale this Drop shows Sold.</p>
        <button type="button" className="drop-format-option" onClick={() => { onClose(); onDigital(); }}>
          <strong>Digital copy</strong>
          <span className="drop-format-price">{formatDropPrice(drop.price)}</span>
          <span className="drop-format-desc drops-muted">Stream and download from your Library</span>
        </button>
        <button
          type="button"
          className="drop-format-option drop-format-option--physical"
          onClick={() => { onClose(); navigate('/checkout/physical/' + drop.id); }}
        >
          <strong>Framed physical print</strong>
          <span className="drop-format-price">{formatNaira(total)}</span>
          <span className="drop-format-desc drops-muted">
            Drop + frame {formatNaira(frame)} + delivery {formatNaira(FLAT_DELIVERY_FEE_KOBO)}. No digital copy.
          </span>
        </button>
      </div>
    </div>,
    frameEl || document.body
  );
}
