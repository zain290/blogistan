/**
 * useSeoHead.ts
 * Blogistan — Per-page SEO head manager
 *
 * Injects canonical, Open Graph, Twitter Card, and JSON-LD structured data
 * into <head> dynamically per page. Works alongside the server-side canonical
 * injection in server.ts — together they cover both raw HTML crawls and full
 * JS renders by Googlebot.
 *
 * Usage:
 *   In PostPage.tsx:       useSeoHead({ type: 'post', post })
 *   In AuthorPage.tsx:     useSeoHead({ type: 'author', author })
 *   In static pages:       useSeoHead({ type: 'static', title: '...', description: '...', url: '/about' })
 */

import { useEffect } from 'react';

const BASE_URL = 'https://blogistan.zemz.pro';
const SITE_NAME = 'Blogistan';

// ── Types ─────────────────────────────────────────────────────────────────────

export type PostSeoInput = {
  type: 'post';
  post: {
    id: number;
    slug?: string;
    topic: string;
    excerpt?: string;
    content: string;
    image_url?: string | null;
    created_at: string;
    category?: string;
    author_id?: number | null;
  };
};

export type AuthorSeoInput = {
  type: 'author';
  author: {
    name: string;
    slug: string;
    bio: string;
    avatar?: string;
    tagline?: string;
    linkedin?: string;
    facebook?: string;
  };
};

export type StaticSeoInput = {
  type: 'static';
  title: string;
  description: string;
  url: string;
};

export type SeoInput = PostSeoInput | AuthorSeoInput | StaticSeoInput | null;

// ── DOM helpers ───────────────────────────────────────────────────────────────

function setMeta(name: string, content: string) {
  let el = document.querySelector<HTMLMetaElement>(`meta[name="${name}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute('name', name);
    document.head.appendChild(el);
  }
  el.content = content;
}

function setOg(property: string, content: string) {
  let el = document.querySelector<HTMLMetaElement>(`meta[property="${property}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute('property', property);
    document.head.appendChild(el);
  }
  el.content = content;
}

function setCanonical(url: string) {
  let el = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!el) {
    el = document.createElement('link');
    el.rel = 'canonical';
    document.head.appendChild(el);
  }
  el.href = url;
}

function injectJsonLd(id: string, data: object) {
  let el = document.getElementById(id) as HTMLScriptElement | null;
  if (!el) {
    el = document.createElement('script');
    el.id = id;
    el.type = 'application/ld+json';
    document.head.appendChild(el);
  }
  el.textContent = JSON.stringify(data);
}

function removeJsonLd(id: string) {
  document.getElementById(id)?.remove();
}

function getExcerpt(text: string, wordCount = 30): string {
  return text.replace(/[#*`>_~[\]]/g, '').split(/\s+/).slice(0, wordCount).join(' ') + '…';
}

const AUTHORS_META = [
  { id: 0, name: 'Zain',  url: `${BASE_URL}/author/zain` },
  { id: 1, name: 'Zahid', url: `${BASE_URL}/author/zahid` },
];

// ── Main hook ─────────────────────────────────────────────────────────────────

export function useSeoHead(props: SeoInput) {
  useEffect(() => {
    if (!props) return;

    const prevTitle = document.title;

    if (props.type === 'post') {
      const { post } = props;
      const identifier = post.slug || String(post.id);
      const canonicalUrl = `${BASE_URL}/post/${identifier}`;
      const description = post.excerpt?.trim()
        ? post.excerpt
        : getExcerpt(post.content);
      const image = post.image_url || `${BASE_URL}/images/og-cover.png`;
      const authorMeta = AUTHORS_META[post.author_id ?? 1] ?? AUTHORS_META[1];

      document.title = `${post.topic} — ${SITE_NAME}`;
      setMeta('description', description);
      setMeta('robots', 'index, follow');

      // ✅ This is the key fix — self-referencing canonical on every post
      setCanonical(canonicalUrl);

      setOg('og:type', 'article');
      setOg('og:title', `${post.topic} — ${SITE_NAME}`);
      setOg('og:description', description);
      setOg('og:url', canonicalUrl);
      setOg('og:image', image);
      setOg('og:site_name', SITE_NAME);

      setMeta('twitter:card', 'summary_large_image');
      setMeta('twitter:title', `${post.topic} — ${SITE_NAME}`);
      setMeta('twitter:description', description);
      setMeta('twitter:image', image);

      injectJsonLd('ld-article', {
        '@context': 'https://schema.org',
        '@type': 'Article',
        headline: post.topic,
        description,
        image,
        datePublished: new Date(post.created_at).toISOString(),
        dateModified: new Date(post.created_at).toISOString(),
        url: canonicalUrl,
        mainEntityOfPage: { '@type': 'WebPage', '@id': canonicalUrl },
        author: {
          '@type': 'Person',
          name: authorMeta.name,
          url: authorMeta.url,
        },
        publisher: {
          '@type': 'Organization',
          name: SITE_NAME,
          url: BASE_URL,
          logo: { '@type': 'ImageObject', url: `${BASE_URL}/images/favicon.png` },
        },
        ...(post.category
          ? { keywords: post.category.split(',').map(c => c.trim()).join(', ') }
          : {}),
      });

      injectJsonLd('ld-breadcrumb', {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: SITE_NAME, item: BASE_URL },
          { '@type': 'ListItem', position: 2, name: post.topic, item: canonicalUrl },
        ],
      });
    }

    if (props.type === 'author') {
      const { author } = props;
      const canonicalUrl = `${BASE_URL}/author/${author.slug}`;
      const image = author.avatar || `${BASE_URL}/images/og-cover.png`;

      document.title = `${author.name} — Author at ${SITE_NAME}`;
      setMeta('description', author.bio);
      setMeta('robots', 'index, follow');
      setCanonical(canonicalUrl);

      setOg('og:type', 'profile');
      setOg('og:title', `${author.name} — Author at ${SITE_NAME}`);
      setOg('og:description', author.bio);
      setOg('og:url', canonicalUrl);
      setOg('og:image', image);
      setOg('og:site_name', SITE_NAME);

      setMeta('twitter:card', 'summary');
      setMeta('twitter:title', `${author.name} — ${SITE_NAME}`);
      setMeta('twitter:description', author.bio);

      injectJsonLd('ld-person', {
        '@context': 'https://schema.org',
        '@type': 'Person',
        name: author.name,
        url: canonicalUrl,
        description: author.bio,
        image,
        jobTitle: author.tagline,
        sameAs: [author.linkedin, author.facebook].filter(Boolean),
        worksFor: { '@type': 'Organization', name: SITE_NAME, url: BASE_URL },
      });

      injectJsonLd('ld-breadcrumb', {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: SITE_NAME, item: BASE_URL },
          { '@type': 'ListItem', position: 2, name: 'Authors', item: `${BASE_URL}/authors` },
          { '@type': 'ListItem', position: 3, name: author.name, item: `${BASE_URL}/author/${author.slug}` },
        ],
      });
    }

    if (props.type === 'static') {
      const canonicalUrl = `${BASE_URL}${props.url}`;
      document.title = props.title;
      setMeta('description', props.description);
      setMeta('robots', 'index, follow');
      setCanonical(canonicalUrl);
      setOg('og:type', 'website');
      setOg('og:title', props.title);
      setOg('og:description', props.description);
      setOg('og:url', canonicalUrl);
      setOg('og:site_name', SITE_NAME);
      removeJsonLd('ld-article');
      removeJsonLd('ld-person');
      removeJsonLd('ld-breadcrumb');
    }

    return () => {
      document.title = prevTitle;
      // Don't remove canonical on cleanup — the server already set one,
      // and removing it briefly between page navigations can cause a flash
      // where Google sees no canonical. The next page load will overwrite it.
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [JSON.stringify(props)]);
}
