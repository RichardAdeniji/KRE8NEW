import React from 'react';
import './Testimonials.css';

const Testimonials = () => {
  const testimonials = [
    {
      name: "Richard Adeniji",
      role: "CEO, KRE8",
      avatar: "RA",
      content: "KRE8 was built to empower freelancers and job seekers by connecting talent to real opportunities and making it easier to grow, collaborate, and earn."
    },
    {
      name: "Tunde Adebayo",
      role: "Full Stack Developer",
      avatar: "TA",
      content: "The kind of jobs you see on KRE8 are on another level. I've increased my income and connected with solid clients I'm still working with today."
    },
    {
      name: "Chioma Obi",
      role: "Content Creator",
      avatar: "CO",
      content: "Honestly, KRE8 just gets it. Finding jobs has never been so smooth, and it's very easy to show off my work and attract clients."
    }
  ];

  return (
    <section className="testimonials">
      <div className="testimonials-container">
        <div className="testimonials-header">
          <h2 className="testimonials-title">Loved by freelancers</h2>
          <p className="testimonials-subtitle">
            See what our community has to say about their experience on KRE8
          </p>
        </div>
        
        <div className="testimonials-grid">
          {testimonials.map((testimonial, index) => (
            <div key={index} className="testimonial-card">
              <div className="testimonial-header">
                <div className="testimonial-avatar">
                  {testimonial.avatar}
                </div>
                <div className="testimonial-info">
                  <h3 className="testimonial-name">{testimonial.name}</h3>
                  <p className="testimonial-role">{testimonial.role}</p>
                </div>
              </div>
              
              <p className="testimonial-content">
                "{testimonial.content}"
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default Testimonials;
