import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Check, Copy, Play, RefreshCw, Terminal } from 'lucide-react';
import { Integration, Language } from '../types';
import { translations } from '../data/translations';
import { INTEGRATIONS } from '../data/integrations';

interface IntegrationsSectionProps {
  currentLang: Language;
  onOpenQuoteModal: () => void;
}

type CategoryFilter = 'all' | 'ecommerce' | 'marketplace' | 'social' | 'erp';
type InspectorTab = 'webhook' | 'inventory' | 'label';

const ORDER_SAMPLES: Record<
  string,
  { orderId: string; hub: string; carrier: string; sku: string; qty: number; city: string }
> = {
  shopify: { orderId: 'SH-40912', hub: 'MAD-01', carrier: 'GLS 24h', sku: 'SERUM-30ML', qty: 2, city: 'Madrid' },
  woocommerce: { orderId: 'WC-8842', hub: 'BCN-02', carrier: 'SEUR 24', sku: 'TEE-BLK-M', qty: 1, city: 'Barcelona' },
  tiktok: { orderId: 'TT-99231', hub: 'MAD-01', carrier: 'Correos Exp.', sku: 'LIP-DUO-04', qty: 3, city: 'Valencia' },
  amazon: { orderId: 'AMZ-117-54', hub: 'MAD-01', carrier: 'DHL Parcel', sku: 'WHEY-1KG', qty: 1, city: 'Sevilla' },
  miravia: { orderId: 'MV-20419', hub: 'BCN-02', carrier: 'GLS 24h', sku: 'BAG-MINI-CRM', qty: 1, city: 'Bilbao' },
  prestashop: { orderId: 'PS-10443', hub: 'MAD-01', carrier: 'SEUR 24', sku: 'COFFEE-500G', qty: 2, city: 'Málaga' },
  magento: { orderId: 'AC-77310', hub: 'BCN-02', carrier: 'DHL Express', sku: 'LAMP-ARC-02', qty: 1, city: 'París' },
  bigcommerce: { orderId: 'BC-31802', hub: 'BRI-01', carrier: 'DPD UK', sku: 'MUG-SET-4', qty: 1, city: 'Londres' },
  holded: { orderId: 'HLD-6509', hub: 'MAD-01', carrier: 'SEUR B2B', sku: 'PACK-PRO-10', qty: 4, city: 'Zaragoza' },
  instagram: { orderId: 'IG-55201', hub: 'BCN-02', carrier: 'Paack Next', sku: 'SUN-FRAME-09', qty: 1, city: 'Lisboa' },
};

export const IntegrationsSection: React.FC<IntegrationsSectionProps> = ({
  currentLang,
  onOpenQuoteModal,
}) => {
  const t = translations[currentLang].ecosystem;
  const [filter, setFilter] = useState<CategoryFilter>('all');
  const [selectedId, setSelectedId] = useState<string>(INTEGRATIONS[0].id);
  const [inspectorTab, setInspectorTab] = useState<InspectorTab>('webhook');
  const [simStep, setSimStep] = useState<number>(3); // 0=idle, 1=received, 2=routed, 3=done
  const [isSimulating, setIsSimulating] = useState(false);
  const [copiedKey, setCopiedKey] = useState<'payload' | 'endpoint' | null>(null);
  const timersRef = useRef<number[]>([]);
  const copyTimerRef = useRef<number | undefined>(undefined);

  const filtered = useMemo(
    () => (filter === 'all' ? INTEGRATIONS : INTEGRATIONS.filter((i) => i.category === filter)),
    [filter]
  );

  const selectedIntegration: Integration = useMemo(
    () => INTEGRATIONS.find((i) => i.id === selectedId) ?? INTEGRATIONS[0],
    [selectedId]
  );

  const sample = ORDER_SAMPLES[selectedIntegration.id] ?? ORDER_SAMPLES.shopify;

  const clearTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  useEffect(() => {
    return () => {
      clearTimers();
      window.clearTimeout(copyTimerRef.current);
    };
  }, []);

  const runSimulation = (targetId?: string) => {
    clearTimers();
    if (targetId && targetId !== selectedId) {
      setSelectedId(targetId);
    }
    setIsSimulating(true);
    setSimStep(1);
    timersRef.current.push(
      window.setTimeout(() => setSimStep(2), 420),
      window.setTimeout(() => {
        setSimStep(3);
        setIsSimulating(false);
      }, 920)
    );
  };

  const tabs: Array<{ id: CategoryFilter; label: string }> = [
    { id: 'all', label: t.filterAll },
    { id: 'ecommerce', label: t.filterEcommerce },
    { id: 'marketplace', label: t.filterMarketplace },
    { id: 'social', label: t.filterSocial },
    { id: 'erp', label: t.filterErp },
  ];

  const inspectorCopy = currentLang === 'es'
    ? {
        simulateBtn: 'Simular flujo',
        simulating: 'Sincronizando...',
        tabWebhook: 'Webhook JSON',
        tabInventory: 'Sync de stock',
        tabLabel: 'Etiqueta carrier',
        step1Title: 'Pedido recibido',
        step1Desc: `Entrada automática desde ${selectedIntegration.name}`,
        step2Title: 'Motor Huboo',
        step2Desc: `Asignado hub ${sample.hub} · picking verificado`,
        step3Title: 'Respuesta a tienda',
        step3Desc: `Tracking ${sample.carrier} devuelto y stock actualizado`,
        copyBtn: 'Copiar',
        copiedBtn: 'Copiado',
        metrics: [
          { value: '10+', label: 'Conectores nativos' },
          { value: '< 1 s', label: 'Latencia de stock' },
          { value: 'REST', label: 'Open API + Webhooks' },
        ],
        directoryLabel: 'Directorio interactivo — pulsa cualquier canal para inspeccionar su flujo',
        colChannel: 'Canal',
        colMode: 'Conexión',
        colSetup: 'Alta',
        colAction: 'Prueba',
        inspectBtn: 'Simular',
        activeBtn: 'En vista',
        endpointLabel: 'Endpoint Open API',
      }
    : {
        simulateBtn: 'Simulate flow',
        simulating: 'Syncing...',
        tabWebhook: 'Webhook JSON',
        tabInventory: 'Stock sync',
        tabLabel: 'Carrier label',
        step1Title: 'Order received',
        step1Desc: `Automatic ingest from ${selectedIntegration.name}`,
        step2Title: 'Huboo Engine',
        step2Desc: `Assigned ${sample.hub} hub · SKU check passed`,
        step3Title: 'Store callback',
        step3Desc: `${sample.carrier} tracking returned & stock updated`,
        copyBtn: 'Copy',
        copiedBtn: 'Copied',
        metrics: [
          { value: '10+', label: 'Native connectors' },
          { value: '< 1 s', label: 'Stock sync latency' },
          { value: 'REST', label: 'Open API + Webhooks' },
        ],
        directoryLabel: 'Interactive directory — click any channel to inspect its live payload',
        colChannel: 'Channel',
        colMode: 'Connector',
        colSetup: 'Setup',
        colAction: 'Test',
        inspectBtn: 'Simulate',
        activeBtn: 'Inspecting',
        endpointLabel: 'Open API endpoint',
      };

  const payloadText = useMemo(() => {
    if (inspectorTab === 'inventory') {
      return JSON.stringify(
        {
          event: 'inventory.updated',
          channel: selectedIntegration.id,
          hub: sample.hub,
          sku: sample.sku,
          available_units: 148 - sample.qty,
          reserved_units: sample.qty,
          synced_at_ms: 184,
        },
        null,
        2
      );
    }
    if (inspectorTab === 'label') {
      return JSON.stringify(
        {
          event: 'shipment.dispatched',
          order_id: sample.orderId,
          origin_hub: sample.hub,
          destination_city: sample.city,
          carrier: sample.carrier,
          tracking_code: `HB${sample.orderId.replace(/[^A-Z0-9]/g, '')}ES`,
          status: 'manifest_closed',
        },
        null,
        2
      );
    }
    return JSON.stringify(
      {
        event: 'order.created',
        source: selectedIntegration.id,
        order_id: sample.orderId,
        items: [{ sku: sample.sku, quantity: sample.qty }],
        routing_rule: 'lowest_transit_time',
        signature: 'hmac-sha256: verified',
      },
      null,
      2
    );
  }, [inspectorTab, selectedIntegration.id, sample]);

  const handleCopy = (text: string, target: 'payload' | 'endpoint') => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedKey(target);
    window.clearTimeout(copyTimerRef.current);
    copyTimerRef.current = window.setTimeout(() => {
      setCopiedKey((prev) => (prev === target ? null : prev));
    }, 1600);
  };

  const pipelineSteps = [
    { num: '01', title: inspectorCopy.step1Title, desc: inspectorCopy.step1Desc, ms: '112 ms' },
    { num: '02', title: inspectorCopy.step2Title, desc: inspectorCopy.step2Desc, ms: '240 ms' },
    { num: '03', title: inspectorCopy.step3Title, desc: inspectorCopy.step3Desc, ms: '168 ms' },
  ];

  const curlEndpoint = `POST https://api.huboo.com/v1/orders`;

  return (
    <section
      id="integraciones"
      className="py-20 lg:py-28 bg-[#FAF9FC] border-t border-[#E7E2F0] text-[#14111F]"
    >
      <div className="max-w-7xl mx-auto px-5 sm:px-6 lg:px-8">
        {/* Editorial split header + quiet typographic metrics */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end pb-12 border-b border-[#E5DFEF]">
          <div className="lg:col-span-7 space-y-3">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#5B35B5]">
              {t.kicker}
            </p>
            <h2 className="font-display text-3xl sm:text-5xl font-bold tracking-tight leading-[1.06] text-balance text-[#14111F]">
              {t.title}
            </h2>
            <p className="text-base text-[#524C63] leading-relaxed max-w-2xl">
              {t.subtitle}
            </p>
          </div>

          <div className="lg:col-span-5 grid grid-cols-3 gap-5 pt-2 lg:pt-0">
            {inspectorCopy.metrics.map((metric) => (
              <div key={metric.label} className="space-y-1">
                <div className="font-display font-mono tabular text-2xl sm:text-3xl font-bold text-[#14111F]">
                  {metric.value}
                </div>
                <p className="text-xs text-[#6B647D] leading-snug">{metric.label}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Pure-text & interaction Live Flow Inspector (zero stock images) */}
        <div className="mt-10 rounded-3xl bg-[#0D0A1A] text-white border border-white/10 overflow-hidden">
          {/* Top toolbar */}
          <div className="px-6 py-4 border-b border-white/10 flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-3 min-w-0">
              <Terminal className="w-4 h-4 text-[#6CE5E8] shrink-0" />
              <span className="font-display font-bold text-base text-white truncate">
                {selectedIntegration.name}
              </span>
              <span className="text-white/30" aria-hidden="true">·</span>
              <span className="text-xs font-mono text-[#6CE5E8] truncate">
                {selectedIntegration.label[currentLang]}
              </span>
            </div>

            <button
              type="button"
              onClick={() => runSimulation()}
              disabled={isSimulating}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#6B4CBB] hover:bg-[#7D5DD1] disabled:opacity-75 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
            >
              {isSimulating ? (
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Play className="w-3.5 h-3.5 fill-current" />
              )}
              <span>{isSimulating ? inspectorCopy.simulating : inspectorCopy.simulateBtn}</span>
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12">
            {/* Left: Interactive 3-step live pipeline */}
            <div className="lg:col-span-6 p-6 sm:p-8 lg:border-r border-b lg:border-b-0 border-white/10 flex flex-col justify-between gap-8">
              <div className="space-y-0">
                {pipelineSteps.map((step, index) => {
                  const stepNum = index + 1;
                  const reached = simStep >= stepNum;
                  const active = isSimulating && simStep === stepNum;
                  const isLast = index === pipelineSteps.length - 1;

                  return (
                    <div key={step.num} className="relative flex gap-4 pb-7 last:pb-0">
                      {!isLast && (
                        <span
                          aria-hidden="true"
                          className={`absolute left-[17px] top-9 bottom-0 w-px transition-colors duration-300 ${
                            simStep > stepNum ? 'bg-[#6CE5E8]/70' : 'bg-white/12'
                          }`}
                        />
                      )}
                      <div
                        className={`relative z-10 w-9 h-9 rounded-full shrink-0 flex items-center justify-center font-mono text-xs font-bold border transition-all duration-300 ${
                          active
                            ? 'bg-[#6B4CBB] border-[#B7A1FF] text-white scale-105'
                            : reached
                              ? 'bg-[#6CE5E8]/15 border-[#6CE5E8]/60 text-[#6CE5E8]'
                              : 'bg-white/5 border-white/15 text-white/35'
                        }`}
                      >
                        {reached && !active ? <Check className="w-4 h-4" /> : step.num}
                      </div>

                      <div className="flex-1 min-w-0 pt-0.5">
                        <div className="flex items-baseline justify-between gap-3">
                          <h3
                            className={`text-sm sm:text-base font-semibold transition-colors ${
                              reached ? 'text-white' : 'text-white/40'
                            }`}
                          >
                            {step.title}
                          </h3>
                          <span
                            className={`font-mono text-xs tabular transition-colors ${
                              reached ? 'text-[#6CE5E8]' : 'text-white/25'
                            }`}
                          >
                            {step.ms}
                          </span>
                        </div>
                        <p
                          className={`mt-1 text-xs sm:text-sm leading-relaxed transition-colors ${
                            reached ? 'text-white/70' : 'text-white/30'
                          }`}
                        >
                          {step.desc}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="pt-5 border-t border-white/10 flex flex-wrap items-center justify-between gap-3 text-xs text-white/60">
                <span>{selectedIntegration.description[currentLang]}</span>
                <span className="font-mono text-white/85 whitespace-nowrap">
                  {currentLang === 'es' ? 'Alta en ' : 'Setup '}
                  {selectedIntegration.timeToSetup[currentLang]}
                </span>
              </div>
            </div>

            {/* Right: Interactive JSON event viewer */}
            <div className="lg:col-span-6 flex flex-col bg-[#090713]">
              <div className="px-4 sm:px-6 pt-4 pb-3 border-b border-white/10 flex flex-wrap items-center justify-between gap-3">
                <div className="inline-flex flex-wrap gap-1 p-1 rounded-lg bg-white/5 border border-white/10">
                  {(
                    [
                      ['webhook', inspectorCopy.tabWebhook],
                      ['inventory', inspectorCopy.tabInventory],
                      ['label', inspectorCopy.tabLabel],
                    ] as Array<[InspectorTab, string]>
                  ).map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setInspectorTab(id)}
                      className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                        inspectorTab === id
                          ? 'bg-white text-[#0D0A1A]'
                          : 'text-white/65 hover:text-white'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => handleCopy(payloadText, 'payload')}
                  className="inline-flex items-center gap-1.5 text-xs font-mono text-white/65 hover:text-[#6CE5E8] transition-colors whitespace-nowrap"
                >
                  {copiedKey === 'payload' ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-[#6CE5E8]" />
                      <span className="text-[#6CE5E8]">{inspectorCopy.copiedBtn}</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>{inspectorCopy.copyBtn}</span>
                    </>
                  )}
                </button>
              </div>

              <pre className="p-6 text-xs sm:text-[13px] font-mono leading-relaxed text-[#D8CEF5] overflow-x-auto flex-1">
                <code>{payloadText}</code>
              </pre>
            </div>
          </div>
        </div>

        {/* Category filter bar */}
        <div className="mt-12 mb-4 flex flex-wrap items-center justify-between gap-4">
          <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[#EFEBF6]">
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
          <p className="text-xs text-[#6B647D]">{inspectorCopy.directoryLabel}</p>
        </div>

        {/* Typographic hairline connector directory (interactive rows) */}
        <div className="border-t border-[#DCD5E8]">
          <div className="hidden md:grid grid-cols-12 gap-4 py-3 px-4 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#7A738C] border-b border-[#EAE4F3]">
            <span className="col-span-5">{inspectorCopy.colChannel}</span>
            <span className="col-span-3">{inspectorCopy.colMode}</span>
            <span className="col-span-2">{inspectorCopy.colSetup}</span>
            <span className="col-span-2 text-right">{inspectorCopy.colAction}</span>
          </div>

          <div className="divide-y divide-[#E7E2F0]">
            {filtered.map((item, idx) => {
              const isSelected = item.id === selectedIntegration.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => runSimulation(item.id)}
                  className={`w-full text-left grid grid-cols-1 md:grid-cols-12 gap-2 md:gap-4 items-center px-4 py-4 transition-colors ${
                    isSelected
                      ? 'bg-[#EFEAF9]'
                      : 'hover:bg-[#F3F0F9]'
                  }`}
                >
                  <div className="md:col-span-5 flex items-baseline gap-3 min-w-0">
                    <span className="font-mono text-xs text-[#8E87A0] tabular w-5 shrink-0">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <div className="min-w-0">
                      <span
                        className={`block text-sm sm:text-base font-bold truncate ${
                          isSelected ? 'text-[#5B35B5]' : 'text-[#14111F]'
                        }`}
                      >
                        {item.name}
                      </span>
                      <span className="block text-xs text-[#5E5770] truncate mt-0.5">
                        {item.description[currentLang]}
                      </span>
                    </div>
                  </div>

                  <div className="md:col-span-3 pl-8 md:pl-0 text-xs font-medium text-[#0A7377]">
                    {item.label[currentLang]}
                  </div>

                  <div className="md:col-span-2 pl-8 md:pl-0 font-mono text-xs tabular text-[#524C63]">
                    {item.timeToSetup[currentLang]}
                  </div>

                  <div className="md:col-span-2 pl-8 md:pl-0 flex md:justify-end">
                    <span
                      className={`inline-flex items-center gap-1.5 text-xs font-semibold transition-colors ${
                        isSelected ? 'text-[#5B35B5]' : 'text-[#14111F]'
                      }`}
                    >
                      <span>{isSelected ? inspectorCopy.activeBtn : inspectorCopy.inspectBtn}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Custom REST API footer bar */}
        <div className="mt-10 pt-8 border-t border-[#DCD5E8] flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-1">
            <h4 className="font-display text-lg font-bold text-[#14111F]">{t.customApiTitle}</h4>
            <p className="text-sm text-[#524C63]">{t.customApiDesc}</p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => handleCopy(curlEndpoint, 'endpoint')}
              className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-white border border-[#DCD5E8] hover:border-[#5B35B5] text-xs font-mono text-[#14111F] transition-colors"
              aria-label={inspectorCopy.endpointLabel}
            >
              <span className="text-[#0A7377] font-bold">POST</span>
              <span>/v1/orders</span>
              {copiedKey === 'endpoint' ? (
                <Check className="w-3.5 h-3.5 text-[#0A7377]" />
              ) : (
                <Copy className="w-3.5 h-3.5 text-[#8E87A0]" />
              )}
            </button>

            <button
              type="button"
              onClick={onOpenQuoteModal}
              className="px-5 py-2.5 rounded-xl bg-[#14111F] hover:bg-[#5B35B5] text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
            >
              {t.customApiBtn}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};
