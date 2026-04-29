import React, { useContext } from 'react';
import { motion } from 'framer-motion';
import { ThemeContext } from '../App';
import { useSeoHead } from '../hooks/useSeoHead';

export default function DisclaimerPage() {
  const { theme } = useContext(ThemeContext);
  useSeoHead({ type: 'static', title: 'Disclaimer — Blogistan', description: 'Read the disclaimer for Blogistan. Information is provided for general informational and educational purposes only.', url: '/disclaimer' });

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
        Disclaimer
      </motion.h1>
      
      <motion.p variants={itemVariants} style={{ ...sectionStyle, fontSize: 18, marginBottom: 48, color: theme.text }}>
        The information provided by <b>Blogistan</b> is for general informational and educational purposes only. 
        All information on the site is provided in good faith.
      </motion.p>

      <motion.section variants={itemVariants} style={sectionStyle}>
        <h2 style={{ color: theme.text, fontSize: 24, fontWeight: 600, marginBottom: 12 }}>No Professional Advice</h2>
        <p>
          The content on this platform is not a substitute for professional advice. Whether it pertains to TECH, 
          creativity, or culture, the opinions expressed are based on personal experience. We encourage you to 
          consult with the appropriate professionals before taking any actions based upon such information. 
          The use or reliance of any information contained on this site is solely at your own risk.
        </p>
      </motion.section>

      <motion.section variants={itemVariants} style={sectionStyle}>
        <h2 style={{ color: theme.text, fontSize: 24, fontWeight: 600, marginBottom: 12 }}>External Links Disclaimer</h2>
        <p>
          Blogistan may contain links to external websites that are not provided or maintained by or in any way 
          affiliated with us. Please note that we do not guarantee the accuracy, relevance, timeliness, or 
          completeness of any information on these external websites. We are not responsible for the privacy 
          practices or the content of such third-party services.
        </p>
      </motion.section>

      <motion.section variants={itemVariants} style={sectionStyle}>
        <h2 style={{ color: theme.text, fontSize: 24, fontWeight: 600, marginBottom: 12 }}>Advertising & Earnings</h2>
        <p>
          This website uses <b>Google AdSense</b> to display advertisements. We are not responsible for the products 
          or services advertised in these units. Furthermore, some links on this site may be "affiliate links," 
          meaning we may receive a small commission if you click on the link and make a purchase, at no extra cost to you.
        </p>
      </motion.section>

      <motion.section variants={itemVariants} style={sectionStyle}>
        <h2 style={{ color: theme.text, fontSize: 24, fontWeight: 600, marginBottom: 12 }}>Errors and Omissions</h2>
        <p>
          While we have made every attempt to ensure that the information contained in this site has been obtained 
          from reliable sources, Blogistan is not responsible for any errors or omissions, or for the results 
          obtained from the use of this information.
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


