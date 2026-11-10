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
import RequireAuth from './components/RequireAuth';
import Navbar from './components/Navbar';
import DesktopSidebar from './components/DesktopSidebar';
import BottomNav from './components/BottomNav';
import InstallPrompt from './components/InstallPrompt';
import CookieConsent from './components/CookieConsent';
import SeoJsonLd from './components/SeoJsonLd';
import ToastAudienceSync from './components/ToastAudienceSync';
import { wakeBackend } from './utils/wakeBackend';
import { loginPath } from './utils/authRedirect';
import {
  DEFAULT_TITLE,
  DEFAULT_DESCRIPTION,
  DEFAULT_OG_IMAGE,
  SITE_URL,
  TWITTER_HANDLE,
} from './seo/siteSeo';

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
const AcceptableUsePolicy = lazy(() => import('./pages/AcceptableUsePolicy'));
const CreatorAgreement = lazy(() => import('./pages/CreatorAgreement'));
const CopyrightPolicy = lazy(() => import('./pages/CopyrightPolicy'));
const CookiePolicy = lazy(() => import('./pages/CookiePolicy'));
const RefundPolicy = lazy(() => import('./pages/RefundPolicy'));
const AgePolicy = lazy(() => import('./pages/AgePolicy'));
const PayoutsPolicy = lazy(() => import('./pages/PayoutsPolicy'));
const GrievancePolicy = lazy(() => import('./pages/GrievancePolicy'));
const SecurityPolicy = lazy(() => import('./pages/SecurityPolicy'));
const MeetTheTeam = lazy(() => import('./pages/Founders'));
const Blog = lazy(() => import('./pages/Blog'));
const BlogPost = lazy(() => import('./pages/BlogPost'));
const Footer = lazy(() => import('./components/Footer'));
const ForgotPassword = lazy(() => import('./pages/ForgotPassword'));
const ResetPassword = lazy(() => import('./pages/ResetPassword'));
const CompleteProfile = lazy(() => import('./pages/CompleteProfile'));
const ChooseAccountType = lazy(() => import('./pages/ChooseAccountType'));
const DropHomeRedirect = lazy(() => import('./pages/drops/DropHomeRedirect'));
const DropSuccessPage = lazy(() => import('./pages/drops/DropSuccessPage'));
const LibraryPage = lazy(() => import('./pages/drops/LibraryPage'));
const CreateDropPage = lazy(() => import('./pages/drops/CreateDropPage'));
const EditDropPage = lazy(() => import('./pages/drops/EditDropPage'));
const WalletPage = lazy(() => import('./pages/drops/WalletPage'));
const BrowseCreatives = lazy(() => import('./pages/BrowseCreatives'));
const UnsubscribePage = lazy(() => import('./pages/UnsubscribePage'));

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

function useIsDesktop() {
  const [isDesktop, setIsDesktop] = React.useState(
    typeof window !== 'undefined' ? window.innerWidth >= 768 : false
  );
  React.useEffect(() => {
    const onResize = () => setIsDesktop(window.innerWidth >= 768);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);
  return isDesktop;
}

/** Paths where the desktop rail should not appear */
function isSidebarExcluded(pathname) {
  // Auth / onboarding / public-only shells — not signed-in app chrome
  const excluded = [
    '/',
    '/auth',
    '/login',
    '/signup',
    '/register',
    '/forgot-password',
    '/reset-password',
    '/complete-profile',
    '/choose-type',
    '/unsubscribe',
  ];
  if (excluded.some((p) => pathname === p || pathname.startsWith(p + '/'))) {
    return true;
  }
  // Admin login only — keep rail on /admin/dashboard and /admin/drop-sales
  // so staff are not trapped without chrome after clicking Admin in the sidebar
  if (pathname === '/admin/login' || pathname.startsWith('/admin/login/')) return true;
  if (pathname === '/admin/signup' || pathname.startsWith('/admin/signup/')) return true;
  return false;
}

const ConditionalDesktopSidebar = () => {
  const { pathname } = useLocation();
  const { isAuthenticated, loading } = useUser();
  const isDesktop = useIsDesktop();

  if (!isDesktop || loading || !isAuthenticated) return null;
  if (isSidebarExcluded(pathname)) return null;
  return <DesktopSidebar />;
};

const ConditionalNavbar = () => {
  const { pathname } = useLocation();
  const { isAuthenticated, loading } = useUser();
  const isDesktop = useIsDesktop();
  const isMobile = !isDesktop;

  // Desktop + authenticated → sidebar replaces top navbar
  if (isDesktop && !loading && isAuthenticated && !isSidebarExcluded(pathname)) {
    return null;
  }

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
    '/admin/dashboard',
    '/admin/drop-sales',
    '/home',
    '/unsubscribe',
  ];
  if (noNavbarPrefixes.some((p) => pathname === p || pathname.startsWith(p + '/'))) {
    return null;
  }
  // Any other /admin/* app surface: no top navbar when sidebar handles it
  if (pathname.startsWith('/admin/') && isDesktop && isAuthenticated) {
    return null;
  }
  if (isMobile && isProfilePath(pathname)) return null;
  if (!loading && isAuthenticated && isMobile) return null;
  return <Navbar />;
};

const ConditionalBottomNav = () => {
  const { pathname } = useLocation();
  const { isAuthenticated, loading } = useUser();
  const isDesktop = useIsDesktop();

  if (isDesktop) return null;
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
    '/unsubscribe',
  ];
  if (noBottomNavPrefixes.some((p) => pathname === p || pathname.startsWith(p + '/'))) {
    return null;
  }
  // Mobile admin app pages keep bottom nav so staff can leave dashboard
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
    '/guidelines', '/creator-agreement', '/copyright', '/cookies',
    '/refunds', '/age-policy', '/payouts', '/grievance', '/security',
    '/founders', '/browse-creatives', '/blog', '/error', '/library', '/drops', '/home', '/wallet',
    '/profile', '/p/', '/unsubscribe',
  ];
  if (isMobile || noFooterPages.some(page => pathname.startsWith(page))) return null;
  return (
    <Suspense fallback={null}>
      <Footer />
    </Suspense>
  );
};

function AppShell({ children }) {
  const { pathname } = useLocation();
  const { isAuthenticated, loading } = useUser();
  const isDesktop = useIsDesktop();
  const withSidebar =
    isDesktop && !loading && isAuthenticated && !isSidebarExcluded(pathname);

  return (
    <div className={'App' + (withSidebar ? ' app-with-sidebar' : '')}>
      {children}
    </div>
  );
}

function staffOnly(element) {
  return <RequireStaff>{element}</RequireStaff>;
}

function authOnly(element) {
  return <RequireAuth>{element}</RequireAuth>;
}

function App() {
  useEffect(() => {
    wakeBackend();
  }, []);

  return (
    <HelmetProvider>
      <Helmet
        defaultTitle={DEFAULT_TITLE}
        titleTemplate="%s | KRE8"
      >
        <html lang="en" />
        <meta name="description" content={DEFAULT_DESCRIPTION} />
        <meta
          name="keywords"
          content="KRE8, Nigerian creators, content monetisation, sell digital content, music, videos, Drops, Create Share Get Paid"
        />
        <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1" />
        <meta property="og:type" content="website" />
        <meta property="og:site_name" content="KRE8" />
        <meta property="og:locale" content="en_NG" />
        <meta property="og:title" content={DEFAULT_TITLE} />
        <meta property="og:description" content={DEFAULT_DESCRIPTION} />
        <meta property="og:url" content={`${SITE_URL}/`} />
        <meta property="og:image" content={DEFAULT_OG_IMAGE} />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:site" content={TWITTER_HANDLE} />
        <meta name="twitter:title" content={DEFAULT_TITLE} />
        <meta name="twitter:description" content={DEFAULT_DESCRIPTION} />
        <meta name="twitter:image" content={DEFAULT_OG_IMAGE} />
        <link rel="canonical" href={`${SITE_URL}/`} />
      </Helmet>
      <SeoJsonLd />
      <UserProvider>
        <NotificationProvider>
          <Router>
            <AppShell>
              <ScrollToTop />
              <ToastAudienceSync />
              <ConditionalDesktopSidebar />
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
                <Route path="/complete-profile/company" element={<Navigate to="/" replace />} />
                <Route path="/complete-profile/:type" element={<CompleteProfile />} />
                <Route path="/browse-creatives" element={<BrowseCreatives />} />
                <Route path="/gigs/*" element={<Navigate to="/" replace />} />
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
                <Route path="/about" element={<About />} />
                <Route path="/contact" element={<Contact />} />
                <Route path="/privacy" element={<PrivacyPolicy />} />
                <Route path="/guidelines" element={<AcceptableUsePolicy />} />
                <Route path="/creator-agreement" element={<CreatorAgreement />} />
                <Route path="/copyright" element={<CopyrightPolicy />} />
                <Route path="/cookies" element={<CookiePolicy />} />
                <Route path="/refunds" element={<RefundPolicy />} />
                <Route path="/age-policy" element={<AgePolicy />} />
                <Route path="/payouts" element={<PayoutsPolicy />} />
                <Route path="/grievance" element={<GrievancePolicy />} />
                <Route path="/security" element={<SecurityPolicy />} />
                <Route path="/unsubscribe" element={<UnsubscribePage />} />
                <Route path="/profile" element={<Profile />} />
                <Route path="/profile/:username" element={<Profile />} />
                <Route path="/p/:username" element={<Profile />} />
                <Route path="/drops" element={<Navigate to="/home" replace />} />
                <Route path="/drops/create" element={staffOnly(<CreateDropPage />)} />
                <Route path="/drops/:id/edit" element={staffOnly(<EditDropPage />)} />
                <Route path="/my-drops" element={<Navigate to="/profile" replace />} />
                <Route path="/wallet" element={staffOnly(<WalletPage />)} />
                <Route path="/drops/:slug/success" element={authOnly(<DropSuccessPage />)} />
                <Route path="/drops/:slug" element={<DropHomeRedirect />} />
                <Route path="/library" element={authOnly(<LibraryPage />)} />
                <Route path="/error" element={<ErrorPage />} />
                <Route path="*" element={<ErrorPage />} />
              </Routes>
              </Suspense>
              </RequireProfile>
              <ConditionalBottomNav />
              <InstallPrompt />
              <CookieConsent />
            </AppShell>
            <ConditionalFooter />
          </Router>
        </NotificationProvider>
      </UserProvider>
    </HelmetProvider>
  );
}

export default App;
