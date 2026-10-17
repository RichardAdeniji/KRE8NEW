import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { useUser } from '../context/UserContext';
import { buildApiUrl } from '../utils/api';
import EditProfileModal from '../components/EditProfileModal';
import LocationDropdown from '../components/LocationDropdown';
import EngagementOverTime from '../components/admin/EngagementOverTime';
import GigCategories from '../components/admin/GigCategories';
import GigEngagement from '../components/admin/GigEngagement';
import ClickActivity from '../components/admin/ClickActivity';
import MetricsPeriodFilter from '../components/admin/MetricsPeriodFilter';
import { AdminDashboardSkeleton } from '../components/Skeleton';
import AdminDropSales from '../components/admin/AdminDropSales';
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
  LuPackage
} from 'react-icons/lu';
import './AdminDashboard.css';
import { GIG_CATEGORY_SUGGESTIONS } from '../constants/gigCategories';

// NOTE: Full file body continues below via re-export pattern — see AdminDashboardBody.js
export { default } from './AdminDashboardBody';
