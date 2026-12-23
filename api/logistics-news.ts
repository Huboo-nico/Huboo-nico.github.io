import { GoogleGenAI } from '@google/genai';

interface VercelRequestLike {
  method?: string;
  body?: Record<string, unknown>;
}

interface VercelResponseLike {
  status: (code: number) => VercelResponseLike;
  json: (payload: unknown) => void;
  setHeader: (name: string, value: string) => void;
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

export default async function handler(req: VercelRequestLike, res: VercelResponseLike) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(503).json({
      error: 'GEMINI_API_KEY is not configured in Vercel Environment Variables.',
      code: 'MISSING_API_KEY',
    });
  }

  const body = req.body ?? {};
  const lang = body.lang === 'en' ? 'en' : 'es';
  const topicRaw = typeof body.topic === 'string' ? body.topic : 'all';
  const topic = Object.prototype.hasOwnProperty.call(TOPIC_PROMPTS, topicRaw) ? topicRaw : 'all';
  const customQuery = typeof body.customQuery === 'string' ? body.customQuery.trim().slice(0, 140) : '';

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });

  const today = new Date().toISOString().slice(0, 10);
  const focusQuery = customQuery
    ? (lang === 'es'
        ? `noticias recientes y análisis sobre: "${customQuery}" en logística e-commerce, fulfillment y envíos`
        : `recent news and analysis about: "${customQuery}" in e-commerce logistics, fulfillment and shipping`)
    : TOPIC_PROMPTS[topic][lang];

  const prompt = `Today is ${today}. Search the web using Google Search and gather the 6 most relevant, real, recent news items about: ${focusQuery}.
Write ALL output strictly in ${lang === 'es' ? 'Spanish (español)' : 'English'}.
Return ONLY a valid JSON object (no markdown fences) with keys "briefing" (2-sentence synthesis) and "articles" (array of 6 objects with headline, summary, ecommerceImpact, category, sourceName, sourceUrl, publishedTimeframe, region). Categories must be one of: ecommerce, supply-chain, sustainability, automation, last-mile. Only use real grounded stories.`;

  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: prompt,
      tools: [{ type: 'google_search' }],
      store: false,
    });

    const rawText = (interaction.output_text ?? '')
      .trim()
      .replace(/^```(?:json)?\s*/i, '')
      .replace(/\s*```$/i, '')
      .trim();

    const sourcesByUrl = new Map<string, { url: string; title: string }>();
    for (const step of interaction.steps ?? []) {
      if (step.type === 'model_output' && Array.isArray(step.content)) {
        for (const block of step.content) {
          if (block.type === 'text' && Array.isArray(block.annotations)) {
            for (const ann of block.annotations) {
              if (ann.type === 'url_citation' && ann.url && !sourcesByUrl.has(ann.url)) {
                sourcesByUrl.set(ann.url, { url: ann.url, title: ann.title || ann.url });
              }
            }
          }
        }
      }
    }

    const sources = Array.from(sourcesByUrl.values());
    let parsed: { briefing?: string; articles?: Array<Record<string, unknown>> } | null = null;
    try {
      parsed = JSON.parse(rawText) as { briefing?: string; articles?: Array<Record<string, unknown>> };
    } catch {
      const firstBrace = rawText.indexOf('{');
      const lastBrace = rawText.lastIndexOf('}');
      if (firstBrace >= 0 && lastBrace > firstBrace) {
        parsed = JSON.parse(rawText.slice(firstBrace, lastBrace + 1)) as {
          briefing?: string;
          articles?: Array<Record<string, unknown>>;
        };
      }
    }
    if (!parsed || !Array.isArray(parsed.articles)) {
      throw new Error('Could not parse structured logistics news from Gemini output.');
    }

    const articles = parsed.articles.slice(0, 6).map((rec, idx) => ({
      id: `news-${Date.now()}-${idx}`,
      headline: String(rec.headline ?? ''),
      summary: String(rec.summary ?? ''),
      ecommerceImpact: String(rec.ecommerceImpact ?? ''),
      category: String(rec.category ?? topic),
      sourceName: String(rec.sourceName ?? sources[idx]?.title ?? 'Web Research'),
      sourceUrl: (typeof rec.sourceUrl === 'string' && rec.sourceUrl.startsWith('http')) ? rec.sourceUrl : sources[idx]?.url,
      publishedTimeframe: String(rec.publishedTimeframe ?? 'Recent'),
      region: String(rec.region ?? 'Global'),
    }));

    return res.status(200).json({
      timestamp: Date.now(),
      briefing: String(parsed.briefing ?? ''),
      articles,
      sources,
      queryUsed: customQuery || topic,
      cached: false,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Upstream error';
    const errStatus =
      typeof err === 'object' && err !== null && 'status' in err
        ? Number((err as { status?: unknown }).status)
        : undefined;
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
                ? 'La clave de Gemini API no es válida o carece de permisos. Revisa las variables de entorno.'
                : 'The Gemini API key is invalid or missing permissions. Check environment variables.')
            : (lang === 'es'
                ? 'No se pudieron obtener las noticias en tiempo real en este momento. Intenta refrescar.'
                : 'Could not retrieve real-time logistics news right now. Please try refreshing.'),
      code: status === 429 ? 'RATE_LIMITED' : status === 403 ? 'AUTH_ERROR' : 'UPSTREAM_ERROR',
    });
  }
}
