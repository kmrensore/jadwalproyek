import { supabase } from './db';

export async function requestGemini(body: Record<string, unknown>, signal?: AbortSignal): Promise<Response> {
  const { data, error } = await supabase?.auth.getSession() ?? {};
  const token = data?.session?.access_token;
  if (error || !token) throw new Error('Masuk ke akun Supabase untuk menggunakan Gemini.');

  return fetch('/api/gemini', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify(body),
    signal,
  });
}

export async function geminiImage(file: File, previewUrl: string) {
  if (file.size <= 2_000_000 && ['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
    const data = previewUrl.split(',')[1];
    if (!data) throw new Error('Gambar tidak dapat dibaca.');
    return { inline_data: { mime_type: file.type, data } };
  }

  const bitmap = await createImageBitmap(file);
  try {
    const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Gambar tidak dapat diproses.');
    context.fillStyle = '#fff';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    return { inline_data: { mime_type: 'image/jpeg', data: canvas.toDataURL('image/jpeg', 0.85).split(',')[1] } };
  } finally {
    bitmap.close();
  }
}
