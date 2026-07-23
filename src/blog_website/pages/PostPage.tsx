import React, { useContext, useEffect, useRef, useState } from 'react';
import Markdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { motion, AnimatePresence } from 'framer-motion';
import { FileWarning } from 'lucide-react';
import { FaLinkedinIn, FaFacebookF } from 'react-icons/fa';
import { IoHeartOutline, IoHeart, IoShareOutline } from 'react-icons/io5';
import { ThemeContext } from '../App';
import AdPlaceholder from '../components/AdPlaceholder';
import LottieLoader from '../components/LottieLoader';
import { useSeoHead } from '../hooks/useSeoHead';
// ── Author data ────────────────────────────────────────────────────────────────
const AUTHORS = [
  {
    id: 0,
    name: 'Zain',
    role: 'Technical Reviewer',
    slug: 'zain',
    bio: "Zain is a digital strategist and technical lead at ForMe AI, specialising in SEO architecture, AI-driven content systems, and web performance.",
    linkedin: 'https://www.linkedin.com/in/zain-mustafa-zahid-440198251',
    facebook: 'https://www.facebook.com/profile.php?id=61575472993394',
    avatar: '/images/favicon.png',
  },
  {
    id: 1,
    name: 'Zahid',
    role: 'Writer',
    slug: 'zahid',
    bio: "Zahid is the lead content creator at ForMe AI, crafting research-backed articles across technology, business, education, and culture.",
    linkedin: 'https://www.linkedin.com/in/zain-mustafa-zahid-440198251',
    facebook: 'https://www.facebook.com/profile.php?id=61575472993394',
    avatar: '/images/favicon.png',
  },
] as const;

export type BlogRow = {
  id: number;
  slug?: string;
  topic: string;
  content: string;
  seo_data: string;
  category?: string;
  image_url?: string | null;
  sources_json?: string | null;
  created_at: string;
  likes?: number;
  excerpt?: string;
  /** 0 = Zain (Technical Reviewer), 1 = Zahid (Writer). NULL treated as 1. */
  author_id?: number | null;
};

export interface PostPageProps {
  postId: number | string;
  onPostClick?: (id: number, slug?: string) => void;
}
export default function PostPage({ postId, onPostClick }: PostPageProps) {
  const { theme } = useContext(ThemeContext);
  const [post, setPost] = useState<BlogRow | null>(null);
  const [latestPosts, setLatestPosts] = useState<BlogRow[]>([]);
  const [relatedArticles, setRelatedArticles] = useState<BlogRow[]>([]);
  const [readNextBlogs, setReadNextBlogs] = useState<BlogRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeFeaturedIndex, setActiveFeaturedIndex] = useState(0);
  const [viewportWidth, setViewportWidth] = useState(typeof window !== 'undefined' ? window.innerWidth : 1200);
  const [liked, setLiked] = useState(false);
  const [likeBurstKey, setLikeBurstKey] = useState(0);
  const [likeCount, setLikeCount] = useState(0);
  const [showFullContent, setShowFullContent] = useState(false);
  const likeAudioRef = useRef<HTMLAudioElement | null>(null);
  const [shareNotice, setShareNotice] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Responsive breakpoints
  const isMobile = viewportWidth < 768;
  const isTablet = viewportWidth >= 768 && viewportWidth < 1024;
  // Inside your PostPage component
useSeoHead(post ? { type: 'post', post } : null);
  useEffect(() => {
    const handleResize = () => setViewportWidth(window.innerWidth);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const fallbackImage = "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?q=80&w=2564&auto=format&fit=crop";
  const getImageSrc = (url?: string | null) => {
    if (!url || typeof url !== 'string') return fallbackImage;
    const trimmed = url.trim();
    if (!trimmed || trimmed.toLowerCase() === 'null' || trimmed.toLowerCase() === 'undefined') return fallbackImage;
    try {
      new URL(trimmed, window.location.origin);
    } catch {
      return fallbackImage;
    }
    return trimmed;
  };
  const handleImageError = (e: React.SyntheticEvent<HTMLImageElement, Event>) => {
    e.currentTarget.onerror = null;
    e.currentTarget.src = fallbackImage;
  };

  const playLikeSound = () => {
    try {
      if (!likeAudioRef.current) {
        likeAudioRef.current = new Audio('/sounds/like-click.ogg');
        likeAudioRef.current.volume = 0.35;
      }
      likeAudioRef.current.currentTime = 0;
      const play = likeAudioRef.current.play();
      if (play && typeof play.catch === 'function') {
        play.catch(() => {
          /* ignore autoplay restrictions */
        });
      }
    } catch {
      // No-op if audio is blocked or unavailable
    }
  };

  const applyHardBreaksOutsideCode = (value: string) => {
    const parts = value.split(/```/);
    const withBreaks = parts.map((part, index) => {
      if (index % 2 === 1) return part;
      return part.replace(/([^\n])\n(?!\n)/g, '$1  \n');
    });
    return withBreaks.join('```');
  };

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    setShowFullContent(false);

    const fetchPostData = async () => {
      try {
        let data: any = null;
        
        // Use injected SSR data to prevent waterfall
        // @ts-ignore
        if (window.__INITIAL_POST_BUNDLE__ && window.__INITIAL_POST_BUNDLE__.post.slug === postId) {
          // @ts-ignore
          data = window.__INITIAL_POST_BUNDLE__;
        } else {
          const res = await fetch(`/api/blogs/${postId}/bundle?lists=card`);
          if (!res.ok) throw new Error(`Failed to load blog bundle: ${res.status}`);
          data = await res.json();
        }

        const matchedPost = data?.post || null;
        const latest = Array.isArray(data?.latest) ? data.latest : [];
        const related = Array.isArray(data?.related) ? data.related : [];
        const readNext = Array.isArray(data?.readNext) ? data.readNext : [];

        if (mounted) {
          setLatestPosts(latest);
          setRelatedArticles(related);
          setReadNextBlogs(readNext);
          setPost(matchedPost || null);
          setLikeCount(matchedPost?.likes ?? 0);

          // Redirect to slug-based URL if currently using numeric ID
          if (matchedPost?.slug && !isNaN(Number(postId))) {
            const newUrl = `/post/${matchedPost.slug}`;
            window.history.replaceState({}, '', newUrl);
          }
        }
      } catch (e) {
        console.error('Fetch error:', e);
        if (mounted) {
          setLatestPosts([]);
          setRelatedArticles([]);
          setReadNextBlogs([]);
          setPost(null);
        }
      } finally {
        if (mounted) setLoading(false);
      }
    };

    fetchPostData();
    return () => { mounted = false; };
  }, [postId]);

  useEffect(() => {
    const featuredCount = latestPosts.slice(0, 3).length;
    if (featuredCount === 0) return;
    const timer = setInterval(() => {
      setActiveFeaturedIndex((prev) => (prev + 1) % featuredCount);
    }, 4000);
    return () => clearInterval(timer);
  }, [latestPosts]);

  const pushShareNotice = (type: 'success' | 'error', message: string) => {
    setShareNotice({ type, message });
    window.setTimeout(() => setShareNotice(null), 2600);
  };

  const copyToClipboard = async (text: string) => {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return;
    }
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', 'true');
    textarea.style.position = 'fixed';
    textarea.style.left = '-9999px';
    document.body.appendChild(textarea);
    textarea.select();
    document.execCommand('copy');
    document.body.removeChild(textarea);
  };

  const handleShare = async () => {
    if (!post) return;
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({
          title: post.topic,
          text: post.topic,
          url,
        });
        return;
      } catch (err: any) {
        if (err?.name === 'AbortError') return;
      }
    }
    try {
      await copyToClipboard(url);
      pushShareNotice('success', 'Link copied to clipboard.');
    } catch {
      pushShareNotice('error', 'Unable to copy link. Please copy manually.');
    }
  };
  if (loading) {
    return <LottieLoader kind="default" size={500} />;
  }

  const getSources = (row: BlogRow | null) => {
    if (!row?.sources_json) return [];
    try {
      const parsed = JSON.parse(row.sources_json);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  };

  const normalizeSourceUrls = (sources: string[]) => {
    const cleaned = sources
      .map((s) => String(s || '').trim())
      .filter((s) => s && /^https?:\/\//i.test(s));
    return Array.from(new Set(cleaned));
  };

  const stripSourceSection = (content?: string) => {
    if (!content) return '';
    const match = content.match(/(^|\n)#{1,6}\s*Source[s]?\b[\s\S]*$/i);
    if (!match) return content;
    return content.slice(0, match.index).trim();
  };

  const extractUrlsFromText = (text?: string) => {
    if (!text) return [];
    const matches = text.match(/https?:\/\/[^\s)\]]+/g) || [];
    return normalizeSourceUrls(matches);
  };

  const getPreviewContent = (content?: string) => {
    if (!content) return '';
    const parts = content.split(/\n\s*\n+/);
    if (parts.length > 2) return parts.slice(0, 2).join('\n\n');
    const words = content.split(/\s+/);
    if (words.length <= 120) return content;
    return words.slice(0, 120).join(' ') + '...';
  };

  const featured = latestPosts.slice(0, 3);

  const postSources = normalizeSourceUrls([
    ...getSources(post),
    ...extractUrlsFromText(post?.content),
  ]);
  const showSourcesBlock = postSources.length > 0;
  const cleanedContent = stripSourceSection(post?.content || '');
  const previewContent = getPreviewContent(cleanedContent);

  // Helper to get first 12 words for description
  const getExcerpt = (content: string, wordCount: number = 12) => {
    if (!content) return '';
    const words = content.split(/\s+/);
    if (words.length <= wordCount) return words.join(' ');
    return words.slice(0, wordCount).join(' ') + '...';
  };

  return (
    <>
    <AnimatePresence>
      {shareNotice && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          className="fixed top-6 right-6 z-[120] px-4 py-3 rounded-2xl shadow-xl text-sm font-semibold"
          style={{
            background: shareNotice.type === 'success' ? '#16A34A' : '#DC2626',
            color: '#FFFFFF',
          }}
        >
          {shareNotice.message}
        </motion.div>
      )}
    </AnimatePresence>
    <div style={{ maxWidth: '100%', margin: '0 auto', padding: isMobile ? '20px 16px 40px' : '40px 24px 80px' }}>
      <div style={{ 
        display: 'grid', 
        gridTemplateColumns: isMobile ? '1fr' : isTablet ? '1fr 1fr' : '2.4fr 360px', 
        gap: isMobile ? 32 : 64, 
        alignItems: 'start' 
      }}>
        
        {/* LEFT COLUMN - appears first on mobile */}
        <section style={{ minWidth: 0 }}>
          {post ? (
            <article>
              {/* POST HEADER */}
              <div style={{ marginBottom: isMobile ? 24 : 40 }}>
                <div style={{ position: 'relative', borderRadius: isMobile ? 16 : 24, overflow: 'hidden', marginBottom: isMobile ? 16 : 28, aspectRatio: '16/9' }}>
                  <img
                    src={getImageSrc(post.image_url)}
                    alt={post.topic}
                    width="1200"
                    height="675"
                    fetchPriority="high"
                    decoding="sync"
                    loading="eager"
                    style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                    onError={handleImageError}
                  />
                  <div
                    style={{
                      position: 'absolute',
                      top: isMobile ? 10 : 16,
                      left: isMobile ? 10 : 16,
                      display: 'flex',
                      flexWrap: 'wrap',
                      gap: 6,
                      zIndex: 10,
                    }}
                  >
                    {post.category ? post.category.split(',').map((cat, index) => {
                      const displayLabel = cat.trim().toUpperCase();
                      return (
                        <span
                          key={`${post.id}-${index}`}
                          style={{
                            background: theme.blackAlpha,
                            backdropFilter: 'blur(4px)',
                            padding: isMobile ? '3px 8px' : '5px 12px',
                            borderRadius: 100,
                            fontSize: isMobile ? 8 : 10,
                            fontWeight: 500,
                            color: theme.white,
                            letterSpacing: '0.05em',
                            boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
                          }}
                        >
                          {displayLabel}
                        </span>
                      );
                    }) : (
                      <span
                        style={{
                          background: theme.blackAlpha,
                          backdropFilter: 'blur(4px)',
                          padding: isMobile ? '3px 8px' : '5px 12px',
                          borderRadius: 100,
                          fontSize: isMobile ? 8 : 10,
                          fontWeight: 500,
                          color: theme.white,
                          letterSpacing: '0.05em',
                        }}
                      >
                        GENERAL
                      </span>
                    )}
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: isMobile ? 12 : 20, flexWrap: 'wrap', width: '100%', marginBottom: isMobile ? 10 : 16 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                    <span style={{
                      fontSize: isMobile ? 10 : 11, fontWeight: 700, letterSpacing: 0.5, textTransform: 'uppercase',
                      color: theme.primary, background: theme.whitePill, padding: isMobile ? '3px 8px' : '4px 10px',
                      borderRadius: 20, display: 'inline-flex', alignItems: 'center',
                    }}>
                      Powered by ForMe Ai
                    </span>
                    <span style={{ color: theme.muted, fontSize: isMobile ? 12 : 13 }}>•</span>
                    <p style={{
                      fontSize: isMobile ? 12 : 13,
                      color: theme.muted,
                      margin: 0,
                    }}>
                      {new Date(post.created_at).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}
                    </p>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginLeft: 'auto' }}>
                    <motion.button
                      aria-label="Like post"
                      onClick={async () => {
                        if (!liked) {
                          playLikeSound();
                          try {
                            const res = await fetch(`/api/blogs/${post.id}/like`, { method: 'POST' });
                            if (res.ok) {
                              const data = await res.json();
                              setLikeCount(typeof data.likes === 'number' ? data.likes : likeCount + 1);
                            } else {
                              setLikeCount((prev) => prev + 1);
                            }
                          } catch (e) {
                            setLikeCount((prev) => prev + 1);
                          }
                          setLikeBurstKey((k) => k + 1);
                          setLiked(true);
                          return;
                        }

                        try {
                          const res = await fetch(`/api/blogs/${post.id}/unlike`, { method: 'POST' });
                          if (res.ok) {
                            const data = await res.json();
                            setLikeCount(typeof data.likes === 'number' ? data.likes : Math.max(likeCount - 1, 0));
                          } else {
                            setLikeCount((prev) => Math.max(prev - 1, 0));
                          }
                        } catch (e) {
                          setLikeCount((prev) => Math.max(prev - 1, 0));
                        }
                        setLiked(false);
                      }}
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.97 }}
                      style={{
                        position: 'relative',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        width: isMobile ? 32 : 40,
                        height: isMobile ? 32 : 40,
                        borderRadius: '50%',
                        border: 'none',
                        cursor: 'pointer',
                        background: liked ? theme.like : theme.whiteAlt,
                        color: liked ? theme.white : theme.text,
                        boxShadow: liked ? theme.shadowBrand : theme.shadowNavActive,
                        transition: 'background-color 0.3s ease, color 0.3s ease',
                      }}
                    >
                      <AnimatePresence mode="wait">
                        <motion.div
                          key={liked ? 'liked' : 'unliked'}
                          initial={{ scale: 0.5, opacity: 0 }}
                          animate={{ scale: 1, opacity: 1 }}
                          exit={{ scale: 0.5, opacity: 0 }}
                          transition={{ type: 'spring', stiffness: 360, damping: 26, mass: 0.6 }}
                        >
                          {liked ? <IoHeart size={22} /> : <IoHeartOutline size={22} />}
                        </motion.div>
                      </AnimatePresence>

                      {liked && (
                        <motion.div
                          key={likeBurstKey}
                          initial={{ opacity: 1 }}
                          animate={{ opacity: 0 }}
                          transition={{ duration: 0.45, delay: 0.05, ease: 'easeOut' }}
                          style={{ position: 'absolute', pointerEvents: 'none' }}
                        >
                          {[...Array(6)].map((_, i) => (
                            <motion.span
                              key={i}
                              initial={{ x: 0, y: 0, scale: 1 }}
                              animate={{
                                x: Math.cos(i * 60 * Math.PI / 180) * 30,
                                y: Math.sin(i * 60 * Math.PI / 180) * 30,
                                scale: 0,
                              }}
                              transition={{ duration: 0.4, delay: i * 0.015, ease: 'easeOut' }}
                              style={{
                                position: 'absolute',
                                width: 4,
                                height: 4,
                                borderRadius: '50%',
                                backgroundColor: '#FF2D55',
                              }}
                            />
                          ))}
                        </motion.div>
                      )}
                    </motion.button>
                    <span style={{ fontSize: isMobile ? 12 : 13, color: theme.muted, fontWeight: 600 }}>
                      {likeCount} likes
                    </span>
                    <motion.button
                      aria-label="Share post"
                      onClick={handleShare}
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        width: isMobile ? 32 : 40,
                        height: isMobile ? 32 : 40,
                        borderRadius: '50%',
                        background: theme.whiteAlt,
                        cursor: 'pointer',
                        color: theme.text,
                        border: 'none',
                        boxShadow: theme.shadowNavActive,
                        transition: 'background-color 0.3s ease, color 0.3s ease',
                      }}
                    >
                      <IoShareOutline size={20} />
                    </motion.button>
                  </div>
                </div>
                <h1 style={{ fontSize: isMobile ? 'clamp(24px, 5vw, 32px)' : 'clamp(32px, 4vw, 48px)', fontWeight: 600, lineHeight: 1.2, marginBottom: isMobile ? 16 : 24, color: theme.text }}>
                  {post.topic}
                </h1>
                {/* Content section with WhatsApp-like "read more" behavior (no auto-scroll) */}
                <div style={{ marginBottom: 12, maxWidth: '100%', overflowWrap: 'break-word', wordBreak: 'break-word' }}>
                  <Markdown
                    remarkPlugins={[remarkGfm]}
                    components={{
                      h1: ({ ...props }) => <h2 style={{ fontSize: isMobile ? 22 : 30, fontWeight: 700, marginTop: 32, marginBottom: 18, color: theme.text, letterSpacing: '-0.02em', maxWidth: '100%' }} {...props} />,
                      h2: ({ ...props }) => <h2 style={{ fontSize: isMobile ? 24 : 36, fontWeight: 700, marginTop: 48, marginBottom: 20, color: theme.text, letterSpacing: '-0.03em', maxWidth: '100%' }} {...props} />,
                      h3: ({ ...props }) => <h3 style={{ fontSize: isMobile ? 18 : 24, fontWeight: 700, marginTop: 32, marginBottom: 16, color: theme.text, letterSpacing: '-0.02em', maxWidth: '100%' }} {...props} />,
                      p: ({ ...props }) => <p style={{ fontSize: isMobile ? 14 : 16, lineHeight: 1.75, marginBottom: 22, color: theme.muted, fontFamily: "'Inter', sans-serif", wordBreak: 'break-word', overflowWrap: 'break-word', hyphens: 'auto' }} {...props} />,
                      a: ({ ...props }) => <a style={{ color: '#0066cc', textDecoration: 'underline', fontWeight: 500, wordBreak: 'break-all' }} target="_blank" rel="noopener noreferrer" {...props} />,
                      li: ({ ...props }) => <li style={{ marginBottom: 12, fontSize: 17, color: theme.muted, lineHeight: 1.6, wordBreak: 'break-word' }} {...props} />,
                      // ── Table rendering ──────────────────────────────────────
                      table: ({ ...props }) => (
                        <div 
                          className="hide-scrollbar"
                          style={{ 
                            overflowX: 'auto', 
                            marginBottom: 28, 
                            borderRadius: 12, 
                            border: `1px solid ${theme.grayBorder}`, 
                            maxWidth: '100%',
                            WebkitOverflowScrolling: 'touch',
                            msOverflowStyle: 'none',
                            scrollbarWidth: 'none',
                          }}
                        >
                          <style>{`
                            .hide-scrollbar::-webkit-scrollbar {
                              display: none;
                            }
                          `}</style>
                          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: isMobile ? 13 : 15 }} {...props} />
                        </div>
                      ),
                      thead: ({ ...props }) => <thead style={{ background: theme.whiteAlt }} {...props} />,
                      tbody: ({ ...props }) => <tbody {...props} />,
                      tr: ({ ...props }) => <tr style={{ borderBottom: `1px solid ${theme.grayBorder}` }} {...props} />,
                      th: ({ ...props }) => (
                        <th style={{
                          padding: isMobile ? '12px 16px' : '12px 16px',
                          textAlign: 'left',
                          fontWeight: 700,
                          color: theme.text,
                          fontSize: isMobile ? 12 : 14,
                          letterSpacing: '0.03em',
                          textTransform: 'uppercase',
                          whiteSpace: 'nowrap',
                          minWidth: isMobile ? 120 : 'auto',
                        }} {...props} />
                      ),
                      td: ({ ...props }) => (
                        <td style={{
                          padding: isMobile ? '12px 16px' : '12px 16px',
                          color: theme.muted,
                          verticalAlign: 'top',
                          lineHeight: isMobile ? 1.5 : 1.6,
                          fontSize: isMobile ? 13 : 15,
                        }} {...props} />
                      ),
                    }}
                  >
                    {applyHardBreaksOutsideCode(showFullContent ? cleanedContent : previewContent)}
                  </Markdown>
                </div>

                {cleanedContent && cleanedContent !== previewContent && (
                  <div style={{ marginTop: 4 }}>
                    <button
                      type="button"
                      onClick={() => setShowFullContent((prev) => !prev)}
                      aria-expanded={showFullContent}
                      style={{
                        background: 'transparent',
                        color: theme.primary,
                        border: 'none',
                        padding: 0,
                        fontWeight: 600,
                        cursor: 'pointer',
                      }}
                    >
                      {showFullContent ? 'Show less' : 'Read more'}
                    </button>
                  </div>
                )}

                {showSourcesBlock && (
                  <div style={{ marginTop: isMobile ? 18 : 26, padding: isMobile ? '16px' : '20px', background: theme.whiteAlt, borderRadius: 16 }}>
                    <h3 style={{ margin: 0, marginBottom: 10, fontSize: isMobile ? 16 : 18, fontWeight: 700, color: theme.text }}>
                      Sources
                    </h3>
                    <ul style={{ margin: 0, paddingLeft: 18 }}>
                      {postSources.map((url) => (
                        <li key={url} style={{ marginBottom: 8, fontSize: isMobile ? 13 : 14, color: theme.muted, lineHeight: 1.6 }}>
                          <a href={url} target="_blank" rel="noopener noreferrer" style={{ color: '#0066cc', textDecoration: 'underline', wordBreak: 'break-all' }}>
                            {url}
                          </a>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <div style={{ marginTop: isMobile ? 20 : 28 }}>
                  <AdPlaceholder height={isMobile ? 110 : 130} label="In-Article Ad" />
                </div>
              </div>
            </article>
          ) : (
            <motion.div 
              initial={{ opacity: 0 }} 
              animate={{ opacity: 1 }}
              style={{ textAlign: 'center', padding: isMobile ? '60px 20px' : '100px 40px', background: theme.whiteSoft, borderRadius: isMobile ? 24 : 40, border: `1px solid ${theme.grayBorder}` }}
            >
              <FileWarning size={isMobile ? 48 : 64} style={{ color: theme.grayBorderDarker, marginBottom: isMobile ? 16 : 24 }} />
              <h2 style={{ fontSize: isMobile ? 24 : 32, fontWeight: 600, marginBottom: isMobile ? 12 : 16 }}>Post Not Found</h2>
              <p style={{ color: theme.muted, fontSize: isMobile ? 14 : 18, maxWidth: 400, margin: `0 auto ${isMobile ? 20 : 32}px` }}>
                We couldn't find the article you're looking for. It might have been moved or deleted.
              </p>
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => window.history.back()}
                style={{ background: theme.primary, color: theme.white, border: 'none', padding: isMobile ? '10px 24px' : '12px 32px', borderRadius: 100, fontWeight: 500, cursor: 'pointer' }}
              >
                Go Back
              </motion.button>
            </motion.div>
          )}

        </section>

        {/* RIGHT COLUMN: SIDEBAR - appears second on mobile */}
        <aside style={{ position: isMobile ? 'static' : 'sticky', top: isMobile ? 0 : 100 }}>
          {/* About Section — dynamic author driven by post.author_id */}
          {(() => {
            const authorId = post?.author_id === null || post?.author_id === undefined ? 1 : Number(post?.author_id);
            const writer = AUTHORS.find(a => a.id === 1) ?? AUTHORS[1];
            const reviewer = AUTHORS.find(a => a.id === 0) ?? AUTHORS[0];
            const displayAuthor = AUTHORS.find(a => a.id === authorId) ?? writer;
            return (
              <div style={{ background: theme.whiteAlt, borderRadius: isMobile ? 16 : 24, padding: isMobile ? 20 : 32, marginBottom: isMobile ? 24 : 40 }}>
                <span style={{ fontSize: 12, fontWeight: 600, color: theme.muted, letterSpacing: 1, textTransform: 'uppercase', display: 'block', marginBottom: isMobile ? 14 : 20 }}>About the Author</span>

                {/* Writer row */}
                <div style={{ display: 'flex', alignItems: 'center', gap: isMobile ? 12 : 16, marginBottom: isMobile ? 10 : 14 }}>
                  <img src={writer.avatar} alt={writer.name} style={{ width: isMobile ? 32 : 44, height: isMobile ? 32 : 44, borderRadius: '50%', objectFit: 'cover' }} />
                  <div>
                    <a
                      href={`/author/${writer.slug}`}
                      style={{ fontSize: isMobile ? 15 : 17, fontWeight: 600, color: theme.text, textDecoration: 'none' }}
                      onMouseEnter={e => (e.currentTarget.style.color = theme.primary)}
                      onMouseLeave={e => (e.currentTarget.style.color = theme.text)}
                    >
                      {writer.name}
                    </a>
                    <p style={{ fontSize: 11, fontWeight: 500, color: theme.muted, textTransform: 'uppercase', margin: 0 }}>{writer.role}</p>
                  </div>
                </div>

                <p style={{ fontSize: isMobile ? 13 : 14, color: theme.muted, lineHeight: 1.6, marginBottom: isMobile ? 12 : 18 }}>
                  {writer.bio}
                </p>

                {/* Reviewer row */}
                <div style={{ borderTop: `1px solid ${theme.grayBorder}`, paddingTop: isMobile ? 10 : 14, marginBottom: isMobile ? 10 : 14 }}>
                  <span style={{ fontSize: 11, fontWeight: 600, color: theme.muted, letterSpacing: 1, textTransform: 'uppercase', display: 'block', marginBottom: 8 }}>Reviewed by</span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <img src={reviewer.avatar} alt={reviewer.name} style={{ width: 28, height: 28, borderRadius: '50%', objectFit: 'cover' }} />
                    <div>
                      <a
                        href={`/author/${reviewer.slug}`}
                        style={{ fontSize: isMobile ? 13 : 14, fontWeight: 600, color: theme.text, textDecoration: 'none' }}
                        onMouseEnter={e => (e.currentTarget.style.color = theme.primary)}
                        onMouseLeave={e => (e.currentTarget.style.color = theme.text)}
                      >
                        {reviewer.name}
                      </a>
                      <p style={{ fontSize: 10, fontWeight: 500, color: theme.muted, textTransform: 'uppercase', margin: 0 }}>ForMe AI</p>
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', marginTop: isMobile ? '10px' : '14px', color: theme.text, gap: 12 }}>
                  <a href={displayAuthor.linkedin} target="_blank" rel="noreferrer"
                    style={{ color: theme.text, fontSize: '18px', cursor: 'pointer', display: 'inline-flex' }}>
                    <FaLinkedinIn />
                  </a>
                  <a href={displayAuthor.facebook} target="_blank" rel="noreferrer"
                    style={{ color: theme.text, fontSize: '18px', cursor: 'pointer', display: 'inline-flex' }}>
                    <FaFacebookF />
                  </a>
                </div>
              </div>
            );
          })()}

          {/* Featured Posts Carousel */}
          <div style={{ marginBottom: isMobile ? 24 : 40 }}>
            <span style={{ fontSize: 12, fontWeight: 600, color: theme.muted, letterSpacing: 1, textTransform: 'uppercase', display: 'block', marginBottom: isMobile ? 14 : 20 }}>Latest Posts</span>
            <div style={{ position: 'relative', width: '100%', aspectRatio: '4/3', borderRadius: isMobile ? 16 : 24, overflow: 'hidden' }}>
              <AnimatePresence mode='wait'>
                {featured.length > 0 && (
                  <motion.div
                    key={featured[activeFeaturedIndex].id}
                    initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                    transition={{ duration: 0.8 }}
                    onClick={() => onPostClick && onPostClick(featured[activeFeaturedIndex].id, featured[activeFeaturedIndex].slug)}
                    style={{ position: 'absolute', inset: 0, cursor: 'pointer' }}
                  >
                    <div style={{ position: 'absolute', inset: 0, background: `linear-gradient(to top, ${theme.blackAlphaStrong}, transparent)`, zIndex: 1 }} />
                    <img 
                      src={getImageSrc(featured[activeFeaturedIndex].image_url)} 
                      alt="Featured" 
                      width="800"
                      height="450"
                      loading="lazy"
                      decoding="async"
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }} 
                      onError={handleImageError}
                    />
                    <div style={{ position: 'absolute', bottom: isMobile ? 16 : 30, left: isMobile ? 14 : 24, right: isMobile ? 14 : 24, zIndex: 2, color: theme.white }}>
                      <h4 style={{ fontSize: isMobile ? 14 : 20, fontWeight: 600, lineHeight: 1.2 }}>{featured[activeFeaturedIndex].topic}</h4>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
            <div style={{ display: 'flex', justifyContent: 'center', gap: 8, marginTop: isMobile ? 12 : 16 }}>
              {featured.map((_, i) => (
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

          <div style={{ marginBottom: isMobile ? 24 : 40 }}>
            <AdPlaceholder height={isMobile ? 220 : 280} label="Sidebar Ad" />
          </div>

          {/* Related Articles Section */}
          <div style={{ marginTop: isMobile ? 24 : 40, background: theme.whiteAlt, padding: isMobile ? '16px' : '24px', borderRadius: isMobile ? 16 : 24 }}>
            <span style={{ fontSize: 12, fontWeight: 600, color: theme.muted, letterSpacing: 1, textTransform: 'uppercase', display: 'block', marginBottom: isMobile ? 14 : 20 }}>Related Articles</span>
            <div style={{ display: 'flex', flexDirection: 'column', gap: isMobile ? 14 : 20 }}>
              {relatedArticles.map((article) => (
                <motion.div
                  key={article.id}
                  whileHover={{ y: -2 }}
                  style={{ display: 'flex', gap: isMobile ? 12 : 16, cursor: 'pointer' }}
                  onClick={() => onPostClick && onPostClick(article.id, article.slug)}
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
          </div>

        </aside>
      </div>
      
      {/* READ NEXT SECTION */}
      <section style={{ marginTop: isMobile ? 40 : 80, borderTop: `1px solid ${theme.grayBorder}`, paddingTop: isMobile ? 32 : 60 }}>
        <h2 style={{ fontSize: isMobile ? 20 : 24, fontWeight: 600, marginBottom: isMobile ? 24 : 40, color: theme.text }}>Read Next</h2>
        {(!readNextBlogs || readNextBlogs.length === 0) ? (
          <div style={{ fontSize: 18, color: theme.muted }}>No more stories to show.</div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : isTablet ? '1fr 1fr' : 'repeat(3, 1fr)', gap: isMobile ? 20 : 32 }}>
            {readNextBlogs.map((blog) => (
              <motion.div
                key={blog.id}
                whileHover={{ y: -5 }}
                onClick={() => onPostClick && onPostClick(blog.id, blog.slug)}
                style={{ cursor: 'pointer' }}
              >
                <div style={{ position: 'relative', aspectRatio: '16/10', borderRadius: isMobile ? 16 : 24, overflow: 'hidden', marginBottom: isMobile ? 12 : 24 }}>
                  <img 
                    src={getImageSrc(blog.image_url)} 
                    alt={blog.topic} 
                    width="800"
                    height="500"
                    loading="lazy"
                    decoding="async"
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }} 
                    onError={handleImageError}
                  />
                  <div
                    style={{
                      position: 'absolute',
                      top: isMobile ? 10 : 16,
                      left: isMobile ? 10 : 16,
                      display: 'flex',
                      flexWrap: 'wrap',
                      gap: 6,
                      zIndex: 10,
                    }}
                  >
                    {blog.category ? blog.category.split(',').map((cat, index) => {
                      const displayLabel = cat.trim().toUpperCase();
                      return (
                        <span
                          key={`${blog.id}-${index}`}
                          style={{
                            background: theme.blackAlpha,
                            backdropFilter: 'blur(4px)',
                            padding: isMobile ? '3px 8px' : '5px 12px',
                            borderRadius: 100,
                            fontSize: isMobile ? 8 : 10,
                            fontWeight: 500,
                            color: theme.white,
                            letterSpacing: '0.05em',
                            boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
                          }}
                        >
                          {displayLabel}
                        </span>
                      );
                    }) : (
                      <span
                        style={{
                          background: theme.blackAlpha,
                          backdropFilter: 'blur(4px)',
                          padding: isMobile ? '3px 8px' : '5px 12px',
                          borderRadius: 100,
                          fontSize: isMobile ? 8 : 10,
                          fontWeight: 500,
                          color: theme.white,
                          letterSpacing: '0.05em',
                        }}
                      >
                        GENERAL
                      </span>
                    )}
                  </div>
                </div>
                <h4 style={{ 
                  fontSize: isMobile ? 16 : 22, fontWeight: 600, marginBottom: isMobile ? 8 : 12, 
                  lineHeight: 1.3, color: theme.text, letterSpacing: '-0.02em' 
                }}>
                  {blog.topic}
                </h4>
                <p style={{ fontSize: isMobile ? 12 : 13, color: theme.muted, fontWeight: 500, marginBottom: isMobile ? 10 : 16 }}>
                  Zain on {new Date(blog.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                </p>
                <p style={{ fontSize: isMobile ? 13 : 15, color: theme.muted, lineHeight: 1.7 }}>
                  {getExcerpt(blog.excerpt || blog.content, 12)}
                </p>
              </motion.div>
            ))}
          </div>
        )}
      </section>
    </div>
    </>
  );
}