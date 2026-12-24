import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Clock,
  Copy,
  CreditCard,
  KeyRound,
  Lock,
  LogOut,
  QrCode,
  Receipt,
  ShieldCheck,
  Sparkles,
  Zap,
  X,
} from 'lucide-react';
import type {
  SubscriptionInfo,
  SubscriptionPlanType,
  UserProfile,
} from './types';
import { db } from './db';

export const MONTHLY_SUBSCRIPTION_PRICE = 32000;
export const FREE_TRIAL_DAYS = 7;
export const INVITE_CODE_DAYS = 28;

export function formatRupiah(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

export function getSubscriptionRemainingDays(sub: SubscriptionInfo | null): number {
  if (!sub) return 0;
  const expiresAt = sub.expiresAt || sub.currentPeriodEnd;
  if (!expiresAt) return 0;
  const diffMs = new Date(expiresAt).getTime() - Date.now();
  if (diffMs <= 0) return 0;
  return Math.ceil(diffMs / (1000 * 60 * 60 * 1000));
}

export function isSubscriptionLocked(sub: SubscriptionInfo | null): boolean {
  if (!sub) return true;
  const expiresAt = sub.expiresAt || sub.currentPeriodEnd;
  if (!expiresAt) return true;
  return sub.status === 'expired' || sub.status === 'pending' || new Date(expiresAt).getTime() <= Date.now();
}

interface SubscriptionPlanSelectorProps {
  selectedPlan: SubscriptionPlanType;
  onSelectPlan: (plan: SubscriptionPlanType) => void;
  selectedPaymentMethod: string;
  onSelectPaymentMethod: (method: string) => void;
  inviteCode?: string;
  onInviteCodeChange?: (code: string) => void;
}

export function SubscriptionPlanSelector({
  selectedPlan,
  onSelectPlan,
  selectedPaymentMethod,
  onSelectPaymentMethod,
  inviteCode = '',
  onInviteCodeChange,
}: SubscriptionPlanSelectorProps) {
  const options: Array<{
    id: SubscriptionPlanType;
    label: string;
    price: string;
    description: string;
  }> = [
    {
      id: 'trial_14d',
      label: 'Trial 7 Hari',
      price: 'Gratis',
      description: 'Satu kali untuk akun baru dan tidak dapat diulang.',
    },
    {
      id: 'invite_code',
      label: 'Kode Undangan',
      price: '28 Hari',
      description: 'Gunakan kode undangan developer hanya satu kali seumur hidup.',
    },
    {
      id: 'pro_monthly',
      label: 'Profesional',
      price: 'Rp 32.000 / 30 Hari',
      description: 'Pembayaran resmi Midtrans Production menggunakan QRIS.',
    },
  ];

  return (
    <div className="space-y-3 pt-1">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        {options.map((option) => (
          <button
            key={option.id}
            type="button"
            onClick={() => onSelectPlan(option.id)}
            className={`relative overflow-hidden rounded-2xl border p-3 text-left transition-all ${
              selectedPlan === option.id
                ? 'border-sky-400 bg-sky-500/20 shadow-lg shadow-sky-500/10'
                : 'border-white/10 bg-white/[0.04] hover:bg-white/[0.08]'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-black uppercase tracking-wider text-sky-200">
                {option.label}
              </span>
              <span
                className={`grid h-4 w-4 place-items-center rounded-full border ${
                  selectedPlan === option.id
                    ? 'border-sky-300 bg-sky-300 text-slate-950'
                    : 'border-white/30'
                }`}
              >
                {selectedPlan === option.id && <Check className="h-2.5 w-2.5 stroke-[3]" />}
              </span>
            </div>
            <div className="mt-1 text-sm font-black text-white">{option.price}</div>
            <p className="mt-1 text-[10px] leading-relaxed text-blue-100/75">{option.description}</p>
          </button>
        ))}
      </div>

      {selectedPlan === 'invite_code' && (
        <div className="rounded-2xl border border-emerald-400/30 bg-emerald-500/10 p-3">
          <label className="mb-1.5 block text-[10px] font-bold text-emerald-200">
            Masukkan kode undangan
          </label>
          <input
            value={inviteCode}
            onChange={(event) => onInviteCodeChange?.(event.target.value.toUpperCase())}
            placeholder="CONTOH-KODE-ANDA"
            className="w-full rounded-xl border border-white/10 bg-black/30 px-3 py-2.5 text-xs font-mono font-bold text-white placeholder-white/40 outline-none focus:border-emerald-400"
          />
        </div>
      )}

      {selectedPlan === 'pro_monthly' && (
        <div className="rounded-2xl border border-amber-400/30 bg-amber-500/10 p-3">
          <div className="text-[10px] font-bold text-amber-200">
            Pembayaran hanya melalui QRIS Midtrans Production
          </div>
          <button
            type="button"
            onClick={() => onSelectPaymentMethod('Midtrans QRIS Production')}
            className={`mt-2 flex w-full items-center justify-center gap-2 rounded-xl border px-3 py-2 text-[11px] font-black ${
              selectedPaymentMethod === 'Midtrans QRIS Production'
                ? 'border-amber-300 bg-amber-300 text-slate-950'
                : 'border-white/10 bg-black/30 text-white'
            }`}
          >
            <QrCode className="h-4 w-4" />
            QRIS Rp 32.000
          </button>
        </div>
      )}
    </div>
  );
}

interface SubscriptionPaywallGateProps {
  currentUser?: UserProfile;
  user?: UserProfile;
  subscription: SubscriptionInfo | null;
  onSubscriptionUpdated?: (updated: SubscriptionInfo) => void;
  onLogout: () => void;
}

export function SubscriptionPaywallGate({
  currentUser: propCurrentUser,
  user: propUser,
  onSubscriptionUpdated,
  onLogout,
}: SubscriptionPaywallGateProps) {
  const [option, setOption] = useState<'invite_code' | 'pro_monthly'>('pro_monthly');
  const [inviteCode, setInviteCode] = useState('');
  const [processing, setProcessing] = useState(false);
  const [message, setMessage] = useState('');
  const [qrUrl, setQrUrl] = useState('');
  const [qrString, setQrString] = useState('');
  const [orderId, setOrderId] = useState('');

  const currentUser: UserProfile = propCurrentUser || propUser || {
    id: 'owner-admin',
    fullName: 'User',
    phone: '-',
    email: 'user@buktikerja.id',
  };

  useEffect(() => {
    if (!orderId) return;
    const interval = window.setInterval(async () => {
      const remote = await (db as any).fetchRemoteSubscription?.(currentUser.id);
      if (remote && remote.status === 'active') {
        onSubscriptionUpdated?.(remote);
        setMessage('Pembayaran terverifikasi. Paket Profesional aktif 30 hari.');
        setProcessing(false);
        window.clearInterval(interval);
      }
    }, 5000);
    return () => window.clearInterval(interval);
  }, [orderId, currentUser.id, onSubscriptionUpdated]);

  const redeem = async () => {
    if (!inviteCode.trim()) {
      setMessage('Masukkan kode undangan.');
      return;
    }
    setProcessing(true);
    const result = await (db as any).redeemInviteCode(inviteCode);
    setProcessing(false);
    setMessage(result.message);
    if (result.success) {
      const remote = await (db as any).fetchRemoteSubscription?.(currentUser.id);
      if (remote) onSubscriptionUpdated?.(remote);
    }
  };

  const createQris = async () => {
    setProcessing(true);
    setMessage('');
    setOrderId('');
    const result = await (db as any).createMidtransQris();
    setProcessing(false);
    if (!result.success) {
      setMessage(result.error || 'Gagal membuat QRIS.');
      return;
    }
    setQrUrl(result.qrUrl || '');
    setQrString(result.qrString || '');
    setOrderId(result.orderId || '');
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-slate-950/95 p-3 backdrop-blur-xl sm:p-4">
      <div className="my-auto w-full max-w-lg overflow-hidden rounded-3xl border border-rose-500/30 bg-slate-950 text-white shadow-2xl">
        <div className="border-b border-white/10 bg-gradient-to-r from-rose-600/20 to-indigo-950/50 p-5 text-center">
          <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl border border-rose-400/40 bg-rose-500/20 text-rose-300">
            <Lock className="h-6 w-6" />
          </div>
          <h2 className="mt-3 text-xl font-black">Masa Aktif Telah Berakhir</h2>
          <p className="mx-auto mt-1 max-w-md text-xs leading-relaxed text-slate-300">
            Pilih salah satu opsi untuk membuka kembali workspace akun {currentUser.fullName}.
          </p>
        </div>

        <div className="space-y-4 p-5">
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setOption('invite_code')}
              className={`rounded-2xl border p-3 text-left ${
                option === 'invite_code'
                  ? 'border-emerald-400 bg-emerald-500/15'
                  : 'border-white/10 bg-white/[0.04]'
              }`}
            >
              <KeyRound className="h-4 w-4 text-emerald-300" />
              <div className="mt-2 text-xs font-black">Kode Undangan</div>
              <div className="text-[10px] text-slate-400">Aktif 28 hari sekali</div>
            </button>
            <button
              type="button"
              onClick={() => setOption('pro_monthly')}
              className={`rounded-2xl border p-3 text-left ${
                option === 'pro_monthly'
                  ? 'border-amber-400 bg-amber-500/15'
                  : 'border-white/10 bg-white/[0.04]'
              }`}
            >
              <QrCode className="h-4 w-4 text-amber-300" />
              <div className="mt-2 text-xs font-black">Profesional</div>
              <div className="text-[10px] text-slate-400">Rp 32.000 / 30 hari</div>
            </button>
          </div>

          {option === 'invite_code' ? (
            <div className="space-y-3">
              <input
                value={inviteCode}
                onChange={(event) => setInviteCode(event.target.value.toUpperCase())}
                placeholder="MASUKKAN-KODE-UNDANGAN"
                className="w-full rounded-xl border border-white/10 bg-black/30 px-3 py-3 font-mono text-xs font-bold text-white placeholder-white/30"
              />
              <button
                type="button"
                disabled={processing}
                onClick={redeem}
                className="w-full rounded-xl bg-emerald-500 px-4 py-3 text-xs font-black text-slate-950 disabled:opacity-50"
              >
                {processing ? 'Memvalidasi kode...' : 'Aktifkan Kode Undangan'}
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {!qrUrl && !qrString && (
                <button
                  type="button"
                  disabled={processing}
                  onClick={createQris}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-amber-400 px-4 py-3 text-xs font-black text-slate-950 disabled:opacity-50"
                >
                  <QrCode className="h-4 w-4" />
                  {processing ? 'Membuat QRIS...' : 'Bayar Rp 32.000 via QRIS Midtrans'}
                </button>
              )}
              {(qrUrl || qrString) && (
                <div className="rounded-2xl border border-white/10 bg-black/20 p-4 text-center">
                  {qrUrl && (
                    <img src={qrUrl} alt="QRIS Midtrans" className="mx-auto h-56 w-56 rounded-xl bg-white object-contain" />
                  )}
                  {qrString && !qrUrl && (
                    <div className="break-all rounded-xl bg-white/10 p-3 font-mono text-[10px]">{qrString}</div>
                  )}
                  <p className="mt-3 text-[11px] text-slate-400">
                    Bayar dengan QRIS dari aplikasi bank atau e-wallet Anda.
                  </p>
                </div>
              )}
            </div>
          )}

          {message && (
            <div className="rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs text-slate-200">
              {message}
            </div>
          )}

          <button
            type="button"
            onClick={onLogout}
            className="flex w-full items-center justify-center gap-1.5 border-t border-white/10 pt-4 text-xs font-bold text-rose-300"
          >
            <LogOut className="h-4 w-4" />
            Keluar Akun
          </button>
        </div>
      </div>
    </div>
  );
}

interface SubscriptionStatusBadgeProps {
  subscription: SubscriptionInfo | null;
  onOpenModal: () => void;
}

export function SubscriptionStatusBadge({
  subscription,
  onOpenModal,
}: SubscriptionStatusBadgeProps) {
  if (!subscription) return null;
  const remDays = getSubscriptionRemainingDays(subscription);
  const locked = isSubscriptionLocked(subscription);
  const isTrial = subscription.plan === 'trial_14d';

  return (
    <button
      type="button"
      onClick={onOpenModal}
      className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-bold ${
        locked
          ? 'border-rose-500 bg-rose-600 text-white'
          : isTrial
            ? 'border-amber-300 bg-amber-50 text-amber-900'
            : 'border-emerald-300 bg-emerald-50 text-emerald-900'
      }`}
    >
      {locked ? (
        <>
          <Lock className="h-3.5 w-3.5" />
          <span>Terkunci</span>
        </>
      ) : isTrial ? (
        <>
          <Clock className="h-3.5 w-3.5" />
          <span>Trial: {remDays} hari lagi</span>
        </>
      ) : (
        <>
          <ShieldCheck className="h-3.5 w-3.5" />
          <span>Aktif: {remDays} hari</span>
        </>
      )}
    </button>
  );
}

interface SubscriptionModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser?: UserProfile;
  user?: UserProfile;
  subscription: SubscriptionInfo | null;
  onSubscriptionUpdated?: (updated: SubscriptionInfo) => void;
}

export function SubscriptionModal({
  isOpen,
  onClose,
  currentUser: propCurrentUser,
  user: propUser,
  subscription,
  onSubscriptionUpdated,
}: SubscriptionModalProps) {
  const [activeOption, setActiveOption] = useState<SubscriptionPlanType>('pro_monthly');
  const [inviteCode, setInviteCode] = useState('');
  const [processing, setProcessing] = useState(false);
  const [qrUrl, setQrUrl] = useState('');
  const [qrString, setQrString] = useState('');
  const [orderId, setOrderId] = useState('');
  const [message, setMessage] = useState('');
  const [copied, setCopied] = useState(false);

  const currentUser: UserProfile = propCurrentUser || propUser || {
    id: 'owner-admin',
    fullName: 'User',
    phone: '-',
    email: 'user@buktikerja.id',
  };

  useEffect(() => {
    if (!isOpen || !orderId) return;
    const interval = window.setInterval(async () => {
      const remote = await (db as any).fetchRemoteSubscription?.(currentUser.id);
      if (remote && remote.status === 'active') {
        onSubscriptionUpdated?.(remote);
        setMessage('Pembayaran terverifikasi. Paket Profesional aktif 30 hari.');
        setProcessing(false);
        window.clearInterval(interval);
      }
    }, 5000);
    return () => window.clearInterval(interval);
  }, [isOpen, orderId, currentUser.id, onSubscriptionUpdated]);

  if (!isOpen) return null;

  const locked = isSubscriptionLocked(subscription);
  const remDays = getSubscriptionRemainingDays(subscription);

  const redeemInvite = async () => {
    if (!inviteCode.trim()) {
      setMessage('Masukkan kode undangan.');
      return;
    }
    setProcessing(true);
    const result = await (db as any).redeemInviteCode(inviteCode);
    setProcessing(false);
    setMessage(result.message);
    if (result.success) {
      const remote = await (db as any).fetchRemoteSubscription?.(currentUser.id);
      if (remote) onSubscriptionUpdated?.(remote);
    }
  };

  const createQris = async () => {
    setProcessing(true);
    setMessage('');
    setQrUrl('');
    setQrString('');
    setOrderId('');
    const result = await (db as any).createMidtransQris();
    setProcessing(false);
    if (!result.success) {
      setMessage(result.error || 'Gagal membuat QRIS.');
      return;
    }
    setOrderId(result.orderId || '');
    setQrUrl(result.qrUrl || '');
    setQrString(result.qrString || '');
  };

  const copyText = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {}
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-4">
      <button
        type="button"
        aria-label="Tutup"
        onClick={onClose}
        className="absolute inset-0 bg-slate-950/60 backdrop-blur-[2px]"
      />
      <div className="relative z-10 max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-3xl border border-slate-200 bg-white shadow-2xl">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-100 bg-white px-5 py-4">
          <div>
            <div className="text-[10px] font-black uppercase tracking-wider text-indigo-600">
              Langganan BuktiKerja
            </div>
            <h3 className="text-base font-black text-slate-900">Pilih masa aktif</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="grid h-9 w-9 place-items-center rounded-xl text-slate-400 hover:bg-slate-100"
            aria-label="Tutup"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 p-5">
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            {[
              { id: 'trial_14d' as const, title: 'Trial', duration: '7 Hari', icon: Clock },
              { id: 'invite_code' as const, title: 'Undangan', duration: '28 Hari', icon: KeyRound },
              { id: 'pro_monthly' as const, title: 'Profesional', duration: 'Rp 32.000', icon: QrCode },
            ].map((option) => (
              <button
                key={option.id}
                type="button"
                onClick={() => setActiveOption(option.id)}
                className={`rounded-2xl border p-3 text-left ${
                  activeOption === option.id
                    ? 'border-indigo-500 bg-indigo-50'
                    : 'border-slate-200 bg-white'
                }`}
              >
                <option.icon className={`h-4 w-4 ${activeOption === option.id ? 'text-indigo-600' : 'text-slate-400'}`} />
                <div className="mt-2 text-xs font-black text-slate-900">{option.title}</div>
                <div className="mt-0.5 text-[10px] font-bold text-slate-500">{option.duration}</div>
              </button>
            ))}
          </div>

          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
            <div className="text-[10px] font-black uppercase tracking-wider text-slate-500">Status akun</div>
            <div className="mt-1 text-sm font-black text-slate-900">
              {locked ? 'Masa aktif telah habis' : `Masih aktif ${remDays} hari`}
            </div>
            {subscription?.expiresAt && (
              <div className="mt-1 text-[11px] text-slate-500">
                Berlaku sampai {new Date(subscription.expiresAt).toLocaleString('id-ID')}
              </div>
            )}
          </div>

          {activeOption === 'trial_14d' && (
            <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4">
              <div className="flex items-start gap-2">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                <p className="text-xs leading-relaxed text-slate-700">
                  Trial 7 hari diberikan otomatis satu kali saat pendaftaran akun baru dan tidak dapat diulang.
                </p>
              </div>
            </div>
          )}

          {activeOption === 'invite_code' && (
            <div className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">Kode undangan developer</label>
                <input
                  value={inviteCode}
                  onChange={(event) => setInviteCode(event.target.value.toUpperCase())}
                  placeholder="MASUKKAN-KODE"
                  className="w-full rounded-xl border border-slate-200 px-3 py-3 font-mono text-xs font-bold text-slate-900"
                />
              </div>
              <button
                type="button"
                disabled={processing}
                onClick={redeemInvite}
                className="w-full rounded-xl bg-emerald-600 px-4 py-3 text-xs font-black text-white hover:bg-emerald-700 disabled:opacity-50"
              >
                {processing ? 'Memvalidasi kode...' : 'Gunakan Kode Undangan'}
              </button>
            </div>
          )}

          {activeOption === 'pro_monthly' && (
            <div className="space-y-3">
              <div className="rounded-2xl border border-indigo-200 bg-indigo-50 p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-xs font-black text-slate-900">Paket Profesional</div>
                    <div className="mt-0.5 text-[11px] text-slate-500">Aktif 30 hari setelah pembayaran Midtrans berhasil</div>
                  </div>
                  <div className="text-lg font-black text-indigo-700">Rp 32.000</div>
                </div>
              </div>
              {!qrUrl && !qrString && (
                <button
                  type="button"
                  disabled={processing}
                  onClick={createQris}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-xs font-black text-white hover:bg-indigo-700 disabled:opacity-50"
                >
                  <QrCode className="h-4 w-4" />
                  {processing ? 'Membuat QRIS Midtrans...' : 'Buat QRIS Midtrans Production'}
                </button>
              )}
              {(qrUrl || qrString) && (
                <div className="space-y-3 rounded-2xl border border-slate-200 p-4 text-center">
                  {qrUrl && (
                    <img src={qrUrl} alt="QRIS Midtrans" className="mx-auto h-56 w-56 rounded-xl border border-slate-200 object-contain" />
                  )}
                  {qrString && !qrUrl && (
                    <div className="break-all rounded-xl bg-slate-100 p-3 font-mono text-[10px] text-slate-700">{qrString}</div>
                  )}
                  {orderId && (
                    <button
                      type="button"
                      onClick={() => copyText(orderId)}
                      className="mx-auto flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-[11px] font-bold text-slate-700"
                    >
                      {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                      {copied ? 'Order ID tersalin' : `Order ID: ${orderId}`}
                    </button>
                  )}
                  <div className="text-[11px] text-slate-500">
                    Selesaikan pembayaran melalui aplikasi bank atau e-wallet Anda yang mendukung QRIS.
                  </div>
                </div>
              )}
            </div>
          )}

          {message && (
            <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700">
              {message}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
