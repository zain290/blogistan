import React, { useContext, useEffect, useState } from 'react';
import { motion, useMotionValue, useTransform, animate, Variants, AnimatePresence, PanInfo } from 'framer-motion';
import { ThemeContext } from '../App';
import { ChevronRight, FileText, MessageCircle, Share2 } from 'lucide-react';
import AdPlaceholder from '../components/AdPlaceholder';
import LottieLoader from '../components/LottieLoader';
import { useSeoHead } from '../hooks/useSeoHead';

function Counter({ from, to, duration = 2 }: { from: number; to: number; duration?: number }) {
  const count = useMotionValue(from);
  const rounded = useTransform(count, (latest) => Math.round(latest));
  const [displayValue, setDisplayValue] = useState(from);

  useEffect(() => {
    const controls = animate(count, to, { duration, ease: "easeOut" });
    return controls.stop;
  }, [count, to, duration]);

  useEffect(() => {
    return rounded.on("change", (v) => setDisplayValue(v));
  }, [rounded]);

  return <span>{displayValue}</span>;
}

const Text = [
  { name: 'ForMe Ai', url: '' },
  { name: 'Fun', url: '' },
  { name: 'Blogs', url: '' },
  { name: 'Trends', url: '' },
  { name: 'News', url: '' },
 
];

const TESTIMONIALS = [
  {
    id: 1,
    text: "A Master Storyteller in Every Byte: Research-driven blogs on demand.",
    author: "ForMe Ai",
    role: "Ai Agent",
    avatar: "/images/favicon.png",
    image: "/images/AI_blog.png"
  },
  {
    id: 2,
    text: "Merging AI intelligence with clean code to build the future of Blogistan.",
    author: "Zain Mustafa ",
    role: "Web developer",
    avatar: "/images/zain.png",
    image: "/images/programer.png"
  }
];

export interface AboutPageProps {}

export default function AboutPage({}: AboutPageProps) {
  const { theme } = useContext(ThemeContext);
  useSeoHead({ type: 'static', title: 'About Us — Blogistan', description: 'Learn about Blogistan, our mission, team, and the story behind the stories. AI-powered insights refined by humans.', url: '/about' });
  const [viewportWidth, setViewportWidth] = useState(typeof window !== 'undefined' ? window.innerWidth : 1200);
  const [index, setIndex] = useState(0);
  const [imagesReady, setImagesReady] = useState(false);

  const isMobile = viewportWidth < 768;
  const isTablet = viewportWidth >= 768 && viewportWidth < 1024;

  useEffect(() => {
    const handleResize = () => setViewportWidth(window.innerWidth);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    let cancelled = false;
    const sources = [
      '/images/about_image.png',
      '/images/AI_blog.png',
      '/images/programer.png',
      '/images/zain.png',
      '/images/favicon.png',
    ];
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

  const containerVars: Variants = {
    animate: { transition: { staggerChildren: 0.1 } }
  };
  const itemVars: Variants = {
    initial: { opacity: 0, y: 20 },
    animate: { 
      opacity: 1, 
      y: 0, 
      transition: { 
        duration: 0.6, 
        ease: [0.22, 1, 0.36, 1] as const 
      } 
    }
  };
  const totalTestimonials = TESTIMONIALS.length;
  const goNext = () => setIndex((prev) => (prev + 1) % totalTestimonials);
  const goPrev = () => setIndex((prev) => (prev - 1 + totalTestimonials) % totalTestimonials);
  const handleSwipe = (_: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    if (!isMobile) return;
    if (info.offset.x < -70) {
      goNext();
    } else if (info.offset.x > 70) {
      goPrev();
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
    <div style={{ maxWidth: '100%', margin: '0 auto', paddingTop: isMobile ? 40 : 80, paddingBottom: isMobile ? 40 : 100, paddingLeft: isMobile ? 16 : 0, paddingRight: isMobile ? 16 : 0 }}>
      
      {/* BREADCRUMB SECTION */}
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, marginBottom: isMobile ? 16 : 24 }}
      >
        <span style={{ fontSize: isMobile ? 12 : 13, fontWeight: 600, color: theme.muted }}>Home</span>
        <ChevronRight size={isMobile ? 12 : 14} style={{ color: theme.muted }} />
        <span style={{ fontSize: isMobile ? 12 : 13, fontWeight: 600, color: theme.text }}>About Us</span>
      </motion.div>

      {/* STYLIZED TITLE */}
      <motion.div 
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        style={{ textAlign: 'center', marginBottom: isMobile ? 32 : 60 }}
      >
        <h1 style={{ fontSize: isMobile ? 'clamp(24px, 4vw, 54px)' : 'clamp(36px, 4vw, 56px)', fontWeight: 600, letterSpacing: '-0.04em', lineHeight: 1.1, color: theme.text, padding: isMobile ? '0 10px' : '0' }}>
          <span style={{ color: theme.primary }}>The Story</span> Behind the Stories
        </h1>
      </motion.div>

      {/* STATS SECTION */}
      <div style={{ width: '100%', margin: '0 auto 80px auto', display: 'grid', gridTemplateColumns: isMobile ? '1fr' : isTablet ? '1fr 1fr' : '1.2fr 0.8fr', gap: isMobile ? 16 : 24, alignItems: 'stretch' }}>
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8 }}
          style={{
            borderRadius: isMobile ? 16 : 24,
            overflow: 'hidden',
            width: '100%',
            aspectRatio: isMobile ? '4/3' : 'auto',
            height: isMobile ? 250 : 460,
            background: 'url("/images/about_image.png") center/cover',
          }}
        />

        <div style={{ display: 'flex', flexDirection: 'column', gap: isMobile ? 16 : 24, width: '100%' }}>
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            style={{
              flex: 1,
              borderRadius: isMobile ? 16 : 24,
              padding: isMobile ? 20 : 40,
              background: theme.whiteAlt,
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'center',
              
              width: '100%'
            }}
          >
            <h2 style={{ fontSize: isMobile ? 36 : 64, fontWeight: 700, margin: 0, color: theme.text }}>
              <Counter from={40} to={50} />+
            </h2>
            <p style={{ fontSize: isMobile ? 13 : 16, fontWeight: 500, color: theme.muted, marginTop: 8 }}>
              Posted Articles
            </p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: 20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.2 }}
            style={{
              flex: 1,
              borderRadius: isMobile ? 16 : 24,
              padding: isMobile ? 20 : 40,
              background: theme.primary,
              color: theme.white,
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'center',
              width: '100%'
            }}
          >
            <h2 style={{ fontSize: isMobile ? 36 : 64, fontWeight: 700, margin: 0, color: theme.white }}>
              <Counter from={0} to={3} />+
            </h2>
            <p style={{ margin: 0, fontSize: isMobile ? 13 : 16, fontWeight: 500, opacity: 0.9, marginTop: 8, color: theme.white }}>
              Years of Experience
            </p>
          </motion.div>
        </div>
      </div>

      {/* NEW STORY TEXT SECTION */}
      <div style={{ width: '100%', margin: '0 auto 100px auto', display: 'flex', flexDirection: 'column', gap: 22, paddingLeft: isMobile ? 16 : 0, paddingRight: isMobile ? 16 : 0 }}>
        <h2 style={{ 
          fontSize: isMobile ? 'clamp(18px, 3vw, 22px)' : 'clamp(28px, 2vw, 22px)', 
          fontWeight: 'lighter', 
          color: theme.text, 
          lineHeight: 1.2, 
          margin: '0 0 20px 0',
          maxWidth: '100%'
        }}>
          Welcome to BLOGISTAN ! A place to enjoy , read and know whats currenlty going on. Whether you're here to know about crypto , news , get inspired, or just enjoy a good read, you're in the right place.
        </h2>

        <div style={{ display: 'flex', justifyContent: isMobile ? 'flex-start' : 'flex-end' }}>
          <div style={{ maxWidth: isMobile ? '100%' : '650px', display: 'flex', flexDirection: 'column', gap: isMobile ? 16 : 24 }}>
            <p style={{ fontSize: isMobile ? 15 : 18, color: theme.muted, lineHeight: 1.7, margin: 0, fontWeight: 400 }}>
Born from a late-night brainstorming session between Zain and Hina, our agency bridges the gap between digital transformation and human creativity. We’ve evolved from a college dream into a professional hub dedicated to blending high-tech functionality with artistic soul.            </p>
            <p style={{ fontSize: isMobile ? 15 : 18, color: theme.muted, lineHeight: 1.7, margin: 0, fontWeight: 400 }}>
We believe in the power of collaboration, using our AI agent ForMe Ai to draft insights and generate initial imagery. Every piece is then meticulously refined by our technical team to ensure every word and pixel meets our gold standard for quality and authenticity            </p>
          </div>
        </div>
      </div>

      <div style={{ marginBottom: isMobile ? 24 : 40 }}>
        <AdPlaceholder height={isMobile ? 100 : 120} label="Sponsored Space" />
      </div>

      <motion.div 
  initial={{ opacity: 0 }}
  whileInView={{ opacity: 1 }}
  style={{ 
    marginTop: 40, 
    padding: 24, 
    borderRadius: 16, 
    background: theme.whiteAlt, 
    borderLeft: `4px solid ${theme.primary}` 
  }}
>
  <h4 style={{ color: theme.text, marginBottom: 8 }}>Our AI Transparency</h4>
  <p style={{ fontSize: 14, color: theme.muted, margin: 0 }}>
    To bring you the most trending news at light speed, we partner with our AI agent, <strong>ForMe Ai</strong>. 
    However, every line of code and every blog post is manually verified and refined by <strong>Zain</strong> 
    to ensure 100% accuracy and human perspective.
  </p>
</motion.div>

      {/* SERVICES / OFFERINGS SECTION */}
      

      {/* INFINITE SCROLLER SECTION */}
      <div style={{ 
        width: '100vw', 
        position: 'relative', 
        left: '50%', 
        right: '50%', 
        marginLeft: '-50vw', 
        marginRight: '-50vw',
        padding: '20px 0',
        marginTop: 60,
        overflow: 'hidden'
      }}>
        <motion.div 
          style={{ display: 'flex', width: 'fit-content' }}
          animate={{ x: [0, -1920] }}
          transition={{ 
            duration: 30, 
            repeat: Infinity, 
            ease: "linear" 
          }}
        >
          {[...Text, ...Text, ...Text, ...Text].map((text, idx) => (
            <div key={idx} style={{ 
              flexShrink: 0, 
              width: isMobile ? 150 : 250, 
              display: 'flex', 
              alignItems: 'center', 
              justifyContent: 'center',
              padding: '0 20px',
              opacity: 0.7,
              transition: 'opacity 0.3s ease'
            }}
            onMouseEnter={(e) => e.currentTarget.style.opacity = '1'}
            onMouseLeave={(e) => e.currentTarget.style.opacity = '0.7'}
            >
              <span style={{ fontSize: isMobile ? 20 : 28, fontWeight: 500, color: theme.muted, letterSpacing: '-0.02em' }}>
                {text.name}
              </span>
            </div>
          ))}
        </motion.div>
      </div>

      {/* TESTIMONIALS SECTION */}
      <section style={{ width: '100%', margin: isMobile ? '40px 0' : '80px 0', padding: isMobile ? '0 16px' : '0 20px' }}>
        <div style={{ 
          maxWidth: '100%', 
          margin: '0 auto', 
          display: 'grid', 
          gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr', 
          gap: isMobile ? 20 : 24,
          alignItems: 'stretch'
        }}>
          
          {/* Testimonial Image - Hidden on mobile */}
          {!isMobile && (
            <div style={{ borderRadius: isMobile ? 20 : 32, overflow: 'hidden', aspectRatio: 'auto', height: isMobile ? 250 : 500, position: 'relative' }}>
              <AnimatePresence mode="wait">
                <motion.img
                  key={TESTIMONIALS[index].image}
                  src={TESTIMONIALS[index].image}
                  initial={{ opacity: 0, scale: 1.1 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
              </AnimatePresence>
            </div>
          )}

          <motion.div
            drag={isMobile ? 'x' : false}
            dragConstraints={{ left: 0, right: 0 }}
            onDragEnd={handleSwipe}
            style={{ 
              background: theme.whiteAlt, 
              borderRadius: isMobile ? 20 : 32, 
              padding: isMobile ? '24px' : '60px', 
              display: 'flex', 
              flexDirection: 'column', 
              justifyContent: 'center',
              position: 'relative',
              touchAction: 'pan-y'
            }}
          >
            <div style={{ color: theme.primary, marginBottom: isMobile ? 20 : 40 }}>
              <svg width={isMobile ? 40 : 60} height={isMobile ? 30 : 45} viewBox="0 0 60 45" fill="currentColor">
                <path d="M15.4 0C25.4 0 30.8 6.4 30.8 15.6C30.8 29.8 18.8 44.4 3.8 44.4C1.8 44.4 0 43.6 0 41.4C0 39.8 1.4 38.4 3 38C10.4 36.4 14.8 30.4 15.6 23H8.8C3.8 23 0 19.8 0 14.8C0 6.4 6.8 0 15.4 0ZM44.6 0C54.6 0 60 6.4 60 15.6C60 29.8 48 44.4 33 44.4C31 44.4 29.2 43.6 29.2 41.4C29.2 39.8 30.6 38.4 32.2 38C39.6 36.4 44 30.4 44.8 23H38C33 23 29.2 19.8 29.2 14.8C29.2 6.4 36 0 44.6 0Z" />
              </svg>
            </div>

            <AnimatePresence mode="wait">
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                transition={{ duration: 0.4 }}
                drag={isMobile ? 'x' : false}
                dragConstraints={{ left: 0, right: 0 }}
                onDragEnd={handleSwipe}
                style={{ touchAction: 'pan-y' }}
              >
                <p style={{ 
                  fontSize: isMobile ? 18 : 28, 
                  fontWeight: 500, 
                  lineHeight: 1.4, 
                  color: theme.text, 
                  marginBottom: isMobile ? 20 : 40,
                  letterSpacing: '-0.02em'
                }}>
                  "{TESTIMONIALS[index].text}"
                </p>

                <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                  <img 
                    src={TESTIMONIALS[index].avatar} 
                    onError={(e) => {
                      (e.currentTarget as HTMLImageElement).src = "/images/images.png";
                    }}
                    width="44"
                    height="44"
                    style={{
                      width: isMobile ? 32 : 44,
                      height: isMobile ? 32 : 44,
                      borderRadius: '50%',
                      objectFit: 'cover',
                      objectPosition: 'center',
                      transform: 'scale(1.15)'
                    }} 
                    alt={TESTIMONIALS[index].author}
                  />
                  <div>
                    <h4 style={{ margin: 0, fontSize: isMobile ? 15 : 18, fontWeight: 600, color: theme.text }}>{TESTIMONIALS[index].author}</h4>
                    <p style={{ margin: 0, fontSize: isMobile ? 10 : 12, fontWeight: 500, color: theme.muted, letterSpacing: '0.05em' }}>
                      {TESTIMONIALS[index].role}
                    </p>
                  </div>
                </div>
              </motion.div>
            </AnimatePresence>

            <div style={{ display: 'flex', gap: 8, marginTop: isMobile ? 24 : 60 }}>
              {TESTIMONIALS.map((_, i) => (
                <button
                  key={i}
                  onClick={() => setIndex(i)}
                  style={{
                    width: 10,
                    height: 10,
                    borderRadius: '50%',
                    border: 'none',
                    background: i === index ? theme.text : theme.grayBorderDarker,
                    cursor: 'pointer',
                    padding: 0,
                    transition: 'background 0.3s ease'
                  }}
                />
              ))}
            </div>
          </motion.div>
        </div>
      </section>
    </div>
  );
}



// {/* <div style={{ 
//         display: 'grid', 
//         gridTemplateColumns: isMobile ? '1fr' : isTablet ? '1fr 1fr' : 'repeat(3, 1fr)', 
//         gap: isMobile ? 12 : 24, 
//         marginTop: isMobile ? 40 : 60,
//         padding: isMobile ? '0 16px' : '0 20px' 
//       }}>
        
//         {/* Image 1 - Hidden on mobile */}
//         {!isMobile && (
//           <div style={{ borderRadius: isTablet ? 16 : 24, overflow: 'hidden', aspectRatio: '1/1' }}>
//             <img src="https://images.unsplash.com/photo-1499750310107-5fef28a66643?auto=format&fit=crop&w=600&q=80" alt="Work" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
//           </div>
//         )}

//         {/* Service 1 */}
//         <div style={{ 
//           borderRadius: isMobile ? 12 : 24, 
//           background: theme.primary, 
//           color: theme.white, 
//           padding: isMobile ? 20 : 30, 
//           display: 'flex', 
//           flexDirection: 'column', 
//           justifyContent: 'flex-start', 
//           gap: isMobile ? 12 : 30,
//           minHeight: isMobile ? 160 : 'auto'
//         }}>
//           <FileText size={isMobile ? 28 : 40} />
//           <h3 style={{ fontSize: isMobile ? 18 : 24, fontWeight: 500, margin: 0 }}>Content & Editorial</h3>
//           <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: 8, fontSize: isMobile ? 13 : 15, opacity: 0.9 }}>
//             <li>Blog & Magazine Content Writing</li>
//             <li>Editorial Planning & Content Calendars</li>
//           </ul>
//         </div>

//         {/* Image 2 - Hidden on mobile */}
//         {!isMobile && (
//           <div style={{ borderRadius: isTablet ? 16 : 24, overflow: 'hidden', aspectRatio: '1/1' }}>
//             <img src="https://images.unsplash.com/photo-1552664730-d307ca884978?auto=format&fit=crop&w=600&q=80" alt="Team" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
//           </div>
//         )}

//         {/* Spacer for tablet */}
//         {!isMobile && isTablet && <div></div>}

//         {/* Service 2 */}
//         <div style={{ 
//           borderRadius: isMobile ? 12 : 24, 
//           background: theme.blackSoft, 
//           color: theme.white, 
//           padding: isMobile ? 20 : 30, 
//           display: 'flex', 
//           flexDirection: 'column', 
//           justifyContent: 'flex-start', 
//           gap: isMobile ? 12 : 30,
//           minHeight: isMobile ? 160 : 'auto'
//         }}>
//           <MessageCircle size={isMobile ? 28 : 40} />
//           <h3 style={{ fontSize: isMobile ? 18 : 24, fontWeight: 500, margin: 0 }}>Social Media Marketing</h3>
//           <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: 8, fontSize: isMobile ? 13 : 15, opacity: 0.9 }}>
//             <li>Social Media Strategy & Planning</li>
//             <li>Social Media Account Management</li>
//           </ul>
//         </div>

//         {/* Service 3 */}
//         <div style={{ 
//           borderRadius: isMobile ? 12 : 24, 
//           background: theme.whiteAlt, 
//           color: theme.text, 
//           padding: isMobile ? 20 : 30, 
//           border: `1px solid ${theme.grayBorder}`, 
//           display: 'flex', 
//           flexDirection: 'column', 
//           justifyContent: 'flex-start', 
//           gap: isMobile ? 12 : 30,
//           minHeight: isMobile ? 160 : 'auto'
//         }}>
//           <Share2 size={isMobile ? 28 : 40} color={theme.primary} />
//           <h3 style={{ fontSize: isMobile ? 18 : 24, fontWeight: 500, margin: 0 }}>Consulting & Strategy</h3>
//           <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: 8, fontSize: isMobile ? 13 : 15, color: theme.muted }}>
//             <li>Content Strategy Consulting</li>
//             <li>Social Media Audits</li>
//           </ul>
//         </div>
//       </div> */}


