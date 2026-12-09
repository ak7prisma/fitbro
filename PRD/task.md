# Engineering Task Backlog 窶・GYM EVAL

Backlog ini memecah roadmap **Sprint 0 s.d. Sprint 7** (estimasi 5 hari kerja per sprint) menjadi task teknis yang terukur untuk coding agent, mengacu pada standar arsitektur dan sistem desain di `prd/architecture.md` dan `prd/design.md`.

> **Tech Stack & Libraries Utama**:
> - **Backend**: Supabase (PostgreSQL, Supabase Auth Anonymous, Supabase Storage, Supabase Edge Functions).
> - **UI System**: shadcn/ui untuk React Native (NativeWind v4 + React Native Reusables / `@rn-primitives` + `cn()`).
> - **Ikon**: `lucide-react-native` (General UI icons) & `react-icons` (Social Media & Brand icons).
> - **Form & Validasi**: `react-hook-form` + `zod` + `@hookform/resolvers/zod`.
> - **State Management**: `zustand` (dengan middleware persist & immer).
> - **Routing**: `Expo Router` (file-based navigation).
> - **Model AI**: Google Gemini Vision (food photo recognition via Edge Function/proxy, opt-in, butuh internet) + Google Gemini 2.5 Flash/Pro via `@google/genai` untuk evaluasi/chat/rekomendasi non-food. Nutrisi final makanan dihitung deterministik dari TKPI lokal + gram konfirmasi user.
> - **Offline Sync**: PowerSync + `@op-engineering/op-sqlite`.

## Progress Snapshot (per 2026-12-08)

> Snapshot untuk melanjutkan pekerjaan nanti. Perbarui setiap ada perubahan status.

**Keputusan arsitektur (disetujui):** data layer memakai **Zustand persist (AsyncStorage) + Supabase sync langsung** (`src/core/store/*`, `src/core/sync/*`). **PowerSync tidak dipakai** (deviasi dari `architecture.md`/AGENTS); S1-05 diadaptasi ke pendekatan ini.

**Ringkasan status per sprint**
- **Sprint 0** — selesai: S0-01/02/03/04/05/07/08/09/10. Catatan: S0-02 `eas.json` + `expo-dev-client` siap, build device belum dijalankan. **S0-06 tertunda**: `SocialIcon`/`react-icons` tidak kompatibel React Native (ditunda ke S7-02).
- **Sprint 1** — S1-01/02/03/04/06/07 selesai; S1-05 diadaptasi (bukan PowerSync); **S1-08** uji offline manual belum.
- **Sprint 2** — S2-02/03/04/05/06 selesai. **Sisa:** S2-01 (lifecycle/get-or-create daily log), S2-07 (media upload queue + retry), penyempurnaan S2-06 (simpan foto permanen ke FileSystem).
- **Sprint 3** — S3-02/03/05 selesai. **Sisa:** S3-01 (UI CRUD gym locations), S3-04 (ad-hoc + autosave per set), S3-06 (test histori sesi).
- **Sprint 4** — S4-02 selesai. **Sisa:** S4-01 (durasi/repetisi posture), S4-03 (badge hari istirahat), S4-04 (Expo Notifications).
- **Sprint 5** — S5-02 selesai. **Sisa:** S5-01 (rekap harian/7-hari, distribusi RPE, trend helper), S5-03 (coverage 90%), S5-04 (layar Analytics/charts).
- **Sprint 6** — S6-ML-* + S6-AI-01..04 selesai (runtime Gemini belum diverifikasi). **Sisa:** S6-QA-01 (uji offline/timeout/rate-limit + audit bundle).
- **Sprint 7** — S7-03/05 selesai. **Sisa:** S7-01 (PDF), S7-02 (social card + ikon sosial), S7-04 (audit a11y), S7-06 (regresi/airplane), S7-07 (EAS RC build).

**Verifikasi terakhir:** `tsc --noEmit` 0 error, `expo lint` 0 error (2 warning `require()` disengaja), `jest` 58/58, `expo-doctor` 20/20, `expo export --platform android` sukses.

**Langkah berikut (berurutan):** Sprint 2 → S2-01, S2-07, S2-06 → Sprint 3 → S3-01, S3-04, S3-06 → dst. Ikuti daftar "Sisa" di atas.

---


## Sprint 0 窶・Fondasi Proyek, Toolchain & shadcn UI System

**Target**: Aplikasi React Native + Expo Dev Build berjalan di Android dengan TypeScript strict, Expo Router, NativeWind v4, pustaka komponen shadcn, icon system, Zustand, dan testing.

- [x] `[S0-01]` Inisialisasi proyek Expo (TypeScript template) dengan `strict: true` di `tsconfig.json` dan konfigurasi ESLint + Prettier.
- [x] `[S0-02]` Konfigurasi `eas.json` dan verifikasi **Expo Development Build** Android (bukan Expo Go) berjalan di emulator/device. _(eas.json + `expo-dev-client` siap; eksekusi build perangkat masih perlu dijalankan)_
- [x] `[S0-03]` Setup struktur folder feature-sliced (`src/app`, `src/features`, `src/core`, `src/services`, `src/components/ui`, `src/theme`, `supabase/`).
- [x] `[S0-04]` Setup **NativeWind v4** (Tailwind CSS for React Native) dengan token tema shadcn di `global.css` dan `tailwind.config.js` sesuai `prd/design.md`.
- [x] `[S0-05]` Setup helper `cn()` (`clsx` + `tailwind-merge`) di `src/lib/utils.ts` dan buat koleksi komponen dasar **shadcn** di `src/components/ui/` (`Button`, `Card`, `Input`, `Badge`, `Progress`, `SegmentedControl`, `Separator`).
- [ ] `[S0-06]` Setup pustaka ikon: integrasikan **`lucide-react-native`** (selesai) untuk ikon UI umum dan buat wrapper **`react-icons`** (`SocialIcon`) untuk ikon media sosial/brand. _(tertunda: `react-icons` merender `<svg>` DOM sehingga tidak kompatibel langsung dengan React Native; perlu strategi wrapper native — lihat S7-02)_
- [x] `[S0-07]` Setup **Expo Router** dengan tab utama: `Today` (termasuk `Analytics`), `Workout`, `Recovery`, `Nutrisi`, `Settings`, serta layar `/ai` via tombol melayang.
- [x] `[S0-08]` Setup **Zustand** store global dan setup integrasi **React Hook Form** + **Zod**.
- [x] `[S0-09]` Buat helper inti di `src/core/utils/`: `uuid.ts` (UUIDv4), `date.ts` (`getLocalDateString`, validasi batas edit 7 hari, rentang Senin窶溺inggu), dan unit test Jest untuk keduanya.
- [x] `[S0-10]` Setup Jest (`npm test`) dan pastikan pipeline `tsc --noEmit && npm run lint && npm test` lulus.

**Acceptance Criteria**: Build dev Android menyala, komponen shadcn tampil rapi dalam dark mode, icon Lucide & social media ter-render presisi, dan semua unit test utilitas lulus.

---

## Sprint 1 窶・Supabase Backend, Anonymous Auth & PowerSync Offline Sync

**Target**: Database cloud Supabase PostgreSQL, RLS policies, silent anonymous auth, replika SQLite lokal, dan sinkronisasi dua arah berfungsi penuh (online & offline).

- [x] `[S1-01]` Buat file migration awal `supabase/migrations/0001_initial_schema.sql` sesuai `prd/database.md` (semua 19 tabel + index + RLS policies + bucket `food-photos`).
- [x] `[S1-02]` Buat `supabase/powersync/sync-rules.yaml` untuk bucket `user_data` berbasis `request.user_id()`.
- [x] `[S1-03]` Konfigurasi bucket privat `food-photos` di Supabase Storage beserta RLS policy berbasis `<user_id>/*`.
- [x] `[S1-04]` Implementasikan `src/core/auth/anonymousAuth.ts` menggunakan `supabase.auth.signInAnonymously()` dan `Expo SecureStore` adapter (dengan fallback first-launch offline).
- [x] `[S1-05]` Implementasikan `src/core/db/schema.ts` (PowerSync SQLite schema) dan `src/core/db/connector.ts` (`PowerSyncBackendConnector` dengan idempotent upsert & soft-delete handling). _(DIADAPTASI: skema domain di `src/core/schemas/domain.ts`; persistensi lokal `src/core/store/*`; sync idempotent + soft-delete di `src/core/sync/*`. PowerSync tidak dipakai sesuai keputusan arsitektur.)_
- [x] `[S1-06]` Implementasikan `useSyncStore` (Zustand) untuk memantau status sync dan tampilkan shadcn `Badge` + ikon Lucide (`CheckCircle2`, `RefreshCw`, `WifiOff`) di header. _(via `syncStatus` di store + `SyncStatusPill` di header)_
- [x] `[S1-07]` Implementasikan seeder otomatis saat user pertama kali dibuat: `user_profiles` default + minimal 32 gerakan standar (16 kelompok otot) + `posture_routines` pagi/malam. _(via `src/core/sync/bootstrapSeed.ts`)_
- [ ] `[S1-08]` Jalankan **Uji Offline Dasar** (mode pesawat 竊・insert/update record uji 竊・force close 竊・buka lagi 竊・online 竊・verifikasi di Supabase PostgreSQL tanpa duplikasi).

**Acceptance Criteria**: Aplikasi masuk langsung tanpa login, data tersimpan offline di SQLite, dan tersinkronisasi bersih ke Supabase PostgreSQL saat online.

---

## Sprint 2 窶・Today Dashboard, Body Metrics & Nutrition Tracker (+ Foto Lokal)

**Target**: Pengguna dapat mengisi log harian berbasis tanggal, mencatat metrik tubuh, mencatat nutrisi/hidrasi, mengambil foto makanan, dan mengoreksi estimasi nutrisi dengan form validasi Zod.

- [ ] `[S2-01]` Implementasikan `dailyLogRepository.ts` (get-or-create per `local_date`, update status modul `empty/draft/completed`, penegakan read-only >7 hari lalu, trigger `markEvaluationsStale`). _(PARTIAL: lock 7 hari + stale-marking sudah ada; get-or-create/lifecycle modul belum terpusat)_
- [x] `[S2-02]` Bangun layar **Today Dashboard** menggunakan komponen shadcn (`Card`, `Badge`, `Progress`), pemilih tanggal, dan status 5 modul dengan ikon `lucide-react-native`.
- [x] `[S2-03]` Implementasikan fitur **Body Metrics** (`bodyRepository.ts`, Zod schema, form React Hook Form dengan dukungan tegas `NULL` vs `0`). _(via `body-metrics-modal.tsx` + store, bukan repository)_
- [x] `[S2-04]` Implementasikan fitur **Nutrition & Hydration** (`nutritionRepository.ts`, tambah/edit/soft-delete `meals`, `meal_items`, dan quick-add `hydration_logs`). _(via `bodyNutritionSlice` + komponen nutrisi/hidrasi)_
- [x] `[S2-05]` Implementasikan kalkulasi deterministik harian (total kalori, protein, karbo, lemak, total air ml) sebagai pure functions + unit test (memastikan `NULL` tidak merusak agregasi). _(via `nutritionStats`/`nutritionCalculator` + test)_
- [ ] `[S2-06]` Implementasikan alur **Foto Makanan**: kamera/galeri (`Expo ImagePicker`), kompresi (`Expo ImageManipulator`), simpan ke `Expo FileSystem` (persisten), catat di `food_photos`, dan form review koreksi nutrisi manual. _(PARTIAL: picker+kompresi+review UI ada; persist foto lokal sudah diperbaiki di working tree; deteksi masih YOLO lama dan perlu diganti ke Gemini Vision)_
- [ ] `[S2-07]` Implementasikan `MediaUploadQueue` di `src/core/sync/mediaQueue.ts` untuk mengunggah foto ke Supabase Storage secara otomatis saat online. _(PARTIAL: upload inline best-effort di `nutritionSync.ts`, belum ada queue retry)_

**Acceptance Criteria**: Input Body Metrics, Nutrition, Hydration, dan Foto Makanan bekerja online/offline; validasi form RHF + Zod aktif; edit >7 hari terkunci.

---

## Sprint 3 窶・Gym Workout Tracker, Exercise Library & Schedule

**Target**: Pencatatan latihan gym lengkap (lokasi, 16 kelompok otot, custom exercise, jadwal, set warm-up/working, berat, repetisi, RPE 6.0窶・0.0, dan referensi sesi lalu).

- [ ] `[S3-01]` Implementasikan **Gym Locations** CRUD (`gymLocationRepository.ts`) beserta daftar peralatan per lokasi. _(PARTIAL: data + sync ada, UI CRUD belum ada)_
- [x] `[S3-02]` Implementasikan **Exercise Library** (`exerciseRepository.ts`): filter berdasarkan 16 kelompok otot standar menggunakan shadcn `Tabs`, pencarian cepat, dan tambah gerakan custom. _(via `exercise-library-view.tsx` + `libraryFilter.test.ts`)_
- [x] `[S3-03]` Implementasikan **Workout Schedule** (`scheduleRepository.ts`): atur hari latihan/istirahat, split, target gerakan (target set, repetisi min窶杜ax, target RPE), dan transisi status (`planned`, `completed`, `skipped`, `rescheduled`). _(via `schedule-manager-modal.tsx` + `weeklySchedule.test.ts`)_
- [ ] `[S3-04]` Implementasikan **Active Workout Logger** (`workoutRepository.ts`): mulai dari jadwal atau ad-hoc, auto-save setiap set ke SQLite lokal, input jenis set (`warmup`/`working`), berat, repetisi, RPE `6.0窶・0.0` (step `0.5`). _(PARTIAL: logger ada; belum ad-hoc & belum autosave per set)_
- [x] `[S3-05]` Implementasikan query **Previous Session Reference**: tampilkan beban, repetisi, dan RPE sesi terakhir untuk `exercise_id` yang sama langsung di kartu gerakan. _(via `buildLastPerformanceMap` di `workoutPlanStats.ts`)_
- [ ] `[S3-06]` Tulis unit test untuk validasi set/RPE, transisi status jadwal, dan query histori sesi sebelumnya. _(PARTIAL: set/RPE + transisi teruji; histori sesi belum)_

**Acceptance Criteria**: Pengguna dapat mencatat sesi latihan secara cepat saat offline, melihat performa sesi lalu, dan menyelesaikan jadwal tanpa kehilangan data.

---

## Sprint 4 窶・Posture, Recovery, Kalender Konsistensi & Notifikasi

**Target**: Modul tracker harian lengkap dengan kalender riwayat dan pengingat lokal.

- [ ] `[S4-01]` Implementasikan **Posture Tracker** (`postureRepository.ts`): checklist master rutin pagi/malam, centang realisasi harian, catat durasi/repetisi, dan kolom keluhan. _(PARTIAL: checklist + catatan ada; durasi/repetisi per rutin belum)_
- [x] `[S4-02]` Implementasikan **Recovery Tracker** (`recoveryRepository.ts`): durasi tidur, kualitas tidur (1窶・), energi (1窶・), kelelahan (1窶・), penanda hari istirahat, dan catatan. _(via `log-recovery-modal.tsx` + `recoverySlice`)_
- [ ] `[S4-03]` Bangun **Kalender Konsistensi** (tampilan bulanan interaktif dengan indikator shadcn badges: log lengkap, draft, sesi gym, hari istirahat). _(PARTIAL: kalender + badge log/draft/gym ada; indikator hari istirahat belum)_
- [ ] `[S4-04]` Implementasikan **Expo Notifications** (`notificationService.ts`): pengingat jadwal gym, pengingat isi log harian, dan pengingat evaluasi mingguan yang bisa dikonfigurasi di Settings. _(BELUM: `expo-notifications` belum dipasang; toggle di Settings baru UI)_
- [x] `[S4-05]` Implementasikan **Integrasi Health Connect** (Xiaomi Smart Band via Mi Fitness): izin baca Health Connect, `readHealthSnapshot(7)`, agregasi harian pure function (`health_metrics`), sinkron otomatis saat aplikasi dibuka + tombol manual, serta fallback tampilan recovery (manual menang, impor hanya mengisi `NULL`). Termasuk migration `0004_health_metrics.sql`, sync rule, dan unit test agregasi.

**Acceptance Criteria**: Seluruh 5 modul tracker aktif di Today Dashboard dan kalender konsistensi mencerminkan data aktual.

---

## Sprint 5 窶・Deterministic Rule Engine, Progressive Overload & Grafik Analitik

**Target**: Analitik mingguan/bulanan dan rekomendasi progressive overload berjalan 100% akurat secara lokal tanpa ketergantungan pada AI.

- [x] `[S5-01]` Implementasikan `src/core/engine/aggregators.ts`:
  - Rekap harian, rekap 7 hari (Senin窶溺inggu), dan komparasi 14 hari (Minggu A vs Minggu B).
  - Volume per kelompok otot (total working sets & total tonase `weight * reps`).
  - Deteksi Personal Record (PR) per gerakan (beban tertinggi & estimasi 1RM Epley).
  - Distribusi RPE, tren berat badan & lingkar perut, rata-rata kalori/makro/air, rata-rata tidur (mengabaikan `NULL`). _(PARTIAL: 1RM Epley + volume + PR + delta 14 hari + rata-rata NULL-safe ada; rekap harian/7-hari eksplisit & distribusi RPE/trend helper belum lengkap)_
- [x] `[S5-02]` Implementasikan `src/core/engine/progressiveOverload.ts`: aturan deterministik (`increase_load`, `add_reps`, `maintain`, `deload_check`) dengan alasan berbasis data histori & recovery.
- [ ] `[S5-03]` Tulis unit test komprehensif (minimal 90% coverage untuk `core/engine/`) mencakup kasus data kosong/parsial, penurunan performa, kelelahan tinggi, dan periode lintas bulan/tahun. _(PARTIAL: test edge/empty ada di `engine.test.ts`; ambang 90% coverage belum diukur/diatur)_
- [ ] `[S5-04]` Bangun layar **Analytics** menggunakan Victory Native / React Native SVG: grafik tren berat badan, nutrisi/hidrasi, tidur, volume per otot, progres beban/repetisi per gerakan, distribusi RPE, dan daftar PR. _(PARTIAL: kartu analytics di Today + sparkline ada; belum layar Analytics khusus/Victory & beberapa chart belum ada)_

**Acceptance Criteria**: Semua grafik dan rekomendasi progressive overload tampil akurat offline dan 100% terverifikasi oleh unit test.

---

## Sprint 6 — Food Recognition (Gemini Vision + TKPI) & Gemini Non-Food Integration

**Target**: Food recognition v1 memakai **Gemini Vision** (server-side, opt-in, butuh internet) untuk identifikasi makanan + estimasi gram; nutrisi final dihitung **deterministik** dari TKPI lokal + gram yang dikonfirmasi user. Gemini juga dipakai untuk evaluasi/chat/rekomendasi non-food.

### Tasks
- [x] `[S6-SEC-01]` Standarisasi CORS/origin allowlist, verifikasi JWT Supabase, dan rate limit per `user_id` untuk semua Edge Function (siapkan secrets `SUPABASE_*`, `GEMINI_API_KEY`).
- [x] `[S6-ML-01]` Hapus bekas YOLO/ONNX: `src/features/nutrition/services/yolo/` + test, `assets/models/food_yolov8n.onnx`, `ml/food_recognition/` (YOLO-only), dependency `onnxruntime-react-native`/`jpeg-js`, plugin/config terkait. Pastikan tidak ada import tersisa.
- [x] `[S6-ML-02]` Definisikan schema Zod Gemini Vision (client+edge, single source of truth): request foto + response `items[] {name, confidence, estimated_grams, notes}`, `limitations_note`, `model`.
- [x] `[S6-ML-03]` Implement/aktifkan Supabase Edge Function `ai-food-estimate`: verifikasi JWT, rate limit per `user_id`, input gambar base64+mime, panggil Gemini Vision (`@google/genai`) dengan responseSchema JSON, validasi Zod, kembalikan JSON aman.
- [x] `[S6-ML-04]` Update `src/app/api/ai+api.ts` action `food-estimate` untuk proxy lokal dev (ganti 410) dengan validasi/prompt/schema yang sama; `GEMINI_API_KEY` hanya di env server.
- [x] `[S6-ML-05]` Siapkan/pertahankan `src/features/nutrition/data/tkpi.json` (TKPI 2017 tervalidasi + metadata) dan mapping nama Gemini→TKPI (`exact|approximate|unmapped`) + kalkulasi nutrisi deterministik.
- [x] `[S6-ML-06]` Tambah service client `requestFoodVisionEstimate()` (Edge Function saat sesi Supabase ada, fallback proxy lokal dev), timeout/error handling jelas.
- [x] `[S6-ML-07]` Sambungkan `add-meal-item-modal.tsx` ke service Gemini Vision (hapus `detectFoodFromUri` YOLO): loading/offline/timeout/401/rate-limit/empty result ditangani ramah; foto tetap disimpan lokal.
- [x] `[S6-AI-01]` Implement `ai-evaluate` (Gemini Flash/Pro + Zod schema) dan simpan ke `ai_evaluations` dengan status pending/stale.
- [x] `[S6-AI-02]` Implement `ai-workout-recommend` (Gemini Flash) dan flow konfirmasi sebelum mutasi `workout_schedules`.
- [x] `[S6-AI-03]` Implement `ai-chat` (Gemini Pro, max 20 turn, disclaimer, batasan medis, context 14 hari).
- [x] `[S6-UI-01]` Implement `src/features/ai/components/evaluation-card.tsx`, `chat-sheet.tsx`, `recommendation-card.tsx` (shadcn/RNR).
- [x] `[S6-UI-02]` Sempurnakan review UI foto: tampilkan sumber estimasi Gemini, confidence, estimasi gram, status mapping TKPI (`exact/approximate/unmapped`), warning "estimasi—cek sebelum simpan"; analisis tetap opt-in.
- [x] `[S6-DATA-01]` Tandai `ai_evaluations.is_stale = true` saat log terkait diedit (window 7 hari).
- [ ] `[S6-QA-01]` Uji: offline (harus manual fallback), timeout+retry, foto buram/invalid/empty detection, unmapped item, rate limit/JWT, dan audit tidak ada `GEMINI_API_KEY`/secret di bundle Expo.

**Acceptance Criteria**: Food recognition memakai Gemini Vision (opt-in, butuh internet) + nutrisi dihitung deterministik dari TKPI; tidak ada jalur YOLO/ONNX tersisa; structured output tervalidasi Zod; secret Gemini hanya di server; user wajib bisa koreksi sebelum simpan; tidak ada perubahan jadwal tanpa persetujuan user.

## Sprint 7 窶・Backup/Restore, Social Sharing, Security Audit & Release Candidate

**Target**: Aplikasi siap rilis Android (Release Candidate) dengan fitur backup data, sharing kartu capaian dengan `react-icons`, keamanan terverifikasi, dan regresi lulus.

- [ ] `[S7-01]` Implementasikan **Export CSV** (log harian, nutrisi, workout sets) dan **Export PDF** (ringkasan mingguan/bulanan) yang dapat dibagikan lewat Android Share Sheet. _(PARTIAL: CSV export ada; PDF belum)_
- [ ] `[S7-02]` Implementasikan **Social Sharing Card**: kartu grafis capaian latihan / PR mingguan yang siap dibagikan ke media sosial (Instagram, TikTok, X/Twitter) menggunakan tombol berikon `react-icons`. _(BELUM: belum ada social card/`react-native-view-shot`/`react-icons`)_
- [x] `[S7-03]` Implementasikan **Backup & Restore JSON** (validasi Zod `schema_version`) serta fitur **Hapus Data** dengan modal dialog shadcn dua langkah. _(via `settingsSlice.ts` + `settings.tsx`)_
- [ ] `[S7-04]` Audit desain & aksesibilitas: verifikasi semua komponen shadcn mematuhi WCAG AA, target sentuh 竕･44pt, icon Lucide & react-icons konsisten, dan dark mode nyaman di mata. _(PARTIAL: sebagian a11y/Lucide ada; audit formal belum)_
- [x] `[S7-05]` Audit keamanan: pastikan RLS aktif di seluruh tabel PostgreSQL Supabase & bucket Storage, secret Gemini API terlindungi di Edge Functions, dan rate limiter aktif. _(via `0001_initial_schema.sql` + `_shared/rateLimit.ts`)_
- [ ] `[S7-06]` Jalankan **Full Regression & Airplane Mode Test**: alur offline-online, force-close, re-sync tanpa duplikasi, batas edit 7 hari, dan seluruh alur Google Gemini. _(BELUM: belum ada artifact/laporan uji regresi & airplane mode)_
- [ ] `[S7-07]` Build Android Release Candidate (`.apk` / `.aab`) via **EAS Build** dan dokumentasikan Test Report final. _(BELUM: `eas.json` kini ada; build & test report belum dijalankan)_

**Acceptance Criteria**: Seluruh Quality Goals (Usability, Data Accuracy, AI Reliability, Performance, Offline Persistence, Sync Reliability, Security & Privacy, Accessibility) teruji dan lulus 100%.
