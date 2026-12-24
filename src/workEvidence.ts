import type { WorkAppraisalRecord, WorkEvidenceField, WorkEvidenceSheet } from './types';

const fixedHeaders = ['Judul', 'Tanggal', 'Catatan', 'Tautan', 'Nama gambar'];
const sheetMetadataKey = '__buktikerja_evidence_sheet_v1';
const reservedLabels = new Set([...fixedHeaders.map((label) => label.toLowerCase()), '__proto__', 'constructor', 'prototype', sheetMetadataKey]);

export function packEvidenceMetrics(record: Pick<WorkAppraisalRecord, 'metrics' | 'evidenceSheet'>) {
  return record.evidenceSheet
    ? { ...record.metrics, [sheetMetadataKey]: record.evidenceSheet }
    : record.metrics;
}

function readEvidenceSheet(value: unknown): WorkEvidenceSheet | undefined {
  if (!value || typeof value !== 'object') return undefined;
  const { id, name, columns } = value as Partial<WorkEvidenceSheet>;
  if (typeof id !== 'string' || !id.trim() || typeof name !== 'string' || !name.trim() ||
      !Array.isArray(columns) || columns.some((column) => typeof column !== 'string' || !column.trim())) {
    return undefined;
  }
  return { id, name, columns };
}

export function unpackEvidenceMetrics(raw: unknown, previousSheetColumn?: unknown) {
  const values: Record<string, unknown> = raw && typeof raw === 'object' && !Array.isArray(raw)
    ? raw as Record<string, unknown>
    : {};
  const metrics = Object.fromEntries(Object.entries(values).filter(
    (entry): entry is [string, string | number] =>
      entry[0] !== sheetMetadataKey && (typeof entry[1] === 'string' || typeof entry[1] === 'number')
  ));
  return { metrics, evidenceSheet: readEvidenceSheet(values[sheetMetadataKey]) ?? readEvidenceSheet(previousSheetColumn) };
}

export function getEvidenceLayout(division: string, role: string, output: string): WorkEvidenceField[] {
  const divisionRules: Array<[RegExp, string[]]> = [
    [/sales|penjualan|business development/i, ['Nama prospek', 'Tahap penjualan', 'Nilai transaksi', 'Tindak lanjut']],
    [/media|konten|kreatif|komunikasi/i, ['Nama konten', 'Platform', 'Tayangan', 'Interaksi']],
    [/lapangan|konstruksi/i, ['Lokasi pekerjaan', 'Progres fisik', 'Volume pekerjaan', 'Kendala lapangan']],
    [/teknologi|software|digital engineering/i, ['Fitur atau tiket', 'Status rilis', 'Hasil pengujian', 'Kendala teknis']],
    [/administrasi|kantor|keuangan|tata kelola/i, ['Nomor dokumen', 'Jenis dokumen', 'Status proses', 'Penanggung jawab']],
    [/pelayanan|layanan|customer/i, ['Nomor tiket', 'Kategori masalah', 'Status penyelesaian', 'Waktu respons']],
  ];
  const roleRules: Array<[RegExp, string[]]> = [
    [/video|animator/i, ['Retensi penonton', 'Durasi video']],
    [/desain|designer/i, ['Versi desain', 'Status persetujuan']],
    [/sales|penjualan|closing/i, ['Nomor penawaran', 'Jumlah closing']],
    [/engineer|developer|pengembang/i, ['Nomor PR atau commit', 'Lingkungan deployment']],
    [/keuangan|invoice|akuntan/i, ['Nomor invoice', 'Total pembayaran']],
    [/supervisor|pelaksana/i, ['Jumlah pekerja', 'Status K3']],
    [/customer|pelanggan/i, ['Waktu penyelesaian', 'Hasil tindak lanjut']],
  ];
  const baseline = divisionRules.find(([pattern]) => pattern.test(division))?.[1]
    ?? divisionRules.find(([pattern]) => pattern.test(role + ' ' + output))?.[1]
    ?? ['Nama pekerjaan', 'Hasil pekerjaan', 'Status', 'Kendala'];
  const specific = roleRules.find(([pattern]) => pattern.test(role + ' ' + output))?.[1] ?? [];
  return Array.from(new Set([...baseline, ...specific])).map((label, index) => ({
    key: `detail-${index + 1}`, label, type: 'text',
  }));
}

export function evidenceColumn(value: unknown): string {
  if (typeof value !== 'string') return '';
  const label = value.trim().replace(/\s+/g, ' ').slice(0, 80);
  return reservedLabels.has(label.toLowerCase()) ? '' : label;
}

export interface EvidenceDetail {
  label: string;
  value: string;
}

export function readEvidenceDetails(payload: unknown) {
  const parts = (payload as { candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }> } | null)
    ?.candidates?.[0]?.content?.parts;
  const text = parts?.map((part) => part.text || '').join('').trim();
  if (!text) throw new Error('Gemini belum mengembalikan rincian gambar.');
  const data = JSON.parse(text.replace(/^```(?:json)?\s*/i, '').replace(/```$/, '').trim());
  if (!data || !Array.isArray(data.details)) throw new Error('Format rincian dari Gemini tidak valid.');

  const details = new Map<string, EvidenceDetail>();
  for (const item of data.details) {
    const label = evidenceColumn(item?.label);
    const value = typeof item?.value === 'string' || typeof item?.value === 'number'
      ? String(item.value).trim().slice(0, 1000)
      : '';
    if (label && value && !details.has(label.toLowerCase())) details.set(label.toLowerCase(), { label, value });
    if (details.size === 24) break;
  }

  const textValue = (value: unknown, limit: number) => typeof value === 'string' ? value.trim().slice(0, limit) : '';
  const date = textValue(data.periodDate, 32);
  const day = new Date(date + 'T00:00:00Z');
  const link = textValue(data.linkUrl, 1000);
  return {
    title: textValue(data.reportTitle, 180),
    date: /^\d{4}-\d{2}-\d{2}$/.test(date) && Number.isFinite(day.getTime()) && day.toISOString().slice(0, 10) === date ? date : '',
    notes: textValue(data.notes, 2000),
    link: /^https?:\/\//i.test(link) ? link : '',
    details: Array.from(details.values()),
  };
}

export function groupEvidenceSheets(records: WorkAppraisalRecord[], ownerId: string) {
  const groups = new Map<string, { sheet: WorkEvidenceSheet; rows: WorkAppraisalRecord[] }>();
  for (const record of records) {
    if (record.ownerId !== ownerId) continue;
    const legacyKey = `legacy-${JSON.stringify([record.division, record.jobRoleLabel])}`;
    const sheet = record.evidenceSheet ?? (record.screenshotUrl ? {
      id: legacyKey,
      name: `${record.division} · ${record.jobRoleLabel}`,
      columns: Object.keys(record.metrics).map(evidenceColumn).filter(Boolean).slice(0, 24),
    } : null);
    if (!sheet?.id || !Array.isArray(sheet.columns)) continue;
    const group = groups.get(sheet.id);
    if (group) {
      if (record.evidenceSheet && group.rows.every((row) => !row.evidenceSheet)) group.sheet = sheet;
      group.rows.push(record);
    } else {
      groups.set(sheet.id, { sheet, rows: [record] });
    }
  }
  for (const group of groups.values()) {
    if (!group.sheet.id.startsWith('legacy-') || group.rows.some((row) => row.evidenceSheet)) continue;
    const columns = Array.from(new Set(group.rows.flatMap((row) => Object.keys(row.metrics).map(evidenceColumn).filter(Boolean)))).slice(0, 24);
    group.sheet = { ...group.sheet, columns };
  }
  return Array.from(groups.values());
}

export function getEvidenceMetricLabels(record: WorkAppraisalRecord): string[] {
  return record.evidenceSheet?.columns ?? Object.keys(record.metrics);
}

export function getEvidenceMetric(record: WorkAppraisalRecord, column: string) {
  return Object.prototype.hasOwnProperty.call(record.metrics, column) ? record.metrics[column] : undefined;
}

export function toEvidenceSpreadsheet(sheet: WorkEvidenceSheet, records: WorkAppraisalRecord[]) {
  return [
    [fixedHeaders[0], fixedHeaders[1], ...sheet.columns, ...fixedHeaders.slice(2)],
    ...records.map((record) => [
      record.reportTitle, record.periodDate,
      ...sheet.columns.map((column) => getEvidenceMetric(record, column) ?? ''),
      record.notes || '', record.linkUrl || '', record.evidenceFileName || record.screenshotName || '',
    ]),
  ];
}
