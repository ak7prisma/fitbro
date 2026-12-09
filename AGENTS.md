# AGENTS.md — GYM EVAL Coding Agent Rules & Engineering Guidelines

This is an **Expo / React Native** mobile application (**GYM EVAL** — integrated gym, nutrition, posture, recovery tracker & AI Fitness Assistant). Prioritize mobile-first patterns, performance, and cross-platform compatibility (with v1 release focused on single-user Android).

Dokumen ini adalah panduan wajib bagi semua AI coding agent dan developer yang mengerjakan proyek ini.

## 1. Source of Truth & Urutan Membaca

Sebelum menulis atau mengubah kode, agent **wajib** membaca dokumen spesifikasi di folder `prd/`:

| Dokumen | Fungsi |
| :--- | :--- |
| `prd/architecture.md` | Arsitektur sistem, struktur folder, offline sync, auth anonim, batas deterministic engine vs AI, integrasi Supabase & Google Gemini |
| `prd/database.md` | Skema PostgreSQL (Supabase), PowerSync SQLite schema, RLS, indexing, dan aturan integritas data |
| `prd/flow.md` | Alur user, state machine, aturan bisnis 7 hari, alur AI food photo, progressive overload, dan offline sync |
| `prd/task.md` | Backlog bertahap Sprint 0–7, definisi selesai (DoD), dan urutan eksekusi task |
| `prd/design.md` | Sistem desain **shadcn/ui** untuk React Native, NativeWind v4, token warna semantik, aturan ikon **Lucide** & **React Icons**, dan komponen UI |

Aturan prioritas: jika ada konflik antara asumsi umum dengan dokumen di `prd/`, selalu ikuti dokumen di `prd/`.

## 2. Expo Has Changed — Do Not Trust Your Training Data

Expo ships breaking changes every SDK release. APIs you remember are likely renamed, moved, or removed. Before writing any code that touches an Expo, EAS, or React Native API:

1. Read the major version of the `expo` package in `package.json`.
2. Fetch the matching versioned docs: `https://docs.expo.dev/versions/v<major>.0.0/`
3. For anything else, fetch `https://docs.expo.dev/llms.txt` — an index of all Expo docs with corrections to common LLM misconceptions. Follow its links to the specific page you need; never answer from memory.

## 3. Commands

Use `bunx` instead of `npx` if the project uses bun (`bun.lock` present).

```bash
npx expo install <package>  # ALWAYS use instead of npm/yarn/pnpm/bun add — resolves SDK-compatible versions
npx expo start              # start the dev server
npx expo lint               # lint
npx tsc --noEmit            # typecheck
npx expo-doctor             # diagnose dependency and config issues
npx expo install --fix      # fix incompatible package versions
```

Run lint (`npx expo lint`), typecheck (`npx tsc --noEmit`), and tests before declaring any task done.

## 4. Navigation & Routing

- Use **Expo Router** for all navigation. Routes live in `src/app/` — every file there is a screen, `_layout.tsx` files define navigators. Keep non-route code (components, hooks, utils, repositories, services) outside `src/app/`.
- Import `Link`, `router`, and `useLocalSearchParams` from `expo-router`.
- Docs: https://docs.expo.dev/router/introduction.md

## 5. Building with EAS & Native Rules

- Use EAS to build, sign, and submit the app in the cloud (`eas build`, `eas submit`) and to ship over-the-air updates (`eas update`) — no local Xcode or Android Studio required.
- Run EAS CLI as `bunx eas-cli <command>` in Bun projects, or `npx eas-cli@latest <command>` otherwise; substitute that for bare `eas` in docs examples. Docs: https://docs.expo.dev/eas/index.md
- **Continuous Native Generation (CNG)**: If `ios/` and `android/` directories do not exist, they are generated. Never create or edit them by hand — configure native behavior in `app.json` and config plugins.
- **Development Build Requirement**: Expo Go only includes its bundled native modules. Because this app uses native libraries (such as PowerSync + `@op-engineering/op-sqlite`), after adding a library with native code, the app needs a development build: `npx expo run:ios|android` locally, or `npx eas-cli@latest build --profile development`.
- **Prefer Expo Modules**: Prefer recommended Expo modules over third-party libraries, and check your available skills before adding dependencies. Docs: https://docs.expo.dev/versions/latest/index.md

## 6. Scope Proyek (v1 — Android Single-User)

- **Target utama**: Aplikasi Android untuk satu pengguna aktif tanpa layar login yang terlihat (menggunakan sesi anonim Supabase Auth di latar belakang).
- **Modul inti**: Body Metrics, Nutrition (+ Food Photo Recognition via Gemini Vision, nutrisi final dihitung deterministik dari TKPI), Gym Workout & Schedule, Posture, Recovery, Deterministic Analytics & Progressive Overload Engine, dan AI Fitness Assistant (Daily, Weekly, Biweekly, Workout Recommendation, AI Chat).
- **Integrasi wearable (diminta eksplisit)**: Xiaomi Smart Band via Mi Fitness → **Android Health Connect** → `health_metrics`. Hanya membaca data yang diekspos Health Connect (tidur + stage, detak jantung/RHR/HRV, langkah, jarak, kalori, SpO2, respiratory rate). Dilarang scraping database Mi Fitness atau memakai API privat.
- **Out of scope v1 (JANGAN dibangun kecuali diminta eksplisit)**: Halaman login/register penuh, fitur sosial/komunitas publik, integrasi wearable selain Health Connect, analisis video real-time, diagnosis medis.

## 7. Tech Stack & Hard Constraints

| Layer | Teknologi Wajib | Catatan & Batasan |
| :--- | :--- | :--- |
| Framework | React Native + Expo | **Wajib Development Build / EAS Build** karena PowerSync memakai modul native. |
| Bahasa | TypeScript (`strict: true`) | Dilarang menggunakan `any` tanpa alasan terdokumentasi; gunakan `unknown` + Zod parsing. |
| UI System | **shadcn/ui untuk React Native** | Dibangun dengan **NativeWind v4** (Tailwind CSS) + **React Native Reusables (RNR)** (`@rn-primitives`) dan utilitas `cn()` (`clsx` + `tailwind-merge`). |
| Ikon Standar | **`lucide-react-native`** | Digunakan untuk seluruh navigasi, aksi, tombol, dialog, dan status antarmuka aplikasi. |
| Ikon Sosial Media | **`react-icons`** | Digunakan khusus untuk tombol / card sharing ke platform media sosial (Instagram, YouTube, Google, Apple, X, dll.). |
| Routing | Expo Router | File-based routing di `src/app/`. |
| Form & Validasi | **React Hook Form** + **Zod** | `@hookform/resolvers/zod`. Zod menjadi single source of truth untuk validasi form, DTO, dan respons JSON AI. |
| State Management | **Zustand** | Mengelola UI state global, filter aktif, dan status sinkronisasi dengan middleware persist & immer. |
| Cloud DB | **Supabase PostgreSQL** | Skema dikelola melalui file SQL migration di `supabase/migrations/` dengan RLS ketat. |
| Offline Sync | **PowerSync** (`@powersync/react-native` + `@op-engineering/op-sqlite`) | Target akhir: semua baca/tulis data client lewat PowerSync SQLite. Implementasi v1 saat ini: **PowerSync aktif** (Zustand persist tetap dipakai untuk UI state, tapi data sinkronisasi utama mengalir melalui PowerSync). |
| File Storage | **Supabase Storage** + Expo FileSystem | Foto makanan disimpan terkompresi di lokal terlebih dahulu, lalu disinkronkan via upload queue terpisah ke bucket `food-photos`. |
| Backend & Serverless | **Supabase Edge Functions** (Deno/TypeScript) | Backend proxy untuk AI, rate limiting, dan validasi server-side. **Dilarang keras** menaruh API key LLM di client. |
| AI Model | **Google Gemini** (Vision + non-food) | Gemini 2.5 Flash (Vision) untuk food photo recognition (identifikasi + estimasi porsi, butuh internet, opt-in) dan evaluasi harian/mingguan; Gemini 2.5 Pro untuk analisis 14 hari/AI chat via `@google/genai` di Edge Functions. Nutrisi final makanan **tetap dihitung deterministik** dari TKPI lokal + gram yang dikonfirmasi user (Gemini bukan sumber kebenaran nutrisi). |
| Food Vision | **Gemini Vision via Edge Function / proxy server-side** | Foto dikirim hanya saat user menekan analisis (opt-in). API key Gemini hanya di server/env, bukan di bundle Expo. Hasil vision (nama/confidence/estimasi gram) divalidasi Zod lalu dipetakan ke TKPI lokal. |
| Media | Expo ImagePicker, Expo ImageManipulator, Expo FileSystem | Kompres foto sebelum simpan/kirim (maks lebar 1024px, JPEG 75%). |
| Health/Wearable | **`react-native-health-connect`** + `expo-build-properties` | Hanya Android, wajib development build (bukan Expo Go), `minSdkVersion 26`. Baca data yang diekspos Health Connect; jangan scraping Mi Fitness. |
| Visualisasi | Victory Native / React Native SVG | Untuk grafik tren berat, nutrisi, volume otot, beban, repetisi, dan RPE. |
| Notifikasi | Expo Notifications | Pengingat gym, log harian, dan review mingguan/dua mingguan. |
| Secret Storage | Expo SecureStore | Untuk menyimpan session token Supabase Auth dan metadata sensitif. |
| Testing | Jest + React Native Testing Library (RNTL) | Wajib unit test untuk rule engine, kalkulasi nutrisi/volume, dan utilitas tanggal. |

## 8. Aturan Struktur Folder & Modularitas

Gunakan arsitektur berbasis fitur (*feature-sliced*) agar mudah dirawat:

```text
src/
├── app/                     # Expo Router screens & layouts (tipis, tanpa business logic berat)
├── components/
│   └── ui/                  # Komponen primitif shadcn (Button, Card, Input, Dialog, Sheet, Tabs, Badge, dll.)
├── features/                # Modul domain: body, nutrition, gym, posture, recovery, health, analytics, ai
│   └── <feature>/
│       ├── components/      # Komponen UI khusus fitur
│       ├── hooks/           # Custom hooks & query reactive PowerSync
│       ├── repositories/    # Query SQL lokal PowerSync (read/write)
│       ├── schemas/         # Zod schemas & TypeScript types
│       └── services/        # Business logic & kalkulasi murni (pure functions)
├── core/
│   ├── db/                  # PowerSync schema, connector, migrations lokal
│   ├── auth/                # Silent anonymous auth & SecureStore session manager
│   ├── sync/                # Sync status store (Zustand) & media upload queue
│   ├── engine/              # Deterministic analytics & progressive overload rule engine
│   └── utils/               # Date (local_date), UUIDv4, formatting, unit helpers
├── lib/
│   └── utils.ts             # cn() helper (clsx + tailwind-merge)
├── services/
│   └── ai/                  # Client wrapper pemanggil Supabase Edge Functions
└── theme/
    └── tokens.ts            # Theme helper / constant fallback

supabase/
├── migrations/              # SQL migrations PostgreSQL + RLS policies
├── functions/               # Supabase Edge Functions (Google Gemini proxy & evaluators)
│   └── _shared/             # Supabase JWT validator, Google Gen AI SDK client, Zod schemas
└── powersync/               # PowerSync sync-rules.yaml
```

Aturan batas layer:
1. File di `src/app/` tidak boleh menulis raw SQL atau memanggil `fetch` ke Edge Functions secara langsung.
2. Semua query database harus melalui `repositories/` dengan parameter terikat (*parameterized queries*) untuk mencegah SQL injection.
3. Semua logika perhitungan (total kalori, makro, total volume, personal record, progressive overload, rentang tanggal 7/14 hari) harus ditulis sebagai *pure functions* di `services/` atau `core/engine/` agar mudah di-unit-test tanpa UI atau database.

## 9. Aturan Data, Tanggal, & Offline-First

1. **Client-Side UUIDv4**: Setiap record baru wajib menghasilkan `id` bertipe UUIDv4 di client sebelum insert ke SQLite lokal agar aman saat offline dan idempoten saat sinkronisasi.
2. **Timezone-Safe Local Date**: Semua log harian wajib menggunakan kolom `local_date` berformat `YYYY-MM-DD` berdasarkan timezone perangkat lokal (bukan `new Date().toISOString().slice(0, 10)` yang berbasis UTC). Gunakan helper `getLocalDateString(date)` di `src/core/utils/date.ts`.
3. **NULL vs 0 (Wajib Tegas)**:
   - Nilai yang belum diisi pengguna **harus** disimpan sebagai `NULL`, bukan `0`.
   - Nilai `0` hanya boleh disimpan jika pengguna secara eksplisit memasukkan angka nol (misalnya `0` air minum atau `0` repetisi gagal).
   - Kalkulasi rata-rata (misalnya rata-rata tidur 7 hari atau rata-rata RPE) wajib mengabaikan `NULL`.
4. **Batas Edit 7 Hari**:
   - Pengguna dapat mengisi/mengedit log untuk hari ini hingga maksimal **7 hari kalender sebelumnya** (`today - 7 days` s.d. `today`).
   - Log yang lebih lama dari 7 hari bersifat *read-only* di UI dan divalidasi di repository layer.
   - Jika log yang sudah memiliki evaluasi AI diubah dalam jendela 7 hari, tandai record `ai_evaluations` terkait dengan `is_stale = 1` (true).
5. **Soft Delete**: Jangan melakukan `DELETE` permanen pada data sinkronisasi utama; gunakan kolom `deleted_at` (ISO-8601 UTC) agar penghapusan saat offline tersinkronisasi bersih ke PostgreSQL.
6. **Draft Persistence**: Form yang belum selesai tetap dapat disimpan dengan status modul `draft`, dan setiap modul pada `daily_logs` mencatat `updated_at` masing-masing.

## 10. Aturan AI, Food Recognition, Privasi, & Keamanan

1. **Deterministic First, AI/ML Second**:
   - Sistem **wajib** menghitung total kalori, total set, total repetisi, volume otot, rata-rata RPE, durasi tidur, dan nutrisi akhir makanan dari data terkonfirmasi.
   - Nutrisi makanan dihitung deterministik: `nutrient_amount = (confirmed_weight_g / 100) * nutrient_per_100g` dari data TKPI tervalidasi.
   - AI hanya menafsirkan/meringkas metrik yang sudah diagregasi; model vision hanya mendeteksi objek makanan (label, confidence, bbox), bukan sumber kebenaran nutrisi.
2. **Food Recognition (Gemini Vision + TKPI deterministik)**:
   - Gunakan **Gemini Vision** via Edge Function `ai-food-estimate` (atau proxy dev lokal) untuk mengenali makanan dari foto: `name`, `confidence`, `estimated_grams` (estimasi), `notes`.
   - Alur wajib: user pilih foto → kompres/simpan lokal → (opt-in, butuh internet) kirim ke backend Gemini Vision → JSON tervalidasi Zod → mapping nama ke TKPI lokal → hitung nutrisi deterministik (`gram/100 * nutrient_per_100g_TKPI`) → user review/koreksi gram & nama → simpan.
   - **Dilarang** menganggap output Gemini sebagai nutrisi final. Nutrisi final selalu dihitung dari TKPI lokal + gram yang dikonfirmasi user. Item unmapped wajib bisa diisi manual.
3. **TKPI & Mapping**:
   - Gunakan TKPI 2017 (Kemenkes RI, referensi https://repository.kemkes.go.id/book/777) sebagai sumber nutrisi. Simpan hasil tervalidasi di `src/features/nutrition/data/tkpi.json` (v1) dengan metadata source/version/code/units/mapping status.
   - Mapping nama makanan (hasil Gemini) → TKPI berstatus `exact`, `approximate`, atau `unmapped`. Jangan memaksakan mapping; jangan mengarang nilai nutrisi.
4. **Opt-In Foto Makanan & Koreksi User**:
   - Memilih/mengambil foto **tidak boleh** otomatis mengirim foto. Pengiriman ke Gemini hanya saat user menekan aksi analisis eksplisit (opt-in, butuh internet).
   - Hasil deteksi wajib bisa dikoreksi: edit nama/label, hapus item salah, tambah manual, input/edit berat gram. Jangan klaim berat/nutrisi akurat otomatis.
   - Tampilkan hasil sebagai estimasi; user konfirmasi sebelum simpan.
5. **Structured Output Wajib**:
   - Endpoint `ai-food-estimate`, `ai-evaluate`, `ai-workout-recommend`, dan `ai-chat` wajib mengembalikan JSON terstruktur yang divalidasi Zod di Edge Function dan di client.
   - Respons Gemini Vision (food) hanya berisi identifikasi/estimasi (nama, confidence, estimasi gram, catatan); nutrisi final dihitung di client dari TKPI.
6. **Human-in-the-Loop untuk Jadwal**:
   - AI boleh mengusulkan perubahan jadwal latihan/program (`suggested_action_json`), tetapi aplikasi **tidak boleh** mengubah tabel `workout_schedules` tanpa konfirmasi eksplisit pengguna.
7. **Anti-Halusinasi & Transparansi**:
   - Gemini hanya merujuk data payload (non-food) dan menyatakan keterbatasan bila data kurang; dilarang mengarang angka nutrisi/medis.
   - Food recognition harus menampilkan confidence/keterbatasan; hasil adalah estimasi dan item unmapped/tidak yakin masuk jalur manual.
8. **Keamanan Endpoint**:
   - Semua Edge Function wajib memverifikasi `Authorization: Bearer <supabase_jwt>` dan menerapkan rate limit per `user_id`.
   - `GEMINI_API_KEY` hanya di server (Supabase Secrets / env server/proxy lokal), tidak pernah di bundle Expo. Gunakan HTTPS.
   - Foto dikirim ke Gemini hanya saat aksi analisis eksplisit (opt-in); tangani error/timeout/rate-limit dengan aman.
   - Tidak ada diagnosis medis; disclaimer non-medis ringan untuk respons AI terkait keluhan nyeri/cedera.

## 11. Aturan UI & Desain Sistem (Mengacu pada `prd/design.md`)

1. **Gaya shadcn/ui**:
   - Bangun semua komponen visual menggunakan primitives di `src/components/ui/` yang bergaya shadcn web.
   - Gunakan utilitas `cn()` untuk conditional class Tailwind.
   - Gunakan variabel CSS / HSL semantik (`text-foreground`, `bg-background`, `border-border`, `bg-card`, `text-primary`, dll.). Dilarang menggunakan hardcoded hex colors.
2. **Aturan Ikon**:
   - **Ikon UI Aplikasi**: Wajib memakai **`lucide-react-native`** (ukuran standar `18`, `20`, atau `24` dengan `strokeWidth={2}`).
   - **Ikon Media Sosial**: Wajib memakai **`react-icons`** (FontAwesome / SimpleIcons) melalui komponen wrapper `SocialIcon`.
3. **Standar Aksesibilitas**:
   - Target sentuh minimal `44x44` dp/pt (`min-h-[44px] min-w-[44px]`).
   - Setiap input memiliki label teks eksplisit (`accessibilityLabel` / `aria-label`).
   - Status (Sync/Draft/Completed) tidak boleh disampaikan lewat warna saja (selalu sertakan ikon Lucide dan label teks).

## 12. Checklist Sebelum Menyelesaikan Task

Sebelum menandai sebuah task di `prd/task.md` selesai:
1. Jalankan `npx tsc --noEmit` (atau `bunx tsc --noEmit`) dan pastikan 0 error.
2. Jalankan `npx expo lint` (atau `bunx expo lint`) dan pastikan 0 error.
3. Jalankan unit tests (`npm test` / `bun test`) dan pastikan semua test lulus; wajib tambah unit test baru untuk setiap fungsi di `core/engine/`, `core/utils/`, dan `repositories/`.
4. Jika ada masalah dependensi atau konfigurasi Expo, jalankan `npx expo-doctor` dan `npx expo install --fix`.
5. Jika mengubah skema database, perbarui **tiga tempat secara bersamaan**:
   - `supabase/migrations/<timestamp>_<name>.sql`
   - `supabase/powersync/sync-rules.yaml`
   - `src/core/db/schema.ts`
6. Kerjakan task secara berurutan sesuai Sprint di `prd/task.md`. Gunakan commit message konvensional (`feat(gym): ...`, `fix(sync): ...`, `test(engine): ...`, `docs(prd): ...`).

<!-- antislop:start -->
## antislop
For UI, copy, people, mobile layout, code comments, or a pixel clone from a reference, read these installed skill files directly (use these paths even if a same-named global skill exists):
- Core filter, always on: `antislop`: `.agents/skills/antislop/SKILL.md`
- UI / visual: `antislop-ui`: `.agents/skills/antislop-ui/SKILL.md`
Before starting, follow the core's "Two Usage Modes" section in strict order: explicit session instruction first, then global preference, then ask. A session instruction always wins. For a resolved mode, say `antislop active: <mode> (session override).` or `antislop active: <mode> (global preference).` once before presenting findings or making edits, using the actual mode and source. Acknowledging the user's request without naming the source does not replace this notice.
Only an explicit choice of antislop during or after selects a session mode. A request to review, audit, or avoid file edits does not select a mode; read the global preference in that case. Another skill's mode does not select antislop's mode.
If the mode is unresolved, ask during/after and end the response; wait for the answer before any UI review, planning, or concept. For read-only tasks, put the active-mode notice only at the start of the final answer, never in progress messages. For editing tasks, announce before the first edit and omit it from the final answer.
To update antislop later: `npx antislop-ai --update`, or run `npx antislop-ai` and pick Overwrite them.
<!-- antislop:end -->
