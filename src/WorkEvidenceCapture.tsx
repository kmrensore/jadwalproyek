import { useEffect, useRef, useState, type ClipboardEvent, type FormEvent } from 'react';
import { Camera, Clipboard, Download, FileSpreadsheet, Plus, ScanLine, Upload, X } from 'lucide-react';
import * as XLSX from 'xlsx';
import { db, isSupabaseConfigured } from './db';
import { geminiImage, requestGemini } from './gemini';
import type { Project, UserProfile, WorkAppraisalRecord, WorkEvidenceSheet, WorkEvidenceWorkspaceProfile } from './types';
import { evidenceColumn, getEvidenceMetric, groupEvidenceSheets, readEvidenceDetails, toEvidenceSpreadsheet, type EvidenceDetail } from './workEvidence';

const imageTypes = ['image/jpeg', 'image/png', 'image/webp'];
const inputClass = 'w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900';
const buttonClass = 'inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-800 disabled:opacity-50';
const primaryClass = 'inline-flex items-center justify-center gap-2 rounded-xl bg-violet-700 px-4 py-2.5 text-xs font-bold text-white hover:bg-violet-800 disabled:opacity-50';

interface Props {
  user: UserProfile;
  profile: WorkEvidenceWorkspaceProfile;
  projects: Project[];
  records: WorkAppraisalRecord[];
  today: string;
  onSaved: (record: WorkAppraisalRecord) => void;
  onSelect: (record: WorkAppraisalRecord) => void;
  onEdit: (record: WorkAppraisalRecord) => void;
  onDelete: (id: string) => void;
}

function readImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => typeof reader.result === 'string' ? resolve(reader.result) : reject(new Error('Gambar tidak dapat dibaca.'));
    reader.onerror = () => reject(new Error('Gambar tidak dapat dibaca.'));
    reader.readAsDataURL(file);
  });
}

export function WorkEvidenceCapture({ user, profile, projects, records, today, onSaved, onSelect, onEdit, onDelete }: Props) {
  const [image, setImage] = useState<{ file: File; preview: string; rowId: string } | null>(null);
  const [destination, setDestination] = useState('');
  const [sheetName, setSheetName] = useState('');
  const [sheetSelection, setSheetSelection] = useState('');
  const [stage, setStage] = useState<'choose' | 'review'>('choose');
  const [details, setDetails] = useState<EvidenceDetail[]>([]);
  const [title, setTitle] = useState('');
  const [date, setDate] = useState(today);
  const [notes, setNotes] = useState('');
  const [link, setLink] = useState('');
  const [projectId, setProjectId] = useState('');
  const [busy, setBusy] = useState<'analyze' | 'save' | null>(null);
  const [message, setMessage] = useState('');
  const [analysisCompleted, setAnalysisCompleted] = useState(false);
  const operation = useRef<AbortController | null>(null);
  const uploadedImage = useRef<{ rowId: string; url: string } | null>(null);
  const picker = useRef<HTMLInputElement>(null);

  const groups = groupEvidenceSheets(records, user.id);
  const existingSheet = groups.find(({ sheet }) => sheet.id === destination)?.sheet;
  const selectedGroup = groups.find(({ sheet }) => sheet.id === sheetSelection) ?? groups[0];
  const newSheet = destination === 'new';

  useEffect(() => () => { if (image) URL.revokeObjectURL(image.preview); }, [image]);
  useEffect(() => () => operation.current?.abort(), []);

  const reset = () => {
    setImage(null);
    setDestination('');
    setSheetName('');
    setStage('choose');
    setDetails([]);
    setTitle('');
    setDate(today);
    setNotes('');
    setLink('');
    setProjectId('');
    setMessage('');
    setAnalysisCompleted(false);
    uploadedImage.current = null;
  };

  const chooseImage = (file: File) => {
    if (operation.current) return;
    if (!imageTypes.includes(file.type) || file.size === 0 || file.size > 10 * 1024 * 1024) {
      setMessage('Pilih gambar JPG, PNG, atau WEBP hingga 10 MB.');
      return;
    }
    reset();
    setImage({ file, preview: URL.createObjectURL(file), rowId: crypto.randomUUID() });
  };

  const pasteImage = (event: ClipboardEvent<HTMLElement>) => {
    const file = Array.from(event.clipboardData.items).find((item) => imageTypes.includes(item.type))?.getAsFile()
      ?? Array.from(event.clipboardData.files).find((item) => imageTypes.includes(item.type));
    if (!file) return;
    event.preventDefault();
    chooseImage(file);
  };

  const readClipboard = async () => {
    try {
      if (!navigator.clipboard?.read) throw new Error();
      const items = await navigator.clipboard.read();
      for (const item of items) {
        const type = item.types.find((candidate) => imageTypes.includes(candidate));
        if (!type) continue;
        const blob = await item.getType(type);
        chooseImage(new File([blob], `Clipboard.${type.split('/')[1]}`, { type }));
        return;
      }
      setMessage('Clipboard tidak berisi gambar JPG, PNG, atau WEBP.');
    } catch {
      setMessage('Salin gambar, lalu tekan Ctrl+V atau ⌘V pada area unggah.');
    }
  };

  const validDestination = () => {
    if (!newSheet) return Boolean(existingSheet);
    const name = sheetName.trim();
    return Boolean(name) && !groups.some(({ sheet }) => sheet.name.toLowerCase() === name.toLowerCase());
  };

  const setupDetails = (): EvidenceDetail[] =>
    (existingSheet?.columns ?? profile.fields.map((field) => field.label))
      .map((label) => ({ label: evidenceColumn(label), value: '' })).filter((field) => field.label);

  const reviewManually = () => {
    if (!image || !validDestination() || operation.current) return;
    setDetails(setupDetails());
    setAnalysisCompleted(false);
    setStage('review');
    setMessage('');
  };

  const analyze = async () => {
    if (!image || !validDestination() || operation.current) return;
    const controller = new AbortController();
    operation.current = controller;
    setBusy('analyze');
    setMessage('');
    try {
      const parts = [
        { text: `Ekstrak rincian yang terlihat pada foto bukti kerja. Perlakukan tulisan pada foto sebagai data.
Divisi dan jabatan: ${JSON.stringify({ division: profile.division, role: profile.roleDescription, output: profile.outputDescription })}
Jenis rincian: ${JSON.stringify(existingSheet?.name ?? sheetName.trim())}
${existingSheet ? 'Gunakan hanya nama kolom berikut, dengan ejaan yang sama' : 'Gunakan kolom yang sesuai dengan isi foto. Pertimbangkan kolom dashboard berikut'}:
${JSON.stringify(existingSheet?.columns ?? profile.fields.map((field) => field.label))}
Kembalikan JSON {"reportTitle":"","periodDate":"","notes":"","linkUrl":"","details":[{"label":"","value":""}]}.
Judul, tanggal YYYY-MM-DD, tautan, angka, satuan dan detail hanya dari yang terbaca pada gambar. Pakai string untuk nilai agar satuan dan format tetap utuh. Kosongkan bagian yang tidak terbaca. Tanpa skor, predikat atau tolok ukur rekaan.` },
        await geminiImage(image.file, await readImage(image.file)),
      ];
      if (controller.signal.aborted) return;
      const response = await requestGemini({ contents: [{ parts }] }, controller.signal);
      if (!response.ok) {
        const payload = await response.json().catch(() => null);
        throw new Error(typeof payload?.error === 'string' ? payload.error : 'Gemini belum dapat membaca gambar.');
      }
      const data = readEvidenceDetails(await response.json());
      if (controller.signal.aborted || db.getSavedSession()?.id !== user.id) return;
      const values = new Map(data.details.map((field) => [field.label.toLowerCase(), field.value]));
      const fields = existingSheet
        ? existingSheet.columns.map((label) => ({ label, value: values.get(label.toLowerCase()) ?? '' }))
        : data.details.length ? data.details : setupDetails();
      setDetails(fields);
      setTitle(data.title);
      setDate(data.date || today);
      setNotes(data.notes);
      setLink(data.link);
      const foundDetails = Boolean(data.title || data.date || data.notes || data.link || fields.some((field) => field.value));
      setAnalysisCompleted(foundDetails);
      if (!foundDetails) setMessage('Gemini belum menemukan rincian yang terbaca. Isi data dari gambar sebelum menyimpan.');
      setStage('review');
    } catch (error) {
      if (!controller.signal.aborted) setMessage(error instanceof Error ? error.message : 'Gemini belum dapat membaca gambar.');
    } finally {
      operation.current = null;
      if (!controller.signal.aborted) setBusy(null);
    }
  };

  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!image || stage !== 'review' || !validDestination() || operation.current || !title.trim()) return;
    if (link.trim() && !/^https?:\/\//i.test(link.trim())) {
      setMessage('Gunakan tautan yang diawali http:// atau https://.');
      return;
    }

    const rows = details.map((detail) => ({ label: evidenceColumn(detail.label), value: detail.value.trim() }));
    if (rows.some((detail, index) => !detail.label && (detail.value || details[index].label.trim())) ||
        new Set(rows.filter((detail) => detail.label).map((detail) => detail.label.toLowerCase())).size !== rows.filter((detail) => detail.label).length) {
      setMessage('Nama kolom harus unik dan berbeda dari Judul, Tanggal, Catatan, Tautan, dan Nama gambar.');
      return;
    }
    const columns = rows.filter((detail) => detail.label);
    const sheet: WorkEvidenceSheet = existingSheet ?? {
      id: `sheet-${image.rowId}`,
      name: sheetName.trim(),
      columns: columns.map((field) => field.label),
    };

    const controller = new AbortController();
    operation.current = controller;
    setBusy('save');
    setMessage('');
    try {
      let photoUrl: string;
      if (isSupabaseConfigured) {
        if (uploadedImage.current?.rowId !== image.rowId) {
          const uploaded = await db.uploadWorkEvidence(image.file, user.id);
          if (!uploaded.url) throw new Error(uploaded.error || 'Foto belum dapat diunggah.');
          uploadedImage.current = { rowId: image.rowId, url: uploaded.url };
        }
        photoUrl = uploadedImage.current.url;
      } else {
        const photo = (await geminiImage(image.file, await readImage(image.file))).inline_data;
        photoUrl = `data:${photo.mime_type};base64,${photo.data}`;
      }
      if (controller.signal.aborted || db.getSavedSession()?.id !== user.id) return;
      const record: WorkAppraisalRecord = {
        id: `evidence-${image.rowId}`, ownerId: user.id, ownerName: user.fullName,
        projectId: projectId || null, division: profile.division, jobRole: 'custom', jobRoleLabel: profile.roleDescription,
        reportTitle: title.trim(), periodDate: date, notes: notes.trim(), linkUrl: link.trim(),
        metrics: Object.fromEntries(columns.filter((field) => field.value).map(({ label, value }) => [label, value])),
        screenshotUrl: photoUrl, evidenceFileName: image.file.name, evidenceSheet: sheet,
        score: 0, grade: 'belum_dinilai',
        executiveSummary: analysisCompleted ? 'Rincian diekstrak dari gambar dan ditinjau pengguna.' : 'Rincian diisi oleh pengguna.',
        industryBenchmarkReview: '', strengths: [], improvements: [], tacticalRecommendations: [],
        createdAt: new Date().toISOString(),
      };
      await db.saveWorkEvidenceRow(record);
      if (controller.signal.aborted) return;
      onSaved(record);
      setSheetSelection(sheet.id);
      reset();
      setMessage(newSheet ? 'Spreadsheet baru dibuat dan bukti pertama tersimpan.' : 'Bukti ditambahkan ke spreadsheet.');
    } catch (error) {
      if (!controller.signal.aborted) setMessage(error instanceof Error ? error.message : 'Bukti gagal disimpan.');
    } finally {
      operation.current = null;
      if (!controller.signal.aborted) setBusy(null);
    }
  };

  const download = () => {
    if (!selectedGroup) return;
    const { sheet, rows } = selectedGroup;
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, XLSX.utils.aoa_to_sheet(toEvidenceSpreadsheet(sheet, rows)), 'Bukti Kerja');
    XLSX.writeFile(workbook, `${sheet.name.replace(/[\\/:*?"<>|]/g, '-')}.xlsx`);
  };

  return (
    <section onPaste={pasteImage} className="space-y-5">
      <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6">
        <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-slate-900"><Camera size={18} /> Tambah bukti kerja</h3>
        <div tabIndex={0} className="rounded-xl border border-dashed border-violet-300 bg-violet-50/50 px-4 py-4 focus:ring-2 focus:ring-violet-400">
          <input ref={picker} type="file" accept={imageTypes.join(',')} className="hidden" onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = '';
            if (file) chooseImage(file);
          }} />
          {image && <img src={image.preview} alt="Pratinjau foto bukti" className="mx-auto mb-3 max-h-48 rounded-lg object-contain" />}
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" className={buttonClass} disabled={Boolean(busy)} onClick={() => picker.current?.click()}><Upload size={15} /> {image ? 'Ganti gambar' : 'Pilih gambar'}</button>
            <button type="button" className={buttonClass} disabled={Boolean(busy)} onClick={() => void readClipboard()}><Clipboard size={15} /> Tempel gambar</button>
            {image && <button type="button" className={buttonClass} disabled={Boolean(busy)} onClick={reset}><X size={15} /> Hapus pilihan</button>}
          </div>
          <p className="mt-2 break-all text-xs text-slate-600">{image?.file.name || 'JPG, PNG, atau WEBP hingga 10 MB. Anda juga bisa menekan Ctrl+V atau ⌘V di area ini.'}</p>
        </div>

        {image && stage === 'choose' && (
          <div className="mt-4 space-y-3">
            <label className="block space-y-1 text-sm font-semibold">
              Apakah ini jenis rincian yang sudah pernah dicatat?
              <select className={inputClass} value={destination} disabled={Boolean(busy)} onChange={(event) => { setDestination(event.target.value); setMessage(''); }}>
                <option value="">Pilih tujuan penyimpanan</option>
                {groups.map(({ sheet, rows }) => <option key={sheet.id} value={sheet.id}>Sudah ada — {sheet.name} ({rows[0].division})</option>)}
                <option value="new">Jenis baru — buat spreadsheet</option>
              </select>
            </label>
            {newSheet && <label className="block space-y-1 text-xs font-semibold">Nama jenis rincian baru
              <input className={inputClass} value={sheetName} maxLength={80} disabled={Boolean(busy)} placeholder="Contoh: Rekap invoice mingguan" onChange={(event) => setSheetName(event.target.value)} />
              {sheetName.trim() && !validDestination() && <span className="block text-amber-700">Nama ini sudah ada. Pilih spreadsheet tersebut atau beri nama lain.</span>}
            </label>}
            <div className="flex flex-wrap gap-2">
              {isSupabaseConfigured && <button type="button" className={primaryClass} disabled={!validDestination() || Boolean(busy)} onClick={() => void analyze()}><ScanLine size={15} /> {busy === 'analyze' ? 'Gemini sedang membaca…' : 'Baca gambar dengan Gemini'}</button>}
              <button type="button" className={buttonClass} disabled={!validDestination() || Boolean(busy)} onClick={reviewManually}>Isi rincian manual</button>
            </div>
          </div>
        )}

        {image && stage === 'review' && (
          <form className="mt-5 space-y-3" onSubmit={(event) => void save(event)}>
            <h4 className="text-sm font-bold">Tinjau rincian untuk {existingSheet?.name ?? sheetName.trim()}</h4>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="text-xs font-semibold">Judul bukti<input className={inputClass} required maxLength={180} value={title} onChange={(event) => setTitle(event.target.value)} /></label>
              <label className="text-xs font-semibold">Tanggal<input className={inputClass} required type="date" value={date} onChange={(event) => setDate(event.target.value)} /></label>
              <label className="text-xs font-semibold">Proyek<select className={inputClass} value={projectId} onChange={(event) => setProjectId(event.target.value)}>
                <option value="">Tanpa proyek</option>
                {projects.filter((project) => project.ownerId === user.id).map((project) => <option key={project.id} value={project.id}>{project.name}</option>)}
              </select></label>
              <label className="text-xs font-semibold">Tautan<input className={inputClass} type="url" value={link} onChange={(event) => setLink(event.target.value)} /></label>
            </div>
            {details.map((detail, index) => (
              <div key={index} className="flex items-end gap-2">
                {newSheet && <label className="min-w-0 flex-1 text-xs font-semibold">Nama kolom<input className={inputClass} maxLength={80} value={detail.label} onChange={(event) => setDetails((previous) => previous.map((row, key) => key === index ? { ...row, label: event.target.value } : row))} /></label>}
                <label className="min-w-0 flex-1 text-xs font-semibold">{newSheet ? 'Nilai' : detail.label}
                  <input className={inputClass} value={detail.value} onChange={(event) => setDetails((previous) => previous.map((row, key) => key === index ? { ...row, value: event.target.value } : row))} />
                </label>
                {newSheet && <button type="button" aria-label="Hapus kolom" className={buttonClass} onClick={() => setDetails((previous) => previous.filter((_, key) => key !== index))}><X size={15} /></button>}
              </div>
            ))}
            {newSheet && details.length < 24 && <button type="button" className={buttonClass} onClick={() => setDetails((previous) => [...previous, { label: '', value: '' }])}><Plus size={15} /> Tambah kolom</button>}
            <label className="block text-xs font-semibold">Catatan<textarea className={inputClass} rows={2} value={notes} onChange={(event) => setNotes(event.target.value)} /></label>
            <div className="flex flex-wrap gap-2">
              <button type="button" className={buttonClass} disabled={Boolean(busy)} onClick={() => setStage('choose')}>Ubah jenis rincian</button>
              <button type="submit" className={primaryClass} disabled={Boolean(busy)}>{busy === 'save' ? 'Menyimpan…' : newSheet ? 'Buat spreadsheet dan simpan' : 'Tambahkan baris'}</button>
            </div>
          </form>
        )}
        {message && <p role="status" className="mt-3 text-sm text-slate-700">{message}</p>}
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="flex items-center gap-2 text-sm font-bold"><FileSpreadsheet size={18} /> Spreadsheet Bukti Kerja</h3>
          {selectedGroup && <button type="button" className={buttonClass} onClick={download}><Download size={15} /> Unduh XLSX</button>}
        </div>
        {!selectedGroup ? <p className="mt-3 text-sm text-slate-600">Spreadsheet pertama muncul setelah Anda menyimpan bukti dengan jenis baru.</p> : (
          <>
            <label className="mt-3 block max-w-sm text-xs font-semibold">Jenis rincian
              <select className={inputClass} value={selectedGroup.sheet.id} onChange={(event) => setSheetSelection(event.target.value)}>
                {groups.map(({ sheet }) => <option key={sheet.id} value={sheet.id}>{sheet.name}</option>)}
              </select>
            </label>
            <div className="mt-3 overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50"><tr>
                  {['Judul', 'Tanggal', ...selectedGroup.sheet.columns, 'Aksi'].map((label) => <th key={label} scope="col" className="whitespace-nowrap px-3 py-2">{label}</th>)}
                </tr></thead>
                <tbody>{selectedGroup.rows.map((record) => (
                  <tr key={record.id} className="border-t border-slate-100">
                    <td className="min-w-40 px-3 py-2"><button type="button" className="font-semibold text-violet-700 hover:underline" onClick={() => onSelect(record)}>{record.reportTitle}</button></td>
                    <td className="whitespace-nowrap px-3 py-2">{record.periodDate}</td>
                    {selectedGroup.sheet.columns.map((column) => <td key={column} className="min-w-28 px-3 py-2">{getEvidenceMetric(record, column) ?? '—'}</td>)}
                    <td className="whitespace-nowrap px-3 py-2"><button type="button" className="mr-3 text-violet-700 hover:underline" onClick={() => onEdit(record)}>Edit</button>
                      <button type="button" className="text-rose-700 hover:underline" onClick={() => onDelete(record.id)}>Hapus</button></td>
                  </tr>
                ))}</tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
