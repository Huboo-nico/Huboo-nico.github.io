import React from 'react';
import { Mail, MapPin, Phone } from 'lucide-react';
import { Language } from '../types';
import { translations } from '../data/translations';
import { LinkedInIcon } from './icons/LinkedInIcon';

interface FooterProps {
  currentLang: Language;
}

const BOOKING_URL =
  'https://outlook.office.com/bookwithme/user/d6afa597286e4db3953054334ee721af@huboo.com/meetingtype/hEyaWmOHkUytX520BxtFuQ2?anonymous&ep=mLinkFromTile';
const MAPS_URL = 'https://maps.app.goo.gl/YLLd1YFuPxkaN7Pb7';
const LINKEDIN_URL = 'https://www.linkedin.com/in/nicolasjuancoronel';

export const Footer: React.FC<FooterProps> = ({ currentLang }) => {
  const t = translations[currentLang].footer;
  const nav = translations[currentLang].nav;

  return (
    <footer className="bg-[#090713] text-white/75 border-t border-white/10">
      <div className="max-w-7xl mx-auto px-5 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10">
          <div className="md:col-span-5 space-y-4">
            <a
              href="#inicio"
              className="font-display text-2xl font-bold tracking-tight text-white inline-block"
            >
              huboo
            </a>
            <p className="text-sm text-white/62 leading-relaxed max-w-sm">
              {t.tagline}
            </p>
            <p className="text-xs text-white/45">{t.demoNote}</p>
          </div>

          <div className="md:col-span-3 space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-white/50">
              {t.solutionsTitle}
            </h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <a href="#soluciones" className="hover:text-[#6CE5E8] transition-colors">
                  {nav.solutions}
                </a>
              </li>
              <li>
                <a href="#mapa-global" className="hover:text-[#6CE5E8] transition-colors">
                  {nav.globalMap}
                </a>
              </li>
              <li>
                <a href="#integraciones" className="hover:text-[#6CE5E8] transition-colors">
                  {nav.integrations}
                </a>
              </li>
              <li>
                <a href="#calculadora" className="hover:text-[#6CE5E8] transition-colors">
                  {nav.calculator}
                </a>
              </li>
              <li>
                <a href="#noticias" className="hover:text-[#6CE5E8] transition-colors">
                  {nav.news}
                </a>
              </li>
            </ul>
          </div>

          <div className="md:col-span-2 space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-white/50">
              {t.companyTitle}
            </h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <a
                  href="mailto:nicolas.coronel@huboo.com"
                  className="inline-flex items-center gap-2 hover:text-[#6CE5E8] transition-colors break-all"
                >
                  <Mail className="w-3.5 h-3.5 shrink-0" />
                  <span>nicolas.coronel@huboo.com</span>
                </a>
              </li>
              <li>
                <a
                  href="tel:+34674355737"
                  className="inline-flex items-center gap-2 hover:text-[#6CE5E8] transition-colors"
                >
                  <Phone className="w-3.5 h-3.5 shrink-0" />
                  <span className="font-mono">+34 674 355 737</span>
                </a>
              </li>
              <li>
                <a
                  href={MAPS_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 hover:text-[#6CE5E8] transition-colors"
                >
                  <MapPin className="w-3.5 h-3.5 shrink-0" />
                  <span>Madrid · Barcelona</span>
                </a>
              </li>
            </ul>
          </div>

          <div className="md:col-span-2 space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-white/50">
              {t.networkTitle}
            </h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <a
                  href={BOOKING_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-[#6CE5E8] transition-colors"
                >
                  {nav.bookCall}
                </a>
              </li>
              <li>
                <a
                  href={LINKEDIN_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 hover:text-[#6CE5E8] transition-colors"
                >
                  <LinkedInIcon className="w-3.5 h-3.5" />
                  <span>LinkedIn</span>
                </a>
              </li>
              <li>
                <a
                  href="https://huboo.com/es/logistica-ecommerce/casos-de-exito/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-[#6CE5E8] transition-colors"
                >
                  huboo.com
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-white/10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs text-white/48">
          <p>{t.rights}</p>
          <p className="font-mono">ESP · EUR</p>
        </div>
      </div>
    </footer>
  );
};
