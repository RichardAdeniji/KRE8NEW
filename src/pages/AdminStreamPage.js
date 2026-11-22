import React, { useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useUser } from '../context/UserContext';
import AdminStreamBackfill from '../components/admin/AdminStreamBackfill';
import { isStaff } from '../utils/staff';

function hasAdminAccess(u) {
  if (!u) return false;
  const role = String(u.role || '').toLowerCase();
  const userType = String(u.userType || '').toLowerCase();
  return (
    role === 'admin' ||
    role === 'super_admin' ||
    userType === 'admin' ||
    userType === 'super_admin' ||
    isStaff(u)
  );
}

const AdminStreamPage = () => {
  const { user, isAuthenticated, loading } = useUser();
  const navigate = useNavigate();

  useEffect(() => {
    if (loading) return;
    if (!isAuthenticated || !hasAdminAccess(user)) {
      navigate('/admin/login');
    }
  }, [loading, isAuthenticated, user, navigate]);

  if (loading || !isAuthenticated || !hasAdminAccess(user)) {
    return (
      <div style={{ padding: 24, fontFamily: 'system-ui, sans-serif', color: '#6b7280' }}>
        Loading…
      </div>
    );
  }

  return (
    <div
      style={{
        maxWidth: 720,
        margin: '0 auto',
        padding: '24px 16px 48px',
        fontFamily: 'system-ui, sans-serif',
      }}
    >
      <header style={{ marginBottom: 20 }}>
        <Link
          to="/admin/dashboard"
          style={{ color: '#238550', fontWeight: 600, textDecoration: 'none', fontSize: 14 }}
        >
          ← Admin dashboard
        </Link>
        <h1 style={{ margin: '12px 0 4px', fontSize: 22, letterSpacing: '-0.02em' }}>
          Stream backfill
        </h1>
        <p style={{ margin: 0, color: '#6b7280', fontSize: 14, lineHeight: 1.5 }}>
          One click sends every old video still only on R2 into Cloudflare Stream. Safe to run again.
        </p>
      </header>

      <div
        style={{
          border: '3px solid #1a1a1a',
          borderRadius: 16,
          boxShadow: '4px 4px 0 #1a1a1a',
          background: '#faf8f5',
          padding: 20,
        }}
      >
        <AdminStreamBackfill />
      </div>
    </div>
  );
};

export default AdminStreamPage;
