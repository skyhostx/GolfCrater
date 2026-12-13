import React, { useState } from 'react';

export const FloatingContactWidget: React.FC = () => {
  const [hoveredButton, setHoveredButton] = useState<'telegram' | 'whatsapp' | null>(null);

  const telegramUsername = 'Go2Rapid';
  const telegramUrl =
    'https://t.me/Go2Rapid?text=Hello%20GolfCrater%2C%20I%20need%20assistance%20with%20an%20inquiry';
  const whatsappNumber = '+12534080049';
  const whatsappUrl =
    'https://wa.me/12534080049?text=Hello%20GolfCrater,%20I%20need%20assistance%20with%20an%20inquiry.';

  return (
    <aside
      aria-label="Direct Instant Contact Channels"
      className="fixed bottom-6 right-5 sm:bottom-7 sm:right-6 z-40 flex flex-col items-end gap-3.5 pointer-events-auto"
    >
      {/* Telegram */}
      <div className="relative flex items-center justify-end animate-float-subtle">
        <div
          className={`absolute right-full mr-3 px-3.5 py-2 rounded-xl bg-[#0B1120] text-white border border-slate-800 shadow-xl transition-all duration-150 pointer-events-none whitespace-nowrap hidden sm:flex flex-col items-end text-right ${
            hoveredButton === 'telegram'
              ? 'opacity-100 translate-x-0'
              : 'opacity-0 translate-x-2'
          }`}
        >
          <span className="text-xs font-bold">Telegram · @{telegramUsername}</span>
          <span className="text-[10px] text-sky-400 font-medium">Instant order support</span>
        </div>

        <span
          aria-hidden="true"
          className="absolute inset-0 rounded-2xl bg-[#029be5]/40 animate-pulse-ring pointer-events-none"
        />

        <a
          href={telegramUrl}
          target="_blank"
          rel="noopener noreferrer"
          onMouseEnter={() => setHoveredButton('telegram')}
          onMouseLeave={() => setHoveredButton(null)}
          aria-label="Contact support on Telegram @Go2Rapid"
          className="relative w-13 h-13 sm:w-14 sm:h-14 rounded-2xl bg-[#029be5] hover:bg-[#0288d1] text-white flex items-center justify-center border-2 border-white shadow-lg shadow-sky-500/30 transition-all duration-200 hover:scale-108 active:scale-95"
        >
          <svg
            viewBox="0 0 24 24"
            className="w-6 h-6 fill-current translate-x-[-1px]"
            aria-hidden="true"
          >
            <path d="M20.665 3.717a1.05 1.05 0 0 0-1.077-.152L1.858 10.402a1.054 1.054 0 0 0-.083 1.956l4.552 1.42 1.34 4.39a1.05 1.05 0 0 0 1.83.33l2.42-2.355 4.6 3.4c.54.4 1.3.2 1.52-.45l3.019-14.228a1.05 1.05 0 0 0-.391-1.148zM8.01 13.56l9.96-6.28-7.89 7.12-.22 3.3-1.85-4.14z" />
          </svg>
        </a>
      </div>

      {/* WhatsApp */}
      <div
        style={{ animationDelay: '1.1s' }}
        className="relative flex items-center justify-end animate-float-subtle"
      >
        <div
          className={`absolute right-full mr-3 px-3.5 py-2 rounded-xl bg-[#0B1120] text-white border border-slate-800 shadow-xl transition-all duration-150 pointer-events-none whitespace-nowrap hidden sm:flex flex-col items-end text-right ${
            hoveredButton === 'whatsapp'
              ? 'opacity-100 translate-x-0'
              : 'opacity-0 translate-x-2'
          }`}
        >
          <span className="text-xs font-bold font-mono">WhatsApp · {whatsappNumber}</span>
          <span className="text-[10px] text-emerald-400 font-medium">Direct delivery desk</span>
        </div>

        <span
          aria-hidden="true"
          style={{ animationDelay: '0.8s' }}
          className="absolute inset-0 rounded-2xl bg-[#25D366]/40 animate-pulse-ring pointer-events-none"
        />

        <a
          href={whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          onMouseEnter={() => setHoveredButton('whatsapp')}
          onMouseLeave={() => setHoveredButton(null)}
          aria-label="Contact support on WhatsApp +12534080049"
          className="relative w-13 h-13 sm:w-14 sm:h-14 rounded-2xl bg-[#25D366] hover:bg-[#1ebe5d] text-white flex items-center justify-center border-2 border-white shadow-lg shadow-emerald-500/30 transition-all duration-200 hover:scale-108 active:scale-95"
        >
          <svg
            viewBox="0 0 24 24"
            className="w-6 h-6 fill-current"
            aria-hidden="true"
          >
            <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.893 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 3.891 1.746 5.634l-.999 3.648 3.742-.981zm11.387-5.464c-.074-.124-.272-.198-.57-.347-.297-.149-1.758-.868-2.031-.967-.272-.099-.47-.149-.669.149-.198.297-.768.967-.941 1.165-.173.198-.347.223-.644.074-.297-.149-1.255-.462-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.521.151-.172.2-.296.3-.495.099-.198.05-.372-.025-.521-.075-.148-.669-1.611-.916-2.206-.242-.579-.487-.501-.669-.51l-.57-.01c-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2.876 1.213 3.074c.149.198 2.095 3.2 5.076 4.487.709.306 1.263.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.695.248-1.29.173-1.414z" />
          </svg>
        </a>
      </div>
    </aside>
  );
};
