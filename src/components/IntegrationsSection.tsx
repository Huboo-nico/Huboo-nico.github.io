import React, { useState } from 'react';
import { Check, Clock, ArrowRight, Layers } from 'lucide-react';
import { Language } from '../types';
import { translations } from '../data/translations';
import { INTEGRATIONS } from '../data/integrations';

interface IntegrationsSectionProps {
  currentLang: Language;
  onOpenQuoteModal: () => void;
}

type CategoryFilter = 'all' | 'ecommerce' | 'marketplace' | 'social' | 'erp';

export const IntegrationsSection: React.FC<IntegrationsSectionProps> = ({
  currentLang,
  onOpenQuoteModal,
}) => {
  const t = translations[currentLang].ecosystem;
  const [filter, setFilter] = useState<CategoryFilter>('all');
  const [testingId, setTestingId] = useState<string | null>(null);

  const filtered =
    filter === 'all' ? INTEGRATIONS : INTEGRATIONS.filter((i) => i.category === filter);

  const handleSimulateSync = (id: string) => {
    setTestingId(id);
    setTimeout(() => {
      setTestingId((prev) => (prev === id ? null : prev));
    }, 2000);
  };

  const tabs: Array<{ id: CategoryFilter; label: string }> = [
    { id: 'all', label: t.filterAll },
    { id: 'ecommerce', label: t.filterEcommerce },
    { id: 'marketplace', label: t.filterMarketplace },
    { id: 'social', label: t.filterSocial },
    { id: 'erp', label: t.filterErp },
  ];

  return (
    <section
      id="integraciones"
      className="py-20 lg:py-28 bg-[#F4F1F8] border-t border-[#E7E2F0]"
    >
      <div className="max-w-7xl mx-auto px-5 sm:px-6 lg:px-8">
        <div className="max-w-2xl space-y-3 mb-12">
          <p className="text-xs font-medium text-[#5B35B5] tracking-wide">{t.kicker}</p>
          <h2 className="text-3xl sm:text-5xl font-bold tracking-tight leading-[1.08] text-balance text-[#14111F]">
            {t.title}
          </h2>
          <p className="text-base text-[#544E63] leading-relaxed">{t.subtitle}</p>
        </div>

        {/* Asymmetric Bento showcase featuring the real Huboo apps.png & dashboard.png assets */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-14 items-stretch">
          <div className="lg:col-span-5 rounded-2xl bg-white border border-[#E5DFEF] overflow-hidden flex flex-col justify-between">
            <div className="p-6 space-y-2">
              <span className="font-mono text-xs text-[#5B35B5] font-semibold">01</span>
              <h3 className="text-xl font-bold text-[#14111F]">{t.pillars[0].title}</h3>
              <p className="text-sm text-[#544E63] leading-relaxed">{t.pillars[0].desc}</p>
            </div>
            <div className="relative h-56 sm:h-64 bg-[#F6F3FB] border-t border-[#ECE7F4]">
              <img
                src="/apps.png"
                alt={t.pillars[0].title}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
                onError={(e) => {
                  const target = e.currentTarget;
                  target.style.display = 'none';
                  const fallback = target.nextElementSibling as HTMLElement | null;
                  if (fallback) fallback.style.display = 'flex';
                }}
              />
              <div className="hidden w-full h-full items-center justify-center text-[#5B35B5]">
                <Layers className="w-8 h-8" />
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 rounded-2xl bg-white border border-[#E5DFEF] overflow-hidden flex flex-col justify-between">
            <div className="p-6 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
              <div className="space-y-2 max-w-md">
                <span className="font-mono text-xs text-[#0A7377] font-semibold">02 · 03</span>
                <h3 className="text-xl font-bold text-[#14111F]">{t.pillars[2].title}</h3>
                <p className="text-sm text-[#544E63] leading-relaxed">{t.pillars[2].desc}</p>
              </div>
              <div className="text-left sm:text-right shrink-0">
                <span className="font-display font-mono tabular text-2xl font-bold text-[#14111F] block">
                  &lt; 1 s
                </span>
                <span className="text-xs text-[#6B647A]">
                  {currentLang === 'es' ? 'Actualización stock' : 'Stock sync latency'}
                </span>
              </div>
            </div>
            <div className="relative h-56 sm:h-64 bg-[#0D0A1A] border-t border-[#ECE7F4]">
              <img
                src="/dashboard.png"
                alt={t.pillars[2].title}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover object-top"
                onError={(e) => {
                  const target = e.currentTarget;
                  target.style.display = 'none';
                  const fallback = target.nextElementSibling as HTMLElement | null;
                  if (fallback) fallback.style.display = 'flex';
                }}
              />
              <div className="hidden w-full h-full items-center justify-center text-white/70">
                <Layers className="w-8 h-8" />
              </div>
            </div>
          </div>
        </div>

        {/* Interactive segmented filter tabs */}
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[#EAE4F3]">
            {tabs.map((tab) => {
              const active = filter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilter(tab.id)}
                  className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-white text-[#14111F] shadow-sm'
                      : 'text-[#5A536A] hover:text-[#14111F]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <span className="text-xs font-mono tabular text-[#6B647A]">
            {filtered.length} / {INTEGRATIONS.length}
          </span>
        </div>

        {/* Clean integration cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((item) => {
            const isOk = testingId === item.id;
            return (
              <div
                key={item.id}
                className="p-6 rounded-2xl bg-white border border-[#E5DFEF] flex flex-col justify-between gap-5"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs text-[#6B647A]">
                    <span className="font-medium text-[#0A7377]">{item.label[currentLang]}</span>
                    <span className="inline-flex items-center gap-1 font-mono tabular">
                      <Clock className="w-3 h-3" />
                      {item.timeToSetup[currentLang]}
                    </span>
                  </div>
                  <h4 className="text-base font-bold text-[#14111F]">{item.name}</h4>
                  <p className="text-sm text-[#5A536A] leading-relaxed">
                    {item.description[currentLang]}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => handleSimulateSync(item.id)}
                  className={`self-start inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg transition-colors whitespace-nowrap ${
                    isOk
                      ? 'bg-[#E5F7F7] text-[#0A7377]'
                      : 'bg-[#F2EEF8] text-[#4E2F9F] hover:bg-[#E7E0F4]'
                  }`}
                >
                  {isOk ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span>{t.syncOk}</span>
                    </>
                  ) : (
                    <>
                      <span>{t.testBtn}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </>
                  )}
                </button>
              </div>
            );
          })}
        </div>

        {/* Custom API row */}
        <div className="mt-10 pt-8 border-t border-[#DFD8EB] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h4 className="text-base font-bold text-[#14111F]">{t.customApiTitle}</h4>
            <p className="text-sm text-[#5A536A]">{t.customApiDesc}</p>
          </div>
          <button
            type="button"
            onClick={onOpenQuoteModal}
            className="px-5 py-2.5 rounded-xl bg-[#14111F] hover:bg-[#5B35B5] text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
          >
            {t.customApiBtn}
          </button>
        </div>
      </div>
    </section>
  );
};
