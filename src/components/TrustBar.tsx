import React from 'react';
import { ShieldCheck, Zap, Lock, Headphones } from 'lucide-react';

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

  return (
    <section id="trust-bar" className="bg-slate-50 border-b border-slate-200/80 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {commitments.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="bg-white rounded-2xl border border-slate-200/80 p-4 flex items-start space-x-3.5 shadow-2xs"
              >
                <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-100 text-emerald-600 flex items-center justify-center shrink-0">
                  <Icon className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-display text-sm font-bold text-slate-900">{item.title}</h3>
                  <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">{item.body}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
