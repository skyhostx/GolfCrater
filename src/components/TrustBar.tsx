import React from 'react';
import { ShieldCheck, Zap, Lock, Headphones, CheckCircle2 } from 'lucide-react';
import { ScrollReveal } from './ScrollReveal';

export const TrustBar: React.FC = () => {
  const commitments = [
    {
      icon: ShieldCheck,
      title: 'Pre-Checked Accounts',
      body: 'Every login and recovery email is verified before dispatch.',
    },
    {
      icon: Zap,
      title: '1–3 Hour Handover',
      body: 'Fast delivery via Email, Telegram, or WhatsApp.',
    },
    {
      icon: Lock,
      title: '60-Day Replacement',
      body: 'Free replacement if anything drops or fails verification.',
    },
    {
      icon: Headphones,
      title: 'Direct Support Desk',
      body: 'Real replies on Telegram and WhatsApp when you need help.',
    },
  ];

  const tickerItems = [
    'Google Business Reviews · Active',
    'Verified Binance KYC · In Stock',
    'Wise Business Multi-Currency',
    'Verified Stripe & PayPal Accounts',
    'Trustpilot & Yelp Drip Campaigns',
    'Aged PVA Gmail & Warmed SMTP',
    '60-Day Free Replacement Cover',
    'WhatsApp & Telegram Live Desk',
  ];

  return (
    <section id="trust-bar" className="bg-slate-50 border-b border-slate-200/80 overflow-hidden">
      {/* Continuous ambient marquee strip (runs smoothly even without scrolling; pauses on hover) */}
      <div className="bg-[#0B1120] border-b border-slate-800 py-2.5 overflow-hidden select-none">
        <div className="animate-marquee flex items-center gap-8 text-xs font-medium text-slate-300">
          {[...tickerItems, ...tickerItems].map((label, idx) => (
            <span key={idx} className="inline-flex items-center space-x-2 whitespace-nowrap">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span>{label}</span>
              <span className="text-slate-700 pl-6" aria-hidden="true">
                •
              </span>
            </span>
          ))}
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {commitments.map((item, idx) => {
            const Icon = item.icon;
            return (
              <ScrollReveal key={item.title} variant="up" delay={idx * 75} className="h-full">
                <div className="h-full group bg-white rounded-2xl border border-slate-200/80 hover:border-emerald-300/80 hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 p-4 flex items-start space-x-3.5 shadow-2xs">
                  <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-100 text-emerald-600 group-hover:bg-emerald-600 group-hover:text-white group-hover:scale-105 transition-all duration-200 flex items-center justify-center shrink-0">
                    <Icon className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-display text-sm font-bold text-slate-900">{item.title}</h3>
                    <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">{item.body}</p>
                  </div>
                </div>
              </ScrollReveal>
            );
          })}
        </div>
      </div>
    </section>
  );
};
