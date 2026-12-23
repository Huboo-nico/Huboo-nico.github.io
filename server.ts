import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

// Load local .env if present (in Node 22 `--env-file` may not be passed)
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
  provider: 'gemini' | 'openrouter' | 'rss';
  fallbackUsed: boolean;
}

interface RssHeadline {
  title: string;
  link: string;
  pubDate: string;
  sourceName: string;
}

const NEWS_CACHE = new Map<string, CacheEntry>();
const CACHE_TTL_MS = 10 * 60 * 1000; // 10 minutes
const DEFAULT_OPENROUTER_MODEL = 'openrouter/free';

function normalizeOpenRouterModel(raw?: string): string {
  const cleaned = (raw ?? '').trim().replace(/^['"]|['"]$/g, '');
  if (!cleaned || cleaned === 'free' || cleaned === ':free' || cleaned === 'openrouter:free' || !cleaned.includes('/')) {
    return DEFAULT_OPENROUTER_MODEL;
  }
  return cleaned;
}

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

const RSS_QUERIES: Record<string, { es: string; en: string }> = {
  all: {
    es: 'logística ecommerce OR fulfillment OR paquetería Europa',
    en: 'ecommerce logistics OR fulfillment OR parcel shipping Europe',
  },
  ecommerce: {
    es: 'fulfillment Shopify OR Amazon logística España Europa',
    en: 'Shopify fulfillment OR Amazon logistics Europe',
  },
  'supply-chain': {
    es: 'cadena suministro OR aduanas Europa OR transporte marítimo',
    en: 'supply chain Europe OR freight rates OR customs',
  },
  automation: {
    es: 'robótica almacén OR automatización logística IA',
    en: 'warehouse robotics OR logistics automation AI',
  },
  'last-mile': {
    es: 'última milla OR taquillas inteligentes paquetería España',
    en: 'last mile delivery OR parcel lockers Europe',
  },
  sustainability: {
    es: 'logística sostenible OR embalaje ecommerce reparto eléctrico',
    en: 'sustainable logistics OR electric delivery fleet ecommerce',
  },
};

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function validateSafeQuery(input: unknown): string {
  if (typeof input !== 'string') return '';
  return input.trim().slice(0, 140).replace(/[\u0000-\u001F\u007F]/g, '');
}

function decodeXmlEntities(text: string): string {
  return text
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_m, code) => String.fromCharCode(Number(code)))
    .trim();
}

function extractTag(xml: string, tag: string): string {
  const match = xml.match(new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${tag}>`, 'i'));
  return match ? decodeXmlEntities(match[1]) : '';
}

function formatShortPubDate(raw: string, lang: 'es' | 'en'): string {
  const parsed = Date.parse(raw);
  if (Number.isNaN(parsed)) return lang === 'es' ? 'Reciente' : 'Recent';
  return new Date(parsed).toLocaleDateString(lang === 'es' ? 'es-ES' : 'en-US', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

async function fetchRealRssHeadlines(
  topic: string,
  customQuery: string,
  lang: 'es' | 'en'
): Promise<RssHeadline[]> {
  const q = customQuery
    ? `${customQuery} ${lang === 'es' ? 'logística OR ecommerce' : 'logistics OR ecommerce'}`
    : RSS_QUERIES[topic][lang];
  const locale = lang === 'es' ? 'hl=es&gl=ES&ceid=ES:es' : 'hl=en-US&gl=US&ceid=US:en';
  const rssUrl = `https://news.google.com/rss/search?q=${encodeURIComponent(q)}&${locale}`;

  const res = await fetch(rssUrl, {
    headers: { 'User-Agent': 'Huboo-Logistics-Showcase/1.0' },
    signal: AbortSignal.timeout(7000),
  });
  if (!res.ok) {
    throw new Error(`RSS fetch failed (${res.status})`);
  }

  const xml = await res.text();
  const itemMatches = xml.match(/<item>[\s\S]*?<\/item>/gi) ?? [];
  const items: RssHeadline[] = [];
  const seenTitles = new Set<string>();

  for (const itemXml of itemMatches) {
    const rawTitle = extractTag(itemXml, 'title');
    const link = extractTag(itemXml, 'link');
    const pubDate = extractTag(itemXml, 'pubDate');
    const sourceTag = extractTag(itemXml, 'source');

    if (!rawTitle || !link || !link.startsWith('http')) continue;

    let cleanTitle = rawTitle;
    let sourceName = sourceTag;
    const dashIndex = rawTitle.lastIndexOf(' - ');
    if (dashIndex > 20) {
      cleanTitle = rawTitle.slice(0, dashIndex).trim();
      if (!sourceName) sourceName = rawTitle.slice(dashIndex + 3).trim();
    }

    const fingerprint = cleanTitle
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, ' ')
      .trim()
      .slice(0, 36);
    if (seenTitles.has(fingerprint)) continue;
    seenTitles.add(fingerprint);

    items.push({
      title: cleanTitle,
      link,
      pubDate: pubDate || 'Recent',
      sourceName: sourceName || 'News Source',
    });

    if (items.length >= 10) break;
  }

  return items;
}

function buildDirectRssEntry(
  rssItems: RssHeadline[],
  topic: string,
  customQuery: string,
  lang: 'es' | 'en'
): CacheEntry {
  const selected = rssItems.slice(0, 6);
  const allowedCategories = new Set(['ecommerce', 'supply-chain', 'sustainability', 'automation', 'last-mile']);
  const category = (allowedCategories.has(topic) ? topic : 'ecommerce') as NewsArticleItem['category'];

  const sources: GroundedSource[] = selected.map((item) => ({
    url: item.link,
    title: `${item.sourceName} — ${item.title.slice(0, 60)}`,
  }));

  const articles: NewsArticleItem[] = selected.map((item, idx) => ({
    id: `rss-${Date.now()}-${idx}`,
    headline: item.title,
    summary:
      lang === 'es'
        ? `Publicación verificada de ${item.sourceName}. Abre la fuente original para consultar la cobertura completa.`
        : `Verified publication from ${item.sourceName}. Open the original source article for full coverage.`,
    ecommerceImpact: '',
    category,
    sourceName: item.sourceName,
    sourceUrl: item.link,
    publishedTimeframe: formatShortPubDate(item.pubDate, lang),
    region: lang === 'es' ? 'España / Europa' : 'Europe / Global',
  }));

  return {
    timestamp: Date.now(),
    articles,
    sources,
    briefing:
      lang === 'es'
        ? 'Titulares en vivo obtenidos directamente del feed RSS de noticias mientras los servicios de síntesis IA recuperan disponibilidad.'
        : 'Live verified headlines loaded directly from the news RSS feed while AI synthesis providers recover availability.',
    queryUsed: customQuery || topic,
    provider: 'rss',
    fallbackUsed: true,
  };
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
  // Strip <think>...</think> reasoning blocks emitted by some OpenRouter :free reasoning models
  const stripped = rawText.replace(/<think>[\s\S]*?<\/think>/gi, '').trim();
  const cleaned = stripped
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  let parsed: unknown = null;
  try {
    parsed = JSON.parse(cleaned);
  } catch {
    const firstBrace = cleaned.indexOf('{');
    const lastBrace = cleaned.lastIndexOf('}');
    if (firstBrace >= 0 && lastBrace > firstBrace) {
      try {
        parsed = JSON.parse(cleaned.slice(firstBrace, lastBrace + 1));
      } catch {
        parsed = null;
      }
    }
    if (!parsed) {
      const firstBracket = cleaned.indexOf('[');
      const lastBracket = cleaned.lastIndexOf(']');
      if (firstBracket >= 0 && lastBracket > firstBracket) {
        try {
          parsed = JSON.parse(cleaned.slice(firstBracket, lastBracket + 1));
        } catch {
          parsed = null;
        }
      }
    }
  }

  const parsedObj =
    parsed && typeof parsed === 'object' && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : null;
  const rawArticles = Array.isArray(parsed)
    ? parsed
    : Array.isArray(parsedObj?.articles)
      ? parsedObj.articles
      : null;

  if (!rawArticles) {
    throw new Error('Could not parse structured logistics news payload.');
  }

  const allowedCategories = new Set(['ecommerce', 'supply-chain', 'sustainability', 'automation', 'last-mile']);
  const defaultCategory = allowedCategories.has(fallbackCategory) ? fallbackCategory : 'ecommerce';

  const articles: NewsArticleItem[] = rawArticles
    .slice(0, 6)
    .map((item: unknown, idx: number) => {
      const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
      const cat =
        typeof rec.category === 'string' && allowedCategories.has(rec.category)
          ? (rec.category as NewsArticleItem['category'])
          : (defaultCategory as NewsArticleItem['category']);

      const rawUrl =
        typeof rec.sourceUrl === 'string' && rec.sourceUrl.startsWith('http') ? rec.sourceUrl : undefined;

      // Always prefer verified grounded source URLs over model-invented URLs
      const matchedSource = rawUrl
        ? sources.find((s) => s.url === rawUrl) ?? sources[idx]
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
        sourceUrl: matchedSource?.url,
        publishedTimeframe:
          typeof rec.publishedTimeframe === 'string' && rec.publishedTimeframe.trim()
            ? rec.publishedTimeframe.trim()
            : 'Recent',
        region: typeof rec.region === 'string' && rec.region.trim() ? rec.region.trim() : 'Global',
      };
    })
    .filter((a) => a.headline.length > 0 && a.summary.length > 0);

  if (articles.length === 0) {
    throw new Error('Parsed logistics news payload contained zero valid articles.');
  }

  return {
    briefing: typeof parsedObj?.briefing === 'string' ? parsedObj.briefing.trim() : '',
    articles,
  };
}

async function fetchViaOpenRouter(params: {
  topic: string;
  customQuery: string;
  lang: 'es' | 'en';
  rssItems: RssHeadline[];
}): Promise<CacheEntry> {
  const apiKey = process.env.OPENROUTER_API_KEY?.trim();
  if (!apiKey) {
    throw new Error('OPENROUTER_API_KEY is not configured');
  }

  const selectedItems = params.rssItems.slice(0, 6);
  const sources: GroundedSource[] = selectedItems.map((item) => ({
    url: item.link,
    title: `${item.sourceName} — ${item.title.slice(0, 60)}`,
  }));

  const preferredModel = normalizeOpenRouterModel(process.env.OPENROUTER_MODEL);
  const candidateModels = Array.from(new Set([preferredModel, DEFAULT_OPENROUTER_MODEL]));
  const languageLabel = params.lang === 'es' ? 'Spanish (español)' : 'English';
  const digestText = selectedItems
    .map(
      (item, idx) =>
        `${idx + 1}. Title: ${item.title}\n   Source: ${item.sourceName}\n   Date: ${item.pubDate}\n   URL: ${item.link}`
    )
    .join('\n\n');

  const prompt = `Below are ${selectedItems.length} REAL, recently published news headlines retrieved from Google News RSS about e-commerce logistics and supply chains.

${digestText}

Write ALL output strictly in ${languageLabel}.
Synthesize these exact stories into ONLY a valid JSON object (no markdown fences, no commentary outside JSON):
{
  "briefing": "A concise 2-sentence executive summary synthesizing the main trend across these headlines for e-commerce brands.",
  "articles": [
    {
      "headline": "Sharp faithful headline based strictly on the corresponding RSS item (max 110 chars)",
      "summary": "Clear 2-sentence factual summary grounded strictly on the headline and context without inventing facts or numbers.",
      "ecommerceImpact": "1 practical sentence explaining why an e-commerce brand or fulfillment manager should care.",
      "category": "ecommerce | supply-chain | sustainability | automation | last-mile",
      "sourceName": "Exact publisher name from the RSS item",
      "sourceUrl": "Exact URL copied verbatim from the RSS item",
      "publishedTimeframe": "Short date label derived from the RSS pubDate",
      "region": "e.g. Spain, Europe, Global, US, Asia"
    }
  ]
}

Strict rules:
- Produce exactly ${selectedItems.length} articles, in the same order as the numbered list.
- NEVER fabricate URLs, statistics, quotes, or dates. Copy each sourceUrl verbatim from the list above.
- Keep tone crisp, analytical, and editorial.`;

  let lastErr: unknown = null;
  for (const model of candidateModels) {
    try {
      const res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
          'HTTP-Referer': process.env.APP_URL || 'https://huboo-logistica.vercel.app',
          'X-Title': 'Huboo Logistica',
        },
        body: JSON.stringify({
          model,
          temperature: 0.2,
          messages: [
            {
              role: 'system',
              content: 'You are a concise logistics industry analyst. Always respond with strict valid JSON only, with no thinking tags or markdown fences.',
            },
            { role: 'user', content: prompt },
          ],
        }),
        signal: AbortSignal.timeout(25000),
      });

      if (!res.ok) {
        const errBody = await res.text().catch(() => '');
        throw new Error(`OpenRouter (${model}) failed (${res.status}): ${errBody.slice(0, 200)}`);
      }

      const data = (await res.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
      };
      const rawText = data?.choices?.[0]?.message?.content ?? '';
      if (!rawText.trim()) {
        throw new Error(`OpenRouter (${model}) returned an empty completion.`);
      }

      const { briefing, articles } = parseNewsPayload(rawText, params.topic, sources);

      return {
        timestamp: Date.now(),
        articles,
        sources,
        briefing,
        queryUsed: params.customQuery || params.topic,
        provider: 'openrouter',
        fallbackUsed: true,
      };
    } catch (err) {
      lastErr = err;
      console.warn(`[logistics-news] OpenRouter model ${model} failed:`, err instanceof Error ? err.message : err);
    }
  }

  throw lastErr ?? new Error('All OpenRouter :free candidate models failed.');
}

async function fetchViaGemini(params: {
  topic: string;
  customQuery: string;
  lang: 'es' | 'en';
}): Promise<CacheEntry> {
  const ai = getGeminiClient();
  if (!ai) {
    throw new Error('MISSING_GEMINI_KEY');
  }

  const today = new Date().toISOString().slice(0, 10);
  const focusQuery = params.customQuery
    ? params.lang === 'es'
      ? `noticias recientes y análisis sobre: "${params.customQuery}" en el contexto de logística e-commerce, fulfillment y envíos`
      : `recent news and analysis about: "${params.customQuery}" in the context of e-commerce logistics, fulfillment and shipping`
    : TOPIC_PROMPTS[params.topic][params.lang];

  const languageLabel = params.lang === 'es' ? 'Spanish (español)' : 'English';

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

  const interaction = await ai.interactions.create({
    model: 'gemini-helium',
    input: prompt,
    tools: [{ type: 'google_search' }],
    store: false,
  });

  const rawText = interaction.output_text ?? '';
  if (!rawText.trim()) {
    throw new Error('Gemini returned an empty response.');
  }

  const sources = extractGroundedSources(interaction);
  const { briefing, articles } = parseNewsPayload(rawText, params.topic, sources);

  return {
    timestamp: Date.now(),
    articles,
    sources,
    briefing,
    queryUsed: params.customQuery || params.topic,
    provider: 'gemini',
    fallbackUsed: false,
  };
}

function classifyErrorStatus(err: unknown): number {
  const message = err instanceof Error ? err.message : '';
  const errStatus =
    typeof err === 'object' && err !== null && 'status' in err
      ? Number((err as { status?: unknown }).status)
      : undefined;
  const lower = message.toLowerCase();
  if (errStatus === 429 || message.includes('429') || lower.includes('quota') || message.includes('RESOURCE_EXHAUSTED')) {
    return 429;
  }
  if (errStatus === 403 || message.includes('403') || message.includes('PERMISSION_DENIED') || message.includes('API_KEY_INVALID')) {
    return 403;
  }
  return 502;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '64kb' }));

  app.get('/api/health', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      ok: true,
      geminiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
      openrouterConfigured: Boolean(process.env.OPENROUTER_API_KEY?.trim()),
      openrouterModel: normalizeOpenRouterModel(process.env.OPENROUTER_MODEL),
      runtime: 'node',
    });
  });

  app.post('/api/logistics-news', async (req, res) => {
    const lang = req.body?.lang === 'en' ? 'en' : 'es';
    const topicRaw = typeof req.body?.topic === 'string' ? req.body.topic : 'all';
    const topic = Object.prototype.hasOwnProperty.call(TOPIC_PROMPTS, topicRaw) ? topicRaw : 'all';
    const customQuery = validateSafeQuery(req.body?.customQuery);
    const force = Boolean(req.body?.force);

    const hasGemini = Boolean(process.env.GEMINI_API_KEY?.trim());
    const hasOpenRouter = Boolean(process.env.OPENROUTER_API_KEY?.trim());

    const cacheKey = `${lang}:${topic}:${customQuery.toLowerCase()}`;
    if (!force) {
      const cached = NEWS_CACHE.get(cacheKey);
      if (cached && Date.now() - cached.timestamp < CACHE_TTL_MS) {
        return res.json({ ...cached, cached: true });
      }
    }

    let primaryError: unknown = null;

    // Tier 1: Gemini + Google Search Grounding
    if (hasGemini) {
      try {
        const entry = await fetchViaGemini({ topic, customQuery, lang });
        NEWS_CACHE.set(cacheKey, entry);
        return res.json({ ...entry, cached: false });
      } catch (err) {
        primaryError = err;
        console.warn('[logistics-news] Gemini primary failed, falling back:', err instanceof Error ? err.message : err);
      }
    }

    // Fetch real live RSS headlines once for Tier 2 (OpenRouter synthesis) and Tier 3 (direct verified RSS)
    let rssItems: RssHeadline[] = [];
    try {
      rssItems = await fetchRealRssHeadlines(topic, customQuery, lang);
    } catch (err) {
      console.error('[logistics-news] RSS fetch failed:', err instanceof Error ? err.message : err);
    }

    // Tier 2: OpenRouter :free synthesis over verified RSS headlines
    if (hasOpenRouter && rssItems.length > 0) {
      try {
        const entry = await fetchViaOpenRouter({ topic, customQuery, lang, rssItems });
        NEWS_CACHE.set(cacheKey, entry);
        return res.json({ ...entry, cached: false });
      } catch (err) {
        console.error('[logistics-news] OpenRouter fallback failed:', err instanceof Error ? err.message : err);
      }
    }

    // Tier 3: Direct verified Google News RSS headlines (real titles, dates, links — never fabricated)
    if (rssItems.length > 0) {
      const entry = buildDirectRssEntry(rssItems, topic, customQuery, lang);
      NEWS_CACHE.set(cacheKey, entry);
      return res.json({ ...entry, cached: false });
    }

    res.setHeader('Cache-Control', 'no-store');
    const status = classifyErrorStatus(primaryError);
    return res.status(hasGemini || hasOpenRouter ? status : 503).json({
      error:
        lang === 'es'
          ? 'No se pudieron obtener noticias en tiempo real en este momento. Intenta refrescar.'
          : 'Could not retrieve real-time logistics news right now. Please try refreshing.',
      code: status === 429 ? 'RATE_LIMITED' : status === 403 ? 'AUTH_ERROR' : 'UPSTREAM_ERROR',
    });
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
