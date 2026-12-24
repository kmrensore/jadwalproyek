# BuktiKerja — Starter Project Vite + React + TypeScript + Supabase

Paket starter project lengkap untuk aplikasi **Penjadwalan Proyek Bulanan & Catatan Harian** menggunakan **React 18**, **TypeScript**, **Tailwind CSS**, **Supabase**, dan siap di-deploy ke **Vercel**.

---

## 1. Cara Menjalankan di Lokal (VS Code / Laptop)

Pastikan **Node.js (v18+)** sudah ter-install, lalu buka terminal di dalam folder ini:

```bash
# 1. Install seluruh dependensi
npm install

# 2. Jalankan development server
npm run dev
```

Buka URL yang muncul di terminal (biasanya `http://localhost:5173`). Tanpa konfigurasi Supabase, aplikasi berjalan dalam mode lokal.

---

## 2. Struktur Folder Proyek

```text
jadwal-proyek-vite-starter/
├── index.html               # Entry HTML + Font Inter
├── package.json             # Daftar dependensi (React, Lucide, Supabase, Tailwind, Vite)
├── tailwind.config.js       # Konfigurasi Tailwind CSS
├── postcss.config.js        # Konfigurasi PostCSS
├── tsconfig.json            # Konfigurasi TypeScript
├── vite.config.ts           # Konfigurasi bundler Vite
├── vercel.json              # Routing SPA untuk Vercel
├── .env.example             # Template environment variable Supabase
├── supabase/
│   └── supabase-schema-terbaru.sql  # Skema aplikasi (tabel, trigger, RLS, dan Storage)
└── src/
    ├── main.tsx             # Entry point React DOM
    ├── index.css            # Direktif Tailwind CSS
    ├── types.ts             # Tipe data Project, ScheduleEntry, & EntryStatus
    ├── db.ts                # Modul data localStorage dan Supabase
    └── App.tsx              # Komponen utama Kalender, Sidebar Proyek, & Drawer Harian
```

---

## 3. Cara Menyambungkan ke Database Supabase

1. Buat project baru di **Supabase Dashboard**.
2. Buka menu **SQL Editor**, salin seluruh isi file `supabase/supabase-schema-terbaru.sql`, lalu klik **Run**.
3. Salin file `.env.example` menjadi `.env.local`, lalu isi `VITE_SUPABASE_URL` dan `VITE_SUPABASE_ANON_KEY` dari menu **Project Settings → API** di Supabase.
4. Jalankan ulang Vite setelah mengubah konfigurasi. `src/db.ts` memakai Supabase saat kedua variabel terisi.

Untuk instalasi yang sudah memakai skema lengkap, jalankan [migrasi Team Connect dan Gemini](supabase/migrations/20261223000000_team_consent_and_gemini_quota.sql) sebelum merilis frontend baru. Koneksi lama berstatus menunggu sampai penerima menyetujui di Team Connect. URL bukti kerja yang sudah diterbitkan dapat tetap berlaku sampai masa berlakunya habis.

Atur `GEMINI_API_KEY` pada environment server Vercel. Untuk mencoba Gemini secara lokal, jalankan `vercel dev` agar endpoint `/api/gemini` tersedia. Gemini memerlukan sesi Supabase dan dibatasi 30 permintaan per akun per hari UTC. Ganti kunci jika sebelumnya pernah disertakan dalam build browser.

---

## 4. Cara Deploy ke Production di Vercel

1. Push folder project ini ke repositori **GitHub / GitLab / Bitbucket**.
2. Buka **Vercel Dashboard**, klik **Add New... → Project**, lalu pilih repositori tersebut.
3. Di bagian **Environment Variables**, masukkan:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
4. Klik **Deploy**. Proyek akan otomatis ter-build dengan perintah `npm run build` dan langsung online!

## APK Android

Gunakan JDK 21 dan Android SDK Platform 36, lalu jalankan `npm run build:android`. APK debug yang bisa dipasang berada di `dist/android/BuktiKerja.apk`. Saat situs dijalankan dari hasil build tersebut, menu **Pasang di Android** menyediakan tombol **Unduh APK Android** dan opsi pintasan web.

Isi `VITE_ANDROID_API_ORIGIN` dengan alamat HTTPS backend BuktiKerja sebelum build APK agar Gemini dan QRIS bisa diakses dari aplikasi. Untuk situs yang mengunduh APK dari host lain, isi `VITE_ANDROID_APK_URL` dengan URL HTTPS file APK.
