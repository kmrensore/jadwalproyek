import crypto from 'node:crypto';
import { createClient } from '@supabase/supabase-js';

function jsonResponse(res, status, body) {
  res.status(status).json(body);
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return jsonResponse(res, 405, { error: 'Method not allowed' });

  const supabaseUrl = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL;
  const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const midtransServerKey = process.env.MIDTRANS_SERVER_KEY;
  if (!supabaseUrl || !supabaseServiceKey || !midtransServerKey) {
    return jsonResponse(res, 500, { error: 'Konfigurasi server belum lengkap' });
  }

  const body = req.body || {};
  const orderId = String(body.order_id || '');
  const statusCode = String(body.status_code || '');
  const grossAmount = String(body.gross_amount || '');
  const signatureKey = String(body.signature_key || '');
  const expectedSignature = crypto
    .createHash('sha512')
    .update(`${orderId}${statusCode}${grossAmount}${midtransServerKey}`)
    .digest('hex');

  if (!orderId || !signatureKey || signatureKey !== expectedSignature) {
    return jsonResponse(res, 401, { error: 'Signature Midtrans tidak valid' });
  }

  const serviceClient = createClient(supabaseUrl, supabaseServiceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data: transaction, error: transactionLookupError } = await serviceClient
    .from('payment_transactions')
    .select('*')
    .eq('order_id', orderId)
    .maybeSingle();

  if (transactionLookupError || !transaction) {
    return jsonResponse(res, 404, { error: 'Transaksi tidak ditemukan' });
  }

  if (Number(grossAmount) !== Number(transaction.gross_amount)) {
    return jsonResponse(res, 400, { error: 'Nominal transaksi tidak sesuai' });
  }

  const transactionStatus = String(body.transaction_status || '');
  const fraudStatus = body.fraud_status ? String(body.fraud_status) : null;
  const isSettlement =
    transactionStatus === 'settlement' ||
    (transactionStatus === 'capture' && (!fraudStatus || fraudStatus === 'accept'));

  const isFailed =
    ['deny', 'cancel', 'expire', 'failure', 'refund', 'partial_refund', 'chargeback', 'partial_chargeback'].includes(
      transactionStatus
    );

  const now = new Date();
  if (isSettlement) {
    const expiresAt = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
    const paymentGatewayId = body.transaction_id ? String(body.transaction_id) : transaction.payment_gateway_id;

    const { data: existingSubscription } = await serviceClient
      .from('subscriptions')
      .select('invoice_history')
      .eq('user_id', transaction.user_id)
      .maybeSingle();

    const existingInvoices = Array.isArray(existingSubscription?.invoice_history)
      ? existingSubscription.invoice_history
      : [];
    const invoice = {
      id: orderId,
      date: now.toISOString(),
      amount: Number(grossAmount),
      planLabel: 'Paket Profesional 30 Hari',
      method: 'Midtrans QRIS',
      status: 'lunas',
      payment_gateway_id: paymentGatewayId,
    };

    await serviceClient
      .from('payment_transactions')
      .update({
        transaction_status: transactionStatus,
        fraud_status: fraudStatus,
        payment_gateway_id: paymentGatewayId,
        paid_at: now.toISOString(),
        expires_at: expiresAt.toISOString(),
        raw_notification: body,
        updated_at: now.toISOString(),
      })
      .eq('order_id', orderId);

    await serviceClient
      .from('subscriptions')
      .upsert({
        user_id: transaction.user_id,
        plan: 'pro_monthly',
        status: 'active',
        price_per_month: 32000,
        started_at: now.toISOString(),
        expires_at: expiresAt.toISOString(),
        current_period_end: expiresAt.toISOString(),
        last_payment_date: now.toISOString(),
        payment_method: 'Midtrans QRIS',
        payment_gateway_id: paymentGatewayId,
        invoice_history: [invoice, ...existingInvoices],
        updated_at: now.toISOString(),
      }, { onConflict: 'user_id' });

  } else if (isFailed) {
    await serviceClient
      .from('payment_transactions')
      .update({
        transaction_status: transactionStatus,
        fraud_status: fraudStatus,
        raw_notification: body,
        updated_at: now.toISOString(),
      })
      .eq('order_id', orderId);

  } else {
    await serviceClient
      .from('payment_transactions')
      .update({
        transaction_status: transactionStatus,
        fraud_status: fraudStatus,
        raw_notification: body,
        updated_at: now.toISOString(),
      })
      .eq('order_id', orderId);
  }

  return jsonResponse(res, 200, { status: 'ok' });
}
