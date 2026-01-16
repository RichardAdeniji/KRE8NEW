import React, { useState, useEffect } from 'react';
import { buildApiUrl } from '../utils/api';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { useUser } from '../context/UserContext';
import Navbar from '../components/Navbar';
import '../styles/GigsPage.css';
import GigCard from '../components/gigs/GigCard';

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
  const [selectedLocation, setSelectedLocation] = useState('All Locations');
  const limit = 9; // 3x3 grid

  const categories = ['All Categories', 'Design', 'Development', 'Writing', 'Marketing', 'Video & Animation', 'Music & Audio', 'Business'];
  const budgets = ['All Budgets', 'Under $50', '$50 - $100', '$100 - $500', '$500+'];
  const locations = ['All Locations']; // Will be populated dynamically

  // Allow public access - no authentication redirect
  // useEffect(() => {
  //   if (!authLoading && !isAuthenticated) {
  //     toast.info('Please log in to view gigs');
  //     navigate('/login', { state: { from: '/gigs' } });
  //   }
  // }, [isAuthenticated, authLoading, navigate]);

  useEffect(() => {
    // Fetch gigs regardless of authentication status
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
        
        if (selectedLocation !== 'All Locations') {
          params.append('location', selectedLocation);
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
          
          // Extract unique locations from gigs and update state
        const uniqueLocations = [...new Set(gigsData.gigs.map(gig => 
          gig.location || gig.createdBy?.location
        ).filter(Boolean))];
        
        if (uniqueLocations.length > 0) {
          locations.splice(1, 0, ...uniqueLocations);
        }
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
  }, [page, user, searchQuery, selectedCategory, selectedBudget, selectedLocation, isAuthenticated]);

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

  // Render page for all users (authenticated or not)

  const handlePrevPage = () => {
    if (page > 1) setPage(page - 1);
  };

  const handleNextPage = () => {
    if (page < totalPages) setPage(page + 1);
  };

  const handleSaveGig = async (gigId) => {
    if (!user) {
      toast.info('Please log in to save gigs');
      navigate('/login', { state: { from: '/gigs' } });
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

  const handleSearch = () => {
    // Trigger search with current filters
    setPage(1); // Reset to first page
    // The useEffect will handle the actual search
  };

  const handleReset = () => {
    setSearchQuery('');
    setSelectedCategory('All Categories');
    setSelectedBudget('All Budgets');
    setSelectedLocation('All Locations');
    setPage(1); // Reset to first page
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
          <button className="post-gig-btn" onClick={() => {
            if (user) {
              navigate('/create-gig');
            } else {
              toast.info('Please log in to post a gig');
              navigate('/login', { state: { from: '/gigs' } });
            }
          }}>
            + Post a Gig
          </button>
        </div>

        <div className="search-filters-container">
          <div className="search-filters-header">
            <h2>Find Your Perfect Gig</h2>
            <p>Search through available opportunities and filter by category or budget</p>
          </div>
          
          <div className="search-filters-grid">
            <div className="search-field">
              <label>Search gigs</label>
              <div className="search-input-wrapper">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="11" cy="11" r="8"/>
                  <path d="m21 21-4.35-4.35"/>
                </svg>
                <input
                  type="text"
                  className="search-input"
                  placeholder="Search by title, description, or skills..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
            </div>
            
            <div className="search-field">
              <label>Category</label>
              <select className="filter-select" value={selectedCategory} onChange={(e) => setSelectedCategory(e.target.value)}>
                {categories.map(cat => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>
            
            <div className="search-field">
              <label>Budget Range</label>
              <select className="filter-select" value={selectedBudget} onChange={(e) => setSelectedBudget(e.target.value)}>
                {budgets.map(budget => (
                  <option key={budget} value={budget}>{budget}</option>
                ))}
              </select>
            </div>
            
            <div className="search-field">
              <label>Location</label>
              <select className="filter-select" value={selectedLocation} onChange={(e) => setSelectedLocation(e.target.value)}>
                {locations.map(location => (
                  <option key={location} value={location}>{location}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="search-actions">
            <button className="search-btn" onClick={handleSearch}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ marginRight: '8px' }}>
                <circle cx="11" cy="11" r="8"/>
                <path d="m21 21-4.35-4.35"/>
              </svg>
              Search Gigs
            </button>
            <button className="reset-btn" onClick={handleReset}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ marginRight: '8px' }}>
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
              Clear Filters
            </button>
          </div>
        </div>

        <div className="gigs-count">
          Showing {gigs.length} gigs
        </div>

        <div className="gigs-grid">
          {gigs.length > 0 ? (
            gigs.map((gig) => (
              <GigCard
                key={gig.id}
                id={gig.id}
                title={gig.title}
                client={gig.createdBy?.fullName || 'Unknown'}
                description={gig.description}
                category={gig.category}
                price={gig.price}
                priceRange={gig.priceRange}
                negotiable={gig.negotiable}
                location={gig.location || gig.createdBy?.location || ''}
                skills={gig.skills || ''}
                onClick={() => navigate(`/gig/${gig.id}?apply=1`)}
                onApply={() => navigate(`/gig/${gig.id}?apply=1`)}
                onSave={() => handleSaveGig(gig.id)}
              />
            ))
          ) : (
            <div className="no-gigs">
              <p>No gigs found. Be the first to create one!</p>
              <button className="create-gig-btn" onClick={() => {
                if (user) {
                  navigate('/create-gig');
                } else {
                  toast.info('Please log in to create a gig');
                  navigate('/login', { state: { from: '/gigs' } });
                }
              }}>Create a Gig</button>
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
