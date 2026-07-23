import React, { useMemo, useState, useEffect } from 'react';
import { FileText, Clock } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useContext } from 'react';
import { FaLinkedinIn, FaFacebookF } from 'react-icons/fa';
import { IoHeart } from 'react-icons/io5';
import { ThemeContext } from '../App';
import AdPlaceholder from '../components/AdPlaceholder';
import LottieLoader from '../components/LottieLoader';
import { useSeoHead } from '../hooks/useSeoHead';

export type BlogRow = {
  id: number;
  slug?: string;
  topic: string;
  content: string;
  seo_data: string;
  category: string;
  image_url?: string | null;
  created_at: string;
  likes?: number;
};
type PreparedBlog = BlogRow & {
  createdAtMs: number;
  categoryTokens: string[];
};

export interface HomePageProps {
  onPostClick: (id: number, slug?: string) => void;
  onViewAll?: () => void;
  onCategorySelect?: (category: string) => void;
}

export default function HomePage({ onPostClick, onViewAll, onCategorySelect }: HomePageProps) {
  useSeoHead({ type: 'static', title: 'Blogistan — Educational Tech & Global Trends', description: 'Blogistan is your go-to source for educational technology, AI insights, and global trends. Expert articles by Zahid, reviewed by Zain.', url: '/' });

  const [blogs, setBlogs] = useState<BlogRow[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [categoryLoading, setCategoryLoading] = useState(false);
  const [loading, setLoading] = useState(true);
  const [activeFeaturedIndex, setActiveFeaturedIndex] = useState(0);
  const [viewportWidth, setViewportWidth] = useState(typeof window !== 'undefined' ? window.innerWidth : 1200);
  const { theme, mode } = useContext(ThemeContext);
  
  // Responsive breakpoints
  const isMobile = viewportWidth < 768;
  const isTablet = viewportWidth >= 768 && viewportWidth < 1024;

  useEffect(() => {
    let frame = 0;
    const handleResize = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(() => {
        const width = window.innerWidth;
        setViewportWidth((prev) => (prev !== width ? width : prev));
        frame = 0;
      });
    };
    window.addEventListener('resize', handleResize, { passive: true });
    return () => {
      if (frame) window.cancelAnimationFrame(frame);
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  const normalizeCategory = (value?: string | null) => {
    const token = value?.trim().toUpperCase();
    if (!token) return '';
    if (token === 'AI') return 'HISTORY';
    if (token === 'STARTUPS' || token === 'STARTUP') return 'EDUCATION';
    if (token === 'CRYPTO') return 'SPORTS';
    if (token === 'FAVOURATE' || token === 'FAVORITE') return 'FAV';
    return token;
  };

    const categories = [
    { label: 'TRENDS', icon: '\uD83D\uDD25', bg: theme.orangePill, border: theme.orangeBorder, color: theme.orange },
    { label: 'FAV', icon: '\u2764', bg: theme.yellowPill, border: theme.yellowBorder, color: theme.yellow },
    { label: 'HISTORY', icon: '\uD83C\uDFDB', bg: theme.purplePill, border: theme.purpleBorder, color: theme.purple },
    { label: 'BUSINESS', icon: '\uD83D\uDCBC', bg: theme.blueBg, border: theme.blueBorderAlt, color: '#64748B' },
    { label: 'SPORTS', icon: '\uD83C\uDFC6', bg: theme.greenPill, border: theme.greenBorder, color: theme.green },
    { label: 'NEWS', icon: '\uD83D\uDCE2', bg: theme.bluePill, border: theme.blueBorder, color: theme.blue },
    { label: 'EDUCATION', icon: '\uD83C\uDF93', bg: theme.pinkPill, border: theme.pinkBorder, color: theme.pink },
    { label: 'Tech', icon: '\uD83D\uDCBB', bg: theme.cyanPill, border: theme.cyanBorder, color: theme.cyan },
    { label: 'NORMS', icon: '\uD83E\uDDED', bg: theme.indigoPill, border: theme.indigoBorder, color: theme.indigo },
  ];

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const res = await fetch('/api/blogs?fields=card&limit=8');
        if (!res.ok) throw new Error('Failed to load blogs');
        const data = await res.json();
        if (mounted) setBlogs(data || []);
      } catch (e) {
        console.error(e);
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => { mounted = false; };
  }, []);

  useEffect(() => {
    if (categoryLoading) {
      const timer = setTimeout(() => {
        setCategoryLoading(false);
      }, 1200);
      return () => clearTimeout(timer);
    }
  }, [categoryLoading]);

  // Carousel auto-scroll logic
  useEffect(() => {
    const featuredCount = blogs.slice(0, 3).length;
    if (featuredCount === 0) return;

    const timer = setInterval(() => {
      setActiveFeaturedIndex((prev) => (prev + 1) % featuredCount);
    }, 4000);
    return () => clearInterval(timer);
  }, [blogs]);


  const fallbackImage = "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?q=80&w=2564&auto=format&fit=crop";
  const latestOverlay = mode === 'dark' ? 'rgba(0,0,0,0.45)' : theme.blackAlphaStrong;

  const getImageSrc = (url?: string | null) => {
    if (!url) return fallbackImage;
    const trimmed = url.toString().trim();
    if (!trimmed || trimmed.toLowerCase() === 'null' || trimmed.toLowerCase() === 'undefined') return fallbackImage;
    return trimmed;
  };

  const handleImageError = (e: React.SyntheticEvent<HTMLImageElement, Event>) => {
    e.currentTarget.onerror = null;
    e.currentTarget.src = fallbackImage;
  };

  const preparedBlogs = useMemo<PreparedBlog[]>(() => {
    return blogs.map((b) => {
      const createdAtMs = Number.isNaN(Date.parse(b.created_at)) ? 0 : Date.parse(b.created_at);
      const likes = typeof b.likes === 'number' ? b.likes : 0;
      const categoryTokens = b.category
        ? b.category
            .split(',')
            .map((cat) => normalizeCategory(cat))
            .filter(Boolean)
        : [];
      return { ...b, createdAtMs, categoryTokens, likes };
    });
  }, [blogs]);

  const sortedBlogs = useMemo(
    () => [...preparedBlogs].sort((a, b) => b.createdAtMs - a.createdAtMs),
    [preparedBlogs]
  );

  // Filter blogs based on selectedCategory and always show only latest 10
  const filteredBlogs = useMemo(() => {
    if (selectedCategory?.toUpperCase() === 'FAV') {
      return [...sortedBlogs]
        .sort((a, b) => (b.likes ?? 0) - (a.likes ?? 0) || b.createdAtMs - a.createdAtMs)
        .slice(0, 8);
    }
    const byCategory = selectedCategory
      ? sortedBlogs.filter((b) => b.categoryTokens.includes(normalizeCategory(selectedCategory)))
      : sortedBlogs;
    return byCategory.slice(0, 8);
  }, [selectedCategory, sortedBlogs]);

  const latestPosts = useMemo(() => sortedBlogs.slice(0, 3), [sortedBlogs]);
  const reduceMotion = blogs.length > 24;
  if (loading || categoryLoading) {
    return <LottieLoader kind="default" size={500} />;
  }

  return (
    <div style={{ paddingTop: isMobile ? 20 : 20, paddingBottom: isMobile ? 10 : 20, paddingLeft: isMobile ? 16 : 0, paddingRight: isMobile ? 16 : 0 }}>
      
      {/* HERO SECTION */}
      <motion.section 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        style={{ textAlign: 'center', marginBottom: isMobile ? 10 : 20, padding: isMobile ? '20px 0' : '20px 0' }}
      >
        <h1 style={{ fontSize: 'clamp(24px, 4vw, 54px)', fontWeight: 600, color: theme.text, maxWidth: isMobile ? '100%' : 900, margin: '0 auto 16px', letterSpacing: '-0.03em', padding: isMobile ? '0 10px' : '0' }}>
          <span style={{ color: theme.primary }}>Deep Insights:</span> Tales of Technology, Business and Success.
        </h1>
        
        {/* HERO SECTION CATEGORIES */}
        <style>{`
          .category-scroll::-webkit-scrollbar { display: none; }
        `}</style>
        <div
              className="category-scroll"
              style={{
                display: 'flex',
                flexWrap: 'nowrap',
                // FIX 1: Remove justify-content: center. 
                // It breaks overflow-x and hides the first items on many browsers.
                justifyContent: 'flex-start', 
                gap: isMobile ? 8 : 12,
                paddingTop: isMobile ? 20 : 40,
                paddingBottom: 0, // Added for a bit of breathing room
                borderTop: `1px solid ${theme.navBorder}`,
                
                // FIX 2: Use padding to "center" the content visually 
                // while ensuring the scroll starts at 0.
                paddingLeft: isMobile ? 0 : 0,
                paddingRight: isMobile ? 16 : 24,
                scrollPaddingLeft: isMobile ? 16 : 24,
                scrollPaddingRight: isMobile ? 16 : 24,
                
                width: '100%',
                maxWidth: '100%',
                overflowX: 'auto',
                overflowY: 'hidden',
                WebkitOverflowScrolling: 'touch',
                scrollbarWidth: 'none',
                msOverflowStyle: 'none',
                touchAction: 'pan-x',
                
                // FIX 3: Ensure the buttons don't shrink
                alignItems: 'center',
              }}
            >
          <motion.button 
            whileHover={{ scale: 1.05 }} 
            onClick={() => {
              setCategoryLoading(true);
              setSelectedCategory(null);
            }}
            style={{ 
              padding: isMobile ? '6px 14px' : '8px 20px', borderRadius: 100, 
              background: !selectedCategory ? theme.text : theme.orangePill, 
              border: `1px solid ${theme.orangeBorder}`, 
              cursor: 'pointer', fontSize: isMobile ? 11 : 13, fontWeight: 500, 
              color: !selectedCategory ? theme.white : theme.blackMuted,
              flexShrink: 0,
              whiteSpace: 'nowrap'
            }}
          >
            All
          </motion.button>

          {categories.map((cat) => {
            const isActive = selectedCategory?.toUpperCase() === cat.label.toUpperCase();
            return (
              <motion.button 
                key={cat.label} 
                whileHover={{ scale: 1.05 }} 
                onClick={() => {
                  setCategoryLoading(true);
                  setSelectedCategory(cat.label);
                }}
                style={{ 
                  display: 'flex', alignItems: 'center', gap: isMobile ? 6 : 10, padding: isMobile ? '6px 14px' : '8px 20px', borderRadius: 100, 
                  background: isActive ? theme.text : cat.bg, 
                  border: `1px solid ${isActive ? theme.text : cat.border}`, 
                  cursor: 'pointer', fontSize: isMobile ? 11 : 13, fontWeight: 500, 
                  color: isActive ? theme.white : theme.blackMuted,
                  transition: 'all 0.3s ease',
                  flexShrink: 0,
                  whiteSpace: 'nowrap'
                }}
              >
                <span style={{ color: isActive ? theme.white : cat.color }}>{cat.icon}</span> {cat.label}
              </motion.button>
            );
          })}
        </div>
      </motion.section>

      <div style={{ marginBottom: isMobile ? 12 : 20 }}>
        <AdPlaceholder height={isMobile ? 100 : 120} label="Top Banner Ad" />
      </div>

      {/* MAIN TWO-COLUMN LAYOUT */}
      <div style={{ maxWidth: '100%', margin: '0 auto' }}>
        <div style={{ 
          display: 'grid', 
          gridTemplateColumns: isMobile ? '1fr' : isTablet ? '1fr 1fr' : '2.4fr 360px', 
          gap: isMobile ? 32 : 64, 
          alignItems: 'start' 
        }}>
      
        {/* LEFT COLUMN: BLOG CARDS - appears first on mobile */}
        <section>
          {filteredBlogs.length === 0 ? (
            <div style={{ textAlign: 'center', padding: isMobile ? '40px 20px' : '80px', border: `2px dashed ${theme.navBorder}`, borderRadius: 16 }}>
              <FileText size={isMobile ? 36 : 48} style={{ color: '#ddd', marginBottom: 16 }} />
              <p style={{ color: theme.muted }}>No blogs found in this category.</p>
            </div>
          ) : (
            <div style={{ 
              display: 'grid', 
              gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr', 
              gap: isMobile ? 20 : 32 
            }}>
              {reduceMotion ? (
                filteredBlogs.map((b) => (
                  <div 
                    key={b.id} 
                    style={{ cursor: 'pointer' }} 
                    onClick={() => onPostClick(b.id, b.slug)}
                  >
                    <div style={{ position: 'relative', borderRadius: isMobile ? 16 : 24, overflow: 'hidden', aspectRatio: '16/10', marginBottom: isMobile ? 12 : 20 }}>
                      <img src={getImageSrc(b.image_url)} alt={b.topic} loading="lazy" decoding="async" onError={handleImageError} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      <div style={{ 
                        position: 'absolute', 
                        top: isMobile ? 10 : 16, 
                        left: isMobile ? 10 : 16, 
                        display: 'flex', 
                        flexWrap: 'wrap', 
                        gap: 6,
                        zIndex: 10 
                      }}>
                        {b.category ? b.category.split(',').map((cat, index) => {
                          const displayLabel = normalizeCategory(cat);
                          return (
                            <span 
                              key={`${b.id}-${index}`}
                              style={{ 
                                background: theme.blackAlpha,
                                backdropFilter: 'blur(4px)',
                                padding: isMobile ? '3px 8px' : '5px 12px', 
                                borderRadius: 100, 
                                fontSize: isMobile ? 8 : 10, 
                                fontWeight: 500, 
                                color: theme.white, 
                                letterSpacing: '0.05em',
                                boxShadow: '0 4px 12px rgba(0,0,0,0.1)'
                              }}
                            >
                              {displayLabel}
                            </span>
                          );
                        }) : (
                          <span style={{ 
                            background: theme.blackAlpha, 
                            padding: '5px 12px', 
                            borderRadius: 100, 
                            fontSize: 10, 
                            fontWeight: 500, 
                            color: theme.white,
                            backdropFilter: 'blur(4px)',
                          }}>
                            GENERAL
                          </span>
                        )}
                      </div>
                      <div style={{ position: 'absolute', bottom: isMobile ? 10 : 16, right: isMobile ? 10 : 16, background: theme.blackAlpha, color: theme.white, padding: isMobile ? '4px 8px' : '6px 12px', borderRadius: 100, fontSize: isMobile ? 9 : 11, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6, backdropFilter: 'blur(4px)' }}>
                        <Clock size={isMobile ? 10 : 14} /> 3 MIN
                      </div>
                    </div>
                    <h3 style={{ fontSize: isMobile ? 18 : 22, fontWeight: 600, lineHeight: 1.2, marginBottom: isMobile ? 8 : 12, color: theme.text }}>{b.topic}</h3>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, width: '100%' }}>
<p style={{ fontSize: isMobile ? 12 : 14, color: theme.muted, fontWeight: 500, margin: 0 }}>
                        Zahid on {new Date(b.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                      </p>
                      <span style={{ fontSize: isMobile ? 11 : 12, color: '#FF2D55', display: 'inline-flex', alignItems: 'center', gap: 4, marginLeft: 'auto' }}>
                        <IoHeart size={14} /> {b.likes ?? 0}
                      </span>
                    </div>
                  </div>
                ))
              ) : (
                <AnimatePresence mode="popLayout">
                  {filteredBlogs.map((b) => (
                    <motion.div 
                      layout
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.9 }}
                      key={b.id} 
                      whileHover={{ y: -5 }} 
                      style={{ cursor: 'pointer' }} 
                      onClick={() => onPostClick(b.id, b.slug)}
                    >
                      <div style={{ position: 'relative', borderRadius: isMobile ? 16 : 24, overflow: 'hidden', aspectRatio: '16/10', marginBottom: isMobile ? 12 : 20 }}>
                        <img src={getImageSrc(b.image_url)} alt={b.topic} loading="lazy" decoding="async" onError={handleImageError} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                        <div style={{ 
                          position: 'absolute', 
                          top: isMobile ? 10 : 16, 
                          left: isMobile ? 10 : 16, 
                          display: 'flex', 
                          flexWrap: 'wrap', 
                          gap: 6,
                          zIndex: 10 
                        }}>
                          {b.category ? b.category.split(',').map((cat, index) => {
                            const displayLabel = normalizeCategory(cat);
                            return (
                              <span 
                                key={`${b.id}-${index}`}
                                style={{ 
                                  background: theme.blackAlpha,
                                  backdropFilter: 'blur(4px)',
                                  padding: isMobile ? '3px 8px' : '5px 12px', 
                                  borderRadius: 100, 
                                  fontSize: isMobile ? 8 : 10, 
                                  fontWeight: 500, 
                                  color: theme.white, 
                                  letterSpacing: '0.05em',
                                  boxShadow: '0 4px 12px rgba(0,0,0,0.1)'
                                }}
                              >
                                {displayLabel}
                              </span>
                            );
                          }) : (
                            <span style={{ 
                              background: theme.blackAlpha, 
                              padding: '5px 12px', 
                              borderRadius: 100, 
                              fontSize: 10, 
                              fontWeight: 500, 
                              color: theme.white,
                              backdropFilter: 'blur(4px)',
                            }}>
                              GENERAL
                            </span>
                          )}
                        </div>
                        <div style={{ position: 'absolute', bottom: isMobile ? 10 : 16, right: isMobile ? 10 : 16, background: theme.blackAlpha, color: theme.white, padding: isMobile ? '4px 8px' : '6px 12px', borderRadius: 100, fontSize: isMobile ? 9 : 11, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6, backdropFilter: 'blur(4px)' }}>
                          <Clock size={isMobile ? 10 : 14} /> 3 MIN
                        </div>
                      </div>
                      <h3 style={{ fontSize: isMobile ? 18 : 22, fontWeight: 600, lineHeight: 1.2, marginBottom: isMobile ? 8 : 12, color: theme.text }}>{b.topic}</h3>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10, width: '100%' }}>
                        <p style={{ fontSize: isMobile ? 12 : 14, color: theme.muted, fontWeight: 500, margin: 0 }}>
                          Zahid on {new Date(b.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                        </p>
                        <span style={{ fontSize: isMobile ? 11 : 12, color: '#FF2D55', display: 'inline-flex', alignItems: 'center', gap: 4, marginLeft: 'auto' }}>
                          <IoHeart size={14} /> {b.likes ?? 0}
                        </span>
                      </div>
                    </motion.div>
                  ))}
                </AnimatePresence>
              )}
            </div>
          )}
        </section>

        {/* RIGHT COLUMN: SIDEBAR */}
        <aside style={{ position: isMobile ? 'static' : 'sticky', top: isMobile ? 0 : 100 }}>
          {/* About Section */}
          <div style={{ background: theme.whiteAlt, borderRadius: isMobile ? 16 : 24, padding: isMobile ? 20 : 32, marginBottom: isMobile ? 24 : 40 }}>
            <span style={{ fontSize: 12, fontWeight: 600, color: theme.muted, letterSpacing: 1, textTransform: 'uppercase', display: 'block', marginBottom: isMobile ? 14 : 20 }}>About</span>
            <div style={{ display: 'flex', alignItems: 'center', gap: isMobile ? 12 : 16, marginBottom: isMobile ? 14 : 20 }}>
              <img src="/images/favicon.png" alt="Forme" style={{ width: isMobile ? 32 : 44, height: isMobile ? 32 : 44, borderRadius: '50%', objectFit: 'cover' }} />
              <div>
                <h4 style={{ fontSize: isMobile ? 16 : 18, fontWeight: 500, marginBottom: 2 }}>Zahid</h4>
                <p style={{ fontSize: 12, fontWeight: 500, color: theme.muted, textTransform: 'uppercase' }}>Blogger</p>
              </div>
            </div>
            <p style={{ fontSize: isMobile ? 14 : 15, color: theme.muted, lineHeight: 1.6, marginBottom: isMobile ? 16 : 24 }}>
              I'm a  blogger exploring the intersection of Technology, creativity, and culture.
            </p>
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

          {/* Latest Posts Section (Sidebar) */}
          <div>
            <span style={{ fontSize: 12, fontWeight: 600, color: theme.muted, letterSpacing: 1, textTransform: 'uppercase', display: 'block', marginBottom: isMobile ? 14 : 20 }}>
              latest Posts
            </span>

            <div style={{ position: 'relative', width: '100%', aspectRatio: '4/3', borderRadius: isMobile ? 16 : 24, overflow: 'hidden' }}>
              <AnimatePresence mode='wait'>
                {latestPosts.length > 0 && (
                  <motion.div
                    key={latestPosts[activeFeaturedIndex].id}
                    initial={{ opacity: 0, scale: 1.05 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.6, ease: "easeOut" }}
                    onClick={() => onPostClick(latestPosts[activeFeaturedIndex].id, latestPosts[activeFeaturedIndex].slug)}
                    style={{ position: 'absolute', inset: 0, cursor: 'pointer' }}
                  >
                    <div style={{ position: 'absolute', inset: 0, background: `linear-gradient(to top, ${latestOverlay}, transparent)`, zIndex: 1 }} />
                    <img 
                      src={getImageSrc(latestPosts[activeFeaturedIndex].image_url)} 
                      alt={latestPosts[activeFeaturedIndex].topic}
                      width="1200"
                      height="675"
                      loading="lazy"
                      decoding="async"
                      onError={handleImageError}
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }} 
                    />
                    <div style={{ position: 'absolute', bottom: isMobile ? 20 : 40, left: isMobile ? 16 : 30, right: isMobile ? 16 : 30, zIndex: 2, color: theme.latest }}>
                      <h4 style={{ fontSize: isMobile ? 16 : 24, fontWeight: 600, lineHeight: 1.2, marginBottom: isMobile ? 6 : 12 }}>
                        {latestPosts[activeFeaturedIndex].topic}
                      </h4>
                      <p style={{ fontSize: isMobile ? 11 : 14, fontWeight: 500, opacity: 0.9 }}>
                        {new Date(latestPosts[activeFeaturedIndex].created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                      </p>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Navigation Dots */}
            <div style={{ display: 'flex', justifyContent: 'center', gap: 8, marginTop: isMobile ? 12 : 16 }}>
              {latestPosts.map((_, i) => (
                <div
                  key={i}
                  onClick={() => setActiveFeaturedIndex(i)}
                  style={{
                    width: i === activeFeaturedIndex ? (isMobile ? 16 : 24) : 8,
                    height: 8,
                    borderRadius: 4,
                    background: i === activeFeaturedIndex ? theme.primary : theme.grayBorderDarker,
                    cursor: 'pointer',
                    transition: 'all 0.4s cubic-bezier(0.4, 0, 0.2, 1)'
                  }}
                />
              ))}
            </div>
          </div>

          <div style={{ marginTop: isMobile ? 24 : 32 }}>
            <AdPlaceholder height={isMobile ? 220 : 260} label="Sidebar Ad" />
          </div>

          {/* Featured Posts Section */}
          {!isMobile && (
            <div>
              <span style={{ fontSize: 12, fontWeight: 600, color: theme.muted, letterSpacing: 1, textTransform: 'uppercase', display: 'block', marginBottom: isMobile ? 14 : 20, marginTop: isMobile ? 24 : 40 }}>
                categories
              </span>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 0, padding: isMobile ? 20 : 30, background: theme.whiteAlt, borderRadius: isMobile ? 16 : 24, overflow: 'hidden' }}>
                {['Fav', 'History', 'Business', 'Sports', 'News', 'Education', 'Tech', 'Trends', 'Norms'].map((cat) => (
                  <motion.div
                    key={cat}
                    whileHover={{ x: 5 }}
                    style={{ 
                      fontSize: isMobile ? 14 : 15, 
                      fontWeight: 500, 
                      color: theme.blackMuted, 
                      cursor: 'pointer',
                      transition: 'color 0.3s ease',
                      display: 'flex',
                      alignItems: 'center',
                      padding: '8px 10px'
                    }}
                    onMouseEnter={(e) => (e.currentTarget.style.color = theme.primary)}
                    onMouseLeave={(e) => (e.currentTarget.style.color = theme.blackMuted)}
                    onClick={() => onCategorySelect?.(cat)}
                  >
                    {cat}
                  </motion.div>
                ))}
              </div>
            </div>
          )}

          {/* Related Articles Section */}
          {/* <div style={{ marginTop: isMobile ? 24 : 40, background: theme.whiteAlt, padding: isMobile ? '16px' : '24px', borderRadius: isMobile ? 16 : 24 }}>
            <span style={{ fontSize: 12, fontWeight: 600, color: theme.muted, letterSpacing: 1, textTransform: 'uppercase', display: 'block', marginBottom: isMobile ? 14 : 20 }}>Related Articles</span>
            <div style={{ display: 'flex', flexDirection: 'column', gap: isMobile ? 14 : 20 }}>
              {blogs.slice(0, 3).map((article) => (
                <motion.div
                  key={article.id}
                  whileHover={{ y: -2 }}
                  style={{ display: 'flex', gap: isMobile ? 12 : 16, cursor: 'pointer' }}
                  onClick={() => onPostClick(article.id)}
                >
                  <div style={{ width: isMobile ? 56 : 70, height: isMobile ? 56 : 70, borderRadius: isMobile ? 8 : 12, overflow: 'hidden', flexShrink: 0 }}>
                    <img src={getImageSrc(article.image_url)} alt={article.topic} onError={handleImageError} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  </div>
                  <div style={{ flex: 1 }}>
                    <h5 
                      style={{ fontSize: isMobile ? 13 : 15, fontWeight: 600, lineHeight: 1.3, marginBottom: isMobile ? 4 : 6, color: theme.text, transition: 'color 0.3s ease' }}
                      onMouseEnter={(e) => (e.currentTarget.style.color = theme.primary)}
                      onMouseLeave={(e) => (e.currentTarget.style.color = theme.text)}
                    >
                      {article.topic}
                    </h5>
                    <p style={{ fontSize: isMobile ? 10 : 12, color: theme.muted }}>Sep 7, 2025</p>
                  </div>
                </motion.div>
              ))}
            </div>
          </div> */}

          {/* Popular Tags Section */}
          {/* <div style={{ marginTop: isMobile ? 24 : 40, background: theme.whiteAlt, padding: isMobile ? '20px' : '32px', borderRadius: isMobile ? 16 : 24 }}>
            <span style={{ 
              fontSize: 12, 
              fontWeight: 600, 
              color: theme.muted, 
              letterSpacing: 1, 
              textTransform: 'uppercase', 
              display: 'block', 
              marginBottom: isMobile ? 14 : 20 
            }}>
              Popular Tags
            </span>
            
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: isMobile ? 6 : 10 }}>
              {Array.from(new Set(blogs.flatMap(b => (b.seo_data ? b.seo_data.split(',').map(t => t.trim()) : []))))
                .slice(0, 12)
                .map((tag) => (
                  <motion.div
                    key={tag}
                    whileHover={{ y: -2 }}
                    style={{ 
                      padding: isMobile ? '6px 12px' : '8px 18px',
                      borderRadius: 50,
                      background: theme.whiteONE,
                      color: theme.blackMuted,
                      fontSize: isMobile ? 10 : 13,
                      fontWeight: 500,
                      textTransform: 'uppercase',
                      cursor: 'pointer',
                      transition: 'all 0.3s ease',
                      border: '1px solid transparent',
                      boxShadow: theme.shadowAuthor
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.background = theme.black;
                      e.currentTarget.style.color = theme.white;
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.background = theme.whiteONE;
                      e.currentTarget.style.color = theme.blackMuted;
                    }}
                  >
                    {tag}
                  </motion.div>
                ))}
            </div>
          </div> */}
        </aside>

        </div>
      </div>
      
      {/* PAGINATION / VIEW ALL SECTION */}
      <div style={{ 
        display: 'flex', 
        justifyContent: 'center', 
        alignItems: 'center', 
        marginTop: isMobile ? 40 : 60,
        gap: 20 
      }}>
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          style={{
            padding: isMobile ? '10px 24px' : '12px 32px',
            borderRadius: 100,
            background: theme.text,
            color: theme.white,
            fontSize: isMobile ? 13 : 14,
            fontWeight: 500,
            border: 'none',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            transition: 'background 0.3s ease, box-shadow 0.3s ease',
            boxShadow: theme.shadowNavActive
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.background = theme.primary;
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.background = theme.text;
          }}
          onClick={() => onViewAll && onViewAll()}
        >
          View All Posts
          <span style={{ fontSize: 18 }}>&rarr;</span>
        </motion.button>
      </div>
    </div>
  );
}


