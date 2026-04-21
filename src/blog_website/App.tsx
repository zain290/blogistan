import React, { useState, useEffect, createContext, useContext } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FaLinkedinIn, FaFacebookF, FaMapMarkerAlt, FaEnvelope, FaPhoneAlt } from 'react-icons/fa';


export type Route =
  | { name: 'home' }
  | { name: 'post'; id?: number; slug?: string }
  | { name: 'about' }
  | { name: 'all'; category?: string }
  | { name: 'contact' }
  | { name: 'privacy' }
  | { name: 'disclaimer' }
  | { name: 'feedback' }
  | { name: 'author'; slug: string }
  | { name: 'authors' };

export const lightTheme = {
  background: '#ffffff',
  surface: '#FFFFFF',
  text: '#111111',
  muted: '#555555',
  primary: '#E8391D',
  navBorder: '#E5E5E5',
  white: '#FFF',
  whiteSoft: '#F9FAFB',
  whiteAlt: '#F8F9FA',
  whitePill: '#FFF5F0',
  whitePure: '#FFFFFF',
  black: '#000',
  blackSoft: '#222',
  blackMuted: '#444',
  blackAlpha: 'rgba(0,0,0,0.6)',
  blackAlphaSoft: 'rgba(0,0,0,0.08)',
  blackAlphaStrong: 'rgba(0,0,0,0.8)',
  grayBorder: '#EEE',
  grayBorderAlt: '#EAEAEA',
  grayBorderSoft: '#F7F8FA',
  grayBorderDarker: '#CCC',
  grayMuted: '#888',
  grayPill: '#F8F9FA',
  grayPillAlt: '#F7F8FA',
  grayPill2: '#F9F9F9',
  orange: '#F97316',
  orangePill: '#FFF7ED',
  orangeBorder: '#FFEDD5',
  blue: '#3B82F6',
  bluePill: '#F0F4FF',
  blueBorder: '#E0E7FF',
  blueSoft: '#0EA5E9',
  blueBg: '#F0F7FF',
  blueBorderAlt: '#E0EEFF',
  purple: '#0F766E',
  purplePill: '#E6FFFB',
  purpleBorder: '#CCFBF1',
  green: '#22C55E',
  greenPill: '#F0FFF7',
  greenBorder: '#E0FFE0',
  pink: '#EC4899',
  pinkPill: '#FFF0F9',
  pinkBorder: '#FFE0F0',
  cyan: '#0EA5E9',
  cyanPill: '#F0FBFF',
  cyanBorder: '#E0F5FF',
  indigo: '#6366F1',
  indigoPill: '#EEF2FF',
  indigoBorder: '#E0E7FF',
  yellow: '#FFD700',
  yellowPill: '#FFFBEA',
  yellowBorder: '#FFEFD5',
  shadowCard: '0 12px 32px rgba(0,0,0,0.08)',
  shadowHeader: '0 8px 32px rgba(0, 0, 0, 0.04)',
  shadowBrand: '0 4px 10px rgba(232, 57, 29, 0.2)',
  shadowAuthor: '0 2px 8px rgba(0,0,0,0.04)',
  shadowNavActive: '0 4px 12px rgba(0,0,0,0.05)',
  borderAuthor: '#fff',
  whiteONE: '#FFFFFF',
  HEADERbg:'rgba(255, 255, 255, 0.65)',
  headerborder: 'rgba(255, 255, 255, 0.4)',
  like: '#FF2D55',
  latest: '#fff',

};

export const darkTheme = {
// --- CORE BACKGROUNDS ---
  background: '#2c2c2c',    // The deepest base layer
  surface: '#1e1e1e',       // Match for the header/main sections
  
  // --- TEXT COLORS ---
  text: '#F2F2F2',          // Clean off-white for high readability
  muted: '#B5B5B5',         // For breadcrumbs and secondary info
  
  // --- PRIMARY ACCENT ---
  primary: '#E8391D',

  // --- REFINED ACCENTS ---
  // A subtle dark-slate for borders to keep it clean
  navBorder: '#24232A',
  white: '#18171D',
  whiteSoft: '#1F1E26',
  whiteAlt: '#383838',
  whitePill: '#24232A',
  whitePure: '#18171D',
  
  // Inverse logic for Dark Mode
  black: '#FFFFFF',
  blackSoft: '#94929C',
  blackMuted: '#B5B5B5',
  blackAlpha: 'rgba(255,255,255,0.08)',
  blackAlphaSoft: 'rgba(255,255,255,0.04)',
  blackAlphaStrong: 'rgba(0,0,0,0.9)',

  grayBorder: '#2D253A',
  grayBorderAlt: '#b5b5b5',
  grayBorderSoft: '#383838',
  grayBorderDarker: '#23202B',
  grayMuted: '#B0AEB8',
  grayPill: '#383838',
  grayPillAlt: '#383838',
  grayPill2: '#282828',
  orange: '#F97316',
  orangePill: '#383838',
  orangeBorder: '#383838',
  blue: '#3B82F6',
  bluePill: '#383838',
  blueBorder: '#383838',
  blueSoft: '#0EA5E9',
  blueBg: '#383838',
  blueBorderAlt: '#383838',
  purple: '#5EEAD4',
  purplePill: '#383838',
  purpleBorder: '#383838',
  green: '#22C55E',
  greenPill: '#383838',
  greenBorder: '#383838',
  pink: '#EC4899',
  pinkPill: '#383838',
  pinkBorder: '#383838',
  cyan: '#0EA5E9',
  cyanPill: '#383838',
  cyanBorder: '#383838',
  indigo: '#A5B4FC',
  indigoPill: '#383838',
  indigoBorder: '#383838',
  yellow: '#FFD700',
  yellowPill: '#383838',
  yellowBorder: '#383838',
  shadowCard: '0 12px 32px rgba(0,0,0,0.32)',
  shadowHeader: '0 8px 32px rgba(0,0,0,0.24)',
  shadowBrand: '0 4px 10px rgba(232, 57, 29, 0.2)',
  shadowAuthor: '0 2px 8px rgba(0,0,0,0.14)',
  shadowNavActive: '0 4px 12px rgba(0,0,0,0.18)',
  borderAuthor: '#38383899',
    whiteONE: '#2C2C2C',
      HEADERbg:'#383838A6',
        headerborder: '#38383899',
        like: '#FF2D55',
        latest: '#fff',
       
};

export const ThemeContext = createContext({
  theme: lightTheme,
  mode: 'light',
  setMode: (mode: 'light' | 'dark') => {},
});

const navLinks: { label: string; route: Route }[] = [
  { label: 'Home', route: { name: 'home' } },
  { label: 'About', route: { name: 'about' } },
];

const footerCategories = ['Trends', 'Fav', 'History', 'Business', 'Sports', 'News', 'Education', 'Tech', 'Norms'];
const footerPolicies: { label: string; route: Route }[] = [
  { label: 'Privacy Policy', route: { name: 'privacy' } },
  { label: 'Feedback', route: { name: 'feedback' } },
  { label: 'Disclaimer', route: { name: 'disclaimer' } },
];

const footerAuthors: { label: string; route: Route }[] = [
  { label: 'Meet the Authors', route: { name: 'authors' } },
  { label: 'Zahid — Writer', route: { name: 'author', slug: 'zahid' } },
  { label: 'Zain — Technical Reviewer', route: { name: 'author', slug: 'zain' } },
];

export function BlogLayout({
  children,
  onNav,
  currentRoute,
}: {
  children: React.ReactNode;
  onNav?: (r: Route) => void;
  currentRoute?: Route;
}) {
  const { theme } = useContext(ThemeContext);
  const [scrolled, setScrolled] = useState(false);
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);
  const [isMobile, setIsMobile] = useState(window.innerWidth < 900);
  const [viewportWidth, setViewportWidth] = useState(window.innerWidth);
  const [menuOpen, setMenuOpen] = useState(false);
  const isTablet = viewportWidth < 1100;
  const isSmallScreen = viewportWidth < 768;

useEffect(() => {
  let frame = 0;
  const handleResize = () => {
    if (frame) return;
    frame = window.requestAnimationFrame(() => {
      const width = window.innerWidth;
      setViewportWidth((prev) => (prev !== width ? width : prev));
      setIsMobile((prev) => {
        const next = width < 900;
        return prev !== next ? next : prev;
      });
      if (width > 900) setMenuOpen(false);
      frame = 0;
    });
  };
  window.addEventListener('resize', handleResize, { passive: true });
  return () => {
    if (frame) window.cancelAnimationFrame(frame);
    window.removeEventListener('resize', handleResize);
  };
}, []);

  useEffect(() => {
    const onScroll = () => {
      const next = window.scrollY > 10;
      setScrolled((prev) => (prev !== next ? next : prev));
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const isActive = (route: Route) => currentRoute?.name === route.name;

  const handleSubscribe = () => {
    if (email.trim()) {
      setSubscribed(true);
      setEmail('');
      setTimeout(() => setSubscribed(false), 3000);
    }
  };

  const scrollToTop = () => window.scrollTo({ top: 0, behavior: 'smooth' });

  return (
    <div
      style={{
        background: theme.background,
        color: theme.text,
        minHeight: '100vh',
        fontFamily: "'DM Sans', 'Helvetica Neue', Helvetica, Arial, sans-serif",
        transition: 'background 0.4s, color 0.4s',
      }}
    >
      {/* ── GLASSMORPHIC HEADER ── */}
      {/* ── PREMIUM GLASS HEADER ── */}
      <div
  style={{
    position: 'sticky',
    top: 0,
    zIndex: 100,
    display: 'flex',
    justifyContent: 'center',
    padding: isSmallScreen ? '8px 0' : '20px 0 10px', // Center the pill
    width: '100%',
    boxSizing: 'border-box'
  }}
>

       <AnimatePresence>
  {isMobile && menuOpen && (
    <motion.div
      initial={{ opacity: 0, y: -20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
      style={{
        position: 'fixed',
        top: isSmallScreen ? 74 : 98, // Adjusted for smaller header height
        left: '12px', // Use fixed padding instead of 50% to prevent overflow
        right: '12px',
        width: 'calc(100% - 24px)', // Force strict width containment
        background: theme.HEADERbg,
        backdropFilter: 'blur(30px) saturate(180%)',
        WebkitBackdropFilter: 'blur(30px) saturate(180%)',
        borderRadius: isSmallScreen ? 18 : 24,
        padding: isSmallScreen ? '12px' : '16px',
        border: `1px solid ${theme.headerborder}`,
        boxShadow: '0 20px 40px rgba(0,0,0,0.1)',
        zIndex: 99,
        display: 'flex',
        flexDirection: 'column',
        gap: 4,
        boxSizing: 'border-box', // Critical for responsiveness
        overflow: 'hidden'
      }}
    >
      {['Home', 'Blog', 'About', 'Contact'].map((label) => (
        <button
          key={label}
          onClick={() => {
            let route: Route | undefined;
            if (label === 'Home') route = { name: 'home' };
            else if (label === 'About') route = { name: 'about' };
            else if (label === 'Blog') route = { name: 'all' };
            else if (label === 'Contact') route = { name: 'contact' };
            if (route) { onNav?.(route); scrollToTop(); setMenuOpen(false); }
          }}
          style={{
            padding: isSmallScreen ? '12px 14px' : '16px',
            textAlign: 'left',
            background: 'none',
            border: 'none',
            color: theme.text,
            fontSize: isSmallScreen ? 16 : 18,
            fontWeight: 600,
            borderRadius: 12,
            cursor: 'pointer'
          }}
        >
          {label}
        </button>
      ))}
      <hr style={{ border: 'none', height: '1px', background: theme.headerborder, margin: '8px 0' }} />
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 16px' }}>
        <span style={{ color: theme.muted, fontSize: 14 }}>Theme</span>
        <ThemeToggle />
      </div>
    </motion.div>
  )}
</AnimatePresence>
        <motion.header
  initial={{ y: -70, opacity: 0 }}
  animate={{ y: 0, opacity: 1 }}
  transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
  style={{
    background: theme.HEADERbg,
    backdropFilter: 'blur(25px) saturate(180%)',
    WebkitBackdropFilter: 'blur(25px) saturate(180%)',
    borderRadius: 25,
    border: `1px solid ${theme.headerborder}`,
    boxShadow: '0 8px 32px rgba(0, 0, 0, 0.04)',
    height: isSmallScreen ? 62 : 70,
    width: 'min(1200px, calc(100% - 24px))',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: isMobile ? '0 14px 0 16px' : isTablet ? '0 14px 0 18px' : '0 12px 0 28px',
  }}
>
  {/* LOGO SECTION */}
  <button
    type="button"
    onClick={() => { onNav?.({ name: 'home' }); scrollToTop(); setMenuOpen(false); }}
    aria-label="Go to home"
    style={{
      display: 'flex',
      alignItems: 'center',
      gap: isSmallScreen ? 8 : 12,
      background: 'transparent',
      border: 'none',
      padding: 0,
      cursor: 'pointer',
    }}
  >
    <img
      src="/images/favicon.png"
      alt="Blogistan logo"
      style={{
        width: isSmallScreen ? 32 : 36,
        height: isSmallScreen ? 32 : 36,
        borderRadius: 8,
        objectFit: 'contain',
      }}
    />
    <span style={{ fontSize: isSmallScreen ? 15 : 18, fontWeight: 800, letterSpacing: '-0.02em', color: theme.text, fontFamily: "'DM Sans', 'Helvetica Neue', Helvetica, Arial, sans-serif" }}>
      BLOGISTAN
    </span>
  </button>

  {/* DESKTOP NAV (Only shows if NOT mobile) */}
  {!isMobile && (
    <nav style={{ display: 'flex', alignItems: 'center', gap: isTablet ? 2 : 4 }}>
      {['Home', 'Blog', 'About', 'Contact'].map((label) => {
        let route: Route | undefined;
        if (label === 'Home') route = { name: 'home' };
        else if (label === 'About') route = { name: 'about' };
        else if (label === 'Blog') route = { name: 'all' };
        else if (label === 'Contact') route = { name: 'contact' };

        const active = route ? isActive(route) : false;

        return (
          <motion.button
            key={label}
            onClick={() => { if (route) { onNav?.(route); scrollToTop(); } }}
            whileHover={{ color: theme.text }}
            style={{
              background: active ? theme.surface : 'transparent',
              border: 'none',
              color: active ? theme.text : theme.muted,
              borderRadius: 100,
              padding: isTablet ? '8px 14px' : '10px 22px',
              fontSize: isTablet ? 14 : 15,
              fontWeight: active ? 600 : 500,
              fontFamily: "'DM Sans', 'Helvetica Neue', Helvetica, Arial, sans-serif",
              cursor: 'pointer',
              transition: 'all 0.3s ease',
            }}
          >
            {label}
          </motion.button>
        );
      })}
    </nav>
  )}

  {/* RIGHT SECTION: Search + Toggle (Desktop) OR Burger (Mobile) */}
  <div style={{ display: 'flex', alignItems: 'center', gap: isSmallScreen ? 8 : 12 }}>
    {!isMobile && <ThemeToggle />}
    
    {isMobile && (
      <motion.button
        whileTap={{ scale: 0.9 }}
        onClick={() => setMenuOpen(!menuOpen)}
        style={{ background: theme.surface, border: 'none', borderRadius: '50%', width: isSmallScreen ? 36 : 40, height: isSmallScreen ? 36 : 40, cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 4 }}
      >
        <motion.span animate={{ rotate: menuOpen ? 45 : 0, y: menuOpen ? 6 : 0 }} style={{ width: 20, height: 2, background: theme.text, display: 'block' }} />
        <motion.span animate={{ opacity: menuOpen ? 0 : 1 }} style={{ width: 20, height: 2, background: theme.text, display: 'block' }} />
        <motion.span animate={{ rotate: menuOpen ? -45 : 0, y: menuOpen ? -6 : 0 }} style={{ width: 20, height: 2, background: theme.text, display: 'block' }} />
      </motion.button>
    )}
  </div>
</motion.header>
      </div>

      {/* ── MAIN CONTENT ── */}
      <div style={{ 
            width: '100%', 
            maxWidth: '1200px', 
            margin: '0 auto',
            padding: isSmallScreen ? '0 16px' : '0 24px', // Consistent horizontal gutter
            boxSizing: 'border-box'
          }}>
        <AnimatePresence mode="wait">
          <motion.main
            key={currentRoute?.name ?? 'main'}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.28, ease: 'easeOut' }}
          >
            {children}
          </motion.main>
        </AnimatePresence>
      </div>

     {/* ── SIMPLIFIED MINIMAL FOOTER ── */}
   <footer style={{ 
  background: theme.grayPill2, 
  borderTop: `1px solid ${theme.grayBorderAlt}`,
  padding: isSmallScreen ? '48px 0 28px' : '80px 0 40px',
  marginTop: isSmallScreen ? 64 : 100 
}}>
  <div style={{ width: 'min(1200px, calc(100% - 24px))', margin: '0 auto' }}>
    {/* MAIN GRID SECTION */}
    <div style={{ 
        display: 'grid', 
        gridTemplateColumns: isSmallScreen 
          ? '1fr' 
          : isTablet 
            ? 'repeat(auto-fit, minmax(200px, 1fr))' 
            : '1.5fr 1fr 1fr 1fr',
        gap: isSmallScreen ? 32 : 48, 
        marginBottom: isSmallScreen ? 40 : 80 
      }}>
      
      {/* COLUMN 1: BRAND & SOCIAL */}
      <div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 25 }}>
          <div style={{ 
            width: 32, 
            height: 32,
          }}>
            <img
                  src="/images/favicon.png"
                  alt="Blogistan logo"
                  style={{
                    width: isSmallScreen ? 28 : 32,
                    height: isSmallScreen ? 28 : 32,
                    
                    objectFit: 'contain',
                  }}
                />
          </div>
          <span style={{ fontSize: 18, fontWeight: 900, letterSpacing: '-0.02em', color: theme.text, fontFamily: "'DM Sans', 'Helvetica Neue', Helvetica, Arial, sans-serif" }}>
            BLOGISTAN
          </span>
        </div>
       <p style={{ 
  color: theme.muted, 
  fontSize: isSmallScreen ? 14 : 15, 
  lineHeight: '1.7', 
  maxWidth: 340, 
  marginBottom: 20, 
  fontWeight: 500 
}}>
  Your window into global trends and digital transformation. Whether it's about fun, reads, or news on trends, we've got you covered.
  <span style={{ 
    display: 'flex', 
    alignItems: 'center',
    gap: '8px',
    color: theme.primary, 
    marginTop: 10, 
    fontWeight: 600,
    letterSpacing: '0.5px',
    fontSize: 13
  }}>
    <span style={{ width: 4, height: 4, borderRadius: '50%', background: theme.primary }} />
    Powered by Blogistan
  </span>
</p>

{/* Animated Social Icon */}
<div style={{ display: 'flex', marginTop: '15px' }}>
  <motion.a 
    href="https://www.linkedin.com/in/zain-mustafa-zahid-440198251"
    target="_blank"
    rel="noreferrer"
    whileHover={{ y: -3, color: theme.primary }}
    style={{ color: theme.text, fontSize: '20px', cursor: 'pointer', transition: 'color 0.2s' }}
  >
    <FaLinkedinIn />
  </motion.a>
  <motion.a 
    href="https://www.facebook.com/profile.php?id=61575472993394"
    target="_blank"
    rel="noreferrer"
    whileHover={{ y: -3, color: theme.primary }}
    style={{ color: theme.text, fontSize: '20px', cursor: 'pointer', transition: 'color 0.2s', marginLeft: 12 }}
  >
    <FaFacebookF />
  </motion.a>
</div>
      </div>

      {/* COLUMN 2: CATEGORIES */}
      <div>
        <h4 style={{ 
          fontSize: 12, 
          fontWeight: 700, 
          letterSpacing: '0.12em', 
          textTransform: 'uppercase', 
          marginBottom: 35, 
          color: theme.grayMuted 
        }}>
          CATEGORIES
        </h4>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 11 }}>
          {footerCategories.map(cat => (
            <motion.button
              key={cat}
              whileHover={isSmallScreen ? undefined : { x: 5, color: theme.primary }}
                onClick={() => {
                onNav?.({ name: 'all', category: cat });
                scrollToTop();
              }}
              style={{ 
                textDecoration: 'none', 
                color: theme.text, 
                fontSize: isSmallScreen ? 15 : 17, 
                fontWeight: 400,
                fontFamily: "'DM Sans', 'Helvetica Neue', Helvetica, Arial, sans-serif",
                transition: 'all 0.2s',
                background: 'none',
                border: 'none',
                textAlign: 'left',
                padding: 0,
                cursor: 'pointer',
              }}
            >
              {cat}
            </motion.button>
          ))}
        </div>
      </div>

      {/* COLUMN 3: CONTACT */}
      <div>
        <h4 style={{ 
          fontSize: 12, 
          fontWeight: 700, 
          letterSpacing: '0.12em', 
          textTransform: 'uppercase', 
          marginBottom: 35, 
          color: theme.grayMuted 
        }}>
          HOW TO FIND US
        </h4>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
            <FaMapMarkerAlt style={{ color: theme.primary, marginTop: 3, flexShrink: 0 }} />
            <p style={{ color: theme.text, fontSize: 16, fontWeight: 500, lineHeight: '1.6', margin: 0, fontFamily: "'DM Sans', 'Helvetica Neue', Helvetica, Arial, sans-serif" }}>
              Virtual World  <br /> Pakistan
            </p>
          </div>
          <a href="mailto:i_blogistanpak.com" style={{ color: theme.text, textDecoration: 'none', fontSize: 15, fontWeight: 500, fontFamily: "'DM Sans', 'Helvetica Neue', Helvetica, Arial, sans-serif", display: 'flex', alignItems: 'center', gap: 10 }}>
            <FaEnvelope style={{ color: theme.primary }} />
            i_blogistanpak.com
          </a>
          <a href="tel:+923319937348" style={{ color: theme.text, textDecoration: 'none', fontSize: 15, fontWeight: 500, fontFamily: "'DM Sans', 'Helvetica Neue', Helvetica, Arial, sans-serif", display: 'flex', alignItems: 'center', gap: 10 }}>
            <FaPhoneAlt style={{ color: theme.primary }} />
            +92 331 9937348
          </a>
        </div>
      </div>
      {/* COLUMN 4: AUTHORS */}
      <div>
        <h4 style={{ 
          fontSize: 12, 
          fontWeight: 700, 
          letterSpacing: '0.12em', 
          textTransform: 'uppercase', 
          marginBottom: 35, 
          color: theme.grayMuted 
        }}>
          OUR AUTHORS
        </h4>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {footerAuthors.map(item => (
            <motion.button
              key={item.label}
              whileHover={isSmallScreen ? undefined : { x: 5, color: theme.primary }}
              onClick={() => { onNav?.(item.route); scrollToTop(); }}
              style={{ 
                textDecoration: 'none', 
                color: theme.text, 
                fontSize: isSmallScreen ? 15 : 16, 
                fontWeight: 400,
                fontFamily: "'DM Sans', 'Helvetica Neue', Helvetica, Arial, sans-serif",
                transition: 'all 0.2s',
                background: 'none',
                border: 'none',
                textAlign: 'left',
                padding: 0,
                cursor: 'pointer',
              }}
            >
              {item.label}
            </motion.button>
          ))}
        </div>
      </div>
    </div>
    <div style={{ 
      borderTop: `1px solid ${theme.grayBorder}`, 
      paddingTop: isSmallScreen ? 24 : 35, 
      display: 'flex', 
      flexDirection: isSmallScreen ? 'column' : 'row',
      justifyContent: 'space-between', 
      alignItems: isSmallScreen ? 'flex-start' : 'center',
      gap: isSmallScreen ? 16 : 0
    }}>
      <span style={{ color: theme.grayMuted, fontSize: 14, fontWeight: 500 }}>
        � {new Date().getFullYear()} - Blogistan by ZEMZ. All Rights Reserved.
      </span>
      <div style={{ display: 'flex', alignItems: 'center', gap: isSmallScreen ? 12 : 20, flexWrap: 'wrap' }}>
        {footerPolicies.map((item) => (
          <button
            key={item.label}
            onClick={() => { onNav?.(item.route); scrollToTop(); }}
            style={{
              border: 'none',
              background: 'transparent',
              color: theme.muted,
              cursor: 'pointer',
              fontSize: 13,
              padding: 0,
            }}
          >
            {item.label}
          </button>
        ))}

        {/* SCROLL TO TOP (MATCHING REFERENCE CIRCLE) */}
        <motion.button
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          whileHover={{ scale: 1.1, backgroundColor: theme.primary, color: theme.white }}
          whileTap={{ scale: 0.9 }}
          style={{
            width: isSmallScreen ? 44 : 48,
            height: isSmallScreen ? 44 : 48,
            borderRadius: '50%',
            border: `2px solid ${theme.primary}`,
            background: 'transparent',
            color: theme.primary,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            transition: 'all 0.3s'
          }}
        >
          <svg width="20" height="20" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2.5">
            <path d="M8 12V4M4 8l4-4 4 4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </motion.button>
      </div>
    </div>
  </div>
</footer>
    </div>
   
  );
}

function ThemeToggle() {
  const { mode, setMode } = useContext(ThemeContext);
  const isDark = mode === 'dark';

  const spring = {
    type: 'spring' as const,
    stiffness: 700,
    damping: 30,
  };

  return (
    <div
      onClick={() => setMode(isDark ? 'light' : 'dark')}
      style={{
        width: 48,
        height: 32,
        borderRadius: 32,
        background: isDark ? '#1E1e1e' : '#F3C1D8',
        display: 'flex',
        alignItems: 'center',
        justifyContent: isDark ? 'flex-end' : 'flex-start',
        padding: 4,
        cursor: 'pointer',
        boxShadow: isDark ? '0 2px 8px rgba(0,0,0,0.18)' : '0 2px 8px rgba(232,57,29,0.08)',
        transition: 'background 0.3s, box-shadow 0.3s',
      }}
      aria-label="Toggle dark mode"
    >
      <motion.div
        style={{
          width: 24,
          height: 24,
          borderRadius: '50%',
          background: isDark ? darkTheme.primary : lightTheme.white,
        }}
        layout
        transition={spring}
      />
    </div>
  );
}


// AppThemeProvider wraps the app and provides theme context
export function AppThemeProvider({ children }: { children: React.ReactNode }) {
  const [mode, setMode] = useState<'light' | 'dark'>('light');
  const theme = mode === 'dark' ? darkTheme : lightTheme;
  useEffect(() => {
  const style = document.createElement('style');
  style.innerHTML = `
    * { box-sizing: border-box; }
    html { scroll-behavior: smooth; }
    body { 
      overflow-x: hidden; 
      margin: 0; 
      width: 100%;
      -webkit-font-smoothing: antialiased;
    }
    button, a { -webkit-tap-highlight-color: transparent; }

    /* ── Global markdown table styles (works in PostPage, admin preview, anywhere) ── */
    .md-table-wrap { overflow-x: auto; margin-bottom: 28px; border-radius: 12px; border: 1px solid #e5e7eb; }
    .md-table-wrap table { width: 100%; border-collapse: collapse; font-size: 15px; }
    .md-table-wrap thead { background: #f8f9fa; }
    .md-table-wrap tr { border-bottom: 1px solid #e5e7eb; }
    .md-table-wrap th { padding: 12px 16px; text-align: left; font-weight: 700; font-size: 13px; letter-spacing: 0.04em; text-transform: uppercase; color: #111; white-space: nowrap; }
    .md-table-wrap td { padding: 11px 16px; color: #555; vertical-align: top; line-height: 1.6; }
    .md-table-wrap tr:last-child { border-bottom: none; }
    .md-table-wrap tr:nth-child(even) td { background: #fafafa; }

    /* Dark mode table overrides */
    body[data-theme="dark"] .md-table-wrap { border-color: #2D253A; }
    body[data-theme="dark"] .md-table-wrap thead { background: #383838; }
    body[data-theme="dark"] .md-table-wrap tr { border-color: #2D253A; }
    body[data-theme="dark"] .md-table-wrap th { color: #F2F2F2; }
    body[data-theme="dark"] .md-table-wrap td { color: #B5B5B5; }
    body[data-theme="dark"] .md-table-wrap tr:nth-child(even) td { background: #2c2c2c; }
  `;
  document.head.appendChild(style);
}, []);
  useEffect(() => {
    document.body.style.background = theme.background;
    document.body.style.color = theme.text;
    document.body.style.transition = 'background 0.4s, color 0.4s';
    document.body.setAttribute('data-theme', mode);
  }, [theme, mode]);
  return (
    <ThemeContext.Provider value={{ theme, mode, setMode }}>
      {children}
    </ThemeContext.Provider>
  );
}

export default BlogLayout;