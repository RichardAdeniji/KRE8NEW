import React from 'react';

export const METRIC_PERIODS = [
  { value: '7d', label: '7 days' },
  { value: '30d', label: '30 days' },
  { value: '90d', label: '90 days' },
  { value: 'all', label: 'All time' }
];

export default function MetricsPeriodFilter({ value = '30d', onChange }) {
  return (
    <div
      role="tablist"
      aria-label="Metrics time period"
      style={{
        display: 'inline-flex',
        flexWrap: 'wrap',
        gap: 6,
        padding: 4,
        background: '#EFEBE3',
        borderRadius: 999
      }}
    >
      {METRIC_PERIODS.map((period) => {
        const active = value === period.value;
        return (
          <button
            key={period.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onChange && onChange(period.value);
            }}
            style={{
              border: 0,
              cursor: 'pointer',
              borderRadius: 999,
              padding: '8px 14px',
              fontSize: 13,
              fontWeight: 700,
              letterSpacing: '-0.02em',
              background: active ? '#141414' : 'transparent',
              color: active ? '#fff' : '#5C5C5C'
            }}
          >
            {period.label}
          </button>
        );
      })}
    </div>
  );
}
