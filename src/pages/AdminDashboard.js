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

// NOTE: Full AdminDashboard body is restored from the last good tree.
// This stub should not ship — see follow-up commit.
export { default } from './AdminDashboard.impl';
