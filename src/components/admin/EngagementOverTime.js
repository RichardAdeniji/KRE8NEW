import React from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

const periodLabels = {
  '7d': 'last 7 days',
  '30d': 'last 30 days',
  '90d': 'last 90 days',
  'all': 'all time on the cards, last 90 days on this chart'
};

const EngagementOverTime = ({ data = [], period = '30d' }) => {
  const chartData = Array.isArray(data)
    ? data.map((row) => ({
        date: row.date,
        newUsers: Number(row.newUsers) || 0,
        dropsPublished: Number(row.dropsPublished) || 0,
        paidUnlocks: Number(row.paidUnlocks) || 0,
        qualifiedViews: Number(row.qualifiedViews) || 0,
      }))
    : [];

  const hasActivity = chartData.some(
    (row) => row.newUsers || row.dropsPublished || row.paidUnlocks || row.qualifiedViews
  );

  return (
    <div className="chart-card">
      <div className="chart-header">
        <h3>Creators, Drops, and unlocks</h3>
        <p>New accounts, Drops published, paid unlocks, and qualified views ({periodLabels[period] || 'last 30 days'})</p>
      </div>
      {!chartData.length ? (
        <div className="chart-empty" style={{ padding: '3rem 1rem', textAlign: 'center', color: '#6c757d' }}>
          No engagement data yet for this period.
        </div>
      ) : (
        <>
          {!hasActivity && (
            <p style={{ margin: '0 0 0.75rem', fontSize: '0.875rem', color: '#6c757d' }}>
              No new accounts, Drops, unlocks, or qualified views in this window.
            </p>
          )}
          <ResponsiveContainer width="100%" height={280}>
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e9ecef" />
              <XAxis
                dataKey="date"
                tick={{ fontSize: 12, fill: '#6c757d' }}
                axisLine={{ stroke: '#e9ecef' }}
                tickLine={{ stroke: '#e9ecef' }}
                interval="preserveStartEnd"
              />
              <YAxis
                allowDecimals={false}
                tick={{ fontSize: 12, fill: '#6c757d' }}
                axisLine={{ stroke: '#e9ecef' }}
                tickLine={{ stroke: '#e9ecef' }}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#fff',
                  border: '1px solid #e9ecef',
                  borderRadius: '8px',
                  boxShadow: '0 2px 8px rgba(0,0,0,0.1)'
                }}
              />
              <Legend
                wrapperStyle={{ paddingTop: '1rem' }}
                iconType="circle"
              />
              <Line type="monotone" dataKey="newUsers" stroke="#4f46e5" strokeWidth={2} dot={{ fill: '#4f46e5', strokeWidth: 2, r: 3 }} activeDot={{ r: 6, fill: '#4f46e5' }} name="New accounts" />
              <Line type="monotone" dataKey="dropsPublished" stroke="#10b981" strokeWidth={2} dot={{ fill: '#10b981', strokeWidth: 2, r: 3 }} activeDot={{ r: 6, fill: '#10b981' }} name="Drops published" />
              <Line type="monotone" dataKey="paidUnlocks" stroke="#f59e0b" strokeWidth={2} dot={{ fill: '#f59e0b', strokeWidth: 2, r: 3 }} activeDot={{ r: 6, fill: '#f59e0b' }} name="Paid unlocks" />
              <Line type="monotone" dataKey="qualifiedViews" stroke="#ef4444" strokeWidth={2} dot={{ fill: '#ef4444', strokeWidth: 2, r: 3 }} activeDot={{ r: 6, fill: '#ef4444' }} name="Qualified views" />
            </LineChart>
          </ResponsiveContainer>
        </>
      )}
    </div>
  );
};

export default EngagementOverTime;
