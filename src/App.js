import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation, useSearchParams } from 'react-router-dom';
import { ToastContainer } from 'react-toastify';
import { Helmet, HelmetProvider } from 'react-helmet-async';
import 'react-toastify/dist/ReactToastify.css';
import './styles/design-system.css';
import './styles/toast.css';
import './App.css';
import { UserProvider, useUser } from './context/UserContext';
import { NotificationProvider } from './context/NotificationContext';
import LandingOrHome from './components/LandingOrHome';
import HomeFeedPage from './pages/HomeFeedPage';
import Profile from './pages/Profile';
import CreateGigPage from './pages/CreateGigPage';
import GigsPage from './pages/GigsPage';
import GigDetails from './pages/GigDetails';
import ApplicationManagement from './pages/ApplicationManagement';
import AuthCallback from './pages/AuthCallback';
import ErrorPage from './pages/ErrorPage';
import AdminLogin from './pages/AdminLogin';
import AdminDashboard from './pages/AdminDashboard';
import AdminDropSalesPage from './pages/AdminDropSalesPage';
import TermsOfService from './pages/TermsOfService';
import Contact from './pages/Contact';
import About from './pages/About';
import PrivacyPolicy from './pages/PrivacyPolicy';
import BrowseCreatives from './pages/BrowseCreatives';
import MeetTheTeam from './pages/Founders';
import Blog from './pages/Blog';
import BlogPost from './pages/BlogPost';
import Footer from './components/Footer';
import Navbar from './components/Navbar';
import BottomNav from './components/BottomNav';
import RequireProfile from './components/RequireProfile';
import RequireStaff from './components/RequireStaff';
import AuthPage from './pages/AuthPage';
import ForgotPassword from './pages/ForgotPassword';
import ResetPassword from './pages/ResetPassword';
import CompleteProfile from './pages/CompleteProfile';
import ChooseAccountType from './pages/ChooseAccountType';
import DropDetailPage from './pages/drops/DropDetailPage';
import DropSuccessPage from './pages/drops/DropSuccessPage';
import LibraryPage from './pages/drops/LibraryPage';
import CreateDropPage from './pages/drops/CreateDropPage';
import MyDropsPage from './pages/drops/MyDropsPage';
import DropsPage from './pages/drops/DropsPage';
import EditDropPage from './pages/drops/EditDropPage';
import WalletPage from './pages/drops/WalletPage';
import { useEffect } from 'react';
import { wakeBackend } from './utils/wakeBackend';
import { loginPath } from './utils/authRedirect';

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

/**
 * Top Navbar — desktop always (except landing/auth/home).
 * On mobile, hidden when user is signed in (bottom nav handles that).
 * Guests still get the top bar on mobile for login/signup.
 */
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
    '/admin/login',
    '/admin/signup',
    '/home',
  ];
  if (noNavbarPrefixes.some((p) => pathname === p || pathname.startsWith(p + '/'))) {
    return null;
  }
  // Mobile + signed in → bottom nav only
  if (!loading && isAuthenticated && isMobile) return null;
  return <Navbar />;
};

/**
 * Shared bottom nav (home-feed design) on outer pages only.
 * Home keeps its local tt-bottom-nav. Hidden on landing, auth, home, admin login.
 * Mobile only (BottomNav itself gates on viewport).
 */
const ConditionalBottomNav = () => {
  const { pathname } = useLocation();
  const { isAuthenticated, loading } = useUser();
  if (loading || !isAuthenticated) return null;
  if (pathname === '/') return null;
  const noBottomNavPrefixes = [
    '/home',
    '/auth',
    '/login',
    '/signup',
    '/register',
    '/forgot-password',
    '/reset-password',
    '/complete-profile',
    '/choose-type',
    '/admin/login',
    '/admin/signup',
  ];
  if (noBottomNavPrefixes.some((p) => pathname === p || pathname.startsWith(p + '/'))) {
    return null;
  }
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
  const noFooterPages = [
    '/login', '/signup', '/register', '/auth', '/forgot-password', '/reset-password',
    '/complete-profile', '/choose-type', '/auth/callback', '/admin/login', '/admin/signup',
    '/admin/dashboard', '/admin/drop-sales', '/terms', '/privacy', '/contact', '/about',
    '/founders', '/browse-creatives', '/blog', '/error', '/library', '/drops', '/my-drops', '/home', '/wallet'
  ];
  if (isMobile || noFooterPages.some(page => pathname.startsWith(page))) return null;
  return <Footer />;
};

function staffOnly(element) {
  return <RequireStaff>{element}</RequireStaff>;
}

function App() {
  useEffect(() => {
    wakeBackend();
  }, []);

  return (
    <HelmetProvider>
      <Helmet
        defaultTitle="KRE8 - Create. Collaborate. Cash Out."
        titleTemplate="%s | KRE8"
      >
        <meta name="description" content="KRE8 - The ultimate creator marketplace for Nigerian and global talent. Connect with creators, find gigs, and monetize your skills." />
        <meta name="keywords" content="creator marketplace, freelancer, Nigeria, gigs, browse creatives, KRE8" />
        <meta property="og:type" content="website" />
        <meta property="og:title" content="KRE8 - Create. Collaborate. Cash Out." />
        <meta property="og:description" content="KRE8 - The ultimate creator marketplace for Nigerian and global talent. Connect with creators, find gigs, and monetize your skills." />
        <meta property="og:url" content="https://kre8.ng" />
        <meta property="og:site_name" content="KRE8" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="KRE8 - Create. Collaborate. Cash Out." />
        <meta name="twitter:description" content="KRE8 - The ultimate creator marketplace for Nigerian and global talent. Connect with creators, find gigs, and monetize your skills." />
      </Helmet>
      <UserProvider>
        <NotificationProvider>
          <Router>
            <div className="App">
              <ScrollToTop />
              <ConditionalNavbar />
              <RequireProfile>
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
                <Route path="/gigs" element={<GigsPage />} />
                <Route path="/gig/:id" element={<GigDetails />} />
                <Route path="/gig/:id/applications" element={<ApplicationManagement />} />
                <Route path="/create-gig" element={<CreateGigPage />} />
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
              </RequireProfile>
              <ConditionalBottomNav />
            </div>
            <ConditionalFooter />
            <ToastContainer
              position="top-right"
              autoClose={2500}
              hideProgressBar={false}
              newestOnTop
              closeOnClick
              rtl={false}
              pauseOnFocusLoss
              draggable
              pauseOnHover
              theme="light"
            />
          </Router>
        </NotificationProvider>
      </UserProvider>
    </HelmetProvider>
  );
}

export default App;
