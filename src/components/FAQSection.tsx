import React, { useState } from 'react';
import { FAQS } from '../data/products';
import { Plus, Minus, ArrowRight } from 'lucide-react';
import { ScrollReveal } from './ScrollReveal';

interface FAQSectionProps {
  onOpenContact?: () => void;
}

export const FAQSection: React.FC<FAQSectionProps> = ({ onOpenContact }) => {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section id="faq" className="py-16 sm:py-24 bg-white border-b border-slate-200/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          {/* Left Intro */}
          <ScrollReveal variant="left" className="lg:col-span-4 space-y-4">
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-600">
              Questions &amp; Answers
            </span>
            <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight leading-tight">
              Common questions before you order
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Need custom volume pricing or have a question about a specific country? Reach our support desk directly.
            </p>
            {onOpenContact && (
              <button
                type="button"
                onClick={onOpenContact}
                className="group inline-flex items-center space-x-2 px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-emerald-600 text-white text-xs font-bold transition-colors cursor-pointer"
              >
                <span>Contact Support</span>
                <ArrowRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-1" />
              </button>
            )}
          </ScrollReveal>

          {/* Right Accordion */}
          <div className="lg:col-span-8 space-y-3">
            {FAQS.map((faq, idx) => {
              const isOpen = openIndex === idx;
              return (
                <ScrollReveal key={idx} variant="up" delay={idx * 55}>
                  <div
                    className={`rounded-2xl border transition-all overflow-hidden ${
                      isOpen
                        ? 'border-emerald-400 bg-emerald-50/30 shadow-xs'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setOpenIndex(isOpen ? null : idx)}
                      className="w-full px-6 py-5 text-left flex items-center justify-between gap-4 cursor-pointer"
                      aria-expanded={isOpen}
                    >
                      <span className="font-display text-sm sm:text-base font-bold text-slate-900">
                        {faq.question}
                      </span>
                      <span
                        className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 transition-all duration-200 ${
                          isOpen
                            ? 'bg-emerald-600 text-white rotate-180'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {isOpen ? <Minus className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                      </span>
                    </button>

                    {isOpen && (
                      <div className="animate-faq-reveal px-6 pb-5 text-sm text-slate-600 leading-relaxed">
                        {faq.answer}
                      </div>
                    )}
                  </div>
                </ScrollReveal>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};
