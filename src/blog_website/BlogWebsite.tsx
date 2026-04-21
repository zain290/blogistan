import React, { useEffect, useState } from 'react';
import BlogLayout, { Route } from './App';
import HomePage from './pages/HomePage';
import AllPostsPage from './pages/AllPostsPage';
import PostPage from './pages/PostPage';
import AboutPage from './pages/AboutPage';
import ContactPage from './pages/ContactPage';
import PrivacyPage from './pages/PrivacyPage';
import DisclaimerPage from './pages/DisclaimerPage';
import FeedbackPage from './pages/FeedbackPage';
import AuthorPage from './pages/AuthorPage';
import AuthorsTeamPage from './pages/AuthorsTeamPage';

function parsePath(): Route {
  const fullPath = window.location.pathname;
  let path = fullPath;
  if (path.startsWith('/')) path = path.substring(1);

  // 2. Robust Post ID or Slug extraction
  if (path.startsWith('post/')) {
    const segments = path.split('/');
    const idOrSlug = segments[1];
    const id = parseInt(idOrSlug, 10);
    if (!isNaN(id) && id.toString() === idOrSlug) {
      return { name: 'post', id };
    } else if (idOrSlug) {
      return { name: 'post', slug: idOrSlug };
    }
  }

  if (path.startsWith('category/')) {
    const segments = path.split('/');
    const category = decodeURIComponent(segments[1] || '').trim();
    if (category) {
      return { name: 'all', category: category.toUpperCase() };
    }
  }

  if (path === 'all') {
    const category = new URLSearchParams(window.location.search).get('category');
    return { name: 'all', category: category ? category.toUpperCase() : undefined };
  }
  if (path === 'about') return { name: 'about' };
  if (path === 'contact') return { name: 'contact' };
  if (path === 'privacy') return { name: 'privacy' };
  if (path === 'disclaimer') return { name: 'disclaimer' };
  if (path === 'feedback') return { name: 'feedback' };
  if (path === 'authors') return { name: 'authors' };
  if (path.startsWith('author/')) {
    const segments = path.split('/');
    const slug = segments[1];
    if (slug) return { name: 'author', slug };
  }
  
  return { name: 'home' };
}

function navigateTo(route: Route) {
  let url = '/';

  switch (route.name) {
    case 'about': url = '/about'; break;
    case 'contact': url = '/contact'; break;
    case 'privacy': url = '/privacy'; break;
    case 'disclaimer': url = '/disclaimer'; break;
    case 'feedback': url = '/feedback'; break;
    case 'authors': url = '/authors'; break;
    case 'author': url = `/author/${(route as any).slug}`; break;
    case 'all': {
      const query = route.category ? `?category=${encodeURIComponent(route.category.toLowerCase())}` : '';
      url = `/all${query}`;
      break;
    }
    case 'post': {
      const identifier = route.slug || route.id;
      url = `/post/${identifier}`;
      break;
    }
    default: url = `/`;
  }

  history.pushState({}, '', url);
  window.dispatchEvent(new PopStateEvent('popstate'));
}

export default function BlogWebsite() {
  const [route, setRoute] = useState<Route>(() => parsePath());

  useEffect(() => {
    const onPop = () => {
      setRoute(parsePath());
      // Clean appearance: Scroll to top on every navigation
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const renderPage = () => {
    // Add a key to force re-mounting and trigger animations when ID or Slug changes
    switch (route.name) {
      case 'post':
        const postKey = route.slug ? `post-slug-${route.slug}` : `post-id-${route.id}`;
        const postIdOrSlug = route.slug || route.id;
        return <PostPage key={postKey} postId={postIdOrSlug as any} onPostClick={(id, slug) => navigateTo({ name: 'post', id, slug })} />;
      case 'all':
        return <AllPostsPage initialCategory={route.category} onPostClick={(id, slug) => navigateTo({ name: 'post', id, slug })} />;
      case 'about':
        return <AboutPage />;
      case 'contact':
        return <ContactPage />;
      case 'privacy':
        return <PrivacyPage />;
      case 'disclaimer':
        return <DisclaimerPage />;
      case 'feedback':
        return <FeedbackPage onSubmitted={() => navigateTo({ name: 'home' })} />;
      case 'authors':
        return <AuthorsTeamPage onAuthorClick={(slug) => navigateTo({ name: 'author', slug })} />;
      case 'author':
        return <AuthorPage key={`author-${(route as any).slug}`} slug={(route as any).slug} onPostClick={(id, slug) => navigateTo({ name: 'post', id, slug })} />;
      default:
        return (
          <HomePage 
            onPostClick={(id, slug) => navigateTo({ name: 'post', id, slug })} 
            onViewAll={() => navigateTo({ name: 'all' })}
            onCategorySelect={(category) => navigateTo({ name: 'all', category })} 
          />
        );
    }
  };

  return (
    <BlogLayout onNav={(r) => navigateTo(r)} currentRoute={route}>
      {renderPage()}
    </BlogLayout>
  );
}