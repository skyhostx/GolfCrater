import React from 'react';
import { CartItem } from '../types';
import { ProductLogo } from './ProductLogo';
import { X, Trash2, Plus, Minus, ShoppingBag, ArrowRight, Lock } from 'lucide-react';

interface CartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  items: CartItem[];
  onUpdateQuantity: (index: number, quantity: number) => void;
  onRemoveItem: (index: number) => void;
  onClearCart: () => void;
  onProceedToCheckout: (appliedDiscount: number, discountCode: string) => void;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({
  isOpen,
  onClose,
  items,
  onUpdateQuantity,
  onRemoveItem,
  onClearCart,
  onProceedToCheckout,
}) => {
  if (!isOpen) return null;

  const subtotal = items.reduce((acc, item) => acc + item.variant.price * item.quantity, 0);
  const total = subtotal;

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-slate-950/60 backdrop-blur-xs flex justify-end">
      <div
        id="cart-drawer"
        className="w-full max-w-md bg-slate-50 h-full shadow-2xl flex flex-col border-l border-slate-200"
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-white">
          <div className="flex items-center space-x-2">
            <ShoppingBag className="w-4 h-4 text-emerald-600" />
            <h3 className="font-display text-base font-bold text-slate-900">Your Cart</h3>
            <span className="font-mono text-xs text-slate-500 tabular-nums">({items.length})</span>
          </div>

          <div className="flex items-center space-x-3">
            {items.length > 0 && (
              <button
                type="button"
                onClick={onClearCart}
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
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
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
            items.map((item, index) => (
              <div
                key={`${item.productId}-${item.variant.id}-${index}`}
                className="p-4 rounded-2xl border border-slate-200 bg-white shadow-2xs space-y-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center space-x-3 min-w-0">
                    <ProductLogo
                      productId={item.productId}
                      productName={item.productName}
                      size="small"
                      className="w-12 h-12 rounded-xl"
                    />
                    <div className="min-w-0">
                      <span className="text-[11px] font-medium text-slate-400 block">{item.category}</span>
                      <h4 className="text-xs font-bold text-slate-900 leading-snug truncate">
                        {item.productName}
                      </h4>
                      <p className="text-xs text-emerald-600 font-semibold mt-0.5 truncate">
                        {item.variant.name}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onRemoveItem(index)}
                    className="text-slate-400 hover:text-red-600 p-1 transition-colors cursor-pointer shrink-0"
                    title="Remove item"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                {item.customRequirements && (
                  <div className="text-[11px] text-slate-600 bg-slate-50 px-3 py-2 rounded-xl border border-slate-100 truncate">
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
                    ${item.variant.price * item.quantity}.00
                  </span>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Checkout Footer */}
        {items.length > 0 && (
          <div className="p-6 border-t border-slate-200 bg-white space-y-4">
            <div className="space-y-1.5 text-xs text-slate-500">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span className="font-mono font-semibold text-slate-900 tabular-nums">${subtotal}.00</span>
              </div>
              <div className="flex justify-between">
                <span>Digital delivery</span>
                <span className="font-semibold text-emerald-600">Free</span>
              </div>
              <div className="flex justify-between text-base font-bold text-slate-900 pt-2.5 border-t border-slate-100">
                <span>Total</span>
                <span className="font-mono tabular-nums">${total}.00</span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onProceedToCheckout(0, '')}
              className="w-full py-3.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm rounded-xl shadow-md shadow-emerald-600/20 transition-all flex items-center justify-center space-x-2 cursor-pointer"
            >
              <Lock className="w-4 h-4" />
              <span>Proceed to Checkout</span>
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
