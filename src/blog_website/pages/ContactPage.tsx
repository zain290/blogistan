import React, { useState, useContext, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FaLinkedinIn, FaFacebookF } from 'react-icons/fa';
import { ThemeContext } from '../App';
import AdPlaceholder from '../components/AdPlaceholder';
import LottieLoader from '../components/LottieLoader';
import { useSeoHead } from '../hooks/useSeoHead';

export default function ContactPage() {
  const { theme } = useContext(ThemeContext);
  useSeoHead({ type: 'static', title: 'Contact Us — Blogistan', description: 'Get in touch with the Blogistan team. We would love to hear from you.', url: '/contact' });
  const contactEmail = 'iblogistanpak.com@gmail.com';
  const [imagesReady, setImagesReady] = useState(false);
  
  // Responsive state
  const [viewportWidth, setViewportWidth] = useState(typeof window !== 'undefined' ? window.innerWidth : 1200);
  
  // Responsive breakpoints
  const isMobile = viewportWidth < 768;
  const isTablet = viewportWidth >= 768 && viewportWidth < 1024;

  useEffect(() => {
    const handleResize = () => setViewportWidth(window.innerWidth);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    let cancelled = false;
    const sources = ['/images/contactinfo.png'];
    const preload = (src: string) =>
      new Promise<void>((resolve) => {
        const img = new Image();
        img.onload = () => resolve();
        img.onerror = () => resolve();
        img.src = src;
      });

    Promise.all(sources.map(preload)).then(() => {
      if (!cancelled) setImagesReady(true);
    });

    return () => {
      cancelled = true;
    };
  }, []);

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    subject: '',
    message: '',
  });
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);

  const labelHeaderStyle = { 
    fontSize: '11px', 
    fontWeight: 500, 
    color: theme.muted || '#666', 
    letterSpacing: '0.05em', 
    marginBottom: '8px', 
    textTransform: 'uppercase' as const 
  };

  const infoTextStyle = { 
    fontSize: isMobile ? '16px' : '18px', 
    fontWeight: 400, 
    color: theme.text, 
    lineHeight: '1.4', 
    margin: 0 
  };

  const pillInputStyle = {
    width: '100%',
    padding: isMobile ? '14px 18px' : '18px 25px',
    borderRadius: 100,
    border: 'none',
    backgroundColor: theme.surface || '#f4f4f4',
    fontSize: '15px',
    color: theme.text,
    outline: 'none',
    boxSizing: 'border-box' as const,
    boxShadow: '0 2px 5px rgba(0,0,0,0.02)'
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    try {
      const subject = formData.subject?.trim() || 'New Contact Message';
      const body = [
        `Name: ${formData.name || 'Anonymous'}`,
        `Email: ${formData.email || 'Not provided'}`,
        '',
        formData.message,
      ].join('\n');
      const gmailUrl = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(contactEmail)}&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
      const opened = window.open(gmailUrl, '_blank', 'noopener,noreferrer');
      if (!opened) {
        window.location.href = `mailto:${contactEmail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
      }
      setSubmitted(true);
      setFormData({ name: '', email: '', subject: '', message: '' });
      setTimeout(() => setSubmitted(false), 3000);
    } catch (error) {
      console.error('Submission failed:', error);
    }
  };

  if (!imagesReady) {
    return (
      <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', background: theme.background }}>
        <LottieLoader kind="default" label="Loading page..." />
      </div>
    );
  }

  return (
    <div style={{ backgroundColor: theme.background, minHeight: '100vh', fontFamily: 'Inter, sans-serif' }}>
      
      {/* TOP BREADCRUMBS & TITLE */}
      <section style={{ textAlign: 'center', paddingTop: isMobile ? '40px' : '60px', paddingBottom: isMobile ? '24px' : '40px', paddingLeft: isMobile ? 16 : 0, paddingRight: isMobile ? 16 : 0 }}>
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <p style={{ fontSize: isMobile ? '12px' : '14px', color: theme.muted, marginBottom: isMobile ? '8px' : '12px', fontWeight: 500 }}>
            Home <span style={{ margin: '0 8px', color: theme.grayBorderDarker }}>{'>'}</span> Contact Us
          </p>
          <h1
            style={{
              fontSize: isMobile ? 'clamp(24px, 4vw, 54px)' : 'clamp(36px, 4vw, 56px)',
              fontWeight: 600,
              letterSpacing: '-0.04em',
              lineHeight: 1.1,
              color: theme.text,
              margin: 0,
              padding: isMobile ? '0 10px' : '0'
            }}
          >
            <span style={{ color: theme.primary }}> Get In  </span> Touch
          </h1>
        </motion.div>
      </section>

      {/* HERO IMAGE SECTION */}
      <section style={{ padding: isMobile ? '0 16px' : '0 20px', maxWidth: '1400px', margin: '0 auto' }}>
        <motion.div 
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.7, ease: "easeOut" }}
          style={{
            width: '100%',
            height: isMobile ? '250px' : isTablet ? '350px' : '550px',
            borderRadius: isMobile ? 24 : 40,
            position: 'relative',
            overflow: 'hidden',
            backgroundImage: 'linear-gradient(rgba(0,0,0,0.2), rgba(0,0,0,0.3)), url("/images/contactinfo.png")',
            backgroundSize: 'cover',
            backgroundPosition: 'center',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center'
          }}
        />
      </section>

      <div style={{ maxWidth: '1200px', margin: isMobile ? '20px auto 0' : '30px auto 0', padding: isMobile ? '0 16px' : '0 24px' }}>
        <AdPlaceholder height={isMobile ? 100 : 120} label="Contact Page Ad" />
      </div>

      {/* DROP US A LINE SECTION */}
      <div style={{ maxWidth: isMobile ? '100%' : '1200px', margin: isMobile ? '40px auto' : '100px auto', padding: isMobile ? '0 16px' : '0 24px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : isTablet ? '1fr 1fr' : '1fr 1.5fr', gap: isMobile ? 32 : 80, alignItems: 'start' }}>
          
          {/* Left: Contact Details Grid */}
          <motion.div 
            initial={{ opacity: 0, x: -20 }} 
            whileInView={{ opacity: 1, x: 0 }} 
            viewport={{ once: true }}
            style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr', gap: isMobile ? '24px 20px' : '60px 20px' }}
          >
            <div>
              <h5 style={labelHeaderStyle}>EMAIL ADDRESS</h5>
              <p style={infoTextStyle}>i_blogistanpak.com</p>
            </div>

            <div>
              <h5 style={labelHeaderStyle}>PHONE NUMBER</h5>
              <p style={infoTextStyle}>+92 331 9937348</p>
            </div>

            <div>
              <h5 style={labelHeaderStyle}>HOW TO FIND US</h5>
              <p style={{ ...infoTextStyle, lineHeight: 1.6 }}>Virtual World<br /> Pakistan</p>
            </div>

            <div>
              <h5 style={labelHeaderStyle}>SOCIAL</h5>
              <div style={{ display: 'flex', marginTop: isMobile ? '10px' : '15px', color: theme.text, gap: 12 }}>
                <a
                  href="https://www.linkedin.com/in/zain-mustafa-zahid-440198251"
                  target="_blank"
                  rel="noreferrer"
                  style={{ color: theme.text, fontSize: '18px', cursor: 'pointer', display: 'inline-flex' }}
                >
                  <FaLinkedinIn />
                </a>
                <a
                  href="https://www.facebook.com/profile.php?id=61575472993394"
                  target="_blank"
                  rel="noreferrer"
                  style={{ color: theme.text, fontSize: '18px', cursor: 'pointer', display: 'inline-flex' }}
                >
                  <FaFacebookF />
                </a>
              </div>
            </div>

          </motion.div>

          {/* Right: Pill-style Form */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            style={{
              backgroundColor: 'transparent',
              borderRadius: isMobile ? 20 : 32,
              padding: isMobile ? '24px' : '50px',
              border: `1px solid ${theme.grayBorderSoft || '#eee'}`
            }}
          >
            <h3 style={{ fontSize: isMobile ? '24px' : '32px', fontWeight: 700, color: theme.text, marginBottom: isMobile ? '20px' : '30px' }}>
              Drop Us a Line
            </h3>

            <form onSubmit={handleSubmit} style={{ display: 'grid', gap: isMobile ? '14px' : '20px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr', gap: isMobile ? '14px' : '20px' }}>
                <input 
                   type="text" 
                   name="name" 
                   placeholder="Name*" 
                   required 
                   value={formData.name} 
                   onChange={handleChange} 
                   style={pillInputStyle} 
                />
                <input 
                   type="email" 
                   name="email" 
                   placeholder="E-mail" 
                   value={formData.email} 
                   onChange={handleChange} 
                   style={pillInputStyle} 
                />
              </div>
              
              <textarea 
                name="message" 
                placeholder="Message" 
                rows={isMobile ? 4 : 6} 
                required 
                value={formData.message} 
                onChange={handleChange} 
                style={{ ...pillInputStyle, borderRadius: isMobile ? '16px' : '24px', resize: 'none' }} 
              />

              <motion.button
                type="submit"
                disabled={loading}
                whileHover={{ backgroundColor: theme.primary, scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                style={{
                  backgroundColor: theme.primary,
                  color: theme.surface || '#fff',
                  border: 'none',
                  padding: isMobile ? '12px 24px' : '14px 32px',
                  borderRadius: 100,
                  fontSize: '15px',
                  fontWeight: 700,
                  width: 'fit-content',
                  cursor: loading ? 'not-allowed' : 'pointer',
                  transition: 'background 0.2s'
                }}
              >
                {loading ? (
                  <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <LottieLoader kind="default" size={52} inline />
                    Sending...
                  </span>
                ) : 'Submit request'}
              </motion.button>

              <AnimatePresence>
                {submitted && (
                  <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} style={{ color: '#10B981', fontWeight: 600 }}>
                    ✓ Message sent successfully!
                  </motion.p>
                )}
              </AnimatePresence>
            </form>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
