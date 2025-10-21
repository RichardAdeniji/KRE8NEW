import React from 'react';
import { BrowserRouter as Router, Routes, Route, useLocation } from 'react-router-dom';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import './App.css';
import { UserProvider } from './context/UserContext';
import { NotificationProvider } from './context/NotificationContext';
import Landing from './pages/Landing';
import SignUp from './pages/SignUp';
import Login from './pages/Login';
import Profile from './pages/Profile';
import Explore from './pages/Explore';
import CreateGigPage from './pages/CreateGigPage';
import GigsPage from './pages/GigsPage';
import GigDetails from './pages/GigDetails';
import ApplicationManagement from './pages/ApplicationManagement';
import Onboarding from './pages/Onboarding';
import AuthCallback from './pages/AuthCallback';
import ErrorPage from './pages/ErrorPage';
import Subscription from './pages/Subscription';
import Admin from './pages/Admin';
import AdminAuth from './pages/AdminAuth';
import AdminTest from './pages/AdminTest';
import AdminDebug from './pages/AdminDebug';
import Footer from './components/Footer';
import { useEffect } from 'react';

// Scroll to top on route change
const ScrollToTop = () => {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return null;
};

function App() {
  return (
    <UserProvider>
      <NotificationProvider>
        <Router>
        <div className="App">
          <ScrollToTop />
          <Routes>
            <Route path="/" element={<Landing />} />
            <Route path="/signup" element={<SignUp />} />
            <Route path="/login" element={<Login />} />
            <Route path="/onboarding" element={<Onboarding />} />
            <Route path="/auth/callback" element={<AuthCallback />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="/profile/:username" element={<Profile />} />
            <Route path="/explore" element={<Explore />} />
            <Route path="/gigs" element={<GigsPage />} />
            <Route path="/gig/:id" element={<GigDetails />} />
            <Route path="/gig/:id/applications" element={<ApplicationManagement />} />
            <Route path="/create-gig" element={<CreateGigPage />} />
            <Route path="/subscription" element={<Subscription />} />
            <Route path="/admin" element={<Admin />} />
            <Route path="/admin-auth" element={<AdminAuth />} />
            <Route path="/admin-test" element={<AdminTest />} />
            <Route path="/admin-debug" element={<AdminDebug />} />
            <Route path="/error" element={<ErrorPage />} />
            {/* Add other routes here */}
          </Routes>
          <Footer />
          <ToastContainer
            position="top-right"
            autoClose={3000}
            hideProgressBar={false}
            newestOnTop={false}
            closeOnClick
            rtl={false}
            pauseOnFocusLoss
            draggable
            pauseOnHover
            theme="dark"
          />
        </div>
        </Router>
      </NotificationProvider>
    </UserProvider>
  );
}

export default App;
