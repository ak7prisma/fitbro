# GYM EVAL (`fitbro`)

Aplikasi mobile **Android-first** untuk melacak latihan gym, nutrisi, postur tubuh, dan recovery dalam satu alur harian — dilengkapi analitik deterministik, rekomendasi *progressive overload*, dan asisten AI berbasis **Google Gemini**.

Dibangun dengan **React Native + Expo** menggunakan **Expo Router**, **NativeWind v4** (Tailwind CSS), komponen bergaya **shadcn/ui**, **Zustand**, serta backend **Supabase** (PostgreSQL, Auth, Storage, Edge Functions).

> Dokumen ini merangkum isi proyek. Spesifikasi teknis lengkap ada di folder [`PRD/`](./PRD).

---

## Daftar Isi

- [Fitur Utama](#fitur-utama)
- [Tech Stack](#tech-stack)
- [Arsitektur](#arsitektur)
- [Struktur Proyek](#struktur-proyek)
- [Memulai](#memulai)
- [Skrip NPM](#skrip-npm)
- [Pengujian](#pengujian)
- [Database & Sinkronisasi](#database--sinkronisasi)
- [Integrasi AI (Google Gemini)](#integrasi-ai-google-gemini)
- [Sistem Desain](#sistem-desain)
- [Status Implementasi](#status-implementasi)
- [Dokumentasi PRD](#dokumentasi-prd)
- [Lisensi](#lisensi)

---

## Fitur Utama

- **Today Dashboard** — ringkasan status 5 modul harian (Body, Nutrition, Gym, Posture, Recovery), metrik utama, dan navigasi tanggal dengan batas edit **7 hari**.
- **Body Metrics** — berat badan, lingkar perut, level energi, kondisi tubuh, dan catatan.
- **Nutrition & Hydration** — pencatatan makanan per waktu makan, kalkulasi kalori/makro deterministik, quick-add hidrasi, serta alur **foto makanan** (pilih gambar → kompresi → estimasi AI opsional → koreksi manual).
- **Gym Workout** — library gerakan (16 kelompok otot), jadwal & split mingguan (Push/Pull/Legs/Upper/Lower/Full Body), sesi latihan aktif (warm-up/working set, berat, repetisi, RPE 6.0–10.0), referensi sesi sebelumnya, dan Personal Record.
- **Posture & Recovery** — checklist postur pagi/malam, catatan keluhan, durasi & kualitas tidur, skor energi/kelelahan, penanda hari istirahat, serta kalender konsistensi.
- **Health Connect (Android)** — impor data Xiaomi Smart Band via Mi Fitness → Health Connect (tidur + stage, HR/RHR/HRV, langkah, jarak, kalori, SpO2, respiratory rate) ke `health_metrics`, otomatis saat aplikasi dibuka atau lewat tombol sinkron. Isian manual tetap dipakai lebih dulu.
- **Analytics & Progressive Overload** — agregasi harian/7 hari/14 hari, volume per otot, tren berat/nutrisi/tidur, distribusi RPE, dan rekomendasi beban (`increase_load`, `add_reps`, `maintain`, `deload_check`) yang dihitung **offline**.
- **AI Assistant** — evaluasi harian/mingguan/dua mingguan dan AI chat dengan *human-in-the-loop* (perubahan jadwal hanya diterapkan setelah konfirmasi pengguna).
- **Backup & Restore** — ekspor/impor seluruh data dalam JSON berversi, serta reset data dengan konfirmasi.

## Tech Stack

| Layer | Teknologi |
| :--- | :--- |
| Framework | React Native + Expo (SDK 58) |
| Bahasa | TypeScript (`strict: true`) |
| Routing | Expo Router (file-based, `src/app/`) |
| UI System | shadcn/ui untuk React Native, NativeWind v4, `cn()` (`clsx` + `tailwind-merge`) |
| Ikon | `lucide-react-native` (UI) & `react-icons` (brand/sosial) |
| Form & Validasi | React Hook Form + Zod (`@hookform/resolvers/zod`) |
| State Management | Zustand (middleware `persist`) |
| Local Storage | SQLite via `expo-sqlite/kv-store` + outbox sinkronisasi offline |
| Backend | Supabase (PostgreSQL + RLS, Auth, Storage) |
| AI | Google Gemini via `@google/genai` (Edge Function proxy per PRD) |
| Media | Expo ImagePicker, ImageManipulator, FileSystem |
| Health/Wearable | `react-native-health-connect` + `expo-build-properties` (Android, dev build) |
| Visualisasi | React Native SVG |
| Testing | Jest + `jest-expo` |

## Arsitektur

Prinsip inti: **sistem menghitung, AI menafsirkan dan menyarankan.**

- **Deterministic First** — total kalori, volume latihan, PR, dan rata-rata tidur dihitung oleh *pure functions* di `src/core/engine/` dan `features/*/services/`, bukan oleh AI.
- **Offline-First** — state lokal dipersist ke **SQLite** (`expo-sqlite/kv-store`), dan setiap tulisan saat offline masuk ke **outbox** berisi intent yang dapat diputar ulang. Saat online, outbox di-flush lebih dulu lalu data cloud ditarik, sehingga perubahan offline tidak tertimpa. Aplikasi juga bisa dibuka tanpa sesi valid menggunakan data lokal. PowerSync penuh sesuai PRD masih direncanakan (lihat [Status Implementasi](#status-implementasi)).
- **AI Second** — hanya menerima metrik yang sudah teragregasi, mengembalikan JSON terstruktur, dan tidak pernah mengubah jadwal tanpa persetujuan eksplisit pengguna.
- **Keamanan** — API key Gemini tidak boleh berada di client; pemanggilan AI melalui proxy server (Expo API route / Supabase Edge Functions) dan RLS ketat di setiap tabel.

Alur lengkap arsitektur, auth, dan strategi sinkronisasi ada di [`PRD/architecture.md`](./PRD/architecture.md).

## Struktur Proyek

```text
fitbro/
├── src/
│   ├── app/                    # Rute Expo Router (layar tipis)
│   │   ├── (tabs)/             # Today, Workout, Recovery, Nutrisi, Settings
│   │   ├── ai.tsx              # AI Hub (modal)
│   │   ├── login.tsx           # Auth (email/Google)
│   │   └── api/                # API route (proxy AI)
│   ├── components/
│   │   └── ui/                 # Primitif shadcn (Button, Card, Input, Badge, dst.)
│   ├── features/               # Modul domain: home, nutrition, workout, recovery, ai, auth, settings
│   │   └── <feature>/
│   │       ├── components/
│   │       └── services/       # Logika kalkulasi murni + unit test
│   ├── core/
│   │   ├── auth/               # Supabase client, auth, sesi anonim/offline
│   │   ├── db/                 # Mapper data
│   │   ├── engine/             # Aggregators & progressive overload
│   │   ├── schemas/            # Zod schema domain
│   │   ├── store/              # Zustand slices + seed data
│   │   ├── sync/               # Sinkronisasi Supabase & upload queue
│   │   └── utils/              # Tanggal, UUID, formatting
│   ├── services/ai/            # Client Gemini, schema, fallback
│   ├── lib/utils.ts            # cn()
│   └── global.css              # Tailwind + token tema
├── assets/                     # Ikon, splash, gambar
├── supabase/
│   ├── migrations/             # Skema PostgreSQL + RLS
│   └── powersync/              # Sync rules (rencana)
├── PRD/                        # Spesifikasi produk & teknis
├── scripts/
└── app.json
```

## Memulai

### Prasyarat

- Node.js (LTS) dan npm
- Android Studio / emulator, atau perangkat Android fisik
- Akun [Supabase](https://supabase.com) (untuk sinkronisasi cloud & auth)

> Proyek ini menggunakan modul native (mis. `expo-secure-store`, `expo-image-manipulator`). Gunakan **Development Build**, bukan Expo Go.

### Instalasi

```bash
npm install
```

Selalu gunakan `npx expo install <package>` (bukan `npm install <package>`) saat menambah dependensi agar versinya sesuai SDK Expo.

### Environment

Salin contoh konfigurasi lalu isi nilainya:

```bash
cp .env.example .env.local
```

```env
EXPO_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY
EXPO_PUBLIC_POWERSYNC_URL=https://YOUR_POWERSYNC_INSTANCE.example.com
```

> **Keamanan:** jangan pernah menaruh `GEMINI_API_KEY` di `.env` client. Simpan sebagai secret server:
> `supabase secrets set GEMINI_API_KEY=your_key`

### Menjalankan

```bash
npx expo start          # atau: npm start
npx expo start --android
```

Untuk build native pertama (Development Build):

```bash
npx expo run:android
# atau via EAS:
npx eas-cli@latest build --profile development
```

> **Health Connect** membutuhkan development build (tidak jalan di Expo Go), Android 9+ (`minSdkVersion 26`), serta izin tulis dari Mi Fitness ke Health Connect (Langkah, Detak jantung, Tidur, Kalori). Sinkronisasi cloud Mi Fitness harus aktif.

## Skrip NPM

| Perintah | Fungsi |
| :--- | :--- |
| `npm start` | Menjalankan Expo dev server |
| `npm run android` / `npm run ios` / `npm run web` | Menjalankan di platform tertentu |
| `npm run lint` | Lint (`expo lint`) |
| `npm run typecheck` | Typecheck (`tsc --noEmit`) |
| `npm test` | Unit test (Jest) |
| `npm run reset-project` | Mengembalikan template ke kondisi kosong (hati-hati) |

## Pengujian

Unit test diletakkan di folder `__tests__/` di samping kode yang diuji. Cakupan utama:

- `src/core/engine/` — agregasi & progressive overload
- `src/core/utils/` — tanggal (`local_date`) & UUID
- `src/core/store/` — slice state & persist
- `src/core/sync/` — pemetaan bootstrap & replay outbox offline
- `src/features/*/services/` — kalkulasi nutrisi, recovery, workout

```bash
npm test                 # semua test
npm test -- --watch      # mode watch
npx tsc --noEmit         # cek tipe
npm run lint             # lint
```

Sebelum menandai pekerjaan selesai, pastikan **typecheck + lint + test** lulus.

## Database & Sinkronisasi

- **PostgreSQL (Supabase)** adalah *source of truth* dengan **RLS** `auth.uid() = user_id` pada semua tabel.
- **20 tabel** inti mencakup profil & target, log harian, body metrics, nutrisi (meals/meal_items/food_photos/hydration), gym (locations/exercises/schedules/sessions/sets), posture, recovery, health metrics (impor Health Connect), dan AI (evaluations/chat).
- **Local date** disimpan sebagai `YYYY-MM-DD` berbasis timezone perangkat; kolom opsional memakai `NULL` (bukan `0`).
- **Soft delete** via `deleted_at`; perubahan data dalam 7 hari menandai evaluasi AI terkait `is_stale`.
- **Offline write** dicatat sebagai intent di `syncOutbox` (dipersist di SQLite). Flush berjalan otomatis saat aplikasi dibuka online, saat app kembali foreground, atau lewat tombol sinkron di header.
- Migrasi SQL ada di [`supabase/migrations/`](./supabase/migrations) dan sync rules di [`supabase/powersync/sync-rules.yaml`](./supabase/powersync/sync-rules.yaml).

Skema lengkap, index, dan kebijakan RLS: [`PRD/database.md`](./PRD/database.md).

## Integrasi AI (Google Gemini)

| Endpoint (rencana) | Model | Kegunaan |
| :--- | :--- | :--- |
| `ai-food-estimate` | Gemini 2.5 Flash | Estimasi nutrisi dari foto (Vision) |
| `ai-evaluate` | Flash (daily/weekly) / Pro (biweekly) | Evaluasi & korelasi pola |
| `ai-workout-recommend` | Gemini 2.5 Flash | Alternatif gerakan / penyesuaian jadwal |
| `ai-chat` | Gemini 2.5 Pro | Chat kontekstual (`daily`/`7d`/`14d`) |

Aturan: memilih/mengambil foto **tidak** otomatis mengirim ke AI (opt-in), output divalidasi Zod, dan usulan perubahan jadwal wajib dikonfirmasi pengguna. Detail di [`PRD/flow.md`](./PRD/flow.md) dan [`PRD/architecture.md`](./PRD/architecture.md).

## Sistem Desain

- **shadcn/ui untuk React Native** dengan token semantik (`bg-background`, `text-foreground`, `bg-card`, `text-primary`, `border-border`, dst.) — tanpa warna hex hardcoded di komponen.
- **Dark mode** sebagai tema utama (`#0B0A10` background, aksen *Electric Violet* `#8B5CF6`).
- **Ikon**: `lucide-react-native` untuk seluruh UI & status; `react-icons` untuk brand/media sosial.
- **Aksesibilitas WCAG AA**: target sentuh ≥ 44×44 dp, label eksplisit, dan *dual coding* status (warna + ikon + teks).

Spesifikasi lengkap: [`PRD/design.md`](./PRD/design.md).

## Status Implementasi

| Area | Status |
| :--- | :--- |
| Fondasi, routing, UI system, tema, ikon | ✅ |
| Auth Supabase (email/Google) + fallback sesi anonim/offline | ✅ |
| Dashboard Today, Body, Nutrition, Hydration, foto makanan | ✅ |
| Workout (library, jadwal, sesi aktif, PR) | ✅ |
| Posture, Recovery, kalender konsistensi | ✅ |
| Health Connect (Xiaomi via Mi Fitness, impor harian + sync) | ✅ |
| Deterministic engine (aggregators, progressive overload) + test | ✅ |
| Backup/Restore JSON | ✅ |
| AI Hub & chat dengan fallback lokal | ✅ (proxy Edge Function formal menyusul) |
| Skema PostgreSQL, RLS, sync rules | ✅ |
| SQLite lokal (`expo-sqlite/kv-store`) + outbox tulis offline | ✅ |
| PowerSync sebagai lapisan replika dua arah (per PRD) | ⏳ direncanakan |
| Export CSV/PDF & social sharing | ⏳ direncanakan |

Roadmap task per sprint: [`PRD/task.md`](./PRD/task.md).

## Dokumentasi PRD

| Dokumen | Isi |
| :--- | :--- |
| [architecture.md](./PRD/architecture.md) | Arsitektur sistem, auth, offline sync, batas engine vs AI |
| [database.md](./PRD/database.md) | Skema PostgreSQL, RLS, index, integritas data |
| [flow.md](./PRD/flow.md) | Alur pengguna, state machine, aturan 7 hari, alur AI |
| [task.md](./PRD/task.md) | Backlog Sprint 0–7 & definisi selesai |
| [design.md](./PRD/design.md) | Sistem desain, token warna, tipografi, ikon |

Panduan kontribusi & aturan engineering untuk agent/developer ada di [`AGENTS.md`](./AGENTS.md).

## Lisensi

Lihat [`LICENSE`](./LICENSE).
