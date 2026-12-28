import React from 'react';

/** Default packaging code for shipping quotes (not shown to buyers). */
export const DEFAULT_PACKAGE_SIZE = 'A3';

export function parseDropPhysicalSize() {
  return DEFAULT_PACKAGE_SIZE;
}

/**
 * Physical delivery: seller toggles on + sets print price.
 * Frame/print size is written in the Drop description — buyers do not pick a size.
 */
export default function CreateDropPhysicalFields({ form, update }) {
  const enabled = !!form.physicalEnabled;

  return (
    <div
      className="drops-physical-offer"
      style={{
        margin: '12px 0',
        padding: 14,
        border: '2px solid #1c1c1c',
        borderRadius: 14,
        background: '#fff',
        boxShadow: '3px 3px 0 rgba(36,132,79,0.15)',
      }}
    >
      <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer', fontWeight: 700 }}>
        <input
          type="checkbox"
          checked={enabled}
          onChange={(e) => update('physicalEnabled', e.target.checked)}
        />
        Offer physical delivery (print + frame)
      </label>

      {enabled ? (
        <div style={{ marginTop: 12, display: 'grid', gap: 10 }}>
          <p style={{ margin: 0, fontSize: 13, color: '#6b6a66', lineHeight: 1.45 }}>
            Write the print / frame size in your <strong>description</strong> (e.g. “A3 framed”, “40×50 cm”).
            Buyers do not choose a size — they buy the piece as you described it.
          </p>
          <label style={{ display: 'block', fontSize: 14, fontWeight: 600 }}>
            Print + frame price (₦)
            <input
              type="number"
              min="0"
              step="1"
              value={form.physicalPriceNaira}
              onChange={(e) => update('physicalPriceNaira', e.target.value)}
              placeholder="Covers printing and framing the artwork"
              style={{
                width: '100%',
                marginTop: 6,
                padding: 10,
                border: '2px solid #1c1c1c',
                borderRadius: 10,
                boxSizing: 'border-box',
              }}
            />
          </label>
          <p style={{ margin: 0, fontSize: 12, color: '#6b6a66', lineHeight: 1.4 }}>
            This amount is for <strong>printing and framing</strong> the artwork (not the digital Drop price).
          </p>
        </div>
      ) : null}
    </div>
  );
}
