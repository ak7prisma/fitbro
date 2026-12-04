import { CalendarClock, CheckCircle2, Dumbbell, Moon, RotateCcw } from 'lucide-react-native';
import { Fragment } from 'react';
import { Text, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { formatDecimal } from '@/core/utils/format';
import { Tone } from '@/theme/tokens';

import type { WorkoutDayPlan } from '../workout.sample';

type TodayWorkoutCardProps = {
  day: WorkoutDayPlan;
  rescheduledToDate?: string | null;
  overloadHints?: Record<string, string>;
  onStartWorkout: (day: WorkoutDayPlan) => void;
  onSkipWorkout: (dayId: string) => void;
  onRestoreWorkout: (dayId: string) => void;
  onRescheduleNextDay: (dayId: string) => void;
  onOpenScheduleManager: () => void;
};

function getEyebrowLabel(day: WorkoutDayPlan): string {
  const prefix = day.isToday ? 'HARI INI' : `${day.dayShort.toUpperCase()} ${day.dayNumber}`;
  switch (day.status) {
    case 'completed':
      return `${prefix} · SELESAI`;
    case 'skipped':
      return `${prefix} · DILEWATI`;
    case 'missed':
      return `${prefix} · TIDAK LATIHAN (BOLOS)`;
    case 'rescheduled':
      return `${prefix} · DIJADWAL ULANG`;
    case 'rest':
      return `${prefix} · HARI ISTIRAHAT`;
    default:
      return `${prefix} · DIRENCANAKAN`;
  }
}

function formatRpe(value: number): string {
  return Number.isInteger(value) ? String(value) : formatDecimal(value, 1);
}

export function TodayWorkoutCard({
  day,
  rescheduledToDate,
  overloadHints,
  onStartWorkout,
  onSkipWorkout,
  onRestoreWorkout,
  onRescheduleNextDay,
  onOpenScheduleManager,
}: TodayWorkoutCardProps) {
  const eyebrow = getEyebrowLabel(day);

  if (day.dayType === 'rest') {
    return (
      <Card className="mt-4 border-primary/25 p-4">
        <Text className="text-2xs font-semibold uppercase tracking-[1.2px] text-primary-light">
          {eyebrow}
        </Text>
        <View className="mt-2 flex-row items-center gap-2.5">
          <View className="h-10 w-10 items-center justify-center rounded-full bg-recovery/15">
            <Moon size={18} color={Tone.recovery} strokeWidth={2} />
          </View>
          <View className="flex-1">
            <Text className="text-xl font-bold text-foreground">Rest Day</Text>
            <Text className="mt-0.5 text-xs text-muted-foreground">
              Fokus pemulihan otot, hidrasi, dan kualitas tidur.
            </Text>
          </View>
        </View>
        <Button
          variant="outline"
          size="default"
          label="Ubah jadwal hari ini"
          className="mt-4 rounded-xl"
          onPress={onOpenScheduleManager}
        />
      </Card>
    );
  }

  return (
    <Card className="mt-4 border-primary/25 p-4">
      <Text className="text-2xs font-semibold uppercase tracking-[1.2px] text-primary-light">
        {eyebrow}
      </Text>

      <Text className="mt-1 text-2xl font-bold tracking-tight text-foreground">
        {day.splitName || 'Belum dijadwalkan'}
      </Text>

      <View className="mt-2.5 flex-row flex-wrap gap-2">
        {day.muscleGroups.map((muscle) => (
          <View
            key={muscle}
            className="rounded-full border border-border bg-secondary/60 px-3 py-1">
            <Text className="text-xs font-medium text-secondary-foreground">{muscle}</Text>
          </View>
        ))}
      </View>

      {day.exercises.length === 0 ? (
        <View className="mt-4 items-center rounded-xl border border-dashed border-border px-4 py-5">
          <Dumbbell size={20} color={Tone.mutedForeground} strokeWidth={2} />
          <Text className="mt-2 text-sm font-medium text-foreground">Belum ada daftar gerakan</Text>
          <Text className="mt-1 text-center text-xs text-muted-foreground">
            Tambahkan gerakan target di pengatur jadwal sebelum memulai sesi.
          </Text>
          <Button
            variant="secondary"
            size="sm"
            label="Atur jadwal"
            className="mt-3 rounded-xl"
            onPress={onOpenScheduleManager}
          />
        </View>
      ) : (
        <View className="mt-4">
          {day.exercises.map((exercise, index) => {
            const hint = overloadHints?.[exercise.id];
            return (
              <Fragment key={exercise.id}>
                {index > 0 ? <Separator className="my-3 bg-border/80" /> : null}
                <View className="flex-row items-center justify-between gap-3 py-0.5">
                  <View className="flex-1">
                    <Text className="text-sm font-semibold text-foreground">{exercise.name}</Text>
                    <Text className="mt-0.5 text-xs text-muted-foreground">
                      {exercise.targetSets} × {exercise.repMin}-{exercise.repMax} · RPE{' '}
                      {formatRpe(exercise.targetRpe)}
                    </Text>
                    {hint ? (
                      <Text className="mt-0.5 text-2xs font-medium text-workout">{hint}</Text>
                    ) : null}
                  </View>
                  <Text className="text-xs font-medium text-muted-foreground">
                    {exercise.lastWeightKg !== null && exercise.lastReps !== null
                      ? `${formatRpe(exercise.lastWeightKg)} kg × ${exercise.lastReps}`
                      : 'Baru'}
                  </Text>
                </View>
              </Fragment>
            );
          })}
        </View>
      )}

      {day.status === 'completed' ? (
        <View className="mt-5 flex-row items-center gap-3">
          <View className="min-h-[48px] flex-1 flex-row items-center justify-center gap-2 rounded-xl border border-workout/30 bg-workout/10 px-4">
            <CheckCircle2 size={18} color={Tone.workout} strokeWidth={2} />
            <Text className="text-sm font-semibold text-workout">Sesi selesai dicatat</Text>
          </View>
          <Button
            variant="outline"
            size="lg"
            label="Ulangi"
            className="rounded-xl px-4"
            onPress={() => onStartWorkout(day)}
          />
        </View>
      ) : day.status === 'skipped' || day.status === 'rescheduled' ? (
        <View className="mt-5 flex-row items-center gap-3">
          <View className="min-h-[48px] flex-1 justify-center rounded-xl border border-border bg-secondary/40 px-4">
            <Text className="text-xs font-medium text-muted-foreground">
              {day.status === 'rescheduled'
                ? `Dipindah ke ${rescheduledToDate ?? 'hari berikutnya'}.`
                : 'Sesi ini ditandai dilewati.'}
            </Text>
          </View>
          <Button
            variant="secondary"
            size="lg"
            className="rounded-xl px-4"
            onPress={() => onRestoreWorkout(day.id)}>
            <RotateCcw size={15} color={Tone.foreground} strokeWidth={2} />
            <Text className="text-sm font-semibold text-foreground">Pulihkan</Text>
          </Button>
        </View>
      ) : (
        <View className="mt-5 gap-2.5">
          <View className="flex-row gap-3">
            <Button
              size="lg"
              label="Mulai Latihan"
              className="flex-1 rounded-xl"
              textClassName="text-base font-semibold"
              onPress={() => onStartWorkout(day)}
            />
            <Button
              variant="outline"
              size="lg"
              label="Lewati"
              className="rounded-xl bg-background/40 px-5"
              onPress={() => onSkipWorkout(day.id)}
            />
          </View>
          <Button
            variant="ghost"
            size="sm"
            className="rounded-xl"
            onPress={() => onRescheduleNextDay(day.id)}>
            <CalendarClock size={14} color={Tone.primaryLight} strokeWidth={2} />
            <Text className="text-xs font-semibold text-primary-light">
              Pindahkan ke besok (Reschedule)
            </Text>
          </Button>
        </View>
      )}
    </Card>
  );
}
