import { Ban, CircleCheck, CircleHelp, Trash2 } from 'lucide-react-native';
import { Text, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tone } from '@/theme/tokens';

export type DetectionReviewRow = {
  id: string;
  label: string;
  originalClass: string;
  confidence: number;
  gramsText: string;
  mappingStatus: 'exact' | 'approximate' | 'unmapped';
  tkpiName: string | null;
  tkpiCode: string | null;
  notes: string | null;
  per100g: {
    calories_kcal: number;
    protein_g: number;
    carbs_g: number;
    fat_g: number;
  } | null;
};

type DetectedFoodReviewListProps = {
  rows: DetectionReviewRow[];
  isReadOnly: boolean;
  onChangeLabel: (id: string, label: string) => void;
  onChangeGrams: (id: string, gramsText: string) => void;
  onRemove: (id: string) => void;
  onAddManual: () => void;
};

function statusMeta(status: DetectionReviewRow['mappingStatus']) {
  if (status === 'exact') {
    return { label: 'TKPI pasti', icon: CircleCheck, color: Tone.workout };
  }
  if (status === 'approximate') {
    return { label: 'TKPI perkiraan', icon: CircleHelp, color: Tone.calorie };
  }
  return { label: 'Input manual', icon: Ban, color: Tone.mutedForeground };
}

export function DetectedFoodReviewList({
  rows,
  isReadOnly,
  onChangeLabel,
  onChangeGrams,
  onRemove,
  onAddManual,
}: DetectedFoodReviewListProps) {
  if (rows.length === 0) {
    return (
      <View className="mb-4 rounded-xl border border-dashed border-border bg-secondary/30 p-4">
        <Text className="text-xs text-foreground">Belum ada hasil deteksi untuk diperiksa.</Text>
        <Text className="mt-1 text-2xs text-muted-foreground">
          Ambil foto lalu tekan Analisis dengan Gemini, atau tambahkan makanan manual.
        </Text>
        {!isReadOnly ? (
          <Button
            variant="outline"
            size="sm"
            label="Tambah manual"
            className="mt-3 min-h-[44px]"
            onPress={onAddManual}
          />
        ) : null}
      </View>
    );
  }

  return (
    <View className="mb-4 gap-3">
      <Text className="text-xs font-semibold text-foreground">
        Estimasi — periksa dan koreksi sebelum simpan
      </Text>

      {rows.map((row, index) => {
        const meta = statusMeta(row.mappingStatus);
        const StatusIcon = meta.icon;
        return (
          <View key={row.id} className="rounded-xl border border-border bg-card p-3">
            <View className="flex-row items-start gap-2">
              <View className="min-w-0 flex-1">
                <Text className="mb-1.5 text-2xs font-semibold text-muted-foreground">
                  Nama makanan {index + 1}
                </Text>
                <Input
                  editable={!isReadOnly}
                  value={row.label}
                  onChangeText={(value) => onChangeLabel(row.id, value)}
                  placeholder="Nama makanan"
                  accessibilityLabel={`Nama makanan hasil deteksi ${index + 1}`}
                />
              </View>
              {!isReadOnly ? (
                <Button
                  variant="ghost"
                  size="icon"
                  accessibilityLabel={`Hapus deteksi ${index + 1}`}
                  className="mt-4 min-h-[44px] min-w-[44px]"
                  onPress={() => onRemove(row.id)}>
                  <Trash2 size={18} color={Tone.dangerText} strokeWidth={2} />
                </Button>
              ) : null}
            </View>

            <View className="mt-2 flex-row items-center gap-2">
              <View className="w-28">
                <Text className="mb-1.5 text-2xs font-semibold text-muted-foreground">
                  Berat (g)
                </Text>
                <Input
                  editable={!isReadOnly}
                  value={row.gramsText}
                  onChangeText={(value) => onChangeGrams(row.id, value)}
                  keyboardType="decimal-pad"
                  placeholder="0"
                  accessibilityLabel={`Berat gram makanan ${index + 1}`}
                />
              </View>
              <View className="flex-1">
                <View className="flex-row items-center gap-1.5">
                  <StatusIcon size={14} color={meta.color} strokeWidth={2} />
                  <Text className="text-2xs font-semibold text-foreground">{meta.label}</Text>
                </View>
                <Text className="mt-1 text-2xs text-muted-foreground">
                  {row.tkpiCode ? `TKPI ${row.tkpiCode}, ${row.tkpiName ?? ''}` : 'Referensi TKPI tidak tersedia'}
                </Text>
              </View>
            </View>

            <Text className="mt-2 text-2xs text-muted-foreground">
              Keyakinan: {Math.round(row.confidence * 100)}%
              {row.notes ? ` · ${row.notes}` : ''}
            </Text>
            {row.mappingStatus === 'unmapped' ? (
              <Text className="mt-1 text-2xs text-amber-300">
                Belum ter-mapping di TKPI — isi atau sesuaikan nilai gizi manual di bawah.
              </Text>
            ) : null}
          </View>
        );
      })}

      {!isReadOnly ? (
        <Button
          variant="outline"
          size="default"
          label="Tambah makanan manual"
          className="min-h-[44px]"
          onPress={onAddManual}
        />
      ) : null}
    </View>
  );
}
