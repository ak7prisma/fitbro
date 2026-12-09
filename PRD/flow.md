# User & System Flows — GYM EVAL

Dokumen ini mendefinisikan alur utama pengguna dan sistem pada **GYM EVAL**, interaksi UI berbasis **shadcn/ui**, pemanfaatan ikon (**Lucide** & **React Icons**), sinkronisasi offline **PowerSync + Supabase**, dan integrasi **Google Gemini**.

---

## 1. App Launch, Silent Anonymous Auth & Initial Sync

1. User membuka aplikasi GYM EVAL.
2. `AuthBootstrap` memeriksa token sesi Supabase di `Expo SecureStore`.
3. **Cabang A — Session tersedia**:
   - Inisialisasi PowerSync SQLite lokal segera agar user langsung masuk ke **Today Dashboard** tanpa menunggu jaringan.
   - PowerSync terhubung di latar belakang dan menyinkronkan data dengan Supabase PostgreSQL (jika online).
4. **Cabang B — First Launch & Online**:
   - Panggil `supabase.auth.signInAnonymously()` secara diam-diam (tanpa layar login).
   - Simpan session ke `Expo SecureStore`.
   - Seed `user_profiles` default + pustaka `exercises` standar (16 kelompok otot) ke SQLite lokal.
   - Mulai PowerSync stream dan tampilkan **Today Dashboard**.
5. **Cabang C — First Launch & Offline**:
   - Buat `pending_local_user_id` di `SecureStore`, seed data standar lokal, dan izinkan pencatatan lokal.
   - Tampilkan shadcn `Badge` ringan dengan ikon `WifiOff` (Lucide) bahwa sinkronisasi cloud Supabase akan aktif otomatis saat online.
   - Saat koneksi tersedia, lakukan anonymous sign-in di Supabase Auth, remap `user_id` pada record lokal ke `auth.uid()`, lalu aktifkan upload PowerSync.

---

## 2. Today Dashboard & Navigasi Tanggal (Batas Edit 7 Hari)

1. Tanggal default selalu `getLocalDateString(new Date())` berdasarkan timezone perangkat.
2. Dashboard menggunakan layout kartu **shadcn/ui** (`Card`, `CardHeader`, `CardContent`):
   - **Status Sinkronisasi Supabase**: Badge shadcn dengan ikon Lucide (`CheckCircle2` untuk tersinkron, `RefreshCw` untuk proses sync, `WifiOff` untuk offline) + jumlah antrean.
   - **Kartu Status 5 Modul**: Body, Nutrition, Gym, Posture, Recovery menampilkan badge `Empty`, `Draft`, atau `Completed`.
   - **Jadwal Latihan Hari Ini**: Kartu latihan terjadwal dengan target otot dan split.
   - **Ringkasan Metrik**: Kalori & makronutrisi harian via shadcn `Progress` bar, hidrasi, dan evaluasi AI terbaru.
3. **Navigasi Riwayat Tanggal**:
   - User dapat berpindah ke tanggal sebelumnya melalui date picker atau kalender konsistensi.
   - **Rentang `today - 7 hari` s.d. `today`**: Semua modul dapat diakses dan diedit.
   - **Lebih lama dari 7 hari (`< today - 7 hari`)**: Tampilkan status **Read-Only** dengan banner info (ikon `Lock` Lucide) bahwa data terkunci untuk integritas riwayat.
   - **Tanggal masa depan (`> today`)**: Hanya mengizinkan konfigurasi jadwal latihan (`Workout Schedule`).

---

## 3. Pencatatan Body Metrics, Posture & Recovery

1. User memilih salah satu modul dari Today Dashboard.
2. Form dibangun menggunakan **React Hook Form** + validasi skema **Zod** dan komponen **shadcn `Input`**:
   - **Dukungan `NULL` vs `0`**: Field yang belum diisi tersimpan sebagai `NULL` (tidak pernah otomatis menjadi 0).
   - **Auto-Save Draft**: Saat user mengisi sebagian form lalu menekan tombol kembali, status modul disimpan sebagai `draft` di SQLite lokal.
3. **Penyelesaian Modul**:
   - User menekan tombol primary shadcn **"Simpan Selesai"** → status modul pada `daily_logs` menjadi `completed`.
   - Jika sudah ada data evaluasi AI pada tanggal tersebut, tandai `is_stale = true` pada tabel `ai_evaluations`.
4. **Posture Tracker**:
   - Checklist interaktif rutin pagi (`morning`) dan malam (`evening`) dengan ikon Lucide `CheckSquare`.
   - Kolom catatan keluhan postural (mis. nyeri leher, bahu kaku).
5. **Recovery Tracker**:
   - Input durasi tidur, rating kualitas tidur (1–5 bintang), skor energi dan kelelahan, serta penanda hari istirahat (*rest day*).
   - **Impor Health Connect (Android)**: Mi Fitness menulis data ke Health Connect; aplikasi membaca tidur + stage, detak jantung/RHR/HRV, langkah, jarak, kalori, SpO2, dan respiratory rate ke `health_metrics`. Sinkron berjalan otomatis saat aplikasi dibuka dan bisa dipicu manual lewat tombol "Sinkronkan". Isian manual tetap dipakai lebih dulu; impor hanya mengisi nilai yang masih `NULL`.

---

## 4. Nutrition Tracker & Food Photo Recognition (Gemini Vision + TKPI)

### A. Input Manual
1. Pilih jenis sesi: *Breakfast, Lunch, Dinner, Snack, Drink*.
2. Isi nama makanan dan porsi (gram).
3. Sistem menghitung nutrisi secara deterministik dari data TKPI lokal: `nutrisi = (gram/100) * nilai_per_100g_TKPI` (tanpa AI). Nilai kosong = `NULL`.

### B. Input via Foto Makanan (Opt-In, Gemini Vision)
1. **Akses**: Pengguna menekan tombol "Tambah dari Foto" (ikon `Camera` Lucide) pada halaman Nutrition.
2. **Pilihan Sumber**: Sistem menampilkan opsi "Ambil Foto" atau "Pilih dari Galeri".
3. **Pemrosesan Lokal (Wajib)**: Foto dikompres (maks lebar 1024px, JPEG ~75%) dan disimpan ke direktori lokal app sebelum dianalisis.
4. **Opt-In & Kebutuhan Internet**: Saat user menekan "Analisis Foto", tampilkan loading + peringatan bahwa foto akan dikirim ke server/Gemini untuk analisis (hanya saat aksi ini). Jika offline, tampilkan error ramah dan arahkan ke input manual (tanpa mengirim foto).
5. **Analisis Gemini Vision (Server-side)**: Client mengirim foto (base64) ke Edge Function `ai-food-estimate` (JWT + rate limit). Gemini Vision mengembalikan JSON tervalidasi Zod berisi kandidat makanan: `name`, `confidence` (0-1), `estimated_grams` (estimasi, boleh null), `notes` + `limitations_note`. Gemini **tidak** menghitung nutrisi final.
6. **Mapping TKPI & Hitung Nutrisi (Deterministik, Client)**: Tiap item dicocokkan ke TKPI lokal (`tkpi.json` / `mapToTkpi`) dengan status `exact|approximate|unmapped`, lalu nutrisi dihitung dari gram (rumus per 100g). Item unmapped tetap bisa dilanjutkan manual.
7. **Review & Koreksi (Human-in-the-Loop, Wajib)**: Tampilkan daftar deteksi + confidence + estimasi gram. User wajib bisa: ubah nama, ubah gram, hapus/tambah item, memilih manual bila unmapped. Tampilkan label "Estimasi AI — cek sebelum simpan".
8. **Simpan Final**: Setelah user konfirmasi, simpan `meal_items` dengan nilai nutrisi final hasil hitung (deterministik) + metadata sumber AI/koreksi user. Foto disimpan lokal dan diunggah ke Supabase Storage saat online (best-effort, terpisah dari analisis).

## 5. Gym Workout Logging & Schedule Management

### A. Pengelolaan Jadwal (`workout_schedules`)
1. User merencanakan jadwal latihan dengan split (Push/Pull/Legs/Upper/Lower/Full Body) dan target gerakan.
2. State Machine Jadwal:
   - `planned` → `completed` (saat sesi latihan selesai disimpan).
   - `planned` → `skipped` (user melewati jadwal dengan alasan opsional).
   - `planned` → `rescheduled` (dipindahkan ke tanggal baru, membuat jadwal `planned` baru).

### B. Pencatatan Sesi Latihan Aktif
1. User menekan **"Mulai Latihan"** dari jadwal atau membuat sesi baru secara mandiri.
2. **Referensi Sesi Sebelumnya**:
   - Di kartu gerakan, sistem otomatis menampilkan beban, repetisi, dan RPE dari sesi sebelumnya untuk gerakan yang sama dari SQLite lokal.
3. **Input Set Cepat**:
   - Setiap set mencatat: jenis set (`warmup` / `working`), beban (`kg`), repetisi, dan RPE (`6.0–10.0`, step `0.5`).
   - Setiap penambahan set langsung disimpan ke SQLite lokal (tahan terhadap aplikasi tertutup tidak sengaja).
4. **Selesai Latihan**:
   - User menekan **"Selesai Sesi"** → status latihan menjadi `completed`.
   - Deterministic Engine langsung memperbarui rekor Personal Record (PR) dan rekomendasi Progressive Overload untuk sesi berikutnya.

---

## 6. Evaluasi Berkala AI & AI Chat (Google Gemini + Human-in-the-Loop)

Evaluasi, chat, dan food recognition (foto) dikirim ke Supabase Edge Functions yang memanggil model **Google Gemini**. Khusus food, Gemini Vision hanya mengenali makanan (estimasi) dan nutrisi final tetap dihitung deterministik dari TKPI lokal:

### A. Daily Evaluation (Gemini 2.5 Flash)
- Dijalankan on-demand dari tab AI.
- Mengirimkan payload metrik ringkas hari ini → Gemini menghasilkan analisis harian, temuan penting, dan **maksimal 3 fokus tindakan untuk besok**.

### B. Weekly Summary 7 Hari (Gemini 2.5 Flash)
- Periode tetap: Senin s.d. Minggu.
- Menghitung agregasi 7 hari (frekuensi latihan, volume per kelompok otot, tren beban, rata-rata kalori/protein/tidur) → Gemini merangkum pencapaian dan **maksimal 3 prioritas minggu depan**.

### C. Biweekly Analysis 14 Hari (Gemini 2.5 Pro)
- Membandingkan Minggu A vs Minggu B secara komparatif.
- Menggunakan kemampuan penalaran mendalam **Gemini 2.5 Pro** untuk menemukan korelasi lintas modul (mis. korelasi kurang tidur dengan penurunan repetisi squat) disertai rujukan bukti data nyata.

### D. AI Chat & Konfirmasi Tindakan Jadwal
1. User berinteraksi dengan AI Assistant di tab AI Chat.
2. Jika Gemini menyarankan penyesuaian jadwal latihan atau penggantian gerakan, asisten mengembalikan payload `suggested_action_json`.
3. Antarmuka menampilkan kartu aksi shadcn dengan dua tombol:
   - **"Terapkan Perubahan"**
   - **"Tolak"**
4. **Aturan Mutlak**: Sistem **tidak pernah** mengubah tabel jadwal secara otomatis tanpa persetujuan eksplisit user.

---

## 7. Berbagi Kartu Pencapaian (Social Media Sharing)

1. Setelah menyelesaikan PR baru atau evaluasi mingguan, user dapat membuka **Share Card**.
2. Kartu grafis dirender rapi dengan gaya modern shadcn.
3. Tombol sharing menyertakan ikon resmi platform media sosial menggunakan **`react-icons`** (Instagram, TikTok, X/Twitter, WhatsApp).
4. Menggunakan `react-native-view-shot` + `expo-sharing` untuk membagikan gambar kartu ke aplikasi media sosial yang terinstal di perangkat pengguna.

---

## 8. Skenario Uji Offline & Manajemen Data

1. **Uji Mode Pesawat**: Seluruh pembacaan data, logging nutrisi, pencatatan set gym, dan kalkulasi analitik wajib berjalan 100% saat offline.
2. **Re-sync Otomatis**: Saat perangkat kembali online, PowerSync menyinkronkan data ke Supabase PostgreSQL tanpa data ganda (*idempotent*).
3. **Backup & Restore**: User dapat mengekspor seluruh basis data lokal ke file JSON terenkripsi/tervalidasi Zod, atau mengekspor ringkasan ke format CSV/PDF.
4. **Hapus Data**: Menampilkan modal dialog shadcn dengan konfirmasi ketat sebelum melakukan penghapusan data.
