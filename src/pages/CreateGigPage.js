import React from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import CreateGig from '../components/gigs/CreateGig';
import { useUser } from '../context/UserContext';
import { toast } from 'react-toastify';

const CreateGigPage = () => {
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
