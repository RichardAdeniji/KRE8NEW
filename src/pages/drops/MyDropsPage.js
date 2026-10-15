import React, { useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import Navbar from '../../components/Navbar';
import MyDrops from '../../components/MyDrops';
import { useUser } from '../../context/UserContext';
import { loginPath } from '../../utils/authRedirect';
import './DropDetailPage.css';

const MyDropsPage = () => {
  const navigate = useNavigate();
  const { isAuthenticated, loading } = useUser();

  useEffect(() => {
    if (loading) return;
    if (!isAuthenticated) navigate(loginPath('/my-drops'));
  }, [loading, isAuthenticated, navigate]);

  if (loading) {
    return (
      <div className="drop-detail-page">
        <Navbar />
        <div className="drop-detail-loading">Loading…</div>
      </div>
    );
  }

  return (
    <div className="drop-detail-page">
      <Helmet>
        <title>My Drops</title>
      </Helmet>
      <Navbar />
      <div className="drop-detail-container" style={{ maxWidth: 800 }}>
        <Link to="/profile" className="drop-back">
          ← Profile
        </Link>
        <MyDrops />
      </div>
    </div>
  );
};

export default MyDropsPage;
