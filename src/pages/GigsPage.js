import React, { useState, useEffect } from 'react';
import { buildApiUrl } from '../utils/api';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { FaStar, FaRegBookmark, FaBookmark, FaSearch, FaMapMarkerAlt, FaClock, FaFilter } from 'react-icons/fa';
import { useUser } from '../context/UserContext';
import Navbar from '../components/Navbar';
import '../styles/GigsPage.css';

const GigsPage = () => {
  const { user, isAuthenticated, loading: authLoading } = useUser();
  const navigate = useNavigate();
  const [gigs, setGigs] = useState([]);
  const [savedGigs, setSavedGigs] = useState(new Set());
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All Categories');
  const [selectedBudget, setSelectedBudget] = useState('All Budgets');
  const limit = 9; // 3x3 grid

  const categories = ['All Categories', 'Design', 'Development', 'Writing', 'Marketing', 'Video & Animation', 'Music & Audio', 'Business'];
  const budgets = ['All Budgets', 'Under $50', '$50 - $100', '$100 - $500', '$500+'];

  // Redirect to login if not authenticated
  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      toast.info('Please log in to view gigs');
      navigate('/login', { state: { from: '/gigs' } });
    }
  }, [isAuthenticated, authLoading, navigate]);

  useEffect(() => {
    if (!isAuthenticated) return; // Don't fetch if not authenticated
    
    const fetchData = async () => {
      try {
        setLoading(true);
        
        // Build query params
        const params = new URLSearchParams({
          page: page.toString(),
          limit: limit.toString()
        });
        
        if (searchQuery) {
          params.append('search', searchQuery);
        }
        
        if (selectedCategory !== 'All Categories') {
          params.append('category', selectedCategory);
        }
        
        if (selectedBudget !== 'All Budgets') {
          params.append('budget', selectedBudget);
        }
        
        // Fetch gigs
        const [gigsResponse, savedResponse] = await Promise.all([
          fetch(buildApiUrl(`/gigs?${params.toString()}`)),
          user ? fetch(buildApiUrl('/saved-gigs'), {
            headers: {
              'Authorization': `Bearer ${localStorage.getItem('kre8_token')}`
            }
          }) : Promise.resolve({ json: () => ({ success: true, savedGigs: [] }) })
        ]);
        
        const gigsData = await gigsResponse.json();
        const savedData = await savedResponse.json();
        
        if (gigsData.success) {
          setGigs(gigsData.gigs);
          setTotalPages(gigsData.pagination?.totalPages || 1);
          
          // If user is logged in, update saved gigs
          if (savedData.success) {
            const savedGigIds = new Set(savedData.savedGigs.map(sg => sg.gigId));
            setSavedGigs(savedGigIds);
          }
        } else {
          toast.error(gigsData.message || 'Failed to load gigs');
        }
      } catch (error) {
        console.error('Error fetching data:', error);
        toast.error('Failed to load data');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [page, user, searchQuery, selectedCategory, selectedBudget, isAuthenticated]);

  // Show loading while checking authentication
  if (authLoading) {
    return (
      <div className="gigs-page">
        <Navbar />
        <div className="loading-container">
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

  const handlePrevPage = () => {
    if (page > 1) setPage(page - 1);
  };

  const handleNextPage = () => {
    if (page < totalPages) setPage(page + 1);
  };

  // Toggle save gig
  const toggleSaveGig = async (gigId, e) => {
    e.preventDefault();
    e.stopPropagation();
    
    if (!user) {
      toast.info('Please log in to save gigs');
      return;
    }
    
    try {
      const response = await fetch(buildApiUrl(`/saved-gigs/${gigId}`), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('kre8_token')}`
        }
      });
      
      const data = await response.json();
      
      if (data.success) {
        // Update the savedGigs set based on the response
        const newSavedGigs = new Set(savedGigs);
        if (data.saved) {
          newSavedGigs.add(gigId);
          toast.success('Gig saved successfully');
        } else {
          newSavedGigs.delete(gigId);
          toast.success('Gig removed from saved');
        }
        setSavedGigs(newSavedGigs);
      } else {
        toast.error(data.message || 'Failed to update saved gigs');
      }
    } catch (error) {
      console.error('Error saving gig:', error);
      toast.error('Failed to save gig');
    }
  };

  if (loading) {
    return (
      <div className="gigs-loading">
        <div className="spinner"></div>
        <p>Loading gigs...</p>
      </div>
    );
  }

  return (
    <div className="gigs-page-wrapper">
      <Navbar />
      <div className="gigs-page">
        <div className="gigs-header">
          <h1>Browse <span className="highlight">Gigs</span></h1>
          <p>Find your next creative opportunity. From quick projects to long-term collaborations.</p>
          <button className="post-gig-btn" onClick={() => navigate('/create-gig')}>
            + Post a Gig
          </button>
        </div>

        <div className="search-filters-container">
          <div className="search-box">
            <label>Search gigs</label>
            <div className="search-input-wrapper">
              <FaSearch className="search-icon" />
              <input
                type="text"
                placeholder="Search by title, description, or skills..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
          </div>
          
          <div className="filter-group">
            <label>Category</label>
            <select value={selectedCategory} onChange={(e) => setSelectedCategory(e.target.value)}>
              {categories.map(cat => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </div>
          
          <div className="filter-group">
            <label>Budget Range</label>
            <select value={selectedBudget} onChange={(e) => setSelectedBudget(e.target.value)}>
              {budgets.map(budget => (
                <option key={budget} value={budget}>{budget}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="gigs-count">
          Showing {gigs.length} gigs
        </div>

        <div className="gigs-grid">
          {gigs.length > 0 ? (
            gigs.map((gig) => (
              <div key={gig.id} className="gig-card">
                <Link to={`/gig/${gig.id}`} className="gig-card-link">
                  <div className="gig-card-header">
                    <div className="gig-tags">
                      <span className="tag tag-primary">{gig.category}</span>
                      <span className="tag tag-secondary">{gig.priority}</span>
                    </div>
                    <span className="open-tag">open</span>
                  </div>
                  
                  <h3 className="gig-card-title">{gig.title}</h3>
                  
                  <p className="gig-description">{gig.description?.substring(0, 100)}...</p>
                  
                  <div className="gig-creator-info">
                    <span className="creator-label">by</span>
                    <span className="creator-name">{gig.createdBy?.fullName}</span>
                  </div>
                  
                  <div className="gig-skills-row">
                    {gig.skills && gig.skills.split(',').slice(0, 3).map((skill, index) => (
                      <span key={index} className="skill-pill">{skill.trim()}</span>
                    ))}
                    {gig.skills && gig.skills.split(',').length > 3 && (
                      <span className="more-skills">+{gig.skills.split(',').length - 3} more</span>
                    )}
                  </div>
                  
                  <div className="gig-card-footer">
                    <div className="gig-price-row">
                      <div className="price-container">
                        <span className="price-amount">${gig.price}</span>
                      </div>
                      <div className="deadline-container">
                        <span className="deadline-date">{gig.deliveryTime}</span>
                      </div>
                    </div>
                    
                    <div className="gig-location-row">
                      <div className="location-container">
                        <FaMapMarkerAlt className="location-icon" />
                        <span>{gig.createdBy?.location}</span>
                      </div>
                      <div className="days-left-container">
                        <FaClock className="clock-icon" />
                        <span>{gig.daysLeft} days left</span>
                      </div>
                    </div>
                    
                    <button 
                      className="apply-btn"
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        navigate(`/gig/${gig.id}`);
                      }}
                    >
                      Apply for Gig
                    </button>
                  </div>
                </Link>
              </div>
            ))
          ) : (
            <div className="no-gigs">
              <p>No gigs found. Be the first to create one!</p>
              <button className="create-gig-btn" onClick={() => navigate('/create-gig')}>Create a Gig</button>
            </div>
          )}
        </div>

        {gigs.length > 0 && (
          <div className="pagination">
            <button
              onClick={handlePrevPage}
              disabled={page === 1}
              className="pagination-btn"
            >
              Previous
            </button>
            <span className="page-info">
              Page {page} of {totalPages}
            </span>
            <button
              onClick={handleNextPage}
              disabled={page >= totalPages}
              className="pagination-btn"
            >
              Next
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default GigsPage;
