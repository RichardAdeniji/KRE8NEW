import React from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

const GigCategories = ({ data = [] }) => {
  // Use real data from backend
  const chartData = data;

  return (
    <div className="chart-card">
      <div className="chart-header">
        <h3>Gig Categories</h3>
        <p>Gigs posted per category</p>
      </div>
      <ResponsiveContainer width="100%" height={260}>
        <BarChart data={chartData} layout="vertical" margin={{ left: 0, right: 10 }}>
          <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e9ecef" />
          <XAxis 
            type="number"
            tick={{ fontSize: 11, fill: '#6c757d' }}
            axisLine={{ stroke: '#e9ecef' }}
            tickLine={{ stroke: '#e9ecef' }}
          />
          <YAxis 
            type="category"
            dataKey="category"
            tick={{ 
              fontSize: 11, 
              fill: '#6c757d',
              width: 100
            }}
            axisLine={{ stroke: '#e9ecef' }}
            tickLine={{ stroke: '#e9ecef' }}
            width={110}
            tickMargin={8}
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
            dataKey="count" 
            fill="#10b981" 
            radius={[0, 4, 4, 0]}
            barSize={24}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
};

export default GigCategories;
