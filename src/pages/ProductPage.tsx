import React, { useState, useEffect } from 'react';
import { CartItem, Product, ProductVariant } from '../types';
import { AppRoute } from '../utils/navigation';
import {
  Star,
  Check,
  ShoppingBag,
  Share2,
  ArrowLeft,
  ChevronRight,
  ShieldCheck,
  Zap,
  Lock,
  Globe,
} from 'lucide-react';
import { PRODUCTS } from '../data/products';
import { ProductLogo } from '../components/ProductLogo';
import { getProductLogoUrl } from '../data/productLogos';

interface ProductPageProps {
  product: Product;
  cartItems?: CartItem[];
  onNavigate: (route: AppRoute) => void;
  onAddToCart: (product: Product, variant: ProductVariant, customReq?: string, quantity?: number) => void;
  onBuyNow: (product: Product, variant: ProductVariant, customReq?: string, quantity?: number) => void;
}

export const ProductPage: React.FC<ProductPageProps> = ({
  product,
  cartItems = [],
  onNavigate,
  onAddToCart,
  onBuyNow,
}) => {
  const initialVariant = product.variants.find((v) => v.popular) || product.variants[0];
  const [selectedVariant, setSelectedVariant] = useState<ProductVariant>(initialVariant);
  const [customRequirements, setCustomRequirements] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [addedAnimation, setAddedAnimation] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    const nextInitial = product.variants.find((v) => v.popular) || product.variants[0];
    setSelectedVariant(nextInitial);
    setQuantity(1);
    setCustomRequirements('');
    setAddedAnimation(false);
  }, [product.id]);

  const handleSelectVariant = (variant: ProductVariant) => {
    setSelectedVariant(variant);
    setAddedAnimation(false);
  };

  const handleAddToCart = () => {
    onAddToCart(product, selectedVariant, customRequirements, quantity);
    setAddedAnimation(true);
    setTimeout(() => setAddedAnimation(false), 1800);
  };

  const handleBuyNow = () => {
    onBuyNow(product, selectedVariant, customRequirements, quantity);
  };

  const handleShare = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const relatedProducts = PRODUCTS.filter(
    (p) => p.category === product.category && p.id !== product.id
  ).slice(0, 3);

  const totalPrice = selectedVariant.price * quantity;

  return (
    <div className="bg-slate-50 min-h-screen pb-20">
      {/* Breadcrumbs */}
      <div className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between gap-4">
          <nav className="flex items-center space-x-2 text-xs text-slate-500 font-medium overflow-x-auto no-scrollbar">
            <button
              type="button"
              onClick={() => onNavigate({ page: 'home' })}
              className="hover:text-emerald-600 transition-colors cursor-pointer whitespace-nowrap"
            >
              Home
            </button>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <button
              type="button"
              onClick={() => onNavigate({ page: 'category', category: product.category })}
              className="hover:text-emerald-600 transition-colors cursor-pointer whitespace-nowrap"
            >
              {product.category}
            </button>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span className="text-slate-900 font-semibold truncate max-w-[200px] sm:max-w-xs">
              {product.name}
            </span>
          </nav>

          <div className="flex items-center space-x-3 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate({ page: 'category', category: product.category })}
              className="hidden sm:inline-flex items-center space-x-1.5 text-xs font-semibold text-slate-600 hover:text-emerald-600 transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to {product.category}</span>
            </button>
            <button
              type="button"
              onClick={handleShare}
              className="px-3 py-1.5 text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-xl text-xs font-semibold flex items-center space-x-1.5 transition-colors cursor-pointer"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>{copiedLink ? 'Copied' : 'Share'}</span>
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-16 space-y-10">
        {/* Main Product Panel */}
        <div className="bg-white rounded-3xl border border-slate-200/90 shadow-sm p-6 sm:p-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            {/* Left Column: Stage & Technical Details */}
            <div className="lg:col-span-5 space-y-6">
              <div className="relative rounded-2xl overflow-hidden border border-slate-200">
                <div className="w-full h-72 sm:h-80 md:h-96">
                  <ProductLogo
                    productId={product.id}
                    productName={product.name}
                    size="large"
                    className="w-full h-full"
                  />
                </div>
                {product.badge && (
                  <span className="absolute top-4 left-4 z-20 bg-[#0B1120] text-white text-xs font-bold px-3 py-1 rounded-lg">
                    {product.badge}
                  </span>
                )}
              </div>

              {/* 4 Trust Chips */}
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 flex items-center space-x-2.5">
                  <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0" />
                  <div>
                    <span className="font-bold text-slate-900 block">60-Day Cover</span>
                    <span className="text-[11px] text-slate-500">Free replacement</span>
                  </div>
                </div>
                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 flex items-center space-x-2.5">
                  <Zap className="w-5 h-5 text-emerald-600 shrink-0" />
                  <div>
                    <span className="font-bold text-slate-900 block">Fast Handover</span>
                    <span className="text-[11px] text-slate-500">{product.specifications.deliveryTime}</span>
                  </div>
                </div>
                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 flex items-center space-x-2.5">
                  <Lock className="w-5 h-5 text-emerald-600 shrink-0" />
                  <div>
                    <span className="font-bold text-slate-900 block">Full Access</span>
                    <span className="text-[11px] text-slate-500">Recovery email included</span>
                  </div>
                </div>
                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 flex items-center space-x-2.5">
                  <Globe className="w-5 h-5 text-emerald-600 shrink-0" />
                  <div>
                    <span className="font-bold text-slate-900 block">Regions</span>
                    <span className="text-[11px] text-slate-500">{product.specifications.supportedRegions}</span>
                  </div>
                </div>
              </div>

              {/* Specifications Card */}
              <div className="border border-slate-200 rounded-2xl bg-slate-50/70 p-5 space-y-3">
                <h3 className="font-display text-xs font-bold uppercase tracking-wider text-slate-900">
                  Handover Specifications
                </h3>
                <div className="divide-y divide-slate-200/70 text-xs">
                  <div className="py-2.5 flex justify-between gap-4">
                    <span className="text-slate-500">Delivery window</span>
                    <span className="text-slate-900 font-semibold text-right">
                      {product.specifications.deliveryTime}
                    </span>
                  </div>
                  <div className="py-2.5 flex justify-between gap-4">
                    <span className="text-slate-500">Replacement cover</span>
                    <span className="text-slate-900 font-semibold text-right">
                      {product.specifications.guaranteePeriod}
                    </span>
                  </div>
                  <div className="py-2.5 flex justify-between gap-4">
                    <span className="text-slate-500">Verification standard</span>
                    <span className="text-slate-900 font-semibold text-right">
                      {product.specifications.verificationLevel}
                    </span>
                  </div>
                  <div className="py-2.5 flex justify-between gap-4">
                    <span className="text-slate-500">Files included</span>
                    <span className="text-slate-900 font-semibold text-right">
                      {product.specifications.documentsIncluded}
                    </span>
                  </div>
                  <div className="pt-2.5 flex justify-between gap-4">
                    <span className="text-slate-500">Desk support</span>
                    <span className="text-slate-900 font-semibold text-right">
                      {product.specifications.supportAvailable}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Column: Title, Package Selection, Order Controls */}
            <div className="lg:col-span-7 space-y-6">
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-bold text-emerald-700 bg-emerald-50 border border-emerald-200/80 px-2.5 py-0.5 rounded-lg">
                    {product.category}
                  </span>
                  <span className="text-slate-300">·</span>
                  <span className="font-mono text-[11px] text-slate-500">ID: {product.id}</span>
                </div>

                <div className="flex items-start space-x-3.5">
                  <img
                    src={getProductLogoUrl(product.id, product.name)}
                    alt={`${product.name} logo`}
                    width={48}
                    height={48}
                    loading="eager"
                    decoding="sync"
                    className="w-12 h-12 rounded-xl object-contain border border-slate-200 bg-white p-1.5 shrink-0 mt-0.5 shadow-2xs"
                  />
                  <h1 className="font-display text-2xl sm:text-3xl lg:text-4xl font-extrabold text-slate-900 tracking-tight leading-tight">
                    {product.name}
                  </h1>
                </div>

                {/* Rating */}
                <div className="flex items-center space-x-2 text-xs text-slate-500 pt-0.5">
                  <div className="flex items-center text-amber-400">
                    {[...Array(5)].map((_, i) => (
                      <Star key={i} className="w-4 h-4 fill-amber-400" />
                    ))}
                  </div>
                  <span className="font-mono font-bold text-slate-900">{product.rating.toFixed(1)}</span>
                  <span>({product.reviewCount} verified buyer notes)</span>
                </div>

                <p className="text-slate-600 text-sm sm:text-base leading-relaxed pt-1">
                  {product.shortDescription}
                </p>
              </div>

              {/* Package Selector */}
              <div className="pt-5 border-t border-slate-200/80 space-y-3">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-900">
                    Choose Package
                  </label>
                  <span className="text-xs font-semibold text-emerald-600 tabular-nums">
                    {product.variants.length} options
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-72 overflow-y-auto pr-1">
                  {product.variants.map((variant) => {
                    const isSelected = selectedVariant.id === variant.id;
                    const inCartQty = cartItems
                      .filter((ci) => ci.productId === product.id && ci.variant.id === variant.id)
                      .reduce((sum, ci) => sum + ci.quantity, 0);
                    return (
                      <button
                        key={variant.id}
                        type="button"
                        onClick={() => handleSelectVariant(variant)}
                        className={`p-3.5 rounded-xl text-left border transition-all flex flex-col justify-between cursor-pointer ${
                          isSelected
                            ? 'border-emerald-500 bg-emerald-50/50 ring-2 ring-emerald-500/15'
                            : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className="text-xs font-bold text-slate-900 leading-snug">
                            {variant.name}
                          </span>
                          <div className="flex items-center gap-1 shrink-0">
                            {inCartQty > 0 && (
                              <span className="text-[10px] font-bold text-slate-900 bg-amber-100 border border-amber-200 px-1.5 py-0.5 rounded-md">
                                In cart ×{inCartQty}
                              </span>
                            )}
                            {variant.popular && (
                              <span className="text-[10px] font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-md">
                                Popular
                              </span>
                            )}
                          </div>
                        </div>
                        <div className="mt-2.5 flex items-center justify-between">
                          <span className="font-mono text-base font-bold text-slate-900 tabular-nums">
                            ${variant.price}
                          </span>
                          {isSelected && (
                            <span className="text-[11px] font-bold text-emerald-600 inline-flex items-center">
                              <Check className="w-3.5 h-3.5 mr-0.5" /> Selected
                            </span>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Delivery Notes */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-800 flex items-center justify-between">
                  <span>Delivery notes or target URL</span>
                  <span className="text-slate-400 font-normal">Optional</span>
                </label>
                <textarea
                  value={customRequirements}
                  onChange={(e) => setCustomRequirements(e.target.value)}
                  rows={2}
                  placeholder="Share preferred country, listing link, or drip schedule..."
                  className="w-full text-sm px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-hidden focus:border-emerald-500 text-slate-900 placeholder:text-slate-400"
                />
              </div>

              {/* Midnight Order Box */}
              <div className="p-5 rounded-2xl bg-[#0B1120] text-white space-y-4 shadow-lg shadow-slate-900/10">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <span className="text-xs text-slate-400 font-semibold block">Order total</span>
                    <div className="font-mono text-2xl sm:text-3xl font-bold text-white flex items-baseline space-x-2 mt-0.5 tabular-nums">
                      <span>${totalPrice}</span>
                      <span className="text-xs text-emerald-400 font-medium">
                        (${selectedVariant.price} × {quantity})
                      </span>
                    </div>
                  </div>

                  {/* Quantity */}
                  <div className="flex items-center border border-slate-700 bg-slate-900 rounded-xl p-1">
                    <button
                      type="button"
                      onClick={() => setQuantity(Math.max(1, quantity - 1))}
                      aria-label="Decrease quantity"
                      className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-300 hover:text-white hover:bg-slate-800 transition-colors font-bold cursor-pointer"
                    >
                      −
                    </button>
                    <span className="w-8 text-center font-mono text-sm font-bold text-white tabular-nums">
                      {quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => setQuantity(quantity + 1)}
                      aria-label="Increase quantity"
                      className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-300 hover:text-white hover:bg-slate-800 transition-colors font-bold cursor-pointer"
                    >
                      +
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-slate-800">
                  <button
                    type="button"
                    onClick={handleAddToCart}
                    className={`w-full py-3 px-4 rounded-xl text-sm font-bold transition-all flex items-center justify-center space-x-2 cursor-pointer border ${
                      addedAnimation
                        ? 'bg-emerald-600 text-white border-emerald-600'
                        : 'bg-slate-900 hover:bg-slate-800 text-white border-slate-700'
                    }`}
                  >
                    {addedAnimation ? (
                      <>
                        <Check className="w-4 h-4" />
                        <span>Added to Cart</span>
                      </>
                    ) : (
                      <>
                        <ShoppingBag className="w-4 h-4 text-emerald-400" />
                        <span>Add to Cart</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={handleBuyNow}
                    className="w-full py-3 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-sm transition-colors flex items-center justify-center cursor-pointer shadow-md"
                  >
                    Order Now
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Service Overview */}
        <div className="bg-white rounded-3xl border border-slate-200/90 shadow-xs p-6 sm:p-10 space-y-6">
          <div className="border-b border-slate-100 pb-4">
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-600">
              Service Overview
            </span>
            <h2 className="font-display text-2xl font-extrabold text-slate-900 mt-1">
              What is included &amp; how handover works
            </h2>
          </div>

          <div className="max-w-3xl text-sm leading-relaxed text-slate-600 whitespace-pre-line">
            {product.fullDescription}
          </div>

          <div className="pt-6 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 gap-5 text-xs text-slate-600">
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/70">
              <h3 className="font-display font-bold text-slate-900 mb-1 text-sm">
                Full credential transfer
              </h3>
              <p className="leading-relaxed">
                Recovery email, login details, and backup codes are transferred exclusively to your address on handover.
              </p>
            </div>
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/70">
              <h3 className="font-display font-bold text-slate-900 mb-1 text-sm">
                60-day replacement cover
              </h3>
              <p className="leading-relaxed">
                If a credential fails verification or a review drops within 60 days, send your Order ID and we replace it free of charge.
              </p>
            </div>
          </div>
        </div>

        {/* Related Listings */}
        {relatedProducts.length > 0 && (
          <div className="space-y-5">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-2xl font-extrabold text-slate-900">
                More in {product.category}
              </h3>
              <button
                type="button"
                onClick={() => onNavigate({ page: 'category', category: product.category })}
                className="text-xs font-bold text-emerald-600 hover:text-emerald-700 flex items-center space-x-1 cursor-pointer"
              >
                <span>View all</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {relatedProducts.map((rel) => (
                <div
                  key={rel.id}
                  onClick={() => onNavigate({ page: 'product', productId: rel.id })}
                  className="bg-white rounded-2xl border border-slate-200 hover:border-emerald-300 hover:shadow-lg p-4 transition-all cursor-pointer flex flex-col justify-between group"
                >
                  <div className="space-y-3">
                    <div className="h-36 rounded-xl overflow-hidden border border-slate-100">
                      <ProductLogo
                        productId={rel.id}
                        productName={rel.name}
                        size="medium"
                        className="w-full h-full"
                      />
                    </div>
                    <div>
                      <h4 className="font-display text-sm font-bold text-slate-900 group-hover:text-emerald-600 transition-colors">
                        {rel.name}
                      </h4>
                      <p className="text-xs text-slate-500 line-clamp-2 mt-1">
                        {rel.shortDescription}
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                    <span className="font-mono text-sm font-bold text-slate-900 tabular-nums">
                      From ${rel.startingPrice}
                    </span>
                    <span className="text-xs font-bold text-emerald-600">View →</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
