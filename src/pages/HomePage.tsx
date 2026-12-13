import React, { useState } from 'react';
import { Product, ProductVariant } from '../types';
import { AppRoute } from '../utils/navigation';
import { Hero } from '../components/Hero';
import { TrustBar } from '../components/TrustBar';
import { CategoryGrid } from '../components/CategoryGrid';
import { ProductCard } from '../components/ProductCard';
import { HowItWorks } from '../components/HowItWorks';
import { PromotionalBanner } from '../components/PromotionalBanner';
import { WhyChooseUs } from '../components/WhyChooseUs';
import { CustomerReviewsSection } from '../components/CustomerReviewsSection';
import { FAQSection } from '../components/FAQSection';
import { Newsletter } from '../components/Newsletter';
import { ScrollReveal } from '../components/ScrollReveal';
import { ArrowRight } from 'lucide-react';

interface HomePageProps {
  products: Product[];
  onNavigate: (route: AppRoute) => void;
  onAddToCart: (product: Product, variant: ProductVariant, customReq?: string) => void;
  onBuyNow: (product: Product, variant: ProductVariant, customReq?: string) => void;
}

export const HomePage: React.FC<HomePageProps> = ({
  products,
  onNavigate,
  onAddToCart,
  onBuyNow,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [sortBy, setSortBy] = useState<'featured' | 'price-low' | 'price-high' | 'rating'>('featured');

  const getProductPrice = (p: Product) => {
    if (typeof p.startingPrice === 'number' && !isNaN(p.startingPrice)) {
      return p.startingPrice;
    }
    const prices = p.variants.map((v) => v.price).filter((pr) => typeof pr === 'number' && !isNaN(pr));
    return prices.length > 0 ? Math.min(...prices) : 0;
  };

  const filteredProducts = products
    .filter((p) => {
      if (selectedCategory !== 'All') {
        if (selectedCategory === 'Reviews Service' && p.category !== 'Reviews') return false;
        if (selectedCategory !== 'Reviews Service' && p.category !== selectedCategory) return false;
      }
      return true;
    })
    .sort((a, b) => {
      if (sortBy === 'price-low') {
        const diff = getProductPrice(a) - getProductPrice(b);
        if (diff !== 0) return diff;
        return b.reviewCount - a.reviewCount;
      }
      if (sortBy === 'price-high') {
        const diff = getProductPrice(b) - getProductPrice(a);
        if (diff !== 0) return diff;
        return b.reviewCount - a.reviewCount;
      }
      if (sortBy === 'rating') {
        const diff = b.rating - a.rating;
        if (diff !== 0) return diff;
        return b.reviewCount - a.reviewCount;
      }
      return b.reviewCount - a.reviewCount;
    });

  return (
    <div className="space-y-0">
      <Hero
        onExploreServices={() => onNavigate({ page: 'shop' })}
        onViewCategories={() => {
          const el = document.getElementById('categories');
          if (el) el.scrollIntoView({ behavior: 'smooth' });
        }}
        onSelectProductById={(id) => onNavigate({ page: 'product', productId: id })}
      />

      <TrustBar />

      <CategoryGrid
        onSelectCategory={(cat) => {
          if (cat === 'All') {
            onNavigate({ page: 'shop' });
          } else {
            onNavigate({ page: 'category', category: cat });
          }
        }}
        activeCategory={selectedCategory}
      />

      {/* Featured Catalog */}
      <section id="products" className="py-16 sm:py-24 bg-slate-50/70 border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <ScrollReveal variant="up">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-emerald-600 block mb-1.5">
                  Live Marketplace
                </span>
                <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
                  Popular packages
                </h2>
                <p className="text-slate-500 text-sm mt-1 tabular-nums">
                  {filteredProducts.length} verified listings in{' '}
                  <span className="font-semibold text-slate-900">
                    {selectedCategory === 'All' ? 'all departments' : selectedCategory}
                  </span>
                </p>
              </div>

              <div className="flex items-center space-x-2.5">
                <label htmlFor="home-sort-select" className="text-xs text-slate-500 font-semibold">
                  Sort by
                </label>
                <select
                  id="home-sort-select"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as 'featured' | 'price-low' | 'price-high' | 'rating')}
                  className="text-xs font-semibold bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 text-slate-800 focus:border-emerald-500 focus:outline-hidden cursor-pointer shadow-2xs"
                >
                  <option value="featured">Most ordered</option>
                  <option value="price-low">Price: low to high</option>
                  <option value="price-high">Price: high to low</option>
                  <option value="rating">Highest rated</option>
                </select>
              </div>
            </div>
          </ScrollReveal>

          {/* Sleek Modern Segmented Filter Tabs */}
          <div className="flex items-center gap-2 overflow-x-auto pb-2 mb-8 no-scrollbar">
            {['All', 'Account', 'Bank Account', 'Crypto Account', 'Reviews Service', 'SMM Account', 'Email Service', 'Other'].map(
              (cat) => {
                const isSelected = selectedCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer border ${
                      isSelected
                        ? 'bg-[#0B1120] text-white border-[#0B1120] shadow-xs'
                        : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300 hover:text-slate-900'
                    }`}
                  >
                    {cat}
                  </button>
                );
              }
            )}
          </div>

          {filteredProducts.length === 0 ? (
            <div className="text-center py-16 bg-white rounded-2xl border border-slate-200">
              <p className="text-sm font-bold text-slate-900">No listings in this department right now.</p>
              <button
                type="button"
                onClick={() => setSelectedCategory('All')}
                className="mt-4 px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl cursor-pointer"
              >
                Show all listings
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {filteredProducts.map((product, idx) => (
                <ScrollReveal
                  key={product.id}
                  variant="up"
                  delay={(idx % 4) * 55}
                  className="h-full"
                >
                  <ProductCard
                    product={product}
                    onViewDetails={(p) => onNavigate({ page: 'product', productId: p.id })}
                    onAddToCart={onAddToCart}
                    onBuyNow={onBuyNow}
                  />
                </ScrollReveal>
              ))}
            </div>
          )}

          <ScrollReveal variant="up" delay={60}>
            <div className="mt-12 text-center">
              <button
                type="button"
                onClick={() => onNavigate({ page: 'shop' })}
                className="btn-sheen group inline-flex items-center justify-center space-x-2 px-8 py-3.5 bg-[#0B1120] hover:bg-emerald-600 text-white font-bold text-sm rounded-xl shadow-md hover:-translate-y-0.5 transition-all cursor-pointer"
              >
                <span>Browse Full Catalog</span>
                <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" />
              </button>
            </div>
          </ScrollReveal>
        </div>
      </section>

      <HowItWorks onExploreClick={() => onNavigate({ page: 'shop' })} />
      <PromotionalBanner onViewDeals={() => onNavigate({ page: 'shop' })} />
      <WhyChooseUs />
      <CustomerReviewsSection />
      <FAQSection onOpenContact={() => onNavigate({ page: 'contact' })} />
      <Newsletter />
    </div>
  );
};
