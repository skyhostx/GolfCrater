import React from 'react';
import {
  ShieldCheck,
  Landmark,
  Coins,
  Star,
  Smartphone,
  Mail,
  Layers,
  ArrowUpRight,
} from 'lucide-react';
import { routeToPath } from '../utils/navigation';
import { ScrollReveal } from './ScrollReveal';

interface CategoryGridProps {
  onSelectCategory: (category: string) => void;
  activeCategory: string;
}

export const CategoryGrid: React.FC<CategoryGridProps> = ({
  onSelectCategory,
  activeCategory,
}) => {
  const categories = [
    {
      name: 'Account',
      label: 'Business Accounts',
      icon: ShieldCheck,
      description: 'Verified PayPal, Stripe, Wise, Payoneer, and payment accounts.',
    },
    {
      name: 'Bank Account',
      label: 'Bank Accounts',
      icon: Landmark,
      description: 'Verified checking, savings, and business banking profiles.',
    },
    {
      name: 'Crypto Account',
      label: 'Crypto Exchanges',
      icon: Coins,
      description: 'Verified Binance, Coinbase, Kraken, and exchange profiles.',
    },
    {
      name: 'Reviews Service',
      label: 'Reviews Service',
      icon: Star,
      description: 'Gradual drip reviews for Google, Trustpilot, Yelp, and G2.',
    },
    {
      name: 'SMM Account',
      label: 'Social Media',
      icon: Smartphone,
      description: 'Aged creator and business accounts with organic history.',
    },
    {
      name: 'Email Service',
      label: 'Email & SMTP',
      icon: Mail,
      description: 'Aged PVA Gmail batches and pre-warmed SMTP relays.',
    },
    {
      name: 'Other',
      label: 'Tools & Add-ons',
      icon: Layers,
      description: 'Cloud accounts, verification add-ons, and custom kits.',
    },
    {
      name: 'All',
      label: 'Full Catalog',
      icon: ArrowUpRight,
      description: 'Browse every verified service and account in one place.',
    },
  ];

  return (
    <section id="categories" className="py-16 sm:py-20 bg-white border-b border-slate-200/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <ScrollReveal variant="up">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
            <div className="space-y-2 max-w-2xl">
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-600">
                Browse by department
              </span>
              <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
                Shop verified categories
              </h2>
            </div>
            <p className="text-sm text-slate-500 max-w-sm">
              Pick a department below to compare available packages, specs, and delivery times.
            </p>
          </div>
        </ScrollReveal>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {categories.map((cat, idx) => {
            const Icon = cat.icon;
            const isActive = activeCategory === cat.name;
            const href =
              cat.name === 'All'
                ? routeToPath({ page: 'shop' })
                : routeToPath({ page: 'category', category: cat.name });

            return (
              <ScrollReveal key={cat.name} variant="up" delay={(idx % 4) * 65} className="h-full">
                <a
                  href={href}
                  onClick={(e) => {
                    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
                    e.preventDefault();
                    onSelectCategory(cat.name);
                  }}
                  className={`h-full group p-5 rounded-2xl border transition-all duration-200 flex flex-col justify-between text-left ${
                    isActive
                      ? 'bg-emerald-50/60 border-emerald-500 shadow-sm'
                      : 'bg-slate-50/70 hover:bg-white border-slate-200/80 hover:border-emerald-300 hover:shadow-lg hover:shadow-slate-900/5 hover:-translate-y-1'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between mb-4">
                      <div
                        className={`w-10 h-10 rounded-xl flex items-center justify-center border transition-all duration-200 group-hover:scale-105 ${
                          isActive
                            ? 'bg-emerald-600 text-white border-emerald-600'
                            : 'bg-white text-emerald-600 border-slate-200 group-hover:bg-emerald-600 group-hover:text-white group-hover:border-emerald-600'
                        }`}
                      >
                        <Icon className="w-5 h-5" />
                      </div>
                      <ArrowUpRight className="w-4 h-4 text-slate-400 group-hover:text-emerald-600 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" />
                    </div>

                    <h3 className="font-display text-base font-bold text-slate-900 group-hover:text-emerald-700 transition-colors">
                      {cat.label}
                    </h3>
                    <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
                      {cat.description}
                    </p>
                  </div>

                  <span className="text-xs font-semibold text-emerald-600 mt-4 inline-flex items-center">
                    Explore department →
                  </span>
                </a>
              </ScrollReveal>
            );
          })}
        </div>
      </div>
    </section>
  );
};
