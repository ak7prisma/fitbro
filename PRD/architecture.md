# System Architecture — GYM EVAL

Dokumen ini mendefinisikan arsitektur teknis **GYM EVAL** (v1 Android, Single-User, Offline-First, AI-Assisted Fitness & Nutrition Tracker).

## 1. Gambaran Besar Arsitektur

GYM EVAL menggunakan arsitektur **Cloud-Primary with Local SQLite Replica (Offline-First)** yang memisahkan penyimpanan data terstruktur, penyimpanan file gambar, logika analitik deterministik, sistem desain UI modern, dan orkestrasi AI berbasis **Supabase + Google Gemini**.

Untuk fitur **food recognition (foto makanan)**, aplikasi memakai **Gemini Vision** (multimodal) melalui **Supabase Edge Function / proxy server-side** (API key tidak pernah di client). Gemini Vision hanya bertugas **mengenali makanan dari foto** (nama/label, estimasi porsi gram, confidence, catatan batasan). **Angka nutrisi akhir tetap dihitung deterministik** dari referensi TKPI lokal + berat gram yang dikonfirmasi user.

```text
+---------------------------------------------------------------------------------+
|                        Android App (React Native + Expo)                        |
|  [Expo Router UI + shadcn/ui (NativeWind v4)]                                   |
|  [Zustand] <-> [React Hook Form + Zod] <-> [Feature Hooks]                      |
|  [Photo capture + compress + local file]                                        |
|         |                                                       |               |
|         v                                                       v               |
|  [Deterministic Rule Engine]                           [Repositories]           |
|  (Analytics, PR, Nutrition Calc, TKPI)                     |                   |
|                                                             v                   |
|  [Media Queue + FileSystem]                       [PowerSync SQLite DB]         |
+-------------+-----------------------------------------------+-------------------+
              | (HTTPS + JWT)                                 | (WebSocket/HTTPS)
              v                                               v
+---------------------------+                   +-----------------------------+
|  Supabase Storage         |                   |  PowerSync Sync Service     |
|  (Bucket: food-photos)    |                   +--------------+--------------+
+-------------+-------------+                                  | (Replication +
              |                                                |  Upload API)
              v                                                v
+-----------------------------------+           +-----------------------------+
|  Supabase Edge Functions (Deno)   |<--------->|  Supabase PostgreSQL        |
|  (JWT, Rate Limit, Zod)           |           |  (Primary Cloud DB + RLS)   |
+------------------------------+----+           +-----------------------------+
                               | (server-side only)
                               v
                    +-----------------------------------+
                    | Google Gemini API                 |
                    | - Vision (Food Recognition)       |
                    | - 2.5 Flash (Eval/Recommend)      |
                    | - 2.5 Pro (Biweekly/Chat)         |
                    +-----------------------------------+
```

### Keputusan Arsitektur Kunci & Best Practices

1. **Backend Utuh Berbasis Supabase**:
   - **PostgreSQL**: Source of truth relasional dengan Row-Level Security (RLS) ketat di semua tabel.
   - **Supabase Auth**: Autentikasi anonim di latar belakang tanpa layar login yang mengganggu pengguna.
   - **Supabase Storage**: Bucket privat `food-photos` untuk penyimpanan foto makanan terkompresi.
   - **Supabase Edge Functions**: Serverless runtime Deno/TypeScript untuk AI Proxy (termasuk Gemini Vision food), rate limiting, validasi Zod, dan integrasi Google Gemini API.
2. **Sistem UI Berbasis shadcn/ui untuk React Native**:
   - Menerapkan arsitektur UI setara React Web menggunakan **NativeWind v4** (Tailwind CSS) dan **React Native Reusables (RNR)** berbasis `@rn-primitives`.
   - Menggunakan utilitas `cn()` (`clsx` + `tailwind-merge`) dan semantic CSS/HSL design tokens (`--background`, `--foreground`, `--primary`, `--card`, dll.) sesuai spesifikasi di `prd/design.md`.
3. **Standar Ikonografi**:
   - **`lucide-react-native`**: Ikon utama untuk seluruh komponen UI, navigasi tab, tombol aksi, indikator modul, dan latihan gym (konsisten dengan standar shadcn).
   - **`react-icons`**: Ikon media sosial dan brand eksternal (Instagram, YouTube, Google, Apple, X/Twitter, dll.) yang dirender via SVG interop.
4. **Validasi Form & State Management Best Practices**:
   - **Form**: **`react-hook-form`** dipadukan dengan **`zod`** (`@hookform/resolvers/zod`) sebagai single source of truth untuk validasi form input, DTO, dan JSON output.
   - **Global State**: **`zustand`** (dengan middleware persist & immer) untuk mengelola UI state, filter tanggal, modal active, dan status sinkronisasi.
   - **Routing**: **`Expo Router`** (file-based routing v4/v5) di direktori `src/app/`.
5. **AI Engine (Gemini) + Nutrisi Deterministik**:
   - **Food Recognition (Gemini Vision)**: Foto makanan (opt-in) dikirim ke Edge Function `ai-food-estimate` lalu dianalisis Gemini Vision. Output wajib JSON tervalidasi Zod berisi daftar makanan: `name`, `confidence` (0-1), `estimated_grams` (estimasi, boleh null), `notes`. Gemini **bukan** sumber kebenaran nutrisi final.
   - **Nutrisi final (deterministik)**: setelah deteksi, client memetakan nama ke TKPI lokal (`tkpiMapping.ts` + `tkpi.json`) lalu menghitung `nutrisi = (gram / 100) * nilai_per_100g_TKPI`. User wajib bisa koreksi nama/gram sebelum simpan.
   - **Gemini 2.5 Flash**: Evaluasi harian/mingguan cepat dan rekomendasi non-food.
   - **Gemini 2.5 Pro**: Analisis dua mingguan (14 hari komparasi) dan sesi interaktif **AI Chat**.
   - Pemanggilan Gemini dijalankan via SDK resmi `@google/genai` di Supabase Edge Functions (atau proxy dev lokal `/api/ai`) tanpa mengekspos API key ke client. Analisis foto butuh internet; saat offline/gagal, user diarahkan ke input manual.
6. **PowerSync + SQLite sebagai Lapisan Offline**:
   - Aplikasi selalu membaca dan menulis ke SQLite lokal sehingga navigasi dan logging instan bahkan saat mode pesawat. PowerSync mengelola replikasi dua arah dan antrean *upload* secara otomatis saat koneksi kembali.
7. **Pemisahan Media Biner dari PowerSync**:
   - Foto makanan disimpan di `Expo FileSystem`, dikompresi dengan `Expo ImageManipulator`, lalu diunggah melalui *upload queue* terpisah ke Supabase Storage.

Arsitektur ini dirancang untuk mendukung:
- Pengisian log harian yang cepat, tahan *force-close*, dan mendukung pemakaian offline.
- Sinkronisasi data lintas perangkat berbasis akun Supabase Auth (anonim) yang andal.
- Pemisahan tegas antara perhitungan angka (deterministik), pengenalan makanan dari foto (Gemini Vision + output JSON tervalidasi Zod), dan perhitungan nutrisi (TKPI lokal deterministik).

## 2. Arsitektur Autentikasi & Identitas (Tanpa Layar Login)

Sesuai kebutuhan v1, pengguna tidak melihat halaman login, tetapi data di cloud tetap wajib dilindungi oleh Row-Level Security (RLS).

| Aspek | Implementasi |
| :--- | :--- |
| Pembuatan Identitas | Saat aplikasi pertama kali dibuka (online), panggil `supabase.auth.signInAnonymously()` secara diam-diam di latar belakang. |
| Persistensi Sesi | Simpan session & refresh token di `Expo SecureStore` melalui custom storage adapter Supabase Auth. |
| Akses Offline Pertama Kali | Jika aplikasi dibuka pertama kali dalam kondisi offline total, buat `local_temp_user_id` sementara di `SecureStore`, izinkan penggunaan lokal, lalu saat online lakukan anonymous sign-in dan migrasi `user_id` lokal sebelum PowerSync upload dimulai. |
| Perlindungan Kehilangan Data | Karena anonymous session hilang jika aplikasi di-uninstall atau *Clear Data*, sediakan fitur **Export Backup (JSON)** dan **Recovery/Restore** di pengaturan, serta desain skema `user_id` yang siap di-upgrade ke Email/Google Sign-In (`supabase.auth.updateUser`) pada versi mendatang. |
| Otorisasi Cloud | Semua tabel PostgreSQL mengaktifkan RLS dengan policy `auth.uid() = user_id`. PowerSync menggunakan JWT Supabase untuk memfilter sync stream khusus `user_id` tersebut. |

---

## 3. Strategi Offline Sync & Resolusi Konflik

1. **Read/Write Path**:
   - **Read**: Menggunakan PowerSync reactive queries (`useQuery`) pada SQLite lokal. UI otomatis re-render saat perubahan lokal atau sinkronisasi cloud masuk.
   - **Write**: Repository menulis langsung ke SQLite lokal dengan `id` UUIDv4 yang dibuat di client dan timestamp `updated_at` (ISO-8601 UTC). PowerSync otomatis memasukkan operasi ke tabel antrean `ps_crud`.
2. **Upload Connector (`PowerSyncBackendConnector`)**:
   - Membaca batch operasi dari `ps_crud` dan mengirimkannya ke Supabase PostgreSQL menggunakan operasi idempoten (`UPSERT` berdasarkan primary key `id`).
   - Kegagalan jaringan **tidak** menghapus antrean lokal; PowerSync melakukan *exponential backoff retry* otomatis.
3. **Strategi Konflik (Single-User Offline-First)**:
   - Menggunakan **Last-Write-Wins (LWW) per row** berdasarkan `updated_at` (UTC) yang divalidasi di sisi server/upsert.
   - Penghapusan menggunakan **Soft Delete** (`deleted_at` diisi timestamp UTC) agar penghapusan saat offline tidak tertimpa kembali menjadi aktif saat sinkronisasi.
4. **Indikator Status Sync**:
   - Zustand store (`useSyncStore`) memantau status PowerSync (`connected`, `uploading`, `downloading`, `offline`, `error`) serta antrean foto makanan, lalu menampilkannya via shadcn status badge (ikon Lucide + label teks).

> **Implementasi v1**: Menggunakan **PowerSync** (`@powersync/react-native` + `@op-engineering/op-sqlite`) sebagai lapisan sinkronisasi utama. Semua data log harian disimpan di SQLite lokal dan disinkronkan otomatis ke Supabase PostgreSQL. Arsitektur ini menggantikan sistem outbox manual sebelumnya untuk skalabilitas dan integritas data yang lebih baik.

---

## 4. Batas Tegas: Deterministic Engine vs. Gemini Vision vs. AI Assistant

Prinsip inti GYM EVAL: **sistem menghitung, Gemini mengenali foto, sistem menghitung nutrisi, AI menafsirkan.**

| Tanggung Jawab | Deterministic Engine (Client TS / SQL) | Gemini Vision (Edge Function, food) | Google Gemini (Edge Function, non-food) |
| :--- | :--- | :--- | :--- |
| Total kalori, protein, karbo, lemak harian | Ya (SUM dari `meal_items` terkonfirmasi) | Tidak | Tidak |
| Hitung nutrisi dari berat makanan | Ya (`gram/100 * nutrient_per_100g` dari TKPI) | Tidak | Tidak |
| Total set, repetisi, volume, PR, tidur, hidrasi | Ya (agregasi SQL lokal) | Tidak | Tidak |
| Rekomendasi dasar Progressive Overload | Ya (rule engine Sprint 5) | Tidak | Ya (konteks kualitatif opsional) |
| Deteksi makanan dari foto | Tidak | Ya (nama makanan, confidence, estimasi gram, catatan) — butuh internet, opt-in | Tidak |
| Mapping label makanan ke nutrisi | Ya (TKPI JSON + status exact/approximate/unmapped) | Tidak | Tidak |
| Evaluasi Harian/Mingguan/Dua Mingguan | Menyediakan snapshot teragregasi | Tidak | Ya (Gemini Flash/Pro, maks 3 fokus) |
| AI Chat kontekstual | Menyediakan konteks teragregasi | Tidak | Ya (Gemini Pro) |

### Aturan Progressive Overload Engine (Deterministik)
- **Hitung performa sesi terbaru**: `total_volume = SUM(sets * reps * weight_kg)` per exercise dan/atau per muscle group.
- **Bandingkan dengan baseline**: Ambil sesi terbaik/terakhir dari 7-14 hari sebelumnya (bukan data > 7 hari yang sedang diedit, tapi data historis read-only tetap sah sebagai pembanding).
- **Naikkan beban**: Jika `reps_tercapai >= target_reps_atas` pada seluruh set kerja selama 2 sesi berturut-turut DAN RPE rata-rata <= 8, sarankan kenaikan beban (mis. +2.5 kg upper / +5 kg lower).
- **Naikkan repetisi**: Jika beban belum bisa naik tapi form/RPE aman (<= 9), sarankan tambah 1-2 repetisi dalam rentang target.
- **Tambah set**: Jika volume mingguan per otot belum menyentuh target (mis. < 10 set/minggu) dan recovery baik, sarankan tambah 1 set.
- **Deload**: Jika RPE rata-rata > 9 selama 2 sesi berturut-turut, ada tanda nyeri sendi, atau tren volume turun 2 minggu berturut-turut, sarankan deload (-20% volume/beban).
- **Jaga (Maintain)**: Jika target tercapai dan progres stabil, pertahankan beban/repetisi.

---

## 5. Arsitektur Backend (Supabase Edge Functions + Gemini Vision Food)

### A. Food Recognition (Gemini Vision)

| Komponen | Tanggung Jawab |
| :--- | :--- |
| Lokasi inference | **Server-side** via Supabase Edge Function `ai-food-estimate` (atau proxy dev lokal `/api/ai` action `food-estimate`) |
| Model | **Gemini (multimodal / Vision)** via SDK `@google/genai` (mis. Gemini 2.5 Flash) |
| Input | Foto makanan terkompresi (JPEG, maks lebar 1024px) dikirim sebagai base64 hanya saat user menekan tombol analisis (opt-in) |
| Output (JSON, wajib tervalidasi Zod) | `{ success, items:[{ name, confidence (0-1), estimated_grams (number|null), notes }], limitations_note, model }` |
| Auth & limit | JWT Supabase wajib; rate limit per `user_id` (mis. 30 request/jam) |
| Mapping TKPI | Dilakukan **di client**: `mapToTkpi()` mencocokkan `name` → TKPI lokal (`src/features/nutrition/data/tkpi.json`) status `exact|approximate|unmapped` |
| Nutrisi | **Deterministik di client**: `nutrisi = (gram / 100) * nutrient_per_100g_TKPI` setelah user konfirmasi berat gram. Gemini bukan sumber angka nutrisi final. |
| Fallback | Jika offline/timeout/error/rate-limit/tidak ada hasil: tampilkan pesan jelas dan user isi manual. |

Catatan penting:
- **API key Gemini hanya di server** (Supabase Secret / env server). Tidak pernah di bundle Expo.
- Foto **tidak** dikirim otomatis; hanya saat user menekan tombol analisis.
- Hasil adalah **estimasi**; user wajib review & koreksi (nama, gram, tambah/hapus item) sebelum simpan.
- Tidak ada diagnosis medis.

#### Alur Kerja Food Vision (Tahap Terstruktur)
1. **Capture/Select (client)**: user ambil/pilih foto → kompres (maks 1024px, JPEG ~0.75) → simpan lokal (`documentDirectory/food_photos/`).
2. **Opt-in action (client)**: user tekan "Analisis Foto". Jika offline, hentikan dengan pesan ramah + tawarkan input manual.
3. **Request (client → backend)**: app kirim foto (base64) + metadata ke `ai-food-estimate` dengan Bearer JWT Supabase.
4. **Auth & guard (backend)**: verifikasi JWT, cek rate limit per user, validasi ukuran/tipe gambar.
5. **Gemini Vision (backend)**: panggil Gemini multimodal dengan prompt ketat + `responseSchema` JSON (identifikasi makanan, estimasi gram, confidence, catatan batasan; dilarang mengarang nutrisi pasti).
6. **Validasi (backend)**: parse & validasi respons dengan Zod; normalisasi nilai; kembalikan JSON aman.
7. **Mapping & hitung (client, deterministik)**: untuk tiap item, cocokkan ke TKPI lokal → hitung nutrisi dari gram yang dikonfirmasi user (rumus `gram/100 * per_100g`). Item `unmapped` tetap bisa disimpan manual.
8. **Review (client, wajib)**: user koreksi nama/gram, hapus/tambah item, lihat confidence & catatan batasan.
9. **Simpan (client, offline-first)**: simpan `meal_items` (nilai nutrisi final hasil hitung) + metadata foto; tandai sumber estimasi AI & apakah dikoreksi user.
10. **Sync (background)**: foto diunggah ke Supabase Storage saat online; data row tersync lewat mekanisme sync app.

### B. Non-Food AI (Google Gemini)

| Endpoint | Model | Input Utama | Output Terstruktur (Zod) |
| :--- | :--- | :--- | :--- |
| `ai-food-estimate` | **Gemini 2.5 Flash (Vision)** | `image_base64`, `mime_type`, `local_date` (opsional konteks) | `items[] {name, confidence, estimated_grams, notes}`, `limitations_note`, `model` |
| `ai-evaluate` | **Gemini 2.5 Flash** (daily/weekly) / **Gemini 2.5 Pro** (biweekly) | `eval_type`, `period_start`, `period_end`, `aggregated_metrics_json` | `summary`, `highlights[]`, `concerns[]`, `data_evidence[]`, `next_priorities[]` (maks 3), `data_gaps[]` |
| `ai-workout-recommend` | **Gemini 2.5 Flash** | `exercise_history_json`, `available_equipment[]`, `recovery_summary`, `goal_context` | `recommendation_type`, `rationale`, `suggested_exercises[]`, `suggested_schedule_patch` |
| `ai-chat` | **Gemini 2.5 Pro** | `session_id`, `message`, `context_window`, `context_summary_json` | `reply_markdown`, `cited_metrics[]`, `suggested_action` (opsional, butuh konfirmasi user) |

### C. Keamanan, Biaya, & Reliabilitas
- **Secrets**: `GEMINI_API_KEY` disimpan di Supabase Secrets/env server; tidak ada secret di bundle Expo.
- **JWT & Rate Limit**: Semua Edge Function (`ai-food-estimate`, `ai-evaluate`, `ai-workout-recommend`, `ai-chat`) memverifikasi JWT Supabase dan membatasi kuota per `user_id`.
- **Validasi**: Zod di Edge Function dan client; tolak gambar terlalu besar/tipe tidak didukung.
- **Timeout & Retry UX**: tampilkan loading, timeout jelas, tombol "Coba Lagi"; jika gagal/offline user tetap bisa input manual.
- **Privasi foto**: foto hanya dikirim saat user menekan analisis (opt-in). Simpan/unggah foto mengikuti aturan storage yang ada; kirim ke Gemini hanya untuk analisis yang diminta.
- **Anti-halusinasi**: prompt instruksikan "jangan mengarang nutrisi/angka pasti, nyatakan batasan"; nutrisi final dihitung dari TKPI + gram konfirmasi user.

## 6. Integrasi Wearable & Android Health Connect

Wearable diminta eksplisit untuk v1 (Xiaomi Smart Band 9 Active). Integrasi **tidak** memakai API privat Mi Fitness dan **tidak** melakukan scraping database-nya.

```text
Xiaomi Smart Band -> Mi Fitness -> Android Health Connect -> fitbro -> Supabase (daily aggregate)
```

1. **Prasyarat perangkat**: sinkronisasi cloud Mi Fitness aktif, izin tulis Mi Fitness ke Health Connect aktif (Langkah, Detak jantung, Tidur, Kalori), dan Health Connect terpasang (bawaan Android 14+, dari Play Store untuk versi lebih lama).
2. **Library & build**: `react-native-health-connect` dengan config plugin `expo-build-properties` (`minSdkVersion 26`, `compileSdkVersion`/`targetSdkVersion` 36). Wajib development build/EAS, tidak bisa Expo Go.
3. **Izin baca**: `READ_SLEEP`, `READ_HEART_RATE`, `READ_RESTING_HEART_RATE`, `READ_HEART_RATE_VARIABILITY`, `READ_STEPS`, `READ_DISTANCE`, `READ_ACTIVE_CALORIES_BURNED`, `READ_TOTAL_CALORIES_BURNED`, `READ_OXYGEN_SATURATION`, `READ_RESPIRATORY_RATE`. Izin diminta eksplisit saat user menekan "Hubungkan Health Connect"; auto-sync saat aplikasi dibuka tidak pernah memunculkan dialog izin.
4. **Alur data**:
   - `readHealthSnapshot(7)` membaca 7 hari kalender lokal terakhir dari Health Connect.
   - `buildDailyHealthMetrics` (pure function) mengagregasi per `local_date`. Tidur diatribusikan ke tanggal bangun (akhir sesi); langkah/jarak/kalori dibagi proporsional bila interval melewati tengah malam; sampel HR/SpO2/RR/HRV memakai tanggal lokal sample.
   - Hasil ditulis ke `health_metrics` lokal (Zustand persist) lalu di-upsert ke Supabase dengan `UNIQUE (user_id, local_date, source)`.
5. **Aturan konflik**: isian manual `recovery_logs` selalu menang. `health_metrics` hanya mengisi field yang masih `NULL` saat ditampilkan; nilai yang tidak diekspos Health Connect tetap `NULL`, bukan `0`.
6. **Batas data**: Health Connect tidak mengekspos seluruh metrik Mi Fitness (mis. PAI atau skor stres Xiaomi). HRV/SpO2 dapat tidak tersedia tergantung perangkat/versi. Keterbatasan ini tidak boleh diisi dengan angka karangan.
7. **Deterministic first**: agregasi dan readiness dihitung oleh fungsi murni di aplikasi, bukan AI. AI hanya menerima metrik yang sudah teragregasi.

---

## 7. Media & Penyimpanan Foto Makanan

1. User memilih foto via `Expo ImagePicker` (kamera/galeri).
2. `Expo ImageManipulator` mengubah ukuran (maks lebar 1024px) dan mengompresi menjadi JPEG kualitas 0.75.
3. File disimpan permanen di direktori dokumen aplikasi via `Expo FileSystem` (`documentDirectory/food_photos/<uuid>.jpg`).
4. Metadata dicatat di tabel `food_photos` dengan `upload_status = 'pending'`.
5. Saat online, `MediaUploadQueue` mengunggah file ke bucket privat `food-photos/<user_id>/<uuid>.jpg` di Supabase Storage dan memperbarui `upload_status = 'uploaded'`.
6. Analisis foto dijalankan **hanya saat user menekan tombol analisis** (opt-in). App mengirim foto terkompresi ke Edge Function `ai-food-estimate` (Gemini Vision) → menerima JSON deteksi → client memetakan ke TKPI lokal dan menghitung nutrisi dari gram yang dikonfirmasi user → user review lalu simpan. Saat offline, fitur analisis dinonaktifkan dengan pesan jelas dan user dapat input manual.

---

## 8. Backup, Restore, & Export

- **Export CSV**: Mengekspor riwayat log harian, nutrisi, dan workout sets ke file CSV lokal melalui `Expo FileSystem` + `Expo Sharing`.
- **Export PDF**: Menghasilkan ringkasan laporan mingguan/bulanan melalui HTML-to-PDF (`Expo Print` + `Expo Sharing`).
- **Backup & Restore JSON**: Mengekspor seluruh tabel milik pengguna (dalam format JSON terversi `schema_version`) agar data dapat dipulihkan jika perangkat diganti atau sesi anonim hilang.

---

## 9. Arsitektur UI & Desain Sistem (`prd/design.md`)

- **Komponen**: Dibangun di `src/components/ui/` mengadopsi standar komponen shadcn (`Button`, `Card`, `Input`, `Badge`, `Dialog`, `Sheet`, `Tabs`, `Separator`, `Progress`).
- **Styling**: `NativeWind v4` dengan semantic tokens di `global.css` dan `tailwind.config.js`.
- **Ikon**:
  - `lucide-react-native` untuk icon UI standar.
  - `react-icons` untuk icon media sosial dan platform eksternal.
- Spesifikasi lengkap, panduan ukuran, dan palet warna diatur secara mendalam di [design.md](file:///d:/My%20Repository/fitbro/PRD/design.md).
