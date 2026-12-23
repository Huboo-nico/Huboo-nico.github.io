import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

// Load local .env if present (in Node 22 `--env-file` may not be passed)
import fs from 'fs';
const envPath = path.join(__dirname, '.env');
if (fs.existsSync(envPath)) {
  const envContent = fs.readFileSync(envPath, 'utf-8');
  for (const line of envContent.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIndex = trimmed.indexOf('=');
    if (eqIndex > 0) {
      const key = trimmed.slice(0, eqIndex).trim();
      const value = trimmed.slice(eqIndex + 1).trim().replace(/^['"]|['"]$/g, '');
      if (!(key in process.env)) {
        process.env[key] = value;
      }
    }
  }
}

export interface GroundedSource {
  url: string;
  title: string;
}

export interface NewsArticleItem {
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
const CACHE_TTL_MS = 10 * 60 * 1000; // 10 minutes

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

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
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

function parseNewsPayload(rawText: string, fallbackCategory: string, sources: GroundedSource[]): {
  briefing: string;
  articles: NewsArticleItem[];
} {
  const cleaned = rawText
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  // Try direct JSON parse, or locate outer JSON object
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
      const cat = typeof rec.category === 'string' && allowedCategories.has(rec.category)
        ? (rec.category as NewsArticleItem['category'])
        : (defaultCategory as NewsArticleItem['category']);

      const rawUrl = typeof rec.sourceUrl === 'string' && rec.sourceUrl.startsWith('http')
        ? rec.sourceUrl
        : undefined;

      // Prefer verified grounded source URL matching the article index or source name
      const matchedSource = rawUrl
        ? sources.find((s) => s.url === rawUrl)
        : sources.find((s) =>
            typeof rec.sourceName === 'string' &&
            s.title.toLowerCase().includes(rec.sourceName.toLowerCase().slice(0, 6))
          ) ?? sources[idx];

      return {
        id: `news-${Date.now()}-${idx}`,
        headline: typeof rec.headline === 'string' ? rec.headline.trim() : 'Logistics update',
        summary: typeof rec.summary === 'string' ? rec.summary.trim() : '',
        ecommerceImpact: typeof rec.ecommerceImpact === 'string' ? rec.ecommerceImpact.trim() : '',
        category: cat,
        sourceName: typeof rec.sourceName === 'string' && rec.sourceName.trim()
          ? rec.sourceName.trim()
          : (matchedSource?.title ?? 'Web Research'),
        sourceUrl: matchedSource?.url ?? rawUrl,
        publishedTimeframe: typeof rec.publishedTimeframe === 'string' && rec.publishedTimeframe.trim()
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

function validateSafeQuery(input: unknown): string {
  if (typeof input !== 'string') return '';
  return input.trim().slice(0, 140).replace(/[\u0000-\u001F\u007F]/g, '');
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '64kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, geminiConfigured: Boolean(process.env.GEMINI_API_KEY) });
  });

  app.post('/api/logistics-news', async (req, res) => {
    const ai = getGeminiClient();
    if (!ai) {
      return res.status(503).json({
        error: 'GEMINI_API_KEY is not configured on the server. Please add it in Settings > Secrets.',
        code: 'MISSING_API_KEY',
      });
    }

    const lang = req.body?.lang === 'en' ? 'en' : 'es';
    const topicRaw = typeof req.body?.topic === 'string' ? req.body.topic : 'all';
    const topic = Object.prototype.hasOwnProperty.call(TOPIC_PROMPTS, topicRaw) ? topicRaw : 'all';
    const customQuery = validateSafeQuery(req.body?.customQuery);
    const force = Boolean(req.body?.force);

    const cacheKey = `${lang}:${topic}:${customQuery.toLowerCase()}`;
    if (!force) {
      const cached = NEWS_CACHE.get(cacheKey);
      if (cached && Date.now() - cached.timestamp < CACHE_TTL_MS) {
        return res.json({
          ...cached,
          cached: true,
        });
      }
    }

    const today = new Date().toISOString().slice(0, 10);
    const focusQuery = customQuery
      ? (lang === 'es'
          ? `noticias recientes y análisis sobre: "${customQuery}" en el contexto de logística e-commerce, fulfillment y envíos`
          : `recent news and analysis about: "${customQuery}" in the context of e-commerce logistics, fulfillment and shipping`)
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
        return res.status(502).json({
          error: 'The AI research service returned an empty response. Please try again.',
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

      return res.json({
        ...entry,
        cached: false,
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Unknown upstream error';
      const errStatus =
        typeof err === 'object' && err !== null && 'status' in err
          ? Number((err as { status?: unknown }).status)
          : undefined;
      console.error('[logistics-news] Gemini API error:', errStatus, message);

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
            ? (lang === 'es'
                ? 'Se ha alcanzado el límite temporal de consultas de investigación. Intenta de nuevo en unos instantes.'
                : 'Research query quota reached temporarily. Please try again shortly.')
            : status === 403
              ? (lang === 'es'
                  ? 'La clave de Gemini API no es válida o carece de permisos. Revisa Settings > Secrets.'
                  : 'The Gemini API key is invalid or missing permissions. Check Settings > Secrets.')
              : (lang === 'es'
                  ? 'No se pudieron obtener las noticias en tiempo real en este momento. Intenta refrescar.'
                  : 'Could not retrieve real-time logistics news right now. Please try refreshing.'),
        code: status === 429 ? 'RATE_LIMITED' : status === 403 ? 'AUTH_ERROR' : 'UPSTREAM_ERROR',
      });
    }
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.use((req, res, next) => {
      if (req.path.startsWith('/api/')) {
        return next();
      }
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Huboo server running at http://0.0.0.0:${PORT} (${isProd ? 'production' : 'development'})`);
  });
}

startServer();
