import React from 'react';

/** Seller picks one fixed framed-print size + price for physical delivery. */
export default function CreateDropPhysicalFields({ form, update }) {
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
          checked={!!form.physicalEnabled}
          onChange={(e) => update('physicalEnabled', e.target.checked)}
        />
        Offer physical delivery (framed print)
      </label>
      {form.physicalEnabled ? (
        <div style={{ marginTop: 12, display: 'grid', gap: 10 }}>
          <p style={{ margin: 0, fontSize: 13, color: '#6b6a66' }}>
            One fixed print size for this Drop. Buyers see this size at checkout — they cannot pick another.
          </p>
          <label>
            Print size
            <select
              value={form.physicalSizeCode || 'A3'}
              onChange={(e) => update('physicalSizeCode', e.target.value)}
              style={{ width: '100%', marginTop: 4, padding: 10, border: '2px solid #1c1c1c', borderRadius: 10 }}
            >
              {['A4', 'A3', 'A2', 'A1'].map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </label>
          <label>
            Framed print price (₦)
            <input
              type="number"
              min="0"
              step="1"
              value={form.physicalPriceNaira}
              onChange={(e) => update('physicalPriceNaira', e.target.value)}
              placeholder="Price for the framed print"
            />
          </label>
        </div>
      ) : null}
    </div>
  );
}
