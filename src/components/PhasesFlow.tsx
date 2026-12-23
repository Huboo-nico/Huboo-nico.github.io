import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Package } from 'lucide-react';
import editorialPackagingImg from '../assets/images/huboo_editorial_packaging_1798025602192.jpg';
import { Language } from '../types';
import { translations } from '../data/translations';

interface PhasesFlowProps {
  currentLang: Language;
}

export const PhasesFlow: React.FC<PhasesFlowProps> = ({ currentLang }) => {
  const t = translations[currentLang].flow;
  const [activeStep, setActiveStep] = useState(0);

  const steps = t.steps.map((s, idx) => ({
    ...s,
    resolvedImage: idx === 2 ? editorialPackagingImg : s.image,
  }));

  const current = steps[activeStep];

  return (
    <section id="soluciones" className="py-20 lg:py-28 bg-[#FAF9FC]">
      <div className="max-w-7xl mx-auto px-5 sm:px-6 lg:px-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-12">
          <div className="max-w-2xl space-y-3">
            <p className="text-xs font-medium text-[#5B35B5] tracking-wide">{t.kicker}</p>
            <h2 className="text-3xl sm:text-5xl font-bold tracking-tight leading-[1.08] text-balance text-[#14111F]">
              {t.title}
            </h2>
          </div>
          <p className="text-sm sm:text-base text-[#544E63] max-w-md leading-relaxed">
            {t.subtitle}
          </p>
        </div>

        {/* Clean segmented numbered tab strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 border-y border-[#E5DFEF] divide-x divide-[#E5DFEF] mb-10">
          {steps.map((step, idx) => {
            const active = activeStep === idx;
            return (
              <button
                key={step.num}
                type="button"
                onClick={() => setActiveStep(idx)}
                className={`p-5 text-left transition-colors relative ${
                  active ? 'bg-white text-[#14111F]' : 'bg-transparent text-[#6A627A] hover:text-[#14111F] hover:bg-white/50'
                }`}
              >
                <span
                  className={`font-mono text-xs font-semibold block mb-2 ${
                    active ? 'text-[#5B35B5]' : 'text-[#8C849C]'
                  }`}
                >
                  {step.num}
                </span>
                <span className="font-display font-bold text-sm sm:text-base block leading-snug">
                  {step.name}
                </span>
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#5B35B5]"
                  />
                )}
              </button>
            );
          })}
        </div>

        {/* Balanced 2-column detail view */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              <p className="text-xs font-medium text-[#0A7377]">
                {current.num} · {current.subtitle}
              </p>
              <h3 className="text-2xl sm:text-4xl font-bold text-[#14111F] tracking-tight">
                {current.name}
              </h3>
              <p className="text-base text-[#524C61] leading-relaxed">
                {current.description}
              </p>
            </div>

            <ul className="divide-y divide-[#EAE5F2] border-y border-[#EAE5F2]">
              {current.bullets.map((bullet) => (
                <li key={bullet} className="py-3.5 flex items-start gap-3 text-sm text-[#2A2536]">
                  <Check className="w-4 h-4 text-[#0A7377] shrink-0 mt-0.5" />
                  <span>{bullet}</span>
                </li>
              ))}
            </ul>

            <div className="flex items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() =>
                  setActiveStep((prev) => (prev > 0 ? prev - 1 : steps.length - 1))
                }
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg border border-[#DCD5E8] bg-white hover:border-[#5B35B5] text-xs font-semibold text-[#14111F] transition-colors whitespace-nowrap"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>{t.prev}</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  setActiveStep((prev) => (prev < steps.length - 1 ? prev + 1 : 0))
                }
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#14111F] hover:bg-[#5B35B5] text-xs font-semibold text-white transition-colors whitespace-nowrap"
              >
                <span>{t.next}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="lg:col-span-6 flex flex-col">
            <div className="relative rounded-2xl overflow-hidden border border-[#E5DFEF] bg-[#EFEAF6] flex-1 min-h-[320px] lg:min-h-[420px]">
              <img
                key={current.num}
                src={current.resolvedImage}
                alt={current.name}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover animate-fade-up"
                onError={(e) => {
                  const target = e.currentTarget;
                  target.style.display = 'none';
                  const fallback = target.nextElementSibling as HTMLElement | null;
                  if (fallback) fallback.style.display = 'flex';
                }}
              />
              <div className="hidden w-full h-full items-center justify-center flex-col gap-2 text-[#5B35B5] p-6 text-center bg-gradient-to-br from-[#F3EFFA] to-[#E6F7F8]">
                <Package className="w-9 h-9" />
                <span className="text-sm font-semibold">{current.name}</span>
              </div>
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/30 to-transparent p-5">
                <p className="text-xs font-medium text-white/90">{current.caption}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
