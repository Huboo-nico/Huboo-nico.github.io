import { GoogleGenAI } from '@google/genai';

interface VercelRequestLike {
  method?: string;
  body?: Record<string, unknown> | string;
}

interface VercelResponseLike {
  status: (code: number) => VercelResponseLike;
  json: (payload: unknown) => void;
  end: () => void;
  setHeader: (name: string, value: string) => void;
}

interface GroundedSource {
  url: string;
  title: string;
}

interface NewsArticleItem {
  id: string;
  headline: string;
  summary: string;
  ecommerceImpact: string;
  category: 'ecommerce' | 'supply-chain' | 'sustainability' | 'automation' | 'last-mile';
  sourceName: string;
  sourceUrl?: string;
  publishedTimeframe: string;
  region: string;
}

interface CacheEntry {
  timestamp: number;
  articles: NewsArticleItem[];
  sources: GroundedSource[];
  briefing: string;
  queryUsed: string;
}

const NEWS_CACHE = new Map<string, CacheEntry>();
const CACHE_TTL_MS = 10 * 60 * 1000; // 10 minutes per warm serverless instance

const TOPIC_PROMPTS: Record<string, { es: string; en: string }> = {
  all: {
    es: 'últimas noticias de logística e-commerce, fulfillment, cadenas de suministro globales, transporte de paquetería y envíos internacionales en Europa y España',
    en: 'latest news on e-commerce logistics, fulfillment, global supply chains, parcel shipping and cross-border delivery in Europe and Spain',
  },
  ecommerce: {
    es: 'últimas noticias sobre fulfillment para tiendas online, Shopify, Amazon logística, marketplaces y envíos cross-border en Europa',
    en: 'latest news on online store fulfillment, Shopify, Amazon logistics, marketplaces and European cross-border shipping',
  },
  'supply-chain': {
    es: 'últimas noticias sobre cadenas de suministro globales, transporte marítimo y aéreo, aduanas europeas, puertos y tarifas de flete',
    en: 'latest news on global supply chains, ocean and air freight, European customs, major ports and freight rates',
  },
  automation: {
    es: 'últimas noticias sobre robótica de almacenes, inteligencia artificial aplicada a logística, sistemas WMS y automatización de centros fulfillment',
    en: 'latest news on warehouse robotics, artificial intelligence in logistics, WMS systems and fulfillment center automation',
  },
  'last-mile': {
    es: 'últimas noticias sobre reparto de última milla, puntos de recogida, taquillas inteligentes, drones de reparto y entregas rápidas en ciudades europeas',
    en: 'latest news on last-mile delivery, parcel lockers, out-of-home delivery, delivery drones and rapid urban shipping in Europe',
  },
  sustainability: {
    es: 'últimas noticias sobre logística verde, embalajes sostenibles para e-commerce, flotas eléctricas de reparto y reducción de huella de carbono en envíos',
    en: 'latest news on green logistics, sustainable e-commerce packaging, electric delivery fleets and shipping carbon footprint reduction',
  },
};

function parseRequestBody(body: VercelRequestLike['body']): Record<string, unknown> {
  if (!body) return {};
  if (typeof body === 'string') {
    try {
      const parsed = JSON.parse(body);
      return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : {};
    } catch {
      return {};
    }
  }
  return body;
}

function validateSafeQuery(input: unknown): string {
  if (typeof input !== 'string') return '';
  return input.trim().slice(0, 140).replace(/[\u0000-\u001F\u007F]/g, '');
}

function extractGroundedSources(interaction: unknown): GroundedSource[] {
  const sourcesByUrl = new Map<string, GroundedSource>();
  const steps = (interaction as { steps?: Array<Record<string, unknown>> })?.steps ?? [];

  for (const step of steps) {
    if (step.type === 'model_output' && Array.isArray(step.content)) {
      for (const block of step.content as Array<Record<string, unknown>>) {
        if (block.type === 'text' && Array.isArray(block.annotations)) {
          for (const ann of block.annotations as Array<Record<string, unknown>>) {
            if (ann.type === 'url_citation' && typeof ann.url === 'string' && ann.url.startsWith('http')) {
              const url = ann.url;
              if (!sourcesByUrl.has(url)) {
                let fallbackTitle = url;
                try {
                  fallbackTitle = new URL(url).hostname.replace(/^www\./, '');
                } catch {
                  // ignore URL parse error
                }
                sourcesByUrl.set(url, {
                  url,
                  title: typeof ann.title === 'string' && ann.title.trim() ? ann.title.trim() : fallbackTitle,
                });
              }
            }
          }
        }
      }
    }
  }

  return Array.from(sourcesByUrl.values());
}

function parseNewsPayload(
  rawText: string,
  fallbackCategory: string,
  sources: GroundedSource[]
): { briefing: string; articles: NewsArticleItem[] } {
  const cleaned = rawText
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  let parsed: Record<string, unknown> | null = null;
  try {
    parsed = JSON.parse(cleaned) as Record<string, unknown>;
  } catch {
    const firstBrace = cleaned.indexOf('{');
    const lastBrace = cleaned.lastIndexOf('}');
    if (firstBrace >= 0 && lastBrace > firstBrace) {
      try {
        parsed = JSON.parse(cleaned.slice(firstBrace, lastBrace + 1)) as Record<string, unknown>;
      } catch {
        parsed = null;
      }
    }
  }

  if (!parsed || !Array.isArray(parsed.articles)) {
    throw new Error('Could not parse structured logistics news from Gemini output.');
  }

  const allowedCategories = new Set(['ecommerce', 'supply-chain', 'sustainability', 'automation', 'last-mile']);
  const defaultCategory = allowedCategories.has(fallbackCategory) ? fallbackCategory : 'ecommerce';

  const articles: NewsArticleItem[] = parsed.articles
    .slice(0, 6)
    .map((item: unknown, idx: number) => {
      const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
      const cat =
        typeof rec.category === 'string' && allowedCategories.has(rec.category)
          ? (rec.category as NewsArticleItem['category'])
          : (defaultCategory as NewsArticleItem['category']);

      const rawUrl =
        typeof rec.sourceUrl === 'string' && rec.sourceUrl.startsWith('http') ? rec.sourceUrl : undefined;

      const matchedSource = rawUrl
        ? sources.find((s) => s.url === rawUrl)
        : sources.find(
            (s) =>
              typeof rec.sourceName === 'string' &&
              s.title.toLowerCase().includes(rec.sourceName.toLowerCase().slice(0, 6))
          ) ?? sources[idx];

      return {
        id: `news-${Date.now()}-${idx}`,
        headline: typeof rec.headline === 'string' ? rec.headline.trim() : 'Logistics update',
        summary: typeof rec.summary === 'string' ? rec.summary.trim() : '',
        ecommerceImpact: typeof rec.ecommerceImpact === 'string' ? rec.ecommerceImpact.trim() : '',
        category: cat,
        sourceName:
          typeof rec.sourceName === 'string' && rec.sourceName.trim()
            ? rec.sourceName.trim()
            : (matchedSource?.title ?? 'Web Research'),
        sourceUrl: matchedSource?.url ?? rawUrl,
        publishedTimeframe:
          typeof rec.publishedTimeframe === 'string' && rec.publishedTimeframe.trim()
            ? rec.publishedTimeframe.trim()
            : 'Recent',
        region: typeof rec.region === 'string' && rec.region.trim() ? rec.region.trim() : 'Global',
      };
    })
    .filter((a) => a.headline.length > 0 && a.summary.length > 0);

  return {
    briefing: typeof parsed.briefing === 'string' ? parsed.briefing.trim() : '',
    articles,
  };
}

export default async function handler(req: VercelRequestLike, res: VercelResponseLike) {
  if (req.method === 'OPTIONS') {
    res.setHeader('Allow', 'POST, OPTIONS');
    return res.status(204).end();
  }

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST, OPTIONS');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const body = parseRequestBody(req.body);
  const lang = body.lang === 'en' ? 'en' : 'es';

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    res.setHeader('Cache-Control', 'no-store');
    return res.status(503).json({
      error:
        lang === 'es'
          ? 'Falta GEMINI_API_KEY en Vercel (Project Settings → Environment Variables). Agrégala y vuelve a desplegar.'
          : 'GEMINI_API_KEY is missing in Vercel (Project Settings → Environment Variables). Add it and redeploy.',
      code: 'MISSING_API_KEY',
    });
  }

  const topicRaw = typeof body.topic === 'string' ? body.topic : 'all';
  const topic = Object.prototype.hasOwnProperty.call(TOPIC_PROMPTS, topicRaw) ? topicRaw : 'all';
  const customQuery = validateSafeQuery(body.customQuery);
  const force = Boolean(body.force);

  const cacheKey = `${lang}:${topic}:${customQuery.toLowerCase()}`;
  if (!force) {
    const cached = NEWS_CACHE.get(cacheKey);
    if (cached && Date.now() - cached.timestamp < CACHE_TTL_MS) {
      return res.status(200).json({ ...cached, cached: true });
    }
  }

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });

  const today = new Date().toISOString().slice(0, 10);
  const focusQuery = customQuery
    ? lang === 'es'
      ? `noticias recientes y análisis sobre: "${customQuery}" en el contexto de logística e-commerce, fulfillment y envíos`
      : `recent news and analysis about: "${customQuery}" in the context of e-commerce logistics, fulfillment and shipping`
    : TOPIC_PROMPTS[topic][lang];

  const languageLabel = lang === 'es' ? 'Spanish (español)' : 'English';

  const prompt = `Today is ${today}. Search the web using Google Search and gather the 6 most relevant, real, recent news items about: ${focusQuery}.

Write ALL output strictly in ${languageLabel}.
Return ONLY a valid JSON object (no markdown fences, no commentary outside JSON) with this exact structure:
{
  "briefing": "A concise 2-sentence executive summary synthesizing the main trend across these stories for e-commerce brands.",
  "articles": [
    {
      "headline": "Sharp journalistic headline (max 110 chars)",
      "summary": "Clear 2-sentence factual summary based strictly on the search results.",
      "ecommerceImpact": "1 practical sentence explaining why an e-commerce brand or fulfillment manager should care.",
      "category": "ecommerce | supply-chain | sustainability | automation | last-mile",
      "sourceName": "Publisher or organization name",
      "sourceUrl": "Exact URL from search results if known, otherwise empty string",
      "publishedTimeframe": "e.g. 'Dec 2026' or 'Last 7 days' / 'Hace 2 días' based on real dates found",
      "region": "e.g. Spain, Europe, Global, US, Asia"
    }
  ]
}

Important rules:
- Use only real, grounded news stories retrieved via Google Search. Do not fabricate headlines, dates, or URLs.
- Every article must come from a real news item you found.
- Keep tone crisp, analytical, and editorial (no hype words).`;

  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: prompt,
      tools: [{ type: 'google_search' }],
      store: false,
    });

    const rawText = interaction.output_text ?? '';
    if (!rawText.trim()) {
      res.setHeader('Cache-Control', 'no-store');
      return res.status(502).json({
        error:
          lang === 'es'
            ? 'El servicio de investigación devolvió una respuesta vacía. Intenta refrescar.'
            : 'The AI research service returned an empty response. Please try again.',
        code: 'EMPTY_RESPONSE',
      });
    }

    const sources = extractGroundedSources(interaction);
    const { briefing, articles } = parseNewsPayload(rawText, topic, sources);

    const entry: CacheEntry = {
      timestamp: Date.now(),
      articles,
      sources,
      briefing,
      queryUsed: customQuery || topic,
    };
    NEWS_CACHE.set(cacheKey, entry);

    return res.status(200).json({ ...entry, cached: false });
  } catch (err: unknown) {
    res.setHeader('Cache-Control', 'no-store');
    const message = err instanceof Error ? err.message : 'Upstream error';
    const errStatus =
      typeof err === 'object' && err !== null && 'status' in err
        ? Number((err as { status?: unknown }).status)
        : undefined;
    console.error('[api/logistics-news] Gemini API error:', errStatus, message);

    const lower = message.toLowerCase();
    const status =
      errStatus === 429 || message.includes('429') || lower.includes('quota') || message.includes('RESOURCE_EXHAUSTED')
        ? 429
        : errStatus === 403 || message.includes('403') || message.includes('PERMISSION_DENIED') || message.includes('API_KEY_INVALID')
          ? 403
          : 502;

    return res.status(status).json({
      error:
        status === 429
          ? lang === 'es'
            ? 'Se ha alcanzado el límite temporal de consultas de investigación. Intenta de nuevo en unos instantes.'
            : 'Research query quota reached temporarily. Please try again shortly.'
          : status === 403
            ? lang === 'es'
              ? 'La clave GEMINI_API_KEY en Vercel no es válida o carece de permisos.'
              : 'The GEMINI_API_KEY configured in Vercel is invalid or missing permissions.'
            : lang === 'es'
              ? 'No se pudieron obtener las noticias en tiempo real en este momento. Intenta refrescar.'
              : 'Could not retrieve real-time logistics news right now. Please try refreshing.',
      code: status === 429 ? 'RATE_LIMITED' : status === 403 ? 'AUTH_ERROR' : 'UPSTREAM_ERROR',
    });
  }
}
