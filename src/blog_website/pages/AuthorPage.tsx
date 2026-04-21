/**
 * AuthorPage.tsx
 * Dedicated profile page for Zain and Zahid.
 * Route: /author/:slug  (slug = "zain" | "zahid")
 *
 * Color scheme taken directly from App.tsx (blogistan frontend):
 *   primary  #E8391D  (brand red)
 *   text     #111111
 *   muted    #555555
 *   bg       #ffffff / #F9FAFB / #F8F9FA
 *   border   #EEE
 */
import React, { useContext, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { FaLinkedinIn, FaFacebookF } from 'react-icons/fa';
import { BookOpen, PenLine, ShieldCheck, ArrowLeft, Heart } from 'lucide-react';
import { ThemeContext } from '../App';
import LottieLoader from '../components/LottieLoader';

// ── Author definitions ─────────────────────────────────────────────────────────
export const AUTHORS = [
  {
    id: 0,
    name: 'Zain',
    role: 'Technical Reviewer',
    slug: 'zain',
    // Replace with actual photo path when available e.g. '/images/authors/zain.jpg'
    avatar: '/images/authors/zain.jpg',
    avatarFallback: 'Z',
    bio: "Zain is a digital strategist and technical lead at ForMe AI, specialising in SEO architecture, AI-driven content systems, and web performance. He reviews every post for factual precision and technical depth before publication, ensuring every article meets Google's 2026 E-E-A-T standards.",
    tagline: 'SEO Architecture · AI Systems · Technical Accuracy',
    linkedin: 'https://www.linkedin.com/in/zain-mustafa-zahid-440198251',
    facebook: 'https://www.facebook.com/profile.php?id=61575472993394',
    accent: '#E8391D',
    accentBg: '#FFF5F0',
  },
  {
    id: 1,
    name: 'Zahid',
    role: 'Writer',
    slug: 'zahid',
    avatar: '/images/authors/zahid.jpg',
    avatarFallback: 'ZA',
    bio: 'Zahid is the lead content creator at ForMe AI, crafting in-depth, research-backed articles across technology, business, education, and culture. His writing blends journalistic rigour with accessible storytelling — producing posts that rank, engage, and inform.',
    tagline: 'Tech · Business · Education · Culture',
    linkedin: 'https://www.linkedin.com/in/zain-mustafa-zahid-440198251',
    facebook: 'https://www.facebook.com/profile.php?id=61575472993394',
    accent: '#0F766E',
    accentBg: '#E6FFFB',
  },
] as const;

export type AuthorMeta = (typeof AUTHORS)[number];

type PostCard = {
  id: number;
  slug?: string;
  topic: string;
  category?: string;
  image_url?: string | null;
  created_at: string;
  likes?: number;
  excerpt?: string;
};

export interface AuthorPageProps {
  authorSlug: string;
  onPostClick?: (id: number, slug?: string) => void;
  onBack?: () => void;
}

// ── Avatar: shows image or branded monogram fallback ──────────────────────────
function AuthorAvatar({ src, fallback, accent, size = 100 }: {
  src: string; fallback: string; accent: string; size?: number;
}) {
  const [failed, setFailed] = useState(false);
  if (failed || !src) {
    return (
      <div style={{
        width: size, height: size, borderRadius: '50%',
        background: accent,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        flexShrink: 0, border: '3px solid rgba(255,255,255,0.6)',
        boxShadow: `0 4px 20px ${accent}44`,
      }}>
        <span style={{
          fontSize: size * 0.36, fontWeight: 800, color: '#fff',
          letterSpacing: '-0.02em',
          fontFamily: "'DM Sans','Helvetica Neue',Helvetica,Arial,sans-serif",
        }}>
          {fallback}
        </span>
      </div>
    );
  }
  return (
    <img
      src={src}
      alt={fallback}
      onError={() => setFailed(true)}
      style={{
        width: size, height: size, borderRadius: '50%', objectFit: 'cover',
        flexShrink: 0, border: `3px solid ${accent}`,
        boxShadow: `0 4px 20px ${accent}44`,
      }}
    />
  );
}

export default function AuthorPage({ authorSlug, onPostClick, onBack }: AuthorPageProps) {
  const { theme } = useContext(ThemeContext);
  const [posts, setPosts] = useState<PostCard[]>([]);
  const [loading, setLoading] = useState(true);
  const [vw, setVw] = useState(typeof window !== 'undefined' ? window.innerWidth : 1200);

  const isMobile = vw < 640;
  const isTablet = vw >= 640 && vw < 1024;
  const FONT = "'DM Sans','Helvetica Neue',Helvetica,Arial,sans-serif";

  const author = AUTHORS.find(a => a.slug === authorSlug.toLowerCase()) ?? AUTHORS[1];
  const partner = AUTHORS.find(a => a.slug !== authorSlug.toLowerCase()) ?? AUTHORS[0];

  useEffect(() => {
    const fn = () => setVw(window.innerWidth);
    window.addEventListener('resize', fn, { passive: true });
    return () => window.removeEventListener('resize', fn);
  }, []);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setPosts([]);
    fetch(`/api/author/${authorSlug.toLowerCase()}`)
      .then(r => r.ok ? r.json() : Promise.reject(r.status))
      .then(d => { if (alive) setPosts(Array.isArray(d?.posts) ? d.posts : []); })
      .catch(() => { if (alive) setPosts([]); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [authorSlug]);

  const FALLBACK_IMG = 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?q=80&w=800&auto=format&fit=crop';
  const getImg = (url?: string | null) => {
    const t = url?.trim();
    return (!t || t.toLowerCase() === 'null') ? FALLBACK_IMG : t;
  };
  const onImgErr = (e: React.SyntheticEvent<HTMLImageElement>) => {
    e.currentTarget.onerror = null;
    e.currentTarget.src = FALLBACK_IMG;
  };
  const fmtDate = (dt: string) =>
    new Date(dt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

  if (loading) return <LottieLoader kind="default" size={500} />;

  const GRID = isMobile ? '1fr' : isTablet ? '1fr 1fr' : 'repeat(3,1fr)';

  return (
    <div style={{ maxWidth: 1100, margin: '0 auto', fontFamily: FONT, paddingBottom: isMobile ? 64 : 100 }}>

      {/* Back button */}
      {onBack && (
        <motion.button
          whileHover={{ x: -3 }}
          whileTap={{ scale: 0.95 }}
          onClick={onBack}
          style={{
            display: 'inline-flex', alignItems: 'center', gap: 7,
            background: 'none', border: 'none', cursor: 'pointer',
            color: theme.muted, fontSize: 14, fontWeight: 600,
            padding: isMobile ? '20px 16px 8px' : '8px 0 16px',
            fontFamily: FONT,
          }}
        >
          <ArrowLeft size={16} /> Back
        </motion.button>
      )}

      {/* ── HERO ──────────────────────────────────────────────────────────────── */}
      <motion.section
        initial={{ opacity: 0, y: 28 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
        style={{
          background: theme.whiteAlt,
          borderRadius: isMobile ? 0 : 32,
          padding: isMobile ? '28px 16px' : '44px 48px',
          marginBottom: isMobile ? 0 : 28,
          border: isMobile ? 'none' : `1px solid ${theme.grayBorder}`,
          borderBottom: `1px solid ${theme.grayBorder}`,
        }}
      >
        <div style={{
          display: 'flex',
          flexDirection: isMobile ? 'column' : 'row',
          alignItems: isMobile ? 'flex-start' : 'center',
          gap: isMobile ? 20 : 40,
        }}>
          {/* Avatar */}
          <div style={{ position: 'relative', flexShrink: 0 }}>
            <AuthorAvatar
              src={author.avatar}
              fallback={author.avatarFallback}
              accent={author.accent}
              size={isMobile ? 88 : 120}
            />
            <span style={{
              position: 'absolute', bottom: 2, right: 2,
              width: isMobile ? 26 : 32, height: isMobile ? 26 : 32,
              borderRadius: '50%', background: author.accent,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              border: `2px solid ${theme.whiteAlt}`,
              boxShadow: '0 2px 8px rgba(0,0,0,0.14)',
            }}>
              {author.role === 'Writer'
                ? <PenLine size={isMobile ? 12 : 15} color="#fff" />
                : <ShieldCheck size={isMobile ? 12 : 15} color="#fff" />}
            </span>
          </div>

          {/* Info */}
          <div style={{ flex: 1 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 4 }}>
              <h1 style={{
                fontSize: isMobile ? 30 : 44,
                fontWeight: 800,
                color: theme.text,
                letterSpacing: '-0.04em',
                margin: 0, lineHeight: 1.1, fontFamily: FONT,
              }}>
                {author.name}
              </h1>
              <span style={{
                fontSize: 10, fontWeight: 700,
                color: author.accent, background: author.accentBg,
                padding: '4px 11px', borderRadius: 100,
                letterSpacing: '0.08em', textTransform: 'uppercase',
                whiteSpace: 'nowrap',
              }}>
                {author.role}
              </span>
            </div>

            <p style={{ fontSize: 11, color: theme.muted, fontWeight: 600, marginBottom: 14, letterSpacing: '0.05em', textTransform: 'uppercase' }}>
              {author.tagline}
            </p>

            <p style={{ fontSize: isMobile ? 14 : 16, color: theme.muted, lineHeight: 1.75, maxWidth: 580, marginBottom: 20 }}>
              {author.bio}
            </p>

            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              {[
                { href: author.linkedin, bg: '#0A66C2', shadow: 'rgba(10,102,194,0.25)', icon: <FaLinkedinIn size={13}/>, label: 'LinkedIn' },
                { href: author.facebook, bg: '#1877F2', shadow: 'rgba(24,119,242,0.25)', icon: <FaFacebookF size={13}/>, label: 'Facebook' },
              ].map(s => (
                <a key={s.label} href={s.href} target="_blank" rel="noreferrer" style={{
                  display: 'inline-flex', alignItems: 'center', gap: 6,
                  padding: isMobile ? '8px 16px' : '10px 20px',
                  borderRadius: 100, background: s.bg, color: '#fff',
                  fontSize: isMobile ? 12 : 13, fontWeight: 700,
                  textDecoration: 'none', fontFamily: FONT,
                  boxShadow: `0 2px 8px ${s.shadow}`,
                }}>
                  {s.icon} {s.label}
                </a>
              ))}
            </div>
          </div>

          {/* Stats */}
          <div style={{
            display: 'flex',
            flexDirection: isMobile ? 'row' : 'column',
            gap: isMobile ? 28 : 20,
            flexShrink: 0,
            alignItems: isMobile ? 'center' : 'flex-end',
            marginTop: isMobile ? 4 : 0,
          }}>
            {[
              { label: 'Articles', val: posts.length },
              { label: 'Likes', val: posts.reduce((s, p) => s + (p.likes ?? 0), 0) },
            ].map(({ label, val }) => (
              <div key={label} style={{ textAlign: 'center' }}>
                <p style={{ fontSize: isMobile ? 28 : 38, fontWeight: 800, color: theme.text, margin: 0, letterSpacing: '-0.05em', fontFamily: FONT, lineHeight: 1 }}>
                  {val}
                </p>
                <p style={{ fontSize: 10, color: theme.muted, fontWeight: 700, margin: '3px 0 0', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                  {label}
                </p>
              </div>
            ))}
          </div>
        </div>
      </motion.section>

      {/* ── PARTNER CALLOUT ───────────────────────────────────────────────────── */}
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.38, delay: 0.18 }}
        onClick={() => window.location.href = `/author/${partner.slug}`}
        style={{
          display: 'flex', alignItems: 'center', gap: isMobile ? 12 : 16,
          background: theme.whiteSoft,
          borderRadius: isMobile ? 0 : 18,
          padding: isMobile ? '16px' : '16px 28px',
          marginBottom: isMobile ? 0 : 40,
          border: isMobile ? 'none' : `1px solid ${theme.grayBorder}`,
          borderBottom: `1px solid ${theme.grayBorder}`,
          cursor: 'pointer',
        }}
        whileHover={{ backgroundColor: theme.whiteAlt }}
      >
        <AuthorAvatar src={partner.avatar} fallback={partner.avatarFallback} accent={partner.accent} size={isMobile ? 38 : 46} />
        <p style={{ margin: 0, fontSize: isMobile ? 13 : 15, color: theme.muted, flex: 1, fontFamily: FONT }}>
          {author.role === 'Writer'
            ? <>{`Every article by `}<strong style={{ color: theme.text }}>{author.name}</strong>{` is technically reviewed by `}</>
            : <>{`${author.name} reviews every post written by `}</>}
          <a
            href={`/author/${partner.slug}`}
            onClick={e => e.stopPropagation()}
            style={{ color: '#E8391D', fontWeight: 700, textDecoration: 'none' }}
          >
            {partner.name}
          </a>
          {author.role === 'Writer' ? ' before publication.' : ' for accuracy and depth.'}
        </p>
        <span style={{ fontSize: 13, color: '#E8391D', fontWeight: 700, whiteSpace: 'nowrap', fontFamily: FONT }}>
          View →
        </span>
      </motion.div>

      {/* ── POSTS GRID ────────────────────────────────────────────────────────── */}
      <div style={{ padding: isMobile ? '24px 16px 0' : '0' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: isMobile ? 20 : 32 }}>
          <div style={{
            width: 38, height: 38, borderRadius: 10,
            background: '#FFF5F0',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <BookOpen size={18} color="#E8391D" />
          </div>
          <h2 style={{
            fontSize: isMobile ? 20 : 28, fontWeight: 800,
            color: theme.text, margin: 0,
            letterSpacing: '-0.03em', fontFamily: FONT,
          }}>
            {posts.length > 0 ? `${posts.length} Article${posts.length !== 1 ? 's' : ''} by ${author.name}` : 'No Articles Yet'}
          </h2>
        </div>

        {posts.length === 0 ? (
          <div style={{
            textAlign: 'center',
            padding: isMobile ? '48px 20px' : '80px 40px',
            background: theme.whiteAlt,
            borderRadius: 24,
            border: `2px dashed ${theme.grayBorder}`,
          }}>
            <BookOpen size={48} style={{ color: theme.grayBorderDarker, marginBottom: 16 }} />
            <p style={{ color: theme.muted, fontSize: 16, fontFamily: FONT }}>
              No posts attributed to {author.name} yet.
            </p>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: GRID, gap: isMobile ? 16 : 28 }}>
            {posts.map((post, idx) => (
              <motion.article
                key={post.id}
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, delay: Math.min(idx * 0.05, 0.4) }}
                whileHover={{ y: -6 }}
                onClick={() => onPostClick?.(post.id, post.slug)}
                style={{
                  cursor: 'pointer',
                  background: theme.surface,
                  borderRadius: 20,
                  overflow: 'hidden',
                  border: `1px solid ${theme.grayBorder}`,
                  boxShadow: '0 2px 12px rgba(0,0,0,0.04)',
                  transition: 'box-shadow 0.3s ease',
                  display: 'flex',
                  flexDirection: 'column',
                }}
              >
                {/* Cover */}
                <div style={{ position: 'relative', aspectRatio: '16/10', overflow: 'hidden', background: theme.whiteAlt, flexShrink: 0 }}>
                  <img
                    src={getImg(post.image_url)}
                    alt={post.topic}
                    style={{ width: '100%', height: '100%', objectFit: 'cover', transition: 'transform 0.5s ease' }}
                    onError={onImgErr}
                    onMouseEnter={e => (e.currentTarget.style.transform = 'scale(1.06)')}
                    onMouseLeave={e => (e.currentTarget.style.transform = 'scale(1)')}
                  />
                  {post.category && (
                    <div style={{ position: 'absolute', top: 11, left: 11, display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                      {post.category.split(',').slice(0, 2).map((cat, ci) => (
                        <span key={ci} style={{
                          background: 'rgba(0,0,0,0.54)',
                          backdropFilter: 'blur(4px)',
                          padding: '3px 9px', borderRadius: 100,
                          fontSize: 9, fontWeight: 700, color: '#fff',
                          letterSpacing: '0.06em', textTransform: 'uppercase', fontFamily: FONT,
                        }}>
                          {cat.trim()}
                        </span>
                      ))}
                    </div>
                  )}
                  {(post.likes ?? 0) > 0 && (
                    <div style={{
                      position: 'absolute', bottom: 11, right: 11,
                      display: 'flex', alignItems: 'center', gap: 4,
                      background: 'rgba(0,0,0,0.54)', backdropFilter: 'blur(4px)',
                      padding: '3px 9px', borderRadius: 100,
                      fontSize: 11, color: '#fff', fontWeight: 700, fontFamily: FONT,
                    }}>
                      <Heart size={10} fill="#FF2D55" stroke="none" />
                      {post.likes}
                    </div>
                  )}
                </div>

                {/* Body */}
                <div style={{ padding: isMobile ? '14px' : '18px 20px 20px', flex: 1, display: 'flex', flexDirection: 'column' }}>
                  <h3 style={{
                    fontSize: isMobile ? 15 : 18, fontWeight: 700,
                    lineHeight: 1.3, marginBottom: 8,
                    color: theme.text, letterSpacing: '-0.02em', fontFamily: FONT,
                    display: '-webkit-box', WebkitLineClamp: 2,
                    WebkitBoxOrient: 'vertical', overflow: 'hidden',
                    flex: 1,
                  }}>
                    {post.topic}
                  </h3>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 7, marginBottom: post.excerpt ? 8 : 0 }}>
                    <AuthorAvatar src={author.avatar} fallback={author.avatarFallback} accent={author.accent} size={20} />
                    <span style={{ fontSize: 11, color: theme.muted, fontWeight: 600, fontFamily: FONT }}>
                      {author.name} · {fmtDate(post.created_at)}
                    </span>
                  </div>

                  {post.excerpt && (
                    <p style={{
                      fontSize: 13, color: theme.muted, lineHeight: 1.65, fontFamily: FONT,
                      display: '-webkit-box', WebkitLineClamp: 2,
                      WebkitBoxOrient: 'vertical', overflow: 'hidden',
                    }}>
                      {post.excerpt}
                    </p>
                  )}
                </div>
              </motion.article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}