import React from 'react';
import { Language } from '../types';
import { CASE_STUDIES } from '../data/integrations';
import { translations } from '../data/translations';

interface CaseStudiesProps {
  currentLang: Language;
}

export const CaseStudies: React.FC<CaseStudiesProps> = ({ currentLang }) => {
  const t = translations[currentLang].cases;

  return (
    <section
      id="casos"
      className="bg-[#F4F1F8] text-[#14111F] py-20 lg:py-24 border-t border-[#E7E2F0]"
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

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {CASE_STUDIES.map((item) => (
            <article
              key={item.brand}
              className="bg-white border border-[#E7E2F0] rounded-2xl p-7 flex flex-col justify-between gap-6 transition-colors hover:border-[#C5B6E6]"
            >
              <div className="space-y-4">
                <div className="flex items-baseline justify-between gap-3">
                  <div>
                    <h3 className="font-display text-lg font-bold text-[#14111F]">
                      {item.brand}
                    </h3>
                    <p className="text-xs text-[#6B647D] mt-0.5">
                      {item.category[currentLang]}
                    </p>
                  </div>
                  <span className="font-mono text-xs font-medium text-[#0A7377] whitespace-nowrap">
                    {item.growth[currentLang]}
                  </span>
                </div>

                <div className="pt-4 border-t border-[#EFEBF5]">
                  <div className="font-display font-mono tabular text-4xl font-bold text-[#5B35B5] tracking-tight">
                    {item.metric}
                  </div>
                  <p className="mt-1 text-xs font-medium text-[#524C63]">
                    {item.metricLabel[currentLang]}
                  </p>
                </div>

                <p className="text-sm text-[#3E384E] leading-relaxed">
                  “{item.quote[currentLang]}”
                </p>
              </div>

              <div className="pt-4 border-t border-[#EFEBF5]">
                <p className="text-sm font-semibold text-[#14111F]">{item.author}</p>
                <p className="text-xs text-[#6B647D] mt-0.5">{item.role[currentLang]}</p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
};
