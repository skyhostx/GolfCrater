import React from 'react';
import { AppRoute } from '../utils/navigation';
import { SEO } from '../components/SEO';
import { Check, ArrowRight } from 'lucide-react';

interface PricingPageProps {
  onNavigate: (route: AppRoute) => void;
}

export const PricingPage: React.FC<PricingPageProps> = ({ onNavigate }) => {
  const handleLinkClick = (e: React.MouseEvent<HTMLAnchorElement>, route: AppRoute) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    onNavigate(route);
  };

  const pricingTiers = [
    {
      category: 'Reviews',
      title: 'Google & Trustpilot Reviews',
      startingPrice: '19',
      features: [
        'Localized reviewer profiles',
        'Gradual drip pacing (1–3 per day)',
        'Custom wording or talking points',
        '60-day replacement cover',
        'US, UK, CA, AU, and EU targeting',
      ],
      linkText: 'Order Reviews',
      route: { page: 'category' as const, category: 'Reviews' },
      featured: true,
    },
    {
      category: 'Bank Accounts',
      title: 'Verified Business & Merchant',
      startingPrice: '120',
      features: [
        'Cash App, PayPal, Stripe, Wise, Payoneer',
        'Routing and account details included',
        'Virtual card linked where applicable',
        'Original recovery email transfer',
        'Clean IP and browser login notes',
      ],
      linkText: 'Browse Bank Accounts',
      route: { page: 'category' as const, category: 'Bank Account' },
      featured: false,
    },
    {
      category: 'Crypto Exchanges',
      title: 'Verified Exchange Profiles',
      startingPrice: '110',
      features: [
        'Binance, Coinbase, Kraken, MoonPay',
        'Higher daily deposit and withdrawal limits',
        'Primary email and 2FA reset handover',
        'Document archive supplied on request',
        'Fresh or aged options available',
      ],
      linkText: 'Browse Crypto',
      route: { page: 'category' as const, category: 'Crypto Account' },
      featured: false,
    },
    {
      category: 'Email & SMTP',
      title: 'Aged Gmail & SMTP Relays',
      startingPrice: '15',
      features: [
        'Phone-verified aged Gmail batches',
        'Mailgun and Brevo SMTP setups',
        'DNS & SPF/DKIM setup notes',
        'Warmed sending reputation',
        '60-day replacement cover',
      ],
      linkText: 'Browse Email',
      route: { page: 'category' as const, category: 'Email Service' },
      featured: false,
    },
  ];

  return (
    <div className="bg-slate-50 min-h-screen">
      <SEO
        title="Pricing & Starting Rates | GolfCrater"
        description="Compare upfront starting rates across GolfCrater departments: reviews, bank accounts, crypto exchanges, and email relays."
        canonicalUrl="/pricing"
        breadcrumbs={[
          { name: 'Home', url: '/' },
          { name: 'Pricing', url: '/pricing' },
        ]}
      />

      {/* Header */}
      <section className="bg-[#0B1120] text-white border-b border-slate-800 py-14 sm:py-20">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-400 block">
              Upfront Pricing
            </span>
            <h1 className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight">
              Clear pricing, zero setup fees.
            </h1>
            <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
              Every package includes pre-handover checks and 60-day replacement cover. Orders from $51 to $500 receive up to 3% automatic savings, and orders over $500 unlock 10% off with code{' '}
              <span className="font-mono font-bold text-emerald-400">GOLF20</span>.
            </p>
          </div>
        </div>
      </section>

      {/* Pricing Cards */}
      <section className="py-14 sm:py-18 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {pricingTiers.map((tier) => (
            <div
              key={tier.title}
              className={`rounded-2xl p-6 border flex flex-col justify-between bg-white transition-all ${
                tier.featured
                  ? 'border-emerald-500 shadow-lg shadow-emerald-600/10 ring-1 ring-emerald-500/20'
                  : 'border-slate-200 shadow-xs hover:shadow-md'
              }`}
            >
              <div>
                <div className="flex items-center justify-between text-xs mb-2">
                  <span className="font-bold text-slate-500">{tier.category}</span>
                  {tier.featured && (
                    <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md">
                      Popular
                    </span>
                  )}
                </div>
                <h2 className="font-display text-lg font-bold text-slate-900 mb-4">
                  {tier.title}
                </h2>

                <div className="flex items-baseline space-x-1.5 mb-6 pb-5 border-b border-slate-100">
                  <span className="text-xs text-slate-500">From</span>
                  <span className="font-mono text-3xl font-extrabold text-slate-900 tabular-nums">
                    ${tier.startingPrice}
                  </span>
                </div>

                <ul className="space-y-2.5 mb-8">
                  {tier.features.map((feat, idx) => (
                    <li key={idx} className="flex items-start text-xs text-slate-600 space-x-2">
                      <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <a
                href={`/category/${tier.route.category === 'Reviews' ? 'reviews' : tier.route.category.toLowerCase().replace(' ', '-')}`}
                onClick={(e) => handleLinkClick(e, tier.route)}
                className={`w-full py-2.5 rounded-xl font-bold text-xs text-center transition-colors inline-flex items-center justify-center space-x-2 ${
                  tier.featured
                    ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs'
                    : 'bg-[#0B1120] hover:bg-emerald-600 text-white'
                }`}
              >
                <span>{tier.linkText}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </a>
            </div>
          ))}
        </div>

        {/* Accepted Payments */}
        <div className="mt-14 bg-white rounded-2xl p-8 border border-slate-200 shadow-2xs">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="max-w-md space-y-1.5">
              <h3 className="font-display text-xl font-bold text-slate-900">
                Accepted payment methods
              </h3>
              <p className="text-xs sm:text-sm text-slate-600">
                Pay securely via crypto, Skrill, or international bank transfer with zero hidden markups.
              </p>
            </div>
            <div className="flex flex-wrap gap-2 text-xs font-mono font-semibold text-slate-700">
              {['BSC (BNB)', 'TRX', 'ETH', 'SOL', 'BTC', 'LTC', 'DOGE', 'Skrill', 'SWIFT / ACH'].map((rail) => (
                <span key={rail} className="px-3 py-1.5 bg-slate-50 rounded-xl border border-slate-200">
                  {rail}
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
