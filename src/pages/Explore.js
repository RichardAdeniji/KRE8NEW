import React, { useState, useEffect } from 'react';
import { buildApiUrl } from '../utils/api';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { useUser } from '../context/UserContext';
import Navbar from '../components/Navbar';
import './Explore.css';

const Explore = () => {
  const navigate = useNavigate();
  const { isAuthenticated, loading: authLoading } = useUser();
  const [freelancers, setCreators] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedSpecialty, setSelectedSpecialty] = useState('All Specialties');

  // Redirect to login if not authenticated
  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      toast.info('Please log in to explore freelancers');
      navigate('/login', { state: { from: '/explore' } });
    }
  }, [isAuthenticated, authLoading, navigate]);

  useEffect(() => {
    if (isAuthenticated) {
      fetchCreators();
    }
  }, [isAuthenticated]);

  const fetchCreators = async () => {
    try {
      const response = await fetch(buildApiUrl('/users/all'));
      if (response.ok) {
        const data = await response.json();
        setCreators(data.users || []);
      } else {
        toast.error('Failed to load users');
      }
    } catch (error) {
      console.error('Error fetching users:', error);
      toast.error('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const filteredCreators = freelancers.filter(freelancer => {
    const matchesSearch = 
      freelancer.fullName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      freelancer.primarySkill.toLowerCase().includes(searchTerm.toLowerCase()) ||
      freelancer.secondarySkill.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesSpecialty = 
      selectedSpecialty === 'All Specialties' ||
      freelancer.primarySkill === selectedSpecialty ||
      freelancer.secondarySkill === selectedSpecialty;

    return matchesSearch && matchesSpecialty;
  });

  const allSpecialties = ['All Specialties', ...new Set(freelancers.flatMap(c => [c.primarySkill, c.secondarySkill]))];

  const getTimeSinceJoined = (createdAt) => {
    const now = new Date();
    const joined = new Date(createdAt);
    const days = Math.floor((now - joined) / (1000 * 60 * 60 * 24));
    
    if (days === 0) return 'Today';
    if (days === 1) return '1 day ago';
    if (days < 30) return `${days} days ago`;
    if (days < 60) return '1 month ago';
    return `${Math.floor(days / 30)} months ago`;
  };

  // Show loading while checking authentication
  if (authLoading) {
    return (
      <div className="explore-page">
        <Navbar />
        <div className="loading-state">
          <div className="spinner"></div>
          <p>Loading...</p>
        </div>
      </div>
    );
  }

  // Don't render if not authenticated (will redirect)
  if (!isAuthenticated) {
    return null;
  }

  return (
    <div className="explore-page">
      <Navbar />
      
      <div className="explore-container">
        {/* Header */}
        <div className="explore-header">
          <h1 className="explore-title">
            Explore <span className="title-green">Freelancers</span>
          </h1>
          <p className="explore-subtitle">
            Discover incredible talent from around the world. Find your perfect partner.
          </p>
        </div>

        {/* Search and Filter */}
        <div className="explore-filters">
          <div className="search-box">
            <label>Search freelancers</label>
            <div className="search-input-wrapper">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="11" cy="11" r="8"/>
                <path d="m21 21-4.35-4.35"/>
              </svg>
              <input
                type="text"
                placeholder="Search by name, skills, or bio..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </div>

          <div className="specialty-filter">
            <label>Specialty</label>
            <select value={selectedSpecialty} onChange={(e) => setSelectedSpecialty(e.target.value)}>
              {allSpecialties.map(specialty => (
                <option key={specialty} value={specialty}>{specialty}</option>
              ))}
            </select>
          </div>

          <button className="filter-btn">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="4" y1="21" x2="4" y2="14"/>
              <line x1="4" y1="10" x2="4" y2="3"/>
              <line x1="12" y1="21" x2="12" y2="12"/>
              <line x1="12" y1="8" x2="12" y2="3"/>
              <line x1="20" y1="21" x2="20" y2="16"/>
              <line x1="20" y1="12" x2="20" y2="3"/>
              <line x1="1" y1="14" x2="7" y2="14"/>
              <line x1="9" y1="8" x2="15" y2="8"/>
              <line x1="17" y1="16" x2="23" y2="16"/>
            </svg>
          </button>

          <button className="view-toggle">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
              <rect x="3" y="3" width="7" height="7"/>
              <rect x="14" y="3" width="7" height="7"/>
              <rect x="3" y="14" width="7" height="7"/>
              <rect x="14" y="14" width="7" height="7"/>
            </svg>
          </button>
        </div>

        {/* Results Count */}
        <div className="results-count">
          Showing {filteredCreators.length} freelancer{filteredCreators.length !== 1 ? 's' : ''}
        </div>

        {/* Creators Grid */}
        {loading ? (
          <div className="loading-state">
            <div className="spinner"></div>
            <p>Loading freelancers...</p>
          </div>
        ) : filteredCreators.length === 0 ? (
          <div className="empty-state">
            <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="11" cy="11" r="8"/>
              <path d="m21 21-4.35-4.35"/>
            </svg>
            <h3>No freelancers found</h3>
            <p>Try adjusting your search or filters</p>
          </div>
        ) : (
          <div className="freelancers-grid">
            {filteredCreators.map((freelancer) => (
              <div 
                key={freelancer.id} 
                className="freelancer-card"
                onClick={() => {
                  // Use the freelancer's username if available, otherwise use their ID
                  const profileIdentifier = freelancer.username || freelancer.id;
                  if (!profileIdentifier) {
                    console.error('No username or ID found for freelancer:', freelancer);
                    toast.error('Could not view this profile');
                    return;
                  }
                  navigate(`/profile/${profileIdentifier}`);
                }}
                style={{ cursor: 'pointer' }}
              >
                {/* Card Image/Header */}
                <div className="card-header">
                  <div className="card-image-placeholder">
                    <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2">
                      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
                      <circle cx="12" cy="7" r="4"/>
                    </svg>
                  </div>
                  {freelancer.availability === 'available' && (
                    <span className="verified-badge">Verified</span>
                  )}
                </div>

                {/* Creator Info */}
                <div className="card-body">
                  <h3 className="freelancer-name">{freelancer.fullName}</h3>
                  <p className="freelancer-location">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/>
                      <circle cx="12" cy="10" r="3"/>
                    </svg>
                    {freelancer.location || 'Lagos, Nigeria'}
                  </p>

                  <p className="freelancer-bio">
                    {freelancer.bio || `${freelancer.userType === 'professional' ? 'Professional' : 'Entrepreneur'} specializing in ${freelancer.primarySkill} and ${freelancer.secondarySkill}.`}
                  </p>

                  {/* Skills */}
                  <div className="freelancer-skills">
                    <span className="skill-tag">{freelancer.primarySkill}</span>
                    <span className="skill-tag">{freelancer.secondarySkill}</span>
                    {freelancer.additionalSkills && freelancer.additionalSkills.split(',').slice(0, 1).map((skill, idx) => (
                      <span key={idx} className="skill-tag">{skill.trim()}</span>
                    ))}
                  </div>

                  {/* Stats */}
                  <div className="freelancer-stats">
                    <div className="stat">
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>
                      </svg>
                      <span>New</span>
                    </div>
                    <div className="stat">
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <circle cx="12" cy="12" r="10"/>
                        <polyline points="12 6 12 12 16 14"/>
                      </svg>
                      <span>{getTimeSinceJoined(freelancer.createdAt)}</span>
                    </div>
                  </div>

                {/* Actions */}
                <div className="card-actions">
                  <button 
                    className="view-profile-btn" 
                    onClick={(e) => {
                      e.stopPropagation();
                      const profileIdentifier = freelancer.username || freelancer.id;
                      if (!profileIdentifier) {
                        console.error('No username or ID found for freelancer:', freelancer);
                        toast.error('Could not view this profile');
                        return;
                      }
                      navigate(`/profile/${profileIdentifier}`);
                    }}
                  >
                    View Profile
                  </button>
                  <button 
                    className="message-btn"
                    onClick={async (e) => {
                      e.stopPropagation();
                      try {
                        const token = localStorage.getItem('kre8_token');
                        if (!token) {
                          toast.info('Please log in to send messages');
                          navigate('/login', { state: { from: '/explore' } });
                          return;
                        }
                        // Create or get a conversation with this freelancer
                        const resp = await fetch(buildApiUrl('/messages/conversations'), {
                          method: 'POST',
                          headers: {
                            'Content-Type': 'application/json',
                            'Authorization': `Bearer ${token}`
                          },
                          body: JSON.stringify({ participantIds: [freelancer.id] })
                        });
                        const data = await resp.json();
                        if (!resp.ok) {
                          toast.error(data.message || 'Failed to start conversation');
                          return;
                        }
                        toast.success(`Messaging ${freelancer.fullName}`);
                        navigate('/profile?tab=messages');
                      } catch (err) {
                        console.error('Error starting conversation:', err);
                        toast.error('Network error. Please try again.');
                      }
                    }}
                  >
                    Message
                  </button>
                </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Explore;
