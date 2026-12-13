import React, { useState } from 'react';
import { Check, ArrowRight, Mail } from 'lucide-react';
import { sendNewsletterNotification } from '../utils/emailNotifications';
import { ScrollReveal } from './ScrollReveal';

export const Newsletter: React.FC = () => {
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !email.includes('@') || submitting) return;
    setSubmitting(true);
    try {
      await sendNewsletterNotification(email.trim());
    } finally {
      setSubmitting(false);
      setSubscribed(true);
      setEmail('');
    }
  };

  return (
    <section id="newsletter" className="py-16 sm:py-20 bg-slate-50 border-b border-slate-200/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <ScrollReveal variant="zoom">
          <div className="bg-white rounded-3xl border border-slate-200/80 p-8 sm:p-10 shadow-xs hover:shadow-md transition-shadow grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-6 space-y-2">
              <span className="inline-flex items-center space-x-1.5 text-xs font-bold uppercase tracking-wider text-emerald-600">
                <Mail className="w-3.5 h-3.5" />
                <span>Restock Alerts</span>
              </span>
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                Get notified when aged inventory restocks
              </h2>
              <p className="text-sm text-slate-600 max-w-lg">
                Receive occasional restock updates and bulk rate announcements. Unsubscribe anytime.
              </p>
            </div>

            <div className="lg:col-span-6 lg:flex lg:justify-end">
              {subscribed ? (
                <div className="animate-faq-reveal inline-flex items-center space-x-2.5 bg-emerald-50 border border-emerald-200 text-emerald-900 px-5 py-3.5 rounded-xl text-sm font-medium">
                  <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>
                    You&rsquo;re subscribed! Use code <strong className="font-mono font-bold">GOLF20</strong> for 10% off orders over $500.
                  </span>
                </div>
              ) : (
                <form onSubmit={handleSubscribe} className="w-full max-w-md flex flex-col sm:flex-row gap-2.5">
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@company.com"
                    className="flex-1 px-4 py-3 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 placeholder-slate-400 text-sm focus:border-emerald-500 focus:bg-white focus:outline-hidden"
                  />
                  <button
                    type="submit"
                    disabled={submitting}
                    className="btn-sheen group px-6 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-bold text-sm transition-colors cursor-pointer inline-flex items-center justify-center space-x-2 shrink-0 shadow-xs"
                  >
                    <span>{submitting ? 'Joining...' : 'Subscribe'}</span>
                    <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" />
                  </button>
                </form>
              )}
            </div>
          </div>
        </ScrollReveal>
      </div>
    </section>
  );
};
