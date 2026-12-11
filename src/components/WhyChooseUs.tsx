import React from 'react';
import { ShieldCheck, Globe, KeyRound, Clock, RefreshCw, CreditCard } from 'lucide-react';

export const WhyChooseUs: React.FC = () => {
  const standards = [
    {
      icon: ShieldCheck,
      title: 'Verified before dispatch',
      description:
        'Every login, recovery email, and verification status is tested by hand before files leave our desk.',
    },
    {
      icon: RefreshCw,
      title: '60-day replacement cover',
      description:
        'If a review drops or an account runs into a verification lock within 60 days, we replace it free.',
    },
    {
      icon: KeyRound,
      title: 'Full ownership handover',
      description:
        'You receive the primary login, original recovery mailbox, and backup details—never shared credentials.',
    },
    {
      icon: Globe,
      title: 'Clean region matching',
      description:
        'Accounts are warmed on residential IPs matching the registration country, with clear login tips included.',
    },
    {
      icon: Clock,
      title: 'Fast human support',
      description:
        'Reach the fulfillment team directly on Telegram or WhatsApp instead of waiting on ticket bots.',
    },
    {
      icon: CreditCard,
      title: 'Flexible global payments',
      description:
        'Pay with USDT/BSC, TRX, ETH, SOL, BTC, LTC, DOGE, Skrill, or international bank wire.',
    },
  ];

  return (
    <section id="why-choose-us" className="py-16 sm:py-24 bg-white border-b border-slate-200/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl mb-12 space-y-2">
          <span className="text-xs font-bold uppercase tracking-wider text-emerald-600">
            Why GolfCrater
          </span>
          <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
            Built for teams that rely on clean accounts
          </h2>
          <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
            No resold scraps or vanished brokers—every order is checked, documented, and supported after handover.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {standards.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="p-6 rounded-2xl bg-slate-50/70 hover:bg-white border border-slate-200/80 hover:border-emerald-300/80 hover:shadow-lg hover:shadow-slate-900/5 transition-all space-y-3"
              >
                <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-100 text-emerald-600 flex items-center justify-center">
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="font-display text-base font-bold text-slate-900">{item.title}</h3>
                <p className="text-sm text-slate-600 leading-relaxed">{item.description}</p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
