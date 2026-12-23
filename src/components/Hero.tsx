import React from 'react';
import { ArrowRight, Calendar } from 'lucide-react';
import heroWarehouseImg from '../assets/images/huboo_aerial_hub_1798025589746.jpg';
import { Language } from '../types';
import { translations } from '../data/translations';
import { LiveHubPreview } from './LiveHubPreview';

interface HeroProps {
  currentLang: Language;
  onOpenQuoteModal: () => void;
}

const BOOKING_URL =
  'https://outlook.office.com/bookwithme/user/d6afa597286e4db3953054334ee721af@huboo.com/meetingtype/hEyaWmOHkUytX520BxtFuQ2?anonymous&ep=mLinkFromTile';

export const Hero: React.FC<HeroProps> = ({ currentLang, onOpenQuoteModal }) => {
  const t = translations[currentLang].hero;

  return (
    <section
      id="inicio"
      className="relative bg-[#0D0A1A] text-white pt-24 pb-16 lg:pt-28 lg:pb-20 overflow-hidden"
    >
      {/* Full-bleed architectural fulfillment backdrop with measured scrim */}
      <img
        src={heroWarehouseImg}
        alt=""
        aria-hidden="true"
        className="absolute inset-0 w-full h-full object-cover opacity-38"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-b from-[#0D0A1A]/85 via-[#0D0A1A]/75 to-[#0D0A1A]"
      />

      <div className="relative z-10 max-w-7xl mx-auto px-5 sm:px-6 lg:px-8">
        {/* Balanced 2-column hero split */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch pt-4">
          <div className="lg:col-span-7 flex flex-col justify-center space-y-6">
            <p className="text-xs font-medium text-[#6CE5E8] tracking-wide">
              {t.kicker}
            </p>

            <h1 className="font-display font-bold tracking-tight text-white leading-[1.06] text-balance text-[clamp(2.5rem,5vw,4.25rem)]">
              {t.headlineStart}
              <span className="text-[#B7A1FF]">{t.headlineAccent}</span>
            </h1>

            <p className="text-base sm:text-lg text-white/78 max-w-2xl leading-relaxed">
              {t.subtitle}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <a
                href={BOOKING_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-[#6B4CBB] hover:bg-[#7D5DD1] text-white text-sm font-semibold transition-colors whitespace-nowrap"
              >
                <Calendar className="w-4 h-4" />
                <span>{t.ctaPrimary}</span>
              </a>

              <a
                href="#mapa-global"
                className="inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-white/10 hover:bg-white/16 border border-white/15 text-white text-sm font-semibold transition-colors whitespace-nowrap"
              >
                <span>{t.ctaSecondary}</span>
                <ArrowRight className="w-4 h-4" />
              </a>
            </div>

            {/* Quiet direct contact strip */}
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-3 text-xs text-white/65">
              <span>{t.directContact}:</span>
              <a
                href="https://wa.me/34674355737?text=Hola%20Nicolas,%20quiero%20conocer%20mas%20sobre%20Huboo"
                target="_blank"
                rel="noopener noreferrer"
                className="text-white/90 hover:text-[#6CE5E8] underline underline-offset-4 decoration-white/25 transition-colors"
              >
                WhatsApp
              </a>
              <span aria-hidden="true">·</span>
              <a
                href="mailto:nicolas.coronel@huboo.com"
                className="text-white/90 hover:text-[#6CE5E8] underline underline-offset-4 decoration-white/25 transition-colors"
              >
                nicolas.coronel@huboo.com
              </a>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={onOpenQuoteModal}
                className="text-white/90 hover:text-[#6CE5E8] underline underline-offset-4 decoration-white/25 transition-colors"
              >
                {t.ctaQuote}
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 flex flex-col">
            <LiveHubPreview currentLang={currentLang} />
          </div>
        </div>

        {/* Full-width 4-column metric bar below the hero split */}
        <div className="mt-14 pt-8 border-t border-white/12 grid grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8">
          {t.stats.map((stat) => (
            <div key={stat.label} className="space-y-1">
              <div className="font-display font-mono tabular text-3xl sm:text-4xl font-bold text-white tracking-tight">
                {stat.value}
              </div>
              <p className="text-xs sm:text-sm text-white/62">{stat.label}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
