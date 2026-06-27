import React from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar } from 'recharts';

const ClickActivity = ({ dailyData = [], hourlyData = [] }) => {
  // Use real data from backend
  const dailyChartData = dailyData;
  const hourlyChartData = hourlyData;

  const totalClicks = dailyChartData.reduce((sum, item) => sum + item.clicks, 0);

  return (
    <div className="click-activity-grid">
      <div className="chart-card">
        <div className="chart-header">
          <h3>Click Activity</h3>
          <p>Daily clicks (last 30 days)</p>
        </div>
        <ResponsiveContainer width="100%" height={250}>
          <LineChart data={dailyChartData}>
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
            <Line 
              type="monotone" 
              dataKey="clicks" 
              stroke="#10b981" 
              strokeWidth={2}
              dot={{ fill: '#10b981', strokeWidth: 2, r: 4 }}
              activeDot={{ r: 6, fill: '#10b981' }}
            />
          </LineChart>
        </ResponsiveContainer>
        <div className="chart-footer">
          <span className="total-label">Total clicks</span>
          <span className="total-value">{totalClicks}</span>
        </div>
      </div>

      <div className="chart-card">
        <div className="chart-header">
          <h3>Click Activity by Hour</h3>
          <p>When users are clicking gigs (24h distribution)</p>
        </div>
        <ResponsiveContainer width="100%" height={250}>
          <BarChart data={hourlyChartData}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e9ecef" />
            <XAxis 
              dataKey="hour"
              tick={{ fontSize: 11, fill: '#6c757d' }}
              axisLine={{ stroke: '#e9ecef' }}
              tickLine={{ stroke: '#e9ecef' }}
              interval={2}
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
            <Bar 
              dataKey="clicks" 
              fill="#4f46e5" 
              radius={[4, 4, 0, 0]}
              barSize={20}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

export default ClickActivity;
