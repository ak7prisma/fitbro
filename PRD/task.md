# Engineering Task Backlog — GYM EVAL

Backlog ini memecah roadmap **Sprint 0 s.d. Sprint 7** (estimasi 5 hari kerja per sprint) menjadi task teknis yang terukur untuk coding agent, mengacu pada standar arsitektur dan sistem desain di `prd/architecture.md` dan `prd/design.md`.

> **Tech Stack & Libraries Utama**:
> - **Backend**: Supabase (PostgreSQL, Supabase Auth Anonymous, Supabase Storage, Supabase Edge Functions).
> - **UI System**: shadcn/ui untuk React Native (NativeWind v4 + React Native Reusables / `@rn-primitives` + `cn()`).
> - **Ikon**: `lucide-react-native` (General UI icons) & `react-icons` (Social Media & Brand icons).
> - **Form & Validasi**: `react-hook-form` + `zod` + `@hookform/resolvers/zod`.
> - **State Management**: `zustand` (dengan middleware persist & immer).
> - **Routing**: `Expo Router` (file-based navigation).
> - **Model AI**: Google Gemini (Gemini 2.5 Flash untuk Vision/Evaluasi & Gemini 2.5 Pro untuk Chat/Deep Analysis) via `@google/genai` di Supabase Edge Functions.
> - **Offline Sync**: PowerSync + `@op-engineering/op-sqlite`.

---

## Sprint 0 — Fondasi Proyek, Toolchain & shadcn UI System

**Target**: Aplikasi React Native + Expo Dev Build berjalan di Android dengan TypeScript strict, Expo Router, NativeWind v4, pustaka komponen shadcn, icon system, Zustand, dan testing.

- [ ] `[S0-01]` Inisialisasi proyek Expo (TypeScript template) dengan `strict: true` di `tsconfig.json` dan konfigurasi ESLint + Prettier.
- [ ] `[S0-02]` Konfigurasi `eas.json` dan verifikasi **Expo Development Build** Android (bukan Expo Go) berjalan di emulator/device.
- [ ] `[S0-03]` Setup struktur folder feature-sliced (`src/app`, `src/features`, `src/core`, `src/services`, `src/components/ui`, `src/theme`, `supabase/`).
- [x] `[S0-04]` Setup **NativeWind v4** (Tailwind CSS for React Native) dengan token tema shadcn di `global.css` dan `tailwind.config.js` sesuai `prd/design.md`.
- [x] `[S0-05]` Setup helper `cn()` (`clsx` + `tailwind-merge`) di `src/lib/utils.ts` dan buat koleksi komponen dasar **shadcn** di `src/components/ui/` (`Button`, `Card`, `Input`, `Badge`, `Progress`, `SegmentedControl`, `Separator`).
- [ ] `[S0-06]` Setup pustaka ikon: integrasikan **`lucide-react-native`** (selesai) untuk ikon UI umum dan buat wrapper **`react-icons`** (`SocialIcon`) untuk ikon media sosial/brand.
- [x] `[S0-07]` Setup **Expo Router** dengan tab utama: `Today` (termasuk `Analytics`), `Workout`, `Recovery`, `Nutrisi`, `Settings`, serta layar `/ai` via tombol melayang.
- [x] `[S0-08]` Setup **Zustand** store global dan setup integrasi **React Hook Form** + **Zod**.
- [x] `[S0-09]` Buat helper inti di `src/core/utils/`: `uuid.ts` (UUIDv4), `date.ts` (`getLocalDateString`, validasi batas edit 7 hari, rentang Senin–Minggu), dan unit test Jest untuk keduanya.
- [x] `[S0-10]` Setup Jest (`npm test`) dan pastikan pipeline `tsc --noEmit && npm run lint && npm test` lulus.

**Acceptance Criteria**: Build dev Android menyala, komponen shadcn tampil rapi dalam dark mode, icon Lucide & social media ter-render presisi, dan semua unit test utilitas lulus.

---

## Sprint 1 — Supabase Backend, Anonymous Auth & PowerSync Offline Sync

**Target**: Database cloud Supabase PostgreSQL, RLS policies, silent anonymous auth, replika SQLite lokal, dan sinkronisasi dua arah berfungsi penuh (online & offline).

- [x] `[S1-01]` Buat file migration awal `supabase/migrations/0001_initial_schema.sql` sesuai `prd/database.md` (semua 19 tabel + index + RLS policies + bucket `food-photos`).
- [x] `[S1-02]` Buat `supabase/powersync/sync-rules.yaml` untuk bucket `user_data` berbasis `request.user_id()`.
- [ ] `[S1-03]` Konfigurasi bucket privat `food-photos` di Supabase Storage beserta RLS policy berbasis `<user_id>/*`.
- [ ] `[S1-04]` Implementasikan `src/core/auth/anonymousAuth.ts` menggunakan `supabase.auth.signInAnonymously()` dan `Expo SecureStore` adapter (dengan fallback first-launch offline).
- [ ] `[S1-05]` Implementasikan `src/core/db/schema.ts` (PowerSync SQLite schema) dan `src/core/db/connector.ts` (`PowerSyncBackendConnector` dengan idempotent upsert & soft-delete handling).
- [ ] `[S1-06]` Implementasikan `useSyncStore` (Zustand) untuk memantau status sync dan tampilkan shadcn `Badge` + ikon Lucide (`CheckCircle2`, `RefreshCw`, `WifiOff`) di header.
- [ ] `[S1-07]` Implementasikan seeder otomatis saat user pertama kali dibuat: `user_profiles` default + minimal 32 gerakan standar (16 kelompok otot) + `posture_routines` pagi/malam.
- [ ] `[S1-08]` Jalankan **Uji Offline Dasar** (mode pesawat → insert/update record uji → force close → buka lagi → online → verifikasi di Supabase PostgreSQL tanpa duplikasi).

**Acceptance Criteria**: Aplikasi masuk langsung tanpa login, data tersimpan offline di SQLite, dan tersinkronisasi bersih ke Supabase PostgreSQL saat online.

---

## Sprint 2 — Today Dashboard, Body Metrics & Nutrition Tracker (+ Foto Lokal)

**Target**: Pengguna dapat mengisi log harian berbasis tanggal, mencatat metrik tubuh, mencatat nutrisi/hidrasi, mengambil foto makanan, dan mengoreksi estimasi nutrisi dengan form validasi Zod.

- [ ] `[S2-01]` Implementasikan `dailyLogRepository.ts` (get-or-create per `local_date`, update status modul `empty/draft/completed`, penegakan read-only >7 hari lalu, trigger `markEvaluationsStale`).
- [ ] `[S2-02]` Bangun layar **Today Dashboard** menggunakan komponen shadcn (`Card`, `Badge`, `Progress`), pemilih tanggal, dan status 5 modul dengan ikon `lucide-react-native`.
- [ ] `[S2-03]` Implementasikan fitur **Body Metrics** (`bodyRepository.ts`, Zod schema, form React Hook Form dengan dukungan tegas `NULL` vs `0`).
- [ ] `[S2-04]` Implementasikan fitur **Nutrition & Hydration** (`nutritionRepository.ts`, tambah/edit/soft-delete `meals`, `meal_items`, dan quick-add `hydration_logs`).
- [ ] `[S2-05]` Implementasikan kalkulasi deterministik harian (total kalori, protein, karbo, lemak, total air ml) sebagai pure functions + unit test (memastikan `NULL` tidak merusak agregasi).
- [ ] `[S2-06]` Implementasikan alur **Foto Makanan**: kamera/galeri (`Expo ImagePicker`), kompresi (`Expo ImageManipulator`), simpan ke `Expo FileSystem`, catat di `food_photos`, dan form review koreksi nutrisi manual (dengan mock AI estimator untuk persiapan Sprint 6).
- [ ] `[S2-07]` Implementasikan `MediaUploadQueue` di `src/core/sync/mediaQueue.ts` untuk mengunggah foto ke Supabase Storage secara otomatis saat online.

**Acceptance Criteria**: Input Body Metrics, Nutrition, Hydration, dan Foto Makanan bekerja online/offline; validasi form RHF + Zod aktif; edit >7 hari terkunci.

---

## Sprint 3 — Gym Workout Tracker, Exercise Library & Schedule

**Target**: Pencatatan latihan gym lengkap (lokasi, 16 kelompok otot, custom exercise, jadwal, set warm-up/working, berat, repetisi, RPE 6.0–10.0, dan referensi sesi lalu).

- [ ] `[S3-01]` Implementasikan **Gym Locations** CRUD (`gymLocationRepository.ts`) beserta daftar peralatan per lokasi.
- [ ] `[S3-02]` Implementasikan **Exercise Library** (`exerciseRepository.ts`): filter berdasarkan 16 kelompok otot standar menggunakan shadcn `Tabs`, pencarian cepat, dan tambah gerakan custom.
- [ ] `[S3-03]` Implementasikan **Workout Schedule** (`scheduleRepository.ts`): atur hari latihan/istirahat, split, target gerakan (target set, repetisi min–max, target RPE), dan transisi status (`planned`, `completed`, `skipped`, `rescheduled`).
- [ ] `[S3-04]` Implementasikan **Active Workout Logger** (`workoutRepository.ts`): mulai dari jadwal atau ad-hoc, auto-save setiap set ke SQLite lokal, input jenis set (`warmup`/`working`), berat, repetisi, RPE `6.0–10.0` (step `0.5`).
- [ ] `[S3-05]` Implementasikan query **Previous Session Reference**: tampilkan beban, repetisi, dan RPE sesi terakhir untuk `exercise_id` yang sama langsung di kartu gerakan.
- [ ] `[S3-06]` Tulis unit test untuk validasi set/RPE, transisi status jadwal, dan query histori sesi sebelumnya.

**Acceptance Criteria**: Pengguna dapat mencatat sesi latihan secara cepat saat offline, melihat performa sesi lalu, dan menyelesaikan jadwal tanpa kehilangan data.

---

## Sprint 4 — Posture, Recovery, Kalender Konsistensi & Notifikasi

**Target**: Modul tracker harian lengkap dengan kalender riwayat dan pengingat lokal.

- [ ] `[S4-01]` Implementasikan **Posture Tracker** (`postureRepository.ts`): checklist master rutin pagi/malam, centang realisasi harian, catat durasi/repetisi, dan kolom keluhan.
- [ ] `[S4-02]` Implementasikan **Recovery Tracker** (`recoveryRepository.ts`): durasi tidur, kualitas tidur (1–5), energi (1–5), kelelahan (1–5), penanda hari istirahat, dan catatan.
- [ ] `[S4-03]` Bangun **Kalender Konsistensi** (tampilan bulanan interaktif dengan indikator shadcn badges: log lengkap, draft, sesi gym, hari istirahat).
- [ ] `[S4-04]` Implementasikan **Expo Notifications** (`notificationService.ts`): pengingat jadwal gym, pengingat isi log harian, dan pengingat evaluasi mingguan yang bisa dikonfigurasi di Settings.
- [x] `[S4-05]` Implementasikan **Integrasi Health Connect** (Xiaomi Smart Band via Mi Fitness): izin baca Health Connect, `readHealthSnapshot(7)`, agregasi harian pure function (`health_metrics`), sinkron otomatis saat aplikasi dibuka + tombol manual, serta fallback tampilan recovery (manual menang, impor hanya mengisi `NULL`). Termasuk migration `0004_health_metrics.sql`, sync rule, dan unit test agregasi.

**Acceptance Criteria**: Seluruh 5 modul tracker aktif di Today Dashboard dan kalender konsistensi mencerminkan data aktual.

---

## Sprint 5 — Deterministic Rule Engine, Progressive Overload & Grafik Analitik

**Target**: Analitik mingguan/bulanan dan rekomendasi progressive overload berjalan 100% akurat secara lokal tanpa ketergantungan pada AI.

- [x] `[S5-01]` Implementasikan `src/core/engine/aggregators.ts`:
  - Rekap harian, rekap 7 hari (Senin–Minggu), dan komparasi 14 hari (Minggu A vs Minggu B).
  - Volume per kelompok otot (total working sets & total tonase `weight * reps`).
  - Deteksi Personal Record (PR) per gerakan (beban tertinggi & estimasi 1RM Epley).
  - Distribusi RPE, tren berat badan & lingkar perut, rata-rata kalori/makro/air, rata-rata tidur (mengabaikan `NULL`).
- [x] `[S5-02]` Implementasikan `src/core/engine/progressiveOverload.ts`: aturan deterministik (`increase_load`, `add_reps`, `maintain`, `deload_check`) dengan alasan berbasis data histori & recovery.
- [ ] `[S5-03]` Tulis unit test komprehensif (minimal 90% coverage untuk `core/engine/`) mencakup kasus data kosong/parsial, penurunan performa, kelelahan tinggi, dan periode lintas bulan/tahun.
- [ ] `[S5-04]` Bangun layar **Analytics** menggunakan Victory Native / React Native SVG: grafik tren berat badan, nutrisi/hidrasi, tidur, volume per otot, progres beban/repetisi per gerakan, distribusi RPE, dan daftar PR.

**Acceptance Criteria**: Semua grafik dan rekomendasi progressive overload tampil akurat offline dan 100% terverifikasi oleh unit test.

---

## Sprint 6 — Supabase Edge Functions & Google Gemini AI Assistant Integration

**Target**: Seluruh fitur AI terintegrasi aman lewat Supabase Edge Functions menggunakan SDK resmi Google Gemini (`@google/genai`) dengan model Gemini 2.5 Flash & Pro, structured output, grounding data ketat, dan human-in-the-loop approval.

- [ ] `[S6-01]` Buat shared utilities di `supabase/functions/_shared/`: verifikasi JWT Supabase, rate limiter per `user_id`, inisialisasi `@google/genai` dengan API key aman, dan Zod response validator.
- [ ] `[S6-02]` Implementasikan Edge Function `ai-food-estimate` dengan **Google Gemini 2.5 Flash** (Vision multimodal → JSON terstruktur: estimasi komponen, rentang kalori/makro, confidence, `limitations_note`) dan hubungkan ke alur foto makanan Sprint 2.
- [ ] `[S6-03]` Implementasikan Edge Function `ai-evaluate`:
  - Mode `daily` & `weekly` (Senin–Minggu) menggunakan **Gemini 2.5 Flash** (maksimal 3 prioritas).
  - Mode `biweekly` (komparasi 14 hari) menggunakan **Gemini 2.5 Pro** untuk penalaran pola mendalam disertai bukti data konkret.
- [ ] `[S6-04]` Implementasikan Edge Function `ai-workout-recommend` dengan **Gemini 2.5 Flash** (usulan alternatif gerakan sesuai alat di `gym_locations` atau penyesuaian jadwal).
- [ ] `[S6-05]` Implementasikan Edge Function `ai-chat` dengan **Gemini 2.5 Pro** menggunakan konteks pre-aggregated (`daily` / `7d` / `14d`) dan payload usulan aksi `suggested_action_json`.
- [ ] `[S6-06]` Bangun UI **AI Hub** menggunakan komponen shadcn (`Card`, `Badge` status stale, modal `Dialog` untuk konfirmasi aksi **"Terapkan Perubahan" / "Tolak"** sebelum mengubah jadwal latihan).
- [ ] `[S6-07]` Uji ketahanan AI: skenario offline (`pending_online`), timeout/error + tombol "Coba Lagi", foto buram (`limitations_note`), dan audit tidak ada API key di bundle client.

**Acceptance Criteria**: Google Gemini terhubung via Supabase Edge Functions, structured output tervalidasi Zod, dan tidak ada perubahan jadwal tanpa persetujuan eksplisit user.

---

## Sprint 7 — Backup/Restore, Social Sharing, Security Audit & Release Candidate

**Target**: Aplikasi siap rilis Android (Release Candidate) dengan fitur backup data, sharing kartu capaian dengan `react-icons`, keamanan terverifikasi, dan regresi lulus.

- [ ] `[S7-01]` Implementasikan **Export CSV** (log harian, nutrisi, workout sets) dan **Export PDF** (ringkasan mingguan/bulanan) yang dapat dibagikan lewat Android Share Sheet.
- [ ] `[S7-02]` Implementasikan **Social Sharing Card**: kartu grafis capaian latihan / PR mingguan yang siap dibagikan ke media sosial (Instagram, TikTok, X/Twitter) menggunakan tombol berikon `react-icons`.
- [ ] `[S7-03]` Implementasikan **Backup & Restore JSON** (validasi Zod `schema_version`) serta fitur **Hapus Data** dengan modal dialog shadcn dua langkah.
- [ ] `[S7-04]` Audit desain & aksesibilitas: verifikasi semua komponen shadcn mematuhi WCAG AA, target sentuh ≥44pt, icon Lucide & react-icons konsisten, dan dark mode nyaman di mata.
- [ ] `[S7-05]` Audit keamanan: pastikan RLS aktif di seluruh tabel PostgreSQL Supabase & bucket Storage, secret Gemini API terlindungi di Edge Functions, dan rate limiter aktif.
- [ ] `[S7-06]` Jalankan **Full Regression & Airplane Mode Test**: alur offline-online, force-close, re-sync tanpa duplikasi, batas edit 7 hari, dan seluruh alur Google Gemini.
- [ ] `[S7-07]` Build Android Release Candidate (`.apk` / `.aab`) via **EAS Build** dan dokumentasikan Test Report final.

**Acceptance Criteria**: Seluruh Quality Goals (Usability, Data Accuracy, AI Reliability, Performance, Offline Persistence, Sync Reliability, Security & Privacy, Accessibility) teruji dan lulus 100%.
