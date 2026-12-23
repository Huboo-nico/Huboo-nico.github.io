import React, { useEffect, useState } from 'react';
import { Menu, X } from 'lucide-react';
import { Language } from '../types';
import { translations } from '../data/translations';

interface HeaderProps {
  currentLang: Language;
  onToggleLang: () => void;
}

const BOOKING_URL =
  'https://outlook.office.com/bookwithme/user/d6afa597286e4db3953054334ee721af@huboo.com/meetingtype/hEyaWmOHkUytX520BxtFuQ2?anonymous&ep=mLinkFromTile';

export const Header: React.FC<HeaderProps> = ({ currentLang, onToggleLang }) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const t = translations[currentLang].nav;

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const navLinks = [
    { href: '#soluciones', label: t.solutions },
    { href: '#mapa-global', label: t.globalMap },
    { href: '#integraciones', label: t.integrations },
    { href: '#calculadora', label: t.calculator },
    { href: '#noticias', label: t.news },
  ];

  return (
    <header
      className={`fixed top-0 left-0 w-full z-40 transition-colors duration-200 ${
        scrolled
          ? 'bg-[#FAF9FC]/95 backdrop-blur-md border-b border-[#E7E2F0] text-[#14111F]'
          : 'bg-[#0D0A1A]/75 backdrop-blur-md border-b border-white/10 text-white'
      }`}
    >
      <div className="max-w-7xl mx-auto px-5 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single text element wordmark */}
        <a
          href="#inicio"
          className="font-display text-2xl font-bold tracking-tight whitespace-nowrap shrink-0"
        >
          huboo
        </a>

        {/* Zone 2: 5 concise single-line nav links */}
        <nav className="hidden md:flex items-center gap-7 text-sm font-medium">
          {navLinks.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className={`whitespace-nowrap shrink-0 transition-colors underline-offset-4 hover:underline ${
                scrolled ? 'text-[#474157] hover:text-[#14111F]' : 'text-white/75 hover:text-white'
              }`}
            >
              {link.label}
            </a>
          ))}
        </nav>

        {/* Zone 3: Compact language switcher + 1 primary action */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onToggleLang}
            className={`px-2.5 py-1.5 rounded-lg text-xs font-mono font-semibold transition-colors whitespace-nowrap shrink-0 border ${
              scrolled
                ? 'border-[#DCD5E8] text-[#3E384E] hover:border-[#5B35B5] hover:text-[#5B35B5]'
                : 'border-white/20 text-white/85 hover:border-white/50 hover:text-white'
            }`}
            aria-label={currentLang === 'es' ? 'Switch to English' : 'Cambiar a español'}
          >
            {currentLang === 'es' ? 'EN' : 'ES'}
          </button>

          <a
            href={BOOKING_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="hidden sm:inline-flex items-center justify-center px-4 py-2 rounded-lg text-xs font-semibold bg-[#6B4CBB] hover:bg-[#5534A8] text-white transition-colors whitespace-nowrap shrink-0"
          >
            {t.bookCall}
          </a>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="md:hidden p-2 rounded-lg transition-colors"
            aria-label={currentLang === 'es' ? 'Abrir menú' : 'Toggle menu'}
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile navigation drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden bg-[#FAF9FC] text-[#14111F] border-b border-[#E7E2F0] px-5 py-4 space-y-2">
          {navLinks.map((link) => (
            <a
              key={link.href}
              href={link.href}
              onClick={() => setMobileMenuOpen(false)}
              className="block py-2 text-sm font-medium text-[#3E384E] hover:text-[#5B35B5]"
            >
              {link.label}
            </a>
          ))}
          <a
            href={BOOKING_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-2 block w-full py-2.5 px-4 rounded-lg text-center text-sm font-semibold bg-[#6B4CBB] text-white"
          >
            {t.bookCall}
          </a>
        </div>
      )}
    </header>
  );
};
