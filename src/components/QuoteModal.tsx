import React, { useEffect, useMemo, useState } from 'react';
import confetti from 'canvas-confetti';
import { Calendar, CheckCircle2, Mail, MessageCircle, X } from 'lucide-react';
import { Language, QuoteInitialData } from '../types';
import { translations } from '../data/translations';

interface QuoteModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentLang: Language;
  initialData?: QuoteInitialData;
}

const BOOKING_URL =
  'https://outlook.office.com/bookwithme/user/d6afa597286e4db3953054334ee721af@huboo.com/meetingtype/hEyaWmOHkUytX520BxtFuQ2?anonymous&ep=mLinkFromTile';
const EMAIL_TO = 'nicolas.coronel@huboo.com';
const WHATSAPP_NUMBER = '34674355737';

const PLATFORMS = [
  'Shopify / Shopify Plus',
  'WooCommerce',
  'PrestaShop',
  'Amazon FBM / Miravia',
  'TikTok Shop',
  'Adobe Commerce (Magento)',
  'API / ERP propio',
];

function buildInitialNotes(initialData: QuoteInitialData | undefined, lang: Language): string {
  if (!initialData) return '';
  const parts: string[] = [];
  if (initialData.storage) {
    parts.push(lang === 'es' ? `Almacenaje: ${initialData.storage}` : `Storage: ${initialData.storage}`);
  }
  if (initialData.dest) {
    parts.push(lang === 'es' ? `Destino principal: ${initialData.dest}` : `Primary destination: ${initialData.dest}`);
  }
  if (initialData.routeNote) {
    parts.push(initialData.routeNote);
  }
  return parts.join('\n');
}

export const QuoteModal: React.FC<QuoteModalProps> = ({
  isOpen,
  onClose,
  currentLang,
  initialData,
}) => {
  const t = translations[currentLang].modal;

  const [name, setName] = useState('');
  const [storeName, setStoreName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [orders, setOrders] = useState('500');
  const [platform, setPlatform] = useState(PLATFORMS[0]);
  const [notes, setNotes] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  // Sync incoming calculator / global map values every time the modal opens
  useEffect(() => {
    if (!isOpen) return;
    setErrorMsg('');
    setSubmitted(false);
    setIsSubmitting(false);
    if (initialData?.orders !== undefined) {
      setOrders(String(initialData.orders));
    }
    const nextNotes = buildInitialNotes(initialData, currentLang);
    if (nextNotes) {
      setNotes(nextNotes);
    }
  }, [isOpen, initialData, currentLang]);

  // Close with Escape key and lock background scroll while open
  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, onClose]);

  const mailtoHref = useMemo(() => {
    const subject =
      currentLang === 'es'
        ? `Propuesta logística Huboo — ${storeName || name || 'Nueva marca'}`
        : `Huboo fulfillment quote — ${storeName || name || 'New brand'}`;
    const bodyLines = [
      `${t.name}: ${name}`,
      `${t.storeName}: ${storeName}`,
      `${t.email}: ${email}`,
      phone ? `${t.phone}: ${phone}` : '',
      `${t.orders}: ${orders}`,
      `${t.platform}: ${platform}`,
      notes ? `\n${t.notes}:\n${notes}` : '',
    ].filter(Boolean);
    return `mailto:${EMAIL_TO}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(
      bodyLines.join('\n')
    )}`;
  }, [currentLang, email, name, notes, orders, phone, platform, storeName, t]);

  const whatsappHref = useMemo(() => {
    const text =
      currentLang === 'es'
        ? `Hola Nicolas, soy ${name || 'de ' + (storeName || 'mi tienda')}. Envío aprox. ${orders} pedidos/mes (${platform}). ${notes ? `Notas: ${notes}` : ''}`
        : `Hi Nicolas, I'm ${name || 'from ' + (storeName || 'my store')}. We ship approx. ${orders} orders/mo (${platform}). ${notes ? `Notes: ${notes}` : ''}`;
    return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text.trim())}`;
  }, [currentLang, name, notes, orders, platform, storeName]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !storeName.trim() || !email.trim()) {
      setErrorMsg(
        currentLang === 'es'
          ? 'Por favor completa nombre, marca y email profesional.'
          : 'Please complete name, brand, and work email.'
      );
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setErrorMsg(
        currentLang === 'es'
          ? 'Introduce un correo electrónico válido.'
          : 'Please enter a valid email address.'
      );
      return;
    }

    setErrorMsg('');
    setIsSubmitting(true);

    window.setTimeout(() => {
      setIsSubmitting(false);
      setSubmitted(true);
      try {
        confetti({
          particleCount: 55,
          spread: 60,
          origin: { y: 0.65 },
          colors: ['#6B4CBB', '#6CE5E8', '#B7A1FF'],
        });
      } catch {
        // Ignore confetti errors in restricted environments
      }
    }, 350);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0D0A1A]/75 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="quote-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative w-full max-w-xl max-h-[92vh] overflow-y-auto rounded-2xl bg-white border border-[#DCD5E8] shadow-2xl text-[#14111F]">
        {/* Header */}
        <div className="sticky top-0 z-10 bg-white/95 backdrop-blur-sm px-6 py-5 border-b border-[#EFEBF5] flex items-start justify-between gap-4">
          <div>
            <h2 id="quote-modal-title" className="font-display text-xl sm:text-2xl font-bold text-[#14111F]">
              {t.title}
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-[#524C63]">{t.subtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-[#6B647D] hover:text-[#14111F] hover:bg-[#F4F1F8] transition-colors shrink-0"
            aria-label={t.close}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6">
          {submitted ? (
            <div className="py-4 text-center space-y-5">
              <div className="w-14 h-14 mx-auto rounded-full bg-[#6CE5E8]/18 border border-[#0A7377]/25 flex items-center justify-center">
                <CheckCircle2 className="w-7 h-7 text-[#0A7377]" />
              </div>
              <div className="space-y-2 max-w-md mx-auto">
                <h3 className="font-display text-2xl font-bold text-[#14111F]">
                  {t.successTitle}
                </h3>
                <p className="text-sm text-[#524C63] leading-relaxed">{t.successDesc}</p>
              </div>

              <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
                <a
                  href={mailtoHref}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#5B35B5] hover:bg-[#492999] text-white text-sm font-semibold transition-colors"
                >
                  <Mail className="w-4 h-4" />
                  <span>{t.openEmail}</span>
                </a>
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#14111F] hover:bg-[#241E38] text-white text-sm font-semibold transition-colors"
                >
                  <MessageCircle className="w-4 h-4 text-[#6CE5E8]" />
                  <span>WhatsApp</span>
                </a>
              </div>

              <div className="pt-4 border-t border-[#EFEBF5] flex flex-wrap items-center justify-center gap-4 text-xs">
                <a
                  href={BOOKING_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-[#5B35B5] font-semibold hover:underline"
                >
                  <Calendar className="w-3.5 h-3.5" />
                  <span>{translations[currentLang].nav.bookCall}</span>
                </a>
                <button
                  type="button"
                  onClick={onClose}
                  className="text-[#6B647D] hover:text-[#14111F] font-medium"
                >
                  {t.close}
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              {errorMsg && (
                <div className="rounded-xl bg-[#FEF2F2] border border-[#FECACA] px-4 py-2.5 text-xs font-medium text-[#991B1B]">
                  {errorMsg}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="block space-y-1.5">
                  <span className="text-xs font-semibold text-[#3E384E]">{t.name} *</span>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Laura Martínez"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF9FC] border border-[#DCD5E8] text-sm text-[#14111F] focus:outline-none focus:border-[#5B35B5] transition-colors"
                  />
                </label>

                <label className="block space-y-1.5">
                  <span className="text-xs font-semibold text-[#3E384E]">{t.storeName} *</span>
                  <input
                    type="text"
                    required
                    value={storeName}
                    onChange={(e) => setStoreName(e.target.value)}
                    placeholder="Atelier Nord"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF9FC] border border-[#DCD5E8] text-sm text-[#14111F] focus:outline-none focus:border-[#5B35B5] transition-colors"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="block space-y-1.5">
                  <span className="text-xs font-semibold text-[#3E384E]">{t.email} *</span>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="laura@marca.com"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF9FC] border border-[#DCD5E8] text-sm text-[#14111F] focus:outline-none focus:border-[#5B35B5] transition-colors"
                  />
                </label>

                <label className="block space-y-1.5">
                  <span className="text-xs font-semibold text-[#3E384E]">{t.phone}</span>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+34 600 000 000"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF9FC] border border-[#DCD5E8] text-sm text-[#14111F] focus:outline-none focus:border-[#5B35B5] transition-colors"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="block space-y-1.5">
                  <span className="text-xs font-semibold text-[#3E384E]">{t.orders}</span>
                  <input
                    type="number"
                    min={10}
                    step={10}
                    value={orders}
                    onChange={(e) => setOrders(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF9FC] border border-[#DCD5E8] text-sm font-mono tabular text-[#14111F] focus:outline-none focus:border-[#5B35B5] transition-colors"
                  />
                </label>

                <label className="block space-y-1.5">
                  <span className="text-xs font-semibold text-[#3E384E]">{t.platform}</span>
                  <select
                    value={platform}
                    onChange={(e) => setPlatform(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF9FC] border border-[#DCD5E8] text-sm text-[#14111F] focus:outline-none focus:border-[#5B35B5] transition-colors"
                  >
                    {PLATFORMS.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <label className="block space-y-1.5">
                <span className="text-xs font-semibold text-[#3E384E]">{t.notes}</span>
                <textarea
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF9FC] border border-[#DCD5E8] text-sm text-[#14111F] focus:outline-none focus:border-[#5B35B5] transition-colors resize-none"
                />
              </label>

              <div className="pt-2 flex flex-col sm:flex-row items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={onClose}
                  className="w-full sm:w-auto px-5 py-3 rounded-xl text-sm font-medium text-[#524C63] hover:text-[#14111F] hover:bg-[#F4F1F8] transition-colors"
                >
                  {t.close}
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full sm:w-auto px-6 py-3 rounded-xl bg-[#5B35B5] hover:bg-[#492999] disabled:opacity-60 text-white text-sm font-semibold transition-colors"
                >
                  {isSubmitting ? t.submitting : t.submit}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
