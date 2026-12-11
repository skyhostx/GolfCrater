import React, { useState } from 'react';
import { Product, ProductVariant } from '../types';
import { AppRoute } from '../utils/navigation';
import { CATEGORIES } from '../data/products';
import { ProductCard } from '../components/ProductCard';
import { ChevronRight, Package, ArrowRight, CheckCircle2 } from 'lucide-react';

interface CategoryPageProps {
  category: string;
  products: Product[];
  onNavigate: (route: AppRoute) => void;
  onAddToCart: (product: Product, variant: ProductVariant, customReq?: string) => void;
  onBuyNow: (product: Product, variant: ProductVariant, customReq?: string) => void;
}

export const CategoryPage: React.FC<CategoryPageProps> = ({
  category,
  products,
  onNavigate,
  onAddToCart,
  onBuyNow,
}) => {
  const [sortBy, setSortBy] = useState<'featured' | 'price-low' | 'price-high' | 'rating'>('featured');

  const categoryProducts = products.filter((p) => {
    if (category === 'Reviews Service' || category === 'Reviews') {
      return (p.category as string) === 'Reviews' || (p.category as string) === 'Reviews Service';
    }
    if (category === 'Email' || category === 'Email Service') {
      return (p.category as string) === 'Email Service' || (p.category as string) === 'Email';
    }
    return p.category === category;
  });

  const getProductPrice = (p: Product) => {
    if (typeof p.startingPrice === 'number' && !isNaN(p.startingPrice)) {
      return p.startingPrice;
    }
    const prices = p.variants.map((v) => v.price).filter((pr) => typeof pr === 'number' && !isNaN(pr));
    return prices.length > 0 ? Math.min(...prices) : 0;
  };

  const displayedProducts = [...categoryProducts].sort((a, b) => {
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

  const categoryMeta = CATEGORIES.find(
    (c) =>
      c.name === category ||
      (category === 'Reviews' && c.name === 'Reviews Service') ||
      (category === 'Email' && c.name === 'Email Service')
  ) || {
    name: category,
    description: `Verified ${category.toLowerCase()} solutions and digital business packages.`,
  };

  const otherCategories = CATEGORIES.filter(
    (c) => c.name !== category && (category !== 'Reviews' || c.name !== 'Reviews Service')
  );

  return (
    <div className="bg-slate-50 min-h-screen pb-20">
      {/* Breadcrumbs */}
      <div className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between">
          <nav className="flex items-center space-x-2 text-xs text-slate-500 font-medium">
            <button
              type="button"
              onClick={() => onNavigate({ page: 'home' })}
              className="hover:text-emerald-600 transition-colors cursor-pointer"
            >
              Home
            </button>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
            <button
              type="button"
              onClick={() => onNavigate({ page: 'shop' })}
              className="hover:text-emerald-600 transition-colors cursor-pointer"
            >
              Shop
            </button>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
            <span className="text-slate-900 font-semibold">{category}</span>
          </nav>

          <span className="text-xs text-slate-500 font-medium tabular-nums hidden sm:inline">
            {categoryProducts.length} packages available
          </span>
        </div>
      </div>

      {/* Category Modern Header */}
      <div className="bg-[#0B1120] text-white py-12 sm:py-16 border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-8">
            <div className="space-y-3 max-w-2xl">
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-400 block">
                Department
              </span>
              <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight">
                {category}
              </h1>
              <p className="text-slate-300 text-sm sm:text-base leading-relaxed">
                {categoryMeta.description} Checked before handover and covered by our 60-day replacement policy.
              </p>
            </div>

            <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 shrink-0 md:w-72 space-y-2 text-xs text-slate-300">
              <p className="font-bold text-white mb-1">Included with every order</p>
              <p className="flex items-center space-x-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span>60-day replacement cover</span>
              </p>
              <p className="flex items-center space-x-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span>Email, Telegram &amp; WhatsApp handover</span>
              </p>
              <p className="flex items-center space-x-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span>Crypto, Skrill &amp; Bank Wire checkout</span>
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
        <div className="flex items-center justify-between gap-4 bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs">
          <div className="text-xs text-slate-600 tabular-nums">
            Showing <span className="font-bold text-slate-900">{displayedProducts.length}</span> listings in {categoryMeta.name}
          </div>

          <div className="flex items-center space-x-2 shrink-0">
            <span className="text-xs font-semibold text-slate-500">Sort:</span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'featured' | 'price-low' | 'price-high' | 'rating')}
              className="text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-800 focus:border-emerald-500 focus:outline-hidden cursor-pointer"
            >
              <option value="featured">Most ordered</option>
              <option value="price-low">Price: low to high</option>
              <option value="price-high">Price: high to low</option>
              <option value="rating">Highest rated</option>
            </select>
          </div>
        </div>

        {displayedProducts.length === 0 ? (
          <div className="text-center py-20 bg-white rounded-2xl border border-slate-200">
            <Package className="w-10 h-10 text-slate-400 mx-auto mb-3" />
            <h3 className="font-display text-base font-bold text-slate-900">No listings in this department yet</h3>
            <p className="text-xs text-slate-500 mt-1">Browse the full catalog or message us for a custom request.</p>
            <button
              type="button"
              onClick={() => onNavigate({ page: 'shop' })}
              className="mt-4 px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl cursor-pointer"
            >
              View Full Catalog
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {displayedProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                onViewDetails={(p) => onNavigate({ page: 'product', productId: p.id })}
                onAddToCart={onAddToCart}
                onBuyNow={onBuyNow}
              />
            ))}
          </div>
        )}

        {/* Other departments */}
        <div className="pt-10 border-t border-slate-200 space-y-5">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-2xl font-extrabold text-slate-900">Other departments</h3>
            <button
              type="button"
              onClick={() => onNavigate({ page: 'shop' })}
              className="text-xs font-bold text-emerald-600 hover:text-emerald-700 flex items-center space-x-1 cursor-pointer"
            >
              <span>All listings</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
            {otherCategories.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => onNavigate({ page: 'category', category: c.name })}
                className="p-4 rounded-2xl border border-slate-200 bg-white hover:border-emerald-300 hover:shadow-md text-left transition-all group cursor-pointer"
              >
                <h4 className="text-xs font-bold text-slate-900 group-hover:text-emerald-600">
                  {c.name}
                </h4>
                <span className="text-[11px] text-slate-500 block mt-1">Explore →</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
