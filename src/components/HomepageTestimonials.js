import React from 'react';
import './HomepageTestimonials.css';

const HomepageTestimonials = () => {
  const testimonials = [
    {
      name: 'Richard Adeniji',
      role: 'CEO, KRE8',
      quote: 'KRE8 was built to solve the exact problem I faced as a creator - finding quality work without the hassle. We\'ve created a platform that truly serves Nigerian talent.',
      avatar: 'RA'
    },
    {
      name: 'Tunde Adebayo',
      role: 'Freelance Developer',
      quote: 'I found my dream client through KRE8 within my first week. The platform made it easy to showcase my portfolio and connect with serious employers.',
      avatar: 'TA'
    },
    {
      name: 'Chioma Obi',
      role: 'UI/UX Designer',
      quote: 'As a designer, I needed a platform that understands creative work. KRE8 gave me access to projects that value my skills and pay fairly.',
      avatar: 'CO'
    }
  ];

  return (
    <section className="homepage-testimonials">
      <div className="homepage-container">
        <div className="homepage-testimonials-header">
          <h2 className="homepage-testimonials-title">Loved by freelancers</h2>
          <p className="homepage-testimonials-subtitle">
            See what creators are saying about their experience on KRE8
          </p>
        </div>
        
        <div className="homepage-testimonials-grid">
          {testimonials.map((testimonial, index) => (
            <div key={index} className="homepage-testimonial-card">
              <div className="homepage-testimonial-avatar">
                {testimonial.avatar}
              </div>
              <div className="homepage-testimonial-content">
                <p className="homepage-testimonial-quote">"{testimonial.quote}"</p>
                <div className="homepage-testimonial-author">
                  <div className="homepage-testimonial-name">{testimonial.name}</div>
                  <div className="homepage-testimonial-role">{testimonial.role}</div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default HomepageTestimonials;