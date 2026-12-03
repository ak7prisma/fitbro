import { zodResolver } from '@hookform/resolvers/zod';
import { Lock, X } from 'lucide-react-native';
import { Controller, useForm } from 'react-hook-form';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { z } from 'zod';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import type { BodyMetricsRecord, ModuleStatus } from '@/core/store/seedData';
import { cn } from '@/lib/utils';
import { Tone } from '@/theme/tokens';

const BodyFormSchema = z.object({
  weightKgText: z.string(),
  waistCmText: z.string(),
  energyLevel: z.number().int().min(1).max(5).nullable(),
  bodyCondition: z.string(),
  notes: z.string(),
});

type BodyFormValues = z.infer<typeof BodyFormSchema>;

type BodyMetricsModalProps = {
  visible: boolean;
  localDate: string;
  isReadOnly: boolean;
  initialData: BodyMetricsRecord | undefined;
  onClose: () => void;
  onSave: (
    payload: {
      weightKg: number | null;
      waistCm: number | null;
      energyLevel: number | null;
      bodyCondition: string | null;
      notes: string | null;
    },
    status: Exclude<ModuleStatus, 'empty'>
  ) => void;
};

function parseNullableDecimal(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const parsed = Number(trimmed.replace(',', '.'));
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : Number.NaN;
}

function BodyMetricsContent({
  localDate,
  isReadOnly,
  initialData,
  onClose,
  onSave,
}: Omit<BodyMetricsModalProps, 'visible'>) {
  const insets = useSafeAreaInsets();
  const {
    control,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<BodyFormValues>({
    resolver: zodResolver(BodyFormSchema),
    defaultValues: {
      weightKgText:
        initialData?.weightKg !== null && initialData?.weightKg !== undefined
          ? String(initialData.weightKg)
          : '',
      waistCmText:
        initialData?.waistCm !== null && initialData?.waistCm !== undefined
          ? String(initialData.waistCm)
          : '',
      energyLevel: initialData?.energyLevel ?? null,
      bodyCondition: initialData?.bodyCondition ?? '',
      notes: initialData?.notes ?? '',
    },
  });

  const submitWithStatus = (status: Exclude<ModuleStatus, 'empty'>) =>
    handleSubmit((values) => {
      const weightKg = parseNullableDecimal(values.weightKgText);
      if (Number.isNaN(weightKg) || (weightKg !== null && (weightKg < 20 || weightKg > 350))) {
        setError('weightKgText', { message: 'Berat harus antara 20-350 kg atau kosong.' });
        return;
      }

      const waistCm = parseNullableDecimal(values.waistCmText);
      if (Number.isNaN(waistCm) || (waistCm !== null && (waistCm < 30 || waistCm > 250))) {
        setError('waistCmText', { message: 'Lingkar perut harus antara 30-250 cm atau kosong.' });
        return;
      }

      onSave(
        {
          weightKg,
          waistCm,
          energyLevel: values.energyLevel,
          bodyCondition: values.bodyCondition.trim() || null,
          notes: values.notes.trim() || null,
        },
        status
      );
    });

  return (
    <View className="flex-1 justify-end bg-black/75">
      <View
        style={{ paddingBottom: Math.max(insets.bottom, 20), maxHeight: '90%' }}
        className="rounded-t-3xl border-t border-border bg-background px-4 pt-4">
        <View className="flex-row items-center justify-between gap-2">
          <View className="flex-1">
            <Text className="text-2xs font-semibold uppercase tracking-[1.2px] text-primary-light">
              BODY METRICS · {localDate}
            </Text>
            <Text className="mt-0.5 text-xl font-bold text-foreground">Kondisi tubuh</Text>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Tutup form body metrics"
            onPress={onClose}
            className="h-11 w-11 items-center justify-center rounded-full border border-border bg-card">
            <X size={18} color={Tone.foreground} strokeWidth={2} />
          </Pressable>
        </View>

        {isReadOnly ? (
          <View className="mt-3 flex-row items-center gap-2 rounded-xl border border-border bg-secondary/50 px-3 py-2.5">
            <Lock size={15} color={Tone.mutedForeground} strokeWidth={2} />
            <Text className="flex-1 text-xs text-muted-foreground">
              Mode Read-Only aktif (tanggal di luar jendela 7 hari terakhir).
            </Text>
          </View>
        ) : null}

        <ScrollView showsVerticalScrollIndicator={false} className="mt-4">
          <View className="flex-row gap-3">
            <View className="flex-1">
              <Text className="mb-1.5 text-xs font-semibold text-muted-foreground">
                Berat badan (kg)
              </Text>
              <Controller
                control={control}
                name="weightKgText"
                render={({ field: { value, onChange } }) => (
                  <Input
                    editable={!isReadOnly}
                    value={value}
                    onChangeText={onChange}
                    keyboardType="decimal-pad"
                    placeholder="Kosong (NULL)"
                    accessibilityLabel="Berat badan dalam kg"
                  />
                )}
              />
              {errors.weightKgText ? (
                <Text className="mt-1 text-2xs text-red-400">{errors.weightKgText.message}</Text>
              ) : null}
            </View>

            <View className="flex-1">
              <Text className="mb-1.5 text-xs font-semibold text-muted-foreground">
                Lingkar perut (cm)
              </Text>
              <Controller
                control={control}
                name="waistCmText"
                render={({ field: { value, onChange } }) => (
                  <Input
                    editable={!isReadOnly}
                    value={value}
                    onChangeText={onChange}
                    keyboardType="decimal-pad"
                    placeholder="Kosong (NULL)"
                    accessibilityLabel="Lingkar perut dalam cm"
                  />
                )}
              />
              {errors.waistCmText ? (
                <Text className="mt-1 text-2xs text-red-400">{errors.waistCmText.message}</Text>
              ) : null}
            </View>
          </View>

          <View className="mt-4">
            <Text className="mb-1.5 text-xs font-semibold text-muted-foreground">
              Level energi (1-5)
            </Text>
            <Controller
              control={control}
              name="energyLevel"
              render={({ field: { value, onChange } }) => (
                <View className="flex-row gap-2">
                  {[1, 2, 3, 4, 5].map((score) => {
                    const active = value === score;
                    return (
                      <Pressable
                        key={score}
                        disabled={isReadOnly}
                        accessibilityRole="button"
                        accessibilityState={{ selected: active }}
                        accessibilityLabel={`Energi ${score}`}
                        onPress={() => onChange(active ? null : score)}
                        className={cn(
                          'min-h-[44px] flex-1 items-center justify-center rounded-xl border',
                          active ? 'border-primary bg-primary' : 'border-border bg-card'
                        )}>
                        <Text
                          className={cn(
                            'text-sm font-bold',
                            active ? 'text-primary-foreground' : 'text-foreground'
                          )}>
                          {score}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              )}
            />
          </View>

          <View className="mt-4">
            <Text className="mb-1.5 text-xs font-semibold text-muted-foreground">
              Kondisi tubuh (opsional)
            </Text>
            <Controller
              control={control}
              name="bodyCondition"
              render={({ field: { value, onChange } }) => (
                <Input
                  editable={!isReadOnly}
                  value={value}
                  onChangeText={onChange}
                  placeholder="Mis. Segar, pegal ringan, kurang fit"
                  accessibilityLabel="Kondisi tubuh"
                />
              )}
            />
          </View>

          <View className="mt-4 pb-4">
            <Text className="mb-1.5 text-xs font-semibold text-muted-foreground">
              Catatan (opsional)
            </Text>
            <Controller
              control={control}
              name="notes"
              render={({ field: { value, onChange } }) => (
                <Input
                  editable={!isReadOnly}
                  value={value}
                  onChangeText={onChange}
                  placeholder="Catatan tambahan"
                  accessibilityLabel="Catatan body metrics"
                />
              )}
            />
          </View>
        </ScrollView>

        {!isReadOnly ? (
          <View className="mt-2 flex-row gap-3">
            <Button
              variant="outline"
              size="lg"
              label="Simpan Draft"
              className="flex-1 rounded-xl"
              onPress={() => void submitWithStatus('draft')()}
            />
            <Button
              size="lg"
              label="Simpan Selesai"
              className="flex-1 rounded-xl"
              onPress={() => void submitWithStatus('completed')()}
            />
          </View>
        ) : (
          <Button size="lg" label="Tutup" className="mt-2 rounded-xl" onPress={onClose} />
        )}
      </View>
    </View>
  );
}

export function BodyMetricsModal({ visible, ...rest }: BodyMetricsModalProps) {
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={rest.onClose}>
      {visible ? <BodyMetricsContent key={rest.localDate} {...rest} /> : null}
    </Modal>
  );
}
