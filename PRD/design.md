# Design System & UI Specification — GYM EVAL

Dokumen ini mendefinisikan sistem desain visual, arsitektur UI berbasis **shadcn/ui (React Native)**, tokens warna/tema, tipografi, dan aturan ikonografi untuk **GYM EVAL**.

---

## 1. Filosofi Desain & Pendekatan UI

Sesuai kebutuhan sistem, arsitektur UI mengadopsi standar **shadcn/ui** yang disamakan dengan ekosistem React Web:
- **Komponen Berbasis Primitives (Copy-Paste / Reusable)**: Menggunakan **React Native Reusables (RNR)** berbasis **`@rn-primitives`** dan distilasi class-based **NativeWind v4** (Tailwind CSS for React Native).
- **Utility `cn()`**: Menggunakan utilitas `cn()` (`clsx` + `tailwind-merge`) untuk penggabungan class dinamis seperti standar shadcn web.
- **Theme Variables (CSS / HSL Tokens)**: Token warna mengikuti variabel CSS semantik standar shadcn (`--background`, `--foreground`, `--primary`, `--card`, `--muted`, dll.) dengan mode Gelap (*Dark Mode*) sebagai tampilan utama (*gym aesthetic*) serta dukungan mode Terang (*Light Mode*).
- **Zero Heavy UI Bloat**: Tidak menggunakan library UI berbasis runtime theme engine berat; semua styling dikompilasi via NativeWind dan StyleSheet bawaan.

---

## 2. Standar Ikonografi

Aplikasi memiliki pemisahan pustaka ikon yang tegas dan konsisten:

| Kategori Ikon | Pustaka Resmi | Alasan & Panduan Penggunaan |
| :--- | :--- | :--- |
| **Ikon Antarmuka Biasa (General UI)** | **`lucide-react-native`** (atau `lucide-react`) | Digunakan untuk seluruh navigasi, aksi, status modul, tab, gym exercises, form indicators, sorting, chevron, dan dialog. Memastikan visual modern, garis tajam (2px stroke), dan konsisten dengan shadcn web. |
| **Ikon Media Sosial & Brand** | **`react-icons`** (FontAwesome / SimpleIcons / Material via SVG wrapper) | Digunakan untuk tautan media sosial, login/auth eksternal (Google, Apple, Instagram, TikTok, YouTube, X/Twitter, Strava), dan tombol sharing profil/laporan. |

### Panduan Penggunaan Ikon di Kode
```tsx
// 1. General UI Icons (Lucide)
import { Dumbbell, Flame, Moon, ChevronRight, CheckCircle2 } from 'lucide-react-native';

export function StatCard() {
  return (
    <View className="flex-row items-center gap-2">
      <Dumbbell className="text-primary" size={20} strokeWidth={2} />
      <Text className="text-foreground font-medium">Chest Day</Text>
    </View>
  );
}

// 2. Social Media / Brand Icons (React Icons via SVG wrapper)
import { FaInstagram, FaYoutube, FaXTwitter, FaGoogle } from 'react-icons/fa6';
// atau wrapper SVG interop React Native
import { SocialIcon } from '@/components/ui/social-icon';

export function ShareReport() {
  return (
    <Button variant="outline" className="flex-row items-center gap-2">
      <SocialIcon provider="instagram" size={18} />
      <Text>Bagikan ke Instagram Story</Text>
    </Button>
  );
}
```

---

## 3. Sistem Token Warna (shadcn Semantic Tokens)

Mengikuti konvensi CSS Variables HSL standar shadcn, dikonfigurasikan di `global.css` dan `tailwind.config.js`:

### A. Dark Mode (Default Theme — Gym Dark Aesthetic)
| Token Semantik | HSL Value | Hex Approx | Penggunaan |
| :--- | :--- | :--- | :--- |
| `--background` | `240 10% 4%` | `#09090b` | Latar belakang layar utama |
| `--foreground` | `0 0% 98%` | `#fafafa` | Teks utama & heading |
| `--card` | `240 10% 6%` | `#111113` | Latar belakang kartu modul & container |
| `--card-foreground` | `0 0% 98%` | `#fafafa` | Teks di atas kartu |
| `--popover` | `240 10% 6%` | `#111113` | Dialog, modal sheet, popover |
| `--popover-foreground` | `0 0% 98%` | `#fafafa` | Teks di atas dialog/popover |
| `--primary` | `142 71% 45%` | `#22c55e` | Aksi utama, indikator aktif, gym PR (Emerald/Green Energetic) |
| `--primary-foreground` | `144 100% 11%` | `#052e16` | Teks di atas elemen primary |
| `--secondary` | `240 4% 16%` | `#27272a` | Tombol sekunder, chip filter, badge netral |
| `--secondary-foreground` | `0 0% 98%` | `#fafafa` | Teks pada elemen sekunder |
| `--muted` | `240 4% 16%` | `#27272a` | Latar belakang field non-aktif / skeleton |
| `--muted-foreground` | `240 5% 65%` | `#a1a1aa` | Label pembantu, unit (kg/reps), placeholder |
| `--accent` | `240 4% 20%` | `#333338` | Highlight sentuh, state hover/pressed |
| `--accent-foreground` | `0 0% 98%` | `#fafafa` | Teks saat elemen di-press |
| `--destructive` | `0 63% 31%` | `#7f1d1d` | Hapus log, gagal validasi, peringatan bahaya |
| `--destructive-foreground` | `0 0% 98%` | `#fafafa` | Teks tombol hapus / destructive |
| `--border` | `240 4% 18%` | `#2c2c31` | Garis pemisah, border input, border kartu |
| `--input` | `240 4% 18%` | `#2c2c31` | Border field form text input |
| `--ring` | `142 71% 45%` | `#22c55e` | Focus ring / outline aksen aktif |

### B. Indikator Status & Aksen Domain Khusus
| Domain | Token Warna | Hex | Penerapan |
| :--- | :--- | :--- | :--- |
| **Workout / PR** | `emerald-500` | `#10b981` | Tombol log set, target tercapai, Personal Record |
| **Nutrition (Calories)** | `amber-500` | `#f59e0b` | Kalori harian, progress bar kalori |
| **Protein** | `rose-500` | `#f43f5e` | Gram protein, kartu nutrisi protein |
| **Hydration** | `cyan-500` | `#06b6d4` | Indikator air minum, quick-add +250ml |
| **Recovery / Sleep** | `indigo-400` | `#818cf8` | Durasi tidur, skor energi & kelelahan |
| **Posture** | `teal-400` | `#2dd4bf` | Checklist postur pagi/malam |
| **AI Status / Stale** | `violet-500` | `#8b5cf6` | Rekomendasi AI, badge evaluasi AI, badge `is_stale` |

---

## 4. Tipografi & Skala Spacing

### Skala Tipografi
- **Display / Big Metric**: `text-4xl font-extrabold tracking-tight` (36px) — untuk total kalori, berat badan hari ini, tonase latihan.
- **Heading 1**: `text-2xl font-bold tracking-tight` (24px) — judul layar dashboard.
- **Heading 2**: `text-xl font-semibold` (20px) — judul section modul.
- **Heading 3**: `text-lg font-medium` (18px) — nama gerakan latihan, nama hidangan.
- **Body Regular**: `text-base font-normal` (16px) — teks isi, catatan latihan.
- **Body Small**: `text-sm font-normal text-muted-foreground` (14px) — label input, deskripsi pembantu.
- **Caption / Badge**: `text-xs font-semibold uppercase tracking-wider` (12px) — badge status modul, tag kelompok otot.

### Skala Radius (Border Radius)
- `rounded-sm`: 4px — badge kecil, input numerik set.
- `rounded-md`: 6px — input text field standard.
- `rounded-lg`: 10px — tombol primary / outline, kartu ringkasan kecil.
- `rounded-xl`: 14px — kartu container modul utama.
- `rounded-2xl`: 20px — modal sheet & dialog.
- `rounded-full`: 9999px — avatar, status pill, floating action button.

---

## 5. Komponen Primitives shadcn (React Native Reusables)

Aplikasi mengadopsi struktur komponen shadcn di `src/components/ui/`:

1. **`Button`**:
   - Varian: `default` (emerald), `secondary`, `outline`, `ghost`, `destructive`, `link`.
   - Ukuran: `default` (h-11 px-4 py-2), `sm` (h-9 px-3), `lg` (h-12 px-8), `icon` (h-10 w-10).
   - Target sentuh minimal: 44×44 pt/dp (`min-h-[44px] min-w-[44px]`).
2. **`Card`**, **`CardHeader`**, **`CardTitle`**, **`CardDescription`**, **`CardContent`**, **`CardFooter`**:
   - Komponen kontainer standar untuk modul Body, Nutrition, Gym, Posture, Recovery.
3. **`Input`**:
   - Terintegrasi dengan `react-hook-form` + `zod`. Border `border-input`, background `bg-transparent` atau `bg-secondary/40`, teks `text-foreground`.
4. **`Badge`**:
   - Varian: `default`, `secondary`, `destructive`, `outline`, `success`, `warning`.
5. **`Dialog`** & **`Sheet`** (Modal Bottom Sheet):
   - Menggunakan `@rn-primitives/dialog` untuk modal konfirmasi aksi berbahaya (hapus data) dan approval rekomendasi AI.
6. **`Tabs`**, **`TabsList`**, **`TabsTrigger`**, **`TabsContent`**:
   - Untuk filter rentang waktu (1D, 7D, 14D) dan filter kelompok otot gym.
7. **`Progress`**:
   - Progress bar horizontal untuk pemenuhan kalori, makronutrisi, dan asupan hidrasi harian.
8. **`Separator`**:
   - Garis pemisah dekoratif antar set latihan atau antar waktu makan.

---

## 6. Standar Aksesibilitas (WCAG AA)

1. **Target Sentuh**: Semua elemen yang dapat disentuh wajib berukuran minimal 44×44 dp.
2. **Label Eksplisit**: Setiap input form wajib menyertakan `aria-label` / `accessibilityLabel`.
3. **Dual Coding State**: Status (mis. `Draft`, `Completed`, `Synced`, `Offline`) tidak boleh hanya direpresentasikan oleh warna, tetapi selalu wajib menyertakan ikon Lucide dan label teks yang jelas.
4. **Contrast Ratio**: Rasio kontras teks utama (`foreground`) terhadap latar belakang (`background`) minimal 4.5:1 untuk teks normal dan 3:1 untuk teks tebal/besar.
