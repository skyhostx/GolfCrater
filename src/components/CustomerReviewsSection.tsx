import React from 'react';
import { CUSTOMER_REVIEWS } from '../data/products';
import { Star } from 'lucide-react';
import { ScrollReveal } from './ScrollReveal';

export const CustomerReviewsSection: React.FC = () => {
  return (
    <section id="reviews" className="py-16 sm:py-24 bg-slate-50 border-b border-slate-200/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <ScrollReveal variant="up">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-12">
            <div className="space-y-2 max-w-xl">
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-600">
                Verified Feedback
              </span>
              <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
                Trusted by agencies &amp; business buyers
              </h2>
            </div>

            <div className="inline-flex items-center space-x-2.5 bg-white border border-slate-200 px-4 py-2.5 rounded-xl shadow-2xs self-start md:self-auto">
              <div className="flex items-center text-amber-400">
                {[...Array(5)].map((_, i) => (
                  <Star key={i} className="w-4 h-4 fill-amber-400" />
                ))}
              </div>
              <span className="font-display text-sm font-extrabold text-slate-900 tabular-nums">4.9 / 5</span>
              <span className="text-xs text-slate-500">from 2,400+ orders</span>
            </div>
          </div>
        </ScrollReveal>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {CUSTOMER_REVIEWS.map((review, idx) => {
            const initials = review.name
              .split(' ')
              .map((w) => w[0])
              .join('')
              .slice(0, 2)
              .toUpperCase();

            return (
              <ScrollReveal key={review.id} variant="up" delay={(idx % 2) * 90} className="h-full">
                <figure className="h-full bg-white rounded-2xl border border-slate-200/80 hover:border-emerald-300/80 p-6 shadow-xs hover:shadow-lg hover:-translate-y-0.5 transition-all duration-200 flex flex-col justify-between space-y-5">
                  <div className="space-y-3.5">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center text-amber-400 space-x-0.5">
                        {[...Array(review.rating)].map((_, i) => (
                          <Star key={i} className="w-3.5 h-3.5 fill-amber-400" />
                        ))}
                      </div>
                      <span className="text-[11px] font-medium text-slate-400">{review.date}</span>
                    </div>

                    <blockquote className="text-sm text-slate-700 leading-relaxed">
                      “{review.comment}”
                    </blockquote>
                  </div>

                  <figcaption className="pt-4 border-t border-slate-100 flex items-center space-x-3">
                    <div className="w-9 h-9 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 font-display text-xs font-bold flex items-center justify-center shrink-0">
                      {initials}
                    </div>
                    <div className="min-w-0">
                      <span className="text-xs font-bold text-slate-900 block truncate">
                        {review.name}
                      </span>
                      <span className="text-[11px] text-slate-500 block truncate">
                        {review.country} · {review.productName}
                      </span>
                    </div>
                  </figcaption>
                </figure>
              </ScrollReveal>
            );
          })}
        </div>
      </div>
    </section>
  );
};
