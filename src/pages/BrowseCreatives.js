import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import { buildApiUrl } from '../utils/api';
import { formatRelativeTime } from '../utils/helpers';
import './BrowseCreatives.css';
import Skeleton, { CreatorCardSkeleton } from '../components/Skeleton';

const skillOptions = [
  'React', 'UI/UX', 'Figma', 'Node.js', 'Python', 
  'Branding', 'Copywriting', 'SEO', 'Video Editing', 
  'Photography', 'Illustration', 'Graphic Design', 'Social Media'
];

const CreatorCard = ({ creator }) => {
  // Extract skills from primary, secondary, and additional skills
  const skills = [
    creator.primarySkill,
    creator.secondarySkill,
    ...(creator.additionalSkills ? creator.additionalSkills.split(',').map(s => s.trim()) : [])
  ].filter(Boolean);

  return (
    <div className="creator-card">
      <div className="creator-card-header">
        <img 
          src={creator.profilePicture ? (creator.profilePicture.startsWith('http') ? creator.profilePicture : buildApiUrl(creator.profilePicture)) : `https://ui-avatars.com/api/?name=${encodeURIComponent(creator.fullName)}&background=random`} 
          alt={creator.fullName} 
          className="creator-avatar" 
        />
        <div className="creator-info">
          <h3>{creator.fullName}</h3>
          <p className="creator-headline">{creator.bio}</p>
        </div>
      </div>

      <div className="creator-skills">
        {skills.slice(0, 4).map((skill, index) => (
          <span key={skill} className={`creator-skill-tag ${index === 0 ? 'primary' : ''}`}>
            {skill}
          </span>
        ))}
        {skills.length > 4 && <span className="creator-skill-tag">+{skills.length - 4}</span>}
      </div>

      {creator.location && (
        <div className="creator-location">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path>
            <circle cx="12" cy="10" r="3"></circle>
          </svg>
          {creator.location}
        </div>
      )}

      <Link to={`/profile/${creator.username || creator.id}`} className="view-profile-btn">
        View Profile
      </Link>
    </div>
  );
};

const BrowseCreatives = () => {
  const navigate = useNavigate();
  const [creators, setCreators] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedLocation, setSelectedLocation] = useState('All locations');
  const [activeSkills, setActiveSkills] = useState([]);

  useEffect(() => {
    const fetchCreators = async () => {
      try {
        setLoading(true);
        const response = await fetch(buildApiUrl('/users/all'));
        const data = await response.json();
        
        if (data.success) {
          // Filter to only show freelancers or users with skills
          const freelancers = data.users.filter(u => 
            u.userType === 'freelancer' || 
            u.primarySkill || 
            u.secondarySkill
          );
          setCreators(freelancers);
        }
      } catch (error) {
        console.error('Error fetching creators:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchCreators();
  }, []);

  const toggleSkill = (skill) => {
    if (activeSkills.includes(skill)) {
      setActiveSkills(activeSkills.filter(s => s !== skill));
    } else {
      setActiveSkills([...activeSkills, skill]);
    }
  };

  const filteredCreators = creators.filter(creator => {
    const skills = [
      creator.primarySkill,
      creator.secondarySkill,
      ...(creator.additionalSkills ? creator.additionalSkills.split(',').map(s => s.trim()) : [])
    ].filter(Boolean).map(s => s.toLowerCase());

    const matchesSearch = creator.fullName.toLowerCase().includes(searchTerm.toLowerCase()) || 
                         skills.some(s => s.includes(searchTerm.toLowerCase()));
    
    const matchesLocation = selectedLocation === 'All locations' || 
                           (creator.location && creator.location.includes(selectedLocation));
    
    const matchesSkills = activeSkills.length === 0 || 
                         activeSkills.every(s => skills.includes(s.toLowerCase()));
    
    return matchesSearch && matchesLocation && matchesSkills;
  });

  // Extract unique locations from creators
  const uniqueLocations = ['All locations', ...new Set(creators.map(c => c.location).filter(Boolean))];

  return (
    <div className="browse-creatives-page">
      <Navbar />
      
      <main className="browse-creatives-container">
        <div className="browse-creatives-header">
          <div className="browse-creatives-header-content">
            <h1>Browse <span className="highlight">Creatives</span></h1>
            <p>Browse through for talent to add to your company</p>
          </div>
          <button className="post-gig-btn" onClick={() => navigate('/create-gig')}>
            Post a Job
          </button>
        </div>

        <section className="search-filters-container">
          <div className="search-filters-grid">
            <div className="search-field">
              <label>Search</label>
              <div className="search-input-wrapper">
                <span className="search-icon">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="11" cy="11" r="8"></circle>
                    <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
                  </svg>
                </span>
                <input 
                  type="text" 
                  className="search-input"
                  placeholder="Search by name or skill..." 
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
            </div>
            
            <div className="search-field">
              <label>Location</label>
              <select 
                className="filter-select"
                value={selectedLocation}
                onChange={(e) => setSelectedLocation(e.target.value)}
              >
                {uniqueLocations.map(loc => (
                  <option key={loc} value={loc}>{loc}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="skill-tags-section">
            <span className="skill-tags-label">Skills:</span>
            {skillOptions.map(skill => (
              <button 
                key={skill} 
                className={`skill-tag-btn ${activeSkills.includes(skill) ? 'active' : ''}`}
                onClick={() => toggleSkill(skill)}
              >
                {skill}
              </button>
            ))}
          </div>
        </section>

        {loading ? (
          <>
            <div className="search-filters-container" style={{ padding: '1.5rem', marginBottom: '1.5rem' }}>
              <div className="search-filters-grid">
                <Skeleton type="text" height="44px" width="100%" style={{ borderRadius: '12px' }} />
                <Skeleton type="text" height="44px" width="100%" style={{ borderRadius: '12px' }} />
              </div>
            </div>
            <div className="creators-grid">
              <CreatorCardSkeleton />
              <CreatorCardSkeleton />
              <CreatorCardSkeleton />
            </div>
          </>
        ) : (
          <>
            <div className="creators-grid">
              {filteredCreators.map(creator => (
                <CreatorCard key={creator.id} creator={creator} />
              ))}
            </div>
            
            {filteredCreators.length === 0 && (
              <div className="no-results">
                <p>No creators found matching your criteria.</p>
                <button className="skill-tag-btn" onClick={() => {
                  setSearchTerm('');
                  setSelectedLocation('All locations');
                  setActiveSkills([]);
                }}>Reset Filters</button>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
};

export default BrowseCreatives;