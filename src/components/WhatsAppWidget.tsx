import React, { useState } from 'react';
import { MessageCircle, Send, X } from 'lucide-react';
import { Language } from '../types';
import { translations } from '../data/translations';

interface WhatsAppWidgetProps {
  currentLang: Language;
}

const WHATSAPP_NUMBER = '34674355737';

export const WhatsAppWidget: React.FC<WhatsAppWidgetProps> = ({ currentLang }) => {
  const t = translations[currentLang].whatsapp;
  const [open, setOpen] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);

  const buildUrl = (text: string) =>
    `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col items-end gap-3">
      {open && (
        <div
          role="dialog"
          aria-label="WhatsApp"
          className="w-[310px] sm:w-[340px] rounded-2xl bg-white border border-[#DCD5E8] shadow-2xl overflow-hidden text-[#14111F]"
        >
          {/* Header */}
          <div className="bg-[#0D0A1A] text-white px-4 py-3.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              {!imgFailed ? (
                <img
                  src="/perfil.png"
                  alt="Nicolas Coronel"
                  onError={() => setImgFailed(true)}
                  className="w-10 h-10 rounded-full object-cover object-top shrink-0 border border-white/15"
                />
              ) : (
                <div className="w-10 h-10 rounded-full bg-[#6B4CBB] text-white font-display font-bold text-sm flex items-center justify-center shrink-0">
                  NC
                </div>
              )}
              <div className="min-w-0">
                <p className="text-sm font-semibold truncate">Nicolas Coronel</p>
                <p className="text-[11px] text-white/65 truncate">{t.role}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="p-1.5 rounded-lg text-white/65 hover:text-white hover:bg-white/10 transition-colors"
              aria-label={currentLang === 'es' ? 'Cerrar chat' : 'Close chat'}
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Body */}
          <div className="p-4 bg-[#FAF9FC] space-y-3">
            <div className="rounded-xl bg-white border border-[#E7E2F0] px-3.5 py-2.5 text-sm text-[#3E384E] leading-relaxed">
              {t.greeting}
            </div>

            <div className="space-y-2">
              {t.presets.map((preset) => (
                <a
                  key={preset}
                  href={buildUrl(preset)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl bg-white border border-[#E7E2F0] hover:border-[#5B35B5] text-xs text-[#3E384E] hover:text-[#5B35B5] transition-colors"
                >
                  <span className="leading-snug">{preset}</span>
                  <Send className="w-3.5 h-3.5 shrink-0 text-[#8E87A0] group-hover:text-[#5B35B5]" />
                </a>
              ))}
            </div>

            <a
              href={buildUrl(t.presets[0])}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-1 w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#14111F] hover:bg-[#5B35B5] text-white text-xs font-semibold transition-colors"
            >
              <MessageCircle className="w-4 h-4 text-[#6CE5E8]" />
              <span>{t.openChat}</span>
            </a>
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label={open ? (currentLang === 'es' ? 'Cerrar WhatsApp' : 'Close WhatsApp') : 'WhatsApp'}
        className="w-13 h-13 rounded-full bg-[#14111F] hover:bg-[#5B35B5] text-white shadow-xl border border-white/15 flex items-center justify-center transition-colors"
      >
        {open ? (
          <X className="w-5 h-5" />
        ) : (
          <MessageCircle className="w-5 h-5 text-[#6CE5E8]" />
        )}
      </button>
    </div>
  );
};
