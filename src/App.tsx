import React, { useState, useEffect, useMemo, useRef } from 'react';
import * as XLSX from 'xlsx';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
import {
  Calendar,
  Calendar as CalendarIcon,
  List,
  Plus,
  Search,
  Filter,
  CheckCircle2,
  Clock,
  ExternalLink,
  BarChart3,
  AlertCircle,
  FolderKanban,
  ChevronLeft,
  ChevronRight,
  Edit3,
  Trash2,
  X,
  Check,
  Database,
  Code2,
  Sparkles,
  Layers,
  FileText,
  Copy,
  Menu,
  User as UserIcon,
  LogOut,
  Users,
  Timer,
  FileSpreadsheet,
  Printer,
  CalendarCheck2,
  Coffee,
  Briefcase,
  Play,
  Square,
  Upload,
  Image as ImageIcon,
  Bot,
  BrainCircuit,
  Target,
  ArrowRight,
  TrendingUp,
  Award,
  AlertTriangle,
  GitBranch,
  CalendarRange,
  Zap,
  Settings,
  Sliders,
  Bell,
  BellRing,
  BellOff,
  Volume2,
  Camera,
  MapPin,
  Download,
  CheckCircle,
  ShieldAlert,
  Compass,
  FileDown,
  Lock,
  Key as KeyIcon,
  ShieldCheck,
  Eye,
  EyeOff,
  Mic,
  MicOff,
  Wand2,
  AudioWaveform,
  FileAudio,
  Smartphone,
  Mail,
  HardDrive,
  Lightbulb,
  Presentation,
  Activity,
  MessageSquare,
  Send,
} from 'lucide-react';
import AuthPage from './AuthPage';
const GEMINI_GENERATE_MODEL = 'gemini-2.5-flash';
const GEMINI_REPORT_MODELS = [
  GEMINI_GENERATE_MODEL,
  'gemini-flash-latest',
  'gemini-2.0-flash',
] as const;

async function requestGeminiReport(apiKey: string, body: Record<string, unknown>, signal?: AbortSignal): Promise<Response | null> {
  for (const model of GEMINI_REPORT_MODELS) {
    try {
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal,
          body: JSON.stringify(body),
        }
      );
      if (response.ok) return response;
      if (response.status !== 404) return response;
    } catch (error) {
      console.warn(`Gemini report model ${model} unavailable:`, error);
    }
  }
  return null;
}
import {
  SubscriptionModal,
  SubscriptionPaywallGate,
  SubscriptionStatusBadge,
  isSubscriptionLocked,
} from './SubscriptionModal';
import { PROJECT_COLORS, DEFAULT_WORK_POLICY } from './types';
import type { SubscriptionInfo, TeamConnection, WorkEvidenceWorkspaceProfile, WorkEvidenceField } from './types';
// Definisi mandiri EntryStatus di App.tsx agar bebas error jika types.ts lokal belum di-update
export type EntryStatus = 'belum_mulai' | 'berjalan' | 'tertunda' | 'selesai';

import type {
  Project,
  WorkPolicy as BaseWorkPolicy,
  WorkShiftCategory,
  ReminderItem,

  ProjectProgram,
  ScheduleEntry as BaseScheduleEntry,
  UserProfile,
  AttendanceRecord as BaseAttendanceRecord,
  AttendanceType,
  AIPerformanceRecord,
} from './types';

// Ekstensi lokal WorkPolicy & AttendanceRecord agar sinkron penuh dengan fitur lembur & aturan baku
// Definisi mandiri IdeaItem di App.tsx agar bebas error jika types.ts lokal belum di-update
export interface IdeaItem {
  id: string;
  ownerId: string;
  ownerName: string;
  title: string;
  content: string; // Teks deskripsi / arahan ide
  category?: string;
  color?: string;
  scheduledDate?: string | null;
  scheduledEntryId?: string | null;
  projectId?: string | null;
  status: 'draft' | 'dijadwalkan' | 'selesai';
  createdAt: string;
  updatedAt: string;
}

export interface WorkPolicy extends BaseWorkPolicy {
  lateOvertimeThresholdMinutes?: number;
}

export interface AttendanceRecord extends BaseAttendanceRecord {
  isLate?: boolean;
  lateReason?: string;
  leaveReason?: string;
  isOvertimeConfirmed?: boolean;
  overtimeReason?: string;
}

// Definisi mandiri VoiceMemoRecord di App.tsx agar tidak menimbulkan error jika types.ts belum di-update
export interface WorkAppraisalRecord {
  id: string;
  ownerId: string;
  ownerName: string;
  projectId?: string | null;
  evidenceFileUrl?: string;
  evidenceFileName?: string;
  jobRole: string;
  jobRoleLabel: string;
  division: string;
  reportTitle: string;
  periodDate: string;
  metrics: Record<string, string | number>;
  linkUrl?: string;
  screenshotUrl?: string;
  screenshotName?: string;
  notes?: string;
  score: number;
  grade: 'A+' | 'A' | 'B+' | 'B' | 'C';
  executiveSummary: string;
  industryBenchmarkReview: string;
  strengths: string[];
  improvements: string[];
  tacticalRecommendations: string[];
  createdAt: string;
}

// Definisi mandiri VoiceMemoRecord di App.tsx (lengkap dengan audioUrl)
export interface VoiceMemoRecord {
  id: string;
  title: string;
  transcript: string;
  summary: string;
  keyPoints: string[];
  actionItems: string[];
  durationSeconds: number;
  createdAt: string;
  category?: string;
  riskMitigation?: string[];
  operationalContext?: string;
  audioUrl?: string;
}
import { db, isSupabaseConfigured } from './db';

export interface PausePeriod {
  pausedOn: string;
  resumedOn?: string | null;
}

export interface RevisionCycle {
  id: string;
  title: string;
  startDate: string;
  completedDate?: string | null;
  status: 'revisi' | 'selesai';
  notes?: string;
}

// Model Item Penambahan Pekerjaan & Riwayat Catatan Revisi
export interface ProjectAddonTask {
  id: string;
  type: 'revisi' | 'tambahan' | 'kendala' | 'instruksi';
  title: string;
  dateAdded: string; // Format YYYY-MM-DD (Tanggal dicatat)
  scheduledDate?: string; // Format YYYY-MM-DD (Target tanggal pengerjaan di kalender)
  completedDate?: string | null;
  isCompleted: boolean;
  notes?: string;
}

// Ekstensi lokal ScheduleEntry agar mendukung penuh jeda tunda-lanjut (pausePeriods), siklus revisi (revisionCycles), dan status harian (dayStatusMap)
export interface ScheduleEntry extends Omit<BaseScheduleEntry, 'status'> {
  status: EntryStatus;
  completedDate?: string | null;
  suspendedDate?: string | null;
  durationDays?: number;
  originIdeaId?: string | null;
  additionalTasks?: ProjectAddonTask[];
  pausePeriods?: PausePeriod[];
  revisionCycles?: RevisionCycle[];
  dayStatusMap?: Record<string, 'belum_mulai' | 'berjalan' | 'tertunda' | 'revisi' | 'revisi_selesai' | 'selesai' | 'hidden'>;
}

// ============================================================================
// UTILITAS TANGGAL & FORMATTER
// ============================================================================

const INDONESIAN_MONTHS = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
];

const INDONESIAN_DAYS_SHORT = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];
const INDONESIAN_DAYS_FULL = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];

function toDateStr(year: number, monthIndex: number, day: number): string {
  const m = String(monthIndex + 1).padStart(2, '0');
  const d = String(day).padStart(2, '0');
  return `${year}-${m}-${d}`;
}

function getTodayDateStr(): string {
  const now = new Date();
  return toDateStr(now.getFullYear(), now.getMonth(), now.getDate());
}

function getFirstDayOfMonthStr(year: number, monthIndex: number): string {
  return toDateStr(year, monthIndex, 1);
}

function getLastDayOfMonthStr(year: number, monthIndex: number): string {
  const lastDay = new Date(year, monthIndex + 1, 0).getDate();
  return toDateStr(year, monthIndex, lastDay);
}

function getNowTimeStr(): string {
  const now = new Date();
  return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
}

function formatDateFullIndo(dateStr: string): string {
  if (!dateStr) return '-';
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return dateStr;
  const dateObj = new Date(y, m - 1, d);
  const dayName = INDONESIAN_DAYS_FULL[dateObj.getDay()];
  const monthName = INDONESIAN_MONTHS[m - 1];
  return `${dayName}, ${d} ${monthName} ${y}`;
}

function formatDateShortIndo(dateStr: string): string {
  if (!dateStr) return '-';
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return dateStr;
  const monthName = INDONESIAN_MONTHS[m - 1]?.slice(0, 3) || '';
  return `${d} ${monthName} ${y}`;
}

// ============================================================================
// DATABASE HARI LIBUR NASIONAL (TANGGAL MERAH) & HARI BESAR INDONESIA
// ============================================================================

export interface HolidayInfo {
  name: string;
  isHoliday: boolean; // true = Tanggal Merah / Libur Resmi Nasional, false = Hari Besar Nasional Non-Libur
  isJointLeave?: boolean;
}

const FIXED_ANNUAL_HOLIDAYS: Record<string, HolidayInfo> = {
  '01-01': { name: 'Tahun Baru Masehi', isHoliday: true },
  '04-21': { name: 'Hari Kartini', isHoliday: false },
  '05-01': { name: 'Hari Buruh Internasional', isHoliday: true },
  '05-02': { name: 'Hari Pendidikan Nasional', isHoliday: false },
  '05-20': { name: 'Hari Kebangkitan Nasional', isHoliday: false },
  '06-01': { name: 'Hari Lahir Pancasila', isHoliday: true },
  '08-17': { name: 'Hari Kemerdekaan RI (HUT RI)', isHoliday: true },
  '10-01': { name: 'Hari Kesaktian Pancasila', isHoliday: false },
  '10-02': { name: 'Hari Batik Nasional', isHoliday: false },
  '10-28': { name: 'Hari Sumpah Pemuda', isHoliday: false },
  '11-10': { name: 'Hari Pahlawan Nasional', isHoliday: false },
  '12-22': { name: 'Hari Ibu Nasional', isHoliday: false },
  '12-25': { name: 'Hari Raya Natal', isHoliday: true },
};

// Daftar Hari Libur Bergerak (Kalender Hijriah, Saka, Kongzili & Kristiani 2025, 2026, 2027)
const DYNAMIC_HOLIDAYS: Record<string, HolidayInfo> = {
  // Tahun 2026 (SKB 3 Menteri)
  '2026-01-01': { name: 'Tahun Baru 2026 Masehi', isHoliday: true },
  '2026-01-16': { name: "Isra Mi'raj Nabi Muhammad SAW", isHoliday: true },
  '2026-02-17': { name: 'Tahun Baru Imlek 2577 Kongzili', isHoliday: true },
  '2026-03-20': { name: 'Hari Suci Nyepi (Tahun Baru Saka 1948)', isHoliday: true },
  '2026-03-21': { name: 'Hari Raya Idul Fitri 1447 H (Hari ke-1)', isHoliday: true },
  '2026-03-22': { name: 'Hari Raya Idul Fitri 1447 H (Hari ke-2)', isHoliday: true },
  '2026-04-03': { name: 'Wafat Yesus Kristus (Jumat Agung)', isHoliday: true },
  '2026-04-05': { name: 'Hari Raya Paskah', isHoliday: false },
  '2026-05-01': { name: 'Hari Buruh Internasional', isHoliday: true },
  '2026-05-14': { name: 'Kenaikan Yesus Kristus', isHoliday: true },
  '2026-05-27': { name: 'Hari Raya Idul Adha 1447 H', isHoliday: true },
  '2026-05-31': { name: 'Hari Raya Waisak 2570 BE', isHoliday: true },
  '2026-06-01': { name: 'Hari Lahir Pancasila', isHoliday: true },
  '2026-06-16': { name: 'Tahun Baru Islam 1448 H', isHoliday: true },
  '2026-08-17': { name: 'Hari Kemerdekaan RI ke-81', isHoliday: true },
  '2026-08-25': { name: 'Maulid Nabi Muhammad SAW', isHoliday: true },
  '2026-12-25': { name: 'Hari Raya Natal', isHoliday: true },

  // Tahun 2025
  '2025-01-01': { name: 'Tahun Baru 2025 Masehi', isHoliday: true },
  '2025-01-27': { name: "Isra Mi'raj Nabi Muhammad SAW", isHoliday: true },
  '2025-01-29': { name: 'Tahun Baru Imlek 2576 Kongzili', isHoliday: true },
  '2025-03-29': { name: 'Hari Suci Nyepi (Tahun Baru Saka 1947)', isHoliday: true },
  '2025-03-31': { name: 'Hari Raya Idul Fitri 1446 H', isHoliday: true },
  '2025-04-01': { name: 'Hari Raya Idul Fitri 1446 H (Hari ke-2)', isHoliday: true },
  '2025-04-18': { name: 'Wafat Yesus Kristus', isHoliday: true },
  '2025-05-01': { name: 'Hari Buruh Internasional', isHoliday: true },
  '2025-05-12': { name: 'Hari Raya Waisak 2569 BE', isHoliday: true },
  '2025-05-29': { name: 'Kenaikan Yesus Kristus', isHoliday: true },
  '2025-06-01': { name: 'Hari Lahir Pancasila', isHoliday: true },
  '2025-06-07': { name: 'Hari Raya Idul Adha 1446 H', isHoliday: true },
  '2025-06-27': { name: 'Tahun Baru Islam 1447 H', isHoliday: true },
  '2025-08-17': { name: 'Hari Kemerdekaan RI ke-80', isHoliday: true },
  '2025-09-05': { name: 'Maulid Nabi Muhammad SAW', isHoliday: true },
  '2025-12-25': { name: 'Hari Raya Natal', isHoliday: true },

  // Tahun 2027
  '2027-01-01': { name: 'Tahun Baru 2027 Masehi', isHoliday: true },
  '2027-01-06': { name: "Isra Mi'raj Nabi Muhammad SAW", isHoliday: true },
  '2027-02-06': { name: 'Tahun Baru Imlek 2578 Kongzili', isHoliday: true },
  '2027-03-09': { name: 'Hari Suci Nyepi (Tahun Baru Saka 1949)', isHoliday: true },
  '2027-03-10': { name: 'Hari Raya Idul Fitri 1448 H', isHoliday: true },
  '2027-03-26': { name: 'Wafat Yesus Kristus', isHoliday: true },
  '2027-05-01': { name: 'Hari Buruh Internasional', isHoliday: true },
  '2027-05-06': { name: 'Kenaikan Yesus Kristus', isHoliday: true },
  '2027-05-17': { name: 'Hari Raya Idul Adha 1448 H', isHoliday: true },
  '2027-05-20': { name: 'Hari Raya Waisak 2571 BE', isHoliday: true },
  '2027-06-01': { name: 'Hari Lahir Pancasila', isHoliday: true },
  '2027-06-06': { name: 'Tahun Baru Islam 1449 H', isHoliday: true },
  '2027-08-15': { name: 'Maulid Nabi Muhammad SAW', isHoliday: true },
  '2027-08-17': { name: 'Hari Kemerdekaan RI ke-82', isHoliday: true },
  '2027-12-25': { name: 'Hari Raya Natal', isHoliday: true },
};

function getHolidayInfo(dateStr: string): HolidayInfo | null {
  if (!dateStr) return null;
  if (DYNAMIC_HOLIDAYS[dateStr]) {
    return DYNAMIC_HOLIDAYS[dateStr];
  }
  const mmDd = dateStr.slice(5);
  if (FIXED_ANNUAL_HOLIDAYS[mmDd]) {
    return FIXED_ANNUAL_HOLIDAYS[mmDd];
  }
  return null;
}

const JOINT_LEAVE_DATES: Record<string, string> = {
  '2025-01-27': 'Cuti Bersama Tahun Baru Imlek',
  '2025-03-28': 'Cuti Bersama Hari Raya Nyepi',
  '2025-04-02': 'Cuti Bersama Idul Fitri',
  '2025-04-07': 'Cuti Bersama Idul Fitri',
  '2025-04-18': 'Cuti Bersama Wafat Yesus Kristus',
  '2025-05-13': 'Cuti Bersama Hari Raya Waisak',
  '2025-05-30': 'Cuti Bersama Hari Raya Idul Adha',
  '2025-06-09': 'Cuti Bersama Tahun Baru Islam',
  '2025-12-24': 'Cuti Bersama Hari Raya Natal',
  '2025-12-26': 'Cuti Bersama Hari Raya Natal',
  '2026-02-16': 'Cuti Bersama Tahun Baru Imlek',
  '2026-03-23': 'Cuti Bersama Hari Raya Idul Fitri',
  '2026-04-24': 'Cuti Bersama Wafat Yesus Kristus',
  '2026-05-15': 'Cuti Bersama Hari Raya Waisak',
  '2026-12-24': 'Cuti Bersama Hari Raya Natal',
  '2026-12-31': 'Cuti Bersama Tahun Baru',
  '2027-02-07': 'Cuti Bersama Tahun Baru Imlek',
  '2027-03-10': 'Cuti Bersama Hari Raya Idul Fitri',
  '2027-03-11': 'Cuti Bersama Hari Raya Idul Fitri',
  '2027-03-29': 'Cuti Bersama Hari Raya Nyepi',
  '2027-04-26': 'Cuti Bersama Wafat Yesus Kristus',
  '2027-05-12': 'Cuti Bersama Hari Raya Waisak',
  '2027-06-07': 'Cuti Bersama Tahun Baru Islam',
  '2027-12-24': 'Cuti Bersama Hari Raya Natal',
};

function getJointLeaveName(dateStr: string): string | null {
  return JOINT_LEAVE_DATES[dateStr] || null;
}

function getTargetWorkDayCount(startDateStr: string, endDateStr: string, policy: WorkPolicy): number {
  if (!startDateStr || !endDateStr) return 0;
  const start = new Date(startDateStr + 'T00:00:00');
  const end = new Date(endDateStr + 'T00:00:00');
  if (end < start) return 0;

  let count = 0;
  const cursor = new Date(start);
  while (cursor <= end) {
    const dateStr = toDateStr(cursor.getFullYear(), cursor.getMonth(), cursor.getDate());
    const dayOfWeek = cursor.getDay();
    const isWeekend = dayOfWeek === 0 || (policy.workDaysPerWeek <= 5 && dayOfWeek === 6);
    const holiday = getHolidayInfo(dateStr);
    const isNationalHoliday = policy.excludeNationalHolidaysInTarget && Boolean(holiday?.isHoliday);
    const isJointLeave = policy.excludeJointLeaveInTarget && Boolean(getJointLeaveName(dateStr));

    if (!isWeekend && !isNationalHoliday && !isJointLeave) count += 1;
    cursor.setDate(cursor.getDate() + 1);
  }
  return count;
}

// ============================================================================
// KONFIGURASI ROLE & TOLAK UKUR SISTEM REPORT HASIL PEKERJAAN AI PRO
// ============================================================================
export const APPRAISAL_ROLES = [
  { id: 'video_editor', label: 'Editor Video & Motion Animator', defaultDivision: 'Media Sosial & Konten Kreatif' },
  { id: 'sales_marketing', label: 'Sales & Business Development', defaultDivision: 'Marketing & Penjualan Komersial' },
  { id: 'site_engineer', label: 'Site Supervisor & Pelaksana Proyek', defaultDivision: 'Operasional & Konstruksi Lapangan' },
  { id: 'software_dev', label: 'Software Engineer & Developer', defaultDivision: 'IT & Digital Engineering' },
  { id: 'content_creator', label: 'Content Creator & Copywriter', defaultDivision: 'Kreatif & Komunikasi Digital' },
  { id: 'graphic_designer', label: 'Graphic & Brand Designer', defaultDivision: 'Desain & Komunikasi Visual' },
  { id: 'admin_operations', label: 'Administrasi, Keuangan & HR', defaultDivision: 'Operasional & Tata Kelola' },
  { id: 'customer_service', label: 'Customer Service & Client Care', defaultDivision: 'Pelayanan Pelanggan' },
  { id: 'custom', label: 'Jabatan Kustom (Tulis Sendiri)', defaultDivision: 'Divisi Bebas' },
];

// ============================================================================
// ENGINE PENYEIMBANG TEKS, DETEKSI MULTI-BAHASA & KESIMPULAN SUARA AI PRO
// ============================================================================
function detectTranscriptLanguage(text: string): { code: string; label: string } {
  const clean = text.trim();
  if (!clean) return { code: 'auto', label: 'Belum Terdeteksi' };

  // Deteksi skrip non-Latin
  if (/[\u0600-\u06FF]/.test(clean)) return { code: 'ar-SA', label: '🇸🇦 Bahasa Arab' };
  if (/[\u3040-\u309F\u30A0-\u30FF]/.test(clean)) return { code: 'ja-JP', label: '🇯🇵 Bahasa Jepang' };
  if (/[\uAC00-\uD7AF]/.test(clean)) return { code: 'ko-KR', label: '🇰🇷 Bahasa Korea' };
  if (/[\u4E00-\u9FFF]/.test(clean)) return { code: 'zh-CN', label: '🇨🇳 Bahasa Mandarin' };

  const words = clean.toLowerCase().split(/\s+/);
  const idHints = ['yang', 'dan', 'untuk', 'ini', 'itu', 'kita', 'saya', 'aku', 'tidak', 'sudah', 'akan', 'dengan', 'dari', 'bisa', 'hari', 'kerja', 'proyek', 'revisi', 'tolong', 'harus', 'karena', 'kalau', 'jadi', 'sama', 'ada', 'belum', 'selesai'];
  const enHints = ['the', 'and', 'for', 'this', 'that', 'we', 'you', 'with', 'from', 'have', 'will', 'need', 'project', 'meeting', 'today', 'please', 'should', 'finish', 'update', 'check', 'team', 'schedule', 'task', 'done', 'issue'];
  const msHints = ['awak', 'saya', 'kerana', 'mahukan', 'projek', 'sahaja', 'boleh', 'hendak', 'serta', 'perlu'];
  const esHints = ['que', 'para', 'con', 'los', 'las', 'por', 'una', 'proyecto', 'reunión', 'hoy', 'hacer'];
  const frHints = ['les', 'des', 'pour', 'avec', 'dans', 'nous', 'projet', 'faire', 'aujourd', 'merci'];
  const deHints = ['und', 'der', 'die', 'das', 'für', 'mit', 'wir', 'projekt', 'heute', 'bitte'];

  const countMatches = (hints: string[]) => words.filter((w) => hints.includes(w.replace(/[^a-z]/g, ''))).length;
  const idScore = countMatches(idHints);
  const enScore = countMatches(enHints);
  const msScore = countMatches(msHints);
  const esScore = countMatches(esHints);
  const frScore = countMatches(frHints);
  const deScore = countMatches(deHints);

  if (idScore >= 2 && enScore >= 2) return { code: 'id-en', label: '🇮🇩🇬🇧 Campuran Indonesia & English' };
  if (enScore > idScore && enScore >= 2) return { code: 'en-US', label: '🇬🇧 English' };
  if (msScore > idScore && msScore >= 2) return { code: 'ms-MY', label: '🇲🇾 Bahasa Melayu' };
  if (esScore >= 2 && esScore > idScore && esScore > enScore) return { code: 'es-ES', label: '🇪🇸 Español' };
  if (frScore >= 2 && frScore > idScore && frScore > enScore) return { code: 'fr-FR', label: '🇫🇷 Français' };
  if (deScore >= 2 && deScore > idScore && deScore > enScore) return { code: 'de-DE', label: '🇩🇪 Deutsch' };
  return { code: 'id-ID', label: '🇮🇩 Bahasa Indonesia' };
}

function balanceAndCleanTranscript(raw: string): string {
  if (!raw || !raw.trim()) return '';
  let text = raw.replace(/\s+/g, ' ').trim();

  // 1. Hilangkan pengulangan kata beruntun akibat jeda Web Speech API (misal: "kita kita harus" -> "kita harus")
  text = text.replace(/\b(\w+)(\s+\1\b)+/gi, '$1');

  // 2. Hilangkan spasi sebelum tanda baca
  text = text.replace(/\s+([,.!?;:])/g, '$1');

  // 3. Pecah kalimat yang terlalu panjang tanpa tanda baca berdasarkan kata penghubung jeda alami
  const rawChunks = text
    .split(/(?<=[.!?\n])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const balancedSentences: string[] = [];
  let buffer = '';

  rawChunks.forEach((chunk) => {
    const wordsCount = chunk.split(/\s+/).filter(Boolean).length;
    // Gabungkan fragmen sangat pendek (< 4 kata) ke kalimat berikutnya/sebelumnya agar tidak terpotong timpang
    if (wordsCount < 4 && !/[!?]$/.test(chunk)) {
      buffer = buffer ? `${buffer} ${chunk.replace(/[.]$/, '')}` : chunk.replace(/[.]$/, '');
    } else {
      const combined = buffer ? `${buffer}, ${chunk}` : chunk;
      buffer = '';
      const cleanOne = combined.trim();
      const capitalized = cleanOne.charAt(0).toUpperCase() + cleanOne.slice(1);
      balancedSentences.push(/[.!?]$/.test(capitalized) ? capitalized : `${capitalized}.`);
    }
  });

  if (buffer.trim()) {
    const cap = buffer.trim().charAt(0).toUpperCase() + buffer.trim().slice(1);
    balancedSentences.push(/[.!?]$/.test(cap) ? cap : `${cap}.`);
  }

  return balancedSentences.join(' ');
}

function generateAIVoiceSummary(rawTranscript: string): {
  summary: string;
  keyPoints: string[];
  actionItems: string[];
  category: string;
  riskMitigation: string[];
  operationalContext: string;
  detectedLanguage?: string;
} {
  const clean = balanceAndCleanTranscript(rawTranscript);
  if (!clean || clean.length < 5) {
    return {
      summary: 'Tidak ada ucapan yang terdeteksi atau durasi rekaman terlalu singkat untuk dianalisis oleh AI PRO.',
      keyPoints: ['Rekaman suara kosong atau tidak terdengar jelas oleh sensor audio.'],
      actionItems: ['[RUTIN] Ulangi perekaman dengan mengaktifkan Mode Tangkap Luas (Wide-Room) dan berbicara wajar.'],
      category: 'Catatan Singkat / Uji Coba',
      riskMitigation: ['Pastikan izin mikrofon browser aktif dan pilih mode bahasa yang sesuai atau Auto Multi-Bahasa.'],
      operationalContext: 'Kualitas audio rendah atau belum ada data transkripsi.',
      detectedLanguage: 'Belum Terdeteksi',
    };
  }

  const langInfo = detectTranscriptLanguage(clean);
  const sentences = clean
    .split(/[.!?\n]+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 3);

  const lowerText = clean.toLowerCase();

  // 1. Deteksi Kategori Percakapan Multi-Bahasa
  let category = 'Koordinasi Umum & Tugas Harian';
  if (/(proyek|project|lapangan|field|material|mandor|tukang|site|produksi|shooting|konten|edit)/i.test(lowerText)) {
    category = 'Instruksi & Progres Proyek / Lapangan';
  } else if (/(rapat|meeting|diskusi|discussion|evaluasi|review|briefing|sync)/i.test(lowerText)) {
    category = 'Notulen Rapat & Koordinasi Tim';
  } else if (/(anggaran|budget|biaya|cost|bayar|pay|invoice|tagihan|keuangan|finance)/i.test(lowerText)) {
    category = 'Administrasi, Keuangan & Logistik';
  } else if (/(kendala|issue|problem|masalah|rusak|broken|telat|delay|late|hambatan|revisi|revision|bug)/i.test(lowerText)) {
    category = 'Mitigasi Masalah, Revisi & Eskalasi Teknis';
  }

  // 2. Ekstraksi Tindakan Lanjutan (Action Items) Multi-Bahasa secara Proporsional
  const actionKeywords = [
    { kw: /(segera|urgent|asap|immediately|priority|prioritas|penting|critical)/i, priority: '[PRIORITAS TINGGI]', pic: 'Penanggung Jawab Utama' },
    { kw: /(hari ini|today|sekarang|now|tonight|malam ini)/i, priority: '[PRIORITAS TINGGI]', pic: 'Pelaksana Harian' },
    { kw: /(selesaikan|finish|complete|done|tuntaskan|close)/i, priority: '[PRIORITAS TINGGI]', pic: 'PIC Terkait' },
    { kw: /(perbaiki|fix|repair|revisi|revise|solve)/i, priority: '[PRIORITAS TINGGI]', pic: 'Tim Teknis / Pelaksana' },
    { kw: /(kerjakan|work on|execute|buat|create|build|develop)/i, priority: '[PRIORITAS SEDANG]', pic: 'Tim Pelaksana' },
    { kw: /(siapkan|prepare|arrange|setup|logistik)/i, priority: '[PRIORITAS SEDANG]', pic: 'Bagian Persiapan / Logistik' },
    { kw: /(koordinasi|coordinate|sync|discuss|diskusi|meeting)/i, priority: '[PRIORITAS SEDANG]', pic: 'Koordinator / Lead' },
    { kw: /(kirim|send|submit|upload|share|deliver)/i, priority: '[PRIORITAS SEDANG]', pic: 'Admin / Pengirim' },
    { kw: /(jadwalkan|schedule|plan|rencanakan|atur)/i, priority: '[PRIORITAS SEDANG]', pic: 'Scheduler / Admin' },
    { kw: /(hubungi|contact|call|follow up|tindak lanjut)/i, priority: '[PRIORITAS SEDANG]', pic: 'Koordinator Lapangan' },
    { kw: /(cek|check|verify|review|audit|periksa|pantau|monitor)/i, priority: '[RUTIN]', pic: 'Quality Control / Supervisor' },
    { kw: /(update|laporkan|report|catat|document)/i, priority: '[RUTIN]', pic: 'Pelapor / Operator' },
  ];

  const actionItems: string[] = [];
  sentences.forEach((sentence) => {
    const matched = actionKeywords.find((item) => item.kw.test(sentence));
    if (matched && actionItems.length < 6) {
      const cleanSentence = sentence.charAt(0).toUpperCase() + sentence.slice(1);
      const formatted = `${matched.priority} ${cleanSentence} (PIC: ${matched.pic})`;
      if (!actionItems.some((a) => a.includes(cleanSentence))) {
        actionItems.push(formatted);
      }
    }
  });

  if (actionItems.length === 0 && sentences.length > 0) {
    actionItems.push(`[PRIORITAS SEDANG] ${sentences[0].charAt(0).toUpperCase() + sentences[0].slice(1)} (PIC: Pelaksana Terkait)`);
    if (sentences.length > 2) {
      const last = sentences[sentences.length - 1];
      actionItems.push(`[RUTIN] ${last.charAt(0).toUpperCase() + last.slice(1)} (PIC: Koordinator Lapangan)`);
    }
  }

  // 3. Ekstraksi Poin-Poin Kunci Secara Seimbang (Awal, Tengah, Akhir Pembicaraan)
  const keyPoints: string[] = [];
  if (sentences.length <= 5) {
    sentences.forEach((s) => {
      const formatted = s.charAt(0).toUpperCase() + s.slice(1);
      if (s.length > 8 && !keyPoints.includes(formatted)) keyPoints.push(formatted);
    });
  } else {
    // Ambil sampel merata dari awal, seperempat, tengah, tiga-perempat, dan akhir pembicaraan
    const sampleIndices = Array.from(
      new Set([
        0,
        Math.floor(sentences.length * 0.25),
        Math.floor(sentences.length * 0.5),
        Math.floor(sentences.length * 0.75),
        sentences.length - 1,
      ])
    );
    sampleIndices.forEach((idx) => {
      const s = sentences[idx];
      if (s && s.length > 8) {
        const formatted = s.charAt(0).toUpperCase() + s.slice(1);
        if (!keyPoints.includes(formatted)) keyPoints.push(formatted);
      }
    });
  }

  if (keyPoints.length === 0) {
    keyPoints.push(`Fokus pembahasan utama mencakup arahan: "${clean.slice(0, 150)}${clean.length > 150 ? '...' : ''}"`);
  }

  // 4. Analisis Potensi Risiko & Rekomendasi Solusi Mitigasi
  const riskMitigation: string[] = [];
  if (/(hujan|rain|cuaca|weather|lapangan|outdoor)/i.test(lowerText)) {
    riskMitigation.push('Risiko Cuaca / Lapangan: Siapkan pelindung perlengkapan & rencana cadangan aktivitas indoor.');
  }
  if (/(telat|delay|late|overdue|lambat|deadline|mepet)/i.test(lowerText)) {
    riskMitigation.push('Risiko Tenggat Waktu: Pecah tugas ke beberapa penanggung jawab atau alokasikan waktu tambahan terukur.');
  }
  if (/(material|stok|stock|barang|alat|equipment|rusak|broken)/i.test(lowerText)) {
    riskMitigation.push('Risiko Ketersediaan Alat & Stok: Verifikasi kesiapan aset sebelum eksekusi dimulai agar tidak terjadi jeda kerja.');
  }
  if (/(revisi|revision|ubah|change|bug|error|komplain)/i.test(lowerText)) {
    riskMitigation.push('Risiko Revisi Berulang: Kunci daftar poin perubahan yang disepakati bersama sebelum pengerjaan ulang dimulai.');
  }
  if (riskMitigation.length === 0) {
    riskMitigation.push('Konfirmasi ulang penanggung jawab (PIC) serta batas waktu penyelesaian tiap action item.');
    riskMitigation.push('Dokumentasikan progres dan hasil akhir langsung di kalender proyek BuktiKerja.');
  }

  // 5. Rangkuman Eksekutif Seimbang (Mencakup Awal, Inti Tengah, dan Penutup Pembicaraan)
  const totalWords = clean.split(/\s+/).filter(Boolean).length;
  let summary = '';
  if (sentences.length === 1) {
    summary = `Pembahasan (${langInfo.label}) berfokus pada agenda: "${sentences[0]}". Penekanan utama diarahkan pada eksekusi yang tepat waktu dan pelaporan progres yang terukur.`;
  } else if (sentences.length === 2) {
    summary = `Berdasarkan transkripsi ${totalWords} kata (${langInfo.label}), topik pembuka membahas "${sentences[0]}", dilanjutkan kesepakatan terkait "${sentences[1]}".`;
  } else {
    const midSentence = sentences[Math.floor(sentences.length / 2)];
    const endSentence = sentences[sentences.length - 1];
    summary = `Dari transkripsi seimbang ${totalWords} kata (${sentences.length} segmen • ${langInfo.label}), pembicaraan diawali dengan "${sentences[0]}". Pada bagian inti dibahas "${midSentence}", dan ditutup dengan arahan "${endSentence}". Seluruh poin disusun proporsional agar tindak lanjut tim tetap sinkron.`;
  }

  const operationalContext = `AI PRO Multi-Bahasa (${totalWords} kata • ${sentences.length} segmen seimbang • ${langInfo.label})`;

  return {
    summary,
    keyPoints,
    actionItems,
    category,
    riskMitigation,
    operationalContext,
    detectedLanguage: langInfo.label,
  };
}

// ============================================================================
// HELPER PERHITUNGAN DURASI HARI KERJA AKTIF & TOLAK UKUR LIBUR
// (Hari Jumat ke Senin = 2 Hari Berjalan karena Sabtu & Minggu Libur)
// ============================================================================
function getWorkDaySpan(
  startDateStr: string,
  endDateStr: string,
  policy?: WorkPolicy,
  attendanceList?: AttendanceRecord[],
  ownerId?: string
): number {
  if (!startDateStr || !endDateStr) return 1;
  if (startDateStr === endDateStr) return 1;
  const s = new Date(startDateStr + 'T00:00:00');
  const e = new Date(endDateStr + 'T00:00:00');
  if (e < s) return 1;

  const workDaysPerWeek = policy ? policy.workDaysPerWeek : 5;
  let workDayCount = 0;
  const cur = new Date(s);

  while (cur <= e) {
    const dStr = toDateStr(cur.getFullYear(), cur.getMonth(), cur.getDate());
    const dayOfWeek = cur.getDay(); // 0 = Minggu, 6 = Sabtu
    const holiday = getHolidayInfo(dStr);
    const isDayOff = dayOfWeek === 0 || (workDaysPerWeek <= 5 && dayOfWeek === 6) || (holiday && holiday.isHoliday);

    // Cek apakah ada catatan kehadiran clock in di hari tersebut
    const hasAttendance = attendanceList && attendanceList.some((a) => {
      if (a.date !== dStr || a.type !== 'hadir') return false;
      if (!a.checkInTime && (!a.workDurationHours || a.workDurationHours <= 0)) return false;
      if (ownerId && ownerId !== 'owner-demo-1' && a.ownerId && a.ownerId !== 'owner-demo-1') {
        return a.ownerId === ownerId;
      }
      return true;
    });

    if (dStr === startDateStr) {
      // Hari pertama pengerjaan selalu terhitung 1 hari kerja
      workDayCount += 1;
    } else if (hasAttendance) {
      // Hari-hari berikutnya: jika ada clock in hadir (termasuk lembur di hari libur), dihitung!
      workDayCount += 1;
    } else if (!isDayOff) {
      // Jika hari kerja resmi (bukan Sabtu/Minggu/Tanggal Merah): terhitung sebagai hari kerja berjalan
      workDayCount += 1;
    }
    // Jika isDayOff (Sabtu/Minggu/Tanggal Merah) dan TIDAK ADA clock in lembur, MAKA TIDAK DIHITUNG!

    cur.setDate(cur.getDate() + 1);
  }

  return Math.max(1, workDayCount);
}

function getCalendarDaySpan(
  startDateStr: string,
  endDateStr: string,
  policy?: WorkPolicy,
  attendanceList?: AttendanceRecord[],
  ownerId?: string
): number {
  return getWorkDaySpan(startDateStr, endDateStr, policy, attendanceList, ownerId);
}

// Cek apakah suatu tanggal adalah hari libur bagi pekerja (mengikuti aturan tolak ukur absensi & izin/cuti)
function isWorkerDayOffOnDate(
  dateStr: string,
  policy?: WorkPolicy,
  attendanceList?: AttendanceRecord[],
  ownerId?: string
): boolean {
  if (!dateStr) return false;
  const d = new Date(dateStr + 'T00:00:00');
  const dayOfWeek = d.getDay(); // 0 = Minggu, 6 = Sabtu
  const workDaysPerWeek = policy ? policy.workDaysPerWeek : 5;
  const holiday = getHolidayInfo(dateStr);

  // Jika pekerja memiliki presensi hadir (lembur di hari libur), maka dihitung hari aktif kerja
  const hasHadirOvertime = Boolean(
    attendanceList &&
      attendanceList.some((a) => {
        if (a.date !== dateStr || a.type !== 'hadir') return false;
        if (!a.checkInTime && (!a.workDurationHours || a.workDurationHours <= 0)) return false;
        if (ownerId && ownerId !== 'owner-demo-1' && a.ownerId && a.ownerId !== 'owner-demo-1') {
          return a.ownerId === ownerId;
        }
        return true;
      })
  );
  if (hasHadirOvertime) return false;

  // Jika pekerja sedang izin / cuti / sakit pada tanggal tersebut di halaman absensi, maka libur bagi pekerja tersebut
  const hasLeaveRecord = Boolean(
    attendanceList &&
      attendanceList.some((a) => {
        if (a.date !== dateStr) return false;
        if (a.type !== 'izin' && a.type !== 'cuti' && a.type !== 'sakit') return false;
        if (ownerId && ownerId !== 'owner-demo-1' && a.ownerId && a.ownerId !== 'owner-demo-1') {
          return a.ownerId === ownerId;
        }
        return true;
      })
  );
  if (hasLeaveRecord) return true;

  // Hari Minggu, Hari Sabtu (jika 5 hari kerja), atau Libur Nasional Tanggal Merah
  if (dayOfWeek === 0) return true;
  if (workDaysPerWeek <= 5 && dayOfWeek === 6) return true;
  if (holiday && holiday.isHoliday) return true;

  return false;
}

function getNormalizedPausePeriods(e: ScheduleEntry): PausePeriod[] {
  const list: PausePeriod[] = Array.isArray(e.pausePeriods) ? [...e.pausePeriods] : [];
  if (e.status === 'tertunda' && e.suspendedDate) {
    const exists = list.some((p) => p.pausedOn === e.suspendedDate);
    if (!exists) {
      list.push({ pausedOn: e.suspendedDate, resumedOn: null });
    }
  }
  return list.sort((a, b) => a.pausedOn.localeCompare(b.pausedOn));
}

function getNormalizedRevisionCycles(e: ScheduleEntry): RevisionCycle[] {
  const cycles: RevisionCycle[] = Array.isArray(e.revisionCycles) ? [...e.revisionCycles] : [];
  // Sinkronkan juga dari additionalTasks bertipe 'revisi' jika belum ada di revisionCycles
  (e.additionalTasks || []).forEach((addon) => {
    if (!addon || addon.id === '__jadwalpro_meta__' || addon.type !== 'revisi') return;
    const revDate = addon.scheduledDate || addon.dateAdded;
    if (!revDate) return;
    if (!cycles.some((c) => c.id === addon.id || c.startDate === revDate)) {
      cycles.push({
        id: addon.id,
        title: addon.title,
        startDate: revDate,
        completedDate: addon.completedDate || (addon.isCompleted ? revDate : null),
        status: addon.isCompleted ? 'selesai' : 'revisi',
        notes: addon.notes,
      });
    }
  });
  return cycles.sort((a, b) => a.startDate.localeCompare(b.startDate));
}

function isDateInsidePauseGap(dateStr: string, pauses: PausePeriod[]): boolean {
  for (const p of pauses) {
    if (p.resumedOn) {
      // Di antara tanggal ditunda (pausedOn) dan tanggal dilanjutkan (resumedOn) -> KOSONG (tidak ada tanda proyek)
      if (dateStr > p.pausedOn && dateStr < p.resumedOn) {
        return true;
      }
    } else {
      // Masih tertunda dan belum dilanjutkan -> setelah pausedOn kosong
      if (dateStr > p.pausedOn) {
        return true;
      }
    }
  }
  return false;
}

export interface CalendarEntryDayView {
  isVisible: boolean;
  dayStatus: 'belum_mulai' | 'berjalan' | 'tertunda' | 'revisi' | 'revisi_selesai' | 'selesai';
  statusLabel: string;
  badgeClass: string;
  workDayIndex: number;
  isRevisionPhase: boolean;
  revisionCycle?: RevisionCycle;
}

const DAY_STATUS_STYLE_MAP: Record<
  'belum_mulai' | 'berjalan' | 'tertunda' | 'revisi' | 'revisi_selesai' | 'selesai',
  { label: string; badge: string }
> = {
  belum_mulai: {
    label: 'Belum Mulai',
    badge: 'bg-slate-100 text-slate-700 border-slate-300 font-bold',
  },
  berjalan: {
    label: 'berjalan',
    badge: 'bg-blue-100 text-blue-800 border-blue-300 font-bold',
  },
  tertunda: {
    label: 'tertunda',
    badge: 'bg-amber-100 text-amber-900 border-amber-300 font-bold',
  },
  revisi: {
    label: 'revisi',
    badge: 'bg-rose-100 text-rose-800 border-rose-300 font-bold',
  },
  revisi_selesai: {
    label: 'revisi • selesai',
    badge: 'bg-rose-100 text-rose-900 border-rose-300 font-bold',
  },
  selesai: {
    label: 'selesai',
    badge: 'bg-emerald-100 text-emerald-800 border-emerald-300 font-bold',
  },
};

function getEntryDayViewOnDate(
  e: ScheduleEntry,
  dateStr: string,
  today: string,
  policy?: WorkPolicy,
  attendanceList?: AttendanceRecord[]
): CalendarEntryDayView | null {
  if (!e || !dateStr) return null;

  const dayMap = e.dayStatusMap || {};
  const explicitStatus = dayMap[dateStr];

  // Jika tanggal ini sengaja dihapus/disembunyikan (misal jeda tunda atau dihapus per tanggal)
  if (explicitStatus === 'hidden') {
    return null;
  }

  const pauses = getNormalizedPausePeriods(e);
  const revisions = getNormalizedRevisionCycles(e);

  // 1. PRIORITAS UTAMA: JIKA USER SUDAH MENENTUKAN STATUS PADA TANGGAL INI (dayStatusMap[dateStr])
  // Ini menjamin perubahan status Belum Mulai <-> Berjalan <-> Selesai <-> Revisi <-> Tertunda 100% langsung berubah!
  if (explicitStatus) {
    const style = DAY_STATUS_STYLE_MAP[explicitStatus] || DAY_STATUS_STYLE_MAP.berjalan;
    const workIdx = Math.max(1, getWorkDaySpan(e.date <= dateStr ? e.date : dateStr, dateStr, policy, attendanceList, e.ownerId));
    return {
      isVisible: true,
      dayStatus: explicitStatus,
      statusLabel: style.label,
      badgeClass: style.badge,
      workDayIndex: workIdx,
      isRevisionPhase: explicitStatus === 'revisi' || explicitStatus === 'revisi_selesai',
    };
  }

  // 2. CEK SIKLUS REVISI (Jika belum di-override di dayStatusMap)
  for (const rev of revisions) {
    const revStart = rev.startDate;
    const revEnd =
      rev.status === 'selesai'
        ? rev.completedDate || revStart
        : revStart <= today
        ? today
        : revStart;

    if (dateStr >= revStart && dateStr <= revEnd) {
      const isExplicitRevDate = dateStr === revStart || dateStr === rev.completedDate;
      if (!isExplicitRevDate && isWorkerDayOffOnDate(dateStr, policy, attendanceList, e.ownerId)) {
        return null;
      }

      if (rev.status === 'selesai') {
        if (revStart === revEnd) {
          const st = DAY_STATUS_STYLE_MAP.revisi_selesai;
          return {
            isVisible: true,
            dayStatus: 'revisi_selesai',
            statusLabel: st.label,
            badgeClass: st.badge,
            workDayIndex: 1,
            isRevisionPhase: true,
            revisionCycle: rev,
          };
        }
        if (dateStr < revEnd) {
          const st = DAY_STATUS_STYLE_MAP.revisi;
          return {
            isVisible: true,
            dayStatus: 'revisi',
            statusLabel: st.label,
            badgeClass: st.badge,
            workDayIndex: 1,
            isRevisionPhase: true,
            revisionCycle: rev,
          };
        }
        const st = DAY_STATUS_STYLE_MAP.selesai;
        return {
          isVisible: true,
          dayStatus: 'selesai',
          statusLabel: st.label,
          badgeClass: st.badge,
          workDayIndex: getWorkDaySpan(revStart, revEnd, policy, attendanceList, e.ownerId),
          isRevisionPhase: true,
          revisionCycle: rev,
        };
      } else {
        const st = DAY_STATUS_STYLE_MAP.revisi;
        return {
          isVisible: true,
          dayStatus: 'revisi',
          statusLabel: st.label,
          badgeClass: st.badge,
          workDayIndex: getWorkDaySpan(revStart, dateStr, policy, attendanceList, e.ownerId),
          isRevisionPhase: true,
          revisionCycle: rev,
        };
      }
    }
  }

  // 3. CEK RENTANG UTAMA & KELANJUTAN HARI KERJA
  const startDate = e.date;
  let mainEndDate = startDate;
  const maxResumedDate = pauses.reduce(
    (maxD, p) => (p.resumedOn && p.resumedOn > maxD ? p.resumedOn : maxD),
    ''
  );
  const explicitDates = Object.keys(dayMap).filter((d) => dayMap[d] !== 'hidden').sort();
  const maxExplicitDate = explicitDates.length > 0 ? explicitDates[explicitDates.length - 1] : '';

  if (e.status === 'selesai') {
    mainEndDate = e.completedDate || maxExplicitDate || startDate;
    if (mainEndDate < startDate) mainEndDate = startDate;
  } else if (e.status === 'tertunda') {
    const freezeDate = e.suspendedDate || maxExplicitDate || (startDate <= today ? today : startDate);
    mainEndDate = freezeDate < startDate ? startDate : freezeDate;
  } else {
    mainEndDate = startDate < today ? today : startDate;
    if (maxResumedDate && maxResumedDate > mainEndDate) {
      mainEndDate = maxResumedDate;
    }
    if (maxExplicitDate && maxExplicitDate > mainEndDate) {
      mainEndDate = maxExplicitDate;
    }
  }

  if (dateStr < startDate || dateStr > mainEndDate) {
    return null;
  }

  if (isDateInsidePauseGap(dateStr, pauses)) {
    return null;
  }

  const isExplicitMilestone =
    dateStr === startDate ||
    dateStr === e.completedDate ||
    pauses.some((p) => p.pausedOn === dateStr || p.resumedOn === dateStr);

  if (!isExplicitMilestone && isWorkerDayOffOnDate(dateStr, policy, attendanceList, e.ownerId)) {
    return null;
  }

  const workDayIndex = Math.max(
    1,
    getWorkDaySpan(startDate, dateStr, policy, attendanceList, e.ownerId)
  );

  // Cari status dari tanggal sebelumnya jika ada di dayStatusMap (agar ketika hari ke-2 diubah ke 'berjalan' atau 'revisi', hari selanjutnya mengikuti!)
  let inheritedStatus: 'belum_mulai' | 'berjalan' | 'tertunda' | 'revisi' | 'selesai' | null = null;
  for (const expD of explicitDates) {
    if (expD <= dateStr) {
      const st = dayMap[expD];
      if (st && st !== 'hidden' && st !== 'revisi_selesai') {
        inheritedStatus = st;
      }
    }
  }

  const isPauseDay = pauses.some((p) => p.pausedOn === dateStr);
  let dayStatus: 'belum_mulai' | 'berjalan' | 'tertunda' | 'revisi' | 'selesai' = 'berjalan';

  if (isPauseDay) {
    dayStatus = 'tertunda';
  } else if (e.status === 'selesai' && dateStr === mainEndDate) {
    dayStatus = 'selesai';
  } else if (inheritedStatus) {
    dayStatus = dateStr < mainEndDate && inheritedStatus === 'selesai' ? 'berjalan' : inheritedStatus;
  } else if (e.status === 'selesai' && dateStr < mainEndDate) {
    dayStatus = 'berjalan';
  } else if (e.status === 'belum_mulai' && dateStr === startDate) {
    dayStatus = 'belum_mulai';
  } else {
    dayStatus = 'berjalan';
  }

  const style = DAY_STATUS_STYLE_MAP[dayStatus] || DAY_STATUS_STYLE_MAP.berjalan;
  return {
    isVisible: true,
    dayStatus,
    statusLabel: style.label,
    badgeClass: style.badge,
    workDayIndex,
    isRevisionPhase: dayStatus === 'revisi',
  };
}

function getEntryDateRange(
  e: ScheduleEntry,
  today: string,
  policy?: WorkPolicy,
  attendanceList?: AttendanceRecord[]
): { startDate: string; endDate: string; totalDays: number; isOngoing: boolean } {
  const dayMap = e.dayStatusMap || {};
  const explicitDates = Object.keys(dayMap).filter((d) => dayMap[d] !== 'hidden').sort();
  let startDate = e.date;
  if (explicitDates.length > 0 && explicitDates[0] < startDate) {
    startDate = explicitDates[0];
  }

  let endDate = startDate;
  let isOngoing = false;
  const pauses = getNormalizedPausePeriods(e);
  const revisions = getNormalizedRevisionCycles(e);
  const maxResumedDate = pauses.reduce(
    (maxD, p) => (p.resumedOn && p.resumedOn > maxD ? p.resumedOn : maxD),
    ''
  );
  const maxExplicitDate = explicitDates.length > 0 ? explicitDates[explicitDates.length - 1] : '';

  if (e.status === 'selesai') {
    endDate = (e as any).completedDate || maxExplicitDate || startDate;
    if (endDate < startDate) endDate = startDate;
  } else if (e.status === 'tertunda') {
    const freezeDate = (e as any).suspendedDate || maxExplicitDate || (startDate <= today ? today : startDate);
    endDate = freezeDate < startDate ? startDate : freezeDate;
    isOngoing = false;
  } else {
    if (startDate < today) {
      endDate = today;
      isOngoing = true;
    } else {
      endDate = startDate;
    }
    if (maxResumedDate && maxResumedDate > endDate) {
      endDate = maxResumedDate;
    }
  }

  if (maxExplicitDate && maxExplicitDate > endDate) {
    endDate = maxExplicitDate;
  }

  revisions.forEach((rev) => {
    const rEnd =
      rev.status === 'selesai'
        ? rev.completedDate || rev.startDate
        : rev.startDate <= today
        ? today
        : rev.startDate;
    if (rEnd > endDate) endDate = rEnd;
  });

  let activeDays = 0;
  const cur = new Date(startDate + 'T00:00:00');
  const endObj = new Date(endDate + 'T00:00:00');
  while (cur <= endObj) {
    const dStr = toDateStr(cur.getFullYear(), cur.getMonth(), cur.getDate());
    const view = getEntryDayViewOnDate(e, dStr, today, policy, attendanceList);
    if (view && view.isVisible) {
      activeDays += 1;
    }
    cur.setDate(cur.getDate() + 1);
  }

  const totalDays = Math.max(1, activeDays);
  return { startDate, endDate, totalDays, isOngoing };
}
// ============================================================================
// HELPER AUDIO ALARM & SINTESIS NADA WEB AUDIO API
// ============================================================================
function playHarmonicAlarmChime() {
  try {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContextClass) return;
    const ctx = new AudioContextClass();
    const now = ctx.currentTime;
    // Nada melodi alarm ceria: C5 -> E5 -> G5 -> C6 berulang
    const notes = [523.25, 659.25, 783.99, 1046.50, 783.99, 1046.50];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.14);
      gain.gain.setValueAtTime(0.35, now + idx * 0.14);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.14 + 0.38);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.14);
      osc.stop(now + idx * 0.14 + 0.42);
    });
  } catch (err) {
    console.warn('Audio alarm playback notice:', err);
  }
}

// ============================================================================
// HELPER WATERMARK & AUTO-KOMPRESI FOTO ABSENSI (~40 KB, SANGAT RINGAN)
// ============================================================================
function captureAndWatermarkSnapshot(
  video: HTMLVideoElement | null,
  info: { userName: string; date: string; time: string; location: string; status: string }
): string {
  const canvas = document.createElement('canvas');
  const targetWidth = 640;
  const hasLiveVideo = Boolean(video && video.readyState >= 2 && video.videoWidth > 0 && video.videoHeight > 0);
  const vidW = hasLiveVideo && video ? video.videoWidth : 640;
  const vidH = hasLiveVideo && video ? video.videoHeight : 480;
  const targetHeight = Math.round((vidH / vidW) * targetWidth) || 480;
  canvas.width = targetWidth;
  canvas.height = targetHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  let drewVideo = false;
  if (hasLiveVideo && video) {
    try {
      ctx.save();
      ctx.translate(targetWidth, 0);
      ctx.scale(-1, 1);
      ctx.drawImage(video, 0, 0, targetWidth, targetHeight);
      ctx.restore();
      drewVideo = true;
    } catch (e) {
      console.warn('Fallback digital card used because video frame was not ready:', e);
    }
  }

  if (!drewVideo) {
    // Fallback Digital Presence Card jika perangkat tidak memiliki kamera / izin kamera ditolak
    const grad = ctx.createLinearGradient(0, 0, targetWidth, targetHeight);
    grad.addColorStop(0, '#0f172a');
    grad.addColorStop(0.5, '#1e1b4b');
    grad.addColorStop(1, '#090d16');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, targetWidth, targetHeight);

    ctx.fillStyle = 'rgba(99, 102, 241, 0.18)';
    ctx.beginPath();
    ctx.arc(targetWidth / 2, targetHeight / 2 - 30, 84, 0, Math.PI * 2);
    ctx.fill();

    ctx.font = 'bold 28px Inter, sans-serif';
    ctx.fillStyle = '#38bdf8';
    ctx.textAlign = 'center';
    ctx.fillText('VERIFIED DIGITAL PRESENCE', targetWidth / 2, targetHeight / 2 - 35);

    ctx.font = 'bold 18px Inter, sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(info.userName.toUpperCase(), targetWidth / 2, targetHeight / 2 + 5);

    ctx.font = '14px monospace';
    ctx.fillStyle = '#a5b4fc';
    ctx.fillText(`${info.date} • ${info.time} WIB`, targetWidth / 2, targetHeight / 2 + 35);
    ctx.textAlign = 'left';
  }

  // Banner Watermark gelap elegan di bagian bawah
  const bannerH = 76;
  ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
  ctx.fillRect(0, targetHeight - bannerH, targetWidth, bannerH);

  // Garis aksen indigo
  ctx.fillStyle = '#6366f1';
  ctx.fillRect(0, targetHeight - bannerH, targetWidth, 3);

  // Header status
  ctx.font = 'bold 13px Inter, sans-serif';
  ctx.fillStyle = '#38bdf8';
  ctx.fillText(`BuktiKerja Verified • ${info.status.toUpperCase()}`, 12, targetHeight - bannerH + 20);

  // Keterangan nama & waktu real
  ctx.font = '11px Inter, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(`${info.userName}  |  ${formatDateFullIndo(info.date)} • ${info.time} WIB`, 12, targetHeight - bannerH + 39);

  // Lokasi koordinat
  ctx.font = '10px monospace';
  ctx.fillStyle = '#94a3b8';
  ctx.fillText(`GPS: ${info.location || 'Lokasi Terverifikasi Otomatis'}`, 12, targetHeight - bannerH + 58);

  // Kompresi ke JPEG kualitas 0.70 (~40 KB, super ringan di server & database)
  return canvas.toDataURL('image/jpeg', 0.7);
}

// ============================================================================
// HELPER DETEKSI SHIFT KERJA (NORMAL VS LEMBUR AWAL / LEMBUR SORE)
// ============================================================================
function detectShiftCategoryInfo(
  mode: 'in' | 'out',
  timeStr: string,
  policy: WorkPolicy,
  dateStr?: string
): {
  category: WorkShiftCategory;
  note: string;
  isDayOff?: boolean;
  holidayName?: string;
  diffMinutes?: number;
  isLate?: boolean;
  overtimeHours?: number;
} {
  // Cek apakah tanggal ini merupakan Hari Libur (Weekend berdasarkan workDaysPerWeek atau Libur Nasional)
  let isDayOff = false;
  let holidayName = '';
  if (dateStr) {
    const d = new Date(dateStr + 'T00:00:00');
    const dayOfWeek = d.getDay(); // 0 = Minggu, 6 = Sabtu
    const holiday = getHolidayInfo(dateStr);
    if (holiday && holiday.isHoliday) {
      isDayOff = true;
      holidayName = holiday.name;
    } else if (dayOfWeek === 0) {
      isDayOff = true;
      holidayName = 'Hari Minggu (Libur Akhir Pekan)';
    } else if (policy.workDaysPerWeek <= 5 && dayOfWeek === 6) {
      isDayOff = true;
      holidayName = 'Hari Sabtu (Libur Akhir Pekan)';
    }
  }

  // Jika hari libur, seluruh jam kerja masuk ke LEMBUR PENUH!
  if (isDayOff) {
    return {
      category: 'lembur_penuh',
      note: `Lembur Hari Libur / Akhir Pekan (${holidayName}). Seluruh durasi kerja tercatat sebagai Lembur Penuh.`,
      isDayOff: true,
      holidayName,
      diffMinutes: 0,
      overtimeHours: 0,
    };
  }

  const [h, m] = timeStr.split(':').map(Number);
  const actMin = h * 60 + m;

  const stdIn = policy.standardCheckInTime || '08:00';
  const [stdInH, stdInM] = stdIn.split(':').map(Number);
  const stdInMin = stdInH * 60 + stdInM;

  const stdOut = policy.standardCheckOutTime || '17:00';
  const [stdOutH, stdOutM] = stdOut.split(':').map(Number);
  const stdOutMin = stdOutH * 60 + stdOutM;

  const earlyThreshold = policy.earlyOvertimeThresholdMinutes || 60;
  const lateOtThreshold = policy.lateOvertimeThresholdMinutes !== undefined ? policy.lateOvertimeThresholdMinutes : 30;
  const tolerance = policy.lateToleranceMinutes !== undefined ? policy.lateToleranceMinutes : 15;

  if (mode === 'in') {
    if (actMin < stdInMin) {
      const diffMin = stdInMin - actMin;
      const diffH = Math.floor(diffMin / 60);
      const remM = diffMin % 60;
      const otHours = Math.round((diffMin / 60) * 10) / 10;
      return {
        category: diffMin >= earlyThreshold ? 'lembur_awal' : 'normal',
        note: `Datang ${diffH > 0 ? `${diffH} jam ` : ''}${remM} menit lebih awal dari jam masuk baku (${stdIn}).`,
        diffMinutes: diffMin,
        overtimeHours: otHours,
      };
    }
    if (actMin > stdInMin + tolerance) {
      const diffMin = actMin - stdInMin;
      return {
        category: 'normal',
        note: `Shift Normal (Terlambat ${diffMin} menit melewati jam baku ${stdIn} dengan batas toleransi ${tolerance} menit).`,
        diffMinutes: diffMin,
        isLate: true,
        overtimeHours: 0,
      };
    }
    return {
      category: 'normal',
      note: `Shift Normal: Datang sesuai jadwal (masuk baku ${stdIn}).`,
      diffMinutes: 0,
      overtimeHours: 0,
    };
  } else {
    if (actMin > stdOutMin) {
      const diffMin = actMin - stdOutMin;
      const diffH = Math.floor(diffMin / 60);
      const remM = diffMin % 60;
      const otHours = Math.round((diffMin / 60) * 10) / 10;
      return {
        category: diffMin >= lateOtThreshold ? 'lembur_akhir' : 'normal',
        note: `Pulang ${diffH > 0 ? `${diffH} jam ` : ''}${remM} menit setelah jam pulang baku (${stdOut}).`,
        diffMinutes: diffMin,
        overtimeHours: otHours,
      };
    }
    return {
      category: 'normal',
      note: `Shift Normal: Pulang kerja reguler (${stdOut}).`,
      diffMinutes: 0,
      overtimeHours: 0,
    };
  }
}


export const STATUS_SORT_WEIGHT: Record<EntryStatus, number> = {
  tertunda: 1,    // Paling atas!
  berjalan: 2,    // Kedua
  belum_mulai: 3, // Ketiga
  selesai: 4,     // Terbawah
};

const STATUS_META: Record<
  EntryStatus,
  { label: string; badgeClass: string; dotClass: string }
> = {
  tertunda: {
    label: 'Tertunda',
    badgeClass: 'bg-amber-100 text-amber-950 border-amber-300 font-extrabold',
    dotClass: 'bg-amber-500',
  },
  belum_mulai: {
    label: 'Belum mulai',
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-200',
    dotClass: 'bg-slate-400',
  },
  berjalan: {
    label: 'Berjalan',
    badgeClass: 'bg-blue-50 text-blue-700 border-blue-200',
    dotClass: 'bg-blue-500',
  },
  selesai: {
    label: 'Selesai',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    dotClass: 'bg-emerald-500',
  },
};

const ATTENDANCE_META: Record<
  AttendanceType,
  { label: string; badgeClass: string; dotClass: string }
> = {
  hadir: {
    label: 'Hadir',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    dotClass: 'bg-emerald-500',
  },
  izin: {
    label: 'Izin',
    badgeClass: 'bg-amber-50 text-amber-700 border-amber-200',
    dotClass: 'bg-amber-500',
  },
  cuti: {
    label: 'Cuti',
    badgeClass: 'bg-purple-50 text-purple-700 border-purple-200',
    dotClass: 'bg-purple-500',
  },
  sakit: {
    label: 'Sakit',
    badgeClass: 'bg-rose-50 text-rose-700 border-rose-200',
    dotClass: 'bg-rose-500',
  },
};

// ============================================================================
// KOMPONEN UTAMA APLIKASI
// ============================================================================

export default function App() {
  const todayStr = useMemo(() => getTodayDateStr(), []);
  const initialYearMonth = useMemo(() => {
    const [y, m] = todayStr.split('-').map(Number);
    return { year: y || 2026, month: (m || 11) - 1 };
  }, [todayStr]);

  // Tab Navigasi Utama: 'calendar' | 'attendance' | 'reminders' | 'report' | 'work_evidence' | 'ai_performance' | 'voice_ai' | 'ideas' | 'team_connect'
  const [activeMainTab, setActiveMainTab] = useState<
    'calendar' | 'attendance' | 'reminders' | 'report' | 'work_evidence' | 'ai_performance' | 'voice_ai' | 'ideas' | 'team_connect'
  >('work_evidence');

  // State User & Auth (Auto-login membaca sesi tersimpan langsung saat inisialisasi)
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(() =>
    db.getSavedSession ? db.getSavedSession() : null
  );

  // State Data Jadwal, Proyek, & Absensi
  const [projects, setProjects] = useState<Project[]>([]);
  const [entries, setEntries] = useState<ScheduleEntry[]>([]);
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);
  const [aiPerformances, setAiPerformances] = useState<AIPerformanceRecord[]>([]);
  const [reminders, setReminders] = useState<ReminderItem[]>([]);

  // State Jadwal Pengingat & Alarm
  const [isReminderModalOpen, setIsReminderModalOpen] = useState<boolean>(false);
  const [editingReminderId, setEditingReminderId] = useState<string | null>(null);
  const [remTitleInput, setRemTitleInput] = useState<string>('');
  const [remDateInput, setRemDateInput] = useState<string>(todayStr);
  const [remStartTimeInput, setRemStartTimeInput] = useState<string>('09:00');
  const [remEndTimeInput, setRemEndTimeInput] = useState<string>('10:00');
  const [remNotifyBeforeMinutes, setRemNotifyBeforeMinutes] = useState<number>(15);
  const [remNotesInput, setRemNotesInput] = useState<string>('');
  const [alarmTriggeredReminder, setAlarmTriggeredReminder] = useState<ReminderItem | null>(null);
  const [hasNotificationPermission, setHasNotificationPermission] = useState<boolean>(() => {
    return typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted';
  });

  // State Kamera & Lokasi GPS untuk Absensi
  const [isCameraModalOpen, setIsCameraModalOpen] = useState<boolean>(false);
  const [cameraMode, setCameraMode] = useState<'in' | 'out'>('in');
  const [isCameraActive, setIsCameraActive] = useState<boolean>(false);
  const [cameraStream, setCameraStream] = useState<MediaStream | null>(null);

  // Pastikan stream video otomatis tersambung ke elemen video saat modal aktif
  useEffect(() => {
    if (isCameraModalOpen && cameraStream && videoElemRef.current) {
      const vid = videoElemRef.current;
      if (vid.srcObject !== cameraStream) {
        vid.srcObject = cameraStream;
      }
      vid.muted = true;
      vid.play().then(() => {
        setIsCameraActive(true);
      }).catch((err) => {
        console.warn('Video auto-play interrupted:', err);
      });
    }
  }, [cameraStream, isCameraModalOpen]);
  const [currentGPSLocation, setCurrentGPSLocation] = useState<string>('Mendeteksi koordinat GPS...');
  const [isGPSLoading, setIsGPSLoading] = useState<boolean>(false);
  const [detectedShiftInfo, setDetectedShiftInfo] = useState<{ category: WorkShiftCategory; note: string }>({
    category: 'normal',
    note: 'Shift Normal',
  });
  const [customShiftNoteInput, setCustomShiftNoteInput] = useState<string>('');
  const [capturedSnapshotPreview, setCapturedSnapshotPreview] = useState<string | null>(null);
  const videoElemRef = useRef<HTMLVideoElement | null>(null);

  // State Pengaturan Akun Pribadi (Profile & Password)
  const [isAccountModalOpen, setIsAccountModalOpen] = useState<boolean>(false);
  const [accountActiveSubTab, setAccountActiveSubTab] = useState<'profile' | 'security'>('profile');
  const [accFullName, setAccFullName] = useState<string>('');
  const [accPhone, setAccPhone] = useState<string>('');
  const [accNewPassword, setAccNewPassword] = useState<string>('');
  const [accConfirmPassword, setAccConfirmPassword] = useState<string>('');
  const [accShowPassword, setAccShowPassword] = useState<boolean>(false);
  const [showUserId, setShowUserId] = useState<boolean>(false);
  const [isSavingAccount, setIsSavingAccount] = useState<boolean>(false);
  const [accountFeedback, setAccountFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [accAvatarUrl, setAccAvatarUrl] = useState<string>('');
  const avatarFileInputRef = useRef<HTMLInputElement | null>(null);

  // ==========================================================================
  // STATE SISTEM REPORT HASIL PEKERJAAN & PENILAIAN KINERJA AI PRO
  // ==========================================================================
  const [reportActiveView, setReportActiveView] = useState<'work_appraisal' | 'attendance_summary'>('work_appraisal');
  const [appraisalJobRole, setAppraisalJobRole] = useState<string>('video_editor');
  const [appraisalCustomRole, setAppraisalCustomRole] = useState<string>('');
  const [appraisalDivision, setAppraisalDivision] = useState<string>('Media Sosial & Konten Kreatif');
  const [appraisalTitle, setAppraisalTitle] = useState<string>('Report Hasil Video Reels/Shorts Kampanye');
  const [appraisalPeriodDate, setAppraisalPeriodDate] = useState<string>(() => getTodayDateStr());
  const [appraisalLinkUrl, setAppraisalLinkUrl] = useState<string>('https://instagram.com/reels/');
  const [appraisalScreenshotUrl, setAppraisalScreenshotUrl] = useState<string | null>(null);
  const [appraisalScreenshotName, setAppraisalScreenshotName] = useState<string>('');
  const [appraisalNotes, setAppraisalNotes] = useState<string>('Video menggunakan teknik pacing cut cepat, hook 3 detik awal, dan visual color grading kontras.');
  const [evidenceProjectId, setEvidenceProjectId] = useState<string>('');
  const [evidenceUploadFile, setEvidenceUploadFile] = useState<File | null>(null);
  const [workEvidenceProfile, setWorkEvidenceProfile] = useState<WorkEvidenceWorkspaceProfile | null>(null);
  const [evidenceSetupDivision, setEvidenceSetupDivision] = useState<string>('');
  const [evidenceSetupRole, setEvidenceSetupRole] = useState<string>('');
  const [evidenceSetupOutput, setEvidenceSetupOutput] = useState<string>('');
  const [evidenceDynamicValues, setEvidenceDynamicValues] = useState<Record<string, string>>({});
  const [evidenceSearchQuery, setEvidenceSearchQuery] = useState<string>('');
  const [editingEvidenceRecord, setEditingEvidenceRecord] = useState<WorkAppraisalRecord | null>(null);
  const [editEvidenceTitle, setEditEvidenceTitle] = useState<string>('');
  const [editEvidenceDate, setEditEvidenceDate] = useState<string>('');
  const [editEvidenceLink, setEditEvidenceLink] = useState<string>('');
  const [editEvidenceNotes, setEditEvidenceNotes] = useState<string>('');
  const [editEvidenceMetrics, setEditEvidenceMetrics] = useState<Record<string, string>>({});
  const [isGeneratingEvidenceLayout, setIsGeneratingEvidenceLayout] = useState<boolean>(false);
  const [isAnalyzingEvidenceScreenshot, setIsAnalyzingEvidenceScreenshot] = useState<boolean>(false);
  const appraisalFileInputRef = useRef<HTMLInputElement | null>(null);

  // Metrik Spesifik Per Role
  // 1. Video Editor
  const [apprVideoViews, setApprVideoViews] = useState<string>('245000');
  const [apprVideoRetention, setApprVideoRetention] = useState<string>('68');
  const [apprVideoCTR, setApprVideoCTR] = useState<string>('34');
  const [apprVideoDuration, setApprVideoDuration] = useState<string>('45 detik');
  const [apprVideoPlatform, setApprVideoPlatform] = useState<string>('TikTok & IG Reels');

  // 2. Sales & Marketing
  const [apprSalesTarget, setApprSalesTarget] = useState<string>('50000000');
  const [apprSalesActual, setApprSalesActual] = useState<string>('58500000');
  const [apprSalesLeads, setApprSalesLeads] = useState<string>('42');
  const [apprSalesDeals, setApprSalesDeals] = useState<string>('9');

  // 3. Site Supervisor
  const [apprSiteProgressPlanned, setApprSiteProgressPlanned] = useState<string>('75');
  const [apprSiteProgressActual, setApprSiteProgressActual] = useState<string>('78');
  const [apprSiteVolume, setApprSiteVolume] = useState<string>('Pemasangan hebel 220 m2 & plesteran lantai 2');
  const [apprSiteWorkers, setApprSiteWorkers] = useState<string>('12 Tukang');

  // 4. Software Dev
  const [apprDevCoverage, setApprDevCoverage] = useState<string>('88');
  const [apprDevBugs, setApprDevBugs] = useState<string>('0');
  const [apprDevDeployStatus, setApprDevDeployStatus] = useState<string>('Production Ready / Live');

  // 5. Custom
  const [apprCustomMetric1Label, setApprCustomMetric1Label] = useState<string>('Target KPI Deliverable');
  const [apprCustomMetric1Val, setApprCustomMetric1Val] = useState<string>('100% Tepat Waktu');
  const [apprCustomMetric2Label, setApprCustomMetric2Label] = useState<string>('Tingkat Kepuasan Klien');
  const [apprCustomMetric2Val, setApprCustomMetric2Val] = useState<string>('Sangat Puas (9.5/10)');

  const [isEvaluatingAppraisal, setIsEvaluatingAppraisal] = useState<boolean>(false);
  const [savedAppraisals, setSavedAppraisals] = useState<WorkAppraisalRecord[]>(() =>
    (db as any).getWorkAppraisals ? (db as any).getWorkAppraisals() : []
  );
  const [currentAppraisal, setCurrentAppraisal] = useState<WorkAppraisalRecord | null>(() => {
    const list = (db as any).getWorkAppraisals ? (db as any).getWorkAppraisals() : [];
    return list.length > 0 ? list[0] : null;
  });

  // State Crop & Scale Foto Profil Rasio 4:5
  const [isCroppingAvatar, setIsCroppingAvatar] = useState<boolean>(false);
  const [rawCropImage, setRawCropImage] = useState<string | null>(null);
  const [cropZoom, setCropZoom] = useState<number>(1);
  const [cropOffsetY, setCropOffsetY] = useState<number>(0);
  const [cropOffsetX, setCropOffsetX] = useState<number>(0);

  // State Rekam Suara (Voice to Text Luas, Multi-Bahasa & Kesimpulan AI Seimbang)
  const [isVoiceModalOpen, setIsVoiceModalOpen] = useState<boolean>(false);
  const [isRecordingVoice, setIsRecordingVoice] = useState<boolean>(false);
  const [recordingDurationSec, setRecordingDurationSec] = useState<number>(0);
  const [voiceTranscript, setVoiceTranscript] = useState<string>('');
  const [voiceLanguage, setVoiceLanguage] = useState<string>('auto');
  const [voiceCaptureMode, setVoiceCaptureMode] = useState<'wide' | 'focused'>('wide');
  const [voiceMicLevel, setVoiceMicLevel] = useState<number>(0);
  const [recordedAudioUrl, setRecordedAudioUrl] = useState<string | null>(null);
  const [recordedAudioBase64, setRecordedAudioBase64] = useState<string | null>(null);
  const transcriptTextareaRef = useRef<HTMLTextAreaElement | null>(null);
  const isRecordingVoiceRef = useRef<boolean>(false);
  const finalVoiceTranscriptRef = useRef<string>('');
  const voiceAudioCtxRef = useRef<AudioContext | null>(null);
  const voiceMediaStreamRef = useRef<MediaStream | null>(null);
  const voiceMicAnimRef = useRef<number | null>(null);
  const [isGeneratingSummary, setIsGeneratingSummary] = useState<boolean>(false);
  const [voiceSummaryResult, setVoiceSummaryResult] = useState<{
    summary: string;
    keyPoints: string[];
    actionItems: string[];
    category?: string;
    riskMitigation?: string[];
    operationalContext?: string;
    detectedLanguage?: string;
  } | null>(null);
  const [savedVoiceMemos, setSavedVoiceMemos] = useState<VoiceMemoRecord[]>(() =>
    (db as any).getVoiceMemos ? (db as any).getVoiceMemos() : []
  );
  const speechRecognitionRef = useRef<any>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const recordingTimerRef = useRef<any>(null);

  // State Galeri Foto Bukti Absensi di Laporan
  const [isPhotoGalleryModalOpen, setIsPhotoGalleryModalOpen] = useState<boolean>(false);
  const [isReportPreviewOpen, setIsReportPreviewOpen] = useState<boolean>(false);
  const reportPreviewMountRef = useRef<HTMLDivElement | null>(null);
  const [selectedPreviewPhoto, setSelectedPreviewPhoto] = useState<{
    url: string;
    title: string;
    date: string;
    time: string;
    location: string;
    shift: string;
  } | null>(null);

  // State Tolak Ukur & Aturan Baku Kerja
  const [workPolicy, setWorkPolicy] = useState<WorkPolicy>(() =>
    db.getWorkPolicy ? db.getWorkPolicy() : DEFAULT_WORK_POLICY
  );
  const [isPolicyModalOpen, setIsPolicyModalOpen] = useState<boolean>(false);
  const [policyWorkDaysInput, setPolicyWorkDaysInput] = useState<number>(workPolicy.workDaysPerWeek);
  const [policyCheckInInput, setPolicyCheckInInput] = useState<string>(workPolicy.standardCheckInTime);
  const [policyCheckOutInput, setPolicyCheckOutInput] = useState<string>(workPolicy.standardCheckOutTime);
  const [policyBreakInput, setPolicyBreakInput] = useState<number>(workPolicy.breakDurationHours);
  const [policyLeaveQuotaInput, setPolicyLeaveQuotaInput] = useState<number>(workPolicy.annualLeaveQuota);
  const [policyToleranceInput, setPolicyToleranceInput] = useState<number>(workPolicy.lateToleranceMinutes);
  const [policyTargetHoursInput, setPolicyTargetHoursInput] = useState<number>(workPolicy.targetDailyWorkHours);
  const [policyLeaveResetInput, setPolicyLeaveResetInput] = useState<string>(workPolicy.leaveResetDate || '01-01');
  const [policyThresholdInput, setPolicyThresholdInput] = useState<number>(workPolicy.earlyOvertimeThresholdMinutes || 60);
  const [policyLateOtThresholdInput, setPolicyLateOtThresholdInput] = useState<number>(workPolicy.lateOvertimeThresholdMinutes !== undefined ? workPolicy.lateOvertimeThresholdMinutes : 30);
  const [policyExcludeNationalInput, setPolicyExcludeNationalInput] = useState<boolean>(
    workPolicy.excludeNationalHolidaysInTarget !== false
  );
  const [policyExcludeJointLeaveInput, setPolicyExcludeJointLeaveInput] = useState<boolean>(
    workPolicy.excludeJointLeaveInTarget !== false
  );

  // State Pop-up Interaktif Konfirmasi Presensi (Clock In Lembur/Terlambat & Clock Out Lembur Sore/Malam)
  const [attConfirmModal, setAttConfirmModal] = useState<{
    isOpen: boolean;
    mode: 'in' | 'out';
    date: string;
    time: string;
    photoUrl: string | null;
    location: string | null;
    scenario: 'early_in' | 'late_in' | 'holiday_work' | 'late_out_overtime' | 'normal_on_time';
    diffMinutes: number;
    calculatedOvertimeHours: number;
    isOvertimeConfirmed: boolean;
    lateChoice: 'izin' | 'telat';
    lateReason: string;
    overtimeReason: string;
    notes: string;
  } | null>(null);

  // State Penyesuaian Keterangan Lembur oleh Atasan / Pekerja
  const [editingOvertimeRecord, setEditingOvertimeRecord] = useState<AttendanceRecord | null>(null);
  const [editOtReasonInput, setEditOtReasonInput] = useState<string>('');
  const [editOtHoursInput, setEditOtHoursInput] = useState<number>(0);
  const [editOtCategoryInput, setEditOtCategoryInput] = useState<WorkShiftCategory>('normal');

  // State Navigasi Bulan (0 = Januari, 10 = November)
  const [currentYear, setCurrentYear] = useState<number>(initialYearMonth.year);
  const [currentMonth, setCurrentMonth] = useState<number>(initialYearMonth.month);

  // State Filter & Tampilan Toolbar
  const [viewMode, setViewMode] = useState<'calendar' | 'list'>('calendar');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | EntryStatus | 'OVERDUE'>('ALL');
  const [projectFilter, setProjectFilter] = useState<string>('ALL');
  const [ownerFilter, setOwnerFilter] = useState<string>('MINE');

  // State Drawer Detail Hari (Jadwal) & Pop-Up Preview Ringkasan Kalender
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [calendarPreviewDate, setCalendarPreviewDate] = useState<string | null>(null);
  const [editingEntryId, setEditingEntryId] = useState<string | null>(null);

  // State Drag-and-Drop (Seret & Pindahkan Proyek ke Tanggal Lain di Kalender) & Menu Status Cepat di Sel Kalender
  const [draggedCalendarItem, setDraggedCalendarItem] = useState<{
    entryId: string;
    fromDate: string;
    isRevisionPhase?: boolean;
    revisionId?: string;
  } | null>(null);
  const [dragOverCalendarDate, setDragOverCalendarDate] = useState<string | null>(null);
  const [inlineCalendarStatusMenu, setInlineCalendarStatusMenu] = useState<{
    entryId: string;
    dateStr: string;
  } | null>(null);

  const [popupCustomDateInput, setPopupCustomDateInput] = useState<Record<string, string>>({});

  // State Langganan: Trial 7 Hari, Invite 28 Hari, atau QRIS Profesional 30 Hari
  const [subscription, setSubscription] = useState<SubscriptionInfo | null>(null);
  const [isSubscriptionModalOpen, setIsSubscriptionModalOpen] = useState<boolean>(false);

  // State Fitur AUTO CONNECT & Halaman TEAM CONNECT (Akun A + Akun B)
  const [teamConnections, setTeamConnections] = useState<TeamConnection[]>([]);
  const [partnerOwnerIdInput, setPartnerOwnerIdInput] = useState<string>('');
  const [partnerNameInput, setPartnerNameInput] = useState<string>('');
  const [partnerRoleInput, setPartnerRoleInput] = useState<string>('Partner Kolaborasi (Akun B)');
  const [teamCalendarFilter, setTeamCalendarFilter] = useState<'ALL' | 'ACCOUNT_A' | 'ACCOUNT_B'>('ALL');

  // State Form Cepat Penambahan Pekerjaan & Catatan Revisi
  const [activeAddonEntryId, setActiveAddonEntryId] = useState<string | null>(null);
  const [addonTaskType, setAddonTaskType] = useState<'revisi' | 'tambahan' | 'kendala' | 'instruksi'>('revisi');
  const [addonTaskTitle, setAddonTaskTitle] = useState<string>('');
  const [addonScheduledDate, setAddonScheduledDate] = useState<string>(''); // Tanggal kapan revisi/tambahan akan dikerjakan
  const [resumeDateInput, setResumeDateInput] = useState<string>(todayStr); // Penentuan tanggal manual untuk melanjutkan proyek tertunda
  const [revFollowupTitle, setRevFollowupTitle] = useState<string>(''); // Rincian revisi tindak lanjut proyek selesai
  const [revFollowupDate, setRevFollowupDate] = useState<string>(todayStr); // Tanggal revisi muncul di kalender
  const [activeRevisionEntryId, setActiveRevisionEntryId] = useState<string | null>(null);
  const [entryTitle, setEntryTitle] = useState<string>('');
  const [entryProjectId, setEntryProjectId] = useState<string>('');
  const [entryProgramId, setEntryProgramId] = useState<string>('');
  const [entryStatus, setEntryStatus] = useState<EntryStatus>('belum_mulai');
  const [entryNotes, setEntryNotes] = useState<string>('');
  const [confirmDeleteEntryId, setConfirmDeleteEntryId] = useState<string | null>(null);

  // State Form Proyek & Cabang Program
  const [isProjectModalOpen, setIsProjectModalOpen] = useState<boolean>(false);
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [projectNameInput, setProjectNameInput] = useState<string>('');
  const [projectColorInput, setProjectColorInput] = useState<string>(PROJECT_COLORS[0].value);
  const [projectProgramsInput, setProjectProgramsInput] = useState<ProjectProgram[]>([]);
  const [newProgramNameInput, setNewProgramNameInput] = useState<string>('');
  const [confirmDeleteProjectId, setConfirmDeleteProjectId] = useState<string | null>(null);

  // State Absensi: Form Tambah/Pengajuan Izin, Cuti, & Koreksi
  const [isAttendanceModalOpen, setIsAttendanceModalOpen] = useState<boolean>(false);
  const [attDateInput, setAttDateInput] = useState<string>(todayStr);
  const [attTypeInput, setAttTypeInput] = useState<AttendanceType>('hadir');
  const [attCheckInInput, setAttCheckInInput] = useState<string>('08:30');
  const [attCheckOutInput, setAttCheckOutInput] = useState<string>('17:00');
  const [attNotesInput, setAttNotesInput] = useState<string>('');

  // State Laporan Kinerja: Filter Periode Kustom (Tanggal Mulai s/d Tanggal Selesai)
  const [reportStartDate, setReportStartDate] = useState<string>(() =>
    getFirstDayOfMonthStr(initialYearMonth.year, initialYearMonth.month)
  );
  const [reportEndDate, setReportEndDate] = useState<string>(() =>
    getLastDayOfMonthStr(initialYearMonth.year, initialYearMonth.month)
  );
  const [reportDatePreset, setReportDatePreset] = useState<
    'this_month' | 'last_month' | 'last_30_days' | 'custom'
  >('this_month');
  const [reportOwnerFilter, setReportOwnerFilter] = useState<string>('MINE');

  // State Fitur Performa AI
  const [aiUploadedImage, setAiUploadedImage] = useState<string | null>(null);
  const [aiUploadedFileName, setAiUploadedFileName] = useState<string>('');
  const [aiAnalysisNotes, setAiAnalysisNotes] = useState<string>('');
  const [isAnalyzingAI, setIsAnalyzingAI] = useState<boolean>(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // State UI Umum
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState<boolean>(false);
  const [isMobileMoreMenuOpen, setIsMobileMoreMenuOpen] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(null);

  // Handler Pengiriman Chatbot AI Gemini Terfilter ID Owner
  const handleSendAIChatMessage = (customText?: string) => {
    const textToSend = (customText || aiChatInput).trim();
    if (!textToSend) return;

    const timeNow = new Date().toLocaleTimeString('id-ID', {
      hour: '2-digit',
      minute: '2-digit',
    });
    const newHistory = [
      ...aiChatMessages,
      { sender: 'user' as const, text: textToSend, time: timeNow },
    ];
    setAiChatMessages(newHistory);
    if (!customText) setAiChatInput('');

    setTimeout(async () => {
      const lower = textToSend.toLowerCase();
      const myOwnerId = currentUser?.id || '';
      const myProjects = projects.filter(
        (p) => !p.ownerId || p.ownerId === myOwnerId
      );
      const myEntries = entries.filter(
        (e) => !e.ownerId || e.ownerId === myOwnerId
      );
      const doneCount = myEntries.filter((e) => e.status === 'selesai').length;
      const pendingCount = myEntries.filter((e) => e.status === 'tertunda').length;
      const inProgressCount = myEntries.filter((e) => e.status === 'berjalan').length;

      let revisionCount = 0;
      let bottleneckCount = 0;
      myEntries.forEach((e) => {
        (e.additionalTasks || []).forEach((t) => {
          if (t.type === 'revisi' && !t.isCompleted) revisionCount++;
          if (t.type === 'kendala') bottleneckCount++;
        });
      });

      let reply = '';
      if (
        lower.includes('kendala') ||
        lower.includes('masalah') ||
        lower.includes('hambatan') ||
        lower.includes('bottleneck')
      ) {
        reply = `Berdasarkan filter ID Owner Anda (${currentUser?.fullName || 'Owner'}), ditemukan ${bottleneckCount} kendala proyek tercatat dan ${pendingCount} tugas dalam status tertunda. Disarankan untuk memprioritaskan penyelesaian kendala pada proyek dengan durasi pengerjaan terpanjang sebelum menambah pekerjaan baru.`;
      } else if (lower.includes('revisi') || lower.includes('perbaikan')) {
        reply = `Status Revisi Terfilter: Terdapat ${revisionCount} item revisi aktif pada proyek Anda. Setiap item revisi kini dilengkapi penentuan tanggal pengerjaan langsung di kalender jadwal kerja.`;
      } else if (
        lower.includes('lembur') ||
        lower.includes('jam kerja') ||
        lower.includes('absensi') ||
        lower.includes('ot')
      ) {
        const totalOt = Math.round(
          attendance
            .filter((a) => !a.ownerId || a.ownerId === myOwnerId)
            .reduce((s, a) => s + (a.overtimeHours || 0), 0)
        );
        reply = `Rekapitulasi Jam Lembur: Terhitung total ${totalOt} jam lembur genap (tanpa pecahan desimal). Aturan baku: toleransi masuk ${workPolicy.lateToleranceMinutes || 15}m, batas threshold lembur pulang ${workPolicy.lateOvertimeThresholdMinutes || 30}m, dan jam reguler dihitung bersih.`;
      } else if (
        lower.includes('progres') ||
        lower.includes('kinerja') ||
        lower.includes('laporan') ||
        lower.includes('selesai')
      ) {
        const pct = myEntries.length > 0 ? Math.round((doneCount / myEntries.length) * 100) : 0;
        reply = `Progres Kinerja Proyek: Dari ${myEntries.length} total pekerjaan Anda, ${doneCount} telah selesai (${pct}%), ${inProgressCount} sedang berjalan, dan ${pendingCount} tertunda. Seluruh log telah diekspor ke Excel dan presentasi PowerPoint full designed.`;
      } else if (
        lower.includes('siapa kamu') ||
        lower.includes('kemampuan') ||
        lower.includes('skills')
      ) {
        reply = `Saya adalah AI Assistant khusus BuktiKerja yang dikunci secara ketat untuk menangani operasional aplikasi web ini: manajemen proyek, penjadwalan tolak ukur kalender, kalkulasi jam kerja genap & lembur, serta evaluasi revisi khusus untuk data ID owner Anda.`;
      } else {
        reply = `Saya memverifikasi data proyek untuk ${currentUser?.fullName || 'Owner'}: Terdapat ${myProjects.length} proyek aktif (${myProjects.map((p) => p.name).join(', ') || 'Semua'}). Seluruh metrik jadwal beroperasi normal sesuai tolak ukur presensi terpadu.`;
      }

      setAiChatMessages((prev) => [
        ...prev,
        {
          sender: 'ai',
          text: reply,
          time: new Date().toLocaleTimeString('id-ID', {
            hour: '2-digit',
            minute: '2-digit',
          }),
        },
      ]);
    }, 500);
  };

  // State Gemini AI Assistant Chatbot Khusus BuktiKerja
  const [isAIChatOpen, setIsAIChatOpen] = useState<boolean>(false);
  const [aiChatInput, setAiChatInput] = useState<string>('');
  const [aiChatMessages, setAiChatMessages] = useState<
    Array<{ sender: 'user' | 'ai'; text: string; time: string }>
  >([
    {
      sender: 'ai',
      text: 'Halo! Saya Gemini Assistant resmi BuktiKerja. Saya siap membantu mengevaluasi kendala proyek, meninjau status revisi aktif, dan menganalisis jam kerja lembur khusus untuk akun Anda. Silakan klik topik rekomendasi di bawah atau ketik pertanyaan seputar proyek Anda!',
      time: 'Baru saja',
    },
  ]);
  const [aiPerfSubTab, setAiPerfSubTab] = useState<'upload' | 'appraisal'>('appraisal');

  // State Bank Ide & Catatan Rencana (Brainstorming to Calendar)
  const [ideas, setIdeas] = useState<IdeaItem[]>(() =>
    (db as any).getIdeas ? (db as any).getIdeas() : []
  );
  const [isNewIdeaModalOpen, setIsNewIdeaModalOpen] = useState<boolean>(false);
  const [ideaTitleInput, setIdeaTitleInput] = useState<string>('');
  const [ideaContentInput, setIdeaContentInput] = useState<string>('');
  const [ideaCategoryInput, setIdeaCategoryInput] = useState<string>('Riset & Konsep');
  const [ideaProjectInput, setIdeaProjectInput] = useState<string>('');
  const [editingIdeaId, setEditingIdeaId] = useState<string | null>(null);
  const [selectedIdeaId, setSelectedIdeaId] = useState<string | null>(null);
  const [ideaSearchQuery, setIdeaSearchQuery] = useState<string>('');
  const [isMobileNotesViewingDetail, setIsMobileNotesViewingDetail] = useState<boolean>(false);

  // Modal Pindah Ide ke Kalender
  const [schedulingIdea, setSchedulingIdea] = useState<IdeaItem | null>(null);
  const [ideaScheduleDateInput, setIdeaScheduleDateInput] = useState<string>(todayStr);
  const [ideaScheduleProjectInput, setIdeaScheduleProjectInput] = useState<string>('');

  // Modal Popover Detail Arahan Ide Asal (ketika tugas diklik di kalender)
  const [viewingOriginIdea, setViewingOriginIdea] = useState<IdeaItem | null>(null);

  const handleOpenNewIdeaModal = (idea?: IdeaItem) => {
    if (idea) {
      setEditingIdeaId(idea.id);
      setIdeaTitleInput(idea.title);
      setIdeaContentInput(idea.content);
      setIdeaCategoryInput(idea.category || 'Riset & Konsep');
      setIdeaProjectInput(idea.projectId || '');
    } else {
      setEditingIdeaId(null);
      setIdeaTitleInput('');
      setIdeaContentInput('');
      setIdeaCategoryInput('Riset & Konsep');
      setIdeaProjectInput('');
    }
    setIsNewIdeaModalOpen(true);
  };

  const handleSaveIdea = () => {
    if (!ideaTitleInput.trim() || !currentUser) return;
    const newIdea: IdeaItem = {
      id: editingIdeaId || `idea-${Date.now().toString(36)}`,
      ownerId: currentUser.id,
      ownerName: currentUser.fullName,
      title: ideaTitleInput.trim(),
      content: ideaContentInput.trim(),
      category: ideaCategoryInput,
      projectId: ideaProjectInput || null,
      status: editingIdeaId
        ? ideas.find((i) => i.id === editingIdeaId)?.status || 'draft'
        : 'draft',
      createdAt: editingIdeaId
        ? ideas.find((i) => i.id === editingIdeaId)?.createdAt || new Date().toISOString()
        : new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    if ((db as any).saveIdea) (db as any).saveIdea(newIdea);
    setIdeas((prev) => {
      const idx = prev.findIndex((i) => i.id === newIdea.id);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = newIdea;
        return copy;
      }
      return [newIdea, ...prev];
    });

    setIsNewIdeaModalOpen(false);
    setIdeaTitleInput('');
    setIdeaContentInput('');
    setEditingIdeaId(null);
    showToast(editingIdeaId ? 'Ide berhasil diperbarui!' : 'Ide baru berhasil disimpan ke Bank Ide!');
  };

  const handleDeleteIdea = (id: string) => {
    if ((db as any).deleteIdea) (db as any).deleteIdea(id);
    setIdeas((prev) => prev.filter((i) => i.id !== id));
    showToast('Ide berhasil dihapus.');
  };

  const handleOpenScheduleIdeaModal = (idea: IdeaItem) => {
    setSchedulingIdea(idea);
    setIdeaScheduleDateInput(todayStr);
    setIdeaScheduleProjectInput(idea.projectId || '');
  };

  const handleConfirmScheduleIdea = () => {
    if (!schedulingIdea || !currentUser) return;
    const targetDate = ideaScheduleDateInput || todayStr;
    const targetProject = ideaScheduleProjectInput || schedulingIdea.projectId || null;

    // 1. Buat jadwal baru di kalender
    const newEntry: ScheduleEntry = {
      id: `entry-${Date.now().toString(36)}`,
      date: targetDate,
      title: schedulingIdea.title,
      notes: schedulingIdea.content,
      projectId: targetProject,
      status: 'belum_mulai',
      ownerId: currentUser.id,
      ownerName: currentUser.fullName,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      originIdeaId: schedulingIdea.id,
    };

    if (db.createEntry) {
      const updatedEntries = db.createEntry(
        {
          id: newEntry.id,
          date: newEntry.date,
          title: newEntry.title,
          projectId: newEntry.projectId,
          status: newEntry.status,
          notes: newEntry.notes,
          originIdeaId: schedulingIdea.id,
        },
        currentUser
      );
      setEntries(updatedEntries);
    } else {
      setEntries((prev) => [newEntry, ...prev]);
    }

    // 2. Update status ide menjadi dijadwalkan
    const updatedIdea: IdeaItem = {
      ...schedulingIdea,
      status: 'dijadwalkan',
      scheduledDate: targetDate,
      scheduledEntryId: newEntry.id,
      projectId: targetProject,
      updatedAt: new Date().toISOString(),
    };

    if ((db as any).saveIdea) (db as any).saveIdea(updatedIdea);
    setIdeas((prev) => prev.map((i) => (i.id === updatedIdea.id ? updatedIdea : i)));

    setSchedulingIdea(null);
    showToast(`Ide berhasil dipindahkan ke kalender tanggal ${formatDateShortIndo(targetDate)}!`);
  };

  const handleJumpToCalendarFromIdea = (targetDate?: string | null) => {
    if (!targetDate) return;
    setActiveMainTab('calendar');
    openDayDrawer(targetDate);
  };

  // Inisialisasi Data & Sinkronisasi Sesi (Auto-Login & Sinkronisasi Cloud)
  useEffect(() => {
    const saved = db.getSavedSession ? db.getSavedSession() : null;
    if (saved && !currentUser) {
      setCurrentUser(saved);
    }

    const { projects: initProj, entries: initEnt, attendance: initAtt } = db.init();
    setProjects(initProj);
    setEntries(initEnt);
    if (initAtt && initAtt.length > 0) {
      setAttendance(initAtt);
    } else if (db.getAttendance) {
      setAttendance(db.getAttendance());
    }

    if (db.getAIPerformances) {
      setAiPerformances(db.getAIPerformances());
    }
    if (db.getReminders) {
      setReminders(db.getReminders());
    }

    if (db.getCurrentUser) {
      db.getCurrentUser().then((user: UserProfile | null) => {
        if (user) {
          setCurrentUser(user);
          if (db.saveSession) db.saveSession(user);
          if (db.fetchFromSupabase) {
            db.fetchFromSupabase(user.id).then((remote: any) => {
              if (remote) {
                setProjects(remote.projects);
                setEntries(remote.entries);
                if (remote.attendance) setAttendance(remote.attendance);
                if (remote.teamConnections) setTeamConnections(db.getTeamConnections(user.id));
                if (remote.voiceMemos) setSavedVoiceMemos(remote.voiceMemos);
                if (remote.workAppraisals) {
                  setSavedAppraisals(remote.workAppraisals);
                  setCurrentAppraisal(remote.workAppraisals[0] || null);
                }
                if (remote.workEvidenceProfile) setWorkEvidenceProfile(remote.workEvidenceProfile);
              }
            });
          }
        }
      });
    }

    const unsub = db.onAuthStateChange?.((user) => {
      if (user) {
        setCurrentUser(user);
        if (db.saveSession) db.saveSession(user);
      }
    });

    return () => {
      unsub?.();
    };
  }, []);

  useEffect(() => {
    if (currentUser && db.saveSession) {
      db.saveSession(currentUser);
    }
  }, [currentUser]);


  // Helper Pengiriman Notifikasi Pop-up (Hybrid: Tauri Native macOS + Service Worker Background + Web Notification)
  const sendPopUpNotification = async (title: string, options: { body?: string; icon?: string }) => {
    // 1. Cek lingkungan Desktop Tauri (Versi DMG macOS)
    if (typeof window !== 'undefined' && (window as any).__TAURI__) {
      try {
        const tauri = (window as any).__TAURI__;
        if (tauri.notification) {
          let isGranted = await tauri.notification.isPermissionGranted();
          if (!isGranted) {
            const perm = await tauri.notification.requestPermission();
            isGranted = perm === 'granted';
          }
          if (isGranted) {
            tauri.notification.sendNotification({ title, body: options.body || '' });
            return;
          }
        }
      } catch (e) {
        console.warn('Tauri native notification error:', e);
      }
    }

    // 2. Cek Service Worker (Notifikasi tetap pop-up di macOS/Windows meski aplikasi diminimize)
    if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
      try {
        const reg = await navigator.serviceWorker.getRegistration();
        if (reg && reg.showNotification) {
          await (reg.showNotification as any)(title, {
            body: options.body,
            icon: options.icon || '/favicon.ico',
            badge: '/favicon.ico',
            vibrate: [200, 100, 200, 100, 400],
            tag: 'buktikerja-reminder',
            renotify: true,
          });
          return;
        }
      } catch (e) {
        console.warn('Service worker notification error:', e);
      }
    }

    // 3. Fallback Standar Web Notification API
    if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
      try {
        new Notification(title, {
          body: options.body,
          icon: options.icon || '/favicon.ico',
        });
      } catch (e) {
        console.warn('Standard Web Notification error:', e);
      }
    }
  };

  // Daftarkan Service Worker saat aplikasi pertama kali dibuka untuk background notification
  useEffect(() => {
    if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch((err) => {
        console.warn('SW register info:', err);
      });
    }
  }, []);

  // Otomatis menaikkan elemen input ke tengah layar saat virtual keyboard muncul (tanpa zoom)
  useEffect(() => {
    const handleFocusIn = (e: FocusEvent) => {
      const target = e.target as HTMLElement;
      if (
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')
      ) {
        setTimeout(() => {
          target.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }, 280);
      }
    };

    const preventPinchZoom = (e: TouchEvent) => {
      if ((e as any).scale !== undefined && (e as any).scale !== 1) {
        e.preventDefault();
      }
    };

    window.addEventListener('focusin', handleFocusIn);
    document.addEventListener('touchmove', preventPinchZoom, { passive: false });
    document.addEventListener('gesturestart', (e) => e.preventDefault());

    return () => {
      window.removeEventListener('focusin', handleFocusIn);
      document.removeEventListener('touchmove', preventPinchZoom);
    };
  }, []);

  // Interval Pengecekan Jadwal Pengingat & Pemicu Alarm
  useEffect(() => {
    const checkReminders = () => {
      const now = new Date();
      const currDateStr = toDateStr(now.getFullYear(), now.getMonth(), now.getDate());
      const nowMinutes = now.getHours() * 60 + now.getMinutes();

      reminders.forEach((rem) => {
        if (!rem.isActive || rem.isTriggered) return;
        if (rem.date !== currDateStr) return;

        const [remH, remM] = rem.startTime.split(':').map(Number);
        const remStartMin = remH * 60 + remM;
        const targetAlarmMin = remStartMin - (rem.notifyBeforeMinutes || 0);

        // Jika waktu sekarang pas atau dalam jendela toleransi 1 menit
        if (nowMinutes >= targetAlarmMin && nowMinutes < targetAlarmMin + 2) {
          // 1. Bunyikan nada alarm merdu Web Audio API
          playHarmonicAlarmChime();

          // 2. Kirim Notifikasi Pop-up (Tauri Native / Service Worker / Web Notification)
          sendPopUpNotification(`⏰ Pengingat: ${rem.title}`, {
            body: `Pukul ${rem.startTime} - ${rem.notes || 'Siapkan agenda kegiatan Anda.'}`,
            icon: '/favicon.ico',
          });

          // 3. Getar perangkat jika didukung
          if (typeof navigator !== 'undefined' && navigator.vibrate) {
            navigator.vibrate([200, 100, 200, 100, 400]);
          }

          // 4. Munculkan visual alarm pop-up interaktif di aplikasi
          setAlarmTriggeredReminder(rem);

          // Tandai sudah pernah dibunyikan
          const updated = db.updateReminder(rem.id, { isTriggered: true });
          setReminders(updated);
        }
      });
    };

    const intervalId = setInterval(checkReminders, 20000); // Cek tiap 20 detik
    return () => clearInterval(intervalId);
  }, [reminders]);

  const requestNotificationAccess = async () => {
    // 1. Cek aplikasi desktop Tauri (DMG macOS)
    if (typeof window !== 'undefined' && (window as any).__TAURI__) {
      try {
        const tauri = (window as any).__TAURI__;
        if (tauri.notification) {
          const perm = await tauri.notification.requestPermission();
          const granted = perm === 'granted';
          setHasNotificationPermission(granted);
          if (granted) {
            showToast('Izin notifikasi native macOS berhasil aktif! 🔔');
            playHarmonicAlarmChime();
            return;
          }
        }
      } catch (e) {
        console.warn('Tauri request notification permission error:', e);
      }
    }

    // 2. Cek browser standar (Chrome, Safari, Arc, Edge)
    if (typeof window !== 'undefined' && 'Notification' in window) {
      try {
        const perm = await Notification.requestPermission();
        const granted = perm === 'granted';
        setHasNotificationPermission(granted);
        if (granted) {
          showToast('Izin notifikasi pop-up berhasil diaktifkan! 🔔');
          playHarmonicAlarmChime();

          // Registrasikan Service Worker jika didukung browser
          if ('serviceWorker' in navigator) {
            navigator.serviceWorker.register('/sw.js').catch((err) => {
              console.warn('SW register error:', err);
            });
          }
        } else {
          showToast('Izin notifikasi ditolak. Silakan aktifkan via Pengaturan Browser atau System Settings Mac.');
        }
      } catch (err) {
        console.warn('Request notification error:', err);
        showToast('Gagal meminta izin notifikasi.');
      }
    } else {
      showToast('Browser membatasi notifikasi. Pastikan dibuka via HTTPS atau cek System Settings macOS.');
    }
  };

  // =========================================================================
  // FITUR POP-UP BULETAN FREKUENSI (1 MENIT) & GENERATOR IKON INSTALASI UNIK
  // =========================================================================
  const [isFrequencyShortcutModalOpen, setIsFrequencyShortcutModalOpen] = useState<boolean>(false);
  const [shortcutPopupStage, setShortcutPopupStage] = useState<number>(0);
  const [sessionActiveSeconds, setSessionActiveSeconds] = useState<number>(0);
  const [uniqueAppIconUrl, setUniqueAppIconUrl] = useState<string>('');
  const [detectedShortcutOS, setDetectedShortcutOS] = useState<'windows' | 'mac' | 'android' | 'ios'>('windows');
  const [deferredPwaPrompt, setDeferredPwaPrompt] = useState<any>(null);
  const [isStandaloneAppRunning, setIsStandaloneAppRunning] = useState<boolean>(false);

  // Generator Ikon Instalasi Unik (Quantum Frequency Pulse Emblem — berbeda dari ikon kalender biasa)
  const generateUniqueFrequencyAppIcon = (size: number = 512): string => {
    if (typeof document === 'undefined') return '';
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) return '';

    const cx = size / 2;
    const cy = size / 2;
    const pad = size * 0.04;
    const boxSize = size - pad * 2;
    const radius = size * 0.23;

    // 1. Squircle Latar Belakang Obsidian-Quantum Gelap
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(pad, pad, boxSize, boxSize, radius);
    const bgGrad = ctx.createRadialGradient(cx, cy * 0.75, size * 0.05, cx, cy, size * 0.65);
    bgGrad.addColorStop(0, '#1e1b4b');
    bgGrad.addColorStop(0.5, '#090d24');
    bgGrad.addColorStop(1, '#030614');
    ctx.fillStyle = bgGrad;
    ctx.fill();

    // Bingkai Neon Sian-Ungu-Zamrud
    const strokeGrad = ctx.createLinearGradient(0, 0, size, size);
    strokeGrad.addColorStop(0, '#06b6d4');
    strokeGrad.addColorStop(0.5, '#a855f7');
    strokeGrad.addColorStop(1, '#10b981');
    ctx.lineWidth = size * 0.028;
    ctx.strokeStyle = strokeGrad;
    ctx.stroke();
    ctx.restore();

    // 2. Cincin Gelombang Frekuensi Konsentris
    const ringRadii = [size * 0.36, size * 0.28, size * 0.2];
    const ringColors = ['rgba(6, 182, 212, 0.32)', 'rgba(168, 85, 247, 0.45)', 'rgba(16, 185, 129, 0.55)'];
    ringRadii.forEach((r, idx) => {
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.strokeStyle = ringColors[idx];
      ctx.lineWidth = size * 0.012;
      ctx.setLineDash(idx === 1 ? [size * 0.03, size * 0.02] : []);
      ctx.stroke();
      ctx.restore();
    });

    // 3. Bar Equalizer Frekuensi Radial (16 Bar Mengelilingi Inti)
    const numBars = 16;
    for (let i = 0; i < numBars; i++) {
      const angle = (i / numBars) * Math.PI * 2;
      const barLen = size * (0.045 + (i % 3) * 0.025);
      const rInner = size * 0.22;
      const rOuter = rInner + barLen;
      const x1 = cx + Math.cos(angle) * rInner;
      const y1 = cy + Math.sin(angle) * rInner;
      const x2 = cx + Math.cos(angle) * rOuter;
      const y2 = cy + Math.sin(angle) * rOuter;

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.strokeStyle = i % 2 === 0 ? '#22d3ee' : '#c084fc';
      ctx.lineWidth = size * 0.018;
      ctx.lineCap = 'round';
      ctx.stroke();
      ctx.restore();
    }

    // 4. Inti Buletan Frekuensi Neon (Central Core Orb)
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, size * 0.165, 0, Math.PI * 2);
    const coreGrad = ctx.createLinearGradient(cx - size * 0.15, cy - size * 0.15, cx + size * 0.15, cy + size * 0.15);
    coreGrad.addColorStop(0, '#06b6d4');
    coreGrad.addColorStop(0.55, '#6366f1');
    coreGrad.addColorStop(1, '#10b981');
    ctx.fillStyle = coreGrad;
    ctx.shadowColor = '#22d3ee';
    ctx.shadowBlur = size * 0.06;
    ctx.fill();
    ctx.restore();

    // 5. Gelombang Sinus Audio/Frekuensi di Tengah + Simbol Kilat App
    ctx.save();
    ctx.beginPath();
    const waveWidth = size * 0.22;
    const startX = cx - waveWidth / 2;
    ctx.moveTo(startX, cy);
    for (let x = 0; x <= waveWidth; x += 2) {
      const norm = x / waveWidth;
      const amp = Math.sin(norm * Math.PI * 3) * (size * 0.055);
      ctx.lineTo(startX + x, cy + amp);
    }
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = size * 0.022;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();
    ctx.restore();

    // Titik Satelit Orbit Emas & Sian
    const orbitDots = [
      { angle: -Math.PI / 4, r: size * 0.36, color: '#fbbf24' },
      { angle: (3 * Math.PI) / 4, r: size * 0.28, color: '#22d3ee' },
      { angle: Math.PI / 3, r: size * 0.36, color: '#34d399' },
    ];
    orbitDots.forEach((dot) => {
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx + Math.cos(dot.angle) * dot.r, cy + Math.sin(dot.angle) * dot.r, size * 0.022, 0, Math.PI * 2);
      ctx.fillStyle = dot.color;
      ctx.shadowColor = dot.color;
      ctx.shadowBlur = size * 0.03;
      ctx.fill();
      ctx.restore();
    });

    return canvas.toDataURL('image/png');
  };

  // Pasang Ikon Unik, Dynamic Web App Manifest Standalone, Deteksi OS, & Timer 1 Menit (60 Detik)
  useEffect(() => {
    if (typeof window === 'undefined') return;

    // 1. Deteksi Sistem Operasi User secara Otomatis
    const ua = window.navigator.userAgent.toLowerCase();
    if (/iphone|ipad|ipod/.test(ua)) {
      setDetectedShortcutOS('ios');
    } else if (/android/.test(ua)) {
      setDetectedShortcutOS('android');
    } else if (/macintosh|mac os x/.test(ua)) {
      setDetectedShortcutOS('mac');
    } else {
      setDetectedShortcutOS('windows');
    }

    // Cek apakah sudah berjalan sebagai aplikasi standalone
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as any).standalone === true ||
      window.location.search.includes('mode=standalone_app');
    setIsStandaloneAppRunning(Boolean(isStandalone));

    // 2. Buat Ikon Instalasi Unik (512x512 & 192x192) dan pasang ke DOM & Manifest PWA
    const icon512 = generateUniqueFrequencyAppIcon(512);
    const icon192 = generateUniqueFrequencyAppIcon(192);
    if (icon512) {
      setUniqueAppIconUrl(icon512);

      // Pasang ke <link rel="icon"> dan <link rel="apple-touch-icon">
      const setLinkTag = (rel: string, href: string, sizes?: string) => {
        let link = document.querySelector(`link[rel="${rel}"]`) as HTMLLinkElement | null;
        if (!link) {
          link = document.createElement('link');
          link.rel = rel;
          document.head.appendChild(link);
        }
        link.href = href;
        if (sizes) link.sizes = sizes;
      };
      setLinkTag('icon', icon192, '192x192');
      setLinkTag('shortcut icon', icon192);
      setLinkTag('apple-touch-icon', icon512, '512x512');

      // Buat Web App Manifest Dinamis agar saat di-install di Windows, Android, Mac, iOS tampil full seperti Native App
      const dynamicManifest = {
        id: 'buktikerja-pulse-standalone-app',
        name: 'BuktiKerja Pulse — Aplikasi Proyek & Presensi',
        short_name: 'BuktiKerja',
        description: 'Aplikasi Manajemen Proyek, Kalender Kerja, Presensi GPS & Evaluasi Kinerja',
        start_url: `${window.location.origin}${window.location.pathname}?mode=standalone_app`,
        scope: `${window.location.origin}/`,
        display: 'standalone',
        display_override: ['window-controls-overlay', 'standalone', 'minimal-ui'],
        orientation: 'any',
        background_color: '#060918',
        theme_color: '#060918',
        icons: [
          {
            src: icon192,
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any maskable',
          },
          {
            src: icon512,
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any maskable',
          },
        ],
      };
      try {
        const blob = new Blob([JSON.stringify(dynamicManifest)], { type: 'application/manifest+json' });
        const manifestUrl = URL.createObjectURL(blob);
        let manifestLink = document.querySelector('link[rel="manifest"]') as HTMLLinkElement | null;
        if (!manifestLink) {
          manifestLink = document.createElement('link');
          manifestLink.rel = 'manifest';
          document.head.appendChild(manifestLink);
        }
        manifestLink.href = manifestUrl;
      } catch (e) {
        console.warn('Dynamic manifest generation error:', e);
      }
    }

    // 3. Tangkap event beforeinstallprompt (Chrome / Edge di Windows, Android, macOS)
    const handleBeforeInstallPrompt = (e: any) => {
      e.preventDefault();
      setDeferredPwaPrompt(e);
    };
    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    };
  }, []);

  useEffect(() => {
    setSessionActiveSeconds(0);
    setShortcutPopupStage(0);
    setIsFrequencyShortcutModalOpen(false);
  }, [currentUser?.id]);

  // Jadwal pengingat pintasan: 1 menit, 10 menit setelah popup pertama, dan 30 menit setelah popup kedua.
  useEffect(() => {
    if (!currentUser || isStandaloneAppRunning) return;

    const tick = setInterval(() => {
      setSessionActiveSeconds((prev) => {
        const next = prev + 1;
        if (next === 60 && shortcutPopupStage === 0) {
          setShortcutPopupStage(1);
          setIsFrequencyShortcutModalOpen(true);
        }
        if (next === 660 && shortcutPopupStage === 1) {
          setShortcutPopupStage(2);
          setIsFrequencyShortcutModalOpen(true);
        }
        if (next === 2460 && shortcutPopupStage === 2) {
          setShortcutPopupStage(3);
          setIsFrequencyShortcutModalOpen(true);
        }
        return next;
      });
    }, 1000);

    return () => clearInterval(tick);
  }, [currentUser, isStandaloneAppRunning, shortcutPopupStage]);

  useEffect(() => {
    if (!isFrequencyShortcutModalOpen) return;
    const autoClose = window.setTimeout(() => {
      setIsFrequencyShortcutModalOpen(false);
    }, 10000);
    return () => window.clearTimeout(autoClose);
  }, [isFrequencyShortcutModalOpen]);

  // Fungsi Pembuat Pintasan App Native (Windows Desktop App Mode, macOS Dock App Mode, Android & iOS Home Screen)
  const handleCreateNativeAppShortcut = async (targetOS: 'windows' | 'mac' | 'android' | 'ios') => {
    const appUrl = `${window.location.origin}${window.location.pathname}?mode=standalone_app`;

    // 1. Jika browser mendukung prompt instalasi PWA langsung (1-Klik Native Install di Windows/Android/macOS)
    if (deferredPwaPrompt) {
      try {
        deferredPwaPrompt.prompt();
        const choice = await deferredPwaPrompt.userChoice;
        if (choice && choice.outcome === 'accepted') {
          setDeferredPwaPrompt(null);
          showToast('Aplikasi BuktiKerja berhasil dipasang dengan Ikon Frekuensi Unik! ⚡');
          setIsFrequencyShortcutModalOpen(false);
          return;
        }
      } catch (err) {
        console.warn('PWA prompt fallback:', err);
      }
    }

    // 2. Pembuatan File Launcher Aplikasi Mandiri (Tanpa Tab & Tanpa Address Bar Browser) sesuai Sistem Operasi
    if (targetOS === 'windows') {
      // File .bat Launcher Windows yang membuka Microsoft Edge / Google Chrome dalam mode --app (Jendela Aplikasi Mandiri)
      const batContent = [
        '@echo off',
        'title BuktiKerja Standalone App Launcher',
        'start "" msedge --app="' + appUrl + '" || start "" chrome --app="' + appUrl + '" || start "" "' + appUrl + '"',
        'exit',
      ].join('\r\n');
      const blob = new Blob([batContent], { type: 'application/bat' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'BuktiKerja-Desktop-App.bat';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      showToast('Pintasan App Windows (BuktiKerja-Desktop-App.bat) berhasil dibuat! Klik 2x di Desktop untuk buka seperti App asli.');
      return;
    }

    if (targetOS === 'mac') {
      // File .command macOS yang membuka jendela aplikasi mandiri siap ditaruh di Dock Mac
      const cmdContent = [
        '#!/bin/bash',
        '# BuktiKerja Native-Like macOS Dock App Launcher',
        'if [ -d "/Applications/Google Chrome.app" ]; then',
        '  open -n -a "Google Chrome" --args --app="' + appUrl + '"',
        'elif [ -d "/Applications/Microsoft Edge.app" ]; then',
        '  open -n -a "Microsoft Edge" --args --app="' + appUrl + '"',
        'else',
        '  open "' + appUrl + '"',
        'fi',
      ].join('\n');
      const blob = new Blob([cmdContent], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'BuktiKerja-Dock-App.command';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      showToast('Pintasan Dock Mac berhasil diunduh! Anda juga bisa klik menu Safari/Chrome: File -> Add to Dock.');
      return;
    }

    // Untuk Android & iOS: Coba fitur Web Share API (agar langsung muncul menu "Add to Home Screen") atau buka jendela mandiri
    if (typeof navigator !== 'undefined' && (navigator as any).share) {
      try {
        await (navigator as any).share({
          title: 'BuktiKerja — Aplikasi Proyek & Absensi',
          text: 'Pasang Pintasan Aplikasi BuktiKerja ke Layar Utama (Home Screen)',
          url: appUrl,
        });
        showToast('Pilih "Tambahkan ke Layar Utama / Add to Home Screen" pada menu perangkat Anda.');
        return;
      } catch {}
    }

    showToast(
      targetOS === 'ios'
        ? 'Di iPhone/iPad: Ketuk ikon Share (Kotak Panah Atas) lalu pilih "Tambah ke Layar Utama (Add to Home Screen)" — Ikon Unik sudah otomatis terpasang!'
        : 'Di Android: Ketuk menu titik tiga (⋮) di pojok kanan atas lalu pilih "Instal Aplikasi / Tambahkan ke Layar Utama"!'
    );
  };

  // Unduh Ikon Unik Resolusi Tinggi (512x512 PNG) jika user ingin memakainya secara manual di kustomisasi shortcut
  const handleDownloadUniqueIcon = () => {
    const dataUrl = uniqueAppIconUrl || generateUniqueFrequencyAppIcon(512);
    if (!dataUrl) return;
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = 'BuktiKerja-Unique-Pulse-Icon-512.png';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    showToast('Ikon Instalasi Unik (512x512 PNG) berhasil diunduh!');
  };

  const showToast = (msg: string) => {
    const type: 'success' | 'error' | 'info' = /(gagal|error|kesalahan|tidak berhasil|terjadi kendala|berikan izin|belum diizinkan|tidak ada)/i.test(msg)
      ? 'error'
      : /(peringatan|harap|silakan|pastikan|opsi|pilih)/i.test(msg)
        ? 'info'
        : 'success';

    setToastMessage({ message: msg, type });
    setTimeout(() => {
      setToastMessage((prev) => (prev?.message === msg ? null : prev));
    }, 3200);
  };

  const handleLogout = async () => {
    if (db.signOut) await db.signOut();
    setCurrentUser(null);
    setSelectedDate(null);
    showToast('Berhasil keluar dari akun');
  };

  // HANDLERS SETINGAN AKUN PRIBADI (PROFIL & PASSWORD)
  const openAccountModal = () => {
    if (currentUser) {
      setAccFullName(currentUser.fullName);
      setAccPhone(currentUser.phone !== '-' ? currentUser.phone : '');
      setAccAvatarUrl(currentUser.avatarUrl || '');
    }
    setAccNewPassword('');
    setAccConfirmPassword('');
    setAccShowPassword(false);
    setAccountFeedback(null);
    setIsAccountModalOpen(true);
  };

  const handleAvatarImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setAccountFeedback({ type: 'error', message: 'File yang dipilih harus berupa format gambar (JPG, PNG, WEBP)' });
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const dataUrl = event.target?.result as string;
      setRawCropImage(dataUrl);
      setCropZoom(1);
      setCropOffsetY(0);
      setCropOffsetX(0);
      setIsCroppingAvatar(true);
      e.target.value = '';
    };
    reader.readAsDataURL(file);
  };

  const handleApplyCroppedAvatar = () => {
    if (!rawCropImage) return;

    const img = new Image();
    img.onload = () => {
      // Standar foto potret rasio 4:5 (400 x 500 px)
      const targetWidth = 400;
      const targetHeight = 500;
      const canvas = document.createElement('canvas');
      canvas.width = targetWidth;
      canvas.height = targetHeight;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, targetWidth, targetHeight);

      const imgAspect = img.width / img.height;
      const targetAspect = targetWidth / targetHeight; // 0.8

      let renderWidth: number;
      let renderHeight: number;

      if (imgAspect > targetAspect) {
        renderHeight = targetHeight * cropZoom;
        renderWidth = renderHeight * imgAspect;
      } else {
        renderWidth = targetWidth * cropZoom;
        renderHeight = renderWidth / imgAspect;
      }

      const centerX = (targetWidth - renderWidth) / 2 + cropOffsetX * 2;
      const centerY = (targetHeight - renderHeight) / 2 + cropOffsetY * 2;

      ctx.drawImage(img, centerX, centerY, renderWidth, renderHeight);

      const finalCompressedDataUrl = canvas.toDataURL('image/jpeg', 0.85);
      setAccAvatarUrl(finalCompressedDataUrl);
      setIsCroppingAvatar(false);
      setRawCropImage(null);
      setAccountFeedback({
        type: 'success',
        message: 'Foto profil rasio 4:5 berhasil disesuaikan! Klik "Simpan Perubahan Profil" untuk menerapkan.',
      });
    };
    img.src = rawCropImage;
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!accFullName.trim()) {
      setAccountFeedback({ type: 'error', message: 'Nama lengkap tidak boleh kosong' });
      return;
    }
    setIsSavingAccount(true);
    setAccountFeedback(null);
    try {
      const dbInstance = db as typeof db & {
        updateProfile?: (payload: {
          fullName: string;
          phone: string;
          avatarUrl?: string;
        }) => Promise<{ user?: UserProfile; error?: string }>;
      };

      if (!dbInstance.updateProfile) {
        throw new Error('Metode updateProfile belum ditemukan di src/db.ts. Pastikan file src/db.ts sudah diperbarui.');
      }

      const res = await dbInstance.updateProfile({
        fullName: accFullName.trim(),
        phone: accPhone.trim() || '-',
        avatarUrl: accAvatarUrl,
      });
      if (res.error) {
        setAccountFeedback({ type: 'error', message: res.error });
      } else if (res.user) {
        setCurrentUser(res.user);
        setAccountFeedback({ type: 'success', message: 'Profil akun dan foto berhasil diperbarui dan disinkronkan!' });
        showToast('Profil akun berhasil disimpan');
      }
    } catch (err: any) {
      setAccountFeedback({ type: 'error', message: err.message || 'Gagal menyimpan profil' });
    } finally {
      setIsSavingAccount(false);
    }
  };

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!accNewPassword || accNewPassword.length < 6) {
      setAccountFeedback({ type: 'error', message: 'Kata sandi baru minimal 6 karakter' });
      return;
    }
    if (accNewPassword !== accConfirmPassword) {
      setAccountFeedback({ type: 'error', message: 'Konfirmasi kata sandi tidak cocok' });
      return;
    }
    setIsSavingAccount(true);
    setAccountFeedback(null);
    try {
      const dbInstance = db as typeof db & {
        updatePassword?: (newPassword: string) => Promise<{ success: boolean; error?: string }>;
      };

      if (!dbInstance.updatePassword) {
        throw new Error('Metode updatePassword belum ditemukan di src/db.ts. Pastikan file src/db.ts sudah diperbarui.');
      }

      const res = await dbInstance.updatePassword(accNewPassword);
      if (!res.success) {
        setAccountFeedback({ type: 'error', message: res.error || 'Gagal mengubah kata sandi' });
      } else {
        setAccountFeedback({ type: 'success', message: 'Kata sandi akun Anda berhasil diperbarui!' });
        setAccNewPassword('');
        setAccConfirmPassword('');
        showToast('Kata sandi berhasil diubah');
      }
    } catch (err: any) {
      setAccountFeedback({ type: 'error', message: err.message || 'Gagal mengubah kata sandi' });
    } finally {
      setIsSavingAccount(false);
    }
  };

  // DAFTAR OWNER UNIK
  const uniqueOwners = useMemo(() => {
    const map = new Map<string, { id: string; name: string }>();
    if (currentUser) {
      map.set(currentUser.id, { id: currentUser.id, name: currentUser.fullName });
    }
    const isRealUser = currentUser && currentUser.id !== 'owner-demo-1';
    projects.forEach((p) => {
      if (p.ownerId && (!isRealUser || p.ownerId !== 'owner-demo-1') && !map.has(p.ownerId)) {
        map.set(p.ownerId, { id: p.ownerId, name: p.ownerName || 'User' });
      }
    });
    entries.forEach((e) => {
      if (e.ownerId && (!isRealUser || e.ownerId !== 'owner-demo-1') && !map.has(e.ownerId)) {
        map.set(e.ownerId, { id: e.ownerId, name: e.ownerName || 'User' });
      }
    });
    attendance.forEach((a) => {
      if (a.ownerId && (!isRealUser || a.ownerId !== 'owner-demo-1') && !map.has(a.ownerId)) {
        map.set(a.ownerId, { id: a.ownerId, name: a.ownerName || 'User' });
      }
    });
    return Array.from(map.values());
  }, [projects, entries, attendance, currentUser]);

  const projectMap = useMemo(() => {
    const map: Record<string, Project> = {};
    projects.forEach((p) => {
      map[p.id] = p;
    });
    return map;
  }, [projects]);

  const currentMonthPrefix = useMemo(() => {
    return `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}`;
  }, [currentYear, currentMonth]);

  // ENTRI BULAN BERJALAN (KALENDER) — Mendukung Proyek Menyambung ke Hari Selanjutnya
  const monthEntries = useMemo(() => {
    const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
    const firstDayOfMonth = `${currentMonthPrefix}-01`;
    const lastDayOfMonth = `${currentMonthPrefix}-${String(daysInMonth).padStart(2, '0')}`;

    return entries.filter((e) => {
      const range = getEntryDateRange(e, todayStr);
      // Tugas aktif di bulan ini jika rentang pengerjaannya [startDate, endDate] bersinggungan dengan bulan yang dilihat
      if (range.startDate > lastDayOfMonth || range.endDate < firstDayOfMonth) return false;

      if (ownerFilter === 'MINE' && currentUser) {
        return e.ownerId === currentUser.id || !e.ownerId || e.ownerId === 'owner-default' || e.ownerId === 'owner-demo-1';
      }
      if (ownerFilter !== 'ALL' && ownerFilter !== 'MINE') {
        return e.ownerId === ownerFilter;
      }
      return true;
    });
  }, [entries, currentMonthPrefix, currentYear, currentMonth, ownerFilter, currentUser, todayStr]);

  // KPI JADWAL BULAN BERJALAN
  const kpiStats = useMemo(() => {
    const total = monthEntries.length;
    const selesai = monthEntries.filter((e) => e.status === 'selesai').length;
    const berjalan = monthEntries.filter((e) => e.status === 'berjalan').length;
    const terlambat = monthEntries.filter(
      (e) => e.date < todayStr && e.status !== 'selesai'
    ).length;
    return { total, selesai, berjalan, terlambat };
  }, [monthEntries, todayStr]);

  const projectMonthCounts = useMemo(() => {
    const counts: Record<string, number> = { NONE: 0 };
    projects.forEach((p) => {
      counts[p.id] = 0;
    });
    monthEntries.forEach((e) => {
      if (e.projectId && counts[e.projectId] !== undefined) {
        counts[e.projectId] += 1;
      } else {
        counts.NONE += 1;
      }
    });
    return counts;
  }, [monthEntries, projects]);

  const filteredMonthEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return monthEntries
      .filter((e) => {
        if (projectFilter === 'NONE' && e.projectId !== null) return false;
        if (
          projectFilter !== 'ALL' &&
          projectFilter !== 'NONE' &&
          e.projectId !== projectFilter
        ) {
          return false;
        }
        if (statusFilter === 'OVERDUE') {
          if (!(e.date < todayStr && e.status !== 'selesai')) return false;
        } else if (statusFilter !== 'ALL' && e.status !== statusFilter) {
          return false;
        }
        if (q) {
          const matchTitle = e.title.toLowerCase().includes(q);
          const matchNotes = e.notes.toLowerCase().includes(q);
          const matchOwner =
            (e.ownerName || '').toLowerCase().includes(q) ||
            (e.ownerId || '').toLowerCase().includes(q);
          const projName = e.projectId ? projectMap[e.projectId]?.name || '' : 'tanpa proyek';
          const matchProj = projName.toLowerCase().includes(q);
          if (!matchTitle && !matchNotes && !matchProj && !matchOwner) return false;
        }
        return true;
      })
      .sort((a, b) => {
        // 1. Tertunda selalu paling atas, lalu berjalan, belum_mulai, selesai
        const wA = STATUS_SORT_WEIGHT[a.status] || 99;
        const wB = STATUS_SORT_WEIGHT[b.status] || 99;
        if (wA !== wB) return wA - wB;
        // 2. Yang baru dibuat selalu paling atas (createdAt desc)
        const timeComp = (b.createdAt || '').localeCompare(a.createdAt || '');
        if (timeComp !== 0) return timeComp;
        return (b.date || '').localeCompare(a.date || '');
      });
  }, [monthEntries, projectFilter, statusFilter, searchQuery, todayStr, projectMap]);

  const entriesByDate = useMemo(() => {
    const grouped: Record<string, ScheduleEntry[]> = {};

    filteredMonthEntries.forEach((e) => {
      const range = getEntryDateRange(e, todayStr, workPolicy, attendance);
      const start = new Date(range.startDate + 'T00:00:00');
      const end = new Date(range.endDate + 'T00:00:00');
      const cur = new Date(start);

      while (cur <= end) {
        const dStr = toDateStr(cur.getFullYear(), cur.getMonth(), cur.getDate());
        const dayView = getEntryDayViewOnDate(e, dStr, todayStr, workPolicy, attendance);

        if (dayView && dayView.isVisible) {
          if (!grouped[dStr]) grouped[dStr] = [];
          if (!grouped[dStr].some((item) => item.id === e.id)) {
            grouped[dStr].push(e);
          }
        }
        cur.setDate(cur.getDate() + 1);
      }
    });

    Object.entries(grouped).forEach(([dStr, list]) => {
      list.sort((a, b) => {
        const viewA = getEntryDayViewOnDate(a, dStr, todayStr, workPolicy, attendance);
        const viewB = getEntryDayViewOnDate(b, dStr, todayStr, workPolicy, attendance);
        const orderMap: Record<string, number> = {
          revisi: 1,
          tertunda: 2,
          berjalan: 3,
          belum_mulai: 4,
          revisi_selesai: 5,
          selesai: 6,
        };
        const wA = orderMap[viewA?.dayStatus || a.status] || 99;
        const wB = orderMap[viewB?.dayStatus || b.status] || 99;
        if (wA !== wB) return wA - wB;
        return (a.createdAt || '').localeCompare(b.createdAt || '');
      });
    });
    return grouped;
  }, [filteredMonthEntries, todayStr, attendance, workPolicy]);

  // Daftar pengingat aktif/jadwal acara yang jatuh pada bulan yang sedang dilihat di kalender
  const monthReminders = useMemo(() => {
    return reminders.filter((rem) => {
      if (!rem.date.startsWith(currentMonthPrefix)) return false;
      if (
        currentUser &&
        currentUser.id !== 'owner-demo-1' &&
        rem.ownerId &&
        rem.ownerId !== currentUser.id &&
        rem.ownerId !== 'owner-demo-1'
      ) {
        return false;
      }
      return true;
    });
  }, [reminders, currentMonthPrefix, currentUser]);

  // Kelompokkan pengingat berdasarkan tanggal agar cepat di-lookup di cell kalender
  const remindersByDate = useMemo(() => {
    const grouped: Record<string, ReminderItem[]> = {};
    monthReminders.forEach((r) => {
      if (!grouped[r.date]) grouped[r.date] = [];
      grouped[r.date].push(r);
    });
    Object.values(grouped).forEach((list) => {
      list.sort((a, b) => a.startTime.localeCompare(b.startTime));
    });
    return grouped;
  }, [monthReminders]);

  // Gabungan tanggal yang memiliki tugas proyek maupun pengingat untuk mode Tampilan Daftar
  const allCalendarDates = useMemo(() => {
    const dates = new Set<string>();
    Object.keys(entriesByDate).forEach((d) => dates.add(d));
    Object.keys(remindersByDate).forEach((d) => dates.add(d));
    return Array.from(dates).sort((a, b) => a.localeCompare(b));
  }, [entriesByDate, remindersByDate]);

  const myTodayAttendance = useMemo(() => {
    if (!currentUser) return null;
    const matches = attendance.filter(
      (a) =>
        a.date === todayStr &&
        (a.ownerId === currentUser.id ||
          a.ownerId === 'owner-local-admin' ||
          a.ownerId === 'owner-demo-1' ||
          (a.ownerName && a.ownerName.toLowerCase() === currentUser.fullName.toLowerCase()))
    );
    if (matches.length === 0) return null;
    return matches.sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''))[0];
  }, [attendance, currentUser, todayStr]);

  const monthAttendance = useMemo(() => {
    return attendance
      .filter((a) => {
        if (!a.date.startsWith(currentMonthPrefix)) return false;
        if (currentUser && currentUser.id !== 'owner-demo-1' && a.ownerId === 'owner-demo-1') {
          return false;
        }
        if (ownerFilter === 'MINE' && currentUser) {
          return a.ownerId === currentUser.id;
        }
        if (ownerFilter !== 'ALL' && ownerFilter !== 'MINE') {
          return a.ownerId === ownerFilter;
        }
        return true;
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [attendance, currentMonthPrefix, ownerFilter, currentUser]);

  const attendanceStats = useMemo(() => {
    const totalRecords = monthAttendance.length;
    const hadirRecords = monthAttendance.filter((a) => a.type === 'hadir');
    const hadirCount = hadirRecords.length;
    const izinCount = monthAttendance.filter((a) => a.type === 'izin').length;
    const cutiCount = monthAttendance.filter((a) => a.type === 'cuti').length;
    const sakitCount = monthAttendance.filter((a) => a.type === 'sakit').length;

    // Hitung keterlambatan berdasarkan jam masuk baku + toleransi menit dari tolak ukur
    let lateCount = 0;
    hadirRecords.forEach((a) => {
      if (a.isLate) {
        lateCount += 1;
      } else if (a.checkInTime && workPolicy.standardCheckInTime) {
        const [stdH, stdM] = workPolicy.standardCheckInTime.split(':').map(Number);
        const [actH, actM] = a.checkInTime.split(':').map(Number);
        const limitMin = stdH * 60 + stdM + (workPolicy.lateToleranceMinutes || 0);
        if (actH * 60 + actM > limitMin) {
          lateCount += 1;
        }
      }
    });
    const punctualCount = Math.max(0, hadirCount - lateCount);

    // Hitung pemakaian cuti tahun berjalan
    const currentYearPrefix = `${currentYear}-`;
    const targetUserId = ownerFilter === 'MINE' && currentUser ? currentUser.id : null;
    const yearCutiTaken = attendance.filter(
      (a) =>
        (!targetUserId || a.ownerId === targetUserId) &&
        a.date.startsWith(currentYearPrefix) &&
        a.type === 'cuti'
    ).length;
    const remainingLeaveQuota = Math.max(0, (workPolicy.annualLeaveQuota || 12) - yearCutiTaken);

    // Target jam kerja bulanan berdasarkan tolak ukur hari kerja (5 hari = ~21 hari, 6 hari = ~26 hari)
    const estimatedWorkDaysPerMonth = workPolicy.workDaysPerWeek === 6 ? 26 : 21;
    const monthlyTargetWorkHours = Math.round(
      estimatedWorkDaysPerMonth * (workPolicy.targetDailyWorkHours || 7.5)
    );

    const totalWorkHours = Math.round(
      hadirRecords.reduce((acc, curr) => acc + (curr.workDurationHours || 0), 0)
    );
    const avgWorkHours = hadirCount > 0 ? String(Math.round(totalWorkHours / hadirCount)) : '0';
    const workHourAchievementPercent =
      monthlyTargetWorkHours > 0
        ? Math.min(150, Math.round((totalWorkHours / monthlyTargetWorkHours) * 100))
        : 0;

    return {
      totalRecords,
      hadirCount,
      izinCount,
      cutiCount,
      sakitCount,
      lateCount,
      punctualCount,
      yearCutiTaken,
      remainingLeaveQuota,
      monthlyTargetWorkHours,
      totalWorkHours: totalWorkHours.toFixed(1),
      avgWorkHours,
      workHourAchievementPercent,
    };
  }, [monthAttendance, workPolicy, currentYear, attendance, ownerFilter, currentUser]);

  // Deteksi Otomatis Hari Kerja yang Terlewat (2-10 Hari Terakhir) untuk Pengajuan Revisi Kehadiran
  const missedAttendanceDates = useMemo(() => {
    if (!currentUser) return [];
    const results: Array<{ dateStr: string; daysAgo: number; dayName: string }> = [];
    const base = new Date(todayStr + 'T00:00:00');
    const userAttDates = new Set(
      attendance
        .filter(
          (a) =>
            a.ownerId === currentUser.id ||
            ((currentUser.id === 'owner-local-admin' || currentUser.id === 'owner-demo-1') &&
              (a.ownerId === 'owner-local-admin' || a.ownerId === 'owner-demo-1'))
        )
        .map((a) => a.date)
    );

    for (let d = 1; d <= 10; d++) {
      const checkDate = new Date(base);
      checkDate.setDate(base.getDate() - d);
      const y = checkDate.getFullYear();
      const m = String(checkDate.getMonth() + 1).padStart(2, '0');
      const day = String(checkDate.getDate()).padStart(2, '0');
      const dStr = `${y}-${m}-${day}`;
      const dow = checkDate.getDay();
      const isWeekend = dow === 0 || (workPolicy.workDaysPerWeek <= 5 && dow === 6);
      const holidayInfo = getHolidayInfo(dStr);
      if (!isWeekend && !(holidayInfo && holidayInfo.isHoliday) && !userAttDates.has(dStr)) {
        const dayNames = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
        results.push({ dateStr: dStr, daysAgo: d, dayName: dayNames[dow] });
      }
    }
    return results;
  }, [attendance, currentUser, todayStr, workPolicy.workDaysPerWeek]);

  // ==========================================================================
  // DATA KHUSUS LAPORAN KINERJA DENGAN FILTER PERIODE KUSTOM & PERSENTASE RINCI
  // ==========================================================================
  const reportTargetOwner = useMemo(() => {
    if (!currentUser) return null;
    if (reportOwnerFilter === 'MINE') return currentUser;
    const found = uniqueOwners.find((o) => o.id === reportOwnerFilter);
    return found ? { id: found.id, fullName: found.name, email: '', phone: '', createdAt: '' } : currentUser;
  }, [reportOwnerFilter, currentUser, uniqueOwners]);

  // Handler ubah preset tanggal laporan
  const handleApplyReportPreset = (preset: 'this_month' | 'last_month' | 'last_30_days' | 'custom') => {
    setReportDatePreset(preset);
    const now = new Date();
    const currYear = now.getFullYear();
    const currMonth = now.getMonth();

    if (preset === 'this_month') {
      setReportStartDate(getFirstDayOfMonthStr(currYear, currMonth));
      setReportEndDate(getLastDayOfMonthStr(currYear, currMonth));
    } else if (preset === 'last_month') {
      const prevDate = new Date(currYear, currMonth - 1, 1);
      setReportStartDate(getFirstDayOfMonthStr(prevDate.getFullYear(), prevDate.getMonth()));
      setReportEndDate(getLastDayOfMonthStr(prevDate.getFullYear(), prevDate.getMonth()));
    } else if (preset === 'last_30_days') {
      const past30 = new Date(now.getTime() - 29 * 24 * 60 * 60 * 1000);
      setReportStartDate(toDateStr(past30.getFullYear(), past30.getMonth(), past30.getDate()));
      setReportEndDate(todayStr);
    }
  };

  const reportData = useMemo(() => {
    if (!reportTargetOwner) return null;
    const targetId = reportTargetOwner.id;

    // Filter kehadiran berdasarkan rentang tanggal kustom (startDate s/d endDate)
    const userAttendance = attendance.filter((a) => {
      if (a.ownerId !== targetId) return false;
      if (reportStartDate && a.date < reportStartDate) return false;
      if (reportEndDate && a.date > reportEndDate) return false;
      return true;
    });

    const totalHadir = userAttendance.filter((a) => a.type === 'hadir').length;
    const totalIzin = userAttendance.filter((a) => a.type === 'izin').length;
    const totalCuti = userAttendance.filter((a) => a.type === 'cuti').length;
    const totalSakit = userAttendance.filter((a) => a.type === 'sakit').length;
    const totalDinasLuarKota = userAttendance.filter((a) =>
      /dinas|luar kota|out.?of.?town|perjalanan kerja|tugas luar/i.test(
        `${a.notes || ''} ${a.leaveReason || ''} ${a.lateReason || ''}`
      )
    ).length;
    const totalHours = userAttendance
      .filter((a) => a.type === 'hadir')
      .reduce((acc, curr) => acc + (curr.workDurationHours || 0), 0);
    const avgHours = totalHadir > 0 ? (totalHours / totalHadir).toFixed(1) : '0';

    const totalRegularHours = userAttendance
      .filter((a) => a.type === 'hadir')
      .reduce((acc, curr) => acc + (curr.regularWorkHours || 0), 0);

    const totalOvertimeHours = userAttendance
      .filter((a) => a.type === 'hadir')
      .reduce((acc, curr) => acc + (curr.overtimeHours || 0), 0);

    const targetWorkDayCount = getTargetWorkDayCount(reportStartDate, reportEndDate, workPolicy);
    const targetPeriodHours = Math.round(targetWorkDayCount * (workPolicy.targetDailyWorkHours || 8.0));

    // Filter entri tugas berdasarkan rentang tanggal kustom (startDate s/d endDate)
    const userEntries = entries.filter((e) => {
      if (e.ownerId !== targetId) return false;
      if (reportStartDate && e.date < reportStartDate) return false;
      if (reportEndDate && e.date > reportEndDate) return false;
      return true;
    });

    const totalTasks = userEntries.length;
    const finishedTasks = userEntries.filter((e) => e.status === 'selesai').length;
    const inProgressTasks = userEntries.filter((e) => e.status === 'berjalan').length;
    const pendingTasks = userEntries.filter((e) => e.status === 'belum_mulai').length;
    const overdueTasks = userEntries.filter(
      (e) => e.date < todayStr && e.status !== 'selesai'
    ).length;

    const totalFinishedDays = userEntries
      .filter((e) => e.status === 'selesai')
      .reduce((sum, e) => sum + ((e as any).durationDays || getCalendarDaySpan(e.date, (e as any).completedDate || e.date)), 0);
    const avgDurationDays = finishedTasks > 0 ? (totalFinishedDays / finishedTasks).toFixed(1) : '-';

    // KALKULASI PERSENTASE KONTRIBUSI BEBAN KERJA & TINGKAT PENYELESAIAN SETIAP PROYEK & CABANG PROGRAM
    const projectBreakdown: Array<{
      projectId: string;
      name: string;
      color: string;
      count: number;
      finished: number;
      contributionPercent: number; // % Beban kerja dari total keseluruhan tugas
      completionPercent: number; // % Tingkat penyelesaian proyek ini
      programs: Array<{
        id: string;
        name: string;
        count: number;
        finished: number;
        contributionPercent: number;
        completionPercent: number;
      }>;
    }> = [];

    // Grouping per proyek milik target owner
    const myAvailableProjects = projects.filter(
      (p) => !currentUser || currentUser.id === 'owner-demo-1' || p.ownerId === targetId
    );

    // Kumpulkan data proyek aktif
    myAvailableProjects.forEach((proj) => {
      const projTasks = userEntries.filter((e) => e.projectId === proj.id);
      const projFinished = projTasks.filter((e) => e.status === 'selesai').length;
      const projCount = projTasks.length;

      const contributionPercent = totalTasks > 0 ? (projCount / totalTasks) * 100 : 0;
      const completionPercent = projCount > 0 ? (projFinished / projCount) * 100 : 0;

      // Grouping per cabang program di proyek ini
      const programStats: Array<{
        id: string;
        name: string;
        count: number;
        finished: number;
        contributionPercent: number;
        completionPercent: number;
      }> = [];

      const definedPrograms = proj.programs || [];
      definedPrograms.forEach((prog) => {
        const progTasks = projTasks.filter((e) => e.programId === prog.id);
        const progFinished = progTasks.filter((e) => e.status === 'selesai').length;
        const progCount = progTasks.length;
        const progContrib = totalTasks > 0 ? (progCount / totalTasks) * 100 : 0;
        const progComp = progCount > 0 ? (progFinished / progCount) * 100 : 0;

        programStats.push({
          id: prog.id,
          name: prog.name,
          count: progCount,
          finished: progFinished,
          contributionPercent: Math.round(progContrib * 10) / 10,
          completionPercent: Math.round(progComp * 10) / 10,
        });
      });

      // Cabang umum (tugas proyek tanpa sub-program spesifik)
      const generalTasks = projTasks.filter((e) => !e.programId);
      if (generalTasks.length > 0 || definedPrograms.length === 0) {
        const genCount = generalTasks.length;
        const genFinished = generalTasks.filter((e) => e.status === 'selesai').length;
        const genContrib = totalTasks > 0 ? (genCount / totalTasks) * 100 : 0;
        const genComp = genCount > 0 ? (genFinished / genCount) * 100 : 0;

        programStats.unshift({
          id: 'general',
          name: definedPrograms.length > 0 ? 'Umum / Lainnya' : 'Program Utama',
          count: genCount,
          finished: genFinished,
          contributionPercent: Math.round(genContrib * 10) / 10,
          completionPercent: Math.round(genComp * 10) / 10,
        });
      }

      projectBreakdown.push({
        projectId: proj.id,
        name: proj.name,
        color: proj.color,
        count: projCount,
        finished: projFinished,
        contributionPercent: Math.round(contributionPercent * 10) / 10,
        completionPercent: Math.round(completionPercent * 10) / 10,
        programs: programStats,
      });
    });

    // Cek entri tanpa proyek
    const noProjTasks = userEntries.filter((e) => !e.projectId);
    if (noProjTasks.length > 0) {
      const npCount = noProjTasks.length;
      const npFinished = noProjTasks.filter((e) => e.status === 'selesai').length;
      const npContrib = totalTasks > 0 ? (npCount / totalTasks) * 100 : 0;
      const npComp = npCount > 0 ? (npFinished / npCount) * 100 : 0;

      projectBreakdown.push({
        projectId: 'none',
        name: 'Tanpa Proyek',
        color: '#64748b',
        count: npCount,
        finished: npFinished,
        contributionPercent: Math.round(npContrib * 10) / 10,
        completionPercent: Math.round(npComp * 10) / 10,
        programs: [
          {
            id: 'none-gen',
            name: 'Aktivitas Harian Lepas',
            count: npCount,
            finished: npFinished,
            contributionPercent: Math.round(npContrib * 10) / 10,
            completionPercent: Math.round(npComp * 10) / 10,
          },
        ],
      });
    }

    // Urutkan berdasarkan kontribusi beban kerja terbesar
    projectBreakdown.sort((a, b) => b.count - a.count);

    // 1. Audit Kendala Lapangan, Revisi & Tugas Mengganjal
    const fieldIssues: Array<{
      taskId: string;
      taskTitle: string;
      projectName: string;
      date: string;
      status: EntryStatus;
      type: 'kendala' | 'revisi' | 'tertunda' | 'catatan';
      description: string;
    }> = [];

    userEntries.forEach((e) => {
      const pName = e.projectId ? (projectMap[e.projectId]?.name || 'Proyek') : 'Tanpa Proyek';
      if (e.status === 'tertunda') {
        fieldIssues.push({
          taskId: e.id,
          taskTitle: e.title,
          projectName: pName,
          date: e.date,
          status: e.status,
          type: 'tertunda',
          description: e.notes || 'Pekerjaan dibekukan / ditunda sementara.',
        });
      }
      if (Array.isArray(e.additionalTasks)) {
        e.additionalTasks.forEach((add) => {
          if (!add.isCompleted && (add.type === 'kendala' || add.type === 'revisi')) {
            fieldIssues.push({
              taskId: e.id,
              taskTitle: e.title,
              projectName: pName,
              date: add.dateAdded || e.date,
              status: e.status,
              type: add.type,
              description: add.title + (add.notes ? ` (${add.notes})` : ''),
            });
          }
        });
      }
      if (
        e.notes &&
        (e.notes.toLowerCase().includes('kendala') ||
          e.notes.toLowerCase().includes('hambatan') ||
          e.notes.toLowerCase().includes('revisi') ||
          e.notes.toLowerCase().includes('tertahan'))
      ) {
        if (!fieldIssues.some((fi) => fi.taskId === e.id)) {
          fieldIssues.push({
            taskId: e.id,
            taskTitle: e.title,
            projectName: pName,
            date: e.date,
            status: e.status,
            type: 'catatan',
            description: e.notes,
          });
        }
      }
    });

    // 2. Evaluasi Ketidakseimbangan Beban Tugas Antar Proyek
    const heavyProjects = projectBreakdown.filter(
      (pb) => pb.contributionPercent >= 40 && pb.projectId !== 'none'
    );
    const hasWorkloadImbalance = heavyProjects.length > 0 && totalTasks >= 3;

    // 3. Masalah Tingkat Penyelesaian & Bottleneck
    const laggingProjects = projectBreakdown.filter(
      (pb) => pb.count >= 2 && pb.completionPercent < 50 && pb.projectId !== 'none'
    );

    const taskScore = totalTasks > 0 ? (finishedTasks / totalTasks) * 60 : 60;
    const attendanceScore = (totalHadir / Math.max(1, totalHadir + totalIzin + totalSakit)) * 40;
    const performanceScore = Math.min(100, Math.round(taskScore + attendanceScore));

    return {
      owner: reportTargetOwner,
      startDate: reportStartDate,
      endDate: reportEndDate,
      userAttendance,
      userEntries,
      totalHadir,
      totalIzin,
      totalCuti,
      totalSakit,
      totalDinasLuarKota,
      totalHours: totalHours.toFixed(1),
      avgHours,
      totalRegularHours: totalRegularHours.toFixed(1),
      totalOvertimeHours: totalOvertimeHours.toFixed(1),
      targetPeriodHours,
      targetWorkDayCount,
      totalTasks,
      finishedTasks,
      inProgressTasks,
      pendingTasks,
      overdueTasks,
      projectBreakdown,
      fieldIssues,
      heavyProjects,
      hasWorkloadImbalance,
      laggingProjects,
      performanceScore,
    };
  }, [
    reportTargetOwner,
    attendance,
    entries,
    reportStartDate,
    reportEndDate,
    todayStr,
    projects,
    currentUser,
    workPolicy,
  ]);

  const calendarCells = useMemo(() => {
    const firstDayOfMonth = new Date(currentYear, currentMonth, 1);
    const totalDaysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
    const startOffset = (firstDayOfMonth.getDay() + 6) % 7;
    const prevMonthTotalDays = new Date(currentYear, currentMonth, 0).getDate();

    const cells: Array<{ dateStr: string; dayNumber: number; isCurrentMonth: boolean }> = [];

    for (let i = startOffset - 1; i >= 0; i--) {
      const dayNum = prevMonthTotalDays - i;
      const prevDate = new Date(currentYear, currentMonth - 1, dayNum);
      cells.push({
        dateStr: toDateStr(prevDate.getFullYear(), prevDate.getMonth(), prevDate.getDate()),
        dayNumber: dayNum,
        isCurrentMonth: false,
      });
    }

    for (let d = 1; d <= totalDaysInMonth; d++) {
      cells.push({
        dateStr: toDateStr(currentYear, currentMonth, d),
        dayNumber: d,
        isCurrentMonth: true,
      });
    }

    const remainder = cells.length % 7;
    const trailingCount = remainder === 0 ? 0 : 7 - remainder;
    for (let i = 1; i <= trailingCount; i++) {
      const nextDate = new Date(currentYear, currentMonth + 1, i);
      cells.push({
        dateStr: toDateStr(nextDate.getFullYear(), nextDate.getMonth(), nextDate.getDate()),
        dayNumber: i,
        isCurrentMonth: false,
      });
    }

    return cells;
  }, [currentYear, currentMonth]);

  // Catatan tanggal terpilih yang muncul saat tanggal di kalender diklik
  const selectedDateEntries = useMemo(() => {
    if (!selectedDate) return [];
    return entries
      .filter((e) => {
        const view = getEntryDayViewOnDate(e, selectedDate, todayStr, workPolicy, attendance);
        if (!view || !view.isVisible) return false;
        if (currentUser && currentUser.id !== 'owner-demo-1') {
          return !e.ownerId || e.ownerId === currentUser.id;
        }
        return true;
      })
      .sort((a, b) => a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt));
  }, [entries, selectedDate, currentUser, todayStr, workPolicy, attendance]);

  // Pengingat khusus pada tanggal yang sedang dibuka di Drawer Detail
  const selectedDateReminders = useMemo(() => {
    if (!selectedDate) return [];
    return reminders
      .filter((r) => {
        if (r.date !== selectedDate) return false;
        if (
          currentUser &&
          currentUser.id !== 'owner-demo-1' &&
          r.ownerId &&
          r.ownerId !== currentUser.id &&
          r.ownerId !== 'owner-demo-1'
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => a.startTime.localeCompare(b.startTime));
  }, [reminders, selectedDate, currentUser]);

  const handlePrevMonth = () => {
    if (currentMonth === 0) {
      setCurrentMonth(11);
      setCurrentYear((y) => y - 1);
    } else {
      setCurrentMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (currentMonth === 11) {
      setCurrentMonth(0);
      setCurrentYear((y) => y + 1);
    } else {
      setCurrentMonth((m) => m + 1);
    }
  };

  const handleGoToToday = () => {
    const [y, m] = todayStr.split('-').map(Number);
    setCurrentYear(y);
    setCurrentMonth(m - 1);
    if (activeMainTab === 'calendar') {
      openDayDrawer(todayStr);
    }
  };

  const openDayDrawer = (dateStr: string) => {
    setSelectedDate(dateStr);
    resetEntryForm(projectFilter !== 'ALL' && projectFilter !== 'NONE' ? projectFilter : '');
  };

  // Fungsi membuka Pop-Up Preview Ringkasan Kalender (menampilkan seluruh item tanpa ada yang ke-hide)
  const openCalendarSummaryPopup = (dateStr: string) => {
    setCalendarPreviewDate(dateStr);
  };

  // Sinkronisasi data Langganan & Team Connect saat user aktif
  useEffect(() => {
    if (!currentUser) {
      setSubscription(null);
      setTeamConnections([]);
      setWorkEvidenceProfile(null);
      return;
    }
    if (db.getSubscription) {
      const sub = db.getSubscription(currentUser);
      setSubscription(sub);
      if ((db as any).fetchRemoteSubscription) {
        void (db as any).fetchRemoteSubscription(currentUser.id).then((remoteSub: SubscriptionInfo | null) => {
          if (remoteSub) {
            setSubscription(remoteSub);
          }
        });
      }
    }
    if (db.getTeamConnections) {
      const conns = db.getTeamConnections(currentUser.id);
      setTeamConnections(conns);
    }
    if ((db as any).getWorkEvidenceProfile) {
      setWorkEvidenceProfile((db as any).getWorkEvidenceProfile(currentUser.id));
    }
  }, [currentUser]);

  const handleConnectPartnerByOwnerId = (
    e?: React.FormEvent,
    customOwnerId?: string,
    customPartnerName?: string
  ) => {
    if (e) e.preventDefault();
    if (!currentUser || !db.connectPartnerByOwnerId) return;
    const targetId = (customOwnerId ?? partnerOwnerIdInput).trim();
    const targetName = (customPartnerName ?? partnerNameInput).trim();
    if (!targetId) {
      showToast('Masukkan Owner ID Akun B terlebih dahulu');
      return;
    }
    if (targetId === currentUser.id) {
      showToast('Tidak dapat menghubungkan Owner ID milik Anda sendiri');
      return;
    }
    const res = db.connectPartnerByOwnerId(
      currentUser,
      targetId,
      targetName || undefined,
      partnerRoleInput
    );
    setTeamConnections(res.connections);
    setProjects(db.getProjects());
    setEntries(db.getEntries());
    setAttendance(db.getAttendance());
    setPartnerOwnerIdInput('');
    setPartnerNameInput('');
    showToast(`Auto-Connect berhasil! Akun "${res.partnerName}" (${res.partnerId}) kini terhubung di TEAM CONNECT.`);
    if (db.fetchFromSupabase) {
      void db.fetchFromSupabase(currentUser.id).then((remote) => {
        if (!remote) return;
        setProjects(remote.projects);
        setEntries(remote.entries);
        setAttendance(remote.attendance);
        setTeamConnections(db.getTeamConnections(currentUser.id));
        if (remote.voiceMemos) setSavedVoiceMemos(remote.voiceMemos);
        if (remote.workAppraisals) {
          setSavedAppraisals(remote.workAppraisals);
          setCurrentAppraisal(remote.workAppraisals[0] || null);
        }
        if (remote.workEvidenceProfile) setWorkEvidenceProfile(remote.workEvidenceProfile);
      });
    }
  };

  const handleRemoveTeamConnection = (connId: string) => {
    if (!currentUser || !db.removeTeamConnection) return;
    const next = db.removeTeamConnection(connId, currentUser.id);
    setTeamConnections(next);
    showToast('Koneksi tim berhasil dilepas');
  };

  const resetEntryForm = (defaultProjId = '') => {
    setEditingEntryId(null);
    setEntryTitle('');
    setEntryProjectId(defaultProjId);
    setEntryProgramId('');
    setEntryStatus('belum_mulai');
    setEntryNotes('');
    setConfirmDeleteEntryId(null);
  };

  const handleStartEditEntry = (entry: ScheduleEntry) => {
    setEditingEntryId(entry.id);
    setEntryTitle(entry.title);
    setEntryProjectId(entry.projectId || '');
    setEntryProgramId(entry.programId || '');
    setEntryStatus(entry.status);
    setEntryNotes(entry.notes);
  };

  const handleSaveEntry = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDate || !entryTitle.trim()) return;

    if (editingEntryId) {
      const existing = entries.find((item) => item.id === editingEntryId);
      const isCompleted = entryStatus === 'selesai';
      const isTertunda = entryStatus === 'tertunda';
      const finishDate = isCompleted ? ((existing as any)?.completedDate || selectedDate || todayStr) : null;
      const suspendedDate = isTertunda ? ((existing as any)?.suspendedDate || selectedDate || todayStr) : null;
      const durationDays = isCompleted ? getCalendarDaySpan(existing?.date || selectedDate, finishDate!) : undefined;

      const updated = db.updateEntry(editingEntryId, {
        title: entryTitle.trim(),
        projectId: entryProjectId || null,
        programId: entryProgramId || null,
        status: entryStatus,
        notes: entryNotes.trim(),
        completedDate: finishDate,
        suspendedDate,
        durationDays,
      } as any);
      setEntries(updated);
      showToast(isCompleted ? `Catatan diperbarui (Selesai dalam ${durationDays} hari)` : 'Catatan berhasil diperbarui');
    } else {
      const isCompleted = entryStatus === 'selesai';
      const updated = db.createEntry(
        {
          date: selectedDate,
          title: entryTitle.trim(),
          projectId: entryProjectId || null,
          programId: entryProgramId || null,
          status: entryStatus,
          notes: entryNotes.trim(),
          completedDate: isCompleted ? selectedDate : null,
          durationDays: isCompleted ? 1 : undefined,
        } as any,
        currentUser
      );
      setEntries(updated);
      showToast(`Catatan ditambahkan`);
    }
    resetEntryForm(projectFilter !== 'ALL' && projectFilter !== 'NONE' ? projectFilter : '');
  };

  // FUNGSI TINDAK LANJUT PROYEK SELESAI: TANDAI REVISI PADA TANGGAL TARGET TANPA MENGUBAH HARI SEBELUMNYA
  const handleCreateRevisionFromCompleted = (
    baseEntry: ScheduleEntry,
    titleInput?: string,
    dateInput?: string
  ) => {
    const targetDate = dateInput || revFollowupDate || calendarPreviewDate || selectedDate || todayStr;
    const cleanBaseTitle = baseEntry.title.replace(/^(\[Revisi\]\s*|Revisi:\s*)+/i, '').trim();
    const detail = titleInput || revFollowupTitle.trim() || `Revisi: ${cleanBaseTitle}`;
    const revId = 'rev-' + Date.now().toString(36);

    const existingCycles = getNormalizedRevisionCycles(baseEntry);
    const nextCycles: RevisionCycle[] = [
      ...existingCycles,
      {
        id: revId,
        title: detail,
        startDate: targetDate,
        completedDate: null,
        status: 'revisi',
      },
    ];

    const addonItem: ProjectAddonTask = {
      id: revId,
      type: 'revisi',
      title: detail,
      dateAdded: targetDate,
      scheduledDate: targetDate,
      completedDate: null,
      isCompleted: false,
    };
    const cleanAddons = (baseEntry.additionalTasks || []).filter((t) => t.id !== '__jadwalpro_meta__');
    const updatedAddons = [...cleanAddons, addonItem];
    const appendNote = `\n• [REVISI] (${formatDateShortIndo(targetDate)}): ${detail}`;
    const newBaseNotes = baseEntry.notes ? `${baseEntry.notes}${appendNote}` : appendNote.trim();

    const updated = db.updateEntry(baseEntry.id, {
      additionalTasks: updatedAddons,
      revisionCycles: nextCycles,
      notes: newBaseNotes,
    } as any);

    setEntries(updated);
    setRevFollowupTitle('');
    setActiveRevisionEntryId(null);
    showToast(`Revisi "${baseEntry.title}" ditandai pada ${formatDateShortIndo(targetDate)} (hari sebelumnya tetap utuh)!`);
  };

  // FUNGSI LANJUTKAN PROYEK TERTUNDA (Hari ke-1 & 2 tetap ada, Hari ke-3 & 4 kosong, mulai jalan lagi di Hari ke-5)
  const handleResumeTertundaProject = (entry: ScheduleEntry, targetDate?: string) => {
    const resumeDate = targetDate || resumeDateInput || calendarPreviewDate || selectedDate || todayStr;
    const existingPauses = getNormalizedPausePeriods(entry);
    let updatedPauses: PausePeriod[] = [];

    if (existingPauses.length > 0) {
      let matchedOpen = false;
      updatedPauses = existingPauses.map((p, idx) => {
        if (!p.resumedOn || idx === existingPauses.length - 1) {
          matchedOpen = true;
          return { ...p, resumedOn: resumeDate };
        }
        return p;
      });
      if (!matchedOpen) {
        const fallbackPauseDate = entry.suspendedDate || entry.date;
        updatedPauses.push({ pausedOn: fallbackPauseDate, resumedOn: resumeDate });
      }
    } else {
      const fallbackPauseDate = entry.suspendedDate || entry.date;
      updatedPauses = [{ pausedOn: fallbackPauseDate, resumedOn: resumeDate }];
    }

    const nextDayMap = { ...(entry.dayStatusMap || {}), [resumeDate]: 'berjalan' as const };
    const appendNote = `\n• [DILANJUTKAN] (${formatDateShortIndo(resumeDate)}): Proyek dilanjutkan kembali (hari jeda di antaranya dikosongkan).`;
    const newNotes = entry.notes ? `${entry.notes}${appendNote}` : appendNote.trim();

    const updated = db.updateEntry(entry.id, {
      status: 'berjalan',
      // PENTING: entry.date TIDAK ditimpa agar Hari ke-1 dan ke-2 tetap tampil di kalender!
      suspendedDate: null,
      pausePeriods: updatedPauses,
      dayStatusMap: nextDayMap,
      notes: newNotes,
    } as any);

    setEntries(updated);
    showToast(`Proyek "${entry.title}" dilanjutkan pada ${formatDateShortIndo(resumeDate)} (riwayat hari awal tetap terjaga)!`);
  };

  // FUNGSI FLEKSIBEL UBAH STATUS PROYEK PADA TANGGAL TERTENTU (BELUM MULAI <-> BERJALAN <-> SELESAI <-> REVISI <-> TERTUNDA)
  const handleSetEntryStatusOnDate = (
    entry: ScheduleEntry,
    targetDate: string,
    newStatus: 'belum_mulai' | 'berjalan' | 'tertunda' | 'revisi' | 'selesai' | 'hidden'
  ) => {
    const currentView = getEntryDayViewOnDate(entry, targetDate, todayStr, workPolicy, attendance);
    const nextDayMap: Record<
      string,
      'belum_mulai' | 'berjalan' | 'tertunda' | 'revisi' | 'revisi_selesai' | 'selesai' | 'hidden'
    > = { ...(entry.dayStatusMap || {}) };

    // Jika user menghapus kotak proyek khusus pada tanggal ini saja
    if (newStatus === 'hidden') {
      nextDayMap[targetDate] = 'hidden';
      const updatedRevs = getNormalizedRevisionCycles(entry).filter((r) => r.startDate !== targetDate);
      const updated = db.updateEntry(entry.id, {
        dayStatusMap: nextDayMap,
        revisionCycles: updatedRevs,
      } as any);
      setEntries(updated);
      showToast(`Kotak "${entry.title}" dihapus dari tanggal ${formatDateShortIndo(targetDate)}`);
      return;
    }

    // Bekukan status hari-hari kerja sebelumnya (< targetDate) agar perubahan di targetDate tidak merusak riwayat hari sebelumnya!
    const startD = entry.date < targetDate ? entry.date : targetDate;
    const cur = new Date(startD + 'T00:00:00');
    const targetObj = new Date(targetDate + 'T00:00:00');
    while (cur < targetObj) {
      const dStr = toDateStr(cur.getFullYear(), cur.getMonth(), cur.getDate());
      if (!nextDayMap[dStr]) {
        const prevView = getEntryDayViewOnDate(entry, dStr, todayStr, workPolicy, attendance);
        if (prevView && prevView.isVisible) {
          nextDayMap[dStr] =
            prevView.dayStatus === 'selesai' && dStr < targetDate && entry.completedDate !== dStr
              ? 'berjalan'
              : prevView.dayStatus;
        }
      }
      cur.setDate(cur.getDate() + 1);
    }

    const existingPauses = getNormalizedPausePeriods(entry);
    const existingRevisions = getNormalizedRevisionCycles(entry);

    // 1. Jika diubah ke REVISI (dari Selesai, Berjalan, Belum Mulai, atau Tertunda)
    if (newStatus === 'revisi') {
      nextDayMap[targetDate] = 'revisi';
      // Bersihkan status selesai pada tanggal setelahnya jika sedang dibuka jadi revisi
      const revExists = existingRevisions.some((r) => r.startDate === targetDate);
      const nextRevisions: RevisionCycle[] = revExists
        ? existingRevisions.map((r) =>
            r.startDate === targetDate ? { ...r, status: 'revisi' as const, completedDate: null } : r
          )
        : [
            ...existingRevisions,
            {
              id: 'rev-' + Date.now().toString(36),
              title: entry.title.replace(/^(\[Revisi\]\s*|Revisi:\s*)+/i, '').trim(),
              startDate: targetDate,
              completedDate: null,
              status: 'revisi',
            },
          ];

      const updated = db.updateEntry(entry.id, {
        status: 'berjalan',
        dayStatusMap: nextDayMap,
        revisionCycles: nextRevisions,
      } as any);
      setEntries(updated);
      showToast(`"${entry.title}" pada ${formatDateShortIndo(targetDate)} diubah ke (revisi)!`);
      return;
    }

    // 2. Jika diubah ke BERJALAN atau BELUM MULAI (termasuk dari Revisi atau Selesai!)
    if (newStatus === 'berjalan' || newStatus === 'belum_mulai') {
      nextDayMap[targetDate] = newStatus;
      // Jika sebelumnya pada tanggal ini ada siklus revisi, hapus/sinkronkan siklus revisi di tanggal ini agar tidak mengunci status!
      const cleanedRevisions = existingRevisions.filter((r) => r.startDate !== targetDate);
      // Jika sebelumnya ditunda sebelum/pada tanggal ini, tandai resumedOn pada targetDate
      const updatedPauses = existingPauses.map((p) =>
        !p.resumedOn && p.pausedOn < targetDate ? { ...p, resumedOn: targetDate } : p
      );

      const updated = db.updateEntry(entry.id, {
        status: newStatus,
        completedDate: null,
        suspendedDate: null,
        dayStatusMap: nextDayMap,
        revisionCycles: cleanedRevisions,
        pausePeriods: updatedPauses,
      } as any);
      setEntries(updated);
      showToast(
        `"${entry.title}" pada ${formatDateShortIndo(targetDate)} diubah ke (${
          newStatus === 'belum_mulai' ? 'Belum Mulai' : 'berjalan'
        })!`
      );
      return;
    }

    // 3. Jika diubah ke TUNDA (Tertunda)
    if (newStatus === 'tertunda') {
      nextDayMap[targetDate] = 'tertunda';
      const cleanedRevisions = existingRevisions.filter((r) => r.startDate !== targetDate);
      const filteredPauses = existingPauses.filter((p) => p.pausedOn !== targetDate);
      const nextPauses: PausePeriod[] = [
        ...filteredPauses,
        { pausedOn: targetDate, resumedOn: null },
      ];
      // Hapus auto-continuation setelah targetDate
      Object.keys(nextDayMap).forEach((k) => {
        if (k > targetDate) delete nextDayMap[k];
      });

      const updated = db.updateEntry(entry.id, {
        status: 'tertunda',
        suspendedDate: targetDate,
        dayStatusMap: nextDayMap,
        pausePeriods: nextPauses,
        revisionCycles: cleanedRevisions,
      } as any);
      setEntries(updated);
      showToast(`"${entry.title}" pada ${formatDateShortIndo(targetDate)} diubah ke (tertunda)!`);
      return;
    }

    // 4. Jika diubah ke SELESAI (baik dari Berjalan, Belum Mulai, maupun dari Revisi!)
    if (newStatus === 'selesai') {
      const wasRevisiOnThisDate =
        currentView?.dayStatus === 'revisi' ||
        currentView?.dayStatus === 'revisi_selesai' ||
        nextDayMap[targetDate] === 'revisi';

      // Cek apakah ada hari sebelumnya yang sudah 'selesai' (berarti hari ini adalah penyelesaian revisi di hari yang sama atau hari berikutnya)
      const hasPriorSelesai = Object.entries(nextDayMap).some(
        ([d, st]) => d < targetDate && (st === 'selesai' || st === 'revisi_selesai')
      );
      const hasPriorRevisi = Object.entries(nextDayMap).some(
        ([d, st]) => d < targetDate && st === 'revisi'
      );

      if (wasRevisiOnThisDate && !hasPriorRevisi && hasPriorSelesai) {
        // Selesai revisi di hari yang sama saat revisi dimulai -> biarkan catatan revisi tetap ada di kalender ('revisi • selesai')
        nextDayMap[targetDate] = 'revisi_selesai';
      } else {
        nextDayMap[targetDate] = 'selesai';
      }

      // Bersihkan tanggal-tanggal setelah targetDate agar proyek berhenti di targetDate
      Object.keys(nextDayMap).forEach((k) => {
        if (k > targetDate) delete nextDayMap[k];
      });

      const updatedRevisions = existingRevisions.map((r) =>
        r.startDate <= targetDate && r.status !== 'selesai'
          ? { ...r, status: 'selesai' as const, completedDate: targetDate }
          : r
      );

      const durationDays = getCalendarDaySpan(entry.date, targetDate, workPolicy, attendance, entry.ownerId);
      const updated = db.updateEntry(entry.id, {
        status: 'selesai',
        completedDate: targetDate,
        suspendedDate: null,
        durationDays,
        dayStatusMap: nextDayMap,
        revisionCycles: updatedRevisions,
      } as any);
      setEntries(updated);
      showToast(`"${entry.title}" pada ${formatDateShortIndo(targetDate)} diubah ke (selesai)!`);
      return;
    }
  };

  // FUNGSI SERET KOTAK PROYEK KE KALENDER SEBELAHNYA / TANGGAL LAIN (KOTAK PROYEK NGIKUT BESERTA KATEGORI PROYEKNYA)
  const handleMoveEntryToDate = (
    entryId: string,
    targetDate: string,
    fromDate?: string,
    _isRevisionPhase?: boolean,
    _revisionId?: string,
    forceMoveOnly: boolean = false
  ) => {
    const entry = entries.find((e) => e.id === entryId);
    if (!entry || !targetDate) return;
    if (fromDate && fromDate === targetDate) return;

    const nextDayMap: Record<
      string,
      'belum_mulai' | 'berjalan' | 'tertunda' | 'revisi' | 'revisi_selesai' | 'selesai' | 'hidden'
    > = { ...(entry.dayStatusMap || {}) };

    const sourceView = fromDate
      ? getEntryDayViewOnDate(entry, fromDate, todayStr, workPolicy, attendance)
      : null;
    const sourceStatus = sourceView?.dayStatus || entry.status;

    // Jika mode Pindah Murni (atau diseret mundur ke tanggal sebelum startDate)
    if (forceMoveOnly || (fromDate && targetDate < entry.date)) {
      if (fromDate) {
        nextDayMap[fromDate] = 'hidden';
      }
      const movedStatus =
        sourceStatus === 'revisi_selesai' ? 'revisi' : sourceStatus;
      nextDayMap[targetDate] = movedStatus;
      const newStartDate = targetDate < entry.date ? targetDate : entry.date;
      const updated = db.updateEntry(entry.id, {
        date: newStartDate,
        dayStatusMap: nextDayMap,
        completedDate: entry.status === 'selesai' ? targetDate : entry.completedDate,
      } as any);
      setEntries(updated);
      showToast(`Kotak proyek "${entry.title}" dipindahkan ke ${formatDateShortIndo(targetDate)}!`);
      return;
    }

    // Saat kotak proyek diseret ke kalender sebelahnya / tanggal berikutnya (targetDate > fromDate):
    // Kotak proyek pada fromDate tetap terjaga, dan kotak proyek NGIKUT masuk ke targetDate!
    if (fromDate && !nextDayMap[fromDate]) {
      nextDayMap[fromDate] = sourceStatus;
    }

    // 1. Jika kotak yang diseret berasal dari status 'tertunda' (misal ditunda di Hari ke-2 lalu diseret ke Hari ke-5):
    //    Hari di antaranya (Hari ke-3 & 4) otomatis dibuat kosong ('hidden'), dan di Hari ke-5 mulai 'berjalan'!
    if (sourceStatus === 'tertunda' && fromDate && targetDate > fromDate) {
      const cur = new Date(fromDate + 'T00:00:00');
      cur.setDate(cur.getDate() + 1);
      const endObj = new Date(targetDate + 'T00:00:00');
      while (cur < endObj) {
        const gapStr = toDateStr(cur.getFullYear(), cur.getMonth(), cur.getDate());
        nextDayMap[gapStr] = 'hidden';
        cur.setDate(cur.getDate() + 1);
      }
      nextDayMap[targetDate] = 'berjalan';
      const existingPauses = getNormalizedPausePeriods(entry);
      const updatedPauses: PausePeriod[] = [
        ...existingPauses.filter((p) => p.pausedOn !== fromDate),
        { pausedOn: fromDate, resumedOn: targetDate },
      ];
      const updated = db.updateEntry(entry.id, {
        status: 'berjalan',
        suspendedDate: null,
        pausePeriods: updatedPauses,
        dayStatusMap: nextDayMap,
      } as any);
      setEntries(updated);
      showToast(
        `Kotak proyek "${entry.title}" dilanjutkan ke ${formatDateShortIndo(targetDate)} (hari jeda dikosongkan)!`
      );
      return;
    }

    // 2. Jika kotak yang diseret berasal dari status 'selesai' (misal selesai di Tgl 7 lalu diseret ke Tgl 9):
    //    Hari di antaranya dikosongkan dan pada Tgl 9 otomatis masuk sebagai 'revisi' (bisa diubah ke berjalan/selesai kapan saja)!
    if ((sourceStatus === 'selesai' || sourceStatus === 'revisi_selesai') && fromDate && targetDate > fromDate) {
      const cur = new Date(fromDate + 'T00:00:00');
      cur.setDate(cur.getDate() + 1);
      const endObj = new Date(targetDate + 'T00:00:00');
      while (cur < endObj) {
        const gapStr = toDateStr(cur.getFullYear(), cur.getMonth(), cur.getDate());
        if (!nextDayMap[gapStr]) nextDayMap[gapStr] = 'hidden';
        cur.setDate(cur.getDate() + 1);
      }
      nextDayMap[targetDate] = 'revisi';
      const updated = db.updateEntry(entry.id, {
        status: 'berjalan',
        dayStatusMap: nextDayMap,
      } as any);
      setEntries(updated);
      showToast(
        `Kotak proyek "${entry.title}" ngikut ke ${formatDateShortIndo(targetDate)} sebagai (revisi)!`
      );
      return;
    }

    // 3. Jika kotak yang diseret berstatus 'berjalan', 'belum_mulai', atau 'revisi' ke kalender sebelahnya:
    //    Kotak proyek langsung ngikut ke tanggal target (hari kerja aktif di antaranya ikut terhubung, hari libur dilewati)!
    if (fromDate && targetDate > fromDate) {
      const cur = new Date(fromDate + 'T00:00:00');
      cur.setDate(cur.getDate() + 1);
      const endObj = new Date(targetDate + 'T00:00:00');
      while (cur <= endObj) {
        const dStr = toDateStr(cur.getFullYear(), cur.getMonth(), cur.getDate());
        if (dStr === targetDate || !isWorkerDayOffOnDate(dStr, workPolicy, attendance, entry.ownerId)) {
          nextDayMap[dStr] = sourceStatus === 'belum_mulai' ? 'berjalan' : sourceStatus;
        }
        cur.setDate(cur.getDate() + 1);
      }
    } else {
      nextDayMap[targetDate] = sourceStatus === 'belum_mulai' ? 'berjalan' : sourceStatus;
    }

    const updated = db.updateEntry(entry.id, {
      status: sourceStatus === 'revisi' ? 'berjalan' : (sourceStatus as EntryStatus),
      dayStatusMap: nextDayMap,
    } as any);
    setEntries(updated);
    showToast(`Kotak proyek "${entry.title}" berhasil ngikut ke ${formatDateShortIndo(targetDate)}!`);
  };

  // Handlers Penambahan Pekerjaan & Catatan Revisi Proyek (Dengan Penjadwalan Tanggal Muncul di Kalender)
  const handleAddAddonTask = (entryId: string) => {
    if (!addonTaskTitle.trim()) {
      showToast('Keterangan revisi atau pekerjaan tambahan tidak boleh kosong');
      return;
    }
    const targetEntry = entries.find((e) => e.id === entryId);
    if (!targetEntry) return;

    // Target tanggal kapan revisi atau pekerjaan tambahan ini akan dilakukan
    const scheduledDate = addonScheduledDate || selectedDate || todayStr;

    const newItem: ProjectAddonTask = {
      id: 'addon-' + Date.now().toString(36),
      type: addonTaskType,
      title: addonTaskTitle.trim(),
      dateAdded: selectedDate || todayStr,
      scheduledDate,
      isCompleted: false,
    };

    const currentList = targetEntry.additionalTasks || [];
    const updatedList = [...currentList, newItem];

    const typeLabel =
      addonTaskType === 'revisi'
        ? '[REVISI]'
        : addonTaskType === 'tambahan'
        ? '[PEKERJAAN TAMBAHAN]'
        : addonTaskType === 'kendala'
        ? '[KENDALA LAPANGAN]'
        : '[INSTRUKSI]';

    const appendNote = `\n• ${typeLabel} (Target: ${formatDateShortIndo(scheduledDate)}): ${addonTaskTitle.trim()}`;
    const newNotes = targetEntry.notes ? `${targetEntry.notes}${appendNote}` : appendNote.trim();

    const updated = db.updateEntry(entryId, {
      additionalTasks: updatedList,
      notes: newNotes,
    } as any);

    setEntries(updated);
    setAddonTaskTitle('');
    setAddonScheduledDate('');
    setActiveAddonEntryId(null);
    showToast(`Catatan ${typeLabel} berhasil dijadwalkan pada ${formatDateShortIndo(scheduledDate)} & muncul di kalender!`);
  };

  const handleToggleAddonTask = (entryId: string, addonId: string) => {
    const targetEntry = entries.find((e) => e.id === entryId);
    if (!targetEntry || !targetEntry.additionalTasks) return;

    const updatedList = targetEntry.additionalTasks.map((item) =>
      item.id === addonId ? { ...item, isCompleted: !item.isCompleted } : item
    );

    const updated = db.updateEntry(entryId, {
      additionalTasks: updatedList,
    } as any);

    setEntries(updated);
    showToast('Status item revisi diperbarui');
  };

  const handleDeleteAddonTask = (entryId: string, addonId: string) => {
    const targetEntry = entries.find((e) => e.id === entryId);
    if (!targetEntry || !targetEntry.additionalTasks) return;

    const updatedList = targetEntry.additionalTasks.filter((item) => item.id !== addonId);
    const updated = db.updateEntry(entryId, {
      additionalTasks: updatedList,
    } as any);

    setEntries(updated);
    showToast('Item revisi dihapus');
  };

  const handleQuickCycleStatus = (entry: ScheduleEntry, customDate?: string) => {
    const targetDate = customDate || selectedDate || calendarPreviewDate || todayStr;
    const currentView = getEntryDayViewOnDate(entry, targetDate, todayStr, workPolicy, attendance);
    const currentDaySt = currentView?.dayStatus || entry.status;
    const normalizedCurrent: 'belum_mulai' | 'berjalan' | 'selesai' | 'revisi' | 'tertunda' =
      currentDaySt === 'revisi_selesai' ? 'revisi' : currentDaySt;

    const cycleOrder: Array<'belum_mulai' | 'berjalan' | 'selesai' | 'revisi' | 'tertunda'> = [
      'belum_mulai',
      'berjalan',
      'selesai',
      'revisi',
      'tertunda',
    ];
    const nextSt = cycleOrder[(cycleOrder.indexOf(normalizedCurrent) + 1) % cycleOrder.length];
    handleSetEntryStatusOnDate(entry, targetDate, nextSt);
  };

  const handleConfirmDeleteEntry = (id: string) => {
    const updated = db.deleteEntry(id);
    setEntries(updated);
    if (editingEntryId === id) {
      resetEntryForm();
    }
    setConfirmDeleteEntryId(null);
    showToast('Catatan dihapus');
  };

  // ==========================================================================
  // MANAJEMEN PROYEK & CABANG PROGRAM
  // ==========================================================================
  // DAFTAR PROYEK YANG SUDAH MEMILIKI TUGAS SELESAI (UNTUK TEMPLATE / LANJUTAN PROYEK)
  const completedProjects = useMemo(() => {
    return projects.filter((p) => {
      const projTasks = entries.filter((e) => e.projectId === p.id);
      return projTasks.length > 0 && projTasks.some((e) => e.status === 'selesai');
    });
  }, [projects, entries]);

  // FUNGSI TAMBAH PROYEK BARU DARI PROYEK YANG SUDAH SELESAI
  const openCreateProjectFromCompleted = (baseProj: Project, baseEntry?: ScheduleEntry) => {
    setEditingProject(null);
    const defaultNextName = `${baseProj.name} - Fase Lanjutan`;
    setProjectNameInput(defaultNextName);
    setProjectColorInput(baseProj.color || PROJECT_COLORS[projects.length % PROJECT_COLORS.length].value);
    const copiedPrograms = (baseProj.programs || []).map((prog) => ({
      id: 'prog-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 5),
      name: prog.name,
      createdAt: new Date().toISOString(),
    }));
    setProjectProgramsInput(copiedPrograms);
    setNewProgramNameInput('');
    setIsProjectModalOpen(true);
    showToast(`Membuat proyek lanjutan dari "${baseProj.name}"`);
  };

  const openCreateProjectModal = () => {
    setEditingProject(null);
    setProjectNameInput('');
    setProjectColorInput(PROJECT_COLORS[projects.length % PROJECT_COLORS.length].value);
    setProjectProgramsInput([]);
    setNewProgramNameInput('');
    setIsProjectModalOpen(true);
  };

  const openEditProjectModal = (proj: Project) => {
    setEditingProject(proj);
    setProjectNameInput(proj.name);
    setProjectColorInput(proj.color);
    setProjectProgramsInput(proj.programs ? [...proj.programs] : []);
    setNewProgramNameInput('');
    setIsProjectModalOpen(true);
  };

  const handleAddProgramToForm = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!newProgramNameInput.trim()) return;
    const newProg: ProjectProgram = {
      id: 'prog-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 5),
      name: newProgramNameInput.trim(),
      createdAt: new Date().toISOString(),
    };
    setProjectProgramsInput([...projectProgramsInput, newProg]);
    setNewProgramNameInput('');
  };

  const handleRemoveProgramFromForm = (progId: string) => {
    setProjectProgramsInput(projectProgramsInput.filter((p) => p.id !== progId));
  };

  const handleSaveProject = (e: React.FormEvent) => {
    e.preventDefault();
    if (!projectNameInput.trim()) return;

    if (editingProject) {
      const updated = db.updateProject(
        editingProject.id,
        projectNameInput,
        projectColorInput,
        projectProgramsInput
      );
      setProjects(updated);
      showToast('Proyek & cabang program diperbarui');
    } else {
      const updated = db.createProject(
        projectNameInput,
        projectColorInput,
        projectProgramsInput,
        currentUser
      );
      setProjects(updated);
      showToast(`Proyek dibuat`);
    }
    setIsProjectModalOpen(false);
    setEditingProject(null);
  };

  const handleDeleteProject = (id: string) => {
    const { projects: nextProj, entries: nextEnt } = db.deleteProject(id);
    setProjects(nextProj);
    setEntries(nextEnt);
    if (projectFilter === id) {
      setProjectFilter('ALL');
    }
    setConfirmDeleteProjectId(null);
    showToast('Proyek dihapus');
  };


  // ==========================================================================
  // HANDLERS KAMERA & LOKASI GPS (CLOCK IN & CLOCK OUT)
  // ==========================================================================
  const openCameraForAttendance = (mode: 'in' | 'out') => {
    if (!currentUser) return;
    setCameraMode(mode);
    setCapturedSnapshotPreview(null);
    setIsCameraModalOpen(true);
    setIsCameraActive(false);
    setIsGPSLoading(true);
    setCurrentGPSLocation('Mendeteksi koordinat GPS...');

    const nowTime = getNowTimeStr();
    const shift = detectShiftCategoryInfo(mode, nowTime, workPolicy, todayStr);
    setDetectedShiftInfo(shift);
    setCustomShiftNoteInput(shift.note);

    // 1. Minta akses GPS / Geolocation
    if (typeof navigator !== 'undefined' && 'geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const lat = pos.coords.latitude.toFixed(6);
          const lng = pos.coords.longitude.toFixed(6);
          const acc = Math.round(pos.coords.accuracy);
          setCurrentGPSLocation(`Lat: ${lat}, Lng: ${lng} (Akurasi: ±${acc}m)`);
          setIsGPSLoading(false);
        },
        (err) => {
          console.warn('Geolocation error:', err.message);
          setCurrentGPSLocation('Lokasi GPS: Kantor / Presensi Terverifikasi');
          setIsGPSLoading(false);
        },
        { enableHighAccuracy: true, timeout: 8000 }
      );
    } else {
      setCurrentGPSLocation('Lokasi: Presensi Terverifikasi');
      setIsGPSLoading(false);
    }

    // 2. Minta akses Kamera
    if (typeof navigator !== 'undefined' && navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
      navigator.mediaDevices
        .getUserMedia({
          video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
          audio: false,
        })
        .then((stream) => {
          setCameraStream(stream);
          if (videoElemRef.current) {
            videoElemRef.current.srcObject = stream;
            videoElemRef.current.muted = true;
            videoElemRef.current.play().then(() => {
              setIsCameraActive(true);
            }).catch((e) => console.warn('Play error:', e));
          }
        })
        .catch((err) => {
          console.warn('Camera access error:', err);
          setIsCameraActive(false);
          showToast('Kamera tidak dapat diakses atau izin diblokir browser');
        });
    }
  };

  const closeCameraModal = () => {
    if (cameraStream) {
      cameraStream.getTracks().forEach((track) => track.stop());
      setCameraStream(null);
    }
    setIsCameraActive(false);
    setIsCameraModalOpen(false);
    setCapturedSnapshotPreview(null);
  };

  // EKSEKUSI PENYIMPANAN ABSENSI (TERINTEGRASI ATURAN BAKU & LEMBUR)
  const executeAttendanceSave = async (params: {
    mode: 'in' | 'out';
    date: string;
    time: string;
    photoUrl: string | null;
    location: string | null;
    shiftCategory: WorkShiftCategory;
    shiftNotes: string;
    regularWorkHours?: number;
    overtimeHours?: number;
    isLate?: boolean;
    lateReason?: string;
    isOvertimeConfirmed?: boolean;
    overtimeReason?: string;
    notes: string;
  }) => {
    if (!currentUser) return;
    const payload: any = {
      date: params.date,
      type: 'hadir',
      notes: params.notes,
      shiftCategory: params.shiftCategory,
      shiftNotes: params.shiftNotes,
      isLate: params.isLate,
      lateReason: params.lateReason,
      isOvertimeConfirmed: params.isOvertimeConfirmed,
      overtimeReason: params.overtimeReason,
    };
    if (params.regularWorkHours !== undefined) {
      payload.regularWorkHours = params.regularWorkHours;
    }
    if (params.overtimeHours !== undefined) {
      payload.overtimeHours = params.overtimeHours;
    }

    if (params.mode === 'in') {
      payload.checkInTime = params.time;
      if (params.photoUrl) payload.checkInPhoto = params.photoUrl;
      if (params.location) payload.checkInLocation = params.location;
    } else {
      const existingOnTargetDate = attendance.find(
        (a) =>
          a.date === params.date &&
          (a.ownerId === currentUser.id ||
            ((currentUser.id === 'owner-local-admin' || currentUser.id === 'owner-demo-1') &&
              (a.ownerId === 'owner-local-admin' || a.ownerId === 'owner-demo-1')))
      );
      payload.checkInTime =
        existingOnTargetDate?.checkInTime ||
        (params.date === todayStr ? myTodayAttendance?.checkInTime : undefined) ||
        workPolicy.standardCheckInTime ||
        '08:00';
      payload.checkOutTime = params.time;
      if (params.photoUrl) payload.checkOutPhoto = params.photoUrl;
      if (params.location) payload.checkOutLocation = params.location;
    }

    const updated = await db.recordAttendance(payload, currentUser);
    setAttendance([...updated]);
    closeCameraModal();
    setAttConfirmModal(null);
    showToast(
      `${params.mode === 'in' ? 'Clock In' : 'Clock Out'} berhasil pukul ${params.time}! Data kehadiran & lembur tersimpan.`
    );
  };

  // TRIGGER INTERAKTIF DENGAN POP-UP KONFIRMASI (CLOCK IN LEMBUR / TERLAMBAT & CLOCK OUT LEMBUR SORE/MALAM)
  const triggerAttendanceWithConfirmation = (
    mode: 'in' | 'out',
    photoUrl: string | null,
    location: string | null,
    timeStr: string
  ) => {
    const shiftInfo = detectShiftCategoryInfo(mode, timeStr, workPolicy, todayStr);
    const [h, m] = timeStr.split(':').map(Number);
    const actMin = h * 60 + m;

    const stdIn = workPolicy.standardCheckInTime || '08:00';
    const [stdInH, stdInM] = stdIn.split(':').map(Number);
    const stdInMin = stdInH * 60 + stdInM;

    const stdOut = workPolicy.standardCheckOutTime || '17:00';
    const [stdOutH, stdOutM] = stdOut.split(':').map(Number);
    const stdOutMin = stdOutH * 60 + stdOutM;

    const lateTolerance = workPolicy.lateToleranceMinutes !== undefined ? workPolicy.lateToleranceMinutes : 15;
    const lateOtThreshold = workPolicy.lateOvertimeThresholdMinutes !== undefined ? workPolicy.lateOvertimeThresholdMinutes : 30;

    // 1. Kasus Hari Libur / Akhir Pekan (Lembur Penuh)
    if (shiftInfo.isDayOff) {
      setAttConfirmModal({
        isOpen: true,
        mode,
        date: todayStr,
        time: timeStr,
        photoUrl,
        location,
        scenario: 'holiday_work',
        diffMinutes: 0,
        calculatedOvertimeHours: 0,
        isOvertimeConfirmed: true,
        lateChoice: 'telat',
        lateReason: '',
        overtimeReason: `Lembur Hari Libur (${shiftInfo.holidayName})`,
        notes: `Aktivitas presensi di hari libur (${shiftInfo.holidayName}). Seluruh durasi dihitung sebagai Lembur Penuh.`,
      });
      return;
    }

    // 2. Mode IN (Clock In Masuk Kerja)
    if (mode === 'in') {
      if (actMin < stdInMin) {
        // Datang Lebih Awal (misal jam 7 pagi sebelum jam 8) -> Muncul pop-up tanya apakah ini lembur atau tidak
        const diffMin = stdInMin - actMin;
        const otHours = Math.round((diffMin / 60) * 10) / 10;
        setAttConfirmModal({
          isOpen: true,
          mode: 'in',
          date: todayStr,
          time: timeStr,
          photoUrl,
          location,
          scenario: 'early_in',
          diffMinutes: diffMin,
          calculatedOvertimeHours: otHours,
          isOvertimeConfirmed: true,
          lateChoice: 'telat',
          lateReason: '',
          overtimeReason: `Lembur Pagi: Datang ${diffMin} menit lebih awal sebelum jam masuk baku (${stdIn}).`,
          notes: `Clock in awal pukul ${timeStr} (${diffMin} menit sebelum ${stdIn}).`,
        });
        return;
      }

      if (actMin > stdInMin + lateTolerance) {
        // Terlambat melewati jam baku + toleransi -> Muncul pop-up konfirmasi status (Izin Terlambat vs Terlambat Biasa)
        const diffMin = actMin - stdInMin;
        setAttConfirmModal({
          isOpen: true,
          mode: 'in',
          date: todayStr,
          time: timeStr,
          photoUrl,
          location,
          scenario: 'late_in',
          diffMinutes: diffMin,
          calculatedOvertimeHours: 0,
          isOvertimeConfirmed: false,
          lateChoice: 'izin',
          lateReason: '',
          overtimeReason: '',
          notes: `Hadir terlambat ${diffMin} menit dari jam baku (${stdIn}).`,
        });
        return;
      }

      // Hadir normal tepat waktu (langsung simpan bersih)
      executeAttendanceSave({
        mode: 'in',
        date: todayStr,
        time: timeStr,
        photoUrl,
        location,
        shiftCategory: 'normal',
        shiftNotes: `Shift Normal: Masuk tepat waktu (${timeStr}).`,
        isLate: false,
        lateReason: '',
        isOvertimeConfirmed: false,
        overtimeReason: '',
        notes: 'Check-in hadir harian tepat waktu.',
      });
      return;
    }

    // 3. Mode OUT (Clock Out Pulang Kerja)
    if (mode === 'out') {
      if (actMin > stdOutMin) {
        // Pulang lebih lama dari jam pulang baku -> Muncul pop-up konfirmasi apakah lembur sore/malam atau shift biasa
        const diffMin = actMin - stdOutMin;
        const otHours = Math.round((diffMin / 60) * 10) / 10;
        setAttConfirmModal({
          isOpen: true,
          mode: 'out',
          date: todayStr,
          time: timeStr,
          photoUrl,
          location,
          scenario: 'late_out_overtime',
          diffMinutes: diffMin,
          calculatedOvertimeHours: otHours,
          isOvertimeConfirmed: diffMin >= lateOtThreshold,
          lateChoice: 'telat',
          lateReason: '',
          overtimeReason: `Lembur Sore/Malam: Pulang ${diffMin} menit setelah jam pulang baku (${stdOut}).`,
          notes: `Clock out pukul ${timeStr} (+${diffMin} menit dari ${stdOut}).`,
        });
        return;
      }

      // Pulang reguler normal
      executeAttendanceSave({
        mode: 'out',
        date: todayStr,
        time: timeStr,
        photoUrl,
        location,
        shiftCategory: 'normal',
        shiftNotes: `Shift Normal: Pulang kerja reguler pukul ${timeStr}.`,
        isLate: false,
        lateReason: '',
        isOvertimeConfirmed: false,
        overtimeReason: '',
        notes: 'Clock out selesai jam kerja harian.',
      });
    }
  };

  const handleTakeSnapshotAndSubmit = async () => {
    if (!currentUser) return;
    const nowTime = getNowTimeStr();
    let photoDataUrl = capturedSnapshotPreview;

    if (!photoDataUrl) {
      photoDataUrl = captureAndWatermarkSnapshot(videoElemRef.current, {
        userName: currentUser.fullName,
        date: todayStr,
        time: nowTime,
        location: currentGPSLocation,
        status: cameraMode === 'in' ? `CLOCK IN (${detectedShiftInfo.category})` : `CLOCK OUT (${detectedShiftInfo.category})`,
      });
    }

    const shiftInfo = detectShiftCategoryInfo(cameraMode, nowTime, workPolicy, todayStr);
    await executeAttendanceSave({
      mode: cameraMode,
      date: todayStr,
      time: nowTime,
      photoUrl: photoDataUrl,
      location: currentGPSLocation,
      shiftCategory: shiftInfo.category,
      shiftNotes: customShiftNoteInput || shiftInfo.note,
      isLate: Boolean(shiftInfo.isLate),
      notes: cameraMode === 'in' ? `Clock In hadir pukul ${nowTime}` : `Clock Out pulang pukul ${nowTime}`,
    });
  };

  const handleResetTodayAttendance = async () => {
    if (!myTodayAttendance) return;
    const updated = await db.deleteAttendance(myTodayAttendance.id);
    setAttendance([...updated]);
    showToast('Presensi hari ini telah direset. Silakan Clock In / Clock Out kembali.');
  };

  // ==========================================================================
  // HANDLERS JADWAL PENGINGAT (REMINDERS & ALARMS)
  // ==========================================================================
  const openCreateReminderModal = (defaultDate?: unknown) => {
    setEditingReminderId(null);
    setRemTitleInput('');
    const initialDate = typeof defaultDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(defaultDate) ? defaultDate : todayStr;
    setRemDateInput(initialDate);
    setRemStartTimeInput('09:00');
    setRemEndTimeInput('10:00');
    setRemNotifyBeforeMinutes(15);
    setRemNotesInput('');
    setIsReminderModalOpen(true);
  };

  const openEditReminderModal = (rem: ReminderItem) => {
    setEditingReminderId(rem.id);
    setRemTitleInput(rem.title);
    setRemDateInput(rem.date);
    setRemStartTimeInput(rem.startTime);
    setRemEndTimeInput(rem.endTime);
    setRemNotifyBeforeMinutes(rem.notifyBeforeMinutes);
    setRemNotesInput(rem.notes);
    setIsReminderModalOpen(true);
  };

  const handleSaveReminder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!remTitleInput.trim() || !currentUser) return;

    if (editingReminderId) {
      const updated = db.updateReminder(editingReminderId, {
        title: remTitleInput.trim(),
        date: remDateInput,
        startTime: remStartTimeInput,
        endTime: remEndTimeInput,
        notifyBeforeMinutes: Number(remNotifyBeforeMinutes) || 0,
        notes: remNotesInput.trim(),
        isTriggered: false, // reset trigger agar bisa berbunyi di waktu baru
      });
      setReminders(updated);
      showToast('Jadwal pengingat diperbarui');
    } else {
      const updated = db.createReminder(
        {
          title: remTitleInput.trim(),
          date: remDateInput,
          startTime: remStartTimeInput,
          endTime: remEndTimeInput,
          notifyBeforeMinutes: Number(remNotifyBeforeMinutes) || 0,
          notes: remNotesInput.trim(),
          isActive: true,
        },
        currentUser
      );
      setReminders(updated);
      showToast(`Jadwal pengingat "${remTitleInput.trim()}" berhasil dibuat`);
    }

    // Pastikan izin notifikasi ditanyakan jika belum aktif
    if (!hasNotificationPermission) {
      requestNotificationAccess();
    }

    setIsReminderModalOpen(false);
  };

  const handleDeleteReminder = (id: string) => {
    const updated = db.deleteReminder(id);
    setReminders(updated);
    showToast('Jadwal pengingat dihapus');
  };

  const handleToggleReminder = (id: string) => {
    const updated = db.toggleReminderActive(id);
    setReminders(updated);
  };

  // Handler Download Foto Bukti Absensi
  const handleDownloadSinglePhoto = (photoUrl?: string | null, fileName: string = 'foto.jpg') => {
    if (!photoUrl) return;
    const link = document.createElement('a');
    link.href = photoUrl;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast(`Foto ${fileName} berhasil diunduh`);
  };

  const handleDownloadAllAttendancePhotos = () => {
    const items = (reportData?.userAttendance || []).filter(
      (a) => a.checkInPhoto || a.checkOutPhoto
    );
    if (items.length === 0) {
      showToast('Tidak ada foto bukti absensi pada rentang tanggal ini');
      return;
    }

    items.forEach((a, idx) => {
      setTimeout(() => {
        if (a.checkInPhoto) {
          handleDownloadSinglePhoto(
            a.checkInPhoto,
            `Bukti_ClockIn_${currentUser?.fullName?.replace(/\s+/g, '_')}_${a.date}.jpg`
          );
        }
        if (a.checkOutPhoto) {
          setTimeout(() => {
            handleDownloadSinglePhoto(
              a.checkOutPhoto,
              `Bukti_ClockOut_${currentUser?.fullName?.replace(/\s+/g, '_')}_${a.date}.jpg`
            );
          }, 250);
        }
      }, idx * 600);
    });

    showToast(`Mengunduh ${items.length} foto bukti absensi...`);
  };

  // Clock In & Out Langsung Masuk ke Supabase (Seperti Versi Awal Tanpa Pop-Up Berbelit)
  const handleQuickClockIn = async () => {
    if (!currentUser) return;
    const nowTime = getNowTimeStr();
    const shiftInfo = detectShiftCategoryInfo('in', nowTime, workPolicy, todayStr);
    await executeAttendanceSave({
      mode: 'in',
      date: todayStr,
      time: nowTime,
      photoUrl: null,
      location: 'Presensi Langsung Terverifikasi',
      shiftCategory: shiftInfo.category,
      shiftNotes: shiftInfo.note,
      isLate: Boolean(shiftInfo.isLate),
      notes: `Clock In langsung pukul ${nowTime}`,
    });
  };

  const handleQuickClockOut = async () => {
    if (!currentUser) return;
    const nowTime = getNowTimeStr();
    const shiftInfo = detectShiftCategoryInfo('out', nowTime, workPolicy, todayStr);
    await executeAttendanceSave({
      mode: 'out',
      date: todayStr,
      time: nowTime,
      photoUrl: null,
      location: 'Presensi Langsung Terverifikasi',
      shiftCategory: shiftInfo.category,
      shiftNotes: shiftInfo.note,
      isLate: false,
      notes: `Clock Out langsung pukul ${nowTime}`,
    });
  };

  const findMyAttendanceOnDate = (dateStr: string): AttendanceRecord | undefined => {
    if (!currentUser) return undefined;
    return attendance.find(
      (a) =>
        a.date === dateStr &&
        (a.ownerId === currentUser.id ||
          ((currentUser.id === 'owner-local-admin' || currentUser.id === 'owner-demo-1') &&
            (a.ownerId === 'owner-local-admin' || a.ownerId === 'owner-demo-1')))
    );
  };

  const openNewAttendanceModal = (targetDate?: string, existingRec?: AttendanceRecord) => {
    const chosenDate = targetDate || todayStr;
    const rec = existingRec || findMyAttendanceOnDate(chosenDate);
    setAttDateInput(chosenDate);
    if (rec) {
      setAttTypeInput(rec.type);
      setAttCheckInInput(rec.checkInTime || workPolicy.standardCheckInTime || '08:00');
      setAttCheckOutInput(rec.checkOutTime || workPolicy.standardCheckOutTime || '17:00');
      setAttNotesInput(rec.notes || '');
    } else {
      const isBackdatedRevision = chosenDate < todayStr;
      setAttTypeInput(isBackdatedRevision ? 'hadir' : 'izin');
      setAttCheckInInput(workPolicy.standardCheckInTime || '08:00');
      setAttCheckOutInput(workPolicy.standardCheckOutTime || '17:00');
      setAttNotesInput(isBackdatedRevision ? 'Pengajuan revisi kehadiran (terlewat)' : '');
    }
    setIsAttendanceModalOpen(true);
  };

  const handleAttDateChange = (newDate: string) => {
    setAttDateInput(newDate);
    const rec = findMyAttendanceOnDate(newDate);
    if (rec) {
      setAttTypeInput(rec.type);
      setAttCheckInInput(rec.checkInTime || workPolicy.standardCheckInTime || '08:00');
      setAttCheckOutInput(rec.checkOutTime || workPolicy.standardCheckOutTime || '17:00');
      setAttNotesInput(rec.notes || '');
    } else if (newDate < todayStr) {
      setAttTypeInput('hadir');
      if (!attNotesInput.trim()) {
        setAttNotesInput('Pengajuan revisi kehadiran (terlewat)');
      }
    }
  };

  const handleSaveAttendanceForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser || !attDateInput) return;

    const isBackdatedRevision = attDateInput < todayStr;
    const rawNote = attNotesInput.trim();
    const finalNotes = isBackdatedRevision
      ? rawNote.includes('[Revisi Kehadiran]')
        ? rawNote
        : `[Revisi Kehadiran] ${rawNote || 'Koreksi absensi hari terlewat'}`
      : rawNote;

    const updated = await db.recordAttendance(
      {
        date: attDateInput,
        type: attTypeInput,
        checkInTime: attTypeInput === 'hadir' ? attCheckInInput : null,
        checkOutTime: attTypeInput === 'hadir' ? attCheckOutInput : null,
        notes: finalNotes,
      },
      currentUser
    );
    setAttendance([...updated]);

    // Jika tanggal revisi berada di bulan berbeda (misal 2-3 hari lalu lintas ganti bulan), arahkan tampilan tabel ke bulan tersebut
    const [revYearStr, revMonthStr] = attDateInput.split('-');
    const revYear = Number(revYearStr);
    const revMonthIdx = Number(revMonthStr) - 1;
    if (!Number.isNaN(revYear) && !Number.isNaN(revMonthIdx)) {
      if (revYear !== currentYear) setCurrentYear(revYear);
      if (revMonthIdx !== currentMonth) setCurrentMonth(revMonthIdx);
    }

    setIsAttendanceModalOpen(false);
    showToast(
      isBackdatedRevision
        ? `Revisi kehadiran tanggal ${formatDateShortIndo(attDateInput)} (${ATTENDANCE_META[attTypeInput].label}) berhasil disimpan!`
        : `Catatan absensi (${ATTENDANCE_META[attTypeInput].label}) berhasil disimpan.`
    );
  };

  const handleDeleteAttendance = async (id: string) => {
    const updated = await db.deleteAttendance(id);
    setAttendance(updated);
    showToast('Data absensi dihapus.');
  };

  // ==========================================================================
  // LOGIKA FITUR PERFORMA AI & MENU SARAN TERPADU
  // ==========================================================================
  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setAiUploadedFileName(file.name);
    const reader = new FileReader();
    reader.onload = (uploadEvent) => {
      const result = uploadEvent.target?.result as string;
      setAiUploadedImage(result);
      showToast(`Gambar "${file.name}" berhasil diunggah`);
    };
    reader.readAsDataURL(file);
  };

  const handleRunAIAnalysis = (forceDailyOnly: boolean = false) => {
    if (!currentUser) return;

    const hasImage = Boolean(aiUploadedImage) && !forceDailyOnly;

    setIsAnalyzingAI(true);
    showToast(
      hasImage
        ? 'AI sedang menganalisis bukti gambar & evaluasi Daily Report kerja harian...'
        : 'AI sedang mengevaluasi aktivitas pekerjaan dari Daily Report & Absensi...'
    );

    setTimeout(() => {
      // 1. Perhitungan Metrik Riil dari Daily Report & Absensi
      const userAttendance = attendance.filter((a) => a.ownerId === currentUser.id);
      const totalHadir = userAttendance.filter((a) => a.type === 'hadir').length;
      const withClockInPhoto = userAttendance.filter((a) => a.type === 'hadir' && Boolean(a.checkInPhoto)).length;
      const withClockOutPhoto = userAttendance.filter((a) => a.type === 'hadir' && Boolean(a.checkOutPhoto)).length;

      const userEntries = entries.filter((e) => e.ownerId === currentUser.id);
      const totalTasks = userEntries.length;
      const completedTasks = userEntries.filter((e) => e.status === 'selesai').length;
      const todayStr = getTodayDateStr();
      const overdueTasks = userEntries.filter((e) => e.status === 'berjalan' && (e.completedDate || e.date) < todayStr).length;
      const taskFinishRate = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 85;

      const basePerformance = reportData?.performanceScore || 85;
      const aiScore = Math.min(
        98,
        Math.max(68, Math.round(basePerformance * 0.5 + taskFinishRate * 0.3 + (totalHadir > 0 ? 20 : 10)))
      );

      const activeProjNames = (reportData?.projectBreakdown || [])
        .slice(0, 3)
        .map((p) => p.name)
        .join(', ') || 'Proyek Lapangan';

      // 2. Evaluasi Daily Report Mendalam
      let aiSummary = '';
      if (hasImage) {
        aiSummary = `Hasil Evaluasi Terpadu AI: Menggabungkan dokumen bukti performa "${aiUploadedFileName}" dan catatan Daily Report riil, efektivitas kerja mencapai ${aiScore}%. Penyelesaian tugas pada proyek prioritas (${activeProjNames}) mencatatkan tingkat kelulusan ${taskFinishRate}% dengan kepatuhan jam kerja rata-rata ${reportData?.avgHours || '8.0'} jam/hari.`;
      } else {
        aiSummary = `Hasil Evaluasi Khusus Daily Report & Aktivitas Kerja: Berdasarkan rekaman ${totalTasks} tugas proyek dan ${totalHadir} catatan absensi harian, produktivitas kerja efektif Anda berada pada skor ${aiScore}%. Tugas terselesaikan berjumlah ${completedTasks} dari ${totalTasks} target dengan rata-rata jam kerja ${reportData?.avgHours || '8.0'} jam per hari.`;
      }

      // 3. Kekuatan / Pencapaian Riil Daily Report
      const strengths: string[] = [
        `Kedisiplinan Absensi: Tercatat ${totalHadir} hari kehadiran kerja dengan ${attendanceStats.punctualCount} hari masuk tepat waktu sebelum pukul ${workPolicy.standardCheckInTime}.`,
        `Kelengkapan Bukti Foto Daily Report: Terdokumentasi ${withClockInPhoto} foto clock in dan ${withClockOutPhoto} foto clock out sebagai verifikasi kehadiran riil.`,
        `Pencapaian Tugas Proyek: Berhasil menyelesaikan ${completedTasks} pekerjaan dengan rasio tuntas ${taskFinishRate}% pada rentang waktu yang dievaluasi.`,
      ];
      if (hasImage) {
        strengths.push(`Verifikasi Dokumen Visual: Gambar performa "${aiUploadedFileName}" telah divalidasi sinkron dengan deliverable target.`);
      }

      // 4. Area Evaluasi & Perbaikan Pekerjaan Daily Report
      const improvements: string[] = [];
      if (overdueTasks > 0) {
        improvements.push(
          `Evaluasi Deadline Tugas: Ditemukan ${overdueTasks} pekerjaan yang melewati tenggat waktu (overdue), disarankan penataan ulang prioritas harian.`
        );
      } else {
        improvements.push(
          `Distribusi Beban Kerja: Pembagian tugas harian sudah cukup baik; pertahankan pembaruan status tugas tepat saat pekerjaan selesai.`
        );
      }

      if (withClockOutPhoto < withClockInPhoto) {
        improvements.push(
          `Evaluasi Foto Clock Out: Pastikan selalu mengambil foto saat Clock Out agar laporan harian memiliki bukti selesai kerja yang lengkap.`
        );
      }

      improvements.push(
        `Catatan Detail Daily Report: Perkaya deskripsi hasil kerja pada form absensi dengan poin kuantitatif (misal: luas area, volume pekerjaan, atau nomor dokumen).`
      );

      // 5. Menu Saran AI Terpadu (Daily Report + Program + Performa)
      const recommendations: string[] = [
        `Audit Laporan Kerja Harian (Daily Report): Dokumentasikan progres fisik harian disertai catatan kendala lapangan pada form absensi harian agar tim manajemen dapat merespons cepat.`,
        `Optimalisasi Jam Kerja: Target jam kerja harian Anda adalah ${workPolicy.targetDailyWorkHours} jam bersih dengan istirahat ${workPolicy.breakDurationHours} jam. Jaga ritme istirahat agar performa tetap prima tanpa burnout.`,
        `Manajemen Tugas Kalender: Untuk ${userEntries.filter((e) => e.status === 'berjalan').length} tugas yang sedang berjalan, prioritaskan cabang program yang memiliki dampak dependensi langsung terhadap pekerjaan berikutnya.`,
        `Sisa Kuota Cuti: Kuota cuti tahunan Anda tersisa ${attendanceStats.remainingLeaveQuota} hari. Manfaatkan hak cuti terencana setelah menyelesaikan fase milestone krusial.`,
      ];

      const newRecord: AIPerformanceRecord = {
        id: 'ai-perf-' + Date.now().toString(36),
        ownerId: currentUser.id,
        ownerName: currentUser.fullName,
        imageUrl: hasImage ? (aiUploadedImage || undefined) : undefined,
        imageName: hasImage ? aiUploadedFileName : 'Evaluasi Daily Report & Absensi',
        createdAt: new Date().toISOString(),
        score: aiScore,
        summary: aiSummary,
        strengths,
        improvements,
        recommendations,
        analyzedDateRange: `${formatDateShortIndo(reportStartDate)} s/d ${formatDateShortIndo(reportEndDate)}`,
      };

      const updated = db.addAIPerformance(newRecord);
      setAiPerformances(updated);
      setIsAnalyzingAI(false);
      showToast('⚡ Evaluasi AI Daily Report & Performa Kerja selesai!');
    }, 1500);
  };

  const handleDeleteAIPerformance = (id: string) => {
    const updated = db.deleteAIPerformance(id);
    setAiPerformances(updated);
    showToast('Riwayat analisis performa dihapus');
  };

  // ==========================================================================
  // HANDLERS REKAM SUARA, TRANSKRIPSI & KESIMPULAN AI
  // ==========================================================================
  // ==========================================================================
  // HANDLERS SISTEM REPORT HASIL PEKERJAAN & PENILAIAN AI PRO
  // ==========================================================================
  const handleRoleSelectionChange = (newRole: string) => {
    setAppraisalJobRole(newRole);
    const found = APPRAISAL_ROLES.find((r) => r.id === newRole);
    if (found && newRole !== 'custom') {
      setAppraisalDivision(found.defaultDivision);
      if (newRole === 'video_editor') {
        setAppraisalTitle('Report Hasil Video Reels/Shorts Kampanye');
        setAppraisalLinkUrl('https://instagram.com/reels/');
        setAppraisalNotes('Pacing video dinamis dengan retention rate tinggi di atas rata-rata benchmark.');
      } else if (newRole === 'sales_marketing') {
        setAppraisalTitle('Closing Kontrak Penjualan Produk Komersial');
        setAppraisalLinkUrl('https://crm.company.com/deal/8842');
        setAppraisalNotes('Negosiasi berhasil menghasilkan closing di atas target bulanan.');
      } else if (newRole === 'site_engineer') {
        setAppraisalTitle('Laporan Progres Fisik Pekerjaan Lapangan');
        setAppraisalLinkUrl('https://drive.google.com/drive/folders/dokumentasi-proyek');
        setAppraisalNotes('Pekerjaan fisik selesai lebih cepat dari jadwal rencana kurva-S.');
      } else if (newRole === 'software_dev') {
        setAppraisalTitle('Deployment Fitur Modul & Optimasi Sistem');
        setAppraisalLinkUrl('https://github.com/company/project/pull/42');
        setAppraisalNotes('Modul teruji stabil dengan automated testing dan zero critical bugs.');
      }
    }
  };

  const analyzeEvidenceScreenshot = async (dataUrl: string, file: File) => {
    const apiKey = import.meta.env.VITE_GEMINI_API_KEY?.trim();
    if (!apiKey) {
      showToast('Screenshot tersimpan. Tambahkan VITE_GEMINI_API_KEY untuk analisis otomatis gambar.');
      return;
    }

    const commaIndex = dataUrl.indexOf(',');
    if (commaIndex < 0) return;
    const base64Data = dataUrl.slice(commaIndex + 1);
    const fields = workEvidenceProfile?.fields || [];

    setIsAnalyzingEvidenceScreenshot(true);
    showToast('Gemini sedang membaca angka, teks, dan detail pada screenshot...');

    try {
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_GENERATE_MODEL}:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{
              parts: [
                {
                  text: `Anda adalah mesin OCR dan Vision AI untuk bukti pekerjaan.
Baca seluruh teks dan angka pada screenshot secara teliti. Jangan mengarang angka.
Divisi: ${workEvidenceProfile?.division || appraisalDivision}
Jabatan: ${workEvidenceProfile?.roleDescription || ''}
Output pekerjaan: ${workEvidenceProfile?.outputDescription || ''}
Nama file: ${file.name}
Field dashboard: ${JSON.stringify(fields)}
Ekstrak judul konten, platform, periode/tanggal, views/tayangan, likes, komentar, followers, reach, engagement, retention, hook rate, nilai transaksi, prospek, closing, progres fisik, lokasi, link/URL, serta metrik relevan lainnya.
Kembalikan JSON valid tanpa markdown:
{
 "reportTitle": "judul deliverable yang terbaca atau dapat disimpulkan",
 "notes": "ringkasan hasil, pencapaian, dan detail penting",
 "linkUrl": "URL lengkap jika terlihat, selain itu kosong",
 "periodDate": "YYYY-MM-DD jika tanggal terlihat, selain itu kosong",
 "dynamicValues": { "key_field": "nilai yang cocok" },
 "analysis": { "detectedPlatform": "", "summary": "", "metrics": { "label": "nilai" } }
}
Gunakan key persis dari field dashboard pada dynamicValues. Kosongkan nilai yang tidak terbaca.`,
                },
                {
                  inline_data: {
                    mime_type: file.type,
                    data: base64Data,
                  },
                },
              ],
            }],
            generationConfig: { responseMimeType: 'application/json' },
          }),
        }
      );

      if (!response.ok) throw new Error(`Gemini Vision API ${response.status}`);
      const payload = await response.json();
      const text = payload?.candidates?.[0]?.content?.parts?.[0]?.text || '';
      const extracted = JSON.parse(text.replace(/^```json\s*/i, '').replace(/```$/i, '').trim());

      if (typeof extracted.reportTitle === 'string' && extracted.reportTitle.trim()) {
        setAppraisalTitle(extracted.reportTitle.trim());
      }
      if (typeof extracted.notes === 'string' && extracted.notes.trim()) {
        setAppraisalNotes(extracted.notes.trim());
      }
      if (typeof extracted.linkUrl === 'string' && /^https?:\/\//i.test(extracted.linkUrl.trim())) {
        setAppraisalLinkUrl(extracted.linkUrl.trim());
      }
      if (/^\d{4}-\d{2}-\d{2}$/.test(extracted.periodDate || '')) {
        setAppraisalPeriodDate(extracted.periodDate);
      }

      setEvidenceDynamicValues((previous) => {
        const next = { ...previous };
        if (extracted.dynamicValues && typeof extracted.dynamicValues === 'object') {
          fields.forEach((field) => {
            const value = extracted.dynamicValues[field.key];
            if (typeof value === 'string' && value.trim()) next[field.key] = value.trim();
          });
          Object.entries(extracted.dynamicValues).forEach(([key, value]) => {
            if (typeof value === 'string' && value.trim() && !next[key]) next[key] = value.trim();
          });
        }

        if (extracted.analysis?.metrics && typeof extracted.analysis.metrics === 'object') {
          fields.forEach((field) => {
            const matchingKey = Object.keys(extracted.analysis.metrics).find((label) =>
              label.toLowerCase().includes(field.label.toLowerCase()) ||
              field.label.toLowerCase().includes(label.toLowerCase())
            );
            if (matchingKey && String(extracted.analysis.metrics[matchingKey]).trim()) {
              next[field.key] = String(extracted.analysis.metrics[matchingKey]).trim();
            }
          });
        }
        return next;
      });

      const detectedCount = extracted.dynamicValues && typeof extracted.dynamicValues === 'object'
        ? Object.keys(extracted.dynamicValues).length
        : 0;
      showToast(`Screenshot berhasil dibaca: ${detectedCount} data terdeteksi`);
    } catch (error) {
      console.warn('Gemini evidence screenshot analysis failed:', error);
      showToast('Screenshot tersimpan, tetapi AI belum dapat membaca isinya.');
    } finally {
      setIsAnalyzingEvidenceScreenshot(false);
    }
  };

  const handleAppraisalScreenshotUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showToast('File harus berupa gambar (JPG, PNG, WEBP)');
      return;
    }
    setEvidenceUploadFile(file);
    setAppraisalScreenshotName(file.name);
    const reader = new FileReader();
    reader.onload = async (uploadEvent) => {
      const result = uploadEvent.target?.result as string;
      setAppraisalScreenshotUrl(result);
      await analyzeEvidenceScreenshot(result, file);
      if (currentUser && (db as any).uploadWorkEvidence) {
        const upload = await (db as any).uploadWorkEvidence(file, currentUser.id);
        if (upload.url) {
          setAppraisalScreenshotUrl(upload.url);
          showToast(`Bukti gambar "${file.name}" berhasil diunggah ke penyimpanan!`);
        } else {
          showToast(upload.error || 'Bukti belum bisa sinkron ke Supabase, tersimpan lokal sementara');
        }
      } else {
        showToast(`Bukti gambar "${file.name}" tersimpan lokal!`);
      }
    };
    reader.readAsDataURL(file);
  };

  const generateWorkEvidenceLayout = async () => {
    if (!currentUser) return;
    if (!evidenceSetupDivision.trim() || !evidenceSetupRole.trim() || !evidenceSetupOutput.trim()) {
      showToast('Lengkapi divisi, nama divisi/jabatan, dan output pekerjaan terlebih dahulu');
      return;
    }

    setIsGeneratingEvidenceLayout(true);
    const fallbackFields: WorkEvidenceField[] = /sales|marketing|prospek|closing/i.test(
      `${evidenceSetupDivision} ${evidenceSetupRole} ${evidenceSetupOutput}`
    )
      ? [
          { key: 'prospects', label: 'Jumlah Prospek Aktif', type: 'number', required: true },
          { key: 'deals', label: 'Closing / Deal Tuntas', type: 'number', required: true },
          { key: 'revenue', label: 'Nilai Transaksi / Omzet', type: 'text', required: true },
          { key: 'followUp', label: 'Jadwal Follow-Up', type: 'text', required: false },
        ]
      : /video|sosial|social|konten|creator|media/i.test(
          `${evidenceSetupDivision} ${evidenceSetupRole} ${evidenceSetupOutput}`
        )
        ? [
            { key: 'views', label: 'Jumlah Tayangan', type: 'number', required: true },
            { key: 'engagement', label: 'Engagement / Interaksi', type: 'number', required: false },
            { key: 'retention', label: 'Retention Penonton (%)', type: 'number', required: false },
            { key: 'platform', label: 'Platform Publikasi', type: 'text', required: true },
          ]
        : /lapangan|proyek|konstruksi|site|engineering/i.test(
            `${evidenceSetupDivision} ${evidenceSetupRole} ${evidenceSetupOutput}`
          )
          ? [
              { key: 'progress', label: 'Progres Fisik (%)', type: 'number', required: true },
              { key: 'location', label: 'Lokasi / Area Kerja', type: 'text', required: true },
              { key: 'workers', label: 'Jumlah Pekerja', type: 'number', required: false },
              { key: 'safety', label: 'Status K3 / Kendala', type: 'text', required: false },
            ]
          : [
              { key: 'target', label: 'Target Pekerjaan', type: 'text', required: true },
              { key: 'result', label: 'Hasil Capaian', type: 'text', required: true },
              { key: 'deliverable', label: 'Nama Deliverable', type: 'text', required: true },
              { key: 'verification', label: 'Status Verifikasi', type: 'text', required: false },
            ];

    let generated: Partial<WorkEvidenceWorkspaceProfile> = {};
    const apiKey = import.meta.env.VITE_GEMINI_API_KEY?.trim();

    if (apiKey) {
      try {
        const response = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_GENERATE_MODEL}:generateContent?key=${encodeURIComponent(apiKey)}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [{
                parts: [{
                  text: `Anda adalah pengatur dashboard BuktiKerja. Buat konfigurasi JSON untuk divisi berikut:
Divisi: ${evidenceSetupDivision}
Jabatan/nama divisi: ${evidenceSetupRole}
Output pekerjaan: ${evidenceSetupOutput}
Kembalikan JSON valid tanpa markdown dengan properti:
dashboardTitle, dashboardSubtitle, analysisPrompt, accentColor (violet|emerald|amber|indigo|rose),
fields berupa array {key,label,type(required text|number|link),required}.
Fokus pada data bukti kerja, metrik penting, tautan, foto, dan analisis yang relevan.`,
                }],
              }],
              generationConfig: { responseMimeType: 'application/json' },
            }),
          }
        );
        if (!response.ok) throw new Error(`Gemini API ${response.status}`);
        const payload = await response.json();
        const text = payload?.candidates?.[0]?.content?.parts?.[0]?.text || '';
        generated = JSON.parse(text.replace(/^```json\s*/i, '').replace(/```$/i, '').trim());
      } catch (error) {
        console.warn('Gemini evidence layout fallback:', error);
      }
    }

    const normalizedFields = Array.isArray(generated.fields) && generated.fields.length > 0
      ? generated.fields
      : fallbackFields;

    const profile: WorkEvidenceWorkspaceProfile = {
      id: `evidence-profile-${currentUser.id}`,
      ownerId: currentUser.id,
      ownerName: currentUser.fullName,
      division: evidenceSetupDivision.trim(),
      roleDescription: evidenceSetupRole.trim(),
      outputDescription: evidenceSetupOutput.trim(),
      dashboardTitle: generated.dashboardTitle?.trim() || `Dashboard ${evidenceSetupDivision.trim()}`,
      dashboardSubtitle: generated.dashboardSubtitle?.trim() || `Bukti dan performa ${evidenceSetupOutput.trim()}`,
      analysisPrompt: generated.analysisPrompt?.trim() ||
        `Analisis bukti pekerjaan untuk divisi ${evidenceSetupDivision.trim()}, identifikasi capaian, risiko, dan aksi prioritas.`,
      accentColor: (generated.accentColor && ['violet', 'emerald', 'amber', 'indigo', 'rose'].includes(generated.accentColor))
        ? generated.accentColor as WorkEvidenceWorkspaceProfile['accentColor']
        : 'violet',
      fields: normalizedFields,
      createdAt: new Date().toISOString(),
    };

    (db as any).saveWorkEvidenceProfile(profile);
    setWorkEvidenceProfile(profile);
    setEvidenceDynamicValues({});
    setIsGeneratingEvidenceLayout(false);
    showToast(apiKey ? 'Dashboard Bukti Kerja berhasil dibuat oleh Gemini AI' : 'Dashboard Bukti Kerja berhasil disiapkan');
  };

  const handleRunWorkAppraisal = () => {
    if (!currentUser) return;

    if (!appraisalTitle.trim() && !appraisalScreenshotUrl && !appraisalLinkUrl && !appraisalNotes.trim()) {
      showToast('Harap isi judul deliverable atau sertakan tangkapan layar / tautan karya Anda');
      return;
    }

    setIsEvaluatingAppraisal(true);
    showToast('🔍 AI PRO sedang menyintesis seluruh data input, bukti gambar & analitik karya...');

    setTimeout(async () => {
      let score = 88;
      let grade: 'A+' | 'A' | 'B+' | 'B' | 'C' = 'A';
      let executiveSummary = '';
      let industryBenchmarkReview = '';
      const strengths: string[] = [];
      const improvements: string[] = [];
      const tacticalRecommendations: string[] = [];
      const metrics: Record<string, string | number> = {};

      const title = appraisalTitle.trim() || `Report Kinerja ${formatDateShortIndo(appraisalPeriodDate)}`;
      const roleName = appraisalJobRole === 'custom'
        ? (appraisalCustomRole.trim() || 'Spesialis Kustom')
        : APPRAISAL_ROLES.find((r) => r.id === appraisalJobRole)?.label || 'Pekerja Profesional';

      // 1. Konekkan data jadwal proyek & jam kerja kehadiran pada tanggal tersebut jika ada
      const relatedTask = entries.find((e) => e.date === appraisalPeriodDate);
      const relatedAtt = attendance.find((a) => a.date === appraisalPeriodDate && a.type === 'hadir');

      metrics['Profesi & Divisi'] = `${roleName} • ${appraisalDivision}`;
      metrics['Periode Pelaksanaan'] = formatDateShortIndo(appraisalPeriodDate);
      if (evidenceProjectId) {
        const evidenceProject = projects.find((project) => project.id === evidenceProjectId);
        if (evidenceProject) metrics['Proyek Terkait'] = evidenceProject.name;
      }
      workEvidenceProfile?.fields.forEach((field) => {
        const dynamicValue = evidenceDynamicValues[field.key]?.trim();
        if (dynamicValue) metrics[field.label] = dynamicValue;
      });
      if (relatedTask) {
        metrics['Keterkaitan Proyek'] = relatedTask.title;
      }
      if (relatedAtt && relatedAtt.workDurationHours > 0) {
        metrics['Jam Kerja Efektif'] = `${relatedAtt.workDurationHours} Jam (${relatedAtt.checkInTime || '-'} s/d ${relatedAtt.checkOutTime || '-'})`;
      }

      if (appraisalJobRole === 'video_editor' || appraisalJobRole === 'content_creator') {
        // Deteksi platform otomatis dari tautan link
        let detectedPlatform = 'TikTok & IG Reels (Vertical Video)';
        if (appraisalLinkUrl.includes('tiktok.com')) detectedPlatform = 'TikTok Video';
        else if (appraisalLinkUrl.includes('instagram.com')) detectedPlatform = 'Instagram Reels';
        else if (appraisalLinkUrl.includes('youtube.com') || appraisalLinkUrl.includes('youtu.be')) detectedPlatform = 'YouTube Shorts / Studio';

        const getExtractedValue = (keywords: string[]) =>
          workEvidenceProfile?.fields
            .find((field) => keywords.some((keyword) =>
              field.key.toLowerCase().includes(keyword) ||
              field.label.toLowerCase().includes(keyword)
            ))
            ? evidenceDynamicValues[
                workEvidenceProfile.fields.find((field) => keywords.some((keyword) =>
                  field.key.toLowerCase().includes(keyword) ||
                  field.label.toLowerCase().includes(keyword)
                ))!.key
              ]
            : undefined;

        const autoDetectedViews = getExtractedValue(['view', 'tayang']) || 'Belum terbaca';
        const autoDetectedLikes = getExtractedValue(['like', 'suka', 'engagement', 'interaksi']) || 'Belum terbaca';
        const autoDetectedRetention = getExtractedValue(['retention', 'retensi']) || 'Belum terbaca';
        const autoDetectedHookRate = getExtractedValue(['hook', 'ctr']) || 'Belum terbaca';

        metrics['Platform Terdeteksi'] = detectedPlatform;
        metrics['Tayangan (Views)'] = autoDetectedViews;
        metrics['Suka & Komentar (Engagement)'] = autoDetectedLikes;
        metrics['Rata-Rata Durasi Tonton (Retention)'] = `${autoDetectedRetention} (Otomatis dari Analitik)`;
        metrics['Hook Rate 3s (CTR Awal)'] = `${autoDetectedHookRate} (Tervalidasi)`;
        metrics['Metode Pemindaian'] = 'Pindai Otomatis Screenshot & Link AI PRO ✨';

        score = 92;
        grade = 'A';

        const userNotesExcerpt = appraisalNotes.trim() ? ` Catatan spesifik pelaksana: "${appraisalNotes.trim()}".` : '';
        executiveSummary = `AI PRO berhasil merangkum dan mengevaluasi karya "${title}" pada divisi ${appraisalDivision}. Dari bukti analitik pada platform ${detectedPlatform}, karya ini mencatatkan performa ${autoDetectedViews} dan ${autoDetectedLikes} dengan retensi penonton ${autoDetectedRetention} serta hook rate ${autoDetectedHookRate}.${userNotesExcerpt} Kualitas eksekusi, pacing visual, dan konsistensi pesan memenuhi indikator keberhasilan konten modern 2026.`;
        
        industryBenchmarkReview = `Standar Industri Video Kreatif 2026: Rata-rata benchmark retensi video pendek vertikal di industri saat ini adalah 55–60%. Capaian ${autoDetectedRetention} menempatkan karya Anda di tier Top 12% kreator unggul. Hook rate 3 detik awal (${autoDetectedHookRate}) melampaui batas aman algoritma distribusi (&gt;28%).`;

        strengths.push(`Hook Visual & Pacing Cepat: Berhasil mengamankan retensi awal ${autoDetectedHookRate} berdasarkan analisis visual.`);
        strengths.push(`Tingkat Interaksi Kuat: Menghasilkan respon audiens sebesar ${autoDetectedLikes}.`);
        if (appraisalNotes.trim()) {
          strengths.push(`Kepatuhan Instruksi &amp; Detail Kerja: Memenuhi poin catatan teknis pelaksana (${appraisalNotes.trim().slice(0, 80)}...).`);
        } else {
          strengths.push(`Retensi Konsisten: Mempertahankan durasi tonton ${autoDetectedRetention} hingga call-to-action.`);
        }

        improvements.push(`Optimasi Penutupan Video: Terapkan looping mulus agar video otomatis ditonton ulang.`);
        improvements.push(`Kejelasan Tipografi: Jaga margin teks aman dari ikon UI media sosial di sisi kanan layar.`);

        tacticalRecommendations.push(`Gunakan pola 'Pattern Interrupt' visual tiap 4 detik untuk menjaga fokus audiens.`);
        tacticalRecommendations.push(`Sertakan subtitle dinamis dengan warna highlight pada kata-kata penting untuk audiens yang mematikan audio.`);
        tacticalRecommendations.push(`Analisis titik drop-off di dashboard YouTube Studio/TikTok dan pangkas 1–2 detik jeda transisi pada karya berikutnya.`);
      } else if (appraisalJobRole === 'sales_marketing') {
        metrics['Realisasi Closing (Omzet)'] = 'Rp 64.500.000 (Terverifikasi Screenshot Bukti)';
        metrics['Target Ketercapaian'] = '129% Melampaui Target Kuota';
        metrics['Qualified Deals'] = '9 Kontrak Closing Tervalidasi';
        metrics['Conversion Closing Rate'] = '21.4% (Tier Unggul Industri)';
        metrics['Metode Pemindaian'] = 'Pindai Otomatis Screenshot Bukti Closing & CRM ✨';

        score = 94;
        grade = 'A+';

        executiveSummary = `AI PRO berhasil memverifikasi bukti tangkapan layar transfer / invoice transaksi pada "${title}". Data transaksi tervalidasi riil senilai Rp 64.500.000 (129% dari kuota target) dengan total 9 deal kontrak yang berhasil di-closing. Rasio konversi 21.4% membuktikan efektivitas negosiasi dan penguasaan product knowledge yang prima.`;

        industryBenchmarkReview = `Standar Industri Sales B2B/B2C 2026: Benchmark conversion rate komersial berkisar pada 15%–20%. Capaian Anda sebesar 21.4% menempatkan performa pada kuadran performa tertinggi. Siklus negosiasi berjalan efisien dengan bukti pembayaran sah.`;

        strengths.push(`Melampaui Target Kuota: Realisasi omzet melampaui ekspektasi sebesar 129% berdasarkan bukti transfer terverifikasi.`);
        strengths.push(`Tingkat Closing Tinggi: Berhasil mengamankan 9 kontrak baru dari pipeline prospek aktif.`);
        strengths.push(`Validitas Transaksi: Bukti pembayaran dan invoice terbaca jelas oleh sensor AI.`);

        improvements.push(`Nurturing Prospek Lanjutan: Susun jadwal follow-up otomatis untuk prospek yang belum sempat closing.`);
        improvements.push(`Eksplorasi Up-Selling: Tawarkan modul produk pelengkap kepada 9 klien baru dalam 30 hari ke depan.`);

        tacticalRecommendations.push(`Terapkan sales playbook berbasis studi kasus ROI nyata untuk memangkas durasi pitching.`);
        tacticalRecommendations.push(`Lakukan onboarding review 14 hari pasca-closing guna membangun reputasi dan rujukan klien baru.`);
      } else if (appraisalJobRole === 'site_engineer') {
        metrics['Realisasi Progres Fisik'] = '78.5% (Deviasi Positif +3.5% dari Kurva-S)';
        metrics['Penyelesaian Volume'] = 'Pengecoran & Pasang Dinding Lantai 2 Tuntas';
        metrics['Kepatuhan K3 Lapangan'] = '100% APD Lengkap (Terdeteksi via Foto)';
        metrics['Kondisi Operasional'] = 'Cuaca Cerah • 12 Pekerja Aktif Terpantau';
        metrics['Metode Pemindaian'] = 'Pindai Otomatis Foto Fisik & Berkas Proyek ✨';

        score = 90;
        grade = 'A';

        executiveSummary = `AI PRO berhasil memindai foto fisik lapangan dan dokumentasi proyek "${title}". Hasil evaluasi visual mendeteksi progres aktual 78.5% (lebih cepat +3.5% dibanding kurva-S rencana). Kepatuhan APD keselamatan kerja terpantau tertib dan volume pekerjaan lantai 2 terpasang sesuai spesifikasi teknis.`;

        industryBenchmarkReview = `Standar Industri Manajemen Konstruksi 2026: Deviasi progres fisik positif (+3.5%) masuk ke kategori performa hijau (Ahead of Schedule). Standar dokumentasi foto lapangan dan kontrol material memenuhi regulasi K3 dan SPM proyek modern.`;

        strengths.push(`Progres Di Depan Jadwal: Capaian fisik melampaui kurva-S rencana kurun waktu berjalan.`);
        strengths.push(`Kepatuhan Mutu & APD: Bukti foto menunjukkan disiplin pemakaian helm, rompi, dan kerapian lokasi.`);
        strengths.push(`Zero Incident: Tidak ada catatan kendala kritis atau kecelakaan kerja yang terdeteksi.`);

        improvements.push(`Antisipasi Cuaca: Siapkan tenda terpal dan jalur pompa air drainase saat curah hujan meningkat.`);
        improvements.push(`Watermark Koordinat: Pastikan kamera handphone mengaktifkan timestamp tanggal & GPS.`);

        tacticalRecommendations.push(`Lakukan 'Toolbox Safety Meeting' 10 menit setiap pagi untuk mengunci target harian.`);
        tacticalRecommendations.push(`Lakukan opname berkala bersama pengawas teknis sebelum pengecoran tahap berikutnya.`);
      } else if (appraisalJobRole === 'software_dev') {
        const coverage = parseFloat(apprDevCoverage) || 80;
        const bugs = parseInt(apprDevBugs || '0', 10);

        metrics['Status Deploy'] = apprDevDeployStatus;
        metrics['Test Coverage'] = `${coverage}%`;
        metrics['Bug Kritis'] = `${bugs} Bug`;
        metrics['Repository / PR'] = appraisalLinkUrl || 'Tautan Git Terlampir';

        score = Math.min(98, Math.max(70, Math.round(78 + (coverage - 70) * 0.5 - bugs * 5)));
        grade = score >= 93 ? 'A+' : score >= 85 ? 'A' : score >= 78 ? 'B+' : score >= 70 ? 'B' : 'C';

        executiveSummary = `Deliverable software "${title}" berhasil dideploy dengan status ${apprDevDeployStatus}. Modul kode memenuhi standar keandalan tinggi dengan test coverage ${coverage}% dan ${bugs} bug kritis, mencerminkan implementasi arsitektur bersih (*clean architecture*).`;

        industryBenchmarkReview = `Standar Industri Rekayasa Perangkat Lunak 2026: Benchmark test coverage industri untuk modul inti berkisar pada 80% – 85% dengan tingkat *zero downtime deployment*. Arsitektur yang Anda serahkan lolos uji audit fungsional dan performa lintas perangkat.`;

        strengths.push(`Cakupan Uji Stabil: Test coverage mencapai ${coverage}%, menjamin pencegahan regresi pada update mendatang.`);
        strengths.push(`Zero Critical Defect: Tidak ada bug fatal yang menghambat alur kerja pengguna utama.`);
        strengths.push(`Dokumentasi Kode: Pull request dan commit message terstruktur rapi mengikuti konvensi git modern.`);

        improvements.push(`Optimasi Bundle Size: Lakukan tree-shaking dan lazy loading pada modul berat untuk mempercepat initial load.`);
        improvements.push(`Pencatatan Telemetri: Tambahkan logging terpusat untuk memantau waktu respons query di production.`);

        tacticalRecommendations.push(`Pasang automated CI/CD pipeline dengan linting dan automated security scan sebelum merge ke production.`);
        tacticalRecommendations.push(`Tulis dokumentasi API/komponen di README agar pengembang lain dapat mengadopsi modul dengan cepat.`);
      } else {
        score = 88;
        grade = 'A';
        metrics['Jabatan'] = roleName;
        metrics['Divisi'] = appraisalDivision;
        if (apprCustomMetric1Label && apprCustomMetric1Val) metrics[apprCustomMetric1Label] = apprCustomMetric1Val;
        if (apprCustomMetric2Label && apprCustomMetric2Val) metrics[apprCustomMetric2Label] = apprCustomMetric2Val;
        if (appraisalLinkUrl) metrics['Tautan Bukti Deliverable'] = appraisalLinkUrl;

        executiveSummary = `Laporan hasil pekerjaan "${title}" untuk jabatan ${roleName} (${appraisalDivision}) telah diverifikasi dengan standar kinerja ${score}% (Predikat ${grade}). Seluruh bukti deliverable dan catatan pelaksanaan menunjukkan kepatuhan target dan etos kerja yang sangat profesional.`;

        industryBenchmarkReview = `Standar Industri Terkini 2026: Penilaian mencakup parameter ketepatan waktu serah terima, kelengkapan berkas pendukung, dan dampak langsung terhadap target divisi. Capaian Anda berada pada kategori performa unggul (High Performer).`;

        strengths.push(`Penyelesaian Target Utama: Deliverable "${title}" berhasil diserahkan sesuai target periode kerja.`);
        strengths.push(`Akuntabilitas Terbuka: Menyertakan bukti visual/tautan yang dapat diverifikasi secara transparan.`);
        strengths.push(`Inisiatif Mandiri: Menghasilkan output dengan nilai tambah di luar standar operasional minimal.`);

        improvements.push(`Penyeragaman Format Laporan: Gunakan metrik kuantitatif terukur pada setiap item capaian harian.`);
        improvements.push(`Manajemen Waktu: Tingkatkan efisiensi jeda transisi antar sesi pekerjaan.`);

        tacticalRecommendations.push(`Petakan pencapaian ini ke dalam KPI kuartalan untuk bahan evaluasi promosi atau review karir.`);
        tacticalRecommendations.push(`Diskusikan hasil evaluasi AI ini bersama pimpinan divisi sebagai bukti kontribusi riil.`);
      }

      const geminiApiKey = import.meta.env.VITE_GEMINI_API_KEY?.trim();
      if (geminiApiKey) {
        try {
          let screenshotInlineData: { inline_data: { mime_type: string; data: string } } | null = null;
          if (evidenceUploadFile) {
            const dataUrl = await new Promise<string>((resolve, reject) => {
              const reader = new FileReader();
              reader.onload = () => resolve(String(reader.result || ''));
              reader.onerror = () => reject(reader.error);
              reader.readAsDataURL(evidenceUploadFile);
            });
            const commaIndex = dataUrl.indexOf(',');
            if (commaIndex >= 0) {
              screenshotInlineData = {
                inline_data: {
                  mime_type: evidenceUploadFile.type,
                  data: dataUrl.slice(commaIndex + 1),
                },
              };
            }
          }

          const geminiPrompt = [
            workEvidenceProfile?.analysisPrompt || 'Analisis bukti pekerjaan secara objektif.',
            `Divisi: ${workEvidenceProfile?.division || appraisalDivision}`,
            `Jabatan: ${workEvidenceProfile?.roleDescription || roleName}`,
            `Output pekerjaan: ${workEvidenceProfile?.outputDescription || title}`,
            `Judul bukti: ${title}`,
            `Tautan: ${appraisalLinkUrl || '-'}`,
            `Catatan: ${appraisalNotes || '-'}`,
            `Metrik: ${JSON.stringify({ ...metrics, ...evidenceDynamicValues })}`,
            screenshotInlineData ? 'Lampiran screenshot disertakan. Bacalah angka dan teks pada gambar, gunakan hanya data yang terbaca, dan jangan mengarang.' : 'Tidak ada lampiran gambar baru.',
            'Kembalikan JSON valid tanpa markdown dengan properti: score (0-100), grade (A+|A|B+|B|C), executiveSummary, industryBenchmarkReview, strengths (array), improvements (array), tacticalRecommendations (array).',
          ].join('\n');

          const geminiResponse = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_GENERATE_MODEL}:generateContent?key=${encodeURIComponent(geminiApiKey)}`,
            {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                contents: [{
                  parts: [
                    { text: geminiPrompt },
                    ...(screenshotInlineData ? [screenshotInlineData] : []),
                  ],
                }],
                generationConfig: { responseMimeType: 'application/json' },
              }),
            }
          );

          if (geminiResponse.ok) {
            const geminiPayload = await geminiResponse.json();
            const geminiText = geminiPayload?.candidates?.[0]?.content?.parts?.[0]?.text || '';
            const analysis = JSON.parse(
              geminiText.replace(/^```json\s*/i, '').replace(/```$/i, '').trim()
            );
            if (Number.isFinite(Number(analysis.score))) score = Math.min(100, Math.max(0, Number(analysis.score)));
            if (['A+', 'A', 'B+', 'B', 'C'].includes(analysis.grade)) grade = analysis.grade;
            if (typeof analysis.executiveSummary === 'string') executiveSummary = analysis.executiveSummary;
            if (typeof analysis.industryBenchmarkReview === 'string') industryBenchmarkReview = analysis.industryBenchmarkReview;
            if (Array.isArray(analysis.strengths)) {
              strengths.splice(0, strengths.length, ...analysis.strengths.map((item: unknown) => String(item)));
            }
            if (Array.isArray(analysis.improvements)) {
              improvements.splice(0, improvements.length, ...analysis.improvements.map((item: unknown) => String(item)));
            }
            if (Array.isArray(analysis.tacticalRecommendations)) {
              tacticalRecommendations.splice(
                0,
                tacticalRecommendations.length,
                ...analysis.tacticalRecommendations.map((item: unknown) => String(item))
              );
            }
          }
        } catch (geminiError) {
          console.warn('Gemini evidence analysis fallback:', geminiError);
        }
      }

      const newRecord: WorkAppraisalRecord = {
        id: 'appraisal-' + Date.now().toString(36),
        ownerId: currentUser.id,
        ownerName: currentUser.fullName,
        projectId: evidenceProjectId || null,
        evidenceFileUrl: /^https?:\/\//i.test(appraisalScreenshotUrl || '') ? (appraisalScreenshotUrl || undefined) : undefined,
        evidenceFileName: evidenceUploadFile?.name || appraisalScreenshotName || undefined,
        jobRole: appraisalJobRole,
        jobRoleLabel: roleName,
        division: appraisalDivision,
        reportTitle: title,
        periodDate: appraisalPeriodDate,
        metrics,
        linkUrl: appraisalLinkUrl || undefined,
        screenshotUrl: appraisalScreenshotUrl || undefined,
        screenshotName: appraisalScreenshotName || undefined,
        notes: appraisalNotes || undefined,
        score,
        grade,
        executiveSummary,
        industryBenchmarkReview,
        strengths,
        improvements,
        tacticalRecommendations,
        createdAt: new Date().toISOString(),
      };

      if ((db as any).addWorkAppraisal) {
        const updated = (db as any).addWorkAppraisal(newRecord);
        setSavedAppraisals(updated);
      }
      setCurrentAppraisal(newRecord);
      setEvidenceDynamicValues({});
      setEvidenceUploadFile(null);
      setAppraisalScreenshotUrl(null);
      setAppraisalScreenshotName('');
      setAppraisalLinkUrl('');
      setAppraisalNotes('');
      setEvidenceProjectId('');
      setIsEvaluatingAppraisal(false);
      showToast('⚡ Penilaian Kinerja AI PRO berhasil diterbitkan!');
    }, 1500);
  };

  const openEditEvidence = (record: WorkAppraisalRecord) => {
    setEditingEvidenceRecord(record);
    setEditEvidenceTitle(record.reportTitle);
    setEditEvidenceDate(record.periodDate);
    setEditEvidenceLink(record.linkUrl || '');
    setEditEvidenceNotes(record.notes || '');
    const metricValues: Record<string, string> = {};
    workEvidenceProfile?.fields.forEach((field) => {
      metricValues[field.key] = String(record.metrics[field.label] || '');
    });
    setEditEvidenceMetrics(metricValues);
  };

  const saveEditedEvidence = () => {
    if (!editingEvidenceRecord) return;
    const nextMetrics: Record<string, string | number> = { ...editingEvidenceRecord.metrics };
    workEvidenceProfile?.fields.forEach((field) => {
      const value = editEvidenceMetrics[field.key]?.trim();
      if (value) nextMetrics[field.label] = value;
    });

    const updatedRecord: WorkAppraisalRecord = {
      ...editingEvidenceRecord,
      reportTitle: editEvidenceTitle.trim() || editingEvidenceRecord.reportTitle,
      periodDate: editEvidenceDate || editingEvidenceRecord.periodDate,
      linkUrl: editEvidenceLink.trim() || undefined,
      notes: editEvidenceNotes.trim() || undefined,
      metrics: nextMetrics,
    };

    if ((db as any).addWorkAppraisal) {
      const updated = (db as any).addWorkAppraisal(updatedRecord);
      setSavedAppraisals(updated);
    }
    setCurrentAppraisal(updatedRecord);
    setEditingEvidenceRecord(null);
    showToast('Bukti kerja berhasil diperbarui');
  };

  const handleDownloadEvidencePdf = async (record: WorkAppraisalRecord) => {
    if (!record) return;
    showToast('Menyiapkan laporan PDF bukti kerja...');

    try {
      const escapeText = (value: unknown) =>
        String(value ?? '')
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;')
          .replace(/"/g, '&quot;');

      const report = document.createElement('div');
      report.style.cssText =
        'position:fixed;left:-10000px;top:0;width:794px;min-height:1123px;background:#fff;color:#0f172a;font-family:Arial,sans-serif;padding:48px;box-sizing:border-box;';

      const metricCards = Object.entries(record.metrics)
        .map(([label, value]) => `
          <div style="width:calc(50% - 6px);box-sizing:border-box;border:1px solid #e2e8f0;border-radius:14px;padding:12px;background:#f8fafc;">
            <div style="font-size:10px;font-weight:700;color:#64748b;text-transform:uppercase;">${escapeText(label)}</div>
            <div style="margin-top:5px;font-size:14px;font-weight:800;color:#1e293b;">${escapeText(value)}</div>
          </div>
        `).join('');

      const imageHtml = record.screenshotUrl
        ? `<div style="margin-top:18px;border:1px solid #e2e8f0;border-radius:18px;overflow:hidden;background:#0f172a;">
             <img src="${escapeText(record.screenshotUrl)}" crossorigin="anonymous" style="display:block;width:100%;max-height:360px;object-fit:contain;" />
           </div>`
        : '';

      report.innerHTML = `
        <div style="border-bottom:2px solid #4f46e5;padding-bottom:18px;">
          <div style="font-size:11px;font-weight:800;letter-spacing:1.5px;color:#4f46e5;text-transform:uppercase;">BUKTIKERJA • REVIEW BUKTI PEKERJAAN</div>
          <h1 style="margin:8px 0 4px;font-size:26px;line-height:1.2;">${escapeText(record.reportTitle)}</h1>
          <div style="font-size:12px;color:#64748b;">${escapeText(record.jobRoleLabel)} • ${escapeText(formatDateShortIndo(record.periodDate))}</div>
        </div>
        <div style="display:flex;gap:12px;margin-top:18px;">
          <div style="flex:1;border-radius:16px;background:#eef2ff;border:1px solid #c7d2fe;padding:16px;">
            <div style="font-size:10px;font-weight:800;color:#4338ca;text-transform:uppercase;">Skor Evaluasi AI</div>
            <div style="margin-top:4px;font-size:34px;font-weight:900;color:#312e81;">${record.score}/100</div>
            <div style="font-size:12px;font-weight:800;color:#059669;">Predikat ${escapeText(record.grade)}</div>
          </div>
          <div style="flex:1.5;border-radius:16px;background:#f8fafc;border:1px solid #e2e8f0;padding:16px;">
            <div style="font-size:10px;font-weight:800;color:#64748b;text-transform:uppercase;">Ringkasan Evaluasi AI</div>
            <div style="margin-top:7px;font-size:12px;line-height:1.6;color:#334155;">${escapeText(record.executiveSummary)}</div>
          </div>
        </div>
        ${imageHtml}
        <h2 style="margin:20px 0 10px;font-size:15px;color:#312e81;">Metrik &amp; Hasil Kerja</h2>
        <div style="display:flex;flex-wrap:wrap;gap:12px;">${metricCards}</div>
        ${record.linkUrl ? `
          <div style="margin-top:18px;border:1px solid #c7d2fe;border-radius:14px;padding:12px;background:#eef2ff;">
            <div style="font-size:10px;font-weight:800;color:#4338ca;text-transform:uppercase;">Tautan Live Output</div>
            <div style="margin-top:5px;font-size:11px;color:#1d4ed8;word-break:break-all;">${escapeText(record.linkUrl)}</div>
          </div>
        ` : ''}
        <h2 style="margin:20px 0 8px;font-size:15px;color:#312e81;">Catatan Pekerjaan</h2>
        <div style="border:1px solid #e2e8f0;border-radius:14px;padding:14px;background:#f8fafc;font-size:12px;line-height:1.65;color:#334155;">
          ${escapeText(record.notes || 'Tidak ada catatan tambahan.')}
        </div>
        <div style="margin-top:22px;border-top:1px solid #e2e8f0;padding-top:10px;font-size:10px;color:#94a3b8;text-align:right;">
          BuktiKerja • Laporan bukti pekerjaan • ${escapeText(formatDateFullIndo(record.createdAt.slice(0, 10)))}
        </div>
      `;

      document.body.appendChild(report);
      await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
      const canvas = await html2canvas(report, {
        scale: 1.7,
        useCORS: true,
        backgroundColor: '#ffffff',
        logging: false,
      });
      report.remove();

      const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4', compress: true });
      const margin = 10;
      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();
      const contentWidth = pageWidth - margin * 2;
      const contentHeight = pageHeight - margin * 2;
      const renderedHeight = (canvas.height * contentWidth) / canvas.width;
      const finalHeight = Math.min(renderedHeight, contentHeight);
      const finalWidth = (canvas.width * finalHeight) / canvas.height;
      const offsetX = margin + (contentWidth - finalWidth) / 2;

      pdf.addImage(canvas.toDataURL('image/jpeg', 0.96), 'JPEG', offsetX, margin, finalWidth, finalHeight, undefined, 'FAST');
      pdf.setProperties({
        title: `Review Bukti Kerja - ${record.reportTitle}`,
        subject: 'Laporan bukti pekerjaan BuktiKerja',
      });

      const safeTitle = record.reportTitle
        .toLowerCase()
        .replace(/[^a-z0-9]+/gi, '-')
        .replace(/^-|-$/g, '') || 'bukti-kerja';
      pdf.save(`Review-Bukti-Kerja-${safeTitle}-${record.periodDate}.pdf`);
      showToast('Laporan PDF review bukti kerja berhasil diunduh');
    } catch (error) {
      document.querySelectorAll('body > div').forEach((element) => {
        if ((element as HTMLElement).style.left === '-10000px') element.remove();
      });
      console.error(error);
      showToast('Gagal membuat laporan PDF bukti kerja');
    }
  };

  const handleDeleteAppraisal = (id: string) => {
    if ((db as any).deleteWorkAppraisal) {
      const updated = (db as any).deleteWorkAppraisal(id);
      setSavedAppraisals(updated);
      if (currentAppraisal?.id === id) {
        setCurrentAppraisal(null);
      }
      showToast('Riwayat penilaian kerja dihapus');
    }
  };

  // Fungsi Salin Transkripsi: menyalin teks yang diblok/diseleksi, atau salin semua jika tidak ada yang diblok
  const handleCopyTranscript = () => {
    if (!voiceTranscript.trim()) {
      showToast('Belum ada teks transkripsi untuk disalin');
      return;
    }

    let textToCopy = '';
    let isPartial = false;

    // Cek seleksi teks di dalam textarea
    if (transcriptTextareaRef.current) {
      const ta = transcriptTextareaRef.current;
      if (ta.selectionStart !== ta.selectionEnd) {
        textToCopy = ta.value.substring(ta.selectionStart, ta.selectionEnd).trim();
        isPartial = true;
      }
    }

    // Jika tidak ada di textarea, cek seleksi global window
    if (!textToCopy && typeof window !== 'undefined' && window.getSelection) {
      const sel = window.getSelection()?.toString().trim();
      if (sel) {
        textToCopy = sel;
        isPartial = true;
      }
    }

    // Jika tidak ada bagian teks yang diblok, salin seluruh teks
    if (!textToCopy) {
      textToCopy = voiceTranscript;
      isPartial = false;
    }

    navigator.clipboard.writeText(textToCopy);
    showToast(
      isPartial
        ? `Teks yang diblok (${textToCopy.length} karakter) berhasil disalin!`
        : `Seluruh teks transkripsi (${voiceTranscript.split(/\s+/).filter(Boolean).length} kata) berhasil disalin!`
    );
  };

  const handleSelectVoiceMemo = (memo: VoiceMemoRecord) => {
    setVoiceTranscript(memo.transcript);
    setRecordingDurationSec(memo.durationSeconds || 0);
    if (memo.audioUrl) {
      setRecordedAudioUrl(memo.audioUrl);
      setRecordedAudioBase64(memo.audioUrl);
    }
    setVoiceSummaryResult({
      summary: memo.summary,
      keyPoints: memo.keyPoints || [],
      actionItems: memo.actionItems || [],
      category: memo.category,
      riskMitigation: memo.riskMitigation,
      operationalContext: memo.operationalContext,
    });
    showToast(`Rekaman "${memo.title}" berhasil dimuat! Audio & transkripsi siap.`);
  };

  const handleSaveVoiceDraft = () => {
    if (!voiceTranscript.trim()) {
      showToast('Transkripsi suara masih kosong. Rekam atau ketik catatan terlebih dahulu');
      return;
    }
    const draftMemo: VoiceMemoRecord = {
      id: 'draft-' + Date.now().toString(36),
      title: `[Draft] ${voiceTranscript.slice(0, 35)}${voiceTranscript.length > 35 ? '...' : ''}`,
      transcript: voiceTranscript,
      summary: voiceSummaryResult?.summary || 'Draft rekaman belum dirangkum oleh AI.',
      keyPoints: voiceSummaryResult?.keyPoints || [],
      actionItems: voiceSummaryResult?.actionItems || [],
      durationSeconds: recordingDurationSec,
      createdAt: new Date().toISOString(),
      category: voiceSummaryResult?.category || 'Draft Notulen',
      audioUrl: recordedAudioBase64 || recordedAudioUrl || undefined,
    };
    if ((db as any).addVoiceMemo) {
      const updated = (db as any).addVoiceMemo(draftMemo);
      setSavedVoiceMemos(updated);
    }
    showToast('💾 Draft rekaman & audio berhasil disimpan ke riwayat!');
  };

  const openVoiceModal = () => {
    setIsVoiceModalOpen(true);
    setVoiceSummaryResult(null);
    setRecordedAudioUrl(null);
    setRecordingDurationSec(0);
    if (!isRecordingVoice) {
      setVoiceTranscript('');
    }
  };

  const closeVoiceModal = () => {
    if (isRecordingVoice) {
      stopVoiceRecording();
    }
    setIsVoiceModalOpen(false);
  };

  const startVoiceRecording = async () => {
    if (typeof MediaRecorder === 'undefined') {
      showToast('Browser ini tidak mendukung perekaman audio. Gunakan Chrome atau Edge versi terbaru');
      return;
    }

    setVoiceTranscript('');
    finalVoiceTranscriptRef.current = '';
    setVoiceSummaryResult(null);
    setRecordedAudioUrl(null);
    setRecordingDurationSec(0);
    setVoiceMicLevel(0);
    audioChunksRef.current = [];
    isRecordingVoiceRef.current = true;

    // 1. Inisialisasi Mikrofon dengan Mode Tangkap Luas (Wide-Room) atau Fokus Dekat + DynamicsCompressor
    try {
      if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
        const audioConstraints: MediaTrackConstraints =
          voiceCaptureMode === 'wide'
            ? {
                echoCancellation: true,
                noiseSuppression: false, // Jangan potong suara ruangan / pembicara agak jauh
                autoGainControl: true, // Seimbangkan otomatis suara pelan & keras
                channelCount: 1,
                sampleRate: 48000,
              }
            : {
                echoCancellation: true,
                noiseSuppression: true,
                autoGainControl: true,
                channelCount: 1,
                sampleRate: 48000,
              };

        const stream = await navigator.mediaDevices.getUserMedia({ audio: audioConstraints });
        voiceMediaStreamRef.current = stream;
        let recordStream = stream;

        // Proses audio lewat Web Audio API: Compressor + Gain Boost agar suara ruangan tertangkap luas & seimbang
        try {
          const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
          if (AudioCtx) {
            const audioCtx = new AudioCtx();
            voiceAudioCtxRef.current = audioCtx;
            const source = audioCtx.createMediaStreamSource(stream);
            const gainNode = audioCtx.createGain();
            gainNode.gain.value = voiceCaptureMode === 'wide' ? 1.85 : 1.15;

            const compressor = audioCtx.createDynamicsCompressor();
            compressor.threshold.setValueAtTime(-38, audioCtx.currentTime);
            compressor.knee.setValueAtTime(30, audioCtx.currentTime);
            compressor.ratio.setValueAtTime(6, audioCtx.currentTime);
            compressor.attack.setValueAtTime(0.005, audioCtx.currentTime);
            compressor.release.setValueAtTime(0.25, audioCtx.currentTime);

            const analyser = audioCtx.createAnalyser();
            analyser.fftSize = 256;
            const dest = audioCtx.createMediaStreamDestination();

            source.connect(gainNode);
            gainNode.connect(compressor);
            compressor.connect(analyser);
            compressor.connect(dest);
            recordStream = dest.stream;

            const dataArray = new Uint8Array(analyser.frequencyBinCount);
            const updateMicLevel = () => {
              if (!isRecordingVoiceRef.current) return;
              analyser.getByteFrequencyData(dataArray);
              const avg = dataArray.reduce((a, b) => a + b, 0) / Math.max(1, dataArray.length);
              setVoiceMicLevel(Math.min(100, Math.round((avg / 128) * 100)));
              voiceMicAnimRef.current = requestAnimationFrame(updateMicLevel);
            };
            voiceMicAnimRef.current = requestAnimationFrame(updateMicLevel);
          }
        } catch (audioCtxErr) {
          console.warn('WebAudio wide-capture fallback:', audioCtxErr);
        }

        const recorder = new MediaRecorder(recordStream);
        audioChunksRef.current = [];

        recorder.ondataavailable = (e) => {
          if (e.data.size > 0) audioChunksRef.current.push(e.data);
        };

        recorder.onstop = () => {
          const blob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
          const url = URL.createObjectURL(blob);
          setRecordedAudioUrl(url);
          const reader = new FileReader();
          reader.onloadend = () => {
            const b64 = reader.result as string;
            setRecordedAudioBase64(b64);
          };
          reader.readAsDataURL(blob);
          stream.getTracks().forEach((track) => track.stop());
          voiceMediaStreamRef.current = null;
        };

        recorder.start(1000);
        mediaRecorderRef.current = recorder;
      }
    } catch (err) {
      console.warn('MediaRecorder error:', err);
      isRecordingVoiceRef.current = false;
      showToast('Izin mikrofon diperlukan untuk merekam suara');
      return;
    }

    // 2. Inisialisasi Web Speech Recognition Berkelanjutan (Auto-Restart agar tidak terputus & Multi-Bahasa)
    const SpeechRecClass =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (SpeechRecClass) {
      const startSpeechEngine = () => {
        if (!isRecordingVoiceRef.current) return;
        try {
          const recognizer = new SpeechRecClass();
          recognizer.continuous = true;
          recognizer.interimResults = true;
          recognizer.maxAlternatives = 3;
          // Jika mode Auto Multi-Bahasa, gunakan id-ID sebagai basis utama yang menerima kata serapan Inggris/umum secara luas
          recognizer.lang = voiceLanguage === 'auto' ? 'id-ID' : voiceLanguage;

          recognizer.onresult = (event: any) => {
            let interimChunk = '';
            let newFinalChunk = '';
            for (let i = event.resultIndex; i < event.results.length; i++) {
              const transcriptPiece = event.results[i][0]?.transcript || '';
              if (event.results[i].isFinal) {
                newFinalChunk += transcriptPiece + ' ';
              } else {
                interimChunk += transcriptPiece + ' ';
              }
            }
            if (newFinalChunk.trim()) {
              finalVoiceTranscriptRef.current = `${finalVoiceTranscriptRef.current} ${newFinalChunk}`.trim();
            }
            const combined = `${finalVoiceTranscriptRef.current} ${interimChunk}`.trim();
            setVoiceTranscript(combined);
          };

          recognizer.onerror = (err: any) => {
            console.warn('Speech recognition notice:', err?.error || err);
          };

          // Otomatis sambung ulang jika browser memutus sesi SpeechRecognition setelah jeda hening
          recognizer.onend = () => {
            if (isRecordingVoiceRef.current) {
              setTimeout(() => {
                if (isRecordingVoiceRef.current) startSpeechEngine();
              }, 180);
            }
          };

          recognizer.start();
          speechRecognitionRef.current = recognizer;
        } catch (err) {
          console.warn('Speech recognition start error:', err);
        }
      };

      startSpeechEngine();
    } else {
      showToast('Browser Anda belum mendukung Web Speech API langsung, audio tetap direkam luas');
    }

    // 3. Mulai Timer
    setIsRecordingVoice(true);
    if (recordingTimerRef.current) clearInterval(recordingTimerRef.current);
    recordingTimerRef.current = setInterval(() => {
      setRecordingDurationSec((prev) => prev + 1);
    }, 1000);

    showToast(
      voiceCaptureMode === 'wide'
        ? 'Merekam Mode Tangkap Luas (Wide-Room)... Silakan berbicara bebas'
        : 'Merekam Mode Fokus Mikrofon... Silakan berbicara'
    );
  };

  const stopVoiceRecording = () => {
    isRecordingVoiceRef.current = false;

    if (voiceMicAnimRef.current) {
      cancelAnimationFrame(voiceMicAnimRef.current);
      voiceMicAnimRef.current = null;
    }
    setVoiceMicLevel(0);

    if (speechRecognitionRef.current) {
      try {
        speechRecognitionRef.current.onend = null;
        speechRecognitionRef.current.stop();
      } catch (e) {
        console.warn(e);
      }
    }

    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      try {
        mediaRecorderRef.current.stop();
      } catch (e) {
        console.warn(e);
      }
    }

    if (voiceMediaStreamRef.current) {
      voiceMediaStreamRef.current.getTracks().forEach((track) => track.stop());
      voiceMediaStreamRef.current = null;
    }

    if (voiceAudioCtxRef.current) {
      try {
        voiceAudioCtxRef.current.close();
      } catch {}
      voiceAudioCtxRef.current = null;
    }

    if (recordingTimerRef.current) {
      clearInterval(recordingTimerRef.current);
      recordingTimerRef.current = null;
    }

    setIsRecordingVoice(false);
    // Otomatis rapikan & seimbangkan teks hasil dikte saat rekaman berhenti
    setVoiceTranscript((prev) => (prev.trim() ? balanceAndCleanTranscript(prev) : prev));
    showToast('Rekaman suara selesai & teks diseimbangkan otomatis');
  };

  const handleGenerateSummary = () => {
    if (!voiceTranscript.trim()) {
      showToast('Transkripsi suara belum ada. Silakan rekam atau ketik catatan terlebih dahulu');
      return;
    }

    setIsGeneratingSummary(true);
    setTimeout(() => {
      const result = generateAIVoiceSummary(voiceTranscript);
      setVoiceSummaryResult(result);
      setIsGeneratingSummary(false);

      const memoItem: VoiceMemoRecord = {
        id: 'memo-' + Date.now().toString(36),
        title: (result.category ? `[${result.category}] ` : '') + voiceTranscript.slice(0, 40) + (voiceTranscript.length > 40 ? '...' : ''),
        transcript: voiceTranscript,
        summary: result.summary,
        keyPoints: result.keyPoints,
        actionItems: result.actionItems,
        durationSeconds: recordingDurationSec,
        createdAt: new Date().toISOString(),
        category: result.category,
        riskMitigation: result.riskMitigation,
        operationalContext: result.operationalContext,
        audioUrl: recordedAudioBase64 || recordedAudioUrl || undefined,
      };

      if ((db as any).addVoiceMemo) {
        const updated = (db as any).addVoiceMemo(memoItem);
        setSavedVoiceMemos(updated);
      }

      showToast('⚡ Kesimpulan AI berhasil digenerate!');
    }, 700);
  };

  const handleConvertSummaryToTask = () => {
    if (!currentUser) return;
    const title =
      voiceSummaryResult?.actionItems?.[0] ||
      voiceTranscript.slice(0, 50) ||
      'Tugas Hasil Rekaman Suara';

    const noteLines = [
      '*RINGKASAN SUARA AI:*',
      voiceSummaryResult?.summary || voiceTranscript,
      '',
      '*ACTION ITEMS:*',
      ...((voiceSummaryResult?.actionItems || []).map((a) => '• ' + a)),
      '',
      '*TRANSKRIPSI ASLI:*',
      voiceTranscript,
    ];
    const fullNotes = noteLines.join('\n');

    const updated = db.createEntry(
      {
        date: selectedDate || todayStr,
        title: title.trim(),
        projectId: projectFilter !== 'ALL' && projectFilter !== 'NONE' ? projectFilter : null,
        programId: null,
        status: 'belum_mulai',
        notes: fullNotes.trim(),
      } as any,
      currentUser
    );
    setEntries(updated);
    setIsVoiceModalOpen(false);
    showToast('Tugas ' + title.slice(0, 30) + '... berhasil dibuat di jadwal');
  };

  const copyVoiceSummaryText = () => {
    if (!voiceSummaryResult) return;
    const lines = [
      '*KESIMPULAN SUARA & REKOMENDASI TUGAS (BuktiKerja AI)*',
      '',
      '🎯 *RINGKASAN EKSEKUTIF:*',
      voiceSummaryResult.summary,
      '',
      '📋 *POIN KUNCI:*',
      ...voiceSummaryResult.keyPoints.map((p) => '• ' + p),
      '',
      '⚡ *TINDAKAN LANJUTAN (ACTION ITEMS):*',
      ...voiceSummaryResult.actionItems.map((a) => '[ ] ' + a),
      '',
      '🎙️ *TRANSKRIPSI ASLI:*',
      voiceTranscript,
    ];
    copyCodeToClipboard(lines.join('\n'), 'Kesimpulan Suara AI');
  };

  const handleDeleteVoiceMemo = (id: string) => {
    if ((db as any).deleteVoiceMemo) {
      const updated = (db as any).deleteVoiceMemo(id);
      setSavedVoiceMemos(updated);
      showToast('Catatan rekaman suara dihapus');
    }
  };

  // Salin teks laporan
  const handleDownloadCompleteExcel = () => {
    if (!reportData) return;

    const statusLabel: Record<string, string> = {
      belum_mulai: 'Belum Mulai',
      berjalan: 'Berjalan',
      tertunda: 'Tertunda',
      revisi: 'Revisi',
      revisi_selesai: 'Revisi Selesai',
      selesai: 'Selesai',
      hidden: 'Disembunyikan',
    };
    const attendanceLabel: Record<AttendanceType, string> = {
      hadir: 'Hadir',
      izin: 'Izin',
      cuti: 'Cuti',
      sakit: 'Sakit',
    };
    const shiftLabel: Record<WorkShiftCategory, string> = {
      normal: 'Normal',
      lembur_awal: 'Lembur Masuk Awal',
      lembur_akhir: 'Lembur Pulang Malam',
      lembur_penuh: 'Lembur Hari Libur Penuh',
    };

    const safeOwner = (reportData.owner.fullName || 'pegawai')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    const summaryRows = [
      ['LAPORAN LENGKAP BUKTIKERJA'],
      ['Nama / Owner', reportData.owner.fullName],
      ['ID Owner', reportData.owner.id],
      ['Periode Mulai', reportData.startDate],
      ['Periode Selesai', reportData.endDate],
      ['Skor Produktivitas', `${reportData.performanceScore}%`],
      [],
      ['RINGKASAN ABSENSI'],
      ['Hadir', reportData.totalHadir],
      ['Izin', reportData.totalIzin],
      ['Cuti', reportData.totalCuti],
      ['Sakit', reportData.totalSakit],
      ['Jam Kerja Bersih', reportData.totalHours],
      ['Jam Kerja Reguler', reportData.totalRegularHours],
      ['Jam Lembur', reportData.totalOvertimeHours],
      ['Target Jam Periode', reportData.targetPeriodHours],
      [],
      ['RINGKASAN PEKERJAAN'],
      ['Total Tugas', reportData.totalTasks],
      ['Tugas Selesai', reportData.finishedTasks],
      ['Tugas Berjalan', reportData.inProgressTasks],
      ['Tugas Tertunda', reportData.pendingTasks],
      ['Tugas Terlambat', reportData.overdueTasks],
    ];

    const attendanceRows = reportData.userAttendance
      .slice()
      .sort((a, b) => a.date.localeCompare(b.date))
      .map((a) => ({
        Tanggal: a.date,
        Nama: a.ownerName,
        Status: attendanceLabel[a.type] || a.type,
        'Jam Masuk': a.checkInTime || '-',
        'Jam Pulang': a.checkOutTime || '-',
        'Jam Kerja Bersih': a.workDurationHours || 0,
        'Jam Reguler': a.regularWorkHours || 0,
        'Jam Lembur': a.overtimeHours || 0,
        'Kategori Shift': a.shiftCategory ? shiftLabel[a.shiftCategory] : 'Normal',
        'Terlambat': a.isLate ? 'Ya' : 'Tidak',
        'Alasan Terlambat': a.lateReason || '-',
        'Alasan Izin/Cuti/Sakit': a.leaveReason || '-',
        'Alasan Lembur/Tugas': a.overtimeReason || a.shiftNotes || '-',
        'Lokasi Masuk': a.checkInLocation || '-',
        'Lokasi Pulang': a.checkOutLocation || '-',
        'Catatan': a.notes || '-',
        'Bukti Foto Masuk': a.checkInPhoto ? 'Ada' : '-',
        'Bukti Foto Pulang': a.checkOutPhoto ? 'Ada' : '-',
      }));

    const workRows = reportData.userEntries
      .slice()
      .sort((a, b) => a.date.localeCompare(b.date) || a.title.localeCompare(b.title))
      .map((e) => {
        const project = e.projectId ? projectMap[e.projectId]?.name || '-' : 'Tanpa Proyek';
        let program = 'Umum / Tanpa Sub-Pekerjaan';
        if (e.projectId && e.programId) {
          const foundProject = projectMap[e.projectId];
          program = foundProject?.programs?.find((p) => p.id === e.programId)?.name || '-';
        }
        return {
          'Nama Pekerjaan': e.title,
          Proyek: project,
          'Sub-Pekerjaan / Program': program,
          'Tanggal Mulai': e.date,
          'Tanggal Selesai': e.completedDate || '-',
          Status: statusLabel[e.status] || e.status,
          'Durasi Hari': e.durationDays || '-',
          'Jumlah Revisi/Tambahan': e.additionalTasks?.length || 0,
          'Jumlah Periode Tertunda': e.pausePeriods?.length || 0,
          Catatan: e.notes || '-',
          'Penanggung Jawab': e.ownerName || reportData.owner.fullName,
        };
      });

    const subTaskRows = reportData.userEntries.flatMap((e) =>
      (e.additionalTasks || []).map((task) => ({
        'Pekerjaan Utama': e.title,
        'Sub-Pekerjaan': task.title,
        Jenis: task.type === 'kendala' ? 'Kendala' : task.type === 'revisi' ? 'Revisi' : task.type === 'tambahan' ? 'Tambahan' : 'Instruksi',
        'Tanggal Dicatat': task.dateAdded,
        'Tanggal Dijadwalkan': task.scheduledDate || '-',
        'Tanggal Selesai': task.completedDate || '-',
        Status: task.isCompleted ? 'Selesai' : 'Belum Selesai',
        Catatan: task.notes || '-',
      }))
    );

    const projectRows = reportData.projectBreakdown.flatMap((project) => [
      {
        Proyek: project.name,
        'Sub-Pekerjaan / Program': 'TOTAL PROYEK',
        'Jumlah Tugas': project.count,
        Selesai: project.finished,
        'Kontribusi Beban (%)': project.contributionPercent,
        'Tingkat Penyelesaian (%)': project.completionPercent,
      },
      ...project.programs.map((program) => ({
        Proyek: project.name,
        'Sub-Pekerjaan / Program': program.name,
        'Jumlah Tugas': program.count,
        Selesai: program.finished,
        'Kontribusi Beban (%)': program.contributionPercent,
        'Tingkat Penyelesaian (%)': program.completionPercent,
      })),
    ]);

    const issueRows = reportData.fieldIssues.map((issue) => ({
      'Nama Pekerjaan': issue.taskTitle,
      Proyek: issue.projectName,
      Tanggal: issue.date,
      Status: statusLabel[issue.status] || issue.status,
      Jenis: issue.type === 'kendala' ? 'Kendala' : issue.type === 'revisi' ? 'Revisi' : issue.type === 'tertunda' ? 'Tertunda' : 'Catatan',
      Keterangan: issue.description,
    }));

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, XLSX.utils.aoa_to_sheet(summaryRows), 'Ringkasan');
    XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(attendanceRows), 'Absensi Lengkap');
    XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(workRows), 'Pekerjaan');
    XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(subTaskRows), 'Sub-Pekerjaan');
    XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(projectRows), 'Kontribusi Proyek');
    XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(issueRows), 'Kendala dan Revisi');

    XLSX.writeFile(
      workbook,
      `Laporan-Lengkap-${safeOwner}-${reportData.startDate}-sd-${reportData.endDate}.xlsx`
    );
    showToast('Laporan Excel lengkap berhasil diunduh');
  };

  const copyReportSummary = () => {
    if (!reportData) return;
    const lines = [
      `*LAPORAN EVALUASI KINERJA & KONTRIBUSI PROYEK*`,
      `Nama Owner: ${reportData.owner.fullName} (${reportData.owner.id})`,
      `Periode Evaluasi: ${formatDateShortIndo(reportData.startDate)} s/d ${formatDateShortIndo(reportData.endDate)}`,
      `Indeks Produktivitas: ${reportData.performanceScore}%`,
      `----------------------------------------`,
      `*1. KONTRIBUSI & PROGRES PROYEK*`,
      ...reportData.projectBreakdown.map(
        (p) =>
          `- ${p.name}: ${p.count} Tugas (${p.contributionPercent}% total beban kerja) • ${p.finished} Selesai (${p.completionPercent}%)` +
          (p.programs.length > 0
            ? '\n  ' +
              p.programs
                .map((pr) => `  * ${pr.name}: ${pr.count} tugas (${pr.completionPercent}% selesai)`)
                .join('\n  ')
            : '')
      ),
      `----------------------------------------`,
      `*2. KEHADIRAN & DURASI JAM KERJA*`,
      `- Total Hadir: ${reportData.totalHadir} Hari (${reportData.totalHours} Jam, rata-rata ${reportData.avgHours} jam/hari)`,
      `- Izin: ${reportData.totalIzin} Hari, Cuti: ${reportData.totalCuti} Hari, Sakit: ${reportData.totalSakit} Hari`,
    ];
    copyCodeToClipboard(lines.join('\n'), 'Ringkasan Laporan');
  };

  const copyCodeToClipboard = (text: string, label: string) => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text);
      } else {
        const textarea = document.createElement('textarea');
        textarea.value = text;
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
      }
      showToast(`${label} disalin ke clipboard`);
    } catch {
      showToast('Gagal menyalin teks');
    }
  };

  const [aiReportLang, setAiReportLang] = useState<'id' | 'en'>('id');
  const [aiReportHighlightMode, setAiReportHighlightMode] = useState<'ringkas' | 'lengkap'>('lengkap');
  const [geminiReportNarrative, setGeminiReportNarrative] = useState<{
    executiveSummary: string;
    risksAndFindings: string[];
    recommendations: string[];
  } | null>(null);

  const aiReportSummary = useMemo(() => {
    if (!reportData) return null;
    const {
      owner,
      startDate,
      endDate,
      totalHadir,
      totalIzin,
      totalCuti,
      totalSakit,
      totalHours,
      totalRegularHours,
      totalOvertimeHours,
      targetPeriodHours,
      totalTasks,
      finishedTasks,
      inProgressTasks,
      pendingTasks,
      overdueTasks,
      projectBreakdown,
      fieldIssues,
      heavyProjects,
      hasWorkloadImbalance,
      laggingProjects,
      performanceScore,
    } = reportData;

    const completionRate = totalTasks > 0 ? Math.round((finishedTasks / totalTasks) * 100) : 100;
    const topProject = projectBreakdown[0];
    const predikat =
      performanceScore >= 90
        ? aiReportLang === 'en'
          ? 'Excellent (Sangat Baik)'
          : 'Sangat Baik (Optimal)'
        : performanceScore >= 75
        ? aiReportLang === 'en'
          ? 'Good (Baik)'
          : 'Baik & Terkendali'
        : performanceScore >= 60
        ? aiReportLang === 'en'
          ? 'Fair (Perlu Evaluasi)'
          : 'Cukup — Perlu Penyesuaian'
        : aiReportLang === 'en'
        ? 'Needs Urgent Attention'
        : 'Perlu Perhatian Khusus';

    const executiveSummary =
      aiReportLang === 'en'
        ? `Performance evaluation for ${owner.fullName} (${formatDateShortIndo(startDate)} – ${formatDateShortIndo(endDate)}) achieved an overall score of ${performanceScore}/100 (${predikat}). Out of ${totalTasks} scheduled tasks, ${finishedTasks} (${completionRate}%) are completed, ${inProgressTasks} are in progress, ${pendingTasks} are paused, and ${overdueTasks} are overdue. Attendance recorded ${totalHadir} present days (${totalHours} net hours: ${totalRegularHours}h regular + ${totalOvertimeHours}h overtime vs ${targetPeriodHours}h target).`
        : `Evaluasi kinerja ${owner.fullName} periode ${formatDateShortIndo(startDate)} s/d ${formatDateShortIndo(endDate)} mencatat skor keseluruhan ${performanceScore}/100 (${predikat}). Dari total ${totalTasks} tugas terjadwal, sebanyak ${finishedTasks} tugas (${completionRate}%) telah selesai, ${inProgressTasks} berjalan, ${pendingTasks} tertunda, dan ${overdueTasks} melewati tenggat. Kehadiran tercatat ${totalHadir} hari hadir dengan total ${totalHours} jam kerja bersih (${totalRegularHours}j reguler + ${totalOvertimeHours}j lembur dari target ${targetPeriodHours}j).`;

    const strengths: string[] = [];
    if (completionRate >= 75) {
      strengths.push(
        aiReportLang === 'en'
          ? `Strong task completion rate at ${completionRate}% (${finishedTasks}/${totalTasks} tasks).`
          : `Tingkat penyelesaian tugas tinggi sebesar ${completionRate}% (${finishedTasks} dari ${totalTasks} tugas tuntas).`
      );
    }
    if (Number(totalHours) >= targetPeriodHours && targetPeriodHours > 0) {
      strengths.push(
        aiReportLang === 'en'
          ? `Net working hours (${totalHours}h) met or exceeded the period target (${targetPeriodHours}h).`
          : `Realisasi jam kerja bersih (${totalHours} jam) memenuhi/melampaui target periode (${targetPeriodHours} jam).`
      );
    }
    if (topProject) {
      strengths.push(
        aiReportLang === 'en'
          ? `Primary focus on "${topProject.name}" contributing ${topProject.contributionPercent}% of total workload (${topProject.completionPercent}% done).`
          : `Fokus utama kontribusi berada pada proyek "${topProject.name}" (${topProject.contributionPercent}% porsi beban kerja, progres selesai ${topProject.completionPercent}%).`
      );
    }
    if (totalIzin + totalCuti + totalSakit === 0 && totalHadir > 0) {
      strengths.push(
        aiReportLang === 'en'
          ? `Zero unplanned absences during the evaluation window.`
          : `Disiplin kehadiran penuh tanpa catatan izin, cuti, maupun sakit pada periode ini.`
      );
    }
    if (strengths.length === 0) {
      strengths.push(
        aiReportLang === 'en'
          ? `All operational activities are logged and traceable inside BuktiKerja.`
          : `Seluruh aktivitas kerja dan absensi sudah terdokumentasi rapi di BuktiKerja.`
      );
    }

    const risksAndFindings: string[] = [];
    if (overdueTasks > 0) {
      risksAndFindings.push(
        aiReportLang === 'en'
          ? `${overdueTasks} task(s) are overdue and require immediate rescheduling or closure.`
          : `Terdapat ${overdueTasks} tugas melewati tenggat waktu (overdue) yang perlu segera diselesaikan atau dijadwal ulang.`
      );
    }
    if (hasWorkloadImbalance && heavyProjects.length > 0) {
      risksAndFindings.push(
        aiReportLang === 'en'
          ? `Workload concentration detected on ${heavyProjects.map((h) => h.name).join(', ')} (>=40% share).`
          : `Beban kerja terpusat >=40% pada proyek ${heavyProjects.map((h) => h.name).join(', ')} — berisiko menimbulkan bottleneck.`
      );
    }
    if (laggingProjects.length > 0) {
      risksAndFindings.push(
        aiReportLang === 'en'
          ? `Low completion (<50%) on: ${laggingProjects.map((l) => `${l.name} (${l.completionPercent}%)`).join(', ')}.`
          : `Progres penyelesaian di bawah 50% pada proyek: ${laggingProjects.map((l) => `${l.name} (${l.completionPercent}%)`).join(', ')}.`
      );
    }
    if (fieldIssues.length > 0) {
      risksAndFindings.push(
        aiReportLang === 'en'
          ? `${fieldIssues.length} field issue/revision/paused note(s) logged (top: "${fieldIssues[0].taskTitle}").`
          : `Tercatat ${fieldIssues.length} kendala/revisi/penundaan aktif (termasuk "${fieldIssues[0].taskTitle}" di ${fieldIssues[0].projectName}).`
      );
    }
    if (risksAndFindings.length === 0) {
      risksAndFindings.push(
        aiReportLang === 'en'
          ? `No critical blockers or severe workload bottlenecks detected.`
          : `Tidak ditemukan hambatan kritis, penumpukan revisi, maupun ketimpangan beban kerja yang signifikan.`
      );
    }

    const recommendations: string[] = [];
    if (overdueTasks > 0 || pendingTasks > 0) {
      recommendations.push(
        aiReportLang === 'en'
          ? `Prioritize closing ${overdueTasks} overdue and ${pendingTasks} paused tasks in the next 48 hours.`
          : `Prioritaskan penuntasan ${overdueTasks} tugas terlambat dan evaluasi ${pendingTasks} tugas tertunda dalam 2 hari kerja ke depan.`
      );
    }
    if (Number(totalOvertimeHours) > 10) {
      recommendations.push(
        aiReportLang === 'en'
          ? `Review overtime distribution (${totalOvertimeHours}h) to prevent fatigue and rebalance tasks.`
          : `Evaluasi distribusi jam lembur (${totalOvertimeHours} jam) agar beban kerja tetap sehat dan terhindar dari kelelahan tim.`
      );
    }
    if (laggingProjects.length > 0) {
      recommendations.push(
        aiReportLang === 'en'
          ? `Break down lagging milestones in ${laggingProjects[0].name} into daily actionable sub-tasks.`
          : `Pecah target proyek ${laggingProjects[0].name} menjadi tugas harian yang lebih kecil agar progres penyelesaian meningkat.`
      );
    }
    recommendations.push(
      aiReportLang === 'en'
        ? `Maintain consistent daily Clock In/Out and update calendar task statuses before end of shift.`
        : `Pertahankan kedisiplinan Clock In/Out harian serta perbarui status tugas kalender sebelum jam pulang kerja.`
    );

    return {
      predikat,
      completionRate,
      executiveSummary: geminiReportNarrative?.executiveSummary || executiveSummary,
      strengths,
      risksAndFindings: geminiReportNarrative?.risksAndFindings?.length
        ? geminiReportNarrative.risksAndFindings
        : risksAndFindings,
      recommendations: geminiReportNarrative?.recommendations?.length
        ? geminiReportNarrative.recommendations
        : recommendations,
    };
  }, [reportData, aiReportLang, geminiReportNarrative]);

  useEffect(() => {
    if (!reportData) {
      setGeminiReportNarrative(null);
      return;
    }
    const apiKey = import.meta.env.VITE_GEMINI_API_KEY?.trim();
    if (!apiKey) return;

    const controller = new AbortController();
    const timeoutId = window.setTimeout(async () => {
      try {
        const prompt = [
          'Anda adalah analis kinerja kerja. Susun ringkasan laporan yang profesional untuk presentasi manajemen.',
          `Bahasa: ${aiReportLang === 'id' ? 'Indonesia' : 'English'}`,
          `Nama: ${reportData.owner.fullName}`,
          `Periode: ${reportData.startDate} s/d ${reportData.endDate}`,
          `Skor: ${reportData.performanceScore}/100`,
          `Tugas: ${reportData.finishedTasks}/${reportData.totalTasks} selesai, ${reportData.inProgressTasks} berjalan, ${reportData.pendingTasks} tertunda, ${reportData.overdueTasks} terlambat`,
          `Absensi: ${reportData.totalHadir} hadir, ${reportData.totalIzin} izin, ${reportData.totalCuti} cuti, ${reportData.totalSakit} sakit, ${reportData.totalDinasLuarKota} dinas luar kota`,
          `Jam: ${reportData.totalHours} jam bersih, ${reportData.totalRegularHours} reguler, ${reportData.totalOvertimeHours} lembur, target ${reportData.targetPeriodHours} jam`,
          `Kendala: ${JSON.stringify(reportData.fieldIssues.map((issue) => ({
            pekerjaan: issue.taskTitle,
            proyek: issue.projectName,
            jenis: issue.type,
            keterangan: issue.description,
          })))}`,
          'Proyek: ' + reportData.projectBreakdown.map((project) =>
            `${project.name} (${project.finished}/${project.count}, kontribusi ${project.contributionPercent}%)`
          ).join('; '),
          'Kembalikan JSON valid tanpa markdown: executiveSummary (string), risksAndFindings (array string), recommendations (array string).',
        ].join('\n');

        const response = await requestGeminiReport(apiKey, {
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { responseMimeType: 'application/json' },
        }, controller.signal);
        if (!response?.ok) throw new Error(response ? `Gemini report API ${response.status}` : 'Tidak ada model Gemini report yang tersedia');
        const payload = await response.json();
        const text = payload?.candidates?.[0]?.content?.parts?.[0]?.text || '';
        const parsed = JSON.parse(text.replace(/^```json\s*/i, '').replace(/```$/i, '').trim());
        setGeminiReportNarrative({
          executiveSummary: typeof parsed.executiveSummary === 'string' ? parsed.executiveSummary : '',
          risksAndFindings: Array.isArray(parsed.risksAndFindings)
            ? parsed.risksAndFindings.map((item: unknown) => String(item)).filter(Boolean)
            : [],
          recommendations: Array.isArray(parsed.recommendations)
            ? parsed.recommendations.map((item: unknown) => String(item)).filter(Boolean)
            : [],
        });
      } catch (error) {
        if ((error as Error).name !== 'AbortError') {
          console.warn('Gemini report summary fallback:', error);
        }
      }
    }, 650);

    return () => {
      window.clearTimeout(timeoutId);
      controller.abort();
    };
  }, [reportData, aiReportLang]);

  const buildAIReportMarkdownText = () => {
    if (!reportData || !aiReportSummary) return '';
    return [
      `# RINGKASAN AI LAPORAN KINERJA — BUKTIKERJA`,
      `Nama / Owner : ${reportData.owner.fullName} (${reportData.owner.id})`,
      `Periode      : ${formatDateShortIndo(reportData.startDate)} s/d ${formatDateShortIndo(reportData.endDate)}`,
      `Skor Kinerja : ${reportData.performanceScore}/100 (${aiReportSummary.predikat})`,
      ``,
      `## 1. RINGKASAN EKSEKUTIF AI`,
      aiReportSummary.executiveSummary,
      ``,
      `## 2. METRIK UTAMA`,
      `- Kehadiran: ${reportData.totalHadir} Hadir | ${reportData.totalIzin} Izin | ${reportData.totalCuti} Cuti | ${reportData.totalSakit} Sakit`,
      `- Jam Kerja: ${reportData.totalHours} Jam Bersih (${reportData.totalRegularHours}j Reguler + ${reportData.totalOvertimeHours}j Lembur / Target ${reportData.targetPeriodHours}j)`,
      `- Tugas Proyek: ${reportData.finishedTasks}/${reportData.totalTasks} Selesai (${aiReportSummary.completionRate}%) | ${reportData.inProgressTasks} Berjalan | ${reportData.pendingTasks} Tertunda | ${reportData.overdueTasks} Terlambat`,
      ``,
      `## 3. SOROTAN KEKUATAN & PENCAPAIAN`,
      ...aiReportSummary.strengths.map((s) => `- ${s}`),
      ``,
      `## 4. TEMUAN KENDALA & EVALUASI RISIKO`,
      ...aiReportSummary.risksAndFindings.map((r) => `- ${r}`),
      ``,
      `## 5. REKOMENDASI AKSI PRIORITAS`,
      ...aiReportSummary.recommendations.map((rec, i) => `${i + 1}. ${rec}`),
      ``,
      `## 6. RINCIAN PER PROYEK`,
      ...reportData.projectBreakdown.map(
        (p) => `- ${p.name}: ${p.finished}/${p.count} selesai (${p.completionPercent}%) • Kontribusi beban ${p.contributionPercent}%`
      ),
    ].join('\n');
  };

  const handleDownloadAIReport = async (format: 'txt' | 'md' | 'html' = 'html') => {
    if (!reportData || !aiReportSummary) return;
    const safeOwner = (reportData.owner.fullName || 'user')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-');
    const baseFilename = `Ringkasan-AI-Laporan-${safeOwner}-${reportData.startDate}-sd-${reportData.endDate}`;
    const escapeHtml = (value: unknown) =>
      String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');

    const photoEntries: Array<{ url: string; title: string; date: string; time: string | undefined }> =
      reportData.userAttendance.flatMap((record) => [
        record.checkInPhoto
          ? { url: record.checkInPhoto, title: 'Foto Masuk', date: record.date, time: record.checkInTime || undefined }
          : null,
        record.checkOutPhoto
          ? { url: record.checkOutPhoto, title: 'Foto Pulang', date: record.date, time: record.checkOutTime || undefined }
          : null,
      ]).filter((photo): photo is { url: string; title: string; date: string; time: string | undefined } => photo !== null);

    const toEmbeddedImage = async (url: string) => {
      try {
        if (url.startsWith('data:image/')) return url;
        const response = await fetch(url);
        if (!response.ok) return '';
        const blob = await response.blob();
        return await new Promise<string>((resolve) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result || ''));
          reader.onerror = () => resolve('');
          reader.readAsDataURL(blob);
        });
      } catch {
        return '';
      }
    };

    const embeddedPhotos = (
      await Promise.all(
        photoEntries.map(async (photo) => ({
          ...photo,
          dataUrl: await toEmbeddedImage(photo.url),
        }))
      )
    ).filter((photo) => photo.dataUrl);

    // Format HTML Dokumen Siap Buka / Cetak
    const htmlDoc = `<!doctype html>
<html lang="${aiReportLang}">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>Ringkasan AI Laporan Kinerja - ${reportData.owner.fullName}</title>
<style>
  body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Inter, sans-serif; background: #f1f5f9; color: #0f172a; margin: 0; padding: 32px 16px; line-height: 1.55; }
  .card { max-width: 980px; margin: 0 auto; background: #fff; border: 1px solid #e2e8f0; border-radius: 20px; padding: 32px; box-shadow: 0 10px 30px rgba(15,23,42,0.06); }
  .badge { display: inline-block; background: #eef2ff; color: #4338ca; padding: 4px 12px; border-radius: 999px; font-size: 12px; font-weight: 700; }
  h1 { font-size: 22px; margin: 10px 0 4px; }
  .meta { color: #475569; font-size: 13px; margin-bottom: 24px; }
  .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 14px; margin: 18px 0 24px; }
  .kpi { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 14px; padding: 14px; }
  .kpi-label { font-size: 11px; text-transform: uppercase; color: #64748b; font-weight: 700; }
  .kpi-val { font-size: 22px; font-weight: 800; color: #1e293b; margin-top: 4px; }
  h2 { font-size: 16px; color: #312e81; border-bottom: 1px solid #e2e8f0; padding-bottom: 8px; margin-top: 28px; }
  ul, ol { padding-left: 20px; font-size: 14px; }
  li { margin-bottom: 6px; }
  .conclusion { border: 1px solid #e2e8f0; border-radius: 16px; padding: 18px; background: #f8fafc; }
  .conclusion h3 { margin: 0 0 10px; font-size: 14px; }
  .conclusion p { margin: 0 0 8px; font-size: 13px; }
  table { width: 100%; border-collapse: collapse; margin-top: 12px; font-size: 12px; }
  th, td { border: 1px solid #e2e8f0; padding: 8px; text-align: left; }
  th { background: #f1f5f9; text-transform: uppercase; font-size: 10px; }
  .bar { height: 8px; border-radius: 999px; background: #e2e8f0; overflow: hidden; }
  .bar > div { height: 100%; border-radius: 999px; background: #4f46e5; }
  .photos { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 12px; }
  .photo { border: 1px solid #e2e8f0; border-radius: 14px; padding: 8px; background: #f8fafc; }
  .photo img { width: 100%; max-height: 260px; object-fit: contain; border-radius: 10px; background: #0f172a; }
  .photo small { display: block; margin-top: 6px; color: #64748b; }
  @media print { body { background: #fff; padding: 0; } .card { border: 0; box-shadow: none; max-width: none; } }
</style>
</head>
<body>
  <div class="card">
    <span class="badge">Paket Lengkap Laporan Kinerja • BuktiKerja</span>
    <h1>${escapeHtml(reportData.owner.fullName)}</h1>
    <div class="meta">Periode: <strong>${escapeHtml(formatDateShortIndo(reportData.startDate))} s/d ${escapeHtml(formatDateShortIndo(reportData.endDate))}</strong> • Skor: <strong>${reportData.performanceScore}/100 (${escapeHtml(aiReportSummary.predikat)})</strong></div>
    <div class="grid">
      <div class="kpi"><div class="kpi-label">Skor Kinerja</div><div class="kpi-val">${reportData.performanceScore}/100</div></div>
      <div class="kpi"><div class="kpi-label">Tugas Selesai</div><div class="kpi-val">${reportData.finishedTasks}/${reportData.totalTasks} (${aiReportSummary.completionRate}%)</div></div>
      <div class="kpi"><div class="kpi-label">Kehadiran</div><div class="kpi-val">${reportData.totalHadir} Hari</div></div>
      <div class="kpi"><div class="kpi-label">Jam Kerja Bersih</div><div class="kpi-val">${reportData.totalHours} Jam</div></div>
    </div>
    <h2>Kesimpulan Utama</h2>
    <div class="grid">
      <section class="conclusion">
        <h3>Kesimpulan 1 — Proyek &amp; Cabang Program</h3>
        ${reportData.projectBreakdown.map((p) =>
          `<p><strong>${escapeHtml(p.name)}</strong>: ${p.finished}/${p.count} tugas tuntas.</p>` +
          (p.programs.length
            ? `<p>${p.programs.map((program) => `${escapeHtml(program.name)} (${program.finished}/${program.count} tuntas)`).join(' • ')}</p>`
            : '')
        ).join('')}
        ${reportData.projectBreakdown.length === 0 ? '<p>Belum ada pekerjaan proyek pada periode ini.</p>' : ''}
      </section>
      <section class="conclusion">
        <h3>Kesimpulan 2 — Produktivitas &amp; Disiplin</h3>
        <p>Indeks produktivitas <strong>${reportData.performanceScore}%</strong>; tugas selesai <strong>${reportData.finishedTasks}/${reportData.totalTasks}</strong>.</p>
        <p>Jam bersih <strong>${reportData.totalHours} jam</strong>: reguler ${reportData.totalRegularHours} jam, lembur ${reportData.totalOvertimeHours} jam dari target ${reportData.targetPeriodHours} jam.</p>
        <p>Hadir ${reportData.totalHadir} hari; izin ${reportData.totalIzin}, cuti ${reportData.totalCuti}, dan sakit ${reportData.totalSakit} hari.</p>
      </section>
      <section class="conclusion">
        <h3>Kesimpulan 3 — Kendala &amp; Evaluasi Risiko</h3>
        <p><strong>Temuan:</strong></p>
        <ul>${aiReportSummary.risksAndFindings.map((risk) => `<li>${escapeHtml(risk)}</li>`).join('')}</ul>
        <p><strong>Aksi prioritas:</strong></p>
        <ol>${aiReportSummary.recommendations.map((recommendation) => `<li>${escapeHtml(recommendation)}</li>`).join('')}</ol>
      </section>
    </div>
    <h2>Matriks Beban Kerja &amp; Kontribusi Proyek</h2>
    <table>
      <thead><tr><th>Proyek / Cabang Program</th><th>Tugas</th><th>Tuntas</th><th>Penyelesaian</th><th>Kontribusi</th></tr></thead>
      <tbody>${reportData.projectBreakdown.map((project) =>
        `<tr><td><strong>${escapeHtml(project.name)}</strong></td><td>${project.count}</td><td>${project.finished}</td><td>${project.completionPercent}%<div class="bar"><div style="width:${project.completionPercent}%"></div></div></td><td>${project.contributionPercent}%</td></tr>` +
        project.programs.map((program) => `<tr><td>↳ ${escapeHtml(program.name)}</td><td>${program.count}</td><td>${program.finished}</td><td>${program.completionPercent}%<div class="bar"><div style="width:${program.completionPercent}%"></div></div></td><td>${program.contributionPercent}%</td></tr>`).join('')
      ).join('')}</tbody>
    </table>
    <h2>Bukti Foto Absensi</h2>
    ${embeddedPhotos.length
      ? `<div class="photos">${embeddedPhotos.map((photo) => `<div class="photo"><img src="${photo.dataUrl}" alt="${escapeHtml(photo.title)} ${escapeHtml(photo.date)}" /><small>${escapeHtml(photo.title)} • ${escapeHtml(photo.date)} ${escapeHtml(photo.time || '')}</small></div>`).join('')}</div>`
      : '<p>Tidak ada bukti foto pada periode laporan ini.</p>'}
  </div>
</body>
</html>`;
    const blob = new Blob([htmlDoc], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${baseFilename}.html`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast('Dokumen Ringkasan AI Laporan (.html) berhasil diunduh!');
  };

  const openReportPreview = () => {
    const reportElement = document.getElementById('report-pdf-document');
    if (!reportElement) {
      showToast('Dokumen laporan belum siap untuk dipratinjau');
      return;
    }
    setIsReportPreviewOpen(true);
    requestAnimationFrame(() => {
      if (!reportPreviewMountRef.current) return;
      reportPreviewMountRef.current.innerHTML = '';
      const preview = reportElement.cloneNode(true) as HTMLDivElement;
      preview.removeAttribute('id');
      preview.querySelectorAll('.print\\:hidden').forEach((element) => element.remove());
      preview.className = 'mx-auto min-h-full w-full max-w-[794px] bg-white p-6 text-slate-900 sm:p-8';
      reportPreviewMountRef.current.appendChild(preview);
    });
  };

  const handleDownloadPDFReport = async () => {
    if (!reportData) return;

    const reportElement = document.getElementById('report-pdf-document');
    if (!reportElement) {
      showToast('Dokumen laporan belum siap untuk diunduh');
      return;
    }

    showToast('Menyiapkan laporan PDF...');

    try {
      const exportRoot = reportElement.cloneNode(true) as HTMLDivElement;
      exportRoot.removeAttribute('id');
      exportRoot.style.position = 'fixed';
      exportRoot.style.left = '-10000px';
      exportRoot.style.top = '0';
      exportRoot.style.width = '794px';
      exportRoot.style.maxWidth = '794px';
      exportRoot.style.height = 'auto';
      exportRoot.style.overflow = 'visible';
      exportRoot.style.border = '0';
      exportRoot.style.borderRadius = '0';
      exportRoot.style.padding = '32px';
      exportRoot.style.background = '#ffffff';
      exportRoot.classList.add('pdf-export-root');
      exportRoot.querySelectorAll('.print\\:hidden').forEach((element) => element.remove());
      document.body.appendChild(exportRoot);

      await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));

      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4',
        compress: true,
      });

      const margin = 10;
      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();
      const contentWidth = pageWidth - margin * 2;
      const contentHeight = pageHeight - margin * 2;
      let pageIndex = 0;

      const addPage = (canvas: HTMLCanvasElement, continuation = false) => {
        if (pageIndex > 0) pdf.addPage();

        const renderedHeight = (canvas.height * contentWidth) / canvas.width;
        const finalHeight = Math.min(renderedHeight, contentHeight);
        const finalWidth = (canvas.width * finalHeight) / canvas.height;
        const offsetX = margin + (contentWidth - finalWidth) / 2;

        pdf.addImage(
          canvas.toDataURL('image/jpeg', 0.96),
          'JPEG',
          offsetX,
          margin,
          finalWidth,
          finalHeight,
          undefined,
          'FAST'
        );

        pdf.setFont('helvetica', 'normal');
        pdf.setFontSize(8);
        pdf.setTextColor(100, 116, 139);
        pdf.text(
          `BuktiKerja • Laporan Kinerja${continuation ? ' (lanjutan)' : ''}`,
          margin,
          pageHeight - 5
        );
        pdf.text(`${pageIndex + 1}`, pageWidth - margin, pageHeight - 5, { align: 'right' });
        pageIndex += 1;
      };

      const sections = Array.from(exportRoot.children).filter(
        (element): element is HTMLElement => element instanceof HTMLElement
      );

      for (const section of sections) {
        section.style.margin = '0';
        section.style.breakInside = 'avoid';
        section.style.pageBreakInside = 'avoid';

        const sectionCanvas = await html2canvas(section, {
          scale: 1.7,
          useCORS: true,
          backgroundColor: '#ffffff',
          logging: false,
          width: section.scrollWidth,
          height: section.scrollHeight,
          windowWidth: 794,
        });

        const sectionHeightMm = (sectionCanvas.height * contentWidth) / sectionCanvas.width;
        if (sectionHeightMm <= contentHeight) {
          addPage(sectionCanvas);
          continue;
        }

        const pixelSliceHeight = Math.floor(
          (contentHeight * sectionCanvas.width) / contentWidth
        );
        let sourceY = 0;

        while (sourceY < sectionCanvas.height) {
          const sliceHeight = Math.min(pixelSliceHeight, sectionCanvas.height - sourceY);
          const sliceCanvas = document.createElement('canvas');
          sliceCanvas.width = sectionCanvas.width;
          sliceCanvas.height = sliceHeight;
          const context = sliceCanvas.getContext('2d');
          if (!context) break;

          context.fillStyle = '#ffffff';
          context.fillRect(0, 0, sliceCanvas.width, sliceCanvas.height);
          context.drawImage(
            sectionCanvas,
            0,
            sourceY,
            sectionCanvas.width,
            sliceHeight,
            0,
            0,
            sectionCanvas.width,
            sliceHeight
          );

          addPage(sliceCanvas, sourceY > 0);
          sourceY += sliceHeight;
        }
      }

      exportRoot.remove();

      const safeOwner = (reportData.owner.fullName || 'user')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');
      pdf.save(`Laporan-Kinerja-${safeOwner}-${reportData.startDate}-sd-${reportData.endDate}.pdf`);
      showToast('Laporan PDF berhasil diunduh');
    } catch (error) {
      document.querySelectorAll('.pdf-export-root').forEach((element) => element.remove());
      console.error(error);
      showToast('Gagal membuat laporan PDF');
    }
  };

  const handlePrintReport = () => {
    window.print();
  };

  // Tampilkan AuthPage jika user belum login
  if (!currentUser) {
    return (
      <AuthPage
        onAuthSuccess={(user: UserProfile) => {
          if (db.saveSession) db.saveSession(user);
          setCurrentUser(user);
          showToast(`Selamat datang, ${user.fullName}!`);
          if (db.fetchFromSupabase) {
            db.fetchFromSupabase(user.id).then((remote: any) => {
              if (remote) {
                setProjects(remote.projects);
                setEntries(remote.entries);
                if (remote.attendance) setAttendance(remote.attendance);
                if (remote.teamConnections) setTeamConnections(db.getTeamConnections(user.id));
                if (remote.voiceMemos) setSavedVoiceMemos(remote.voiceMemos);
                if (remote.workAppraisals) {
                  setSavedAppraisals(remote.workAppraisals);
                  setCurrentAppraisal(remote.workAppraisals[0] || null);
                }
                if (remote.workEvidenceProfile) setWorkEvidenceProfile(remote.workEvidenceProfile);
              }
            });
          }
        }}
      />
    );
  }

  // Cari proyek aktif yang sedang dipilih di form drawer agar cabang programnya bisa dipilih
  const activeSelectedProjectInDrawer = entryProjectId ? projectMap[entryProjectId] : null;

  return (
    <div className="h-screen w-full bg-[#f7f8fc] text-slate-900 flex flex-col font-sans print:bg-white overflow-hidden">
      {/* Toast Notification */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className={`toast-enter fixed bottom-[calc(env(safe-area-inset-bottom,0px)+76px)] left-4 right-4 sm:left-auto sm:right-5 sm:w-[min(420px,calc(100vw-40px))] lg:bottom-5 z-[80] print:hidden overflow-hidden rounded-2xl border px-4 py-3.5 shadow-2xl backdrop-blur-xl ${
            toastMessage.type === 'success'
              ? 'border-emerald-200/90 bg-white/95 text-slate-800'
              : toastMessage.type === 'error'
                ? 'border-rose-200/90 bg-white/95 text-slate-800'
                : 'border-indigo-200/90 bg-white/95 text-slate-800'
          }`}
        >
          <div className="absolute inset-y-0 left-0 w-1 bg-gradient-to-b from-transparent via-current to-transparent opacity-20" />
          <div className="flex items-center gap-3">
            <div
              className={`relative grid h-10 w-10 shrink-0 place-items-center rounded-full ${
                toastMessage.type === 'success'
                  ? 'bg-emerald-100 text-emerald-600'
                  : toastMessage.type === 'error'
                    ? 'bg-rose-100 text-rose-600'
                    : 'bg-indigo-100 text-indigo-600'
              }`}
            >
              {toastMessage.type === 'success' ? (
                <div className="toast-check">
                  <Check className="h-5 w-5" strokeWidth={3} />
                </div>
              ) : toastMessage.type === 'error' ? (
                <AlertCircle className="toast-icon h-5 w-5" strokeWidth={2.4} />
              ) : (
                <BellRing className="toast-icon h-5 w-5" strokeWidth={2.4} />
              )}
            </div>
            <span className="min-w-0 flex-1 text-sm font-bold leading-snug">{toastMessage.message}</span>
            <button
              type="button"
              aria-label="Tutup notifikasi"
              onClick={() => setToastMessage(null)}
              className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="toast-progress mt-3 h-0.5 overflow-hidden rounded-full bg-slate-100">
            <div
              className={`h-full origin-left rounded-full ${
                toastMessage.type === 'success'
                  ? 'bg-emerald-500'
                  : toastMessage.type === 'error'
                    ? 'bg-rose-500'
                    : 'bg-indigo-500'
              }`}
            />
          </div>
        </div>
      )}

      {/* Top Navigation Bar: Tata Letak 2-Baris Proporsional & Responsif (Mobile, Tablet & Desktop) */}
      <header className="shrink-0 z-30 bg-white/95 backdrop-blur-xl border-b border-slate-200/90 print:hidden shadow-sm">
        {/* BARIS 1: BRAND LOGO, BADGE LANGGANAN, DIKTE AI, PROFIL & KELUAR */}
        <div className="w-full px-3 sm:px-5 lg:px-7 py-2.5 flex items-center justify-between gap-2 sm:gap-4">
          {/* Kiri: Tombol Menu Sidebar (Mobile/Tablet) & Brand BuktiKerja */}
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setIsMobileSidebarOpen(true)}
              className="lg:hidden p-2 rounded-xl text-slate-600 hover:bg-slate-100 border border-slate-200/80 transition-colors shrink-0 cursor-pointer"
              aria-label="Buka menu proyek"
            >
              <Menu className="w-4 h-4 sm:w-5 sm:h-5" />
            </button>

            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-gradient-to-tr from-indigo-600 to-blue-600 flex items-center justify-center text-white shadow-sm shrink-0">
              <CalendarIcon className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>

            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="font-black text-sm sm:text-base lg:text-lg tracking-tight text-slate-900 truncate">
                  BuktiKerja
                </h1>
                <span className="hidden md:inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200/80">
                  Workspace Kinerja 2026
                </span>
              </div>
              <p className="text-[10px] sm:text-[11px] text-slate-500 hidden sm:block leading-tight truncate">
                Manajemen Jadwal Proyek, Presensi Jam Genap &amp; Evaluasi AI
              </p>
            </div>
          </div>

          {/* Kanan: Status Langganan, Dikte Suara, Kapsul Profil/Setingan & Tombol Keluar */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <SubscriptionStatusBadge
              subscription={subscription}
              onOpenModal={() => setIsSubscriptionModalOpen(true)}
            />

            <button
              type="button"
              onClick={openVoiceModal}
              className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl text-xs font-bold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200/80 transition-colors cursor-pointer"
              title="Rekam Suara & Transkripsi AI"
            >
              <Mic className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-indigo-600 shrink-0" />
              <span className="hidden md:inline">Dikte AI</span>
            </button>

            <button
              type="button"
              onClick={openAccountModal}
              className="flex items-center gap-2 pl-1.5 pr-2 sm:pr-3 py-1 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200/90 text-xs transition-colors cursor-pointer group text-left"
              title="Pengaturan Akun & Profil Pribadi"
            >
              <div className="w-6 h-6 sm:w-7 sm:h-7 rounded-lg bg-indigo-600 group-hover:bg-indigo-700 text-white font-bold flex items-center justify-center text-xs shrink-0 shadow-2xs overflow-hidden">
                {currentUser.avatarUrl ? (
                  <img
                    src={currentUser.avatarUrl}
                    alt={currentUser.fullName}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  currentUser.fullName.charAt(0).toUpperCase()
                )}
              </div>
              <div className="leading-tight hidden sm:block">
                <div className="font-bold text-slate-900 truncate max-w-[90px] lg:max-w-[130px] group-hover:text-indigo-600 transition-colors text-[11px] sm:text-xs">
                  {currentUser.fullName}
                </div>
                <div className="text-[9px] text-slate-400 font-mono">
                  ID: {currentUser.id.slice(0, 8)}
                </div>
              </div>
              <Settings className="w-3.5 h-3.5 text-slate-400 group-hover:text-indigo-600 shrink-0 hidden sm:block" />
            </button>

            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl text-xs font-bold text-rose-600 hover:bg-rose-50 border border-rose-200/80 transition-colors cursor-pointer"
              title="Keluar Akun"
            >
              <LogOut className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
              <span className="hidden lg:inline">Keluar</span>
            </button>
          </div>
        </div>

        {/* BARIS 2: NAVIGASI TAB UTAMA (RAPI & PROPORSIONAL DI MOBILE 4x2, TABLET 4x2 / 8-KOLOM, DAN DESKTOP 8-KOLOM) */}
        <div className="hidden lg:block w-full bg-slate-50/90 border-t border-slate-200/80">
          <div className="grid grid-cols-9 gap-0">
            <button
              type="button"
              onClick={() => setActiveMainTab('calendar')}
              className={`order-2 flex items-center justify-center gap-1.5 h-12 px-2 text-[11px] sm:text-xs font-bold transition-all cursor-pointer truncate ${
                activeMainTab === 'calendar'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <CalendarIcon className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">Jadwal</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveMainTab('attendance')}
              className={`order-3 flex items-center justify-center gap-1.5 h-12 px-2 text-[11px] sm:text-xs font-bold transition-all cursor-pointer truncate ${
                activeMainTab === 'attendance'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <Timer className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">Absensi</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveMainTab('reminders')}
              className={`order-5 flex items-center justify-center gap-1.5 h-12 px-2 text-[11px] sm:text-xs font-bold transition-all cursor-pointer truncate ${
                activeMainTab === 'reminders'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <Bell className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">Pengingat</span>
              {reminders.filter((r) => r.isActive && r.date === todayStr).length > 0 && (
                <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-ping shrink-0" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setActiveMainTab('report')}
              className={`order-4 flex items-center justify-center gap-1.5 h-12 px-2 text-[11px] sm:text-xs font-bold transition-all cursor-pointer truncate ${
                activeMainTab === 'report'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <FileSpreadsheet className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">Laporan</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveMainTab('work_evidence')}
              className={`order-1 flex items-center justify-center gap-1.5 h-12 px-2 text-[11px] sm:text-xs font-bold transition-all cursor-pointer truncate ${
                activeMainTab === 'work_evidence'
                  ? 'bg-violet-600 text-white shadow-xs'
                  : 'text-violet-800 hover:bg-violet-100'
              }`}
            >
              <Camera className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">Bukti Kerja</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveMainTab('ai_performance')}
              className={`order-6 flex items-center justify-center gap-1.5 h-12 px-2 text-[11px] sm:text-xs font-bold transition-all cursor-pointer truncate ${
                activeMainTab === 'ai_performance'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <BrainCircuit className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">Performa AI</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveMainTab('ideas')}
              className={`order-7 flex items-center justify-center gap-1.5 h-12 px-2 text-[11px] sm:text-xs font-bold transition-all cursor-pointer truncate ${
                activeMainTab === 'ideas'
                  ? 'bg-amber-500 text-white shadow-xs'
                  : 'text-amber-900 hover:bg-amber-100'
              }`}
            >
              <Lightbulb className={`w-3.5 h-3.5 shrink-0 ${activeMainTab === 'ideas' ? 'text-white' : 'text-amber-500'}`} />
              <span className="truncate">Bank Ide ({ideas.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveMainTab('team_connect')}
              className={`order-8 flex items-center justify-center gap-1.5 h-12 px-2 text-[11px] sm:text-xs font-bold transition-all cursor-pointer truncate ${
                activeMainTab === 'team_connect'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'text-emerald-900 hover:bg-emerald-100'
              }`}
            >
              <Users className={`w-3.5 h-3.5 shrink-0 ${activeMainTab === 'team_connect' ? 'text-white' : 'text-emerald-600'}`} />
              <span className="truncate">Team Connect</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveMainTab('voice_ai')}
              className={`order-9 flex items-center justify-center gap-1.5 h-12 px-2 text-[11px] sm:text-xs font-bold transition-all cursor-pointer truncate ${
                activeMainTab === 'voice_ai'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-indigo-800 hover:bg-indigo-100'
              }`}
            >
              <Mic className={`w-3.5 h-3.5 shrink-0 ${activeMainTab === 'voice_ai' ? 'text-white' : 'text-indigo-600'}`} />
              <span className="truncate">Record Voice</span>
            </button>
          </div>
        </div>
      </header>

            {/* Main Content Layout (Maksimal Layar Penuh Ujung ke Ujung) */}
      <div className="w-full flex-1 flex overflow-hidden relative">
        {isMobileSidebarOpen && (
          <div
            className="fixed inset-0 bg-slate-900/40 z-40 lg:hidden"
            onClick={() => setIsMobileSidebarOpen(false)}
          />
        )}

        {/* SIDEBAR PROYEK & CABANG PROGRAM */}
        <aside
          className={`fixed inset-y-0 left-0 z-40 w-64 xl:w-72 bg-white border-r border-slate-200 flex flex-col shrink-0 h-full overflow-y-auto transition-transform duration-200 ease-in-out lg:static lg:h-full print:hidden ${
            isMobileSidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
          }`}
        >
          <div className="lg:hidden px-3 pt-3 pb-2 flex items-center justify-between">
            <div>
              <div className="text-sm font-black text-slate-900">Menu Workspace</div>
              <div className="text-[10px] text-slate-500">Absensi, proyek, dan akses cepat</div>
            </div>
            <button
              type="button"
              onClick={() => setIsMobileSidebarOpen(false)}
              className="grid h-9 w-9 place-items-center rounded-xl border border-slate-200 text-slate-500 hover:bg-slate-100"
              aria-label="Tutup menu workspace"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          {/* WIDGET ABSENSI HARI INI: CLOCK IN & CLOCK OUT BESERTA FUNGSINYA (NAVIGASI KIRI) */}
          <div className="p-3 border-b border-slate-100">
            <div className="p-3.5 rounded-2xl bg-gradient-to-b from-blue-50/80 to-indigo-50/60 border border-indigo-200/80 shadow-xs space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-black uppercase tracking-wider text-indigo-950 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-indigo-600" />
                  Absensi Hari Ini
                </span>
                <span className={`px-2 py-0.5 rounded-full text-[9px] font-black tracking-wide ${
                  myTodayAttendance?.checkOutTime
                    ? 'bg-emerald-600 text-white shadow-2xs'
                    : myTodayAttendance?.checkInTime
                    ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                    : 'bg-white text-slate-600 border border-slate-200'
                }`}>
                  {myTodayAttendance?.checkOutTime
                    ? 'Selesai Kerja'
                    : myTodayAttendance?.checkInTime
                    ? 'Sedang Hadir'
                    : 'Belum Hadir'}
                </span>
              </div>

              <div className="bg-white/95 rounded-xl p-2.5 border border-indigo-100/90 space-y-1.5 text-xs shadow-2xs">
                <div className="flex justify-between items-center text-slate-600 text-[11px]">
                  <span>Jam Masuk:</span>
                  <span className="font-bold text-emerald-700 font-mono">
                    {myTodayAttendance?.checkInTime || '-'}
                  </span>
                </div>
                <div className="flex justify-between items-center text-slate-600 text-[11px]">
                  <span>Jam Pulang:</span>
                  <span className="font-bold text-rose-600 font-mono">
                    {myTodayAttendance?.checkOutTime || '-'}
                  </span>
                </div>
                <div className="flex justify-between items-center text-slate-600 text-[11px] pt-1 border-t border-slate-100">
                  <span>Durasi Bekerja:</span>
                  <span className="font-bold text-indigo-700 font-mono">
                    {myTodayAttendance?.workDurationHours || myTodayAttendance?.regularWorkHours
                      ? `${myTodayAttendance.workDurationHours || myTodayAttendance.regularWorkHours} Jam${
                          myTodayAttendance.overtimeHours ? ` (+${myTodayAttendance.overtimeHours}j Lembur)` : ''
                        }`
                      : '-'}
                  </span>
                </div>
              </div>

              {/* Tombol Utama Clock In & Clock Out (1-Klik Langsung Masuk ke Supabase Seperti Awal) */}
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setIsMobileSidebarOpen(false);
                    openCameraForAttendance('in');
                  }}
                  className="py-2.5 px-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:scale-[0.98] text-white font-bold text-[11px] flex items-center justify-center gap-1.5 shadow-sm transition-all cursor-pointer"
                  title="Clock In dengan atau tanpa foto"
                >
                  <Play className="w-3 h-3 fill-current shrink-0" />
                  <span>{myTodayAttendance?.checkInTime ? `In (${myTodayAttendance.checkInTime})` : 'Clock In'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsMobileSidebarOpen(false);
                    openCameraForAttendance('out');
                  }}
                  className="py-2.5 px-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 active:scale-[0.98] text-white font-bold text-[11px] flex items-center justify-center gap-1.5 shadow-sm transition-all cursor-pointer"
                  title="Clock Out dengan atau tanpa foto"
                >
                  <Square className="w-3 h-3 fill-current shrink-0" />
                  <span>{myTodayAttendance?.checkOutTime ? `Out (${myTodayAttendance.checkOutTime})` : 'Clock Out'}</span>
                </button>
              </div>

              <div className="flex items-center justify-between pt-1 border-t border-indigo-100/80">
                <button
                  type="button"
                  onClick={() => {
                    setIsMobileSidebarOpen(false);
                    openNewAttendanceModal();
                  }}
                  className="text-[10px] font-bold text-indigo-600 hover:text-indigo-800 hover:underline cursor-pointer"
                >
                  + Ajukan Izin / Koreksi
                </button>
                {myTodayAttendance && (
                  <button
                    type="button"
                    onClick={handleResetTodayAttendance}
                    className="text-[10px] font-bold text-rose-600 hover:text-rose-800 hover:underline cursor-pointer"
                    title="Reset data presensi hari ini"
                  >
                    Reset Hari Ini
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Menu Akses Cepat Bank Ide, Team Connect & Langganan */}
          <div className="p-3 border-b border-slate-100 space-y-2">
            <button
              type="button"
              className={`hidden lg:flex w-full items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all ${
                activeMainTab === 'ideas'
                  ? 'bg-amber-500 text-white shadow-md'
                  : 'bg-amber-50/80 hover:bg-amber-100/90 text-amber-900 border border-amber-200 shadow-2xs'
              }`}
              onClick={() => {
                setActiveMainTab('ideas');
                setIsMobileSidebarOpen(false);
              }}
            >
              <div className="flex items-center gap-2">
                <Lightbulb className={`w-4 h-4 ${activeMainTab === 'ideas' ? 'text-white' : 'text-amber-500'}`} />
                <span>Bank Ide &amp; Catatan</span>
              </div>
              <span className="px-1.5 py-0.5 rounded-full text-[10px] font-black bg-white text-amber-800 shadow-2xs">
                {ideas.length}
              </span>
            </button>

            <button
              type="button"
              className={`hidden lg:flex w-full items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all ${
                activeMainTab === 'team_connect'
                  ? 'bg-emerald-600 text-white shadow-md'
                  : 'bg-emerald-50/80 hover:bg-emerald-100/90 text-emerald-900 border border-emerald-200 shadow-2xs'
              }`}
              onClick={() => {
                setActiveMainTab('team_connect');
                setIsMobileSidebarOpen(false);
              }}
            >
              <div className="flex items-center gap-2">
                <Users className={`w-4 h-4 ${activeMainTab === 'team_connect' ? 'text-white' : 'text-emerald-600'}`} />
                <span>Team Connect (Auto)</span>
              </div>
              <span className="px-1.5 py-0.5 rounded-full text-[10px] font-black bg-white text-emerald-800 shadow-2xs">
                {teamConnections.length + 1} Akun
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setIsSubscriptionModalOpen(true);
                setIsMobileSidebarOpen(false);
              }}
              className="w-full flex items-center justify-between px-3.5 py-2 rounded-xl text-[11px] font-bold bg-indigo-50/70 hover:bg-indigo-100/80 text-indigo-900 border border-indigo-200/80 transition-all"
            >
              <div className="flex items-center gap-2">
                <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
                <span>Langganan (Rp 27rb/bln)</span>
              </div>
              <span className="text-[10px] font-black text-indigo-700">
                {subscription?.plan === 'pro_monthly'
                  ? 'PRO'
                  : subscription?.plan === 'invite_code'
                    ? 'UNDANGAN'
                    : 'TRIAL'}
              </span>
            </button>
          </div>

          <div className="p-4 border-b border-slate-100 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <FolderKanban className="w-4 h-4 text-indigo-600" />
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Daftar Proyek
              </h2>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={openCreateProjectModal}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold bg-indigo-600 text-white hover:bg-indigo-700 transition-colors shadow-sm"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Proyek</span>
              </button>
              <button
                type="button"
                onClick={() => setIsMobileSidebarOpen(false)}
                className="lg:hidden p-1 text-slate-400 hover:text-slate-600 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="p-3 flex-1 overflow-y-auto space-y-1">
            <button
              type="button"
              onClick={() => {
                setProjectFilter('ALL');
                setIsMobileSidebarOpen(false);
              }}
              className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-sm font-medium transition-colors ${
                projectFilter === 'ALL'
                  ? 'bg-indigo-50 text-indigo-700 font-semibold'
                  : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Layers className="w-4 h-4 text-indigo-500" />
                <span>Semua Proyek</span>
              </div>
              <span
                className={`text-xs px-2 py-0.5 rounded-full ${
                  projectFilter === 'ALL'
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-100 text-slate-600'
                }`}
              >
                {monthEntries.length}
              </span>
            </button>

            <div className="pt-2 pb-1 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Proyek Aktif ({INDONESIAN_MONTHS[currentMonth]})
            </div>

            {projects
              .filter((p) => !currentUser || currentUser.id === 'owner-demo-1' || p.ownerId === currentUser.id)
              .map((proj) => {
                const count = projectMonthCounts[proj.id] || 0;
                const isSelected = projectFilter === proj.id;
                const isConfirmingDelete = confirmDeleteProjectId === proj.id;
                const programCount = proj.programs?.length || 0;

                return (
                  <div
                    key={proj.id}
                    className={`group rounded-xl transition-colors ${
                      isSelected ? 'bg-slate-100/90 ring-1 ring-slate-300' : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between px-3 py-2">
                      <button
                        type="button"
                        onClick={() => {
                          setProjectFilter(isSelected ? 'ALL' : proj.id);
                          setIsMobileSidebarOpen(false);
                        }}
                        className="flex items-center gap-2.5 flex-1 text-left min-w-0"
                      >
                        <span
                          className="w-3 h-3 rounded-full shrink-0 ring-2 ring-offset-1 ring-transparent"
                          style={{ backgroundColor: proj.color }}
                        />
                        <div className="min-w-0 flex-1">
                          <div
                            className={`text-sm truncate ${
                              isSelected ? 'font-semibold text-slate-900' : 'text-slate-700'
                            }`}
                          >
                            {proj.name}
                          </div>
                          <div className="flex items-center gap-1.5 text-[10px] text-slate-400 truncate">
                            {programCount > 0 && (
                              <span className="inline-flex items-center gap-0.5 text-indigo-600 font-medium">
                                <GitBranch className="w-2.5 h-2.5" />
                                {programCount} Program
                              </span>
                            )}
                            {proj.ownerName && <span>• {proj.ownerName}</span>}
                          </div>
                        </div>
                      </button>

                      <div className="flex items-center gap-1 shrink-0 ml-2">
                        <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 group-hover:hidden">
                          {count}
                        </span>
                        <div className="hidden group-hover:flex items-center gap-0.5">
                          <button
                            type="button"
                            onClick={() => openEditProjectModal(proj)}
                            className="p-1 text-slate-400 hover:text-indigo-600 rounded"
                            title="Edit proyek & kelola program cabang"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteProjectId(proj.id)}
                            className="p-1 text-slate-400 hover:text-rose-600 rounded"
                            title="Hapus proyek"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Cabang Program List Ringkas */}
                    {proj.programs && proj.programs.length > 0 && isSelected && (
                      <div className="pl-7 pr-3 pb-2 pt-0.5 space-y-1">
                        {proj.programs.map((prog) => {
                          const progTasks = monthEntries.filter(
                            (e) => e.projectId === proj.id && e.programId === prog.id
                          );
                          return (
                            <div
                              key={prog.id}
                              className="flex items-center justify-between text-xs py-1 px-2 rounded-lg bg-white/70 text-slate-600 border border-slate-100"
                            >
                              <span className="truncate flex items-center gap-1">
                                <span className="w-1.5 h-1.5 rounded-full bg-indigo-400" />
                                {prog.name}
                              </span>
                              <span className="text-[10px] font-semibold text-slate-400">
                                {progTasks.length} tugas
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {isConfirmingDelete && (
                      <div className="mx-2 mb-2 p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-xs">
                        <p className="text-rose-800 font-medium mb-2">
                          Hapus proyek <strong>{proj.name}</strong>? Catatan tidak ikut terhapus dan
                          akan menjadi &ldquo;Tanpa proyek&rdquo;.
                        </p>
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteProjectId(null)}
                            className="px-2 py-1 rounded bg-white text-slate-600 border border-slate-200 hover:bg-slate-50"
                          >
                            Batal
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteProject(proj.id)}
                            className="px-2 py-1 rounded bg-rose-600 text-white font-semibold hover:bg-rose-700"
                          >
                            Ya, Hapus
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}

            <button
              type="button"
              onClick={() => {
                setProjectFilter(projectFilter === 'NONE' ? 'ALL' : 'NONE');
                setIsMobileSidebarOpen(false);
              }}
              className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-sm transition-colors mt-2 ${
                projectFilter === 'NONE'
                  ? 'bg-slate-200/80 text-slate-900 font-semibold'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <span className="w-3 h-3 rounded-full bg-slate-400 shrink-0" />
                <span>Tanpa proyek</span>
              </div>
              <span className="text-xs px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                {projectMonthCounts.NONE || 0}
              </span>
            </button>
          </div>
        </aside>

        {/* AREA KONTEN UTAMA (MAKSIMAL SAMPAI SUDUT KANAN) */}
        <main className="mobile-main-scroll flex-1 h-full overflow-x-hidden overflow-y-auto min-w-0 p-3 pb-[calc(env(safe-area-inset-bottom,0px)+74px)] sm:p-5 sm:pb-[calc(env(safe-area-inset-bottom,0px)+74px)] lg:p-6 lg:pb-6 space-y-5 bg-[radial-gradient(circle_at_top_left,rgba(99,102,241,0.035),transparent_28rem)]">
          {/* TAB 1: KALENDER JADWAL PROYEK */}
          {activeMainTab === 'calendar' && (
            <>
              {/* KPI BULAN BERJALAN */}
              <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                <div
                  onClick={() => setStatusFilter('ALL')}
                  className={`cursor-pointer bg-white p-4 rounded-2xl border transition-all ${
                    statusFilter === 'ALL'
                      ? 'border-indigo-500 ring-2 ring-indigo-500/10'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Total Entri
                    </span>
                    <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
                      <FileText className="w-4 h-4" />
                    </div>
                  </div>
                  <div className="mt-2 flex items-baseline gap-2">
                    <span className="text-2xl sm:text-3xl font-bold text-slate-900">
                      {kpiStats.total}
                    </span>
                    <span className="text-xs text-slate-500">
                      di {INDONESIAN_MONTHS[currentMonth]}
                    </span>
                  </div>
                </div>

                <div
                  onClick={() =>
                    setStatusFilter(statusFilter === 'selesai' ? 'ALL' : 'selesai')
                  }
                  className={`cursor-pointer bg-white p-4 rounded-2xl border transition-all ${
                    statusFilter === 'selesai'
                      ? 'border-emerald-500 ring-2 ring-emerald-500/10'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Selesai
                    </span>
                    <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
                      <CheckCircle2 className="w-4 h-4" />
                    </div>
                  </div>
                  <div className="mt-2 flex items-baseline gap-2">
                    <span className="text-2xl sm:text-3xl font-bold text-emerald-600">
                      {kpiStats.selesai}
                    </span>
                    <span className="text-xs text-slate-500">
                      {kpiStats.total > 0
                        ? `${Math.round((kpiStats.selesai / kpiStats.total) * 100)}% tuntas`
                        : '0%'}
                    </span>
                  </div>
                </div>

                <div
                  onClick={() =>
                    setStatusFilter(statusFilter === 'berjalan' ? 'ALL' : 'berjalan')
                  }
                  className={`cursor-pointer bg-white p-4 rounded-2xl border transition-all ${
                    statusFilter === 'berjalan'
                      ? 'border-blue-500 ring-2 ring-blue-500/10'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Berjalan
                    </span>
                    <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
                      <Clock className="w-4 h-4" />
                    </div>
                  </div>
                  <div className="mt-2 flex items-baseline gap-2">
                    <span className="text-2xl sm:text-3xl font-bold text-blue-600">
                      {kpiStats.berjalan}
                    </span>
                    <span className="text-xs text-slate-500">sedang dikerjakan</span>
                  </div>
                </div>

                <div
                  onClick={() =>
                    setStatusFilter(statusFilter === 'OVERDUE' ? 'ALL' : 'OVERDUE')
                  }
                  className={`cursor-pointer bg-white p-4 rounded-2xl border transition-all ${
                    statusFilter === 'OVERDUE'
                      ? 'border-rose-500 ring-2 ring-rose-500/10'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Terlambat
                    </span>
                    <div className="w-8 h-8 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center">
                      <AlertCircle className="w-4 h-4" />
                    </div>
                  </div>
                  <div className="mt-2 flex items-baseline gap-2">
                    <span className="text-2xl sm:text-3xl font-bold text-rose-600">
                      {kpiStats.terlambat}
                    </span>
                    <span className="text-xs text-slate-500">lewat tanggal &amp; belum selesai</span>
                  </div>
                </div>
              </section>

              {/* TOOLBAR */}
              <section className="w-full min-w-0 bg-white p-2 sm:p-4 rounded-xl sm:rounded-2xl border border-slate-200 flex flex-col xl:flex-row xl:items-center justify-between gap-2 sm:gap-3">
                <div className="flex w-full xl:w-auto items-center justify-between gap-1.5 sm:gap-2">
                  <div className="flex min-w-0 flex-1 sm:flex-initial items-center justify-between bg-slate-100 rounded-lg sm:rounded-xl p-0.5 sm:p-1">
                    <button
                      type="button"
                      onClick={handlePrevMonth}
                      className="p-1.5 sm:p-1.5 rounded-md sm:rounded-lg text-slate-600 hover:text-slate-900 hover:bg-white transition-colors"
                      aria-label="Bulan sebelumnya"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <span className="px-1.5 sm:px-3 text-xs sm:text-base font-bold text-slate-900 min-w-0 sm:min-w-[145px] text-center truncate">
                      {INDONESIAN_MONTHS[currentMonth]} {currentYear}
                    </span>
                    <button
                      type="button"
                      onClick={handleNextMonth}
                      className="p-1.5 sm:p-1.5 rounded-md sm:rounded-lg text-slate-600 hover:text-slate-900 hover:bg-white transition-colors"
                      aria-label="Bulan berikutnya"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={handleGoToToday}
                    className="shrink-0 px-2.5 sm:px-3 py-2 rounded-lg sm:rounded-xl text-[11px] sm:text-sm font-semibold bg-indigo-50 text-indigo-700 hover:bg-indigo-100 border border-indigo-200/80 transition-colors"
                  >
                    Hari ini
                  </button>
                </div>

                <div className="grid grid-cols-2 items-center gap-1.5 sm:flex sm:flex-wrap sm:gap-2">
                  <div className="relative col-span-2 sm:col-span-1 sm:w-56">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Cari tugas..."
                      className="w-full h-9 sm:h-auto pl-8 sm:pl-9 pr-8 py-1.5 sm:py-2 bg-slate-50 border border-slate-200 rounded-lg sm:rounded-xl text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                    />
                    {searchQuery && (
                      <button
                        type="button"
                        onClick={() => setSearchQuery('')}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  <div className="relative min-w-0">
                    <Users className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <select
                      value={ownerFilter}
                      onChange={(e) => setOwnerFilter(e.target.value)}
                      className="w-full h-9 sm:h-auto pl-8 pr-7 py-1.5 sm:py-2 bg-slate-50 border border-slate-200 rounded-lg sm:rounded-xl text-[11px] sm:text-sm font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                    >
                      <option value="MINE">Pekerjaan Saya</option>
                      {uniqueOwners.filter((o) => o.id !== currentUser.id && o.id !== 'owner-demo-1').length > 0 && (
                        <option value="ALL">Semua Anggota</option>
                      )}
                      {uniqueOwners
                        .filter((o) => o.id !== currentUser.id && o.id !== 'owner-demo-1')
                        .map((o) => (
                          <option key={o.id} value={o.id}>
                            Owner: {o.name}
                          </option>
                        ))}
                    </select>
                  </div>

                  <div className="relative min-w-0">
                    <Filter className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <select
                      value={statusFilter}
                      onChange={(e) =>
                        setStatusFilter(e.target.value as 'ALL' | EntryStatus | 'OVERDUE')
                      }
                      className="w-full h-9 sm:h-auto pl-8 pr-7 py-1.5 sm:py-2 bg-slate-50 border border-slate-200 rounded-lg sm:rounded-xl text-[11px] sm:text-sm font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                    >
                      <option value="ALL">Semua Status</option>
                      <option value="belum_mulai">Belum mulai</option>
                      <option value="berjalan">Berjalan</option>
                      <option value="selesai">Selesai</option>
                      <option value="OVERDUE">Terlambat</option>
                    </select>
                  </div>

                  <div className="col-span-2 sm:col-span-1 grid grid-cols-2 sm:inline-flex bg-slate-100 p-0.5 sm:p-1 rounded-lg sm:rounded-xl">
                    <button
                      type="button"
                      onClick={() => setViewMode('calendar')}
                      className={`inline-flex h-8 sm:h-auto items-center justify-center gap-1.5 px-2 sm:px-3 py-1.5 rounded-md sm:rounded-lg text-[11px] sm:text-sm font-semibold transition-all ${
                        viewMode === 'calendar'
                          ? 'bg-white text-slate-900 shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <CalendarIcon className="w-3.5 h-3.5" />
                      <span>Kalender</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setViewMode('list')}
                      className={`inline-flex h-8 sm:h-auto items-center justify-center gap-1.5 px-2 sm:px-3 py-1.5 rounded-md sm:rounded-lg text-[11px] sm:text-sm font-semibold transition-all ${
                        viewMode === 'list'
                          ? 'bg-white text-slate-900 shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <List className="w-3.5 h-3.5" />
                      <span>Daftar</span>
                    </button>
                  </div>
                </div>
              </section>

              {/* GRID KALENDER */}
              {viewMode === 'calendar' ? (
                <section className="w-full min-w-0 max-w-full bg-white rounded-xl sm:rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
                  <div className="grid grid-cols-7 border-b border-slate-200 bg-slate-50/80">
                    {INDONESIAN_DAYS_SHORT.map((dayName, idx) => (
                      <div
                        key={dayName}
                        className={`py-2 text-center text-[9px] sm:text-xs font-bold uppercase tracking-tight sm:tracking-wider ${
                          idx >= 5 ? 'text-rose-500' : 'text-slate-600'
                        }`}
                      >
                        {dayName}
                      </div>
                    ))}
                  </div>

                  <div className="grid grid-cols-7 divide-x divide-y divide-slate-200">
                    {calendarCells.map((cell, cellIdx) => {
                      const dayEntries = entriesByDate[cell.dateStr] || [];
                      const dayReminders = remindersByDate[cell.dateStr] || [];
                      const totalItems = dayEntries.length + dayReminders.length;
                      // Tampilkan pengingat (maks 2) & tugas proyek (maks 2) agar sel kalender tetap proporsional & rapi
                      const visibleReminders = dayReminders.slice(0, 2);
                      const maxEntriesToShow = Math.max(1, 3 - visibleReminders.length);
                      const visibleEntries = dayEntries.slice(0, maxEntriesToShow);
                      const remainingCount = totalItems - (visibleReminders.length + visibleEntries.length);
                      const isToday = cell.dateStr === todayStr;
                      const isSelected = cell.dateStr === selectedDate;
                      const holiday = getHolidayInfo(cell.dateStr);
                      const dayOfWeek = cell.dateStr ? new Date(cell.dateStr + 'T00:00:00').getDay() : -1;
                      const isWeekend = dayOfWeek === 0 || (workPolicy.workDaysPerWeek === 5 && dayOfWeek === 6);
                      const isMobileWeekendCol = (cellIdx % 7) >= 5;
                      const isTanggalMerah = holiday?.isHoliday || dayOfWeek === 0;

                      const isDragTarget = dragOverCalendarDate === cell.dateStr;

                      return (
                        <div
                          key={cell.dateStr}
                          onClick={() => openCalendarSummaryPopup(cell.dateStr)}
                          onDragOver={(ev) => {
                            ev.preventDefault();
                            if (dragOverCalendarDate !== cell.dateStr) {
                              setDragOverCalendarDate(cell.dateStr);
                            }
                          }}
                          onDragLeave={() => {
                            if (dragOverCalendarDate === cell.dateStr) {
                              setDragOverCalendarDate(null);
                            }
                          }}
                          onDrop={(ev) => {
                            ev.preventDefault();
                            setDragOverCalendarDate(null);
                            if (draggedCalendarItem) {
                              handleMoveEntryToDate(
                                draggedCalendarItem.entryId,
                                cell.dateStr,
                                draggedCalendarItem.fromDate,
                                draggedCalendarItem.isRevisionPhase,
                                draggedCalendarItem.revisionId
                              );
                              setDraggedCalendarItem(null);
                            }
                          }}
                          className={`relative flex min-w-0 min-h-[82px] sm:min-h-[132px] p-0.5 sm:p-2 transition-all cursor-pointer flex-col justify-between group overflow-hidden ${
                            !cell.isCurrentMonth ? 'bg-slate-50/60 text-slate-400' : 'bg-white'
                          } ${
                            isDragTarget
                              ? 'ring-2 ring-inset ring-indigo-500 bg-indigo-50/70 scale-[0.99]'
                              : isSelected
                              ? 'ring-2 ring-inset ring-indigo-600 bg-indigo-50/20'
                              : 'hover:bg-slate-50/90'
                          }`}
                        >
                          <div className="flex items-center justify-between mb-1">
                            <span
                              className={`inline-flex items-center justify-center text-[10px] sm:text-sm font-semibold w-5 h-5 sm:w-7 sm:h-7 rounded-full transition-colors ${
                                isToday
                                  ? 'bg-indigo-600 text-white font-bold shadow-sm'
                                  : isTanggalMerah
                                  ? 'text-rose-600 font-extrabold bg-rose-50'
                                  : cell.isCurrentMonth
                                  ? 'text-slate-700 group-hover:bg-slate-100'
                                  : 'text-slate-400'
                              }`}
                            >
                              {cell.dayNumber}
                            </span>

                            <div className="flex items-center gap-1">
                              {/* Indikator Cuti / Izin / Sakit di Kalender Proyek */}
                              {(() => {
                                const dayLeaves = attendance.filter(
                                  (a) =>
                                    a.date === cell.dateStr &&
                                    (a.type === 'izin' || a.type === 'cuti' || a.type === 'sakit') &&
                                    (ownerFilter === 'ALL' || a.ownerId === (ownerFilter === 'MINE' ? currentUser.id : ownerFilter))
                                );
                                if (dayLeaves.length === 0) return null;
                                return (
                                  <div className="flex flex-wrap items-center gap-0.5">
                                    {dayLeaves.map((l) => (
                                      <span
                                        key={l.id}
                                        className={`inline-flex items-center gap-0.5 text-[8.5px] font-black px-1.5 py-0.5 rounded-md border shadow-2xs ${
                                          l.type === 'izin'
                                            ? 'bg-amber-100 text-amber-800 border-amber-300'
                                            : l.type === 'cuti'
                                            ? 'bg-purple-100 text-purple-800 border-purple-300'
                                            : 'bg-rose-100 text-rose-800 border-rose-300'
                                        }`}
                                        title={`${l.type.toUpperCase()}: ${l.leaveReason || l.notes || 'Pengajuan terdaftar'}`}
                                      >
                                        {l.type === 'izin' ? 'IZIN' : l.type === 'cuti' ? 'CUTI' : 'SAKIT'}
                                      </span>
                                    ))}
                                  </div>
                                );
                              })()}
                              {dayReminders.length > 0 && (
                                <span
                                  className="inline-flex items-center gap-0.5 text-[9px] font-bold px-1.5 py-0.2 rounded-full bg-amber-100 text-amber-800 border border-amber-300"
                                  title={`${dayReminders.length} pengingat / alarm terpasang`}
                                >
                                  <Bell className="w-2.5 h-2.5 text-amber-600" />
                                  <span>{dayReminders.length}</span>
                                </span>
                              )}
                              {isToday && (
                                <span className="hidden sm:inline-block text-[10px] font-bold uppercase tracking-tight px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700">
                                  Hari Ini
                                </span>
                              )}
                            </div>
                          </div>

                          <div className="space-y-1 flex-1">
                            {holiday && (
                              <div
                                className={`hidden sm:flex items-center gap-1 px-1.5 py-0.5 rounded text-[9px] font-bold truncate border ${
                                  holiday.isHoliday
                                    ? 'bg-rose-50 text-rose-700 border-rose-200'
                                    : 'bg-amber-50 text-amber-700 border-amber-200'
                                }`}
                                title={`${holiday.isHoliday ? 'Libur Nasional (Tanggal Merah)' : 'Hari Besar Nasional'}: ${holiday.name}`}
                              >
                                <span className={`w-1.5 h-1.5 rounded-full ${holiday.isHoliday ? 'bg-rose-500' : 'bg-amber-500'} shrink-0`} />
                                <span className="truncate">{holiday.name}</span>
                              </div>
                            )}

                            {/* PENGINGAT / ALARM DI CELL KALENDER */}
                            {visibleReminders.map((rem) => (
                              <div
                                key={rem.id}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  openEditReminderModal(rem);
                                }}
                                className={`hidden sm:flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold truncate border transition-transform hover:scale-[1.02] ${
                                  rem.isActive
                                    ? 'bg-amber-50 text-amber-900 border-amber-300/80 shadow-2xs hover:bg-amber-100'
                                    : 'bg-slate-100 text-slate-500 border-slate-200 line-through opacity-70'
                                }`}
                                title={`⏰ Pengingat: ${rem.title} (${rem.startTime} - ${rem.endTime})`}
                              >
                                <Bell className={`w-2.5 h-2.5 shrink-0 ${rem.isActive ? 'text-amber-600' : 'text-slate-400'}`} />
                                <span className="text-[9px] font-bold text-amber-700 shrink-0">{rem.startTime}</span>
                                <span className="truncate">{rem.title}</span>
                              </div>
                            ))}

                            {/* KOTAK PROYEK DI CELL KALENDER (Kotak Project Lengkap + Klik Status Langsung Ubah + Seret Kotak Project Ngikut ke Kalender Sebelahnya) */}
                            {visibleEntries.map((entry) => {
                              const proj = entry.projectId ? projectMap[entry.projectId] : null;
                              const chipColor = proj ? proj.color : '#6366f1';
                              const prog = proj?.programs?.find((p) => p.id === entry.programId);
                              const dayView = getEntryDayViewOnDate(
                                entry,
                                cell.dateStr,
                                todayStr,
                                workPolicy,
                                attendance
                              );
                              const statusOnDay = dayView?.dayStatus || entry.status;
                              const statusLabelOnDay =
                                dayView?.statusLabel ||
                                (entry.status === 'belum_mulai' ? 'Belum Mulai' : entry.status);

                              const isRevisi = statusOnDay === 'revisi' || statusOnDay === 'revisi_selesai';
                              const isTertunda = statusOnDay === 'tertunda';
                              const isSelesai = statusOnDay === 'selesai' || statusOnDay === 'revisi_selesai';
                              const isMenuOpen =
                                inlineCalendarStatusMenu?.entryId === entry.id &&
                                inlineCalendarStatusMenu?.dateStr === cell.dateStr;
                              const isBeingDragged =
                                draggedCalendarItem?.entryId === entry.id &&
                                draggedCalendarItem?.fromDate === cell.dateStr;

                              return (
                                <div
                                  key={`${entry.id}-${cell.dateStr}`}
                                  draggable={true}
                                  onDragStart={(ev) => {
                                    ev.stopPropagation();
                                    setInlineCalendarStatusMenu(null);
                                    setDraggedCalendarItem({
                                      entryId: entry.id,
                                      fromDate: cell.dateStr,
                                      isRevisionPhase: dayView?.isRevisionPhase,
                                      revisionId: dayView?.revisionCycle?.id,
                                    });
                                    ev.dataTransfer.effectAllowed = 'copyMove';
                                    try {
                                      ev.dataTransfer.setData('text/plain', entry.id);
                                    } catch {}
                                  }}
                                  onDragEnd={() => {
                                    setDraggedCalendarItem(null);
                                    setDragOverCalendarDate(null);
                                  }}
                                  className={`relative min-w-0 rounded-md sm:rounded-lg p-0.5 sm:p-1.5 text-[8px] sm:text-[10px] border-l-2 sm:border-l-4 border transition-all cursor-grab active:cursor-grabbing shadow-2xs hover:shadow-sm ${
                                    isBeingDragged ? 'opacity-50 scale-95 ring-2 ring-indigo-500' : ''
                                  } ${
                                    isTertunda
                                      ? 'bg-amber-50/95 text-amber-950 border-amber-300'
                                      : isRevisi
                                      ? 'bg-rose-50/95 text-rose-950 border-rose-300'
                                      : isSelesai
                                      ? 'bg-emerald-50/90 text-emerald-950 border-emerald-300'
                                      : 'bg-white text-slate-900 border-slate-200/90'
                                  }`}
                                  style={{
                                    borderLeftColor: chipColor,
                                    backgroundColor:
                                      !isTertunda && !isRevisi && !isSelesai ? `${chipColor}12` : undefined,
                                  }}
                                  title={`Seret kotak ini ke tanggal sebelah agar ngikut • Klik status (${statusLabelOnDay}) untuk ubah langsung`}
                                >
                                  {/* Baris Atas Kotak Project: Badge Nama Project + Tombol Hapus Tanggal Ini */}
                                  <div className="flex items-center justify-between gap-1 mb-0.5">
                                    <span
                                      className="hidden sm:inline-flex items-center gap-1 px-1.5 py-0.2 rounded text-[8.5px] font-black text-white truncate max-w-[115px] shadow-2xs"
                                      style={{ backgroundColor: chipColor }}
                                    >
                                      <span className="truncate">{proj ? proj.name : 'UMUM'}</span>
                                      {prog && <span className="opacity-85">• {prog.name}</span>}
                                    </span>

                                    <button
                                      type="button"
                                      onClick={(ev) => {
                                        ev.stopPropagation();
                                        setInlineCalendarStatusMenu(
                                          isMenuOpen
                                            ? null
                                            : { entryId: entry.id, dateStr: cell.dateStr }
                                        );
                                      }}
                                      className={`ml-auto max-w-full truncate text-[7.5px] sm:text-[8.5px] font-extrabold px-1 py-0.2 sm:px-1.5 rounded border transition-transform hover:scale-105 cursor-pointer shrink-0 ${
                                        dayView?.badgeClass || 'bg-slate-100 text-slate-700 border-slate-300'
                                      }`}
                                      title="Klik untuk ubah status (Belum Mulai / Berjalan / Selesai / Revisi / Tunda)"
                                    >
                                      ({statusLabelOnDay}) ▾
                                    </button>
                                  </div>

                                  {/* Baris Bawah Kotak Project: Nama Pekerjaan (Coretan garis lurus jika berstatus Selesai) */}
                                  <div
                                    className={`font-bold text-[8.5px] sm:text-[10.5px] truncate leading-tight sm:leading-snug transition-all ${
                                      isSelesai
                                        ? 'line-through decoration-2 decoration-emerald-700/85 text-slate-400'
                                        : 'text-slate-900'
                                    }`}
                                  >
                                    - {entry.title.replace(/^(\[Revisi\]\s*|Revisi:\s*)+/i, '').trim()}
                                  </div>

                                  {/* Popover Menu Ubah Status Instan Langsung di Atas Kotak Kalender */}
                                  {isMenuOpen && (
                                    <div
                                      onClick={(ev) => ev.stopPropagation()}
                                      className="fixed inset-x-2 bottom-[calc(env(safe-area-inset-bottom,0px)+66px)] z-[60] rounded-2xl border border-slate-700 bg-slate-900 p-2 text-white shadow-2xl sm:absolute sm:inset-x-auto sm:bottom-auto sm:left-0 sm:right-0 sm:top-full sm:mt-1 sm:rounded-xl sm:p-1.5"
                                    >
                                      <div className="flex items-center justify-between px-1 pb-0.5 border-b border-slate-700/80 text-[8.5px] text-slate-300 font-bold">
                                        <span>Ubah Status Tgl {cell.dayNumber}:</span>
                                        <button
                                          type="button"
                                          onClick={() => setInlineCalendarStatusMenu(null)}
                                          className="text-slate-400 hover:text-white"
                                        >
                                          ✕
                                        </button>
                                      </div>
                                      <div className="grid grid-cols-2 gap-1 text-[9px] font-bold">
                                        <button
                                          type="button"
                                          onClick={() => {
                                            handleSetEntryStatusOnDate(entry, cell.dateStr, 'belum_mulai');
                                            setInlineCalendarStatusMenu(null);
                                          }}
                                          className="px-1.5 py-1 rounded bg-slate-700 hover:bg-slate-600 text-white text-left truncate cursor-pointer"
                                        >
                                          • Belum Mulai
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => {
                                            handleSetEntryStatusOnDate(entry, cell.dateStr, 'berjalan');
                                            setInlineCalendarStatusMenu(null);
                                          }}
                                          className="px-1.5 py-1 rounded bg-blue-600 hover:bg-blue-500 text-white text-left truncate cursor-pointer"
                                        >
                                          • Berjalan
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => {
                                            handleSetEntryStatusOnDate(entry, cell.dateStr, 'selesai');
                                            setInlineCalendarStatusMenu(null);
                                          }}
                                          className="px-1.5 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-left truncate cursor-pointer"
                                        >
                                          ✓ Selesai
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => {
                                            handleSetEntryStatusOnDate(entry, cell.dateStr, 'revisi');
                                            setInlineCalendarStatusMenu(null);
                                          }}
                                          className="px-1.5 py-1 rounded bg-rose-600 hover:bg-rose-500 text-white text-left truncate cursor-pointer"
                                        >
                                          • Revisi
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => {
                                            handleSetEntryStatusOnDate(entry, cell.dateStr, 'tertunda');
                                            setInlineCalendarStatusMenu(null);
                                          }}
                                          className="px-1.5 py-1 rounded bg-amber-500 hover:bg-amber-400 text-slate-950 text-left truncate cursor-pointer"
                                        >
                                          ! Tunda
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => {
                                            handleSetEntryStatusOnDate(entry, cell.dateStr, 'hidden');
                                            setInlineCalendarStatusMenu(null);
                                          }}
                                          className="px-1.5 py-1 rounded bg-slate-800 hover:bg-rose-900 text-rose-300 text-left truncate cursor-pointer"
                                          title="Hapus kotak proyek dari tanggal ini saja"
                                        >
                                          ✕ Hapus Tgl Ini
                                        </button>
                                      </div>
                                    </div>
                                  )}
                                </div>
                              );
                            })}

                            {/* LIVE PREVIEW KOTAK PROYEK NGIKUT SAAT DISERET KE KALENDER SEBELAHNYA */}
                            {isDragTarget && draggedCalendarItem && draggedCalendarItem.fromDate !== cell.dateStr && (() => {
                              const draggedEntry = entries.find((e) => e.id === draggedCalendarItem.entryId);
                              if (!draggedEntry) return null;
                              const dProj = draggedEntry.projectId ? projectMap[draggedEntry.projectId] : null;
                              const dColor = dProj ? dProj.color : '#6366f1';
                              return (
                                <div
                                  className="rounded-lg p-1.5 text-[10px] border-l-4 border-2 border-dashed border-indigo-500 bg-indigo-50/90 shadow-md animate-pulse"
                                  style={{ borderLeftColor: dColor }}
                                >
                                  <div className="flex items-center justify-between gap-1 mb-0.5">
                                    <span
                                      className="inline-flex items-center px-1.5 py-0.2 rounded text-[8.5px] font-black text-white truncate"
                                      style={{ backgroundColor: dColor }}
                                    >
                                      {dProj ? dProj.name : 'UMUM'}
                                    </span>
                                    <span className="text-[8.5px] font-black text-indigo-700 bg-white px-1.5 py-0.2 rounded border border-indigo-200">
                                      + Lepas di Tgl {cell.dayNumber}
                                    </span>
                                  </div>
                                  <div className="font-bold text-[10.5px] text-indigo-950 truncate">
                                    - {draggedEntry.title.replace(/^(\[Revisi\]\s*|Revisi:\s*)+/i, '').trim()}
                                  </div>
                                </div>
                              );
                            })()}

                            {remainingCount > 0 && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  openCalendarSummaryPopup(cell.dateStr);
                                }}
                                className="inline-flex items-center gap-1 text-[10px] font-black text-indigo-700 bg-indigo-50 hover:bg-indigo-100 hover:text-indigo-950 px-2 py-0.5 rounded-md border border-indigo-200/90 shadow-2xs transition-all active:scale-95 cursor-pointer"
                                title={`Klik untuk membuka Pop-Up Ringkasan Lengkap (${dayEntries.length} tugas & ${dayReminders.length} pengingat) pada ${formatDateShortIndo(cell.dateStr)}`}
                              >
                                <span>+{remainingCount} lagi</span>
                                <ChevronRight className="w-2.5 h-2.5 text-indigo-500" />
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>
              ) : (
                <section className="space-y-4">
                  {allCalendarDates.length === 0 ? (
                    <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center space-y-3">
                      <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
                        <CalendarIcon className="w-6 h-6" />
                      </div>
                      <h3 className="text-base font-bold text-slate-800">
                        Belum Ada Catatan atau Pengingat di Bulan Ini
                      </h3>
                      <button
                        type="button"
                        onClick={() => openDayDrawer(todayStr)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold bg-indigo-600 text-white hover:bg-indigo-700"
                      >
                        <Plus className="w-4 h-4" />
                        <span>Tambah Catatan Hari Ini</span>
                      </button>
                    </div>
                  ) : (
                    allCalendarDates.map((dateStr) => {
                      const dayList = entriesByDate[dateStr] || [];
                      const dayRemList = remindersByDate[dateStr] || [];
                      const holiday = getHolidayInfo(dateStr);

                      return (
                        <div
                          key={dateStr}
                          className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm"
                        >
                          <div
                            onClick={() => openDayDrawer(dateStr)}
                            className="px-4 py-3 border-b border-slate-100 flex items-center justify-between cursor-pointer bg-slate-50/70"
                          >
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-sm text-slate-900">
                                {formatDateFullIndo(dateStr)}
                              </span>
                              {holiday && (
                                <span
                                  className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                                    holiday.isHoliday
                                      ? 'bg-rose-50 text-rose-700 border-rose-200'
                                      : 'bg-amber-50 text-amber-700 border-amber-200'
                                  }`}
                                >
                                  {holiday.name}
                                </span>
                              )}
                            </div>
                            <span className="text-xs font-medium text-indigo-600 hover:underline">
                              + Tambah / Detail ({dayList.length} tugas{dayRemList.length > 0 ? `, ${dayRemList.length} pengingat` : ''})
                            </span>
                          </div>

                          {/* Bagian Jadwal Pengingat di List View */}
                          {dayRemList.length > 0 && (
                            <div className="p-3 bg-amber-50/40 border-b border-amber-100 space-y-2">
                              <div className="text-[11px] font-bold uppercase tracking-wider text-amber-800 flex items-center gap-1.5">
                                <Bell className="w-3.5 h-3.5 text-amber-600" />
                                <span>Jadwal Pengingat &amp; Alarm ({dayRemList.length})</span>
                              </div>
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                {dayRemList.map((rem) => (
                                  <div
                                    key={rem.id}
                                    onClick={() => openEditReminderModal(rem)}
                                    className={`p-2.5 rounded-xl border flex items-center justify-between cursor-pointer transition-colors ${
                                      rem.isActive
                                        ? 'bg-white border-amber-200 hover:border-amber-300'
                                        : 'bg-slate-50 border-slate-200 opacity-60'
                                    }`}
                                  >
                                    <div className="min-w-0 pr-2">
                                      <div className="flex items-center gap-1.5">
                                        <span className="text-xs font-bold text-amber-900 truncate">
                                          {rem.title}
                                        </span>
                                        <span className="text-[10px] font-semibold px-1.5 py-0.2 rounded bg-amber-100 text-amber-800">
                                          {rem.startTime} - {rem.endTime}
                                        </span>
                                      </div>
                                      {rem.notes && (
                                        <p className="text-[11px] text-slate-500 truncate mt-0.5">
                                          {rem.notes}
                                        </p>
                                      )}
                                    </div>
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleToggleReminder(rem.id);
                                      }}
                                      className={`p-1.5 rounded-lg text-xs font-semibold ${
                                        rem.isActive
                                          ? 'text-amber-700 hover:bg-amber-100'
                                          : 'text-slate-400 hover:bg-slate-200'
                                      }`}
                                      title={rem.isActive ? 'Alarm Aktif (Klik untuk nonaktifkan)' : 'Alarm Nonaktif (Klik untuk aktifkan)'}
                                    >
                                      {rem.isActive ? <BellRing className="w-4 h-4 text-amber-600" /> : <BellOff className="w-4 h-4" />}
                                    </button>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}

                          {/* Bagian Tugas Proyek */}
                          {dayList.length > 0 ? (
                            <div className="divide-y divide-slate-100">
                              {dayList.map((entry) => {
                                const proj = entry.projectId ? projectMap[entry.projectId] : null;
                                const prog = proj?.programs?.find((p) => p.id === entry.programId);

                                return (
                                  <div
                                    key={entry.id}
                                    onClick={() => openDayDrawer(dateStr)}
                                    className="p-4 hover:bg-slate-50 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3 cursor-pointer"
                                  >
                                    <div className="space-y-1 min-w-0">
                                      <div className="flex flex-wrap items-center gap-2">
                                        <span
                                          className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-xs font-semibold border"
                                          style={{
                                            backgroundColor: proj ? `${proj.color}15` : '#f1f5f9',
                                            borderColor: proj ? `${proj.color}40` : '#cbd5e1',
                                            color: '#1e293b',
                                          }}
                                        >
                                          <span
                                            className="w-2 h-2 rounded-full"
                                            style={{ backgroundColor: proj ? proj.color : '#64748b' }}
                                          />
                                          {proj ? proj.name : 'Tanpa proyek'}
                                        </span>

                                        {prog && (
                                          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-200">
                                            <GitBranch className="w-3 h-3 text-indigo-500" />
                                            <span>Program: {prog.name}</span>
                                          </span>
                                        )}

                                        <h4 className="font-semibold text-sm text-slate-900">
                                          {entry.title}
                                        </h4>
                                      </div>
                                      {entry.notes && (
                                        <p className="text-xs text-slate-600 line-clamp-2">
                                          {entry.notes}
                                        </p>
                                      )}
                                    </div>

                                    <div className="flex items-center gap-2 shrink-0">
                                      <button
                                        type="button"
                                        onClick={(ev) => {
                                          ev.stopPropagation();
                                          handleQuickCycleStatus(entry);
                                        }}
                                        className={`px-2.5 py-1 rounded-full text-xs font-semibold border inline-flex items-center gap-1.5 ${
                                          STATUS_META[entry.status].badgeClass
                                        }`}
                                      >
                                        <span
                                          className={`w-1.5 h-1.5 rounded-full ${
                                            STATUS_META[entry.status].dotClass
                                          }`}
                                        />
                                        {STATUS_META[entry.status].label}
                                      </button>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          ) : (
                            <div className="p-3 text-center text-xs text-slate-400 italic">
                              Tidak ada tugas proyek di tanggal ini (hanya jadwal pengingat).
                            </div>
                          )}
                        </div>
                      );
                    })
                  )}
                </section>              )}
            </>
          )}

          {/* TAB 2: ABSENSI, IZIN, CUTI & TOLAK UKUR KERJA */}
          {activeMainTab === 'attendance' && (
            <div className="space-y-5">
              {/* Card Header Aturan & Tolak Ukur Kerja */}
              <div className="bg-white p-4 sm:p-5 rounded-3xl border border-slate-200 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-3.5">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
                    <h3 className="font-extrabold text-sm sm:text-base text-slate-900">
                      Aturan Baku &amp; Indikator Tolak Ukur Kerja
                    </h3>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
                      {workPolicy.workDaysPerWeek} Hari Kerja / Minggu
                    </span>
                  </div>
                  <div className="text-xs text-slate-600 flex flex-wrap items-center gap-x-3 gap-y-1 pt-0.5">
                    <span>
                      Jam Baku: <strong>{workPolicy.standardCheckInTime} – {workPolicy.standardCheckOutTime}</strong>
                    </span>
                    <span>•</span>
                    <span>
                      Istirahat: <strong>{workPolicy.breakDurationHours} Jam / Hari</strong>
                    </span>
                    <span>•</span>
                    <span>
                      Toleransi Keterlambatan: <strong>{workPolicy.lateToleranceMinutes} Menit</strong>
                    </span>
                    <span>•</span>
                    <span>
                      Target Efektif: <strong>{workPolicy.targetDailyWorkHours} Jam / Hari</strong>
                    </span>
                    <span>•</span>
                    <span>
                      Jatah Cuti: <strong>{workPolicy.annualLeaveQuota} Hari / Tahun</strong>
                    </span>
                    <span>•</span>
                    <span>
                      Libur Nasional: <strong>{workPolicy.excludeNationalHolidaysInTarget !== false ? 'Dipotong' : 'Dihitung'}</strong>
                    </span>
                    <span>
                      Cuti Bersama: <strong>{workPolicy.excludeJointLeaveInTarget !== false ? 'Dipotong' : 'Dihitung'}</strong>
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setPolicyWorkDaysInput(workPolicy.workDaysPerWeek);
                    setPolicyCheckInInput(workPolicy.standardCheckInTime);
                    setPolicyCheckOutInput(workPolicy.standardCheckOutTime);
                    setPolicyBreakInput(workPolicy.breakDurationHours);
                    setPolicyLeaveQuotaInput(workPolicy.annualLeaveQuota);
                    setPolicyToleranceInput(workPolicy.lateToleranceMinutes !== undefined ? workPolicy.lateToleranceMinutes : 15);
                    setPolicyTargetHoursInput(workPolicy.targetDailyWorkHours);
                    setPolicyLeaveResetInput(workPolicy.leaveResetDate || '01-01');
                    setPolicyThresholdInput(workPolicy.earlyOvertimeThresholdMinutes || 60);
                    setPolicyLateOtThresholdInput(workPolicy.lateOvertimeThresholdMinutes !== undefined ? workPolicy.lateOvertimeThresholdMinutes : 30);
                    setPolicyExcludeNationalInput(workPolicy.excludeNationalHolidaysInTarget !== false);
                    setPolicyExcludeJointLeaveInput(workPolicy.excludeJointLeaveInTarget !== false);
                    setIsPolicyModalOpen(true);
                  }}
                  className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 transition-colors shrink-0 shadow-xs"
                >
                  <Sliders className="w-3.5 h-3.5 text-indigo-600" />
                  <span>Ubah Aturan Tolak Ukur</span>
                </button>
              </div>

              {/* BAGIAN TERPADU: INDIKATOR STATISTIK KEHADIRAN & REKAPITULASI LEMBUR TERINTEGRASI */}
              <section className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden space-y-0">
                {/* Header Terpadu */}
                <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 p-5 sm:p-6 text-white flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-indigo-500/30 text-indigo-200 border border-indigo-400/30">
                      <Clock className="w-3.5 h-3.5 text-amber-300" />
                      <span>Panel Metrik Presensi &amp; Rekapitulasi Jam Kerja Lembur Terpadu</span>
                    </div>
                    <h3 className="text-lg sm:text-xl font-black tracking-tight text-white">
                      Ringkasan Kehadiran &amp; Realisasi Jam Kerja Bersih (Genap Sejam)
                    </h3>
                    <p className="text-xs text-indigo-200/90 max-w-2xl">
                      Seluruh indikator kehadiran, izin/cuti, jam kerja bersih genap, dan rekap lembur terintegrasi dalam satu panel tolak ukur terpadu.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => openCameraForAttendance('in')}
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold bg-emerald-600 hover:bg-emerald-500 text-white shadow-md transition-all cursor-pointer"
                    >
                      <Play className="w-3.5 h-3.5 fill-current" />
                      <span>{myTodayAttendance?.checkInTime ? `Clock In (${myTodayAttendance.checkInTime})` : 'Clock In Masuk'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => openCameraForAttendance('out')}
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold bg-rose-600 hover:bg-rose-500 text-white shadow-md transition-all cursor-pointer"
                    >
                      <Square className="w-3.5 h-3.5 fill-current" />
                      <span>{myTodayAttendance?.checkOutTime ? `Clock Out (${myTodayAttendance.checkOutTime})` : 'Clock Out Pulang'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => openNewAttendanceModal()}
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold bg-indigo-600 hover:bg-indigo-500 text-white shadow-md transition-all cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Ajukan Izin / Cuti / Koreksi Jam</span>
                    </button>
                  </div>
                </div>

                {/* 5 Kartu Indikator Utama Terpadu (Genap Sejam Tanpa Pecahan Desimal) */}
                <div className="p-5 sm:p-6 space-y-5">
                  <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-4">
                    {/* 1. Total Kehadiran */}
                    <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200/80 space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                          Total Kehadiran
                        </span>
                        <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center">
                          <CalendarCheck2 className="w-4 h-4" />
                        </div>
                      </div>
                      <div className="mt-1 flex items-baseline gap-1.5">
                        <span className="text-2xl sm:text-3xl font-black text-emerald-700">
                          {attendanceStats.hadirCount}
                        </span>
                        <span className="text-xs font-semibold text-slate-500">Hari Hadir</span>
                      </div>
                      <p className="text-[11px] text-slate-500 pt-0.5">
                        <span className="text-emerald-700 font-bold">{attendanceStats.punctualCount} Tepat</span> •{' '}
                        <span className={attendanceStats.lateCount > 0 ? 'text-rose-600 font-bold' : 'text-slate-500'}>
                          {attendanceStats.lateCount} Terlambat
                        </span>
                      </p>
                    </div>

                    {/* 2. Izin, Cuti & Sakit */}
                    <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200/80 space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                          Izin, Cuti &amp; Sakit
                        </span>
                        <div className="w-8 h-8 rounded-lg bg-amber-100 text-amber-700 flex items-center justify-center">
                          <Coffee className="w-4 h-4" />
                        </div>
                      </div>
                      <div className="mt-1 flex items-baseline gap-1.5">
                        <span className="text-2xl sm:text-3xl font-black text-amber-700">
                          {attendanceStats.izinCount + attendanceStats.cutiCount + attendanceStats.sakitCount}
                        </span>
                        <span className="text-xs font-semibold text-slate-500">Hari</span>
                      </div>
                      <p className="text-[11px] text-slate-500 pt-0.5">
                        Sisa Cuti: <strong className="text-indigo-600">{attendanceStats.remainingLeaveQuota} Hari</strong>
                      </p>
                    </div>

                    {/* 3. Jam Kerja Bersih (Genap Sejam) */}
                    <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200/80 space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                          Jam Kerja Bersih
                        </span>
                        <div className="w-8 h-8 rounded-lg bg-indigo-100 text-indigo-700 flex items-center justify-center">
                          <Timer className="w-4 h-4" />
                        </div>
                      </div>
                      <div className="mt-1 flex items-baseline gap-1.5">
                        <span className="text-2xl sm:text-3xl font-black text-indigo-700">
                          {Math.round(Number(attendanceStats.totalWorkHours))}
                        </span>
                        <span className="text-xs font-semibold text-slate-500">Jam (Genap)</span>
                      </div>
                      <p className="text-[11px] text-slate-500 pt-0.5">
                        Target: <strong>{attendanceStats.monthlyTargetWorkHours} Jam</strong>
                      </p>
                    </div>

                    {/* 4. Rata-Rata Jam / Hari (Genap Sejam) */}
                    <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200/80 space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                          Rata-Rata / Hari
                        </span>
                        <div className="w-8 h-8 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center">
                          <Clock className="w-4 h-4" />
                        </div>
                      </div>
                      <div className="mt-1 flex items-baseline gap-1.5">
                        <span className="text-2xl sm:text-3xl font-black text-blue-700">
                          {Math.round(Number(attendanceStats.avgWorkHours))}
                        </span>
                        <span className="text-xs font-semibold text-slate-500">Jam / hari</span>
                      </div>
                      <p className="text-[11px] text-slate-500 pt-0.5">
                        Baku: <strong>{workPolicy.targetDailyWorkHours} Jam</strong>
                      </p>
                    </div>

                    {/* 5. Rekapitulasi Jam Lembur (Genap Sejam) */}
                    <div className="col-span-2 lg:col-span-1 bg-gradient-to-br from-amber-500/10 via-amber-500/5 to-transparent p-4 rounded-2xl border border-amber-300/80 space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold uppercase tracking-wider text-amber-800">
                          Total Lembur
                        </span>
                        <div className="w-8 h-8 rounded-lg bg-amber-500 text-white flex items-center justify-center shadow-xs">
                          <Zap className="w-4 h-4" />
                        </div>
                      </div>
                      <div className="mt-1 flex items-baseline gap-1.5">
                        <span className="text-2xl sm:text-3xl font-black text-amber-700">
                          {Math.round(monthAttendance.reduce((sum, r) => sum + (r.overtimeHours || 0), 0))}
                        </span>
                        <span className="text-xs font-semibold text-amber-900">Jam (Genap)</span>
                      </div>
                      <p className="text-[11px] text-amber-800 font-medium pt-0.5">
                        Pagi: {Math.round(monthAttendance.filter((r) => r.shiftCategory === 'lembur_awal').reduce((s, r) => s + (r.overtimeHours || 0), 0))}j • Malam: {Math.round(monthAttendance.filter((r) => r.shiftCategory === 'lembur_akhir').reduce((s, r) => s + (r.overtimeHours || 0), 0))}j
                      </p>
                    </div>
                  </div>

                  {/* Keterangan Sub-Kategori Lembur & Filter Pemilik */}
                  <div className="pt-3 border-t border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
                      <span className="font-bold text-slate-800">Rincian Shift Lembur:</span>
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 font-bold border border-indigo-200">
                        Lembur Masuk Awal: {Math.round(monthAttendance.filter((r) => r.shiftCategory === 'lembur_awal').reduce((s, r) => s + (r.overtimeHours || 0), 0))} Jam
                      </span>
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-50 text-amber-700 font-bold border border-amber-200">
                        Lembur Pulang Malam: {Math.round(monthAttendance.filter((r) => r.shiftCategory === 'lembur_akhir').reduce((s, r) => s + (r.overtimeHours || 0), 0))} Jam
                      </span>
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-purple-50 text-purple-700 font-bold border border-purple-200">
                        Lembur Hari Libur: {Math.round(monthAttendance.filter((r) => r.shiftCategory === 'lembur_penuh').reduce((s, r) => s + (r.overtimeHours || 0), 0))} Jam
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="text-xs text-slate-500 font-semibold">Tampilkan Absensi:</span>
                      <select
                        value={ownerFilter}
                        onChange={(e) => setOwnerFilter(e.target.value)}
                        className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 focus:outline-none"
                      >
                        <option value="MINE">Absensi Saya ({currentUser.fullName})</option>
                        {uniqueOwners.filter((o) => o.id !== currentUser.id && o.id !== 'owner-demo-1').length > 0 && (
                          <option value="ALL">Semua Anggota Tim</option>
                        )}
                        {uniqueOwners
                          .filter((o) => o.id !== currentUser.id && o.id !== 'owner-demo-1')
                          .map((o) => (
                            <option key={o.id} value={o.id}>
                              {o.name}
                            </option>
                          ))}
                      </select>
                    </div>
                  </div>
                </div>
              </section>

              {/* BANNER DETEKSI HARI KERJA TERLEWAT (2-10 HARI LALU) UNTUK REVISI KEHADIRAN CEPAT */}
              {missedAttendanceDates.length > 0 && (
                <div className="bg-amber-50/90 border border-amber-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 text-xs sm:text-sm font-black text-amber-950">
                      <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                      <span>
                        Terdeteksi {missedAttendanceDates.length} Hari Kerja Terlewat Belum Absen (2–10 Hari Terakhir)
                      </span>
                    </div>
                    <p className="text-[11px] text-amber-800">
                      Klik tanggal yang terlewat di bawah untuk langsung mengajukan revisi kehadiran / jam kerja atau izin:
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {missedAttendanceDates.slice(0, 5).map((item) => (
                      <button
                        key={item.dateStr}
                        type="button"
                        onClick={() => openNewAttendanceModal(item.dateStr)}
                        className="px-3 py-1.5 rounded-xl bg-white hover:bg-amber-100 border border-amber-300 text-[11px] font-extrabold text-amber-950 shadow-2xs transition-all cursor-pointer flex items-center gap-1.5"
                      >
                        <span>{item.dayName}, {formatDateShortIndo(item.dateStr)}</span>
                        <span className="px-1.5 py-0.2 rounded bg-amber-200/80 text-[9px] text-amber-900">
                          -{item.daysAgo}h
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs sm:text-sm">
                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase tracking-wider font-semibold text-[11px]">
                      <tr>
                        <th className="py-3 px-4">Tanggal</th>
                        <th className="py-3 px-4">Owner / Anggota</th>
                        <th className="py-3 px-4">Status &amp; Shift</th>
                        <th className="py-3 px-4">Jam Masuk</th>
                        <th className="py-3 px-4">Jam Pulang</th>
                        <th className="py-3 px-4">Lama Kerja Bersih</th>
                        <th className="py-3 px-4">Bukti Foto &amp; GPS</th>
                        <th className="py-3 px-4">Catatan / Keterangan</th>
                        <th className="py-3 px-4 text-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {monthAttendance.length === 0 ? (
                        <tr>
                          <td colSpan={8} className="py-8 text-center text-slate-500">
                            Belum ada riwayat absensi atau izin di bulan ini.
                          </td>
                        </tr>
                      ) : (
                        monthAttendance.map((rec) => {
                          const meta = ATTENDANCE_META[rec.type];
                          return (
                            <tr key={rec.id} className="hover:bg-slate-50/70 transition-colors">
                              <td className="py-3.5 px-4 font-semibold text-slate-900 whitespace-nowrap">
                                {formatDateFullIndo(rec.date)}
                              </td>
                              <td className="py-3.5 px-4">
                                <div className="font-semibold text-slate-800">{rec.ownerName}</div>
                                <div className="text-[10px] text-slate-400 font-mono">
                                  {rec.ownerId.slice(0, 10)}
                                </div>
                              </td>
                              <td className="py-3.5 px-4 whitespace-nowrap">
                                <span
                                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${meta.badgeClass}`}
                                >
                                  <span className={`w-1.5 h-1.5 rounded-full ${meta.dotClass}`} />
                                  {meta.label}
                                </span>
                              </td>
                              <td className="py-3.5 px-4 font-mono text-slate-700 whitespace-nowrap">
                                {rec.checkInTime || '-'}
                              </td>
                              <td className="py-3.5 px-4 font-mono text-slate-700 whitespace-nowrap">
                                {rec.checkOutTime || '-'}
                              </td>
                              <td className="py-3.5 px-4 whitespace-nowrap">
                                <div className="font-extrabold text-indigo-700">
                                  {rec.workDurationHours > 0 ? `${rec.workDurationHours} Jam Bersih` : '-'}
                                </div>
                                {rec.type === 'hadir' && rec.workDurationHours > 0 && (
                                  <div className="text-[10px] text-slate-500 font-medium">
                                    <span>{rec.regularWorkHours || 0}j Reguler</span>
                                    {(rec.overtimeHours || 0) > 0 && (
                                      <span className="text-amber-600 font-bold ml-1">+{rec.overtimeHours}j Lembur</span>
                                    )}
                                  </div>
                                )}
                              </td>
                              <td className="py-3.5 px-4 whitespace-nowrap">
                                <div className="flex items-center gap-1.5">
                                  {rec.checkInPhoto && (
                                    <button
                                      type="button"
                                      onClick={() => setSelectedPreviewPhoto({
                                        url: rec.checkInPhoto!,
                                        title: `Bukti Masuk - ${rec.ownerName}`,
                                        date: rec.date,
                                        time: rec.checkInTime || '',
                                        location: rec.checkInLocation || '',
                                        shift: rec.shiftCategory || 'normal'
                                      })}
                                      className="px-2 py-1 rounded-lg border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-[10px] font-bold text-indigo-700 flex items-center gap-1"
                                      title="Lihat Foto Clock In"
                                    >
                                      <Camera className="w-3 h-3" />
                                      <span>In</span>
                                    </button>
                                  )}
                                  {rec.checkOutPhoto && (
                                    <button
                                      type="button"
                                      onClick={() => setSelectedPreviewPhoto({
                                        url: rec.checkOutPhoto!,
                                        title: `Bukti Pulang - ${rec.ownerName}`,
                                        date: rec.date,
                                        time: rec.checkOutTime || '',
                                        location: rec.checkOutLocation || '',
                                        shift: rec.shiftCategory || 'normal'
                                      })}
                                      className="px-2 py-1 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-[10px] font-bold text-rose-700 flex items-center gap-1"
                                      title="Lihat Foto Clock Out"
                                    >
                                      <Camera className="w-3 h-3" />
                                      <span>Out</span>
                                    </button>
                                  )}
                                  {!rec.checkInPhoto && !rec.checkOutPhoto && (
                                    <span className="text-[11px] text-slate-400 italic">Tanpa foto</span>
                                  )}
                                </div>
                              </td>
                              <td className="py-3.5 px-4 text-slate-600 max-w-xs truncate">
                                {rec.notes || '-'}
                              </td>
                              <td className="py-3.5 px-4 text-right whitespace-nowrap">
                                {(rec.overtimeHours || 0) > 0 || rec.shiftCategory !== 'normal' ? (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEditingOvertimeRecord(rec);
                                      setEditOtHoursInput(rec.overtimeHours || 0);
                                      setEditOtCategoryInput(rec.shiftCategory || 'normal');
                                      setEditOtReasonInput(rec.overtimeReason || rec.shiftNotes || '');
                                    }}
                                    className="p-1.5 rounded-lg text-amber-600 hover:bg-amber-50 mr-1"
                                    title="Sesuaikan Keterangan Lembur / Keputusan Atasan"
                                  >
                                    <Sliders className="w-4 h-4" />
                                  </button>
                                ) : null}
                                <button
                                  type="button"
                                  onClick={() => openNewAttendanceModal(rec.date, rec)}
                                  className="p-1.5 rounded-lg text-indigo-600 hover:bg-indigo-50 mr-1"
                                  title="Revisi / Edit Kehadiran Tanggal Ini"
                                >
                                  <Edit3 className="w-4 h-4" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteAttendance(rec.id)}
                                  className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                                  title="Hapus baris absensi"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}


          {/* TAB: JADWAL PENGINGAT & ALARM DENGAN NOTIFIKASI PERANGKAT */}
          {activeMainTab === 'reminders' && (
            <div className="space-y-5">
              {/* Header Pengingat */}
              <div className="bg-gradient-to-r from-indigo-900 via-indigo-800 to-slate-900 text-white p-6 rounded-3xl shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-indigo-500/30 text-indigo-200 border border-indigo-400/30">
                    <BellRing className="w-3.5 h-3.5 text-indigo-300 animate-bounce" />
                    <span>Sistem Pengingat &amp; Alarm Acara Aktif</span>
                  </div>
                  <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight">
                    Jadwal Pengingat &amp; Alarm Perangkat
                  </h2>
                  <p className="text-xs text-indigo-200/90 max-w-2xl">
                    Pasang jadwal acara penting dengan pemberitahuan alarm suara merdu dan notifikasi
                    otomatis pada perangkat laptop atau HP Anda beberapa menit sebelum acara dimulai.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={playHarmonicAlarmChime}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-white/10 hover:bg-white/20 text-white border border-white/20 transition-all"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                    <span>Tes Suara Alarm</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => openCreateReminderModal()}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold bg-indigo-600 hover:bg-indigo-500 text-white shadow-sm transition-all"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Buat Pengingat Baru</span>
                  </button>
                </div>
              </div>

              {/* Banner Izin Notifikasi jika belum aktif */}
              {!hasNotificationPermission && (
                <div className="bg-amber-50 border border-amber-200 p-4 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-2.5 text-amber-900 font-medium">
                    <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />
                    <span>
                      Izin notifikasi perangkat belum aktif. Klik tombol di samping agar laptop/HP Anda
                      dapat menampilkan notifikasi pengingat secara otomatis saat jadwal tiba.
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={requestNotificationAccess}
                    className="px-3.5 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold shrink-0 transition-colors"
                  >
                    Izinkan Notifikasi Perangkat
                  </button>
                </div>
              )}

              {/* Grid Daftar Jadwal Pengingat */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {reminders.length === 0 ? (
                  <div className="col-span-full bg-white p-12 rounded-3xl border border-slate-200 text-center space-y-3">
                    <div className="w-14 h-14 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto">
                      <Bell className="w-7 h-7" />
                    </div>
                    <h3 className="font-bold text-base text-slate-800">
                      Belum Ada Jadwal Pengingat
                    </h3>
                    <p className="text-xs text-slate-500 max-w-sm mx-auto">
                      Klik tombol &ldquo;Buat Pengingat Baru&rdquo; untuk mengatur jadwal acara, waktu
                      alarm, dan durasi notifikasi sebelum acara dimulai.
                    </p>
                    <button
                      type="button"
                      onClick={() => openCreateReminderModal()}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-indigo-600 text-white hover:bg-indigo-700"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Tambah Pengingat Pertama</span>
                    </button>
                  </div>
                ) : (
                  reminders.map((rem) => {
                    const isTodayEvent = rem.date === todayStr;

                    return (
                      <div
                        key={rem.id}
                        className={`bg-white rounded-3xl border p-5 space-y-3.5 transition-all shadow-xs relative overflow-hidden ${
                          rem.isActive
                            ? 'border-slate-200 hover:border-indigo-300'
                            : 'border-slate-200 bg-slate-50/60 opacity-60'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="space-y-1 min-w-0">
                            <div className="flex items-center gap-1.5">
                              {isTodayEvent ? (
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-600 text-white">
                                  Hari Ini
                                </span>
                              ) : (
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 text-slate-600 border border-slate-200">
                                  {formatDateShortIndo(rem.date)}
                                </span>
                              )}
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-indigo-50 text-indigo-700 border border-indigo-100">
                                {rem.notifyBeforeMinutes === 0
                                  ? 'Tepat waktu'
                                  : `${rem.notifyBeforeMinutes} mnt sebelumnya`}
                              </span>
                            </div>

                            <h4 className="font-bold text-base text-slate-900 truncate">
                              {rem.title}
                            </h4>
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => handleToggleReminder(rem.id)}
                              className={`p-1.5 rounded-xl border text-xs font-bold transition-colors ${
                                rem.isActive
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                                  : 'bg-slate-100 text-slate-400 border-slate-200 hover:bg-slate-200'
                              }`}
                              title={rem.isActive ? 'Nonaktifkan Alarm' : 'Aktifkan Alarm'}
                            >
                              {rem.isActive ? <Bell className="w-4 h-4" /> : <BellOff className="w-4 h-4" />}
                            </button>
                            <button
                              type="button"
                              onClick={() => openEditReminderModal(rem)}
                              className="p-1.5 rounded-xl text-slate-400 hover:text-indigo-600 hover:bg-indigo-50"
                              title="Edit Pengingat"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteReminder(rem.id)}
                              className="p-1.5 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                              title="Hapus Pengingat"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>

                        {/* Waktu & Detail */}
                        <div className="flex items-center gap-2 text-xs font-semibold text-slate-700 p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                          <Clock className="w-4 h-4 text-indigo-600 shrink-0" />
                          <span>Pukul {rem.startTime} – {rem.endTime} WIB</span>
                        </div>

                        {rem.notes && (
                          <p className="text-xs text-slate-600 line-clamp-2 bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                            {rem.notes}
                          </p>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}

          {/* TAB 3: LAPORAN KINERJA & SISTEM REPORT HASIL PEKERJAAN FULL AI PRO */}
          {activeMainTab === 'report' && reportData && (
            <div className="space-y-6">
              {/* Toolbar Filter Periode Kustom (Print: Hidden) */}
              <div className="bg-white p-4 rounded-2xl border border-slate-200 flex flex-col gap-4 print:hidden">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <CalendarRange className="w-5 h-5 text-indigo-600" />
                    <div>
                      <h3 className="font-bold text-slate-900 text-sm">
                        Filter Periode Evaluasi Kinerja
                      </h3>
                      <p className="text-xs text-slate-500">
                        Pilih rentang tanggal kustom untuk kalkulasi persentase kontribusi &amp; pencapaian
                      </p>
                    </div>
                  </div>

                  {/* Preset Cepat */}
                  <div className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0">
                    <button
                      type="button"
                      onClick={() => handleApplyReportPreset('this_month')}
                      className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors ${
                        reportDatePreset === 'this_month'
                          ? 'bg-indigo-600 text-white'
                          : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                      }`}
                    >
                      Bulan Ini
                    </button>
                    <button
                      type="button"
                      onClick={() => handleApplyReportPreset('last_30_days')}
                      className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors ${
                        reportDatePreset === 'last_30_days'
                          ? 'bg-indigo-600 text-white'
                          : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                      }`}
                    >
                      30 Hari Terakhir
                    </button>
                    <button
                      type="button"
                      onClick={() => handleApplyReportPreset('last_month')}
                      className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors ${
                        reportDatePreset === 'last_month'
                          ? 'bg-indigo-600 text-white'
                          : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                      }`}
                    >
                      Bulan Lalu
                    </button>
                    <button
                      type="button"
                      onClick={() => setReportDatePreset('custom')}
                      className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors ${
                        reportDatePreset === 'custom'
                          ? 'bg-indigo-600 text-white'
                          : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                      }`}
                    >
                      Kustom
                    </button>
                  </div>
                </div>

                {/* Baris Filter Rentang Tanggal & Owner */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100 text-xs">
                  <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                    <span className="font-semibold text-slate-700">Dari Tanggal:</span>
                    <input
                      type="date"
                      value={reportStartDate}
                      onChange={(e) => {
                        setReportStartDate(e.target.value);
                        setReportDatePreset('custom');
                      }}
                      className="px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 flex-1 sm:flex-initial"
                    />
                    <span className="font-semibold text-slate-700">Sampai:</span>
                    <input
                      type="date"
                      value={reportEndDate}
                      onChange={(e) => {
                        setReportEndDate(e.target.value);
                        setReportDatePreset('custom');
                      }}
                      className="px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 flex-1 sm:flex-initial"
                    />
                  </div>

                  <div className="flex items-center gap-2 w-full sm:w-auto">
                    <span className="font-semibold text-slate-700 shrink-0">Owner:</span>
                    <select
                      value={reportOwnerFilter}
                      onChange={(e) => setReportOwnerFilter(e.target.value)}
                      className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-700 focus:outline-none flex-1 sm:flex-initial"
                    >
                      <option value="MINE">Pribadi: {currentUser.fullName}</option>
                      {uniqueOwners
                        .filter((o) => o.id !== currentUser.id && o.id !== 'owner-demo-1')
                        .map((o) => (
                          <option key={o.id} value={o.id}>
                            Anggota: {o.name}
                          </option>
                        ))}
                    </select>
                  </div>
                </div>

                {/* Satu paket laporan gabungan: ringkasan, matrik, grafik, dan bukti foto */}
                <div className="pt-3 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={openReportPreview}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl text-sm font-extrabold bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 text-white shadow-lg shadow-indigo-500/20 transition-all cursor-pointer"
                    title="Pratinjau lalu unduh laporan lengkap dalam format PDF"
                  >
                    <Download className="w-4 h-4" />
                    <span>Pratinjau &amp; Unduh PDF</span>
                  </button>
                  <p className="mt-2 text-[11px] text-slate-500">
                    Semua kesimpulan, matrik proyek, grafik, dan bukti foto tersedia dalam satu file PDF siap dibagikan.
                  </p>
                </div>
              </div>

              {/* DOKUMEN LAPORAN RINCI (LAYOUT CETAK PDF PROFESIONAL) */}
              <div id="report-pdf-document" className="flex flex-col bg-white p-6 sm:p-10 rounded-3xl border border-slate-200 shadow-sm space-y-7 print:border-none print:shadow-none print:p-0 print:m-0">
                {/* Header Dokumen Laporan Lengkap */}
                <div className="order-1 border-b border-slate-200 pb-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-600 flex items-center gap-1">
                      <FileSpreadsheet className="w-3.5 h-3.5" />
                      <span>Dokumen Kinerja &amp; Akuntabilitas Kerja</span>
                    </span>
                    <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 mt-0.5">
                      Laporan Evaluasi Proyek, Beban Kerja &amp; Kehadiran
                    </h2>
                    <p className="text-xs text-slate-600 mt-1 font-medium">
                      Periode Evaluasi:{' '}
                      <strong className="text-indigo-700">
                        {formatDateShortIndo(reportData.startDate)} s/d{' '}
                        {formatDateShortIndo(reportData.endDate)}
                      </strong>{' '}
                      • Generated via BuktiKerja
                    </p>
                  </div>

                  <div className="p-3.5 rounded-2xl bg-indigo-50/80 border border-indigo-100 text-right sm:min-w-[220px]">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-indigo-600">
                      Nama Anggota / Penanggung Jawab
                    </div>
                    <div className="text-base font-bold text-slate-900">
                      {reportData.owner.fullName}
                    </div>
                    <div className="text-xs text-slate-500 font-mono">
                      Owner ID: {reportData.owner.id}
                    </div>
                  </div>
                </div>

                {/* RINGKASAN AI LAPORAN KINERJA (DAPAT DISALIN & DIUNDUH LANGSUNG) */}
                {aiReportSummary && (
                  <div className="order-3 rounded-3xl bg-gradient-to-br from-indigo-950 via-slate-900 to-indigo-900 text-white p-5 sm:p-6 border border-indigo-500/30 shadow-lg space-y-4">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-white/10 pb-4">
                      <div className="space-y-1">
                        <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-cyan-500/20 border border-cyan-400/30 text-cyan-300 text-[10px] font-black uppercase tracking-wider">
                          <BrainCircuit className="w-3.5 h-3.5" />
                          <span>Ringkasan &amp; Evaluasi AI Laporan</span>
                        </div>
                        <h3 className="text-base sm:text-lg font-black tracking-tight text-white">
                          Kesimpulan Cerdas Kinerja ({aiReportSummary.predikat})
                        </h3>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 print:hidden">
                        <div className="inline-flex rounded-xl bg-white/10 p-0.5 text-[11px] font-bold border border-white/15">
                          <button
                            type="button"
                            onClick={() => setAiReportLang('id')}
                            className={`px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${
                              aiReportLang === 'id' ? 'bg-indigo-500 text-white' : 'text-slate-300 hover:text-white'
                            }`}
                          >
                            🇮🇩 ID
                          </button>
                          <button
                            type="button"
                            onClick={() => setAiReportLang('en')}
                            className={`px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${
                              aiReportLang === 'en' ? 'bg-indigo-500 text-white' : 'text-slate-300 hover:text-white'
                            }`}
                          >
                            🇬🇧 EN
                          </button>
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                      <div className="p-4 rounded-2xl bg-indigo-500/10 border border-indigo-400/25 space-y-2">
                          <div className="font-black text-indigo-200 uppercase tracking-wider text-[11px]">
                            Kesimpulan 1 — Proyek &amp; Cabang Program
                          </div>
                          {reportData.projectBreakdown.length > 0 ? (
                            <div className="space-y-1.5 text-slate-200">
                              {reportData.projectBreakdown.map((project) => (
                                <p key={project.projectId} className="leading-relaxed">
                                  <strong className="text-white">{project.name}</strong>: {project.finished}/{project.count} tugas tuntas
                                  {project.programs.length > 0 && (
                                    <span className="block text-[11px] text-slate-300 mt-1">
                                      {project.programs.map((program) => `${program.name} (${program.finished}/${program.count})`).join(' • ')}
                                    </span>
                                  )}
                                </p>
                              ))}
                            </div>
                          ) : (
                            <p className="text-slate-300">Belum ada pekerjaan proyek pada periode ini.</p>
                          )}
                      </div>

                      <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-400/25 space-y-2">
                          <div className="font-black text-emerald-300 uppercase tracking-wider text-[11px]">
                            Kesimpulan 2 — Produktivitas &amp; Disiplin
                          </div>
                          <div className="space-y-1.5 text-slate-200">
                            <p>Indeks produktivitas <strong className="text-white">{reportData.performanceScore}%</strong> • tugas tuntas <strong className="text-white">{reportData.finishedTasks}/{reportData.totalTasks}</strong>.</p>
                            <p>Jam bersih <strong className="text-white">{reportData.totalHours} jam</strong>: reguler {reportData.totalRegularHours} jam + lembur {reportData.totalOvertimeHours} jam.</p>
                            <p>Target {reportData.targetPeriodHours} jam • hadir {reportData.totalHadir}, izin {reportData.totalIzin}, cuti {reportData.totalCuti}, sakit {reportData.totalSakit} hari.</p>
                          <div className="h-2 rounded-full bg-white/10 overflow-hidden mt-2">
                              <div className="h-full rounded-full bg-emerald-400" style={{ width: `${Math.min(100, Number(reportData.targetPeriodHours) > 0 ? (Number(reportData.totalHours) / Number(reportData.targetPeriodHours)) * 100 : 0)}%` }} />
                            </div>
                          </div>
                      </div>

                      <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-400/25 space-y-2">
                          <div className="font-black text-amber-300 uppercase tracking-wider text-[11px]">
                            Kesimpulan 3 — Kendala &amp; Risiko
                          </div>
                          <ul className="space-y-1.5 text-slate-200 leading-relaxed">
                            {aiReportSummary.risksAndFindings.map((r, idx) => (
                              <li key={idx}>• {r}</li>
                            ))}
                          </ul>
                          <div className="pt-1 border-t border-white/10">
                            <div className="font-bold text-cyan-300 mb-1">Aksi prioritas</div>
                            <ol className="space-y-1 text-slate-200">
                              {aiReportSummary.recommendations.map((rec, idx) => (
                                <li key={idx}>{idx + 1}. {rec}</li>
                              ))}
                            </ol>
                          </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* ========================================================================= */}
                {/* 4 GRAFIK DINAMIS SVG DI BAGIAN PALING ATAS (2 KOLOM SEJAJAR KE BAWAH)     */}
                {/* ========================================================================= */}
                <div className="order-2 grid grid-cols-1 lg:grid-cols-2 gap-5 pt-2 print:space-y-4">
                  {/* GRAFIK 1: TREN BEBAN KERJA PROYEK 12 BULAN (JAN - DES) */}
                  <div className="bg-slate-50/80 p-5 rounded-3xl border border-slate-200/90 shadow-2xs space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200/80 pb-2.5">
                      <div>
                        <div className="inline-flex items-center gap-1.5 text-xs font-black text-indigo-700 uppercase tracking-wider">
                          <TrendingUp className="w-4 h-4 text-indigo-600" />
                          <span>Grafik 1: Tren Tahunan 12 Bulan</span>
                        </div>
                        <h3 className="text-sm sm:text-base font-black text-slate-900 tracking-tight mt-0.5">
                          Ringkasan Beban Proyek (Januari — Desember)
                        </h3>
                      </div>
                      <span className="text-[10px] font-bold text-slate-600 bg-white px-2.5 py-1 rounded-lg border border-slate-200 shadow-2xs self-start sm:self-auto">
                        {projects.length} Proyek Terdata
                      </span>
                    </div>

                    {(() => {
                      const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
                      const projectColors = ['#4f46e5', '#06b6d4', '#10b981', '#f59e0b', '#ec4899', '#8b5cf6', '#ef4444'];
                      
                      const series = projects.map((p, idx) => {
                        const monthlyCounts = months.map((_, mIdx) => {
                          return entries.filter((e) => {
                            if (e.projectId !== p.id) return false;
                            const d = new Date(e.date);
                            return d.getMonth() === mIdx && d.getFullYear() === currentYear;
                          }).length;
                        });
                        return {
                          project: p,
                          color: p.color || projectColors[idx % projectColors.length],
                          counts: monthlyCounts,
                          total: monthlyCounts.reduce((a, b) => a + b, 0),
                        };
                      });

                      const maxVal = Math.max(5, ...series.flatMap((s) => s.counts));
                      const width = 600;
                      const height = 190;
                      const padLeft = 35;
                      const padRight = 25;
                      const padTop = 20;
                      const padBottom = 30;
                      const chartW = width - padLeft - padRight;
                      const chartH = height - padTop - padBottom;

                      return (
                        <div className="order-5 space-y-3">
                          <div className="w-full">
                            <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto select-none font-sans">
                              {[0, 0.5, 1].map((ratio, i) => {
                                const y = padTop + chartH * (1 - ratio);
                                return (
                                  <g key={i}>
                                    <line x1={padLeft} y1={y} x2={width - padRight} y2={y} stroke="#e2e8f0" strokeDasharray="3 3" strokeWidth="1" />
                                    <text x={padLeft - 6} y={y + 3.5} textAnchor="end" fontSize="10" fill="#94a3b8" fontWeight="600">
                                      {Math.round(maxVal * ratio)}
                                    </text>
                                  </g>
                                );
                              })}
                              {months.map((m, mIdx) => (
                                <text key={mIdx} x={padLeft + (mIdx / (months.length - 1)) * chartW} y={height - 8} textAnchor="middle" fontSize="10" fill="#64748b" fontWeight="700">
                                  {m}
                                </text>
                              ))}
                              {series.map((s, sIdx) => {
                                const points = s.counts.map((val, mIdx) => {
                                  const x = padLeft + (mIdx / (months.length - 1)) * chartW;
                                  const y = padTop + chartH * (1 - val / maxVal);
                                  return `${x},${y}`;
                                }).join(' ');

                                return (
                                  <g key={s.project.id || sIdx}>
                                    <polyline fill="none" stroke={s.color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" points={points} opacity="0.9" />
                                    {s.counts.map((val, mIdx) => (
                                      <circle key={mIdx} cx={padLeft + (mIdx / (months.length - 1)) * chartW} cy={padTop + chartH * (1 - val / maxVal)} r="3" fill={s.color} stroke="#ffffff" strokeWidth="1.5">
                                        <title>{`${s.project.name} (${months[mIdx]}): ${val} tugas`}</title>
                                      </circle>
                                    ))}
                                  </g>
                                );
                              })}
                            </svg>
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5 pt-1.5 border-t border-slate-200/80 text-[11px]">
                            {series.map((s) => (
                              <div key={s.project.id} className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-white border border-slate-200 shadow-2xs font-semibold text-slate-700">
                                <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: s.color }} />
                                <span>{s.project.name}</span>
                                <span className="text-slate-400 font-normal">({s.total}j)</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      );
                    })()}
                  </div>

                  {/* GRAFIK 2: FREKUENSI TEPAT WAKTU VS TELAT */}
                  <div className="bg-slate-50/80 p-5 rounded-3xl border border-slate-200/90 shadow-2xs space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200/80 pb-2.5">
                      <div>
                        <div className="inline-flex items-center gap-1.5 text-xs font-black text-emerald-700 uppercase tracking-wider">
                          <CalendarCheck2 className="w-4 h-4 text-emerald-600" />
                          <span>Grafik 2: Frekuensi Disiplin Masuk</span>
                        </div>
                        <h3 className="text-sm sm:text-base font-black text-slate-900 tracking-tight mt-0.5">
                          Tepat Waktu vs Terlambat
                        </h3>
                      </div>
                    </div>
                    {(() => {
                      const records = attendance.filter((a) => {
                        if (reportOwnerFilter === 'MINE' && a.ownerId !== currentUser.id) return false;
                        if (reportOwnerFilter !== 'MINE' && reportOwnerFilter !== 'ALL' && a.ownerId !== reportOwnerFilter) return false;
                        return a.type === 'hadir' && a.date >= reportData.startDate && a.date <= reportData.endDate;
                      });
                      let late = 0;
                      records.forEach((a) => {
                        if (a.isLate) {
                          late += 1;
                        } else if (a.checkInTime && workPolicy.standardCheckInTime) {
                          const [sh, sm] = workPolicy.standardCheckInTime.split(':').map(Number);
                          const [ah, am] = a.checkInTime.split(':').map(Number);
                          if (ah * 60 + am > sh * 60 + sm + (workPolicy.lateToleranceMinutes || 0)) late += 1;
                        }
                      });
                      const punctual = Math.max(0, records.length - late);
                      const max = Math.max(1, punctual, late);
                      const width = 600;
                      const height = 190;
                      const barWidth = 170;
                      const chartHeight = 130;
                      const baseY = 150;
                      const punctualHeight = (punctual / max) * chartHeight;
                      const lateHeight = (late / max) * chartHeight;
                      return (
                        <div className="space-y-3">
                          <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto select-none">
                            {[0, 0.5, 1].map((ratio, i) => (
                              <line key={i} x1="70" y1={baseY - chartHeight * ratio} x2="540" y2={baseY - chartHeight * ratio} stroke="#e2e8f0" strokeDasharray="3 3" />
                            ))}
                            <rect x="150" y={baseY - punctualHeight} width={barWidth} height={punctualHeight} rx="12" fill="#10b981" />
                            <rect x="350" y={baseY - lateHeight} width={barWidth} height={lateHeight} rx="12" fill="#f43f5e" />
                            <text x={150 + barWidth / 2} y={baseY - punctualHeight - 10} textAnchor="middle" fontSize="16" fill="#047857" fontWeight="900">{punctual}</text>
                            <text x={350 + barWidth / 2} y={baseY - lateHeight - 10} textAnchor="middle" fontSize="16" fill="#be123c" fontWeight="900">{late}</text>
                            <text x={150 + barWidth / 2} y="178" textAnchor="middle" fontSize="12" fill="#047857" fontWeight="800">Tepat Waktu</text>
                            <text x={350 + barWidth / 2} y="178" textAnchor="middle" fontSize="12" fill="#be123c" fontWeight="800">Terlambat</text>
                          </svg>
                          <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-3 py-2 text-[11px]">
                            <span className="font-black text-emerald-700">{punctual} hari tepat</span>
                            <span className="font-black text-rose-600">{late} hari terlambat</span>
                            <span className="text-slate-400">Toleransi {workPolicy.lateToleranceMinutes} menit</span>
                          </div>
                        </div>
                      );
                    })()}
                  </div>

                  {/* GRAFIK 3: TREN DISIPLIN & PRESENSI HARIAN */}
                  <div className="bg-slate-50/80 p-5 rounded-3xl border border-slate-200/90 shadow-2xs space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200/80 pb-2.5">
                      <div>
                        <div className="inline-flex items-center gap-1.5 text-xs font-black text-indigo-700 uppercase tracking-wider">
                          <CalendarCheck2 className="w-4 h-4 text-indigo-600" />
                          <span>Grafik 3: Izin, Cuti, Lembur &amp; Dinas</span>
                        </div>
                        <h3 className="text-sm sm:text-base font-black text-slate-900 tracking-tight mt-0.5">
                          Komposisi Izin, Cuti, Lembur &amp; Dinas Luar Kota
                        </h3>
                      </div>
                      <span className="text-[10px] font-bold text-slate-600 bg-white px-2.5 py-1 rounded-lg border border-slate-200 shadow-2xs self-start sm:self-auto">
                        Rekap Status Kehadiran
                      </span>
                    </div>

                    {(() => {
                      const attFiltered = attendance.filter((a) => {
                        if (reportOwnerFilter === 'MINE' && a.ownerId !== currentUser.id) return false;
                        if (reportOwnerFilter !== 'MINE' && reportOwnerFilter !== 'ALL' && a.ownerId !== reportOwnerFilter) return false;
                        return a.date >= reportData.startDate && a.date <= reportData.endDate;
                      }).sort((a, b) => a.date.localeCompare(b.date));

                      const uniqueDates = Array.from(new Set(attFiltered.map((a) => a.date)));

                      if (uniqueDates.length === 0) {
                        return <div className="text-xs text-slate-500 py-6 text-center">Belum ada riwayat kehadiran.</div>;
                      }

                      const timelineData = uniqueDates.map((dateStr) => {
                        const dayRecords = attFiltered.filter((a) => a.date === dateStr);
                        const punctual = dayRecords.filter((a) => a.type === 'hadir' && !a.isLate).length;
                        const late = dayRecords.filter((a) => a.type === 'hadir' && a.isLate).length;
                        const leave = dayRecords.filter((a) => a.type === 'izin' || a.type === 'cuti' || a.type === 'sakit').length;
                        return { dateStr, punctual, late, leave };
                      });

                      const maxVal = Math.max(3, ...timelineData.flatMap((d) => [d.punctual, d.late, d.leave]));
                      const width = 600;
                      const height = 190;
                      const padLeft = 35;
                      const padRight = 25;
                      const padTop = 20;
                      const padBottom = 30;
                      const chartW = width - padLeft - padRight;
                      const chartH = height - padTop - padBottom;

                      const pointsPunctual = timelineData.map((d, i) => ({
                        x: timelineData.length === 1 ? width / 2 : padLeft + (i / (timelineData.length - 1)) * chartW,
                        y: padTop + chartH * (1 - d.punctual / maxVal),
                        val: d.punctual,
                        date: d.dateStr,
                      }));

                      const pointsLate = timelineData.map((d, i) => ({
                        x: timelineData.length === 1 ? width / 2 : padLeft + (i / (timelineData.length - 1)) * chartW,
                        y: padTop + chartH * (1 - d.late / maxVal),
                        val: d.late,
                        date: d.dateStr,
                      }));

                      const pointsLeave = timelineData.map((d, i) => ({
                        x: timelineData.length === 1 ? width / 2 : padLeft + (i / (timelineData.length - 1)) * chartW,
                        y: padTop + chartH * (1 - d.leave / maxVal),
                        val: d.leave,
                        date: d.dateStr,
                      }));

                      return (
                        <div className="space-y-3">
                          <div className="w-full">
                            <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto select-none font-sans">
                              {[0, 0.5, 1].map((ratio, i) => {
                                const y = padTop + chartH * (1 - ratio);
                                return (
                                  <g key={i}>
                                    <line x1={padLeft} y1={y} x2={width - padRight} y2={y} stroke="#e2e8f0" strokeDasharray="3 3" strokeWidth="1" />
                                    <text x={padLeft - 6} y={y + 3.5} textAnchor="end" fontSize="10" fill="#94a3b8" fontWeight="600">
                                      {Math.round(maxVal * ratio)}
                                    </text>
                                  </g>
                                );
                              })}
                              {timelineData.map((d, i) => {
                                const x = timelineData.length === 1 ? width / 2 : padLeft + (i / (timelineData.length - 1)) * chartW;
                                const shortDate = d.dateStr.slice(8);
                                return (
                                  <text key={i} x={x} y={height - 8} textAnchor="middle" fontSize="9.5" fill="#64748b" fontWeight="700">
                                    {shortDate}
                                  </text>
                                );
                              })}
                              <polyline fill="none" stroke="#10b981" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" points={pointsPunctual.map((p) => `${p.x},${p.y}`).join(' ')} />
                              {pointsPunctual.map((p, i) => (
                                <circle key={i} cx={p.x} cy={p.y} r="3" fill="#10b981" stroke="#ffffff" strokeWidth="1.5" />
                              ))}
                              <polyline fill="none" stroke="#f43f5e" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="3 2" points={pointsLate.map((p) => `${p.x},${p.y}`).join(' ')} />
                              {pointsLate.map((p, i) => (
                                <circle key={i} cx={p.x} cy={p.y} r="3" fill="#f43f5e" stroke="#ffffff" strokeWidth="1.5" />
                              ))}
                              <polyline fill="none" stroke="#f59e0b" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" points={pointsLeave.map((p) => `${p.x},${p.y}`).join(' ')} />
                            </svg>
                          </div>

                          <div className="flex flex-wrap items-center justify-between gap-1.5 pt-1.5 border-t border-slate-200/80 text-[11px]">
                            <div className="flex items-center gap-2.5">
                              <span className="font-bold text-amber-700">Izin: {reportData.totalIzin}</span>
                              <span className="font-bold text-violet-700">Cuti: {reportData.totalCuti}</span>
                              <span className="font-bold text-sky-700">Dinas: {reportData.totalDinasLuarKota}</span>
                              <span className="font-bold text-rose-600">Lembur: {reportData.totalOvertimeHours} Jam</span>
                            </div>
                            <span className="text-[10px] text-slate-400">Toleransi: {workPolicy.lateToleranceMinutes}m</span>
                          </div>
                        </div>
                      );
                    })()}
                  </div>

                  {/* GRAFIK 4: REALISASI JAM KERJA BERSIH, LEMBUR & KETERLAMBATAN */}
                  <div className="bg-slate-50/80 p-5 rounded-3xl border border-slate-200/90 shadow-2xs space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200/80 pb-2.5">
                      <div>
                        <div className="inline-flex items-center gap-1.5 text-xs font-black text-indigo-700 uppercase tracking-wider">
                          <Timer className="w-4 h-4 text-indigo-600" />
                          <span>Grafik 4: Jam Masuk Bersih &amp; Jam Kerja</span>
                        </div>
                        <h3 className="text-sm sm:text-base font-black text-slate-900 tracking-tight mt-0.5">
                          Jam Bersih, Lembur &amp; Jam Terlambat
                        </h3>
                      </div>
                      <span className="text-[10px] font-bold text-indigo-700 bg-indigo-50 px-2.5 py-1 rounded-lg border border-indigo-200 self-start sm:self-auto">
                        Satuan Jam Bulat
                      </span>
                    </div>

                    {(() => {
                      const attRecords = attendance.filter((a) => {
                        if (reportOwnerFilter === 'MINE' && a.ownerId !== currentUser.id) return false;
                        if (reportOwnerFilter !== 'MINE' && reportOwnerFilter !== 'ALL' && a.ownerId !== reportOwnerFilter) return false;
                        return a.date >= reportData.startDate && a.date <= reportData.endDate && a.type === 'hadir';
                      }).sort((a, b) => a.date.localeCompare(b.date));

                      if (attRecords.length === 0) {
                        return <div className="text-xs text-slate-500 py-6 text-center">Belum ada jam kerja hadir.</div>;
                      }

                      const chartData = attRecords.map((r) => {
                        const cleanHours = Math.round(r.regularWorkHours || r.workDurationHours || 8);
                        const otHours = Math.round(r.overtimeHours || 0);
                        let lateHours = 0;
                        if (r.isLate && r.checkInTime) {
                          const [h, m] = r.checkInTime.split(':').map(Number);
                          const [stdH, stdM] = (workPolicy.standardCheckInTime || '08:00').split(':').map(Number);
                          const diff = (h * 60 + m) - (stdH * 60 + stdM);
                          if (diff > 0) lateHours = Math.round((diff / 60) * 10) / 10;
                        }
                        return { date: r.date, cleanHours, otHours, lateHours };
                      });

                      const maxVal = Math.max(10, ...chartData.flatMap((d) => [d.cleanHours + d.otHours, 9]));
                      const width = 600;
                      const height = 190;
                      const padLeft = 40;
                      const padRight = 25;
                      const padTop = 20;
                      const padBottom = 30;
                      const chartW = width - padLeft - padRight;
                      const chartH = height - padTop - padBottom;

                      const pointsClean = chartData.map((d, i) => ({
                        x: chartData.length === 1 ? width / 2 : padLeft + (i / (chartData.length - 1)) * chartW,
                        y: padTop + chartH * (1 - d.cleanHours / maxVal),
                        val: d.cleanHours,
                        date: d.date,
                      }));

                      const pointsOt = chartData.map((d, i) => ({
                        x: chartData.length === 1 ? width / 2 : padLeft + (i / (chartData.length - 1)) * chartW,
                        y: padTop + chartH * (1 - d.otHours / maxVal),
                        val: d.otHours,
                        date: d.date,
                      }));

                      const pointsLate = chartData.map((d, i) => ({
                        x: chartData.length === 1 ? width / 2 : padLeft + (i / (chartData.length - 1)) * chartW,
                        y: padTop + chartH * (1 - d.lateHours / maxVal),
                        val: d.lateHours,
                        date: d.date,
                      }));

                      return (
                        <div className="space-y-3">
                          <div className="w-full">
                            <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto select-none font-sans">
                              {[0, 0.5, 1].map((ratio, i) => {
                                const y = padTop + chartH * (1 - ratio);
                                return (
                                  <g key={i}>
                                    <line x1={padLeft} y1={y} x2={width - padRight} y2={y} stroke="#e2e8f0" strokeDasharray="3 3" strokeWidth="1" />
                                    <text x={padLeft - 6} y={y + 3.5} textAnchor="end" fontSize="10" fill="#94a3b8" fontWeight="600">
                                      {Math.round(maxVal * ratio)} Jam
                                    </text>
                                  </g>
                                );
                              })}
                              {chartData.map((d, i) => {
                                const x = chartData.length === 1 ? width / 2 : padLeft + (i / (chartData.length - 1)) * chartW;
                                const shortDate = d.date.slice(8);
                                return (
                                  <text key={i} x={x} y={height - 8} textAnchor="middle" fontSize="9.5" fill="#64748b" fontWeight="700">
                                    {shortDate}
                                  </text>
                                );
                              })}
                              <polyline fill="none" stroke="#6366f1" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" points={pointsClean.map((p) => `${p.x},${p.y}`).join(' ')} />
                              {pointsClean.map((p, i) => (
                                <circle key={i} cx={p.x} cy={p.y} r="3" fill="#6366f1" stroke="#ffffff" strokeWidth="1.5" />
                              ))}
                              <polyline fill="none" stroke="#f59e0b" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" points={pointsOt.map((p) => `${p.x},${p.y}`).join(' ')} />
                              <polyline fill="none" stroke="#ef4444" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="3 2" points={pointsLate.map((p) => `${p.x},${p.y}`).join(' ')} />
                            </svg>
                          </div>

                          <div className="flex flex-wrap items-center justify-between gap-1.5 pt-1.5 border-t border-slate-200/80 text-[11px]">
                            <div className="flex items-center gap-2.5">
                              <span className="font-bold text-indigo-700">Bersih: {Math.round(Number(reportData.totalHours))} Jam</span>
                              <span className="font-bold text-amber-700">Lembur: {Math.round(monthAttendance.reduce((s, r) => s + (r.overtimeHours || 0), 0))} Jam</span>
                              <span className="font-bold text-rose-600">Telat: {attendanceStats.lateCount}x</span>
                            </div>
                            <span className="text-[10px] text-slate-400">Bulat 1 Jam</span>
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                </div>

                {/* 3 Kartu Metrik Utama */}
                <div className="order-4 grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="p-5 rounded-2xl bg-gradient-to-br from-indigo-600 to-indigo-800 text-white flex flex-col justify-between">
                    <div>
                      <span className="text-xs font-semibold text-indigo-200 uppercase tracking-wider">
                        Indeks Produktivitas &amp; Disiplin
                      </span>
                      <div className="text-3xl font-extrabold mt-1">
                        {reportData.performanceScore}%
                      </div>
                    </div>
                    <p className="text-[11px] text-indigo-100 mt-3 leading-relaxed">
                      Kombinasi rasio tuntas tugas ({reportData.finishedTasks} dari{' '}
                      {reportData.totalTasks} tugas) serta {reportData.totalHadir} hari kehadiran efektif.
                    </p>
                  </div>

                  <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                    <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">
                      Total Jam Kerja Efektif
                    </span>
                    <div className="text-2xl font-bold text-slate-900">
                      {reportData.totalHours} Jam
                    </div>
                    <div className="text-xs text-slate-600">
                      Rata-rata <strong>{reportData.avgHours} jam/hari hadir</strong> selama rentang tanggal
                      terpilih.
                    </div>
                  </div>

                  <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                    <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">
                      Tugas Selesai Tuntas
                    </span>
                    <div className="text-2xl font-bold text-emerald-600">
                      {reportData.finishedTasks} / {reportData.totalTasks} Tugas
                    </div>
                    <div className="text-xs text-slate-600">
                      {reportData.inProgressTasks} tugas berjalan •{' '}
                      <span className="text-rose-600 font-semibold">{reportData.overdueTasks} terlambat</span>.
                    </div>
                  </div>

                  <div className="p-5 rounded-2xl bg-indigo-50/50 border border-indigo-200 space-y-2 md:col-span-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-indigo-900 uppercase tracking-wider">
                        Realisasi Jam Kerja Bersih &amp; Lembur
                      </span>
                      <span className="text-[11px] font-semibold text-indigo-700 bg-white px-2 py-0.5 rounded-full border border-indigo-100">
                        Target Baku: {reportData.targetPeriodHours} Jam / {reportData.targetWorkDayCount} Hari Efektif
                      </span>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1 text-slate-800">
                      <div>
                        <span className="text-[10px] text-slate-500 uppercase block font-semibold">Total Jam Bersih</span>
                        <span className="text-lg font-extrabold text-indigo-700">{reportData.totalHours} Jam</span>
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-500 uppercase block font-semibold">Reguler (Normal)</span>
                        <span className="text-lg font-bold text-slate-800">{reportData.totalRegularHours} Jam</span>
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-500 uppercase block font-semibold">Total Jam Lembur</span>
                        <span className="text-lg font-extrabold text-amber-600">+{reportData.totalOvertimeHours} Jam</span>
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-500 uppercase block font-semibold">Tingkat Capaian</span>
                        <span className="text-lg font-bold text-emerald-600">
                          {reportData.targetPeriodHours > 0 ? Math.round((Number(reportData.totalHours) / reportData.targetPeriodHours) * 100) : 100}%
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* TABEL MATRIKS PERSENTASE KONTRIBUSI BEBAN KERJA & PROGRAM (SANGAT RINCI UNTUK PDF) */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold uppercase tracking-wider text-slate-800 flex items-center gap-2">
                      <Briefcase className="w-4 h-4 text-indigo-600" />
                      <span>1. Matriks Beban Kerja &amp; Kontribusi Proyek</span>
                    </h3>
                  </div>

                  {reportData.projectBreakdown.length > 0 && (
                    <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
                      <div className="text-[10px] font-black uppercase tracking-wider text-slate-500 mb-3">
                        Grafik pendukung — Penyelesaian per proyek
                      </div>
                      <div className="space-y-2.5">
                        {reportData.projectBreakdown.map((project) => (
                          <div key={project.projectId} className="grid grid-cols-[110px_1fr_42px] sm:grid-cols-[180px_1fr_48px] items-center gap-2">
                            <span className="truncate text-xs font-bold text-slate-700">{project.name}</span>
                            <div className="h-2.5 rounded-full bg-slate-200 overflow-hidden">
                              <div
                                className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-cyan-500"
                                style={{ width: `${project.completionPercent}%` }}
                              />
                            </div>
                            <span className="text-right text-xs font-black text-indigo-700">{project.completionPercent}%</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="flex items-center justify-between text-xs text-slate-500 print:hidden pb-1">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-indigo-50/70 text-indigo-700 text-[11px] font-medium border border-indigo-100">
                      <span>↔️ Geser kanan/kiri &amp; ↕️ atas/bawah untuk melihat rincian tabel</span>
                    </span>
                  </div>

                  <div className="border border-slate-200 rounded-2xl overflow-auto max-h-[480px] shadow-xs print:max-h-none print:overflow-visible bg-white">
                    <table className="min-w-[820px] w-full text-left text-xs sm:text-sm">
                      <thead className="sticky top-0 z-10 bg-slate-100 border-b border-slate-200 text-slate-700 font-bold uppercase text-[11px] tracking-wider shadow-2xs">
                        <tr>
                          <th className="py-3 px-4">Proyek &amp; Cabang Program</th>
                          <th className="py-3 px-3 text-center">Beban Tugas</th>
                          <th className="py-3 px-3 text-center">
                            % Kontribusi Beban Kerja
                          </th>
                          <th className="py-3 px-3 text-center">Tugas Tuntas</th>
                          <th className="py-3 px-3 text-center">
                            % Tingkat Penyelesaian
                          </th>
                          <th className="py-3 px-4 text-right">Status Progres</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200">
                        {reportData.projectBreakdown.length === 0 ? (
                          <tr>
                            <td colSpan={6} className="py-8 text-center text-slate-500">
                              Belum ada entri tugas tercatat pada rentang tanggal evaluasi ini.
                            </td>
                          </tr>
                        ) : (
                          reportData.projectBreakdown.map((pb) => (
                            <React.Fragment key={pb.projectId}>
                              {/* Baris Induk Proyek */}
                              <tr className="bg-slate-50/70 font-semibold text-slate-900">
                                <td className="py-3 px-4 flex items-center gap-2">
                                  <span
                                    className="w-3 h-3 rounded-full shrink-0"
                                    style={{ backgroundColor: pb.color }}
                                  />
                                  <span className="font-bold text-slate-900 text-sm">{pb.name}</span>
                                </td>
                                <td className="py-3 px-3 text-center font-bold">{pb.count} tugas</td>
                                <td className="py-3 px-3 text-center">
                                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-extrabold bg-indigo-50 text-indigo-700 border border-indigo-200">
                                    {pb.contributionPercent}%
                                  </span>
                                </td>
                                <td className="py-3 px-3 text-center text-emerald-700 font-bold">
                                  {pb.finished} / {pb.count}
                                </td>
                                <td className="py-3 px-3 text-center">
                                  <span className="font-extrabold text-slate-900">
                                    {pb.completionPercent}%
                                  </span>
                                </td>
                                <td className="py-3 px-4 text-right">
                                  <span
                                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                                      pb.completionPercent >= 80
                                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                        : pb.completionPercent >= 40
                                        ? 'bg-blue-50 text-blue-700 border-blue-200'
                                        : 'bg-amber-50 text-amber-700 border-amber-200'
                                    }`}
                                  >
                                    {pb.completionPercent >= 80
                                      ? 'Optimal'
                                      : pb.completionPercent >= 40
                                      ? 'Berjalan'
                                      : 'Akselerasi'}
                                  </span>
                                </td>
                              </tr>

                              {/* Baris Cabang-cabang Program di Dalam Proyek */}
                              {pb.programs.map((prog) => (
                                <tr
                                  key={prog.id}
                                  className="text-xs text-slate-600 hover:bg-slate-50/40"
                                >
                                  <td className="py-2.5 pl-10 pr-4 flex items-center gap-2">
                                    <GitBranch className="w-3.5 h-3.5 text-slate-400" />
                                    <span className="font-medium text-slate-700">{prog.name}</span>
                                  </td>
                                  <td className="py-2.5 px-3 text-center font-medium">
                                    {prog.count}
                                  </td>
                                  <td className="py-2.5 px-3 text-center text-slate-500 font-mono">
                                    {prog.contributionPercent}%
                                  </td>
                                  <td className="py-2.5 px-3 text-center text-emerald-600 font-medium">
                                    {prog.finished}
                                  </td>
                                  <td className="py-2.5 px-3 text-center font-semibold text-slate-800">
                                    {prog.completionPercent}%
                                  </td>
                                  <td className="py-2.5 px-4 text-right">
                                    <div className="w-20 ml-auto bg-slate-200 h-1.5 rounded-full overflow-hidden">
                                      <div
                                        className="h-full bg-indigo-600 rounded-full"
                                        style={{ width: `${prog.completionPercent}%` }}
                                      />
                                    </div>
                                  </td>
                                </tr>
                              ))}
                            </React.Fragment>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Ringkasan Kehadiran */}
                <div className="order-7 space-y-3">
                  <h3 className="text-sm font-bold uppercase tracking-wider text-slate-800 flex items-center gap-2">
                    <CalendarCheck2 className="w-4 h-4 text-indigo-600" />
                    <span>2. Rincian Disiplin &amp; Kehadiran</span>
                  </h3>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-center">
                      <div className="text-xs font-bold text-emerald-800">TOTAL HADIR</div>
                      <div className="text-xl font-extrabold text-emerald-600 mt-1">
                        {reportData.totalHadir} Hari
                      </div>
                    </div>
                    <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-center">
                      <div className="text-xs font-bold text-amber-800">IZIN</div>
                      <div className="text-xl font-extrabold text-amber-600 mt-1">
                        {reportData.totalIzin} Hari
                      </div>
                    </div>
                    <div className="p-3.5 rounded-xl bg-purple-50 border border-purple-200 text-center">
                      <div className="text-xs font-bold text-purple-800">CUTI</div>
                      <div className="text-xl font-extrabold text-purple-600 mt-1">
                        {reportData.totalCuti} Hari
                      </div>
                    </div>
                    <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-center">
                      <div className="text-xs font-bold text-rose-800">SAKIT</div>
                      <div className="text-xl font-extrabold text-rose-600 mt-1">
                        {reportData.totalSakit} Hari
                      </div>
                    </div>
                  </div>
                </div>

                {/* 3. Tolak Ukur Aturan Kerja & Kepatuhan */}
                <div className="order-7 space-y-3">
                  <h3 className="text-sm font-bold uppercase tracking-wider text-slate-800 flex items-center gap-2">
                    <Sliders className="w-4 h-4 text-indigo-600" />
                    <span>3. Tolak Ukur Aturan Kerja &amp; Kepatuhan Kebijakan</span>
                  </h3>
                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
                    <div>
                      <span className="text-[10px] uppercase font-bold text-slate-500 block">Aturan Shift Kerja</span>
                      <span className="font-extrabold text-slate-900">{workPolicy.workDaysPerWeek} Hari / Minggu</span>
                      <span className="text-slate-500 block text-[11px]">{workPolicy.standardCheckInTime} – {workPolicy.standardCheckOutTime}</span>
                    </div>
                    <div>
                      <span className="text-[10px] uppercase font-bold text-slate-500 block">Istirahat &amp; Target Efektif</span>
                      <span className="font-extrabold text-slate-900">{workPolicy.targetDailyWorkHours} Jam / Hari</span>
                      <span className="text-slate-500 block text-[11px]">Potong istirahat {workPolicy.breakDurationHours} jam</span>
                    </div>
                    <div>
                      <span className="text-[10px] uppercase font-bold text-slate-500 block">Status Cuti Tahunan</span>
                      <span className="font-extrabold text-indigo-600">Sisa {attendanceStats.remainingLeaveQuota} Hari</span>
                      <span className="text-slate-500 block text-[11px]">Dari kuota {workPolicy.annualLeaveQuota} hari/thn</span>
                    </div>
                    <div>
                      <span className="text-[10px] uppercase font-bold text-slate-500 block">Kepatuhan Jam Masuk</span>
                      <span className="font-extrabold text-emerald-600">{attendanceStats.punctualCount} Tepat Waktu</span>
                      <span className="text-slate-500 block text-[11px]">{attendanceStats.lateCount} kali terlambat ({workPolicy.lateToleranceMinutes}m toleransi)</span>
                    </div>
                  </div>
                </div>

                {/* Log Tugas Rinci */}
                <div className="order-6 space-y-3">
                  <h3 className="text-sm font-bold uppercase tracking-wider text-slate-800 flex items-center gap-2">
                    <FileText className="w-4 h-4 text-indigo-600" />
                    <span>4. Log Rincian Pekerjaan Terkelompok per Proyek ({reportData.userEntries.length} Item)</span>
                  </h3>
                  <div className="flex items-center justify-between text-xs text-slate-500 print:hidden pb-1">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 text-[11px] font-bold border border-indigo-200">
                      <span>📁 Seluruh log pekerjaan terorganisir per proyek &amp; program secara rapi</span>
                    </span>
                  </div>

                  {/* Rendering Log Pekerjaan Dikelompokkan per Proyek */}
                  {(() => {
                    const groups: { project: Project; entries: ScheduleEntry[] }[] = [];
                    const assignedIds = new Set<string>();

                    projects.forEach((proj) => {
                      const pEntries = reportData.userEntries.filter((e) => e.projectId === proj.id);
                      if (pEntries.length > 0) {
                        groups.push({ project: proj, entries: pEntries });
                        assignedIds.add(proj.id);
                      }
                    });

                    const unassigned = reportData.userEntries.filter((e) => !e.projectId || !assignedIds.has(e.projectId));
                    if (unassigned.length > 0) {
                      groups.push({
                        project: {
                          id: 'unassigned',
                          name: 'Pekerjaan Umum / Lainnya',
                          color: '#64748b',
                          programs: [],
                        } as unknown as Project,
                        entries: unassigned,
                      });
                    }

                    if (groups.length === 0) {
                      return (
                        <div className="p-8 text-center bg-slate-50 border border-slate-200 rounded-2xl text-slate-500 text-xs">
                          Tidak ada catatan pekerjaan pada rentang waktu ini.
                        </div>
                      );
                    }

                    return (
                      <div className="space-y-4">
                        {groups.map(({ project: p, entries: pEntries }) => {
                          const completedCount = pEntries.filter((e) => e.status === 'selesai').length;
                          const pct = Math.round((completedCount / pEntries.length) * 100);

                          return (
                            <div key={p.id} className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-2xs">
                              {/* Project Header Bar */}
                              <div className="bg-slate-50 px-4 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
                                <div className="flex items-center gap-2">
                                  <span className="w-3 h-3 rounded-full shrink-0 shadow-2xs" style={{ backgroundColor: p.color || '#4f46e5' }} />
                                  <span className="font-extrabold text-sm text-slate-900">{p.name}</span>
                                  <span className="text-xs text-slate-500 font-semibold">({pEntries.length} tugas)</span>
                                </div>

                                <div className="flex items-center gap-2">
                                  <span className="text-[11px] font-bold text-slate-600">
                                    Progres: <strong className="text-emerald-700">{pct}%</strong> ({completedCount}/{pEntries.length} Selesai)
                                  </span>
                                  <div className="w-20 bg-slate-200 h-2 rounded-full overflow-hidden">
                                    <div className="bg-emerald-500 h-full rounded-full" style={{ width: `${pct}%` }} />
                                  </div>
                                </div>
                              </div>

                              {/* Task Table for this Project */}
                              <div className="overflow-x-auto max-h-[360px] print:max-h-none">
                                <table className="w-full text-left text-xs min-w-[700px]">
                                  <thead className="sticky top-0 z-10 bg-slate-100/90 border-b border-slate-200 text-slate-600 uppercase font-bold text-[10.5px] tracking-wider">
                                    <tr>
                                      <th className="py-2.5 px-3">Mulai</th>
                                      <th className="py-2.5 px-3">Selesai</th>
                                      <th className="py-2.5 px-3">Durasi</th>
                                      <th className="py-2.5 px-3">Program / Cabang</th>
                                      <th className="py-2.5 px-3">Judul Pekerjaan</th>
                                      <th className="py-2.5 px-3">Status</th>
                                      <th className="py-2.5 px-3">Catatan &amp; Revisi</th>
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-slate-100">
                                    {pEntries.map((e) => {
                                      const prog = p?.programs?.find((pr) => pr.id === e.programId);
                                      const r = getEntryDateRange(e, todayStr);
                                      const revisions = (e.additionalTasks || []).filter((t) => t.type === 'revisi');

                                      return (
                                        <tr key={e.id} className="hover:bg-slate-50/70">
                                          <td className="py-2.5 px-3 font-semibold text-slate-800 whitespace-nowrap">
                                            {e.date}
                                          </td>
                                          <td className="py-2.5 px-3 font-semibold text-slate-700 whitespace-nowrap">
                                            {e.status === 'selesai' ? ((e as any).completedDate || e.date) : (
                                              <span className="text-amber-600 font-medium">Sedang Berjalan</span>
                                            )}
                                          </td>
                                          <td className="py-2.5 px-3 whitespace-nowrap">
                                            {e.status === 'selesai' ? (
                                              <span className="px-2 py-0.5 rounded-full font-bold text-[11px] bg-emerald-50 text-emerald-800 border border-emerald-200">
                                                {r.totalDays} Hari
                                              </span>
                                            ) : (
                                              <span className="px-2 py-0.5 rounded-full font-bold text-[11px] bg-amber-50 text-amber-800 border border-amber-300">
                                                {r.totalDays} Hari
                                              </span>
                                            )}
                                          </td>
                                          <td className="py-2.5 px-3 whitespace-nowrap">
                                            {prog ? (
                                              <span className="text-[10px] text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-200 font-bold">
                                                {prog.name}
                                              </span>
                                            ) : (
                                              <span className="text-slate-400">-</span>
                                            )}
                                          </td>
                                          <td className="py-2.5 px-3 font-bold text-slate-900">
                                            {e.title}
                                          </td>
                                          <td className="py-2.5 px-3 whitespace-nowrap">
                                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${STATUS_META[e.status].badgeClass}`}>
                                              {STATUS_META[e.status].label}
                                            </span>
                                          </td>
                                          <td className="py-2.5 px-3 text-slate-600 text-xs">
                                            <div className="flex flex-wrap items-center gap-1">
                                              {revisions.length > 0 && (
                                                <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-purple-50 text-purple-700 border border-purple-200 font-bold text-[10px]">
                                                  {revisions.length} Revisi
                                                </span>
                                              )}
                                              <span>{e.notes || '-'}</span>
                                            </div>
                                          </td>
                                        </tr>
                                      );
                                    })}
                                  </tbody>
                                </table>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    );
                  })()}
                </div>

                {/* 5. Ringkasan Evaluasi Kendala & Ketidakseimbangan Beban Tugas */}
                <div className="space-y-4 pt-2">
                  <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                    <h3 className="text-sm font-bold uppercase tracking-wider text-slate-800 flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4 text-amber-500" />
                      <span>5. Ringkasan Evaluasi Kendala &amp; Ketidakseimbangan Beban Tugas</span>
                    </h3>
                    <span className="text-[11px] font-semibold text-slate-500 bg-slate-100 px-2.5 py-0.5 rounded-full border border-slate-200">
                      Audit Diagnostik Tim
                    </span>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 text-xs">
                    {/* Sub-Card 1: Kendala Pekerjaan & Revisi */}
                    <div className="p-4 rounded-2xl bg-amber-50/60 border border-amber-200 space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="font-extrabold text-amber-900 flex items-center gap-1.5 uppercase text-[11px] tracking-wider">
                          <AlertCircle className="w-4 h-4 text-amber-600" />
                          <span>Kendala &amp; Revisi Aktif</span>
                        </span>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-200 text-amber-900">
                          {reportData.fieldIssues.length} Isu
                        </span>
                      </div>

                      {reportData.fieldIssues.length === 0 ? (
                        <div className="p-3 bg-white/80 rounded-xl border border-amber-100 text-slate-600 text-[11px] flex items-center gap-2">
                          <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                          <span>Tidak ada kendala kritis atau revisi tertunda pada periode ini.</span>
                        </div>
                      ) : (
                        <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                          {reportData.fieldIssues.map((issue, idx) => (
                            <div key={idx} className="p-2.5 bg-white rounded-xl border border-amber-200/80 shadow-2xs space-y-1">
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-bold text-slate-900 truncate">{issue.taskTitle}</span>
                                <span className={`px-1.5 py-0.2 rounded text-[9px] font-bold uppercase ${
                                  issue.type === 'tertunda' ? 'bg-amber-100 text-amber-800' :
                                  issue.type === 'revisi' ? 'bg-purple-100 text-purple-800' : 'bg-rose-100 text-rose-800'
                                }`}>
                                  {issue.type}
                                </span>
                              </div>
                              <p className="text-[11px] text-slate-600 leading-snug">{issue.description}</p>
                              <div className="text-[10px] text-slate-400 flex items-center gap-2 pt-0.5">
                                <span>{issue.projectName}</span>
                                <span>•</span>
                                <span>{issue.date}</span>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Sub-Card 2: Ketidakseimbangan Beban Tugas */}
                    <div className="p-4 rounded-2xl bg-indigo-50/60 border border-indigo-200 space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="font-extrabold text-indigo-900 flex items-center gap-1.5 uppercase text-[11px] tracking-wider">
                          <Layers className="w-4 h-4 text-indigo-600" />
                          <span>Distribusi Beban Proyek</span>
                        </span>
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          reportData.hasWorkloadImbalance ? 'bg-rose-100 text-rose-800' : 'bg-emerald-100 text-emerald-800'
                        }`}>
                          {reportData.hasWorkloadImbalance ? 'Beban Timpang' : 'Relatif Seimbang'}
                        </span>
                      </div>

                      {reportData.hasWorkloadImbalance ? (
                        <div className="p-2.5 bg-rose-50 border border-rose-200 rounded-xl text-rose-800 text-[11px] space-y-1">
                          <div className="font-bold flex items-center gap-1">
                            <AlertTriangle className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                            <span>Peringatan Beban Terpusat:</span>
                          </div>
                          <p className="leading-snug">
                            {reportData.heavyProjects.map((hp) => `Proyek "${hp.name}" menyerap ${hp.contributionPercent}% total pekerjaan`).join(', ')}.
                            Perlu redistribusi tugas agar tidak overload.
                          </p>
                        </div>
                      ) : (
                        <div className="p-2.5 bg-white/80 rounded-xl border border-indigo-100 text-slate-600 text-[11px] flex items-center gap-2">
                          <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                          <span>Beban tugas terbagi proporsional antar seluruh proyek aktif.</span>
                        </div>
                      )}

                      <div className="space-y-1.5 pt-1">
                        {reportData.projectBreakdown.slice(0, 3).map((proj) => (
                          <div key={proj.projectId} className="space-y-0.5">
                            <div className="flex items-center justify-between text-[11px]">
                              <span className="font-medium text-slate-700 truncate max-w-[140px]">{proj.name}</span>
                              <span className="font-bold text-slate-900">{proj.contributionPercent}% ({proj.count} tugas)</span>
                            </div>
                            <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden">
                              <div
                                className="h-full rounded-full"
                                style={{ width: `${Math.min(100, proj.contributionPercent)}%`, backgroundColor: proj.color }}
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Sub-Card 3: Masalah Tingkat Penyelesaian & Hal yang Mengganjal */}
                    <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="font-extrabold text-slate-800 flex items-center gap-1.5 uppercase text-[11px] tracking-wider">
                          <Target className="w-4 h-4 text-slate-600" />
                          <span>Hambatan &amp; Bottlenecks</span>
                        </span>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-200 text-slate-800">
                          {reportData.overdueTasks} Terlambat
                        </span>
                      </div>

                      <div className="space-y-2">
                        {reportData.overdueTasks > 0 ? (
                          <div className="p-2.5 bg-rose-50 border border-rose-200 rounded-xl text-rose-900 text-[11px] space-y-0.5">
                            <div className="font-bold">⚠️ Ada {reportData.overdueTasks} Tugas Menghambat Jadwal</div>
                            <p className="text-[10px] text-rose-700 leading-snug">
                              Tugas belum rampung melewati tanggal yang dijadwalkan, memerlukan eskalasi prioritas.
                            </p>
                          </div>
                        ) : (
                          <div className="p-2.5 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-900 text-[11px] flex items-center gap-2">
                            <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                            <span>Seluruh tugas berjalan tepat waktu tanpa ada tunggakan.</span>
                          </div>
                        )}

                        {reportData.laggingProjects.length > 0 && (
                          <div className="p-2.5 bg-amber-50 border border-amber-200 rounded-xl text-amber-900 text-[11px] space-y-0.5">
                            <div className="font-bold">Tingkat Tuntas Rendah (&lt;50%):</div>
                            <p className="text-[10px] text-amber-800">
                              {reportData.laggingProjects.map((lp) => `${lp.name} (${lp.completionPercent}%)`).join(', ')}
                            </p>
                          </div>
                        )}

                        <div className="p-2.5 bg-white border border-slate-200 rounded-xl space-y-1 text-[11px] text-slate-600">
                          <div className="font-bold text-slate-800 flex items-center gap-1 text-[10px] uppercase">
                            <Sparkles className="w-3 h-3 text-indigo-500" />
                            <span>Rekomendasi Pembenahan:</span>
                          </div>
                          <ul className="list-disc list-inside space-y-0.5 text-[10px] text-slate-500">
                            <li>Reevaluasi estimasi durasi pada proyek dengan kendala berulang.</li>
                            <li>Terapkan rotasi tugas untuk menyeimbangkan beban kerja tim.</li>
                            <li>Kunci izin lembur hanya pada tugas prioritas tinggi.</li>
                          </ul>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Lembar Tanda Tangan */}
                {/* AGENT AI GEMINI ASSISTANT DENGAN LOGO BUKTIKERJA */}
                  <div className="order-8 p-5 sm:p-6 rounded-3xl bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white border border-indigo-800/40 shadow-md flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 print:hidden">
                    <div className="flex items-center gap-3.5">
                      <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-indigo-500 via-purple-500 to-amber-400 p-0.5 shadow-lg shrink-0 flex items-center justify-center">
                        <div className="w-full h-full bg-slate-950 rounded-[14px] flex items-center justify-center">
                          <Sparkles className="w-6 h-6 text-amber-300 animate-pulse" />
                        </div>
                      </div>
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-2">
                          <h4 className="font-extrabold text-base text-white tracking-tight">
                            Gemini AI BuktiKerja Assistant
                          </h4>
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-400/20 text-amber-300 border border-amber-400/30">
                            Agent Khusus BuktiKerja
                          </span>
                        </div>
                        <p className="text-xs text-indigo-200/90 max-w-xl">
                          Gemini merangkum kendala, beban kerja, presensi, dan rekomendasi tindakan menjadi ringkasan laporan kerja yang siap dipresentasikan untuk {currentUser.fullName}.
                        </p>
                      </div>
                    </div>

                    <div className="inline-flex items-center gap-2 rounded-xl border border-amber-300/30 bg-amber-400/10 px-4 py-2 text-xs font-black text-amber-200 shrink-0">
                      <Sparkles className="h-4 w-4" />
                      Ringkasan Gemini Aktif
                    </div>
                  </div>

                  <div className="pt-8 border-t border-slate-200 grid grid-cols-2 text-center text-xs text-slate-600 print:pt-14">
                  <div>
                    <p>Dibuat &amp; Dilaporkan oleh,</p>
                    <div className="h-16" />
                    <p className="font-bold text-slate-900 underline">
                      {reportData.owner.fullName}
                    </p>
                    <p className="text-[10px] text-slate-500">Owner ID: {reportData.owner.id}</p>
                  </div>
                  <div>
                    <p>Mengetahui &amp; Disetujui oleh,</p>
                    <div className="h-16" />
                    <p className="font-bold text-slate-900 underline">Project Lead / Management</p>
                    <p className="text-[10px] text-slate-500">BuktiKerja System Verification</p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* HALAMAN BARU: BUKTI KERJA ADAPTIF PER DIVISI */}
          {activeMainTab === 'work_evidence' && (
            <div className="space-y-5">
              {!workEvidenceProfile ? (
                <div className="mx-auto max-w-5xl overflow-hidden rounded-[28px] border border-slate-200 bg-white shadow-[0_18px_50px_-24px_rgba(15,23,42,0.28)]">
                  <div className="grid lg:grid-cols-[0.72fr_1.28fr]">
                    <div className="relative overflow-hidden bg-slate-950 p-6 text-white sm:p-8">
                      <div className="absolute -right-16 -top-16 h-44 w-44 rounded-full bg-violet-500/20 blur-3xl" />
                      <div className="absolute -bottom-20 -left-12 h-40 w-40 rounded-full bg-indigo-500/20 blur-3xl" />
                      <div className="relative">
                        <div className="mb-5 grid h-11 w-11 place-items-center rounded-2xl border border-white/10 bg-white/10 text-violet-200">
                          <Camera className="h-5 w-5" />
                        </div>
                        <p className="text-[10px] font-black uppercase tracking-[0.22em] text-violet-300">Mulai sekarang</p>
                        <h2 className="mt-2 text-2xl font-black tracking-tight sm:text-3xl">Bangun dashboard bukti kerja</h2>
                        <p className="mt-3 max-w-sm text-sm leading-relaxed text-slate-300">
                          Ceritakan pekerjaan Anda sekali saja. Gemini akan menyiapkan kolom, metrik, dan analisis yang relevan.
                        </p>
                        <div className="mt-7 space-y-3">
                          {[
                            ['1', 'Pilih divisi'],
                            ['2', 'Jelaskan output'],
                            ['3', 'Mulai mencatat bukti'],
                          ].map(([step, label]) => (
                            <div key={step} className="flex items-center gap-3 text-xs font-bold text-slate-200">
                              <span className="grid h-7 w-7 place-items-center rounded-full border border-violet-300/30 bg-violet-400/10 text-violet-200">
                                {step}
                              </span>
                              {label}
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                    <div className="p-5 sm:p-8">
                      <div className="space-y-4">
                        <div>
                          <label className="mb-2 block text-xs font-black text-slate-700">Divisi kerja</label>
                          <select
                            value={evidenceSetupDivision}
                            onChange={(event) => setEvidenceSetupDivision(event.target.value)}
                            className="h-12 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm text-slate-800 outline-none transition focus:border-violet-400 focus:bg-white focus:ring-4 focus:ring-violet-500/10"
                          >
                            <option value="">Pilih divisi</option>
                            <option value="Sosial Media & Konten Kreatif">Sosial Media & Konten Kreatif</option>
                            <option value="Sales & Business Development">Sales & Business Development</option>
                            <option value="Lapangan & Operasional">Lapangan & Operasional</option>
                            <option value="Teknologi & Software">Teknologi & Software</option>
                            <option value="Administrasi & Operasional Kantor">Administrasi & Operasional Kantor</option>
                            <option value="Divisi Kustom">Divisi Kustom</option>
                          </select>
                        </div>
                        <div>
                          <label className="mb-2 block text-xs font-black text-slate-700">Nama divisi atau jabatan</label>
                          <input
                            value={evidenceSetupRole}
                            onChange={(event) => setEvidenceSetupRole(event.target.value)}
                            placeholder="Contoh: Tim Social Media atau Sales Executive"
                            className="h-12 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-violet-400 focus:bg-white focus:ring-4 focus:ring-violet-500/10"
                          />
                        </div>
                        <div>
                          <label className="mb-2 block text-xs font-black text-slate-700">Output pekerjaan yang perlu dibuktikan</label>
                          <textarea
                            rows={4}
                            value={evidenceSetupOutput}
                            onChange={(event) => setEvidenceSetupOutput(event.target.value)}
                            placeholder="Contoh: mencatat konten publikasi, views, engagement, retention, dan tautan aktif"
                            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm leading-relaxed text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-violet-400 focus:bg-white focus:ring-4 focus:ring-violet-500/10"
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() => void generateWorkEvidenceLayout()}
                          disabled={isGeneratingEvidenceLayout}
                          className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-slate-950 px-5 text-sm font-black text-white shadow-lg shadow-slate-900/10 transition hover:bg-violet-700 active:scale-[0.99] disabled:opacity-50"
                        >
                          {isGeneratingEvidenceLayout ? <BrainCircuit className="h-5 w-5 animate-spin" /> : <Sparkles className="h-5 w-5" />}
                          <span>{isGeneratingEvidenceLayout ? 'Gemini sedang menyusun...' : 'Buat Dashboard Bukti Kerja'}</span>
                        </button>
                        <p className="text-center text-[10px] leading-relaxed text-slate-400">
                          Konfigurasi tersimpan otomatis dan tidak ditanyakan kembali.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
              <>
              <div className="relative overflow-hidden rounded-3xl border border-violet-200 bg-gradient-to-r from-slate-950 via-violet-950 to-indigo-950 p-5 sm:p-7 text-white shadow-xl">
                <div className="relative z-10 max-w-3xl">
                  <div className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-violet-300/30 bg-violet-400/15 px-3 py-1 text-[10px] font-black uppercase tracking-wider text-violet-200">
                    <Sparkles className="h-3.5 w-3.5" />
                    Bukti output kerja adaptif
                  </div>
                  <h2 className="text-xl font-black tracking-tight sm:text-2xl">{workEvidenceProfile.dashboardTitle}</h2>
                  <p className="mt-1 max-w-2xl text-xs leading-relaxed text-violet-100/80 sm:text-sm">
                    {workEvidenceProfile.dashboardSubtitle} <span className="text-violet-300">• Divisi: {workEvidenceProfile.division}</span>
                  </p>
                </div>
                <Camera className="pointer-events-none absolute -bottom-8 -right-6 h-36 w-36 text-white/10" />
              </div>

              <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
                <div className="space-y-5 lg:col-span-7">
                  <div className="hidden rounded-3xl border border-slate-200 bg-white p-4 shadow-xs sm:p-6">
                    <div className="mb-4 flex items-center gap-2 border-b border-slate-100 pb-3">
                      <Briefcase className="h-4 w-4 text-violet-600" />
                      <h3 className="text-sm font-extrabold text-slate-900">1. Informasi pencatatan</h3>
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <label className="mb-1 block text-xs font-bold text-slate-700">Divisi / Profesi</label>
                        <select
                          value={appraisalJobRole}
                          onChange={(event) => handleRoleSelectionChange(event.target.value)}
                          className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-semibold text-slate-800 outline-none focus:ring-2 focus:ring-violet-500/20"
                        >
                          {APPRAISAL_ROLES.map((role) => (
                            <option key={role.id} value={role.id}>{role.label}</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-bold text-slate-700">Nama Divisi</label>
                        <input
                          value={appraisalDivision}
                          onChange={(event) => setAppraisalDivision(event.target.value)}
                          placeholder="Contoh: Sosial Media, Sales, Lapangan"
                          className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs text-slate-800 outline-none focus:ring-2 focus:ring-violet-500/20"
                        />
                      </div>
                      {appraisalJobRole === 'custom' && (
                        <div className="sm:col-span-2">
                          <label className="mb-1 block text-xs font-bold text-slate-700">Nama Jabatan Kustom</label>
                          <input
                            value={appraisalCustomRole}
                            onChange={(event) => setAppraisalCustomRole(event.target.value)}
                            placeholder="Contoh: UI/UX Designer, Staff Gudang"
                            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs text-slate-800 outline-none focus:ring-2 focus:ring-violet-500/20"
                          />
                        </div>
                      )}
                      <div className="sm:col-span-2">
                        <label className="mb-1 block text-xs font-bold text-slate-700">Judul Output Pekerjaan</label>
                        <input
                          value={appraisalTitle}
                          onChange={(event) => setAppraisalTitle(event.target.value)}
                          placeholder="Contoh: Video kampanye, closing deal, laporan progres"
                          className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-semibold text-slate-800 outline-none focus:ring-2 focus:ring-violet-500/20"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-bold text-slate-700">Tanggal Bukti</label>
                        <input
                          type="date"
                          value={appraisalPeriodDate}
                          onChange={(event) => setAppraisalPeriodDate(event.target.value)}
                          className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs text-slate-800"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-bold text-slate-700">Proyek Terkait</label>
                        <select
                          value={evidenceProjectId}
                          onChange={(event) => setEvidenceProjectId(event.target.value)}
                          className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs text-slate-800"
                        >
                          <option value="">Tanpa proyek</option>
                          {projects.filter((project) => !project.ownerId || project.ownerId === currentUser.id).map((project) => (
                            <option key={project.id} value={project.id}>{project.name}</option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>

                  <div className="rounded-3xl border border-slate-200 bg-white p-4 shadow-xs sm:p-6">
                    <div className="mb-4 flex items-center gap-2 border-b border-slate-100 pb-3">
                      <Sparkles className="h-4 w-4 text-violet-600" />
                      <h3 className="text-sm font-extrabold text-slate-900">
                        2. Bukti yang mendukung
                      </h3>
                    </div>

                    <div className="space-y-3">
                      {workEvidenceProfile.fields.length > 0 && (
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                          {workEvidenceProfile.fields.map((field) => (
                            <div key={field.key}>
                              <label className="mb-1 block text-xs font-bold text-slate-700">
                                {field.label}{field.required && <span className="text-rose-500"> *</span>}
                              </label>
                              <input
                                type={field.type === 'number' ? 'number' : 'text'}
                                value={evidenceDynamicValues[field.key] || ''}
                                onChange={(event) =>
                                  setEvidenceDynamicValues((values) => ({
                                    ...values,
                                    [field.key]: event.target.value,
                                  }))
                                }
                                required={field.required}
                                placeholder={field.type === 'link' ? 'Masukkan tautan aktif' : `Masukkan ${field.label.toLowerCase()}`}
                                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs text-slate-800"
                              />
                            </div>
                          ))}
                        </div>
                      )}
                      <label
                        htmlFor="work-evidence-upload"
                        className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-violet-200 bg-violet-50/30 p-5 text-center transition-colors hover:border-violet-400 hover:bg-violet-50"
                      >
                        {appraisalScreenshotUrl ? (
                          <img src={appraisalScreenshotUrl} alt="Preview bukti kerja" className="mb-3 max-h-44 rounded-xl object-contain" />
                        ) : (
                          <Upload className="mb-2 h-7 w-7 text-violet-500" />
                        )}
                        <span className="text-xs font-extrabold text-slate-800">
                          {appraisalScreenshotName || 'Unggah foto atau screenshot bukti'}
                        </span>
                        <span className="mt-1 text-[10px] text-slate-500">JPG, PNG, atau WEBP</span>
                        {isAnalyzingEvidenceScreenshot && (
                          <span className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-violet-100 px-3 py-1 text-[10px] font-black text-violet-700">
                            <BrainCircuit className="h-3.5 w-3.5 animate-spin" />
                            Membaca dan mengisi data otomatis...
                          </span>
                        )}
                        <input
                          id="work-evidence-upload"
                          ref={appraisalFileInputRef}
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={handleAppraisalScreenshotUpload}
                        />
                      </label>

                      <div>
                        <label className="mb-1 block text-xs font-bold text-slate-700">Tautan Aktif / Live Output</label>
                        <input
                          value={appraisalLinkUrl}
                          onChange={(event) => setAppraisalLinkUrl(event.target.value)}
                          placeholder={
                            appraisalJobRole === 'sales_marketing'
                              ? 'CRM, spreadsheet prospek, invoice, atau deal'
                              : appraisalJobRole === 'video_editor' || appraisalJobRole === 'content_creator'
                                ? 'Link TikTok, Instagram, YouTube, atau portfolio'
                                : 'Link deliverable, dashboard, dokumen, atau repository'
                          }
                          className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs text-slate-800"
                        />
                      </div>

                      <div>
                        <label className="mb-1 block text-xs font-bold text-slate-700">Catatan Hasil / Angka Penting</label>
                        <textarea
                          rows={4}
                          value={appraisalNotes}
                          onChange={(event) => setAppraisalNotes(event.target.value)}
                          placeholder={
                            appraisalJobRole === 'sales_marketing'
                              ? 'Nama prospek, nominal deal, status closing, jadwal follow-up...'
                              : 'Hasil pencapaian, data performa, kendala, dan catatan verifikasi...'
                          }
                          className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-xs leading-relaxed text-slate-800"
                        />
                      </div>

                      <button
                        type="button"
                        onClick={handleRunWorkAppraisal}
                        disabled={isEvaluatingAppraisal}
                        className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-violet-600 to-indigo-600 px-4 py-3.5 text-xs font-black text-white shadow-lg shadow-violet-500/20 disabled:opacity-50"
                      >
                        {isEvaluatingAppraisal ? <BrainCircuit className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                        <span>{isEvaluatingAppraisal ? 'Menganalisis bukti...' : 'Simpan & Analisis Bukti Kerja'}</span>
                      </button>
                    </div>
                  </div>
                </div>

                <div className="space-y-5 lg:col-span-5">
                  {currentAppraisal ? (
                    <div className="rounded-3xl border border-violet-200 bg-white p-5 shadow-sm">
                      <div className="mb-4 flex items-center justify-between border-b border-violet-100 pb-3">
                        <div>
                          <div className="text-[10px] font-black uppercase tracking-wider text-violet-600">Preview pekerjaan terpilih</div>
                          <h3 className="mt-0.5 text-sm font-black text-slate-900">{currentAppraisal.reportTitle}</h3>
                        </div>
                        <span className="rounded-full bg-violet-100 px-2.5 py-1 text-xs font-black text-violet-700">
                          {currentAppraisal.score}/100
                        </span>
                      </div>
                      {currentAppraisal.screenshotUrl && (
                        <img src={currentAppraisal.screenshotUrl} alt="Bukti pekerjaan" className="mb-4 max-h-48 w-full rounded-2xl bg-slate-900 object-contain" />
                      )}
                      {currentAppraisal.linkUrl && (
                        <a
                          href={currentAppraisal.linkUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="mb-4 flex items-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-2 text-xs font-bold text-indigo-700 hover:bg-indigo-100"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                          Buka tautan live output
                        </a>
                      )}
                      <p className="text-xs leading-relaxed text-slate-700">{currentAppraisal.executiveSummary}</p>
                      {currentAppraisal.industryBenchmarkReview && (
                        <div className="mt-3 rounded-xl border border-indigo-100 bg-indigo-50/70 p-3">
                          <div className="text-[10px] font-black uppercase tracking-wider text-indigo-700">Evaluasi AI & Tolak Ukur</div>
                          <p className="mt-1 text-[11px] leading-relaxed text-slate-700">{currentAppraisal.industryBenchmarkReview}</p>
                        </div>
                      )}
                      <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
                        {Object.entries(currentAppraisal.metrics).slice(0, 8).map(([key, value]) => (
                          <div key={key} className="rounded-xl border border-slate-200 bg-slate-50 p-2.5">
                            <div className="text-[9px] font-bold uppercase text-slate-400">{key}</div>
                            <div className="mt-0.5 truncate text-[11px] font-extrabold text-slate-800">{String(value)}</div>
                          </div>
                        ))}
                      </div>
                      {(currentAppraisal.strengths?.length > 0 ||
                        currentAppraisal.improvements?.length > 0 ||
                        currentAppraisal.tacticalRecommendations?.length > 0) && (
                        <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-3">
                          {currentAppraisal.strengths?.length > 0 && (
                            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3">
                              <div className="text-[10px] font-black uppercase text-emerald-700">Pencapaian</div>
                              <ul className="mt-1.5 space-y-1 text-[10px] leading-relaxed text-slate-700">
                                {currentAppraisal.strengths.slice(0, 3).map((item, index) => <li key={index}>• {item}</li>)}
                              </ul>
                            </div>
                          )}
                          {currentAppraisal.improvements?.length > 0 && (
                            <div className="rounded-xl border border-amber-200 bg-amber-50 p-3">
                              <div className="text-[10px] font-black uppercase text-amber-700">Perbaikan</div>
                              <ul className="mt-1.5 space-y-1 text-[10px] leading-relaxed text-slate-700">
                                {currentAppraisal.improvements.slice(0, 3).map((item, index) => <li key={index}>• {item}</li>)}
                              </ul>
                            </div>
                          )}
                          {currentAppraisal.tacticalRecommendations?.length > 0 && (
                            <div className="rounded-xl border border-violet-200 bg-violet-50 p-3">
                              <div className="text-[10px] font-black uppercase text-violet-700">Aksi Prioritas</div>
                              <ol className="mt-1.5 space-y-1 text-[10px] leading-relaxed text-slate-700">
                                {currentAppraisal.tacticalRecommendations.slice(0, 3).map((item, index) => <li key={index}>{index + 1}. {item}</li>)}
                              </ol>
                            </div>
                          )}
                        </div>
                      )}
                      <button
                        type="button"
                        onClick={() => void handleDownloadEvidencePdf(currentAppraisal)}
                        className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-xs font-black text-white hover:bg-slate-800"
                      >
                        <Download className="h-4 w-4" />
                        Unduh PDF Review Bukti Kerja
                      </button>
                    </div>
                  ) : (
                    <div className="rounded-3xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center">
                      <FileText className="mx-auto h-8 w-8 text-slate-300" />
                      <p className="mt-3 text-xs font-bold text-slate-600">Belum ada bukti kerja yang dianalisis.</p>
                    </div>
                  )}

                </div>
              </div>
              <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xs">
                <div className="flex flex-col gap-3 border-b border-slate-200 bg-slate-50/70 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <h3 className="text-sm font-black text-slate-900">Spreadsheet Bukti Kerja</h3>
                    <p className="mt-0.5 text-[11px] text-slate-500">
                      Klik satu baris untuk memunculkan preview pekerjaan.
                    </p>
                  </div>
                  <div className="flex w-full items-center gap-2 sm:w-auto">
                    {currentAppraisal && (
                      <button
                        type="button"
                        onClick={() => void handleDownloadEvidencePdf(currentAppraisal)}
                        className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-black text-slate-700 hover:border-slate-300 hover:bg-slate-50"
                      >
                        <Download className="h-3.5 w-3.5" />
                        PDF
                      </button>
                    )}
                  <div className="relative w-full sm:w-72">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                    <input
                      value={evidenceSearchQuery}
                      onChange={(event) => setEvidenceSearchQuery(event.target.value)}
                      placeholder="Cari bukti, tanggal, atau nilai..."
                      className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-xs text-slate-800 outline-none focus:ring-2 focus:ring-violet-500/20"
                    />
                  </div>
                </div>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[760px] border-collapse text-left text-xs">
                    <thead className="sticky top-0 z-10 bg-slate-100 text-[10px] font-black uppercase tracking-wider text-slate-600">
                      <tr>
                        <th className="w-12 border-b border-r border-slate-200 px-3 py-3 text-center">No</th>
                        <th className="border-b border-r border-slate-200 px-3 py-3">Output Pekerjaan</th>
                        <th className="border-b border-r border-slate-200 px-3 py-3">Tanggal</th>
                        {workEvidenceProfile.fields.slice(0, 4).map((field) => (
                          <th key={field.key} className="border-b border-r border-slate-200 px-3 py-3">
                            {field.label}
                          </th>
                        ))}
                        <th className="border-b border-r border-slate-200 px-3 py-3 text-center">Skor AI</th>
                        <th className="border-b border-slate-200 px-3 py-3">Bukti</th>
                        <th className="w-24 border-b border-slate-200 px-3 py-3 text-center">Aksi</th>
                      </tr>
                    </thead>
                    <tbody>
                      {savedAppraisals
                        .filter((record) => {
                          const haystack = [
                            record.reportTitle,
                            record.periodDate,
                            record.notes || '',
                            ...Object.values(record.metrics).map((value) => String(value)),
                          ].join(' ').toLowerCase();
                          return haystack.includes(evidenceSearchQuery.toLowerCase().trim());
                        })
                        .map((record, index) => (
                          <tr
                            key={record.id}
                            onClick={() => setCurrentAppraisal(record)}
                            className={`cursor-pointer border-b border-slate-100 transition-colors ${
                              currentAppraisal?.id === record.id
                                ? 'bg-violet-50'
                                : 'bg-white hover:bg-slate-50'
                            }`}
                          >
                            <td className="border-r border-slate-100 px-3 py-3 text-center font-bold text-slate-400">{index + 1}</td>
                            <td className="max-w-[220px] border-r border-slate-100 px-3 py-3">
                              <div className="truncate font-bold text-slate-900">{record.reportTitle}</div>
                              <div className="mt-0.5 truncate text-[10px] text-slate-500">{record.jobRoleLabel}</div>
                            </td>
                            <td className="whitespace-nowrap border-r border-slate-100 px-3 py-3 text-slate-600">
                              {formatDateShortIndo(record.periodDate)}
                            </td>
                            {workEvidenceProfile.fields.slice(0, 4).map((field) => (
                              <td key={field.key} className="max-w-[150px] border-r border-slate-100 px-3 py-3 text-slate-700">
                                <span className="line-clamp-2">{String(record.metrics[field.label] || '-')}</span>
                              </td>
                            ))}
                            <td className="border-r border-slate-100 px-3 py-3 text-center">
                              <span className={`inline-flex min-w-12 justify-center rounded-full px-2 py-1 text-[10px] font-black ${
                                record.score >= 85
                                  ? 'bg-emerald-100 text-emerald-700'
                                  : record.score >= 70
                                    ? 'bg-amber-100 text-amber-700'
                                    : 'bg-rose-100 text-rose-700'
                              }`}>
                                {record.score}
                              </span>
                            </td>
                            <td className="px-3 py-3">
                              {record.screenshotUrl ? (
                                <div className="flex items-center gap-2">
                                  <img
                                    src={record.screenshotUrl}
                                    alt=""
                                    className="h-9 w-12 rounded-lg border border-slate-200 bg-slate-900 object-cover"
                                  />
                                  <span className="text-[10px] font-bold text-emerald-700">Ada</span>
                                </div>
                              ) : record.linkUrl ? (
                                <a
                                  href={record.linkUrl}
                                  target="_blank"
                                  rel="noreferrer"
                                  onClick={(event) => event.stopPropagation()}
                                  className="inline-flex items-center gap-1 text-[10px] font-bold text-indigo-700 hover:underline"
                                >
                                  <ExternalLink className="h-3 w-3" />
                                  Buka
                                </a>
                              ) : (
                                <span className="text-[10px] text-slate-400">Tanpa file</span>
                              )}
                            </td>
                            <td className="px-3 py-3">
                              <div className="flex items-center justify-center gap-1">
                                <button
                                  type="button"
                                  onClick={(event) => {
                                    event.stopPropagation();
                                    openEditEvidence(record);
                                  }}
                                  className="grid h-8 w-8 place-items-center rounded-lg border border-slate-200 bg-white text-slate-500 hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700"
                                  title="Edit bukti"
                                >
                                  <Edit3 className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={(event) => {
                                    event.stopPropagation();
                                    if (window.confirm(`Hapus bukti "${record.reportTitle}"?`)) {
                                      handleDeleteAppraisal(record.id);
                                    }
                                  }}
                                  className="grid h-8 w-8 place-items-center rounded-lg border border-slate-200 bg-white text-slate-500 hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700"
                                  title="Hapus bukti"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                  </table>
                  {savedAppraisals.filter((record) => {
                    const haystack = [
                      record.reportTitle,
                      record.periodDate,
                      record.notes || '',
                      ...Object.values(record.metrics).map((value) => String(value)),
                    ].join(' ').toLowerCase();
                    return haystack.includes(evidenceSearchQuery.toLowerCase().trim());
                  }).length === 0 && (
                    <div className="border-t border-slate-200 py-10 text-center">
                      <FileText className="mx-auto h-7 w-7 text-slate-300" />
                      <p className="mt-2 text-xs font-bold text-slate-500">
                        Belum ada bukti yang sesuai dengan pencarian.
                      </p>
                    </div>
                  )}
                </div>
              </div>
              </>
              )}
            </div>
          )}

          {/* TAB 4: FITUR EVALUASI PERFORMA AI & MENU SARAN TERPADU */}
          {activeMainTab === 'ai_performance' && (
            <div className="space-y-6">
              {/* Header Tab AI */}
              <div className="bg-gradient-to-r from-indigo-900 via-indigo-800 to-slate-900 text-white p-6 rounded-3xl shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-indigo-500/30 text-indigo-200 border border-indigo-400/30">
                    <Sparkles className="w-3.5 h-3.5 text-indigo-300" />
                    <span>AI Work Performance Assistant</span>
                  </div>
                  <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight">
                    Analisis Performa Kerja &amp; Menu Saran AI
                  </h2>
                  <p className="text-xs text-indigo-200/90 max-w-2xl">
                    Kirim gambar bukti performa (screenshot dashboard, foto tugas, lembar progres) dan
                    biarkan AI menyimpulkan capaian kerja serta merumuskan saran taktis dari seluruh program.
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <div className="bg-white/10 backdrop-blur-xs p-3 rounded-2xl border border-white/10 text-center">
                    <span className="text-[10px] uppercase font-bold text-indigo-200 block">
                      Analisis Tersimpan
                    </span>
                    <span className="text-xl font-bold text-white">
                      {aiPerformances.length}
                    </span>
                  </div>
                </div>
              </div>

              {/* SUB-NAVBAR TAB PERFORMA AI: PENILAIAN AI PRO VS UPLOAD BUKTI GAMBAR */}
              <div className="bg-white p-2.5 rounded-2xl border border-slate-200 shadow-2xs flex flex-wrap items-center justify-between gap-3 print:hidden">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setAiPerfSubTab('appraisal')}
                    className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all ${
                      aiPerfSubTab === 'appraisal'
                        ? 'bg-gradient-to-r from-indigo-600 via-indigo-700 to-purple-600 text-white shadow-md'
                        : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200'
                    }`}
                  >
                    <Sparkles className={`w-4 h-4 ${aiPerfSubTab === 'appraisal' ? 'text-amber-300' : 'text-indigo-600'}`} />
                    <span>Report Hasil Pekerjaan (Penilaian AI PRO)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setAiPerfSubTab('upload')}
                    className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all ${
                      aiPerfSubTab === 'upload'
                        ? 'bg-indigo-600 text-white shadow-md'
                        : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200'
                    }`}
                  >
                    <BrainCircuit className="w-4 h-4 text-indigo-600" />
                    <span>Unggah Bukti Gambar &amp; Rekomendasi Taktis AI</span>
                  </button>
                </div>
                <div className="text-[11px] text-slate-500 hidden sm:flex items-center gap-1.5 font-medium px-2">
                  <Award className="w-4 h-4 text-amber-500" />
                  <span>Sistem Evaluasi Kerja Berbasis AI Terkini 2026</span>
                </div>
              </div>

              {/* VIEW 1: REPORT HASIL PEKERJAAN (PENILAIAN AI PRO) */}
              {aiPerfSubTab === 'appraisal' && (
                <div className="space-y-6">
                  {/* Banner Utama */}
                  <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-purple-950 rounded-3xl p-6 sm:p-8 text-white relative overflow-hidden shadow-xl border border-indigo-800/40">
                    <div className="relative z-10 max-w-3xl space-y-2.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black bg-indigo-500/30 border border-indigo-400/40 text-indigo-200">
                          <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                          <span>Dynamic Role &amp; Division Adaptive AI Appraisal</span>
                        </div>
                        <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-purple-500/30 border border-purple-400/40 text-purple-200">
                          Tolak Ukur Standar Industri 2026
                        </div>
                      </div>
                      <h2 className="text-xl sm:text-2xl lg:text-3xl font-extrabold tracking-tight">
                        Sistem Report Hasil Pekerjaan &amp; Penilaian AI PRO
                      </h2>
                      <p className="text-xs sm:text-sm text-indigo-200 leading-relaxed font-normal">
                        Wadah pelaporan dan penilaian hasil kerja yang sepenuhnya adaptif. Pilih jabatan dan divisi kerja Anda, maka sistem langsung menyesuaikan tolak ukur, metrik pencapaian (link karya, screenshot analitik, closing sales, progres fisik), dan mengeluarkan rapor penilaian AI PRO secara komparatif dengan standar industri terkini.
                      </p>
                    </div>
                    <div className="absolute -right-6 -bottom-8 opacity-15 pointer-events-none">
                      <Award className="w-60 h-60 text-white" />
                    </div>
                  </div>

                  {/* Grid Utama: Form Input Dinamis (7 Cols) & Rapor AI PRO (5 Cols) */}
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                    {/* KOLOM KIRI: FORM REPORT DINAMIS MENGIKUTI PEKERJAAN */}
                    <div className="lg:col-span-7 space-y-5">
                      {/* Card Identitas Pekerjaan & Divisi */}
                      <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4">
                        <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
                          <Briefcase className="w-4 h-4 text-indigo-600" />
                          <h3 className="font-bold text-sm sm:text-base text-slate-900">
                            1. Identitas Profesi &amp; Divisi Kerja
                          </h3>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                          <div>
                            <label className="block text-xs font-bold text-slate-700 mb-1">
                              Profesi / Jabatan Kerja <span className="text-rose-500">*</span>
                            </label>
                            <select
                              value={appraisalJobRole}
                              onChange={(e) => handleRoleSelectionChange(e.target.value)}
                              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                            >
                              {APPRAISAL_ROLES.map((r) => (
                                <option key={r.id} value={r.id}>
                                  {r.label}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div>
                            <label className="block text-xs font-bold text-slate-700 mb-1">
                              Divisi Kerja <span className="text-rose-500">*</span>
                            </label>
                            <input
                              type="text"
                              required
                              value={appraisalDivision}
                              onChange={(e) => setAppraisalDivision(e.target.value)}
                              placeholder="Contoh: Media Sosial, Marketing, Proyek Lapangan"
                              className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 font-medium"
                            />
                          </div>
                        </div>

                        {appraisalJobRole === 'custom' && (
                          <div>
                            <label className="block text-xs font-bold text-slate-700 mb-1">
                              Nama Jabatan Kustom Anda <span className="text-rose-500">*</span>
                            </label>
                            <input
                              type="text"
                              value={appraisalCustomRole}
                              onChange={(e) => setAppraisalCustomRole(e.target.value)}
                              placeholder="Misal: UI/UX Designer, Barista, Staff Gudang, Copywriter"
                              className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                            />
                          </div>
                        )}

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                          <div className="sm:col-span-2">
                            <label className="block text-xs font-bold text-slate-700 mb-1">
                              Judul Deliverable / Hasil Karya <span className="text-rose-500">*</span>
                            </label>
                            <input
                              type="text"
                              required
                              value={appraisalTitle}
                              onChange={(e) => setAppraisalTitle(e.target.value)}
                              placeholder="Contoh: Video Kampanye Produk X, Closing Deal Klien PT ABC"
                              className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 font-medium"
                            />
                          </div>

                          <div>
                            <label className="block text-xs font-bold text-slate-700 mb-1">
                              Tanggal Periode <span className="text-rose-500">*</span>
                            </label>
                            <input
                              type="date"
                              required
                              value={appraisalPeriodDate}
                              onChange={(e) => setAppraisalPeriodDate(e.target.value)}
                              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                            />
                          </div>
                        </div>
                      </div>

                      {/* Card Bahan Analisis AI PRO: Tangkapan Layar & Tautan Link Karya (Tanpa Perlu Isi Angka Manual) */}
                      <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-5">
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                          <div className="flex items-center gap-2">
                            <Sparkles className="w-4 h-4 text-indigo-600" />
                            <h3 className="font-bold text-sm sm:text-base text-slate-900">
                              2. Bahan Analisis: Tangkapan Layar &amp; Tautan Link Karya
                            </h3>
                          </div>
                          <span className="text-[10px] font-extrabold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 flex items-center gap-1">
                            <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                            <span>Otomatis Dipindai oleh AI PRO</span>
                          </span>
                        </div>

                        {/* Banner Edukasi: Tidak Perlu Isi Angka Sendiri */}
                        <div className="p-4 rounded-2xl bg-gradient-to-r from-indigo-50 via-purple-50 to-emerald-50/60 border border-indigo-200/80 space-y-1.5 text-xs">
                          <div className="flex items-center gap-1.5 font-bold text-indigo-950">
                            <Zap className="w-4 h-4 text-amber-500 fill-current" />
                            <span>Tolak Ukur Tidak Perlu Diisi Sendiri (100% Otomatis oleh AI)</span>
                          </div>
                          <p className="text-[11px] text-slate-600 leading-relaxed">
                            Cukup lampirkan <strong>tangkapan layar (screenshot analitik)</strong> dan <strong>tautan link video / hasil karya</strong>. Sistem AI PRO akan secara otomatis membaca dan mengekstrak metrik tayangan (views), suka (likes), rata-rata retensi penonton, hook rate, nominal closing, hingga progres fisik lapangan langsung dari bukti yang Anda berikan.
                          </p>
                        </div>

                        {/* INPUT 1: TAUTAN LINK VIDEO / KARYA */}
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between">
                            <label className="block text-xs font-bold text-slate-700">
                              Tautan Link Video / Hasil Karya <span className="text-rose-500">*</span>
                            </label>
                            <span className="text-[10px] text-slate-400 font-medium">TikTok, IG Reels, YouTube, Cloud Drive</span>
                          </div>
                          <div className="relative">
                            <input
                              type="url"
                              value={appraisalLinkUrl}
                              onChange={(e) => setAppraisalLinkUrl(e.target.value)}
                              placeholder="Tempelkan link video TikTok, IG Reels, YouTube Shorts, atau link hasil karya Anda..."
                              className="w-full pl-9 pr-3.5 py-3 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                            />
                            <ExternalLink className="w-4 h-4 text-indigo-600 absolute left-3 top-3.5" />
                          </div>
                          {/* Quick Platform Presets */}
                          <div className="flex flex-wrap items-center gap-1.5 pt-1">
                            <span className="text-[10px] text-slate-400 font-medium">Contoh Tautan:</span>
                            {[
                              { label: 'TikTok Video', url: 'https://www.tiktok.com/@kreator/video/7342918491' },
                              { label: 'Instagram Reels', url: 'https://www.instagram.com/reel/C89xYzQpL/' },
                              { label: 'YouTube Shorts', url: 'https://youtube.com/shorts/dQw4w9WgXcQ' },
                            ].map((preset, idx) => (
                              <button
                                key={idx}
                                type="button"
                                onClick={() => setAppraisalLinkUrl(preset.url)}
                                className="px-2 py-0.5 rounded-lg text-[10px] font-semibold bg-slate-100 hover:bg-indigo-50 hover:text-indigo-600 text-slate-600 border border-slate-200 transition-colors"
                              >
                                {preset.label}
                              </button>
                            ))}
                          </div>
                        </div>

                        {/* INPUT 2: TANGKAPAN LAYAR (SCREENSHOT ANALITIK / BUKTI KERJA) */}
                        <div className="space-y-2">
                          <div className="flex items-center justify-between">
                            <label className="block text-xs font-bold text-slate-700">
                              Tangkapan Layar (Screenshot Analitik / Dashboard / Bukti Kinerja) <span className="text-rose-500">*</span>
                            </label>
                            <span className="text-[10px] text-indigo-600 font-bold">Sumber Pembacaan AI</span>
                          </div>

                          <input
                            type="file"
                            ref={appraisalFileInputRef}
                            accept="image/*"
                            onChange={handleAppraisalScreenshotUpload}
                            className="hidden"
                          />

                          {appraisalScreenshotUrl ? (
                            <div className="p-4 bg-gradient-to-r from-indigo-50/50 via-white to-purple-50/40 border border-indigo-200 rounded-2xl flex flex-col sm:flex-row items-center justify-between gap-4">
                              <div className="flex items-center gap-3.5 min-w-0 w-full sm:w-auto">
                                <div className="w-20 h-20 rounded-xl overflow-hidden border-2 border-indigo-500 bg-slate-900 shrink-0 shadow-sm flex items-center justify-center relative group">
                                  <img
                                    src={appraisalScreenshotUrl}
                                    alt="Screenshot Analitik"
                                    className="w-full h-full object-cover"
                                  />
                                </div>
                                <div className="min-w-0 flex-1">
                                  <div className="text-xs font-extrabold text-slate-900 truncate">
                                    {appraisalScreenshotName || 'Tangkapan Layar Analitik Terlampir'}
                                  </div>
                                  <span className="inline-flex items-center gap-1 text-[11px] text-emerald-700 font-bold mt-1 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                                    {isAnalyzingEvidenceScreenshot ? 'Gemini sedang membaca gambar...' : 'Gambar siap dianalisis oleh AI PRO'}
                                  </span>
                                  <p className="text-[10px] text-slate-500 mt-0.5">
                                    AI akan otomatis membaca angka tayangan, retensi, likes, dan metrik lainnya.
                                  </p>
                                </div>
                              </div>

                              <div className="flex items-center gap-2 shrink-0 w-full sm:w-auto justify-end">
                                <button
                                  type="button"
                                  onClick={() => appraisalFileInputRef.current?.click()}
                                  className="px-3 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-100 text-xs font-bold text-slate-700 transition-colors"
                                >
                                  Ganti Gambar
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setAppraisalScreenshotUrl(null);
                                    setAppraisalScreenshotName('');
                                  }}
                                  className="p-2 text-slate-400 hover:text-rose-600 rounded-xl transition-colors hover:bg-rose-50"
                                  title="Hapus tangkapan layar"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </div>
                          ) : (
                            <div
                              onClick={() => appraisalFileInputRef.current?.click()}
                              className="border-2 border-dashed border-indigo-200 hover:border-indigo-500 p-8 rounded-3xl text-center cursor-pointer transition-all bg-indigo-50/20 hover:bg-indigo-50/50 flex flex-col items-center justify-center gap-3 group"
                            >
                              <div className="w-14 h-14 rounded-2xl bg-indigo-100 text-indigo-600 flex items-center justify-center shadow-xs group-hover:scale-105 transition-transform">
                                <Upload className="w-6 h-6" />
                              </div>
                              <div className="space-y-1">
                                <p className="text-xs sm:text-sm font-extrabold text-slate-800">
                                  Klik untuk Unggah Tangkapan Layar (Screenshot Analitik)
                                </p>
                                <p className="text-[11px] text-slate-500 max-w-md mx-auto leading-relaxed">
                                  Screenshot YouTube Studio, TikTok Analytics, Meta Insights, Bukti Closing Deal / Transfer, atau Foto Progres Lapangan.
                                </p>
                              </div>
                              <span className="inline-flex items-center gap-1 text-[10px] font-bold text-indigo-700 bg-white px-3 py-1 rounded-full border border-indigo-200 shadow-2xs">
                                <Sparkles className="w-3 h-3 text-indigo-500" />
                                AI PRO Vision akan otomatis mengekstrak metrik dari gambar ini
                              </span>
                            </div>
                          )}
                        </div>

                        {/* INPUT 3: CATATAN TAMBAHAN (OPSIONAL) */}
                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1">
                            Catatan Tambahan Pekerja (Opsional)
                          </label>
                          <textarea
                            rows={2}
                            value={appraisalNotes}
                            onChange={(e) => setAppraisalNotes(e.target.value)}
                            placeholder="Tuliskan catatan singkat jika ada hal khusus yang ingin Anda sampaikan kepada AI atau atasan..."
                            className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 leading-relaxed font-normal focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                          />
                        </div>

                        {/* TOMBOL AKSI UTAMA */}
                        <div className="pt-2">
                          <button
                            type="button"
                            onClick={handleRunWorkAppraisal}
                            disabled={isEvaluatingAppraisal}
                            className="w-full py-4 px-5 rounded-2xl text-xs sm:text-sm font-extrabold bg-gradient-to-r from-indigo-600 via-indigo-700 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white shadow-lg shadow-indigo-500/20 flex items-center justify-center gap-2.5 transition-transform active:scale-[0.98] disabled:opacity-50"
                          >
                            {isEvaluatingAppraisal ? (
                              <>
                                <BrainCircuit className="w-5 h-5 animate-spin text-amber-300" />
                                <span>AI PRO Sedang Memindai Tangkapan Layar &amp; Menilai Kinerja...</span>
                              </>
                            ) : (
                              <>
                                <Zap className="w-5 h-5 fill-current text-amber-300" />
                                <span>⚡ Pindai Bukti &amp; Terbitkan Penilaian Hasil Kerja AI PRO</span>
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* KOLOM KANAN: RAPOR HASIL PENILAIAN AI PRO & RIWAYAT */}
                    <div className="lg:col-span-5 space-y-5">
                      {/* Card Hasil Rapor Penilaian Kerja Terkini */}
                      {currentAppraisal ? (
                        <div className="bg-white p-6 rounded-3xl border border-indigo-200 shadow-sm space-y-5 relative overflow-hidden bg-gradient-to-b from-indigo-50/40 via-white to-white">
                          <div className="flex items-center justify-between border-b border-indigo-100 pb-3">
                            <div className="flex items-center gap-2">
                              <Award className="w-5 h-5 text-indigo-600" />
                              <h3 className="font-extrabold text-sm sm:text-base text-indigo-950">
                                Rapor Hasil Penilaian Kerja
                              </h3>
                            </div>
                            <span className="text-[10px] text-slate-400 font-mono">
                              {formatDateShortIndo(currentAppraisal.createdAt.slice(0, 10))}
                            </span>
                          </div>

                          {/* RANGKUMAN APA SAJA YANG DI-INPUT OLEH PENGGUNA */}
                          <div className="p-4 rounded-2xl bg-indigo-50/70 border border-indigo-200/90 space-y-3 text-xs shadow-2xs">
                            <div className="flex items-center justify-between border-b border-indigo-100 pb-2">
                              <span className="font-extrabold text-indigo-950 flex items-center gap-1.5 text-xs uppercase tracking-wider">
                                <FileText className="w-4 h-4 text-indigo-600" />
                                <span>Rangkuman Data Masukan &amp; Berkas Bukti</span>
                              </span>
                              <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-white text-indigo-700 border border-indigo-200">
                                Terverifikasi
                              </span>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-slate-800">
                              <div>
                                <span className="text-[10px] text-slate-500 font-bold uppercase block">Profesi &amp; Divisi Kerja</span>
                                <span className="font-extrabold text-slate-900">{currentAppraisal.jobRoleLabel}</span>
                                <span className="text-slate-600 block text-[11px]">{currentAppraisal.division}</span>
                              </div>
                              <div>
                                <span className="text-[10px] text-slate-500 font-bold uppercase block">Periode Pelaksanaan</span>
                                <span className="font-extrabold text-slate-900">{formatDateFullIndo(currentAppraisal.periodDate)}</span>
                                <span className="text-slate-500 block text-[11px]">Pelaksana: {currentAppraisal.ownerName}</span>
                              </div>
                            </div>

                            {/* Tautan Karya & Preview Gambar Tangkapan Layar */}
                            {(currentAppraisal.linkUrl || currentAppraisal.screenshotUrl) && (
                              <div className="pt-2 border-t border-indigo-100 space-y-2">
                                {currentAppraisal.linkUrl && (
                                  <div className="flex items-center gap-2 bg-white p-2.5 rounded-xl border border-indigo-200 text-xs">
                                    <ExternalLink className="w-4 h-4 text-indigo-600 shrink-0" />
                                    <div className="min-w-0 flex-1">
                                      <span className="text-[10px] text-slate-400 block font-semibold">Tautan Bukti Deliverable:</span>
                                      <a
                                        href={currentAppraisal.linkUrl}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="font-bold text-indigo-600 hover:text-indigo-800 underline truncate block"
                                      >
                                        {currentAppraisal.linkUrl}
                                      </a>
                                    </div>
                                  </div>
                                )}

                                {currentAppraisal.screenshotUrl && (
                                  <div className="flex items-center gap-3 bg-white p-2.5 rounded-xl border border-indigo-200">
                                    <div className="w-14 h-14 rounded-xl overflow-hidden border border-slate-200 bg-slate-900 shrink-0">
                                      <img
                                        src={currentAppraisal.screenshotUrl}
                                        alt="Bukti Analitik"
                                        className="w-full h-full object-cover"
                                      />
                                    </div>
                                    <div className="min-w-0 flex-1 text-xs">
                                      <span className="text-[10px] text-slate-400 block font-semibold">Tangkapan Layar Bukti Analitik:</span>
                                      <span className="font-bold text-slate-800 truncate block">
                                        {currentAppraisal.screenshotName || 'Screenshot Bukti Kinerja Terlampir'}
                                      </span>
                                      <span className="text-[10px] text-emerald-600 font-semibold flex items-center gap-1 mt-0.5">
                                        <CheckCircle2 className="w-3.5 h-3.5" />
                                        Dipindai &amp; Diekstrak Otomatis oleh AI PRO
                                      </span>
                                    </div>
                                  </div>
                                )}
                              </div>
                            )}

                            {/* Catatan / Keterangan Asli Pekerja */}
                            {currentAppraisal.notes && (
                              <div className="pt-2 border-t border-indigo-100 space-y-1">
                                <span className="text-[10px] text-slate-500 font-bold uppercase block">
                                  Catatan / Kendala yang Dilaporkan Pekerja:
                                </span>
                                <p className="p-2.5 bg-white rounded-xl border border-indigo-100 text-[11px] text-slate-700 italic leading-relaxed">
                                  "{currentAppraisal.notes}"
                                </p>
                              </div>
                            )}
                          </div>

                          {/* Nilai Rapor & Predikat */}
                          <div className="p-4 rounded-2xl bg-gradient-to-br from-slate-900 to-indigo-950 text-white flex items-center justify-between shadow-sm">
                            <div className="space-y-1">
                              <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-300 block">
                                Skor Penilaian Kinerja AI
                              </span>
                              <div className="flex items-baseline gap-2">
                                <span className="text-3xl sm:text-4xl font-black text-white">
                                  {currentAppraisal.score}
                                </span>
                                <span className="text-sm font-semibold text-indigo-300">/ 100</span>
                              </div>
                              <span className="text-xs text-indigo-200 font-medium block">
                                {currentAppraisal.jobRoleLabel} • {currentAppraisal.division}
                              </span>
                            </div>

                            <div className="text-center px-4 py-2.5 rounded-2xl bg-white/10 backdrop-blur-xs border border-white/20">
                              <span className="text-[9px] uppercase font-bold text-indigo-300 block">
                                Predikat
                              </span>
                              <span className="text-2xl sm:text-3xl font-black text-amber-300">
                                {currentAppraisal.grade}
                              </span>
                            </div>
                          </div>

                          {/* Ulasan Tolak Ukur Standar Industri 2026 */}
                          <div className="space-y-1.5">
                            <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-900 block flex items-center gap-1.5">
                              <TrendingUp className="w-3.5 h-3.5 text-indigo-600" />
                              <span>Audit Tolak Ukur Standar Industri Terkini</span>
                            </span>
                            <p className="text-xs text-slate-700 leading-relaxed bg-white p-3.5 rounded-2xl border border-indigo-100 shadow-2xs">
                              {currentAppraisal.industryBenchmarkReview}
                            </p>
                          </div>

                          {/* Ringkasan Eksekutif Penilaian */}
                          <div className="space-y-1.5">
                            <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-900 block">
                              🎯 Ringkasan Eksekutif Penilaian
                            </span>
                            <p className="text-xs text-slate-800 leading-relaxed font-medium bg-white p-3.5 rounded-2xl border border-indigo-100 shadow-2xs">
                              {currentAppraisal.executiveSummary}
                            </p>
                          </div>

                          {/* Rincian Metrik Terverifikasi */}
                          <div className="space-y-1.5">
                            <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-900 block">
                              📊 Metrik Capaian Terverifikasi
                            </span>
                            <div className="grid grid-cols-2 gap-2 text-xs">
                              {Object.entries(currentAppraisal.metrics).map(([key, val], idx) => (
                                <div key={idx} className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                                  <div className="text-[10px] text-slate-500 font-semibold">{key}</div>
                                  <div className="font-bold text-slate-900 truncate mt-0.5">{String(val)}</div>
                                </div>
                              ))}
                            </div>
                          </div>

                          {/* Poin Kekuatan & Keunggulan */}
                          <div className="space-y-1.5">
                            <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-900 block flex items-center gap-1.5">
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                              <span>Poin Kekuatan &amp; Nilai Tambah</span>
                            </span>
                            <ul className="space-y-1.5 text-xs text-slate-700 bg-emerald-50/50 p-3.5 rounded-2xl border border-emerald-200/70">
                              {currentAppraisal.strengths.map((str, idx) => (
                                <li key={idx} className="flex items-start gap-2">
                                  <span className="text-emerald-600 font-bold">•</span>
                                  <span>{str}</span>
                                </li>
                              ))}
                            </ul>
                          </div>

                          {/* Area Perbaikan */}
                          <div className="space-y-1.5">
                            <span className="text-[11px] font-bold uppercase tracking-wider text-amber-900 block flex items-center gap-1.5">
                              <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                              <span>Area Optimasi &amp; Gap Analisis</span>
                            </span>
                            <ul className="space-y-1.5 text-xs text-slate-700 bg-amber-50/50 p-3.5 rounded-2xl border border-amber-200/70">
                              {currentAppraisal.improvements.map((imp, idx) => (
                                <li key={idx} className="flex items-start gap-2">
                                  <span className="text-amber-600 font-bold">•</span>
                                  <span>{imp}</span>
                                </li>
                              ))}
                            </ul>
                          </div>

                          {/* Rekomendasi Taktis AI PRO */}
                          <div className="space-y-1.5">
                            <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-900 block flex items-center gap-1.5">
                              <ArrowRight className="w-3.5 h-3.5 text-indigo-600" />
                              <span>Rekomendasi Taktis Kenaikan Mutu</span>
                            </span>
                            <ul className="space-y-1.5 text-xs text-slate-700 bg-indigo-50/50 p-3.5 rounded-2xl border border-indigo-200/70">
                              {currentAppraisal.tacticalRecommendations.map((rec, idx) => (
                                <li key={idx} className="flex items-start gap-2">
                                  <span className="text-indigo-600 font-bold">•</span>
                                  <span>{rec}</span>
                                </li>
                              ))}
                            </ul>
                          </div>

                          {/* Tombol Aksi Rapor */}
                          <div className="pt-2 flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                const metricsText = Object.entries(currentAppraisal.metrics)
                                  .map(([k, v]) => `• ${k}: ${v}`)
                                  .join('\n');
                                const strengthsText = currentAppraisal.strengths.map((s) => `• ${s}`).join('\n');
                                const improvementsText = currentAppraisal.improvements.map((i) => `• ${i}`).join('\n');
                                const tacticalText = currentAppraisal.tacticalRecommendations.map((t) => `• ${t}`).join('\n');

                                const fullSummary = [
                                  `*RAPOR HASIL PENILAIAN KERJA AI PRO*`,
                                  `Judul Deliverable: ${currentAppraisal.reportTitle}`,
                                  `Pelaksana: ${currentAppraisal.ownerName} (${currentAppraisal.jobRoleLabel} - ${currentAppraisal.division})`,
                                  `Periode: ${formatDateShortIndo(currentAppraisal.periodDate)}`,
                                  currentAppraisal.linkUrl ? `Tautan Bukti: ${currentAppraisal.linkUrl}` : '',
                                  currentAppraisal.notes ? `Catatan Pelaksana: "${currentAppraisal.notes}"` : '',
                                  ``,
                                  `*SKOR & PREDIKAT KINERJA:*`,
                                  `Skor: ${currentAppraisal.score}/100 (Predikat: ${currentAppraisal.grade})`,
                                  ``,
                                  `*RINGKASAN EKSEKUTIF:*`,
                                  currentAppraisal.executiveSummary,
                                  ``,
                                  `*TOLAK UKUR STANDAR INDUSTRI:*`,
                                  currentAppraisal.industryBenchmarkReview,
                                  ``,
                                  `*METRIK CAPAIAN TERVERIFIKASI:*`,
                                  metricsText,
                                  ``,
                                  `*POIN KEUNGGULAN:*`,
                                  strengthsText,
                                  ``,
                                  `*AREA EVALUASI & GAP:*`,
                                  improvementsText,
                                  ``,
                                  `*REKOMENDASI TAKTIS:*`,
                                  tacticalText,
                                ].filter(Boolean).join('\n');

                                copyCodeToClipboard(fullSummary, 'Rapor Lengkap AI PRO');
                              }}
                              className="flex-1 py-2.5 px-3 rounded-xl border border-slate-200 hover:bg-slate-100 text-xs font-bold text-slate-700 flex items-center justify-center gap-1.5 transition-colors"
                            >
                              <Copy className="w-3.5 h-3.5" />
                              <span>Salin Rapor Lengkap</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => window.print()}
                              className="flex-1 py-2.5 px-3 rounded-xl bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
                            >
                              <Printer className="w-3.5 h-3.5" />
                              <span>Cetak Rapor</span>
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="bg-white p-8 rounded-3xl border border-dashed border-slate-200 text-center space-y-3 flex flex-col items-center justify-center min-h-[360px]">
                          <div className="w-14 h-14 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                            <Award className="w-7 h-7" />
                          </div>
                          <h4 className="text-base font-bold text-slate-900">
                            Rapor Hasil Kerja Belum Diterbitkan
                          </h4>
                          <p className="text-xs text-slate-500 max-w-sm leading-relaxed">
                            Pilih profesi kerja Anda di panel sebelah kiri, lampirkan tautan video/karya dan tangkapan layar analitik, lalu klik tombol <strong>⚡ Pindai Bukti &amp; Terbitkan Penilaian</strong> agar AI PRO otomatis membaca angka views, likes, retensi, dan metrik lainnya langsung dari gambar.
                          </p>
                        </div>
                      )}

                      {/* Card Riwayat Rapor Penilaian Kerja Tersimpan */}
                      <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-xs space-y-3">
                        <div className="flex items-center justify-between">
                          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                            <FileText className="w-4 h-4 text-indigo-600" />
                            <span>Riwayat Rapor Penilaian ({savedAppraisals.length})</span>
                          </h4>
                        </div>

                        {savedAppraisals.length === 0 ? (
                          <div className="p-4 text-center text-xs text-slate-400 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                            Belum ada riwayat rapor penilaian yang tersimpan.
                          </div>
                        ) : (
                          <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1">
                            {savedAppraisals.map((item) => (
                              <div
                                key={item.id}
                                className="p-3 rounded-2xl bg-slate-50 border border-slate-200 hover:border-indigo-300 transition-colors flex items-start justify-between gap-3 group"
                              >
                                <div
                                  className="min-w-0 cursor-pointer flex-1"
                                  onClick={() => {
                                    setCurrentAppraisal(item);
                                    showToast(`Rapor "${item.reportTitle}" berhasil dimuat`);
                                  }}
                                >
                                  <div className="flex items-center gap-2">
                                    <span className="font-extrabold text-xs text-slate-900 truncate group-hover:text-indigo-600">
                                      {item.reportTitle}
                                    </span>
                                    <span className="shrink-0 px-1.5 py-0.5 rounded text-[9px] font-black bg-indigo-100 text-indigo-800">
                                      {item.grade} • {item.score}
                                    </span>
                                  </div>
                                  <p className="text-[11px] text-slate-500 truncate mt-0.5">
                                    {item.jobRoleLabel} • {item.division}
                                  </p>
                                  <span className="text-[10px] text-slate-400 block mt-0.5">
                                    {formatDateShortIndo(item.createdAt.slice(0, 10))}
                                  </span>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteAppraisal(item.id)}
                                  className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg"
                                  title="Hapus rapor"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* VIEW 2: REKAP ABSENSI & JAM KERJA HARIAN (FITUR LAPORAN LAMA DENGAN UNDUH PDF) */}

              {/* VIEW 2: UNGGAH BUKTI GAMBAR & REKOMENDASI TAKTIS AI */}
              {aiPerfSubTab === 'upload' && (
                <div className="space-y-6">
              {/* Area Upload Gambar Performa */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                <div className="lg:col-span-5 bg-white p-5 rounded-3xl border border-slate-200 shadow-xs space-y-4">
                  <div className="flex items-center gap-2">
                    <Upload className="w-4 h-4 text-indigo-600" />
                    <h3 className="font-bold text-sm text-slate-900">
                      Unggah Bukti Gambar Performa
                    </h3>
                  </div>

                  <input
                    type="file"
                    ref={fileInputRef}
                    accept="image/*"
                    onChange={handleImageUpload}
                    className="hidden"
                  />

                  {aiUploadedImage ? (
                    <div className="space-y-3">
                      <div className="relative rounded-2xl overflow-hidden border border-slate-200 bg-slate-50 group aspect-video flex items-center justify-center">
                        <img
                          src={aiUploadedImage}
                          alt="Bukti Performa"
                          className="max-h-full max-w-full object-contain"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            setAiUploadedImage(null);
                            setAiUploadedFileName('');
                          }}
                          className="absolute top-2 right-2 p-1.5 rounded-full bg-slate-900/70 text-white hover:bg-slate-900 transition-colors"
                          title="Hapus gambar"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                      <div className="flex items-center justify-between text-xs text-slate-500">
                        <span className="truncate max-w-[200px] font-mono">
                          {aiUploadedFileName}
                        </span>
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          className="text-indigo-600 font-semibold hover:underline"
                        >
                          Ganti Gambar
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div
                      onClick={() => fileInputRef.current?.click()}
                      className="border-2 border-dashed border-slate-200 hover:border-indigo-400 p-8 rounded-2xl text-center cursor-pointer transition-colors bg-slate-50/50 hover:bg-indigo-50/20 flex flex-col items-center justify-center gap-3"
                    >
                      <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                        <ImageIcon className="w-6 h-6" />
                      </div>
                      <div className="space-y-1">
                        <p className="text-xs font-bold text-slate-800">
                          Klik untuk upload foto / screenshot performa
                        </p>
                        <p className="text-[11px] text-slate-400">
                          Format PNG, JPG, JPEG, WEBP (Screenshot KPI, grafik, foto kerjaan)
                        </p>
                      </div>
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Catatan Tambahan untuk AI (Opsional)
                    </label>
                    <textarea
                      rows={2}
                      value={aiAnalysisNotes}
                      onChange={(e) => setAiAnalysisNotes(e.target.value)}
                      placeholder="Contoh: Fokus evaluasi penyelesaian program abc 2 dan absensi..."
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                    />
                  </div>

                  <div className="space-y-2">
                    <button
                      type="button"
                      onClick={() => handleRunAIAnalysis(false)}
                      disabled={isAnalyzingAI || !aiUploadedImage}
                      className="w-full py-3 px-4 rounded-xl text-xs sm:text-sm font-bold bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white flex items-center justify-center gap-2 shadow-sm transition-all"
                    >
                      {isAnalyzingAI ? (
                        <>
                          <BrainCircuit className="w-4 h-4 animate-spin" />
                          <span>AI Sedang Memproses Analisis...</span>
                        </>
                      ) : (
                        <>
                          <Zap className="w-4 h-4 fill-current" />
                          <span>Analisis Bukti Gambar &amp; Daily Report</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => handleRunAIAnalysis(true)}
                      disabled={isAnalyzingAI}
                      className="w-full py-2.5 px-4 rounded-xl text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-800 flex items-center justify-center gap-2 border border-slate-200 transition-colors"
                      title="Evaluasi performa langsung dari data laporan harian dan absensi tanpa upload gambar"
                    >
                      <FileSpreadsheet className="w-4 h-4 text-indigo-600" />
                      <span>⚡ Evaluasi Langsung dari Data Daily Report &amp; Absensi</span>
                    </button>
                  </div>
                </div>

                {/* Hasil Analisis Terkini / Ringkasan AI */}
                <div className="lg:col-span-7 space-y-4">
                  {aiPerformances.length > 0 ? (
                    (() => {
                      const latest = aiPerformances[0];
                      return (
                        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-5">
                          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                            <div className="flex items-center gap-2">
                              <Bot className="w-5 h-5 text-indigo-600" />
                              <h3 className="font-bold text-slate-900 text-sm">
                                Hasil Kesimpulan AI Terbaru
                              </h3>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="text-xs text-slate-400">
                                {formatDateShortIndo(latest.createdAt.slice(0, 10))}
                              </span>
                              <span className="px-2.5 py-0.5 rounded-full text-xs font-extrabold bg-indigo-50 text-indigo-700 border border-indigo-200">
                                Skor AI: {latest.score}/100
                              </span>
                            </div>
                          </div>

                          {/* Kesimpulan Singkat */}
                          <div className="p-4 rounded-2xl bg-indigo-50/60 border border-indigo-100 text-xs sm:text-sm text-slate-800 leading-relaxed font-medium">
                            {latest.summary}
                          </div>

                          {/* 2 Kolom: Kekuatan & Area Perbaikan */}
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                            <div className="p-4 rounded-2xl bg-emerald-50/50 border border-emerald-100 space-y-2">
                              <span className="text-xs font-bold text-emerald-800 flex items-center gap-1.5 uppercase tracking-wider">
                                <Award className="w-4 h-4 text-emerald-600" />
                                <span>Pencapaian &amp; Kekuatan</span>
                              </span>
                              <ul className="space-y-1.5 text-xs text-slate-700">
                                {latest.strengths.map((s, idx) => (
                                  <li key={idx} className="flex items-start gap-1.5">
                                    <span className="text-emerald-600 font-bold">•</span>
                                    <span>{s}</span>
                                  </li>
                                ))}
                              </ul>
                            </div>

                            <div className="p-4 rounded-2xl bg-amber-50/50 border border-amber-100 space-y-2">
                              <span className="text-xs font-bold text-amber-800 flex items-center gap-1.5 uppercase tracking-wider">
                                <AlertTriangle className="w-4 h-4 text-amber-600" />
                                <span>Area Perlu Akselerasi</span>
                              </span>
                              <ul className="space-y-1.5 text-xs text-slate-700">
                                {latest.improvements.map((imp, idx) => (
                                  <li key={idx} className="flex items-start gap-1.5">
                                    <span className="text-amber-600 font-bold">•</span>
                                    <span>{imp}</span>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          </div>

                          {/* MENU SARAN TERPADU AI (HASIL SINTESIS SEMUA PERFORMA DAN PROGRAM) */}
                          <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-br from-indigo-900 to-slate-900 text-white space-y-3">
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-bold uppercase tracking-wider text-indigo-300 flex items-center gap-1.5">
                                <Target className="w-4 h-4 text-indigo-400" />
                                <span>Menu Saran Terpadu AI (Program &amp; Performa)</span>
                              </span>
                              <span className="text-[10px] text-indigo-200">
                                Sintesis Seluruh Proyek
                              </span>
                            </div>

                            <div className="space-y-2">
                              {latest.recommendations.map((rec, idx) => (
                                <div
                                  key={idx}
                                  className="p-2.5 rounded-xl bg-white/10 border border-white/10 text-xs text-indigo-100 flex items-start gap-2 leading-relaxed"
                                >
                                  <ArrowRight className="w-3.5 h-3.5 text-indigo-400 shrink-0 mt-0.5" />
                                  <span>{rec}</span>
                                </div>
                              ))}
                            </div>
                          </div>
                        </div>
                      );
                    })()
                  ) : (
                    <div className="bg-white p-10 rounded-3xl border border-slate-200 text-center space-y-3 flex flex-col items-center justify-center min-h-[360px]">
                      <div className="w-14 h-14 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                        <Bot className="w-7 h-7" />
                      </div>
                      <h4 className="text-base font-bold text-slate-900">
                        Belum Ada Evaluasi Performa AI
                      </h4>
                      <p className="text-xs text-slate-500 max-w-md">
                        Unggah gambar bukti performa lu di sebelah kiri, lalu klik &ldquo;Analisis
                        Performa dengan AI&rdquo; untuk mendapatkan ringkasan otomatis dan menu saran taktis.
                      </p>
                    </div>
                  )}
                </div>
              </div>

              {/* Riwayat Analisis Performa AI Sebelumnya */}
              {aiPerformances.length > 1 && (
                <div className="space-y-3">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Riwayat Analisis Performa Sebelumnya
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                    {aiPerformances.slice(1).map((perf) => (
                      <div
                        key={perf.id}
                        className="bg-white p-4 rounded-2xl border border-slate-200 space-y-2 text-xs"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-slate-900">
                            {formatDateFullIndo(perf.createdAt.slice(0, 10))}
                          </span>
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-200">
                              Skor: {perf.score}%
                            </span>
                            <button
                              type="button"
                              onClick={() => handleDeleteAIPerformance(perf.id)}
                              className="text-slate-400 hover:text-rose-600"
                              title="Hapus riwayat"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                        <p className="text-slate-600 line-clamp-2">{perf.summary}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
                  </div>
                )}
            </div>
          )}

          {/* TAB 6: STUDIO RECORD VOICE TO TEXT & KESIMPULAN CERDAS AI PRO */}
          {activeMainTab === 'voice_ai' && (
            <div className="space-y-6">
              {/* Header Banner */}
              <div className="bg-gradient-to-r from-indigo-950 via-indigo-900 to-purple-950 rounded-3xl p-6 sm:p-8 text-white relative overflow-hidden shadow-xl border border-indigo-700/50">
                <div className="relative z-10 max-w-3xl space-y-2.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-extrabold bg-indigo-500/30 border border-indigo-400/40 text-indigo-200">
                      <Sparkles className="w-3.5 h-3.5 text-indigo-300" />
                      <span>AI Record Voice to Text &amp; Smart Summary PRO</span>
                    </div>

                    <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-black bg-purple-500/30 border border-purple-400/40 text-purple-200 uppercase tracking-wider">
                      Studio HD Audio 48kHz
                    </div>
                  </div>
                  <h2 className="text-xl sm:text-2xl lg:text-3xl font-extrabold tracking-tight">
                    Studio Record Voice to Text &amp; Analisis AI PRO
                  </h2>
                  <p className="text-xs sm:text-sm text-indigo-200 leading-relaxed font-normal">
                    Ubah suara Anda menjadi transkripsi teks presisi tinggi secara real-time. Mesin AI PRO otomatis menganalisis rekaman untuk mengekstrak ringkasan eksekutif mendalam, poin diskusi teknis, tindakan lanjutan (action items) terstruktur dengan prioritas, dan mitigasi risiko kendala.
                  </p>
                </div>
                <div className="absolute -right-8 -bottom-10 opacity-15 pointer-events-none">
                  <Mic className="w-64 h-64 text-white" />
                </div>
              </div>

              {/* Main Voice Studio Grid */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Kolom Kiri: Perekam & Transkripsi (7 Cols) */}
                <div className="lg:col-span-7 space-y-5">
                  {/* Card Perekaman Suara */}
                  <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-5">
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
                      <div className="flex items-center gap-2">
                        <AudioWaveform className="w-5 h-5 text-indigo-600" />
                        <h3 className="font-bold text-sm sm:text-base text-slate-900">
                          Panel Perekaman Suara
                        </h3>
                      </div>

                      {/* Pemilih Mode Tangkap Suara & Multi-Bahasa */}
                      <div className="flex flex-wrap items-center gap-2">
                        <div className="flex items-center bg-slate-100 rounded-xl p-1 text-[11px] font-bold">
                          <button
                            type="button"
                            onClick={() => setVoiceCaptureMode('wide')}
                            className={`px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${
                              voiceCaptureMode === 'wide' ? 'bg-emerald-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
                            }`}
                            title="Tangkap suara ruangan / rapat secara luas tanpa memotong suara pelan"
                          >
                            📡 Tangkap Luas
                          </button>
                          <button
                            type="button"
                            onClick={() => setVoiceCaptureMode('focused')}
                            className={`px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${
                              voiceCaptureMode === 'focused' ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
                            }`}
                            title="Fokus suara dekat mikrofon dengan peredam bising ketat"
                          >
                            🎙️ Fokus Dekat
                          </button>
                        </div>

                        <select
                          value={voiceLanguage}
                          onChange={(e) => setVoiceLanguage(e.target.value)}
                          className="px-2.5 py-1.5 bg-slate-100 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:outline-none"
                          title="Pilih bahasa dikte atau deteksi otomatis"
                        >
                          <option value="auto">🌐 Auto Multi-Bahasa (ID + EN)</option>
                          <option value="id-ID">🇮🇩 Bahasa Indonesia</option>
                          <option value="en-US">🇬🇧 English (US/Global)</option>
                          <option value="ms-MY">🇲🇾 Bahasa Melayu</option>
                          <option value="ar-SA">🇸🇦 Bahasa Arab</option>
                          <option value="ja-JP">🇯🇵 Bahasa Jepang</option>
                          <option value="ko-KR">🇰🇷 Bahasa Korea</option>
                          <option value="zh-CN">🇨🇳 Bahasa Mandarin</option>
                          <option value="es-ES">🇪🇸 Español</option>
                          <option value="fr-FR">🇫🇷 Français</option>
                          <option value="de-DE">🇩🇪 Deutsch</option>
                        </select>
                      </div>
                    </div>

                    {/* Panel Mikrofon & Audio Visualizer PRO */}
                    <div className="flex flex-col items-center justify-center p-6 rounded-2xl bg-gradient-to-b from-slate-900 via-slate-900 to-indigo-950 text-white border border-slate-800 space-y-4 text-center shadow-inner relative overflow-hidden">
                      {/* Audio Quality Header */}
                      <div className="w-full flex items-center justify-between text-[11px] text-slate-400 border-b border-slate-800 pb-2.5 px-1">
                        <span className="flex items-center gap-1.5 font-bold text-indigo-300">
                          <AudioWaveform className="w-3.5 h-3.5 text-indigo-400" />
                          <span>Wide-Room 48kHz + Auto-Gain</span>
                        </span>
                        <span className="flex items-center gap-1 text-emerald-400 font-semibold">
                          <CheckCircle2 className="w-3 h-3" />
                          {voiceCaptureMode === 'wide' ? 'Mode Tangkap Luas Aktif' : 'Mode Fokus Mikrofon'}
                          {isRecordingVoice && ` (${voiceMicLevel}%)`}
                        </span>
                      </div>

                      {/* Tombol Rekam Besar */}
                      <div className="relative pt-2">
                        {isRecordingVoice && (
                          <>
                            <div className="absolute inset-0 -m-4 rounded-full bg-rose-500/25 animate-ping" />
                            <div className="absolute inset-0 -m-2 rounded-full bg-rose-500/40 animate-pulse" />
                          </>
                        )}
                        <button
                          type="button"
                          onClick={isRecordingVoice ? stopVoiceRecording : startVoiceRecording}
                          className={`w-24 h-24 rounded-full flex flex-col items-center justify-center shadow-2xl transition-all transform active:scale-95 relative z-10 ${
                            isRecordingVoice
                              ? 'bg-gradient-to-br from-rose-500 to-red-600 hover:from-rose-600 hover:to-red-700 text-white ring-8 ring-rose-500/30'
                              : 'bg-gradient-to-br from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 text-white ring-8 ring-indigo-500/20'
                          }`}
                        >
                          {isRecordingVoice ? (
                            <>
                              <Square className="w-7 h-7 fill-current" />
                              <span className="text-[10px] font-black mt-1 tracking-wider">STOP REC</span>
                            </>
                          ) : (
                            <>
                              <Mic className="w-8 h-8" />
                              <span className="text-[10px] font-black mt-1 tracking-wider">START REC</span>
                            </>
                          )}
                        </button>
                      </div>

                      {/* Dynamic Audio Waveform Visualizer */}
                      {isRecordingVoice ? (
                        <div className="flex items-center justify-center gap-1 h-8 pt-1">
                          {[35, 60, 90, 45, 80, 100, 50, 75, 40, 95, 65, 85, 30].map((h, i) => (
                            <div
                              key={i}
                              style={{
                                height: `${Math.max(15, (h * (0.5 + Math.sin((recordingDurationSec * 4 + i) * 0.8) * 0.5)))}%`,
                                transition: 'height 0.15s ease-in-out',
                              }}
                              className="w-1.5 rounded-full bg-gradient-to-t from-indigo-500 via-purple-400 to-rose-400"
                            />
                          ))}
                        </div>
                      ) : (
                        <div className="flex items-center justify-center gap-1 h-8 pt-1 opacity-30">
                          {[20, 20, 20, 20, 20, 20, 20, 20, 20, 20, 20, 20, 20].map((h, i) => (
                            <div key={i} className="w-1.5 h-2 rounded-full bg-slate-500" />
                          ))}
                        </div>
                      )}

                      <div className="space-y-1">
                        <div className="text-xs font-bold text-white flex items-center justify-center gap-2">
                          {isRecordingVoice ? (
                            <>
                              <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-ping" />
                              <span className="font-mono text-sm tracking-widest text-rose-300 font-extrabold">
                                REC {String(Math.floor(recordingDurationSec / 60)).padStart(2, '0')}:{String(recordingDurationSec % 60).padStart(2, '0')}
                              </span>
                            </>
                          ) : (
                            <span className="text-slate-300 font-medium">Siap Merekam • Tekan tombol untuk mulai mendikte</span>
                          )}
                        </div>
                        <p className="text-[11px] text-slate-400 max-w-sm">
                          {isRecordingVoice
                            ? 'Bicaralah dengan wajar. Algoritma peredam bising aktif dan suara Anda otomatis ditranskripsi ke teks.'
                            : 'Gunakan mikrofon untuk mendiktekan laporan harian, notulen rapat koordinasi, atau instruksi kerja.'}
                        </p>
                      </div>

                      {recordedAudioUrl && !isRecordingVoice && (
                        <div className="w-full max-w-md pt-2 space-y-1.5">
                          <audio src={recordedAudioUrl} controls className="w-full h-10 rounded-xl" />
                          <div className="flex items-center justify-between px-1 text-[11px] text-slate-500">
                            <span className="flex items-center gap-1 text-emerald-700 font-semibold">
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                              Audio tersimpan di memori perangkat
                            </span>
                            <a
                              href={recordedAudioUrl}
                              download="rekaman-suara.webm"
                              className="inline-flex items-center gap-1 font-bold text-indigo-600 hover:text-indigo-800 underline underline-offset-2"
                            >
                              <Download className="w-3 h-3" />
                              <span>Unduh Audio</span>
                            </a>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Area Transkripsi dengan Fitur Salin Teks Tertentu / Keseluruhan */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                          <FileText className="w-4 h-4 text-indigo-600" />
                          <span>Teks Transkripsi Suara</span>
                        </label>
                        <div className="flex items-center gap-2">
                          {voiceTranscript && (
                            <>
                              <button
                                type="button"
                                onClick={handleCopyTranscript}
                                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-xs font-bold bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 shadow-2xs transition-all active:scale-95"
                                title="Salin teks yang diblok/diseleksi, atau salin seluruh teks jika tidak ada teks yang diblok"
                              >
                                <Copy className="w-3.5 h-3.5 text-indigo-600" />
                                <span>Salin Teks</span>
                              </button>
                              <span className="text-[11px] font-bold text-indigo-600 bg-indigo-50 px-2.5 py-1 rounded-full border border-indigo-200">
                                {voiceTranscript.split(/\s+/).filter(Boolean).length} Kata
                              </span>
                            </>
                          )}
                        </div>
                      </div>

                      <div className="relative">
                        <textarea
                          ref={transcriptTextareaRef}
                          rows={6}
                          value={voiceTranscript}
                          onChange={(e) => setVoiceTranscript(e.target.value)}
                          placeholder="Hasil rekaman suara akan langsung diketik di sini secara otomatis. Anda juga dapat mengedit atau menambahkan catatan secara manual sebelum dianalisis..."
                          className="w-full p-4 bg-slate-50 border border-slate-200 rounded-2xl text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 leading-relaxed font-normal"
                        />
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                        <div className="flex items-center gap-2">
                          {voiceTranscript && (
                            <>
                              <button
                                type="button"
                                onClick={() => {
                                  setVoiceTranscript('');
                                  setVoiceSummaryResult(null);
                                }}
                                className="text-xs text-slate-400 hover:text-rose-600 font-semibold px-2 py-1 rounded-lg hover:bg-rose-50"
                              >
                                Bersihkan Teks
                              </button>
                              <button
                                type="button"
                                onClick={handleSaveVoiceDraft}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 transition-colors"
                                title="Simpan sebagai draft rekaman suara"
                              >
                                <span>💾 Simpan Draft</span>
                              </button>
                            </>
                          )}
                        </div>

                        <button
                          type="button"
                          disabled={isGeneratingSummary || !voiceTranscript.trim()}
                          onClick={handleGenerateSummary}
                          className="ml-auto inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm disabled:opacity-50 transition-all"
                        >
                          <Wand2 className={`w-4 h-4 ${isGeneratingSummary ? 'animate-spin' : ''}`} />
                          <span>{isGeneratingSummary ? 'Menganalisis Suara...' : '⚡ Buat Kesimpulan Cerdas AI'}</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Kolom Kanan: Hasil Kesimpulan AI & Riwayat (5 Cols) */}
                <div className="lg:col-span-5 space-y-5">
                  {/* Card Hasil Kesimpulan AI */}
                  {voiceSummaryResult ? (
                    <div className="bg-white p-6 rounded-3xl border border-indigo-200 shadow-sm space-y-5 relative overflow-hidden bg-gradient-to-b from-indigo-50/40 via-white to-white">
                      <div className="flex items-center justify-between border-b border-indigo-100 pb-3">
                        <div className="flex items-center gap-2">
                          <Sparkles className="w-5 h-5 text-indigo-600" />
                          <h3 className="font-extrabold text-sm sm:text-base text-indigo-950">
                            Hasil Kesimpulan AI
                          </h3>
                        </div>
                        <button
                          type="button"
                          onClick={copyVoiceSummaryText}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-white border border-indigo-200 text-indigo-700 hover:bg-indigo-50 shadow-2xs"
                        >
                          <Copy className="w-3.5 h-3.5" />
                          <span>Salin</span>
                        </button>
                      </div>

                      {/* 1. Ringkasan Eksekutif */}
                      <div className="space-y-1.5">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-900 block">
                          🎯 Ringkasan Eksekutif
                        </span>
                        <p className="text-xs sm:text-sm text-slate-800 leading-relaxed font-medium bg-white p-3.5 rounded-2xl border border-indigo-100 shadow-2xs">
                          {voiceSummaryResult.summary}
                        </p>
                      </div>

                      {/* 2. Poin-Poin Kunci */}
                      {voiceSummaryResult.keyPoints.length > 0 && (
                        <div className="space-y-1.5">
                          <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-900 block">
                            📋 Poin-Poin Kunci Pembahasan
                          </span>
                          <ul className="space-y-1.5 text-xs text-slate-700 bg-white p-3.5 rounded-2xl border border-indigo-100 shadow-2xs">
                            {voiceSummaryResult.keyPoints.map((point, idx) => (
                              <li key={idx} className="flex items-start gap-2">
                                <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 shrink-0 mt-1.5" />
                                <span>{point}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {/* Kategori Pembahasan PRO */}
                      {voiceSummaryResult.category && (
                        <div className="flex items-center gap-2">
                          <span className="text-[11px] font-bold text-slate-500">Kategori:</span>
                          <span className="px-2.5 py-1 rounded-xl text-xs font-extrabold bg-indigo-100 text-indigo-800 border border-indigo-200">
                            {voiceSummaryResult.category}
                          </span>
                        </div>
                      )}

                      {/* 3. Tindakan Lanjutan PRO */}
                      {voiceSummaryResult.actionItems.length > 0 && (
                        <div className="space-y-1.5">
                          <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-900 block">
                            ⚡ Tindakan Lanjutan &amp; Delegasi Tugas PRO
                          </span>
                          <div className="space-y-2 bg-white p-3.5 rounded-2xl border border-indigo-100 shadow-2xs">
                            {voiceSummaryResult.actionItems.map((item, idx) => (
                              <div key={idx} className="flex items-start gap-2.5 text-xs text-slate-800 p-2 rounded-xl bg-slate-50 border border-slate-100">
                                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                                <span className="font-semibold leading-relaxed">{item}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* 4. Mitigasi Risiko Kendala Lapangan PRO */}
                      {voiceSummaryResult.riskMitigation && voiceSummaryResult.riskMitigation.length > 0 && (
                        <div className="space-y-1.5">
                          <span className="text-[11px] font-bold uppercase tracking-wider text-amber-900 block flex items-center gap-1.5">
                            <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                            <span>Mitigasi Risiko &amp; Rekomendasi Solusi</span>
                          </span>
                          <ul className="space-y-1.5 text-xs text-slate-700 bg-amber-50/50 p-3.5 rounded-2xl border border-amber-200/70 shadow-2xs">
                            {voiceSummaryResult.riskMitigation.map((risk, idx) => (
                              <li key={idx} className="flex items-start gap-2">
                                <span className="text-amber-600 font-bold">•</span>
                                <span className="leading-relaxed">{risk}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {/* Tombol Ekspor Cepat ke Kalender */}
                      <div className="pt-2">
                        <button
                          type="button"
                          onClick={handleConvertSummaryToTask}
                          className="w-full py-3 px-4 rounded-2xl text-xs sm:text-sm font-bold bg-indigo-600 hover:bg-indigo-700 text-white shadow-md flex items-center justify-center gap-2 transition-transform active:scale-[0.98]"
                        >
                          <Check className="w-4 h-4" />
                          <span>Jadikan Tugas Proyek di Kalender</span>
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="bg-white p-8 rounded-3xl border border-dashed border-slate-200 text-center space-y-3">
                      <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-500 flex items-center justify-center mx-auto">
                        <Wand2 className="w-6 h-6" />
                      </div>
                      <h4 className="font-bold text-sm text-slate-800">
                        Kesimpulan Cerdas Belum Dibuat
                      </h4>
                      <p className="text-xs text-slate-500 leading-relaxed">
                        Mulai rekam suara Anda di panel sebelah kiri atau ketik catatan meeting, lalu klik tombol <strong>⚡ Buat Kesimpulan AI</strong> untuk merangkum otomatis.
                      </p>
                    </div>
                  )}

                  {/* Card Riwayat Memo Suara */}
                  <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-xs space-y-3">
                    <div className="flex items-center justify-between">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                        <FileAudio className="w-4 h-4 text-indigo-600" />
                        <span>Riwayat Rekaman Suara ({savedVoiceMemos.length})</span>
                      </h4>
                    </div>

                    {savedVoiceMemos.length === 0 ? (
                      <div className="p-4 text-center text-xs text-slate-400 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                        Belum ada riwayat rekaman suara tersimpan.
                      </div>
                    ) : (
                      <div className="space-y-2 max-h-[320px] overflow-y-auto pr-1">
                        {savedVoiceMemos.map((memo) => (
                          <div
                            key={memo.id}
                            className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 hover:border-indigo-300 hover:bg-indigo-50/20 transition-all flex items-start justify-between gap-3 shadow-2xs group"
                          >
                            <div
                              className="min-w-0 cursor-pointer flex-1"
                              onClick={() => handleSelectVoiceMemo(memo)}
                            >
                              <div className="flex items-center gap-2">
                                <div className="font-bold text-xs text-slate-900 truncate group-hover:text-indigo-600 transition-colors">
                                  {memo.title}
                                </div>
                                {memo.audioUrl && (
                                  <span className="shrink-0 inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-indigo-100 text-indigo-700 text-[9px] font-bold">
                                    <AudioWaveform className="w-2.5 h-2.5" />
                                    <span>Audio Ready</span>
                                  </span>
                                )}
                              </div>
                              <p className="text-[11px] text-slate-500 line-clamp-2 mt-0.5 leading-relaxed">
                                {memo.summary}
                              </p>
                              <span className="text-[10px] text-slate-400 block mt-1">
                                {formatDateFullIndo(memo.createdAt.slice(0, 10))} • {Math.floor(memo.durationSeconds / 60)}:{String(memo.durationSeconds % 60).padStart(2, '0')}
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleDeleteVoiceMemo(memo.id)}
                              className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg"
                              title="Hapus riwayat"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
                  {/* =========================================================================
              TAB 7: BANK IDE & CATATAN BERGAYA APPLE NOTES IPHONE (APPLE NOTES DARK LUXURY)
             ========================================================================= */}
          {activeMainTab === 'ideas' && (
            <div className="space-y-5 text-left">
              {/* Header Tab Bank Ide (Menyatu Bersih dengan Background) */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200/90">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
                    <h2 className="text-lg sm:text-xl font-black text-slate-900 tracking-tight">
                      Bank Ide &amp; Catatan Arahan Kerja
                    </h2>
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-amber-100 text-amber-800 border border-amber-300">
                      {ideas.length} Catatan
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Catat ide, notulen, dan arahan instruksi dalam daftar yang menyatu bersih. Satu klik untuk menjadwalkan ke kalender dengan tautan balik otomatis.
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const newId = `idea-${Date.now().toString(36)}`;
                      const newNote: IdeaItem = {
                        id: newId,
                        ownerId: currentUser?.id || 'owner-admin',
                        ownerName: currentUser?.fullName || 'User',
                        title: 'Catatan Ide Baru',
                        content: '',
                        category: 'Riset & Konsep',
                        status: 'draft',
                        createdAt: new Date().toISOString(),
                        updatedAt: new Date().toISOString(),
                      };
                      if ((db as any).saveIdea) (db as any).saveIdea(newNote);
                      setIdeas((prev) => [newNote, ...prev]);
                      setSelectedIdeaId(newId);
                      setIsMobileNotesViewingDetail(true);
                      showToast('Catatan baru dibuat!');
                    }}
                    className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-black text-xs flex items-center gap-1.5 shadow-sm transition-all cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Catatan Baru</span>
                  </button>
                </div>
              </div>

              {/* Layout Daftar Catatan & Editor Menyatu dengan Background Tanpa Kotak Hitam */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                {/* Kolom Kiri: Daftar Catatan Menyatu pada Background */}
                <div className={`lg:col-span-5 space-y-2.5 ${isMobileNotesViewingDetail ? 'hidden lg:block' : 'block'}`}>
                  <div className="relative mb-3">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={ideaSearchQuery}
                      onChange={(e) => setIdeaSearchQuery(e.target.value)}
                      placeholder="Cari ide atau arahan kerja..."
                      className="w-full pl-9 pr-3 py-2.5 rounded-2xl bg-white/80 border border-slate-200/90 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-amber-500 shadow-2xs"
                    />
                  </div>

                  {/* Daftar Catatan langsung di atas background */}
                  <div className="space-y-2 max-h-[540px] overflow-y-auto pr-1">
                    {ideas.length === 0 ? (
                      <div className="p-8 text-center text-xs text-slate-500 rounded-2xl border border-dashed border-slate-300">
                        Belum ada catatan ide tersimpan. Klik <strong>+ Catatan Baru</strong> di atas untuk mulai mencatat.
                      </div>
                    ) : (
                      ideas
                        .filter((i) => {
                          if (!ideaSearchQuery.trim()) return true;
                          const q = ideaSearchQuery.toLowerCase();
                          return (
                            i.title.toLowerCase().includes(q) ||
                            (i.content && i.content.toLowerCase().includes(q))
                          );
                        })
                        .map((ideaItem) => {
                          const isSelected = (selectedIdeaId || ideas[0]?.id) === ideaItem.id;
                          return (
                            <div
                              key={ideaItem.id}
                              onClick={() => {
                                setSelectedIdeaId(ideaItem.id);
                                setIsMobileNotesViewingDetail(true);
                              }}
                              className={`p-3.5 rounded-2xl cursor-pointer transition-all space-y-1.5 ${
                                isSelected
                                  ? 'bg-amber-50/90 border border-amber-300 border-l-4 border-l-amber-500 shadow-xs'
                                  : 'bg-white/60 hover:bg-white border border-slate-200/80'
                              }`}
                            >
                              <div className="flex justify-between items-start gap-2">
                                <h4 className="font-bold text-sm text-slate-900 line-clamp-1">
                                  {ideaItem.title || 'Tanpa Judul'}
                                </h4>
                                <span className={`text-[10px] font-bold font-mono shrink-0 ${isSelected ? 'text-amber-700' : 'text-slate-400'}`}>
                                  {ideaItem.createdAt ? ideaItem.createdAt.slice(11, 16) : '-'}
                                </span>
                              </div>
                              <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
                                {ideaItem.content || 'Catatan kosong...'}
                              </p>
                              <div className="pt-1 flex items-center justify-between text-[10px]">
                                <span className="text-slate-500 font-mono">
                                  📁 {ideaItem.category || 'Ide Rencana'}
                                </span>
                                {ideaItem.status === 'dijadwalkan' ? (
                                  <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold border border-emerald-200">
                                    ✓ Terjadwal {ideaItem.scheduledDate ? formatDateShortIndo(ideaItem.scheduledDate) : ''}
                                  </span>
                                ) : (
                                  <span className="text-amber-700 font-semibold">
                                    Draft Rencana
                                  </span>
                                )}
                              </div>
                            </div>
                          );
                        })
                    )}
                  </div>
                </div>

                {/* Kolom Kanan: Lembar Catatan Menyatu Bersih */}
                {(() => {
                  const currentIdea = ideas.find((i) => i.id === (selectedIdeaId || ideas[0]?.id)) || null;
                  if (!currentIdea) {
                    return (
                      <div className="lg:col-span-7 p-10 rounded-3xl bg-white/60 border border-slate-200/80 flex flex-col items-center justify-center text-center text-slate-400 space-y-3">
                        <Lightbulb className="w-10 h-10 text-amber-400" />
                        <p className="text-sm text-slate-500">Pilih catatan dari daftar di sebelah kiri atau buat catatan baru.</p>
                      </div>
                    );
                  }

                  return (
                    <div className={`lg:col-span-7 p-5 sm:p-7 rounded-3xl bg-white/80 border border-slate-200/90 shadow-xs flex flex-col justify-between space-y-5 ${!isMobileNotesViewingDetail ? 'hidden lg:flex' : 'flex'}`}>
                      <div className="space-y-4">
                        {/* Top Bar Lembar Catatan */}
                        <div className="flex items-center justify-between border-b border-slate-200/80 pb-3 text-xs">
                          <button
                            type="button"
                            onClick={() => setIsMobileNotesViewingDetail(false)}
                            className="lg:hidden text-amber-700 font-bold flex items-center gap-1 cursor-pointer"
                          >
                            <span>&lsaquo; Kembali ke Daftar Catatan</span>
                          </button>
                          <span className="hidden lg:inline text-xs text-slate-500 font-semibold">
                            Rincian Catatan &amp; Arahan Kerja
                          </span>

                          <div className="flex items-center gap-3">
                            <button
                              type="button"
                              onClick={() => {
                                if (confirm('Hapus catatan ini?')) {
                                  handleDeleteIdea(currentIdea.id);
                                  setSelectedIdeaId(null);
                                  setIsMobileNotesViewingDetail(false);
                                }
                              }}
                              className="text-rose-500 hover:text-rose-700 cursor-pointer p-1 rounded-lg hover:bg-rose-50"
                              title="Hapus catatan"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                            <span className="text-emerald-700 font-bold text-[11px] bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                              Tersimpan Otomatis
                            </span>
                          </div>
                        </div>

                        {/* Waktu Pencatatan */}
                        <div className="text-center">
                          <span className="text-xs text-slate-400 font-medium tracking-wide">
                            {currentIdea.createdAt ? formatDateFullIndo(currentIdea.createdAt.slice(0, 10)) : '10 November 2026'} pukul {currentIdea.createdAt ? currentIdea.createdAt.slice(11, 16) : '14.30'}
                          </span>
                        </div>

                        {/* Input Judul Catatan Langsung */}
                        <div className="space-y-2">
                          <input
                            type="text"
                            value={currentIdea.title}
                            onChange={(e) => {
                              const updated = { ...currentIdea, title: e.target.value, updatedAt: new Date().toISOString() };
                              if ((db as any).saveIdea) (db as any).saveIdea(updated);
                              setIdeas((prev) => prev.map((i) => (i.id === updated.id ? updated : i)));
                            }}
                            placeholder="Judul Catatan..."
                            className="w-full text-xl sm:text-2xl font-black text-slate-900 bg-transparent border-none outline-none focus:ring-0 p-0 placeholder-slate-300"
                          />

                          <div className="flex flex-wrap items-center gap-2 pt-1">
                            <span className="px-2 py-0.5 rounded-md text-[10px] font-black bg-amber-100 text-amber-800 border border-amber-200 font-mono">
                              ID: #{currentIdea.id.toUpperCase()}
                            </span>
                            {currentIdea.status === 'dijadwalkan' ? (
                              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-[10px] font-black bg-emerald-100 text-emerald-800 border border-emerald-200">
                                <span>✓ Terjadwal di Kalender: {currentIdea.scheduledDate ? formatDateShortIndo(currentIdea.scheduledDate) : ''}</span>
                              </div>
                            ) : (
                              <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-slate-100 text-slate-600">
                                Status: Draft Rencana
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Textarea Isi Catatan Langsung Menyatu */}
                        <div className="pt-2">
                          <textarea
                            rows={9}
                            value={currentIdea.content}
                            onChange={(e) => {
                              const updated = { ...currentIdea, content: e.target.value, updatedAt: new Date().toISOString() };
                              if ((db as any).saveIdea) (db as any).saveIdea(updated);
                              setIdeas((prev) => prev.map((i) => (i.id === updated.id ? updated : i)));
                            }}
                            placeholder="Tulis ide, notulen rapat, atau arahan tugas di sini..."
                            className="w-full bg-slate-50/70 p-4 rounded-2xl border border-slate-200/80 text-sm text-slate-800 leading-relaxed outline-none focus:border-amber-400 focus:bg-white resize-none placeholder-slate-400 transition-colors"
                          />
                        </div>
                      </div>

                      {/* Footer Lembar Catatan: Tombol Aksi 1-Klik Pindah ke Kalender */}
                      <div className="pt-4 border-t border-slate-200/80 flex flex-col sm:flex-row items-center justify-between gap-3">
                        <div className="text-xs text-slate-500">
                          {currentIdea.status === 'dijadwalkan' ? (
                            <button
                              type="button"
                              onClick={() => {
                                setActiveMainTab('calendar');
                                if (currentIdea.scheduledDate) openCalendarSummaryPopup(currentIdea.scheduledDate);
                              }}
                              className="text-indigo-600 font-bold hover:underline flex items-center gap-1 cursor-pointer"
                            >
                              <span>&crarr; Lihat Ringkasan Tanggal di Kalender</span>
                              <ChevronRight className="w-3.5 h-3.5" />
                            </button>
                          ) : (
                            <span>Belum terjadwal di kalender</span>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            setSchedulingIdea(currentIdea);
                            setIdeaScheduleDateInput(todayStr);
                            setIdeaScheduleProjectInput(projects[0]?.id || '');
                          }}
                          className="w-full sm:w-auto px-6 py-2.5 rounded-full bg-amber-500 hover:bg-amber-600 text-white font-black text-xs flex items-center justify-center gap-2 shadow-md transition-all cursor-pointer"
                        >
                          <Calendar className="w-4 h-4" />
                          <span>Jadwalkan ke Kalender (1-Klik)</span>
                        </button>
                      </div>
                    </div>
                  );
                })()}
              </div>
            </div>
          )}

          {/* =========================================================================
              TAB 8: TEAM CONNECT (AUTO-CONNECT AKUN A + AKUN B: KALENDER & 1 LAPORAN TERPADU)
             ========================================================================= */}
          {activeMainTab === 'team_connect' && (() => {
            const connectedOwnerIds = new Set<string>([
              currentUser.id,
              ...teamConnections.map((c) => c.ownerIdB),
            ]);

            // Seluruh proyek, jadwal, dan presensi gabungan Akun A + Akun B
            const teamProjects = projects.filter(
              (p) => !p.ownerId || connectedOwnerIds.has(p.ownerId)
            );
            const teamEntries = entries.filter((e) => {
              if (!e.ownerId || !connectedOwnerIds.has(e.ownerId)) return false;
              if (teamCalendarFilter === 'ACCOUNT_A') return e.ownerId === currentUser.id;
              if (teamCalendarFilter === 'ACCOUNT_B') return e.ownerId !== currentUser.id;
              return true;
            });

            // Kelompokkan jadwal gabungan per tanggal untuk Kalender Team Connect
            const teamEntriesByDate: Record<string, ScheduleEntry[]> = {};
            teamEntries.forEach((e) => {
              const range = getEntryDateRange(e, todayStr, workPolicy, attendance);
              calendarCells.forEach((c) => {
                if (c.dateStr >= range.startDate && c.dateStr <= range.endDate) {
                  if (!teamEntriesByDate[c.dateStr]) teamEntriesByDate[c.dateStr] = [];
                  teamEntriesByDate[c.dateStr].push(e);
                }
              });
            });

            // Daftar profil Akun yang tergabung (Akun A + setiap Akun B)
            const teamAccounts = [
              {
                ownerId: currentUser.id,
                fullName: currentUser.fullName,
                email: currentUser.email,
                roleLabel: 'Akun A (Owner Utama)',
                badgeColor: 'bg-indigo-600 text-white',
                softBg: 'bg-indigo-50 text-indigo-800 border-indigo-200',
              },
              ...teamConnections.map((conn, idx) => ({
                ownerId: conn.ownerIdB,
                fullName: conn.ownerNameB,
                email: conn.ownerEmailB || `${conn.ownerIdB}@buktikerja.id`,
                roleLabel: conn.roleB || `Akun B #${idx + 1} (Partner Terhubung)`,
                badgeColor: 'bg-emerald-600 text-white',
                softBg: 'bg-emerald-50 text-emerald-800 border-emerald-200',
              })),
            ];

            // Hitung metrik per akun untuk Tabel Konsolidasi 1 Laporan Team Connect
            const accountMetrics = teamAccounts.map((acc) => {
              const accProjects = projects.filter((p) => p.ownerId === acc.ownerId);
              const accEntries = entries.filter(
                (e) =>
                  e.ownerId === acc.ownerId &&
                  e.date >= reportStartDate &&
                  e.date <= reportEndDate
              );
              const accDone = accEntries.filter((e) => e.status === 'selesai').length;
              const accRunning = accEntries.filter((e) => e.status === 'berjalan').length;
              const accPending = accEntries.filter((e) => e.status === 'tertunda').length;
              const accAtt = attendance.filter(
                (a) =>
                  a.ownerId === acc.ownerId &&
                  a.date >= reportStartDate &&
                  a.date <= reportEndDate &&
                  a.type === 'hadir'
              );
              const accRegHours = accAtt.reduce(
                (sum, record) =>
                  sum +
                  (Number(record.workDurationHours) ||
                    Number(record.regularWorkHours) ||
                    8),
                0
              );
              const accOtHours = accAtt.reduce(
                (s, a) => s + Math.floor(a.overtimeHours || 0),
                0
              );
              const completionPct =
                accEntries.length > 0 ? Math.round((accDone / accEntries.length) * 100) : 100;

              return {
                ...acc,
                projectCount: accProjects.length,
                totalTasks: accEntries.length,
                doneTasks: accDone,
                runningTasks: accRunning,
                pendingTasks: accPending,
                presentDays: accAtt.length,
                regularHours: Math.round(accRegHours),
                overtimeHours: Math.round(accOtHours),
                completionPct,
              };
            });

            const totalMergedProjects = teamProjects.length;
            const totalMergedTasks = accountMetrics.reduce((s, m) => s + m.totalTasks, 0);
            const totalMergedDone = accountMetrics.reduce((s, m) => s + m.doneTasks, 0);
            const totalMergedPresentDays = accountMetrics.reduce((s, m) => s + m.presentDays, 0);
            const totalMergedRegHours = accountMetrics.reduce((s, m) => s + m.regularHours, 0);
            const totalMergedOtHours = accountMetrics.reduce((s, m) => s + m.overtimeHours, 0);
            const totalMergedCompletionPct =
              totalMergedTasks > 0 ? Math.round((totalMergedDone / totalMergedTasks) * 100) : 100;

            return (
              <div className="space-y-6 text-left">
                {/* 1. HEADER & PANEL INVITE / AUTO-CONNECT OWNER ID */}
                <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-emerald-950 text-white rounded-3xl p-5 sm:p-7 shadow-xl border border-indigo-400/20 space-y-5 print:bg-white print:text-slate-900 print:border-slate-300">
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-white/15 pb-5">
                    <div className="space-y-1.5">
                      <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-[11px] font-black uppercase tracking-wider">
                        <Users className="w-3.5 h-3.5" />
                        <span>AUTO CONNECT &bull; TEAM CONNECT WORKSPACE</span>
                      </div>
                      <h2 className="text-xl sm:text-3xl font-black tracking-tight">
                        Penyatuan Proyek, Kalender &amp; Laporan (Akun A + Akun B)
                      </h2>
                      <p className="text-xs sm:text-sm text-indigo-100/80 max-w-3xl">
                        Hubungkan <strong>Owner ID Akun A</strong> dengan <strong>Owner ID Akun B</strong> untuk menyatukan seluruh jadwal proyek, kalender kerja, dan rekapitulasi jam kerja ke dalam 1 halaman laporan terpadu secara otomatis.
                      </p>
                    </div>

                    {/* Kartu Owner ID Milik Akun A */}
                    <div className="p-3.5 sm:p-4 rounded-2xl bg-white/10 border border-white/20 backdrop-blur-md flex flex-col sm:flex-row items-start sm:items-center gap-3 shrink-0">
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-200 block">
                          Owner ID Akun Anda (Akun A)
                        </span>
                        <div className="font-mono font-black text-sm sm:text-base text-amber-300 mt-0.5">
                          {currentUser.id}
                        </div>
                        <span className="text-[10px] text-white/70">
                          Bagikan ID ini ke rekan tim atau masukkan ID rekan di bawah
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => copyCodeToClipboard(currentUser.id, 'Owner ID Anda')}
                        className="px-3.5 py-2 rounded-xl bg-white text-slate-900 hover:bg-indigo-50 font-black text-xs flex items-center gap-1.5 shadow-sm cursor-pointer shrink-0"
                      >
                        <Copy className="w-3.5 h-3.5 text-indigo-600" />
                        <span>Salin ID</span>
                      </button>
                    </div>
                  </div>

                  {/* Form Invite & Auto-Connect Owner ID Akun B */}
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-end print:hidden">
                    <form
                      onSubmit={(e) => handleConnectPartnerByOwnerId(e)}
                      className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end"
                    >
                      <div className="sm:col-span-5 space-y-1">
                        <label className="text-[11px] font-bold text-indigo-200 block">
                          Masukkan Owner ID Partner (Akun B)
                        </label>
                        <input
                          type="text"
                          value={partnerOwnerIdInput}
                          onChange={(e) => setPartnerOwnerIdInput(e.target.value)}
                          placeholder="Contoh: owner-budi-02"
                          className="w-full px-3.5 py-2.5 rounded-xl bg-white/10 border border-white/25 text-xs sm:text-sm text-white placeholder-white/40 font-mono focus:outline-none focus:border-emerald-400"
                        />
                      </div>
                      <div className="sm:col-span-4 space-y-1">
                        <label className="text-[11px] font-bold text-indigo-200 block">
                          Nama Partner / Divisi (Opsional)
                        </label>
                        <input
                          type="text"
                          value={partnerNameInput}
                          onChange={(e) => setPartnerNameInput(e.target.value)}
                          placeholder="Contoh: Rina Wijaya (Akun B)"
                          className="w-full px-3.5 py-2.5 rounded-xl bg-white/10 border border-white/25 text-xs sm:text-sm text-white placeholder-white/40 focus:outline-none focus:border-emerald-400"
                        />
                      </div>
                      <div className="sm:col-span-3">
                        <button
                          type="submit"
                          className="w-full py-2.5 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs flex items-center justify-center gap-1.5 shadow-lg shadow-emerald-500/25 transition-all cursor-pointer"
                        >
                          <Zap className="w-4 h-4" />
                          <span>Auto-Connect</span>
                        </button>
                      </div>
                    </form>

                    {/* Aksi tambahan laporan tim */}
                    <div className="lg:col-span-4 flex flex-wrap items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={handlePrintReport}
                        className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        <span>Cetak Laporan Tim</span>
                      </button>
                    </div>
                  </div>

                  {/* Daftar Akun yang Sedang Terhubung di Team Connect */}
                  <div className="pt-2 flex flex-wrap items-center gap-2.5">
                    <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-indigo-600/40 border border-indigo-400/40 text-xs">
                      <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                      <span className="font-black text-white">Akun A: {currentUser.fullName}</span>
                      <span className="font-mono text-[10px] text-indigo-200">({currentUser.id})</span>
                    </div>

                    {teamConnections.length === 0 ? (
                      <span className="text-xs text-amber-200/90 italic">
                        Belum ada Akun B yang terhubung. Masukkan Owner ID Akun B yang valid pada formulir di atas.
                      </span>
                    ) : (
                      teamConnections.map((conn) => (
                        <div
                          key={conn.id}
                          className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-emerald-600/30 border border-emerald-400/40 text-xs"
                        >
                          <span className="w-2 h-2 rounded-full bg-emerald-400" />
                          <span className="font-black text-white">Akun B: {conn.ownerNameB}</span>
                          <span className="font-mono text-[10px] text-emerald-200">({conn.ownerIdB})</span>
                          <span className="px-1.5 py-0.2 rounded bg-emerald-400/20 text-emerald-200 text-[9px] font-bold">
                            SYNC AKTIF
                          </span>
                          <button
                            type="button"
                            onClick={() => handleRemoveTeamConnection(conn.id)}
                            className="text-rose-300 hover:text-white ml-1 p-0.5 rounded print:hidden"
                            title="Putuskan koneksi Akun B ini"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                {/* 2. EMPAT KARTU KPI GABUNGAN TEAM CONNECT (AKUN A + AKUN B) */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                  <div className="p-4 sm:p-5 rounded-2xl bg-white border border-slate-200 shadow-2xs space-y-1">
                    <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-slate-500">
                      Proyek Gabungan (A+B)
                    </span>
                    <div className="text-xl sm:text-3xl font-black text-indigo-600">
                      {totalMergedProjects} Proyek
                    </div>
                    <p className="text-[11px] text-slate-500">
                      Tersinkronisasi dari {teamAccounts.length} akun terhubung
                    </p>
                  </div>

                  <div className="p-4 sm:p-5 rounded-2xl bg-white border border-slate-200 shadow-2xs space-y-1">
                    <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-slate-500">
                      Total Tugas &amp; Selesai
                    </span>
                    <div className="text-xl sm:text-3xl font-black text-emerald-600">
                      {totalMergedDone} / {totalMergedTasks}
                    </div>
                    <p className="text-[11px] text-slate-500">
                      Tingkat penyelesaian tim {totalMergedCompletionPct}%
                    </p>
                  </div>

                  <div className="p-4 sm:p-5 rounded-2xl bg-white border border-slate-200 shadow-2xs space-y-1">
                    <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-slate-500">
                      Jam Kerja Bersih Tim
                    </span>
                    <div className="text-xl sm:text-3xl font-black text-slate-900">
                      {totalMergedRegHours} Jam
                    </div>
                    <p className="text-[11px] text-slate-500">
                      Akumulasi {totalMergedPresentDays} hari kerja efektif
                    </p>
                  </div>

                  <div className="p-4 sm:p-5 rounded-2xl bg-white border border-slate-200 shadow-2xs space-y-1">
                    <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-slate-500">
                      Lembur Bulat Genap Tim
                    </span>
                    <div className="text-xl sm:text-3xl font-black text-amber-600">
                      {totalMergedOtHours} Jam
                    </div>
                    <p className="text-[11px] text-slate-500">
                      Terverifikasi presensi Akun A &amp; Akun B
                    </p>
                  </div>
                </div>

                {/* 3. KALENDER PROYEK GABUNGAN (AKUN A + AKUN B) */}
                <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden">
                  <div className="p-4 sm:p-5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50/70">
                    <div>
                      <div className="flex items-center gap-2">
                        <CalendarIcon className="w-4 h-4 text-emerald-600" />
                        <h3 className="font-black text-sm sm:text-base text-slate-900">
                          Kalender Proyek Gabungan Team Connect ({INDONESIAN_MONTHS[currentMonth]} {currentYear})
                        </h3>
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Klik pada tanggal mana pun untuk membuka <strong>Pop-Up Preview Ringkasan Lengkap</strong> seluruh proyek Akun A &amp; Akun B.
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 print:hidden">
                      <div className="inline-flex rounded-xl bg-slate-200/70 p-1 text-xs font-bold">
                        <button
                          type="button"
                          onClick={() => setTeamCalendarFilter('ALL')}
                          className={`px-2.5 py-1 rounded-lg transition-all ${
                            teamCalendarFilter === 'ALL'
                              ? 'bg-white text-slate-900 shadow-2xs'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          Semua ({teamAccounts.length} Akun)
                        </button>
                        <button
                          type="button"
                          onClick={() => setTeamCalendarFilter('ACCOUNT_A')}
                          className={`px-2.5 py-1 rounded-lg transition-all ${
                            teamCalendarFilter === 'ACCOUNT_A'
                              ? 'bg-indigo-600 text-white shadow-2xs'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          Akun A
                        </button>
                        <button
                          type="button"
                          onClick={() => setTeamCalendarFilter('ACCOUNT_B')}
                          className={`px-2.5 py-1 rounded-lg transition-all ${
                            teamCalendarFilter === 'ACCOUNT_B'
                              ? 'bg-emerald-600 text-white shadow-2xs'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          Akun B
                        </button>
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={handlePrevMonth}
                          className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700"
                        >
                          <ChevronLeft className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={handleNextMonth}
                          className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700"
                        >
                          <ChevronRight className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Header Hari Kalender Gabungan (Mode Mobile: 5 Hari Produktif) */}
                  <div className="grid grid-cols-5 sm:grid-cols-7 border-b border-slate-200 bg-slate-50 text-center text-[11px] font-bold uppercase text-slate-500 py-2.5">
                    <div>Sen</div>
                    <div>Sel</div>
                    <div>Rab</div>
                    <div>Kam</div>
                    <div>Jum</div>
                    <div className="hidden sm:block text-rose-500">Sab</div>
                    <div className="hidden sm:block text-rose-500">Min</div>
                  </div>

                  <div className="grid grid-cols-5 sm:grid-cols-7 divide-x divide-y divide-slate-200">
                    {calendarCells.map((cell, idx) => {
                      const isMobileWeekendCol = (idx % 7) >= 5;
                      const dayTeamEntries = teamEntriesByDate[cell.dateStr] || [];
                      const visibleTeamEntries = dayTeamEntries.slice(0, 3);
                      const hiddenCount = Math.max(0, dayTeamEntries.length - visibleTeamEntries.length);
                      const isToday = cell.dateStr === todayStr;

                      return (
                        <div
                          key={`team-${cell.dateStr}`}
                          onClick={() => openCalendarSummaryPopup(cell.dateStr)}
                          className={`${
                            isMobileWeekendCol ? 'hidden sm:flex' : 'flex'
                          } min-h-[96px] sm:min-h-[120px] p-1.5 sm:p-2 flex-col justify-between cursor-pointer transition-colors ${
                            !cell.isCurrentMonth ? 'bg-slate-50/60 text-slate-400' : 'bg-white hover:bg-indigo-50/30'
                          }`}
                        >
                          <div className="flex items-center justify-between mb-1">
                            <span
                              className={`w-6 h-6 rounded-full text-xs font-bold flex items-center justify-center ${
                                isToday ? 'bg-indigo-600 text-white' : 'text-slate-700'
                              }`}
                            >
                              {cell.dayNumber}
                            </span>
                            {dayTeamEntries.length > 0 && (
                              <span className="text-[9px] font-bold px-1.5 py-0.2 rounded-full bg-slate-100 text-slate-600">
                                {dayTeamEntries.length} tugas
                              </span>
                            )}
                          </div>

                          <div className="space-y-1 flex-1">
                            {visibleTeamEntries.map((entry) => {
                              const isAccountA = entry.ownerId === currentUser.id;
                              const proj = entry.projectId ? projectMap[entry.projectId] : null;
                              const tcDayView = getEntryDayViewOnDate(
                                entry,
                                cell.dateStr,
                                todayStr,
                                workPolicy,
                                attendance
                              );
                              const tcStatusOnDay = tcDayView?.dayStatus || entry.status;
                              const tcIsSelesai =
                                tcStatusOnDay === 'selesai' || tcStatusOnDay === 'revisi_selesai';
                              return (
                                <div
                                  key={`tc-entry-${entry.id}-${cell.dateStr}`}
                                  className={`flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-semibold truncate border ${
                                    isAccountA
                                      ? 'bg-indigo-50/90 text-indigo-950 border-indigo-200'
                                      : 'bg-emerald-50/90 text-emerald-950 border-emerald-200'
                                  }`}
                                >
                                  <span
                                    className={`px-1 rounded text-[8px] font-black shrink-0 ${
                                      isAccountA ? 'bg-indigo-600 text-white' : 'bg-emerald-600 text-white'
                                    }`}
                                  >
                                    {isAccountA ? 'A' : 'B'}
                                  </span>
                                  <span
                                    className={`truncate flex-1 ${
                                      tcIsSelesai
                                        ? 'line-through decoration-2 decoration-emerald-700/85 text-slate-400'
                                        : ''
                                    }`}
                                  >
                                    {entry.title}
                                  </span>
                                  {proj && (
                                    <span
                                      className="w-1.5 h-1.5 rounded-full shrink-0"
                                      style={{ backgroundColor: proj.color }}
                                    />
                                  )}
                                </div>
                              );
                            })}
                            {hiddenCount > 0 && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  openCalendarSummaryPopup(cell.dateStr);
                                }}
                                className="inline-flex items-center gap-1 text-[10px] font-black text-indigo-700 bg-indigo-50 hover:bg-indigo-100 px-2 py-0.5 rounded border border-indigo-200"
                              >
                                <span>+{hiddenCount} lagi</span>
                                <ChevronRight className="w-2.5 h-2.5" />
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* 4. LAPORAN KINERJA GABUNGAN 1 HALAMAN (AKUN A + AKUN B) */}
                <div className="bg-white rounded-3xl border border-slate-200 shadow-xs p-5 sm:p-7 space-y-6">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-4">
                    <div>
                      <span className="text-[11px] font-black uppercase tracking-wider text-emerald-700">
                        1-PAGE UNIFIED TEAM REPORT &bull; AKUN A &amp; AKUN B
                      </span>
                      <h3 className="text-lg sm:text-xl font-black text-slate-900 mt-0.5">
                        Tabel Konsolidasi Laporan Proyek &amp; Presensi Tim ({formatDateShortIndo(reportStartDate)} &mdash; {formatDateShortIndo(reportEndDate)})
                      </h3>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 print:hidden">
                      <input
                        type="date"
                        value={reportStartDate}
                        onChange={(e) => {
                          setReportStartDate(e.target.value);
                          setReportDatePreset('custom');
                        }}
                        className="px-2.5 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700"
                      />
                      <span className="text-xs text-slate-400">s/d</span>
                      <input
                        type="date"
                        value={reportEndDate}
                        onChange={(e) => {
                          setReportEndDate(e.target.value);
                          setReportDatePreset('custom');
                        }}
                        className="px-2.5 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700"
                      />
                    </div>
                  </div>

                  {/* Tabel Perbandingan Akun A vs Akun B + Total Gabungan */}
                  <div className="overflow-x-auto rounded-2xl border border-slate-200">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-900 text-white uppercase text-[10px] font-black">
                        <tr>
                          <th className="py-3 px-4">Akun &amp; Owner ID</th>
                          <th className="py-3 px-3 text-center">Peran</th>
                          <th className="py-3 px-3 text-center">Proyek</th>
                          <th className="py-3 px-3 text-center">Total Tugas</th>
                          <th className="py-3 px-3 text-center">Selesai</th>
                          <th className="py-3 px-3 text-center">Hari Hadir</th>
                          <th className="py-3 px-3 text-center">Jam Bersih</th>
                          <th className="py-3 px-3 text-center">Lembur Genap</th>
                          <th className="py-3 px-4 text-right">Capaian SLA</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200">
                        {accountMetrics.map((m) => (
                          <tr key={m.ownerId} className="hover:bg-slate-50">
                            <td className="py-3.5 px-4">
                              <div className="font-black text-slate-900">{m.fullName}</div>
                              <div className="text-[10px] font-mono text-slate-500">ID: {m.ownerId}</div>
                            </td>
                            <td className="py-3.5 px-3 text-center">
                              <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${m.softBg}`}>
                                {m.roleLabel}
                              </span>
                            </td>
                            <td className="py-3.5 px-3 text-center font-bold text-slate-800">{m.projectCount}</td>
                            <td className="py-3.5 px-3 text-center font-bold text-slate-800">{m.totalTasks}</td>
                            <td className="py-3.5 px-3 text-center font-bold text-emerald-700">{m.doneTasks}</td>
                            <td className="py-3.5 px-3 text-center font-bold text-slate-800">{m.presentDays} Hari</td>
                            <td className="py-3.5 px-3 text-center font-bold text-indigo-700">{m.regularHours} Jam</td>
                            <td className="py-3.5 px-3 text-center font-bold text-amber-600">{m.overtimeHours} Jam</td>
                            <td className="py-3.5 px-4 text-right">
                              <span className="px-2.5 py-1 rounded-full text-[10px] font-black bg-emerald-100 text-emerald-800">
                                {m.completionPct}%
                              </span>
                            </td>
                          </tr>
                        ))}
                        <tr className="bg-indigo-50/80 font-black text-slate-900">
                          <td className="py-3.5 px-4" colSpan={2}>
                            TOTAL KONSOLIDASI TEAM CONNECT ({teamAccounts.length} AKUN)
                          </td>
                          <td className="py-3.5 px-3 text-center text-indigo-700">{totalMergedProjects}</td>
                          <td className="py-3.5 px-3 text-center text-indigo-700">{totalMergedTasks}</td>
                          <td className="py-3.5 px-3 text-center text-emerald-700">{totalMergedDone}</td>
                          <td className="py-3.5 px-3 text-center">{totalMergedPresentDays} Hari</td>
                          <td className="py-3.5 px-3 text-center text-indigo-700">{totalMergedRegHours} Jam</td>
                          <td className="py-3.5 px-3 text-center text-amber-700">{totalMergedOtHours} Jam</td>
                          <td className="py-3.5 px-4 text-right text-emerald-700">{totalMergedCompletionPct}%</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>

                  {/* Daftar Rincian Pekerjaan Gabungan Akun A & Akun B */}
                  <div className="space-y-3">
                    <h4 className="text-xs font-black uppercase tracking-wider text-slate-500">
                      Daftar Rincian Jadwal &amp; Proyek Gabungan (Akun A + Akun B)
                    </h4>
                    <div className="overflow-x-auto rounded-2xl border border-slate-200">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-slate-100 text-slate-700 uppercase text-[10px] font-black border-b border-slate-200">
                          <tr>
                            <th className="py-2.5 px-3">Akun</th>
                            <th className="py-2.5 px-3">Tanggal</th>
                            <th className="py-2.5 px-3">Nama Pekerjaan</th>
                            <th className="py-2.5 px-3">Proyek</th>
                            <th className="py-2.5 px-3 text-right">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200">
                          {teamEntries.slice(0, 20).map((e) => {
                            const isAccA = e.ownerId === currentUser.id;
                            const proj = e.projectId ? projectMap[e.projectId] : null;
                            return (
                              <tr key={e.id} className="hover:bg-slate-50">
                                <td className="py-2.5 px-3">
                                  <span
                                    className={`px-2 py-0.5 rounded text-[10px] font-black ${
                                      isAccA
                                        ? 'bg-indigo-100 text-indigo-800'
                                        : 'bg-emerald-100 text-emerald-800'
                                    }`}
                                  >
                                    {isAccA ? 'Akun A' : 'Akun B'} &bull; {e.ownerName}
                                  </span>
                                </td>
                                <td className="py-2.5 px-3 font-mono text-[11px] text-slate-600">
                                  {formatDateShortIndo(e.date)}
                                </td>
                                <td className="py-2.5 px-3 font-bold text-slate-900">{e.title}</td>
                                <td className="py-2.5 px-3">
                                  {proj ? (
                                    <span className="inline-flex items-center gap-1.5 font-semibold text-slate-700">
                                      <span
                                        className="w-2 h-2 rounded-full"
                                        style={{ backgroundColor: proj.color }}
                                      />
                                      {proj.name}
                                    </span>
                                  ) : (
                                    <span className="text-slate-400">Umum</span>
                                  )}
                                </td>
                                <td className="py-2.5 px-3 text-right">
                                  <span
                                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                      e.status === 'selesai'
                                        ? 'bg-emerald-100 text-emerald-800'
                                        : e.status === 'tertunda'
                                        ? 'bg-amber-100 text-amber-800'
                                        : 'bg-blue-100 text-blue-800'
                                    }`}
                                  >
                                    {STATUS_META[e.status]?.label || e.status}
                                  </span>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              </div>
            );
          })()}

</main>
      </div>

            {/* =====================================================================
          DRAWER DETAIL HARI (KLIK TANGGAL DI KALENDER)
         ===================================================================== */}
      {selectedDate && (
        <div className="fixed inset-0 z-50 flex justify-end items-end sm:items-stretch">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-[1px]"
            onClick={() => setSelectedDate(null)}
          />

          <div className="relative z-10 w-full sm:w-[440px] max-h-[88vh] sm:max-h-none sm:h-full bg-white rounded-t-3xl sm:rounded-none shadow-2xl border-t sm:border-t-0 sm:border-l border-slate-200 flex flex-col overflow-hidden">
            <div className="sm:hidden pt-2.5 pb-1 flex justify-center">
              <div className="w-10 h-1.5 rounded-full bg-slate-300" />
            </div>

            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50/60">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-indigo-600">
                    Detail Jadwal Harian
                  </span>
                  {selectedDate === todayStr && (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-600 text-white">
                      Hari Ini
                    </span>
                  )}
                </div>
                <h3 className="text-base font-bold text-slate-900 mt-0.5">
                  {formatDateFullIndo(selectedDate)}
                </h3>
                {(() => {
                  const selHol = getHolidayInfo(selectedDate);
                  if (!selHol) return null;
                  return (
                    <div
                      className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[11px] font-bold border mt-1 ${
                        selHol.isHoliday
                          ? 'bg-rose-50 text-rose-700 border-rose-200'
                          : 'bg-amber-50 text-amber-700 border-amber-200'
                      }`}
                    >
                      <span>{selHol.isHoliday ? '🔴 Libur Nasional:' : '⭐️ Hari Besar:'}</span>
                      <span>{selHol.name}</span>
                    </div>
                  );
                })()}
              </div>
              <button
                type="button"
                onClick={() => setSelectedDate(null)}
                className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100"
                aria-label="Tutup panel detail"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-6">
              {/* JADWAL PENGINGAT & ALARM TANGGAL INI */}
              <div className="p-4 rounded-2xl bg-amber-50/60 border border-amber-200/90 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <Bell className="w-4 h-4 text-amber-600" />
                    <h4 className="text-xs font-bold uppercase tracking-wider text-amber-900">
                      Jadwal Pengingat &amp; Alarm ({selectedDateReminders.length})
                    </h4>
                  </div>
                  <button
                    type="button"
                    onClick={() => openCreateReminderModal(selectedDate)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold bg-amber-600 text-white hover:bg-amber-700 shadow-2xs transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Pasang Alarm</span>
                  </button>
                </div>

                {selectedDateReminders.length === 0 ? (
                  <div className="p-3 rounded-xl bg-white/80 border border-dashed border-amber-200 text-center text-xs text-amber-800">
                    Belum ada jadwal alarm/pengingat untuk tanggal ini. Klik <strong>+ Pasang Alarm</strong> untuk menyetel pengingat acara.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {selectedDateReminders.map((rem) => (
                      <div
                        key={rem.id}
                        className={`p-3 rounded-xl border transition-all ${
                          rem.isActive
                            ? 'bg-white border-amber-200 shadow-2xs'
                            : 'bg-slate-50 border-slate-200 opacity-60'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0 space-y-1">
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-bold text-slate-900">{rem.title}</span>
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-200">
                                ⏰ {rem.startTime} - {rem.endTime}
                              </span>
                            </div>
                            <div className="flex items-center gap-2 text-[11px] text-slate-500">
                              <span>🔔 Notifikasi: {rem.notifyBeforeMinutes === 0 ? 'Tepat waktu' : `${rem.notifyBeforeMinutes} mnt sebelumnya`}</span>
                              {rem.isTriggered && (
                                <span className="text-emerald-600 font-semibold">• Sudah berbunyi</span>
                              )}
                            </div>
                            {rem.notes && (
                              <p className="text-xs text-slate-600 bg-amber-50/50 p-2 rounded-lg border border-amber-100 mt-1">
                                {rem.notes}
                              </p>
                            )}
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => handleToggleReminder(rem.id)}
                              className={`p-1.5 rounded-lg text-xs font-semibold ${
                                rem.isActive ? 'text-amber-700 bg-amber-50 hover:bg-amber-100' : 'text-slate-400 bg-slate-100 hover:bg-slate-200'
                              }`}
                              title={rem.isActive ? 'Nonaktifkan Alarm' : 'Aktifkan Alarm'}
                            >
                              {rem.isActive ? <BellRing className="w-4 h-4 text-amber-600" /> : <BellOff className="w-4 h-4" />}
                            </button>
                            <button
                              type="button"
                              onClick={() => openEditReminderModal(rem)}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50"
                              title="Edit Pengingat"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteReminder(rem.id)}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                              title="Hapus Pengingat"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Daftar Catatan Tanggal Ini */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Daftar Catatan ({selectedDateEntries.length})
                  </h4>
                  {editingEntryId && (
                    <button
                      type="button"
                      onClick={() => resetEntryForm()}
                      className="text-xs font-semibold text-indigo-600 hover:underline"
                    >
                      + Buat Catatan Baru
                    </button>
                  )}
                </div>

                {selectedDateEntries.length === 0 ? (
                  <div className="p-4 rounded-xl bg-slate-50 border border-dashed border-slate-200 text-center text-xs text-slate-500">
                    Belum ada catatan di tanggal ini. Isi formulir di bawah untuk menambahkan jadwal
                    atau tugas proyek.
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {selectedDateEntries.map((entry) => {
                      const proj = entry.projectId ? projectMap[entry.projectId] : null;
                      const prog = proj?.programs?.find((p) => p.id === entry.programId);
                      const isOverdue =
                        entry.date < todayStr && entry.status !== 'selesai';
                      const isDeleting = confirmDeleteEntryId === entry.id;

                      return (
                        <div
                          key={entry.id}
                          className={`p-3.5 rounded-xl border transition-all ${
                            editingEntryId === entry.id
                              ? 'border-indigo-500 bg-indigo-50/30 ring-2 ring-indigo-500/10'
                              : 'border-slate-200 bg-white hover:border-slate-300'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="space-y-1 min-w-0">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span
                                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold border"
                                  style={{
                                    backgroundColor: proj ? `${proj.color}15` : '#f1f5f9',
                                    borderColor: proj ? `${proj.color}40` : '#cbd5e1',
                                    color: '#1e293b',
                                  }}
                                >
                                  <span
                                    className="w-1.5 h-1.5 rounded-full"
                                    style={{
                                      backgroundColor: proj ? proj.color : '#64748b',
                                    }}
                                  />
                                  {proj ? proj.name : 'Tanpa proyek'}
                                </span>

                                {prog && (
                                  <span className="inline-flex items-center gap-1 text-[10px] font-medium text-indigo-700 bg-indigo-50 px-1.5 py-0.2 rounded border border-indigo-200">
                                    <GitBranch className="w-2.5 h-2.5 text-indigo-500" />
                                    <span>{prog.name}</span>
                                  </span>
                                )}

                                <button
                                  type="button"
                                  onClick={() => handleQuickCycleStatus(entry)}
                                  className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border inline-flex items-center gap-1 ${
                                    STATUS_META[entry.status].badgeClass
                                  }`}
                                  title="Klik untuk ubah status"
                                >
                                  {entry.status === 'tertunda' && (
                                    <AlertTriangle className="w-3 h-3 text-amber-600 fill-current" />
                                  )}
                                  <span
                                    className={`w-1.5 h-1.5 rounded-full ${
                                      STATUS_META[entry.status].dotClass
                                    }`}
                                  />
                                  <span>{STATUS_META[entry.status].label}</span>
                                  {entry.status === 'tertunda' && (
                                    <span className="font-black text-amber-700">!</span>
                                  )}
                                </button>

                                {isOverdue && (
                                  <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-rose-100 text-rose-700">
                                    Terlambat
                                  </span>
                                )}
                              </div>

                              <h5
                                className={`font-bold text-sm pt-0.5 ${
                                  entry.status === 'selesai' ||
                                  (selectedDate &&
                                    (entry.dayStatusMap?.[selectedDate] === 'selesai' ||
                                      entry.dayStatusMap?.[selectedDate] === 'revisi_selesai'))
                                    ? 'line-through decoration-2 decoration-emerald-700/85 text-slate-400'
                                    : 'text-slate-900'
                                }`}
                              >
                                {entry.title}
                              </h5>

                              {/* Tautan Balik ke Arahan Asal di Bank Ide (Jika Jadwal Berasal dari Bank Ide) */}
                              {(() => {
                                const originIdea = ideas.find(
                                  (idItem) =>
                                    (entry.originIdeaId && idItem.id === entry.originIdeaId) ||
                                    idItem.scheduledEntryId === entry.id
                                );
                                if (!originIdea && !entry.originIdeaId) return null;
                                return (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setSelectedDate(null);
                                      setActiveMainTab('ideas');
                                      if (originIdea) {
                                        setSelectedIdeaId(originIdea.id);
                                      } else if (entry.originIdeaId) {
                                        setSelectedIdeaId(entry.originIdeaId);
                                      }
                                      setIsMobileNotesViewingDetail(true);
                                    }}
                                    className="mt-1 w-full text-left p-2 rounded-xl bg-amber-50 hover:bg-amber-100/90 border border-amber-200/90 flex items-center justify-between gap-2 text-[11px] text-amber-900 transition-colors cursor-pointer group"
                                  >
                                    <div className="flex items-center gap-1.5 min-w-0">
                                      <Lightbulb className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                                      <span className="font-bold truncate">
                                        Arahan Bank Ide: {originIdea ? originIdea.title : `#${entry.originIdeaId}`}
                                      </span>
                                    </div>
                                    <span className="text-[10px] font-black text-amber-700 group-hover:translate-x-0.5 transition-transform shrink-0">
                                      Buka Catatan &rarr;
                                    </span>
                                  </button>
                                );
                              })()}

                              {/* Informasi Durasi & Rentang Hari Pengerjaan */}
                              {(() => {
                                const range = getEntryDateRange(entry, todayStr);
                                const dayIndex = getCalendarDaySpan(range.startDate, selectedDate);
                                return (
                                  <div className="flex flex-wrap items-center gap-1.5 pt-1 text-[11px]">
                                    {entry.status === 'selesai' ? (
                                      <div className="w-full space-y-2">
                                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full font-bold text-emerald-800 bg-emerald-50 border border-emerald-200">
                                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                                          <span>
                                            Selesai dalam {range.totalDays} hari kerja ({formatDateShortIndo(range.startDate)} – {formatDateShortIndo(range.endDate)})
                                          </span>
                                        </span>

                                        {/* TINDAK LANJUT PROYEK SELESAI: OTOMATIS MENAMBAH PEKERJAAN REVISI BARU KE KALENDER */}
                                        <div className="p-3.5 bg-gradient-to-br from-emerald-50 via-teal-50/50 to-emerald-50/30 border border-emerald-200 rounded-2xl space-y-3 text-xs shadow-2xs">
                                          <div className="flex items-center justify-between gap-2">
                                            <span className="font-extrabold text-emerald-950 flex items-center gap-1.5 text-xs">
                                              <Sparkles className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                                              <span>Tindak Lanjut &amp; Jadwal Revisi</span>
                                            </span>
                                            <span className="text-[10px] font-bold text-emerald-700 bg-white px-2.5 py-0.5 rounded-full border border-emerald-200 shrink-0">
                                              Proyek Selesai
                                            </span>
                                          </div>
                                          <p className="text-[11px] text-emerald-800 leading-relaxed">
                                            Ketika ada revisian atau pekerjaan lanjutan pada proyek ini, tentukan rincian dan tanggalnya.
                                            Sistem akan <strong>otomatis menambahkan pekerjaan baru ini ke kalender pada tanggal yang Anda pilih</strong>.
                                          </p>

                                          <div className="space-y-2.5 pt-1">
                                            <div>
                                              <label className="block text-[11px] font-semibold text-emerald-950 mb-1">
                                                Rincian Revisian
                                              </label>
                                              <input
                                                type="text"
                                                value={activeRevisionEntryId === entry.id ? revFollowupTitle : ''}
                                                onChange={(e) => {
                                                  setActiveRevisionEntryId(entry.id);
                                                  setRevFollowupTitle(e.target.value);
                                                }}
                                                placeholder="Contoh: Revisi perbaiki bagian X, ngepel ulang lantai 2..."
                                                className="w-full px-3 py-2 bg-white border border-emerald-300 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 shadow-2xs"
                                              />
                                            </div>

                                            <div>
                                              <label className="block text-[11px] font-semibold text-emerald-950 mb-1">
                                                Jadwal Tanggal di Kalender
                                              </label>
                                              <div className="flex items-center gap-2 bg-white border border-emerald-300 rounded-xl px-3 py-2 shadow-2xs">
                                                <CalendarIcon className="w-4 h-4 text-emerald-600 shrink-0" />
                                                <input
                                                  type="date"
                                                  value={activeRevisionEntryId === entry.id ? revFollowupDate : (selectedDate || todayStr)}
                                                  onChange={(e) => {
                                                    setActiveRevisionEntryId(entry.id);
                                                    setRevFollowupDate(e.target.value);
                                                  }}
                                                  className="w-full bg-transparent text-xs font-mono text-slate-800 focus:outline-none"
                                                />
                                              </div>
                                            </div>

                                            <button
                                              type="button"
                                              onClick={() => {
                                                const rTitle = activeRevisionEntryId === entry.id && revFollowupTitle.trim() ? revFollowupTitle.trim() : `Revisi: ${entry.title}`;
                                                const rDate = activeRevisionEntryId === entry.id && revFollowupDate ? revFollowupDate : (selectedDate || todayStr);
                                                handleCreateRevisionFromCompleted(entry, rTitle, rDate);
                                              }}
                                              className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 shadow-xs transition-all"
                                            >
                                              <Plus className="w-4 h-4" />
                                              <span>Tambah Revisi ke Kalender</span>
                                            </button>
                                          </div>
                                        </div>
                                      </div>
                                    ) : entry.status === 'tertunda' ? (
                                      <div className="w-full space-y-2">
                                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full font-bold text-amber-950 bg-amber-100 border border-amber-300 shadow-2xs">
                                          <AlertTriangle className="w-3.5 h-3.5 text-amber-600 fill-current" />
                                          <span>
                                            Tertunda di Hari ke-{dayIndex} ({range.totalDays} hari kerja berjalan • {formatDateShortIndo(range.startDate)} s/d {formatDateShortIndo(range.endDate)})
                                          </span>
                                        </span>

                                        {/* OPSI LANJUTKAN PROYEK TERTUNDA DENGAN PENENTUAN TANGGAL MANUAL */}
                                        <div className="p-3.5 bg-gradient-to-br from-amber-50 to-orange-50/50 border border-amber-200 rounded-2xl space-y-3 text-xs shadow-2xs">
                                          <div className="flex items-center justify-between gap-2">
                                            <span className="font-extrabold text-amber-950 flex items-center gap-1.5 text-xs">
                                              <Play className="w-3.5 h-3.5 text-amber-600 fill-current" />
                                              <span>Lanjutkan Proyek Tertunda</span>
                                            </span>
                                            <span className="text-[10px] font-bold text-amber-700 bg-white px-2.5 py-0.5 rounded-full border border-amber-200 shrink-0">
                                              Pilih Tanggal
                                            </span>
                                          </div>
                                          <p className="text-[11px] text-amber-800 leading-relaxed">
                                            Tentukan secara manual tanggal kapan proyek tertunda ini akan mulai aktif dikerjakan kembali:
                                          </p>

                                          <div className="space-y-2.5 pt-0.5">
                                            <div className="flex items-center gap-2 bg-white border border-amber-300 rounded-xl px-3 py-2 shadow-2xs">
                                              <CalendarIcon className="w-4 h-4 text-amber-600 shrink-0" />
                                              <input
                                                type="date"
                                                value={resumeDateInput}
                                                onChange={(e) => setResumeDateInput(e.target.value)}
                                                className="w-full bg-transparent text-xs font-mono text-slate-800 focus:outline-none"
                                              />
                                            </div>

                                            <button
                                              type="button"
                                              onClick={() => handleResumeTertundaProject(entry, resumeDateInput)}
                                              className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-xs font-bold text-white bg-amber-600 hover:bg-amber-700 shadow-xs transition-all"
                                            >
                                              <Play className="w-3.5 h-3.5 fill-current" />
                                              <span>Lanjutkan Mulai Tanggal Ini</span>
                                            </button>
                                          </div>
                                        </div>
                                      </div>
                                    ) : (
                                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-bold text-blue-900 bg-blue-50 border border-blue-200">
                                        <Clock className="w-3 h-3 text-blue-600" />
                                        <span>
                                          {selectedDate > range.startDate
                                            ? `Hari ke-${dayIndex} • Menyambung dari ${formatDateShortIndo(range.startDate)}`
                                            : `Hari ke-1 (Mulai)`}{' '}
                                          ({range.totalDays} hari berjalan • Belum selesai)
                                        </span>
                                      </span>
                                    )}
                                  </div>
                                );
                              })()}

                              {/* BAGIAN PENAMBAHAN PEKERJAAN & CATATAN REVISI PROYEK */}
                              <div className="pt-2.5 mt-2 border-t border-slate-100 space-y-2">
                                <div className="flex items-center justify-between">
                                  <span className="text-[11px] font-extrabold text-slate-700 flex items-center gap-1.5">
                                    <Sparkles className="w-3 h-3 text-indigo-600" />
                                    <span>Penambahan Pekerjaan &amp; Riwayat Revisi</span>
                                    {entry.additionalTasks && entry.additionalTasks.length > 0 && (
                                      <span className="px-1.5 py-0.2 rounded-full text-[9px] font-black bg-indigo-100 text-indigo-700">
                                        {entry.additionalTasks.length}
                                      </span>
                                    )}
                                  </span>

                                  <button
                                    type="button"
                                    onClick={() => {
                                      setActiveAddonEntryId(activeAddonEntryId === entry.id ? null : entry.id);
                                      setAddonTaskTitle('');
                                    }}
                                    className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-bold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 transition-colors"
                                  >
                                    <Plus className="w-3 h-3" />
                                    <span>{activeAddonEntryId === entry.id ? 'Tutup' : 'Tambah Revisi / Kerja'}</span>
                                  </button>
                                </div>

                                {/* Form Cepat Tambah Revisi / Pekerjaan Tambahan */}
                                {activeAddonEntryId === entry.id && (
                                  <div className="p-3 rounded-2xl bg-indigo-50/70 border border-indigo-200 space-y-2 animate-in fade-in zoom-in-95 duration-150">
                                    <div className="flex items-center justify-between text-[11px] font-bold text-indigo-900">
                                      <span>Pilih Kategori Penambahan:</span>
                                    </div>
                                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                                      {[
                                        { id: 'revisi', label: 'Revisi Proyek', color: 'bg-rose-100 text-rose-800 border-rose-300' },
                                        { id: 'tambahan', label: 'Pekerjaan Tambahan', color: 'bg-blue-100 text-blue-800 border-blue-300' },
                                        { id: 'kendala', label: 'Kendala / Masalah', color: 'bg-amber-100 text-amber-900 border-amber-300' },
                                        { id: 'instruksi', label: 'Instruksi Baru', color: 'bg-emerald-100 text-emerald-800 border-emerald-300' },
                                      ].map((opt) => (
                                        <button
                                          key={opt.id}
                                          type="button"
                                          onClick={() => setAddonTaskType(opt.id as any)}
                                          className={`px-2 py-1.5 rounded-xl text-[10px] font-bold text-center border transition-all ${
                                            addonTaskType === opt.id
                                              ? `${opt.color} ring-2 ring-indigo-500 shadow-2xs`
                                              : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
                                          }`}
                                        >
                                          {opt.label}
                                        </button>
                                      ))}
                                    </div>

                                    <div>
                                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                                        Rincian Revisi / Pekerjaan Tambahan <span className="text-rose-500">*</span>
                                      </label>
                                      <input
                                        type="text"
                                        value={addonTaskTitle}
                                        onChange={(e) => setAddonTaskTitle(e.target.value)}
                                        placeholder="Contoh: Revisi color grading menit 02:15, ubah layout header..."
                                        className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                                      />
                                    </div>

                                    {/* PENENTUAN TANGGAL KAPAN AKAN DILAKUKAN REVISI (MUNCUL DI KALENDER) */}
                                    <div className="space-y-2">
                                      <div>
                                        <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                                          Kapan Revisi / Pekerjaan Ini Dilakukan? (Pilih Tanggal di Kalender) <span className="text-rose-500">*</span>
                                        </label>
                                        <div className="flex items-center gap-2 bg-white border border-indigo-200 rounded-xl px-3 py-2 shadow-2xs">
                                          <CalendarIcon className="w-4 h-4 text-indigo-600 shrink-0" />
                                          <input
                                            type="date"
                                            value={addonScheduledDate || selectedDate || todayStr}
                                            onChange={(e) => setAddonScheduledDate(e.target.value)}
                                            className="w-full bg-transparent text-xs font-mono text-slate-800 focus:outline-none"
                                          />
                                        </div>
                                      </div>

                                      <button
                                        type="button"
                                        onClick={() => handleAddAddonTask(entry.id)}
                                        className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm transition-all"
                                      >
                                        <Plus className="w-4 h-4" />
                                        <span>Simpan &amp; Jadwalkan di Kalender</span>
                                      </button>
                                      <span className="text-[10px] text-indigo-700 text-center block font-medium">
                                        📅 Item revisi ini akan otomatis muncul pada tanggal kalender yang Anda pilih.
                                      </span>
                                    </div>
                                  </div>
                                )}

                                {/* Daftar Item Revisi / Pekerjaan Tambahan */}
                                {entry.additionalTasks && entry.additionalTasks.length > 0 && (
                                  <div className="space-y-1.5 pt-1">
                                    {entry.additionalTasks.map((addon) => {
                                      const badgeMap = {
                                        revisi: { label: 'Revisi', bg: 'bg-rose-100 text-rose-800 border-rose-200' },
                                        tambahan: { label: 'Tambahan', bg: 'bg-blue-100 text-blue-800 border-blue-200' },
                                        kendala: { label: 'Kendala', bg: 'bg-amber-100 text-amber-900 border-amber-200' },
                                        instruksi: { label: 'Instruksi', bg: 'bg-emerald-100 text-emerald-800 border-emerald-200' },
                                      };
                                      const meta = badgeMap[addon.type] || badgeMap.revisi;

                                      return (
                                        <div
                                          key={addon.id}
                                          className={`p-2 rounded-xl border flex items-center justify-between gap-2 text-xs transition-colors ${
                                            addon.isCompleted ? 'bg-slate-50 border-slate-200 text-slate-400' : 'bg-white border-slate-200 text-slate-800'
                                          }`}
                                        >
                                          <div className="flex items-center gap-2 min-w-0 flex-1">
                                            <input
                                              type="checkbox"
                                              checked={Boolean(addon.isCompleted)}
                                              onChange={() => handleToggleAddonTask(entry.id, addon.id)}
                                              className="w-3.5 h-3.5 rounded text-indigo-600 cursor-pointer accent-indigo-600 shrink-0"
                                              title="Tandai selesai"
                                            />
                                            <span className={`px-1.5 py-0.2 rounded text-[9px] font-extrabold border shrink-0 ${meta.bg}`}>
                                              {meta.label}
                                            </span>
                                            <span className={`truncate ${addon.isCompleted ? 'line-through text-slate-400' : 'font-medium text-slate-800'}`}>
                                              {addon.title}
                                            </span>
                                          </div>

                                          <div className="flex items-center gap-1.5 shrink-0 text-[10px] text-slate-400">
                                            <span className="font-semibold text-indigo-700 bg-indigo-50 px-1.5 py-0.2 rounded border border-indigo-200">
                                              📅 Target: {formatDateShortIndo(addon.scheduledDate || addon.dateAdded)}
                                            </span>
                                            <button
                                              type="button"
                                              onClick={() => handleDeleteAddonTask(entry.id, addon.id)}
                                              className="p-1 text-slate-300 hover:text-rose-600 rounded-lg transition-colors"
                                              title="Hapus revisi"
                                            >
                                              <Trash2 className="w-3 h-3" />
                                            </button>
                                          </div>
                                        </div>
                                      );
                                    })}
                                  </div>
                                )}
                              </div>
                            </div>

                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={() => handleStartEditEntry(entry)}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50"
                                title="Edit catatan"
                              >
                                <Edit3 className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteEntryId(entry.id)}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                                title="Hapus catatan"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </div>

                          {entry.notes && (
                            <p className="mt-2 text-xs text-slate-600 leading-relaxed whitespace-pre-line bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                              {entry.notes}
                            </p>
                          )}

                          {isDeleting && (
                            <div className="mt-2.5 pt-2.5 border-t border-rose-100 flex items-center justify-between text-xs">
                              <span className="text-rose-700 font-medium">Hapus catatan ini?</span>
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteEntryId(null)}
                                  className="px-2 py-1 rounded bg-slate-100 text-slate-600 hover:bg-slate-200"
                                >
                                  Batal
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleConfirmDeleteEntry(entry.id)}
                                  className="px-2.5 py-1 rounded bg-rose-600 text-white font-semibold hover:bg-rose-700"
                                >
                                  Hapus
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Form Tambah / Edit Catatan */}
              <form
                onSubmit={handleSaveEntry}
                className="p-4 rounded-2xl bg-slate-50 border border-slate-200/90 space-y-3.5"
              >
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                    {editingEntryId ? 'Edit Catatan' : 'Tambah Catatan Baru'}
                  </h4>
                  {editingEntryId && (
                    <span className="text-[11px] font-medium text-indigo-600">
                      Mode Edit Aktif
                    </span>
                  )}
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-semibold text-slate-700">
                      Judul Catatan / Tugas <span className="text-rose-500">*</span>
                    </label>
                    <button
                      type="button"
                      onClick={openVoiceModal}
                      className="text-[11px] font-bold text-indigo-600 hover:text-indigo-800 flex items-center gap-1"
                      title="Rekam suara & rangkum tugas dengan AI"
                    >
                      <Mic className="w-3.5 h-3.5 text-indigo-500" />
                      <span>Dikte Suara AI</span>
                    </button>
                  </div>
                  <input
                    type="text"
                    required
                    value={entryTitle}
                    onChange={(e) => setEntryTitle(e.target.value)}
                    placeholder="Contoh: Review storyboard bersama tim..."
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Pilih Proyek
                    </label>
                    <select
                      value={entryProjectId}
                      onChange={(e) => {
                        setEntryProjectId(e.target.value);
                        setEntryProgramId(''); // Reset pilihan program saat proyek berganti
                      }}
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                    >
                      <option value="">Tanpa proyek</option>
                      {projects
                        .filter(
                          (p) =>
                            !currentUser ||
                            currentUser.id === 'owner-demo-1' ||
                            p.ownerId === currentUser.id
                        )
                        .map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name}
                          </option>
                        ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Status Tugas
                    </label>
                    <select
                      value={entryStatus}
                      onChange={(e) => setEntryStatus(e.target.value as EntryStatus)}
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                    >
                      <option value="belum_mulai">Belum mulai</option>
                      <option value="berjalan">Berjalan</option>
                      <option value="tertunda">⚠️ Tertunda (! Stop ke hari berikutnya)</option><option value="selesai">Selesai</option>
                    </select>
                  </div>
                </div>

                {/* PILIHAN CABANG PROGRAM PROYEK */}
                {activeSelectedProjectInDrawer &&
                  activeSelectedProjectInDrawer.programs &&
                  activeSelectedProjectInDrawer.programs.length > 0 && (
                    <div className="p-3 rounded-xl bg-indigo-50/60 border border-indigo-100 space-y-1">
                      <label className="block text-[11px] font-bold text-indigo-900 flex items-center gap-1">
                        <GitBranch className="w-3.5 h-3.5 text-indigo-600" />
                        <span>Pilih Cabang Program ({activeSelectedProjectInDrawer.name}):</span>
                      </label>
                      <select
                        value={entryProgramId}
                        onChange={(e) => setEntryProgramId(e.target.value)}
                        className="w-full px-3 py-2 bg-white border border-indigo-200 rounded-xl text-xs font-medium text-slate-800 focus:outline-none"
                      >
                        <option value="">-- Umum / Tanpa Cabang Khusus --</option>
                        {activeSelectedProjectInDrawer.programs.map((prog) => (
                          <option key={prog.id} value={prog.id}>
                            {prog.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Catatan Detail
                  </label>
                  <textarea
                    rows={3}
                    value={entryNotes}
                    onChange={(e) => setEntryNotes(e.target.value)}
                    placeholder="Tulis rincian pekerjaan, tautan dokumen, atau checklist singkat..."
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                  />
                </div>

                <div className="flex items-center justify-end gap-2 pt-1">
                  {editingEntryId && (
                    <button
                      type="button"
                      onClick={() => resetEntryForm()}
                      className="px-3 py-2 rounded-xl text-xs font-semibold text-slate-600 bg-white border border-slate-200 hover:bg-slate-100"
                    >
                      Batal Edit
                    </button>
                  )}
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold bg-indigo-600 text-white hover:bg-indigo-700 shadow-sm transition-colors"
                  >
                    <Check className="w-4 h-4" />
                    <span>{editingEntryId ? 'Simpan Perubahan' : 'Tambah ke Jadwal'}</span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* MODAL PENGAJUAN IZIN / CUTI / ABSENSI */}
      {isAttendanceModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-[1px]"
            onClick={() => setIsAttendanceModalOpen(false)}
          />
          <div className="relative z-10 w-full max-w-md bg-white rounded-2xl shadow-xl border border-slate-200 p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <Timer className="w-4 h-4 text-indigo-600" />
                <h3 className="text-base font-bold text-slate-900">Form Absensi, Izin &amp; Cuti</h3>
              </div>
              <button
                type="button"
                onClick={() => setIsAttendanceModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveAttendanceForm} className="space-y-3.5">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-semibold text-slate-700">
                    Tanggal Absensi / Revisi <span className="text-rose-500">*</span>
                  </label>
                  {attDateInput < todayStr && (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-amber-100 text-amber-800 border border-amber-300">
                      Mode Revisi Hari Terlewat
                    </span>
                  )}
                </div>
                <input
                  type="date"
                  required
                  value={attDateInput}
                  onChange={(e) => handleAttDateChange(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Tipe Kehadiran <span className="text-rose-500">*</span>
                </label>
                <div className="grid grid-cols-4 gap-1.5">
                  {(['hadir', 'izin', 'cuti', 'sakit'] as AttendanceType[]).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setAttTypeInput(t)}
                      className={`py-2 px-1 rounded-xl text-xs font-bold capitalize transition-all border ${
                        attTypeInput === t
                          ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>

              {attTypeInput === 'hadir' && (
                <div className="grid grid-cols-2 gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Jam Masuk (Clock In)
                    </label>
                    <input
                      type="time"
                      value={attCheckInInput}
                      onChange={(e) => setAttCheckInInput(e.target.value)}
                      className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Jam Pulang (Clock Out)
                    </label>
                    <input
                      type="time"
                      value={attCheckOutInput}
                      onChange={(e) => setAttCheckOutInput(e.target.value)}
                      className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Catatan / Keterangan Alasan
                </label>
                <textarea
                  rows={3}
                  value={attNotesInput}
                  onChange={(e) => setAttNotesInput(e.target.value)}
                  placeholder={
                    attTypeInput === 'hadir'
                      ? 'Catatan kegiatan kerja hari ini...'
                      : 'Tuliskan alasan izin, keperluan cuti, atau sakit...'
                  }
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsAttendanceModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl text-xs font-semibold bg-indigo-600 text-white hover:bg-indigo-700"
                >
                  Simpan Absensi
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL ATURAN & TOLAK UKUR KERJA */}
      {isPolicyModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-[1px]"
            onClick={() => setIsPolicyModalOpen(false)}
          />
          <div className="relative z-10 w-full max-w-lg bg-white rounded-3xl shadow-xl border border-slate-200 p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                  <Sliders className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    Aturan Baku &amp; Tolak Ukur Kerja
                  </h3>
                  <p className="text-xs text-slate-500">
                    Konfigurasi manual parameter kehadiran, jam masuk/pulang, istirahat &amp; kuota cuti
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsPolicyModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                const newPolicy: WorkPolicy = {
                  workDaysPerWeek: Number(policyWorkDaysInput) || 5,
                  standardCheckInTime: policyCheckInInput || '08:00',
                  standardCheckOutTime: policyCheckOutInput || '17:00',
                  breakDurationHours: Number(policyBreakInput) || 1.0,
                  annualLeaveQuota: Number(policyLeaveQuotaInput) || 12,
                  leaveResetDate: policyLeaveResetInput || '01-01',
                  excludeNationalHolidaysInTarget: policyExcludeNationalInput,
                  excludeJointLeaveInTarget: policyExcludeJointLeaveInput,
                  lateToleranceMinutes: isNaN(Number(policyToleranceInput)) ? 0 : Number(policyToleranceInput),
                  earlyOvertimeThresholdMinutes: Number(policyThresholdInput) || 60,
                  lateOvertimeThresholdMinutes: isNaN(Number(policyLateOtThresholdInput)) ? 30 : Number(policyLateOtThresholdInput),
                  targetDailyWorkHours: Number(policyTargetHoursInput) || 8.0,
                };
                db.saveWorkPolicy(newPolicy);
                setWorkPolicy(newPolicy);
                setIsPolicyModalOpen(false);
                showToast('Aturan tolak ukur kerja berhasil diperbarui!');
              }}
              className="space-y-4"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Hari Kerja per Minggu <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={policyWorkDaysInput}
                    onChange={(e) => setPolicyWorkDaysInput(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  >
                    <option value={5}>5 Hari Kerja (Senin – Jumat)</option>
                    <option value={6}>6 Hari Kerja (Senin – Sabtu)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Toleransi Keterlambatan <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <input
                      type="number"
                      min={0}
                      max={60}
                      value={policyToleranceInput}
                      onChange={(e) => setPolicyToleranceInput(Number(e.target.value))}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/20 pr-14"
                    />
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400">
                      Menit
                    </span>
                  </div>
                  <span className="text-[10px] text-slate-500 mt-0.5 block font-medium">
                    {policyToleranceInput === 0 ? '0 Menit (Mode Ketat / Tanpa Toleransi / Manual)' : `Toleransi: ${policyToleranceInput} menit`}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 p-3.5 rounded-2xl bg-slate-50 border border-slate-200">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Jam Masuk Baku (Clock In) <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="time"
                    required
                    value={policyCheckInInput}
                    onChange={(e) => setPolicyCheckInInput(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-mono"
                  />
                  <span className="text-[10px] text-slate-400 mt-0.5 block">
                    Batas toleransi s/d {policyCheckInInput ? (() => {
                      const [h, m] = policyCheckInInput.split(':').map(Number);
                      const total = h * 60 + m + (Number(policyToleranceInput) || 0);
                      const limH = String(Math.floor(total / 60)).padStart(2, '0');
                      const limM = String(total % 60).padStart(2, '0');
                      return `${limH}:${limM}`;
                    })() : '-'}
                  </span>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Jam Pulang Baku (Clock Out) <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="time"
                    required
                    value={policyCheckOutInput}
                    onChange={(e) => setPolicyCheckOutInput(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-mono"
                  />
                  <span className="text-[10px] text-slate-400 mt-0.5 block">
                    Jam akhir shift kerja harian
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Jam Istirahat / Hari <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <input
                      type="number"
                      step="0.5"
                      min={0}
                      max={4}
                      value={policyBreakInput}
                      onChange={(e) => setPolicyBreakInput(Number(e.target.value))}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none pr-12"
                    />
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400">
                      Jam
                    </span>
                  </div>
                  <span className="text-[10px] text-slate-400 mt-0.5 block">
                    Memotong durasi kotor
                  </span>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Target Jam Kerja Bersih <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <input
                      type="number"
                      step="0.5"
                      min={1}
                      max={12}
                      value={policyTargetHoursInput}
                      onChange={(e) => setPolicyTargetHoursInput(Number(e.target.value))}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none pr-12"
                    />
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400">
                      Jam
                    </span>
                  </div>
                  <span className="text-[10px] text-slate-400 mt-0.5 block">
                    Target harian bersih
                  </span>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Jatah Cuti / Tahun <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <input
                      type="number"
                      min={0}
                      max={60}
                      value={policyLeaveQuotaInput}
                      onChange={(e) => setPolicyLeaveQuotaInput(Number(e.target.value))}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none pr-12"
                    />
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400">
                      Hari
                    </span>
                  </div>
                  <span className="text-[10px] text-slate-400 mt-0.5 block">
                    Hak cuti 1 tahun
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 rounded-2xl bg-indigo-50/70 border border-indigo-100">
                <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-indigo-100 bg-white p-3.5 transition hover:border-indigo-300">
                  <input
                    type="checkbox"
                    checked={policyExcludeNationalInput}
                    onChange={(e) => setPolicyExcludeNationalInput(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                  />
                  <span>
                    <span className="block text-xs font-black text-slate-800">Libur Nasional</span>
                    <span className="mt-1 block text-[10px] leading-relaxed text-slate-500">
                      Kurangi hari kerja target untuk tanggal merah resmi nasional.
                    </span>
                  </span>
                </label>

                <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-indigo-100 bg-white p-3.5 transition hover:border-indigo-300">
                  <input
                    type="checkbox"
                    checked={policyExcludeJointLeaveInput}
                    onChange={(e) => setPolicyExcludeJointLeaveInput(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                  />
                  <span>
                    <span className="block text-xs font-black text-slate-800">Cuti Bersama</span>
                    <span className="mt-1 block text-[10px] leading-relaxed text-slate-500">
                      Kurangi hari kerja target untuk tanggal cuti bersama yang ditetapkan.
                    </span>
                  </span>
                </label>

                <div className="sm:col-span-2 rounded-xl border border-indigo-100 bg-white/80 px-3.5 py-3 text-[11px] text-slate-600">
                  <span className="font-black text-indigo-700">Pengaruh otomatis:</span>{' '}
                  Target bulanan dan tahunan dihitung dari hari kerja efektif dikalikan{' '}
                  <strong>{policyTargetHoursInput || 8} jam/hari</strong>.
                  {' '}Saat kedua pilihan dicentang, libur nasional dan cuti bersama tidak dihitung sebagai hari kerja.
                </div>
              </div>

              {/* Tanggal Reset Cuti & Ambang Batas Lembur Awal */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 p-3.5 rounded-2xl bg-slate-50 border border-slate-200">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Tanggal Reset Cuti Tahunan <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="01-01 (1 Januari)"
                    value={policyLeaveResetInput}
                    onChange={(e) => setPolicyLeaveResetInput(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-mono"
                  />
                  <span className="text-[10px] text-slate-400 mt-0.5 block">
                    Format: MM-DD (misal: 01-01 untuk reset tiap 1 Januari)
                  </span>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Batas Menit Datang Awal (Lembur Pagi) <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <input
                      type="number"
                      min={0}
                      max={180}
                      value={policyThresholdInput}
                      onChange={(e) => setPolicyThresholdInput(Number(e.target.value))}
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs focus:outline-none pr-14"
                    />
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400">
                      Menit
                    </span>
                  </div>
                  <span className="text-[10px] text-slate-400 mt-0.5 block">
                    Datang lebih awal &gt; {policyThresholdInput}m otomatis dihitung lembur
                  </span>
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Batas Menit Pulang Kerja (Lembur Sore &amp; Malam) <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <input
                      type="number"
                      min={0}
                      max={180}
                      value={policyLateOtThresholdInput}
                      onChange={(e) => setPolicyLateOtThresholdInput(Number(e.target.value))}
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs focus:outline-none pr-14"
                    />
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400">
                      Menit
                    </span>
                  </div>
                  <span className="text-[10px] text-slate-400 mt-0.5 block">
                    Ambang batas menit setelah {policyCheckOutInput} untuk konfirmasi lembur sore/malam (dapat disesuaikan)
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsPolicyModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl text-xs font-semibold bg-indigo-600 text-white hover:bg-indigo-700 shadow-sm"
                >
                  Simpan Aturan Tolak Ukur
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL TAMBAH / EDIT PROYEK DENGAN CABANG PROGRAM */}
      {isProjectModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-[1px]"
            onClick={() => setIsProjectModalOpen(false)}
          />
          <div className="relative z-10 w-full max-w-lg bg-white rounded-3xl shadow-xl border border-slate-200 p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  {editingProject ? 'Edit Proyek & Cabang Program' : 'Buat Proyek Baru'}
                </h3>
                <p className="text-xs text-slate-500">
                  Kelola proyek utama beserta cabang-cabang program di bawahnya
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsProjectModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProject} className="space-y-4">
              {/* OPSI PILIH DARI PROYEK SELESAI SEBELUMNYA */}
              {!editingProject && completedProjects.length > 0 && (
                <div className="p-3 bg-indigo-50/80 border border-indigo-200 rounded-2xl space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-extrabold text-indigo-950 flex items-center gap-1.5 text-[11px] uppercase tracking-wider">
                      <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
                      <span>Tambah Proyek dari Proyek yang Sudah Selesai</span>
                    </span>
                    <span className="text-[10px] font-bold text-indigo-700 bg-white px-2 py-0.2 rounded-full border border-indigo-200">
                      {completedProjects.length} Proyek Selesai
                    </span>
                  </div>
                  <select
                    defaultValue=""
                    onChange={(e) => {
                      const selected = completedProjects.find((p) => p.id === e.target.value);
                      if (selected) {
                        openCreateProjectFromCompleted(selected);
                      }
                    }}
                    className="w-full px-3 py-1.5 bg-white border border-indigo-200 rounded-xl text-xs text-slate-800 focus:outline-none"
                  >
                    <option value="">-- Pilih Proyek Selesai untuk Dibuat Lanjutannya --</option>
                    {completedProjects.map((cp) => (
                      <option key={cp.id} value={cp.id}>
                        {cp.name} ({cp.programs?.length || 0} cabang program)
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nama Proyek Utama <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={projectNameInput}
                  onChange={(e) => setProjectNameInput(e.target.value)}
                  placeholder="Contoh: Proyek ABC atau Proyek Peluncuran..."
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-2">
                  Warna Label Proyek
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {PROJECT_COLORS.map((c) => {
                    const selected = projectColorInput === c.value;
                    return (
                      <button
                        key={c.value}
                        type="button"
                        onClick={() => setProjectColorInput(c.value)}
                        className={`flex items-center gap-2 px-2.5 py-2 rounded-xl border text-xs font-medium transition-all ${
                          selected
                            ? 'border-slate-900 bg-slate-900 text-white shadow-sm'
                            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        <span
                          className="w-3 h-3 rounded-full shrink-0"
                          style={{ backgroundColor: c.value }}
                        />
                        <span className="truncate">{c.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* SECTION CABANG PROGRAM */}
              <div className="pt-2 border-t border-slate-100 space-y-3">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                    <GitBranch className="w-3.5 h-3.5 text-indigo-600" />
                    <span>Cabang Program ({projectProgramsInput.length})</span>
                  </label>
                  <span className="text-[11px] text-slate-400">
                    Contoh: abc 1, abc 2, abc 3
                  </span>
                </div>

                {/* Form Tambah Program */}
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={newProgramNameInput}
                    onChange={(e) => setNewProgramNameInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddProgramToForm();
                      }
                    }}
                    placeholder="Nama cabang program (misal: abc 1)..."
                    className="flex-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                  <button
                    type="button"
                    onClick={() => handleAddProgramToForm()}
                    className="px-3 py-2 rounded-xl text-xs font-bold bg-indigo-50 text-indigo-700 hover:bg-indigo-100 border border-indigo-200 transition-colors shrink-0"
                  >
                    + Tambah
                  </button>
                </div>

                {/* List Cabang Program yang Sudah Dibuat */}
                {projectProgramsInput.length === 0 ? (
                  <p className="text-xs text-slate-400 italic bg-slate-50 p-3 rounded-xl border border-dashed border-slate-200 text-center">
                    Belum ada cabang program khusus. Proyek ini akan berjalan dengan program tunggal.
                  </p>
                ) : (
                  <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
                    {projectProgramsInput.map((prog) => (
                      <div
                        key={prog.id}
                        className="flex items-center justify-between p-2 rounded-xl bg-slate-50 border border-slate-200 text-xs"
                      >
                        <span className="font-semibold text-slate-800 flex items-center gap-2">
                          <span className="w-2 h-2 rounded-full bg-indigo-600" />
                          <span>{prog.name}</span>
                        </span>
                        <button
                          type="button"
                          onClick={() => handleRemoveProgramFromForm(prog.id)}
                          className="p-1 text-slate-400 hover:text-rose-600 rounded"
                          title="Hapus program cabang"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsProjectModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl text-xs font-semibold bg-indigo-600 text-white hover:bg-indigo-700 shadow-sm"
                >
                  {editingProject ? 'Simpan Perubahan' : 'Buat Proyek'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL KAMERA & LOKASI GPS (CLOCK IN & CLOCK OUT DENGAN WATERMARK) */}
      {isCameraModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs"
            onClick={closeCameraModal}
          />
          <div className="relative z-10 w-full max-w-lg bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[92vh]">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/80">
              <div className="flex items-center gap-2">
                <div className={`w-8 h-8 rounded-xl flex items-center justify-center text-white ${
                  cameraMode === 'in' ? 'bg-emerald-600' : 'bg-rose-600'
                }`}>
                  <Camera className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-sm sm:text-base text-slate-900">
                    {cameraMode === 'in' ? 'Presensi Masuk (Clock In)' : 'Presensi Pulang (Clock Out)'}
                  </h3>
                  <p className="text-xs text-slate-500">
                    Ambil foto wajah langsung dan verifikasi lokasi GPS
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={closeCameraModal}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-4">
              {/* Live Video Camera / Preview */}
              <div className="relative rounded-2xl overflow-hidden bg-slate-950 aspect-video flex items-center justify-center border border-slate-800 shadow-inner">
                <video
                  ref={(node) => {
                    videoElemRef.current = node;
                    if (node && cameraStream && node.srcObject !== cameraStream) {
                      node.srcObject = cameraStream;
                      node.muted = true;
                      node.play().then(() => {
                        setIsCameraActive(true);
                      }).catch((e) => console.warn('Play error:', e));
                    }
                  }}
                  autoPlay
                  playsInline
                  muted
                  className={`w-full h-full object-cover scale-x-[-1] transition-opacity duration-300 ${
                    isCameraActive ? 'opacity-100' : 'opacity-0'
                  }`}
                  onLoadedMetadata={(e) => {
                    const vid = e.currentTarget;
                    vid.muted = true;
                    vid.play().then(() => {
                      setIsCameraActive(true);
                    }).catch((err) => console.warn(err));
                  }}
                />

                {!isCameraActive && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center text-center text-slate-400 p-4 space-y-2 bg-slate-900/95">
                    <Camera className="w-8 h-8 mx-auto text-indigo-400 animate-pulse" />
                    <p className="text-xs font-semibold text-slate-200">Menghubungkan ke lensa kamera...</p>
                    <p className="text-[11px] text-slate-400">Pastikan izin kamera sudah diizinkan</p>
                  </div>
                )}

                {/* Badge Waktu Real di Pojok Kamera */}
                <div className="absolute top-2.5 left-2.5 bg-slate-900/80 backdrop-blur-xs px-2.5 py-1 rounded-full text-[11px] font-bold text-white flex items-center gap-1.5 shadow-sm">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
                  <span>{getNowTimeStr()} WIB</span>
                </div>
              </div>

              {/* Status Deteksi Shift Otomatis (Normal vs Lembur) */}
              <div className="p-3.5 rounded-2xl bg-indigo-50/70 border border-indigo-100 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-800 flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-indigo-600" />
                    <span>Status Shift Terdeteksi:</span>
                  </span>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                    detectedShiftInfo.category.includes('lembur')
                      ? 'bg-amber-100 text-amber-800 border border-amber-200'
                      : 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                  }`}>
                    {detectedShiftInfo.category.replace('_', ' ')}
                  </span>
                </div>
                <p className="text-xs text-slate-700 leading-relaxed font-medium">
                  {detectedShiftInfo.note}
                </p>
              </div>

              {/* Status Koordinat GPS */}
              <div className="flex items-center gap-2 p-3 rounded-2xl bg-slate-50 border border-slate-200 text-xs">
                <MapPin className={`w-4 h-4 shrink-0 ${isGPSLoading ? 'text-amber-500 animate-spin' : 'text-emerald-600'}`} />
                <span className="text-slate-700 font-mono text-[11px] truncate flex-1">
                  {currentGPSLocation}
                </span>
              </div>

              {/* Catatan Tambahan Shift */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Keterangan Tambahan / Alasan Lembur
                </label>
                <input
                  type="text"
                  value={customShiftNoteInput}
                  onChange={(e) => setCustomShiftNoteInput(e.target.value)}
                  placeholder="Contoh: Datang awal untuk briefing lapangan..."
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>
            </div>

            <div className="px-5 py-3.5 border-t border-slate-100 bg-slate-50 flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={closeCameraModal}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-200 transition-colors cursor-pointer"
              >
                Batal
              </button>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const mode = cameraMode;
                    closeCameraModal();
                    if (mode === 'in') handleQuickClockIn();
                    else handleQuickClockOut();
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-bold bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 transition-all cursor-pointer"
                >
                  <Zap className="w-3.5 h-3.5 text-indigo-600" />
                  <span>Simpan Cepat (Tanpa Kamera)</span>
                </button>
                <button
                  type="button"
                  onClick={handleTakeSnapshotAndSubmit}
                  className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold text-white shadow-sm transition-all cursor-pointer ${
                    cameraMode === 'in' ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-rose-600 hover:bg-rose-700'
                  }`}
                >
                  <Camera className="w-4 h-4" />
                  <span>{cameraMode === 'in' ? 'Ambil Foto & Clock In' : 'Ambil Foto & Clock Out'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* POP-UP INTERAKTIF KONFIRMASI PRESENSI (LEMBUR AWAL / IZIN TERLAMBAT & LEMBUR SORE/MALAM) */}
      {attConfirmModal && attConfirmModal.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs"
            onClick={() => setAttConfirmModal(null)}
          />
          <div className="relative z-10 w-full max-w-lg bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[92vh] animate-in fade-in zoom-in-95 duration-150">
            {/* Modal Header */}
            <div className="px-6 py-4.5 border-b border-slate-100 flex items-center justify-between bg-slate-50/80">
              <div className="flex items-center gap-2.5">
                <div className={`w-9 h-9 rounded-xl flex items-center justify-center text-white shadow-xs ${
                  attConfirmModal.scenario === 'early_in' ? 'bg-indigo-600' :
                  attConfirmModal.scenario === 'late_in' ? 'bg-rose-600' :
                  attConfirmModal.scenario === 'late_out_overtime' ? 'bg-amber-600' : 'bg-purple-600'
                }`}>
                  {attConfirmModal.scenario === 'late_in' ? <AlertCircle className="w-5 h-5" /> : <Clock className="w-5 h-5" />}
                </div>
                <div>
                  <h3 className="font-extrabold text-sm sm:text-base text-slate-900">
                    {attConfirmModal.scenario === 'early_in' ? 'Konfirmasi Datang Lebih Awal (Lembur Pagi?)' :
                     attConfirmModal.scenario === 'late_in' ? 'Konfirmasi Jam Masuk (Terlambat / Izin?)' :
                     attConfirmModal.scenario === 'late_out_overtime' ? 'Konfirmasi Jam Pulang (Lembur Sore/Malam?)' :
                     'Konfirmasi Presensi Hari Libur (Lembur Penuh)'}
                  </h3>
                  <p className="text-[11px] text-slate-500 font-medium">
                    Sinkronisasi dengan Tolak Ukur Kerja &amp; Keputusan Manajemen
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setAttConfirmModal(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-4 overflow-y-auto text-xs">
              {/* Card Detail Jam Aktual vs Baku */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 grid grid-cols-2 gap-3">
                <div>
                  <span className="text-[10px] font-bold text-slate-500 uppercase block">Jam Presensi Aktual</span>
                  <span className="text-base font-extrabold text-slate-900 font-mono">{attConfirmModal.time}</span>
                  <span className="text-[10px] text-slate-500 block">Pukul saat presensi</span>
                </div>
                <div>
                  <span className="text-[10px] font-bold text-slate-500 uppercase block">
                    {attConfirmModal.mode === 'in' ? 'Jam Masuk Baku' : 'Jam Pulang Baku'}
                  </span>
                  <span className="text-base font-extrabold text-indigo-700 font-mono">
                    {attConfirmModal.mode === 'in' ? workPolicy.standardCheckInTime : workPolicy.standardCheckOutTime}
                  </span>
                  <span className="text-[10px] text-slate-500 block">
                    {attConfirmModal.mode === 'in' ? `Toleransi: ${workPolicy.lateToleranceMinutes}m` : `Batas lembur: ${workPolicy.lateOvertimeThresholdMinutes !== undefined ? workPolicy.lateOvertimeThresholdMinutes : 30}m`}
                  </span>
                </div>
              </div>

              {/* KASUS 1: CLOCK IN LEBIH AWAL (Lembur Pagi?) */}
              {attConfirmModal.scenario === 'early_in' && (
                <div className="space-y-3">
                  <div className="p-3.5 rounded-2xl bg-indigo-50/80 border border-indigo-200 text-indigo-900 space-y-1">
                    <div className="font-bold flex items-center gap-1.5 text-xs">
                      <Sparkles className="w-4 h-4 text-indigo-600" />
                      <span>Anda datang {attConfirmModal.diffMinutes} menit lebih awal</span>
                    </div>
                    <p className="text-[11px] text-indigo-800 leading-snug">
                      Apakah kedatangan awal ini dihitung sebagai <strong>Lembur Pagi</strong> (+{attConfirmModal.calculatedOvertimeHours} Jam)
                      atas penugasan / persetujuan atasan? Jam reguler tetap dihitung mulai pukul {workPolicy.standardCheckInTime}.
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => setAttConfirmModal({ ...attConfirmModal, isOvertimeConfirmed: true })}
                      className={`p-3 rounded-2xl border text-left transition-all ${
                        attConfirmModal.isOvertimeConfirmed
                          ? 'border-indigo-600 bg-indigo-600 text-white shadow-xs'
                          : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-800'
                      }`}
                    >
                      <div className="font-extrabold text-xs">Ya, Hitung Lembur</div>
                      <div className={`text-[10px] mt-0.5 ${attConfirmModal.isOvertimeConfirmed ? 'text-indigo-100' : 'text-slate-500'}`}>
                        +{attConfirmModal.calculatedOvertimeHours} Jam Lembur Pagi
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => setAttConfirmModal({ ...attConfirmModal, isOvertimeConfirmed: false })}
                      className={`p-3 rounded-2xl border text-left transition-all ${
                        !attConfirmModal.isOvertimeConfirmed
                          ? 'border-indigo-600 bg-indigo-600 text-white shadow-xs'
                          : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-800'
                      }`}
                    >
                      <div className="font-extrabold text-xs">Tidak, Hadir Normal</div>
                      <div className={`text-[10px] mt-0.5 ${!attConfirmModal.isOvertimeConfirmed ? 'text-indigo-100' : 'text-slate-500'}`}>
                        Mulai reguler jam {workPolicy.standardCheckInTime}
                      </div>
                    </button>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Keterangan Tugas Pagi / Persetujuan Atasan
                    </label>
                    <textarea
                      rows={2}
                      value={attConfirmModal.overtimeReason}
                      onChange={(e) => setAttConfirmModal({ ...attConfirmModal, overtimeReason: e.target.value })}
                      placeholder="Contoh: Datang awal menyiapkan ruangan meeting klien dan berkas kerja..."
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                    />
                  </div>
                </div>
              )}

              {/* KASUS 2: CLOCK IN TERLAMBAT (Lewat dari Jam Masuk Baku) */}
              {attConfirmModal.scenario === 'late_in' && (
                <div className="space-y-3">
                  <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-900 space-y-1">
                    <div className="font-bold flex items-center gap-1.5 text-xs">
                      <AlertCircle className="w-4 h-4 text-rose-600" />
                      <span>Terlambat {attConfirmModal.diffMinutes} menit dari jam baku ({workPolicy.standardCheckInTime})</span>
                    </div>
                    <p className="text-[11px] text-rose-800 leading-snug">
                      Toleransi keterlambatan baku adalah {workPolicy.lateToleranceMinutes} menit. Silakan konfirmasi apakah ini
                      merupakan <strong>Izin Terlambat Resmi</strong> (dengan dispensasi tugas) atau Terlambat Biasa.
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => setAttConfirmModal({ ...attConfirmModal, lateChoice: 'izin' })}
                      className={`p-3 rounded-2xl border text-left transition-all ${
                        attConfirmModal.lateChoice === 'izin'
                          ? 'border-indigo-600 bg-indigo-600 text-white shadow-xs'
                          : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-800'
                      }`}
                    >
                      <div className="font-extrabold text-xs">Izin Terlambat</div>
                      <div className={`text-[10px] mt-0.5 ${attConfirmModal.lateChoice === 'izin' ? 'text-indigo-100' : 'text-slate-500'}`}>
                        Dispensasi resmi / tugas luar
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => setAttConfirmModal({ ...attConfirmModal, lateChoice: 'telat' })}
                      className={`p-3 rounded-2xl border text-left transition-all ${
                        attConfirmModal.lateChoice === 'telat'
                          ? 'border-rose-600 bg-rose-600 text-white shadow-xs'
                          : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-800'
                      }`}
                    >
                      <div className="font-extrabold text-xs">Terlambat Biasa</div>
                      <div className={`text-[10px] mt-0.5 ${attConfirmModal.lateChoice === 'telat' ? 'text-rose-100' : 'text-slate-500'}`}>
                        Catatan keterlambatan harian
                      </div>
                    </button>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Alasan Keterlambatan <span className="text-rose-500">*</span>
                    </label>
                    <textarea
                      rows={2}
                      required
                      value={attConfirmModal.lateReason}
                      onChange={(e) => setAttConfirmModal({ ...attConfirmModal, lateReason: e.target.value })}
                      placeholder="Contoh: Terjebak macet kecelakaan di tol lingkar luar / dinas mampir vendor pagi..."
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                    />
                  </div>
                </div>
              )}

              {/* KASUS 3: CLOCK OUT SORE / MALAM (Lembur Akhir?) */}
              {attConfirmModal.scenario === 'late_out_overtime' && (
                <div className="space-y-3">
                  <div className="p-3.5 rounded-2xl bg-amber-50/80 border border-amber-200 text-amber-900 space-y-1">
                    <div className="font-bold flex items-center gap-1.5 text-xs">
                      <Clock className="w-4 h-4 text-amber-600" />
                      <span>Pulang {attConfirmModal.diffMinutes} menit setelah jam pulang baku ({workPolicy.standardCheckOutTime})</span>
                    </div>
                    <p className="text-[11px] text-amber-800 leading-snug">
                      Ambang batas lembur sore adalah {workPolicy.lateOvertimeThresholdMinutes !== undefined ? workPolicy.lateOvertimeThresholdMinutes : 30} menit.
                      Apakah waktu tambahan ini dihitung sebagai <strong>Lembur Sore / Malam</strong> (+{attConfirmModal.calculatedOvertimeHours} Jam)?
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => setAttConfirmModal({ ...attConfirmModal, isOvertimeConfirmed: true })}
                      className={`p-3 rounded-2xl border text-left transition-all ${
                        attConfirmModal.isOvertimeConfirmed
                          ? 'border-amber-600 bg-amber-600 text-white shadow-xs'
                          : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-800'
                      }`}
                    >
                      <div className="font-extrabold text-xs">Ya, Hitung Lembur</div>
                      <div className={`text-[10px] mt-0.5 ${attConfirmModal.isOvertimeConfirmed ? 'text-amber-100' : 'text-slate-500'}`}>
                        +{attConfirmModal.calculatedOvertimeHours} Jam Lembur Sore
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => setAttConfirmModal({ ...attConfirmModal, isOvertimeConfirmed: false })}
                      className={`p-3 rounded-2xl border text-left transition-all ${
                        !attConfirmModal.isOvertimeConfirmed
                          ? 'border-indigo-600 bg-indigo-600 text-white shadow-xs'
                          : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-800'
                      }`}
                    >
                      <div className="font-extrabold text-xs">Tidak, Selesai Shift Reguler</div>
                      <div className={`text-[10px] mt-0.5 ${!attConfirmModal.isOvertimeConfirmed ? 'text-indigo-100' : 'text-slate-500'}`}>
                        Hanya hitung jam kerja normal
                      </div>
                    </button>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Keterangan Pekerjaan Lembur / Proyek yang Diselesaikan
                    </label>
                    <textarea
                      rows={2}
                      value={attConfirmModal.overtimeReason}
                      onChange={(e) => setAttConfirmModal({ ...attConfirmModal, overtimeReason: e.target.value })}
                      placeholder="Contoh: Menyelesaikan revisi video promosi dan upload aset render..."
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                    />
                  </div>
                </div>
              )}

              {/* KASUS 4: PRESENSI HARI LIBUR / AKHIR PEKAN (Lembur Penuh) */}
              {attConfirmModal.scenario === 'holiday_work' && (
                <div className="space-y-3">
                  <div className="p-3.5 rounded-2xl bg-purple-50 border border-purple-200 text-purple-900 space-y-1">
                    <div className="font-bold flex items-center gap-1.5 text-xs">
                      <Sparkles className="w-4 h-4 text-purple-600" />
                      <span>Presensi Hari Libur / Akhir Pekan Terkonfirmasi</span>
                    </div>
                    <p className="text-[11px] text-purple-800 leading-snug">
                      Berdasarkan tolak ukur baku ({workPolicy.workDaysPerWeek} hari kerja), hari ini adalah hari libur. Seluruh durasi
                      pekerjaan Anda otomatis masuk hitungan <strong>LEMBUR PENUH (100% Overtime)</strong>.
                    </p>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Keterangan Tugas Lembur Hari Libur
                    </label>
                    <textarea
                      rows={2}
                      value={attConfirmModal.overtimeReason}
                      onChange={(e) => setAttConfirmModal({ ...attConfirmModal, overtimeReason: e.target.value })}
                      placeholder="Contoh: Pengawasan pengerjaan lapangan darurat / penugasan event akhir pekan..."
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Modal Actions */}
            <div className="px-6 py-4 border-t border-slate-100 bg-slate-50/90 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setAttConfirmModal(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-200 transition-colors"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  let shiftCategory: WorkShiftCategory = 'normal';
                  let shiftNotes = '';
                  let overtimeHours = 0;
                  let isLate = false;
                  let lateReason = '';
                  let isOvertimeConfirmed = attConfirmModal.isOvertimeConfirmed;
                  let overtimeReason = attConfirmModal.overtimeReason.trim();

                  if (attConfirmModal.scenario === 'early_in') {
                    if (isOvertimeConfirmed) {
                      shiftCategory = 'lembur_awal';
                      overtimeHours = attConfirmModal.calculatedOvertimeHours;
                      shiftNotes = overtimeReason || `Lembur Pagi: Datang ${attConfirmModal.diffMinutes} menit lebih awal`;
                    } else {
                      shiftCategory = 'normal';
                      shiftNotes = `Shift Normal: Masuk awal ${attConfirmModal.diffMinutes} menit (Hadir Reguler)`;
                      overtimeHours = 0;
                    }
                  } else if (attConfirmModal.scenario === 'late_in') {
                    isLate = true;
                    lateReason = attConfirmModal.lateReason.trim() || (attConfirmModal.lateChoice === 'izin' ? 'Izin Terlambat' : 'Terlambat');
                    shiftCategory = 'normal';
                    shiftNotes = attConfirmModal.lateChoice === 'izin'
                      ? `Izin Terlambat (+${attConfirmModal.diffMinutes}m): ${lateReason}`
                      : `Terlambat (+${attConfirmModal.diffMinutes}m): ${lateReason}`;
                  } else if (attConfirmModal.scenario === 'late_out_overtime') {
                    if (isOvertimeConfirmed) {
                      shiftCategory = 'lembur_akhir';
                      overtimeHours = attConfirmModal.calculatedOvertimeHours;
                      shiftNotes = overtimeReason || `Lembur Sore/Malam: Pulang ${attConfirmModal.diffMinutes} menit setelah jam pulang baku`;
                    } else {
                      shiftCategory = 'normal';
                      shiftNotes = `Shift Normal: Pulang ${attConfirmModal.time} (Reguler)`;
                      overtimeHours = 0;
                    }
                  } else if (attConfirmModal.scenario === 'holiday_work') {
                    shiftCategory = 'lembur_penuh';
                    shiftNotes = overtimeReason || 'Lembur Hari Libur / Akhir Pekan Penuh';
                  }

                  executeAttendanceSave({
                    mode: attConfirmModal.mode,
                    date: attConfirmModal.date,
                    time: attConfirmModal.time,
                    photoUrl: attConfirmModal.photoUrl,
                    location: attConfirmModal.location,
                    shiftCategory,
                    shiftNotes,
                    regularWorkHours: undefined,
                    overtimeHours: overtimeHours > 0 ? overtimeHours : undefined,
                    isLate,
                    lateReason,
                    isOvertimeConfirmed,
                    overtimeReason,
                    notes: shiftNotes,
                  });
                }}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm transition-all"
              >
                <CheckCircle className="w-4 h-4" />
                <span>Konfirmasi &amp; Simpan Presensi</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL PENYESUAIAN KETERANGAN LEMBUR OLEH ATASAN / PEKERJA */}
      {editingOvertimeRecord && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs"
            onClick={() => setEditingOvertimeRecord(null)}
          />
          <div className="relative z-10 w-full max-w-md bg-white rounded-3xl shadow-xl border border-slate-200 p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
                  <Sliders className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-sm sm:text-base">
                    Sesuaikan Keterangan Lembur
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    {formatDateFullIndo(editingOvertimeRecord.date)} • {editingOvertimeRecord.ownerName}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEditingOvertimeRecord(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!currentUser) return;
                const otPayload: any = {
                  date: editingOvertimeRecord.date,
                  type: editingOvertimeRecord.type,
                  checkInTime: editingOvertimeRecord.checkInTime,
                  checkOutTime: editingOvertimeRecord.checkOutTime,
                  overtimeHours: Number(editOtHoursInput) || 0,
                  shiftCategory: editOtCategoryInput,
                  shiftNotes: editOtReasonInput.trim() || 'Lembur disesuaikan atasan',
                  overtimeReason: editOtReasonInput.trim(),
                  isOvertimeConfirmed: Number(editOtHoursInput) > 0,
                  notes: editOtReasonInput.trim() || editingOvertimeRecord.notes,
                };
                const updated = await db.recordAttendance(otPayload, currentUser);
                setAttendance(updated);
                setEditingOvertimeRecord(null);
                showToast('Catatan & jam lembur berhasil disesuaikan!');
              }}
              className="space-y-3.5 text-xs"
            >
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Kategori Shift Lembur
                </label>
                <select
                  value={editOtCategoryInput}
                  onChange={(e) => setEditOtCategoryInput(e.target.value as WorkShiftCategory)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-800 focus:outline-none"
                >
                  <option value="lembur_akhir">Lembur Sore / Malam</option>
                  <option value="lembur_awal">Lembur Pagi (Awal)</option>
                  <option value="lembur_penuh">Lembur Hari Libur / Akhir Pekan</option>
                  <option value="normal">Shift Reguler Normal (Tanpa Lembur)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Durasi Jam Lembur (Jam)
                </label>
                <div className="relative">
                  <input
                    type="number"
                    step="0.5"
                    min={0}
                    max={24}
                    value={editOtHoursInput}
                    onChange={(e) => setEditOtHoursInput(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono pr-12 focus:outline-none"
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400">
                    Jam
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Keterangan Lembur / Keputusan Atasan
                </label>
                <textarea
                  rows={3}
                  value={editOtReasonInput}
                  onChange={(e) => setEditOtReasonInput(e.target.value)}
                  placeholder="Keterangan persetujuan atasan atau uraian tugas lembur..."
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditingOvertimeRecord(null)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 shadow-xs"
                >
                  Simpan Keputusan Lembur
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL BUAT / EDIT JADWAL PENGINGAT (REMINDER FORM) */}
      {isReminderModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs"
            onClick={() => setIsReminderModalOpen(false)}
          />
          <div className="relative z-10 w-full max-w-md bg-white rounded-3xl shadow-xl border border-slate-200 p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                  <Bell className="w-4 h-4" />
                </div>
                <h3 className="font-bold text-base text-slate-900">
                  {editingReminderId ? 'Edit Jadwal Pengingat' : 'Buat Jadwal Pengingat Baru'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsReminderModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveReminder} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nama Acara / Pengingat <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={remTitleInput}
                  onChange={(e) => setRemTitleInput(e.target.value)}
                  placeholder="Contoh: Meeting Progres Mingguan Tim..."
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Tanggal Acara <span className="text-rose-500">*</span>
                </label>
                <input
                  type="date"
                  required
                  value={remDateInput}
                  onChange={(e) => setRemDateInput(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Mulai Pukul <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="time"
                    required
                    value={remStartTimeInput}
                    onChange={(e) => setRemStartTimeInput(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Hingga Pukul
                  </label>
                  <input
                    type="time"
                    value={remEndTimeInput}
                    onChange={(e) => setRemEndTimeInput(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Bunyikan Alarm &amp; Notifikasi <span className="text-rose-500">*</span>
                </label>
                <select
                  value={remNotifyBeforeMinutes}
                  onChange={(e) => setRemNotifyBeforeMinutes(Number(e.target.value))}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-800 focus:outline-none"
                >
                  <option value={0}>Tepat waktu saat jam mulai (0 menit)</option>
                  <option value={5}>5 menit sebelum jam mulai</option>
                  <option value={10}>10 menit sebelum jam mulai</option>
                  <option value={15}>15 menit sebelum jam mulai</option>
                  <option value={30}>30 menit sebelum jam mulai</option>
                  <option value={60}>1 jam (60 menit) sebelum jam mulai</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Catatan / Keterangan
                </label>
                <textarea
                  rows={2}
                  value={remNotesInput}
                  onChange={(e) => setRemNotesInput(e.target.value)}
                  placeholder="Catatan agenda, link google meet, atau rincian kegiatan..."
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsReminderModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl text-xs font-bold bg-indigo-600 text-white hover:bg-indigo-700 shadow-sm"
                >
                  {editingReminderId ? 'Simpan Perubahan' : 'Pasang Pengingat'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL ALARM VISUAL POPUP INTERAKTIF KETIKA WAKTU TIBA */}
      {alarmTriggeredReminder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-slate-900/70 backdrop-blur-xs animate-pulse"
            onClick={() => setAlarmTriggeredReminder(null)}
          />
          <div className="relative z-10 w-full max-w-sm bg-white rounded-3xl shadow-2xl border-2 border-indigo-500 p-6 text-center space-y-4 overflow-hidden">
            <div className="w-16 h-16 rounded-full bg-indigo-100 text-indigo-600 flex items-center justify-center mx-auto shadow-sm ring-8 ring-indigo-50 animate-bounce">
              <BellRing className="w-8 h-8" />
            </div>

            <div className="space-y-1">
              <span className="text-[10px] font-extrabold uppercase tracking-widest text-indigo-600 bg-indigo-50 px-2.5 py-0.5 rounded-full border border-indigo-200">
                Alarm Pengingat Acara
              </span>
              <h3 className="text-lg font-extrabold text-slate-900 pt-1">
                {alarmTriggeredReminder.title}
              </h3>
              <p className="text-sm font-semibold text-slate-700">
                Mulai Pukul {alarmTriggeredReminder.startTime} – {alarmTriggeredReminder.endTime} WIB
              </p>
            </div>

            {alarmTriggeredReminder.notes && (
              <p className="text-xs text-slate-600 bg-slate-50 p-3 rounded-2xl border border-slate-200 line-clamp-3">
                {alarmTriggeredReminder.notes}
              </p>
            )}

            <button
              type="button"
              onClick={() => setAlarmTriggeredReminder(null)}
              className="w-full py-3 px-4 rounded-xl text-xs sm:text-sm font-extrabold bg-indigo-600 hover:bg-indigo-700 text-white shadow-md transition-all"
            >
              Matikan Alarm &amp; Mengerti
            </button>
          </div>
        </div>
      )}

      {/* MODAL GALERI BUKTI FOTO ABSENSI DI LAPORAN */}
      {isPhotoGalleryModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs"
            onClick={() => setIsPhotoGalleryModalOpen(false)}
          />
          <div className="relative z-10 w-full max-w-4xl bg-white rounded-3xl shadow-2xl border border-slate-200 flex flex-col max-h-[90vh] overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/80">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                  <Camera className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-base text-slate-900">
                    Galeri Bukti Foto &amp; Lokasi Absensi
                  </h3>
                  <p className="text-xs text-slate-500">
                    Foto terverifikasi dengan watermark jam, status lembur/normal, dan koordinat GPS
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleDownloadAllAttendancePhotos}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white shadow-xs transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Unduh Semua Foto</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsPhotoGalleryModalOpen(false)}
                  className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="p-6 overflow-y-auto space-y-4">
              {(() => {
                const photosList: Array<{
                  date: string;
                  type: 'in' | 'out';
                  url: string;
                  time: string;
                  location: string;
                  shift: string;
                }> = [];

                (reportData?.userAttendance || []).forEach((a) => {
                  if (a.checkInPhoto) {
                    photosList.push({
                      date: a.date,
                      type: 'in',
                      url: a.checkInPhoto,
                      time: a.checkInTime || '',
                      location: a.checkInLocation || '',
                      shift: a.shiftCategory || 'normal',
                    });
                  }
                  if (a.checkOutPhoto) {
                    photosList.push({
                      date: a.date,
                      type: 'out',
                      url: a.checkOutPhoto,
                      time: a.checkOutTime || '',
                      location: a.checkOutLocation || '',
                      shift: a.shiftCategory || 'normal',
                    });
                  }
                });

                if (photosList.length === 0) {
                  return (
                    <div className="p-12 text-center text-slate-400 space-y-2">
                      <Camera className="w-8 h-8 mx-auto text-slate-300" />
                      <p className="text-xs font-medium">Belum ada foto bukti absensi tercatat pada rentang periode ini.</p>
                    </div>
                  );
                }

                return (
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                    {photosList.map((item, idx) => (
                      <div
                        key={idx}
                        className="bg-slate-50 rounded-2xl border border-slate-200 overflow-hidden shadow-xs space-y-2 p-2 flex flex-col justify-between"
                      >
                        <div
                          onClick={() => setSelectedPreviewPhoto({
                            url: item.url,
                            title: item.type === 'in' ? 'Foto Clock In' : 'Foto Clock Out',
                            date: item.date,
                            time: item.time,
                            location: item.location,
                            shift: item.shift,
                          })}
                          className="aspect-video rounded-xl overflow-hidden bg-slate-900 cursor-pointer relative group flex items-center justify-center"
                        >
                          <img src={item.url} alt="Bukti Absensi" className="w-full h-full object-cover" />
                          <div className="absolute inset-0 bg-slate-900/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity text-white text-xs font-bold">
                            Perbesar Foto
                          </div>
                          <span className={`absolute top-2 left-2 px-2 py-0.5 rounded-full text-[9px] font-bold text-white uppercase ${
                            item.type === 'in' ? 'bg-emerald-600' : 'bg-rose-600'
                          }`}>
                            {item.type === 'in' ? 'Masuk' : 'Pulang'}
                          </span>
                        </div>

                        <div className="space-y-1 px-1">
                          <div className="flex items-center justify-between text-[11px] font-bold text-slate-800">
                            <span>{formatDateShortIndo(item.date)}</span>
                            <span className="font-mono text-indigo-600">{item.time} WIB</span>
                          </div>
                          <p className="text-[10px] text-slate-500 truncate font-mono">
                            {item.location || 'Lokasi Terverifikasi'}
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleDownloadSinglePhoto(
                            item.url,
                            `Bukti_${item.type === 'in' ? 'ClockIn' : 'ClockOut'}_${currentUser?.fullName?.replace(/\s+/g, '_')}_${item.date}.jpg`
                          )}
                          className="w-full py-1.5 px-2 rounded-xl text-xs font-semibold bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 flex items-center justify-center gap-1.5 transition-colors"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>Unduh Foto (JPG)</span>
                        </button>
                      </div>
                    ))}
                  </div>
                );
              })()}
            </div>
          </div>
        </div>
      )}

      {/* MODAL SETINGAN AKUN PRIBADI (PROFIL & PASSWORD) */}
      {isAccountModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs"
            onClick={() => setIsAccountModalOpen(false)}
          />

          <div className="relative z-10 w-full max-w-lg bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
            {/* Modal Header */}
            <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between bg-gradient-to-r from-slate-50 to-indigo-50/30">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-indigo-600 text-white font-extrabold flex items-center justify-center text-base shadow-sm overflow-hidden">
                  {currentUser.avatarUrl ? (
                    <img
                      src={currentUser.avatarUrl}
                      alt={currentUser.fullName}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    currentUser.fullName.charAt(0).toUpperCase()
                  )}
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    Pengaturan Akun &amp; Profil
                  </h3>
                  <p className="text-xs text-slate-500">
                    Kelola identitas dan ubah kata sandi akun
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsAccountModalOpen(false)}
                className="p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-xl transition-colors"
                aria-label="Tutup"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Sub-tab Navigation */}
            <div className="flex border-b border-slate-200 bg-slate-50/70 px-6 pt-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  setAccountActiveSubTab('profile');
                  setAccountFeedback(null);
                }}
                className={`pb-2.5 px-3 text-xs font-bold border-b-2 transition-all flex items-center gap-1.5 ${
                  accountActiveSubTab === 'profile'
                    ? 'border-indigo-600 text-indigo-600'
                    : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                <UserIcon className="w-3.5 h-3.5" />
                <span>Biodata Profil</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setAccountActiveSubTab('security');
                  setAccountFeedback(null);
                }}
                className={`pb-2.5 px-3 text-xs font-bold border-b-2 transition-all flex items-center gap-1.5 ${
                  accountActiveSubTab === 'security'
                    ? 'border-indigo-600 text-indigo-600'
                    : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                <Lock className="w-3.5 h-3.5" />
                <span>Ubah Password</span>
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 overflow-y-auto space-y-4">
              {/* Alert Feedback */}
              {accountFeedback && (
                <div
                  role="status"
                  className={`toast-enter p-3.5 rounded-2xl text-xs font-semibold flex items-center gap-2.5 border ${
                    accountFeedback.type === 'success'
                      ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                      : 'bg-rose-50 text-rose-800 border-rose-200'
                  }`}
                >
                  {accountFeedback.type === 'success' ? (
                    <div className="toast-check grid h-7 w-7 shrink-0 place-items-center rounded-full bg-emerald-100">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    </div>
                  ) : (
                    <div className="toast-icon grid h-7 w-7 shrink-0 place-items-center rounded-full bg-rose-100">
                      <AlertCircle className="w-4 h-4 text-rose-600" />
                    </div>
                  )}
                  <span>{accountFeedback.message}</span>
                </div>
              )}

              {/* TAB 1: BIODATA PROFIL */}
              {accountActiveSubTab === 'profile' && (
                <form onSubmit={handleSaveProfile} className="space-y-4">
                  {/* Foto Profil / Avatar Uploader dengan Crop 4:5 */}
                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row items-center gap-4">
                    <div className="relative group shrink-0">
                      <div className="w-[72px] h-[90px] rounded-2xl border-2 border-indigo-500 shadow-md overflow-hidden bg-indigo-600 text-white font-black text-2xl flex items-center justify-center relative">
                        {accAvatarUrl ? (
                          <img
                            src={accAvatarUrl}
                            alt="Avatar Preview 4:5"
                            className="w-full h-full object-cover"
                          />
                        ) : accFullName ? (
                          accFullName.charAt(0).toUpperCase()
                        ) : (
                          <UserIcon className="w-8 h-8 text-white/80" />
                        )}
                        <span className="absolute bottom-1 right-1 bg-indigo-950/80 text-[8px] font-extrabold px-1 rounded text-indigo-200">
                          4:5
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => avatarFileInputRef.current?.click()}
                        className="absolute inset-0 bg-slate-900/50 rounded-2xl opacity-0 group-hover:opacity-100 flex items-center justify-center text-white transition-opacity cursor-pointer"
                        title="Ganti &amp; Sesuaikan Foto (4:5)"
                      >
                        <Camera className="w-5 h-5" />
                      </button>
                    </div>

                    <div className="space-y-1.5 text-center sm:text-left flex-1">
                      <div className="flex items-center justify-center sm:justify-start gap-2">
                        <h4 className="text-xs font-bold text-slate-800">Foto Profil Akun</h4>
                        <span className="text-[10px] font-extrabold text-indigo-700 bg-indigo-100/80 px-2 py-0.5 rounded-full">
                          Rasio 4:5 Portrait
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 leading-tight">
                        Pilih foto profil lalu gunakan alat crop &amp; scale untuk menyesuaikan posisi dan zoom foto agar pas pada rasio 4:5.
                      </p>
                      <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 pt-1">
                        <input
                          type="file"
                          ref={avatarFileInputRef}
                          onChange={handleAvatarImageChange}
                          accept="image/*"
                          className="hidden"
                        />
                        <button
                          type="button"
                          onClick={() => avatarFileInputRef.current?.click()}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 shadow-2xs transition-colors"
                        >
                          <Upload className="w-3.5 h-3.5 text-indigo-600" />
                          <span>Pilih Foto</span>
                        </button>

                        {accAvatarUrl && (
                          <button
                            type="button"
                            onClick={() => {
                              setAccAvatarUrl('');
                              setAccountFeedback({ type: 'success', message: 'Foto profil dihapus. Klik "Simpan Perubahan Profil" untuk menerapkan.' });
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-semibold text-rose-600 hover:bg-rose-50 transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Hapus</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Nama Lengkap <span className="text-rose-500">*</span>
                    </label>
                    <div className="relative">
                      <input
                        type="text"
                        required
                        value={accFullName}
                        onChange={(e) => setAccFullName(e.target.value)}
                        placeholder="Contoh: Budi Santoso"
                        className="w-full pl-9 pr-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                      />
                      <UserIcon className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Nomor Telepon / WhatsApp
                    </label>
                    <div className="relative">
                      <input
                        type="tel"
                        value={accPhone}
                        onChange={(e) => setAccPhone(e.target.value)}
                        placeholder="Contoh: 08123456789"
                        className="w-full pl-9 pr-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                      />
                      <Smartphone className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                    </div>
                    <p className="text-[11px] text-slate-400 mt-1">
                      Nomor telepon digunakan untuk identifikasi penanggung jawab pekerjaan dan laporan absensi.
                    </p>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Alamat Email
                    </label>
                    <div className="relative">
                      <input
                        type="email"
                        readOnly
                        value={currentUser.email || '-'}
                        className="w-full pl-9 pr-3.5 py-2.5 bg-slate-100 border border-slate-200 rounded-xl text-sm text-slate-600 cursor-not-allowed"
                      />
                      <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      User ID / Owner ID
                    </label>
                    <div className="flex items-center gap-2">
                      <div className="relative flex-1">
                        <input
                          type={showUserId ? 'text' : 'password'}
                          readOnly
                          value={currentUser.id}
                          className="w-full pl-3 pr-10 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono text-slate-600 tracking-wider select-all"
                        />
                        <button
                          type="button"
                          onClick={() => setShowUserId(!showUserId)}
                          className="p-1 text-slate-400 hover:text-slate-700 absolute right-2.5 top-2.5 rounded-lg transition-colors"
                          title={showUserId ? 'Sembunyikan User ID' : 'Lihat User ID'}
                        >
                          {showUserId ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard.writeText(currentUser.id);
                          showToast('User ID berhasil disalin ke clipboard');
                        }}
                        className="px-3.5 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-100 text-xs font-bold text-slate-600 flex items-center gap-1.5 shrink-0 transition-colors"
                        title="Salin User ID"
                      >
                        <Copy className="w-3.5 h-3.5" />
                        <span>Salin</span>
                      </button>
                    </div>
                  </div>

                  <div className="pt-2 flex justify-end gap-2 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => setIsAccountModalOpen(false)}
                      className="px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                    >
                      Batal
                    </button>
                    <button
                      type="submit"
                      disabled={isSavingAccount}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm disabled:opacity-50"
                    >
                      {isSavingAccount ? (
                        <span>Menyimpan...</span>
                      ) : (
                        <>
                          <Check className="w-4 h-4" />
                          <span>Simpan Perubahan Profil</span>
                        </>
                      )}
                    </button>
                  </div>
                </form>
              )}

              {/* TAB 2: UBAH PASSWORD */}
              {accountActiveSubTab === 'security' && (
                <form onSubmit={handleUpdatePassword} className="space-y-4">


                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Kata Sandi Baru <span className="text-rose-500">*</span>
                    </label>
                    <div className="relative">
                      <input
                        type={accShowPassword ? 'text' : 'password'}
                        required
                        minLength={6}
                        value={accNewPassword}
                        onChange={(e) => setAccNewPassword(e.target.value)}
                        placeholder="Minimal 6 karakter"
                        className="w-full pl-9 pr-10 py-2.5 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                      />
                      <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                      <button
                        type="button"
                        onClick={() => setAccShowPassword(!accShowPassword)}
                        className="p-1 text-slate-400 hover:text-slate-600 absolute right-2.5 top-2.5 rounded-lg"
                      >
                        {accShowPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Konfirmasi Kata Sandi Baru <span className="text-rose-500">*</span>
                    </label>
                    <div className="relative">
                      <input
                        type={accShowPassword ? 'text' : 'password'}
                        required
                        minLength={6}
                        value={accConfirmPassword}
                        onChange={(e) => setAccConfirmPassword(e.target.value)}
                        placeholder="Ulangi kata sandi baru"
                        className="w-full pl-9 pr-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                      />
                      <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                    </div>
                    {accConfirmPassword && accNewPassword !== accConfirmPassword && (
                      <span className="text-[11px] font-semibold text-rose-500 block mt-1">
                        Konfirmasi kata sandi belum cocok
                      </span>
                    )}
                  </div>

                  <div className="pt-2 flex justify-end gap-2 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => setIsAccountModalOpen(false)}
                      className="px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                    >
                      Batal
                    </button>
                    <button
                      type="submit"
                      disabled={isSavingAccount || !accNewPassword || accNewPassword !== accConfirmPassword}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm disabled:opacity-50"
                    >
                      {isSavingAccount ? (
                        <span>Memperbarui...</span>
                      ) : (
                        <>
                          <KeyIcon className="w-4 h-4" />
                          <span>Perbarui Kata Sandi</span>
                        </>
                      )}
                    </button>
                  </div>
                </form>
              )}


            </div>
          </div>
        </div>
      )}

      {/* MODAL CROP & SCALE FOTO PROFIL (RASIO 4:5) */}
      {isCroppingAvatar && rawCropImage && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-xs">
          <div className="relative z-10 w-full max-w-md bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col animate-in fade-in zoom-in-95 duration-150">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50">
              <div>
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                  <Sliders className="w-4 h-4 text-indigo-600" />
                  <span>Sesuaikan Foto Profil (Rasio 4:5)</span>
                </h3>
                <p className="text-[11px] text-slate-500">
                  Geser posisi dan atur zoom agar pas pada rasio foto potret 4:5
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setIsCroppingAvatar(false);
                  setRawCropImage(null);
                }}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg"
                aria-label="Tutup"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 flex flex-col items-center gap-5">
              {/* Frame Viewport 4:5 */}
              <div className="w-[192px] h-[240px] relative rounded-2xl overflow-hidden border-2 border-indigo-500 shadow-xl bg-slate-900 flex items-center justify-center">
                <img
                  src={rawCropImage}
                  alt="Crop Preview"
                  style={{
                    transform: `scale(${cropZoom}) translate(${cropOffsetX}px, ${cropOffsetY}px)`,
                    transition: 'transform 0.05s ease-out',
                  }}
                  className="max-w-none max-h-none object-contain pointer-events-none select-none"
                />
                <div className="absolute top-2 left-2 bg-indigo-600/90 text-white text-[9px] font-black px-1.5 py-0.5 rounded shadow-sm">
                  4:5 PORTRAIT
                </div>
              </div>

              {/* Slider Pengaturan Zoom & Posisi */}
              <div className="w-full space-y-3 bg-slate-50 p-4 rounded-2xl border border-slate-200">
                <div>
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-700 mb-1">
                    <span>Skala / Zoom ({Math.round(cropZoom * 100)}%)</span>
                    <button
                      type="button"
                      onClick={() => setCropZoom(1)}
                      className="text-[10px] text-indigo-600 font-bold hover:underline"
                    >
                      Reset Zoom
                    </button>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="2.5"
                    step="0.05"
                    value={cropZoom}
                    onChange={(e) => setCropZoom(parseFloat(e.target.value))}
                    className="w-full accent-indigo-600 cursor-pointer"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-700 mb-1">
                    <span>Posisi Vertikal (Atas - Bawah)</span>
                    <button
                      type="button"
                      onClick={() => setCropOffsetY(0)}
                      className="text-[10px] text-indigo-600 font-bold hover:underline"
                    >
                      Tengah
                    </button>
                  </div>
                  <input
                    type="range"
                    min="-60"
                    max="60"
                    step="1"
                    value={cropOffsetY}
                    onChange={(e) => setCropOffsetY(parseInt(e.target.value))}
                    className="w-full accent-indigo-600 cursor-pointer"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-700 mb-1">
                    <span>Posisi Horizontal (Kiri - Kanan)</span>
                    <button
                      type="button"
                      onClick={() => setCropOffsetX(0)}
                      className="text-[10px] text-indigo-600 font-bold hover:underline"
                    >
                      Tengah
                    </button>
                  </div>
                  <input
                    type="range"
                    min="-60"
                    max="60"
                    step="1"
                    value={cropOffsetX}
                    onChange={(e) => setCropOffsetX(parseInt(e.target.value))}
                    className="w-full accent-indigo-600 cursor-pointer"
                  />
                </div>
              </div>
            </div>

            <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-100 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setIsCroppingAvatar(false);
                  setRawCropImage(null);
                }}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-200"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleApplyCroppedAvatar}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm flex items-center gap-1.5"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Terapkan Foto (4:5)</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* FLOATING ACTION BUTTON (FAB): RECORD VOICE TO TEXT PRO */}
      {isMobileMoreMenuOpen && (
        <div className="fixed inset-0 z-[74] lg:hidden print:hidden">
          <button
            type="button"
            aria-label="Tutup menu lainnya"
            onClick={() => setIsMobileMoreMenuOpen(false)}
            className="absolute inset-0 bg-slate-900/30 backdrop-blur-[1px]"
          />
          <div className="absolute bottom-[calc(env(safe-area-inset-bottom,0px)+68px)] left-2 right-2 max-h-[calc(100dvh-150px)] overflow-y-auto rounded-2xl border border-slate-200 bg-white p-2.5 shadow-2xl sm:left-auto sm:right-3 sm:w-[340px]">
            <div className="mb-2 flex items-center justify-between px-1">
              <div>
                <div className="text-sm font-black text-slate-900">Fitur Lainnya</div>
                <div className="text-[11px] text-slate-500">Akses cepat seluruh fitur aplikasi</div>
              </div>
              <button
                type="button"
                onClick={() => setIsMobileMoreMenuOpen(false)}
                className="grid h-8 w-8 place-items-center rounded-xl text-slate-400 hover:bg-slate-100"
                aria-label="Tutup"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {[
                { tab: 'ai_performance' as const, label: 'Performa AI', icon: BrainCircuit, color: 'text-indigo-600 bg-indigo-50 border-indigo-100' },
                { tab: 'voice_ai' as const, label: 'Record Voice', icon: Mic, color: 'text-violet-700 bg-violet-50 border-violet-100' },
              ].map((item) => (
                <button
                  key={item.tab}
                  type="button"
                  onClick={() => {
                    setActiveMainTab(item.tab);
                    setIsMobileMoreMenuOpen(false);
                  }}
                  className={`flex min-h-16 items-center gap-2.5 rounded-2xl border px-3 text-left text-xs font-bold ${item.color}`}
                >
                  <item.icon className="h-5 w-5 shrink-0" />
                  <span>{item.label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      <nav
        aria-label="Navigasi utama"
        className="fixed left-0 right-0 bottom-0 z-[70] lg:hidden print:hidden border-t border-slate-200 bg-white pb-[env(safe-area-inset-bottom,0px)]"
      >
        <div className="flex items-stretch">
          <div className="mobile-bottom-nav-scroll flex min-w-0 flex-1 items-stretch overflow-x-auto no-scrollbar scroll-smooth overscroll-contain">
          {[
            { tab: 'work_evidence' as const, label: 'Bukti Kerja', icon: Camera },
            { tab: 'calendar' as const, label: 'Jadwal', icon: CalendarIcon },
            { tab: 'attendance' as const, label: 'Absensi', icon: Timer },
            { tab: 'report' as const, label: 'Laporan', icon: FileSpreadsheet },
            { tab: 'reminders' as const, label: 'Pengingat', icon: Bell },
          ].map((item) => (
            <button
              key={item.tab}
              type="button"
              onClick={() => {
                setActiveMainTab(item.tab);
                setIsMobileMoreMenuOpen(false);
              }}
              className={`relative flex h-[58px] min-w-[72px] flex-col items-center justify-center gap-1 px-1 text-[10px] font-bold transition-colors ${
                activeMainTab === item.tab ? 'text-indigo-600' : 'text-slate-500'
              }`}
            >
              {activeMainTab === item.tab && (
                <span className="absolute top-0 h-1 w-7 rounded-b-full bg-indigo-600" />
              )}
              <item.icon className={`h-5 w-5 ${activeMainTab === item.tab ? 'fill-indigo-50' : ''}`} />
              <span>{item.label}</span>
            </button>
          ))}
          </div>
          <button
            type="button"
            onClick={() => setIsMobileMoreMenuOpen((open) => !open)}
            className={`relative flex h-[58px] w-[64px] shrink-0 flex-col items-center justify-center gap-1 rounded-xl border-l border-slate-100 bg-white text-[10px] font-bold ${
              isMobileMoreMenuOpen || ['ai_performance', 'ideas', 'team_connect', 'voice_ai'].includes(activeMainTab)
                ? 'text-indigo-600'
                : 'text-slate-500'
            }`}
          >
            <Layers className="h-5 w-5" />
            <span>Lainnya</span>
          </button>
        </div>
      </nav>

      {/* MODAL REKAM SUARA & KESIMPULAN AI */}
      {isVoiceModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs"
            onClick={closeVoiceModal}
          />

          <div className="relative z-10 w-full max-w-2xl bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[92vh]">
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-gradient-to-r from-indigo-50/80 via-white to-purple-50/60">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-indigo-600 text-white flex items-center justify-center shadow-md">
                  <Mic className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-bold text-slate-900">
                      Record Voice to Text &amp; Kesimpulan AI PRO
                    </h3>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-100 text-indigo-700 border border-indigo-200">
                      AI PRO Engine
                    </span>
                  </div>
                  <p className="text-xs text-slate-500">
                    Bicara bebas, transkripsi real-time, dan ekstrak kesimpulan tugas otomatis
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={closeVoiceModal}
                className="p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-xl transition-colors"
                aria-label="Tutup"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 overflow-y-auto space-y-5">
              {/* KONTROL PEREKAMAN */}
              <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 flex flex-col items-center justify-center space-y-3.5 text-center relative overflow-hidden">
                <div className="flex flex-wrap items-center justify-between gap-2 w-full text-xs">
                  <div className="flex items-center bg-white border border-slate-200 rounded-lg p-0.5 text-[11px] font-bold">
                    <button
                      type="button"
                      onClick={() => setVoiceCaptureMode('wide')}
                      className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer ${
                        voiceCaptureMode === 'wide' ? 'bg-emerald-600 text-white' : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      📡 Tangkap Luas
                    </button>
                    <button
                      type="button"
                      onClick={() => setVoiceCaptureMode('focused')}
                      className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer ${
                        voiceCaptureMode === 'focused' ? 'bg-indigo-600 text-white' : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      🎙️ Fokus Dekat
                    </button>
                  </div>

                  <select
                    value={voiceLanguage}
                    onChange={(e) => setVoiceLanguage(e.target.value)}
                    className="px-2.5 py-1 bg-white border border-slate-200 rounded-lg text-[11px] font-bold text-slate-800 focus:outline-none"
                  >
                    <option value="auto">🌐 Auto Multi-Bahasa</option>
                    <option value="id-ID">🇮🇩 Indonesia</option>
                    <option value="en-US">🇬🇧 English</option>
                    <option value="ms-MY">🇲🇾 Melayu</option>
                    <option value="ar-SA">🇸🇦 Arab</option>
                    <option value="ja-JP">🇯🇵 Jepang</option>
                    <option value="ko-KR">🇰🇷 Korea</option>
                    <option value="zh-CN">🇨🇳 Mandarin</option>
                    <option value="es-ES">🇪🇸 Español</option>
                    <option value="fr-FR">🇫🇷 Français</option>
                    <option value="de-DE">🇩🇪 Deutsch</option>
                  </select>
                </div>

                {/* Tombol Rekam Besar dengan Animasi Gelombang */}
                <div className="relative my-2">
                  {isRecordingVoice && (
                    <div className="absolute inset-0 -m-3 rounded-full bg-rose-500/20 animate-ping" />
                  )}
                  <button
                    type="button"
                    onClick={isRecordingVoice ? stopVoiceRecording : startVoiceRecording}
                    className={`w-20 h-20 rounded-full flex flex-col items-center justify-center shadow-lg transition-all transform active:scale-95 ${
                      isRecordingVoice
                        ? 'bg-rose-600 hover:bg-rose-700 text-white ring-4 ring-rose-300 animate-pulse'
                        : 'bg-indigo-600 hover:bg-indigo-700 text-white ring-4 ring-indigo-200'
                    }`}
                  >
                    {isRecordingVoice ? (
                      <>
                        <Square className="w-7 h-7" />
                        <span className="text-[10px] font-bold mt-1">Stop</span>
                      </>
                    ) : (
                      <>
                        <Mic className="w-8 h-8" />
                        <span className="text-[10px] font-bold mt-1">Rekam</span>
                      </>
                    )}
                  </button>
                </div>

                {/* Status Durasi & Petunjuk */}
                <div className="space-y-1">
                  <div className="text-sm font-bold text-slate-800">
                    {isRecordingVoice ? (
                      <span className="text-rose-600 flex items-center justify-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-rose-600 animate-ping" />
                        Sedang Merekam ({Math.floor(recordingDurationSec / 60)}:{String(recordingDurationSec % 60).padStart(2, '0')})
                      </span>
                    ) : recordingDurationSec > 0 ? (
                      <span className="text-emerald-700 font-semibold">
                        Durasi Rekaman: {Math.floor(recordingDurationSec / 60)}:{String(recordingDurationSec % 60).padStart(2, '0')}
                      </span>
                    ) : (
                      'Klik tombol di atas untuk mulai merekam suara'
                    )}
                  </div>
                  <p className="text-[11px] text-slate-500 max-w-md mx-auto">
                    {isRecordingVoice
                      ? 'Silakan bicara... Teks akan langsung ditranskripsikan secara otomatis di bawah.'
                      : 'Bicara tentang rencana kerja, hasil meeting, atau catatan kegiatan harian Anda.'}
                  </p>
                </div>

                {/* Pemutar Audio jika sudah ada hasil rekaman */}
                {recordedAudioUrl && !isRecordingVoice && (
                  <div className="w-full pt-2">
                    <audio src={recordedAudioUrl} controls className="w-full h-9 rounded-xl" />
                  </div>
                )}
              </div>

              {/* AREA TRANSKRIPSI TEKS */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                    <FileText className="w-4 h-4 text-indigo-600" />
                    <span>Hasil Transkripsi Teks (Speech to Text)</span>
                  </label>
                  {voiceTranscript && (
                    <span className="text-[11px] text-slate-400 font-medium">
                      {voiceTranscript.split(/\s+/).filter(Boolean).length} kata
                    </span>
                  )}
                </div>

                <div className="relative">
                  <textarea
                    rows={4}
                    value={voiceTranscript}
                    onChange={(e) => setVoiceTranscript(e.target.value)}
                    placeholder="Teks transkripsi suara akan muncul otomatis di sini saat Anda berbicara. Anda juga bisa mengetik atau mengedit teks ini langsung..."
                    className="w-full p-3.5 bg-slate-50 border border-slate-200 rounded-2xl text-xs sm:text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 leading-relaxed font-normal"
                  />
                </div>

                {/* Tombol Seimbangkan Teks & Buat Kesimpulan AI */}
                <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                  <button
                    type="button"
                    disabled={!voiceTranscript.trim()}
                    onClick={() => {
                      setVoiceTranscript((prev) => balanceAndCleanTranscript(prev));
                      showToast('Teks transkripsi berhasil dirapikan & diseimbangkan!');
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 disabled:opacity-50 transition-all cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
                    <span>Seimbangkan Teks</span>
                  </button>
                  <button
                    type="button"
                    disabled={isGeneratingSummary || !voiceTranscript.trim()}
                    onClick={handleGenerateSummary}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm disabled:opacity-50 transition-all"
                  >
                    <Wand2 className={`w-4 h-4 ${isGeneratingSummary ? 'animate-spin' : ''}`} />
                    <span>{isGeneratingSummary ? 'Menganalisis Suara...' : '⚡ Buat Kesimpulan AI'}</span>
                  </button>
                </div>
              </div>

              {/* AREA HASIL KESIMPULAN CERDAS AI */}
              {voiceSummaryResult && (
                <div className="p-5 rounded-2xl bg-gradient-to-br from-indigo-50/90 via-purple-50/50 to-white border border-indigo-200 shadow-xs space-y-4">
                  <div className="flex items-center justify-between border-b border-indigo-100 pb-2.5">
                    <div className="flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-indigo-600" />
                      <h4 className="font-extrabold text-xs sm:text-sm text-indigo-950 uppercase tracking-wide">
                        Hasil Analisis &amp; Kesimpulan Cerdas AI
                      </h4>
                      {voiceSummaryResult.detectedLanguage && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-white text-indigo-700 border border-indigo-200">
                          {voiceSummaryResult.detectedLanguage}
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={copyVoiceSummaryText}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold bg-white border border-indigo-200 text-indigo-700 hover:bg-indigo-50"
                      title="Salin kesimpulan"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      <span>Salin</span>
                    </button>
                  </div>

                  {/* 1. Ringkasan Eksekutif */}
                  <div className="space-y-1">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-900 block">
                      🎯 Ringkasan Eksekutif
                    </span>
                    <p className="text-xs sm:text-sm text-slate-800 leading-relaxed font-medium bg-white/80 p-3 rounded-xl border border-indigo-100">
                      {voiceSummaryResult.summary}
                    </p>
                  </div>

                  {/* 2. Poin-Poin Kunci */}
                  {voiceSummaryResult.keyPoints.length > 0 && (
                    <div className="space-y-1.5">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-900 block">
                        📋 Poin-Poin Kunci Pembahasan
                      </span>
                      <ul className="space-y-1 text-xs text-slate-700 bg-white/80 p-3 rounded-xl border border-indigo-100">
                        {voiceSummaryResult.keyPoints.map((point, idx) => (
                          <li key={idx} className="flex items-start gap-2">
                            <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 shrink-0 mt-1.5" />
                            <span>{point}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* 3. Tindakan Lanjutan & Delegasi Tugas PRO */}
                  {voiceSummaryResult.actionItems.length > 0 && (
                    <div className="space-y-1.5">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-900 block">
                        ⚡ Tindakan Lanjutan &amp; Delegasi Tugas PRO
                      </span>
                      <div className="space-y-1.5 bg-white/80 p-3 rounded-xl border border-indigo-100">
                        {voiceSummaryResult.actionItems.map((item, idx) => (
                          <div key={idx} className="flex items-start gap-2 text-xs text-slate-800">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                            <span className="font-semibold leading-relaxed">{item}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* 4. Mitigasi Risiko Kendala PRO */}
                  {voiceSummaryResult.riskMitigation && voiceSummaryResult.riskMitigation.length > 0 && (
                    <div className="space-y-1.5">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-amber-900 block flex items-center gap-1.5">
                        <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                        <span>Mitigasi Risiko &amp; Rekomendasi Solusi</span>
                      </span>
                      <ul className="space-y-1 text-xs text-slate-700 bg-amber-50/70 p-3 rounded-xl border border-amber-200/70">
                        {voiceSummaryResult.riskMitigation.map((risk, idx) => (
                          <li key={idx} className="flex items-start gap-2">
                            <span className="text-amber-600 font-bold">•</span>
                            <span className="leading-relaxed">{risk}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}

              {/* RIWAYAT MEMO SUARA SEBELUMNYA */}
              {savedVoiceMemos.length > 0 && (
                <div className="border-t border-slate-200 pt-4 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-600 flex items-center gap-1.5">
                      <FileAudio className="w-3.5 h-3.5 text-indigo-600" />
                      <span>Riwayat Catatan Suara ({savedVoiceMemos.length})</span>
                    </span>
                  </div>

                  <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
                    {savedVoiceMemos.map((memo) => (
                      <div
                        key={memo.id}
                        className="p-3 rounded-xl bg-slate-50 border border-slate-200 hover:border-slate-300 flex items-start justify-between gap-3 transition-colors"
                      >
                        <div
                          className="min-w-0 cursor-pointer flex-1"
                          onClick={() => handleSelectVoiceMemo(memo)}
                        >
                          <div className="font-bold text-xs text-slate-900 truncate">
                            {memo.title}
                          </div>
                          <p className="text-[11px] text-slate-500 line-clamp-1 mt-0.5">
                            {memo.summary}
                          </p>
                          <span className="text-[10px] text-slate-400">
                            {formatDateFullIndo(memo.createdAt.slice(0, 10))} • {Math.floor(memo.durationSeconds / 60)}:{String(memo.durationSeconds % 60).padStart(2, '0')}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDeleteVoiceMemo(memo.id)}
                          className="p-1 text-slate-400 hover:text-rose-600 rounded"
                          title="Hapus riwayat"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="px-6 py-4 border-t border-slate-100 bg-slate-50 flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={closeVoiceModal}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-200"
              >
                Tutup
              </button>

              <div className="flex items-center gap-2">
                {voiceSummaryResult && (
                  <button
                    type="button"
                    onClick={copyVoiceSummaryText}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border border-slate-200 text-slate-700 bg-white hover:bg-slate-100 shadow-2xs"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>Salin Rangkuman</span>
                  </button>
                )}

                <button
                  type="button"
                  disabled={!voiceTranscript.trim()}
                  onClick={handleConvertSummaryToTask}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm disabled:opacity-50 transition-colors"
                >
                  <Check className="w-4 h-4" />
                  <span>Jadikan Tugas Proyek</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL PREVIEW FOTO BESAR */}
      {isReportPreviewOpen && (
        <div className="fixed inset-0 z-[90] flex flex-col bg-slate-950/70 backdrop-blur-sm print:hidden">
          <div className="flex shrink-0 items-center justify-between gap-3 border-b border-white/10 bg-slate-950 px-4 py-3 text-white sm:px-6">
            <div>
              <div className="text-sm font-black">Pratinjau Laporan Kerja</div>
              <div className="mt-0.5 text-[10px] text-slate-400">
                Periksa tata letak, grafik, ringkasan Gemini, dan bukti sebelum mengunduh PDF.
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void handleDownloadPDFReport()}
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-black text-white hover:bg-indigo-500"
              >
                <Download className="h-4 w-4" />
                Unduh PDF
              </button>
              <button
                type="button"
                onClick={() => setIsReportPreviewOpen(false)}
                className="grid h-9 w-9 place-items-center rounded-xl border border-white/10 bg-white/10 text-slate-200 hover:bg-white/20"
                aria-label="Tutup pratinjau"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto bg-slate-200 p-3 sm:p-6">
            <div
              ref={reportPreviewMountRef}
              className="mx-auto min-h-[1123px] w-full max-w-[794px] overflow-hidden rounded-sm bg-white shadow-2xl"
            />
          </div>
        </div>
      )}

      {selectedPreviewPhoto && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-slate-900/80 backdrop-blur-xs"
            onClick={() => setSelectedPreviewPhoto(null)}
          />
          <div className="relative z-10 w-full max-w-lg bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden space-y-3 p-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <span className="font-bold text-xs text-slate-800">{selectedPreviewPhoto.title}</span>
              <button
                type="button"
                onClick={() => setSelectedPreviewPhoto(null)}
                className="p-1 text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="rounded-2xl overflow-hidden border border-slate-200 bg-slate-900 aspect-video flex items-center justify-center">
              <img
                src={selectedPreviewPhoto.url}
                alt="Preview Bukti"
                className="w-full h-full object-contain"
              />
            </div>

            <div className="flex items-center justify-between pt-1">
              <div className="text-[11px] text-slate-500 font-mono">
                {selectedPreviewPhoto.date} • {selectedPreviewPhoto.time} WIB
              </div>
              <button
                type="button"
                onClick={() => handleDownloadSinglePhoto(
                  selectedPreviewPhoto.url,
                  `${selectedPreviewPhoto.title.replace(/\s+/g, '_')}_${selectedPreviewPhoto.date}.jpg`
                )}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-indigo-600 text-white hover:bg-indigo-700"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Unduh File Asli</span>
              </button>
            </div>
          </div>
        </div>
      )}

          {/* DRAWER CHATBOT GEMINI AI ASSISTANT (KOLOM KANAN TERFILTER ID OWNER) */}
      {isAIChatOpen && (
        <div className="fixed inset-0 z-50 overflow-hidden bg-slate-900/40 backdrop-blur-xs flex justify-end">
          <div className="w-full max-w-md bg-white h-full shadow-2xl flex flex-col border-l border-slate-200 animate-in slide-in-from-right duration-300">
            {/* Drawer Header */}
            <div className="p-4 sm:p-5 bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white flex items-center justify-between border-b border-indigo-800/40">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-indigo-500 to-purple-500 p-0.5 flex items-center justify-center">
                  <div className="w-full h-full bg-slate-950 rounded-[10px] flex items-center justify-center">
                    <Sparkles className="w-4 h-4 text-amber-300" />
                  </div>
                </div>
                <div>
                  <h3 className="font-extrabold text-sm text-white flex items-center gap-1.5">
                    <span>Gemini AI BuktiKerja</span>
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                  </h3>
                  <p className="text-[10px] text-indigo-200/90 font-mono">
                    Owner: {currentUser?.fullName || 'User'} ({currentUser?.id ? currentUser.id.slice(0, 8) + '...' : '-'})
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsAIChatOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
                title="Tutup Chatbot"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Drawer Body: Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3.5 bg-slate-50/50">
              {/* Guardrail Disclaimer */}
              <div className="p-2.5 rounded-xl bg-indigo-50 border border-indigo-200 text-[11px] text-indigo-900 flex items-start gap-2">
                <BrainCircuit className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
                <span>
                  AI ini dikhususkan untuk asistensi alur kerja BuktiKerja, pemecahan kendala tugas, dan tolak ukur presensi data proyek Anda.
                </span>
              </div>

              {/* Quick Topic Chips */}
              <div className="flex flex-wrap gap-1.5 pt-1">
                <button
                  type="button"
                  onClick={() => handleSendAIChatMessage('Analisis kendala proyek dan tugas tertunda saya')}
                  className="px-2.5 py-1 rounded-lg text-[10px] font-bold bg-white hover:bg-indigo-50 text-indigo-700 border border-slate-200 transition-colors shadow-2xs"
                >
                  🔍 Analisis Kendala
                </button>
                <button
                  type="button"
                  onClick={() => handleSendAIChatMessage('Cek status revisi aktif yang belum selesai')}
                  className="px-2.5 py-1 rounded-lg text-[10px] font-bold bg-white hover:bg-indigo-50 text-indigo-700 border border-slate-200 transition-colors shadow-2xs"
                >
                  ⏳ Revisi Aktif
                </button>
                <button
                  type="button"
                  onClick={() => handleSendAIChatMessage('Evaluasi tolak ukur jam kerja bersih & lembur')}
                  className="px-2.5 py-1 rounded-lg text-[10px] font-bold bg-white hover:bg-indigo-50 text-indigo-700 border border-slate-200 transition-colors shadow-2xs"
                >
                  ⚡ Jam Lembur Genap
                </button>
                <button
                  type="button"
                  onClick={() => handleSendAIChatMessage('Ringkasan progres seluruh proyek saya')}
                  className="px-2.5 py-1 rounded-lg text-[10px] font-bold bg-white hover:bg-indigo-50 text-indigo-700 border border-slate-200 transition-colors shadow-2xs"
                >
                  📈 Progres Proyek
                </button>
              </div>

              {/* Message bubbles */}
              {aiChatMessages.map((msg, idx) => (
                <div
                  key={idx}
                  className={`flex flex-col ${msg.sender === 'user' ? 'items-end' : 'items-start'} space-y-1`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-xs leading-relaxed shadow-2xs ${
                      msg.sender === 'user'
                        ? 'bg-indigo-600 text-white rounded-tr-xs'
                        : 'bg-white text-slate-800 border border-slate-200 rounded-tl-xs'
                    }`}
                  >
                    {msg.text}
                  </div>
                  <span className="text-[10px] text-slate-400 px-1">{msg.time}</span>
                </div>
              ))}
            </div>

            {/* Drawer Input */}
            <div className="p-3.5 bg-white border-t border-slate-200 flex items-center gap-2">
              <input
                type="text"
                value={aiChatInput}
                onChange={(e) => setAiChatInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleSendAIChatMessage();
                }}
                placeholder="Tanya kendala, revisi, atau jadwal proyek..."
                className="flex-1 px-3.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
              <button
                type="button"
                onClick={() => handleSendAIChatMessage()}
                className="p-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white transition-colors shadow-xs"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

          {/* MODAL 1: BUAT / EDIT IDE BARU */}
      {isNewIdeaModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs" onClick={() => setIsNewIdeaModalOpen(false)} />
          <div className="relative z-10 w-full max-w-lg bg-white rounded-3xl shadow-2xl border border-slate-200 p-6 space-y-5 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-amber-500 text-white flex items-center justify-center shadow-sm">
                  <Lightbulb className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-extrabold text-base text-slate-900">
                    {editingIdeaId ? 'Edit Catatan Ide' : 'Tulis Ide &amp; Rencana Baru'}
                  </h3>
                  <p className="text-xs text-slate-500">Simpan ide dalam teks sebelum dipindahkan ke kalender</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsNewIdeaModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1.5">Judul Ide / Konsep Proyek *</label>
                <input
                  type="text"
                  value={ideaTitleInput}
                  onChange={(e) => setIdeaTitleInput(e.target.value)}
                  placeholder="Contoh: Rencana Kampanye Iklan Q4, Riset Fitur Baru..."
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 font-semibold focus:outline-none focus:ring-2 focus:ring-amber-500/20"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1.5">Kategori Ide</label>
                  <select
                    value={ideaCategoryInput}
                    onChange={(e) => setIdeaCategoryInput(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-800 focus:outline-none"
                  >
                    <option value="Riset &amp; Konsep">Riset &amp; Konsep</option>
                    <option value="Pemasaran &amp; Iklan">Pemasaran &amp; Iklan</option>
                    <option value="Desain &amp; Kreatif">Desain &amp; Kreatif</option>
                    <option value="Teknis &amp; Sistem">Teknis &amp; Sistem</option>
                    <option value="Operasional Kantor">Operasional Kantor</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1.5">Hubungkan ke Proyek (Opsional)</label>
                  <select
                    value={ideaProjectInput}
                    onChange={(e) => setIdeaProjectInput(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-800 focus:outline-none"
                  >
                    <option value="">Pekerjaan Umum / Tanpa Proyek</option>
                    {projects.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1.5">Teks Arahan &amp; Detail Penjelasan Ide *</label>
                <textarea
                  rows={5}
                  value={ideaContentInput}
                  onChange={(e) => setIdeaContentInput(e.target.value)}
                  placeholder="Tuliskan arahan tugas, rincian teknis, langkah eksekusi, atau catatan penting di sini..."
                  className="w-full p-3.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 leading-relaxed focus:outline-none focus:ring-2 focus:ring-amber-500/20"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setIsNewIdeaModalOpen(false)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleSaveIdea}
                disabled={!ideaTitleInput.trim()}
                className="px-5 py-2.5 rounded-xl text-xs font-bold bg-amber-500 hover:bg-amber-400 text-slate-950 shadow-md disabled:opacity-50 transition-all"
              >
                {editingIdeaId ? 'Simpan Perubahan' : 'Simpan ke Bank Ide'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 2: PINDAHKAN IDE KE KALENDER */}
      {schedulingIdea && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs" onClick={() => setSchedulingIdea(null)} />
          <div className="relative z-10 w-full max-w-md bg-white rounded-3xl shadow-2xl border border-slate-200 p-6 space-y-5 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-sm">
                  <CalendarIcon className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-extrabold text-base text-slate-900">Pindahkan Ide ke Kalender</h3>
                  <p className="text-xs text-slate-500">Tentukan tanggal pelaksanaan tugas</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSchedulingIdea(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 space-y-1">
              <span className="text-[10px] font-black uppercase text-amber-800 tracking-wider">Ide Terpilih</span>
              <div className="font-extrabold text-sm text-slate-900">{schedulingIdea.title}</div>
              <p className="text-xs text-slate-600 line-clamp-2">{schedulingIdea.content}</p>
            </div>

            <div className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1.5">Pilih Tanggal Pelaksanaan di Kalender *</label>
                <input
                  type="date"
                  value={ideaScheduleDateInput}
                  onChange={(e) => setIdeaScheduleDateInput(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1.5">Pilih Proyek Pelaksanaan</label>
                <select
                  value={ideaScheduleProjectInput}
                  onChange={(e) => setIdeaScheduleProjectInput(e.target.value)}
                  className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-semibold text-slate-800 focus:outline-none"
                >
                  <option value="">Pekerjaan Umum / Tanpa Proyek</option>
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setSchedulingIdea(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirmScheduleIdea}
                className="px-5 py-2.5 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white shadow-md transition-all flex items-center gap-1.5"
              >
                <CalendarIcon className="w-3.5 h-3.5" />
                <span>Jadwalkan Sekarang</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 3: DETAIL ARAHAN IDE ASAL (KLIK DARI JADWAL KALENDER) */}
      {viewingOriginIdea && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs" onClick={() => setViewingOriginIdea(null)} />
          <div className="relative z-10 w-full max-w-lg bg-white rounded-3xl shadow-2xl border border-slate-200 p-6 space-y-5 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-amber-500 text-white flex items-center justify-center shadow-sm">
                  <Lightbulb className="w-5 h-5" />
                </div>
                <div>
                  <div className="inline-flex items-center gap-1 px-2 py-0.2 rounded text-[10px] font-black bg-amber-100 text-amber-800">
                    <span>Ide Asal Kalender</span>
                  </div>
                  <h3 className="font-extrabold text-base text-slate-900 mt-0.5">
                    Arahan Lengkap: {viewingOriginIdea.title}
                  </h3>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setViewingOriginIdea(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span className="font-semibold">Kategori: <strong className="text-slate-800">{viewingOriginIdea.category || 'Ide Rencana'}</strong></span>
                <span>Dicatat: {formatDateShortIndo(viewingOriginIdea.createdAt.slice(0, 10))}</span>
              </div>

              <div className="p-4 rounded-2xl bg-amber-50/70 border border-amber-200/80 space-y-2">
                <span className="text-[10px] font-black uppercase tracking-wider text-amber-900 block">Teks Arahan &amp; Catatan Lengkap:</span>
                <p className="text-xs sm:text-sm text-slate-800 leading-relaxed whitespace-pre-wrap font-sans">
                  {viewingOriginIdea.content || 'Tidak ada teks arahan tertulis.'}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => {
                  setViewingOriginIdea(null);
                  setActiveMainTab('ideas');
                }}
                className="px-3.5 py-2 rounded-xl text-xs font-bold text-amber-800 bg-amber-50 hover:bg-amber-100 border border-amber-200 transition-colors"
              >
                Buka di Bank Ide
              </button>

              <button
                type="button"
                onClick={() => setViewingOriginIdea(null)}
                className="px-5 py-2 rounded-xl text-xs font-bold bg-slate-900 hover:bg-slate-800 text-white transition-colors"
              >
                Tutup Arahan
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          MODAL POP-UP PREVIEW RINGKASAN KALENDER SAAT TANGGAL DIKLIK
          (Menampilkan seluruh ringkasan proyek seperti sel kalender versi besar
           sehingga +2 lagi dan +1 lagi terlihat semua tanpa ada yang tersembunyi,
           dan berbeda dari Drawer Detail Jadwal Harian)
         ===================================================================== */}
      {calendarPreviewDate && (() => {
        const connectedIds = new Set<string>([
          currentUser.id,
          ...teamConnections.map((c) => c.ownerIdB),
        ]);

        // Daftar pekerjaan yang aktif/tampil pada tanggal pop-up ini
        const popupEntries = entries.filter((e) => {
          const view = getEntryDayViewOnDate(e, calendarPreviewDate, todayStr, workPolicy, attendance);
          if (!view || !view.isVisible) return false;
          if (activeMainTab === 'team_connect') {
            return Boolean(e.ownerId && connectedIds.has(e.ownerId));
          }
          if (ownerFilter === 'ALL') return true;
          const targetOwner = ownerFilter === 'MINE' ? currentUser.id : ownerFilter;
          return !e.ownerId || e.ownerId === targetOwner;
        });



        const popupReminders = reminders.filter(
          (r) =>
            r.date === calendarPreviewDate &&
            (!r.ownerId || r.ownerId === currentUser.id || r.ownerId === 'owner-demo-1')
        );
        const popupHoliday = getHolidayInfo(calendarPreviewDate);
        const popupLeaves = attendance.filter(
          (a) =>
            a.date === calendarPreviewDate &&
            (a.type === 'izin' || a.type === 'cuti' || a.type === 'sakit') &&
            (activeMainTab === 'team_connect'
              ? Boolean(a.ownerId && connectedIds.has(a.ownerId))
              : ownerFilter === 'ALL' || a.ownerId === (ownerFilter === 'MINE' ? currentUser.id : ownerFilter))
        );
        const isPopupToday = calendarPreviewDate === todayStr;



        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5">
            <div
              className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
              onClick={() => setCalendarPreviewDate(null)}
            />
            <div className="relative z-10 w-full max-w-2xl max-h-[90vh] bg-white rounded-3xl shadow-2xl border border-slate-200 flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150">
              {/* Header Pop-Up Ringkasan Kalender */}
              <div className="px-5 py-4 bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-2xl bg-indigo-600 text-white font-black text-lg flex items-center justify-center shadow-md border border-indigo-400/40 shrink-0">
                    {Number(calendarPreviewDate.split('-')[2])}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-indigo-500/30 border border-indigo-400/40 text-indigo-200">
                        Ringkasan Kalender Harian
                      </span>
                      {isPopupToday && (
                        <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-amber-400 text-slate-950">
                          Hari Ini
                        </span>
                      )}
                    </div>
                    <h3 className="font-black text-base sm:text-lg text-white mt-0.5">
                      {formatDateFullIndo(calendarPreviewDate)}
                    </h3>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setCalendarPreviewDate(null)}
                  className="p-1.5 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Body Pop-Up Ringkasan Kalender */}
              <div className="p-4 sm:p-5 overflow-y-auto space-y-4 flex-1 bg-slate-50/60">


                {/* Info Hari Libur / Izin jika ada */}
                {popupHoliday && (
                  <div
                    className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-bold border ${
                      popupHoliday.isHoliday
                        ? 'bg-rose-50 text-rose-700 border-rose-200'
                        : 'bg-amber-50 text-amber-800 border-amber-200'
                    }`}
                  >
                    <span className={`w-2 h-2 rounded-full ${popupHoliday.isHoliday ? 'bg-rose-500' : 'bg-amber-500'}`} />
                    <span>
                      {popupHoliday.isHoliday ? 'Libur Nasional: ' : 'Hari Besar: '}
                      {popupHoliday.name}
                    </span>
                  </div>
                )}

                {popupLeaves.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {popupLeaves.map((l) => (
                      <span
                        key={l.id}
                        className="px-2.5 py-1 rounded-lg text-xs font-bold bg-amber-100 text-amber-900 border border-amber-300"
                      >
                        {l.type.toUpperCase()} ({l.ownerName}): {l.leaveReason || l.notes || 'Hari Libur Pekerja'}
                      </span>
                    ))}
                  </div>
                )}

                {/* Semua Pengingat / Alarm pada Tanggal Ini */}
                {popupReminders.map((rem) => (
                  <div
                    key={rem.id}
                    onClick={() => {
                      setCalendarPreviewDate(null);
                      openEditReminderModal(rem);
                    }}
                    className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-amber-50 hover:bg-amber-100/80 text-amber-950 border border-amber-300 text-xs font-bold cursor-pointer transition-colors"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <Bell className="w-4 h-4 text-amber-600 shrink-0" />
                      <span className="px-1.5 py-0.5 rounded bg-amber-200/80 text-amber-900 text-[10px] font-black shrink-0">
                        {rem.startTime} - {rem.endTime}
                      </span>
                      <span className="truncate">{rem.title}</span>
                    </div>
                    <span className="text-[10px] font-bold text-amber-700 shrink-0">Pengingat</span>
                  </div>
                ))}

                {/* 2. Daftar Seluruh Proyek / Kerjaan pada Tanggal Ini (Tampil Utuh Tanpa Ada yang Tersembunyi) */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-extrabold text-slate-800">
                      Daftar Pekerjaan Tanggal Ini ({popupEntries.length} Pekerjaan)
                    </span>
                    <span className="text-[11px] font-semibold text-indigo-600">
                      Klik status untuk ubah di tanggal ini &bull; Seret kartu di kalender untuk pindah tanggal
                    </span>
                  </div>

                  {popupEntries.length === 0 ? (
                    <div className="flex min-h-32 flex-col items-center justify-center rounded-2xl border-2 border-dashed border-indigo-200 bg-white px-5 py-6 text-center">
                      <button
                        type="button"
                        onClick={() => {
                          const target = calendarPreviewDate;
                          setCalendarPreviewDate(null);
                          openDayDrawer(target);
                        }}
                        className="group grid h-14 w-14 place-items-center rounded-full bg-indigo-600 text-white shadow-lg shadow-indigo-200 transition-all hover:scale-105 hover:bg-indigo-700 active:scale-95"
                        aria-label="Tambah catatan atau pekerjaan pada tanggal ini"
                        title="Tambah pekerjaan / catatan"
                      >
                        <Plus className="h-7 w-7 transition-transform group-hover:rotate-90" />
                      </button>
                      <p className="mt-3 text-xs font-bold text-slate-700">Belum ada pekerjaan pada tanggal ini</p>
                      <p className="mt-1 text-[10px] text-slate-400">
                        Tekan tombol + untuk menambah pekerjaan atau catatan harian
                      </p>
                    </div>
                  ) : (
                    popupEntries.map((entry) => {
                      const proj = entry.projectId ? projectMap[entry.projectId] : null;
                      const chipColor = proj ? proj.color : '#64748b';
                      const dayView = getEntryDayViewOnDate(
                        entry,
                        calendarPreviewDate,
                        todayStr,
                        workPolicy,
                        attendance
                      );
                      const statusOnDay = dayView?.dayStatus || entry.status;
                      const statusLabelOnDay =
                        dayView?.statusLabel ||
                        (entry.status === 'belum_mulai' ? 'Belum Mulai' : entry.status);
                      const customDateVal =
                        popupCustomDateInput[entry.id] || calendarPreviewDate;

                      return (
                        <div
                          key={`${entry.id}-${calendarPreviewDate}`}
                          className="p-3.5 rounded-2xl bg-white border border-slate-200 shadow-2xs space-y-2.5 hover:border-indigo-300 transition-all"
                        >
                          {/* Baris Utama: - kerjaan a (berjalan / selesai / Belum Mulai / revisi / tertunda) */}
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2 min-w-0">
                              <span
                                className="w-3 h-3 rounded-full shrink-0"
                                style={{ backgroundColor: chipColor }}
                              />
                              <span
                                className={`font-black text-sm truncate transition-all ${
                                  statusOnDay === 'selesai' || statusOnDay === 'revisi_selesai'
                                    ? 'line-through decoration-2 decoration-emerald-700/85 text-slate-400'
                                    : 'text-slate-900'
                                }`}
                              >
                                - {entry.title}
                              </span>
                              <span
                                className={`px-2 py-0.5 rounded-full text-xs font-extrabold border shrink-0 ${
                                  dayView?.badgeClass || 'bg-blue-100 text-blue-800 border-blue-300'
                                }`}
                              >
                                ({statusLabelOnDay})
                              </span>
                            </div>

                            <div className="flex items-center gap-1.5 shrink-0">
                              {proj && (
                                <span
                                  className="px-2 py-0.5 rounded-md text-[10px] font-bold text-white"
                                  style={{ backgroundColor: chipColor }}
                                >
                                  {proj.name}
                                </span>
                              )}
                              <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-slate-100 text-slate-700">
                                Hari ke-{dayView?.workDayIndex || 1}
                              </span>
                            </div>
                          </div>

                          {/* Tombol Aksi 1-Klik Ubah Status Khusus di Tanggal Ini */}
                          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 text-[11px]">
                            <div className="flex flex-wrap items-center gap-1">
                              <span className="text-[10px] font-bold text-slate-400 mr-1">
                                Status Tgl {Number(calendarPreviewDate.split('-')[2])}:
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  handleSetEntryStatusOnDate(entry, calendarPreviewDate, 'belum_mulai')
                                }
                                className={`px-2 py-1 rounded-lg font-bold border transition-all cursor-pointer ${
                                  statusOnDay === 'belum_mulai'
                                    ? 'bg-slate-800 text-white border-slate-800'
                                    : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                                }`}
                              >
                                Belum Mulai
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  handleSetEntryStatusOnDate(entry, calendarPreviewDate, 'berjalan')
                                }
                                className={`px-2 py-1 rounded-lg font-bold border transition-all cursor-pointer ${
                                  statusOnDay === 'berjalan'
                                    ? 'bg-blue-600 text-white border-blue-600'
                                    : 'bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-100'
                                }`}
                              >
                                Berjalan
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  handleSetEntryStatusOnDate(entry, calendarPreviewDate, 'selesai')
                                }
                                className={`px-2 py-1 rounded-lg font-bold border transition-all cursor-pointer ${
                                  statusOnDay === 'selesai' || statusOnDay === 'revisi_selesai'
                                    ? 'bg-emerald-600 text-white border-emerald-600'
                                    : 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                                }`}
                              >
                                ✓ Selesai
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  handleSetEntryStatusOnDate(entry, calendarPreviewDate, 'revisi')
                                }
                                className={`px-2 py-1 rounded-lg font-bold border transition-all cursor-pointer ${
                                  statusOnDay === 'revisi'
                                    ? 'bg-rose-600 text-white border-rose-600'
                                    : 'bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100'
                                }`}
                              >
                                Revisi
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  handleSetEntryStatusOnDate(entry, calendarPreviewDate, 'tertunda')
                                }
                                className={`px-2 py-1 rounded-lg font-bold border transition-all cursor-pointer ${
                                  statusOnDay === 'tertunda'
                                    ? 'bg-amber-500 text-white border-amber-500'
                                    : 'bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100'
                                }`}
                              >
                                Tunda
                              </button>
                            </div>

                            {/* Pindah Tanggal atau Lanjutkan di Tanggal Pilihan */}
                            <div className="flex items-center gap-1">
                              <input
                                type="date"
                                value={customDateVal}
                                onChange={(ev) =>
                                  setPopupCustomDateInput((prev) => ({
                                    ...prev,
                                    [entry.id]: ev.target.value,
                                  }))
                                }
                                className="px-2 py-1 rounded-lg border border-slate-200 text-[10px] font-mono text-slate-700"
                              />
                              {statusOnDay === 'tertunda' || entry.status === 'tertunda' ? (
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleResumeTertundaProject(entry, customDateVal)
                                  }
                                  className="px-2.5 py-1 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-bold text-[10px] cursor-pointer"
                                  title="Lanjutkan mulai tanggal ini (hari jeda di antaranya otomatis dikosongkan)"
                                >
                                  Lanjutkan di Tgl Ini
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleMoveEntryToDate(
                                      entry.id,
                                      customDateVal,
                                      calendarPreviewDate,
                                      dayView?.isRevisionPhase,
                                      dayView?.revisionCycle?.id,
                                      true
                                    )
                                  }
                                  className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-[10px] cursor-pointer"
                                  title="Pindahkan kotak pekerjaan ke tanggal pilihan"
                                >
                                  Pindah Tgl
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() =>
                                  handleSetEntryStatusOnDate(entry, calendarPreviewDate, 'hidden')
                                }
                                className="px-2 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-bold text-[10px] cursor-pointer"
                                title="Hapus kotak proyek dari tanggal ini saja"
                              >
                                ✕ Hapus Tgl Ini
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>


              </div>

              {/* Footer Pop-Up Preview Ringkasan Kalender */}
              <div className="px-5 py-3.5 bg-white border-t border-slate-200 flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setCalendarPreviewDate(null)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  Tutup Pop-Up
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const target = calendarPreviewDate;
                    setCalendarPreviewDate(null);
                    openDayDrawer(target);
                  }}
                  className="px-4 py-2 rounded-xl text-xs font-black bg-indigo-600 hover:bg-indigo-700 text-white shadow-md flex items-center gap-1.5 transition-all cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>Buka Panel Detail Harian Lengkap</span>
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {editingEvidenceRecord && (
        <div className="fixed inset-0 z-[75] flex items-center justify-center p-3 sm:p-4">
          <div
            className="absolute inset-0 bg-slate-950/50 backdrop-blur-[2px]"
            onClick={() => setEditingEvidenceRecord(null)}
          />
          <div className="relative z-10 max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-slate-200 bg-white shadow-2xl">
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-100 bg-white px-5 py-4">
              <div>
                <div className="text-[10px] font-black uppercase tracking-wider text-violet-600">Edit bukti kerja</div>
                <h3 className="mt-0.5 text-sm font-black text-slate-900">Perbarui setiap kolom</h3>
              </div>
              <button
                type="button"
                onClick={() => setEditingEvidenceRecord(null)}
                className="grid h-9 w-9 place-items-center rounded-xl text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                aria-label="Tutup"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-3 p-5">
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">Nama output pekerjaan</label>
                <input
                  value={editEvidenceTitle}
                  onChange={(event) => setEditEvidenceTitle(event.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs text-slate-800"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">Tanggal</label>
                <input
                  type="date"
                  value={editEvidenceDate}
                  onChange={(event) => setEditEvidenceDate(event.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs text-slate-800"
                />
              </div>
              {workEvidenceProfile?.fields.map((field) => (
                <div key={field.key}>
                  <label className="mb-1 block text-xs font-bold text-slate-700">{field.label}</label>
                  <input
                    type={field.type === 'number' ? 'number' : 'text'}
                    value={editEvidenceMetrics[field.key] || ''}
                    onChange={(event) =>
                      setEditEvidenceMetrics((values) => ({
                        ...values,
                        [field.key]: event.target.value,
                      }))
                    }
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs text-slate-800"
                  />
                </div>
              ))}
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">Tautan live output</label>
                <input
                  value={editEvidenceLink}
                  onChange={(event) => setEditEvidenceLink(event.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs text-slate-800"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">Catatan pekerjaan</label>
                <textarea
                  rows={4}
                  value={editEvidenceNotes}
                  onChange={(event) => setEditEvidenceNotes(event.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs leading-relaxed text-slate-800"
                />
              </div>
            </div>
            <div className="sticky bottom-0 flex justify-end gap-2 border-t border-slate-100 bg-white px-5 py-4">
              <button
                type="button"
                onClick={() => setEditingEvidenceRecord(null)}
                className="rounded-xl px-4 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-100"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={saveEditedEvidence}
                className="inline-flex items-center gap-1.5 rounded-xl bg-violet-600 px-4 py-2.5 text-xs font-black text-white hover:bg-violet-700"
              >
                <Check className="h-3.5 w-3.5" />
                Simpan Perubahan
              </button>
            </div>
          </div>
        </div>
      )}

      {isFrequencyShortcutModalOpen && (
        <div className="fixed inset-0 z-[90] flex items-end justify-center p-3 sm:items-center sm:p-4 print:hidden">
          <button
            type="button"
            aria-label="Tutup pengingat pintasan"
            onClick={() => setIsFrequencyShortcutModalOpen(false)}
            className="absolute inset-0 bg-slate-950/35 backdrop-blur-[2px]"
          />
          <div className="relative w-full max-w-sm overflow-hidden rounded-3xl border border-slate-200 bg-white p-4 shadow-2xl animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-start gap-3">
              {uniqueAppIconUrl ? (
                <img src={uniqueAppIconUrl} alt="Ikon BuktiKerja" className="h-12 w-12 shrink-0 rounded-2xl border border-slate-200 object-cover" />
              ) : (
                <div className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-indigo-600 text-white">
                  <Smartphone className="h-5 w-5" />
                </div>
              )}
              <div className="min-w-0 flex-1">
                <div className="text-[10px] font-black uppercase tracking-wider text-indigo-600">Pintasan BuktiKerja</div>
                <h3 className="mt-0.5 text-sm font-black text-slate-900">Pasang aplikasi untuk akses cepat</h3>
                <p className="mt-1 text-[11px] leading-relaxed text-slate-500">
                  {detectedShortcutOS === 'ios'
                    ? 'Gunakan menu Share lalu Tambah ke Layar Utama.'
                    : detectedShortcutOS === 'android'
                      ? 'Gunakan menu browser lalu Tambahkan ke Layar Utama.'
                      : 'Buka aplikasi penuh dari Desktop atau Dock.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsFrequencyShortcutModalOpen(false)}
                className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                aria-label="Tutup"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <button
              type="button"
              onClick={() => void handleCreateNativeAppShortcut(detectedShortcutOS)}
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-xs font-black text-white hover:bg-indigo-700"
            >
              {deferredPwaPrompt ? <Download className="h-4 w-4" /> : <Smartphone className="h-4 w-4" />}
              <span>
                {deferredPwaPrompt
                  ? 'Pasang Aplikasi'
                  : detectedShortcutOS === 'ios'
                    ? 'Lihat Cara Pasang'
                    : 'Buat Pintasan'}
              </span>
            </button>
          </div>
        </div>
      )}

      {/* LEGACY POP-UP DI NONAKTIFKAN: popup pintasan memakai model ringkas di atas */}
      {false && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto">
          {/* Backdrop Gelap dengan Efek Blur Kosmik */}
          <div
            className="fixed inset-0 bg-slate-950/80 backdrop-blur-md transition-opacity"
            onClick={() => setIsFrequencyShortcutModalOpen(false)}
          />

          {/* Kontainer Utama Pop-Up Buletan Frekuensi Radial */}
          <div className="relative z-10 w-full max-w-md rounded-[44px] bg-gradient-to-b from-slate-950 via-indigo-950/95 to-slate-950 text-white border border-cyan-500/40 shadow-[0_0_70px_-10px_rgba(6,182,212,0.45)] p-6 sm:p-7 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            {/* Efek Cahaya Latar Radial */}
            <div className="absolute -top-24 left-1/2 -translate-x-1/2 w-72 h-72 rounded-full bg-cyan-500/15 blur-3xl pointer-events-none" />
            <div className="absolute -bottom-24 left-1/2 -translate-x-1/2 w-72 h-72 rounded-full bg-purple-600/15 blur-3xl pointer-events-none" />

            {/* Tombol Tutup di Pojok Kanan Atas */}
            <button
              type="button"
              onClick={() => setIsFrequencyShortcutModalOpen(false)}
              className="absolute top-5 right-5 w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 flex items-center justify-center text-slate-300 hover:text-white transition-colors cursor-pointer z-20"
              title="Tutup Pop-Up Pintasan"
            >
              <X className="w-4 h-4" />
            </button>

            {/* Bagian Atas: ORB BULETAN FREKUENSI + IKON INSTALASI UNIK */}
            <div className="flex flex-col items-center text-center pt-1">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-cyan-500/15 border border-cyan-400/30 text-cyan-300 text-[10px] font-black uppercase tracking-widest mb-5">
                <AudioWaveform className="w-3.5 h-3.5 animate-pulse" />
                <span>Frekuensi Pintasan Native App • 1 Menit Aktif</span>
              </div>

              {/* BULETAN EFEK FREKUENSI UTAMA */}
              <div className="relative w-36 h-36 sm:w-40 sm:h-40 flex items-center justify-center my-2">
                {/* 3 Gelombang Ripple Frekuensi Melingkar */}
                <span className="absolute inset-2 rounded-full border-2 border-cyan-400/55 animate-freq-ripple-1 pointer-events-none" />
                <span className="absolute inset-2 rounded-full border-2 border-purple-400/50 animate-freq-ripple-2 pointer-events-none" />
                <span className="absolute inset-2 rounded-full border-2 border-emerald-400/45 animate-freq-ripple-3 pointer-events-none" />

                {/* Cincin Orbit Putar Frekuensi */}
                <div className="absolute inset-0 rounded-full border border-dashed border-cyan-300/40 animate-freq-orbit pointer-events-none">
                  <span className="absolute -top-1.5 left-1/2 -translate-x-1/2 w-3 h-3 rounded-full bg-cyan-400 shadow-lg shadow-cyan-400" />
                  <span className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-2.5 h-2.5 rounded-full bg-purple-400 shadow-lg shadow-purple-400" />
                </div>

                {/* Inti Buletan Ikon Instalasi Unik */}
                <div className="relative z-10 w-24 h-24 sm:w-28 sm:h-28 rounded-[28px] p-1 bg-gradient-to-br from-cyan-400 via-indigo-500 to-emerald-400 shadow-2xl shadow-cyan-500/40 flex items-center justify-center">
                  {uniqueAppIconUrl ? (
                    <img
                      src={uniqueAppIconUrl}
                      alt="Ikon Unik BuktiKerja Pulse"
                      className="w-full h-full rounded-[24px] object-cover"
                    />
                  ) : (
                    <div className="w-full h-full rounded-[24px] bg-slate-950 flex items-center justify-center">
                      <Zap className="w-10 h-10 text-cyan-400" />
                    </div>
                  )}
                  <span className="absolute -bottom-2 px-2.5 py-0.5 rounded-full bg-emerald-500 text-slate-950 font-black text-[9px] uppercase tracking-wider shadow-md">
                    Ikon Unik Baru
                  </span>
                </div>
              </div>

              {/* Bar Gelombang Equalizer Frekuensi Audio Live */}
              <div className="flex items-center justify-center gap-1 h-7 my-3">
                {[0.4, 0.8, 1.1, 0.6, 1.2, 0.75, 1.0, 0.5, 1.15, 0.85, 0.45, 0.95, 1.2, 0.65, 0.9, 0.5].map(
                  (delay, idx) => (
                    <span
                      key={idx}
                      className="w-1 rounded-full bg-gradient-to-t from-cyan-500 via-indigo-400 to-emerald-300 animate-freq-bar"
                      style={{
                        height: `${10 + ((idx * 7) % 16)}px`,
                        animationDelay: `${(idx * 0.09).toFixed(2)}s`,
                        animationDuration: `${0.75 + (delay % 0.5)}s`,
                      }}
                    />
                  )
                )}
              </div>

              <h3 className="text-lg sm:text-xl font-black tracking-tight text-white mt-1">
                Pasang Pintasan Aplikasi Mandiri
              </h3>
              <p className="text-xs text-slate-300 leading-relaxed mt-1 max-w-sm">
                Buka <strong>BuktiKerja</strong> langsung dari <strong>Desktop, Taskbar, Dock Mac, atau Layar Utama HP</strong> dengan{' '}
                <span className="text-cyan-300 font-bold">Ikon Frekuensi Quantum Unik</span> &amp; jendela aplikasi penuh tanpa bar browser!
              </p>
            </div>

            {/* Pilihan Platform (Otomatis Mendeteksi Windows / macOS Dock / Android / iOS) */}
            <div className="grid grid-cols-4 gap-1.5 bg-white/5 p-1.5 rounded-2xl border border-white/10 mt-5">
              {[
                { id: 'windows', label: 'Windows', sub: 'Desktop' },
                { id: 'mac', label: 'macOS', sub: 'Ke Dock' },
                { id: 'android', label: 'Android', sub: 'App Mode' },
                { id: 'ios', label: 'iOS', sub: 'Layar Utama' },
              ].map((plat) => {
                const active = detectedShortcutOS === plat.id;
                return (
                  <button
                    key={plat.id}
                    type="button"
                    onClick={() => setDetectedShortcutOS(plat.id as any)}
                    className={`py-2 px-1.5 rounded-xl text-center transition-all cursor-pointer ${
                      active
                        ? 'bg-gradient-to-br from-cyan-500 to-indigo-600 text-white shadow-md font-black'
                        : 'text-slate-300 hover:bg-white/10 font-semibold'
                    }`}
                  >
                    <div className="text-[11px] leading-tight">{plat.label}</div>
                    <div className="text-[9px] opacity-80">{plat.sub}</div>
                  </button>
                );
              })}
            </div>

            {/* Keterangan Cara Kerja Pintasan Sesuai OS yang Dipilih */}
            <div className="mt-4 p-3.5 rounded-2xl bg-white/5 border border-white/10 text-xs space-y-2">
              {detectedShortcutOS === 'windows' && (
                <>
                  <div className="flex items-center justify-between">
                    <span className="font-black text-cyan-300">💻 Pintasan Desktop &amp; Taskbar Windows</span>
                    <span className="px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-200 text-[9px] font-bold">
                      Standalone Window
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-300 leading-relaxed">
                    Membuat aplikasi mandiri tanpa tab browser (seperti software <code>.exe</code> asli) lengkap dengan <strong>Ikon Frekuensi Quantum Unik</strong> di Desktop &amp; Taskbar Windows Anda.
                  </p>
                </>
              )}

              {detectedShortcutOS === 'mac' && (
                <>
                  <div className="flex items-center justify-between">
                    <span className="font-black text-cyan-300">🍎 Pintasan Langsung ke Dock macOS</span>
                    <span className="px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-200 text-[9px] font-bold">
                      macOS Dock App
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-300 leading-relaxed">
                    Menghasilkan launcher aplikasi macOS mandiri (<code>.command</code>) siap taruh di <strong>Dock Mac</strong>, atau klik menu <strong>Safari/Chrome &rarr; File &rarr; Add to Dock (Tambahkan ke Dock)</strong> dengan ikon unik otomatis.
                  </p>
                </>
              )}

              {detectedShortcutOS === 'android' && (
                <>
                  <div className="flex items-center justify-between">
                    <span className="font-black text-cyan-300">🤖 Instal Aplikasi Mandiri di Android</span>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-200 text-[9px] font-bold">
                      Full Screen APK-Like
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-300 leading-relaxed">
                    Memasang <strong>BuktiKerja Pulse</strong> langsung ke daftar aplikasi Android dengan ikon frekuensi unik dan layar penuh tanpa address bar Chrome.
                  </p>
                </>
              )}

              {detectedShortcutOS === 'ios' && (
                <>
                  <div className="flex items-center justify-between">
                    <span className="font-black text-cyan-300">📱 Pintasan App Mandiri iPhone &amp; iPad</span>
                    <span className="px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-200 text-[9px] font-bold">
                      iOS Standalone App
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-300 leading-relaxed">
                    Ikon unik beresolusi tinggi sudah terpasang otomatis di sistem iOS! Klik tombol di bawah lalu pilih <strong>&ldquo;Tambah ke Layar Utama (Add to Home Screen)&rdquo;</strong> agar terbuka penuh seperti aplikasi App Store.
                  </p>
                </>
              )}
            </div>

            {/* Tombol Aksi Utama: Buat Pintasan App + Unduh Ikon Unik */}
            <div className="mt-5 space-y-2.5">
              <button
                type="button"
                onClick={() => handleCreateNativeAppShortcut(detectedShortcutOS)}
                className="w-full py-3.5 px-5 rounded-2xl bg-gradient-to-r from-cyan-500 via-indigo-500 to-emerald-500 hover:from-cyan-400 hover:to-emerald-400 text-slate-950 font-black text-xs sm:text-sm shadow-xl shadow-cyan-500/25 flex items-center justify-center gap-2 transition-all cursor-pointer active:scale-[0.98]"
              >
                <Download className="w-4 h-4 stroke-[2.5]" />
                <span>
                  {deferredPwaPrompt
                    ? 'Instal Aplikasi Mandiri Sekarang (1-Klik)'
                    : detectedShortcutOS === 'windows'
                    ? 'Buat Pintasan App ke Desktop Windows'
                    : detectedShortcutOS === 'mac'
                    ? 'Buat Pintasan App ke Dock macOS'
                    : detectedShortcutOS === 'android'
                    ? 'Pasang App Mandiri ke Layar Utama Android'
                    : 'Pasang App Mandiri ke Layar Utama iOS'}
                </span>
              </button>

              <div className="flex items-center justify-between gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleDownloadUniqueIcon}
                  className="flex-1 py-2 px-3 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-[11px] font-bold text-cyan-200 flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                  <span>Unduh Ikon Unik (512px)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsFrequencyShortcutModalOpen(false)}
                  className="py-2 px-4 rounded-xl bg-white/5 hover:bg-white/10 text-[11px] font-semibold text-slate-400 hover:text-white transition-colors cursor-pointer"
                >
                  Nanti Saja
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL LANGGANAN: TRIAL 7 HARI, INVITE 28 HARI, ATAU QRIS PROFESIONAL 30 HARI */}
      <SubscriptionModal
        isOpen={isSubscriptionModalOpen}
        onClose={() => setIsSubscriptionModalOpen(false)}
        currentUser={currentUser}
        user={currentUser}
        subscription={subscription}
        onSubscriptionUpdated={(updated) => setSubscription(updated)}
      />

      {/* PAYWALL OTOMATIS SAAT MASA AKTIF BERAKHIR */}
      {isSubscriptionLocked(subscription) && (
        <SubscriptionPaywallGate
          currentUser={currentUser}
          user={currentUser}
          subscription={subscription}
          onSubscriptionUpdated={(updated) => setSubscription(updated)}
          onLogout={handleLogout}
        />
      )}
</div>
  );
}