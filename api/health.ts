interface VercelRequestLike {
  method?: string;
}

interface VercelResponseLike {
  status: (code: number) => VercelResponseLike;
  json: (payload: unknown) => void;
  setHeader: (name: string, value: string) => void;
}

function normalizeOpenRouterModel(raw?: string): string {
  const cleaned = (raw ?? '').trim().replace(/^['"]|['"]$/g, '');
  if (!cleaned || cleaned === 'free' || cleaned === ':free' || cleaned === 'openrouter:free' || !cleaned.includes('/')) {
    return 'openrouter/free';
  }
  return cleaned;
}

export default function handler(req: VercelRequestLike, res: VercelResponseLike) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  res.setHeader('Cache-Control', 'no-store');
  return res.status(200).json({
    ok: true,
    geminiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
    openrouterConfigured: Boolean(process.env.OPENROUTER_API_KEY?.trim()),
    openrouterModel: normalizeOpenRouterModel(process.env.OPENROUTER_MODEL),
    runtime: 'vercel',
  });
}
