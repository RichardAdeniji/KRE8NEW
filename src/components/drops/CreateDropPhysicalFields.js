import React from 'react';

/** Fixed print sizes (seller picks one; buyer cannot change). */
export const FRAME_SIZES = [
  { code: 'A4', label: 'A4', dims: '21 \u00d7 30 cm' },
  { code: 'A3', label: 'A3', dims: '30 \u00d7 42 cm' },
  { code: 'A2', label: 'A2', dims: '42 \u00d7 59 cm' },
  { code: 'A1', label: 'A1', dims: '59 \u00d7 84 cm' },
];

export function parseDropPhysicalSize(drop) {
  if (!drop) return 'A3';
  try {
    const raw = drop.physicalSizeCodes;
    if (!raw) return 'A3';
    const arr = typeof raw === 'string' ? JSON.parse(raw) : raw;
    if (Array.isArray(arr) && arr[0]) return String(arr[0]).toUpperCase();
  } catch (e) {
    /* ignore */
  }
  return 'A3';
}

/** Seller / admin: enable physical + pick one frame size + print price. */
export default function CreateDropPhysicalFields({ form, update }) {
  const enabled = !!form.physicalEnabled;
  const size = form.physicalSizeCode || 'A3';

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
          onChange={(e) => {
            const on = e.target.checked;
            update('physicalEnabled', on);
            if (on && !form.physicalSizeCode) update('physicalSizeCode', 'A3');
          }}
        />
        Offer physical delivery (framed print)
      </label>

      {enabled ? (
        <div style={{ marginTop: 12, display: 'grid', gap: 12 }}>
          <p style={{ margin: 0, fontSize: 13, color: '#6b6a66' }}>
            Choose one frame size for this Drop. Buyers see this size at checkout — they cannot pick another.
          </p>

          <div>
            <div style={{ fontWeight: 700, marginBottom: 8, fontSize: 14 }}>Frame size</div>
            <div
              role="radiogroup"
              aria-label="Frame size"
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
                gap: 8,
              }}
            >
              {FRAME_SIZES.map((s) => {
                const selected = size === s.code;
                return (
                  <button
                    key={s.code}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => update('physicalSizeCode', s.code)}
                    style={{
                      textAlign: 'left',
                      padding: '10px 12px',
                      borderRadius: 12,
                      border: selected ? '3px solid #24844f' : '2px solid #1c1c1c',
                      background: selected ? '#e8f6ee' : '#f4f1ec',
                      boxShadow: selected ? '3px 3px 0 #1c1c1c' : 'none',
                      cursor: 'pointer',
                      fontFamily: 'inherit',
                    }}
                  >
                    <strong style={{ display: 'block', fontSize: 15 }}>{s.label}</strong>
                    <span style={{ fontSize: 12, color: '#6b6a66' }}>{s.dims}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <label style={{ display: 'block', fontSize: 14, fontWeight: 600 }}>
            Framed print price (₦)
            <input
              type="number"
              min="0"
              step="1"
              value={form.physicalPriceNaira}
              onChange={(e) => update('physicalPriceNaira', e.target.value)}
              placeholder="Price for the framed print"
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
        </div>
      ) : null}
    </div>
  );
}
