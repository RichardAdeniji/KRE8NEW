import React, { useMemo } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  FaHome,
  FaPlus,
  FaWallet,
  FaSearch,
  FaUser,
  FaBookmark,
  FaShieldAlt,
} from 'react-icons/fa';
import { useUser } from '../context/UserContext';
import { canAccessDrops } from '../utils/staff';
import './DesktopSidebar.css';

const LOGO_SRC = '/Logo.png';

/**
 * Fixed left rail on desktop (≥768px).
 * Shown for authenticated users on app pages (not auth / admin login / landing).
 */
const DesktopSidebar = () => {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { user, isAuthenticated, loading } = useUser();

  const dropsUser = canAccessDrops(user);
  const isAdmin =
    user &&
    (['admin', 'super_admin'].indexOf(user.userType) !== -1 ||
      user.role === 'admin' ||
      user.role === 'super_admin');

  const items = useMemo(
    function () {
      var list = [];
      if (dropsUser) {
        list.push({ key: 'home', label: 'Home', icon: FaHome, to: '/home' });
      }
      list.push({ key: 'search', label: 'Search', icon: FaSearch, to: '/browse-creatives' });
      if (dropsUser) {
        list.push({ key: 'create', label: 'Create', icon: FaPlus, to: '/drops/create' });
        list.push({ key: 'wallet', label: 'Wallet', icon: FaWallet, to: '/wallet' });
        list.push({ key: 'library', label: 'Library', icon: FaBookmark, to: '/library' });
      }
      list.push({ key: 'profile', label: 'Profile', icon: FaUser, to: '/profile' });
      if (isAdmin) {
        list.push({ key: 'admin', label: 'Admin', icon: FaShieldAlt, to: '/admin/dashboard' });
      }
      return list;
    },
    [dropsUser, isAdmin]
  );

  if (loading || !isAuthenticated) return null;

  function isActive(to) {
    if (to === '/home') return pathname === '/home';
    if (to === '/profile') {
      return (
        pathname === '/profile' ||
        pathname.startsWith('/profile/') ||
        pathname.startsWith('/p/')
      );
    }
    if (to === '/drops/create') {
      return pathname === '/drops/create' || /\/drops\/[^/]+\/edit$/.test(pathname);
    }
    if (to === '/admin/dashboard') {
      return pathname === '/admin/dashboard' || pathname.startsWith('/admin/');
    }
    return pathname === to || pathname.startsWith(to + '/');
  }

  function go(to) {
    if (pathname !== to) navigate(to);
  }

  return (
    <nav className="tt-sidenav" aria-label="Primary">
      <Link to={dropsUser ? '/home' : '/profile'} className="tt-sidenav-brand" aria-label="KRE8 home">
        <img src={LOGO_SRC} alt="KRE8" className="tt-sidenav-logo" />
      </Link>
      {items.map(function (item) {
        var Icon = item.icon;
        var active = isActive(item.to);
        return (
          <button
            key={item.key}
            type="button"
            className={'tt-sidenav-item' + (active ? ' tt-sidenav-item--active' : '')}
            aria-current={active ? 'page' : undefined}
            onClick={function () {
              go(item.to);
            }}
          >
            <Icon aria-hidden />
            <span>{item.label}</span>
          </button>
        );
      })}
    </nav>
  );
};

export default DesktopSidebar;
