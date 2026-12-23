import React, { useState } from 'react';
import { ArrowRight, CheckCircle2, MapPin, Package, Search, Truck } from 'lucide-react';
import { Language } from '../types';
import { translations } from '../data/translations';

interface TrackingDemoProps {
  currentLang: Language;
}

interface DemoShipment {
  id: string;
  city: string;
  carrier: string;
  activeStep: number;
  etaKey: 'today' | 'tomorrow';
  items: Record<Language, string>;
}

const DEMO_SHIPMENTS: DemoShipment[] = [
  {
    id: '#HB-MAD-8921',
    city: 'Madrid, ES',
    carrier: 'GLS Express 24h',
    activeStep: 3,
    etaKey: 'today',
    items: {
      es: '2 artículos · Empaque personalizado',
      en: '2 items · Branded packaging',
    },
  },
  {
    id: '#HB-BCN-4410',
    city: 'Barcelona, ES',
    carrier: 'SEUR 24',
    activeStep: 2,
    etaKey: 'tomorrow',
    items: {
      es: '3 artículos · Caja corporativa kraft',
      en: '3 items · Custom kraft mailer',
    },
  },
  {
    id: '#HB-PAR-7302',
    city: 'Paris, FR',
    carrier: 'DHL Parcel Connect',
    activeStep: 1,
    etaKey: 'tomorrow',
    items: {
      es: '1 artículo · Estuche protector',
      en: '1 item · Protective gift box',
    },
  },
];

export const TrackingDemo: React.FC<TrackingDemoProps> = ({ currentLang }) => {
  const t = translations[currentLang].trackingDemo;
  const [query, setQuery] = useState(DEMO_SHIPMENTS[0].id);
  const [activeOrder, setActiveOrder] = useState<DemoShipment>(DEMO_SHIPMENTS[0]);

  const handleLookup = (e: React.FormEvent) => {
    e.preventDefault();
    const normalized = query.trim().toUpperCase();
    if (!normalized) return;
    const found = DEMO_SHIPMENTS.find(
      (s) => s.id.toUpperCase() === normalized || s.id.replace('#', '').toUpperCase() === normalized
    );
    if (found) {
      setActiveOrder(found);
      setQuery(found.id);
    } else {
      setActiveOrder({
        id: normalized.startsWith('#') ? normalized : `#${normalized}`,
        city: currentLang === 'es' ? 'Valencia, ES' : 'Valencia, ES',
        carrier: 'Correos Express',
        activeStep: 2,
        etaKey: 'tomorrow',
        items: {
          es: t.itemsLabel,
          en: t.itemsLabel,
        },
      });
    }
  };

  const selectSample = (sample: DemoShipment) => {
    setQuery(sample.id);
    setActiveOrder(sample);
  };

  const etaText =
    activeOrder.etaKey === 'today'
      ? t.etaToday
      : currentLang === 'es'
        ? 'Mañana antes de las 14:00 h'
        : 'Tomorrow before 14:00';

  const stepIcons = [Package, CheckCircle2, Truck, MapPin];

  return (
    <section
      id="seguimiento"
      className="bg-[#FAF9FC] text-[#14111F] py-20 lg:py-24 border-t border-[#E7E2F0]"
    >
      <div className="max-w-7xl mx-auto px-5 sm:px-6 lg:px-8">
        <div className="max-w-2xl mb-12 space-y-3">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#5B35B5]">
            {t.kicker}
          </p>
          <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#14111F] text-balance">
            {t.title}
          </h2>
          <p className="text-base text-[#524C63] leading-relaxed">
            {t.subtitle}
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Lookup panel */}
          <div className="lg:col-span-5 bg-white border border-[#E7E2F0] rounded-2xl p-6 sm:p-7 space-y-6">
            <form onSubmit={handleLookup} className="space-y-3">
              <div className="relative">
                <Search className="w-4 h-4 text-[#746D85] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={t.inputPlaceholder}
                  aria-label={t.inputPlaceholder}
                  className="w-full pl-10 pr-4 py-3 rounded-xl bg-[#FAF9FC] border border-[#DCD5E8] text-sm font-mono text-[#14111F] placeholder:text-[#8E87A0] focus:outline-none focus:border-[#5B35B5] transition-colors"
                />
              </div>
              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#14111F] hover:bg-[#5B35B5] text-white text-sm font-semibold transition-colors"
              >
                <span>{t.trackBtn}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>

            <div className="pt-4 border-t border-[#EFEBF5] space-y-2.5">
              <p className="text-xs font-medium text-[#6B647D]">{t.quickSelect}</p>
              <div className="flex flex-wrap gap-2">
                {DEMO_SHIPMENTS.map((sample) => {
                  const isActive = activeOrder.id === sample.id;
                  return (
                    <button
                      key={sample.id}
                      type="button"
                      onClick={() => selectSample(sample)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-mono font-medium border transition-colors ${
                        isActive
                          ? 'bg-[#5B35B5] border-[#5B35B5] text-white'
                          : 'bg-[#FAF9FC] border-[#DCD5E8] text-[#3E384E] hover:border-[#5B35B5] hover:text-[#5B35B5]'
                      }`}
                    >
                      {sample.id}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="pt-4 border-t border-[#EFEBF5] grid grid-cols-2 gap-4">
              <div>
                <p className="text-[11px] uppercase tracking-wider text-[#746D85]">
                  {t.recipientLabel}
                </p>
                <p className="mt-1 text-sm font-semibold text-[#14111F]">{activeOrder.city}</p>
              </div>
              <div>
                <p className="text-[11px] uppercase tracking-wider text-[#746D85]">
                  {t.etaLabel}
                </p>
                <p className="mt-1 text-sm font-semibold text-[#0A7377]">{etaText}</p>
              </div>
              <div className="col-span-2 flex items-center justify-between pt-3 border-t border-[#EFEBF5] text-xs text-[#524C63]">
                <span>{activeOrder.items[currentLang]}</span>
                <span className="font-mono font-semibold text-[#14111F]">
                  {activeOrder.carrier}
                </span>
              </div>
            </div>
          </div>

          {/* Hairline vertical milestone timeline */}
          <div className="lg:col-span-7 bg-[#0D0A1A] text-white rounded-2xl border border-white/10 p-6 sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-6 mb-6 border-b border-white/10">
              <div>
                <p className="text-[11px] font-mono uppercase tracking-[0.14em] text-[#6CE5E8]">
                  {activeOrder.carrier}
                </p>
                <h3 className="mt-1 font-mono text-2xl font-semibold text-white tabular">
                  {activeOrder.id}
                </h3>
              </div>
              <span className="text-xs font-mono text-white/70 tabular">
                {activeOrder.activeStep + 1} / {t.milestones.length}
              </span>
            </div>

            <ol className="space-y-0">
              {t.milestones.map((step, index) => {
                const Icon = stepIcons[index] ?? CheckCircle2;
                const isDone = index <= activeOrder.activeStep;
                const isCurrent = index === activeOrder.activeStep;
                const isLast = index === t.milestones.length - 1;

                return (
                  <li key={step.title} className="relative flex gap-5 pb-7 last:pb-0">
                    {!isLast && (
                      <span
                        aria-hidden="true"
                        className={`absolute left-[17px] top-10 bottom-0 w-px ${
                          index < activeOrder.activeStep ? 'bg-[#6CE5E8]/60' : 'bg-white/12'
                        }`}
                      />
                    )}
                    <div
                      className={`relative z-10 w-9 h-9 rounded-full shrink-0 flex items-center justify-center border transition-colors ${
                        isCurrent
                          ? 'bg-[#6B4CBB] border-[#B7A1FF] text-white'
                          : isDone
                            ? 'bg-[#6CE5E8]/15 border-[#6CE5E8]/50 text-[#6CE5E8]'
                            : 'bg-white/5 border-white/15 text-white/35'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="flex-1 min-w-0 pt-1">
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <h4
                          className={`text-sm sm:text-base font-semibold ${
                            isDone ? 'text-white' : 'text-white/45'
                          }`}
                        >
                          {step.title}
                        </h4>
                        <span
                          className={`font-mono text-xs tabular ${
                            isCurrent ? 'text-[#6CE5E8]' : isDone ? 'text-white/65' : 'text-white/35'
                          }`}
                        >
                          {step.time} CET
                        </span>
                      </div>
                      <p
                        className={`mt-1 text-sm leading-relaxed ${
                          isDone ? 'text-white/70' : 'text-white/35'
                        }`}
                      >
                        {step.desc}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ol>
          </div>
        </div>
      </div>
    </section>
  );
};
