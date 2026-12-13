import React, { useState } from 'react';
import { Product, ProductVariant } from '../types';
import { ProductLogo } from './ProductLogo';
import { routeToPath } from '../utils/navigation';
import { Star, Check, ShoppingBag } from 'lucide-react';

interface ProductCardProps {
  product: Product;
  onViewDetails: (product: Product) => void;
  onAddToCart: (product: Product, variant: ProductVariant) => void;
  onBuyNow: (product: Product, variant: ProductVariant) => void;
}

export const ProductCard: React.FC<ProductCardProps> = React.memo(({
  product,
  onViewDetails,
  onAddToCart,
  onBuyNow,
}) => {
  const [selectedVariant, setSelectedVariant] = useState<ProductVariant>(product.variants[0]);
  const [addedAnimation, setAddedAnimation] = useState(false);

  React.useEffect(() => {
    setSelectedVariant(product.variants[0]);
  }, [product.id]);

  const handleAddToCartClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    onAddToCart(product, selectedVariant);
    setAddedAnimation(true);
    setTimeout(() => setAddedAnimation(false), 1500);
  };

  const handleBuyNowClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    onBuyNow(product, selectedVariant);
  };

  const productHref = routeToPath({ page: 'product', productId: product.id });

  return (
    <article
      id={`product-card-${product.id}`}
      className="catalog-card-opt group bg-white rounded-2xl border border-slate-200/80 shadow-xs hover:shadow-xl hover:shadow-slate-900/6 hover:border-emerald-300/80 hover:-translate-y-0.5 transition-all duration-200 flex flex-col overflow-hidden text-left"
    >
      {/* Product Logo Stage */}
      <a
        href={productHref}
        onClick={(e) => {
          if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey && e.button === 0) {
            e.preventDefault();
            onViewDetails(product);
          }
        }}
        className="relative h-48 sm:h-52 w-full overflow-hidden block border-b border-slate-100"
        aria-label={`View details for ${product.name}`}
      >
        <ProductLogo
          productId={product.id}
          productName={product.name}
          size="medium"
          className="w-full h-full"
        />
        {product.badge && (
          <span className="absolute top-3 left-3 z-20 bg-[#0B1120]/90 backdrop-blur-xs text-white text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-lg">
            {product.badge}
          </span>
        )}
      </a>

      {/* Product Content */}
      <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
        <div className="space-y-2.5">
          {/* Category + Rating Row */}
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-emerald-700 truncate pr-2">
              {product.category}
            </span>
            <div className="flex items-center space-x-1 shrink-0 text-slate-500">
              <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
              <span className="font-bold text-slate-900 tabular-nums">{product.rating}</span>
              <span className="tabular-nums">({product.reviewCount})</span>
            </div>
          </div>

          {/* Product Title */}
          <h3 className="min-h-[2.75rem] flex items-start">
            <a
              href={productHref}
              onClick={(e) => {
                if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey && e.button === 0) {
                  e.preventDefault();
                  onViewDetails(product);
                }
              }}
              className="font-display text-base font-bold text-slate-900 group-hover:text-emerald-600 transition-colors leading-snug"
              title={product.name}
            >
              {product.name}
            </a>
          </h3>

          {/* Short Description */}
          <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed">
            {product.shortDescription}
          </p>

          {/* Package Option Selector */}
          <div className="pt-1">
            <label className="block text-[11px] font-semibold text-slate-500 mb-1">
              Select package
            </label>
            <select
              value={selectedVariant.id}
              onClick={(e) => e.stopPropagation()}
              onChange={(e) => {
                const found = product.variants.find((v) => v.id === e.target.value);
                if (found) {
                  setSelectedVariant(found);
                  setAddedAnimation(false);
                }
              }}
              className="w-full text-xs font-medium bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-800 focus:border-emerald-500 focus:bg-white focus:outline-hidden cursor-pointer"
            >
              {product.variants.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.name} — ${v.price}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Pricing & Actions */}
        <div className="pt-3.5 border-t border-slate-100 space-y-3">
          <div className="flex items-baseline justify-between">
            <span className="font-mono text-xl font-bold text-slate-900 tabular-nums">
              ${selectedVariant.price}
            </span>
            <span className="text-[11px] font-medium text-slate-500">
              {product.specifications.deliveryTime}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={handleAddToCartClick}
              className={`py-2.5 px-3 rounded-xl text-xs font-bold border flex items-center justify-center space-x-1.5 transition-all cursor-pointer ${
                addedAnimation
                  ? 'bg-[#0B1120] text-white border-[#0B1120]'
                  : 'bg-slate-50 text-slate-800 border-slate-200 hover:bg-slate-100'
              }`}
            >
              {addedAnimation ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>Added</span>
                </>
              ) : (
                <>
                  <ShoppingBag className="w-3.5 h-3.5 text-slate-500" />
                  <span>Add to Cart</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleBuyNowClick}
              className="py-2.5 px-3 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs transition-all flex items-center justify-center cursor-pointer"
            >
              <span>Order Now</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => onViewDetails(product)}
            className="w-full py-1 text-center text-xs font-semibold text-slate-500 hover:text-emerald-600 transition-colors cursor-pointer"
          >
            View full details →
          </button>
        </div>
      </div>
    </article>
  );
});
