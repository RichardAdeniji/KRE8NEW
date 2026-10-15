import React, { useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import Navbar from '../../components/Navbar';
import MyDrops from '../../components/MyDrops';
import { useUser } from '../../context/UserContext';
import { loginPath } from '../../utils/authRedirect';
import './drops-shared.css';

const MyDropsPage = () => {
  const navigate = useNavigate();
  const { isAuthenticated, loading } = useUser();

  useEffect(() => {
    if (loading) return;
    if (!isAuthenticated) navigate(loginPath('/my-drops'));
  }, [loading, isAuthenticated, navigate]);

  if (loading) {
    return (
      <div className="drops-page">
        <Navbar />
        <div className="drops-container drops-empty">Loading…</div>
      </div>
    );
  }

  return (
    <div className="drops-page">
      <Helmet>
        <title>My Drops</title>
      </Helmet>
      <Navbar />
      <div className="drops-container" style={{ maxWidth: 800 }}>
        <Link to="/profile" className="drops-back">
          ← Profile
        </Link>
        <div className="drops-kicker">
          <div className="drops-kicker-rule" />
          <span className="drops-kicker-text">Creator desk</span>
        </div>
        <MyDrops />
      </div>
    </div>
  );
};

export default MyDropsPage;
