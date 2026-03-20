import React from 'react';
import AllPostsPage from './AllPostsPage';

export interface CategoryPostsPageProps {
  category: string;
  onPostClick?: (id: number) => void;
}

export default function CategoryPostsPage({ category, onPostClick }: CategoryPostsPageProps) {
  return <AllPostsPage initialCategory={category} onPostClick={onPostClick} />;
}
