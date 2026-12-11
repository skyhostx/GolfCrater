import React, { useState } from 'react';
import { sendContactFormNotification } from '../utils/emailNotifications';
import { X, CheckCircle2, Send, MessageCircle, Mail } from 'lucide-react';

interface ContactModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ContactModal: React.FC<ContactModalProps> = ({ isOpen, onClose }) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [category, setCategory] = useState('General Inquiry');
  const [message, setMessage] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !message.trim() || submitting) return;
    setSubmitting(true);
    try {
      await sendContactFormNotification({
        source: 'contact_modal',
        name,
        email,
        subject: category,
        message,
      });
    } finally {
      setSubmitting(false);
      setSubmitted(true);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
      <div
        id="contact-modal"
        className="relative bg-white w-full max-w-xl rounded-3xl shadow-2xl border border-slate-200 overflow-hidden my-auto"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50">
          <h3 className="font-display font-bold text-slate-900 text-base">Contact GolfCrater Desk</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close contact dialog"
            className="p-1.5 text-slate-400 hover:text-slate-900 hover:bg-slate-200 rounded-xl cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6">
          {/* Direct channels */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
            <a
              href="https://t.me/Go2Rapid?text=Hello%20GolfCrater%2C%20I%20need%20assistance%20with%20an%20inquiry"
              target="_blank"
              rel="noopener noreferrer"
              className="p-3 rounded-2xl border border-slate-200 hover:border-sky-300 hover:bg-sky-50/40 flex items-center space-x-2.5 transition-all"
            >
              <div className="w-8 h-8 rounded-xl bg-[#029be5] text-white flex items-center justify-center shrink-0">
                <Send className="w-3.5 h-3.5" />
              </div>
              <div className="min-w-0">
                <span className="font-bold text-slate-900 block">Telegram</span>
                <span className="text-sky-600 font-semibold block truncate">@Go2Rapid</span>
              </div>
            </a>

            <a
              href="https://wa.me/12534080049"
              target="_blank"
              rel="noopener noreferrer"
              className="p-3 rounded-2xl border border-slate-200 hover:border-emerald-300 hover:bg-emerald-50/40 flex items-center space-x-2.5 transition-all"
            >
              <div className="w-8 h-8 rounded-xl bg-[#25D366] text-white flex items-center justify-center shrink-0">
                <MessageCircle className="w-3.5 h-3.5" />
              </div>
              <div className="min-w-0">
                <span className="font-bold text-slate-900 block">WhatsApp</span>
                <span className="text-emerald-600 font-mono font-semibold block truncate">+12534080049</span>
              </div>
            </a>

            <a
              href="mailto:support@golfcrater.com"
              className="p-3 rounded-2xl border border-slate-200 hover:border-slate-300 hover:bg-slate-50 flex items-center space-x-2.5 transition-all"
            >
              <div className="w-8 h-8 rounded-xl bg-[#0B1120] text-white flex items-center justify-center shrink-0">
                <Mail className="w-3.5 h-3.5" />
              </div>
              <div className="min-w-0">
                <span className="font-bold text-slate-900 block">Email</span>
                <span className="text-slate-500 block truncate">support@golfcrater.com</span>
              </div>
            </a>
          </div>

          {submitted ? (
            <div className="py-8 space-y-3 text-center">
              <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 mx-auto flex items-center justify-center">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <h4 className="font-display text-xl font-bold text-slate-900">Message sent</h4>
              <p className="text-xs text-slate-600 max-w-sm mx-auto leading-relaxed">
                Thanks, <strong className="text-slate-900">{name || 'there'}</strong>. We received your note and will reply to{' '}
                <strong className="text-slate-900">{email}</strong> shortly.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSubmitted(false);
                  onClose();
                }}
                className="mt-2 px-5 py-2.5 bg-[#0B1120] hover:bg-emerald-600 text-white font-bold text-xs rounded-xl cursor-pointer transition-colors"
              >
                Close
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Your name</label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Alex Morgan"
                    className="w-full text-sm bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 focus:outline-hidden focus:border-emerald-500 focus:bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Email address *</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="alex@company.com"
                    className="w-full text-sm bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 focus:outline-hidden focus:border-emerald-500 focus:bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Topic</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full text-sm bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 focus:outline-hidden focus:border-emerald-500 focus:bg-white"
                >
                  <option value="General Inquiry">General question</option>
                  <option value="Custom Review Campaign">Custom review volume</option>
                  <option value="Enterprise Bank/Crypto Accounts">Bank &amp; crypto accounts</option>
                  <option value="Payment Handshake Assistance">Payment or TxID check</option>
                  <option value="Replacement & Warranty">60-day replacement request</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Message *</label>
                <textarea
                  required
                  rows={4}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Share what you need or include your Order ID..."
                  className="w-full text-sm bg-slate-50 border border-slate-200 rounded-xl p-3 text-slate-900 focus:outline-hidden focus:border-emerald-500 focus:bg-white"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-bold text-sm rounded-xl shadow-md shadow-emerald-600/20 transition-all cursor-pointer"
              >
                {submitting ? 'Sending...' : 'Send Message'}
              </button>

              <p className="text-[11px] text-slate-500 text-center">
                Typical response time under 15 minutes.
              </p>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
