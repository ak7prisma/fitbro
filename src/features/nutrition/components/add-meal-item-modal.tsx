import { zodResolver } from '@hookform/resolvers/zod';
import * as ImageManipulator from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { Trash2 } from 'lucide-react-native';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { ScrollView, Text, View } from 'react-native';
import { z } from 'zod';

import { BottomSheetModal } from '@/components/ui/bottom-sheet-modal';
import { Button } from '@/components/ui/button';
import { ConfirmModal } from '@/components/ui/confirm-modal';
import { Input } from '@/components/ui/input';
import { SegmentedControl } from '@/components/ui/segmented';
import type { MealItemRecord, MealTypeKey } from '@/core/store/seedData';
import { parseNullableDecimal } from '@/core/utils/format';
import { requestFoodPhotoEstimate } from '@/services/ai/geminiClient';
import { Tone } from '@/theme/tokens';

import {
  MealPhotoEstimatorCard,
  type MealAiEstimateMeta,
} from './meal-photo-estimator-card';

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

const MACRO_INPUT_ROWS: [
  {
    name: 'caloriesText' | 'carbsText';
    label: string;
    a11y: string;
    keyboardType: 'number-pad' | 'decimal-pad';
  },
  {
    name: 'proteinText' | 'fatText';
    label: string;
    a11y: string;
    keyboardType: 'number-pad' | 'decimal-pad';
  },
][] = [
  [
    {
      name: 'caloriesText',
      label: 'Kalori (kcal)',
      a11y: 'Kalori makanan',
      keyboardType: 'number-pad',
    },
    {
      name: 'proteinText',
      label: 'Protein (g)',
      a11y: 'Protein dalam gram',
      keyboardType: 'decimal-pad',
    },
  ],
  [
    {
      name: 'carbsText',
      label: 'Karbo (g)',
      a11y: 'Karbohidrat dalam gram',
      keyboardType: 'decimal-pad',
    },
    {
      name: 'fatText',
      label: 'Lemak (g)',
      a11y: 'Lemak dalam gram',
      keyboardType: 'decimal-pad',
    },
  ],
];

function AddMealItemContent({
  mealType,
  isReadOnly,
  editingItem,
  onClose,
  onSaveItem,
  onDeleteItem,
}: Omit<AddMealItemModalProps, 'visible' | 'mealTitle'>) {
  const [mode, setMode] = useState<'manual' | 'photo'>(
    editingItem?.localPhotoUri || editingItem?.isAiEstimated ? 'photo' : 'manual'
  );
  const [localPhotoUri, setLocalPhotoUri] = useState<string | null>(
    editingItem?.localPhotoUri ?? null
  );
  const [aiPreviewGenerated, setAiPreviewGenerated] = useState(
    Boolean(editingItem?.isAiEstimated)
  );
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiMeta, setAiMeta] = useState<MealAiEstimateMeta | null>(null);
  const [photoStatusMsg, setPhotoStatusMsg] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [pendingEditPayload, setPendingEditPayload] = useState<
    Parameters<AddMealItemModalProps['onSaveItem']>[0] | null
  >(null);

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
      const perm =
        source === 'camera'
          ? await ImagePicker.requestCameraPermissionsAsync()
          : await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        setPhotoStatusMsg(
          source === 'camera'
            ? 'Izin kamera ditolak. Anda tetap dapat memilih dari galeri atau isi manual.'
            : 'Izin galeri ditolak. Anda tetap dapat mencatat secara manual.'
        );
        return;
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

      setValue('foodName', estimate.items.map((i) => i.food_name).join(', ') || primary.food_name);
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

    const checks: [keyof MealFormValues, number | null][] = [
      ['caloriesText', calories],
      ['proteinText', proteinG],
      ['carbsText', carbsG],
      ['fatText', fatG],
    ];
    for (const [field, parsed] of checks) {
      if (Number.isNaN(parsed)) {
        setError(field, { message: 'Harus angka >= 0' });
        return;
      }
    }

    const wasCorrected =
      aiPreviewGenerated &&
      Boolean(aiMeta) &&
      (values.caloriesText !== aiMeta?.baselineCalories ||
        values.proteinText !== aiMeta?.baselineProtein ||
        values.carbsText !== aiMeta?.baselineCarbs ||
        values.fatText !== aiMeta?.baselineFat);

    const payload: Parameters<AddMealItemModalProps['onSaveItem']>[0] = {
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
    };

    if (editingItem) {
      setPendingEditPayload(payload);
      return;
    }

    onSaveItem(payload);
  });

  return (
    <>
      {!editingItem && !isReadOnly ? (
        <SegmentedControl
          options={[
            { value: 'manual', label: 'Input manual' },
            { value: 'photo', label: 'Foto & AI (Opt-in)' },
          ]}
          value={mode}
          onChange={(value) => setMode(value as 'manual' | 'photo')}
          className="mt-3"
          accessibilityLabel="Mode pencatatan makanan"
        />
      ) : null}

      <ScrollView showsVerticalScrollIndicator={false} className="mt-3">
        {mode === 'photo' ? (
          <MealPhotoEstimatorCard
            localPhotoUri={localPhotoUri}
            isReadOnly={isReadOnly}
            photoStatusMsg={photoStatusMsg}
            aiLoading={aiLoading}
            aiError={aiError}
            aiPreviewGenerated={aiPreviewGenerated}
            aiMeta={aiMeta}
            onPickPhoto={(src) => void pickAndCompressPhoto(src)}
            onRequestAiPreview={() => void handleRequestAiPreview()}
          />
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

          {MACRO_INPUT_ROWS.map((row, rowIdx) => (
            <View key={rowIdx} className="flex-row gap-2">
              {row.map((field) => (
                <View key={field.name} className="flex-1">
                  <Text className="mb-1.5 text-2xs font-semibold text-muted-foreground">
                    {field.label}
                  </Text>
                  <Controller
                    control={control}
                    name={field.name}
                    render={({ field: { value, onChange } }) => (
                      <Input
                        editable={!isReadOnly}
                        value={value}
                        onChangeText={onChange}
                        keyboardType={field.keyboardType}
                        placeholder="Kosong"
                        accessibilityLabel={field.a11y}
                      />
                    )}
                  />
                  {errors[field.name] ? (
                    <Text className="mt-1 text-2xs text-red-400">
                      {errors[field.name]?.message}
                    </Text>
                  ) : null}
                </View>
              ))}
            </View>
          ))}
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
              onPress={() => setConfirmDelete(true)}>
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

      <ConfirmModal
        visible={confirmDelete || pendingEditPayload !== null}
        variant={confirmDelete ? 'destructive' : 'default'}
        title={confirmDelete ? 'Hapus catatan makanan?' : 'Simpan perubahan makanan?'}
        description={
          confirmDelete
            ? `Catatan "${editingItem?.foodName ?? 'makanan'}" akan dihapus dari log hari ini.`
            : `Perubahan catatan "${pendingEditPayload?.foodName ?? ''}" akan disimpan ke log hari ini.`
        }
        confirmLabel={confirmDelete ? 'Ya, Hapus' : 'Ya, Simpan'}
        onCancel={() => {
          setConfirmDelete(false);
          setPendingEditPayload(null);
        }}
        onConfirm={() => {
          if (confirmDelete && editingItem) {
            onDeleteItem(editingItem.id);
            setConfirmDelete(false);
          } else if (pendingEditPayload) {
            onSaveItem(pendingEditPayload);
            setPendingEditPayload(null);
          }
        }}
      />
    </>
  );
}

export function AddMealItemModal({ visible, ...rest }: AddMealItemModalProps) {
  const modalTitle = rest.isReadOnly
    ? 'Detail catatan makanan'
    : rest.editingItem
      ? 'Edit catatan makanan'
      : 'Tambah catatan makanan';

  return (
    <BottomSheetModal
      visible={visible}
      onClose={rest.onClose}
      title={modalTitle}
      subtitle={rest.mealTitle.toUpperCase()}
      closeAccessibilityLabel="Tutup modal makanan"
      maxHeight="92%">
      {visible ? (
        <AddMealItemContent key={rest.editingItem?.id ?? rest.mealType} {...rest} />
      ) : null}
    </BottomSheetModal>
  );
}
