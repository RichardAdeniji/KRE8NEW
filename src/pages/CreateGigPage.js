import React from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import CreateGig from '../components/gigs/CreateGig';
import { useUser } from '../context/UserContext';
import { toast } from 'react-toastify';

const CreateGigPage = () => {
  const navigate = useNavigate();
  const { isAuthenticated } = useUser();

  // Redirect to login if not authenticated
  React.useEffect(() => {
    if (!isAuthenticated) {
      toast.info('Please log in to create a gig');
      navigate('/login', { state: { from: '/create-gig' } });
    }
  }, [isAuthenticated, navigate]);

  if (!isAuthenticated) {
    return null; // Or a loading spinner
  }

  return (
    <div className="page-container">
      <Navbar />
      <main className="main-content">
        <CreateGig />
      </main>
    </div>
  );
};

export default CreateGigPage;
