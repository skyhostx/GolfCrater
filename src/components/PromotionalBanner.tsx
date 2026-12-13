import React, { useState } from 'react';
import { Copy, Check, ArrowRight, Tag } from 'lucide-react';
import { ScrollReveal } from './ScrollReveal';

interface PromotionalBannerProps {
  onViewDeals: () => void;
}

export const PromotionalBanner: React.FC<PromotionalBannerProps> = ({ onViewDeals }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText('GOLF20');
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <section className="py-16 sm:py-20 bg-slate-50 border-b border-slate-200/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <ScrollReveal variant="zoom">
          <div className="bg-[#0B1120] rounded-3xl border border-slate-800 p-8 sm:p-12 lg:p-14 shadow-2xl shadow-slate-900/15 overflow-hidden relative">
            {/* Ambient drifting midnight aurora glows */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-24 -left-16 w-72 h-72 rounded-full bg-emerald-500/20 blur-3xl animate-orb-drift"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-24 -right-12 w-80 h-80 rounded-full bg-teal-400/15 blur-3xl animate-orb-drift-reverse"
            />

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center relative z-10">
              <div className="lg:col-span-7 space-y-4 text-white">
                <div className="inline-flex items-center space-x-2 text-xs font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/25 px-3 py-1 rounded-lg">
                  <Tag className="w-3.5 h-3.5" />
                  <span>Volume Offer · 10% Off Orders Over $500</span>
                </div>

                <h2 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight leading-tight">
                  Save 10% on orders over $500 with code GOLF20.
                </h2>

                <p className="text-sm sm:text-base text-slate-300 max-w-xl leading-relaxed">
                  Orders from $51 to $500 automatically receive up to 3% off at checkout. Spend over $500 and apply code GOLF20 to unlock a full 10% discount across every verified account, review package, and SMTP relay.
                </p>

                <div className="pt-2 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={onViewDeals}
                    className="btn-sheen group inline-flex items-center space-x-2 px-6 py-3.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm hover:-translate-y-0.5 transition-all cursor-pointer shadow-lg shadow-emerald-500/20"
                  >
                    <span>Shop &amp; Save up to 10%</span>
                    <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" />
                  </button>
                </div>
              </div>

              <div className="lg:col-span-5">
                <div className="animate-float-subtle bg-slate-900/90 border border-slate-800 hover:border-emerald-500/40 transition-colors rounded-2xl p-6 space-y-4 shadow-xl">
                  <span className="text-xs font-semibold text-slate-400 block">
                    Promo code for orders over $500
                  </span>
                  <div className="flex items-center justify-between gap-3 bg-[#0B1120] border border-emerald-500/30 rounded-xl px-4 py-3">
                    <span className="font-mono text-2xl font-bold tracking-widest text-emerald-400">
                      GOLF20
                    </span>
                    <button
                      type="button"
                      onClick={handleCopy}
                      className="inline-flex items-center space-x-1.5 px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-emerald-600 text-white text-xs font-bold transition-colors cursor-pointer"
                    >
                      {copied ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-300" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>Copy code</span>
                        </>
                      )}
                    </button>
                  </div>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    Valid on orders over $500 (10% off). Orders between $51 and $500 receive up to 3% automatic savings with Crypto, Skrill, or Bank Transfer.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </ScrollReveal>
      </div>
    </section>
  );
};
