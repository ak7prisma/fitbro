# System Architecture — GYM EVAL

Dokumen ini mendefinisikan arsitektur teknis **GYM EVAL** (v1 Android, Single-User, Offline-First, AI-Assisted Fitness & Nutrition Tracker).

## 1. Gambaran Besar Arsitektur

GYM EVAL menggunakan arsitektur **Cloud-Primary with Local SQLite Replica (Offline-First)** yang memisahkan penyimpanan data terstruktur, penyimpanan file gambar, logika analitik deterministik, sistem desain UI modern, dan orkestrasi AI backend berbasis **Supabase** dan **Google Gemini**.

```text
+---------------------------------------------------------------------------------+
|                        Android App (React Native + Expo)                        |
|  [Expo Router UI]                                                               |
|  [shadcn/ui (NativeWind v4 + React Native Reusables)]                           |
|  [lucide-react-native (UI Icons) + react-icons (Social Media)]                  |
|  [Zustand (Global State)] <-> [React Hook Form + Zod] <-> [Feature Hooks]       |
|         |                                                       |               |
|         v                                                       v               |
|  [Deterministic Rule Engine]                           [Repositories]           |
|  (Analytics, PR, Overload)                                  |                   |
|                                                             v                   |
|  [Media Queue + FileSystem]                       [PowerSync SQLite DB]         |
+-------------+-----------------------------------------------+-------------------+
              | (HTTPS + JWT)                                 | (WebSocket/HTTPS)
              v                                               v
+---------------------------+                   +-----------------------------+
|  Supabase Storage         |                   |  PowerSync Sync Service     |
|  (Bucket: food-photos)    |                   +--------------+--------------+
+---------------------------+                                  | (Replication +
                                                               |  Upload API)
+-----------------------------------+                          v
|  Supabase Edge Functions (Deno)   |           +-----------------------------+
|  (AI Proxy, Google Gen AI SDK,    |<--------->|  Supabase PostgreSQL        |
|   Zod Validation, Rate Limit)     |           |  (Primary Cloud DB + RLS)   |
+-----------------+-----------------+           +-----------------------------+
                  | (Google Gen AI API Key)
                  v
+-----------------------------------+
|  Google Gemini AI Engine          |
|  - Gemini 2.5 Flash (Vision/Eval) |
|  - Gemini 2.5 Pro (Chat/Deep-Dive)|
+-----------------------------------+
```

### Keputusan Arsitektur Kunci & Best Practices

1. **Backend Utuh Berbasis Supabase**:
   - **PostgreSQL**: Source of truth relasional dengan Row-Level Security (RLS) ketat di semua tabel.
   - **Supabase Auth**: Autentikasi anonim di latar belakang tanpa layar login yang mengganggu pengguna.
   - **Supabase Storage**: Bucket privat `food-photos` untuk penyimpanan foto makanan terkompresi.
   - **Supabase Edge Functions**: Serverless runtime Deno/TypeScript untuk AI Proxy, rate limiting, validasi Zod, dan integrasi Google Gemini API.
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
5. **AI Engine Berbasis Google Gemini**:
   - **Gemini 2.5 Flash**: Digunakan untuk estimasi nutrisi dari foto makanan (*Vision LLM*) dan evaluasi harian/mingguan cepat dengan latensi rendah dan *Structured JSON Output*.
   - **Gemini 2.5 Pro**: Digunakan untuk analisis dua mingguan (14 hari komparasi) yang membutuhkan penalaran konteks panjang (*long-context reasoning*) dan sesi interaktif **AI Chat**.
   - Pemanggilan dijalankan via SDK resmi `@google/genai` di Supabase Edge Functions tanpa mengekspos API key ke client.
6. **PowerSync + SQLite sebagai Lapisan Offline**:
   - Aplikasi selalu membaca dan menulis ke SQLite lokal sehingga navigasi dan logging instan bahkan saat mode pesawat. PowerSync mengelola replikasi dua arah dan antrean *upload* secara otomatis saat koneksi kembali.
7. **Pemisahan Media Biner dari PowerSync**:
   - Foto makanan disimpan di `Expo FileSystem`, dikompresi dengan `Expo ImageManipulator`, lalu diunggah melalui *upload queue* terpisah ke Supabase Storage.

---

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

> **Implementasi v1 saat ini (transisi)**: layer lokal memakai Zustand `persist` ke **SQLite** (`expo-sqlite/kv-store`) dan `syncOutbox` berisi intent tulis yang dapat diputar ulang (per record/tanggal). Sebelum menarik data cloud, outbox di-flush lebih dulu agar perubahan offline tidak tertimpa. Saat offline tanpa sesi valid, aplikasi tetap bisa dibuka memakai data lokal. PowerSync penuh tetap menjadi target arsitektur berikutnya.

---

## 4. Batas Tegas: Deterministic Rule Engine vs. AI Assistant

Prinsip inti GYM EVAL: **sistem menghitung, AI menafsirkan dan menyarankan.**

| Tanggung Jawab | Deterministic Engine (Client TS / SQL) | Google Gemini AI (via Supabase Edge Functions) |
| :--- | :--- | :--- |
| Total kalori, protein, karbo, lemak harian | Ya (SUM dari `meal_items`) | Tidak (hanya membaca hasil agregasi) |
| Total set, repetisi, volume per kelompok otot | Ya (agregasi `workout_sets`) | Tidak |
| Deteksi Personal Record (PR) & riwayat sesi lalu | Ya (query SQL lokal) | Tidak |
| Durasi tidur rata-rata, hidrasi, konsistensi postur | Ya (agregasi SQL lokal) | Tidak |
| Rekomendasi dasar Progressive Overload | Ya (heuristik rule engine di Sprint 5) | Ya (memberi konteks kualitatif & alternatif gerakan di Sprint 6) |
| Estimasi makanan dari foto | Tidak | Ya (Gemini 2.5 Flash Vision → JSON estimasi/rentang) |
| Evaluasi Harian, Mingguan (7 hari), Dua Mingguan (14 hari) | Menyediakan snapshot angka teragregasi | Ya (Gemini 2.5 Flash / Pro → temuan, korelasi pola, maks 3 fokus) |
| AI Chat kontekstual | Menyediakan ringkasan konteks 1d / 7d / 14d | Ya (Gemini 2.5 Pro → menjawab pertanyaan & usulan jadwal) |

### Aturan Progressive Overload Engine (Deterministik)

Berjalan lokal tanpa internet dan menjadi dasar saran pada Sprint 5 serta input konteks bagi AI di Sprint 6:
- Input per gerakan: histori 2–3 sesi terakhir untuk `exercise_id` yang sama (`weight_kg`, `reps`, `rpe`), target jadwal (`target_rep_min`, `target_rep_max`, `target_rpe`), dan konteks recovery 3 hari terakhir (`avg_sleep`, `fatigue_level`).
- Keputusan aturan dasar:
  1. **Naikkan Beban (`increase_load`)**: Semua working set mencapai atau melampaui `target_rep_max`, rata-rata `rpe <= target_rpe`, dan tidak ada flag kelelahan tinggi → sarankan naik beban (+2.5 kg untuk upper body / isolasi atau +5 kg untuk compound lower body).
  2. **Tambah Repetisi (`add_reps`)**: Beban stabil, repetisi masih di antara `target_rep_min` dan `target_rep_max - 1`, `rpe <= 8.5` → pertahankan beban, targetkan +1 s.d. +2 repetisi pada sesi berikutnya.
  3. **Pertahankan Beban (`maintain`)**: Repetisi masih di bawah `target_rep_min` atau `rpe >= 9.0` → pertahankan beban dan fokus pada teknik/recovery.
  4. **Evaluasi Recovery / Deload Ringan (`deload_check`)**: Repetisi turun pada beban yang sama selama 2 sesi beruntun disertai `fatigue_level >= 4` atau rata-rata tidur di bawah target → sarankan evaluasi tidur/hidrasi atau deload sementara 10%.

---

## 5. Arsitektur Backend AI Proxy (Supabase Edge Functions + Google Gemini)

Semua endpoint berada di `supabase/functions/` dan memanggil Google Gemini API via `@google/genai`:

| Endpoint | Model Google Gemini | Input Utama | Output Terstruktur (Zod) |
| :--- | :--- | :--- | :--- |
| `ai-food-estimate` | **Gemini 2.5 Flash** | `image_base64` (terkompresi) atau `storage_path`, optional `user_hint` | `items[]` (nama, porsi, rentang kalori/protein/karbo/lemak), `confidence`, `limitations_note` |
| `ai-evaluate` | **Gemini 2.5 Flash** (daily/weekly) / **Gemini 2.5 Pro** (biweekly) | `eval_type`, `period_start`, `period_end`, `aggregated_metrics_json` | `summary`, `highlights[]`, `concerns[]`, `data_evidence[]`, `next_priorities[]` (maks 3), `data_gaps[]` |
| `ai-workout-recommend` | **Gemini 2.5 Flash** | `exercise_history_json`, `available_equipment[]`, `recovery_summary`, `goal_context` | `recommendation_type`, `rationale`, `suggested_exercises[]`, `suggested_schedule_patch` |
| `ai-chat` | **Gemini 2.5 Pro** | `session_id`, `message`, `context_window` (`daily` \| `7d` \| `14d`), `context_summary_json` | `reply_markdown`, `cited_metrics[]`, `suggested_action` (opsional, butuh konfirmasi user) |

### Keamanan, Biaya, & Reliabilitas AI
- **Environment Variable**: `GEMINI_API_KEY` dan konfigurasi model disimpan aman di Supabase Secrets.
- **Validasi JWT & Rate Limit**: Setiap Edge Function memverifikasi JWT pengguna dan membatasi kuota harian per `user_id` (mis. maks 20 food photo estimate dan 50 chat/evaluasi per hari).
- **Structured Output**: Memanfaatkan fitur `responseSchema` dari Google Gemini SDK untuk menjamin format JSON 100% valid sebelum divalidasi ulang dengan Zod.
- **Timeout & Retry UX**: Client memasang timeout wajar (25 detik), menampilkan shadcn loading state / skeleton, pesan error jelas, dan tombol "Coba Lagi".

---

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
6. Pengiriman ke `ai-food-estimate` hanya terjadi jika user menekan tombol analisis secara eksplisit.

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
