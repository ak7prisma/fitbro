import { Switch, Text, View } from 'react-native';

import { BottomSheetModal } from '@/components/ui/bottom-sheet-modal';
import { Button } from '@/components/ui/button';
import { SegmentedControl } from '@/components/ui/segmented';
import { Tone } from '@/theme/tokens';

import type { NotificationPreferences, WeekStartDay, WeightUnit } from '../settings.types';

const NOTIFICATION_ROWS: {
  key: keyof NotificationPreferences;
  title: string;
  description: string;
}[] = [
  {
    key: 'workoutReminder',
    title: 'Pengingat jadwal gym',
    description: 'Notifikasi sebelum sesi latihan terjadwal dimulai',
  },
  {
    key: 'dailyLogReminder',
    title: 'Pengingat log harian',
    description: 'Pengingat malam untuk melengkapi nutrisi dan recovery',
  },
  {
    key: 'weeklyEvalReminder',
    title: 'Evaluasi mingguan',
    description: 'Ringkasan 7 hari Senin sampai Minggu siap ditinjau',
  },
];

export function UnitsModal({
  visible,
  weightUnit,
  weekStart,
  onClose,
  onChangeWeightUnit,
  onChangeWeekStart,
}: {
  visible: boolean;
  weightUnit: WeightUnit;
  weekStart: WeekStartDay;
  onClose: () => void;
  onChangeWeightUnit: (next: WeightUnit) => void;
  onChangeWeekStart: (next: WeekStartDay) => void;
}) {
  return (
    <BottomSheetModal
      visible={visible}
      onClose={onClose}
      title="Satuan & awal minggu"
      closeAccessibilityLabel="Tutup pengaturan satuan">
      <Text className="mt-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        Satuan beban & berat badan
      </Text>
      <SegmentedControl
        options={[
          { value: 'kg', label: 'Kilogram (kg)' },
          { value: 'lb', label: 'Pound (lb)' },
        ]}
        value={weightUnit}
        onChange={(value) => onChangeWeightUnit(value as WeightUnit)}
        className="mt-2"
        accessibilityLabel="Pilih satuan berat"
      />

      <Text className="mt-4 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        Hari pertama minggu analitik
      </Text>
      <SegmentedControl
        options={[
          { value: 'Senin', label: 'Senin' },
          { value: 'Minggu', label: 'Minggu' },
        ]}
        value={weekStart}
        onChange={(value) => onChangeWeekStart(value as WeekStartDay)}
        className="mt-2"
        accessibilityLabel="Pilih awal minggu"
      />

      <Button size="lg" label="Selesai" className="mt-5 rounded-xl" onPress={onClose} />
    </BottomSheetModal>
  );
}

export function NotificationsModal({
  visible,
  prefs,
  onClose,
  onToggle,
}: {
  visible: boolean;
  prefs: NotificationPreferences;
  onClose: () => void;
  onToggle: (key: keyof NotificationPreferences) => void;
}) {
  return (
    <BottomSheetModal
      visible={visible}
      onClose={onClose}
      title="Notifikasi"
      closeAccessibilityLabel="Tutup pengaturan notifikasi">
      <View className="mt-3 gap-3">
        {NOTIFICATION_ROWS.map((row) => (
          <View
            key={row.key}
            className="flex-row items-center justify-between gap-3 rounded-xl border border-border bg-card p-3.5">
            <View className="flex-1">
              <Text className="text-sm font-semibold text-foreground">{row.title}</Text>
              <Text className="mt-0.5 text-xs text-muted-foreground">{row.description}</Text>
            </View>
            <Switch
              accessibilityLabel={row.title}
              value={prefs[row.key]}
              onValueChange={() => onToggle(row.key)}
              trackColor={{ false: Tone.border, true: Tone.primary }}
              thumbColor={Tone.white}
            />
          </View>
        ))}
      </View>

      <Button size="lg" label="Simpan" className="mt-5 rounded-xl" onPress={onClose} />
    </BottomSheetModal>
  );
}
