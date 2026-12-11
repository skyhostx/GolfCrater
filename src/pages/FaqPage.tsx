import React, { useState } from 'react';
import { AppRoute } from '../utils/navigation';
import { SEO } from '../components/SEO';
import { Plus, Minus } from 'lucide-react';

interface FaqPageProps {
  onNavigate: (route: AppRoute) => void;
}

export const FaqPage: React.FC<FaqPageProps> = ({ onNavigate }) => {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  const handleLinkClick = (e: React.MouseEvent<HTMLAnchorElement>, route: AppRoute) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    onNavigate(route);
  };

  const faqs = [
    {
      q: 'How quickly are orders delivered?',
      a: 'Most digital accounts, aged Gmail batches, and pre-warmed SMTP logins are handed over within 1 to 3 hours of payment confirmation. Review packages are drip-fed at 1 to 3 reviews per day so they look natural on the listing.',
      category: 'Delivery',
    },
    {
      q: 'Which payment methods can I use?',
      a: 'We accept cryptocurrency (BSC/BNB, TRX, ETH, SOL, BTC, LTC, and DOGE), Skrill (onlinespay247@gmail.com), and bank transfer (UK SWIFT IBAN and US ACH).',
      category: 'Payments',
    },
    {
      q: 'What does the 60-day replacement cover include?',
      a: 'Every account and review package carries 60-day replacement cover. If a review drops or an account runs into an issue despite following our login notes, message our desk with your Order ID and we replace it at no extra cost.',
      category: 'Warranty',
    },
    {
      q: 'How do I check my order status?',
      a: 'Open the Track Order page and enter your Order ID (for example, GC-92841) or checkout email to see current fulfillment progress.',
      category: 'Orders',
    },
    {
      q: 'Do banking and crypto accounts come with full access?',
      a: 'Yes. Banking accounts (Cash App, PayPal, Stripe, Wise, Payoneer, Revolut) and crypto exchange accounts (Binance, Coinbase, Kraken, MoonPay) are handed over with their registered email and recovery details.',
      category: 'Accounts',
    },
    {
      q: 'Can I pick the country or wording for reviews?',
      a: 'Yes. Leave your preferred country (US, UK, CA, AU, EU) and any custom talking points in the order notes box before checking out.',
      category: 'Reviews',
    },
    {
      q: 'What should I use when logging into a new account?',
      a: 'We include a short login note with every handover. Using a clean residential proxy matching the account region and a separate browser profile avoids unnecessary security checks.',
      category: 'Security',
    },
  ];

  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((f) => ({
      '@type': 'Question',
      name: f.q,
      acceptedAnswer: {
        '@type': 'Answer',
        text: f.a,
      },
    })),
  };

  return (
    <div className="bg-slate-50 min-h-screen">
      <SEO
        title="Frequently Asked Questions | GolfCrater"
        description="Answers to common questions about GolfCrater delivery times, accepted payment methods, account handovers, and 60-day replacement cover."
        canonicalUrl="/faq"
        breadcrumbs={[
          { name: 'Home', url: '/' },
          { name: 'FAQ', url: '/faq' },
        ]}
        jsonLd={faqSchema}
      />

      {/* Header */}
      <section className="bg-[#0B1120] text-white border-b border-slate-800 py-14 sm:py-20">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-3">
          <span className="text-xs font-bold uppercase tracking-wider text-emerald-400 block">
            Support &amp; Policies
          </span>
          <h1 className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight">
            Frequently asked questions
          </h1>
          <p className="text-sm sm:text-base text-slate-300 max-w-2xl leading-relaxed">
            Straight answers on payment methods, handover timing, login safety, and how our 60-day replacement cover works.
          </p>
        </div>
      </section>

      {/* Accordion */}
      <section className="py-14 sm:py-18 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="space-y-3">
          {faqs.map((faq, idx) => {
            const isOpen = openIdx === idx;
            return (
              <div
                key={idx}
                className={`rounded-2xl border transition-all overflow-hidden ${
                  isOpen
                    ? 'border-emerald-400 bg-emerald-50/30 shadow-xs'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <button
                  type="button"
                  onClick={() => setOpenIdx(isOpen ? null : idx)}
                  className="w-full text-left px-6 py-5 flex items-center justify-between gap-4 cursor-pointer"
                  aria-expanded={isOpen}
                >
                  <span className="font-display font-bold text-slate-900 text-sm sm:text-base pr-2">
                    {faq.q}
                  </span>
                  <span
                    className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
                      isOpen ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {isOpen ? <Minus className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                  </span>
                </button>

                {isOpen && (
                  <div className="px-6 pb-6 text-slate-600 text-sm leading-relaxed">
                    <p>{faq.a}</p>
                    <span className="inline-block mt-3 text-[11px] font-bold text-emerald-700 bg-emerald-100/70 px-2.5 py-0.5 rounded-md">
                      {faq.category}
                    </span>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Contact CTA */}
        <div className="mt-12 bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6 shadow-xs">
          <div>
            <h2 className="font-display text-xl font-extrabold text-slate-900">
              Still have a question?
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 mt-1">
              Message our desk on Telegram, WhatsApp, or email and we will reply directly.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <a
              href="/contact"
              onClick={(e) => handleLinkClick(e, { page: 'contact' })}
              className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs sm:text-sm transition-colors shadow-xs"
            >
              Contact Desk
            </a>
            <a
              href="/track-order"
              onClick={(e) => handleLinkClick(e, { page: 'track-order' })}
              className="px-5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs sm:text-sm transition-colors"
            >
              Track Order
            </a>
          </div>
        </div>
      </section>
    </div>
  );
};
