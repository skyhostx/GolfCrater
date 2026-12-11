import React from 'react';
import { BLOG_POSTS } from '../data/blogPostsData';
import { Product, ProductVariant } from '../types';
import { AppRoute } from '../utils/navigation';
import { BlogPostPage } from './BlogPostPage';
import { NotFoundPage } from './NotFoundPage';

interface BlogPostRouteProps {
  postSlug: string;
  products: Product[];
  onNavigate: (route: AppRoute) => void;
  onAddToCart: (product: Product, variant: ProductVariant, customReq?: string) => void;
  onBuyNow: (product: Product, variant: ProductVariant, customReq?: string) => void;
}

export const BlogPostRoute: React.FC<BlogPostRouteProps> = ({
  postSlug,
  products,
  onNavigate,
  onAddToCart,
  onBuyNow,
}) => {
  const post = BLOG_POSTS.find((p) => p.slug === postSlug);
  if (!post) {
    return <NotFoundPage onNavigate={onNavigate} />;
  }
  const relatedProduct = products.find(
    (p) => p.id === post.productId || p.slug === post.productId
  );

  return (
    <BlogPostPage
      post={post}
      relatedProduct={relatedProduct}
      allPosts={BLOG_POSTS}
      onNavigate={onNavigate}
      onAddToCart={onAddToCart}
      onBuyNow={onBuyNow}
    />
  );
};
