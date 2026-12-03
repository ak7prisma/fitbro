import { zodResolver } from '@hookform/resolvers/zod';
import * as ImageManipulator from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { Camera, Image as ImageIcon, Info, ScanLine, Trash2, X } from 'lucide-react-native';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { ActivityIndicator, Image, Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { z } from 'zod';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { SegmentedControl } from '@/components/ui/segmented';
import type { MealItemRecord, MealTypeKey } from '@/core/store/seedData';
import { parseNullableDecimal } from '@/core/utils/format';
import { requestFoodPhotoEstimate } from '@/services/ai/geminiClient';
import { Tone } from '@/theme/tokens';

const MealFormSchema = z.object({
  foodName: z.string().trim().min(1, 'Nama makanan wajib diisi'),
  portionLabel: z.string(),
  caloriesText: z.string(),
  proteinText: z.string(),
  carbsText: z.string(),
  fatText: z.string(),
});

type MealFormValues = z.infer<typeof MealFormSchema>;

type AddMealItemModalProps = {
  visible: boolean;
  mealType: MealTypeKey;
  mealTitle: string;
  isReadOnly: boolean;
  editingItem: MealItemRecord | null;
  onClose: () => void;
  onSaveItem: (
    item: Omit<MealItemRecord, 'id' | 'localDate' | 'deletedAt'> & { id?: string }
  ) => void;
  onDeleteItem: (itemId: string) => void;
};

function AddMealItemContent({
  mealType,
  mealTitle,
  isReadOnly,
  editingItem,
  onClose,
  onSaveItem,
  onDeleteItem,
}: Omit<AddMealItemModalProps, 'visible'>) {
  const insets = useSafeAreaInsets();
  const [mode, setMode] = useState<'manual' | 'photo'>(
    editingItem?.localPhotoUri || editingItem?.isAiEstimated ? 'photo' : 'manual'
  );
  const [localPhotoUri, setLocalPhotoUri] = useState<string | null>(
    editingItem?.localPhotoUri ?? null
  );
  const [aiPreviewGenerated, setAiPreviewGenerated] = useState(Boolean(editingItem?.isAiEstimated));
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiMeta, setAiMeta] = useState<{
    confidence: string;
    rangeLabel: string;
    limitationsNote: string;
    baselineCalories: string;
    baselineProtein: string;
    baselineCarbs: string;
    baselineFat: string;
  } | null>(null);
  const [photoStatusMsg, setPhotoStatusMsg] = useState<string | null>(null);

  const {
    control,
    handleSubmit,
    setValue,
    setError,
    formState: { errors },
  } = useForm<MealFormValues>({
    resolver: zodResolver(MealFormSchema),
    defaultValues: {
      foodName: editingItem?.foodName ?? '',
      portionLabel: editingItem?.portionLabel ?? '',
      caloriesText:
        editingItem?.calories !== null && editingItem?.calories !== undefined
          ? String(editingItem.calories)
          : '',
      proteinText:
        editingItem?.proteinG !== null && editingItem?.proteinG !== undefined
          ? String(editingItem.proteinG)
          : '',
      carbsText:
        editingItem?.carbsG !== null && editingItem?.carbsG !== undefined
          ? String(editingItem.carbsG)
          : '',
      fatText:
        editingItem?.fatG !== null && editingItem?.fatG !== undefined
          ? String(editingItem.fatG)
          : '',
    },
  });

  const pickAndCompressPhoto = async (source: 'camera' | 'library') => {
    try {
      setPhotoStatusMsg(null);
      if (source === 'camera') {
        const perm = await ImagePicker.requestCameraPermissionsAsync();
        if (!perm.granted) {
          setPhotoStatusMsg('Izin kamera ditolak. Anda tetap dapat memilih dari galeri atau isi manual.');
          return;
        }
      } else {
        const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (!perm.granted) {
          setPhotoStatusMsg('Izin galeri ditolak. Anda tetap dapat mencatat secara manual.');
          return;
        }
      }

      const result =
        source === 'camera'
          ? await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.8 })
          : await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.8 });

      if (result.canceled || !result.assets[0]) return;

      const compressed = await ImageManipulator.manipulateAsync(
        result.assets[0].uri,
        [{ resize: { width: 1024 } }],
        { compress: 0.75, format: ImageManipulator.SaveFormat.JPEG }
      );
      setLocalPhotoUri(compressed.uri);
      setPhotoStatusMsg('Foto terkompresi lokal (maks 1024px). Belum dikirim ke AI.');
    } catch {
      setPhotoStatusMsg('Kamera/galeri tidak tersedia di perangkat ini; gunakan pratinjau lokal.');
    }
  };

  const handleRequestAiPreview = async () => {
    if (!localPhotoUri) {
      setAiError('Pilih atau ambil foto makanan terlebih dahulu sebelum analisis AI.');
      return;
    }
    setAiLoading(true);
    setAiError(null);
    try {
      const estimate = await requestFoodPhotoEstimate(localPhotoUri);
      const primary = estimate.items[0];
      const totalCal = Math.round(estimate.items.reduce((s, i) => s + i.calories, 0));
      const minCal = Math.round(estimate.items.reduce((s, i) => s + i.calories_min, 0));
      const maxCal = Math.round(estimate.items.reduce((s, i) => s + i.calories_max, 0));
      const totalPro = Number(estimate.items.reduce((s, i) => s + i.protein_g, 0).toFixed(1));
      const totalCarb = Number(estimate.items.reduce((s, i) => s + i.carbs_g, 0).toFixed(1));
      const totalFat = Number(estimate.items.reduce((s, i) => s + i.fat_g, 0).toFixed(1));

      const combinedNames = estimate.items.map((i) => i.food_name).join(', ');
      setValue('foodName', combinedNames || primary.food_name);
      setValue('portionLabel', primary.portion_label);
      setValue('caloriesText', String(totalCal));
      setValue('proteinText', String(totalPro));
      setValue('carbsText', String(totalCarb));
      setValue('fatText', String(totalFat));

      setAiMeta({
        confidence:
          estimate.confidence === 'high'
            ? 'Tinggi'
            : estimate.confidence === 'medium'
              ? 'Sedang'
              : 'Rendah',
        rangeLabel: `${minCal}-${maxCal} kcal`,
        limitationsNote: estimate.limitations_note,
        baselineCalories: String(totalCal),
        baselineProtein: String(totalPro),
        baselineCarbs: String(totalCarb),
        baselineFat: String(totalFat),
      });
      setAiPreviewGenerated(true);
    } catch (err) {
      setAiError(
        err instanceof Error ? err.message : 'Gagal menganalisis foto makanan dengan Gemini.'
      );
    } finally {
      setAiLoading(false);
    }
  };

  const onSubmit = handleSubmit((values) => {
    const calories = parseNullableDecimal(values.caloriesText);
    const proteinG = parseNullableDecimal(values.proteinText);
    const carbsG = parseNullableDecimal(values.carbsText);
    const fatG = parseNullableDecimal(values.fatText);

    if (Number.isNaN(calories)) {
      setError('caloriesText', { message: 'Harus angka >= 0' });
      return;
    }
    if (Number.isNaN(proteinG)) {
      setError('proteinText', { message: 'Harus angka >= 0' });
      return;
    }
    if (Number.isNaN(carbsG)) {
      setError('carbsText', { message: 'Harus angka >= 0' });
      return;
    }
    if (Number.isNaN(fatG)) {
      setError('fatText', { message: 'Harus angka >= 0' });
      return;
    }

    const wasCorrected =
      aiPreviewGenerated &&
      Boolean(aiMeta) &&
      (values.caloriesText !== aiMeta?.baselineCalories ||
        values.proteinText !== aiMeta?.baselineProtein ||
        values.carbsText !== aiMeta?.baselineCarbs ||
        values.fatText !== aiMeta?.baselineFat);

    onSaveItem({
      id: editingItem?.id,
      mealType: editingItem?.mealType ?? mealType,
      foodName: values.foodName.trim(),
      portionLabel: values.portionLabel.trim() || null,
      portionGrams: editingItem?.portionGrams ?? null,
      calories: calories !== null ? Math.round(calories) : null,
      proteinG,
      carbsG,
      fatG,
      localPhotoUri,
      isAiEstimated: aiPreviewGenerated || Boolean(editingItem?.isAiEstimated),
      isUserCorrected: Boolean(editingItem?.isUserCorrected) || wasCorrected,
    });
  });

  return (
    <View className="flex-1 justify-end bg-black/75">
      <View
        style={{ paddingBottom: Math.max(insets.bottom, 20), maxHeight: '92%' }}
        className="rounded-t-3xl border-t border-border bg-background px-4 pt-4">
        <View className="flex-row items-center justify-between gap-2">
          <View className="flex-1">
            <Text className="text-2xs font-semibold uppercase tracking-[1.2px] text-primary-light">
              {mealTitle.toUpperCase()}
            </Text>
            <Text className="mt-0.5 text-xl font-bold text-foreground">
              {isReadOnly
                ? 'Detail catatan makanan'
                : editingItem
                  ? 'Edit catatan makanan'
                  : 'Tambah catatan makanan'}
            </Text>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Tutup modal makanan"
            onPress={onClose}
            className="h-11 w-11 items-center justify-center rounded-full border border-border bg-card">
            <X size={18} color={Tone.foreground} strokeWidth={2} />
          </Pressable>
        </View>

        {!editingItem && !isReadOnly ? (
          <SegmentedControl
            options={[
              { value: 'manual', label: 'Input manual' },
              { value: 'photo', label: 'Foto & AI (Opt-in)' },
            ]}
            value={mode}
            onChange={(value) => setMode(value as 'manual' | 'photo')}
            className="mt-4"
            accessibilityLabel="Mode pencatatan makanan"
          />
        ) : null}

        <ScrollView showsVerticalScrollIndicator={false} className="mt-4">
          {mode === 'photo' ? (
            <Card className="mb-4 p-4">
              {localPhotoUri ? (
                <Image
                  source={{ uri: localPhotoUri }}
                  className="h-36 w-full rounded-xl border border-border"
                  resizeMode="cover"
                  accessibilityLabel="Pratinjau foto makanan"
                />
              ) : (
                <View className="items-center rounded-xl border border-dashed border-border bg-secondary/35 py-5">
                  <Camera size={24} color={Tone.mutedForeground} strokeWidth={2} />
                  <Text className="mt-2 text-xs text-muted-foreground">
                    Foto makanan disimpan lokal sebelum dianalisis AI
                  </Text>
                </View>
              )}

              {!isReadOnly ? (
                <View className="mt-3 flex-row gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex-1 rounded-xl"
                    onPress={() => pickAndCompressPhoto('camera')}>
                    <Camera size={14} color={Tone.foreground} strokeWidth={2} />
                    <Text className="text-xs font-semibold text-foreground">Kamera</Text>
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex-1 rounded-xl"
                    onPress={() => pickAndCompressPhoto('library')}>
                    <ImageIcon size={14} color={Tone.foreground} strokeWidth={2} />
                    <Text className="text-xs font-semibold text-foreground">Galeri</Text>
                  </Button>
                </View>
              ) : null}

              {photoStatusMsg ? (
                <Text className="mt-2 text-2xs text-muted-foreground">{photoStatusMsg}</Text>
              ) : null}

              {aiError ? (
                <View className="mt-3 rounded-xl border border-red-500/35 bg-destructive/20 p-3">
                  <Text className="text-xs text-red-300">{aiError}</Text>
                </View>
              ) : null}

              {!aiPreviewGenerated && !isReadOnly ? (
                <Button
                  size="default"
                  disabled={aiLoading}
                  className="mt-3 rounded-xl"
                  onPress={() => void handleRequestAiPreview()}>
                  {aiLoading ? (
                    <ActivityIndicator size="small" color={Tone.white} />
                  ) : (
                    <ScanLine size={16} color={Tone.white} strokeWidth={2} />
                  )}
                  <Text className="text-sm font-semibold text-primary-foreground">
                    {aiLoading
                      ? 'Menganalisis dengan Gemini 2.5 Flash...'
                      : aiError
                        ? 'Coba Lagi Analisis AI'
                        : 'Analisis dengan AI'}
                  </Text>
                </Button>
              ) : aiPreviewGenerated ? (
                <View className="mt-3 rounded-xl border border-primary/35 bg-primary-soft/75 p-3">
                  <View className="flex-row items-center gap-2">
                    <ScanLine size={15} color={Tone.primaryLight} strokeWidth={2} />
                    <Text className="text-xs font-semibold text-foreground">
                      Estimasi AI: mohon periksa dan sesuaikan
                    </Text>
                  </View>
                  <Text className="mt-1 text-2xs text-muted-foreground">
                    Rentang {aiMeta?.rangeLabel ?? 'estimasi'} · Keyakinan:{' '}
                    {aiMeta?.confidence ?? 'Sedang'}
                  </Text>
                  <View className="mt-2 flex-row items-center gap-1.5">
                    <Info size={13} color={Tone.primaryLight} strokeWidth={2} />
                    <Text className="flex-1 text-2xs text-muted-foreground">
                      {aiMeta?.limitationsNote ??
                        'Porsi dan angka kalori dapat dikoreksi sebelum disimpan.'}
                    </Text>
                  </View>
                </View>
              ) : null}
            </Card>
          ) : null}

          <View className="gap-3 pb-4">
            <View>
              <Text className="mb-1.5 text-xs font-semibold text-muted-foreground">
                Nama makanan
              </Text>
              <Controller
                control={control}
                name="foodName"
                render={({ field: { value, onChange } }) => (
                  <Input
                    editable={!isReadOnly}
                    value={value}
                    onChangeText={onChange}
                    placeholder="Mis. Nasi uduk & telur dadar"
                    accessibilityLabel="Nama makanan"
                  />
                )}
              />
              {errors.foodName ? (
                <Text className="mt-1 text-2xs text-red-400">{errors.foodName.message}</Text>
              ) : null}
            </View>

            <View>
              <Text className="mb-1.5 text-xs font-semibold text-muted-foreground">
                Porsi (opsional)
              </Text>
              <Controller
                control={control}
                name="portionLabel"
                render={({ field: { value, onChange } }) => (
                  <Input
                    editable={!isReadOnly}
                    value={value}
                    onChangeText={onChange}
                    placeholder="Mis. 1 piring sedang"
                    accessibilityLabel="Label porsi makanan"
                  />
                )}
              />
            </View>

            <View className="flex-row gap-2">
              <View className="flex-1">
                <Text className="mb-1.5 text-2xs font-semibold text-muted-foreground">
                  Kalori (kcal)
                </Text>
                <Controller
                  control={control}
                  name="caloriesText"
                  render={({ field: { value, onChange } }) => (
                    <Input
                      editable={!isReadOnly}
                      value={value}
                      onChangeText={onChange}
                      keyboardType="number-pad"
                      placeholder="Kosong"
                      accessibilityLabel="Kalori makanan"
                    />
                  )}
                />
                {errors.caloriesText ? (
                  <Text className="mt-1 text-2xs text-red-400">{errors.caloriesText.message}</Text>
                ) : null}
              </View>
              <View className="flex-1">
                <Text className="mb-1.5 text-2xs font-semibold text-muted-foreground">
                  Protein (g)
                </Text>
                <Controller
                  control={control}
                  name="proteinText"
                  render={({ field: { value, onChange } }) => (
                    <Input
                      editable={!isReadOnly}
                      value={value}
                      onChangeText={onChange}
                      keyboardType="decimal-pad"
                      placeholder="Kosong"
                      accessibilityLabel="Protein dalam gram"
                    />
                  )}
                />
              </View>
            </View>

            <View className="flex-row gap-2">
              <View className="flex-1">
                <Text className="mb-1.5 text-2xs font-semibold text-muted-foreground">
                  Karbo (g)
                </Text>
                <Controller
                  control={control}
                  name="carbsText"
                  render={({ field: { value, onChange } }) => (
                    <Input
                      editable={!isReadOnly}
                      value={value}
                      onChangeText={onChange}
                      keyboardType="decimal-pad"
                      placeholder="Kosong"
                      accessibilityLabel="Karbohidrat dalam gram"
                    />
                  )}
                />
              </View>
              <View className="flex-1">
                <Text className="mb-1.5 text-2xs font-semibold text-muted-foreground">
                  Lemak (g)
                </Text>
                <Controller
                  control={control}
                  name="fatText"
                  render={({ field: { value, onChange } }) => (
                    <Input
                      editable={!isReadOnly}
                      value={value}
                      onChangeText={onChange}
                      keyboardType="decimal-pad"
                      placeholder="Kosong"
                      accessibilityLabel="Lemak dalam gram"
                    />
                  )}
                />
              </View>
            </View>
          </View>
        </ScrollView>

        {!isReadOnly ? (
          <View className="mt-2 flex-row gap-3">
            {editingItem ? (
              <Button
                variant="destructive"
                size="lg"
                accessibilityLabel={`Hapus ${editingItem.foodName}`}
                className="rounded-xl px-4"
                onPress={() => onDeleteItem(editingItem.id)}>
                <Trash2 size={18} color={Tone.white} strokeWidth={2} />
              </Button>
            ) : (
              <Button
                variant="outline"
                size="lg"
                label="Batal"
                className="flex-1 rounded-xl"
                onPress={onClose}
              />
            )}
            <Button
              size="lg"
              label="Simpan ke Log"
              className="flex-1 rounded-xl"
              onPress={() => void onSubmit()}
            />
          </View>
        ) : (
          <Button size="lg" label="Tutup" className="mt-2 rounded-xl" onPress={onClose} />
        )}
      </View>
    </View>
  );
}

export function AddMealItemModal({ visible, ...rest }: AddMealItemModalProps) {
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={rest.onClose}>
      {visible ? (
        <AddMealItemContent key={rest.editingItem?.id ?? rest.mealType} {...rest} />
      ) : null}
    </Modal>
  );
}
