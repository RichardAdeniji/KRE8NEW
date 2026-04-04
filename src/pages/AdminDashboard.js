import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useUser } from '../context/UserContext';
import './Login.css';

const AdminDashboard = () => {
  const navigate = useNavigate();
  const { user, isAuthenticated } = useUser();

  // Redirect if not authenticated or not admin
  React.useEffect(() => {
    if (!isAuthenticated || !user || !['admin', 'super_admin'].includes(user.userType)) {
      navigate('/admin/login');
    }
  }, [isAuthenticated, user, navigate]);

  if (!isAuthenticated || !user) {
    return (
      <div className="login-page">
        <div className="login-card">
          <h1>Loading...</h1>
        </div>
      </div>
    );
  }

  return (
    <div className="login-page">
      <div className="login-card">
        <div className="login-header">
          <h1 className="login-heading">Admin Dashboard</h1>
          <p className="login-subheading">
            Welcome back, {user.fullName}!
          </p>
        </div>

        <div className="admin-info">
          <h3>Admin Information</h3>
          <p><strong>Name:</strong> {user.fullName}</p>
          <p><strong>Email:</strong> {user.email}</p>
          <p><strong>User Type:</strong> {user.userType}</p>
          <p><strong>User ID:</strong> {user.id}</p>
        </div>

        <div className="form-actions">
          <button 
            className="submit-btn" 
            onClick={() => {
              localStorage.removeItem('kre8_token');
              navigate('/admin/login');
            }}
          >
            Logout
          </button>
        </div>

        <div className="back-row">
          <button 
            className="back-link" 
            onClick={() => navigate('/')}
            style={{ background: 'none', border: 'none', cursor: 'pointer' }}
          >
            &larr; Back to Homepage
          </button>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
