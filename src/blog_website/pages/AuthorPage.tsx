/**
 * AuthorPage.tsx
 * Dedicated profile page for each author, rendered at /author/:slug
 *
 * Props:
 *   slug        – author slug from the URL (e.g. "zain" | "zahid")
 *   onPostClick – called when a post card is clicked
 *
 * Usage in BlogWebsite.tsx (already wired):
 *   <AuthorPage
 *     key={`author-${route.slug}`}
 *     slug={route.slug}
 *     onPostClick={(id, slug) => navigateTo({ name: 'post', id, slug })}
 *   />
 */

import React, { useContext, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { FaLinkedinIn, FaFacebookF } from 'react-icons/fa';
import { BookOpen, Heart, ArrowUpRight } from 'lucide-react';
import { ThemeContext } from '../App';
import { useSeoHead } from '../hooks/useSeoHead';

// ─── Author data ──────────────────────────────────────────────────────────────
export const AUTHORS = [
  {
    id: 0,
    name: 'Zain',
    role: 'Technical Reviewer',
    slug: 'zain',
    avatar: '/images/authors/zain.jpg',
    avatarFallback: 'Z',
    bio: "Zain is a digital strategist and technical lead at Blogistan, specialising in SEO architecture, AI-driven content systems, and web performance. He reviews every post for factual precision and technical depth before publication, ensuring every article meets Google's E-E-A-T standards.",
    tagline: 'SEO Architecture · AI Systems · Technical Accuracy',
    stats: [
      { icon: '🔍', label: 'Focus', value: 'SEO & AI' },
      { icon: '✅', label: 'Role', value: 'Reviewer' },
      { icon: '📍', label: 'Base', value: 'Pakistan' },
    ],
    linkedin: 'https://www.linkedin.com/in/zain-mustafa-zahid-440198251',
    facebook: 'https://www.facebook.com/profile.php?id=61575472993394',
    accent: '#E8391D',
    accentBg: '#FFF5F0',
    accentBgDark: '#2c1a17',
  },
  {
    id: 1,
    name: 'Zahid',
    role: 'Lead Writer',
    slug: 'zahid',
    avatar: '/images/authors/zahid.jpg',
    avatarFallback: 'ZA',
    bio: 'Zahid is the lead content creator at Blogistan, crafting in-depth, research-backed articles across technology, business, education, and culture with the help of ForMe AI. His writing blends journalistic rigour with accessible storytelling — producing posts that rank, engage, and inform.',
    tagline: 'Tech · Business · Education · Culture',
    stats: [
      { icon: '✍️', label: 'Focus', value: 'Content' },
      { icon: '📚', label: 'Role', value: 'Writer' },
      { icon: '📍', label: 'Base', value: 'Pakistan' },
    ],
    linkedin: 'https://www.linkedin.com/in/zain-mustafa-zahid-440198251',
    facebook: 'https://www.facebook.com/profile.php?id=61575472993394',
    accent: '#0F766E',
    accentBg: '#E6FFFB',
    accentBgDark: '#0d1f1d',
  },
] as const;

export type AuthorMeta = (typeof AUTHORS)[number];

// ─── Types ────────────────────────────────────────────────────────────────────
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
  /** slug from URL param, e.g. "zain" or "zahid" */
  slug: string;
  onPostClick?: (id: number, slug?: string) => void;
}

// ─── Avatar component ─────────────────────────────────────────────────────────
function AuthorAvatar({
  src,
  fallback,
  accent,
  size = 100,
}: {
  src: string;
  fallback: string;
  accent: string;
  size?: number;
}) {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div
        style={{
          width: size,
          height: size,
          borderRadius: '50%',
          background: `linear-gradient(135deg, ${accent}, ${accent}bb)`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
          boxShadow: `0 6px 24px ${accent}44`,
        }}
      >
        <span
          style={{
            fontSize: size * 0.36,
            fontWeight: 800,
            color: '#fff',
            letterSpacing: '-0.02em',
            fontFamily: "'DM Sans','Helvetica Neue',Helvetica,Arial,sans-serif",
          }}
        >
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
      width={size}
      height={size}
      style={{
        width: size,
        height: size,
        borderRadius: '50%',
        objectFit: 'cover',
        flexShrink: 0,
        border: `3px solid ${accent}`,
        boxShadow: `0 6px 24px ${accent}44`,
      }}
    />
  );
}

// ─── Main page ────────────────────────────────────────────────────────────────
export default function AuthorPage({ slug, onPostClick }: AuthorPageProps) {
  const { theme, mode } = useContext(ThemeContext);
  const isDark = mode === 'dark';

  // Resolve author from slug; fallback to first author
  const author = AUTHORS.find((a) => a.slug === slug?.toLowerCase()) ?? AUTHORS[0];
  // The other author (for the collaboration callout)
  const partner = AUTHORS.find((a) => a.slug !== author.slug) ?? AUTHORS[1];

  useSeoHead({ type: 'author', author: { name: author.name, slug: author.slug, bio: author.bio, avatar: author.avatar, tagline: author.tagline, linkedin: author.linkedin, facebook: author.facebook } });

  const [posts, setPosts] = useState<PostCard[]>([]);
  const [loading, setLoading] = useState(true);
  const [vw, setVw] = useState(typeof window !== 'undefined' ? window.innerWidth : 1200);
  const postsSourceSlug = author.slug === 'zain' ? 'zahid' : author.slug;

  const isMobile = vw < 640;
  const isTablet = vw >= 640 && vw < 1024;
  const FONT = "'DM Sans','Helvetica Neue',Helvetica,Arial,sans-serif";
  const GRID = isMobile ? '1fr' : isTablet ? '1fr 1fr' : 'repeat(3,1fr)';

  // Viewport tracking
  useEffect(() => {
    const fn = () => setVw(window.innerWidth);
    window.addEventListener('resize', fn, { passive: true });
    return () => window.removeEventListener('resize', fn);
  }, []);

  // Zain reviews the same articles Zahid writes, so mirror Zahid's feed on Zain's page.
  useEffect(() => {
    let alive = true;
    setLoading(true);
    setPosts([]);

    fetch(`/api/author/${postsSourceSlug}`)
      .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((d) => {
        if (alive) setPosts(Array.isArray(d?.posts) ? d.posts : []);
      })
      .catch(() => {
        if (alive) setPosts([]);
      })
      .finally(() => {
        if (alive) setLoading(false);
      });

    return () => {
      alive = false;
    };
  }, [postsSourceSlug]);

  // Helpers
  const FALLBACK_IMG =
    'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?q=80&w=800&auto=format&fit=crop';
  const getImg = (url?: string | null) => {
    const t = url?.trim();
    return !t || t.toLowerCase() === 'null' ? FALLBACK_IMG : t;
  };
  const onImgErr = (e: React.SyntheticEvent<HTMLImageElement>) => {
    e.currentTarget.onerror = null;
    e.currentTarget.src = FALLBACK_IMG;
  };
  const fmtDate = (dt: string) =>
    new Date(dt).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });

  const totalLikes = posts.reduce((s, p) => s + (p.likes ?? 0), 0);

  // ── Loading skeleton ────────────────────────────────────────────────────────
  if (loading) {
    return (
      <div
        style={{
          maxWidth: 1100,
          margin: '0 auto',
          fontFamily: FONT,
          padding: isMobile ? '32px 16px' : '48px 0',
        }}
      >
        {/* Hero skeleton */}
        <div
          style={{
            background: theme.whiteAlt,
            borderRadius: 28,
            padding: isMobile ? '28px 16px' : '44px 48px',
            marginBottom: 24,
            display: 'flex',
            gap: 28,
            alignItems: 'center',
          }}
        >
          <div
            style={{
              width: isMobile ? 72 : 100,
              height: isMobile ? 72 : 100,
              borderRadius: '50%',
              background: theme.grayBorder,
              flexShrink: 0,
              animation: 'pulse 1.5s ease-in-out infinite',
            }}
          />
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div
              style={{
                height: 24,
                width: '40%',
                borderRadius: 8,
                background: theme.grayBorder,
                animation: 'pulse 1.5s ease-in-out infinite',
              }}
            />
            <div
              style={{
                height: 14,
                width: '70%',
                borderRadius: 8,
                background: theme.grayBorder,
                animation: 'pulse 1.5s ease-in-out infinite 0.2s',
              }}
            />
            <div
              style={{
                height: 14,
                width: '55%',
                borderRadius: 8,
                background: theme.grayBorder,
                animation: 'pulse 1.5s ease-in-out infinite 0.4s',
              }}
            />
          </div>
        </div>
        {/* Grid skeleton */}
        <div style={{ display: 'grid', gridTemplateColumns: GRID, gap: 20 }}>
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              style={{
                height: 260,
                borderRadius: 20,
                background: theme.whiteAlt,
                animation: `pulse 1.5s ease-in-out infinite ${i * 0.15}s`,
              }}
            />
          ))}
        </div>
        <style>{`@keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.45} }`}</style>
      </div>
    );
  }

  // ── Page ────────────────────────────────────────────────────────────────────
  return (
    <div
      style={{
        maxWidth: 1100,
        margin: '0 auto',
        fontFamily: FONT,
        paddingBottom: isMobile ? 64 : 100,
      }}
    >

      {/* ── HERO CARD ─────────────────────────────────────────────────────────── */}
      <motion.section
        initial={{ opacity: 0, y: 28 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
        style={{
          background: isDark ? author.accentBgDark : author.accentBg,
          borderRadius: isMobile ? 0 : 32,
          padding: isMobile ? '32px 18px 24px' : '44px 48px',
          marginBottom: isMobile ? 0 : 20,
          border: `1px solid ${author.accent}22`,
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        {/* Decorative ring */}
        <div
          style={{
            position: 'absolute',
            top: -80,
            right: -80,
            width: 260,
            height: 260,
            borderRadius: '50%',
            border: `48px solid ${author.accent}12`,
            pointerEvents: 'none',
          }}
        />

        <div
          style={{
            display: 'flex',
            flexDirection: isMobile ? 'column' : 'row',
            alignItems: isMobile ? 'flex-start' : 'center',
            gap: isMobile ? 20 : 32,
            position: 'relative',
          }}
        >
          {/* Avatar */}
          <AuthorAvatar
            src={author.avatar}
            fallback={author.avatarFallback}
            accent={author.accent}
            size={isMobile ? 80 : 108}
          />

          {/* Info */}
          <div style={{ flex: 1 }}>
            {/* Role badge */}
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                background: `${author.accent}18`,
                border: `1px solid ${author.accent}44`,
                borderRadius: 100,
                padding: '4px 12px',
                marginBottom: 10,
              }}
            >
              <div
                style={{
                  width: 6,
                  height: 6,
                  borderRadius: '50%',
                  background: author.accent,
                }}
              />
              <span
                style={{
                  fontSize: 11,
                  fontWeight: 700,
                  color: author.accent,
                  letterSpacing: '0.08em',
                  textTransform: 'uppercase',
                  fontFamily: FONT,
                }}
              >
                {author.role}
              </span>
            </div>

            <h1
              style={{
                fontSize: isMobile ? 28 : 40,
                fontWeight: 800,
                color: theme.text,
                margin: '0 0 6px',
                letterSpacing: '-0.04em',
                lineHeight: 1.1,
                fontFamily: FONT,
              }}
            >
              {author.name}
            </h1>

            <p
              style={{
                fontSize: isMobile ? 13 : 14,
                color: author.accent,
                fontWeight: 700,
                margin: '0 0 14px',
                letterSpacing: '0.02em',
                fontFamily: FONT,
              }}
            >
              {author.tagline}
            </p>

            <p
              style={{
                fontSize: isMobile ? 14 : 16,
                color: theme.muted,
                lineHeight: 1.75,
                margin: '0 0 20px',
                maxWidth: 640,
                fontFamily: FONT,
              }}
            >
              {author.bio}
            </p>

            {/* Bottom row: social + stats */}
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 16,
              }}
            >
              {/* Social links */}
              <div style={{ display: 'flex', gap: 10 }}>
                {[
                  {
                    href: author.linkedin,
                    icon: <FaLinkedinIn size={14} />,
                    label: 'LinkedIn',
                  },
                  {
                    href: author.facebook,
                    icon: <FaFacebookF size={14} />,
                    label: 'Facebook',
                  },
                ].map(({ href, icon, label }) => (
                  <motion.a
                    key={label}
                    href={href}
                    target="_blank"
                    rel="noreferrer"
                    whileHover={{ scale: 1.08, y: -2 }}
                    whileTap={{ scale: 0.95 }}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6,
                      padding: '7px 14px',
                      borderRadius: 100,
                      background: theme.surface,
                      border: `1px solid ${theme.grayBorder}`,
                      color: theme.text,
                      textDecoration: 'none',
                      fontSize: 13,
                      fontWeight: 600,
                      fontFamily: FONT,
                      boxShadow: '0 2px 8px rgba(0,0,0,0.06)',
                    }}
                  >
                    {icon}
                    {!isMobile && label}
                  </motion.a>
                ))}
              </div>

              {/* Stats */}
              <div style={{ display: 'flex', gap: isMobile ? 16 : 28 }}>
                {[
                  { label: 'Articles', value: posts.length },
                  { label: 'Total Likes', value: totalLikes },
                ].map(({ label, value }) => (
                  <div key={label} style={{ textAlign: 'center' }}>
                    <p
                      style={{
                        fontSize: isMobile ? 26 : 36,
                        fontWeight: 800,
                        color: theme.text,
                        margin: 0,
                        letterSpacing: '-0.05em',
                        lineHeight: 1,
                        fontFamily: FONT,
                      }}
                    >
                      {value}
                    </p>
                    <p
                      style={{
                        fontSize: 10,
                        color: theme.muted,
                        fontWeight: 700,
                        margin: '3px 0 0',
                        textTransform: 'uppercase',
                        letterSpacing: '0.08em',
                        fontFamily: FONT,
                      }}
                    >
                      {label}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </motion.section>

      {/* ── COLLABORATION CALLOUT ─────────────────────────────────────────────── */}
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.38, delay: 0.18 }}
        onClick={() => (window.location.href = `/author/${partner.slug}`)}
        whileHover={isMobile ? undefined : { backgroundColor: theme.whiteAlt }}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: isMobile ? 12 : 16,
          background: theme.whiteSoft,
          borderRadius: isMobile ? 0 : 18,
          padding: isMobile ? '14px 18px' : '14px 28px',
          marginBottom: isMobile ? 0 : 32,
          border: `1px solid ${theme.grayBorder}`,
          cursor: 'pointer',
          transition: 'background 0.2s',
        }}
      >
        <AuthorAvatar
          src={partner.avatar}
          fallback={partner.avatarFallback}
          accent={partner.accent}
          size={isMobile ? 38 : 44}
        />
        <p
          style={{
            margin: 0,
            fontSize: isMobile ? 13 : 15,
            color: theme.muted,
            flex: 1,
            fontFamily: FONT,
            lineHeight: 1.5,
          }}
        >
          {author.role === 'Lead Writer' ? (
            <>
              Every article by{' '}
              <strong style={{ color: theme.text }}>{author.name}</strong> is technically
              reviewed by{' '}
              <a
                href={`/author/${partner.slug}`}
                onClick={(e) => e.stopPropagation()}
                style={{
                  color: author.accent,
                  fontWeight: 700,
                  textDecoration: 'none',
                }}
              >
                {partner.name}
              </a>{' '}
              before publication.
            </>
          ) : (
            <>
              {author.name} technically reviews every post written by{' '}
              <a
                href={`/author/${partner.slug}`}
                onClick={(e) => e.stopPropagation()}
                style={{
                  color: author.accent,
                  fontWeight: 700,
                  textDecoration: 'none',
                }}
              >
                {partner.name}
              </a>{' '}
              for accuracy and depth.
            </>
          )}
        </p>
        <span
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 4,
            fontSize: 13,
            color: author.accent,
            fontWeight: 700,
            whiteSpace: 'nowrap',
            fontFamily: FONT,
          }}
        >
          View <ArrowUpRight size={13} />
        </span>
      </motion.div>

      {/* ── POSTS GRID ────────────────────────────────────────────────────────── */}
      <div style={{ padding: isMobile ? '24px 18px 0' : '0' }}>
        {/* Section heading */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            marginBottom: isMobile ? 20 : 28,
          }}
        >
          <div
            style={{
              width: 38,
              height: 38,
              borderRadius: 10,
              background: isDark ? author.accentBgDark : author.accentBg,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              border: `1px solid ${author.accent}33`,
            }}
          >
            <BookOpen size={18} color={author.accent} />
          </div>
          <h2
            style={{
              fontSize: isMobile ? 20 : 26,
              fontWeight: 800,
              color: theme.text,
              margin: 0,
              letterSpacing: '-0.03em',
              fontFamily: FONT,
            }}
          >
            {posts.length > 0
              ? `${posts.length} Article${posts.length !== 1 ? 's' : ''} by ${author.name}`
              : `No Articles Yet`}
          </h2>
        </div>

        {/* Empty state */}
        {posts.length === 0 ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            style={{
              textAlign: 'center',
              padding: isMobile ? '48px 20px' : '80px 40px',
              background: theme.whiteAlt,
              borderRadius: 24,
              border: `2px dashed ${theme.grayBorder}`,
            }}
          >
            <BookOpen
              size={44}
              style={{ color: theme.grayBorderDarker, marginBottom: 16 }}
            />
            <p
              style={{
                color: theme.muted,
                fontSize: 16,
                fontFamily: FONT,
                margin: 0,
              }}
            >
              No posts attributed to{' '}
              <strong style={{ color: theme.text }}>{author.name}</strong> yet.
            </p>
          </motion.div>
        ) : (
          /* Post cards */
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: GRID,
              gap: isMobile ? 14 : 24,
            }}
          >
            {posts.map((post, idx) => (
              <motion.article
                key={post.id}
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.35,
                  delay: Math.min(idx * 0.05, 0.5),
                }}
                whileHover={{ y: -5 }}
                onClick={() => onPostClick?.(post.id, post.slug)}
                style={{
                  cursor: 'pointer',
                  background: theme.surface,
                  borderRadius: 20,
                  overflow: 'hidden',
                  border: `1px solid ${theme.grayBorder}`,
                  boxShadow: '0 2px 12px rgba(0,0,0,0.04)',
                  display: 'flex',
                  flexDirection: 'column',
                  transition: 'box-shadow 0.25s',
                }}
              >
                {/* Cover image */}
                <div
                  style={{
                    position: 'relative',
                    aspectRatio: '16/10',
                    overflow: 'hidden',
                    background: theme.whiteAlt,
                    flexShrink: 0,
                  }}
                >
                  <img
                    src={getImg(post.image_url)}
                    alt={post.topic}
                    onError={onImgErr}
                    width="800"
                    height="500"
                    style={{
                      width: '100%',
                      height: '100%',
                      objectFit: 'cover',
                      transition: 'transform 0.5s ease',
                    }}
                    onMouseEnter={(e) =>
                      (e.currentTarget.style.transform = 'scale(1.06)')
                    }
                    onMouseLeave={(e) =>
                      (e.currentTarget.style.transform = 'scale(1)')
                    }
                  />

                  {/* Category chips */}
                  {post.category && (
                    <div
                      style={{
                        position: 'absolute',
                        top: 10,
                        left: 10,
                        display: 'flex',
                        flexWrap: 'wrap',
                        gap: 5,
                      }}
                    >
                      {post.category
                        .split(',')
                        .slice(0, 2)
                        .map((cat, ci) => (
                          <span
                            key={ci}
                            style={{
                              background: 'rgba(0,0,0,0.54)',
                              backdropFilter: 'blur(4px)',
                              padding: '3px 9px',
                              borderRadius: 100,
                              fontSize: 9,
                              fontWeight: 700,
                              color: '#fff',
                              letterSpacing: '0.06em',
                              textTransform: 'uppercase',
                              fontFamily: FONT,
                            }}
                          >
                            {cat.trim()}
                          </span>
                        ))}
                    </div>
                  )}

                  {/* Like count */}
                  {(post.likes ?? 0) > 0 && (
                    <div
                      style={{
                        position: 'absolute',
                        bottom: 10,
                        right: 10,
                        display: 'flex',
                        alignItems: 'center',
                        gap: 4,
                        background: 'rgba(0,0,0,0.54)',
                        backdropFilter: 'blur(4px)',
                        padding: '3px 9px',
                        borderRadius: 100,
                        fontSize: 11,
                        color: '#fff',
                        fontWeight: 700,
                        fontFamily: FONT,
                      }}
                    >
                      <Heart size={10} fill="#FF2D55" stroke="none" />
                      {post.likes}
                    </div>
                  )}
                </div>

                {/* Card body */}
                <div
                  style={{
                    padding: isMobile ? '14px 14px 16px' : '16px 18px 20px',
                    flex: 1,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 8,
                  }}
                >
                  <h3
                    style={{
                      fontSize: isMobile ? 15 : 17,
                      fontWeight: 700,
                      lineHeight: 1.35,
                      margin: 0,
                      color: theme.text,
                      letterSpacing: '-0.02em',
                      fontFamily: FONT,
                      display: '-webkit-box',
                      WebkitLineClamp: 2,
                      WebkitBoxOrient: 'vertical',
                      overflow: 'hidden',
                      flex: 1,
                    }}
                  >
                    {post.topic}
                  </h3>

                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 7,
                    }}
                  >
                    <AuthorAvatar
                      src={author.avatar}
                      fallback={author.avatarFallback}
                      accent={author.accent}
                      size={20}
                    />
                    <span
                      style={{
                        fontSize: 11,
                        color: theme.muted,
                        fontWeight: 600,
                        fontFamily: FONT,
                      }}
                    >
                      {author.name} · {fmtDate(post.created_at)}
                    </span>
                  </div>

                  {post.excerpt && (
                    <p
                      style={{
                        fontSize: 13,
                        color: theme.muted,
                        lineHeight: 1.65,
                        margin: 0,
                        fontFamily: FONT,
                        display: '-webkit-box',
                        WebkitLineClamp: 2,
                        WebkitBoxOrient: 'vertical',
                        overflow: 'hidden',
                      }}
                    >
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
