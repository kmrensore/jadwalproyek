import { createClient } from '@supabase/supabase-js';

const MODELS = ['gemini-2.5-flash', 'gemini-flash-latest'];
const IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_BODY_BYTES = 4_000_000;

function parseRequest(req) {
  const raw = typeof req.body === 'string' ? req.body : JSON.stringify(req.body);
  if (!raw || Buffer.byteLength(raw) > MAX_BODY_BYTES) return null;
  const { contents } = JSON.parse(raw) ?? {};
  const parts = contents?.[0]?.parts;
  if (!Array.isArray(contents) || contents.length !== 1 || !Array.isArray(parts)) return null;
  if (parts.length < 1 || parts.length > 2) return null;

  const [prompt, image] = parts;
  if (typeof prompt?.text !== 'string' || !prompt.text.trim()) return null;
  const safeParts = [{ text: prompt.text }];
  if (parts.length === 2) {
    const { mime_type, data } = image?.inline_data ?? {};
    if (!IMAGE_TYPES.has(mime_type) || typeof data !== 'string' || !data) return null;
    safeParts.push({ inline_data: { mime_type, data } });
  }
  return {
    contents: [{ parts: safeParts }],
    generationConfig: { responseMimeType: 'application/json', maxOutputTokens: 8192 },
  };
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Metode tidak didukung' });
  }

  const token = req.headers.authorization?.match(/^Bearer (\S+)$/i)?.[1];
  if (!token) return res.status(401).json({ error: 'Sesi pengguna diperlukan' });

  const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const anonKey = process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY;
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!supabaseUrl || !anonKey || !apiKey) {
    return res.status(503).json({ error: 'Layanan Gemini belum dikonfigurasi' });
  }

  let body;
  try {
    body = parseRequest(req);
  } catch {
    return res.status(400).json({ error: 'Permintaan Gemini tidak valid' });
  }
  if (!body) return res.status(400).json({ error: 'Format atau ukuran permintaan Gemini tidak valid' });

  try {
    const authClient = createClient(supabaseUrl, anonKey, {
      auth: { persistSession: false, autoRefreshToken: false },
      global: { headers: { Authorization: `Bearer ${token}` } },
    });
    const { data, error } = await authClient.auth.getUser(token);
    if (error || !data.user) return res.status(401).json({ error: 'Sesi pengguna tidak valid' });

    const { data: allowed, error: quotaError } = await authClient.rpc('reserve_gemini_request');
    if (quotaError) return res.status(503).json({ error: 'Kuota Gemini tidak dapat diverifikasi' });
    if (!allowed) return res.status(429).json({ error: 'Kuota harian Gemini tercapai' });

    const signal = AbortSignal.timeout(25_000);
    for (const model of MODELS) {
      const upstream = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
          body: JSON.stringify(body),
          signal,
        }
      );
      if (upstream.ok) {
        const result = await upstream.json();
        return res.status(200).json({ candidates: result.candidates });
      }
      await upstream.body?.cancel();
      if (upstream.status === 429) {
        return res.status(429).json({ error: 'Layanan Gemini sedang mencapai batas permintaan' });
      }
      if (upstream.status !== 404) break;
    }
    return res.status(502).json({ error: 'Layanan Gemini gagal memproses permintaan' });
  } catch {
    return res.status(502).json({ error: 'Layanan Gemini tidak dapat dihubungi' });
  }
}
