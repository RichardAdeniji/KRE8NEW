import React, { useState, useEffect } from 'react';
import { Helmet } from 'react-helmet-async';
import { buildApiUrl } from '../utils/api';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { useUser } from '../context/UserContext';
import Navbar from '../components/Navbar';
import '../styles/GigsPage.css';
import GigCard from '../components/gigs/GigCard';
import Skeleton, { GigCardSkeleton } from '../components/Skeleton';

const GigsPage = () => {
  const { user, isAuthenticated, loading: authLoading } = useUser();
  const navigate = useNavigate();
  const [gigs, setGigs] = useState([]);
  const [savedGigs, setSavedGigs] = useState(new Set());
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearchQuery, setDebouncedSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All Categories');
  const [selectedLocation, setSelectedLocation] = useState('All Locations');
  const limit = 9; // 3x3 grid

  const categories = ['All Categories', 'Design', 'Development', 'Writing', 'Marketing', 'Video & Animation', 'Music & Audio', 'Business'];
  const locations = ['All Locations']; // Will be populated dynamically

  // Track gig click/view
  const trackGigClick = async (gigId) => {
    try {
      const token = localStorage.getItem('kre8_token');
      const headers = {
        'Content-Type': 'application/json'
      };
      
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      await fetch(buildApiUrl(`/gigs/${gigId}/click`), {
        method: 'POST',
        headers
      });
    } catch (error) {
      // Silently fail - don't interrupt user experience
      console.log('Click tracking failed:', error);
    }
  };

  // Allow public access - no authentication redirect
  // useEffect(() => {
  //   if (!authLoading && !isAuthenticated) {
  //     toast.info('Please log in to view gigs');
  //     navigate('/login', { state: { from: '/gigs' } });
  //   }
  // }, [isAuthenticated, authLoading, navigate]);

  // Debounce search query
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearchQuery(searchQuery);
      setPage(1); // Reset to first page when search changes
    }, 500); // Wait 500ms after user stops typing

    return () => clearTimeout(timer);
  }, [searchQuery]);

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
        
        if (debouncedSearchQuery) {
          params.append('search', debouncedSearchQuery);
        }
        
        if (selectedCategory !== 'All Categories') {
          params.append('category', selectedCategory);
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
  }, [page, user, debouncedSearchQuery, selectedCategory, selectedLocation, isAuthenticated]);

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
    setSelectedLocation('All Locations');
    setPage(1); // Reset to first page
  };

  if (loading) {
    return (
      <div className="gigs-page-wrapper">
        <Helmet>
          <title>Find Jobs & Gigs - KRE8 Marketplace</title>
        </Helmet>
        <Navbar />
        <div className="gigs-page">
          <div className="gigs-header" style={{ flexDirection: 'column', alignItems: 'flex-start', gap: '1rem' }}>
            <div>
              <Skeleton type="title" height="40px" width="70%" />
              <Skeleton type="text" height="16px" width="100%" style={{ marginTop: '0.5rem' }} />
            </div>
            <Skeleton type="button" height="44px" width="140px" />
          </div>
          <div className="search-filters-container" style={{ padding: '1.5rem' }}>
            <Skeleton type="text" height="44px" width="100%" style={{ borderRadius: '12px' }} />
          </div>
          <div className="gigs-grid">
            <GigCardSkeleton />
            <GigCardSkeleton />
            <GigCardSkeleton />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="gigs-page-wrapper">
      <Helmet>
        <title>Find Jobs & Gigs - KRE8 Marketplace</title>
        <meta name="description" content="Browse and find job opportunities on KRE8. Find freelance gigs, remote jobs, and full-time positions across various categories like design, development, writing, and more." />
        <meta property="og:title" content="Find Jobs & Gigs - KRE8 Marketplace" />
        <meta property="og:description" content="Browse and find job opportunities on KRE8. Find freelance gigs, remote jobs, and full-time positions across various categories like design, development, writing, and more." />
        <meta property="og:url" content="https://kre8.ng/gigs" />
        <meta name="twitter:title" content="Find Jobs & Gigs - KRE8 Marketplace" />
        <meta name="twitter:description" content="Browse and find job opportunities on KRE8. Find freelance gigs, remote jobs, and full-time positions across various categories like design, development, writing, and more." />
      </Helmet>
      <Navbar />
      <div className="gigs-page">
        <div className="gigs-header">
          <h1>Browse <span className="highlight">Jobs</span></h1>
          <p>Find your perfect job opportunity. From quick projects to long-term collaborations.</p>
          <button className="post-gig-btn" onClick={() => navigate('/create-gig')}>
            + Post a Job
          </button>
        </div>

        <div className="search-filters-container">
          <div className="search-filters-header">
            <h2>Find Your Perfect Job</h2>
            <p>Search through available opportunities and filter by category or location</p>
          </div>
          
          <div className="search-filters-grid">
            <div className="search-field">
              <label>Search jobs</label>
              <div className="search-input-wrapper">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="search-icon">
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
              <label>Location</label>
              <select className="filter-select" value={selectedLocation} onChange={(e) => setSelectedLocation(e.target.value)}>
                {locations.map(location => (
                  <option key={location} value={location}>{location}</option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <div className="gigs-grid">
          {gigs.length > 0 ? (
            gigs.map((gig) => (
              <GigCard
                key={gig.id}
                id={gig.id}
                title={gig.title}
                client={gig.isGuest ? gig.guestName : (gig.createdBy?.fullName || 'Anonymous')}
                companyName={gig.companyName}
                description={gig.description}
                category={gig.category}
                price={gig.price}
                priceRange={gig.priceRange}
                negotiable={gig.negotiable}
                location={gig.location || gig.createdBy?.location || 'Remote'}
                skills={gig.skills || ''}
                onClick={() => {
                  // Track gig click before navigation
                  trackGigClick(gig.id);
                  
                  if (authLoading) return;
                  if (!isAuthenticated || !user) {
                    toast.info('Please log in to view job details');
                    navigate('/login', { state: { from: `/gig/${gig.id}?apply=1` } });
                    return;
                  }
                  navigate(`/gig/${gig.id}?apply=1`);
                }}
                onApply={() => {
                  // Track gig click before navigation
                  trackGigClick(gig.id);
                  
                  if (authLoading) return;
                  if (!isAuthenticated || !user) {
                    toast.info('Please log in to apply for jobs');
                    navigate('/login', { state: { from: `/gig/${gig.id}?apply=1` } });
                    return;
                  }
                  navigate(`/gig/${gig.id}?apply=1`);
                }}
              />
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
              &lt;&lt;&lt;
            </button>
            <span className="page-info">
              Page {page} of {totalPages}
            </span>
            <button
              onClick={handleNextPage}
              disabled={page >= totalPages}
              className="pagination-btn"
            >
              &gt;&gt;&gt;
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default GigsPage;
