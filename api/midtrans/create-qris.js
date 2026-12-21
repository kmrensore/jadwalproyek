import { createClient } from '@supabase/supabase-js';

function jsonResponse(res, status, body) {
  res.status(status).json(body);
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return jsonResponse(res, 405, { error: 'Method not allowed' });
  }

  const supabaseUrl = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL;
  const supabaseAnonKey = process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY;
  const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const midtransServerKey = process.env.MIDTRANS_SERVER_KEY;
  const midtransMode = process.env.MIDTRANS_MODE || 'production';

  if (!supabaseUrl || !supabaseAnonKey || !supabaseServiceKey) {
    return jsonResponse(res, 500, { error: 'Konfigurasi Supabase server belum lengkap' });
  }
  if (!midtransServerKey) {
    return jsonResponse(res, 500, { error: 'MIDTRANS_SERVER_KEY belum dikonfigurasi' });
  }
  if (midtransMode !== 'production') {
    return jsonResponse(res, 500, { error: 'Aplikasi wajib menggunakan MIDTRANS_MODE=production' });
  }

  const authorization = req.headers.authorization || '';
  const token = authorization.startsWith('Bearer ') ? authorization.slice(7) : '';
  if (!token) return jsonResponse(res, 401, { error: 'Sesi pengguna tidak ditemukan' });

  const authClient = createClient(supabaseUrl, supabaseAnonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: authData, error: authError } = await authClient.auth.getUser(token);
  if (authError || !authData.user) {
    return jsonResponse(res, 401, { error: 'Sesi pengguna tidak valid' });
  }

  const user = authData.user;
  const userId = user.id;
  const orderId = `BK-${Date.now()}-${userId.slice(0, 8)}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
  const grossAmount = 27000;

  const midtransResponse = await fetch('https://api.midtrans.com/v2/charge', {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      Authorization: `Basic ${Buffer.from(`${midtransServerKey}:`).toString('base64')}`,
    },
    body: JSON.stringify({
      payment_type: 'qris',
      transaction_details: {
        order_id: orderId,
        gross_amount: grossAmount,
      },
      qris: { acquirer: 'gopay' },
      customer_details: {
        first_name: user.user_metadata?.full_name || user.email?.split('@')[0] || 'Pengguna',
        email: user.email || '',
      },
      item_details: [
        {
          id: 'pro-monthly',
          price: grossAmount,
          quantity: 1,
          name: 'BuktiKerja Profesional 30 Hari',
        },
      ],
    }),
  });

  const midtransBody = await midtransResponse.json().catch(() => ({}));
  if (!midtransResponse.ok) {
    return jsonResponse(res, 502, {
      error: 'Midtrans tidak dapat membuat transaksi',
      detail: midtransBody?.status_message || midtransBody?.message || 'Unknown error',
    });
  }

  const actions = Array.from(midtransBody.actions || []);
  const qrUrl =
    actions.find((action) => /qr|code/i.test(action.name || ''))?.url ||
    actions.find((action) => action.method === 'GET')?.url ||
    null;

  const serviceClient = createClient(supabaseUrl, supabaseServiceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
  const { error: transactionError } = await serviceClient
    .from('payment_transactions')
    .insert({
      order_id: orderId,
      user_id: userId,
      gateway: 'midtrans',
      payment_method: 'qris',
      gross_amount: grossAmount,
      transaction_status: midtransBody.transaction_status || 'pending',
      fraud_status: midtransBody.fraud_status || null,
      payment_gateway_id: midtransBody.transaction_id ? String(midtransBody.transaction_id) : null,
      qr_string: midtransBody.qr_string || null,
      qr_url: qrUrl,
      raw_notification: midtransBody,
      expires_at: expiresAt,
    });

  if (transactionError) {
    return jsonResponse(res, 500, { error: 'Gagal menyimpan transaksi', detail: transactionError.message });
  }

  await serviceClient
    .from('subscriptions')
    .update({
      status: 'pending',
      payment_gateway_id: midtransBody.transaction_id ? String(midtransBody.transaction_id) : null,
      updated_at: new Date().toISOString(),
    })
    .eq('user_id', userId);

  return jsonResponse(res, 200, {
    order_id: orderId,
    transaction_id: midtransBody.transaction_id || null,
    transaction_status: midtransBody.transaction_status || 'pending',
    gross_amount: grossAmount,
    qr_string: midtransBody.qr_string || null,
    qr_url: qrUrl,
  });
}
