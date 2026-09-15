import React from 'react';
import './Testimonials.css';

const Testimonials = () => {
  const testimonials = [
    {
      name: 'Richard Adeniji',
      role: 'CEO, KRE8',
      avatar: 'RA',
      avatarBg: 'leaf',
      content: 'KRE8 was built to empower freelancers and job seekers by connecting talent to real opportunities and making it easier to grow, collaborate, and earn.',
      accent: true,
    },
    {
      name: 'Tunde Adebayo',
      role: 'Full Stack Developer',
      avatar: 'TA',
      avatarBg: 'gold',
      content: 'The kind of jobs you see on KRE8 are on another level. I\'ve increased my income and connected with solid clients I\'m still working with today.',
      accent: false,
    },
    {
      name: 'Chioma Obi',
      role: 'Content Creator',
      avatar: 'CO',
      avatarBg: 'ink',
      content: 'Honestly, KRE8 just gets it. Finding jobs has never been so smooth, and it\'s very easy to show off my work and attract clients.',
      accent: false,
    },
  ];

  return (
    <section className="testimonials-section" aria-labelledby="testimonials-heading">
      <div className="testimonials-container">
        <header className="testimonials-header">
          <div className="testimonials-kicker">
            <span className="testimonials-kicker-rule" aria-hidden />
            <span className="testimonials-kicker-text">Community</span>
          </div>
          <h2 id="testimonials-heading" className="testimonials-title">
            Loved by freelancers
          </h2>
          <p className="testimonials-subtitle">
            See what our community has to say about their experience building their careers on KRE8.
          </p>
        </header>

        <ul className="testimonials-grid" role="list">
          {testimonials.map((t, idx) => (
            <li
              key={idx}
              className={`testimonial-card testimonial-card--${idx + 1} ${t.accent ? 'is-accent' : ''}`}
              role="listitem"
            >
              <svg
                className="testimonial-quote-icon"
                aria-hidden
                width="28"
                height="28"
                viewBox="0 0 24 24"
                fill="currentColor"
              >
                <path d="M9.983 3v7.391c0 5.704-3.731 9.57-8.983 10.609l-.995-2.151c2.432-.917 3.995-3.638 3.995-5.849h-4v-10h9.983zm14.017 0v7.391c0 5.704-3.748 9.571-9 10.609l-.996-2.151c2.433-.917 3.996-3.638 3.996-5.849h-3.983v-10h9.983z" />
              </svg>

              <blockquote className="testimonial-content">
                {t.content}
              </blockquote>

              <figcaption className="testimonial-attribution">
                <div className={`testimonial-avatar testimonial-avatar--${t.avatarBg}`} aria-hidden>
                  {t.avatar}
                </div>
                <div className="testimonial-info">
                  <cite className="testimonial-name">{t.name}</cite>
                  <span className="testimonial-role">{t.role}</span>
                </div>
              </figcaption>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
};

export default Testimonials;
