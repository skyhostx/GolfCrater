import React, { useState } from 'react';
import { AppRoute } from '../utils/navigation';
import { FAQS } from '../data/products';
import { sendContactFormNotification } from '../utils/emailNotifications';
import { ChevronRight, CheckCircle2, Send, MessageCircle, Mail } from 'lucide-react';

interface ContactPageProps {
  onNavigate: (route: AppRoute) => void;
}

export const ContactPage: React.FC<ContactPageProps> = ({ onNavigate }) => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    subject: 'Order Question',
    orderId: '',
    message: '',
  });
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    try {
      await sendContactFormNotification({
        source: 'contact',
        name: formData.name,
        email: formData.email,
        subject: formData.subject,
        orderId: formData.orderId,
        message: formData.message,
      });
    } finally {
      setSubmitting(false);
      setSubmitted(true);
    }
  };

  return (
    <div className="bg-slate-50 min-h-screen pb-20">
      {/* Breadcrumbs */}
      <div className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between">
          <nav className="flex items-center space-x-2 text-xs text-slate-500 font-medium">
            <button
              type="button"
              onClick={() => onNavigate({ page: 'home' })}
              className="hover:text-emerald-600 transition-colors cursor-pointer"
            >
              Home
            </button>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
            <span className="text-slate-900 font-semibold">Contact</span>
          </nav>

          <span className="text-xs font-semibold text-emerald-600">Typical reply under 15 min</span>
        </div>
      </div>

      {/* Header */}
      <div className="bg-[#0B1120] text-white border-b border-slate-800 py-14 sm:py-18">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl space-y-3">
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-400 block">
              Direct Support Desk
            </span>
            <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight">
              Talk directly to our order desk.
            </h1>
            <p className="text-slate-300 text-sm sm:text-base leading-relaxed">
              Ask about package specs, bulk agency pricing, or an existing order number. Message us on Telegram or WhatsApp for the fastest reply, or send the form below.
            </p>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left: Direct Channels */}
          <div className="lg:col-span-5 space-y-4">
            <a
              href="https://t.me/Go2Rapid?text=Hello%20GolfCrater%2C%20I%20need%20assistance%20with%20an%20inquiry"
              target="_blank"
              rel="noopener noreferrer"
              className="block bg-white p-6 rounded-2xl border border-slate-200 hover:border-sky-300 hover:shadow-md transition-all group"
            >
              <div className="flex items-start space-x-4">
                <div className="w-11 h-11 rounded-xl bg-[#029be5] text-white flex items-center justify-center shrink-0">
                  <Send className="w-5 h-5" />
                </div>
                <div>
                  <span className="font-display text-sm font-bold text-slate-900 block">Telegram</span>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Fastest channel for live order checks and custom requests.
                  </p>
                  <span className="inline-block mt-2 text-xs font-bold text-sky-600 group-hover:underline">
                    Message @Go2Rapid →
                  </span>
                </div>
              </div>
            </a>

            <a
              href="https://wa.me/12534080049"
              target="_blank"
              rel="noopener noreferrer"
              className="block bg-white p-6 rounded-2xl border border-slate-200 hover:border-emerald-300 hover:shadow-md transition-all group"
            >
              <div className="flex items-start space-x-4">
                <div className="w-11 h-11 rounded-xl bg-[#25D366] text-white flex items-center justify-center shrink-0">
                  <MessageCircle className="w-5 h-5" />
                </div>
                <div>
                  <span className="font-display text-sm font-bold text-slate-900 block">WhatsApp</span>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Direct handover and delivery confirmation on mobile.
                  </p>
                  <span className="inline-block mt-2 text-xs font-bold font-mono text-emerald-600 group-hover:underline">
                    +12534080049 →
                  </span>
                </div>
              </div>
            </a>

            <a
              href="mailto:support@golfcrater.com"
              className="block bg-white p-6 rounded-2xl border border-slate-200 hover:border-slate-300 hover:shadow-md transition-all group"
            >
              <div className="flex items-start space-x-4">
                <div className="w-11 h-11 rounded-xl bg-[#0B1120] text-white flex items-center justify-center shrink-0">
                  <Mail className="w-5 h-5" />
                </div>
                <div>
                  <span className="font-display text-sm font-bold text-slate-900 block">Email Desk</span>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Bulk orders, invoicing, and formal documentation.
                  </p>
                  <span className="inline-block mt-2 text-xs font-bold text-slate-700 group-hover:text-emerald-600">
                    support@golfcrater.com →
                  </span>
                </div>
              </div>
            </a>
          </div>

          {/* Right: Inquiry Form */}
          <div className="lg:col-span-7">
            <div className="bg-white p-6 sm:p-10 rounded-3xl border border-slate-200 shadow-xs">
              {submitted ? (
                <div className="py-10 space-y-4 text-center">
                  <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 mx-auto flex items-center justify-center">
                    <CheckCircle2 className="w-6 h-6" />
                  </div>
                  <h3 className="font-display text-2xl font-extrabold text-slate-900">Message sent</h3>
                  <p className="text-sm text-slate-600 max-w-md mx-auto leading-relaxed">
                    Thanks, <strong className="text-slate-900">{formData.name}</strong>. We received your inquiry and will reply to{' '}
                    <strong className="text-slate-900">{formData.email}</strong> shortly.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSubmitted(false);
                      setFormData({ name: '', email: '', subject: 'Order Question', orderId: '', message: '' });
                    }}
                    className="mt-2 px-6 py-2.5 bg-[#0B1120] hover:bg-emerald-600 text-white font-bold text-xs rounded-xl cursor-pointer transition-colors"
                  >
                    Send Another Message
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-5">
                  <div>
                    <h2 className="font-display text-xl font-extrabold text-slate-900">Send a message</h2>
                    <p className="text-xs text-slate-500 mt-1">All inquiries go directly to our support inbox.</p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs font-bold text-slate-700 block mb-1.5">Full name</label>
                      <input
                        type="text"
                        required
                        value={formData.name}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        placeholder="Marcus Vance"
                        className="w-full text-sm px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-emerald-500 focus:outline-hidden text-slate-900"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-bold text-slate-700 block mb-1.5">Email address</label>
                      <input
                        type="email"
                        required
                        value={formData.email}
                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                        placeholder="marcus@company.com"
                        className="w-full text-sm px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-emerald-500 focus:outline-hidden text-slate-900"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs font-bold text-slate-700 block mb-1.5">Topic</label>
                      <select
                        value={formData.subject}
                        onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                        className="w-full text-sm px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-emerald-500 focus:outline-hidden text-slate-900"
                      >
                        <option value="Order Question">Order delivery &amp; status</option>
                        <option value="Custom Volume">Bulk &amp; agency inquiry</option>
                        <option value="Bank Accounts">Bank account assistance</option>
                        <option value="Crypto Accounts">Crypto accounts inquiry</option>
                        <option value="Reviews Management">Reviews &amp; drip schedule</option>
                        <option value="Email SMTP">Email &amp; SMTP setup</option>
                        <option value="Warranty Claim">60-day replacement claim</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-xs font-bold text-slate-700 block mb-1.5">Order ID (optional)</label>
                      <input
                        type="text"
                        value={formData.orderId}
                        onChange={(e) => setFormData({ ...formData, orderId: e.target.value })}
                        placeholder="e.g. GC-48291"
                        className="w-full text-sm font-mono px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-emerald-500 focus:outline-hidden text-slate-900"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-xs font-bold text-slate-700 block mb-1.5">Message</label>
                    <textarea
                      rows={5}
                      required
                      value={formData.message}
                      onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                      placeholder="Share your requirements, target country, quantity, or question..."
                      className="w-full text-sm px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-emerald-500 focus:outline-hidden text-slate-900"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full py-3.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-bold text-sm rounded-xl shadow-md shadow-emerald-600/20 transition-all cursor-pointer"
                  >
                    {submitting ? 'Sending message...' : 'Send Message'}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>

        {/* Common questions */}
        <div className="pt-10 border-t border-slate-200 space-y-6">
          <h2 className="font-display text-2xl font-extrabold text-slate-900">Quick answers</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {FAQS.slice(0, 6).map((faq, idx) => (
              <div key={idx} className="p-6 rounded-2xl border border-slate-200 bg-white space-y-2">
                <h3 className="font-display text-sm font-bold text-slate-900">{faq.question}</h3>
                <p className="text-xs text-slate-600 leading-relaxed">{faq.answer}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
