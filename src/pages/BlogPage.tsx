import React, { useState, useMemo, useEffect } from 'react';
import { BLOG_POSTS } from '../data/blogPostsData';
import { AppRoute } from '../utils/navigation';
import { SEO } from '../components/SEO';
import { BlogImage } from '../components/BlogImage';
import { AuthorAvatar } from '../components/AuthorAvatar';
import { optimizeImageUrl, preloadImage } from '../utils/imageOptimization';
import {
  Search,
  Calendar,
  Clock,
  ArrowRight,
  X,
  BookOpen,
  ChevronRight,
} from 'lucide-react';

interface BlogPageProps {
  onNavigate: (route: AppRoute) => void;
}

const INITIAL_BATCH_SIZE = 12;

export const BlogPage: React.FC<BlogPageProps> = ({ onNavigate }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [visibleCount, setVisibleCount] = useState<number>(INITIAL_BATCH_SIZE);

  useEffect(() => {
    setVisibleCount(INITIAL_BATCH_SIZE);
  }, [searchQuery, selectedCategory]);

  const categories = useMemo(() => {
    const cats = new Set(BLOG_POSTS.map((p) => p.category));
    return ['All', ...Array.from(cats)];
  }, []);

  const filteredPosts = useMemo(() => {
    return BLOG_POSTS.filter((post) => {
      if (selectedCategory !== 'All' && post.category !== selectedCategory) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesTitle = post.trendingTitle.toLowerCase().includes(q);
        const matchesDesc = post.excerpt.toLowerCase().includes(q);
        const matchesTag = post.tags.some((t) => t.toLowerCase().includes(q));
        if (!matchesTitle && !matchesDesc && !matchesTag) {
          return false;
        }
      }
      return true;
    });
  }, [selectedCategory, searchQuery]);

  const featuredPost = useMemo(() => BLOG_POSTS[0], []);
  const visiblePosts = useMemo(
    () => filteredPosts.slice(0, visibleCount),
    [filteredPosts, visibleCount]
  );
  const hasMorePosts = visibleCount < filteredPosts.length;

  const preloadArticleBanner = (coverUrl: string) => {
    preloadImage(
      optimizeImageUrl(coverUrl, {
        width: 960,
        height: 540,
        quality: 74,
      })
    );
  };

  return (
    <div className="bg-slate-50 min-h-screen text-slate-900 pb-20">
      <SEO
        title="Guides & Insights | GolfCrater"
        description="Practical guides on business account hygiene, review pacing, payment gateways, and email deliverability."
        canonicalUrl="/blog"
        breadcrumbs={[
          { name: 'Home', url: '/' },
          { name: 'Guides', url: '/blog' },
        ]}
      />

      {/* Header */}
      <section className="bg-[#0B1120] text-white border-b border-slate-800 py-14 sm:py-18">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8">
            <div className="max-w-2xl space-y-3">
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-400 block">
                Guides &amp; Insights
              </span>
              <h1 className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight">
                Practical playbooks for accounts, reviews &amp; email.
              </h1>
              <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
                Field notes from our fulfillment desk covering account warmup, local review pacing, cross-border gateways, and clean email setup.
              </p>
            </div>

            <div className="relative w-full lg:w-88">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search articles..."
                className="w-full bg-slate-900 text-white placeholder-slate-400 text-sm pl-10 pr-9 py-3 rounded-xl border border-slate-700 focus:outline-hidden focus:border-emerald-500"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white p-1 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        </div>
      </section>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
        {/* Category Bar */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs mb-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1 md:pb-0">
            {categories.map((cat) => {
              const isSelected = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer border ${
                    isSelected
                      ? 'bg-[#0B1120] text-white border-[#0B1120]'
                      : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          <div className="text-xs text-slate-500 shrink-0 tabular-nums">
            <strong className="text-slate-900">{filteredPosts.length}</strong> of {BLOG_POSTS.length} articles
          </div>
        </div>

        {/* Featured Post */}
        {!searchQuery && selectedCategory === 'All' && featuredPost && (
          <div className="mb-12">
            <article
              onClick={() => onNavigate({ page: 'blog-post', postSlug: featuredPost.slug })}
              onPointerEnter={() => preloadArticleBanner(featuredPost.coverImage)}
              className="bg-white rounded-3xl border border-slate-200 hover:border-emerald-300 hover:shadow-xl overflow-hidden transition-all grid grid-cols-1 lg:grid-cols-12 group cursor-pointer"
            >
              <div className="lg:col-span-7 aspect-16/10 lg:aspect-auto overflow-hidden relative bg-slate-100">
                <BlogImage
                  src={featuredPost.coverImage}
                  alt={featuredPost.coverImageAlt}
                  fallbackCategory={featuredPost.category}
                  variant="featured"
                  priority={true}
                  className="w-full h-full group-hover:scale-[1.03] transition-transform duration-500"
                />
              </div>

              <div className="lg:col-span-5 p-6 sm:p-10 flex flex-col justify-between">
                <div>
                  <div className="flex items-center space-x-2 text-xs text-slate-500 mb-3">
                    <span className="font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-lg">
                      {featuredPost.category}
                    </span>
                    <span>·</span>
                    <span>{featuredPost.readTime}</span>
                  </div>

                  <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight leading-snug group-hover:text-emerald-600 transition-colors mb-4">
                    {featuredPost.trendingTitle}
                  </h2>

                  <p className="text-sm text-slate-600 leading-relaxed line-clamp-3 mb-6">
                    {featuredPost.excerpt}
                  </p>
                </div>

                <div className="pt-5 border-t border-slate-100 flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <AuthorAvatar
                      src={featuredPost.author.avatar}
                      name={featuredPost.author.name}
                      className="w-9 h-9 rounded-full border border-slate-200"
                    />
                    <div>
                      <h3 className="text-xs font-bold text-slate-900">{featuredPost.author.name}</h3>
                      <p className="text-[11px] text-slate-500">{featuredPost.date}</p>
                    </div>
                  </div>

                  <span className="inline-flex items-center space-x-1 text-xs font-bold text-emerald-600">
                    <span>Read</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </div>
            </article>
          </div>
        )}

        {/* Grid */}
        {filteredPosts.length === 0 ? (
          <div className="text-center py-20 bg-white rounded-3xl border border-slate-200">
            <BookOpen className="w-10 h-10 text-slate-400 mx-auto mb-3" />
            <h3 className="font-display text-xl font-bold text-slate-900">No matching articles</h3>
            <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
              Try a different keyword or switch back to all topics.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSelectedCategory('All');
              }}
              className="mt-4 px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {visiblePosts.map((post, idx) => (
                <article
                  key={post.id}
                  onClick={() => onNavigate({ page: 'blog-post', postSlug: post.slug })}
                  onPointerEnter={() => preloadArticleBanner(post.coverImage)}
                  className="bg-white rounded-2xl border border-slate-200 hover:border-emerald-300 hover:shadow-lg overflow-hidden transition-all flex flex-col justify-between group cursor-pointer"
                >
                  <div>
                    <div className="aspect-16/10 overflow-hidden bg-slate-100">
                      <BlogImage
                        src={post.coverImage}
                        alt={post.coverImageAlt}
                        fallbackCategory={post.category}
                        variant="card"
                        priority={idx < 3}
                        className="w-full h-full group-hover:scale-[1.03] transition-transform duration-500"
                      />
                    </div>

                    <div className="p-6">
                      <div className="flex items-center space-x-2 text-[11px] text-slate-500 mb-2.5">
                        <span className="font-bold text-emerald-700">{post.category}</span>
                        <span>·</span>
                        <span className="inline-flex items-center space-x-1">
                          <Calendar className="w-3 h-3" />
                          <span>{post.date}</span>
                        </span>
                        <span>·</span>
                        <span className="inline-flex items-center space-x-1">
                          <Clock className="w-3 h-3" />
                          <span>{post.readTime}</span>
                        </span>
                      </div>

                      <h3 className="font-display text-lg font-bold text-slate-900 tracking-tight leading-snug group-hover:text-emerald-600 transition-colors line-clamp-2 mb-2.5">
                        {post.trendingTitle}
                      </h3>

                      <p className="text-xs text-slate-600 leading-relaxed line-clamp-3">
                        {post.excerpt}
                      </p>
                    </div>
                  </div>

                  <div className="px-6 pb-5 pt-0">
                    <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <AuthorAvatar
                          src={post.author.avatar}
                          name={post.author.name}
                          className="w-6 h-6 rounded-full border border-slate-200"
                        />
                        <span className="text-xs font-medium text-slate-600 truncate max-w-[140px]">
                          {post.author.name}
                        </span>
                      </div>

                      <span className="text-xs font-bold text-emerald-600 inline-flex items-center space-x-0.5">
                        <span>Read</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </span>
                    </div>
                  </div>
                </article>
              ))}
            </div>

            {hasMorePosts && (
              <div className="mt-10 text-center">
                <button
                  type="button"
                  onClick={() => setVisibleCount((prev) => prev + INITIAL_BATCH_SIZE)}
                  className="inline-flex items-center space-x-2 px-7 py-3 rounded-xl bg-white hover:bg-slate-100 text-slate-900 border border-slate-200 font-bold text-xs shadow-xs transition-all cursor-pointer"
                >
                  <span>
                    Load More Articles ({filteredPosts.length - visibleCount} remaining)
                  </span>
                  <ArrowRight className="w-3.5 h-3.5 text-emerald-600" />
                </button>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
};
