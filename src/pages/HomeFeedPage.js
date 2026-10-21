import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { FaHome, FaBook, FaCog, FaTimes, FaPlus } from 'react-icons/fa';
import DropMediaPreview, { isAudioUrl, isVideoUrl } from '../components/drops/DropMediaPreview';
import DropPhotoCarousel from '../components/drops/DropPhotoCarousel';
import { useUser } from '../context/UserContext';
import { canAccessDrops } from '../utils/staff';
import { fetchDrops, getAssetStreamUrl, getAssetDownloadUrl } from '../utils/dropsApi';
import { FEED_TABS, filterByTab, isPhotoDrop } from '../utils/feedClassify';
import './drops/drops-shared.css';
import './HomeFeedPage.css';

const PAGE_SIZE = 24;

function initials(name = '') {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

function isFreeDrop(drop) {
  return drop?.isFree === true || !(Number(drop?.price) > 0);
}

// FILE TOO LARGE - use restore script
export default function HomeFeedPage() {
  return null;
}
