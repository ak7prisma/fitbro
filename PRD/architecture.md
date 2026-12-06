# System Architecture — GYM EVAL

Dokumen ini mendefinisikan arsitektur teknis **GYM EVAL** (v1 Android, Single-User, Offline-First, AI-Assisted Fitness & Nutrition Tracker).

## 1. Gambaran Besar Arsitektur

GYM EVAL menggunakan arsitektur **Cloud-Primary with Local SQLite Replica (Offline-First)** yang memisahkan penyimpanan data terstruktur, penyimpanan file gambar, logika analitik deterministik, sistem desain UI modern, orkestrasi AI non-food berbasis **Supabase + Google Gemini**, dan **food recognition server-side** berbasis **Python FastAPI + YOLOv8 (pretrained)**.

```text
+---------------------------------------------------------------------------------+
|                        Android App (React Native + Expo)                        |
|  [Expo Router UI + shadcn/ui (NativeWind v4)]                                   |
|  [Zustand] <-> [React Hook Form + Zod] <-> [Feature Hooks]                      |
|         |                                                       |               |
|         v                                                       v               |
|  [Deterministic Rule Engine]                           [Repositories]           |
|  (Analytics, PR, Nutrition Calc)                            |                   |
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
|  (JWT, Rate Limit, Zod, Proxy)    |           |  (Primary Cloud DB + RLS)   |
+----+-------------------------+----+           +-----------------------------+
     | (food-recognition)      | (non-food AI)
     v                         v
+---------------------------+  +-----------------------------------+
| Python FastAPI Service    |  | Google Gemini (non-food only)     |
| (ml/food_recognition/)    |  | - 2.5 Flash (Eval/Recommend)      |
| YOLOv8n Indonesian Food   |  | - 2.5 Pro (Biweekly/Chat)         |
| pretrained (server-side)  |  +-----------------------------------+
+---------------------------+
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
5. **AI Engine Terpisah (Food Vision vs Non-Food)**:
   - **Food Recognition v1**: Memakai pretrained **YOLOv8n Indonesian Food Detection v1** di microservice Python `ml/food_recognition/` (FastAPI + Ultralytics). Model hanya mendeteksi label/kelas, confidence, dan bounding box. Nutrisi dihitung deterministik dari TKPI 2017 + berat yang dikonfirmasi user. Gemini Vision **dilarang** dipakai untuk food recognition v1.
   - **Gemini 2.5 Flash**: Digunakan untuk evaluasi harian/mingguan cepat dan rekomendasi non-food (bukan estimasi foto makanan).
   - **Gemini 2.5 Pro**: Digunakan untuk analisis dua mingguan (14 hari komparasi) dan sesi interaktif **AI Chat**.
   - Pemanggilan Gemini dijalankan via SDK resmi `@google/genai` di Supabase Edge Functions tanpa mengekspos API key ke client. Food recognition lewat Edge Function `ai-food-estimate` yang mem-proxy ke FastAPI dengan HTTPS + secret internal; secret tidak pernah disimpan di app Expo.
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

> **Implementasi v1**: Menggunakan **PowerSync** (`@powersync/react-native` + `@op-engineering/op-sqlite`) sebagai lapisan sinkronisasi utama. Semua data log harian disimpan di SQLite lokal dan disinkronkan otomatis ke Supabase PostgreSQL. Arsitektur ini menggantikan sistem outbox manual sebelumnya untuk skalabilitas dan integritas data yang lebih baik.

---

## 4. Batas Tegas: Deterministic Engine vs. ML Vision vs. AI Assistant

Prinsip inti GYM EVAL: **sistem menghitung, model mendeteksi, AI menafsirkan dan menyarankan.**

| Tanggung Jawab | Deterministic Engine (Client TS / SQL) | YOLO Food Service (FastAPI, server-side) | Google Gemini (Edge Functions, non-food) |
| :--- | :--- | :--- | :--- |
| Total kalori, protein, karbo, lemak harian | Ya (SUM dari `meal_items` terkonfirmasi) | Tidak | Tidak |
| Hitung nutrisi dari berat makanan | Ya (`gram/100 * nutrient_per_100g` dari TKPI) | Tidak | Tidak |
| Total set, repetisi, volume, PR, tidur, hidrasi | Ya (agregasi SQL lokal) | Tidak | Tidak |
| Rekomendasi dasar Progressive Overload | Ya (rule engine Sprint 5) | Tidak | Ya (konteks kualitatif opsional) |
| Deteksi makanan dari foto | Tidak | Ya (class_name, confidence, bbox) | Tidak (Gemini Vision dilarang v1) |
| Mapping label makanan ke nutrisi | Ya (TKPI JSON + status exact/approximate/unmapped) | Tidak | Tidak |
| Evaluasi Harian/Mingguan/Dua Mingguan | Menyediakan snapshot teragregasi | Tidak | Ya (Gemini Flash/Pro, maks 3 fokus) |
| AI Chat kontekstual | Menyediakan konteks teragregasi | Tidak | Ya (Gemini Pro) |

### Aturan Progressive Overload Engine (Deterministik)

Berjalan lokal tanpa internet dan menjadi dasar saran pada Sprint 5 serta input konteks bagi AI di Sprint 6:
- Input per gerakan: histori 2–3 sesi terakhir untuk `exercise_id` yang sama (`weight_kg`, `reps`, `rpe`), target jadwal (`target_rep_min`, `target_rep_max`, `target_rpe`), dan konteks recovery 3 hari terakhir (`avg_sleep`, `fatigue_level`).
- Keputusan aturan dasar:
  1. **Naikkan Beban (`increase_load`)**: Semua working set mencapai atau melampaui `target_rep_max`, rata-rata `rpe <= target_rpe`, dan tidak ada flag kelelahan tinggi → sarankan naik beban (+2.5 kg untuk upper body / isolasi atau +5 kg untuk compound lower body).
  2. **Tambah Repetisi (`add_reps`)**: Beban stabil, repetisi masih di antara `target_rep_min` dan `target_rep_max - 1`, `rpe <= 8.5` → pertahankan beban, targetkan +1 s.d. +2 repetisi pada sesi berikutnya.
  3. **Pertahankan Beban (`maintain`)**: Repetisi masih di bawah `target_rep_min` atau `rpe >= 9.0` → pertahankan beban dan fokus pada teknik/recovery.
  4. **Evaluasi Recovery / Deload Ringan (`deload_check`)**: Repetisi turun pada beban yang sama selama 2 sesi beruntun disertai `fatigue_level >= 4` atau rata-rata tidur di bawah target → sarankan evaluasi tidur/hidrasi atau deload sementara 10%.

---

## 5. Arsitektur Backend (Supabase Edge Functions + Python Food Service)

### A. Food Recognition (YOLO v1)

| Komponen | Tanggung Jawab |
| :--- | :--- |
| Endpoint publik | `POST /functions/v1/ai-food-estimate` (Supabase Edge Function) |
| Service internal | `POST /v1/infer` (FastAPI `ml/food_recognition/`, HTTPS + `X-Internal-Secret`) |
| Model | Pretrained `wuriyanto/yolo8-indonesian-food-detection-v1` (`model.pt`, YOLOv8n, 12 kelas) |
| Input Edge Function | JWT + `{ image_base64, mime_type, user_hint? }` (gambar terkompresi) |
| Output FastAPI | `{ success, detections:[{class_name, confidence, bbox:[x1,y1,x2,y2]}], model, inference_ms }` |
| Output Edge Function (Zod) | `{ success, detections:[{detection_id,class_name,confidence,bbox,tkpi_mapping,portion_note}], limitations_note, model }` |
| Nutrisi | Dihitung client-side/deterministik dari TKPI JSON setelah user konfirmasi berat gram |

Catatan: `tkpi_mapping` berisi status `exact|approximate|unmapped` + metadata TKPI 2017. Jangan mengarang nilai nutrisi. Jangan klaim berat akurat dari bbox.

### B. Non-Food AI (Google Gemini)

| Endpoint | Model | Input Utama | Output Terstruktur (Zod) |
| :--- | :--- | :--- | :--- |
| `ai-evaluate` | **Gemini 2.5 Flash** (daily/weekly) / **Gemini 2.5 Pro** (biweekly) | `eval_type`, `period_start`, `period_end`, `aggregated_metrics_json` | `summary`, `highlights[]`, `concerns[]`, `data_evidence[]`, `next_priorities[]` (maks 3), `data_gaps[]` |
| `ai-workout-recommend` | **Gemini 2.5 Flash** | `exercise_history_json`, `available_equipment[]`, `recovery_summary`, `goal_context` | `recommendation_type`, `rationale`, `suggested_exercises[]`, `suggested_schedule_patch` |
| `ai-chat` | **Gemini 2.5 Pro** | `session_id`, `message`, `context_window`, `context_summary_json` | `reply_markdown`, `cited_metrics[]`, `suggested_action` (opsional, butuh konfirmasi user) |

### C. Keamanan, Biaya, & Reliabilitas
- **Secrets**: `GEMINI_API_KEY`, `FASTAPI_FOOD_URL`, `FASTAPI_FOOD_SECRET` disimpan di Supabase Secrets/server env; tidak ada secret di bundle Expo.
- **JWT & Rate Limit**: Semua Edge Function memverifikasi JWT Supabase dan membatasi kuota per `user_id` (mis. food estimate 20/hari, chat/eval 50/hari).
- **Validasi**: Zod di Edge Function dan client; FastAPI memvalidasi tipe/ukuran gambar.
- **Timeout & Retry UX**: timeout 25 detik, loading/skeleton, error jelas, tombol "Coba Lagi"; offline → `pending_online`.
- **Model lifecycle**: bobot YOLO diunduh via script dari Hugging Face repo resmi, diverifikasi load+class names; dimuat sekali saat startup FastAPI.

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
6. Pengiriman ke `ai-food-estimate` hanya terjadi jika user menekan tombol analisis secara eksplisit. Edge Function meneruskan gambar ke FastAPI YOLO service, menerima `detections[]`, lalu client melakukan review/koreksi dan perhitungan nutrisi TKPI sebelum simpan.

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
