import { Capacitor, CapacitorHttp } from '@capacitor/core';

export const isAndroidApp = Capacitor.getPlatform() === 'android' && Capacitor.isNativePlatform();

const localApk = `${import.meta.env.BASE_URL}android/BuktiKerja.apk`;

export async function getAndroidApkUrl(): Promise<string> {
  const configured = import.meta.env.VITE_ANDROID_APK_URL?.trim();
  if (configured) {
    const url = new URL(configured, window.location.origin);
    if (url.protocol !== 'https:' && url.origin !== window.location.origin) {
      throw new Error('Tautan APK Android harus memakai HTTPS.');
    }
    return url.href;
  }
  const response = await fetch(localApk, { method: 'HEAD', cache: 'no-store' });
  const contentType = response.headers.get('content-type') || '';
  if (!response.ok || /text\/html|application\/json/i.test(contentType)) {
    throw new Error('APK Android belum tersedia di situs ini.');
  }
  return localApk;
}

export async function postAppApi(path: '/api/gemini' | '/api/midtrans/create-qris', token: string, data?: object, signal?: AbortSignal) {
  const headers = { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` };
  if (!isAndroidApp) {
    return fetch(path, { method: 'POST', headers, body: data ? JSON.stringify(data) : undefined, signal });
  }

  const configuredOrigin = import.meta.env.VITE_ANDROID_API_ORIGIN?.trim();
  if (!configuredOrigin || !configuredOrigin.startsWith('https://')) {
    throw new Error('Alamat backend HTTPS belum diatur pada APK ini.');
  }
  const origin = new URL(configuredOrigin).origin;
  signal?.throwIfAborted();
  const response = await CapacitorHttp.post({
    url: new URL(path, origin).href,
    headers,
    data: data || {},
    responseType: 'json',
    disableRedirects: true,
    connectTimeout: 15000,
    readTimeout: 30000,
  });
  signal?.throwIfAborted();
  return new Response(JSON.stringify(response.data ?? null), {
    status: response.status,
    headers: { 'Content-Type': 'application/json' },
  });
}
