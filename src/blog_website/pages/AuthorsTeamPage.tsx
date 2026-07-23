/**
 * AuthorsTeamPage.tsx
 * Route: /authors
 *
 * Shows both Zain and Zahid on one page.
 * Each card shows their photo/monogram, role, bio, post count, total likes.
 * Clicking "View Posts" navigates to /author/:slug (individual page).
 *
 * Color scheme: App.tsx brand tokens
 *   primary  #E8391D
 *   text     #111111
 *   muted    #555555
 */
import React, { useContext, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { FaLinkedinIn, FaFacebookF } from 'react-icons/fa';
import { PenLine, ShieldCheck, BookOpen, Heart, Users } from 'lucide-react';
import { ThemeContext } from '../App';
import { useSeoHead } from '../hooks/useSeoHead';

// ── Shared author definitions ─────────────────────────────────────────────────
// These mirror Ai.ts AUTHORS and AuthorPage.tsx AUTHORS exactly.
export const AUTHORS = [
  {
    id: 0,
    name: 'Zain',
    role: 'Technical Reviewer',
    slug: 'zain',
    avatar: '/images/authors/zain.jpg',
    avatarFallback: 'Z',
    bio: "Zain is a digital strategist and technical lead at Blogistan, specialising in SEO architecture, AI-driven content systems, and web performance. He reviews every post for factual precision and technical depth — ensuring every article meets Google's 2026 E-E-A-T standards.",
    tagline: 'SEO Architecture · AI Systems · Technical Accuracy',
    linkedin: 'https://www.linkedin.com/in/zain-mustafa-zahid-440198251',
    facebook: 'https://www.facebook.com/profile.php?id=61575472993394',
    accent: '#E8391D',
    accentBg: '#FFF5F0',
    accentShadow: 'rgba(232,57,29,0.18)',
  },
  {
    id: 1,
    name: 'Zahid',
    role: 'Writer',
    slug: 'zahid',
    avatar: '/images/authors/zahid.jpg',
    avatarFallback: 'ZA',
    bio: 'Zahid is the lead content creator at Blogistan, crafting in-depth, research-backed articles across technology, business, education, and culture. His writing blends journalistic rigour with accessible storytelling — producing posts that rank, engage, and inform.',
    tagline: 'Tech · Business · Education · Culture',
    linkedin: 'https://www.linkedin.com/in/zain-mustafa-zahid-440198251',
    facebook: 'https://www.facebook.com/profile.php?id=61575472993394',
    accent: '#0F766E',
    accentBg: '#E6FFFB',
    accentShadow: 'rgba(15,118,110,0.18)',
  },
] as const;

// ── Avatar with monogram fallback ─────────────────────────────────────────────
function AuthorAvatar({ src, fallback, accent, size }: {
  src: string; fallback: string; accent: string; size: number;
}) {
  const [failed, setFailed] = useState(false);
  const FONT = "'DM Sans','Helvetica Neue',Helvetica,Arial,sans-serif";
  if (failed || !src) {
    return (
      <div style={{
        width: size, height: size, borderRadius: '50%',
        background: accent, flexShrink: 0,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        boxShadow: `0 8px 32px ${accent}44`,
        border: '4px solid rgba(255,255,255,0.6)',
      }}>
        <span style={{
          fontSize: size * 0.36, fontWeight: 800, color: '#fff',
          letterSpacing: '-0.02em', fontFamily: FONT,
        }}>
          {fallback}
        </span>
      </div>
    );
  }
  return (
    <img
      src={src} alt={fallback}
      onError={() => setFailed(true)}
      width={size}
      height={size}
      style={{
        width: size, height: size, borderRadius: '50%',
        objectFit: 'cover', flexShrink: 0,
        border: `4px solid ${accent}`,
        boxShadow: `0 8px 32px ${accent}44`,
      }}
    />
  );
}

// ── Props ─────────────────────────────────────────────────────────────────────
export interface AuthorsTeamPageProps {
  /** Navigate to individual author page */
  onAuthorClick: (slug: string) => void;
  /** Navigate to a blog post */
  onPostClick?: (id: number, slug?: string) => void;
}

type AuthorStats = { postCount: number; totalLikes: number; recentPosts: RecentPost[] };
type RecentPost = { id: number; slug?: string; topic: string; image_url?: string | null; created_at: string; likes?: number };

export default function AuthorsTeamPage({ onAuthorClick, onPostClick }: AuthorsTeamPageProps) {
  const { theme } = useContext(ThemeContext);
  useSeoHead({ type: 'static', title: 'Meet the Authors — Blogistan', description: 'Meet Zain and Zahid, the authors behind Blogistan. Every post is written by Zahid and technically reviewed by Zain.', url: '/authors' });
  const FONT = "'DM Sans','Helvetica Neue',Helvetica,Arial,sans-serif";

  const [vw, setVw] = useState(typeof window !== 'undefined' ? window.innerWidth : 1200);
  const isMobile = vw < 640;
  const isTablet = vw >= 640 && vw < 1024;

  // Stats per author — loaded from /api/author/:slug
  const [stats, setStats] = useState<Record<string, AuthorStats>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fn = () => setVw(window.innerWidth);
    window.addEventListener('resize', fn, { passive: true });
    return () => window.removeEventListener('resize', fn);
  }, []);

  useEffect(() => {
    let alive = true;
    const load = async () => {
      setLoading(true);
      const results: Record<string, AuthorStats> = {};
      await Promise.all(
        AUTHORS.map(async (a) => {
          try {
            const res = await fetch(`/api/author/${a.slug}`);
            if (!res.ok) return;
            const data = await res.json();
            const posts: any[] = Array.isArray(data?.posts) ? data.posts : [];
            results[a.slug] = {
              postCount: posts.length,
              totalLikes: posts.reduce((s, p) => s + (p.likes ?? 0), 0),
              recentPosts: posts.slice(0, 3).map(p => ({
                id: p.id, slug: p.slug, topic: p.topic,
                image_url: p.image_url, created_at: p.created_at, likes: p.likes,
              })),
            };
          } catch { /* ignore */ }
        })
      );
      if (alive) {
        // Since all posts are written by Zahid and reviewed by Zain,
        // mirror Zahid's stats onto Zain so both cards show the same numbers.
        if (results['zahid'] && !results['zain']) {
          results['zain'] = { ...results['zahid'], recentPosts: results['zahid'].recentPosts };
        } else if (results['zahid'] && results['zain']) {
          results['zain'] = {
            postCount: results['zahid'].postCount,
            totalLikes: results['zahid'].totalLikes,
            recentPosts: results['zahid'].recentPosts,
          };
        }
        setStats(results); setLoading(false);
      }
    };
    load();
    return () => { alive = false; };
  }, []);

  const FALLBACK_IMG = 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?q=80&w=600&auto=format&fit=crop';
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

  return (
    <div style={{ maxWidth: 1100, margin: '0 auto', padding: isMobile ? '32px 16px 72px' : '56px 0 100px', fontFamily: FONT }}>

      {/* ── PAGE HEADER ──────────────────────────────────────────────────────── */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45 }}
        style={{ textAlign: 'center', marginBottom: isMobile ? 40 : 64 }}
      >
        <div style={{
          display: 'inline-flex', alignItems: 'center', gap: 8,
          background: '#FFF5F0', borderRadius: 100,
          padding: '6px 16px', marginBottom: 18,
        }}>
          <Users size={14} color="#E8391D" />
          <span style={{ fontSize: 11, fontWeight: 700, color: '#E8391D', letterSpacing: '0.08em', textTransform: 'uppercase' }}>
            Blogistan
          </span>
        </div>

        <h1 style={{
          fontSize: isMobile ? 32 : 52,
          fontWeight: 800, color: theme.text,
          letterSpacing: '-0.04em', lineHeight: 1.1,
          margin: '0 0 16px', fontFamily: FONT,
        }}>
          Meet the Authors
        </h1>

        <p style={{
          fontSize: isMobile ? 15 : 18,
          color: theme.muted, lineHeight: 1.7,
          maxWidth: 520, margin: '0 auto',
          fontFamily: FONT,
        }}>
          Every post on Blogistan is written by Zahid and technically reviewed
          by Zain — two specialists ensuring each article is accurate,
          well-structured, and SEO-ready.
        </p>
      </motion.div>

      {/* ── HOW IT WORKS STRIP ───────────────────────────────────────────────── */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.12 }}
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: isMobile ? 8 : 16,
          flexWrap: 'wrap',
          background: theme.whiteAlt,
          borderRadius: 20,
          padding: isMobile ? '18px 16px' : '20px 36px',
          marginBottom: isMobile ? 36 : 56,
          border: `1px solid ${theme.grayBorder}`,
        }}
      >
        {[
          { icon: <PenLine size={15} color="#0F766E" />, bg: '#E6FFFB', label: 'Zahid writes the article' },
          { icon: <span style={{ fontSize: 13, color: theme.muted }}>→</span>, bg: 'transparent', label: '' },
          { icon: <ShieldCheck size={15} color="#E8391D" />, bg: '#FFF5F0', label: 'Zain reviews for accuracy' },
          { icon: <span style={{ fontSize: 13, color: theme.muted }}>→</span>, bg: 'transparent', label: '' },
          { icon: <BookOpen size={15} color="#3B82F6" />, bg: '#F0F4FF', label: 'Published on Blogistan' },
        ].map((item, i) =>
          item.label ? (
            <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <div style={{
                width: 32, height: 32, borderRadius: 8,
                background: item.bg,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                flexShrink: 0,
              }}>
                {item.icon}
              </div>
              <span style={{ fontSize: isMobile ? 12 : 13, color: theme.muted, fontWeight: 600, whiteSpace: 'nowrap' }}>
                {item.label}
              </span>
            </div>
          ) : (
            <span key={i} style={{ color: theme.grayBorderDarker, fontSize: 18 }}>→</span>
          )
        )}
      </motion.div>

      {/* ── AUTHOR CARDS ─────────────────────────────────────────────────────── */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr',
        gap: isMobile ? 24 : 32,
        marginBottom: isMobile ? 48 : 72,
      }}>
        {AUTHORS.map((author, idx) => {
          const authorStats = stats[author.slug];
          return (
            <motion.div
              key={author.slug}
              initial={{ opacity: 0, y: 28 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: idx * 0.1 }}
              style={{
                background: theme.surface,
                borderRadius: 28,
                border: `1px solid ${theme.grayBorder}`,
                overflow: 'hidden',
                boxShadow: '0 4px 24px rgba(0,0,0,0.04)',
              }}
            >
              {/* Coloured top bar */}
              <div style={{
                height: 6,
                background: author.accent,
              }} />

              <div style={{ padding: isMobile ? '24px 20px' : '32px 32px 28px' }}>

                {/* Avatar + name row */}
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: 18, marginBottom: 22 }}>
                  <div style={{ position: 'relative', flexShrink: 0 }}>
                    <AuthorAvatar
                      src={author.avatar}
                      fallback={author.avatarFallback}
                      accent={author.accent}
                      size={isMobile ? 72 : 90}
                    />
                    <span style={{
                      position: 'absolute', bottom: 1, right: 1,
                      width: isMobile ? 22 : 26, height: isMobile ? 22 : 26,
                      borderRadius: '50%', background: author.accent,
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      border: `2px solid ${theme.surface}`,
                    }}>
                      {author.role === 'Writer'
                        ? <PenLine size={isMobile ? 10 : 12} color="#fff" />
                        : <ShieldCheck size={isMobile ? 10 : 12} color="#fff" />}
                    </span>
                  </div>

                  <div style={{ flex: 1, paddingTop: 2 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 4 }}>
                      <h2 style={{
                        fontSize: isMobile ? 22 : 28, fontWeight: 800,
                        color: theme.text, margin: 0, letterSpacing: '-0.03em',
                        fontFamily: FONT,
                      }}>
                        {author.name}
                      </h2>
                      <span style={{
                        fontSize: 9, fontWeight: 700, color: author.accent,
                        background: author.accentBg, padding: '3px 9px',
                        borderRadius: 100, letterSpacing: '0.08em',
                        textTransform: 'uppercase', whiteSpace: 'nowrap',
                      }}>
                        {author.role}
                      </span>
                    </div>
                    <p style={{ fontSize: 11, color: theme.muted, fontWeight: 600, margin: 0, letterSpacing: '0.04em', textTransform: 'uppercase' }}>
                      {author.tagline}
                    </p>
                  </div>
                </div>

                {/* Bio */}
                <p style={{
                  fontSize: isMobile ? 13 : 14, color: theme.muted,
                  lineHeight: 1.75, marginBottom: 22,
                  fontFamily: FONT,
                }}>
                  {author.bio}
                </p>

                {/* Stats row */}
                <div style={{
                  display: 'flex', gap: 12, marginBottom: 22,
                }}>
                  {[
                    { label: 'Articles', val: loading ? '–' : (authorStats?.postCount ?? 0) },
                    { label: 'Likes', val: loading ? '–' : (authorStats?.totalLikes ?? 0) },
                  ].map(({ label, val }) => (
                    <div key={label} style={{
                      flex: 1, background: theme.whiteAlt,
                      borderRadius: 14, padding: '12px 16px',
                      border: `1px solid ${theme.grayBorder}`,
                      textAlign: 'center',
                    }}>
                      <p style={{
                        fontSize: isMobile ? 22 : 28, fontWeight: 800,
                        color: theme.text, margin: 0, letterSpacing: '-0.04em',
                        fontFamily: FONT, lineHeight: 1,
                      }}>
                        {val}
                      </p>
                      <p style={{ fontSize: 10, color: theme.muted, fontWeight: 700, margin: '4px 0 0', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                        {label}
                      </p>
                    </div>
                  ))}
                </div>

                {/* Social links */}
                <div style={{ display: 'flex', gap: 8, marginBottom: 22 }}>
                  {[
                    { href: author.linkedin, bg: '#0A66C2', icon: <FaLinkedinIn size={12}/>, label: 'LinkedIn' },
                    { href: author.facebook, bg: '#1877F2', icon: <FaFacebookF size={12}/>, label: 'Facebook' },
                  ].map(s => (
                    <a key={s.label} href={s.href} target="_blank" rel="noreferrer"
                      onClick={e => e.stopPropagation()}
                      style={{
                        display: 'inline-flex', alignItems: 'center', gap: 6,
                        padding: '8px 14px', borderRadius: 100,
                        background: s.bg, color: '#fff',
                        fontSize: 12, fontWeight: 700,
                        textDecoration: 'none', fontFamily: FONT,
                      }}
                    >
                      {s.icon} {s.label}
                    </a>
                  ))}
                </div>


              </div>
            </motion.div>
          );
        })}
      </div>

      {/* ── COMBINED RECENT POSTS ────────────────────────────────────────────── */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.25 }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: isMobile ? 20 : 28 }}>
          <div style={{
            width: 38, height: 38, borderRadius: 10,
            background: '#FFF5F0',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <BookOpen size={18} color="#E8391D" />
          </div>
          <h2 style={{
            fontSize: isMobile ? 20 : 26, fontWeight: 800,
            color: theme.text, margin: 0,
            letterSpacing: '-0.03em', fontFamily: FONT,
          }}>
            Recent Posts from the Team
          </h2>
        </div>

        {loading ? (
          <div style={{
            textAlign: 'center', padding: '48px 20px',
            background: theme.whiteAlt, borderRadius: 20,
            border: `1px solid ${theme.grayBorder}`,
          }}>
            <div style={{
              width: 36, height: 36, borderRadius: '50%',
              border: `3px solid ${theme.grayBorder}`,
              borderTopColor: '#E8391D',
              animation: 'spin 0.8s linear infinite',
              margin: '0 auto 12px',
            }} />
            <p style={{ color: theme.muted, fontSize: 14, fontFamily: FONT }}>Loading posts…</p>
            <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
          </div>
        ) : (
          (() => {
            // Merge recent posts from both authors, interleaved, deduplicated by id
            const allRecent: (RecentPost & { authorSlug: string; authorAccent: string; authorName: string })[] = [];
            AUTHORS.forEach(a => {
              (stats[a.slug]?.recentPosts ?? []).forEach(p => {
                if (!allRecent.find(x => x.id === p.id)) {
                  allRecent.push({ ...p, authorSlug: a.slug, authorAccent: a.accent, authorName: a.name });
                }
              });
            });
            // Sort by date desc
            allRecent.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
            const visible = allRecent.slice(0, 6);

            if (visible.length === 0) {
              return (
                <div style={{
                  textAlign: 'center', padding: '48px 20px',
                  background: theme.whiteAlt, borderRadius: 20,
                  border: `2px dashed ${theme.grayBorder}`,
                }}>
                  <BookOpen size={40} style={{ color: theme.grayBorderDarker, marginBottom: 12 }} />
                  <p style={{ color: theme.muted, fontSize: 15, fontFamily: FONT }}>No posts yet.</p>
                </div>
              );
            }

            return (
              <div style={{
                display: 'grid',
                gridTemplateColumns: isMobile ? '1fr' : isTablet ? '1fr 1fr' : 'repeat(3,1fr)',
                gap: isMobile ? 16 : 24,
              }}>
                {visible.map((post, idx) => (
                  <motion.article
                    key={post.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3, delay: idx * 0.05 }}
                    whileHover={{ y: -5 }}
                    onClick={() => onPostClick?.(post.id, post.slug)}
                    style={{
                      cursor: onPostClick ? 'pointer' : 'default',
                      background: theme.surface,
                      borderRadius: 18,
                      overflow: 'hidden',
                      border: `1px solid ${theme.grayBorder}`,
                      boxShadow: '0 2px 12px rgba(0,0,0,0.04)',
                    }}
                  >
                    {/* Cover image */}
                    <div style={{ position: 'relative', aspectRatio: '16/10', overflow: 'hidden', background: theme.whiteAlt }}>
                      <img
                        src={getImg(post.image_url)} alt={post.topic}
                        width="800"
                        height="500"
                        style={{ width: '100%', height: '100%', objectFit: 'cover', transition: 'transform 0.4s ease' }}
                        onError={onImgErr}
                        onMouseEnter={e => (e.currentTarget.style.transform = 'scale(1.05)')}
                        onMouseLeave={e => (e.currentTarget.style.transform = 'scale(1)')}
                      />
                      {/* Author pill on image */}
                      <div style={{
                        position: 'absolute', bottom: 10, left: 10,
                        background: 'rgba(0,0,0,0.55)', backdropFilter: 'blur(4px)',
                        padding: '3px 10px', borderRadius: 100,
                        display: 'flex', alignItems: 'center', gap: 5,
                      }}>
                        <div style={{
                          width: 14, height: 14, borderRadius: '50%',
                          background: post.authorAccent,
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                          fontSize: 7, color: '#fff', fontWeight: 800, fontFamily: FONT,
                        }}>
                          {post.authorName[0]}
                        </div>
                        <span style={{ fontSize: 10, color: '#fff', fontWeight: 600, fontFamily: FONT }}>
                          {post.authorName}
                        </span>
                      </div>
                      {/* Likes */}
                      {(post.likes ?? 0) > 0 && (
                        <div style={{
                          position: 'absolute', bottom: 10, right: 10,
                          display: 'flex', alignItems: 'center', gap: 4,
                          background: 'rgba(0,0,0,0.55)', backdropFilter: 'blur(4px)',
                          padding: '3px 8px', borderRadius: 100,
                          fontSize: 10, color: '#fff', fontWeight: 700, fontFamily: FONT,
                        }}>
                          <Heart size={9} fill="#FF2D55" stroke="none" />
                          {post.likes}
                        </div>
                      )}
                    </div>

                    {/* Body */}
                    <div style={{ padding: isMobile ? '12px 14px 14px' : '14px 18px 18px' }}>
                      <h3 style={{
                        fontSize: isMobile ? 13 : 15, fontWeight: 700,
                        lineHeight: 1.35, color: theme.text,
                        letterSpacing: '-0.01em', margin: '0 0 6px',
                        fontFamily: FONT,
                        display: '-webkit-box', WebkitLineClamp: 2,
                        WebkitBoxOrient: 'vertical', overflow: 'hidden',
                      }}>
                        {post.topic}
                      </h3>
                      <p style={{ fontSize: 11, color: theme.muted, margin: 0, fontWeight: 500, fontFamily: FONT }}>
                        {fmtDate(post.created_at)}
                      </p>
                    </div>
                  </motion.article>
                ))}
              </div>
            );
          })()
        )}
      </motion.div>
    </div>
  );
}