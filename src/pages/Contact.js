import React, { useState } from 'react';
import { Helmet } from 'react-helmet-async';
import Navbar from '../components/Navbar';
import { LuMail, LuMapPin, LuSend, LuPhone } from 'react-icons/lu';
import { buildApiUrl } from '../utils/api';
import './Contact.css';

const Contact = () => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    message: ''
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [status, setStatus] = useState({ type: '', text: '' });

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
    if (status.text) setStatus({ type: '', text: '' });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.name || !formData.email || !formData.message) {
      setStatus({ type: 'error', text: 'Please fill in all fields' });
      return;
    }

    setIsSubmitting(true);
    setStatus({ type: '', text: '' });

    try {
      const res = await fetch(buildApiUrl('/contact'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.success) {
        setStatus({ type: 'error', text: json.message || 'Could not send message. Try again.' });
        return;
      }
      setStatus({ type: 'success', text: json.message || 'Message sent. We will get back to you soon.' });
      setFormData({ name: '', email: '', message: '' });
    } catch (error) {
      setStatus({ type: 'error', text: 'Something went wrong. Please try again.' });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="contact-page-wrapper">
      <Helmet>
        <title>Contact KRE8</title>
        <meta name="description" content="Get in touch with the KRE8 team in Abuja. Questions, feedback, or partnerships — send a message." />
      </Helmet>
      <Navbar />
      <main className="contact-main">
        <div className="contact-container">
          <div className="contact-grid">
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
                    <a href="mailto:use.kre8@gmail.com">use.kre8@gmail.com</a>
                  </div>
                </div>

                <div className="info-item">
                  <div className="info-icon-box">
                    <LuPhone />
                  </div>
                  <div className="info-text">
                    <label>Phone</label>
                    <span>07054304225</span>
                  </div>
                </div>

                <div className="info-item">
                  <div className="info-icon-box">
                    <LuMapPin />
                  </div>
                  <div className="info-text">
                    <label>Location</label>
                    <span>Abuja, Nigeria</span>
                  </div>
                </div>
              </div>
            </div>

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

                  {status.text ? (
                    <p className={status.type === 'success' ? 'contact-status success' : 'contact-status error'}>
                      {status.text}
                    </p>
                  ) : null}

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
    </div>
  );
};

export default Contact;
