import React from 'react';
import { AppRoute, categoryToSlug } from '../utils/navigation';
import { SEO } from '../components/SEO';
import { CATEGORIES, PRODUCTS } from '../data/products';
import { ArrowRight } from 'lucide-react';

interface ServicesPageProps {
  onNavigate: (route: AppRoute) => void;
}

export const ServicesPage: React.FC<ServicesPageProps> = ({ onNavigate }) => {
  const handleLinkClick = (e: React.MouseEvent<HTMLAnchorElement>, route: AppRoute) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    onNavigate(route);
  };

  return (
    <div className="bg-slate-50 min-h-screen">
      <SEO
        title="Departments & Services | GolfCrater"
        description="Browse GolfCrater departments: review packages, verified banking accounts, crypto exchange profiles, social accounts, and email relays."
        canonicalUrl="/services"
        breadcrumbs={[
          { name: 'Home', url: '/' },
          { name: 'Services', url: '/services' },
        ]}
      />

      {/* Header */}
      <section className="bg-[#0B1120] text-white border-b border-slate-800 py-14 sm:py-20">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-4">
          <span className="text-xs font-bold uppercase tracking-wider text-emerald-400 block">
            Services Overview
          </span>
          <h1 className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight max-w-3xl">
            Every department we supply and support.
          </h1>
          <p className="text-sm sm:text-base text-slate-300 max-w-2xl leading-relaxed">
            Each listing is checked before handover and backed by a 60-day replacement policy. Pick a department below to compare options and rates.
          </p>
        </div>
      </section>

      {/* Categories Grid */}
      <section className="py-14 sm:py-18 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {CATEGORIES.map((cat, idx) => {
            const catProducts = PRODUCTS.filter((p) => p.category === cat.name);
            const slug = categoryToSlug(cat.name);

            return (
              <div
                key={cat.name}
                className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs hover:shadow-lg transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-4 text-xs">
                    <span className="font-mono font-bold text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-lg">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <span className="font-semibold text-slate-500 tabular-nums">
                      {catProducts.length} listings
                    </span>
                  </div>

                  <h2 className="font-display text-xl font-bold text-slate-900 mb-2">
                    {cat.name}
                  </h2>

                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed mb-6">
                    {cat.description}
                  </p>

                  {catProducts.length > 0 && (
                    <div className="space-y-1.5 mb-6 pt-4 border-t border-slate-100">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block mb-2">
                        Popular packages
                      </span>
                      {catProducts.slice(0, 3).map((prod) => (
                        <a
                          key={prod.id}
                          href={`/product/${prod.id}`}
                          onClick={(e) => handleLinkClick(e, { page: 'product', productId: prod.id })}
                          className="flex items-center justify-between text-xs py-1.5 px-2.5 rounded-xl bg-slate-50 hover:bg-emerald-50 text-slate-800 hover:text-emerald-700 transition-colors"
                        >
                          <span className="font-semibold truncate mr-2">{prod.name}</span>
                          <span className="font-mono font-bold text-emerald-600 shrink-0 tabular-nums">
                            ${prod.startingPrice}
                          </span>
                        </a>
                      ))}
                    </div>
                  )}
                </div>

                <a
                  href={`/category/${slug}`}
                  onClick={(e) => handleLinkClick(e, { page: 'category', category: cat.name })}
                  className="inline-flex items-center justify-center space-x-2 w-full py-2.5 rounded-xl bg-[#0B1120] hover:bg-emerald-600 text-white font-bold text-xs transition-colors"
                >
                  <span>Explore {cat.name}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </a>
              </div>
            );
          })}
        </div>
      </section>

      {/* Fulfillment Steps */}
      <section className="py-16 bg-white border-t border-slate-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mb-10 max-w-xl">
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              How every order moves from checkout to handover
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-5">
            {[
              { step: '01', title: 'Select package', body: 'Pick the tier, country, or volume that fits your workflow.' },
              { step: '02', title: 'Complete payment', body: 'Pay via Crypto (BSC, TRX, ETH, SOL, BTC, LTC, DOGE), Skrill, or wire.' },
              { step: '03', title: 'Final checks', body: 'We confirm login access, recovery email, or review drip schedule.' },
              { step: '04', title: 'Direct handover', body: 'Receive credentials via email or WhatsApp with 60-day cover.' },
            ].map((item) => (
              <div key={item.step} className="p-6 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2">
                <span className="font-mono text-xs text-emerald-600 font-bold block">
                  STEP {item.step}
                </span>
                <h3 className="font-display font-bold text-slate-900 text-sm">{item.title}</h3>
                <p className="text-xs text-slate-600 leading-relaxed">{item.body}</p>
              </div>
            ))}
          </div>

          <div className="mt-10 flex flex-wrap gap-3">
            <a
              href="/pricing"
              onClick={(e) => handleLinkClick(e, { page: 'pricing' })}
              className="px-6 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm transition-colors shadow-xs"
            >
              Compare Pricing
            </a>
            <a
              href="/shop"
              onClick={(e) => handleLinkClick(e, { page: 'shop' })}
              className="px-6 py-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-sm transition-colors"
            >
              Browse Full Catalog
            </a>
          </div>
        </div>
      </section>
    </div>
  );
};
