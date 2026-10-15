import React, { useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useUser } from '../context/UserContext';
import AdminDropSales from '../components/admin/AdminDropSales';
import { isStaff } from '../utils/staff';
import './AdminDropSalesPage.css';

const AdminDropSalesPage = () => {
  const { user, isAuthenticated, loading } = useUser();
  const navigate = useNavigate();

  useEffect(() => {
    if (loading) return;
    if (!isAuthenticated || !isStaff(user)) {
      navigate('/admin/login');
    }
  }, [loading, isAuthenticated, user, navigate]);

  if (loading || !isAuthenticated || !isStaff(user)) {
    return (
      <div className="admin-drop-sales-page">
        <p className="ads-page-muted">Loading…</p>
      </div>
    );
  }

  return (
    <div className="admin-drop-sales-page">
      <header className="ads-page-header">
        <Link to="/admin/dashboard" className="ads-page-back">
          ← Admin dashboard
        </Link>
        <span className="ads-page-badge">Staff</span>
      </header>
      <div className="ads-page-body">
        <AdminDropSales />
      </div>
    </div>
  );
};

export default AdminDropSalesPage;
