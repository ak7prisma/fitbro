import { ChevronLeft, ChevronRight, X } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { Modal, Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type {
  DailyModuleRecord,
  WeekdayKey,
  WeeklyScheduleSlot,
  WorkoutScheduleRecord,
} from '@/core/store/seedData';
import {
  getMonthCalendarGrid,
  getMonthTitleIndonesian,
  parseLocalDate,
} from '@/core/utils/date';
import { resolveScheduleForDate } from '@/features/workout/services/weeklySchedule';
import { cn } from '@/lib/utils';
import { Tone } from '@/theme/tokens';

type ConsistencyCalendarModalProps = {
  visible: boolean;
  selectedDate: string;
  todayDate: string;
  dailyModules: Record<string, DailyModuleRecord>;
  workoutSchedules: Record<string, WorkoutScheduleRecord>;
  weeklyTemplate?: Partial<Record<WeekdayKey, WeeklyScheduleSlot>>;
  onSelectDate: (localDate: string) => void;
  onClose: () => void;
};

const WEEKDAYS = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];

export function ConsistencyCalendarModal({
  visible,
  selectedDate,
  todayDate,
  dailyModules,
  workoutSchedules,
  weeklyTemplate,
  onSelectDate,
  onClose,
}: ConsistencyCalendarModalProps) {
  const insets = useSafeAreaInsets();
  const initialDate = parseLocalDate(selectedDate);
  const [year, setYear] = useState(initialDate.getFullYear());
  const [monthIndex, setMonthIndex] = useState(initialDate.getMonth());

  const cells = useMemo(() => getMonthCalendarGrid(year, monthIndex), [monthIndex, year]);

  const shiftMonth = (delta: number) => {
    const next = new Date(year, monthIndex + delta, 1, 12, 0, 0, 0);
    setYear(next.getFullYear());
    setMonthIndex(next.getMonth());
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View className="flex-1 justify-end bg-black/75">
        <View
          style={{ paddingBottom: Math.max(insets.bottom, 20) }}
          className="rounded-t-3xl border-t border-border bg-background px-4 pt-4">
          <View className="flex-row items-center justify-between">
            <Text className="text-xl font-bold text-foreground">Kalender Konsistensi</Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Tutup kalender konsistensi"
              onPress={onClose}
              className="h-11 w-11 items-center justify-center rounded-full border border-border bg-card">
              <X size={18} color={Tone.foreground} strokeWidth={2} />
            </Pressable>
          </View>

          <View className="mt-4 flex-row items-center justify-between">
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Bulan sebelumnya"
              onPress={() => shiftMonth(-1)}
              className="h-10 w-10 items-center justify-center rounded-xl border border-border bg-card">
              <ChevronLeft size={18} color={Tone.foreground} strokeWidth={2} />
            </Pressable>
            <Text className="text-sm font-semibold text-foreground">
              {getMonthTitleIndonesian(year, monthIndex)}
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Bulan berikutnya"
              onPress={() => shiftMonth(1)}
              className="h-10 w-10 items-center justify-center rounded-xl border border-border bg-card">
              <ChevronRight size={18} color={Tone.foreground} strokeWidth={2} />
            </Pressable>
          </View>

          <View className="mt-3 flex-row">
            {WEEKDAYS.map((day) => (
              <View key={day} className="flex-1 items-center py-1">
                <Text className="text-2xs font-medium text-muted-foreground">{day}</Text>
              </View>
            ))}
          </View>

          <View className="mt-1 flex-row flex-wrap">
            {cells.map((dateStr, idx) => {
              if (!dateStr) {
                return <View key={`blank-${idx}`} className="h-12 w-[14.28%]" />;
              }
              const dayNum = Number(dateStr.slice(8, 10));
              const mod = dailyModules[dateStr];
              const sch = resolveScheduleForDate(dateStr, workoutSchedules, weeklyTemplate);
              const isSelected = dateStr === selectedDate;
              const isToday = dateStr === todayDate;

              const completedModules = mod
                ? [
                    mod.bodyStatus,
                    mod.nutritionStatus,
                    mod.gymStatus,
                    mod.postureStatus,
                    mod.recoveryStatus,
                  ].filter((s) => s === 'completed').length
                : 0;
              const hasAnyDraft = mod
                ? [
                    mod.bodyStatus,
                    mod.nutritionStatus,
                    mod.gymStatus,
                    mod.postureStatus,
                    mod.recoveryStatus,
                  ].some((s) => s === 'draft')
                : false;

              return (
                <Pressable
                  key={dateStr}
                  accessibilityRole="button"
                  accessibilityLabel={`Tanggal ${dateStr}`}
                  onPress={() => {
                    onSelectDate(dateStr);
                    onClose();
                  }}
                  className="h-12 w-[14.28%] items-center justify-center p-0.5">
                  <View
                    className={cn(
                      'h-10 w-10 items-center justify-center rounded-xl border',
                      isSelected
                        ? 'border-primary bg-primary'
                        : isToday
                          ? 'border-primary/60 bg-primary-soft'
                          : 'border-transparent bg-card/70'
                    )}>
                    <Text
                      className={cn(
                        'text-xs font-semibold',
                        isSelected ? 'text-primary-foreground' : 'text-foreground'
                      )}>
                      {dayNum}
                    </Text>
                    <View className="mt-0.5 flex-row gap-0.5">
                      {completedModules >= 3 ? (
                        <View className="h-1.5 w-1.5 rounded-full bg-workout" />
                      ) : hasAnyDraft || completedModules > 0 ? (
                        <View className="h-1.5 w-1.5 rounded-full bg-calorie" />
                      ) : null}
                      {sch?.dayType === 'workout' && sch.status === 'completed' ? (
                        <View className="h-1.5 w-1.5 rounded-full bg-primary-light" />
                      ) : null}
                    </View>
                  </View>
                </Pressable>
              );
            })}
          </View>

          <View className="mt-3 flex-row justify-center gap-4">
            <View className="flex-row items-center gap-1.5">
              <View className="h-2 w-2 rounded-full bg-workout" />
              <Text className="text-2xs text-muted-foreground">Log lengkap</Text>
            </View>
            <View className="flex-row items-center gap-1.5">
              <View className="h-2 w-2 rounded-full bg-calorie" />
              <Text className="text-2xs text-muted-foreground">Draft / parsial</Text>
            </View>
            <View className="flex-row items-center gap-1.5">
              <View className="h-2 w-2 rounded-full bg-primary-light" />
              <Text className="text-2xs text-muted-foreground">Sesi gym</Text>
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
}
