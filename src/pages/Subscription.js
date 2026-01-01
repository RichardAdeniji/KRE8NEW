import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { useUser } from '../context/UserContext';
import Navbar from '../components/Navbar';
import './Subscription.css';

const Subscription = () => {
  const navigate = useNavigate();
  const { user, isAuthenticated } = useUser();
  const [selectedPlan, setSelectedPlan] = useState('free');
  const [loading, setLoading] = useState(false);

  const plans = [
    {
      id: 'free',
      name: 'KRE8 Starter',
      price: '₦0',
      period: '/month',
      color: '#00ff88',
      description: 'Perfect for new freelancers, students, and professionals just exploring the platform.',
      features: [
        'Create a KRE8 Profile',
        'Apply to unlimited gigs/jobs',
        'View and message clients (limited to 5/day)',
        'Basic verification badge ("Starter")'
      ],
      limitations: [
        'No Tribes',
        'No analytics',
        'No premium visibility or ranking boost'
      ],
      cta: 'Get Started Free',
      popular: false
    },
    {
      id: 'freelancer-plus',
      name: 'Freelancer+',
      price: '₦3,000',
      period: '/month',
      color: '#ff6b35',
      description: 'For active freelancers who want more credibility, visibility, and growth insights.',
      features: [
        'Everything in Free Tier',
        'Priority listing (higher ranking in Explore & Search)',
        'Unlimited messages',
        'Access to exclusive, client-verified gigs',
        'Basic analytics (views, applications, success rate)',
        'Premium verification badge (gold "Freelancers+")'
      ],
      limitations: [
        'No Tribes yet (coming later)'
      ],
      cta: 'Upgrade to Freelancers+',
      popular: true,
      introPrice: '₦2,000',
      introNote: '1st‑Month Discount',
      originalPrice: '₦3,000'
    },
    {
      id: 'pro',
      name: 'KRE8 Pro',
      price: '₦5,000',
      period: '/month',
      color: '#4a90e2',
      description: 'For agencies, brand managers, and top-tier freelancers.',
      features: [
        'Everything in Freelancer+',
        'Early access to Tribes (when launched)',
        'Team collaboration (add sub-profiles or team members)',
        'Advanced analytics (client reach, earnings, trends)',
        'Featured in homepage "Top Freelancers"',
        'Business verification badge'
      ],
      limitations: [],
      cta: 'Go Pro',
      popular: false,
      comingSoon: true
    }
  ];

  const handlePlanSelect = (planId) => {
    if (planId === 'pro') {
      toast.info('KRE8 Pro is coming soon! Stay tuned for updates.');
      return;
    }
    setSelectedPlan(planId);
  };

  const handleSubscribe = async (plan) => {
    if (!isAuthenticated) {
      toast.warning('Please log in to subscribe');
      navigate('/login', { state: { from: '/subscription' } });
      return;
    }

    if (plan.id === 'free') {
      toast.success('Welcome to KRE8 Starter! You can start creating and applying to gigs right away.');
      navigate('/profile');
      return;
    }

    setLoading(true);
    try {
      // TODO: Integrate with Paystack for payment processing
      toast.info('Payment integration coming soon! For now, you can start with the free plan.');
      setTimeout(() => {
        setLoading(false);
        navigate('/profile');
      }, 2000);
    } catch (error) {
      console.error('Subscription error:', error);
      toast.error('Something went wrong. Please try again.');
      setLoading(false);
    }
  };

  return (
    <div className="subscription-page">
      <Navbar />
      
      <div className="subscription-container">
        <div className="subscription-header">
          <div className="subscription-badge">
            ⚡️ KRE8 Subscription Structure
          </div>
          <h1 className="subscription-title">
            Choose Your <span className="highlight">Freelancer</span> Journey
          </h1>
          <p className="subscription-description">
            Unlock your potential with our tiered subscription system designed to grow with your creative career.
          </p>
        </div>

        <div className="plans-grid">
          {plans.map((plan) => (
            <div 
              key={plan.id} 
              className={`plan-card ${plan.popular ? 'popular' : ''} ${plan.comingSoon ? 'coming-soon' : ''}`}
              onClick={() => handlePlanSelect(plan.id)}
            >
              {plan.popular && (
                <div className="popular-badge">Most Popular</div>
              )}
              {plan.comingSoon && (
                <div className="coming-soon-badge">Coming Soon</div>
              )}
              
              <div className="plan-header">
                <div className="plan-badge">{plan.badge}</div>
                <h3 className="plan-name">{plan.name}</h3>
                <div className="plan-price">
                  {plan.introPrice ? (
                    <div className="pricing-row">
                      <span className="price-large">{plan.introPrice}</span>
                      <span className="price-original">{plan.originalPrice}</span>
                      <span className="intro-badge">{plan.introNote}</span>
                    </div>
                  ) : (
                    <div className="pricing-row">
                      <span className="price-large">{plan.price}</span>
                    </div>
                  )}
                </div>
                {plan.introPrice ? (
                  <p className="price-subtext">{plan.price} from the second month, billed monthly</p>
                ) : (
                  <p className="price-subtext">per month</p>
                )}
                <p className="plan-description">{plan.description}</p>
              </div>

              <div className="plan-features">
                <h4 className="features-title">Features:</h4>
                <ul className="features-list">
                  {plan.features.map((feature, index) => (
                    <li key={index} className="feature-item">
                      {feature}
                    </li>
                  ))}
                </ul>
                
                {plan.limitations.length > 0 && (
                  <>
                    <h4 className="limitations-title">Limitations:</h4>
                    <ul className="limitations-list">
                      {plan.limitations.map((limitation, index) => (
                        <li key={index} className="limitation-item">
                          {limitation}
                        </li>
                      ))}
                    </ul>
                  </>
                )}
              </div>

              <div className="plan-footer">
                <button 
                  className={`subscribe-btn ${plan.id} ${plan.id === selectedPlan ? 'selected' : ''}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    handleSubscribe(plan);
                  }}
                  disabled={loading || plan.comingSoon}
                >
                  {loading ? 'Processing...' : plan.cta}
                </button>
              </div>
            </div>
          ))}
        </div>

        <div className="subscription-footer">
          <div className="goals-section">
            <h3>🧠 Our Goals</h3>
            <div className="goals-grid">
              <div className="goal-card">
                <h4>🟢 Free Tier Goal</h4>
                <p>Get freelancers into the ecosystem fast, without restrictions on opportunity.</p>
              </div>
              <div className="goal-card">
                <h4>🟠 Freelancers+ Goal</h4>
                <p>Give freelancers more visibility and connection tools, not just access.</p>
              </div>
              <div className="goal-card">
                <h4>🔵 Pro Tier Goal</h4>
                <p>Monetize established freelancers and give them real professional leverage.</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Subscription;

