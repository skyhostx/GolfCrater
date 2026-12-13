import React, { useState, useMemo, useEffect } from 'react';
import { Product, ProductVariant } from '../types';
import { AppRoute } from '../utils/navigation';
import { ProductCard } from '../components/ProductCard';
import { ScrollReveal } from '../components/ScrollReveal';
import { Search, ChevronRight, ChevronLeft } from 'lucide-react';

interface ShopPageProps {
  products: Product[];
  onNavigate: (route: AppRoute) => void;
  onAddToCart: (product: Product, variant: ProductVariant, customReq?: string) => void;
  onBuyNow: (product: Product, variant: ProductVariant, customReq?: string) => void;
}

const PRODUCTS_PER_PAGE = 16;

export const ShopPage: React.FC<ShopPageProps> = ({
  products,
  onNavigate,
  onAddToCart,
  onBuyNow,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [sortBy, setSortBy] = useState<'featured' | 'price-low' | 'price-high' | 'rating'>('featured');
  const [currentPage, setCurrentPage] = useState<number>(1);

  const categories = [
    'All',
    'Account',
    'Bank Account',
    'Crypto Account',
    'Reviews Service',
    'SMM Account',
    'Email Service',
    'Other',
  ];

  useEffect(() => {
    setCurrentPage(1);
  }, [selectedCategory, searchQuery, sortBy]);

  const getProductPrice = (p: Product) => {
    if (typeof p.startingPrice === 'number' && !isNaN(p.startingPrice)) {
      return p.startingPrice;
    }
    const prices = p.variants.map((v) => v.price).filter((pr) => typeof pr === 'number' && !isNaN(pr));
    return prices.length > 0 ? Math.min(...prices) : 0;
  };

  const filteredProducts = useMemo(() => {
    return products
      .filter((p) => {
        if (selectedCategory !== 'All') {
          if (selectedCategory === 'Reviews Service') {
            if ((p.category as string) !== 'Reviews' && (p.category as string) !== 'Reviews Service') {
              return false;
            }
          } else if (p.category !== selectedCategory) {
            return false;
          }
        }

        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          const matchName = p.name.toLowerCase().includes(q);
          const matchDesc = p.shortDescription.toLowerCase().includes(q);
          const matchCat = p.category.toLowerCase().includes(q);
          if (!matchName && !matchDesc && !matchCat) return false;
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
  }, [products, selectedCategory, searchQuery, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / PRODUCTS_PER_PAGE));
  const safePage = Math.min(currentPage, totalPages);
  const startIdx = (safePage - 1) * PRODUCTS_PER_PAGE;
  const paginatedProducts = filteredProducts.slice(startIdx, startIdx + PRODUCTS_PER_PAGE);

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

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
            <span className="text-slate-900 font-semibold">Shop</span>
          </nav>

          <span className="text-xs text-slate-500 font-medium tabular-nums">
            {products.length} verified services
          </span>
        </div>
      </div>

      {/* Modern Dark Header */}
      <div className="bg-[#0B1120] text-white border-b border-slate-800 py-12 sm:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="space-y-2.5 max-w-2xl">
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-400 block">
                Full Catalog
              </span>
              <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight">
                Verified accounts &amp; digital services
              </h1>
              <p className="text-slate-300 text-sm sm:text-base leading-relaxed">
                Compare pricing across banking, crypto exchanges, review campaigns, social accounts, and email relays.
              </p>
            </div>

            <div className="relative w-full lg:w-88">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search Wise, Binance, Google reviews..."
                className="w-full pl-10 pr-4 py-3 text-sm rounded-xl bg-slate-900 border border-slate-700 text-white placeholder-slate-400 focus:border-emerald-500 focus:outline-hidden"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Filters + Grid */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs">
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1 lg:pb-0">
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

          <div className="flex items-center justify-between lg:justify-end gap-3 shrink-0">
            <span className="text-xs text-slate-500 tabular-nums">
              <strong className="text-slate-900">{filteredProducts.length}</strong> results
            </span>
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

        {paginatedProducts.length === 0 ? (
          <div className="text-center py-20 bg-white rounded-2xl border border-slate-200 space-y-3">
            <h3 className="font-display text-lg font-bold text-slate-900">No matching listings</h3>
            <p className="text-xs text-slate-500">Try a broader keyword or switch back to all departments.</p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSelectedCategory('All');
              }}
              className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {paginatedProducts.map((product, idx) => (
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

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="pt-6 flex items-center justify-center space-x-2">
            <button
              type="button"
              onClick={() => handlePageChange(Math.max(1, safePage - 1))}
              disabled={safePage === 1}
              className="p-2.5 rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
              aria-label="Previous page"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
              <button
                key={page}
                type="button"
                onClick={() => handlePageChange(page)}
                className={`w-10 h-10 rounded-xl text-xs font-bold font-mono transition-colors cursor-pointer ${
                  page === safePage
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                {page}
              </button>
            ))}

            <button
              type="button"
              onClick={() => handlePageChange(Math.min(totalPages, safePage + 1))}
              disabled={safePage === totalPages}
              className="p-2.5 rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
              aria-label="Next page"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
