import React, { Suspense, lazy, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation, useSearchParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import { Helmet, HelmetProvider } from 'react-helmet-async';
import './styles/design-system.css';
import './styles/kre8-toast.css';
import './styles/toast.css';
import './App.css';
import { bindKre8ToToastify } from './utils/kre8Toast';
import { UserProvider, useUser } from './context/UserContext';
import { NotificationProvider } from './context/NotificationContext';
import LandingOrHome from './components/LandingOrHome';
import HomeFeedPage from './pages/HomeFeedPage';
import AuthPage from './pages/AuthPage';
import RequireProfile from './components/RequireProfile';
import RequireStaff from './components/RequireStaff';
import Navbar from './components/Navbar';
import BottomNav from './components/BottomNav';
import { wakeBackend } from './utils/wakeBackend';
import { loginPath } from './utils/authRedirect';

const Profile = lazy(() => import('./pages/Profile'));
const AuthCallback = lazy(() => import('./pages/AuthCallback'));
const ErrorPage = lazy(() => import('./pages/ErrorPage'));
const AdminLogin = lazy(() => import('./pages/AdminLogin'));
const AdminDashboard = lazy(() => import('./pages/AdminDashboard'));
const AdminDropSalesPage = lazy(() => import('./pages/AdminDropSalesPage'));
const TermsOfService = lazy(() => import('./pages/TermsOfService'));
const Contact = lazy(() => import('./pages/Contact'));
const About = lazy(() => import('./pages/About'));
const PrivacyPolicy = lazy(() => import('./pages/PrivacyPolicy'));
const BrowseCreatives = lazy(() => import('./pages/BrowseCreatives'));
const MeetTheTeam = lazy(() => import('./pages/Founders'));
const Blog = lazy(() => import('./pages/Blog'));
const BlogPost = lazy(() => import('./pages/BlogPost'));
const Footer = lazy(() => import('./components/Footer'));
const ForgotPassword = lazy(() => import('./pages/ForgotPassword'));
const ResetPassword = lazy(() => import('./pages/ResetPassword'));
const CompleteProfile = lazy(() => import('./pages/CompleteProfile'));
const ChooseAccountType = lazy(() => import('./pages/ChooseAccountType'));
const DropDetailPage = lazy(() => import('./pages/drops/DropDetailPage'));
const DropSuccessPage = lazy(() => import('./pages/drops/DropSuccessPage'));
const LibraryPage = lazy(() => import('./pages/drops/LibraryPage'));
const CreateDropPage = lazy(() => import('./pages/drops/CreateDropPage'));
const MyDropsPage = lazy(() => import('./pages/drops/MyDropsPage'));
const DropsPage = lazy(() => import('./pages/drops/DropsPage'));
const EditDropPage = lazy(() => import('./pages/drops/EditDropPage'));
const WalletPage = lazy(() => import('./pages/drops/WalletPage'));

bindKre8ToToastify(toast);

function RouteFallback() {
  return (
    <div
      style={{
        minHeight: '40vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: '#6b7280',
        fontFamily: 'system-ui, sans-serif',
        fontSize: 14,
      }}
      aria-busy="true"
    >
      Loading…
    </div>
  );
}

const ScrollToTop = () => {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
};

const AuthModeRedirect = ({ mode }) => {
  const [params] = useSearchParams();
  return <Navigate to={loginPath(params.get('next'), mode)} replace />;
};

function isProfilePath(pathname) {
  return (
    pathname === '/profile' ||
    pathname.startsWith('/profile/') ||
    pathname.startsWith('/p/')
  );
}

const ConditionalNavbar = () => {
  const { pathname } = useLocation();
  const { isAuthenticated, loading } = useUser();
  const [isMobile, setIsMobile] = React.useState(
    typeof window !== 'undefined' ? window.innerWidth < 768 : false
  );

  React.useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  if (pathname === '/') return null;
  const noNavbarPrefixes = [
    '/auth',
    '/login',
    '/signup',
    '/register',
    '/forgot-password',
    '/reset-password',
    '/complete-profile',
    '/choose-type',
    '/admin',
    '/home',
  ];
  if (noNavbarPrefixes.some((p) => pathname === p || pathname.startsWith(p + '/'))) {
    return null;
  }
  // Mobile app chrome: bottom nav only (own + other profiles included)
  if (isMobile && isProfilePath(pathname)) return null;
  if (!loading && isAuthenticated && isMobile) return null;
  return <Navbar />;
};

const ConditionalBottomNav = () => {
  const { pathname } = useLocation();
  const { isAuthenticated, loading } = useUser();
  const [isMobile, setIsMobile] = React.useState(
    typeof window !== 'undefined' ? window.innerWidth < 768 : false
  );

  React.useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // Bottom nav is mobile-only chrome for signed-in users
  if (!isMobile) return null;
  if (loading || !isAuthenticated) return null;
  if (pathname === '/') return null;
  const noBottomNavPrefixes = [
    '/home', // home feed ships its own matching bar
    '/auth',
    '/login',
    '/signup',
    '/register',
    '/forgot-password',
    '/reset-password',
    '/complete-profile',
    '/choose-type',
    '/admin',
  ];
  if (noBottomNavPrefixes.some((p) => pathname === p || pathname.startsWith(p + '/'))) {
    return null;
  }
  // /profile, /profile/:user, /p/:user → show bottom nav
  return <BottomNav />;
};

const ConditionalFooter = () => {
  const { pathname } = useLocation();
  const [isMobile, setIsMobile] = React.useState(window.innerWidth <= 768);
  React.useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth <= 768);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);
  if (pathname === '/') return null;
  const noFooterPages = [
    '/login', '/signup', '/register', '/auth', '/forgot-password', '/reset-password',
    '/complete-profile', '/choose-type', '/auth/callback', '/admin/login', '/admin/signup',
    '/admin/dashboard', '/admin/drop-sales', '/terms', '/privacy', '/contact', '/about',
    '/founders', '/browse-creatives', '/blog', '/error', '/library', '/drops', '/my-drops', '/home', '/wallet',
    '/profile', '/p/',
  ];
  if (isMobile || noFooterPages.some(page => pathname.startsWith(page))) return null;
  return (
    <Suspense fallback={null}>
      <Footer />
    </Suspense>
  );
};

function staffOnly(element) {
  return <RequireStaff>{element}</RequireStaff>;
}

const DEFAULT_DESC =
  'KRE8 helps Nigerian creators turn music, videos and other digital work into income. Share exclusive content and get paid by the people who want it.';

function App() {
  useEffect(() => {
    wakeBackend();
  }, []);

  return (
    <HelmetProvider>
      <Helmet
        defaultTitle="KRE8 — Create. Share. Get Paid."
        titleTemplate="%s | KRE8"
      >
        <html lang="en" />
        <meta name="description" content={DEFAULT_DESC} />
        <meta
          name="keywords"
          content="KRE8, Nigerian creators, content monetisation, sell digital content, music, videos, Drops, Create Share Get Paid"
        />
        <meta name="robots" content="index, follow, max-image-preview:large" />
        <meta property="og:type" content="website" />
        <meta property="og:site_name" content="KRE8" />
        <meta property="og:locale" content="en_NG" />
        <meta property="og:title" content="KRE8 — Create. Share. Get Paid." />
        <meta property="og:description" content={DEFAULT_DESC} />
        <meta property="og:url" content="https://kre8.ng/" />
        <meta property="og:image" content="https://kre8.ng/og-image.png" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:site" content="@usekre8" />
        <meta name="twitter:title" content="KRE8 — Create. Share. Get Paid." />
        <meta name="twitter:description" content={DEFAULT_DESC} />
        <meta name="twitter:image" content="https://kre8.ng/og-image.png" />
        <link rel="canonical" href="https://kre8.ng/" />
      </Helmet>
      <UserProvider>
        <NotificationProvider>
          <Router>
            <div className="App">
              <ScrollToTop />
              <ConditionalNavbar />
              <RequireProfile>
              <Suspense fallback={<RouteFallback />}>
              <Routes>
                <Route path="/" element={<LandingOrHome />} />
                <Route path="/home" element={<HomeFeedPage />} />
                <Route path="/auth" element={<AuthPage />} />
                <Route path="/login" element={<AuthModeRedirect mode="login" />} />
                <Route path="/signup" element={<AuthModeRedirect mode="signup" />} />
                <Route path="/register" element={<AuthModeRedirect mode="signup" />} />
                <Route path="/forgot-password" element={<ForgotPassword />} />
                <Route path="/reset-password" element={<ResetPassword />} />
                <Route path="/choose-type" element={<ChooseAccountType />} />
                <Route path="/complete-profile" element={<Navigate to="/choose-type" replace />} />
                <Route path="/complete-profile/:type" element={<CompleteProfile />} />
                <Route path="/browse-creatives" element={<BrowseCreatives />} />
                <Route path="/founders" element={<MeetTheTeam />} />
                <Route path="/meet-the-team" element={<MeetTheTeam />} />
                <Route path="/blog" element={<Blog />} />
                <Route path="/blog/:slug" element={<BlogPost />} />
                <Route path="/admin/login" element={<AdminLogin />} />
                <Route path="/admin/signup" element={<Navigate to="/admin/login" replace />} />
                <Route path="/admin/dashboard" element={<AdminDashboard />} />
                <Route path="/admin/drop-sales" element={<AdminDropSalesPage />} />
                <Route path="/auth/callback" element={<AuthCallback />} />
                <Route path="/terms" element={<TermsOfService />} />
                <Route path="/contact" element={<Contact />} />
                <Route path="/about" element={<About />} />
                <Route path="/privacy" element={<PrivacyPolicy />} />
                <Route path="/profile" element={<Profile />} />
                <Route path="/profile/:username" element={<Profile />} />
                <Route path="/p/:username" element={<Profile />} />
                <Route path="/drops" element={staffOnly(<DropsPage />)} />
                <Route path="/drops/create" element={staffOnly(<CreateDropPage />)} />
                <Route path="/drops/:id/edit" element={staffOnly(<EditDropPage />)} />
                <Route path="/my-drops" element={staffOnly(<MyDropsPage />)} />
                <Route path="/wallet" element={staffOnly(<WalletPage />)} />
                <Route path="/drops/:slug/success" element={staffOnly(<DropSuccessPage />)} />
                <Route path="/drops/:slug" element={staffOnly(<DropDetailPage />)} />
                <Route path="/library" element={staffOnly(<LibraryPage />)} />
                <Route path="/error" element={<ErrorPage />} />
                <Route path="*" element={<ErrorPage />} />
              </Routes>
              </Suspense>
              </RequireProfile>
              <ConditionalBottomNav />
            </div>
            <ConditionalFooter />
          </Router>
        </NotificationProvider>
      </UserProvider>
    </HelmetProvider>
  );
}

export default App;
