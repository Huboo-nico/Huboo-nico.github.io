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
  provider: 'gemini' | 'openrouter' | 'gnews' | 'rss';
  fallbackUsed: boolean;
}

interface FeedHeadline {
  title: string;
  description: string;
  link: string;
  pubDate: string;
  sourceName: string;
  origin: 'gnews' | 'rss';
}

const NEWS_CACHE = new Map<string, CacheEntry>();
const CACHE_TTL_MS = 10 * 60 * 1000; // 10 minutes
const OPENROUTER_FREE_MODEL = 'openrouter/free';
let geminiCooldownUntil = 0;
let gnewsCooldownUntil = 0;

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

const GNEWS_QUERIES: Record<string, { es: string; en: string }> = {
  all: { es: 'logística ecommerce', en: 'ecommerce logistics' },
  ecommerce: { es: 'logística Shopify Amazon', en: 'Shopify Amazon fulfillment' },
  'supply-chain': { es: 'cadena de suministro transporte', en: 'global supply chain freight' },
  automation: { es: 'automatización almacén robótica', en: 'warehouse robotics automation' },
  'last-mile': { es: 'última milla paquetería', en: 'last mile parcel delivery' },
  sustainability: { es: 'logística sostenible envíos', en: 'sustainable logistics shipping' },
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

function headlineFingerprint(title: string): string {
  return title
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .slice(0, 36);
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

async function fetchGNewsHeadlines(
  topic: string,
  customQuery: string,
  lang: 'es' | 'en'
): Promise<FeedHeadline[]> {
  const apiKey = process.env.GNEWS_API_KEY?.trim();
  if (!apiKey || Date.now() < gnewsCooldownUntil) {
    return [];
  }

  const rawQuery = customQuery
    ? customQuery.replace(/["'()]/g, ' ').trim().slice(0, 80)
    : GNEWS_QUERIES[topic][lang];

  const params = new URLSearchParams({
    q: rawQuery,
    lang,
    max: '8',
    sortby: 'publishedAt',
    apikey: apiKey,
  });

  const res = await fetch(`https://gnews.io/api/v4/search?${params.toString()}`, {
    signal: AbortSignal.timeout(5000),
  });

  if (res.status === 429 || res.status === 403) {
    gnewsCooldownUntil = Date.now() + 5 * 60 * 1000;
    console.warn(`[logistics-news] GNews rate/auth status (${res.status}); pausing GNews for 5 min.`);
    return [];
  }
  if (!res.ok) {
    throw new Error(`GNews request failed (${res.status})`);
  }

  const data = (await res.json()) as {
    articles?: Array<{
      title?: string;
      description?: string;
      url?: string;
      publishedAt?: string;
      source?: { name?: string };
    }>;
  };

  const items: FeedHeadline[] = [];
  const seen = new Set<string>();

  for (const art of data.articles ?? []) {
    const title = art.title?.trim() ?? '';
    const link = art.url?.trim() ?? '';
    if (!title || !link || !link.startsWith('http')) continue;

    const fp = headlineFingerprint(title);
    if (seen.has(fp)) continue;
    seen.add(fp);

    items.push({
      title,
      description: art.description?.trim() ?? '',
      link,
      pubDate: art.publishedAt ?? 'Recent',
      sourceName: art.source?.name?.trim() || 'GNews',
      origin: 'gnews',
    });

    if (items.length >= 6) break;
  }

  return items;
}

async function fetchRealRssHeadlines(
  topic: string,
  customQuery: string,
  lang: 'es' | 'en'
): Promise<FeedHeadline[]> {
  const q = customQuery
    ? `${customQuery} ${lang === 'es' ? 'logística OR ecommerce' : 'logistics OR ecommerce'}`
    : RSS_QUERIES[topic][lang];
  const locale = lang === 'es' ? 'hl=es&gl=ES&ceid=ES:es' : 'hl=en-US&gl=US&ceid=US:en';
  const rssUrl = `https://news.google.com/rss/search?q=${encodeURIComponent(q)}&${locale}`;

  const res = await fetch(rssUrl, {
    headers: { 'User-Agent': 'Huboo-Logistics-Showcase/1.0' },
    signal: AbortSignal.timeout(5000),
  });
  if (!res.ok) {
    throw new Error(`RSS fetch failed (${res.status})`);
  }

  const xml = await res.text();
  const itemMatches = xml.match(/<item>[\s\S]*?<\/item>/gi) ?? [];
  const items: FeedHeadline[] = [];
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

    const fp = headlineFingerprint(cleanTitle);
    if (seenTitles.has(fp)) continue;
    seenTitles.add(fp);

    items.push({
      title: cleanTitle,
      description: '',
      link,
      pubDate: pubDate || 'Recent',
      sourceName: sourceName || 'News Source',
      origin: 'rss',
    });

    if (items.length >= 8) break;
  }

  return items;
}

function buildDirectFeedEntry(
  items: FeedHeadline[],
  topic: string,
  customQuery: string,
  lang: 'es' | 'en',
  origin: 'gnews' | 'rss'
): CacheEntry {
  const selected = items.slice(0, 6);
  const allowedCategories = new Set(['ecommerce', 'supply-chain', 'sustainability', 'automation', 'last-mile']);
  const category = (allowedCategories.has(topic) ? topic : 'ecommerce') as NewsArticleItem['category'];

  const sources: GroundedSource[] = selected.map((item) => ({
    url: item.link,
    title: `${item.sourceName} — ${item.title.slice(0, 60)}`,
  }));

  const articles: NewsArticleItem[] = selected.map((item, idx) => ({
    id: `${origin}-${Date.now()}-${idx}`,
    headline: item.title,
    summary:
      item.description ||
      (lang === 'es'
        ? `Publicación verificada de ${item.sourceName}. Abre la fuente original para consultar la cobertura completa.`
        : `Verified publication from ${item.sourceName}. Open the original source article for full coverage.`),
    ecommerceImpact: '',
    category,
    sourceName: item.sourceName,
    sourceUrl: item.link,
    publishedTimeframe: formatShortPubDate(item.pubDate, lang),
    region: lang === 'es' ? 'España / Europa' : 'Europe / Global',
  }));

  const briefing =
    origin === 'gnews'
      ? lang === 'es'
        ? 'Artículos recientes verificados obtenidos en vivo vía GNews.io.'
        : 'Recent verified logistics stories retrieved live via GNews.io.'
      : lang === 'es'
        ? 'Titulares en vivo obtenidos directamente del feed RSS de noticias mientras los proveedores IA recuperan disponibilidad.'
        : 'Live verified headlines loaded directly from the news RSS feed while AI providers recover availability.';

  return {
    timestamp: Date.now(),
    articles,
    sources,
    briefing,
    queryUsed: customQuery || topic,
    provider: origin,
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
  feedItems: FeedHeadline[];
}): Promise<CacheEntry> {
  const apiKey = process.env.OPENROUTER_API_KEY?.trim();
  if (!apiKey) {
    throw new Error('OPENROUTER_API_KEY is not configured');
  }

  const selectedItems = params.feedItems.slice(0, 6);
  const sources: GroundedSource[] = selectedItems.map((item) => ({
    url: item.link,
    title: `${item.sourceName} — ${item.title.slice(0, 60)}`,
  }));

  const languageLabel = params.lang === 'es' ? 'Spanish (español)' : 'English';
  const digestText = selectedItems
    .map((item, idx) => {
      const descLine = item.description ? `\n   Snippet: ${item.description.slice(0, 260)}` : '';
      return `${idx + 1}. Title: ${item.title}${descLine}\n   Source: ${item.sourceName}\n   Date: ${item.pubDate}\n   URL: ${item.link}`;
    })
    .join('\n\n');

  const prompt = `Below are ${selectedItems.length} REAL, recently published news items about e-commerce logistics and supply chains.

${digestText}

Write ALL output strictly in ${languageLabel}.
Synthesize these exact stories into ONLY a valid JSON object (no markdown fences, no commentary outside JSON):
{
  "briefing": "A concise 2-sentence executive summary synthesizing the main trend across these stories for e-commerce brands.",
  "articles": [
    {
      "headline": "Sharp faithful headline based strictly on the corresponding item (max 110 chars)",
      "summary": "Clear 2-sentence factual summary grounded strictly on the item without inventing facts or numbers.",
      "ecommerceImpact": "1 practical sentence explaining why an e-commerce brand or fulfillment manager should care.",
      "category": "ecommerce | supply-chain | sustainability | automation | last-mile",
      "sourceName": "Exact publisher name from the item",
      "sourceUrl": "Exact URL copied verbatim from the item",
      "publishedTimeframe": "Short date label derived from the Date",
      "region": "e.g. Spain, Europe, Global, US, Asia"
    }
  ]
}

Strict rules:
- Produce exactly ${selectedItems.length} articles, in the same order as the numbered list.
- NEVER fabricate URLs, statistics, quotes, or dates. Copy each sourceUrl verbatim from the list above.
- Keep tone crisp, analytical, and editorial.`;

  const res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
      'HTTP-Referer': process.env.APP_URL || 'https://huboo-logistica.vercel.app',
      'X-Title': 'Huboo Logistica',
    },
    body: JSON.stringify({
      model: OPENROUTER_FREE_MODEL,
      temperature: 0.2,
      max_tokens: 1800,
      messages: [
        {
          role: 'system',
          content:
            'You are a concise logistics industry analyst. Always respond with strict valid JSON only, with no thinking tags or markdown fences.',
        },
        { role: 'user', content: prompt },
      ],
    }),
    signal: AbortSignal.timeout(8500),
  });

  if (!res.ok) {
    const errBody = await res.text().catch(() => '');
    throw new Error(`OpenRouter (${OPENROUTER_FREE_MODEL}) failed (${res.status}): ${errBody.slice(0, 200)}`);
  }

  const data = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const rawText = data?.choices?.[0]?.message?.content ?? '';
  if (!rawText.trim()) {
    throw new Error(`OpenRouter (${OPENROUTER_FREE_MODEL}) returned an empty completion.`);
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

  const geminiPromise = ai.interactions.create({
    model: 'gemini-helium',
    input: prompt,
    tools: [{ type: 'google_search' }],
    store: false,
  });
  // Prevent unhandled rejection if timeout wins the race
  geminiPromise.catch(() => {});

  const interaction = await Promise.race([
    geminiPromise,
    new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error('GEMINI_TIMEOUT')), 6500)
    ),
  ]);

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
      gnewsConfigured: Boolean(process.env.GNEWS_API_KEY?.trim()),
      openrouterModel: OPENROUTER_FREE_MODEL,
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
    const hasGNews = Boolean(process.env.GNEWS_API_KEY?.trim());

    const cacheKey = `${lang}:${topic}:${customQuery.toLowerCase()}`;
    if (!force) {
      const cached = NEWS_CACHE.get(cacheKey);
      if (cached && Date.now() - cached.timestamp < CACHE_TTL_MS) {
        return res.json({ ...cached, cached: true });
      }
    }

    let primaryError: unknown = null;

    // Tier 1: Gemini + Google Search Grounding (with 5-min 429 cooldown)
    if (hasGemini && Date.now() >= geminiCooldownUntil) {
      try {
        const entry = await fetchViaGemini({ topic, customQuery, lang });
        NEWS_CACHE.set(cacheKey, entry);
        return res.json({ ...entry, cached: false });
      } catch (err) {
        primaryError = err;
        const isTimeout = err instanceof Error && err.message === 'GEMINI_TIMEOUT';
        if (classifyErrorStatus(err) === 429 || isTimeout) {
          geminiCooldownUntil = Date.now() + 5 * 60 * 1000;
        }
        console.warn('[logistics-news] Gemini primary failed, falling back:', err instanceof Error ? err.message : err);
      }
    }

    // Fetch live verified news: prefer GNews.io (rich descriptions), fallback to Google News RSS
    let feedItems: FeedHeadline[] = [];
    if (hasGNews) {
      try {
        feedItems = await fetchGNewsHeadlines(topic, customQuery, lang);
      } catch (err) {
        console.warn('[logistics-news] GNews fetch failed, trying RSS:', err instanceof Error ? err.message : err);
      }
    }

    if (feedItems.length === 0) {
      try {
        feedItems = await fetchRealRssHeadlines(topic, customQuery, lang);
      } catch (err) {
        console.error('[logistics-news] RSS fetch failed:', err instanceof Error ? err.message : err);
      }
    }

    // Tier 2: OpenRouter ('openrouter/free') synthesis over GNews / RSS items
    if (hasOpenRouter && feedItems.length > 0) {
      try {
        const entry = await fetchViaOpenRouter({ topic, customQuery, lang, feedItems });
        NEWS_CACHE.set(cacheKey, entry);
        return res.json({ ...entry, cached: false });
      } catch (err) {
        console.error('[logistics-news] OpenRouter fallback failed:', err instanceof Error ? err.message : err);
      }
    }

    // Tier 3 (GNews direct) & Tier 4 (Google News RSS direct)
    if (feedItems.length > 0) {
      const origin = feedItems[0].origin;
      const entry = buildDirectFeedEntry(feedItems, topic, customQuery, lang, origin);
      NEWS_CACHE.set(cacheKey, entry);
      return res.json({ ...entry, cached: false });
    }

    res.setHeader('Cache-Control', 'no-store');
    const status = classifyErrorStatus(primaryError);
    return res.status(hasGemini || hasOpenRouter || hasGNews ? status : 503).json({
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
