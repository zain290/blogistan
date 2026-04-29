import React, { useContext } from 'react';
import { motion } from 'framer-motion';
import { ThemeContext } from '../App';
import { useSeoHead } from '../hooks/useSeoHead';

export default function PrivacyPage() {
  const { theme } = useContext(ThemeContext);
  useSeoHead({ type: 'static', title: 'Privacy Policy — Blogistan', description: 'Read the Blogistan privacy policy. We prioritize your privacy and do not require registration or store personal data.', url: '/privacy' });

  const sectionStyle: React.CSSProperties = {
    marginBottom: 32,
    lineHeight: 1.8,
    color: theme.muted,
    fontSize: 16,
  };

  const containerVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { 
      opacity: 1, 
      y: 0, 
      transition: { duration: 0.6, staggerChildren: 0.1 } 
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, x: -10 },
    visible: { opacity: 1, x: 0 }
  };

  return (
    <motion.div 
      initial="hidden"
      animate="visible"
      variants={containerVariants}
      style={{ maxWidth: 850, margin: '0 auto', padding: '60px 20px 100px', fontFamily: "'Inter', sans-serif" }}
    >
      <motion.h1 variants={itemVariants} style={{ fontSize: 'clamp(32px, 5vw, 48px)', fontWeight: 700, marginBottom: 24, color: theme.text, letterSpacing: '-0.02em' }}>
        Privacy Policy
      </motion.h1>
      
      <motion.p variants={itemVariants} style={{ ...sectionStyle, fontSize: 18, marginBottom: 48, color: theme.text }}>
        At Blogistan, we prioritize the privacy of our visitors. This policy outlines how we handle data in a <b>non-registration</b> environment. By using our website, you agree to these terms.
      </motion.p>

      {/* NEW SECTION: NO REGISTRATION */}
      <motion.section variants={itemVariants} style={sectionStyle}>
        <h2 style={{ color: theme.text, fontSize: 24, fontWeight: 600, marginBottom: 12 }}>No User Accounts & Registration</h2>
        <p>
          Blogistan is a public information platform. We <b>do not</b> require users to register, create accounts, or "Login with Google" to access our content. We do not store personal profiles, passwords, or sensitive authentication data on our servers.
        </p>
      </motion.section>

      <motion.section variants={itemVariants} style={sectionStyle}>
        <h2 style={{ color: theme.text, fontSize: 24, fontWeight: 600, marginBottom: 12 }}>Google AdSense & Cookies</h2>
        <p>
          Google, as a third-party vendor, uses cookies to serve ads on Blogistan. Google's use of advertising cookies enables it and its partners to serve ads to our users based on their visit to this site or other sites on the Internet. Users may opt out of personalized advertising by visiting <a href="https://www.google.com/settings/ads" target="_blank" rel="noopener noreferrer" style={{ color: theme.primary, textDecoration: 'none', fontWeight: 600 }}>Google Ad Settings</a>.
        </p>
      </motion.section>

      <motion.section variants={itemVariants} style={sectionStyle}>
        <h2 style={{ color: theme.text, fontSize: 24, fontWeight: 600, marginBottom: 12 }}>Log Files</h2>
        <p>
          We follow a standard procedure of using log files. These files log visitors when they visit websites—a standard part of hosting services' analytics. The information collected includes IP addresses, browser type, date/time stamps, and referring pages. This data is <b>not</b> linked to any information that is personally identifiable.
        </p>
      </motion.section>

      <motion.section variants={itemVariants} style={sectionStyle}>
        <h2 style={{ color: theme.text, fontSize: 24, fontWeight: 600, marginBottom: 12 }}>Data Protection Rights</h2>
        <p>
          Even without a login system, we respect your rights under GDPR and CCPA. You have the right to request that we disclose what personal data we have collected (typically only applicable if you have contacted us via email) and request its deletion.
        </p>
      </motion.section>

      <motion.section variants={itemVariants} style={sectionStyle}>
        <h2 style={{ color: theme.text, fontSize: 24, fontWeight: 600, marginBottom: 12 }}>Consent</h2>
        <p>
          By continuing to browse our articles, you hereby consent to our Privacy Policy and agree to its terms.
        </p>
      </motion.section>

      <hr style={{ border: 'none', borderTop: `1px solid ${theme.grayBorder}`, margin: '40px 0' }} />

      <motion.div variants={itemVariants} style={{ textAlign: 'center' }}>
        <p style={{ fontSize: 14, color: theme.muted }}>
          Powered by <span style={{ fontWeight: 700, color: theme.text }}>ForMe Ai</span>
        </p>
      </motion.div>
    </motion.div>
  );
}

