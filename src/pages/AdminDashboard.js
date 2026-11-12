import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { useUser } from '../context/UserContext';
import { buildApiUrl } from '../utils/api';
import { formatNaira } from '../utils/money';
import EditProfileModal from '../components/EditProfileModal';
import LocationDropdown from '../components/LocationDropdown';
import EngagementOverTime from '../components/admin/EngagementOverTime';
import MetricsPeriodFilter from '../components/admin/MetricsPeriodFilter';
import { AdminDashboardSkeleton } from '../components/Skeleton';
import AdminDropSales from '../components/admin/AdminDropSales';
import AdminPaystackBalance from '../components/admin/AdminPaystackBalance';
import {
  LuLayoutDashboard,
  LuUsers,
  LuBriefcase,
  LuFileText,
  LuFlag,
  LuLogOut,
  LuClock,
  LuCircleCheck,
  LuCircleX,
  LuSearch,
  LuEllipsisVertical,
  LuShieldAlert,
  LuTrash2,
  LuPencil,
  LuX,
  LuMenu,
  LuDownload,
  LuDatabase,
  LuChevronDown,
  LuMail,
  LuPackage,
  LuWallet
} from 'react-icons/lu';
import './AdminDashboard.css';
import { GIG_CATEGORY_SUGGESTIONS } from '../constants/gigCategories';

// RESTORE_MARKER: full file continues in repository recovery
// If you see this message on deploy, the dashboard body failed to upload in one shot.
export default function AdminDashboardBroken() {
  return (
    <div style={{ padding: 24, fontFamily: 'system-ui' }}>
      <h1>Admin dashboard restore needed</h1>
      <p>Contact Monarch — AdminDashboard body upload was truncated.</p>
    </div>
  );
}
