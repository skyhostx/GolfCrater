import React, { useState } from 'react';
import { Order } from '../types';
import { AppRoute } from '../utils/navigation';
import { formatUsd } from '../utils/discounts';
import { Search, Package, CheckCircle2, ChevronRight } from 'lucide-react';

interface OrderTrackingPageProps {
  orders: Order[];
  onNavigate: (route: AppRoute) => void;
}

export const OrderTrackingPage: React.FC<OrderTrackingPageProps> = ({
  orders,
  onNavigate,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [searched, setSearched] = useState(false);

  const matchingOrder =
    orders.find(
      (o) =>
        o.id.toLowerCase() === searchQuery.trim().toLowerCase() ||
        (o.buyerEmail || o.customerEmail || '').toLowerCase() === searchQuery.trim().toLowerCase()
    ) || (searchQuery.trim() === '' && orders.length > 0 ? orders[0] : null);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setSearched(true);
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
            <span className="text-slate-900 font-semibold">Track Order</span>
          </nav>

          <span className="text-xs font-semibold text-emerald-600">Live Lookup</span>
        </div>
      </div>

      {/* Header */}
      <div className="bg-[#0B1120] text-white border-b border-slate-800 py-14 sm:py-16">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 text-center space-y-4">
          <span className="text-xs font-bold uppercase tracking-wider text-emerald-400 block">
            Order Status
          </span>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight">
            Check your order &amp; delivery status
          </h1>
          <p className="text-slate-300 text-sm max-w-xl mx-auto">
            Enter your GolfCrater Order ID (such as <span className="font-mono text-white">GC-8942-X</span>) or the email address you used at checkout.
          </p>

          <form onSubmit={handleSearch} className="flex max-w-md mx-auto items-center gap-2 pt-2">
            <div className="relative flex-1">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Order ID or email address..."
                className="w-full pl-9 pr-4 py-3 text-sm rounded-xl border border-slate-700 bg-slate-900 text-white placeholder-slate-400 focus:outline-hidden focus:border-emerald-500 font-mono"
              />
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3.5" />
            </div>
            <button
              type="submit"
              className="px-5 py-3 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-sm rounded-xl cursor-pointer transition-colors"
            >
              Look Up
            </button>
          </form>
        </div>
      </div>

      {/* Order Details */}
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 space-y-8">
        {matchingOrder ? (
          <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 sm:p-10 space-y-8">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-100">
              <div>
                <span className="text-xs text-slate-400 font-bold uppercase block">Order Reference</span>
                <h2 className="font-mono text-2xl font-extrabold text-slate-900 mt-0.5">
                  #{matchingOrder.id}
                </h2>
                <span className="text-xs text-slate-500">
                  Placed {new Date(matchingOrder.createdAt).toLocaleDateString()} at{' '}
                  {new Date(matchingOrder.createdAt).toLocaleTimeString()}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 text-xs">
                <span className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span className="capitalize">{matchingOrder.status}</span>
                </span>
                <span className="px-3 py-1.5 rounded-xl bg-slate-100 text-slate-800 font-bold">
                  {matchingOrder.paymentMethod === 'crypto'
                    ? `Crypto (${matchingOrder.cryptoCurrency || 'BSC'})`
                    : matchingOrder.paymentMethod === 'skrill'
                    ? 'Skrill'
                    : matchingOrder.paymentMethod === 'bank_transfer'
                    ? 'Bank Transfer'
                    : matchingOrder.paymentMethod}
                </span>
                <span className="font-mono font-extrabold text-slate-900 tabular-nums">
                  ${formatUsd(matchingOrder.total)}
                </span>
              </div>
            </div>

            {/* Steps */}
            <div className="space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">Progress</h3>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs font-semibold">
                {[
                  '1. Payment received',
                  '2. Package prepared',
                  '3. Checks completed',
                  '4. Ready for handover',
                ].map((label, i) => (
                  <div
                    key={label}
                    className={`p-3.5 rounded-xl border ${
                      i === 3
                        ? 'bg-emerald-600 text-white border-emerald-600 font-bold'
                        : 'bg-emerald-50/60 text-emerald-900 border-emerald-200'
                    }`}
                  >
                    {label}
                  </div>
                ))}
              </div>
            </div>

            {/* Items */}
            <div className="space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Items in this order
              </h3>
              <div className="divide-y divide-slate-100 border border-slate-200 rounded-2xl overflow-hidden">
                {matchingOrder.items.map((item, idx) => (
                  <div key={idx} className="p-4 flex items-center justify-between gap-4 bg-white">
                    <div>
                      <h4 className="text-sm font-bold text-slate-900">
                        {item.packageName || `${item.productName} - ${item.variant.name}`}
                      </h4>
                      <span className="text-xs text-slate-500 block">
                        {item.productName} · {item.variant.name} × {item.quantity}
                      </span>
                      {item.customRequirements && (
                        <span className="text-xs text-emerald-700 block mt-1">
                          Note: {item.customRequirements}
                        </span>
                      )}
                    </div>
                    <span className="font-mono text-sm font-bold text-slate-900 tabular-nums shrink-0">
                      ${formatUsd(item.variant.price * item.quantity)}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Handover Help */}
            <div className="p-6 rounded-2xl bg-[#0B1120] text-white space-y-3">
              <h3 className="font-display text-sm font-bold">Handover &amp; delivery desk</h3>
              <p className="text-xs text-slate-300 leading-relaxed">
                Credentials and recovery notes are sent to{' '}
                <strong className="text-white">{matchingOrder.buyerEmail || matchingOrder.customerEmail}</strong>. Need direct handover or have a question about this order? Message us with your Order ID below.
              </p>
              <div className="pt-2 flex flex-wrap gap-2.5">
                <a
                  href={`https://wa.me/12534080049?text=${encodeURIComponent(
                    `Hello GolfCrater, I need delivery assistance for Order #${matchingOrder.id} (${
                      matchingOrder.buyerEmail || matchingOrder.customerEmail || 'Customer'
                    }). Total: $${formatUsd(matchingOrder.total)}. Status: ${matchingOrder.status}.`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-4 py-2.5 bg-[#25D366] hover:bg-[#1ebe5d] text-white rounded-xl text-xs font-bold transition-colors"
                >
                  WhatsApp: +12534080049 →
                </a>
                <a
                  href="https://t.me/Go2Rapid?text=Hello%20GolfCrater%2C%20I%20need%20assistance%20with%20an%20inquiry"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-4 py-2.5 bg-[#029be5] hover:bg-[#0288d1] text-white rounded-xl text-xs font-bold transition-colors"
                >
                  Telegram: @Go2Rapid →
                </a>
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'contact' })}
                  className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-bold transition-colors cursor-pointer"
                >
                  Contact Desk
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center space-y-4">
            <Package className="w-10 h-10 text-slate-400 mx-auto" />
            <h3 className="font-display text-xl font-bold text-slate-900">
              {searched ? 'No matching order found' : 'Look up any order'}
            </h3>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              {searched
                ? 'Double-check your Order ID or checkout email and try again.'
                : 'Enter the Order ID from your confirmation receipt above.'}
            </p>
            <div className="pt-2">
              <button
                type="button"
                onClick={() => onNavigate({ page: 'shop' })}
                className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl cursor-pointer"
              >
                Browse Marketplace
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
