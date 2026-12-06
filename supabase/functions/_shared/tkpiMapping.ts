export type TkpiMappingStatus = "exact" | "approximate" | "unmapped";

export type TkpiFood = {
  id: string;
  tkpi_code: string;
  name_id: string;
  per_100g: {
    calories_kcal: number;
    protein_g: number;
    carbs_g: number;
    fat_g: number;
  };
};

export type TkpiMapping = {
  status: TkpiMappingStatus;
  tkpi_code: string | null;
  tkpi_name: string | null;
  notes: string | null;
};

const FOODS: TkpiFood[] = [
  {
    id: "tkpi-ap086-mie-bakso",
    tkpi_code: "AP086",
    name_id: "Mie bakso",
    per_100g: { calories_kcal: 114, protein_g: 5.3, carbs_g: 16.4, fat_g: 3.0 },
  },
  {
    id: "tkpi-dp030-cap-cai-sayur",
    tkpi_code: "DP030",
    name_id: "Cap cai, sayur",
    per_100g: { calories_kcal: 97, protein_g: 5.8, carbs_g: 4.2, fat_g: 6.3 },
  },
  {
    id: "tkpi-fp062-rendang-sapi",
    tkpi_code: "FP062",
    name_id: "Rendang sapi, masakan",
    per_100g: { calories_kcal: 193, protein_g: 22.6, carbs_g: 7.8, fat_g: 7.9 },
  },
  {
    id: "tkpi-cp062-tahu-goreng",
    tkpi_code: "CP062",
    name_id: "Tahu goreng",
    per_100g: { calories_kcal: 115, protein_g: 9.7, carbs_g: 2.5, fat_g: 8.5 },
  },
  {
    id: "tkpi-cp076-tempe-kedelai-murni-goreng",
    tkpi_code: "CP076",
    name_id: "Tempe kedelai murni, goreng",
    per_100g: { calories_kcal: 336, protein_g: 20.0, carbs_g: 7.8, fat_g: 24.4 },
  },
  {
    id: "tkpi-dp013-kangkung-kukus",
    tkpi_code: "DP013",
    name_id: "Kangkung, kukus",
    per_100g: { calories_kcal: 30, protein_g: 3.2, carbs_g: 4.7, fat_g: 0.7 },
  },
  {
    id: "tkpi-fp028-ayam-goreng-mbok-berek-dada",
    tkpi_code: "FP028",
    name_id: "Ayam goreng mbok berek, dada",
    per_100g: { calories_kcal: 295, protein_g: 39.2, carbs_g: 1.0, fat_g: 13.6 },
  },
  {
    id: "tkpi-gp077-pempek-adaan",
    tkpi_code: "GP077",
    name_id: "Pempek adaan, masakan",
    per_100g: { calories_kcal: 162, protein_g: 4.9, carbs_g: 27.8, fat_g: 3.0 },
  },
];

const FOODS_BY_ID = new Map(FOODS.map((food) => [food.id, food]));

type ClassMapping = {
  status: TkpiMappingStatus;
  foodId: string | null;
  notes: string;
};

const CLASS_MAPPINGS: Record<string, ClassMapping> = {
  "Ayam Goreng": {
    status: "approximate",
    foodId: "tkpi-fp028-ayam-goreng-mbok-berek-dada",
    notes: "Menggunakan referensi TKPI FP028 (ayam goreng mbok berek, dada). Potongan, adonan, dan minyak goreng mengubah nilai gizi.",
  },
  Bakso: {
    status: "approximate",
    foodId: "tkpi-ap086-mie-bakso",
    notes: "Referensi TKPI AP086 adalah mie bakso, bukan bakso tunggal. Konfirmasi porsi dan kandungan mie.",
  },
  Capcay: {
    status: "approximate",
    foodId: "tkpi-dp030-cap-cai-sayur",
    notes: "Referensi TKPI DP030 (cap cai, sayur). Komposisi dan jumlah minyak perlu dikonfirmasi.",
  },
  "Mie Goreng": {
    status: "unmapped",
    foodId: null,
    notes: "Tidak ada entri 'mie goreng' tervalidasi di subset TKPI 2017. Isi nutrisi manual.",
  },
  "Nasi Goreng": {
    status: "unmapped",
    foodId: null,
    notes: "Tidak ada entri 'nasi goreng' tervalidasi di subset TKPI 2017. Isi nutrisi manual.",
  },
  Pempek: {
    status: "approximate",
    foodId: "tkpi-gp077-pempek-adaan",
    notes: "Menggunakan referensi TKPI GP077 (pempek adaan). Jenis pempek dan kuah mengubah nilai gizi.",
  },
  "Rendang Sapi": {
    status: "exact",
    foodId: "tkpi-fp062-rendang-sapi",
    notes: "Referensi TKPI FP062 (rendang sapi, masakan).",
  },
  Sate: {
    status: "unmapped",
    foodId: null,
    notes: "Tidak ada entri sate ayam generik tervalidasi di subset TKPI 2017. Isi nutrisi manual.",
  },
  "Tahu Goreng": {
    status: "exact",
    foodId: "tkpi-cp062-tahu-goreng",
    notes: "Referensi TKPI CP062 (tahu goreng).",
  },
  "Tempe Goreng": {
    status: "exact",
    foodId: "tkpi-cp076-tempe-kedelai-murni-goreng",
    notes: "Referensi TKPI CP076 (tempe kedelai murni, goreng).",
  },
  "Terong Balado": {
    status: "unmapped",
    foodId: null,
    notes: "Tidak ada entri terong balado tervalidasi di subset TKPI 2017. Isi nutrisi manual.",
  },
  "Tumis Kangkung": {
    status: "approximate",
    foodId: "tkpi-dp013-kangkung-kukus",
    notes: "Referensi terdekat TKPI DP013 (kangkung, kukus) belum termasuk minyak tumisan. Konfirmasi dan sesuaikan.",
  },
};

export function mapClassToTkpi(className: string): TkpiMapping {
  const mapping = CLASS_MAPPINGS[className];
  if (!mapping) {
    return {
      status: "unmapped",
      tkpi_code: null,
      tkpi_name: null,
      notes: `Kelas di luar 12 kelas model (${className}). Input manual diperlukan.`,
    };
  }

  const food = mapping.foodId ? FOODS_BY_ID.get(mapping.foodId) ?? null : null;
  return {
    status: mapping.status,
    tkpi_code: food?.tkpi_code ?? null,
    tkpi_name: food?.name_id ?? null,
    notes: mapping.notes,
  };
}

export function getTkpiFoodForClass(className: string): TkpiFood | null {
  const mapping = CLASS_MAPPINGS[className];
  return mapping?.foodId ? FOODS_BY_ID.get(mapping.foodId) ?? null : null;
}

export function buildLimitationsNote(
  detections: Array<{ class_name: string; confidence: number }>,
  upstreamNote: string | null | undefined
): string {
  const notes: string[] = [];
  if (upstreamNote) notes.push(upstreamNote);
  if (detections.length === 0) {
    notes.push("Tidak ada makanan yang terdeteksi. Gunakan input manual atau retake foto.");
  }
  if (detections.some((d) => d.confidence < 0.5)) {
    notes.push("Beberapa deteksi berkonsentrasi rendah dan perlu dikoreksi pengguna.");
  }
  if (detections.some((d) => mapClassToTkpi(d.class_name).status !== "exact")) {
    notes.push("Berat gram dan nilai nutrisi belum dihitung. Konfirmasi porsi dan mapping TKPI diperlukan.");
  }
  if (notes.length === 0) notes.push("Estimasi visual saja. Berat dan nilai gizi harus dikonfirmasi pengguna.");
  return notes.join(" ");
}
