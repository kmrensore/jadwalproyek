import { createClient, type SupabaseClient, type User } from '@supabase/supabase-js';
import { DEFAULT_WORK_POLICY } from './types';

// ============================================================================
// DEFINISI TIPE & INTERFACE MANDIRI (MENCEGAH ERROR JIKA types.ts BELUM TER-UPDATE)
// ============================================================================
export type EntryStatus = 'belum_mulai' | 'berjalan' | 'tertunda' | 'selesai';
export type AttendanceType = 'hadir' | 'izin' | 'cuti' | 'sakit';
export type WorkShiftCategory = 'normal' | 'lembur_awal' | 'lembur_akhir' | 'lembur_penuh';

export interface AttendanceRecord {
  id: string;
  ownerId: string;
  ownerName: string;
  date: string;
  type: AttendanceType;
  checkInTime: string | null;
  checkOutTime: string | null;
  workDurationHours: number;
  regularWorkHours: number;
  overtimeHours: number;
  shiftCategory?: WorkShiftCategory;
  shiftNotes?: string;
  isLate?: boolean;
  lateReason?: string;
  isOvertimeConfirmed?: boolean;
  overtimeReason?: string;
  checkInPhoto?: string | null;
  checkInLocation?: string | null;
  checkOutPhoto?: string | null;
  checkOutLocation?: string | null;
  notes: string;
  createdAt?: string;
  updatedAt?: string;
}

function attendanceKey(record: AttendanceRecord): string {
  return `${record.ownerId}/${record.date}`;
}

export interface VoiceMemoRecord {
  id: string;
  ownerId?: string;
  ownerName?: string;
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

import type {
  Project,
  ProjectProgram,
  UserProfile,
  AIPerformanceRecord,
  WorkPolicy,
  ReminderItem,
  SubscriptionPlanType,
  SubscriptionStatus,
  SubscriptionInvoice,
  SubscriptionInfo,
  TeamConnection,
  WorkEvidenceWorkspaceProfile,
} from './types';

export type {
  SubscriptionPlanType,
  SubscriptionStatus,
  SubscriptionInvoice,
  SubscriptionInfo,
  TeamConnection,
  WorkEvidenceWorkspaceProfile,
};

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
  dateAdded: string;
  scheduledDate?: string;
  completedDate?: string | null;
  isCompleted: boolean;
  notes?: string;
  // Metadata carrier untuk sinkronisasi JSONB Supabase tanpa perlu migrasi kolom baru
  _metaOriginIdeaId?: string | null;
  _metaPausePeriods?: PausePeriod[];
  _metaRevisionCycles?: RevisionCycle[];
  _metaDayStatusMap?: Record<string, 'belum_mulai' | 'berjalan' | 'tertunda' | 'revisi' | 'revisi_selesai' | 'selesai' | 'hidden'>;
}

// Definisi mandiri ScheduleEntry di db.ts agar mengenali status 'tertunda', completedDate, suspendedDate & additionalTasks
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

export interface ScheduleEntry {
  id: string;
  date: string;
  completedDate?: string | null;
  suspendedDate?: string | null;
  durationDays?: number;
  originIdeaId?: string | null;
  additionalTasks?: ProjectAddonTask[];
  pausePeriods?: PausePeriod[];
  revisionCycles?: RevisionCycle[];
  dayStatusMap?: Record<string, 'belum_mulai' | 'berjalan' | 'tertunda' | 'revisi' | 'revisi_selesai' | 'selesai' | 'hidden'>;
  title: string;
  projectId: string | null;
  programId?: string | null;
  status: EntryStatus;
  notes: string;
  ownerId?: string;
  ownerName?: string;
  ownerPhone?: string;
  ownerEmail?: string;
  createdAt: string;
  updatedAt: string;
}

// ============================================================================
// MODUL DATA LAYER (src/db.ts — Jadwal, Proyek, Cabang Program, Absensi, Performa AI & Supabase)
// ============================================================================

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL?.trim() || '';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim() || '';

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null;

function profileFromAuth(user: User): UserProfile {
  const metadata = user.user_metadata;
  return {
    id: user.id,
    fullName: metadata.full_name || user.email?.split('@')[0] || 'User',
    phone: metadata.phone || '-',
    email: user.email || '',
    avatarUrl: metadata.avatar_url || undefined,
    createdAt: user.created_at,
  };
}

function clearSavedSession(): void {
  verifiedTeam = null;
  ++cloudSyncVersion;
  safeStorage.removeItem(STORAGE_KEYS.SESSION);
  safeStorage.removeItem('jadwalpro_current_user');
}

let verifiedTeam: { ownerId: string; connections: TeamConnection[] } | null = null;
let cloudSyncVersion = 0;
let scheduleCacheVersion = 0;
let pendingScheduleWrites = 0;

const STORAGE_KEYS = {
  PROJECTS: 'jadwalpro_projects_v3',
  ENTRIES: 'jadwalpro_entries_v3',
  ATTENDANCE: 'jadwalpro_attendance_v3',
  INITIALIZED: 'jadwalpro_init_v3',
  SESSION: 'jadwalpro_session_v3',
  LOCAL_PROFILE: 'jadwalpro_local_profile_v1',
  AI_PERFORMANCES: 'jadwalpro_ai_perf_v3',
  WORK_POLICY: 'jadwalpro_work_policy_v3',
  REMINDERS: 'jadwalpro_reminders_v3',
  VOICE_MEMOS: 'jadwalpro_voice_memos_v3',
  WORK_APPRAISALS: 'jadwalpro_work_appraisals_v3',
  WORK_EVIDENCE_PROFILE: 'jadwalpro_work_evidence_profile_v1',
  IDEAS: 'jadwalpro_ideas_v3',
  SUBSCRIPTIONS: 'jadwalpro_subscriptions_v3',
};

// Data seed kosong murni agar akun baru tidak tercemar data demo
export const SEED_PROJECTS: Project[] = [];
export const SEED_ENTRIES: ScheduleEntry[] = [];
export const SEED_ATTENDANCE: AttendanceRecord[] = [];

const safeStorage = {
  getItem(key: string): string | null {
    try {
      return window.localStorage.getItem(key);
    } catch {
      return null;
    }
  },
  setItem(key: string, value: string): void {
    try {
      window.localStorage.setItem(key, value);
    } catch {
      // ignore
    }
  },
  removeItem(key: string): void {
    try {
      window.localStorage.removeItem(key);
    } catch {
      // ignore
    }
  },
};

function getLocalProfile(email: string, subscription?: SubscriptionInfo): UserProfile | undefined {
  try {
    const profile: UserProfile | null = JSON.parse(safeStorage.getItem(`${STORAGE_KEYS.LOCAL_PROFILE}:${email}`) || 'null');
    if (profile?.email === email && profile.id && profile.id !== 'owner-local') return profile;
  } catch {}

  // Pendaftaran lokal lama menyimpan ID akun di data langganan berdasarkan email.
  if (subscription?.userEmail === email && subscription.userId && subscription.userId !== 'owner-local') {
    return { id: subscription.userId, email, fullName: subscription.userName, phone: '-' };
  }
}

function newLocalOwnerId(): string {
  return 'owner-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
}

function trackScheduleWrite(write: PromiseLike<unknown>): void {
  pendingScheduleWrites++;
  void Promise.resolve(write)
    .catch((error) => console.warn('Supabase schedule write error:', error))
    .finally(() => { pendingScheduleWrites--; });
}

async function fetchScheduleRows(client: SupabaseClient, ownerIds: string[]) {
  // Gunakan ID sebagai kursor agar penghapusan pada halaman sebelumnya tidak menggeser halaman berikutnya.
  const rows: Record<string, any>[] = [];
  let lastId: string | undefined;
  for (;;) {
    const query = client.from('schedule_entries').select('*').in('owner_id', ownerIds).order('id').limit(500);
    const { data, error } = await (lastId === undefined ? query : query.gt('id', lastId));
    if (error || !data) return { data: null, error };
    if (!data.length) return { data: rows, error: null };
    rows.push(...data);
    lastId = data[data.length - 1].id;
  }
}

function saveOwnerRecords<T extends { ownerId?: string }>(
  key: string,
  records: T[],
  ownerId: string | undefined
): void {
  const ownedRecords = supabase && ownerId ? records.filter((record) => record.ownerId === ownerId) : records;
  const scope = new Set([ownerId, ...ownedRecords.map((record) => record.ownerId)]);
  let otherRecords: T[] = [];
  try {
    const stored: unknown = JSON.parse(safeStorage.getItem(key) || '[]');
    if (Array.isArray(stored)) {
      otherRecords = stored.filter((record) => record && !scope.has(record.ownerId));
    }
  } catch {}
  safeStorage.setItem(key, JSON.stringify([...otherRecords, ...ownedRecords]));
}

function packAdditionalTasksWithMeta(entry: Partial<ScheduleEntry>): ProjectAddonTask[] {
  const baseList = Array.isArray(entry.additionalTasks)
    ? entry.additionalTasks.filter((t) => t && t.id !== '__jadwalpro_meta__')
    : [];
  const hasMeta =
    entry.originIdeaId ||
    (entry.pausePeriods && entry.pausePeriods.length > 0) ||
    (entry.revisionCycles && entry.revisionCycles.length > 0) ||
    (entry.dayStatusMap && Object.keys(entry.dayStatusMap).length > 0);
  if (!hasMeta) return baseList;
  return [
    ...baseList,
    {
      id: '__jadwalpro_meta__',
      type: 'instruksi',
      title: '__meta__',
      dateAdded: entry.date || '',
      isCompleted: true,
      _metaOriginIdeaId: entry.originIdeaId || null,
      _metaPausePeriods: entry.pausePeriods || [],
      _metaRevisionCycles: entry.revisionCycles || [],
      _metaDayStatusMap: entry.dayStatusMap || {},
    },
  ];
}

function unpackAdditionalTasksAndMeta(rawTasks: any): {
  additionalTasks: ProjectAddonTask[];
  originIdeaId: string | null;
  pausePeriods: PausePeriod[];
  revisionCycles: RevisionCycle[];
  dayStatusMap: Record<string, 'belum_mulai' | 'berjalan' | 'tertunda' | 'revisi' | 'revisi_selesai' | 'selesai' | 'hidden'>;
} {
  const arr = Array.isArray(rawTasks) ? rawTasks : [];
  const metaItem = arr.find((t: any) => t && t.id === '__jadwalpro_meta__');
  const cleanTasks = arr.filter((t: any) => t && t.id !== '__jadwalpro_meta__');
  return {
    additionalTasks: cleanTasks,
    originIdeaId: typeof metaItem?._metaOriginIdeaId === 'string' ? metaItem._metaOriginIdeaId : null,
    pausePeriods: Array.isArray(metaItem?._metaPausePeriods) ? metaItem._metaPausePeriods : [],
    revisionCycles: Array.isArray(metaItem?._metaRevisionCycles) ? metaItem._metaRevisionCycles : [],
    dayStatusMap:
      metaItem?._metaDayStatusMap && typeof metaItem._metaDayStatusMap === 'object'
        ? metaItem._metaDayStatusMap
        : {},
  };
}

export const db = {
  // --- 1. SESI LOGIN & AUTHENTICATION (AUTO-LOGIN PERMANEN) ---
  saveSession(profile: UserProfile): void {
    const serialized = JSON.stringify(profile);
    safeStorage.setItem(STORAGE_KEYS.SESSION, serialized);
    safeStorage.setItem('jadwalpro_current_user', serialized);
    if (!supabase && profile.email && profile.id !== 'owner-local') {
      safeStorage.setItem(`${STORAGE_KEYS.LOCAL_PROFILE}:${profile.email.trim().toLowerCase()}`, serialized);
    }
  },

  getSavedSession(): UserProfile | null {
    const raw =
      safeStorage.getItem(STORAGE_KEYS.SESSION) ||
      safeStorage.getItem('jadwalpro_current_user');
    if (!raw) return null;
    try {
      const profile: UserProfile | null = JSON.parse(raw);
      if (!supabase && profile) {
        const email = profile.email?.trim().toLowerCase();
        if (profile.id === 'owner-local') {
          if (!email) return null;
          const isolatedProfile = getLocalProfile(email, this.getAllSubscriptions()[email]) ||
            { ...profile, email, id: newLocalOwnerId() };
          this.saveSession(isolatedProfile);
          return isolatedProfile;
        }
        if (email && !safeStorage.getItem(`${STORAGE_KEYS.LOCAL_PROFILE}:${email}`)) {
          safeStorage.setItem(`${STORAGE_KEYS.LOCAL_PROFILE}:${email}`, JSON.stringify({ ...profile, email }));
        }
      }
      return profile;
    } catch {
      return null;
    }
  },

  async getCurrentUser(): Promise<UserProfile | null> {
    if (!supabase) return this.getSavedSession();

    const { data: { session }, error } = await supabase.auth.getSession();
    if (error || !session?.user) {
      clearSavedSession();
      return null;
    }

    const profile = profileFromAuth(session.user);
    this.saveSession(profile);
    return profile;
  },

  onAuthStateChange(callback: (user: UserProfile | null) => void): (() => void) | undefined {
    if (!supabase) return undefined;
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (session?.user) {
        const profile = profileFromAuth(session.user);
        this.saveSession(profile);
        callback(profile);
      } else if (event === 'INITIAL_SESSION' || event === 'SIGNED_OUT') {
        clearSavedSession();
        callback(null);
      }
    });
    return () => subscription.unsubscribe();
  },

  async signUp(payload: {
    fullName: string;
    phone: string;
    email: string;
    password: string;
    inviteCode?: string;
    plan?: SubscriptionPlanType;
  }): Promise<{ user?: UserProfile; error?: string; emailConfirmationRequired?: boolean }> {
    const cleanEmail = payload.email.trim().toLowerCase();
    const cleanName = payload.fullName.trim();
    const cleanPhone = payload.phone.trim();

    if (supabase) {
      const { data, error } = await supabase.auth.signUp({
        email: cleanEmail,
        password: payload.password,
        options: {
          data: {
            full_name: cleanName,
            phone: cleanPhone,
            subscription_plan: payload.plan === 'pro_monthly' ? 'pro_monthly' : 'trial_14d',
            invite_code: payload.inviteCode?.trim().toUpperCase() || null,
          },
        },
      });

      if (error || !data.user) {
        return { error: error?.message || 'Gagal mendaftar ke Supabase Auth' };
      }

      if (!data.session) return { emailConfirmationRequired: true };

      const profile = profileFromAuth(data.session.user);
      this.saveSession(profile);
      return { user: profile };
    }

    const existing = getLocalProfile(cleanEmail, this.getAllSubscriptions()[cleanEmail]);
    const localProfile: UserProfile = {
      ...existing,
      id: existing?.id || newLocalOwnerId(),
      fullName: cleanName,
      phone: cleanPhone,
      email: cleanEmail,
    };
    this.saveSession(localProfile);
    return { user: localProfile };
  },

  async signIn(
    emailOrPayload: string | { email: string; password?: string },
    possiblePassword?: string
  ): Promise<{ user?: UserProfile; error?: string }> {
    const rawEmail = typeof emailOrPayload === 'string' ? emailOrPayload : emailOrPayload.email;
    const rawPassword = typeof emailOrPayload === 'string' ? (possiblePassword || '') : (emailOrPayload.password || '');
    const cleanEmail = (rawEmail || '').trim().toLowerCase();
    const password = rawPassword;

    if (supabase) {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password,
      });

      if (error || !data.user) {
        return { error: error?.message || 'Email atau password tidak sesuai' };
      }

      const profile = profileFromAuth(data.user);
      this.saveSession(profile);
      return { user: profile };
    }

    const fallbackProfile: UserProfile = getLocalProfile(cleanEmail, this.getAllSubscriptions()[cleanEmail]) || {
      id: newLocalOwnerId(),
      fullName: cleanEmail.split('@')[0] || 'User',
      phone: '-',
      email: cleanEmail,
    };
    this.saveSession(fallbackProfile);
    return { user: fallbackProfile };
  },

  async signOut(): Promise<void> {
    if (supabase) {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
    }
    clearSavedSession();
  },

  // --- 1.1 SETINGAN AKUN PRIBADI (UPDATE PROFIL & GANTI PASSWORD) ---
  async updateProfile(payload: {
    fullName: string;
    phone: string;
    avatarUrl?: string;
  }): Promise<{ user?: UserProfile; error?: string }> {
    const cleanName = payload.fullName.trim();
    const cleanPhone = payload.phone.trim();
    const session = this.getSavedSession();
    if (!session) return { error: 'Sesi pengguna tidak ditemukan' };

    const updatedProfile: UserProfile = {
      ...session,
      fullName: cleanName || session.fullName,
      phone: cleanPhone || session.phone,
      ...(payload.avatarUrl !== undefined ? { avatarUrl: payload.avatarUrl } : {}),
    };

    if (supabase) {
      const { error } = await supabase.auth.updateUser({
        data: {
          full_name: updatedProfile.fullName,
          phone: updatedProfile.phone,
          avatar_url: updatedProfile.avatarUrl || '',
        },
      });
      if (error) return { error: error.message };
    }

    this.saveSession(updatedProfile);
    return { user: updatedProfile };
  },

  async updatePassword(newPassword: string): Promise<{ success: boolean; error?: string }> {
    if (!newPassword || newPassword.length < 6) {
      return { success: false, error: 'Password minimal 6 karakter' };
    }

    if (supabase) {
      try {
        const { error } = await supabase.auth.updateUser({
          password: newPassword,
        });
        if (error) {
          return { success: false, error: error.message || 'Gagal mengubah kata sandi di Supabase Auth' };
        }
        return { success: true };
      } catch (err: any) {
        return { success: false, error: err.message || 'Terjadi kesalahan sistem saat memperbarui password' };
      }
    }

    // Mode offline / demo lokal
    return { success: true };
  },

  // --- 2. INISIALISASI & SINKRONISASI DATA ---
  getVisibleOwnerIds(): string[] {
    const session = this.getSavedSession();
    if (!session) return [];
    return [session.id, ...this.getTeamConnections(session.id).map((connection) => connection.ownerIdB)];
  },

  init(): { projects: Project[]; entries: ScheduleEntry[]; attendance: AttendanceRecord[] } {
    // Hanya memuat data milik sesi atau akun yang terhubung.
    return {
      projects: this.getProjects(),
      entries: this.getEntries(),
      attendance: this.getAttendance(),
    };
  },

  async fetchFromSupabase(userId?: string): Promise<{
    projects: Project[];
    entries: ScheduleEntry[] | null;
    attendance: AttendanceRecord[];
    teamConnections: TeamConnection[];
    voiceMemos: VoiceMemoRecord[];
    workAppraisals: WorkAppraisalRecord[];
    workEvidenceProfile: WorkEvidenceWorkspaceProfile | null;
  } | null> {
    if (!supabase) return null;
    try {
      const session = this.getSavedSession();
      const currentUserId = userId || session?.id;
      if (!currentUserId || session?.id !== currentUserId) return null;

      const syncVersion = ++cloudSyncVersion;
      const syncIsCurrent = () =>
        syncVersion === cloudSyncVersion && this.getSavedSession()?.id === currentUserId;
      const connections = await this.fetchTeamConnections(currentUserId);
      if (!syncIsCurrent()) return null;

      verifiedTeam = { ownerId: currentUserId, connections };
      const allowedOwnerIds = new Set(this.getVisibleOwnerIds());
      const ownerIds = [...allowedOwnerIds];
      const entryCacheVersionAtFetch = scheduleCacheVersion;
      const hadPendingScheduleWrites = pendingScheduleWrites > 0;
      const scheduleCacheIsCurrent = () =>
        !hadPendingScheduleWrites && entryCacheVersionAtFetch === scheduleCacheVersion;
      const projQuery = supabase.from('projects').select('*').in('owner_id', ownerIds)
        .order('created_at', { ascending: true });
      const attQuery = supabase.from('attendance').select('*').in('owner_id', ownerIds)
        .order('entry_date', { ascending: false });
      const voiceQuery = supabase.from('voice_memos').select('*').in('owner_id', ownerIds)
        .order('created_at', { ascending: false });
      const appraisalQuery = supabase.from('work_appraisals').select('*').in('owner_id', ownerIds)
        .order('created_at', { ascending: false });
      const evidenceProfileQuery = supabase.from('work_evidence_profiles').select('*')
        .eq('owner_id', currentUserId).maybeSingle();

      const [
        { data: projData, error: projErr },
        { data: entData, error: entErr },
        { data: attData, error: attErr },
        { data: voiceData, error: voiceErr },
        { data: appraisalData, error: appraisalErr },
        { data: evidenceProfileRow, error: evidenceProfileErr },
      ] = await Promise.all([
        projQuery,
        fetchScheduleRows(supabase, ownerIds),
        attQuery,
        voiceQuery,
        appraisalQuery,
        evidenceProfileQuery,
      ]);

      if (!syncIsCurrent()) return null;

      if (projErr || entErr || attErr || voiceErr || appraisalErr || evidenceProfileErr) {
        console.warn('Supabase fetch notice:', projErr || entErr || attErr || voiceErr || appraisalErr || evidenceProfileErr);
      }

      const remoteProjects = ((projData as any[]) || [])
        .map((row) => ({
        id: row.id,
        name: row.name,
        color: row.color,
        ownerId: row.owner_id || row.ownerId || 'owner-default',
        ownerName: row.owner_name || row.ownerName || 'User',
        programs: Array.isArray(row.programs) ? row.programs : [],
        createdAt: row.created_at || row.createdAt || new Date().toISOString(),
        }))
        .filter((project) => allowedOwnerIds.has(project.ownerId)) as Project[];

      // SAFE MERGE PROYEK:
      const localProjects = this.getProjects().filter((project) =>
        allowedOwnerIds.has(project.ownerId || '')
      );
      const projectMap = new Map<string, Project>();
      localProjects.forEach((p) => projectMap.set(p.id, p));
      remoteProjects.forEach((p) => projectMap.set(p.id, p));
      const mergedProjects = Array.from(projectMap.values());

      // MAP REMOTE ENTRIES KE STRUKTUR LENGKAP (TERMASUK suspendedDate, additionalTasks, pausePeriods, revisionCycles, dayStatusMap)
      const remoteEntries = (entData || []).map((row) => {
        const rawAddons = Array.isArray(row.additional_tasks)
          ? row.additional_tasks
          : Array.isArray(row.additionalTasks)
          ? row.additionalTasks
          : [];
        const unpacked = unpackAdditionalTasksAndMeta(rawAddons);
        return {
          id: row.id,
          date: row.entry_date || row.date,
          completedDate: row.completed_date || row.completedDate || null,
          suspendedDate: row.suspended_date || row.suspendedDate || null,
          durationDays: row.duration_days !== undefined ? row.duration_days : row.durationDays,
          additionalTasks: unpacked.additionalTasks,
          originIdeaId: unpacked.originIdeaId,
          pausePeriods: row.pause_periods || row.pausePeriods || unpacked.pausePeriods,
          revisionCycles: row.revision_cycles || row.revisionCycles || unpacked.revisionCycles,
          dayStatusMap: row.day_status_map || row.dayStatusMap || unpacked.dayStatusMap,
          title: row.title || '',
        projectId: row.project_id !== undefined ? row.project_id : (row.projectId || null),
        programId: row.program_id !== undefined ? row.program_id : (row.programId || null),
        status: (row.status || 'belum_mulai') as EntryStatus,
        notes: row.notes || '',
        ownerId: row.owner_id || row.ownerId || 'owner-default',
        ownerName: row.owner_name || row.ownerName || 'User',
        ownerPhone: row.owner_phone || row.ownerPhone || '',
        ownerEmail: row.owner_email || row.ownerEmail || '',
        createdAt: row.created_at || row.createdAt || new Date().toISOString(),
        updatedAt: row.updated_at || row.updatedAt || new Date().toISOString(),
        };
      }).filter((entry) => allowedOwnerIds.has(entry.ownerId || '')) as ScheduleEntry[];
      remoteEntries.sort((a, b) => a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt));

      // SMART TIMESTAMP MERGE (MENCEGAH STATUS 'tertunda' TERTEMPEL/KEMBALI KE STATUS LAMA):
      const localEntries = this.getEntries().filter((entry) =>
        allowedOwnerIds.has(entry.ownerId || '')
      );
      const entryMap = new Map<string, ScheduleEntry>();
      const canMergeSchedule = entData !== null && scheduleCacheIsCurrent();

      // Masukkan remote terlebih dahulu
      remoteEntries.forEach((e) => entryMap.set(e.id, e));

      // Jika ada perubahan lokal yang lebih baru atau sama (misal user baru ubah ke 'tertunda'),
      // pertahankan status lokal agar tidak tertimpa data lama dari server!
      if (canMergeSchedule) localEntries.forEach((local) => {
        const remote = entryMap.get(local.id);
        if (remote) {
          const localTime = new Date(local.updatedAt || local.createdAt || 0).getTime();
          const remoteTime = new Date(remote.updatedAt || remote.createdAt || 0).getTime();

          // Jika lokal lebih baru atau sama, prioritas ke lokal
          if (localTime >= remoteTime) {
            entryMap.set(local.id, {
              ...remote,
              ...local,
              status: local.status,
              completedDate: local.completedDate,
              suspendedDate: local.suspendedDate || null,
              originIdeaId: local.originIdeaId ?? remote.originIdeaId,
              additionalTasks: local.additionalTasks || [],
              notes: local.notes,
              updatedAt: local.updatedAt,
            } as ScheduleEntry);

            // Sinkronkan kembali perubahan status lokal ke Supabase jika remote berbeda
            if (local.ownerId === currentUserId && localTime > remoteTime && remote.status !== local.status) {
              supabase
                .from('schedule_entries')
                .update({
                  status: local.status,
                  suspended_date: local.suspendedDate || null,
                  completed_date: local.completedDate || null,
                  duration_days: local.durationDays || null,
                  additional_tasks: packAdditionalTasksWithMeta({
                    ...local,
                    originIdeaId: local.originIdeaId ?? remote.originIdeaId,
                  }),
                  updated_at: local.updatedAt,
                })
                .eq('id', local.id)
                .eq('owner_id', currentUserId)
                .lt('updated_at', local.updatedAt)
                .then(({ error }) => {
                  if (error) console.warn('Supabase resync status error:', error.message);
                });
            }
          }
        }
      });
      // SAFE MERGE ABSENSI:
      const remoteAttendance = ((attData as any[]) || []).map((row) => ({
        id: row.id,
        ownerId: row.owner_id || row.ownerId || 'owner-default',
        ownerName: row.owner_name || row.ownerName || 'User',
        date: row.entry_date || row.date,
        type: (row.type || 'hadir') as AttendanceType,
        checkInTime: row.check_in_time !== undefined ? row.check_in_time : row.checkInTime,
        checkOutTime: row.check_out_time !== undefined ? row.check_out_time : row.checkOutTime,
        workDurationHours: Number(row.work_duration_hours !== undefined ? row.work_duration_hours : row.workDurationHours) || 0,
        regularWorkHours: Number(row.regular_work_hours !== undefined ? row.regular_work_hours : row.regularWorkHours) || 0,
        overtimeHours: Number(row.overtime_hours !== undefined ? row.overtime_hours : row.overtimeHours) || 0,
        shiftCategory: (row.shift_category || row.shiftCategory || 'normal') as WorkShiftCategory,
        shiftNotes: row.shift_notes || row.shiftNotes || '',
        isLate: Boolean(row.is_late !== undefined ? row.is_late : row.isLate),
        lateReason: row.late_reason || row.lateReason || '',
        isOvertimeConfirmed: Boolean(row.is_overtime_confirmed !== undefined ? row.is_overtime_confirmed : row.isOvertimeConfirmed),
        overtimeReason: row.overtime_reason || row.overtimeReason || '',
        checkInPhoto: row.check_in_photo || row.checkInPhoto || null,
        checkInLocation: row.check_in_location || row.checkInLocation || null,
        checkOutPhoto: row.check_out_photo || row.checkOutPhoto || null,
        checkOutLocation: row.check_out_location || row.checkOutLocation || null,
        notes: row.notes || '',
        createdAt: row.created_at || row.createdAt || new Date().toISOString(),
        updatedAt: row.updated_at || row.updatedAt || new Date().toISOString(),
      })).filter((attendance) =>
        allowedOwnerIds.has(attendance.ownerId || '')
      ) as AttendanceRecord[];

      const localAttendance = this.getAttendance().filter((attendance) =>
        allowedOwnerIds.has(attendance.ownerId || '')
      );
      const attendanceMap = new Map<string, AttendanceRecord>();
      localAttendance.forEach((record) => attendanceMap.set(attendanceKey(record), record));
      remoteAttendance.forEach((record) => {
        const key = attendanceKey(record);
        const local = attendanceMap.get(key);
        const newer = local?.updatedAt && local.updatedAt > (record.updatedAt || '') ? local : record;
        attendanceMap.set(key, { ...newer, id: record.id });
      });
      const mergedAttendance = Array.from(attendanceMap.values());

      const remoteVoiceMemos = ((voiceData as any[]) || []).map((row) => ({
        id: row.id,
        ownerId: row.owner_id || currentUserId,
        ownerName: row.owner_name || 'User',
        title: row.title || 'Catatan Suara',
        transcript: row.transcript || '',
        summary: row.summary || '',
        keyPoints: Array.isArray(row.key_points) ? row.key_points : [],
        actionItems: Array.isArray(row.action_items) ? row.action_items : [],
        category: row.category || 'Umum',
        riskMitigation: Array.isArray(row.risk_mitigation) ? row.risk_mitigation : [],
        operationalContext: row.operational_context || undefined,
        audioUrl: row.audio_url || undefined,
        durationSeconds: Number(row.duration_seconds) || 0,
        createdAt: row.created_at || new Date().toISOString(),
      })) as VoiceMemoRecord[];

      const voiceMemoMap = new Map<string, VoiceMemoRecord>();
      this.getVoiceMemos()
        .filter((memo) => allowedOwnerIds.has(memo.ownerId || ''))
        .forEach((memo) => voiceMemoMap.set(memo.id, memo));
      remoteVoiceMemos.forEach((memo) => {
        const local = voiceMemoMap.get(memo.id);
        voiceMemoMap.set(memo.id, local?.createdAt && local.createdAt > memo.createdAt ? local : memo);
      });
      const mergedVoiceMemos = Array.from(voiceMemoMap.values()).sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );


      const remoteWorkAppraisals = ((appraisalData as any[]) || []).map((row) => ({
        id: row.id,
        ownerId: row.owner_id || currentUserId,
        ownerName: row.owner_name || 'User',
        projectId: row.project_id || null,
        evidenceFileUrl: row.evidence_file_url || row.screenshot_url || undefined,
        evidenceFileName: row.evidence_file_name || row.screenshot_name || undefined,
        jobRole: row.job_role || 'custom',
        jobRoleLabel: row.job_role_label || 'Spesialis',
        division: row.division || 'Umum',
        reportTitle: row.report_title || 'Bukti Kerja',
        periodDate: row.period_date || new Date().toISOString().slice(0, 10),
        metrics: row.metrics || {},
        linkUrl: row.link_url || undefined,
        screenshotUrl: row.evidence_file_url || row.screenshot_url || undefined,
        screenshotName: row.evidence_file_name || row.screenshot_name || undefined,
        notes: row.notes || undefined,
        score: Number(row.score) || 0,
        grade: (row.grade || 'C') as WorkAppraisalRecord['grade'],
        executiveSummary: row.executive_summary || '',
        industryBenchmarkReview: row.industry_benchmark_review || '',
        strengths: Array.isArray(row.strengths) ? row.strengths : [],
        improvements: Array.isArray(row.improvements) ? row.improvements : [],
        tacticalRecommendations: Array.isArray(row.tactical_recommendations) ? row.tactical_recommendations : [],
        createdAt: row.created_at || new Date().toISOString(),
      })) as WorkAppraisalRecord[];

      for (const record of remoteWorkAppraisals) {
        const evidenceUrl = record.evidenceFileUrl || record.screenshotUrl;
        if (!evidenceUrl) continue;
        const publicMarker = '/storage/v1/object/public/work-evidence/';
        const signedMarker = '/storage/v1/object/sign/work-evidence/';
        let storagePath = '';
        if (evidenceUrl.includes(publicMarker)) {
          storagePath = evidenceUrl.split(publicMarker)[1];
        } else if (evidenceUrl.includes(signedMarker)) {
          const signedPath = evidenceUrl.split(signedMarker)[1];
          storagePath = signedPath ? signedPath.split('?')[0] : '';
        }
        if (!storagePath) continue;
        try {
          storagePath = decodeURIComponent(storagePath);
        } catch {
          continue;
        }
        const { data: signedData } = await supabase.storage
          .from('work-evidence')
          .createSignedUrl(storagePath, record.ownerId === currentUserId ? 7 * 24 * 60 * 60 : 15 * 60);
        const signedUrl = signedData?.signedUrl;
        if (signedUrl || record.ownerId !== currentUserId) {
          record.evidenceFileUrl = signedUrl;
          record.screenshotUrl = signedUrl;
        }
      }

      const appraisalMap = new Map<string, WorkAppraisalRecord>();
      this.getWorkAppraisals()
        .filter((record) => allowedOwnerIds.has(record.ownerId || ''))
        .forEach((record) => appraisalMap.set(record.id, record));
      remoteWorkAppraisals.forEach((record) => {
        const local = appraisalMap.get(record.id);
        appraisalMap.set(record.id, local?.createdAt && local.createdAt > record.createdAt ? local : record);
      });
      const mergedWorkAppraisals = Array.from(appraisalMap.values()).sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
      if (!syncIsCurrent()) return null;

      const remoteEvidenceProfile: WorkEvidenceWorkspaceProfile | null = evidenceProfileRow
        ? {
            id: evidenceProfileRow.id,
            ownerId: evidenceProfileRow.owner_id || currentUserId,
            ownerName: evidenceProfileRow.owner_name || 'User',
            division: evidenceProfileRow.division || 'Umum',
            roleDescription: evidenceProfileRow.role_description || '',
            outputDescription: evidenceProfileRow.output_description || '',
            dashboardTitle: evidenceProfileRow.dashboard_title || 'Dashboard Bukti Kerja',
            dashboardSubtitle: evidenceProfileRow.dashboard_subtitle || '',
            analysisPrompt: evidenceProfileRow.analysis_prompt || '',
            accentColor: evidenceProfileRow.accent_color || 'violet',
            fields: Array.isArray(evidenceProfileRow.fields) ? evidenceProfileRow.fields : [],
            createdAt: evidenceProfileRow.created_at || new Date().toISOString(),
          }
        : null;

      if (remoteEvidenceProfile) {
        let profiles: Record<string, WorkEvidenceWorkspaceProfile> = {};
        try {
          profiles = JSON.parse(safeStorage.getItem(STORAGE_KEYS.WORK_EVIDENCE_PROFILE) || '{}');
        } catch {}
        if (currentUserId) profiles[currentUserId] = remoteEvidenceProfile;
        safeStorage.setItem(STORAGE_KEYS.WORK_EVIDENCE_PROFILE, JSON.stringify(profiles));
      }

      this.saveVoiceMemos(mergedVoiceMemos);
      this.saveWorkAppraisals(mergedWorkAppraisals);
      this.saveProjects(mergedProjects);
      const mergedEntries = canMergeSchedule && scheduleCacheIsCurrent() ? Array.from(entryMap.values()) : null;
      if (mergedEntries) this.saveEntries(mergedEntries);
      this.saveAttendance(mergedAttendance);

      return {
        projects: mergedProjects,
        entries: mergedEntries,
        attendance: mergedAttendance,
        teamConnections: connections,
        voiceMemos: mergedVoiceMemos,
        workAppraisals: mergedWorkAppraisals,
        workEvidenceProfile: remoteEvidenceProfile,
      };
    } catch (err) {
      console.error('Supabase connection error:', err);
      return null;
    }
  },

  // --- 3. CRUD PROYEK & CABANG PROGRAM ---
  getProjects(): Project[] {
    let list: Project[] = [];
    const rawV3 = safeStorage.getItem(STORAGE_KEYS.PROJECTS);
    if (rawV3) {
      try {
        const parsed = JSON.parse(rawV3);
        if (Array.isArray(parsed) && parsed.length > 0) list = parsed;
      } catch {}
    }

    // Auto-recovery: Jika di key v3 kosong, pulihkan dari storage key sebelumnya (v2 atau v1)
    if (rawV3 === null) {
      const fallbackKeys = ['jadwalpro_projects_v2', 'jadwalpro_projects', 'jadwalpro_projects_backup'];
      for (const k of fallbackKeys) {
        const oldRaw = safeStorage.getItem(k);
        if (oldRaw) {
          try {
            const parsed = JSON.parse(oldRaw);
            if (Array.isArray(parsed) && parsed.length > 0) {
              list = parsed;
              safeStorage.setItem(STORAGE_KEYS.PROJECTS, JSON.stringify(list));
              break;
            }
          } catch {}
        }
      }
    }

    const session = this.getSavedSession();
    if (!session) return [];
    return list
      .filter((project) => project.ownerId === session.id)
      .map((project) => ({
        ...project,
        programs: Array.isArray(project.programs) ? project.programs : [],
      }));
  },

  saveProjects(projects: Project[]): void {
    saveOwnerRecords(STORAGE_KEYS.PROJECTS, projects, this.getSavedSession()?.id);
  },

  createProject(
    name: string,
    color: string,
    programs: ProjectProgram[] = [],
    owner?: UserProfile | null
  ): Project[] {
    const activeOwner = owner || this.getSavedSession();
    const newProj: Project = {
      id: 'proj-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6),
      name: name.trim(),
      color,
      programs: programs || [],
      ownerId: activeOwner?.id || 'owner-demo-1',
      ownerName: activeOwner?.fullName || 'User',
      createdAt: new Date().toISOString(),
    };
    const updated = [...this.getProjects(), newProj];
    this.saveProjects(updated);

    if (supabase) {
      supabase
        .from('projects')
        .insert({
          id: newProj.id,
          name: newProj.name,
          color: newProj.color,
          programs: newProj.programs,
          owner_id: newProj.ownerId,
          owner_name: newProj.ownerName,
          created_at: newProj.createdAt,
        })
        .then(({ error }) => {
          if (error) console.error('Supabase insert project error:', error);
        });
    }

    return updated;
  },

  updateProject(
    id: string,
    name: string,
    color: string,
    programs?: ProjectProgram[]
  ): Project[] {
    const updated = this.getProjects().map((p) => {
      if (p.id !== id) return p;
      return {
        ...p,
        name: name.trim(),
        color,
        programs: programs !== undefined ? programs : p.programs || [],
      };
    });
    this.saveProjects(updated);

    if (supabase) {
      const target = updated.find((p) => p.id === id);
      supabase
        .from('projects')
        .update({
          name: name.trim(),
          color,
          programs: target?.programs || [],
        })
        .eq('id', id)
        .then(({ error }) => {
          if (error) console.error('Supabase update project error:', error);
        });
    }

    return updated;
  },

  addProgramToProject(projectId: string, programName: string): Project[] {
    const newProg: ProjectProgram = {
      id: 'prog-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 5),
      name: programName.trim(),
      createdAt: new Date().toISOString(),
    };
    const updated = this.getProjects().map((p) => {
      if (p.id !== projectId) return p;
      const currentProgs = p.programs || [];
      return { ...p, programs: [...currentProgs, newProg] };
    });
    this.saveProjects(updated);

    if (supabase) {
      const target = updated.find((p) => p.id === projectId);
      supabase
        .from('projects')
        .update({ programs: target?.programs || [] })
        .eq('id', projectId)
        .then(({ error }) => {
          if (error) console.error('Supabase add program error:', error);
        });
    }

    return updated;
  },

  removeProgramFromProject(projectId: string, programId: string): Project[] {
    const updated = this.getProjects().map((p) => {
      if (p.id !== projectId) return p;
      const filtered = (p.programs || []).filter((prog) => prog.id !== programId);
      return { ...p, programs: filtered };
    });
    this.saveProjects(updated);

    // Update entri tugas yang sebelumnya memakai program ini agar programId jadi null
    const updatedEntries = this.getEntries().map((e) =>
      e.projectId === projectId && e.programId === programId
        ? { ...e, programId: null, updatedAt: new Date().toISOString() }
        : e
    );
    this.saveEntries(updatedEntries);

    if (supabase) {
      const target = updated.find((p) => p.id === projectId);
      supabase
        .from('projects')
        .update({ programs: target?.programs || [] })
        .eq('id', projectId)
        .then(({ error }) => {
          if (error) console.error('Supabase remove program error:', error);
        });
    }

    return updated;
  },

  deleteProject(id: string): { projects: Project[]; entries: ScheduleEntry[] } {
    const updatedProjects = this.getProjects().filter((p) => p.id !== id);
    const updatedEntries = this.getEntries().map((e) =>
      e.projectId === id
        ? { ...e, projectId: null, programId: null, updatedAt: new Date().toISOString() }
        : e
    );

    this.saveProjects(updatedProjects);
    this.saveEntries(updatedEntries);

    if (supabase) {
      supabase
        .from('projects')
        .delete()
        .eq('id', id)
        .then(({ error }) => {
          if (error) console.error('Supabase delete project error:', error);
        });
    }

    return { projects: updatedProjects, entries: updatedEntries };
  },

  // --- 4. OPERASI CATATAN JADWAL & TUGAS ---
  getEntries(): ScheduleEntry[] {
    let list: ScheduleEntry[] = [];
    const rawV3 = safeStorage.getItem(STORAGE_KEYS.ENTRIES);
    if (rawV3) {
      try {
        const parsed = JSON.parse(rawV3);
        if (Array.isArray(parsed) && parsed.length > 0) list = parsed;
      } catch {}
    }

    // Auto-recovery: Jika di key v3 kosong, pulihkan dari storage key sebelumnya
    if (rawV3 === null) {
      const fallbackKeys = ['jadwalpro_entries_v2', 'jadwalpro_entries', 'jadwalpro_entries_backup'];
      for (const k of fallbackKeys) {
        const oldRaw = safeStorage.getItem(k);
        if (oldRaw) {
          try {
            const parsed = JSON.parse(oldRaw);
            if (Array.isArray(parsed) && parsed.length > 0) {
              list = parsed;
              safeStorage.setItem(STORAGE_KEYS.ENTRIES, JSON.stringify(list));
              break;
            }
          } catch {}
        }
      }
    }

    const session = this.getSavedSession();
    if (!session) return [];
    return list.filter((entry) => entry.ownerId === session.id);
  },

  saveEntries(entries: ScheduleEntry[]): void {
    scheduleCacheVersion++;
    saveOwnerRecords(STORAGE_KEYS.ENTRIES, entries, this.getSavedSession()?.id);
  },

  saveEntry(entry: ScheduleEntry): void {
    const all = this.getEntries();
    const idx = all.findIndex((e) => e.id === entry.id);
    if (idx >= 0) all[idx] = entry;
    else all.unshift(entry);
    this.saveEntries(all);
  },

  createEntry(
    payload: {
      id?: string;
      date: string;
      title: string;
      projectId: string | null;
      programId?: string | null;
      status: EntryStatus;
      notes: string;
      completedDate?: string | null;
      durationDays?: number;
      originIdeaId?: string | null;
    },
    owner?: UserProfile | null
  ): ScheduleEntry[] {
    const activeOwner = owner || this.getSavedSession();
    const now = new Date().toISOString();
    const newEntry: ScheduleEntry = {
      id: payload.id || ('ent-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6)),
      date: payload.date,
      completedDate: payload.completedDate || (payload.status === 'selesai' ? payload.date : null),
      durationDays: payload.durationDays || (payload.status === 'selesai' ? 1 : undefined),
      originIdeaId: payload.originIdeaId || null,
      title: payload.title.trim(),
      projectId: payload.projectId,
      programId: payload.programId || null,
      status: payload.status,
      notes: payload.notes.trim(),
      ownerId: activeOwner?.id || 'owner-demo-1',
      ownerName: activeOwner?.fullName || 'User',
      ownerPhone: activeOwner?.phone || '',
      ownerEmail: activeOwner?.email || '',
      createdAt: now,
      updatedAt: now,
    };
    const updated = [...this.getEntries(), newEntry];
    this.saveEntries(updated);

    if (supabase) {
      trackScheduleWrite(supabase
        .from('schedule_entries')
        .insert({
          id: newEntry.id,
          entry_date: newEntry.date,
          completed_date: newEntry.completedDate,
          suspended_date: newEntry.suspendedDate || null,
          duration_days: newEntry.durationDays,
          additional_tasks: packAdditionalTasksWithMeta(newEntry),
          title: newEntry.title,
          project_id: newEntry.projectId,
          program_id: newEntry.programId,
          status: newEntry.status,
          notes: newEntry.notes,
          owner_id: newEntry.ownerId,
          owner_name: newEntry.ownerName,
          owner_phone: newEntry.ownerPhone,
          owner_email: newEntry.ownerEmail,
          created_at: newEntry.createdAt,
          updated_at: newEntry.updatedAt,
        })
        .then(({ error }) => {
          if (error) console.warn('Supabase insert entry error:', error.message);
        }));
    }

    return updated;
  },

  updateEntry(
    id: string,
    payload: Partial<
      Omit<ScheduleEntry, 'id' | 'createdAt' | 'ownerId' | 'ownerName' | 'ownerPhone' | 'ownerEmail'>
    >
  ): ScheduleEntry[] {
    const now = new Date().toISOString();
    const current = this.getEntries();
    const updated = current.map((e) =>
      e.id === id ? { ...e, ...payload, updatedAt: now } : e
    );
    this.saveEntries(updated);
    const updatedTarget = updated.find((e) => e.id === id);

    if (supabase && updatedTarget) {
      const dbUpdate: Record<string, unknown> = {
        updated_at: now,
      };
      if (payload.date !== undefined) dbUpdate.entry_date = payload.date;
      if (payload.title !== undefined) dbUpdate.title = payload.title;
      if (payload.projectId !== undefined) dbUpdate.project_id = payload.projectId;
      if (payload.programId !== undefined) dbUpdate.program_id = payload.programId;
      if (payload.status !== undefined) dbUpdate.status = payload.status;
      if (payload.notes !== undefined) dbUpdate.notes = payload.notes;
      if (payload.completedDate !== undefined) dbUpdate.completed_date = payload.completedDate;
      if (payload.suspendedDate !== undefined) dbUpdate.suspended_date = payload.suspendedDate;
      if (payload.durationDays !== undefined) dbUpdate.duration_days = payload.durationDays;
      if (
        payload.originIdeaId !== undefined ||
        payload.additionalTasks !== undefined ||
        payload.pausePeriods !== undefined ||
        payload.revisionCycles !== undefined ||
        payload.dayStatusMap !== undefined
      ) {
        dbUpdate.additional_tasks = packAdditionalTasksWithMeta(updatedTarget);
      }

      supabase
        .from('schedule_entries')
        .update(dbUpdate)
        .eq('id', id)
        .then(({ error }) => {
          if (error) {
            console.error('Supabase update entry error (Pastikan migrasi SQL check constraint sudah dijalankan):', error.message);
          }
        });
    }

    return updated;
  },

  deleteEntry(id: string): ScheduleEntry[] {
    const updated = this.getEntries().filter((e) => e.id !== id);
    this.saveEntries(updated);

    if (supabase) {
      trackScheduleWrite(supabase
        .from('schedule_entries')
        .delete()
        .eq('id', id)
        .then(({ error }) => {
          if (error) console.error('Supabase delete entry error:', error);
        }));
    }

    return updated;
  },

  // --- 5. OPERASI TOLAK UKUR KERJA & KEHADIRAN ---
  getWorkPolicy(): WorkPolicy {
    const ownerId = this.getSavedSession()?.id;
    const raw = ownerId ? safeStorage.getItem(`${STORAGE_KEYS.WORK_POLICY}:${ownerId}`) : null;
    if (!raw) return { ...DEFAULT_WORK_POLICY };
    try {
      const parsed = JSON.parse(raw);
      return { ...DEFAULT_WORK_POLICY, ...parsed };
    } catch {
      return { ...DEFAULT_WORK_POLICY };
    }
  },

  saveWorkPolicy(policy: WorkPolicy): WorkPolicy {
    const ownerId = this.getSavedSession()?.id;
    if (ownerId) safeStorage.setItem(`${STORAGE_KEYS.WORK_POLICY}:${ownerId}`, JSON.stringify(policy));
    return policy;
  },

  getAttendance(): AttendanceRecord[] {
    const raw = safeStorage.getItem(STORAGE_KEYS.ATTENDANCE);
    if (!raw) return [];
    try {
      const list = JSON.parse(raw);
      if (!Array.isArray(list)) return [];
      const session = this.getSavedSession();
      if (!session) return [];
      return list.filter((attendance) =>
        attendance.ownerId === session.id
      );
    } catch {
      return [];
    }
  },

  saveAttendance(records: AttendanceRecord[]): void {
    saveOwnerRecords(STORAGE_KEYS.ATTENDANCE, records, this.getSavedSession()?.id);
  },

  async recordAttendance(
    payload: {
      date: string;
      type: AttendanceType;
      checkInTime?: string | null;
      checkOutTime?: string | null;
      checkInPhoto?: string | null;
      checkInLocation?: string | null;
      checkOutPhoto?: string | null;
      checkOutLocation?: string | null;
      regularWorkHours?: number;
      overtimeHours?: number;
      shiftCategory?: WorkShiftCategory;
      shiftNotes?: string;
      isLate?: boolean;
      lateReason?: string;
      isOvertimeConfirmed?: boolean;
      overtimeReason?: string;
      notes?: string;
    },
    owner?: UserProfile | null
  ): Promise<AttendanceRecord[]> {
    const activeOwner = owner || this.getSavedSession();
    const ownerId = activeOwner?.id || 'owner-demo-1';
    const ownerName = activeOwner?.fullName || 'User';

    const records = this.getAttendance();
    let existingIndex = records.findIndex(
      (r) => r.date === payload.date && r.ownerId === ownerId
    );
    if (existingIndex < 0 && (ownerId === 'owner-local-admin' || ownerId === 'owner-demo-1')) {
      existingIndex = records.findIndex(
        (r) =>
          r.date === payload.date &&
          (r.ownerId === 'owner-local-admin' ||
            r.ownerId === 'owner-demo-1' ||
            (r.ownerName && r.ownerName.toLowerCase() === ownerName.toLowerCase()))
      );
    }

    const policy = this.getWorkPolicy();
    const stdInFallback = policy.standardCheckInTime || '08:00';

    let duration = 0;
    const inTime =
      payload.checkInTime !== undefined
        ? payload.checkInTime
        : existingIndex >= 0 && records[existingIndex].checkInTime
        ? records[existingIndex].checkInTime
        : payload.checkOutTime
        ? stdInFallback
        : null;
    const outTime =
      payload.checkOutTime !== undefined
        ? payload.checkOutTime
        : existingIndex >= 0
        ? records[existingIndex].checkOutTime
        : null;
    // Toleransi keterlambatan (bisa 0 menit untuk mode ketat / manual)
    const lateTolerance = policy.lateToleranceMinutes !== undefined ? policy.lateToleranceMinutes : 15;
    let isLate = payload.isLate !== undefined ? payload.isLate : false;
    if (payload.isLate === undefined && inTime && policy.standardCheckInTime) {
      const [stdH, stdM] = policy.standardCheckInTime.split(':').map(Number);
      const [actH, actM] = inTime.split(':').map(Number);
      const limitMinutes = stdH * 60 + stdM + lateTolerance;
      const actMinutes = actH * 60 + actM;
      if (actMinutes > limitMinutes) {
        isLate = true;
      }
    }

    // Tolak Ukur Jam Baku Kerja
    const stdInStr = policy.standardCheckInTime || '08:00';
    const stdOutStr = policy.standardCheckOutTime || '17:00';
    const [stdInH, stdInM] = stdInStr.split(':').map(Number);
    const [stdOutH, stdOutM] = stdOutStr.split(':').map(Number);
    const stdInTotalMin = stdInH * 60 + stdInM;
    const stdOutTotalMin = stdOutH * 60 + stdOutM;

    // Deteksi apakah hari ini merupakan Hari Libur (Weekend berdasarkan workDaysPerWeek)
    const entryDateObj = new Date(payload.date + 'T00:00:00');
    const dayOfWeek = entryDateObj.getDay(); // 0 = Minggu, 6 = Sabtu
    const isDayOff = dayOfWeek === 0 || (policy.workDaysPerWeek <= 5 && dayOfWeek === 6);

    // KALKULASI JAM KERJA BERSIH & LEMBUR: SELALU BULAT GENAP PER JAM (TANPA KOMA DESIMAL)
    // Contoh: Hadir reguler = 8 jam genap. Lembur 1 jam = total 9 jam genap.
    let earlyOtHours = 0;
    let lateOtHours = 0;

    if (inTime) {
      const [hIn, mIn] = inTime.split(':').map(Number);
      const inMin = hIn * 60 + mIn;
      if (inMin < stdInTotalMin) {
        // Masuk lebih awal dari jam baku (misal jam 7 masuk vs jam 8 baku = 60 menit = 1 jam lembur)
        const diffEarly = stdInTotalMin - inMin;
        earlyOtHours = Math.max(0, Math.round(diffEarly / 60));
      }
    }

    if (outTime) {
      const [hOut, mOut] = outTime.split(':').map(Number);
      const outMin = hOut * 60 + mOut;
      if (outMin > stdOutTotalMin) {
        // Pulang lebih lama dari jam baku (misal jam 18 pulang vs jam 17 baku = 60 menit = 1 jam lembur, jam 19 = 2 jam)
        const diffLate = outMin - stdOutTotalMin;
        lateOtHours = Math.max(0, Math.round(diffLate / 60));
      }
    }

    let rawDurationHours = 0;
    if (inTime && outTime) {
      const [hIn, mIn] = inTime.split(':').map(Number);
      const [hOut, mOut] = outTime.split(':').map(Number);
      let diffMinutes = hOut * 60 + mOut - (hIn * 60 + mIn);
      if (diffMinutes < 0) {
        // Mendukung shift malam / pulang lewat tengah malam
        diffMinutes += 24 * 60;
      }
      const grossHours = Math.max(0, diffMinutes / 60);
      const breakDeduction = policy.breakDurationHours || 0;
      const netHours = grossHours > breakDeduction ? grossHours - breakDeduction : grossHours;
      rawDurationHours = Math.round(netHours);
    }

    const now = new Date().toISOString();
    let updatedItem: AttendanceRecord;
    let updatedList: AttendanceRecord[];

    let regHours = 0;
    let otHours = 0;
    let autoShiftCategory: WorkShiftCategory = 'normal';
    let autoShiftNote = '';

    if (isDayOff) {
      // HARI LIBUR: SELURUH JAM KERJA ADALAH LEMBUR PENUH (GENAP PER JAM)
      regHours = 0;
      otHours = payload.overtimeHours !== undefined ? Math.round(payload.overtimeHours) : (rawDurationHours > 0 ? rawDurationHours : Math.max(1, earlyOtHours + lateOtHours));
      duration = otHours;
      autoShiftCategory = 'lembur_penuh';
      autoShiftNote = `Lembur Hari Libur / Akhir Pekan (${dayOfWeek === 0 ? 'Minggu' : 'Sabtu'}) - ${otHours} Jam Genap`;
    } else {
      // HARI KERJA REGULER: JAM BERSIH GENAP PER JAM (CONTOH 8 JAM, LEMBUR 1 JAM = 9 JAM)
      const targetDailyHours = Math.round(policy.targetDailyWorkHours || 8.0);
      
      // Jika user eksplisit mengonfirmasi jam lembur
      const confirmedOt = payload.overtimeHours !== undefined ? Math.round(payload.overtimeHours) : (earlyOtHours + lateOtHours);
      otHours = Math.max(0, confirmedOt);

      // Jam kerja reguler bersih dibulatkan genap ke target harian (misal 8 jam)
      if (inTime && outTime) {
        regHours = Math.min(targetDailyHours, Math.max(1, rawDurationHours - otHours));
        if (regHours <= 0) regHours = targetDailyHours;
      } else {
        regHours = targetDailyHours;
      }

      duration = regHours + otHours; // Genap per jam: 8, 9, 10, dst.
      autoShiftCategory = otHours > 0 ? (earlyOtHours > 0 && lateOtHours === 0 ? 'lembur_awal' : 'lembur_akhir') : 'normal';
      autoShiftNote = otHours > 0 ? `Shift Reguler ${regHours}j + Lembur ${otHours}j (Total ${duration} Jam Genap)` : 'Shift Normal';
    }

    if (existingIndex >= 0) {
      const prev = records[existingIndex];
      updatedItem = {
        ...prev,
        ownerId,
        ownerName,
        type: payload.type,
        checkInTime: inTime,
        checkOutTime: outTime,
        workDurationHours: payload.type === 'hadir' ? duration : 0,
        regularWorkHours: payload.type === 'hadir' ? (payload.regularWorkHours !== undefined ? payload.regularWorkHours : regHours) : 0,
        overtimeHours: payload.type === 'hadir' ? (payload.overtimeHours !== undefined ? payload.overtimeHours : otHours) : 0,
        shiftCategory: payload.shiftCategory || autoShiftCategory,
        shiftNotes: payload.shiftNotes !== undefined ? payload.shiftNotes : autoShiftNote,
        checkInPhoto: payload.checkInPhoto !== undefined ? payload.checkInPhoto : prev.checkInPhoto,
        checkInLocation: payload.checkInLocation !== undefined ? payload.checkInLocation : prev.checkInLocation,
        checkOutPhoto: payload.checkOutPhoto !== undefined ? payload.checkOutPhoto : prev.checkOutPhoto,
        checkOutLocation: payload.checkOutLocation !== undefined ? payload.checkOutLocation : prev.checkOutLocation,
        isLate: payload.type === 'hadir' ? isLate : false,
        lateReason: payload.lateReason !== undefined ? payload.lateReason : prev.lateReason || '',
        isOvertimeConfirmed: payload.isOvertimeConfirmed !== undefined ? payload.isOvertimeConfirmed : prev.isOvertimeConfirmed || false,
        overtimeReason: payload.overtimeReason !== undefined ? payload.overtimeReason : prev.overtimeReason || '',
        notes: payload.notes !== undefined ? payload.notes : prev.notes,
        updatedAt: now,
      };
      updatedList = [...records];
      updatedList[existingIndex] = updatedItem;
    } else {
      updatedItem = {
        id: 'att-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6),
        ownerId,
        ownerName,
        date: payload.date,
        type: payload.type,
        checkInTime: inTime,
        checkOutTime: outTime,
        workDurationHours: payload.type === 'hadir' ? duration : 0,
        regularWorkHours: payload.type === 'hadir' ? (payload.regularWorkHours !== undefined ? payload.regularWorkHours : regHours) : 0,
        overtimeHours: payload.type === 'hadir' ? (payload.overtimeHours !== undefined ? payload.overtimeHours : otHours) : 0,
        shiftCategory: payload.shiftCategory || autoShiftCategory,
        shiftNotes: payload.shiftNotes || autoShiftNote || 'Shift normal',
        checkInPhoto: payload.checkInPhoto || null,
        checkInLocation: payload.checkInLocation || null,
        checkOutPhoto: payload.checkOutPhoto || null,
        checkOutLocation: payload.checkOutLocation || null,
        isLate: payload.type === 'hadir' ? isLate : false,
        lateReason: payload.lateReason || '',
        isOvertimeConfirmed: payload.isOvertimeConfirmed || false,
        overtimeReason: payload.overtimeReason || '',
        notes: payload.notes || (payload.type === 'hadir' ? 'Check-in hadir harian.' : ''),
        createdAt: now,
        updatedAt: now,
      };
      updatedList = [...records, updatedItem];
    }

    this.saveAttendance(updatedList);

    if (supabase) {
      const dbPayload = {
        owner_id: updatedItem.ownerId,
        owner_name: updatedItem.ownerName,
        entry_date: updatedItem.date,
        type: updatedItem.type,
        check_in_time: updatedItem.checkInTime,
        check_out_time: updatedItem.checkOutTime,
        work_duration_hours: updatedItem.workDurationHours,
        regular_work_hours: updatedItem.regularWorkHours,
        overtime_hours: updatedItem.overtimeHours,
        shift_category: updatedItem.shiftCategory,
        shift_notes: updatedItem.shiftNotes,
        check_in_photo: updatedItem.checkInPhoto,
        check_in_location: updatedItem.checkInLocation,
        check_out_photo: updatedItem.checkOutPhoto,
        check_out_location: updatedItem.checkOutLocation,
        is_late: updatedItem.isLate || false,
        late_reason: updatedItem.lateReason || '',
        is_overtime_confirmed: updatedItem.isOvertimeConfirmed || false,
        overtime_reason: updatedItem.overtimeReason || '',
        notes: updatedItem.notes,
        updated_at: now,
      };

      try {
        const { data, error } = await supabase
          .from('attendance')
          .upsert(dbPayload, { onConflict: 'owner_id,entry_date' })
          .select('id')
          .single();
        if (error) throw error;
        if (this.getSavedSession()?.id !== updatedItem.ownerId) return updatedList;

        const synced = this.getAttendance().map((record) =>
          attendanceKey(record) === attendanceKey(updatedItem) ? { ...record, id: data.id } : record
        );
        this.saveAttendance(synced);
        return synced;
      } catch (err) {
        console.error('Supabase attendance save error:', err);
      }
    }

    return updatedList;
  },

  deleteAttendance(id: string): AttendanceRecord[] {
    const updated = this.getAttendance().filter((a) => a.id !== id);
    this.saveAttendance(updated);

    if (supabase) {
      supabase
        .from('attendance')
        .delete()
        .eq('id', id)
        .then(({ error }) => {
          if (error) console.error('Supabase delete attendance error:', error);
        });
    }

    return updated;
  },

  // --- 6. OPERASI JADWAL PENGINGAT (REMINDERS & ALARMS) ---
  getReminders(): ReminderItem[] {
    const raw = safeStorage.getItem(STORAGE_KEYS.REMINDERS);
    if (!raw) return [];
    try {
      const list = JSON.parse(raw);
      if (!Array.isArray(list)) return [];
      const session = this.getSavedSession();
      if (!session) return [];
      return list.filter(
        (reminder) =>
          !reminder.ownerId ||
          reminder.ownerId === session.id ||
          reminder.ownerId === 'owner-demo-1'
      );
    } catch {
      return [];
    }
  },

  saveReminders(reminders: ReminderItem[]): void {
    safeStorage.setItem(STORAGE_KEYS.REMINDERS, JSON.stringify(reminders));
  },

  createReminder(
    payload: Omit<ReminderItem, 'id' | 'createdAt' | 'ownerId' | 'ownerName'>,
    owner?: UserProfile | null
  ): ReminderItem[] {
    const activeOwner = owner || this.getSavedSession();
    const newRem: ReminderItem = {
      id: 'rem-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 5),
      ownerId: activeOwner?.id || 'owner-demo-1',
      ownerName: activeOwner?.fullName || 'User',
      title: payload.title.trim(),
      date: payload.date,
      startTime: payload.startTime,
      endTime: payload.endTime,
      notifyBeforeMinutes: payload.notifyBeforeMinutes || 0,
      notes: payload.notes?.trim() || '',
      isActive: payload.isActive !== undefined ? payload.isActive : true,
      isTriggered: false,
      createdAt: new Date().toISOString(),
    };
    const updated = [newRem, ...this.getReminders()];
    this.saveReminders(updated);

    if (supabase) {
      supabase.from('reminders').insert({
        id: newRem.id,
        owner_id: newRem.ownerId,
        owner_name: newRem.ownerName,
        title: newRem.title,
        reminder_date: newRem.date,
        start_time: newRem.startTime,
        end_time: newRem.endTime,
        notify_before_minutes: newRem.notifyBeforeMinutes,
        notes: newRem.notes,
        is_active: newRem.isActive,
        created_at: newRem.createdAt,
      }).then(({ error }) => {
        if (error) console.warn('Supabase insert reminder notice:', error.message);
      });
    }

    return updated;
  },

  updateReminder(
    id: string,
    payload: Partial<Omit<ReminderItem, 'id' | 'createdAt' | 'ownerId' | 'ownerName'>>
  ): ReminderItem[] {
    const updated = this.getReminders().map((r) =>
      r.id === id ? { ...r, ...payload } : r
    );
    this.saveReminders(updated);

    if (supabase) {
      supabase
        .from('reminders')
        .update(payload)
        .eq('id', id)
        .then(({ error }) => {
          if (error) console.warn('Supabase update reminder notice:', error.message);
        });
    }

    return updated;
  },

  deleteReminder(id: string): ReminderItem[] {
    const updated = this.getReminders().filter((r) => r.id !== id);
    this.saveReminders(updated);

    if (supabase) {
      supabase.from('reminders').delete().eq('id', id).then(({ error }) => {
        if (error) console.warn('Supabase delete reminder notice:', error.message);
      });
    }

    return updated;
  },

  toggleReminderActive(id: string): ReminderItem[] {
    const current = this.getReminders();
    const updated = current.map((r) =>
      r.id === id ? { ...r, isActive: !r.isActive } : r
    );
    this.saveReminders(updated);
    return updated;
  },

  // --- 7. OPERASI EVALUASI PERFORMA AI & SARAN TERPADU ---
  getAIPerformances(): AIPerformanceRecord[] {
    const raw = safeStorage.getItem(STORAGE_KEYS.AI_PERFORMANCES);
    if (!raw) return [];
    try {
      const list = JSON.parse(raw);
      return Array.isArray(list) ? list : [];
    } catch {
      return [];
    }
  },

  saveAIPerformances(records: AIPerformanceRecord[]): void {
    safeStorage.setItem(STORAGE_KEYS.AI_PERFORMANCES, JSON.stringify(records));
  },

  addAIPerformance(record: AIPerformanceRecord): AIPerformanceRecord[] {
    const current = this.getAIPerformances();
    const updated = [record, ...current];
    this.saveAIPerformances(updated);

    if (supabase) {
      supabase
        .from('ai_performance')
        .insert({
          id: record.id,
          owner_id: record.ownerId,
          owner_name: record.ownerName,
          image_url: record.imageUrl,
          image_name: record.imageName,
          score: record.score,
          summary: record.summary,
          strengths: record.strengths,
          improvements: record.improvements,
          recommendations: record.recommendations,
          analyzed_date_range: record.analyzedDateRange,
          created_at: record.createdAt,
        })
        .then(({ error }) => {
          if (error) console.warn('Supabase ai_performance insert notice:', error.message);
        });
    }

    return updated;
  },

  deleteAIPerformance(id: string): AIPerformanceRecord[] {
    const updated = this.getAIPerformances().filter((r) => r.id !== id);
    this.saveAIPerformances(updated);

    if (supabase) {
      supabase
        .from('ai_performance')
        .delete()
        .eq('id', id)
        .then(({ error }) => {
          if (error) console.warn('Supabase ai_performance delete notice:', error.message);
        });
    }

    return updated;
  },


  // --- 8. CATATAN SUARA, TRANSKRIPSI & KESIMPULAN AI (LOCAL FIRST + SUPABASE SYNC) ---
  getVoiceMemos(): VoiceMemoRecord[] {
    const raw = safeStorage.getItem(STORAGE_KEYS.VOICE_MEMOS);
    if (!raw) return [];
    try {
      const list = JSON.parse(raw);
      if (!Array.isArray(list)) return [];
      const session = this.getSavedSession();
      if (!session) return [];
      return list.filter((memo) => memo.ownerId === session.id);
    } catch {
      return [];
    }
  },

  saveVoiceMemos(memos: VoiceMemoRecord[]): void {
    saveOwnerRecords(STORAGE_KEYS.VOICE_MEMOS, memos, this.getSavedSession()?.id);
  },

  addVoiceMemo(memo: VoiceMemoRecord): VoiceMemoRecord[] {
    const current = this.getVoiceMemos();
    const session = this.getSavedSession();
    const ownedMemo: VoiceMemoRecord = {
      ...memo,
      ownerId: memo.ownerId || session?.id,
      ownerName: memo.ownerName || session?.fullName,
    };
    const updated = [ownedMemo, ...current.filter((m) => m.id !== memo.id)];
    this.saveVoiceMemos(updated);

    if (supabase) {
      supabase
        .from('voice_memos')
        .upsert({
          id: ownedMemo.id,
          owner_id: ownedMemo.ownerId || session?.id || 'owner-default',
          owner_name: ownedMemo.ownerName || session?.fullName || 'User',
          title: ownedMemo.title,
          transcript: ownedMemo.transcript,
          summary: ownedMemo.summary,
          category: ownedMemo.category || 'Umum',
          key_points: ownedMemo.keyPoints || [],
          action_items: ownedMemo.actionItems || [],
          risk_mitigation: ownedMemo.riskMitigation || [],
          duration_seconds: ownedMemo.durationSeconds || 0,
          audio_url: ownedMemo.audioUrl && /^https?:\/\//i.test(ownedMemo.audioUrl)
            ? ownedMemo.audioUrl
            : null,
          created_at: ownedMemo.createdAt,
        })
        .then(({ error }) => {
          if (error) console.warn('Supabase voice_memos sync notice:', error.message);
        });
    }

    return updated;
  },

  deleteVoiceMemo(id: string): VoiceMemoRecord[] {
    const updated = this.getVoiceMemos().filter((m) => m.id !== id);
    this.saveVoiceMemos(updated);

    if (supabase) {
      supabase
        .from('voice_memos')
        .delete()
        .eq('id', id)
        .then(({ error }) => {
          if (error) console.warn('Supabase voice_memos delete notice:', error.message);
        });
    }

    return updated;
  },

  // --- 9. SISTEM REPORT HASIL PEKERJAAN & PENILAIAN KINERJA AI PRO (LOCAL FIRST + SUPABASE SYNC) ---
  getWorkAppraisals(): WorkAppraisalRecord[] {
    const raw = safeStorage.getItem(STORAGE_KEYS.WORK_APPRAISALS);
    if (!raw) return [];
    try {
      const list = JSON.parse(raw);
      if (!Array.isArray(list)) return [];
      const session = this.getSavedSession();
      if (!session) return [];
      return list.filter((record) => record.ownerId === session.id);
    } catch {
      return [];
    }
  },

  saveWorkAppraisals(records: WorkAppraisalRecord[]): void {
    saveOwnerRecords(STORAGE_KEYS.WORK_APPRAISALS, records, this.getSavedSession()?.id);
  },

  async uploadWorkEvidence(
    file: File,
    ownerId: string
  ): Promise<{ url: string | null; path: string | null; error?: string }> {
    if (!supabase) return { url: null, path: null, error: 'Supabase belum dikonfigurasi' };
    if (!file.type.startsWith('image/')) {
      return { url: null, path: null, error: 'File bukti harus berupa gambar' };
    }

    const extension = file.name.includes('.')
      ? file.name.split('.').pop()?.toLowerCase() || 'jpg'
      : 'jpg';
    const safeExtension = extension.replace(/[^a-zA-Z0-9]/g, '') || 'jpg';
    const path = `${ownerId}/${Date.now()}-${Math.random().toString(36).slice(2)}.${safeExtension}`;
    const { error } = await supabase.storage
      .from('work-evidence')
      .upload(path, file, {
        cacheControl: '3600',
        upsert: false,
        contentType: file.type,
      });

    if (error) return { url: null, path: null, error: error.message };

    const { data: signedData, error: signedError } = await supabase.storage
      .from('work-evidence')
      .createSignedUrl(path, 60 * 60 * 24 * 7);
    if (signedError) return { url: null, path: null, error: signedError.message };
    return { url: signedData?.signedUrl || null, path };
  },

  addWorkAppraisal(record: WorkAppraisalRecord): WorkAppraisalRecord[] {
    const current = this.getWorkAppraisals();
    const updated = [record, ...current.filter((r) => r.id !== record.id)];
    this.saveWorkAppraisals(updated);

    if (supabase) {
      supabase
        .from('work_appraisals')
        .upsert({
          id: record.id,
          owner_id: record.ownerId,
          owner_name: record.ownerName,
          job_role: record.jobRole,
          job_role_label: record.jobRoleLabel,
          division: record.division,
          report_title: record.reportTitle,
          period_date: record.periodDate,
          metrics: record.metrics,
          link_url: record.linkUrl,
          screenshot_url: /^https?:\/\//i.test(record.evidenceFileUrl || record.screenshotUrl || '')
            ? (record.evidenceFileUrl || record.screenshotUrl)
            : null,
          screenshot_name: record.evidenceFileName || record.screenshotName,
          notes: record.notes,
          score: record.score,
          grade: record.grade,
          executive_summary: record.executiveSummary,
          industry_benchmark_review: record.industryBenchmarkReview,
          strengths: record.strengths,
          improvements: record.improvements,
          tactical_recommendations: record.tacticalRecommendations,
          created_at: record.createdAt,
        })
        .then(({ error }) => {
          if (error) console.warn('Supabase work_appraisals sync notice:', error.message);
        });
    }

    return updated;
  },

  getWorkEvidenceProfile(ownerId: string): WorkEvidenceWorkspaceProfile | null {
    const raw = safeStorage.getItem(STORAGE_KEYS.WORK_EVIDENCE_PROFILE);
    if (!raw) return null;
    try {
      const profiles = JSON.parse(raw) as Record<string, WorkEvidenceWorkspaceProfile>;
      return profiles[ownerId] || null;
    } catch {
      return null;
    }
  },

  saveWorkEvidenceProfile(profile: WorkEvidenceWorkspaceProfile): WorkEvidenceWorkspaceProfile {
    let profiles: Record<string, WorkEvidenceWorkspaceProfile> = {};
    try {
      profiles = JSON.parse(safeStorage.getItem(STORAGE_KEYS.WORK_EVIDENCE_PROFILE) || '{}');
    } catch {}
    profiles[profile.ownerId] = profile;
    safeStorage.setItem(STORAGE_KEYS.WORK_EVIDENCE_PROFILE, JSON.stringify(profiles));

    if (supabase) {
      supabase
        .from('work_evidence_profiles')
        .upsert({
          id: profile.id,
          owner_id: profile.ownerId,
          owner_name: profile.ownerName,
          division: profile.division,
          role_description: profile.roleDescription,
          output_description: profile.outputDescription,
          dashboard_title: profile.dashboardTitle,
          dashboard_subtitle: profile.dashboardSubtitle,
          analysis_prompt: profile.analysisPrompt,
          accent_color: profile.accentColor,
          fields: profile.fields,
          created_at: profile.createdAt,
        }, { onConflict: 'owner_id' })
        .then(({ error }) => {
          if (error) console.warn('Supabase work evidence profile sync notice:', error.message);
        });
    }
    return profile;
  },

  deleteWorkAppraisal(id: string): WorkAppraisalRecord[] {
    const current = this.getWorkAppraisals();
    const removed = current.find((r) => r.id === id);
    const updated = current.filter((r) => r.id !== id);
    this.saveWorkAppraisals(updated);

    if (supabase) {
      const evidenceUrl = removed?.evidenceFileUrl || removed?.screenshotUrl;
      if (evidenceUrl) {
        const marker = evidenceUrl.includes('/storage/v1/object/sign/work-evidence/')
          ? '/storage/v1/object/sign/work-evidence/'
          : evidenceUrl.includes('/storage/v1/object/public/work-evidence/')
            ? '/storage/v1/object/public/work-evidence/'
            : null;
        if (marker) {
          const storagePath = evidenceUrl.split(marker)[1]?.split('?')[0];
          if (storagePath) {
          supabase.storage.from('work-evidence').remove([decodeURIComponent(storagePath)]).then(({ error }) => {
            if (error) console.warn('Supabase work evidence delete notice:', error.message);
          });
          }
        }
      }
      supabase
        .from('work_appraisals')
        .delete()
        .eq('id', id)
        .then(({ error }) => {
          if (error) console.warn('Supabase work_appraisals delete notice:', error.message);
        });
    }

    return updated;
  },
  // --- 11. BANK IDE & CATATAN RENCANA (IDEAS TO CALENDAR) ---
  getIdeas(): IdeaItem[] {
    const ownerId = this.getSavedSession()?.id;
    if (!ownerId) return [];
    const raw = safeStorage.getItem(STORAGE_KEYS.IDEAS);
    if (!raw) return [];
    try {
      const stored = JSON.parse(raw);
      return Array.isArray(stored) ? stored.filter((idea) => idea?.ownerId === ownerId) : [];
    } catch {
      return [];
    }
  },

  saveIdea(idea: IdeaItem): void {
    const ownerId = this.getSavedSession()?.id;
    if (!ownerId || idea.ownerId !== ownerId) return;
    const list = this.getIdeas();
    const idx = list.findIndex((i) => i.id === idea.id);
    if (idx >= 0) {
      list[idx] = { ...idea, updatedAt: new Date().toISOString() };
    } else {
      list.unshift({ ...idea, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() });
    }
    saveOwnerRecords(STORAGE_KEYS.IDEAS, list, ownerId);
  },

  deleteIdea(id: string): void {
    const ownerId = this.getSavedSession()?.id;
    if (!ownerId) return;
    const list = this.getIdeas().filter((i) => i.id !== id);
    saveOwnerRecords(STORAGE_KEYS.IDEAS, list, ownerId);
  },

  // --- 12. SISTEM LANGGANAN (TRIAL 7 HARI / INVITE 28 HARI / QRIS 30 HARI) ---
  getAllSubscriptions(): Record<string, SubscriptionInfo> {
    const raw = safeStorage.getItem(STORAGE_KEYS.SUBSCRIPTIONS);
    if (!raw) return {};
    try {
      return JSON.parse(raw) || {};
    } catch {
      return {};
    }
  },

  saveAllSubscriptions(map: Record<string, SubscriptionInfo>): void {
    safeStorage.setItem(STORAGE_KEYS.SUBSCRIPTIONS, JSON.stringify(map));
  },

  async fetchRemoteSubscription(userId: string): Promise<SubscriptionInfo | null> {
    if (!supabase) return null;
    const { data, error } = await supabase
      .from('subscriptions')
      .select('*')
      .eq('user_id', userId)
      .maybeSingle();
    if (error) {
      console.warn('Supabase subscription fetch notice:', error.message);
      return null;
    }
    if (!data) return null;

    const expiresAt = data.expires_at || data.current_period_end;
    const status =
      data.status !== 'pending' && expiresAt && new Date(expiresAt).getTime() <= Date.now()
        ? 'expired'
        : (data.status as SubscriptionStatus);

    const remoteSubscription: SubscriptionInfo = {
      userId: data.user_id,
      userEmail: data.user_email || '',
      userName: data.user_name || 'User',
      plan: data.plan as SubscriptionPlanType,
      status,
      trialUsed: Boolean(data.trial_used),
      inviteCodeUsed: Boolean(data.invite_code_used),
      pricePerMonth: Number(data.price_per_month) || 32000,
      startedAt: data.started_at || new Date().toISOString(),
      expiresAt: expiresAt || '',
      currentPeriodEnd: data.current_period_end || expiresAt || undefined,
      lastPaymentDate: data.last_payment_date || null,
      paymentMethod: data.payment_method || null,
      paymentGatewayId: data.payment_gateway_id || null,
      invoiceHistory: Array.isArray(data.invoice_history) ? data.invoice_history : [],
    };
    const map = this.getAllSubscriptions();
    map[remoteSubscription.userId] = remoteSubscription;
    if (remoteSubscription.userEmail) map[remoteSubscription.userEmail] = remoteSubscription;
    this.saveAllSubscriptions(map);
    return remoteSubscription;
  },

  async redeemInviteCode(code: string): Promise<{ success: boolean; message: string; expiresAt?: string }> {
    if (!supabase) return { success: false, message: 'Supabase belum dikonfigurasi' };
    const { data, error } = await supabase.rpc('redeem_invite_code', { p_code: code.trim() });
    if (error) return { success: false, message: error.message };
    if (!data) return { success: false, message: 'Kode undangan tidak dapat diproses' };
    return {
      success: Boolean(data.success),
      message: String(data.message || ''),
      expiresAt: data.expires_at ? String(data.expires_at) : undefined,
    };
  },

  async validateInviteCode(code: string): Promise<{ success: boolean; message: string }> {
    if (!supabase) return { success: false, message: 'Supabase belum dikonfigurasi' };
    const { data, error } = await supabase.rpc('validate_invite_code', { p_code: code.trim() });
    if (error) return { success: false, message: error.message };
    if (!data) return { success: false, message: 'Kode undangan tidak dapat diproses' };
    return {
      success: Boolean(data.success),
      message: String(data.message || ''),
    };
  },

  async createMidtransQris(): Promise<{
    success: boolean;
    orderId?: string;
    transactionId?: string;
    transactionStatus?: string;
    qrString?: string;
    qrUrl?: string;
    error?: string;
  }> {
    if (!supabase) return { success: false, error: 'Supabase belum dikonfigurasi' };
    const { data: sessionData } = await supabase.auth.getSession();
    const accessToken = sessionData.session?.access_token;
    if (!accessToken) return { success: false, error: 'Sesi pengguna tidak ditemukan' };

    try {
      const response = await fetch('/api/midtrans/create-qris', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
      });
      const payload = await response.json();
      if (!response.ok) return { success: false, error: payload.error || 'Gagal membuat QRIS Midtrans' };
      return {
        success: true,
        orderId: payload.order_id,
        transactionId: payload.transaction_id,
        transactionStatus: payload.transaction_status,
        qrString: payload.qr_string,
        qrUrl: payload.qr_url,
      };
    } catch (error: any) {
      return { success: false, error: error?.message || 'Gagal menghubungi server Midtrans' };
    }
  },

  getSubscription(user?: UserProfile | null): SubscriptionInfo | null {
    const activeUser = user || this.getSavedSession();
    const userId = activeUser?.id || 'owner-local-admin';
    const userEmail = activeUser?.email || 'user@buktikerja.com';
    const userName = activeUser?.fullName || 'User';

    const map = this.getAllSubscriptions();
    let sub = map[userId] || (!supabase ? map[userEmail] : undefined);

    if (!sub) {
      if (supabase) return null;
      const now = new Date();
      const exp = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
      sub = {
        userId,
        userEmail,
        userName,
        plan: 'trial_14d',
        status: 'trial_active',
        trialUsed: true,
        inviteCodeUsed: false,
        pricePerMonth: 32000,
        startedAt: now.toISOString(),
        expiresAt: exp.toISOString(),
        lastPaymentDate: null,
        paymentMethod: null,
        invoiceHistory: [],
      };
      map[userId] = sub;
      map[userEmail] = sub;
      this.saveAllSubscriptions(map);
    }

    // Fallback lokal hanya untuk UI awal. Supabase tetap menjadi sumber kebenaran.
    if (new Date(sub.expiresAt).getTime() <= Date.now()) {
      if (sub.status !== 'expired' && sub.status !== 'pending') {
        sub = { ...sub, status: 'expired' };
        map[userId] = sub;
        map[userEmail] = sub;
        this.saveAllSubscriptions(map);
      }
    }

    return sub;
  },

  initSubscriptionOnSignUp(
    user: UserProfile,
    _chosenPlan: SubscriptionPlanType = 'trial_14d',
    _paymentMethod: string = 'Trial 7 Hari'
  ): SubscriptionInfo {
    const map = this.getAllSubscriptions();
    const existing = map[user.id] || (user.email ? map[user.email] : undefined);
    if (existing) {
      return existing;
    }
    const now = new Date();
    const exp =
      _chosenPlan === 'trial_14d'
        ? new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000)
        : _chosenPlan === 'invite_code'
          ? new Date(now.getTime() + 28 * 24 * 60 * 60 * 1000)
          : new Date(now.getTime());
    const sub: SubscriptionInfo =
      _chosenPlan === 'trial_14d'
        ? {
            userId: user.id,
            userEmail: user.email,
            userName: user.fullName,
            plan: 'trial_14d',
            status: 'trial_active',
            trialUsed: true,
            inviteCodeUsed: false,
            pricePerMonth: 32000,
            startedAt: now.toISOString(),
            expiresAt: exp.toISOString(),
            currentPeriodEnd: exp.toISOString(),
            lastPaymentDate: null,
            paymentMethod: null,
            invoiceHistory: [],
          }
        : {
            userId: user.id,
            userEmail: user.email,
            userName: user.fullName,
            plan: _chosenPlan,
            status: 'pending',
            trialUsed: false,
            inviteCodeUsed: false,
            pricePerMonth: 32000,
            startedAt: now.toISOString(),
            expiresAt: exp.toISOString(),
            currentPeriodEnd: exp.toISOString(),
            lastPaymentDate: null,
            paymentMethod: _chosenPlan === 'pro_monthly' ? 'Midtrans QRIS' : null,
            invoiceHistory: [],
          };

    map[user.id] = sub;
    if (user.email) map[user.email] = sub;
    this.saveAllSubscriptions(map);
    return sub;
  },

  async fetchTeamConnections(ownerId: string): Promise<TeamConnection[]> {
    if (!supabase) return [];
    const { data, error } = await supabase
      .from('team_connections')
      .select('id, owner_id_a, owner_name_a, owner_id_b, owner_name_b, role_b, status, auto_sync, accepted_at, connected_at')
      .or(`owner_id_a.eq.${ownerId},owner_id_b.eq.${ownerId}`);
    if (error) throw error;
    return (data || []).map((row): TeamConnection => ({
      id: row.id,
      ownerIdA: row.owner_id_a,
      ownerNameA: row.owner_name_a,
      ownerIdB: row.owner_id_b,
      ownerNameB: row.owner_name_b,
      roleB: row.role_b || undefined,
      roleLabel: row.role_b || undefined,
      status: row.status === 'connected' && row.accepted_at ? 'connected' : 'pending',
      autoSync: row.auto_sync,
      connectedAt: row.accepted_at || row.connected_at,
    }));
  },

  getTeamConnections(ownerId?: string): TeamConnection[] {
    const scopedOwnerId = ownerId || this.getSavedSession()?.id;
    if (!verifiedTeam || verifiedTeam.ownerId !== scopedOwnerId) return [];
    return verifiedTeam.connections
      .filter((connection) => connection.status === 'connected')
      .map((connection) => connection.ownerIdA === scopedOwnerId ? connection : {
        ...connection,
        ownerIdA: connection.ownerIdB,
        ownerNameA: connection.ownerNameB,
        ownerIdB: connection.ownerIdA,
        ownerNameB: connection.ownerNameA,
      });
  },

  async requestTeamConnection(ownerId: string, role: string): Promise<void> {
    if (!supabase) throw new Error('Team Connect memerlukan Supabase.');
    const { error } = await supabase.rpc('request_team_connection', {
      p_owner_id: ownerId,
      p_role: role,
    });
    if (error) throw new Error(error.message);
  },

  async acceptTeamConnection(connectionId: string): Promise<void> {
    if (!supabase) throw new Error('Team Connect memerlukan Supabase.');
    const { data, error } = await supabase.rpc('accept_team_connection', { p_connection_id: connectionId });
    if (error || !data) throw new Error(error?.message || 'Undangan sudah berubah atau tidak tersedia.');
  },

  async removeTeamConnection(connectionId: string): Promise<void> {
    if (!supabase) throw new Error('Team Connect memerlukan Supabase.');
    const { data, error } = await supabase.rpc('remove_team_connection', { p_connection_id: connectionId });
    if (error || !data) throw new Error(error?.message || 'Koneksi sudah berubah atau tidak tersedia.');
    ++cloudSyncVersion;
    if (verifiedTeam) {
      const removed = verifiedTeam.connections.find((connection) => connection.id === connectionId);
      const partnerId = removed?.ownerIdA === verifiedTeam.ownerId ? removed.ownerIdB : removed?.ownerIdA;
      verifiedTeam.connections = verifiedTeam.connections.filter((connection) =>
        connection.id !== connectionId && (
          removed?.status !== 'connected' || (connection.ownerIdA !== partnerId && connection.ownerIdB !== partnerId)
        )
      );
    }
  },
};
