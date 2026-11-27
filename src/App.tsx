/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useMemo, useEffect } from 'react';
import { 
  Search, 
  PenTool, 
  Image as ImageIcon, 
  Upload, 
  Edit3, 
  Check, 
  Loader2, 
  FileText,
  TrendingUp,
  ArrowRight,
  Save,
  X,
  RefreshCw,
  Palette,
  Clock
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import Markdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

/**
 * UTILITY: TAILWIND CLASS MERGING
 * Combines Tailwind classes efficiently, handling conflicts.
 */
function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

type LottieOverlayProps = {
  show: boolean;
  label?: string;
};

function LottieOverlay({ show, label }: LottieOverlayProps) {
  const [playerAvailable, setPlayerAvailable] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return Boolean(window.customElements?.get('lottie-player'));
  });

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (window.customElements?.get('lottie-player')) {
      setPlayerAvailable(true);
      return;
    }

    const scriptId = 'lottie-player-web-component';
    if (document.getElementById(scriptId)) return;

    const script = document.createElement('script');
    script.id = scriptId;
    script.src = 'https://unpkg.com/@lottiefiles/lottie-player@2.0.12/dist/lottie-player.js';
    script.onload = () => setPlayerAvailable(Boolean(window.customElements?.get('lottie-player')));
    script.async = true;
    document.body.appendChild(script);
  }, []);

  if (!show) return null;

  return (
    <div className="fixed inset-0 z-[120] bg-white/70 backdrop-blur-sm flex items-center justify-center p-6">
      <div className="bg-white/90 border border-black/10 rounded-3xl shadow-2xl px-8 py-6 flex flex-col items-center gap-3">
        {playerAvailable
          ? React.createElement('lottie-player', {
              src: '/animations/sandy-loading-light.json',
              background: 'transparent',
              speed: '1',
              loop: true,
              autoplay: true,
              style: { width: '180px', height: '180px' },
            })
          : (
            <div
              style={{
                width: 42,
                height: 42,
                borderRadius: '50%',
                border: '3px solid rgba(0,0,0,0.12)',
                borderTopColor: 'rgba(0,0,0,0.45)',
                animation: 'lottie-overlay-spin 0.9s linear infinite',
              }}
            />
          )}
        {label ? <p className="text-sm font-medium text-zinc-600">{label}</p> : null}
      </div>
      <style>
        {`@keyframes lottie-overlay-spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}
      </style>
    </div>
  );
}

// Available image styles for regeneration
const IMAGE_STYLES = [
  { id: 'illustrative', label: 'Illustrative', description: 'Modern digital illustration' },
  { id: 'abstract', label: 'Abstract', description: 'Conceptual modern art' },
  { id: 'minimalist', label: 'Minimalist', description: 'Clean and elegant aesthetic' },
];

// Allowed categories for blog uploads
const ALLOWED_CATEGORIES = ['HISTORY', 'Business', 'Sports', 'Digital', 'News', 'Education', 'TECH', 'Trends', 'Norms'];

export default function App() {
  const API_BASE_URL = String((import.meta as any).env?.VITE_API_BASE_URL || '')
    .trim()
    .replace(/\/+$/, '');

  const apiUrl = (path: string) => {
    if (!API_BASE_URL) return path;
    if (!path) return API_BASE_URL;
    return path.startsWith('/') ? `${API_BASE_URL}${path}` : `${API_BASE_URL}/${path}`;
  };

  const apiFetch = (path: string, init?: RequestInit) => fetch(apiUrl(path), init);

  const readApiError = async (res: Response): Promise<string> => {
    const contentType = res.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      try {
        const data = await res.json();
        if (data && typeof data === 'object' && 'error' in data && typeof (data as any).error === 'string') {
          return (data as any).error;
        }
        return JSON.stringify(data);
      } catch {
        // fall through to text
      }
    }
    try {
      const text = await res.text();
      return text || res.statusText || 'Request failed';
    } catch {
      return res.statusText || 'Request failed';
    }
  };

  const PUBLIC_BASE_URL = String((import.meta as any).env?.VITE_PUBLIC_BASE_URL || '')
    .trim()
    .replace(/\/+$/, '');

  const getPublicBaseUrl = () => {
    if (PUBLIC_BASE_URL) return PUBLIC_BASE_URL;
    if (typeof window !== 'undefined' && window.location?.origin) return window.location.origin;
    return 'http://localhost:3000';
  };

  const buildPublicBlogLink = (id?: number, slug?: string) => {
    const base = getPublicBaseUrl();
    const identifier = slug || id;
    return identifier ? `${base}/post/${identifier}` : base;
  };

  const withFacebookLink = (post: FacebookPost, link: string): FacebookPost => {
    const cleaned = String(post.text || '')
      .replace(/\n?\s*Read the full post:\s*\S+\s*/gi, '')
      .trim();
    const text = cleaned ? `${cleaned}\n\nRead the full post: ${link}` : `Read the full post: ${link}`;
    return { ...post, link, text };
  };

  // Local types (do not import server-side types into client bundle)
  interface SEOData {
    trendingKeywords: string[];
    relatedTopics: string[];
    searchVolumeInsights: string;
  }
  interface FacebookPost {
    text: string;
    hashtags: string[];
    link: string;
    imageUrl?: string;
    pageName?: string;
  }
  interface BlogPost {
    title: string;
    content: string;
    excerpt: string;
    seo: SEOData;
    imageUrl?: string;
    sources?: string[];
    facebookPost?: FacebookPost;
  }
  interface ScheduleEntry {
    id: number;
    title: string;
    content: string;
    seo?: SEOData;
    imageUrl?: string;
    category: string;
    scheduledFor: string;
    status: 'scheduled' | 'published' | 'canceled';
    sources?: string[];
    facebookPost?: FacebookPost;
  }
  interface FeedbackMessage {
    id: number;
    name?: string | null;
    email?: string | null;
    message: string;
    created_at?: string;
  }
  interface CrawlerTopicItem {
    topic: string;
    variants: string[];
    source?: string | null;
  }
  interface CrawlerSet {
    id: number;
    created_at?: string;
    topics: CrawlerTopicItem[];
  }
  // --- STATE MANAGEMENT ---
  const [topic, setTopic] = useState(''); // User's input topic
  const [loading, setLoading] = useState(false); // Global loading state
  const [step, setStep] = useState<'idle' | 'seo' | 'content' | 'image' | 'final'>('idle'); // Current generation step
  const [blog, setBlog] = useState<BlogPost | null>(null); // The generated blog object
  const [isEditing, setIsEditing] = useState(false); // Toggle for edit mode
  const [uploading, setUploading] = useState(false); // State for server upload
  const [uploadSuccess, setUploadSuccess] = useState(false); // Success feedback for upload
  const [selectedStyle, setSelectedStyle] = useState('illustrative'); // Current image style
  const [regeneratingImage, setRegeneratingImage] = useState(false); // Specific loading for image regeneration
  const [view, setView] = useState<'generator' | 'history' | 'manual' | 'feedback' | 'facebook'>('generator'); // Toggle between generator, manual editor, saved blogs, feedback, and facebook history
  const [savedBlogs, setSavedBlogs] = useState<any[]>([]); // List of blogs from the DB
  const SAVED_PAGE_SIZE = 12;
  const [savedHasMore, setSavedHasMore] = useState(true);
  const [savedLoadingMore, setSavedLoadingMore] = useState(false);
  const [showCategoryModal, setShowCategoryModal] = useState(false); // Show/hide category input modal
  const [category, setCategory] = useState(''); // Category for the blog
  const [categoryError, setCategoryError] = useState(''); // Category validation error
  const [feedbackMessages, setFeedbackMessages] = useState<FeedbackMessage[]>([]);
  const [feedbackLoading, setFeedbackLoading] = useState(false);
  const [feedbackError, setFeedbackError] = useState('');
  const [showUploadOptionsModal, setShowUploadOptionsModal] = useState(false);
  const [showScheduleModal, setShowScheduleModal] = useState(false);
  const [scheduleTime, setScheduleTime] = useState('');
  const [scheduleCategory, setScheduleCategory] = useState('');
  const [scheduleError, setScheduleError] = useState('');
  const [scheduleSuccess, setScheduleSuccess] = useState(false);
  const [includeFacebookOnUpload, setIncludeFacebookOnUpload] = useState(true);
  const [includeFacebookOnSchedule, setIncludeFacebookOnSchedule] = useState(true);
  const [facebookPosts, setFacebookPosts] = useState<any[]>([]);
  const [facebookPostsLoading, setFacebookPostsLoading] = useState(false);
  const [facebookSchedules, setFacebookSchedules] = useState<any[]>([]);
  const [facebookSchedulesLoading, setFacebookSchedulesLoading] = useState(false);
  const [facebookUploadLoading, setFacebookUploadLoading] = useState(false);
  const [facebookUploadSuccess, setFacebookUploadSuccess] = useState(false);
  const [facebookUploadError, setFacebookUploadError] = useState('');
  const [showFacebookScheduleModal, setShowFacebookScheduleModal] = useState(false);
  const [facebookScheduleTime, setFacebookScheduleTime] = useState('');
  const [facebookScheduleError, setFacebookScheduleError] = useState('');
  const [facebookScheduleLoading, setFacebookScheduleLoading] = useState(false);
  const [facebookScheduleSuccess, setFacebookScheduleSuccess] = useState(false);
  const [facebookPostsVisible, setFacebookPostsVisible] = useState(3);
  const [facebookSchedulesVisible, setFacebookSchedulesVisible] = useState(3);
  const [editingFacebookScheduleId, setEditingFacebookScheduleId] = useState<number | null>(null);
  const [editingFacebookScheduleTime, setEditingFacebookScheduleTime] = useState('');
  const [editingFacebookScheduleText, setEditingFacebookScheduleText] = useState('');
  const [scheduledBlogs, setScheduledBlogs] = useState<ScheduleEntry[]>([]);
  const QUEUE_PAGE_SIZE = 10;
  const [queueHasMore, setQueueHasMore] = useState(true);
  const [queueLoadingMore, setQueueLoadingMore] = useState(false);
  const [scheduleSource, setScheduleSource] = useState<'generated' | 'manual'>('generated');
  const [editingScheduleId, setEditingScheduleId] = useState<number | null>(null);
  const [editingScheduleTime, setEditingScheduleTime] = useState('');
  const [editingScheduleCategory, setEditingScheduleCategory] = useState('');
  const [editingScheduleContent, setEditingScheduleContent] = useState('');
  const [showScheduleQueueModal, setShowScheduleQueueModal] = useState(false);
  const [scheduleAction, setScheduleAction] = useState<'create' | 'update'>('create');
  const [viewingScheduleId, setViewingScheduleId] = useState<number | null>(null);
  const scheduledBlogsRef = useRef<ScheduleEntry[]>([]);

  // Manual blog creator state (separate from AI-generated blog state)
  const [manualTopic, setManualTopic] = useState('');
  const [specialRequirements, setSpecialRequirements] = useState('');
  const [manualContent, setManualContent] = useState('');
  const [manualImageUrl, setManualImageUrl] = useState('');
  const [manualTrendingKeywords, setManualTrendingKeywords] = useState('');
  const [manualRelatedTopics, setManualRelatedTopics] = useState('');
  const [manualSearchVolumeInsights, setManualSearchVolumeInsights] = useState('');
  const [manualSources, setManualSources] = useState('');
  const [manualCategory, setManualCategory] = useState('');
  const [manualFacebookText, setManualFacebookText] = useState('');
  const [manualFacebookLink, setManualFacebookLink] = useState('');
  const [manualFacebookHashtags, setManualFacebookHashtags] = useState('');
  const [manualFacebookImageUrl, setManualFacebookImageUrl] = useState('');
  const [manualCategoryError, setManualCategoryError] = useState('');
  const [manualUploading, setManualUploading] = useState(false);
  const [manualUploadSuccess, setManualUploadSuccess] = useState(false);
  const [selectedBlogId, setSelectedBlogId] = useState<number | null>(null);
  const [selectedBlogCategory, setSelectedBlogCategory] = useState<string>('');
  const [updatingBlog, setUpdatingBlog] = useState(false);
  const [updateSuccess, setUpdateSuccess] = useState(false);
  const [deleteSuccess, setDeleteSuccess] = useState(false);
  const [showImageUpload, setShowImageUpload] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isNavigating, setIsNavigating] = useState(false);
  const [isScheduling, setIsScheduling] = useState(false);
  const [crawlerUrls, setCrawlerUrls] = useState('');
  const [crawlerLoading, setCrawlerLoading] = useState(false);
  const [crawlerResults, setCrawlerResults] = useState<CrawlerTopicItem[]>([]);
  const [crawlerError, setCrawlerError] = useState('');
  const [crawlerSaving, setCrawlerSaving] = useState(false);
  const [crawlerSets, setCrawlerSets] = useState<CrawlerSet[]>([]);
  const [crawlerSetsLoading, setCrawlerSetsLoading] = useState(false);
  const [crawlerDeletingId, setCrawlerDeletingId] = useState<number | null>(null);
  const blogImageInputRef = useRef<HTMLInputElement>(null);
  const navigationTimeoutRef = useRef<number | null>(null);

  const handleBlogImageFile = (file?: File) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string' && blog) {
        setBlog({
          ...blog,
          imageUrl: reader.result,
          facebookPost: blog.facebookPost ? { ...blog.facebookPost, imageUrl: reader.result } : blog.facebookPost,
        });
      }
    };
    reader.readAsDataURL(file);
  };

  const manualImageInputRef = useRef<HTMLInputElement>(null);
  const manualFacebookImageInputRef = useRef<HTMLInputElement>(null);

  /**
   * FEATURE: FETCH SAVED BLOGS
   * Retrieves all blogs from the SQLite database.
   */
  const fetchSavedBlogs = async (reset: boolean = true) => {
    try {
      const offset = reset ? 0 : savedBlogs.length;
      const response = await apiFetch(`/api/blogs?fields=adminList&limit=${SAVED_PAGE_SIZE}&offset=${offset}`);
      if (response.ok) {
        const data = await response.json();
        const rows = Array.isArray(data) ? data : [];
        if (reset) {
          setSavedBlogs(rows);
        } else {
          setSavedBlogs((prev) => [...prev, ...rows]);
        }
        setSavedHasMore(rows.length === SAVED_PAGE_SIZE);
      }
    } catch (error) {
      console.error("Failed to fetch blogs:", error);
    }
  };

  const fetchFeedbackMessages = async () => {
    setFeedbackLoading(true);
    setFeedbackError('');
    try {
      const response = await apiFetch('/api/feedback');
      if (!response.ok) {
        const errText = await response.text();
        throw new Error(errText || 'Failed to fetch feedback');
      }
      const data = await response.json();
      setFeedbackMessages(Array.isArray(data) ? data : []);
    } catch (error: any) {
      console.error('Failed to fetch feedback:', error);
      setFeedbackError(error?.message || 'Failed to load feedback');
    } finally {
      setFeedbackLoading(false);
    }
  };

  const triggerNavigation = (nextView: 'generator' | 'history' | 'manual' | 'feedback' | 'facebook') => {
    if (view === nextView) {
      setIsMenuOpen(false);
      return;
    }
    if (navigationTimeoutRef.current) {
      window.clearTimeout(navigationTimeoutRef.current);
    }
    setIsNavigating(true);
    setView(nextView);
    navigationTimeoutRef.current = window.setTimeout(() => setIsNavigating(false), 450);
  };

  useEffect(() => {
    return () => {
      if (navigationTimeoutRef.current) {
        window.clearTimeout(navigationTimeoutRef.current);
      }
    };
  }, []);

  useEffect(() => {
    fetchCrawlerSets();
  }, []);

  useEffect(() => {
    scheduledBlogsRef.current = scheduledBlogs;
  }, [scheduledBlogs]);

  /**
   * CORE LOGIC: GENERATE BLOG
   * Orchestrates the three-step generation process: SEO -> Content -> Image.
   */
  const parseCrawlerUrls = (raw: string) =>
    raw
      .split(',')
      .map((u) => u.trim())
      .filter(Boolean)
      .slice(0, 6);

  const normalizeCrawlerResults = (data: any): CrawlerTopicItem[] => {
    const topics = Array.isArray(data?.topics) ? data.topics : [];
    return topics
      .map((item: any) => ({
        topic: String(item?.topic || '').trim(),
        variants: Array.isArray(item?.variants)
          ? item.variants.map((v: any) => String(v || '').trim()).filter(Boolean).slice(0, 3)
          : [],
        source: item?.source ? String(item.source).trim() : null,
      }))
      .filter((item: CrawlerTopicItem) => item.topic);
  };

  const handleCrawler = async () => {
    if (crawlerLoading) return;
    setCrawlerLoading(true);
    setCrawlerError('');
    setCrawlerResults([]);
    try {
      const urls = parseCrawlerUrls(crawlerUrls);
      const res = await apiFetch('/api/crawl-topics', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ urls }),
      });
      if (!res.ok) {
        const errText = await res.text();
        throw new Error(errText || 'Crawler failed');
      }
      const data = await res.json();
      const normalized = normalizeCrawlerResults(data);
      setCrawlerResults(normalized);
      if (normalized.length === 0) {
        setCrawlerError('No topics were returned. Try different sites or run again.');
      }
    } catch (error: any) {
      console.error('Crawler failed:', error);
      setCrawlerError(error?.message || 'Crawler failed');
    } finally {
      setCrawlerLoading(false);
    }
  };

  const fetchCrawlerSets = async () => {
    setCrawlerSetsLoading(true);
    try {
      const res = await apiFetch('/api/crawler-sets', { credentials: 'include' });
      if (!res.ok) {
        const errText = await res.text();
        throw new Error(errText || 'Failed to load saved sets');
      }
      const data = await res.json();
      setCrawlerSets(Array.isArray(data) ? data : []);
    } catch (error: any) {
      console.error('Failed to load crawler sets:', error);
    } finally {
      setCrawlerSetsLoading(false);
    }
  };

  const handleSaveCrawlerSet = async () => {
    if (crawlerSaving || crawlerResults.length === 0) return;
    setCrawlerSaving(true);
    try {
      const res = await apiFetch('/api/crawler-sets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ topics: crawlerResults }),
      });
      if (!res.ok) {
        const errText = await res.text();
        throw new Error(errText || 'Failed to save');
      }
      await fetchCrawlerSets();
    } catch (error: any) {
      console.error('Failed to save crawler set:', error);
      alert(error?.message || 'Failed to save crawler set');
    } finally {
      setCrawlerSaving(false);
    }
  };

  const handleDeleteCrawlerSet = async (id: number) => {
    if (crawlerDeletingId) return;
    setCrawlerDeletingId(id);
    try {
      const res = await apiFetch(`/api/crawler-sets/${id}`, {
        method: 'DELETE',
        credentials: 'include',
      });
      if (!res.ok) {
        const errText = await res.text();
        throw new Error(errText || 'Failed to delete');
      }
      setCrawlerSets((prev) => prev.filter((set) => set.id !== id));
    } catch (error: any) {
      console.error('Failed to delete crawler set:', error);
      alert(error?.message || 'Failed to delete crawler set');
    } finally {
      setCrawlerDeletingId(null);
    }
  };

  const handleGenerate = async () => {
    if (!topic.trim()) return;
    
    setLoading(true);
    setStep('seo');

    // Base requirements always applied for quality/length
    const BASE_REQUIREMENTS = 'Write a comprehensive, long-form blog post of at least 1500 words. Include at least one comparison or data table with a minimum of 5 rows (not counting the header) to support the topic. Make all inline hyperlinks clearly styled so readers can identify them as links.';
    
    const combinedRequirements = specialRequirements.trim()
      ? `${BASE_REQUIREMENTS} Additional instructions: ${specialRequirements.trim()}`
      : BASE_REQUIREMENTS;

    try {
      const payload = {
        topic,
        style: selectedStyle,
        specialRequirements: combinedRequirements,
      };
      const res = await apiFetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
          credentials: 'include',   // 🔥 THIS IS IMPORTANT
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const errMsg = await readApiError(res);
        throw new Error(
          errMsg && !errMsg.trim().startsWith('<')
            ? errMsg
            : `Server error (${res.status || 'timeout'})`
        );
      }
      const blogContent = await res.json();
      setBlog(normalizeGeneratedBlog(blogContent));
      setStep('final');
    } catch (error: any) {
      console.error('Generation failed:', error);
      const message = error?.message ? `Something went wrong during generation: ${error.message}` : 'Something went wrong during generation. Please try again.';
      alert(message);
      setStep('idle');
    } finally {
      setLoading(false);
    }
  };

  /**
   * FEATURE: REGENERATE IMAGE
   * Allows the user to change the image style without regenerating the text.
   */
  const handleRegenerateImage = async () => {
    if (!blog) return;
    setRegeneratingImage(true);
    try {
      const res = await apiFetch('/api/generate-image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topic, title: blog.title, style: selectedStyle }),
      });
      if (!res.ok) throw new Error('Image generation failed');
      const { imageUrl } = await res.json();
      setBlog({
        ...blog,
        imageUrl,
        facebookPost: blog.facebookPost ? { ...blog.facebookPost, imageUrl } : blog.facebookPost,
      });
    } catch (error) {
      console.error("Image regeneration failed:", error);
      alert("Failed to regenerate image.");
    } finally {
      setRegeneratingImage(false);
    }
  };

  // catagories 

	  const parseAndValidateCategories = (raw: string): { categories: string[] } | { error: string } => {
	    const selected = raw
	      .split(',')
	      .map((c) => c.trim())
	      .filter(Boolean);

    if (selected.length === 0) return { error: 'At least one category is required' };
    if (selected.length > 3) return { error: 'Maximum 3 categories allowed' };

	    const normalized = selected.map((c) => {
	      const match = ALLOWED_CATEGORIES.find((a) => a.trim().toLowerCase() === c.toLowerCase());
	      return match ?? c;
	    });

	    const invalid = normalized.filter(
	      (c) => !ALLOWED_CATEGORIES.some((a) => a.trim().toLowerCase() === c.toLowerCase())
	    );

    if (invalid.length > 0) {
      return { error: `Invalid: ${invalid.join(', ')}. Use only: ${ALLOWED_CATEGORIES.join(', ')}` };
    }

  return { categories: normalized };
  };

  const splitList = (raw: string) =>
    raw
      .split(/,|\n/)
      .map((s) => s.trim())
      .filter(Boolean);

  const buildManualSeoData = (): SEOData => ({
    trendingKeywords: splitList(manualTrendingKeywords),
    relatedTopics: splitList(manualRelatedTopics),
    searchVolumeInsights: manualSearchVolumeInsights.trim(),
  });

  const normalizeSources = (sources: string[]) => {
    const cleaned = sources.map((s) => s.trim()).filter(Boolean);
    return Array.from(new Set(cleaned));
  };

  const stripMarkdownText = (input: string) => {
    if (!input) return '';
    let text = String(input);
    text = text.replace(/```[\s\S]*?```/g, ' ');
    text = text.replace(/`([^`]+)`/g, '$1');
    text = text.replace(/!\[([^\]]*)\]\([^)]+\)/g, '$1');
    text = text.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1');
    text = text.replace(/^>\s+/gm, '');
    text = text.replace(/^#{1,6}\s+/gm, '');
    text = text.replace(/^[-*]\s+/gm, '');
    text = text.replace(/[*_~]+/g, '');
    text = text.replace(/\s+/g, ' ').trim();
    return text;
  };

  const extractTopLines = (content: string, count: number = 2) => {
    const cleaned = stripMarkdownText(convertHtmlToMarkdown(content || ''));
    if (!cleaned) return [];
    const sentences = cleaned.split(/(?<=[.!?])\s+/).map((s) => s.trim()).filter(Boolean);
    if (sentences.length >= count) return sentences.slice(0, count);
    const lines = cleaned.split(/\n+/).map((s) => s.trim()).filter(Boolean);
    return lines.slice(0, count);
  };

  const makeCatchyLines = (lines: string[], topicValue: string) => {
    if (!lines || lines.length === 0) return [`Fresh insights on ${topicValue}.`, 'Here’s the key takeaway you can act on.'];
    if (lines.length === 1) {
      const base = lines[0].replace(/\s+/g, ' ').trim();
      return [base, 'Here’s the key takeaway you can act on.'];
    }
    const first = lines[0].replace(/\s+/g, ' ').trim();
    const second = lines[1].replace(/\s+/g, ' ').trim();
    return [
      first.startsWith('Hook:') ? first : `Hook: ${first}`,
      second.startsWith('Why it matters') ? second : `Why it matters: ${second}`,
    ];
  };

  const toHashtag = (value: string) => {
    const words = String(value || '')
      .split(/[^a-zA-Z0-9]+/)
      .map((w) => w.trim())
      .filter(Boolean);
    if (words.length === 0) return '';
    const merged = words.map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join('');
    return merged ? `#${merged}` : '';
  };

  const buildHashtags = (topicValue: string, seoValue: SEOData, limit: number = 10) => {
    const fixed = [toHashtag('blogistan'), toHashtag(topicValue), toHashtag('viral')].filter(Boolean);
    const candidates = [...(seoValue?.trendingKeywords || []), ...(seoValue?.relatedTopics || [])];
    const dynamic: string[] = [];
    for (const item of candidates) {
      const tag = toHashtag(item);
      if (tag && !fixed.includes(tag) && !dynamic.includes(tag)) {
        dynamic.push(tag);
      }
    }
    const combined = [...fixed, ...dynamic];
    return combined.slice(0, limit);
  };

  const buildDefaultFacebookLink = () => {
    return buildPublicBlogLink();
  };

  const normalizeHashtags = (
    tags: string[],
    topicValue?: string,
    seoValue?: SEOData,
    opts?: { includeDefaults?: boolean; minTags?: number; maxTags?: number }
  ) => {
    const MAX_TAGS = opts?.maxTags ?? 7;
    const MIN_TAGS = opts?.minTags ?? 5;
    const includeDefaults = opts?.includeDefaults ?? true;
    const defaults = [
      toHashtag('blogistan'),
      toHashtag(topicValue || ''),
      toHashtag('viral'),
      toHashtag('digital'),
      toHashtag('insights'),
    ].filter(Boolean);

    const cleaned = tags
      .map((t) => String(t || '').trim())
      .filter(Boolean)
      .map((t) => (t.startsWith('#') ? t : `#${t}`));
    const base = Array.from(new Set(cleaned));
    const unique = includeDefaults ? Array.from(new Set([...base, ...defaults])) : base;
    if (includeDefaults && unique.length < MIN_TAGS && seoValue) {
      const generated = buildHashtags(topicValue || '', seoValue, MAX_TAGS);
      for (const tag of generated) {
        if (!unique.includes(tag)) unique.push(tag);
        if (unique.length >= MIN_TAGS) break;
      }
    }
    return unique.slice(0, MAX_TAGS);
  };

  const normalizeFacebookPostInput = (raw: any, fallback?: FacebookPost | null): FacebookPost | null => {
    if (!raw || typeof raw !== 'object') return fallback ?? null;
    const text = typeof raw.text === 'string' ? raw.text.trim() : (fallback?.text || '');
    const hashtags = Array.isArray(raw.hashtags)
      ? raw.hashtags.map((t: any) => String(t || '').trim()).filter(Boolean)
      : (fallback?.hashtags || []);
    const link = typeof raw.link === 'string' && raw.link.trim() ? raw.link.trim() : (fallback?.link || '');
    const imageUrl = typeof raw.imageUrl === 'string' && raw.imageUrl.trim() ? raw.imageUrl.trim() : fallback?.imageUrl;
    const pageName = typeof raw.pageName === 'string' && raw.pageName.trim() ? raw.pageName.trim() : fallback?.pageName;
    const uniqueTags = normalizeHashtags(hashtags, fallback?.text || '', undefined);
    if (!text && !link && uniqueTags.length === 0) return fallback ?? null;
    return { text, hashtags: uniqueTags, link, imageUrl, pageName };
  };

  const buildFacebookPostDraft = (opts: { topic: string; content: string; seo: SEOData; imageUrl?: string; link?: string }): FacebookPost => {
    const link = opts.link || buildDefaultFacebookLink();
    const lines = makeCatchyLines(extractTopLines(opts.content, 2), opts.topic);
    const body = `${lines.length ? lines.join('\n') : `Fresh insights on ${opts.topic}.`}\n\nRead the full post: ${link}`;
    return {
      text: body,
      hashtags: normalizeHashtags(buildHashtags(opts.topic, opts.seo, 7), opts.topic, opts.seo),
      link,
      imageUrl: opts.imageUrl,
      pageName: 'Blogistan',
    };
  };

  const buildManualFacebookPost = () => {
    const seo = buildManualSeoData();
    const base = buildFacebookPostDraft({
      topic: manualTopic.trim() || 'Untitled post',
      content: manualContent.trim(),
      seo,
      imageUrl: manualFacebookImageUrl.trim() || manualImageUrl.trim() || undefined,
      link: manualFacebookLink.trim() || undefined,
    });
    const text = manualFacebookText.trim() || base.text;
    const link = manualFacebookLink.trim() || base.link;
    const tags = manualFacebookHashtags
      .split(/[\s,]+/)
      .map((tag) => tag.trim())
      .filter(Boolean)
      .map((tag) => (tag.startsWith('#') ? tag : `#${tag}`));
    return {
      ...base,
      text,
      link,
      hashtags: tags.length
        ? normalizeHashtags(Array.from(new Set(tags)), manualTopic.trim(), seo, { includeDefaults: false })
        : base.hashtags,
    };
  };

  const normalizeFacebookKey = (value?: string | null) =>
    String(value || '')
      .trim()
      .replace(/\s+/g, ' ')
      .toLowerCase();

  const buildFacebookPostKey = (payload?: { title?: string; text?: string; link?: string }) =>
    [
      normalizeFacebookKey(payload?.title),
      normalizeFacebookKey(payload?.text),
      normalizeFacebookKey(payload?.link),
    ].join('||');

  const uploadedFacebookKeys = useMemo(() => {
    return new Set(
      (facebookPosts || []).map((row) =>
        buildFacebookPostKey({
          title: row?.title,
          text: row?.text,
          link: row?.link,
        })
      )
    );
  }, [facebookPosts]);

  const scheduledFacebookKeys = useMemo(() => {
    return new Set(
      (facebookSchedules || []).map((row) =>
        buildFacebookPostKey({
          title: row?.title,
          text: row?.text,
          link: row?.link,
        })
      )
    );
  }, [facebookSchedules]);

  const parseSourcesInput = (raw: string) =>
    normalizeSources(
      raw
        .split(/,|\n/)
        .map((s) => s.trim())
        .filter(Boolean)
    );

  const appendSourceCitation = (content: string, sources: string[]) => {
    const cleanedContent = content.replace(/#+\s*Source Citation[\s\S]*$/i, '').trimEnd();
    if (!sources.length) return cleanedContent || content;
    const list = sources.map((url) => `- ${url}`).join('\n');
    return `${cleanedContent}\n\n## Source Citation\n${list}`;
  };

  const parseLocalDateTime = (value?: string | null) => {
    if (!value) return null;
    const normalized = value.includes('T') ? value : value.replace(' ', 'T');
    // The stored time is in UTC, so we need to parse it as UTC
    // Add 'Z' suffix to indicate UTC timezone to JavaScript Date
    const match = normalized.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?/);
    if (match) {
      const [, y, m, d, hh, mm, ss] = match;
      // Create Date from UTC string
      const utcString = `${y}-${m}-${d}T${hh}:${mm}:${ss || '00'}Z`;
      const date = new Date(utcString);
      if (!Number.isNaN(date.getTime())) return date;
      // Fallback to local time parsing if UTC parsing fails
      return new Date(
        Number(y),
        Number(m) - 1,
        Number(d),
        Number(hh),
        Number(mm),
        Number(ss || 0)
      );
    }
    const dateOnlyMatch = normalized.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (dateOnlyMatch) {
      const [, y, m, d] = dateOnlyMatch;
      return new Date(Number(y), Number(m) - 1, Number(d));
    }
    const fallback = new Date(normalized);
    if (Number.isNaN(fallback.getTime())) return null;
    return fallback;
  };

  const formatScheduleLabel = (value: string) => {
    const parsed = parseLocalDateTime(value);
    if (!parsed) return value;
    return parsed.toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' });
  };

  const formatFeedbackTimestamp = (value?: string) => {
    if (!value) return 'Unknown date';
    const parsed = parseLocalDateTime(value);
    if (!parsed) return value;
    return parsed.toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' });
  };

  const formatCrawlerDate = (value?: string) => {
    if (!value) return 'Unknown date';
    const parsed = parseLocalDateTime(value);
    if (!parsed) return value;
    return parsed.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
  };

  const groupedCrawlerSets = useMemo(() => {
    const groups: Record<string, CrawlerSet[]> = {};
    crawlerSets.forEach((set) => {
      const label = formatCrawlerDate(set.created_at);
      if (!groups[label]) groups[label] = [];
      groups[label].push(set);
    });
    return groups;
  }, [crawlerSets]);

  const resolveImageUrl = (url?: string | null) => {
    if (!url || typeof url !== 'string') return '';
    const trimmed = url.trim();
    if (!trimmed || trimmed.toLowerCase() === 'null' || trimmed.toLowerCase() === 'undefined') return '';
    if (trimmed.startsWith('data:image/')) return trimmed;
    try {
      return new URL(trimmed, window.location.origin).toString();
    } catch {
      return trimmed;
    }
  };

  const toMysqlLocalDateTime = (localValue: string) => {
    if (!localValue) return localValue;
    // The datetime-local input returns a value in the user's local timezone
    // We need to convert this to UTC for consistent storage and comparison in MySQL
    const normalized = localValue.includes('T') ? localValue : localValue.replace(' ', 'T');
    // Create a Date object from the local datetime string
    const localDate = new Date(normalized);
    if (Number.isNaN(localDate.getTime())) {
      // Fallback: just format the string if Date parsing fails
      const match = normalized.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/);
      if (!match) return localValue;
      const [, yyyy, mm, dd, hh, min] = match;
      return `${yyyy}-${mm}-${dd} ${hh}:${min}:00`;
    }
    // Convert to UTC components for MySQL storage
    const utcYear = localDate.getUTCFullYear();
    const utcMonth = String(localDate.getUTCMonth() + 1).padStart(2, '0');
    const utcDay = String(localDate.getUTCDate()).padStart(2, '0');
    const utcHours = String(localDate.getUTCHours()).padStart(2, '0');
    const utcMinutes = String(localDate.getUTCMinutes()).padStart(2, '0');
    const utcSeconds = '00';
    return `${utcYear}-${utcMonth}-${utcDay} ${utcHours}:${utcMinutes}:${utcSeconds}`;
  };

  const toLocalInputValue = (value: string) => {
    if (!value) return value;
    // The value from MySQL is stored in UTC format (YYYY-MM-DD HH:MM:SS)
    // We need to convert it back to local time for the datetime-local input
    const normalized = value.includes('T') ? value : value.replace(' ', 'T');
    // Parse as UTC
    const utcDate = new Date(normalized + 'Z'); // Add Z to indicate UTC
    if (Number.isNaN(utcDate.getTime())) {
      // Fallback: try without Z
      const match = normalized.match(/^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2})/);
      if (match) return match[1];
      return normalized.slice(0, 16);
    }
    // Convert to local time components
    const localYear = utcDate.getFullYear();
    const localMonth = String(utcDate.getMonth() + 1).padStart(2, '0');
    const localDay = String(utcDate.getDate()).padStart(2, '0');
    const localHours = String(utcDate.getHours()).padStart(2, '0');
    const localMinutes = String(utcDate.getMinutes()).padStart(2, '0');
    return `${localYear}-${localMonth}-${localDay}T${localHours}:${localMinutes}`;
  };

  const emptySeo: SEOData = { trendingKeywords: [], relatedTopics: [], searchVolumeInsights: '' };

  const extractJsonCandidate = (text: string) => {
    if (!text) return '';
    if (text.includes('```')) {
      const parts = text.split('```');
      if (parts.length >= 3) {
        const fenced = parts[1];
        const cleaned = fenced.replace(/^json/i, '').trim();
        if (cleaned) return cleaned;
      }
    }
    return text;
  };

  const tryParseJson = (text: string) => {
    const candidate = extractJsonCandidate(text).trim();
    if (!candidate) return null;
    try {
      return JSON.parse(candidate);
    } catch {
      const first = candidate.indexOf('{');
      const last = candidate.lastIndexOf('}');
      if (first !== -1 && last !== -1 && last > first) {
        try {
          return JSON.parse(candidate.slice(first, last + 1));
        } catch {
          return null;
        }
      }
      return null;
    }
  };

  const convertHtmlToMarkdown = (input: string) => {
    if (!input) return input;
    if (!/[<][a-z][\s\S]*>/i.test(input)) return input;
    let text = input;
    text = text.replace(/<h1[^>]*>([\s\S]*?)<\/h1>/gi, '\n# $1\n');
    text = text.replace(/<h2[^>]*>([\s\S]*?)<\/h2>/gi, '\n## $1\n');
    text = text.replace(/<h3[^>]*>([\s\S]*?)<\/h3>/gi, '\n### $1\n');
    text = text.replace(/<p[^>]*>([\s\S]*?)<\/p>/gi, '\n\n$1\n');
    text = text.replace(/<br\s*\/?>/gi, '\n');
    text = text.replace(/<li[^>]*>([\s\S]*?)<\/li>/gi, '\n- $1');
    text = text.replace(/<\/?ul[^>]*>/gi, '\n');
    text = text.replace(/<\/?ol[^>]*>/gi, '\n');
    text = text.replace(/<\/?strong[^>]*>/gi, '**');
    text = text.replace(/<\/?em[^>]*>/gi, '*');
    text = text.replace(/&nbsp;/gi, ' ');
    text = text.replace(/&amp;/gi, '&');
    text = text.replace(/&lt;/gi, '<');
    text = text.replace(/&gt;/gi, '>');
    text = text.replace(/<[^>]+>/g, '');
    return text.replace(/\n{3,}/g, '\n\n').trim();
  };

  const extractMarkdownTitle = (content: string, fallback: string) => {
    if (!content) return { title: fallback, content: '' };
    const lines = content.split(/\r?\n/);
    let title = '';
    let titleLineIndex = -1;
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line) continue;
      if (line.startsWith('# ')) {
        title = line.replace(/^#\s+/, '').trim();
        titleLineIndex = i;
        break;
      }
      const headingMatch = line.match(/^(?:Title|Heading)\s*:\s*(.+)$/i);
      if (headingMatch) {
        title = headingMatch[1].trim();
        titleLineIndex = i;
        break;
      }
      break;
    }
    const remaining = lines.filter((_, idx) => idx !== titleLineIndex).join('\n').trim();
    return { title: title || fallback, content: remaining };
  };

  const normalizeGeneratedBlog = (raw: any): BlogPost => {
    let candidate = raw;
    if (typeof candidate === 'string') {
      const parsed = tryParseJson(candidate);
      if (parsed) candidate = parsed;
      else candidate = { title: topic || 'Untitled post', content: candidate, excerpt: candidate, seo: emptySeo };
    }

    if (candidate?.content && typeof candidate.content === 'string') {
      const parsedInner = tryParseJson(candidate.content);
      if (parsedInner && typeof parsedInner === 'object' && parsedInner.content) {
        candidate = { ...candidate, ...parsedInner };
      }
    }

    let content = convertHtmlToMarkdown(String(candidate?.content || ''));
    const titleBlock = extractMarkdownTitle(content, String(candidate?.title || topic || 'Untitled post'));
    content = titleBlock.content || content;
    const excerpt = String(candidate?.excerpt || '').trim() || content.split(/\s+/).slice(0, 28).join(' ');
    const normalizedFacebookPost = normalizeFacebookPostInput(candidate?.facebookPost || candidate?.facebook_post, null);
    const resolvedFacebookPost = normalizedFacebookPost || buildFacebookPostDraft({
      topic: titleBlock.title,
      content,
      seo: candidate?.seo || emptySeo,
      imageUrl: candidate?.imageUrl,
    });

    const resolvedImageUrl = candidate?.imageUrl || candidate?.facebookPost?.imageUrl;
    return {
      title: titleBlock.title,
      content,
      excerpt,
      seo: candidate?.seo || emptySeo,
      imageUrl: resolvedImageUrl,
      sources: candidate?.sources,
      facebookPost: resolvedFacebookPost,
    };
  };

  const normalizeSchedule = (row: any): ScheduleEntry => {
    let parsedSeo = emptySeo;
    if (row?.seo_data) {
      try {
        parsedSeo = JSON.parse(row.seo_data);
      } catch {
        parsedSeo = emptySeo;
      }
    }
    let parsedSources: string[] = [];
    if (row?.sources_json) {
      try {
        parsedSources = JSON.parse(row.sources_json);
      } catch {
        parsedSources = [];
      }
    }
    let parsedFacebookPost: FacebookPost | null = null;
    if (row?.facebook_post_json) {
      try {
        parsedFacebookPost = normalizeFacebookPostInput(JSON.parse(row.facebook_post_json), null);
      } catch {
        parsedFacebookPost = null;
      }
    }
    if (!parsedFacebookPost && row?.facebookPost) {
      parsedFacebookPost = normalizeFacebookPostInput(row.facebookPost, null);
    }
    return {
      id: Number(row.id),
      title: row.topic,
      content: row.content || '',
      seo: parsedSeo,
      imageUrl: row.image_url || undefined,
      category: row.category || '',
      scheduledFor: row.scheduled_for,
      status: row.status || 'scheduled',
      sources: parsedSources,
      facebookPost: parsedFacebookPost || buildFacebookPostDraft({
        topic: row.topic || 'Untitled post',
        content: row.content || '',
        seo: parsedSeo,
        imageUrl: row.image_url || undefined,
      }),
    };
  };

  const getFacebookPostFromRow = (row: any): FacebookPost | null => {
    if (!row) return null;
    if (row.facebook_post_json) {
      try {
        return normalizeFacebookPostInput(JSON.parse(row.facebook_post_json), null);
      } catch {
        return null;
      }
    }
    if (row.facebookPost) {
      return normalizeFacebookPostInput(row.facebookPost, null);
    }
    if (row.content) {
      const seo = row.seo_data ? (() => { try { return JSON.parse(row.seo_data); } catch { return emptySeo; } })() : emptySeo;
      return buildFacebookPostDraft({
        topic: row.topic || 'Untitled post',
        content: row.content,
        seo,
        imageUrl: row.image_url,
      });
    }
    return null;
  };

  const mergeSchedulesById = (existing: ScheduleEntry[], incoming: ScheduleEntry[]) => {
    if (existing.length === 0) return incoming;
    if (incoming.length === 0) return existing;
    const map = new Map<number, ScheduleEntry>();
    for (const entry of existing) {
      map.set(entry.id, entry);
    }
    for (const entry of incoming) {
      const prev = map.get(entry.id);
      if (!prev) {
        map.set(entry.id, entry);
        continue;
      }
      const merged: ScheduleEntry = {
        ...prev,
        ...Object.keys(entry).reduce((acc, key) => {
          const value = (entry as any)[key];
          if (value !== undefined && value !== null) {
            (acc as any)[key] = value;
          }
          return acc;
        }, {} as Partial<ScheduleEntry>),
      };
      map.set(entry.id, merged);
    }
    return Array.from(map.values());
  };

  const fetchScheduledBlogs = async (reset: boolean = true) => {
    try {
      const offset = reset ? 0 : scheduledBlogsRef.current.length;
      const res = await apiFetch(`/api/schedules?limit=${QUEUE_PAGE_SIZE}&offset=${offset}`, { credentials: 'include' });
      if (!res.ok) return;
      const data = await res.json();
      const normalized = (data || []).map(normalizeSchedule);
      let nextList: ScheduleEntry[] = [];
      if (reset) {
        setScheduledBlogs((prev) => {
          nextList = mergeSchedulesById(prev, normalized);
          scheduledBlogsRef.current = nextList;
          return nextList;
        });
      } else {
        setScheduledBlogs((prev) => {
          nextList = [...prev, ...normalized];
          scheduledBlogsRef.current = nextList;
          return nextList;
        });
      }
      if (reset && scheduledBlogsRef.current.length > 0) {
        setQueueHasMore((prev) => prev);
      } else {
        setQueueHasMore(normalized.length === QUEUE_PAGE_SIZE);
      }
      return nextList as ScheduleEntry[];
    } catch (error) {
      console.error('Failed to fetch schedules:', error);
    }
    return [] as ScheduleEntry[];
  };

  const fetchFacebookPosts = async () => {
    setFacebookPostsLoading(true);
    try {
      const res = await apiFetch('/api/facebook-posts', { credentials: 'include' });
      if (!res.ok) throw new Error('Failed to load Facebook posts');
      const rows = await res.json();
      setFacebookPosts(Array.isArray(rows) ? rows : []);
    } catch (error) {
      console.error('Failed to fetch Facebook posts:', error);
    } finally {
      setFacebookPostsLoading(false);
    }
  };

  const fetchFacebookSchedules = async () => {
    setFacebookSchedulesLoading(true);
    try {
      const res = await apiFetch('/api/facebook-schedules', { credentials: 'include' });
      if (!res.ok) throw new Error('Failed to load Facebook schedules');
      const rows = await res.json();
      setFacebookSchedules(Array.isArray(rows) ? rows : []);
    } catch (error) {
      console.error('Failed to fetch Facebook schedules:', error);
    } finally {
      setFacebookSchedulesLoading(false);
    }
  };

  const startFacebookScheduleEdit = (row: any) => {
    setEditingFacebookScheduleId(Number(row.id));
    setEditingFacebookScheduleTime(toLocalInputValue(row.scheduled_for));
    setEditingFacebookScheduleText(String(row.text || ''));
  };

  const cancelFacebookScheduleEdit = () => {
    setEditingFacebookScheduleId(null);
    setEditingFacebookScheduleTime('');
    setEditingFacebookScheduleText('');
  };

  const saveFacebookScheduleEdit = async () => {
    if (editingFacebookScheduleId === null) return;
    if (!editingFacebookScheduleTime) {
      setFacebookScheduleError('Please select a schedule time');
      return;
    }
    try {
      await apiFetch(`/api/facebook-schedules/${editingFacebookScheduleId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          scheduledFor: toMysqlLocalDateTime(editingFacebookScheduleTime),
          text: editingFacebookScheduleText,
        }),
      });
      await fetchFacebookSchedules();
      cancelFacebookScheduleEdit();
    } catch (error) {
      console.error('Failed to update Facebook schedule:', error);
      setFacebookScheduleError('Failed to save changes.');
    }
  };

  const deleteFacebookSchedule = async (id: number) => {
    try {
      await apiFetch(`/api/facebook-schedules/${id}`, {
        method: 'DELETE',
        credentials: 'include',
      });
      await fetchFacebookSchedules();
    } catch (error) {
      console.error('Failed to delete Facebook schedule:', error);
    }
  };

  const uploadFacebookPost = async (post: FacebookPost) => {
    if (facebookUploadLoading) return;
    setFacebookUploadLoading(true);
    setFacebookUploadSuccess(false);
    setFacebookUploadError('');
    const resolvedHashtags = normalizeHashtags(
      post.hashtags || [],
      blog?.title || manualTopic || 'Untitled post',
      blog?.seo || buildManualSeoData(),
      { includeDefaults: false }
    );
    const payload = {
      title: blog?.title || manualTopic || 'Untitled post',
      text: post.text,
      hashtags: resolvedHashtags,
      link: post.link,
      imageUrl: post.imageUrl,
      pageName: post.pageName || 'Blogistan',
    };
    try {
      const res = await apiFetch('/api/facebook-posts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const errText = await res.text();
        throw new Error(errText || 'Failed to upload Facebook post');
      }
      await fetchFacebookPosts();
      setFacebookUploadSuccess(true);
      window.setTimeout(() => setFacebookUploadSuccess(false), 3200);
    } catch (err: any) {
      setFacebookUploadError(err?.message || 'Failed to upload Facebook post');
      window.setTimeout(() => setFacebookUploadError(''), 4000);
      throw err;
    } finally {
      setFacebookUploadLoading(false);
    }
  };

  const scheduleFacebookPost = async (post: FacebookPost, scheduledFor: string) => {
    if (facebookScheduleLoading) return;
    setFacebookScheduleLoading(true);
    setFacebookScheduleSuccess(false);
    setFacebookScheduleError('');
    const resolvedHashtags = normalizeHashtags(
      post.hashtags || [],
      blog?.title || manualTopic || 'Untitled post',
      blog?.seo || buildManualSeoData(),
      { includeDefaults: false }
    );
    const payload = {
      title: blog?.title || manualTopic || 'Untitled post',
      text: post.text,
      hashtags: resolvedHashtags,
      link: post.link,
      imageUrl: post.imageUrl,
      pageName: post.pageName || 'Blogistan',
      scheduledFor,
    };
    try {
      const res = await apiFetch('/api/facebook-schedules', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const errText = await res.text();
        throw new Error(errText || 'Failed to schedule Facebook post');
      }
      await fetchFacebookSchedules();
      setFacebookScheduleSuccess(true);
      window.setTimeout(() => setFacebookScheduleSuccess(false), 3200);
    } finally {
      setFacebookScheduleLoading(false);
    }
  };

  const fetchScheduleById = async (id: number) => {
    const res = await apiFetch(`/api/schedules/${id}`, { credentials: 'include' });
    if (!res.ok) throw new Error('Failed to load schedule');
    const row = await res.json();
    return normalizeSchedule(row);
  };

  useEffect(() => {
    if (!showScheduleQueueModal && scheduledBlogs.length === 0) return;
    const interval = window.setInterval(() => {
      fetchScheduledBlogs(true);
    }, 30_000);
    return () => window.clearInterval(interval);
  }, [showScheduleQueueModal, scheduledBlogs.length]);

  useEffect(() => {
    if (view !== 'facebook') return;
    fetchSavedBlogs(true);
    fetchFacebookPosts();
    fetchFacebookSchedules();
    setFacebookPostsVisible(3);
    setFacebookSchedulesVisible(3);
  }, [view]);

  const handleOpenUploadOptions = () => {
    if (!blog) return;
    setScheduleSource('generated');
    setScheduleAction(viewingScheduleId !== null ? 'update' : 'create');
    setIncludeFacebookOnUpload(true);
    setIncludeFacebookOnSchedule(true);
    setShowUploadOptionsModal(true);
  };

  const handleUploadNow = () => {
    setShowUploadOptionsModal(false);
    if (scheduleSource === 'manual') {
      handleManualUpload();
      return;
    }
    setShowCategoryModal(true);
  };

  const handleScheduleCreate = async () => {
    if (scheduleAction === 'update') {
      if (viewingScheduleId === null) return;
      if (!scheduleTime) {
        setScheduleError('Please select a schedule time');
        return;
      }
      setIsScheduling(true);
      try {
        await apiFetch(`/api/schedules/${viewingScheduleId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({ scheduledFor: toMysqlLocalDateTime(scheduleTime) }),
        });
        await fetchScheduledBlogs();
      } catch (error) {
        console.error('Schedule update failed:', error);
      } finally {
        setIsScheduling(false);
      }
      setShowScheduleModal(false);
      setShowUploadOptionsModal(false);
      setScheduleTime('');
      setScheduleSuccess(true);
      setView('generator');
      setStep('idle');
      setBlog(null);
      setTimeout(() => setScheduleSuccess(false), 3000);
      return;
    }
    if (scheduleSource === 'generated' && !blog) return;
    if (scheduleSource === 'manual' && (!manualTopic.trim() || !manualContent.trim())) return;
    if (!scheduleTime) {
      setScheduleError('Please select a schedule time');
      return;
    }
    const catResult = parseAndValidateCategories(scheduleCategory);
    if ('error' in catResult) {
      setScheduleError(catResult.error);
      return;
    }
    const normalizedCategory = catResult.categories.join(', ');
    setScheduleError('');
    setIsScheduling(true);
    try {
      const sources = scheduleSource === 'manual'
        ? parseSourcesInput(manualSources)
        : normalizeSources(blog?.sources || []);
      const contentWithSources = appendSourceCitation(
        scheduleSource === 'manual' ? applyHardBreaksOutsideCode(manualContent.trim()) : blog!.content,
        sources
      );
      const facebookPost = includeFacebookOnSchedule
        ? scheduleSource === 'manual'
          ? buildManualFacebookPost()
          : blog!.facebookPost || buildFacebookPostDraft({
              topic: blog!.title,
              content: blog!.content,
              seo: blog!.seo,
              imageUrl: blog!.imageUrl,
            })
        : undefined;
      await apiFetch('/api/schedules', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          topic: scheduleSource === 'manual' ? manualTopic.trim() : blog!.title,
          content: contentWithSources,
          seoData: scheduleSource === 'manual' ? buildManualSeoData() : blog!.seo,
          imageUrl: scheduleSource === 'manual' ? manualImageUrl.trim() || undefined : blog!.imageUrl,
          category: normalizedCategory,
          scheduledFor: toMysqlLocalDateTime(scheduleTime),
          sources,
          ...(facebookPost ? { facebookPost } : {}),
        }),
      });
      await fetchScheduledBlogs();
    } catch (error) {
      console.error('Schedule create failed:', error);
    } finally {
      setIsScheduling(false);
    }
    setShowScheduleModal(false);
    setShowUploadOptionsModal(false);
    setScheduleTime('');
    setScheduleCategory('');
    setScheduleSuccess(true);
    setViewingScheduleId(null);
    setView('generator');
    setStep('idle');
    setBlog(null);
    setTimeout(() => setScheduleSuccess(false), 3000);
  };

  const handleOpenManualUploadOptions = () => {
    const trimmedTopic = manualTopic.trim();
    const trimmedContent = manualContent.trim();
    if (!trimmedTopic) {
      alert('Topic/Title is required');
      return;
    }
    if (!trimmedContent) {
      alert('Content is required');
      return;
    }
    if (!manualCategory.trim()) {
      setManualCategoryError('At least one category is required');
      return;
    }
    setScheduleSource('manual');
    setScheduleAction('create');
    setIncludeFacebookOnUpload(true);
    setIncludeFacebookOnSchedule(true);
    setShowUploadOptionsModal(true);
  };

  const handleStartScheduleEdit = async (entry: ScheduleEntry) => {
    setEditingScheduleId(entry.id);
    setEditingScheduleTime(entry.scheduledFor);
    setEditingScheduleCategory(entry.category);
    setScheduleError('');
    if (!entry.content) {
      try {
        const full = await fetchScheduleById(entry.id);
        setEditingScheduleContent(full.content || '');
        setScheduledBlogs((prev) => prev.map((b) => (b.id === entry.id ? { ...b, ...full } : b)));
      } catch (error) {
        console.error('Failed to load schedule content:', error);
        setEditingScheduleContent('');
      }
      return;
    }
    setEditingScheduleContent(entry.content);
  };

  const handleCancelScheduleEdit = () => {
    setEditingScheduleId(null);
    setEditingScheduleTime('');
    setEditingScheduleCategory('');
    setEditingScheduleContent('');
    setScheduleError('');
  };

  const handleUpdateSchedule = async () => {
    if (editingScheduleId === null) return;
    if (!editingScheduleTime) {
      setScheduleError('Please select a schedule time');
      return;
    }
    const catResult = parseAndValidateCategories(editingScheduleCategory);
    if ('error' in catResult) {
      setScheduleError(catResult.error);
      return;
    }
    const normalizedCategory = catResult.categories.join(', ');
    setIsScheduling(true);
    try {
      await apiFetch(`/api/schedules/${editingScheduleId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          scheduledFor: toMysqlLocalDateTime(editingScheduleTime),
          category: normalizedCategory,
          content: editingScheduleContent,
        }),
      });
      await fetchScheduledBlogs(true);
      setScheduledBlogs((prev) =>
        prev.map((entry) =>
          entry.id === editingScheduleId
            ? { ...entry, scheduledFor: editingScheduleTime, category: normalizedCategory, content: editingScheduleContent }
            : entry
        )
      );
      handleCancelScheduleEdit();
      window.setTimeout(() => fetchScheduledBlogs(true), 400);
    } catch (error) {
      console.error('Schedule update failed:', error);
      setScheduleError('Failed to save changes. Try again.');
    } finally {
      setIsScheduling(false);
    }
  };

  const handleUpdateScheduledBlog = async () => {
    if (viewingScheduleId === null || !blog) return;
    const sources = normalizeSources(blog.sources || []);
    const contentWithSources = appendSourceCitation(blog.content, sources);
    const facebookPost = blog.facebookPost || buildFacebookPostDraft({
      topic: blog.title,
      content: blog.content,
      seo: blog.seo,
      imageUrl: blog.imageUrl,
    });
    setIsScheduling(true);
    try {
      const response = await apiFetch(`/api/schedules/${viewingScheduleId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          topic: blog.title,
          content: contentWithSources,
          seoData: blog.seo,
          imageUrl: blog.imageUrl,
          category: category,
          sources,
          facebookPost,
        }),
      });
      const data = await response.json().catch(() => ({}));
      const storedImageUrl = typeof data.imageUrl === 'string' && data.imageUrl.trim()
        ? data.imageUrl
        : blog.imageUrl;
      setBlog((prev) => (prev ? { ...prev, imageUrl: storedImageUrl } : prev));
      setScheduledBlogs((prev) =>
        prev.map((entry) =>
          entry.id === viewingScheduleId ? { ...entry, imageUrl: storedImageUrl } : entry
        )
      );
      await fetchScheduledBlogs(true);
    } catch (error) {
      console.error('Schedule update failed:', error);
    } finally {
      setIsScheduling(false);
    }
    setUpdateSuccess(true);
    setTimeout(() => setUpdateSuccess(false), 3000);
    window.setTimeout(() => fetchScheduledBlogs(true), 400);
  };

  const handleOpenScheduleQueue = async (id?: number) => {
    setShowScheduleQueueModal(true);
    const list = scheduledBlogs.length === 0 ? await fetchScheduledBlogs(true) : scheduledBlogs;
    const safeList = list || [];
    if (id) {
      const entry = safeList.find((b) => b.id === id);
      try {
        const full = entry?.content ? entry : await fetchScheduleById(id);
        if (full) {
          setBlog({
            title: full.title,
            content: full.content,
            excerpt: '',
            seo: full.seo || emptySeo,
            imageUrl: full.imageUrl,
            sources: full.sources || [],
            facebookPost: full.facebookPost || buildFacebookPostDraft({
              topic: full.title,
              content: full.content,
              seo: full.seo || emptySeo,
              imageUrl: full.imageUrl,
            }),
          });
          setTopic(full.title);
          setCategory(full.category);
          setSelectedBlogId(null);
          setSelectedBlogCategory(full.category);
          setView('generator');
          setStep('final');
          setIsEditing(false);
          setViewingScheduleId(full.id);
          setUpdateSuccess(false);
          setShowScheduleQueueModal(false);
          setIsMenuOpen(false);
          if (!entry?.content) {
            setScheduledBlogs((prev) => prev.map((b) => (b.id === full.id ? { ...b, ...full } : b)));
          }
        }
      } catch (error) {
        console.error('Failed to open schedule:', error);
      }
    }
  };

  const handleDeleteSchedule = async (id: number) => {
    const confirmDelete = window.confirm('Delete this scheduled upload?');
    if (!confirmDelete) return;
    setIsScheduling(true);
    try {
      await apiFetch(`/api/schedules/${id}`, {
        method: 'DELETE',
        credentials: 'include',
      });
      await fetchScheduledBlogs();
    } catch (error) {
      console.error('Failed to delete schedule:', error);
    } finally {
      setIsScheduling(false);
    }
    if (editingScheduleId === id) {
      handleCancelScheduleEdit();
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

  /**
   * FEATURE: UPLOAD TO SERVER
   * Sends the blog data (including the base64 image) to our local SQLite backend.
   */
const handleUpload = async () => {
  if (!blog) return;

  const catResult = parseAndValidateCategories(category);
  if ('error' in catResult) {
    setCategoryError(catResult.error);
    return;
  }

  setCategoryError('');
  setUploading(true);
  try {
    const sources = normalizeSources(blog.sources || []);
    const contentWithSources = appendSourceCitation(blog.content, sources);
    const facebookPost = includeFacebookOnUpload
      ? blog.facebookPost || buildFacebookPostDraft({
          topic: blog.title,
          content: blog.content,
          seo: blog.seo,
          imageUrl: blog.imageUrl,
        })
      : undefined;
	    const response = await apiFetch('/api/blogs/upload', {
	      method: 'POST',
	      headers: { 'Content-Type': 'application/json' },
	      credentials: 'include',
      body: JSON.stringify({
        topic,
        content: contentWithSources,
        seoData: blog.seo,
        imageUrl: blog.imageUrl,
        category: catResult.categories.join(', '), // Normalized string for your DB
        sources,
	        ...(facebookPost ? { facebookPost } : {}),
	      }),
	    });
	    if (!response.ok) {
	      const msg = await readApiError(response);
	      const hint = response.status === 401 ? ' (Open /ai/login and sign in, then try again.)' : '';
	      setCategoryError(`Upload failed (${response.status}): ${msg}${hint}`);
	      return;
	    }

	    if (facebookPost && includeFacebookOnUpload) {
	      try {
	        let uploadedId: number | undefined;
	        try {
	          const data = await response.json();
	          if (data && typeof data === 'object' && 'id' in data && typeof (data as any).id === 'number') {
	            uploadedId = (data as any).id;
	          }
	        } catch {
	          // ignore; we can still upload to Facebook with a base link
	        }
	        const link = buildPublicBlogLink(uploadedId);
	        await uploadFacebookPost(withFacebookLink(facebookPost, link));
	      } catch (error) {
	        console.error('Facebook upload failed:', error);
	      }
	    }
	    setUploadSuccess(true);
	    setShowCategoryModal(false);
	    setCategory('');
	    setCategoryError('');
	    setView('generator');
	    setStep('idle');
	    setBlog(null);
	    setTimeout(() => setUploadSuccess(false), 3000);
	  } catch (error) {
	    console.error("Upload failed:", error);
	  } finally {
	    setUploading(false);
  }
};

  const handleManualUpload = async () => {
    const trimmedTopic = manualTopic.trim();
    const trimmedContent = manualContent.trim();

    if (!trimmedTopic) {
      alert('Topic/Title is required');
      return;
    }
    if (!trimmedContent) {
      alert('Content is required');
      return;
    }

    const catResult = parseAndValidateCategories(manualCategory);
    if ('error' in catResult) {
      setManualCategoryError(catResult.error);
      return;
    }

    const seoData: SEOData = buildManualSeoData();
    const sources = parseSourcesInput(manualSources);
    const contentWithSources = appendSourceCitation(applyHardBreaksOutsideCode(trimmedContent), sources);
    const facebookPost = includeFacebookOnUpload ? buildManualFacebookPost() : undefined;

    setManualCategoryError('');
    setManualUploading(true);
    try {
	      const response = await apiFetch('/api/blogs/upload', {
	        method: 'POST',
	        headers: { 'Content-Type': 'application/json' },
	        credentials: 'include',
        body: JSON.stringify({
          topic: trimmedTopic,
          content: contentWithSources,
          seoData,
          imageUrl: manualImageUrl.trim() || undefined,
          category: catResult.categories.join(', '),
          sources,
	          ...(facebookPost ? { facebookPost } : {}),
	        }),
	      });

	      if (!response.ok) {
	        const msg = await readApiError(response);
	        const hint = response.status === 401 ? ' (Open /ai/login and sign in, then try again.)' : '';
	        setManualCategoryError(`Upload failed (${response.status}): ${msg}${hint}`);
	        return;
	      }

	      if (facebookPost && includeFacebookOnUpload) {
	        try {
	          let uploadedId: number | undefined;
	          try {
	            const data = await response.json();
	            if (data && typeof data === 'object' && 'id' in data && typeof (data as any).id === 'number') {
	              uploadedId = (data as any).id;
	            }
	          } catch {
	            // ignore; we can still upload to Facebook with a base link
	          }
	          const link = buildPublicBlogLink(uploadedId);
	          await uploadFacebookPost(withFacebookLink(facebookPost, link));
	        } catch (error) {
	          console.error('Facebook upload failed:', error);
	        }
	      }

	      setManualUploadSuccess(true);
	      setView('generator');
	      setStep('idle');
	      setManualSources('');
	      setManualFacebookText('');
	      setManualFacebookLink('');
	      setManualFacebookHashtags('');
	      setManualFacebookImageUrl('');
	      setTimeout(() => setManualUploadSuccess(false), 3000);
	    } catch (error) {
	      console.error('Manual upload failed:', error);
	    } finally {
	      setManualUploading(false);
	    }
  };

  const handleManualImageFile = (file?: File) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setManualImageUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleManualFacebookImageFile = (file?: File) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setManualFacebookImageUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleDeleteBlog = async (id: number) => {
    const confirmDelete = window.confirm('Delete this blog permanently? This action cannot be undone.');
    if (!confirmDelete) return;
    
    try {
      const response = await apiFetch(`/api/blogs/${id}`, {
        method: 'DELETE',
        credentials: 'include',
      });
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        console.error('Delete failed:', errorData);
        alert(errorData.error || 'Failed to delete blog. You may need to log in as admin.');
        return;
      }
      
      // Successfully deleted - update local state
      setDeleteSuccess(true);
      setTimeout(() => setDeleteSuccess(false), 3000);
      setSavedBlogs((prev) => prev.filter((b) => b.id !== id));
      if (selectedBlogId === id) {
        setSelectedBlogId(null);
        setBlog(null);
        setStep('idle');
      }
    } catch (error) {
      console.error('Delete failed:', error);
      alert('Failed to delete blog. Please try again.');
    }
  };

  const openBlogDetails = async (id: number) => {
    try {
      setIsNavigating(true);
      const res = await apiFetch(`/api/blogs/${id}`);
      if (!res.ok) throw new Error('Failed to load blog');
      const full = await res.json();
      const seo = full?.seo_data ? JSON.parse(full.seo_data) : { trendingKeywords: [], relatedTopics: [], searchVolumeInsights: '' };
      let sources: string[] = [];
      if (full?.sources_json) {
        try {
          sources = JSON.parse(full.sources_json);
        } catch {
          sources = [];
        }
      }
      let facebookPost: FacebookPost | null = null;
      if (full?.facebook_post_json) {
        try {
          facebookPost = normalizeFacebookPostInput(JSON.parse(full.facebook_post_json), null);
        } catch {
          facebookPost = null;
        }
      }
      setBlog({
        title: full.topic,
        content: full.content,
        excerpt: '',
        seo,
        imageUrl: full.image_url,
        sources,
        facebookPost: facebookPost || buildFacebookPostDraft({
          topic: full.topic,
          content: full.content,
          seo,
          imageUrl: full.image_url,
        }),
      });
      setSelectedBlogId(full.id);
      setViewingScheduleId(null);
      setSelectedBlogCategory(full.category || '');
      setTopic(full.topic);
      setStep('final');
      triggerNavigation('generator');
    } catch (error) {
      console.error('Failed to load blog details:', error);
    } finally {
      setIsNavigating(false);
    }
  };

  const handleUpdateBlog = async () => {
    if (!blog || selectedBlogId === null) return;
    setUpdatingBlog(true);
    try {
      const sources = normalizeSources(blog.sources || []);
      const contentWithSources = appendSourceCitation(blog.content, sources);
      const facebookPost = blog.facebookPost || buildFacebookPostDraft({
        topic: blog.title,
        content: blog.content,
        seo: blog.seo,
        imageUrl: blog.imageUrl,
      });
      const response = await apiFetch(`/api/blogs/${selectedBlogId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          topic: blog.title,
          content: applyHardBreaksOutsideCode(contentWithSources),
          seoData: blog.seo,
          imageUrl: blog.imageUrl,
          category: selectedBlogCategory,
          sources,
          facebookPost,
        }),
      });
      if (response.ok) {
        const data = await response.json().catch(() => ({}));
        const storedImageUrl = typeof data.imageUrl === 'string' && data.imageUrl.trim()
          ? data.imageUrl
          : blog.imageUrl;
        setUpdateSuccess(true);
        setTimeout(() => setUpdateSuccess(false), 3000);
        setBlog((prev) => (prev ? { ...prev, imageUrl: storedImageUrl } : prev));
        setSavedBlogs((prev) =>
          prev.map((b) =>
            b.id === selectedBlogId
              ? {
                  ...b,
                  topic: blog.title,
                  content: applyHardBreaksOutsideCode(contentWithSources),
                  seo_data: JSON.stringify(blog.seo),
                  image_url: storedImageUrl,
                  category: selectedBlogCategory,
                  sources_json: JSON.stringify(sources),
                }
              : b
          )
        );
      }
    } catch (error) {
      console.error('Update failed:', error);
    } finally {
      setUpdatingBlog(false);
    }
  };

  /**
   * FEATURE: SAVE EDITS
   * Updates the local blog state with user-modified content.
   */
  const handleSaveEdit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    if (blog) {
      const updatedSources = parseSourcesInput(String(formData.get('sources') || ''));
      const updatedContent = String(formData.get('content') || '');
      setBlog({
        ...blog,
        title: formData.get('title') as string,
        content: appendSourceCitation(updatedContent, updatedSources),
        sources: updatedSources,
      });
    }
    setIsEditing(false);
  };

  const updateFacebookPost = (patch: Partial<FacebookPost>) => {
    setBlog((prev) => {
      if (!prev) return prev;
      const current = prev.facebookPost || buildFacebookPostDraft({
        topic: prev.title,
        content: prev.content,
        seo: prev.seo,
        imageUrl: prev.imageUrl,
      });
      return { ...prev, facebookPost: { ...current, ...patch } };
    });
  };

  const syncFacebookPostFromBlog = async () => {
    if (!blog) return;
    const link = blog.facebookPost?.link || buildDefaultFacebookLink();
    const synced = buildFacebookPostDraft({
      topic: blog.title,
      content: blog.content,
      seo: blog.seo,
      imageUrl: blog.imageUrl,
      link,
    });
    setBlog((prev) => (prev ? { ...prev, facebookPost: synced } : prev));

    if (selectedBlogId === null && viewingScheduleId === null) return;
    try {
      setUpdatingBlog(true);
      const sources = normalizeSources(blog.sources || []);
      const contentWithSources = appendSourceCitation(blog.content, sources);
      if (selectedBlogId !== null) {
        await apiFetch(`/api/blogs/${selectedBlogId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({
            topic: blog.title,
            content: applyHardBreaksOutsideCode(contentWithSources),
            seoData: blog.seo,
            imageUrl: blog.imageUrl,
            category: selectedBlogCategory,
            sources,
            facebookPost: synced,
          }),
        });
        setSavedBlogs((prev) =>
          prev.map((b) =>
            b.id === selectedBlogId
              ? {
                  ...b,
                  facebook_post_json: JSON.stringify(synced),
                }
              : b
          )
        );
      } else if (viewingScheduleId !== null) {
        await apiFetch(`/api/schedules/${viewingScheduleId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({
            topic: blog.title,
            content: contentWithSources,
            seoData: blog.seo,
            imageUrl: blog.imageUrl,
            category: category,
            sources,
            facebookPost: synced,
          }),
        });
        setScheduledBlogs((prev) =>
          prev.map((entry) =>
            entry.id === viewingScheduleId ? { ...entry, facebookPost: synced } : entry
          )
        );
      }
    } catch (error) {
      console.error('Failed to sync Facebook post:', error);
    } finally {
      setUpdatingBlog(false);
    }
  };

  const sortedScheduledBlogs = useMemo(() => {
    return [...scheduledBlogs].sort((a, b) => {
      const timeA = (parseLocalDateTime(a.scheduledFor)?.getTime() ?? 0);
      const timeB = (parseLocalDateTime(b.scheduledFor)?.getTime() ?? 0);
      if (Number.isNaN(timeA) || Number.isNaN(timeB)) {
        return (b.id || 0) - (a.id || 0);
      }
      const byTime = timeB - timeA;
      if (byTime !== 0) return byTime;
      return (b.id || 0) - (a.id || 0);
    });
  }, [scheduledBlogs]);

  const facebookPreview = blog
    ? blog.facebookPost || buildFacebookPostDraft({
        topic: blog.title,
        content: blog.content,
        seo: blog.seo,
        imageUrl: blog.imageUrl,
        link: blog.facebookPost?.link,
      })
    : null;

  const manualFacebookPreview = useMemo(() => {
    if (!manualTopic.trim() && !manualContent.trim()) return null;
    return buildManualFacebookPost();
  }, [
    manualTopic,
    manualContent,
    manualImageUrl,
    manualFacebookImageUrl,
    manualTrendingKeywords,
    manualRelatedTopics,
    manualSearchVolumeInsights,
    manualFacebookText,
    manualFacebookLink,
    manualFacebookHashtags,
  ]);

  const showLottieOverlay =
    loading || uploading || manualUploading || updatingBlog || regeneratingImage || isNavigating || isScheduling;
  const lottieLabel = isNavigating
    ? 'Switching view...'
    : uploading || manualUploading || updatingBlog || isScheduling
    ? 'Uploading to database...'
    : regeneratingImage
    ? 'Regenerating image...'
    : loading
    ? 'Generating content...'
    : 'Working...';

  return (
    <div
      className="min-h-screen bg-[#FFFCFA] text-[#1A1A1A] selection:bg-orange-100"
      style={{ fontFamily: "'DM Sans', 'Helvetica Neue', Helvetica, Arial, sans-serif" }}
    >
      <LottieOverlay show={showLottieOverlay} label={lottieLabel} />
      <AnimatePresence>
        {facebookUploadSuccess && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="fixed top-6 right-6 z-[130] bg-emerald-600 text-white px-4 py-3 rounded-2xl shadow-xl text-sm font-semibold"
          >
            Facebook post uploaded successfully.
          </motion.div>
        )}
        {facebookUploadError && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="fixed top-6 right-6 z-[130] bg-red-600 text-white px-4 py-3 rounded-2xl shadow-xl text-sm font-semibold"
          >
            {facebookUploadError}
          </motion.div>
        )}
        {facebookScheduleSuccess && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="fixed top-6 right-6 z-[130] bg-emerald-600 text-white px-4 py-3 rounded-2xl shadow-xl text-sm font-semibold"
          >
            Facebook post scheduled successfully.
          </motion.div>
        )}
        {facebookScheduleError && !showFacebookScheduleModal && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="fixed top-6 right-6 z-[130] bg-red-600 text-white px-4 py-3 rounded-2xl shadow-xl text-sm font-semibold"
          >
            {facebookScheduleError}
          </motion.div>
        )}
      </AnimatePresence>
      <header className="border-b border-black/5 bg-white/80 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-5xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-8">
            <div className="flex items-center gap-2 cursor-pointer" onClick={() => { triggerNavigation('generator'); setStep('idle'); setIsMenuOpen(false); }}>
              <div className="w-8 h-8 bg-[#E8391D] rounded-full flex items-center justify-center text-white" style={{ boxShadow: '0 4px 10px rgba(232,57,29,0.2)' }}>
                <span className="font-bold text-sm leading-none">C</span>
              </div>
              <span className="font-bold text-lg tracking-tight">Blogistan</span>
            </div>
            
            <nav className="hidden md:flex items-center gap-1 bg-zinc-100 p-1 rounded-xl">
              <button 
                onClick={() => triggerNavigation('generator')}
                className={cn(
                  "px-4 py-1.5 rounded-lg text-sm font-medium transition-all",
                  view === 'generator' ? "bg-white shadow-sm text-[#E8391D]" : "text-zinc-500 hover:text-zinc-800"
                )}
              >
                Generator
              </button>
              <button 
                onClick={() => triggerNavigation('manual')}
                className={cn(
                  "px-4 py-1.5 rounded-lg text-sm font-medium transition-all",
                  view === 'manual' ? "bg-white shadow-sm text-[#E8391D]" : "text-zinc-500 hover:text-zinc-800"
                )}
              >
                Manual
              </button>
              <button 
                onClick={() => { triggerNavigation('history'); fetchSavedBlogs(true); }}
                className={cn(
                  "px-4 py-1.5 rounded-lg text-sm font-medium transition-all",
                  view === 'history' ? "bg-white shadow-sm text-[#E8391D]" : "text-zinc-500 hover:text-zinc-800"
                )}
              >
                Saved Blogs
              </button>
              <button 
                onClick={() => { triggerNavigation('facebook'); fetchSavedBlogs(true); }}
                className={cn(
                  "px-4 py-1.5 rounded-lg text-sm font-medium transition-all",
                  view === 'facebook' ? "bg-white shadow-sm text-[#E8391D]" : "text-zinc-500 hover:text-zinc-800"
                )}
              >
                Facebook Posts
              </button>
              <button 
                onClick={() => { triggerNavigation('feedback'); fetchFeedbackMessages(); }}
                className={cn(
                  "px-4 py-1.5 rounded-lg text-sm font-medium transition-all",
                  view === 'feedback' ? "bg-white shadow-sm text-[#E8391D]" : "text-zinc-500 hover:text-zinc-800"
                )}
              >
                Feedback
              </button>
              <button 
                onClick={() => handleOpenScheduleQueue()}
                className={cn(
                  "px-4 py-1.5 rounded-lg text-sm font-medium transition-all",
                  showScheduleQueueModal ? "bg-white shadow-sm text-[#E8391D]" : "text-zinc-500 hover:text-zinc-800"
                )}
              >
                Queue
              </button>
            </nav>
          </div>
          
          {/* Mobile Menu (BlogWebsite-style dropdown) */}
          <AnimatePresence>
            {isMenuOpen && (
              <>
                <motion.div 
                  className="fixed inset-0 bg-black/20 z-[99] md:hidden"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  onClick={() => setIsMenuOpen(false)}
                />
                <motion.div
                  initial={{ opacity: 0, y: -12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -12 }}
                  transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                  className="fixed left-3 right-3 top-[68px] z-[100] md:hidden rounded-2xl border border-black/10 bg-white/90 backdrop-blur-xl shadow-2xl"
                >
                  <div className="p-3 space-y-2">
                    {[
                      { key: 'generator', label: 'Generator', action: () => triggerNavigation('generator') },
                      { key: 'manual', label: 'Manual', action: () => triggerNavigation('manual') },
                      { key: 'history', label: 'Saved Blogs', action: () => { triggerNavigation('history'); fetchSavedBlogs(true); } },
                      { key: 'facebook', label: 'Facebook Posts', action: () => { triggerNavigation('facebook'); fetchSavedBlogs(true); } },
                      { key: 'feedback', label: 'Feedback', action: () => { triggerNavigation('feedback'); fetchFeedbackMessages(); } },
                      { key: 'queue', label: 'Queue', action: () => handleOpenScheduleQueue() },
                    ].map((item) => (
                      <button
                        key={item.key}
                        onClick={() => { item.action(); setIsMenuOpen(false); }}
                        className={cn(
                          "w-full text-left px-4 py-3 rounded-xl text-sm font-semibold transition-all",
                          view === item.key ? "bg-[#E8391D] text-white" : "text-zinc-700 hover:bg-zinc-100"
                        )}
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>
                </motion.div>
              </>
            )}
          </AnimatePresence>
          
          <div className="flex items-center gap-2">
            <motion.button
              whileTap={{ scale: 0.92 }}
              className="md:hidden w-10 h-10 rounded-full border border-black/10 bg-white/80 hover:bg-white transition-colors flex flex-col items-center justify-center gap-1"
              onClick={() => setIsMenuOpen((prev) => !prev)}
              aria-label="Toggle menu"
            >
              <motion.span
                animate={{ rotate: isMenuOpen ? 45 : 0, y: isMenuOpen ? 5 : 0 }}
                className="w-5 h-0.5 bg-[#1A1A1A] block"
              />
              <motion.span
                animate={{ opacity: isMenuOpen ? 0 : 1 }}
                className="w-5 h-0.5 bg-[#1A1A1A] block"
              />
              <motion.span
                animate={{ rotate: isMenuOpen ? -45 : 0, y: isMenuOpen ? -5 : 0 }}
                className="w-5 h-0.5 bg-[#1A1A1A] block"
              />
            </motion.button>
            {view === 'generator' && blog && step === 'final' && (
              <button
                className="md:hidden p-2 rounded-full border border-black/10 bg-white/80 hover:bg-white transition-colors"
                onClick={handleOpenUploadOptions}
                aria-label="Upload blog"
              >
                <Upload size={16} />
              </button>
            )}
            {view === 'generator' && blog && step === 'final' && (
              <button
                className="md:hidden p-2 rounded-full border border-black/10 bg-white/80 hover:bg-white transition-colors"
                onClick={() => setIsEditing(!isEditing)}
                aria-label="Edit content"
                title="Edit Content"
              >
                <Edit3 size={16} />
              </button>
            )}
            {view === 'generator' && blog && step === 'final' && (
              <div className="hidden md:flex items-center gap-3">
              <button 
                onClick={() => setIsEditing(!isEditing)}
                className="p-2 hover:bg-black/5 rounded-full transition-colors"
                title="Edit Content"
              >
                <Edit3 size={20} />
              </button>
              {selectedBlogId !== null && (
                <button
                  onClick={handleUpdateBlog}
                  disabled={updatingBlog}
                  className={cn(
                    "flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition-all active:scale-95",
                    updateSuccess ? "bg-emerald-600 text-white" : "bg-emerald-600 text-white hover:brightness-95",
                    updatingBlog && "opacity-60"
                  )}
                >
                  {updatingBlog ? <Loader2 size={16} className="animate-spin" /> : updateSuccess ? <Check size={16} /> : <Save size={16} />}
                  {updateSuccess ? 'Updated' : 'Update'}
                </button>
              )}
              <button 
                onClick={handleOpenUploadOptions}
                disabled={uploading}
                className={cn(
                  "flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition-all active:scale-95",
                  uploadSuccess ? "bg-[#E8391D] text-white" : "bg-[#E8391D] text-white hover:brightness-95"
                )}
              >
                {uploading ? <Loader2 size={16} className="animate-spin" /> : uploadSuccess ? <Check size={16} /> : <Upload size={16} />}
                {uploadSuccess ? 'Uploaded' : 'Upload'}
              </button>
            </div>
            )}
            {viewingScheduleId !== null && view === 'generator' && blog && step === 'final' && (
              <button
                onClick={handleUpdateScheduledBlog}
                className={cn(
                  "flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition-all active:scale-95",
                  updateSuccess ? "bg-emerald-600 text-white" : "bg-emerald-600 text-white hover:brightness-95"
                )}
              >
                {updateSuccess ? <Check size={16} /> : <Save size={16} />}
                {updateSuccess ? 'Updated' : 'Update'}
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-6 py-12">
        {view === 'feedback' ? (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="space-y-8"
          >
            <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
              <div className="space-y-1">
                <h2 className="text-3xl font-bold tracking-tight">Feedback Inbox</h2>
                <p className="text-zinc-500">Review messages sent from the feedback form.</p>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-xs font-bold uppercase tracking-widest text-[#E8391D] bg-orange-50 px-3 py-1 rounded-full">
                  {feedbackMessages.length} Total
                </span>
                <button
                  onClick={fetchFeedbackMessages}
                  className="p-2 hover:bg-zinc-100 rounded-full transition-colors"
                  title="Refresh"
                >
                  <RefreshCw size={20} className={cn("text-zinc-400", feedbackLoading && "animate-spin")} />
                </button>
              </div>
            </div>

            {feedbackLoading ? (
              <div className="py-20 text-center border-2 border-dashed border-zinc-200 rounded-3xl bg-white">
                <Loader2 size={36} className="mx-auto text-zinc-300 mb-3 animate-spin" />
                <p className="text-zinc-400 font-medium">Loading feedback…</p>
              </div>
            ) : feedbackError ? (
              <div className="py-16 text-center border-2 border-dashed border-red-200 rounded-3xl bg-red-50/40">
                <p className="text-red-600 font-semibold">Unable to load feedback</p>
                <p className="text-red-500 text-sm mt-2">{feedbackError}</p>
                <button
                  onClick={fetchFeedbackMessages}
                  className="mt-4 px-4 py-2 bg-red-600 text-white rounded-full text-sm font-bold hover:brightness-95 transition-all"
                >
                  Try Again
                </button>
              </div>
            ) : feedbackMessages.length === 0 ? (
              <div className="py-20 text-center border-2 border-dashed border-zinc-200 rounded-3xl">
                <FileText size={48} className="mx-auto text-zinc-200 mb-4" />
                <p className="text-zinc-400 font-medium">No feedback messages yet.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {feedbackMessages.map((entry) => (
                  <motion.div
                    key={entry.id}
                    whileHover={{ y: -4 }}
                    className="bg-white border border-black/5 rounded-3xl p-6 shadow-sm hover:shadow-xl transition-all"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <div className="text-sm font-bold text-zinc-800">
                          {entry.name?.trim() || 'Anonymous'}
                        </div>
                        {entry.email ? (
                          <div className="text-xs text-zinc-500">{entry.email}</div>
                        ) : (
                          <div className="text-xs text-zinc-400">No email provided</div>
                        )}
                      </div>
                      <span className="text-[10px] font-bold uppercase tracking-widest text-[#E8391D] bg-orange-50 px-2 py-0.5 rounded">
                        {formatFeedbackTimestamp(entry.created_at)}
                      </span>
                    </div>
                    <p className="mt-4 text-sm text-zinc-600 whitespace-pre-wrap">{entry.message}</p>
                  </motion.div>
                ))}
              </div>
            )}
          </motion.div>
        ) : view === 'history' ? (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="space-y-8"
          >
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-3xl font-bold tracking-tight">Saved Blogs</h2>
                <p className="text-zinc-500">Access your previously generated content from the SQLite database.</p>
              </div>
              <div className="flex items-center gap-2">
                {deleteSuccess && (
                  <span className="text-emerald-600 text-sm font-medium flex items-center gap-1">
                    <Check size={16} /> Blog deleted successfully
                  </span>
                )}
              <button 
                onClick={() => fetchSavedBlogs(true)}
                className="p-2 hover:bg-zinc-100 rounded-full transition-colors"
                title="Refresh"
              >
                <RefreshCw size={20} className="text-zinc-400" />
              </button>
              </div>
            </div>

            {savedBlogs.length === 0 ? (
              <div className="py-20 text-center border-2 border-dashed border-zinc-200 rounded-3xl">
                <FileText size={48} className="mx-auto text-zinc-200 mb-4" />
                <p className="text-zinc-400 font-medium">No blogs saved yet. Generate one to see it here!</p>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {savedBlogs.map((b) => (
                    <motion.div 
                      key={b.id}
                      whileHover={{ y: -4 }}
                      className="bg-white border border-black/5 rounded-3xl overflow-hidden shadow-sm hover:shadow-xl transition-all group"
                    >
                      {resolveImageUrl(b.image_url) && (
                        <div className="aspect-video overflow-hidden">
                          <img 
                            src={resolveImageUrl(b.image_url)} 
                            alt={b.topic} 
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                          />
                        </div>
                      )}
                      <div className="p-6 space-y-4">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-bold uppercase tracking-widest text-[#E8391D] bg-orange-50 px-2 py-0.5 rounded">
                            {new Date(b.created_at).toLocaleDateString()}
                          </span>
                          <button
                            onClick={() => handleDeleteBlog(b.id)}
                            className="px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-red-500 bg-red-50 rounded hover:bg-red-100 transition-colors"
                          >
                            Delete
                          </button>
                        </div>
                        <h3 className="text-xl font-bold leading-tight line-clamp-2">{b.topic}</h3>
                        <button 
                          onClick={() => openBlogDetails(b.id)}
                          className="w-full py-3 bg-zinc-50 text-zinc-600 rounded-xl text-sm font-bold hover:bg-[#E8391D] hover:text-white transition-all flex items-center justify-center gap-2"
                        >
                          View Details
                          <ArrowRight size={16} />
                        </button>
                      </div>
                    </motion.div>
                  ))}
                </div>
                {savedHasMore && (
                  <div className="flex justify-center pt-4">
                    <button
                      onClick={async () => {
                        if (savedLoadingMore) return;
                        setSavedLoadingMore(true);
                        await fetchSavedBlogs(false);
                        setSavedLoadingMore(false);
                      }}
                      className="px-6 py-3 rounded-full bg-zinc-900 text-white text-sm font-bold hover:bg-black transition-all"
                    >
                      {savedLoadingMore ? 'Loading...' : 'Show More'}
                    </button>
                  </div>
                )}
              </>
            )}
          </motion.div>
        ) : view === 'facebook' ? (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="space-y-8"
          >
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-3xl font-bold tracking-tight">Facebook Posts</h2>
                <p className="text-zinc-500">Review and reuse your saved Facebook drafts.</p>
              </div>
              <button 
                onClick={() => fetchSavedBlogs(true)}
                className="p-2 hover:bg-zinc-100 rounded-full transition-colors"
                title="Refresh"
              >
                <RefreshCw size={20} className="text-zinc-400" />
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-4">
              <div className="bg-white border border-black/5 rounded-3xl p-6 shadow-sm space-y-4">
                <div className="flex items-center justify-between">
                  <div className="text-sm font-bold text-zinc-800">Scheduled Facebook Posts</div>
                  <button
                    onClick={fetchFacebookSchedules}
                    className="px-3 py-1.5 rounded-full text-[10px] font-bold uppercase tracking-wider text-zinc-600 bg-zinc-100 hover:bg-zinc-200"
                  >
                    Refresh
                  </button>
                </div>
                {facebookSchedulesLoading ? (
                  <p className="text-xs text-zinc-400">Loading...</p>
                ) : facebookSchedules.length === 0 ? (
                  <p className="text-xs text-zinc-400">No scheduled Facebook posts yet.</p>
                ) : (
                  <div className="space-y-3">
                    {facebookSchedules.slice(0, facebookSchedulesVisible).map((row) => (
                      <div key={`fbs-${row.id}`} className="border border-black/5 rounded-2xl p-3 bg-zinc-50 space-y-2">
                        {editingFacebookScheduleId === row.id ? (
                          <>
                            <div className="text-xs font-semibold text-zinc-700">{row.title}</div>
                            <input
                              type="datetime-local"
                              value={editingFacebookScheduleTime}
                              onChange={(e) => {
                                setEditingFacebookScheduleTime(e.target.value);
                                if (facebookScheduleError) setFacebookScheduleError('');
                              }}
                              className="w-full px-3 py-2 bg-white border border-black/10 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-[#1877F2]"
                            />
                            <textarea
                              value={editingFacebookScheduleText}
                              onChange={(e) => setEditingFacebookScheduleText(e.target.value)}
                              rows={4}
                              className="w-full px-3 py-2 bg-white border border-black/10 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-[#1877F2]"
                            />
                            {facebookScheduleError ? (
                              <p className="text-[11px] text-red-500">{facebookScheduleError}</p>
                            ) : null}
                            <div className="flex items-center gap-2">
                              <button
                                onClick={saveFacebookScheduleEdit}
                                className="px-3 py-1.5 rounded-full text-[10px] font-bold bg-emerald-600 text-white hover:brightness-95"
                              >
                                Save
                              </button>
                              <button
                                onClick={cancelFacebookScheduleEdit}
                                className="px-3 py-1.5 rounded-full text-[10px] font-bold bg-zinc-200 text-zinc-700 hover:bg-zinc-300"
                              >
                                Cancel
                              </button>
                            </div>
                          </>
                        ) : (
                          <>
                            <div className="text-xs font-semibold text-zinc-700">{row.title}</div>
                            <div className="text-[11px] text-zinc-500 line-clamp-2">{row.text}</div>
                            <div className="text-[10px] text-zinc-400">{formatScheduleLabel(row.scheduled_for)}</div>
                            <div className="flex items-center gap-2">
                              <button
                                onClick={() => startFacebookScheduleEdit(row)}
                                className="px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider text-amber-600 bg-amber-50 hover:bg-amber-100 transition-colors"
                              >
                                Edit
                              </button>
                              <button
                                onClick={() => deleteFacebookSchedule(row.id)}
                                className="px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider text-red-500 bg-red-50 hover:bg-red-100 transition-colors"
                              >
                                Delete
                              </button>
                            </div>
                          </>
                        )}
                      </div>
                    ))}
                    {facebookSchedules.length > facebookSchedulesVisible && (
                      <button
                        onClick={() => setFacebookSchedulesVisible((prev) => prev + 3)}
                        className="w-full py-2 rounded-full text-xs font-bold bg-white border border-black/10 text-zinc-700 hover:bg-zinc-100 transition-all"
                      >
                        Show More
                      </button>
                    )}
                  </div>
                )}
              </div>
              <div className="bg-white border border-black/5 rounded-3xl p-6 shadow-sm space-y-4">
                <div className="flex items-center justify-between">
                  <div className="text-sm font-bold text-zinc-800">Uploaded Facebook Posts</div>
                  <button
                    onClick={fetchFacebookPosts}
                    className="px-3 py-1.5 rounded-full text-[10px] font-bold uppercase tracking-wider text-zinc-600 bg-zinc-100 hover:bg-zinc-200"
                  >
                    Refresh
                  </button>
                </div>
                {facebookPostsLoading ? (
                  <p className="text-xs text-zinc-400">Loading...</p>
                ) : facebookPosts.length === 0 ? (
                  <p className="text-xs text-zinc-400">No uploaded Facebook posts yet.</p>
                ) : (
                  <div className="space-y-3">
                    {facebookPosts.slice(0, facebookPostsVisible).map((row) => (
                      <div key={`fbp-${row.id}`} className="border border-black/5 rounded-2xl p-3 bg-zinc-50">
                        <div className="text-xs font-semibold text-zinc-700">{row.title}</div>
                        <div className="text-[11px] text-zinc-500 line-clamp-2">{row.text}</div>
                      </div>
                    ))}
                    {facebookPosts.length > facebookPostsVisible && (
                      <button
                        onClick={() => setFacebookPostsVisible((prev) => prev + 3)}
                        className="w-full py-2 rounded-full text-xs font-bold bg-white border border-black/10 text-zinc-700 hover:bg-zinc-100 transition-all"
                      >
                        Show More
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>

            {savedBlogs.length === 0 ? (
              <div className="py-20 text-center border-2 border-dashed border-zinc-200 rounded-3xl">
                <FileText size={48} className="mx-auto text-zinc-200 mb-4" />
                <p className="text-zinc-400 font-medium">No saved posts yet. Generate and upload a blog to create one.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {savedBlogs.map((row) => {
                  const post = getFacebookPostFromRow(row);
                  const postKey = buildFacebookPostKey({
                    title: row?.topic || '',
                    text: post?.text || '',
                    link: post?.link || buildDefaultFacebookLink(),
                  });
                  const isUploaded = uploadedFacebookKeys.has(postKey);
                  const isScheduled = scheduledFacebookKeys.has(postKey);
                  return (
                    <motion.div
                      key={`fb-${row.id}`}
                      whileHover={{ y: -4 }}
                      className="bg-white border border-black/5 rounded-3xl p-4 shadow-sm hover:shadow-xl transition-all"
                    >
                      {(isUploaded || isScheduled) && (
                        <div className="flex items-center justify-end">
                          <span
                            className={cn(
                              "inline-flex items-center gap-1 px-2 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider",
                              isUploaded ? "bg-emerald-50 text-emerald-600" : "bg-blue-50 text-blue-600"
                            )}
                          >
                            <Check size={12} />
                            {isUploaded ? 'Uploaded' : 'Scheduled'}
                          </span>
                        </div>
                      )}
                      <div className="bg-[#F0F2F5] p-4 rounded-2xl">
                        <div className="bg-white border border-black/10 rounded-2xl overflow-hidden">
                          <div className="flex items-start gap-3 p-4">
                            <div className="w-10 h-10 rounded-full bg-[#E7F3FF] text-[#1877F2] font-bold flex items-center justify-center">
                              {(post?.pageName || 'Blogistan').slice(0, 1)}
                            </div>
                            <div className="space-y-0.5">
                              <div className="text-sm font-bold text-zinc-800">{post?.pageName || 'Blogistan'}</div>
                              <div className="text-[11px] text-zinc-400">{new Date(row.created_at).toLocaleDateString()}</div>
                            </div>
                          </div>
                          <div className="px-4 pb-3 text-sm text-zinc-700 whitespace-pre-wrap">
                            {post?.text || 'No Facebook draft stored yet. Open the blog to generate one.'}
                          </div>
                          {resolveImageUrl(post?.imageUrl || row.image_url) && (
                            <div className="aspect-video bg-zinc-100">
                              <img
                                src={resolveImageUrl(post?.imageUrl || row.image_url)}
                                alt={row.topic}
                                className="w-full h-full object-cover"
                                referrerPolicy="no-referrer"
                              />
                            </div>
                          )}
                          <div className="p-4 border-t border-black/5 bg-zinc-50 space-y-1">
                            <div className="text-[11px] uppercase tracking-wider text-zinc-400">
                              {(post?.link || buildDefaultFacebookLink()).replace(/^https?:\/\//, '')}
                            </div>
                            <div className="text-sm font-semibold text-zinc-700">{row.topic}</div>
                          </div>
                          {post?.hashtags?.length ? (
                            <div className="px-4 py-3 border-t border-black/5 flex flex-wrap gap-2 text-xs text-[#1877F2]">
                              {post.hashtags.map((tag) => (
                                <span key={`${row.id}-${tag}`}>{tag}</span>
                              ))}
                            </div>
                          ) : null}
                        </div>
                      </div>
                      <div className="pt-4 grid grid-cols-2 gap-3">
                        <button
                          onClick={() => openBlogDetails(row.id)}
                          className="py-2 rounded-xl bg-zinc-900 text-white text-xs font-bold hover:bg-black transition-all"
                        >
                          Open Blog
                        </button>
                        <button
                          onClick={() => { triggerNavigation('generator'); openBlogDetails(row.id); }}
                          className="py-2 rounded-xl bg-[#1877F2] text-white text-xs font-bold hover:brightness-95 transition-all"
                        >
                          Edit Draft
                        </button>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            )}

          </motion.div>
        ) : view === 'manual' ? (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-8"
          >
            <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
              <div className="space-y-1">
                <h2 className="text-3xl font-bold tracking-tight">Manual Blog Creator</h2>
                <p className="text-zinc-500">Fill everything yourself, then upload to the server.</p>
              </div>
                <button
                  onClick={() => triggerNavigation('generator')}
                  className="px-4 py-2 bg-zinc-100 text-zinc-700 rounded-xl text-sm font-bold hover:bg-zinc-200 transition-all"
                >
                  Back to Generator
                </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              <div className="lg:col-span-6 bg-white p-8 rounded-3xl border border-black/5 shadow-xl space-y-6">
                <div className="space-y-2">
                  <label className="text-xs font-bold uppercase tracking-wider text-zinc-400">Topic / Title</label>
                  <input
                    value={manualTopic}
                    onChange={(e) => setManualTopic(e.target.value)}
                    placeholder="e.g., The Future of Sustainable Living"
                    className="w-full px-4 py-3 bg-zinc-50 border border-black/5 rounded-xl text-lg font-bold focus:outline-none focus:ring-2 focus:ring-[#E8391D]"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold uppercase tracking-wider text-zinc-400">Cover Image URL (optional)</label>
                  <div className="flex flex-col md:flex-row gap-3">
                    <input
                      value={manualImageUrl}
                      onChange={(e) => setManualImageUrl(e.target.value)}
                      placeholder="https://..."
                      className="w-full px-4 py-3 bg-zinc-50 border border-black/5 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#E8391D]"
                    />
                    <input
                      ref={manualImageInputRef}
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleManualImageFile(e.target.files?.[0])}
                      className="hidden"
                    />
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => manualImageInputRef.current?.click()}
                        className="px-4 py-3 bg-zinc-100 text-zinc-700 rounded-xl text-xs font-bold hover:bg-zinc-200 transition-all whitespace-nowrap"
                      >
                        Upload Image
                      </button>
                      {manualImageUrl.trim() && (
                        <button
                          type="button"
                          onClick={() => setManualImageUrl('')}
                          className="px-3 py-3 bg-zinc-100 text-zinc-700 rounded-xl text-xs font-bold hover:bg-zinc-200 transition-all"
                          aria-label="Clear image"
                        >
                          <X size={14} />
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold uppercase tracking-wider text-zinc-400">Categories (comma-separated, max 3)</label>
                  <input
                    value={manualCategory}
                    onChange={(e) => {
                      setManualCategory(e.target.value);
                      if (manualCategoryError) setManualCategoryError('');
                    }}
                    placeholder="HISTORY, Business, TECH"
                    required
                    className={cn(
                      "w-full px-4 py-3 border rounded-xl transition-all focus:outline-none focus:ring-2 focus:border-transparent",
                      manualCategoryError ? "border-red-500 focus:ring-red-500/20" : "border-black/10 focus:ring-[#E8391D]"
                    )}
                  />
                  {manualCategoryError ? (
                    <p className="text-xs text-red-500 animate-in fade-in slide-in-from-top-1">{manualCategoryError}</p>
                  ) : (
                    <p className="text-xs text-zinc-400">Allowed: {ALLOWED_CATEGORIES.join(', ')}</p>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-xs font-bold uppercase tracking-wider text-zinc-400">Trending Keywords</label>
                    <textarea
                      value={manualTrendingKeywords}
                      onChange={(e) => setManualTrendingKeywords(e.target.value)}
                      placeholder="keyword 1, keyword 2, keyword 3"
                      className="w-full min-h-[110px] px-4 py-3 bg-zinc-50 border border-black/5 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#E8391D] text-sm"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-bold uppercase tracking-wider text-zinc-400">Related Topics</label>
                    <textarea
                      value={manualRelatedTopics}
                      onChange={(e) => setManualRelatedTopics(e.target.value)}
                      placeholder="topic 1, topic 2, topic 3"
                      className="w-full min-h-[110px] px-4 py-3 bg-zinc-50 border border-black/5 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#E8391D] text-sm"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold uppercase tracking-wider text-zinc-400">Search Volume Insights</label>
                  <textarea
                    value={manualSearchVolumeInsights}
                    onChange={(e) => setManualSearchVolumeInsights(e.target.value)}
                    placeholder="Add any notes/insights..."
                    className="w-full min-h-[90px] px-4 py-3 bg-zinc-50 border border-black/5 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#E8391D] text-sm"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold uppercase tracking-wider text-zinc-400">Source Citations (one per line or comma)</label>
                  <textarea
                    value={manualSources}
                    onChange={(e) => setManualSources(e.target.value)}
                    placeholder="https://example.com\nhttps://example.org"
                    className="w-full min-h-[90px] px-4 py-3 bg-zinc-50 border border-black/5 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#E8391D] text-sm"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold uppercase tracking-wider text-zinc-400">Content (Markdown)</label>
                  <textarea
                    value={manualContent}
                    onChange={(e) => setManualContent(e.target.value)}
                    placeholder="# Heading\n\nWrite your post here..."
                    className="w-full min-h-[260px] px-4 py-3 bg-zinc-50 border border-black/5 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#E8391D] text-sm font-mono"
                  />
                </div>

                <div className="bg-zinc-50/60 border border-black/5 rounded-2xl p-4 space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="text-xs font-bold uppercase tracking-wider text-[#1877F2]">Facebook Post</div>
                    <button
                      type="button"
                      onClick={() => {
                        const draft = buildManualFacebookPost();
                        setManualFacebookText(draft.text);
                        setManualFacebookLink(draft.link);
                        setManualFacebookHashtags(draft.hashtags.join(' '));
                      }}
                      className="px-3 py-1.5 rounded-full text-[10px] font-bold uppercase tracking-wider text-[#1877F2] bg-[#E7F3FF] hover:bg-[#D8ECFF] transition-colors"
                    >
                      Generate Draft
                    </button>
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">Post Text</label>
                    <textarea
                      value={manualFacebookText}
                      onChange={(e) => setManualFacebookText(e.target.value)}
                      rows={4}
                      placeholder="Your Facebook post..."
                      className="w-full px-3 py-2 bg-white border border-black/5 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#1877F2]"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">Link</label>
                    <input
                      value={manualFacebookLink}
                      onChange={(e) => setManualFacebookLink(e.target.value)}
                      placeholder={buildDefaultFacebookLink()}
                      className="w-full px-3 py-2 bg-white border border-black/5 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#1877F2]"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">Hashtags</label>
                    <input
                      value={manualFacebookHashtags}
                      onChange={(e) => setManualFacebookHashtags(e.target.value)}
                      placeholder="#Blogistan #Viral #YourTopic"
                      className="w-full px-3 py-2 bg-white border border-black/5 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#1877F2]"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">Facebook Image (optional)</label>
                    <div className="flex flex-col md:flex-row gap-3">
                      <input
                        value={manualFacebookImageUrl}
                        onChange={(e) => setManualFacebookImageUrl(e.target.value)}
                        placeholder="https://... or upload"
                        className="w-full px-3 py-2 bg-white border border-black/5 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#1877F2]"
                      />
                      <input
                        ref={manualFacebookImageInputRef}
                        type="file"
                        accept="image/*"
                        onChange={(e) => handleManualFacebookImageFile(e.target.files?.[0])}
                        className="hidden"
                      />
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => manualFacebookImageInputRef.current?.click()}
                          className="px-4 py-2 bg-zinc-100 text-zinc-700 rounded-xl text-xs font-bold hover:bg-zinc-200 transition-all whitespace-nowrap"
                        >
                          Upload Image
                        </button>
                        {manualFacebookImageUrl.trim() && (
                          <button
                            type="button"
                            onClick={() => setManualFacebookImageUrl('')}
                            className="px-3 py-2 bg-zinc-100 text-zinc-700 rounded-xl text-xs font-bold hover:bg-zinc-200 transition-all"
                            aria-label="Clear Facebook image"
                          >
                            <X size={14} />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                <button
                  onClick={handleOpenManualUploadOptions}
                  disabled={manualUploading || !manualCategory.trim()}
                  className={cn(
                    "w-full py-4 rounded-xl font-bold transition-all flex items-center justify-center gap-2 active:scale-95",
                    manualUploading || !manualCategory.trim()
                      ? "bg-zinc-200 text-zinc-500"
                      : "bg-[#E8391D] text-white hover:brightness-95 shadow-lg shadow-orange-500/20"
                  )}
                >
                  {manualUploading ? (
                    <><Loader2 size={18} className="animate-spin" /> Uploading...</>
                  ) : manualUploadSuccess ? (
                    <><Check size={18} /> Uploaded</>
                  ) : (
                    <><Upload size={18} /> Upload Manual Blog</>
                  )}
                </button>
              </div>

              <div className="lg:col-span-6 space-y-6">
                {resolveImageUrl(manualImageUrl) ? (
                  <div className="bg-white p-6 rounded-3xl border border-black/5 shadow-lg">
                    <div className="aspect-video overflow-hidden rounded-2xl bg-zinc-100">
                      <img
                        src={resolveImageUrl(manualImageUrl)}
                        alt={manualTopic || 'Manual blog cover'}
                        className="w-full h-full object-cover"
                        referrerPolicy="no-referrer"
                      />
                    </div>
                  </div>
                ) : null}

                <div className="bg-white p-8 rounded-3xl border border-black/5 shadow-xl space-y-6">
                  <div className="space-y-2">
                    <span className="text-[10px] font-bold uppercase tracking-widest text-[#E8391D] bg-orange-50 px-2 py-0.5 rounded">
                      Live Preview
                    </span>
                    <h3 className="text-2xl font-bold leading-tight">{manualTopic || 'Untitled post'}</h3>
                    <p className="text-zinc-400 text-sm">{new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}</p>
                  </div>
                  <div className="prose prose-zinc prose-lg max-w-none" style={{ wordBreak: 'break-word', overflowWrap: 'break-word' }}>
                    <Markdown
                      remarkPlugins={[remarkGfm]}
                      components={{
                        a: ({ href, children, ...props }) => (
                          <a
                            href={href}
                            target={href?.startsWith('http') ? '_blank' : undefined}
                            rel={href?.startsWith('http') ? 'noopener noreferrer' : undefined}
                            style={{
                              color: '#E8391D',
                              textDecoration: 'underline',
                              textDecorationColor: 'rgba(232,57,29,0.4)',
                              textUnderlineOffset: '3px',
                              fontWeight: 500,
                            }}
                            {...props}
                          >
                            {children}
                          </a>
                        ),
                        table: ({ ...props }) => (
                          <div style={{ overflowX: 'auto', marginBottom: 24, borderRadius: 12, border: '1px solid #e5e7eb', boxShadow: '0 1px 4px rgba(0,0,0,0.06)' }}>
                            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 15 }} {...props} />
                          </div>
                        ),
                        thead: ({ ...props }) => <thead style={{ background: '#f3f4f6' }} {...props} />,
                        tbody: ({ ...props }) => <tbody {...props} />,
                        tr: ({ ...props }) => <tr style={{ borderBottom: '1px solid #e5e7eb' }} {...props} />,
                        th: ({ ...props }) => (
                          <th style={{ padding: '12px 16px', textAlign: 'left', fontWeight: 700, fontSize: 12, letterSpacing: '0.06em', textTransform: 'uppercase', color: '#111', whiteSpace: 'nowrap', borderBottom: '2px solid #e5e7eb' }} {...props} />
                        ),
                        td: ({ ...props }) => (
                          <td style={{ padding: '12px 16px', color: '#444', verticalAlign: 'top', lineHeight: 1.65, fontSize: 15 }} {...props} />
                        ),
                      }}
                    >
                      {applyHardBreaksOutsideCode(manualContent || 'Start writing on the left to see the preview here.')}
                    </Markdown>
                  </div>
                </div>

                {manualFacebookPreview && (
                  <div className="bg-white p-6 rounded-3xl border border-black/5 shadow-xl space-y-4">
                    <div className="text-xs font-bold uppercase tracking-wider text-[#1877F2]">
                      Facebook Preview
                    </div>
                    <div className="bg-[#F0F2F5] p-4 rounded-2xl">
                      <div className="bg-white border border-black/10 rounded-2xl overflow-hidden">
                        <div className="flex items-start gap-3 p-4">
                          <div className="w-11 h-11 rounded-full bg-[#E7F3FF] text-[#1877F2] font-bold flex items-center justify-center">
                            {(manualFacebookPreview.pageName || 'Blogistan').slice(0, 1)}
                          </div>
                          <div className="space-y-0.5">
                            <div className="text-sm font-bold text-zinc-800">
                              {manualFacebookPreview.pageName || 'Blogistan'}
                            </div>
                            <div className="text-[11px] text-zinc-400">Just now · Public</div>
                          </div>
                        </div>
                        <div className="px-4 pb-3 text-sm text-zinc-700 whitespace-pre-wrap">
                          {manualFacebookPreview.text}
                        </div>
                        {resolveImageUrl(manualFacebookPreview.imageUrl || manualFacebookImageUrl || manualImageUrl) && (
                          <div className="aspect-video bg-zinc-100">
                            <img
                              src={resolveImageUrl(manualFacebookPreview.imageUrl || manualFacebookImageUrl || manualImageUrl)}
                              alt={manualTopic || 'Manual blog cover'}
                              className="w-full h-full object-cover"
                              referrerPolicy="no-referrer"
                            />
                          </div>
                        )}
                        <div className="p-4 border-t border-black/5 bg-zinc-50 space-y-1">
                          <div className="text-[11px] uppercase tracking-wider text-zinc-400">
                            {(manualFacebookPreview.link || buildDefaultFacebookLink()).replace(/^https?:\/\//, '')}
                          </div>
                          <div className="text-sm font-semibold text-zinc-700">{manualTopic || 'Untitled post'}</div>
                        </div>
                        {manualFacebookPreview.hashtags?.length ? (
                          <div className="px-4 py-3 border-t border-black/5 flex flex-wrap gap-2 text-xs text-[#1877F2]">
                            {manualFacebookPreview.hashtags.map((tag) => (
                              <span key={`manual-${tag}`}>{tag}</span>
                            ))}
                          </div>
                        ) : null}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        ) : (
          <>
        <AnimatePresence mode="wait">
          {step === 'idle' && (
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="text-center space-y-8 py-12"
            >
              <div className="space-y-4">
                <h1 className="text-5xl md:text-7xl font-bold tracking-tighter leading-[1.1]">
                  Craft your next <br />
                  <span className="text-[#E8391D] italic serif">viral blog post.</span>
                </h1>
                <p className="text-zinc-500 text-lg max-w-xl mx-auto">
                  Humanized content, SEO-optimized keywords, and ultra-realistic AI images. All in one place.
                </p>
              </div>

              <div className="max-w-2xl mx-auto space-y-4">
                <div className="relative group">
                  <input 
                    type="text"
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                    placeholder="Lets get creative"
                    className="w-full px-8 py-6 bg-white border border-black/10 rounded-3xl text-xl focus:outline-none focus:ring-4 focus:ring-[#E8391D]/10 focus:border-[#E8391D] transition-all shadow-xl shadow-black/5"
                    onKeyDown={(e) => e.key === 'Enter' && handleGenerate()}
                  />
                  <button 
                    onClick={handleGenerate}
                    disabled={!topic.trim() || loading}
                    className="absolute right-3 top-3 bottom-3 px-8 bg-[#E8391D] text-white rounded-2xl font-semibold hover:brightness-95 transition-all disabled:opacity-50 flex items-center gap-2"
                  >
                    {loading ? <Loader2 className="animate-spin" /> : <ArrowRight />}
                    Generate
                  </button>
                </div>

                <div className="text-left space-y-2">
                  <label className="text-sm font-semibold text-zinc-600">
                    Special requirements (optional)
                  </label>
                  <textarea
                    value={specialRequirements}
                    onChange={(e) => setSpecialRequirements(e.target.value)}
                    placeholder="Add any extra instructions for this blog (tone, structure, sections, exclusions, etc.)"
                    rows={3}
                    className="w-full px-6 py-4 bg-white border border-black/10 rounded-2xl text-sm focus:outline-none focus:ring-4 focus:ring-[#E8391D]/10 focus:border-[#E8391D] transition-all shadow-sm shadow-black/5"
                  />
                  <p className="text-xs text-zinc-400">
                    These instructions will be appended to the generation prompt if provided.
                  </p>
                </div>

                <div className="text-left space-y-3">
                  <label className="text-sm font-semibold text-zinc-600">
                    Crawler sites (optional, comma-separated)
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      value={crawlerUrls}
                      onChange={(e) => setCrawlerUrls(e.target.value)}
                      placeholder="https://example.com, https://another-site.com"
                      className="w-full px-6 py-4 bg-white border border-black/10 rounded-2xl text-sm focus:outline-none focus:ring-4 focus:ring-[#E8391D]/10 focus:border-[#E8391D] transition-all shadow-sm shadow-black/5"
                      onKeyDown={(e) => e.key === 'Enter' && handleCrawler()}
                    />
                    <button
                      onClick={handleCrawler}
                      disabled={crawlerLoading}
                      className="absolute right-3 top-3 bottom-3 px-5 bg-zinc-900 text-white rounded-xl text-sm font-semibold hover:brightness-110 transition-all disabled:opacity-60 flex items-center gap-2"
                    >
                      {crawlerLoading ? <Loader2 size={16} className="animate-spin" /> : <Search size={16} />}
                      Search Topic
                    </button>
                  </div>
                  <p className="text-xs text-zinc-400">
                    Leave blank to scan BBC News for trending topics.
                  </p>
                </div>

                {(crawlerError || crawlerResults.length > 0) && (
                  <div className="bg-white border border-black/5 rounded-3xl p-6 shadow-lg space-y-4">
                    <div className="flex items-center justify-between gap-4">
                      <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#E8391D]">
                        <TrendingUp size={14} />
                        Trending Topics
                      </div>
                      <button
                        onClick={handleSaveCrawlerSet}
                        disabled={crawlerSaving || crawlerResults.length === 0}
                        className={cn(
                          "px-4 py-2 rounded-full text-xs font-bold transition-all",
                          crawlerResults.length === 0 || crawlerSaving
                            ? "bg-zinc-200 text-zinc-500 cursor-not-allowed"
                            : "bg-[#E8391D] text-white hover:brightness-95"
                        )}
                      >
                        {crawlerSaving ? 'Saving...' : 'Save To DB'}
                      </button>
                    </div>

                    {crawlerError ? (
                      <p className="text-sm text-red-500">{crawlerError}</p>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-sm border-separate border-spacing-y-2">
                          <thead>
                            <tr className="text-left text-xs uppercase tracking-wider text-zinc-400">
                              <th className="px-4">Original Topic</th>
                              <th className="px-4">Rephrase 1</th>
                              <th className="px-4">Rephrase 2</th>
                              <th className="px-4">Rephrase 3</th>
                              <th className="px-4">Source</th>
                            </tr>
                          </thead>
                          <tbody>
                            {crawlerResults.map((item, idx) => (
                              <tr key={`${item.topic}-${idx}`} className="bg-zinc-50">
                                <td className="px-4 py-3 font-semibold text-zinc-800 rounded-l-2xl">
                                  {item.topic}
                                </td>
                                <td className="px-4 py-3 text-zinc-600">
                                  {item.variants[0] || '-'}
                                </td>
                                <td className="px-4 py-3 text-zinc-600">
                                  {item.variants[1] || '-'}
                                </td>
                                <td className="px-4 py-3 text-zinc-600">
                                  {item.variants[2] || '-'}
                                </td>
                                <td className="px-4 py-3 text-zinc-500 rounded-r-2xl">
                                  {item.source || 'BBC News'}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                )}

                <div className="bg-white border border-black/5 rounded-3xl p-6 shadow-lg space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                      Saved Topic Sets
                    </div>
                    {crawlerSetsLoading ? (
                      <span className="text-xs text-zinc-400">Loading...</span>
                    ) : null}
                  </div>
                  {crawlerSets.length === 0 ? (
                    <p className="text-sm text-zinc-400">No saved sets yet. Run the crawler and save a set.</p>
                  ) : (
                    <div className="space-y-6">
                      {Object.entries(groupedCrawlerSets).map(([dateLabel, sets]) => (
                        <div key={dateLabel} className="space-y-3">
                          <div className="text-sm font-semibold text-zinc-700">{dateLabel}</div>
                          {sets.map((set) => (
                            <div key={set.id} className="border border-black/5 rounded-2xl p-4 bg-zinc-50 space-y-3">
                              <div className="flex items-center justify-between">
                                <div className="text-xs uppercase tracking-wider text-zinc-400">
                                  Set #{set.id}
                                </div>
                                <button
                                  onClick={() => handleDeleteCrawlerSet(set.id)}
                                  disabled={crawlerDeletingId === set.id}
                                  className={cn(
                                    "px-3 py-1.5 rounded-full text-[10px] font-bold uppercase tracking-wider transition-all",
                                    crawlerDeletingId === set.id
                                      ? "bg-zinc-200 text-zinc-500 cursor-not-allowed"
                                      : "bg-red-50 text-red-500 hover:bg-red-100"
                                  )}
                                >
                                  {crawlerDeletingId === set.id ? 'Deleting...' : 'Delete'}
                                </button>
                              </div>
                              <div className="overflow-x-auto">
                                <table className="w-full text-xs border-separate border-spacing-y-2">
                                  <thead>
                                    <tr className="text-left uppercase tracking-wider text-zinc-400">
                                      <th className="px-3">Original</th>
                                      <th className="px-3">Rephrase 1</th>
                                      <th className="px-3">Rephrase 2</th>
                                      <th className="px-3">Rephrase 3</th>
                                      <th className="px-3">Source</th>
                                    </tr>
                                  </thead>
                                  <tbody>
                                    {set.topics.map((topic, idx) => (
                                      <tr key={`${set.id}-${idx}`} className="bg-white">
                                        <td className="px-3 py-2 font-semibold text-zinc-800 rounded-l-xl">{topic.topic}</td>
                                        <td className="px-3 py-2 text-zinc-600">{topic.variants[0] || '-'}</td>
                                        <td className="px-3 py-2 text-zinc-600">{topic.variants[1] || '-'}</td>
                                        <td className="px-3 py-2 text-zinc-600">{topic.variants[2] || '-'}</td>
                                        <td className="px-3 py-2 text-zinc-500 rounded-r-xl">{topic.source || 'BBC News'}</td>
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              </div>
                            </div>
                          ))}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-center gap-3">
                <button
                    onClick={() => {
                      setManualTopic(topic);
                      triggerNavigation('manual');
                    }}
                  className="px-6 py-3 bg-white border border-black/10 rounded-2xl text-sm font-bold hover:border-[#E8391D] hover:text-[#E8391D] transition-all flex items-center gap-2 shadow-sm"
                >
                  <PenTool size={16} />
                  Create Blog Manually
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {loading && (
          <div className="max-w-2xl mx-auto py-20 space-y-12">
            <div className="flex flex-col items-center text-center space-y-6">
              <div className="relative">
                <div className="w-20 h-20 border-4 border-orange-100 rounded-full border-t-[#E8391D] animate-spin" />
                <div className="absolute inset-0 flex items-center justify-center">
                  {step === 'seo' && <TrendingUp className="text-[#E8391D]" />}
                  {step === 'content' && <PenTool className="text-[#E8391D]" />}
                  {step === 'image' && <ImageIcon className="text-[#E8391D]" />}
                </div>
              </div>
              <div className="space-y-2">
                <h2 className="text-2xl font-bold">
                  {step === 'seo' && "Analyzing Trends..."}
                  {step === 'content' && "Writing Humanized Content..."}
                  {step === 'image' && "Generating Realistic Visuals..."}
                </h2>
                <p className="text-zinc-500">This will take about 30-60 seconds. Quality takes time.</p>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-4">
              {[
                { id: 'seo', icon: TrendingUp, label: 'SEO Insights' },
                { id: 'content', icon: PenTool, label: 'Blog Text' },
                { id: 'image', icon: ImageIcon, label: 'AI Image' },
              ].map((s, i) => {
                const isActive = step === s.id;
                const isDone = i < ['seo', 'content', 'image'].indexOf(step);
                return (
                  <div key={s.id} className={cn(
                    "p-4 rounded-2xl border transition-all flex flex-col items-center gap-2",
                    isActive ? "border-[#E8391D] bg-orange-50 shadow-lg shadow-orange-500/10" : "border-black/5 bg-white",
                    isDone && "bg-orange-50 border-orange-200"
                  )}>
                    <s.icon className={cn(isActive ? "text-[#E8391D]" : "text-zinc-300", isDone && "text-[#E8391D]")} size={24} />
                    <span className={cn("text-xs font-bold uppercase tracking-wider", isActive ? "text-[#E8391D]" : "text-zinc-400")}>
                      {s.label}
                    </span>
                    {isDone && <Check size={14} className="text-[#E8391D]" />}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {step === 'final' && blog && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
            <div className="lg:col-span-8 space-y-8">
              {isEditing ? (
                <motion.form 
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  onSubmit={handleSaveEdit}
                  className="bg-white p-8 rounded-3xl border border-black/5 shadow-xl space-y-6"
                >
                  <div className="flex items-center justify-between">
                    <h3 className="text-xl font-bold">Edit Blog Post</h3>
                    <button type="button" onClick={() => setIsEditing(false)} className="p-2 hover:bg-black/5 rounded-full">
                      <X size={20} />
                    </button>
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-bold uppercase tracking-wider text-zinc-400">Title</label>
                    <input 
                      name="title"
                      defaultValue={blog.title}
                      className="w-full px-4 py-3 bg-zinc-50 border border-black/5 rounded-xl text-xl font-bold focus:outline-none focus:ring-2 focus:ring-[#E8391D]"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-bold uppercase tracking-wider text-zinc-400">Content (Markdown)</label>
                    <textarea 
                      name="content"
                      defaultValue={blog.content}
                      rows={15}
                      className="w-full px-4 py-3 bg-zinc-50 border border-black/5 rounded-xl font-mono text-sm focus:outline-none focus:ring-2 focus:ring-[#E8391D]"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-bold uppercase tracking-wider text-zinc-400">Source Citations (one per line or comma)</label>
                    <textarea
                      name="sources"
                      defaultValue={(blog.sources || []).join('\n')}
                      rows={4}
                      placeholder="https://example.com\nhttps://example.org"
                      className="w-full px-4 py-3 bg-zinc-50 border border-black/5 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#E8391D]"
                    />
                  </div>
                  <button 
                    type="submit"
                    className="w-full py-4 bg-[#E8391D] text-white rounded-xl font-bold hover:brightness-95 transition-all flex items-center justify-center gap-2"
                  >
                    <Save size={18} />
                    Save Changes
                  </button>
                </motion.form>
              ) : (
                <div className="bg-white p-8 md:p-12 rounded-3xl border border-black/5 shadow-xl space-y-8">
                  <div className="relative group/img">
                    {resolveImageUrl(blog.imageUrl) && (
                      <img 
                        src={resolveImageUrl(blog.imageUrl)} 
                        alt={blog.title}
                        className={cn(
                          "w-full aspect-video object-cover rounded-2xl shadow-lg transition-opacity",
                          regeneratingImage ? "opacity-50" : "opacity-100"
                        )}
                        referrerPolicy="no-referrer"
                      />
                    )}
                    {regeneratingImage && (
                      <div className="absolute inset-0 flex items-center justify-center bg-black/10 rounded-2xl">
                        <Loader2 className="animate-spin text-white" size={48} />
                      </div>
                    )}
                  </div>

                  <div className="space-y-4">
                    <h1 className="text-4xl md:text-5xl font-bold tracking-tight leading-tight">
                      {blog.title}
                    </h1>
                    <div className="flex items-center gap-4 text-zinc-400 text-sm">
                      <span className="flex items-center gap-1"><span className="font-bold">✍</span> Blogistan</span>
                      <span>•</span>
                      <span>{new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}</span>
                    </div>
                  </div>

                  <div className="prose prose-zinc prose-lg max-w-none" style={{ wordBreak: 'break-word', overflowWrap: 'break-word' }}>
                    <Markdown
                      remarkPlugins={[remarkGfm]}
                      components={{
                        // ── Link rendering ───────────────────────────────────
                        a: ({ href, children, ...props }) => (
                          <a
                            href={href}
                            target={href?.startsWith('http') ? '_blank' : undefined}
                            rel={href?.startsWith('http') ? 'noopener noreferrer' : undefined}
                            style={{
                              color: '#E8391D',
                              textDecoration: 'underline',
                              textDecorationColor: 'rgba(232,57,29,0.4)',
                              textUnderlineOffset: '3px',
                              fontWeight: 500,
                              transition: 'color 0.15s',
                            }}
                            onMouseEnter={e => (e.currentTarget.style.color = '#c42e14')}
                            onMouseLeave={e => (e.currentTarget.style.color = '#E8391D')}
                            {...props}
                          >
                            {children}
                          </a>
                        ),
                        // ── Table rendering ──────────────────────────────────
                        table: ({ ...props }) => (
                          <div style={{ overflowX: 'auto', marginBottom: 24, borderRadius: 12, border: '1px solid #e5e7eb', boxShadow: '0 1px 4px rgba(0,0,0,0.06)' }}>
                            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 15 }} {...props} />
                          </div>
                        ),
                        thead: ({ ...props }) => (
                          <thead style={{ background: '#f3f4f6' }} {...props} />
                        ),
                        tbody: ({ ...props }) => <tbody {...props} />,
                        tr: ({ ...props }) => (
                          <tr style={{ borderBottom: '1px solid #e5e7eb' }} {...props} />
                        ),
                        th: ({ ...props }) => (
                          <th style={{
                            padding: '12px 16px',
                            textAlign: 'left',
                            fontWeight: 700,
                            fontSize: 12,
                            letterSpacing: '0.06em',
                            textTransform: 'uppercase',
                            color: '#111',
                            whiteSpace: 'nowrap',
                            background: '#f3f4f6',
                            borderBottom: '2px solid #e5e7eb',
                          }} {...props} />
                        ),
                        td: ({ ...props }) => (
                          <td style={{
                            padding: '12px 16px',
                            color: '#444',
                            verticalAlign: 'top',
                            lineHeight: 1.65,
                            fontSize: 15,
                          }} {...props} />
                        ),
                      }}
                    >
                      {blog.content}
                    </Markdown>
                  </div>
                </div>
              )}

              {facebookPreview && (
                <div className="bg-white p-6 rounded-3xl border border-black/5 shadow-xl space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="text-xs font-bold uppercase tracking-wider text-[#1877F2]">
                      Facebook Preview
                    </div>
                    <button
                      onClick={syncFacebookPostFromBlog}
                      className="px-3 py-1.5 rounded-full text-[10px] font-bold uppercase tracking-wider text-[#1877F2] bg-[#E7F3FF] hover:bg-[#D8ECFF] transition-colors"
                    >
                      Sync From Blog
                    </button>
                  </div>

                  <div className="bg-[#F0F2F5] p-4 rounded-2xl">
                    <div className="bg-white border border-black/10 rounded-2xl overflow-hidden">
                      <div className="flex items-start gap-3 p-4">
                        <div className="w-11 h-11 rounded-full bg-[#E7F3FF] text-[#1877F2] font-bold flex items-center justify-center">
                          {(facebookPreview.pageName || 'Blogistan').slice(0, 1)}
                        </div>
                        <div className="space-y-0.5">
                          <div className="text-sm font-bold text-zinc-800">
                            {facebookPreview.pageName || 'Blogistan'}
                          </div>
                          <div className="text-[11px] text-zinc-400">Just now · Public</div>
                        </div>
                      </div>
                      <div className="px-4 pb-3 text-sm text-zinc-700 whitespace-pre-wrap">
                        {facebookPreview.text}
                      </div>
                      {resolveImageUrl(facebookPreview.imageUrl || blog.imageUrl) && (
                        <div className="aspect-video bg-zinc-100">
                          <img
                            src={resolveImageUrl(facebookPreview.imageUrl || blog.imageUrl)}
                            alt={blog.title}
                            className="w-full h-full object-cover"
                            referrerPolicy="no-referrer"
                          />
                        </div>
                      )}
                      <div className="p-4 border-t border-black/5 bg-zinc-50 space-y-1">
                        <div className="text-[11px] uppercase tracking-wider text-zinc-400">
                          {(facebookPreview.link || buildDefaultFacebookLink()).replace(/^https?:\/\//, '')}
                        </div>
                        <div className="text-sm font-semibold text-zinc-700">{blog.title}</div>
                        <div className="text-xs text-zinc-500 line-clamp-2">
                          {blog.excerpt || blog.content.split(/\s+/).slice(0, 24).join(' ')}
                        </div>
                      </div>
                      {facebookPreview.hashtags?.length ? (
                        <div className="px-4 py-3 border-t border-black/5 flex flex-wrap gap-2 text-xs text-[#1877F2]">
                          {facebookPreview.hashtags.map((tag) => (
                            <span key={tag}>{tag}</span>
                          ))}
                        </div>
                      ) : null}
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="lg:col-span-4 space-y-6">
              <div className="bg-white p-6 rounded-3xl border border-black/5 shadow-lg space-y-4">
                <div className="flex items-center gap-2 text-[#E8391D]">
                  <Palette size={20} />
                  <h3 className="font-bold text-lg">Image Tools</h3>
                </div>
                <div className="space-y-3">
                  <button 
                    onClick={handleRegenerateImage}
                    disabled={regeneratingImage}
                    className="w-full py-3 bg-zinc-100 text-zinc-600 rounded-xl text-sm font-bold hover:bg-zinc-200 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    {regeneratingImage ? <Loader2 size={16} className="animate-spin" /> : <RefreshCw size={16} />}
                    Regenerate Image
                  </button>
                  <input
                    ref={blogImageInputRef}
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleBlogImageFile(e.target.files?.[0])}
                    className="hidden"
                  />
                  <button 
                    onClick={() => blogImageInputRef.current?.click()}
                    className="w-full py-3 bg-zinc-100 text-zinc-600 rounded-xl text-sm font-bold hover:bg-zinc-200 transition-all flex items-center justify-center gap-2"
                  >
                    <Upload size={16} />
                    Upload from Device
                  </button>
                </div>
              </div>

              {facebookPreview && (
                <div className="bg-white p-6 rounded-3xl border border-black/5 shadow-lg space-y-4">
                  <div className="flex items-center gap-2 text-[#1877F2]">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#1877F2]" />
                    <h3 className="font-bold text-lg">Facebook Editor</h3>
                  </div>

                  <div className="space-y-2">
                    <label className="text-xs font-bold uppercase tracking-wider text-zinc-400">Post Text</label>
                    <textarea
                      value={facebookPreview.text}
                      onChange={(e) => updateFacebookPost({ text: e.target.value })}
                      rows={5}
                      className="w-full px-4 py-3 bg-zinc-50 border border-black/5 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#1877F2]"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="text-xs font-bold uppercase tracking-wider text-zinc-400">Link</label>
                    <input
                      value={facebookPreview.link || buildDefaultFacebookLink()}
                      onChange={(e) => updateFacebookPost({ link: e.target.value })}
                      className="w-full px-4 py-3 bg-zinc-50 border border-black/5 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#1877F2]"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="text-xs font-bold uppercase tracking-wider text-zinc-400">Hashtags (space or comma)</label>
                    <input
                      value={(facebookPreview.hashtags || []).join(' ')}
                      onChange={(e) => {
                        const tags = e.target.value
                          .split(/[\s,]+/)
                          .map((tag) => tag.trim())
                          .filter(Boolean)
                          .map((tag) => (tag.startsWith('#') ? tag : `#${tag}`));
                        updateFacebookPost({
                          hashtags: normalizeHashtags(
                            Array.from(new Set(tags)),
                            blog?.title || topic || '',
                            blog?.seo || emptySeo,
                            { includeDefaults: false }
                          ),
                        });
                      }}
                      className="w-full px-4 py-3 bg-zinc-50 border border-black/5 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#1877F2]"
                    />
                  </div>

                  <div className="flex gap-3">
                    <button
                      onClick={async () => {
                        if (!facebookPreview) return;
                        try {
                          await uploadFacebookPost(facebookPreview);
                        } catch (err) {
                          console.error(err);
                        }
                      }}
                      disabled={facebookUploadLoading}
                      className={cn(
                        "flex-1 py-3 rounded-xl text-sm font-bold transition-all flex items-center justify-center gap-2",
                        facebookUploadLoading
                          ? "bg-blue-300 text-white cursor-not-allowed"
                          : "bg-[#1877F2] text-white hover:brightness-95"
                      )}
                    >
                      {facebookUploadLoading ? (
                        <>
                          <Loader2 size={16} className="animate-spin" />
                          Uploading...
                        </>
                      ) : (
                        "Upload Facebook Post"
                      )}
                    </button>
                    <button
                      onClick={() => {
                        setFacebookScheduleTime('');
                        setFacebookScheduleError('');
                        setShowFacebookScheduleModal(true);
                      }}
                      className="flex-1 py-3 rounded-xl text-sm font-bold bg-zinc-100 text-zinc-700 hover:bg-zinc-200 transition-all"
                    >
                      Schedule Facebook
                    </button>
                  </div>
                </div>
              )}

              <div className="bg-white p-6 rounded-3xl border border-black/5 shadow-lg space-y-6 sticky top-24">
                <div className="flex items-center gap-2 text-[#E8391D]">
                  <TrendingUp size={20} />
                  <h3 className="font-bold text-lg">SEO Insights</h3>
                </div>
                
                <div className="space-y-4">
                  <div className="space-y-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-zinc-400">Trending Keywords</span>
                    <div className="flex flex-wrap gap-2">
                      {blog.seo.trendingKeywords.map(kw => (
                        <span key={kw} className="px-3 py-1 bg-orange-50 text-[#E8391D] rounded-full text-xs font-medium border border-orange-100">
                          {kw}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-zinc-400">Related Topics</span>
                    <div className="flex flex-wrap gap-2">
                      {blog.seo.relatedTopics.map(topic => (
                        <span key={topic} className="px-3 py-1 bg-zinc-50 text-zinc-600 rounded-full text-xs font-medium border border-black/5">
                          {topic}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="p-4 bg-zinc-50 rounded-2xl border border-black/5">
                    <p className="text-sm text-zinc-500 italic">
                      "{blog.seo.searchVolumeInsights}"
                    </p>
                  </div>
                </div>

                <div className="pt-6 border-t border-black/5">
                  <div className="flex items-center gap-2 text-zinc-400 mb-4">
                    <FileText size={18} />
                    <h3 className="font-bold text-sm uppercase tracking-wider">Integration JSON</h3>
                  </div>
                  <pre className="bg-zinc-900 text-zinc-400 p-4 rounded-xl text-[10px] overflow-x-auto max-h-40 scrollbar-hide">
                    {JSON.stringify(blog, null, 2)}
                  </pre>
                </div>
              </div>

              <div className="bg-white p-6 rounded-3xl border border-black/5 shadow-lg space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-[#E8391D]">
                    <Clock size={20} />
                    <h3 className="font-bold text-lg">Schedule Queue</h3>
                  </div>
                  {scheduleSuccess && (
                    <span className="text-emerald-600 text-xs font-medium">Scheduled</span>
                  )}
                </div>

                {sortedScheduledBlogs.length === 0 ? (
                  <p className="text-sm text-zinc-400">No scheduled uploads yet.</p>
                ) : (
                  <div className="space-y-3">
                      {sortedScheduledBlogs.map((entry) => (
                        <div key={entry.id} className="p-4 rounded-2xl border border-black/5 bg-zinc-50 space-y-2">
                          {editingScheduleId === entry.id ? (
                            <div className="space-y-2">
                            <div className="text-sm font-semibold text-zinc-800">{entry.title}</div>
                            <input
                              type="datetime-local"
                              value={editingScheduleTime}
                              onChange={(e) => setEditingScheduleTime(e.target.value)}
                              className="w-full px-3 py-2 bg-white border border-black/10 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#E8391D]"
                            />
                            <input
                              type="text"
                              value={editingScheduleCategory}
                              onChange={(e) => {
                                setEditingScheduleCategory(e.target.value);
                                if (scheduleError) setScheduleError('');
                              }}
                              placeholder="HISTORY, Business, TECH"
                              required
                              className="w-full px-3 py-2 bg-white border border-black/10 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#E8391D]"
                            />
                            {scheduleError && (
                              <p className="text-xs text-red-500">{scheduleError}</p>
                            )}
                            <div className="space-y-1">
                              <label className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">Content</label>
                              <textarea
                                value={editingScheduleContent}
                                onChange={(e) => setEditingScheduleContent(e.target.value)}
                                rows={6}
                                className="w-full px-3 py-2 bg-white border border-black/10 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-[#E8391D]"
                              />
                            </div>
                            <div className="flex items-center gap-2 pt-1">
                              <button
                                onClick={handleUpdateSchedule}
                                disabled={!editingScheduleTime || !editingScheduleCategory.trim()}
                                className={cn(
                                  "px-3 py-1.5 rounded-full text-xs font-bold transition-all",
                                  editingScheduleTime && editingScheduleCategory.trim()
                                    ? "bg-emerald-600 text-white hover:brightness-95"
                                    : "bg-zinc-200 text-zinc-500 cursor-not-allowed"
                                )}
                              >
                                Save
                              </button>
                              <button
                                onClick={handleCancelScheduleEdit}
                                className="px-3 py-1.5 rounded-full text-xs font-bold bg-zinc-200 text-zinc-700 hover:bg-zinc-300 transition-all"
                              >
                                Cancel
                              </button>
                            </div>
                          </div>
                          ) : (
                            <div className="space-y-1">
                              <div className="text-sm font-semibold text-zinc-800">{entry.title}</div>
                              <div className="text-xs text-zinc-500">{entry.category}</div>
                              <div className="text-xs text-zinc-500">{formatScheduleLabel(entry.scheduledFor)}</div>
                              <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-wider">
                                <span className="text-zinc-500">Status:</span>
                                <span
                                  className={cn(
                                    "px-2 py-0.5 rounded-full",
                                    entry.status === 'published'
                                      ? "bg-emerald-50 text-emerald-700"
                                      : entry.status === 'canceled'
                                      ? "bg-red-50 text-red-600"
                                      : "bg-amber-50 text-amber-700"
                                  )}
                                >
                                  {entry.status === 'published' ? 'Uploaded' : entry.status}
                                </span>
                              </div>
                              <div className="flex items-center gap-2 pt-2">
                              <button
                                onClick={() => handleStartScheduleEdit(entry)}
                                className="px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider text-amber-600 bg-amber-50 hover:bg-amber-100 transition-colors"
                              >
                                Edit
                              </button>
                              <button
                                onClick={() => handleOpenScheduleQueue(entry.id)}
                                className="px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider text-zinc-600 bg-zinc-100 hover:bg-zinc-200 transition-colors"
                              >
                                View
                              </button>
                              <button
                                onClick={() => handleDeleteSchedule(entry.id)}
                                className="px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider text-red-500 bg-red-50 hover:bg-red-100 transition-colors"
                              >
                                Delete
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    ))}
                    {queueHasMore && (
                      <div className="pt-1">
                        <button
                          onClick={async () => {
                            if (queueLoadingMore) return;
                            setQueueLoadingMore(true);
                            await fetchScheduledBlogs(false);
                            setQueueLoadingMore(false);
                          }}
                          className="w-full py-2 rounded-full text-xs font-bold bg-white border border-black/10 text-zinc-700 hover:bg-zinc-100 transition-all"
                        >
                          {queueLoadingMore ? 'Loading...' : 'Show More'}
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
          </>
        )}
      </main>

      <AnimatePresence>
        {showScheduleQueueModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            onClick={() => setShowScheduleQueueModal(false)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-3xl p-8 max-w-lg w-full shadow-2xl max-h-[80vh] flex flex-col"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2 text-[#E8391D]">
                  <Clock size={20} />
                  <h3 className="text-xl font-bold">Schedule Queue</h3>
                </div>
                <button
                  onClick={() => setShowScheduleQueueModal(false)}
                  className="p-2 hover:bg-zinc-100 rounded-full transition-colors"
                >
                  <X size={20} />
                </button>
              </div>

              {sortedScheduledBlogs.length === 0 ? (
                <p className="text-sm text-zinc-400">No scheduled uploads yet.</p>
              ) : (
                <div className="space-y-3 overflow-y-auto pr-2 pb-2 flex-1">
                  {sortedScheduledBlogs.map((entry) => (
                    <div key={entry.id} className="p-4 rounded-2xl border border-black/5 bg-zinc-50 space-y-2">
                      {editingScheduleId === entry.id ? (
                        <div className="space-y-2">
                          <div className="text-sm font-semibold text-zinc-800">{entry.title}</div>
                          <input
                            type="datetime-local"
                            value={editingScheduleTime}
                            onChange={(e) => setEditingScheduleTime(e.target.value)}
                            className="w-full px-3 py-2 bg-white border border-black/10 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#E8391D]"
                          />
                          <input
                            type="text"
                            value={editingScheduleCategory}
                            onChange={(e) => {
                              setEditingScheduleCategory(e.target.value);
                              if (scheduleError) setScheduleError('');
                            }}
                            placeholder="HISTORY, Business, TECH"
                            required
                            className="w-full px-3 py-2 bg-white border border-black/10 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#E8391D]"
                          />
                          {scheduleError && (
                            <p className="text-xs text-red-500">{scheduleError}</p>
                          )}
                          <div className="space-y-1">
                            <label className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">Content</label>
                            <textarea
                              value={editingScheduleContent}
                              onChange={(e) => setEditingScheduleContent(e.target.value)}
                              rows={6}
                              className="w-full px-3 py-2 bg-white border border-black/10 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-[#E8391D]"
                            />
                          </div>
                          <div className="flex items-center gap-2 pt-1">
                            <button
                              onClick={handleUpdateSchedule}
                              disabled={!editingScheduleTime || !editingScheduleCategory.trim()}
                              className={cn(
                                "px-3 py-1.5 rounded-full text-xs font-bold transition-all",
                                editingScheduleTime && editingScheduleCategory.trim()
                                  ? "bg-emerald-600 text-white hover:brightness-95"
                                  : "bg-zinc-200 text-zinc-500 cursor-not-allowed"
                              )}
                            >
                              Save
                            </button>
                            <button
                              onClick={handleCancelScheduleEdit}
                              className="px-3 py-1.5 rounded-full text-xs font-bold bg-zinc-200 text-zinc-700 hover:bg-zinc-300 transition-all"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="space-y-1">
                          <div className="text-sm font-semibold text-zinc-800">{entry.title}</div>
                          <div className="text-xs text-zinc-500">{entry.category}</div>
                          <div className="text-xs text-zinc-500">{formatScheduleLabel(entry.scheduledFor)}</div>
                          <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-wider">
                            <span className="text-zinc-500">Status:</span>
                            <span
                              className={cn(
                                "px-2 py-0.5 rounded-full",
                                entry.status === 'published'
                                  ? "bg-emerald-50 text-emerald-700"
                                  : entry.status === 'canceled'
                                  ? "bg-red-50 text-red-600"
                                  : "bg-amber-50 text-amber-700"
                              )}
                            >
                              {entry.status === 'published' ? 'Uploaded' : entry.status}
                            </span>
                          </div>
                          <div className="flex items-center gap-2 pt-2">
                            <button
                              onClick={() => handleStartScheduleEdit(entry)}
                              className="px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider text-amber-600 bg-amber-50 hover:bg-amber-100 transition-colors"
                            >
                              Edit
                            </button>
                            <button
                              onClick={() => handleOpenScheduleQueue(entry.id)}
                              className="px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider text-zinc-600 bg-zinc-100 hover:bg-zinc-200 transition-colors"
                            >
                              View
                            </button>
                            <button
                              onClick={() => handleDeleteSchedule(entry.id)}
                              className="px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider text-red-500 bg-red-50 hover:bg-red-100 transition-colors"
                            >
                              Delete
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                  {queueHasMore && (
                    <div className="pt-1">
                      <button
                        onClick={async () => {
                          if (queueLoadingMore) return;
                          setQueueLoadingMore(true);
                          await fetchScheduledBlogs(false);
                          setQueueLoadingMore(false);
                        }}
                        className="w-full py-2 rounded-full text-xs font-bold bg-white border border-black/10 text-zinc-700 hover:bg-zinc-100 transition-all"
                      >
                        {queueLoadingMore ? 'Loading...' : 'Show More'}
                      </button>
                    </div>
                  )}
                </div>
              )}
            </motion.div>
          </motion.div>
        )}

        {showUploadOptionsModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            onClick={() => setShowUploadOptionsModal(false)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-white rounded-3xl p-8 max-w-md w-full shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-xl font-bold">Upload Options</h3>
                <button
                  onClick={() => setShowUploadOptionsModal(false)}
                  className="p-2 hover:bg-zinc-100 rounded-full transition-colors"
                >
                  <X size={20} />
                </button>
              </div>

              <div className="space-y-4">
                <button
                  onClick={handleUploadNow}
                  className="w-full py-4 rounded-2xl font-bold bg-[#E8391D] text-white hover:brightness-95 transition-all"
                >
                  Upload Now
                </button>
                <button
                    onClick={async () => {
                      setShowUploadOptionsModal(false);
                      if (scheduleAction === 'update' && viewingScheduleId !== null) {
                        const entry = scheduledBlogs.find((b) => b.id === viewingScheduleId);
                        if (entry) {
                          setScheduleTime(toLocalInputValue(entry.scheduledFor));
                        }
                      } else if (scheduleSource === 'manual') {
                        setScheduleCategory(manualCategory);
                      } else {
                        setScheduleCategory(category);
                      }
                      setShowScheduleModal(true);
                    }}
                    className="w-full py-4 rounded-2xl font-bold bg-zinc-100 text-zinc-700 hover:bg-zinc-200 transition-all"
                  >
                    {scheduleAction === 'update' ? 'Update Time' : 'Set a Time'}
                  </button>
                <label className="flex items-center gap-3 text-sm text-zinc-600">
                  <input
                    type="checkbox"
                    checked={includeFacebookOnUpload}
                    onChange={(e) => setIncludeFacebookOnUpload(e.target.checked)}
                    className="w-4 h-4 rounded border-zinc-300 text-[#1877F2] focus:ring-[#1877F2]"
                  />
                  Also save Facebook post
                </label>
              </div>
            </motion.div>
          </motion.div>
        )}

        {showScheduleModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            onClick={() => setShowScheduleModal(false)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-white rounded-3xl p-8 max-w-md w-full shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-xl font-bold">Schedule Upload</h3>
                <button
                  onClick={() => setShowScheduleModal(false)}
                  className="p-2 hover:bg-zinc-100 rounded-full transition-colors"
                >
                  <X size={20} />
                </button>
              </div>

              <div className="space-y-4">
                <div className="text-sm text-zinc-500">
                  Blog:{' '}
                  <span className="font-semibold text-zinc-800">
                    {scheduleSource === 'manual' ? manualTopic || 'Untitled post' : blog?.title || 'Untitled post'}
                  </span>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-zinc-600">Scheduled time</label>
                  <input
                    type="datetime-local"
                    value={scheduleTime}
                    onChange={(e) => {
                      setScheduleTime(e.target.value);
                      if (scheduleError) setScheduleError('');
                    }}
                    required
                    className="w-full px-4 py-3 border border-black/10 rounded-xl transition-all focus:outline-none focus:ring-2 focus:ring-[#E8391D]"
                  />
                </div>
                {scheduleAction !== 'update' && (
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-zinc-600">
                      Enter categories (comma-separated, max 3)
                    </label>
                    <input
                      type="text"
                      value={scheduleCategory}
                      onChange={(e) => {
                        setScheduleCategory(e.target.value);
                        if (scheduleError) setScheduleError('');
                      }}
                      placeholder="HISTORY, Business, TECH"
                      required
                      className={`w-full px-4 py-3 border rounded-xl transition-all focus:outline-none focus:ring-2 focus:border-transparent ${
                        scheduleError ? 'border-red-500 focus:ring-red-500/20' : 'border-black/10 focus:ring-[#E8391D]'
                      }`}
                    />
                    {scheduleError ? (
                      <p className="text-xs text-red-500">{scheduleError}</p>
                    ) : (
                      <p className="text-xs text-zinc-400">Allowed: {ALLOWED_CATEGORIES.join(', ')}</p>
                    )}
                  </div>
                )}
                <label className="flex items-center gap-3 text-sm text-zinc-600">
                  <input
                    type="checkbox"
                    checked={includeFacebookOnSchedule}
                    onChange={(e) => setIncludeFacebookOnSchedule(e.target.checked)}
                    className="w-4 h-4 rounded border-zinc-300 text-[#1877F2] focus:ring-[#1877F2]"
                  />
                  Also schedule Facebook post
                </label>

                <button
                  onClick={handleScheduleCreate}
                  disabled={scheduleAction === 'update' ? !scheduleTime : !scheduleTime || !scheduleCategory.trim()}
                  className={cn(
                    "w-full py-4 rounded-xl font-bold transition-all flex items-center justify-center gap-2",
                    scheduleAction === 'update'
                      ? scheduleTime
                        ? "bg-[#E8391D] text-white hover:brightness-95"
                        : "bg-zinc-200 text-zinc-500 cursor-not-allowed"
                      : scheduleTime && scheduleCategory.trim()
                      ? "bg-[#E8391D] text-white hover:brightness-95"
                      : "bg-zinc-200 text-zinc-500 cursor-not-allowed"
                  )}
                >
                  {scheduleAction === 'update' ? 'Update Time' : 'Schedule Blog'}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}

        {showFacebookScheduleModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            onClick={() => setShowFacebookScheduleModal(false)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-white rounded-3xl p-8 max-w-md w-full shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-xl font-bold">Schedule Facebook Post</h3>
                <button
                  onClick={() => setShowFacebookScheduleModal(false)}
                  className="p-2 hover:bg-zinc-100 rounded-full transition-colors"
                >
                  <X size={20} />
                </button>
              </div>
              <div className="space-y-4">
                <div className="text-sm text-zinc-500">
                  Post:{' '}
                  <span className="font-semibold text-zinc-800">
                    {blog?.title || manualTopic || 'Untitled post'}
                  </span>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-zinc-600">Scheduled time</label>
                  <input
                    type="datetime-local"
                    value={facebookScheduleTime}
                    onChange={(e) => {
                      setFacebookScheduleTime(e.target.value);
                      if (facebookScheduleError) setFacebookScheduleError('');
                    }}
                    required
                    className="w-full px-4 py-3 border border-black/10 rounded-xl transition-all focus:outline-none focus:ring-2 focus:ring-[#1877F2]"
                  />
                  {facebookScheduleError ? (
                    <p className="text-xs text-red-500">{facebookScheduleError}</p>
                  ) : null}
                </div>
                <button
                  onClick={async () => {
                    if (!facebookPreview) return;
                    if (!facebookScheduleTime) {
                      setFacebookScheduleError('Please select a schedule time');
                      return;
                    }
                    try {
                      await scheduleFacebookPost(facebookPreview, toMysqlLocalDateTime(facebookScheduleTime));
                      setShowFacebookScheduleModal(false);
                      setFacebookScheduleTime('');
                      setFacebookScheduleError('');
                    } catch (err) {
                      console.error(err);
                      setFacebookScheduleError('Failed to schedule Facebook post');
                    }
                  }}
                  disabled={!facebookScheduleTime || facebookScheduleLoading}
                  className={cn(
                    "w-full py-4 rounded-xl font-bold transition-all flex items-center justify-center gap-2",
                    facebookScheduleTime && !facebookScheduleLoading
                      ? "bg-[#1877F2] text-white hover:brightness-95"
                      : "bg-zinc-200 text-zinc-500 cursor-not-allowed"
                  )}
                >
                  {facebookScheduleLoading ? (
                    <>
                      <Loader2 size={18} className="animate-spin" />
                      Scheduling...
                    </>
                  ) : (
                    'Schedule Facebook Post'
                  )}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}

        {showCategoryModal && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            onClick={() => setShowCategoryModal(false)}
          >
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-white rounded-3xl p-8 max-w-md w-full shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-xl font-bold">Add Category</h3>
                <button 
                  onClick={() => setShowCategoryModal(false)}
                  className="p-2 hover:bg-zinc-100 rounded-full transition-colors"
                >
                  <X size={20} />
                </button>
              </div>
              
              <div className="space-y-4">
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-zinc-600">
                      Enter categories (comma-separated, max 3)
                    </label>
                    <input 
                      type="text"
                      value={category}
                      onChange={(e) => { 
                        setCategory(e.target.value); 
                        if (categoryError) setCategoryError(''); 
                      }}
                      placeholder="HISTORY, Business, TECH"
                      required
                      className={`w-full px-4 py-3 border rounded-xl transition-all focus:outline-none focus:ring-2 focus:border-transparent ${
                        categoryError ? 'border-red-500 focus:ring-red-500/20' : 'border-black/10 focus:ring-[#E8391D]'
                      }`}
                      onKeyDown={(e) => e.key === 'Enter' && category.trim() && handleUpload()}
                      autoFocus
                    />
                    
                    {/* Animated Error Message */}
                    {categoryError ? (
                      <p className="text-xs text-red-500 animate-in fade-in slide-in-from-top-1">
                        {categoryError}
                      </p>
                    ) : (
                      <p className="text-xs text-zinc-400">
                        Allowed: {ALLOWED_CATEGORIES.join(', ')}
                      </p>
                    )}
                  </div>

                  <button 
                    onClick={handleUpload}
                    disabled={!category.trim() || uploading}
                    className={cn(
                      "w-full py-4 rounded-xl font-bold transition-all flex items-center justify-center gap-2",
                      category.trim() && !categoryError
                        ? "bg-[#E8391D] text-white hover:brightness-95 shadow-lg shadow-orange-500/20" 
                        : "bg-zinc-100 text-zinc-400 cursor-not-allowed"
                    )}
                  >
                    {uploading ? (
                      <><Loader2 size={18} className="animate-spin" /> Uploading...</>
                    ) : (
                      <><Upload size={18} /> Upload Blog</>
                    )}
                  </button>
                </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <footer className="border-t border-black/5 py-12 bg-white">
        <div className="max-w-5xl mx-auto px-6 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-2 opacity-50">
            <PenTool size={18} />
            <span className="font-bold">Blogistan</span>
          </div>
          <p className="text-zinc-400 text-sm">
            Powered by Blogistan. Built for the future of content.
          </p>
          <div className="flex gap-6 text-zinc-400 text-sm font-medium">
            <a href="/privacy" className="hover:text-black transition-colors">Privacy</a>
            <a href="/disclaimer" className="hover:text-black transition-colors">Disclaimer</a>
          </div>
        </div>
      </footer>
    </div>
  );
}