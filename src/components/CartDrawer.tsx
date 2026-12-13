import React, { useState, useEffect } from 'react';
import { CartItem } from '../types';
import { getProductLogoUrl } from '../data/productLogos';
import {
  PROMO_CODE,
  PROMO_DISCOUNT_PERCENT,
  PROMO_MIN_SUBTOTAL,
  calculateOrderDiscount,
  formatUsd,
} from '../utils/discounts';
import {
  X,
  Trash2,
  Plus,
  Minus,
  ShoppingBag,
  ArrowRight,
  Lock,
  Tag,
  Sparkles,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';

interface CartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  items: CartItem[];
  initialPromoCode?: string;
  onPromoCodeChange?: (code: string) => void;
  onUpdateQuantity: (index: number, quantity: number) => void;
  onRemoveItem: (index: number) => void;
  onClearCart: () => void;
  onProceedToCheckout: (appliedDiscount: number, discountCode: string) => void;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({
  isOpen,
  onClose,
  items,
  initialPromoCode = '',
  onPromoCodeChange,
  onUpdateQuantity,
  onRemoveItem,
  onClearCart,
  onProceedToCheckout,
}) => {
  const [promoInput, setPromoInput] = useState(initialPromoCode);
  const [activePromoCode, setActivePromoCode] = useState(initialPromoCode);

  useEffect(() => {
    setPromoInput(initialPromoCode);
    setActivePromoCode(initialPromoCode);
  }, [initialPromoCode, isOpen]);

  if (!isOpen) return null;

  const subtotal = items.reduce((acc, item) => acc + item.variant.price * item.quantity, 0);
  const totalQuantity = items.reduce((acc, item) => acc + item.quantity, 0);
  const pricing = calculateOrderDiscount(subtotal, activePromoCode);

  const handleApplyPromo = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = promoInput.trim().toUpperCase();
    setActivePromoCode(cleaned);
    const result = calculateOrderDiscount(subtotal, cleaned);
    onPromoCodeChange?.(result.appliedPromoCode);
  };

  const handleQuickApplyPromo = () => {
    setPromoInput(PROMO_CODE);
    setActivePromoCode(PROMO_CODE);
    onPromoCodeChange?.(PROMO_CODE);
  };

  const handleRemovePromo = () => {
    setPromoInput('');
    setActivePromoCode('');
    onPromoCodeChange?.('');
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-slate-950/60 backdrop-blur-xs flex justify-end">
      <div
        id="cart-drawer"
        className="w-full max-w-md bg-slate-50 h-full shadow-2xl flex flex-col border-l border-slate-200"
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-white shrink-0">
          <div className="flex items-center space-x-2">
            <ShoppingBag className="w-4 h-4 text-emerald-600" />
            <h3 className="font-display text-base font-bold text-slate-900">Your Cart</h3>
            <span className="font-mono text-xs text-slate-500 tabular-nums">
              ({items.length} {items.length === 1 ? 'item' : 'items'}
              {totalQuantity !== items.length ? ` · ${totalQuantity} qty` : ''})
            </span>
          </div>

          <div className="flex items-center space-x-3">
            {items.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  handleRemovePromo();
                  onClearCart();
                }}
                className="text-xs font-semibold text-slate-500 hover:text-red-600 transition-colors cursor-pointer"
              >
                Clear
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
              aria-label="Close cart"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Items */}
        <div className="flex-1 overflow-y-auto p-5 space-y-3.5">
          {items.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center p-6">
              <div className="w-14 h-14 rounded-2xl bg-white border border-slate-200 flex items-center justify-center mb-4 shadow-2xs">
                <ShoppingBag className="w-6 h-6 text-slate-400" />
              </div>
              <h4 className="font-display text-base font-bold text-slate-900">Your cart is empty</h4>
              <p className="text-xs text-slate-500 mt-1.5 max-w-xs leading-relaxed">
                Add any verified account, review campaign, or email package to review totals and check out.
              </p>
              <button
                type="button"
                onClick={onClose}
                className="mt-6 px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl cursor-pointer shadow-xs"
              >
                Browse Marketplace
              </button>
            </div>
          ) : (
            items.map((item, index) => {
              const lineTotal = item.variant.price * item.quantity;
              return (
                <div
                  key={item.cartItemId || `${item.productId}::${item.variant.id}::${index}`}
                  className="p-4 rounded-2xl border border-slate-200 bg-white shadow-2xs space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start space-x-3 min-w-0 flex-1">
                      <div className="w-12 h-12 rounded-xl bg-white border border-slate-200/90 p-1.5 flex items-center justify-center shrink-0 shadow-2xs">
                        <img
                          src={getProductLogoUrl(item.productId, item.productName)}
                          alt={item.productName}
                          width={40}
                          height={40}
                          className="w-full h-full object-contain"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <span className="text-[10px] font-semibold uppercase tracking-wide text-slate-400 block">
                          {item.category}
                        </span>
                        <h4 className="text-xs font-bold text-slate-900 leading-snug">
                          {item.productName}
                        </h4>
                        <div className="mt-1 flex flex-wrap items-center gap-1.5">
                          <span className="inline-flex items-center text-[11px] font-bold text-emerald-800 bg-emerald-50 border border-emerald-200/90 px-2 py-0.5 rounded-md leading-tight">
                            {item.variant.name}
                          </span>
                          <span className="font-mono text-[11px] text-slate-500 tabular-nums">
                            ${formatUsd(item.variant.price)} each
                          </span>
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onRemoveItem(index)}
                      className="text-slate-400 hover:text-red-600 p-1 transition-colors cursor-pointer shrink-0"
                      title="Remove item"
                      aria-label={`Remove ${item.productName} - ${item.variant.name}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  {item.customRequirements && (
                    <div className="text-[11px] text-slate-600 bg-slate-50 px-3 py-2 rounded-xl border border-slate-100 break-words">
                      <strong className="text-slate-900">Note:</strong> {item.customRequirements}
                    </div>
                  )}

                  <div className="flex items-center justify-between pt-2.5 border-t border-slate-100">
                    <div className="inline-flex items-center border border-slate-200 rounded-xl bg-slate-50">
                      <button
                        type="button"
                        onClick={() => onUpdateQuantity(index, item.quantity - 1)}
                        className="w-7 h-7 flex items-center justify-center text-slate-700 hover:bg-slate-200/70 rounded-l-xl cursor-pointer"
                        aria-label="Decrease quantity"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="font-mono text-xs font-semibold text-slate-900 w-7 text-center tabular-nums">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => onUpdateQuantity(index, item.quantity + 1)}
                        className="w-7 h-7 flex items-center justify-center text-slate-700 hover:bg-slate-200/70 rounded-r-xl cursor-pointer"
                        aria-label="Increase quantity"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>

                    <span className="font-mono text-sm font-bold text-slate-900 tabular-nums">
                      ${formatUsd(lineTotal)}
                    </span>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Checkout Footer */}
        {items.length > 0 && (
          <div className="p-5 border-t border-slate-200 bg-white space-y-3.5 shrink-0">
            {/* Automatic Discount / Eligibility Banner */}
            {pricing.nextTierHint && (
              <div
                className={`p-3 rounded-xl border text-[11px] leading-relaxed flex items-start justify-between gap-2 ${
                  pricing.isPromoEligible
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                    : pricing.discountAmount > 0
                    ? 'bg-emerald-50/60 border-emerald-200/80 text-emerald-900'
                    : 'bg-slate-50 border-slate-200 text-slate-600'
                }`}
              >
                <div className="flex items-start space-x-2">
                  <Sparkles
                    className={`w-3.5 h-3.5 shrink-0 mt-0.5 ${
                      pricing.isPromoEligible || pricing.discountAmount > 0
                        ? 'text-emerald-600'
                        : 'text-slate-400'
                    }`}
                  />
                  <span>{pricing.nextTierHint}</span>
                </div>
                {pricing.isPromoEligible && pricing.source !== 'promo' && (
                  <button
                    type="button"
                    onClick={handleQuickApplyPromo}
                    className="shrink-0 px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[10px] cursor-pointer transition-colors"
                  >
                    Apply {PROMO_CODE}
                  </button>
                )}
              </div>
            )}

            {/* Promo Code Input */}
            <form onSubmit={handleApplyPromo} className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-semibold text-slate-700 flex items-center space-x-1">
                  <Tag className="w-3 h-3 text-emerald-600" />
                  <span>Promo code ({PROMO_DISCOUNT_PERCENT}% off over ${PROMO_MIN_SUBTOTAL})</span>
                </span>
                {activePromoCode && (
                  <button
                    type="button"
                    onClick={handleRemovePromo}
                    className="text-slate-400 hover:text-red-600 font-semibold cursor-pointer"
                  >
                    Remove
                  </button>
                )}
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={promoInput}
                  onChange={(e) => setPromoInput(e.target.value.toUpperCase())}
                  placeholder={`Enter ${PROMO_CODE} (orders > $${PROMO_MIN_SUBTOTAL})`}
                  className="flex-1 px-3 py-2 text-xs font-mono uppercase rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-emerald-500 focus:outline-hidden text-slate-900 placeholder:normal-case placeholder:font-sans placeholder:text-slate-400"
                />
                <button
                  type="submit"
                  className="px-3.5 py-2 rounded-xl bg-[#0B1120] hover:bg-emerald-600 text-white font-bold text-xs transition-colors cursor-pointer shrink-0"
                >
                  Apply
                </button>
              </div>
              {pricing.promoMessage && (
                <div
                  className={`flex items-start space-x-1.5 text-[11px] font-medium pt-0.5 ${
                    pricing.promoStatus === 'applied'
                      ? 'text-emerald-700'
                      : pricing.promoStatus === 'ineligible'
                      ? 'text-amber-700'
                      : 'text-red-600'
                  }`}
                >
                  {pricing.promoStatus === 'applied' ? (
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5 text-emerald-600" />
                  ) : (
                    <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                  )}
                  <span>{pricing.promoMessage}</span>
                </div>
              )}
            </form>

            {/* Totals Breakdown */}
            <div className="space-y-1.5 text-xs text-slate-500 pt-1 border-t border-slate-100">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span className="font-mono font-semibold text-slate-900 tabular-nums">
                  ${formatUsd(pricing.subtotal)}
                </span>
              </div>

              {pricing.discountAmount > 0 && (
                <div className="flex justify-between text-emerald-700 font-semibold">
                  <span>
                    {pricing.source === 'promo'
                      ? `Promo (${pricing.appliedPromoCode} · ${pricing.discountPercent}% off)`
                      : `Automatic discount (${pricing.discountPercent}% off)`}
                  </span>
                  <span className="font-mono tabular-nums">-${formatUsd(pricing.discountAmount)}</span>
                </div>
              )}

              <div className="flex justify-between">
                <span>Digital delivery</span>
                <span className="font-semibold text-emerald-600">Free</span>
              </div>
              <div className="flex justify-between text-base font-bold text-slate-900 pt-2 border-t border-slate-100">
                <span>Total</span>
                <span className="font-mono tabular-nums">${formatUsd(pricing.total)}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onProceedToCheckout(pricing.discountAmount, pricing.appliedPromoCode)}
              className="w-full py-3.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm rounded-xl shadow-md shadow-emerald-600/20 transition-all flex items-center justify-center space-x-2 cursor-pointer"
            >
              <Lock className="w-4 h-4" />
              <span>Proceed to Checkout — ${formatUsd(pricing.total)}</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <p className="text-center text-[11px] text-slate-500">
              60-day replacement cover · Crypto, Skrill &amp; Bank Transfer
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
