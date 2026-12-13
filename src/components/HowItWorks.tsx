import React from 'react';
import { ArrowRight, PackageCheck, CreditCard, Send } from 'lucide-react';
import { ScrollReveal } from './ScrollReveal';

interface HowItWorksProps {
  onExploreClick: () => void;
}

export const HowItWorks: React.FC<HowItWorksProps> = ({ onExploreClick }) => {
  const steps = [
    {
      num: '01',
      icon: PackageCheck,
      title: 'Pick your package',
      description:
        'Select the account tier, region, or review volume you need and leave any setup notes before checkout.',
    },
    {
      num: '02',
      icon: CreditCard,
      title: 'Pay securely',
      description:
        'Complete checkout via Crypto (BSC, TRX, ETH, SOL, BTC, LTC, DOGE), Skrill, or SWIFT/ACH bank wire.',
    },
    {
      num: '03',
      icon: Send,
      title: 'Receive verified handover',
      description:
        'We run final checks and send full login & recovery details to your email or directly on WhatsApp.',
    },
  ];

  return (
    <section id="how-it-works" className="py-16 sm:py-24 bg-white border-b border-slate-200/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <ScrollReveal variant="up">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-12">
            <div className="space-y-2 max-w-xl">
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-600">
                How it works
              </span>
              <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
                Three steps from checkout to delivery
              </h2>
            </div>
            <button
              type="button"
              onClick={onExploreClick}
              className="group inline-flex items-center space-x-1.5 text-sm font-bold text-emerald-600 hover:text-emerald-700 cursor-pointer self-start md:self-auto"
            >
              <span>Browse catalog</span>
              <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" />
            </button>
          </div>
        </ScrollReveal>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {steps.map((step, idx) => {
            const Icon = step.icon;
            return (
              <ScrollReveal key={step.num} variant="up" delay={idx * 110} className="h-full">
                <div className="h-full group bg-slate-50/70 rounded-2xl border border-slate-200/80 p-7 space-y-4 hover:bg-white hover:border-emerald-300/80 hover:shadow-lg hover:shadow-slate-900/5 hover:-translate-y-1 transition-all duration-200">
                  <div className="flex items-center justify-between">
                    <div className="w-11 h-11 rounded-xl bg-emerald-600 text-white flex items-center justify-center shadow-sm shadow-emerald-600/20 group-hover:scale-110 group-hover:rotate-3 transition-transform duration-200">
                      <Icon className="w-5 h-5" />
                    </div>
                    <span className="font-mono text-xs font-bold text-slate-400 group-hover:text-emerald-600 transition-colors">
                      STEP {step.num}
                    </span>
                  </div>
                  <h3 className="font-display text-lg font-bold text-slate-900">{step.title}</h3>
                  <p className="text-sm text-slate-600 leading-relaxed">{step.description}</p>
                </div>
              </ScrollReveal>
            );
          })}
        </div>
      </div>
    </section>
  );
};
