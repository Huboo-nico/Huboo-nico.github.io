import React, { useState } from 'react';
import { Calendar, Check, Mail, MapPin, MessageCircle } from 'lucide-react';
import { Language } from '../types';
import { translations } from '../data/translations';
import { LinkedInIcon } from './icons/LinkedInIcon';

interface PartnerProfileProps {
  currentLang: Language;
}

const BOOKING_URL =
  'https://outlook.office.com/bookwithme/user/d6afa597286e4db3953054334ee721af@huboo.com/meetingtype/hEyaWmOHkUytX520BxtFuQ2?anonymous&ep=mLinkFromTile';
const MAPS_URL = 'https://maps.app.goo.gl/YLLd1YFuPxkaN7Pb7';
const LINKEDIN_URL = 'https://www.linkedin.com/in/nicolasjuancoronel';
const EMAIL = 'nicolas.coronel@huboo.com';
const WHATSAPP_URL =
  'https://wa.me/34674355737?text=Hola%20Nicolas,%20quiero%20agendar%20una%20charla%20sobre%20Huboo';

export const PartnerProfile: React.FC<PartnerProfileProps> = ({ currentLang }) => {
  const t = translations[currentLang].partner;
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <section
      id="contacto"
      className="bg-[#0D0A1A] text-white py-20 lg:py-24 border-t border-white/10"
    >
      <div className="max-w-7xl mx-auto px-5 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
          {/* Editorial portrait frame */}
          <div className="lg:col-span-5">
            <div className="relative overflow-hidden rounded-2xl border border-white/12 bg-[#17122B] aspect-[4/5] max-w-md mx-auto lg:mx-0">
              {!imgFailed ? (
                <img
                  src="/perfil.png"
                  alt={t.name}
                  onError={() => setImgFailed(true)}
                  className="w-full h-full object-cover object-top"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center bg-[#1A1430] text-center p-8">
                  <span className="font-display text-6xl font-bold tracking-tight text-[#B7A1FF]">
                    NC
                  </span>
                  <span className="mt-3 text-sm font-medium text-white/75">{t.name}</span>
                  <span className="mt-1 text-xs text-white/50">{t.location}</span>
                </div>
              )}

              <div
                aria-hidden="true"
                className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-[#0D0A1A] via-[#0D0A1A]/75 to-transparent"
              />
              <div className="absolute inset-x-0 bottom-0 p-6">
                <p className="font-display text-2xl font-bold text-white leading-tight">
                  {t.name}
                </p>
                <p className="mt-1 text-xs text-white/75">{t.role}</p>
                <div className="mt-2 inline-flex items-center gap-1.5 text-xs text-[#6CE5E8]">
                  <MapPin className="w-3.5 h-3.5" />
                  <span>{t.location}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Partner editorial copy */}
          <div className="lg:col-span-7 space-y-6">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#6CE5E8]">
              {t.kicker}
            </p>

            <blockquote className="font-display text-2xl sm:text-3xl lg:text-4xl font-semibold leading-snug text-white text-balance">
              {t.quote}
            </blockquote>

            <p className="text-base text-white/72 leading-relaxed max-w-2xl">
              {t.body}
            </p>

            <ul className="space-y-3 pt-2">
              {t.features.map((feat) => (
                <li key={feat} className="flex items-start gap-3 text-sm text-white/85">
                  <span className="mt-0.5 w-5 h-5 rounded-full bg-[#6CE5E8]/15 border border-[#6CE5E8]/40 flex items-center justify-center shrink-0">
                    <Check className="w-3 h-3 text-[#6CE5E8]" />
                  </span>
                  <span>{feat}</span>
                </li>
              ))}
            </ul>

            <div className="flex flex-wrap items-center gap-3 pt-4">
              <a
                href={BOOKING_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-[#6B4CBB] hover:bg-[#7D5DD1] text-white text-sm font-semibold transition-colors whitespace-nowrap"
              >
                <Calendar className="w-4 h-4" />
                <span>{t.bookMeeting}</span>
              </a>

              <a
                href={MAPS_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-white/8 hover:bg-white/14 border border-white/15 text-white text-sm font-semibold transition-colors whitespace-nowrap"
              >
                <MapPin className="w-4 h-4 text-[#6CE5E8]" />
                <span>{t.visitHub}</span>
              </a>
            </div>

            {/* Quiet direct links */}
            <div className="pt-5 border-t border-white/10 flex flex-wrap items-center gap-x-6 gap-y-3 text-xs text-white/70">
              <a
                href={LINKEDIN_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 hover:text-[#6CE5E8] transition-colors"
              >
                <LinkedInIcon className="w-4 h-4" />
                <span>LinkedIn</span>
              </a>
              <a
                href={`mailto:${EMAIL}`}
                className="inline-flex items-center gap-2 hover:text-[#6CE5E8] transition-colors"
              >
                <Mail className="w-4 h-4" />
                <span>{EMAIL}</span>
              </a>
              <a
                href={WHATSAPP_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 hover:text-[#6CE5E8] transition-colors"
              >
                <MessageCircle className="w-4 h-4" />
                <span>WhatsApp</span>
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
