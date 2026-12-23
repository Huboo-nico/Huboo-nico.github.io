import React, { useId, useState } from 'react';
import { ArrowRight, Check } from 'lucide-react';
import { Language, QuoteInitialData } from '../types';
import { translations } from '../data/translations';

interface CalculatorProps {
  currentLang: Language;
  onOpenQuoteWithData: (data: QuoteInitialData) => void;
}

export const Calculator: React.FC<CalculatorProps> = ({
  currentLang,
  onOpenQuoteWithData,
}) => {
  const t = translations[currentLang].calculator;
  const ordersId = useId();
  const itemsId = useId();

  const [orders, setOrders] = useState(1200);
  const [itemsPerOrder, setItemsPerOrder] = useState(2);
  const [storageTier, setStorageTier] = useState(1);
  const [destTier, setDestTier] = useState(0);

  const minutesPerOrder = 5.5 + (itemsPerOrder - 1) * 1.1;
  const hoursSavedPerMonth = Math.round((orders * minutesPerOrder) / 60);
  const savingsRate = destTier === 2 ? 2.6 : destTier === 1 ? 2.05 : 1.75;
  const estimatedSavingsEuro = Math.round(orders * savingsRate);
  const accuracy = '99.85%';

  return (
    <section
      id="calculadora"
      className="py-20 lg:py-28 bg-[#FAF9FC] border-t border-[#EAE5F2]"
    >
      <div className="max-w-7xl mx-auto px-5 sm:px-6 lg:px-8">
        <div className="max-w-2xl space-y-3 mb-12">
          <p className="text-xs font-medium text-[#5B35B5] tracking-wide">{t.kicker}</p>
          <h2 className="text-3xl sm:text-5xl font-bold tracking-tight leading-[1.08] text-balance text-[#14111F]">
            {t.title}
          </h2>
          <p className="text-base text-[#544E63] leading-relaxed">{t.subtitle}</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Controls */}
          <div className="lg:col-span-7 rounded-2xl bg-white border border-[#E5DFEF] p-6 sm:p-8 flex flex-col justify-between gap-7">
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-3">
                <label htmlFor={ordersId} className="text-sm font-semibold text-[#14111F]">
                  {t.monthlyOrders}
                </label>
                <span className="font-mono tabular text-base font-semibold text-[#5B35B5]">
                  {orders.toLocaleString(currentLang === 'es' ? 'es-ES' : 'en-US')} {t.ordersUnit}
                </span>
              </div>
              <input
                id={ordersId}
                type="range"
                min={100}
                max={10000}
                step={100}
                value={orders}
                onChange={(e) => setOrders(Number(e.target.value))}
                className="w-full huboo-range"
              />
              <div className="flex justify-between text-[11px] font-mono text-[#8A8399]">
                <span>100</span>
                <span>2,500</span>
                <span>5,000</span>
                <span>10,000+</span>
              </div>
            </div>

            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-3">
                <label htmlFor={itemsId} className="text-sm font-semibold text-[#14111F]">
                  {t.itemsPerOrder}
                </label>
                <span className="font-mono tabular text-sm font-semibold text-[#14111F]">
                  {itemsPerOrder} {itemsPerOrder === 1 ? t.itemSingular : t.itemPlural}
                </span>
              </div>
              <input
                id={itemsId}
                type="range"
                min={1}
                max={6}
                step={1}
                value={itemsPerOrder}
                onChange={(e) => setItemsPerOrder(Number(e.target.value))}
                className="w-full huboo-range"
              />
            </div>

            <div className="space-y-2.5">
              <span className="text-sm font-semibold text-[#14111F] block">{t.storageNeed}</span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {t.storageOptions.map((opt, idx) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setStorageTier(idx)}
                    className={`py-2.5 px-3.5 rounded-xl text-xs font-semibold text-left border transition-colors ${
                      storageTier === idx
                        ? 'bg-[#14111F] text-white border-[#14111F]'
                        : 'bg-[#FAF9FC] text-[#474157] border-[#E5DFEF] hover:border-[#5B35B5]'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2.5">
              <span className="text-sm font-semibold text-[#14111F] block">{t.destinations}</span>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {t.destOptions.map((opt, idx) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setDestTier(idx)}
                    className={`py-2.5 px-3 rounded-xl text-xs font-semibold text-center border transition-colors ${
                      destTier === idx
                        ? 'bg-[#0A7377] text-white border-[#0A7377]'
                        : 'bg-[#FAF9FC] text-[#474157] border-[#E5DFEF] hover:border-[#0A7377]'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Results panel */}
          <div className="lg:col-span-5 rounded-2xl bg-[#140F28] text-white p-6 sm:p-8 flex flex-col justify-between gap-8">
            <div className="space-y-6">
              <p className="text-xs font-medium text-[#6CE5E8]">{t.resultsTitle}</p>

              <div className="divide-y divide-white/10">
                <div className="pb-5">
                  <p className="text-xs text-white/60">{t.hoursLabel}</p>
                  <p className="font-display font-mono tabular text-4xl font-bold text-white mt-1">
                    ~{hoursSavedPerMonth.toLocaleString(currentLang === 'es' ? 'es-ES' : 'en-US')} h
                  </p>
                  <p className="text-xs text-white/55 mt-1">{t.hoursSub}</p>
                </div>

                <div className="py-5">
                  <p className="text-xs text-white/60">{t.savingsLabel}</p>
                  <p className="font-display font-mono tabular text-4xl font-bold text-[#6CE5E8] mt-1">
                    ~€{estimatedSavingsEuro.toLocaleString(currentLang === 'es' ? 'es-ES' : 'en-US')}
                  </p>
                  <p className="text-xs text-white/55 mt-1">{t.savingsSub}</p>
                </div>

                <div className="pt-5 flex items-center justify-between text-sm">
                  <span className="text-white/65">{t.accuracyLabel}</span>
                  <span className="font-mono tabular font-semibold text-white">{accuracy}</span>
                </div>
              </div>

              <div className="space-y-2 pt-2 text-xs text-white/75">
                <div className="flex items-start gap-2">
                  <Check className="w-4 h-4 text-[#6CE5E8] shrink-0 mt-0.5" />
                  <span>{t.noteCarrier}</span>
                </div>
                <div className="flex items-start gap-2">
                  <Check className="w-4 h-4 text-[#6CE5E8] shrink-0 mt-0.5" />
                  <span>{t.notePack}</span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() =>
                onOpenQuoteWithData({
                  orders,
                  storage: t.storageOptions[storageTier],
                  dest: t.destOptions[destTier],
                })
              }
              className="w-full py-3.5 px-5 rounded-xl bg-[#6CE5E8] hover:bg-white text-[#0D0A1A] text-sm font-semibold transition-colors flex items-center justify-center gap-2 whitespace-nowrap"
            >
              <span>{t.ctaCalculate}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};
