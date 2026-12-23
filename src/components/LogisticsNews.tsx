import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowUpRight, Newspaper, RefreshCw, Search, AlertCircle } from 'lucide-react';
import { Language, LogisticsNewsResponse, NewsCategory } from '../types';

interface LogisticsNewsProps {
  currentLang: Language;
}

const CATEGORIES: Array<{ id: NewsCategory; label: Record<Language, string> }> = [
  { id: 'all', label: { es: 'Panorama', en: 'Overview' } },
  { id: 'ecommerce', label: { es: 'E-commerce', en: 'E-commerce' } },
  { id: 'supply-chain', label: { es: 'Cadena global', en: 'Supply chain' } },
  { id: 'automation', label: { es: 'Automatización', en: 'Automation' } },
  { id: 'last-mile', label: { es: 'Última milla', en: 'Last mile' } },
  { id: 'sustainability', label: { es: 'Sostenibilidad', en: 'Sustainability' } },
];

export const LogisticsNews: React.FC<LogisticsNewsProps> = ({ currentLang }) => {
  const [topic, setTopic] = useState<NewsCategory>('all');
  const [customQuery, setCustomQuery] = useState('');
  const [activeQuery, setActiveQuery] = useState('');
  const [data, setData] = useState<LogisticsNewsResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasTriggeredViewportLoad, setHasTriggeredViewportLoad] = useState(false);

  const sectionRef = useRef<HTMLElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const copy = currentLang === 'es'
    ? {
        kicker: 'Radar editorial en vivo · Investigación web + IA',
        title: 'Actualidad del sector logística y fulfillment',
        subtitle:
          'Titulares recientes recopilados mediante búsqueda web verificada y sintetizados con contexto práctico para marcas e-commerce.',
        searchPlaceholder: 'Investigar un tema (ej: aduanas UE 2026, última milla España)...',
        searchBtn: 'Investigar',
        refresh: 'Actualizar',
        loading: 'Buscando fuentes verificadas y redactando síntesis...',
        empty: 'No se encontraron noticias para esta búsqueda. Prueba con otro tema.',
        impactLabel: 'Impacto e-commerce',
        readSource: 'Fuente original',
        sourcesHeading: 'Fuentes web consultadas',
        updatedAt: 'Actualizado',
        cachedNote: 'caché 10 min',
        retry: 'Reintentar',
        clearFilter: 'Volver a panorama',
      }
    : {
        kicker: 'Live editorial radar · Web research + AI',
        title: 'Real-time logistics & fulfillment intelligence',
        subtitle:
          'Recent headlines gathered through grounded web search and synthesized with practical context for e-commerce operators.',
        searchPlaceholder: 'Research a topic (e.g. EU customs 2026, parcel lockers Spain)...',
        searchBtn: 'Research',
        refresh: 'Refresh',
        loading: 'Querying verified web sources and preparing briefing...',
        empty: 'No articles matched this search. Try another topic.',
        impactLabel: 'E-commerce impact',
        readSource: 'Source article',
        sourcesHeading: 'Verified web sources',
        updatedAt: 'Updated',
        cachedNote: '10-min cache',
        retry: 'Retry',
        clearFilter: 'Back to overview',
      };

  const fetchNews = useCallback(
    async (opts: { nextTopic: NewsCategory; nextQuery: string; force?: boolean }) => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      setLoading(true);
      setError(null);

      try {
        const res = await fetch('/api/logistics-news', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            topic: opts.nextTopic,
            customQuery: opts.nextQuery,
            lang: currentLang,
            force: Boolean(opts.force),
          }),
        });

        const rawText = await res.text();
        let payload: Partial<LogisticsNewsResponse> & { error?: string } | null = null;
        if (rawText) {
          try {
            payload = JSON.parse(rawText) as Partial<LogisticsNewsResponse> & { error?: string };
          } catch {
            payload = null;
          }
        }
        if (!res.ok) {
          throw new Error(
            payload?.error ||
              (currentLang === 'es'
                ? `No se pudo conectar con el servicio de noticias (HTTP ${res.status}).`
                : `Unable to reach the news service (HTTP ${res.status}).`)
          );
        }
        if (!payload || !Array.isArray(payload.articles)) {
          throw new Error(
            currentLang === 'es'
              ? 'La respuesta del servidor no tuvo el formato esperado. Intenta de nuevo.'
              : 'The server returned an unexpected response format. Please retry.'
          );
        }

        setData(payload as LogisticsNewsResponse);
      } catch (err: unknown) {
        if ((err as { name?: string })?.name === 'AbortError') return;
        const message = err instanceof Error ? err.message : 'Unable to load logistics news.';
        setError(message);
      } finally {
        setLoading(false);
      }
    },
    [currentLang]
  );

  // Lazy-trigger the first live search when the section scrolls near the viewport
  useEffect(() => {
    const el = sectionRef.current;
    if (!el || hasTriggeredViewportLoad) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setHasTriggeredViewportLoad(true);
          observer.disconnect();
        }
      },
      { rootMargin: '250px' }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [hasTriggeredViewportLoad]);

  useEffect(() => {
    if (!hasTriggeredViewportLoad) return;
    fetchNews({ nextTopic: topic, nextQuery: activeQuery });
    return () => {
      abortRef.current?.abort();
    };
  }, [hasTriggeredViewportLoad, topic, activeQuery, currentLang, fetchNews]);

  const handleTopicSelect = (nextTopic: NewsCategory) => {
    setHasTriggeredViewportLoad(true);
    setActiveQuery('');
    setCustomQuery('');
    setTopic(nextTopic);
  };

  const handleCustomSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = customQuery.trim();
    if (!cleaned) {
      handleTopicSelect(topic);
      return;
    }
    setHasTriggeredViewportLoad(true);
    setActiveQuery(cleaned);
  };

  const getCategoryLabel = (cat: string) =>
    CATEGORIES.find((c) => c.id === cat)?.label[currentLang] ?? cat;

  const formattedTime = data?.timestamp
    ? new Date(data.timestamp).toLocaleTimeString(currentLang === 'es' ? 'es-ES' : 'en-US', {
        hour: '2-digit',
        minute: '2-digit',
      })
    : null;

  return (
    <section
      id="noticias"
      ref={sectionRef}
      className="py-20 lg:py-28 bg-[#FAF9FC] border-t border-[#EAE5F2]"
    >
      <div className="max-w-7xl mx-auto px-5 sm:px-6 lg:px-8">
        {/* Editorial header */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end pb-10 border-b border-[#E5DFEF]">
          <div className="lg:col-span-7 space-y-3">
            <p className="text-xs font-medium text-[#5B35B5] tracking-wide">
              {copy.kicker}
            </p>
            <h2 className="text-3xl sm:text-5xl font-bold tracking-tight leading-[1.08] text-balance text-[#14111F]">
              {copy.title}
            </h2>
            <p className="text-base text-[#544E63] leading-relaxed max-w-2xl">
              {copy.subtitle}
            </p>
          </div>

          <div className="lg:col-span-5">
            <form onSubmit={handleCustomSubmit} className="flex items-center gap-2">
              <div className="relative flex-1 min-w-0">
                <Search className="w-4 h-4 text-[#7E7690] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={customQuery}
                  onChange={(e) => setCustomQuery(e.target.value)}
                  placeholder={copy.searchPlaceholder}
                  className="w-full h-11 pl-10 pr-3 rounded-xl bg-white border border-[#DCD5E8] text-sm text-[#14111F] placeholder:text-[#8B849B] focus:border-[#5B35B5] focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="h-11 px-4 rounded-xl bg-[#14111F] hover:bg-[#5B35B5] text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 disabled:opacity-60"
              >
                {copy.searchBtn}
              </button>
            </form>
          </div>
        </div>

        {/* Interactive topic filter bar + refresh control */}
        <div className="flex flex-wrap items-center justify-between gap-4 py-6">
          <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[#F0ECF7]">
            {CATEGORIES.map((cat) => {
              const active = !activeQuery && topic === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => handleTopicSelect(cat.id)}
                  className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-white text-[#14111F] shadow-sm'
                      : 'text-[#5A536A] hover:text-[#14111F]'
                  }`}
                >
                  {cat.label[currentLang]}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-3 text-xs text-[#6B647A]">
            {activeQuery && (
              <button
                type="button"
                onClick={() => handleTopicSelect('all')}
                className="text-[#5B35B5] font-semibold hover:underline whitespace-nowrap"
              >
                {copy.clearFilter}
              </button>
            )}
            {formattedTime && !loading && (
              <span className="font-mono tabular">
                {copy.updatedAt} {formattedTime}
                {data?.provider === 'openrouter'
                  ? ' · OpenRouter :free'
                  : data?.provider === 'gemini'
                    ? ' · Gemini'
                    : data?.provider === 'gnews'
                      ? ' · GNews.io'
                      : data?.provider === 'rss'
                        ? currentLang === 'es'
                          ? ' · RSS directo'
                          : ' · Direct RSS'
                        : ''}
                {data?.cached ? ` · ${copy.cachedNote}` : ''}
              </span>
            )}
            <button
              type="button"
              onClick={() => {
                setHasTriggeredViewportLoad(true);
                fetchNews({ nextTopic: topic, nextQuery: activeQuery, force: true });
              }}
              disabled={loading}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#DCD5E8] bg-white hover:border-[#5B35B5] text-[#14111F] font-semibold transition-colors whitespace-nowrap shrink-0 disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>{copy.refresh}</span>
            </button>
          </div>
        </div>

        {/* Loading skeleton state */}
        {loading && (
          <div className="space-y-6 py-4" aria-live="polite">
            <div className="flex items-center gap-3 text-sm text-[#5B35B5] font-medium">
              <RefreshCw className="w-4 h-4 animate-spin" />
              <span>{copy.loading}</span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {Array.from({ length: 6 }).map((_, idx) => (
                <div
                  key={idx}
                  className="p-6 rounded-2xl bg-white border border-[#EAE5F2] space-y-4 animate-pulse"
                >
                  <div className="h-3 w-28 bg-[#EAE5F2] rounded" />
                  <div className="h-5 w-full bg-[#EAE5F2] rounded" />
                  <div className="h-5 w-4/5 bg-[#EAE5F2] rounded" />
                  <div className="h-3.5 w-full bg-[#F2EEF8] rounded" />
                  <div className="h-3.5 w-5/6 bg-[#F2EEF8] rounded" />
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Error state (never silently masked with fake news) */}
        {!loading && error && (
          <div className="rounded-2xl bg-white border border-[#E5DFEF] p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-[#B42318] shrink-0 mt-0.5" />
              <div>
                <h3 className="text-base font-semibold text-[#14111F]">
                  {currentLang === 'es' ? 'No pudimos cargar el radar en vivo' : 'Unable to load live radar'}
                </h3>
                <p className="text-sm text-[#5A536A] mt-1">{error}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => fetchNews({ nextTopic: topic, nextQuery: activeQuery, force: true })}
              className="px-4 py-2.5 rounded-xl bg-[#14111F] hover:bg-[#5B35B5] text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
            >
              {copy.retry}
            </button>
          </div>
        )}

        {/* Live grounded news view */}
        {!loading && !error && data && (
          <div className="space-y-8 animate-fade-up">
            {/* Executive synthesis band */}
            {data.briefing && (
              <div className="rounded-2xl bg-[#140F28] text-white p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                <div className="space-y-2 max-w-4xl">
                  <p className="text-xs font-medium text-[#6CE5E8]">
                    {activeQuery
                      ? (currentLang === 'es' ? `Investigación: ${activeQuery}` : `Research: ${activeQuery}`)
                      : (currentLang === 'es' ? 'Síntesis ejecutiva del día' : 'Executive trend synthesis')}
                  </p>
                  <p className="text-base sm:text-lg font-medium leading-relaxed text-white/92">
                    {data.briefing}
                  </p>
                </div>
                <div className="flex items-center gap-2 text-xs text-white/60 font-mono tabular shrink-0">
                  <Newspaper className="w-4 h-4 text-[#6CE5E8]" />
                  <span>
                    {data.articles.length} {currentLang === 'es' ? 'noticias' : 'stories'} · {data.sources.length}{' '}
                    {currentLang === 'es' ? 'fuentes' : 'sources'}
                  </span>
                </div>
              </div>
            )}

            {/* News cards grid */}
            {data.articles.length === 0 ? (
              <p className="text-sm text-[#5A536A] py-8 text-center">{copy.empty}</p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {data.articles.map((article) => (
                  <article
                    key={article.id}
                    className="rounded-2xl bg-white border border-[#E7E2F0] p-6 flex flex-col justify-between gap-5 transition-transform duration-200 hover:-translate-y-0.5"
                  >
                    <div className="space-y-3">
                      {/* Unboxed quiet metadata line */}
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#6B647A]">
                        <span className="font-semibold text-[#5B35B5]">{getCategoryLabel(article.category)}</span>
                        <span aria-hidden="true">·</span>
                        <span>{article.region}</span>
                        <span aria-hidden="true">·</span>
                        <span>{article.publishedTimeframe}</span>
                      </div>

                      <h3 className="text-lg font-bold text-[#14111F] leading-snug tracking-tight">
                        {article.headline}
                      </h3>

                      <p className="text-sm text-[#524C61] leading-relaxed">
                        {article.summary}
                      </p>

                      {article.ecommerceImpact && (
                        <div className="pt-3 border-t border-[#EFEAF6]">
                          <p className="text-xs font-semibold text-[#0A7377] mb-1">
                            {copy.impactLabel}
                          </p>
                          <p className="text-xs text-[#433E52] leading-relaxed">
                            {article.ecommerceImpact}
                          </p>
                        </div>
                      )}
                    </div>

                    <div className="pt-3 border-t border-[#EFEAF6] flex items-center justify-between gap-3 text-xs">
                      <span className="text-[#6B647A] font-medium truncate">
                        {article.sourceName}
                      </span>
                      {article.sourceUrl ? (
                        <a
                          href={article.sourceUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-semibold text-[#14111F] hover:text-[#5B35B5] whitespace-nowrap shrink-0 transition-colors"
                        >
                          <span>{copy.readSource}</span>
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        </a>
                      ) : (
                        <span className="text-[#8E879E] whitespace-nowrap shrink-0">—</span>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            )}

            {/* Verified web citations strip */}
            {data.sources.length > 0 && (
              <div className="pt-6 border-t border-[#E5DFEF] flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-[#6B647A]">
                <span className="font-semibold text-[#14111F]">{copy.sourcesHeading}:</span>
                {data.sources.slice(0, 8).map((source) => (
                  <a
                    key={source.url}
                    href={source.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 hover:text-[#5B35B5] underline underline-offset-2 decoration-[#D6CEE6] transition-colors truncate max-w-[240px]"
                  >
                    <span className="truncate">{source.title}</span>
                    <ArrowUpRight className="w-3 h-3 shrink-0" />
                  </a>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
};
