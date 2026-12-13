import React from 'react';
import { ArrowRight, ArrowUpRight, ShieldCheck, Star, Clock, CheckCircle2 } from 'lucide-react';
import { getProductLogoUrl } from '../data/productLogos';

interface HeroProps {
  onExploreServices: () => void;
  onViewCategories: () => void;
  onSelectProductById: (productId: string) => void;
}

export const Hero: React.FC<HeroProps> = ({
  onExploreServices,
  onViewCategories,
  onSelectProductById,
}) => {
  const featuredItems = [
    {
      id: 'buy-google-reviews',
      name: 'Google Business Reviews',
      meta: 'Gradual drip · Localized profiles',
      rating: '4.9',
      reviews: 348,
      price: '$19',
    },
    {
      id: 'buy-verified-binance-account',
      name: 'Verified Binance Account',
      meta: 'Full KYC · Recovery email included',
      rating: '4.9',
      reviews: 214,
      price: '$219',
    },
    {
      id: 'buy-verified-wise-account',
      name: 'Verified Wise Business Account',
      meta: 'Multi-currency · Ready to transfer',
      rating: '4.8',
      reviews: 186,
      price: '$180',
    },
  ];

  return (
    <section
      id="hero"
      className="relative overflow-hidden bg-gradient-to-b from-slate-50 via-white to-white border-b border-slate-200/80"
    >
      {/* Subtle architectural grid backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,#e2e8f066_1px,transparent_1px),linear-gradient(to_bottom,#e2e8f066_1px,transparent_1px)] bg-[size:48px_48px] [mask-image:radial-gradient(ellipse_75%_65%_at_50%_0%,#000_65%,transparent_100%)]"
      />

      {/* Always-on drifting ambient radial glow orbs */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -left-20 w-80 h-80 sm:w-[440px] sm:h-[440px] rounded-full bg-emerald-400/18 blur-3xl animate-orb-drift"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-16 -right-24 w-72 h-72 sm:w-[420px] sm:h-[420px] rounded-full bg-teal-400/14 blur-3xl animate-orb-drift-reverse"
      />

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 md:py-20 lg:py-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-10 items-center">
          {/* Left Column: Crisp Modern Value Proposition */}
          <div className="lg:col-span-7 space-y-7">
            <div
              style={{ animationDelay: '40ms' }}
              className="animate-hero-enter inline-flex items-center space-x-2 text-xs font-semibold text-emerald-700 bg-emerald-50/90 border border-emerald-200/80 px-3.5 py-1.5 rounded-lg shadow-2xs"
            >
              <span className="relative flex h-2 w-2 shrink-0">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
              </span>
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <span>Checked before handover · 60-day replacement cover</span>
            </div>

            <h1
              style={{ animationDelay: '110ms' }}
              className="animate-hero-enter font-display text-4xl sm:text-5xl lg:text-[56px] font-extrabold text-slate-900 tracking-[-0.03em] leading-[1.06]"
            >
              Verified business accounts &amp; review services,{' '}
              <span className="animate-shimmer-text inline-block">ready when you are.</span>
            </h1>

            <p
              style={{ animationDelay: '180ms' }}
              className="animate-hero-enter text-base sm:text-lg text-slate-600 max-w-xl leading-relaxed"
            >
              Source checked banking, crypto exchange, and marketing accounts alongside steady review campaigns. Clear pricing, fast handover via email or WhatsApp, and direct desk support.
            </p>

            {/* Primary CTAs */}
            <div
              style={{ animationDelay: '250ms' }}
              className="animate-hero-enter flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5 pt-1"
            >
              <button
                id="hero-explore-services-btn"
                onClick={onExploreServices}
                className="btn-sheen group inline-flex items-center justify-center px-7 py-3.5 rounded-xl text-sm font-bold text-white bg-emerald-600 hover:bg-emerald-700 shadow-lg shadow-emerald-600/20 hover:shadow-emerald-600/35 hover:-translate-y-0.5 active:translate-y-0 transition-all cursor-pointer"
              >
                <span>Browse Marketplace</span>
                <ArrowRight className="ml-2 w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" />
              </button>

              <button
                id="hero-view-categories-btn"
                onClick={onViewCategories}
                className="inline-flex items-center justify-center px-7 py-3.5 rounded-xl text-sm font-bold text-slate-800 bg-white hover:bg-slate-50 border border-slate-200 hover:border-emerald-300 shadow-xs hover:-translate-y-0.5 active:translate-y-0 transition-all cursor-pointer"
              >
                Explore Categories
              </button>
            </div>

            {/* Clean Modern Metrics Row */}
            <div
              style={{ animationDelay: '320ms' }}
              className="animate-hero-enter pt-6 border-t border-slate-200/80 grid grid-cols-3 gap-6 max-w-lg"
            >
              <div className="transition-transform duration-200 hover:-translate-y-0.5">
                <span className="font-display text-2xl font-extrabold text-slate-900 block tabular-nums">
                  4.9/5
                </span>
                <span className="text-xs text-slate-500">Buyer rating</span>
              </div>
              <div className="transition-transform duration-200 hover:-translate-y-0.5">
                <span className="font-display text-2xl font-extrabold text-slate-900 block tabular-nums">
                  1–3 hrs
                </span>
                <span className="text-xs text-slate-500">Avg. handover</span>
              </div>
              <div className="transition-transform duration-200 hover:-translate-y-0.5">
                <span className="font-display text-2xl font-extrabold text-slate-900 block tabular-nums">
                  60 Days
                </span>
                <span className="text-xs text-slate-500">Free replacement</span>
              </div>
            </div>
          </div>

          {/* Right Column: Sleek Midnight Storefront Spotlight Card with Gentle Ambient Levitation */}
          <div style={{ animationDelay: '180ms' }} className="lg:col-span-5 animate-hero-enter">
            <div className="animate-float-slow relative bg-[#0B1120] rounded-3xl p-6 sm:p-7 border border-slate-800 shadow-2xl shadow-slate-900/20 text-white space-y-5 overflow-hidden">
              {/* Subtle internal ambient emerald glow */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-20 -right-16 w-52 h-52 rounded-full bg-emerald-500/15 blur-3xl animate-orb-drift"
              />

              <div className="relative z-10 flex items-center justify-between pb-4 border-b border-slate-800">
                <div>
                  <span className="inline-flex items-center space-x-2 text-xs font-semibold text-emerald-400">
                    <span className="relative flex h-2 w-2">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                      <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-400" />
                    </span>
                    <span>In stock right now</span>
                  </span>
                  <h2 className="font-display text-lg font-bold text-white mt-0.5">
                    Most ordered packages
                  </h2>
                </div>
                <span className="font-mono text-xs font-semibold text-emerald-300 bg-emerald-500/10 border border-emerald-500/25 px-2.5 py-1 rounded-lg animate-pulse">
                  GOLF20 (-10% · $500+)
                </span>
              </div>

              <div className="relative z-10 space-y-3">
                {featuredItems.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onSelectProductById(item.id)}
                    className="w-full p-3.5 rounded-2xl bg-slate-900/90 hover:bg-slate-800/90 border border-slate-800 hover:border-emerald-500/40 hover:translate-x-1 transition-all duration-200 flex items-center justify-between gap-3 text-left group cursor-pointer"
                  >
                    <div className="flex items-center space-x-3.5 min-w-0">
                      <div className="w-11 h-11 rounded-xl bg-white p-1.5 flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105">
                        <img
                          src={getProductLogoUrl(item.id, item.name)}
                          alt={item.name}
                          width={44}
                          height={44}
                          loading="eager"
                          decoding="sync"
                          className="w-full h-full object-contain"
                        />
                      </div>
                      <div className="min-w-0">
                        <span className="text-sm font-bold text-white group-hover:text-emerald-300 transition-colors block truncate">
                          {item.name}
                        </span>
                        <span className="text-xs text-slate-400 block truncate mt-0.5">
                          {item.meta}
                        </span>
                        <div className="flex items-center space-x-1 mt-1 text-[11px] text-slate-400">
                          <Star className="w-3 h-3 text-amber-400 fill-amber-400" />
                          <span className="font-semibold text-slate-200 tabular-nums">{item.rating}</span>
                          <span>({item.reviews})</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center space-x-2 shrink-0">
                      <span className="font-mono text-sm font-bold text-emerald-400 tabular-nums">
                        {item.price}
                      </span>
                      <ArrowUpRight className="w-4 h-4 text-slate-500 group-hover:text-emerald-400 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" />
                    </div>
                  </button>
                ))}
              </div>

              <div className="relative z-10 pt-3 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
                <span className="inline-flex items-center space-x-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Crypto, Skrill &amp; Bank Wire</span>
                </span>
                <span className="inline-flex items-center space-x-1.5">
                  <Clock className="w-3.5 h-3.5 text-emerald-400" />
                  <span>WhatsApp &amp; Telegram desk</span>
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
