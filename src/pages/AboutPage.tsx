import React from 'react';
import { AppRoute } from '../utils/navigation';
import { SEO } from '../components/SEO';
import { ArrowRight, ShieldCheck, RefreshCw, Globe, CreditCard } from 'lucide-react';

interface AboutPageProps {
  onNavigate: (route: AppRoute) => void;
}

export const AboutPage: React.FC<AboutPageProps> = ({ onNavigate }) => {
  const handleLinkClick = (e: React.MouseEvent<HTMLAnchorElement>, route: AppRoute) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    onNavigate(route);
  };

  const pillars = [
    {
      icon: ShieldCheck,
      title: 'Checked before dispatch',
      body: 'Every login, recovery mailbox, and verification status is confirmed before we send files to your inbox or WhatsApp.',
    },
    {
      icon: RefreshCw,
      title: '60-day replacement cover',
      body: 'If an account fails verification or a review drops within 60 days, share your Order ID and we issue a free replacement.',
    },
    {
      icon: Globe,
      title: 'Clean region matching',
      body: 'Profiles are set up on clean residential IPs matching the registration country, along with practical login notes.',
    },
    {
      icon: CreditCard,
      title: 'Direct multi-rail checkout',
      body: 'Pay via USDT, BTC, ETH, SOL, LTC, DOGE, Skrill, or SWIFT/ACH wire with clear totals and no hidden fees.',
    },
  ];

  return (
    <div className="bg-slate-50 min-h-screen">
      <SEO
        title="About GolfCrater | Business Accounts & Review Fulfillment"
        description="Learn how GolfCrater prepares, checks, and hands over business accounts, aged profiles, and review packages with a 60-day replacement policy."
        canonicalUrl="/about"
        breadcrumbs={[
          { name: 'Home', url: '/' },
          { name: 'About', url: '/about' },
        ]}
      />

      {/* Header */}
      <section className="bg-[#0B1120] text-white border-b border-slate-800 py-14 sm:py-20">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-4">
          <span className="text-xs font-bold uppercase tracking-wider text-emerald-400 block">
            About GolfCrater
          </span>
          <h1 className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight leading-tight max-w-3xl">
            Reliable sourcing for teams that depend on clean accounts.
          </h1>
          <p className="text-sm sm:text-base text-slate-300 max-w-2xl leading-relaxed">
            GolfCrater started as a fulfillment desk for agencies and media buyers tired of broken accounts. Today we supply verified banking, crypto exchange profiles, email senders, and review services to buyers worldwide.
          </p>
        </div>
      </section>

      {/* Mission & Principles */}
      <section className="py-16 sm:py-20 bg-white border-b border-slate-200">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
            <div className="lg:col-span-5 space-y-4">
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                How we work
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed">
                Every account is checked before dispatch, paired with its original recovery email, and logged under a single order number.
              </p>
              <p className="text-sm text-slate-600 leading-relaxed">
                Our Telegram and WhatsApp desk is staffed by the same people who prepare handovers—so you get a direct answer whenever you ask about regions, proxies, or drip schedules.
              </p>

              <div className="pt-3 flex flex-wrap gap-3">
                <a
                  href="/shop"
                  onClick={(e) => handleLinkClick(e, { page: 'shop' })}
                  className="inline-flex items-center space-x-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm transition-colors shadow-xs"
                >
                  <span>Browse Marketplace</span>
                  <ArrowRight className="w-4 h-4" />
                </a>
                <a
                  href="/contact"
                  onClick={(e) => handleLinkClick(e, { page: 'contact' })}
                  className="inline-flex items-center px-5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-800 font-bold text-sm transition-colors"
                >
                  Contact Desk
                </a>
              </div>
            </div>

            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
              {pillars.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.title}
                    className="p-5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2.5"
                  >
                    <div className="w-9 h-9 rounded-xl bg-emerald-50 border border-emerald-100 text-emerald-600 flex items-center justify-center">
                      <Icon className="w-4 h-4" />
                    </div>
                    <h3 className="font-display text-sm font-bold text-slate-900">{item.title}</h3>
                    <p className="text-xs text-slate-600 leading-relaxed">{item.body}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Agency Callout */}
      <section className="py-14">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-[#0B1120] text-white rounded-3xl border border-slate-800 p-8 sm:p-10 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
            <div className="space-y-1.5 max-w-xl">
              <h2 className="font-display text-2xl font-extrabold">
                Ordering for an agency or team?
              </h2>
              <p className="text-sm text-slate-300 leading-relaxed">
                Tell us your monthly volume, target countries, and handover schedule. We quote custom batches directly.
              </p>
            </div>
            <a
              href="/contact"
              onClick={(e) => handleLinkClick(e, { page: 'contact' })}
              className="px-6 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-sm whitespace-nowrap transition-colors"
            >
              Message Our Desk
            </a>
          </div>
        </div>
      </section>
    </div>
  );
};
