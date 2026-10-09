import React from 'react';
import './Testimonials.css';

const Testimonials = () => {
  const testimonials = [
    {
      name: 'Chidinma Okafor',
      role: 'UI Designer',
      image: '/testimonial-avatar-1.jpg',
      quote: 'KRE8 transformed my freelance career. I went from struggling to find clients to having a steady stream of quality projects. The platform makes it so easy to showcase my work and connect with serious companies.'
    },
    {
      name: 'Emeka Nnamdi',
      role: 'Video Editor',
      image: '/testimonial-avatar-2.jpg',
      quote: 'As a creative professional, finding the right opportunities was always a challenge. KRE8 changed that completely. The job matching is precise, and the application process is seamless. Highly recommended!'
    },
    {
      name: 'Fatima Ibrahim',
      role: 'Brand Strategist',
      image: '/testimonial-avatar-3.jpg',
      quote: 'The best platform for Nigerian creatives. I\'ve landed amazing contracts with top brands through KRE8. The portfolio showcase feature helped me stand out and attract clients who value quality work.'
    }
  ];

  return (
    <section className="testimonials">
      <div className="homepage-container">
        <div className="testimonials-header">
          <h2 className="testimonials-title">Loved by freelancers</h2>
          <p className="testimonials-subtitle">
            See what creative professionals are saying about their experience on KRE8
          </p>
        </div>

        <div className="testimonials-grid">
          {testimonials.map((testimonial, index) => (
            <article key={index} className="testimonial-card">
              <div className="testimonial-rating">
                {[...Array(5)].map((_, i) => (
                  <svg key={i} width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M12 2L15.09 8.26L22 9L17 14.14L18.18 21.02L12 17.77L5.82 21.02L7 14.14L2 9L8.91 8.26L12 2Z"/>
                  </svg>
                ))}
              </div>
              <p className="testimonial-quote">"{testimonial.quote}"</p>
              <div className="testimonial-author">
                <div className="testimonial-avatar">
                  {testimonial.name.charAt(0)}
                </div>
                <div className="testimonial-info">
                  <h4 className="testimonial-name">{testimonial.name}</h4>
                  <p className="testimonial-role">{testimonial.role}</p>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
};

export default Testimonials;
