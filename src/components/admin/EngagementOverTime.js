import React from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

const EngagementOverTime = ({ data = [], period = '30d' }) => {
  // Use real data from backend
  const chartData = data;

  const periodLabels = {
    '7d': 'last 7 days',
    '30d': 'last 30 days',
    '90d': 'last 90 days',
    'all': 'all time'
  };

  return (
    <div className="chart-card">
      <div className="chart-header">
        <h3>Engagement Over Time</h3>
        <p>Daily new activity across the platform ({periodLabels[period] || 'last 30 days'})</p>
      </div>
      <ResponsiveContainer width="100%" height={280}>
        <LineChart data={chartData}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e9ecef" />
          <XAxis
            dataKey="date"
            tick={{ fontSize: 12, fill: '#6c757d' }}
            axisLine={{ stroke: '#e9ecef' }}
            tickLine={{ stroke: '#e9ecef' }}
          />
          <YAxis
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
          <Line
            type="monotone"
            dataKey="newUsers"
            stroke="#4f46e5"
            strokeWidth={2}
            dot={{ fill: '#4f46e5', strokeWidth: 2, r: 4 }}
            activeDot={{ r: 6, fill: '#4f46e5' }}
            name="New Users"
          />
          <Line
            type="monotone"
            dataKey="newGigs"
            stroke="#10b981"
            strokeWidth={2}
            dot={{ fill: '#10b981', strokeWidth: 2, r: 4 }}
            activeDot={{ r: 6, fill: '#10b981' }}
            name="New Gigs"
          />
          <Line
            type="monotone"
            dataKey="newApplications"
            stroke="#f59e0b"
            strokeWidth={2}
            dot={{ fill: '#f59e0b', strokeWidth: 2, r: 4 }}
            activeDot={{ r: 6, fill: '#f59e0b' }}
            name="New Applications"
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
};

export default EngagementOverTime;
