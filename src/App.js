import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { ToastContainer } from 'react-toastify';
import { Helmet, HelmetProvider } from 'react-helmet-async';
import 'react-toastify/dist/ReactToastify.css';
import './styles/design-system.css';
import './App.css';
import { UserProvider } from './context/UserContext';
import { NotificationProvider } from './context/NotificationContext';
import Landing from './pages/Landing';
import SignUp from './pages/SignUp';
import Login from './pages/Login';
import Profile from './pages/Profile';
import CreateGigPage from './pages/CreateGigPage';
import GigsPage from './pages/GigsPage';
import GigDetails from './pages/GigDetails';
import ApplicationManagement from './pages/ApplicationManagement';
import AuthCallback from './pages/AuthCallback';
import ErrorPage from './pages/ErrorPage';
import AdminLogin from './pages/AdminLogin';
import AdminDashboard from './pages/AdminDashboard';
import TermsOfService from './pages/TermsOfService';
import Contact from './pages/Contact';
import About from './pages/About';
import PrivacyPolicy from './pages/PrivacyPolicy';
import HireTalent from './pages/HireTalent';
import Founders from './pages/Founders';
import Footer from './components/Footer';
import AuthPage from './pages/AuthPage';
import CompleteProfile from './pages/CompleteProfile';
import ChooseAccountType from './pages/ChooseAccountType';
import { useEffect } from 'react';

// Scroll to top on route change
const ScrollToTop = () => {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return null;
};

// Component to conditionally render footer
const ConditionalFooter = () => {
  const { pathname } = useLocation();
  const [isMobile, setIsMobile] = React.useState(window.innerWidth <= 768);
  
  // Update mobile state on window resize
  React.useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth <= 768);
    };
    
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);
  
  // Pages that should NOT show footer
  const noFooterPages = [
    '/login', 
    '/signup', 
    '/auth', 
    '/complete-profile',
    '/choose-type',
    '/auth/callback', 
    '/admin/login', 
    '/admin/signup', 
    '/admin/dashboard',
    '/terms',
    '/privacy',
    '/contact',
    '/about',
    '/founders'
  ];
  
  // Don't show footer on mobile devices or specific pages
  if (isMobile || noFooterPages.some(page => pathname.startsWith(page))) {
    return null;
  }
  
  return <Footer />;
};

function App() {
  return (
    <HelmetProvider>
      <Helmet
        defaultTitle="KRE8 - Create. Collaborate. Cash Out."
        titleTemplate="%s | KRE8"
      >
        <meta name="description" content="KRE8 - The ultimate creator marketplace for Nigerian and global talent. Connect with creators, find gigs, and monetize your skills." />
        <meta name="keywords" content="creator marketplace, freelancer, Nigeria, gigs, hire talent, KRE8" />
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
              <Routes>
                <Route path="/" element={<Landing />} />
                <Route path="/signup" element={<SignUp />} />
                <Route path="/login" element={<Login />} />
                <Route path="/auth" element={<AuthPage />} />
                <Route path="/choose-type" element={<ChooseAccountType />} />
                <Route path="/complete-profile" element={<Navigate to="/choose-type" replace />} />
                <Route path="/complete-profile/:type" element={<CompleteProfile />} />
                <Route path="/hire-talent" element={<HireTalent />} />
                <Route path="/founders" element={<Founders />} />
                <Route path="/admin/login" element={<AdminLogin />} />
                <Route path="/admin/signup" element={<Navigate to="/admin/login" replace />} />
                <Route path="/admin/dashboard" element={<AdminDashboard />} />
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
                              <Route path="/error" element={<ErrorPage />} />
                {/* Add other routes here */}
              </Routes>
            </div>
            <ConditionalFooter />
            <ToastContainer
              position="top-right"
              autoClose={2000}
              hideProgressBar={false}
              newestOnTop={false}
              closeOnClick
              rtl={false}
              pauseOnFocusLoss
              draggable
              pauseOnHover
              theme="dark"
            />
          </Router>
        </NotificationProvider>
      </UserProvider>
    </HelmetProvider>
  );
}

export default App;
