import React from 'react';
import { Calendar, Check, MessageCircle } from 'lucide-react';
import { Language } from '../types';
import { translations } from '../data/translations';

interface CtaBannerProps {
  currentLang: Language;
}

const BOOKING_URL =
  'https://outlook.office.com/bookwithme/user/d6afa597286e4db3953054334ee721af@huboo.com/meetingtype/hEyaWmOHkUytX520BxtFuQ2?anonymous&ep=mLinkFromTile';
const WHATSAPP_URL =
  'https://wa.me/34674355737?text=Hola%20Nicolas,%20quiero%20automatizar%20el%20fulfillment%20de%20mi%20tienda';

export const CtaBanner: React.FC<CtaBannerProps> = ({ currentLang }) => {
  const t = translations[currentLang].cta;

  return (
    <section className="bg-[#F4F1F8] text-[#14111F] py-20 lg:py-24 border-t border-[#E7E2F0]">
      <div className="max-w-5xl mx-auto px-5 sm:px-6 lg:px-8">
        <div className="rounded-3xl border border-white/12 bg-gradient-to-br from-[#191233] via-[#140F28] to-[#0E1A22] px-7 py-12 sm:px-12 sm:py-16 text-center space-y-6 text-white shadow-xl shadow-[#140F28]/15">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#6CE5E8]">
            {t.kicker}
          </p>

          <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-white leading-[1.08] text-balance max-w-3xl mx-auto">
            {t.title}
          </h2>

          <p className="text-base sm:text-lg text-white/75 leading-relaxed max-w-2xl mx-auto">
            {t.subtitle}
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <a
              href={BOOKING_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-xl bg-[#6B4CBB] hover:bg-[#7D5DD1] text-white text-sm font-semibold transition-colors whitespace-nowrap"
            >
              <Calendar className="w-4 h-4" />
              <span>{t.bookCall}</span>
            </a>

            <a
              href={WHATSAPP_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-white/10 hover:bg-white/16 border border-white/18 text-white text-sm font-semibold transition-colors whitespace-nowrap"
            >
              <MessageCircle className="w-4 h-4 text-[#6CE5E8]" />
              <span>{t.whatsapp}</span>
            </a>
          </div>

          <div className="pt-6 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs text-white/68">
            {t.trust.map((item) => (
              <span key={item} className="inline-flex items-center gap-1.5">
                <Check className="w-3.5 h-3.5 text-[#6CE5E8]" />
                <span>{item}</span>
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
