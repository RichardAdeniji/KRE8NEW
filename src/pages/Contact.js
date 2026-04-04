import React, { useState } from 'react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import { LuMail, LuMapPin, LuGlobe, LuSend } from 'react-icons/lu';
import './Contact.css';

const Contact = () => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    message: ''
  });

  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.name || !formData.email || !formData.message) {
      alert('Please fill in all fields');
      return;
    }
    
    setIsSubmitting(true);
    
    try {
      await new Promise(resolve => setTimeout(resolve, 1000));
      alert('Thank you for your message! We will get back to you soon.');
      setFormData({ name: '', email: '', message: '' });
    } catch (error) {
      alert('Something went wrong. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="contact-page-wrapper">
      <Navbar />
      <main className="contact-main">
        <div className="contact-container">
          <div className="contact-grid">
            {/* Left Column: Info */}
            <div className="contact-info-col">
              <h1 className="contact-title">Get in Touch</h1>
              <p className="contact-subtitle">
                Have a question, feedback, or just want to say hi? We'd love to hear from you.
              </p>

              <div className="contact-info-list">
                <div className="info-item">
                  <div className="info-icon-box">
                    <LuMail />
                  </div>
                  <div className="info-text">
                    <label>Email</label>
                    <span>hello@kre8.com</span>
                  </div>
                </div>

                <div className="info-item">
                  <div className="info-icon-box">
                    <LuMapPin />
                  </div>
                  <div className="info-text">
                    <label>Location</label>
                    <span>San Francisco, CA</span>
                  </div>
                </div>

                <div className="info-item">
                  <div className="info-icon-box">
                    <LuGlobe />
                  </div>
                  <div className="info-text">
                    <label>Social</label>
                    <span>@kre8 on all platforms</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Column: Form */}
            <div className="contact-form-col">
              <div className="contact-card">
                <form onSubmit={handleSubmit} className="contact-form-styled">
                  <div className="form-field">
                    <label htmlFor="name">Name</label>
                    <input
                      type="text"
                      id="name"
                      name="name"
                      value={formData.name}
                      onChange={handleChange}
                      placeholder="Your name"
                      disabled={isSubmitting}
                    />
                  </div>

                  <div className="form-field">
                    <label htmlFor="email">Email</label>
                    <input
                      type="email"
                      id="email"
                      name="email"
                      value={formData.email}
                      onChange={handleChange}
                      placeholder="Your email address"
                      disabled={isSubmitting}
                    />
                  </div>

                  <div className="form-field">
                    <label htmlFor="message">Message</label>
                    <textarea
                      id="message"
                      name="message"
                      value={formData.message}
                      onChange={handleChange}
                      rows="6"
                      placeholder="Enter your message here..."
                      disabled={isSubmitting}
                    ></textarea>
                  </div>

                  <button 
                    type="submit" 
                    className="contact-submit-btn"
                    disabled={isSubmitting}
                  >
                    <LuSend className="send-icon" />
                    {isSubmitting ? 'Sending...' : 'Send Message'}
                  </button>
                </form>
              </div>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default Contact;
