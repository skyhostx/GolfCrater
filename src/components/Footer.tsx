import React from 'react';
import { AppRoute, routeToPath } from '../utils/navigation';
import { ShieldCheck } from 'lucide-react';
import { ScrollReveal } from './ScrollReveal';

interface FooterProps {
  onNavigate: (route: AppRoute) => void;
}

export const Footer: React.FC<FooterProps> = ({ onNavigate }) => {
  const handleLinkClick = (e: React.MouseEvent<HTMLAnchorElement>, route: AppRoute) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
      return;
    }
    e.preventDefault();
    onNavigate(route);
  };

  return (
    <footer className="relative overflow-hidden bg-[#0B1120] text-slate-300 pt-16 pb-10 border-t border-slate-800/80">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 right-1/4 w-72 h-72 rounded-full bg-emerald-500/10 blur-3xl animate-orb-drift"
      />
      <ScrollReveal variant="up" className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10 pb-12 border-b border-slate-800">
          {/* Brand Column */}
          <div className="lg:col-span-4 space-y-4">
            <a
              href={routeToPath({ page: 'home' })}
              onClick={(e) => handleLinkClick(e, { page: 'home' })}
              className="inline-flex items-center space-x-2.5 group"
            >
              <span className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white flex items-center justify-center">
                <ShieldCheck className="w-5 h-5" />
              </span>
              <span className="font-display text-xl font-extrabold tracking-tight text-white">
                Golf<span className="text-emerald-400">Crater</span>
              </span>
            </a>
            <p className="text-sm text-slate-400 leading-relaxed max-w-xs">
              Verified business accounts, review campaigns, and pre-warmed email systems—checked before handover and backed by a 60-day replacement cover.
            </p>
            <div className="flex flex-wrap gap-2 pt-1 text-[11px] font-mono text-slate-300">
              <span className="px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-800">Crypto</span>
              <span className="px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-800">Skrill</span>
              <span className="px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-800">SWIFT / ACH</span>
            </div>
          </div>

          {/* Departments */}
          <div className="lg:col-span-3 space-y-3">
            <h3 className="font-display text-xs font-bold uppercase tracking-wider text-white">
              Departments
            </h3>
            <ul className="space-y-2.5 text-sm">
              {[
                { label: 'Verified Accounts', cat: 'Account' },
                { label: 'Bank Accounts', cat: 'Bank Account' },
                { label: 'Crypto Exchanges', cat: 'Crypto Account' },
                { label: 'Reviews Service', cat: 'Reviews Service' },
                { label: 'Social Media', cat: 'SMM Account' },
                { label: 'Email & SMTP', cat: 'Email Service' },
              ].map((item) => (
                <li key={item.cat}>
                  <a
                    href={routeToPath({ page: 'category', category: item.cat })}
                    onClick={(e) => handleLinkClick(e, { page: 'category', category: item.cat })}
                    className="text-slate-400 hover:text-emerald-400 transition-colors"
                  >
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Company */}
          <div className="lg:col-span-2 space-y-3">
            <h3 className="font-display text-xs font-bold uppercase tracking-wider text-white">
              Marketplace
            </h3>
            <ul className="space-y-2.5 text-sm">
              {[
                { label: 'Shop All', route: { page: 'shop' as const } },
                { label: 'Services', route: { page: 'services' as const } },
                { label: 'Pricing', route: { page: 'pricing' as const } },
                { label: 'Track Order', route: { page: 'track-order' as const } },
                { label: 'Guides & Blog', route: { page: 'blog' as const } },
                { label: 'About Us', route: { page: 'about' as const } },
                { label: 'FAQ', route: { page: 'faq' as const } },
              ].map((item) => (
                <li key={item.label}>
                  <a
                    href={routeToPath(item.route)}
                    onClick={(e) => handleLinkClick(e, item.route)}
                    className="text-slate-400 hover:text-emerald-400 transition-colors"
                  >
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Direct Support */}
          <div className="lg:col-span-3 space-y-3">
            <h3 className="font-display text-xs font-bold uppercase tracking-wider text-white">
              Direct Desk
            </h3>
            <ul className="space-y-3 text-sm">
              <li>
                <span className="text-xs text-slate-500 block">Telegram</span>
                <a
                  href="https://t.me/Go2Rapid?text=Hello%20GolfCrater%2C%20I%20need%20assistance%20with%20an%20inquiry"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-emerald-400 hover:text-emerald-300 font-semibold transition-colors"
                >
                  @Go2Rapid →
                </a>
              </li>
              <li>
                <span className="text-xs text-slate-500 block">WhatsApp</span>
                <a
                  href="https://wa.me/12534080049"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-emerald-400 hover:text-emerald-300 font-mono font-medium transition-colors"
                >
                  +12534080049 →
                </a>
              </li>
              <li>
                <span className="text-xs text-slate-500 block">Email</span>
                <a
                  href="mailto:support@golfcrater.com"
                  className="text-slate-300 hover:text-white transition-colors"
                >
                  support@golfcrater.com
                </a>
              </li>
              <li>
                <a
                  href={routeToPath({ page: 'contact' })}
                  onClick={(e) => handleLinkClick(e, { page: 'contact' })}
                  className="inline-block mt-1 px-4 py-2 rounded-xl bg-slate-900 hover:bg-emerald-600 text-white text-xs font-bold border border-slate-800 transition-colors"
                >
                  Open Support Form
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <p>© {new Date().getFullYear()} GolfCrater. All rights reserved.</p>
          <p>60-day replacement cover on every verified package.</p>
        </div>
      </ScrollReveal>
    </footer>
  );
};
