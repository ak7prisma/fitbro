import {
  Ban,
  CalendarClock,
  CheckCircle2,
  Dumbbell,
  Lock,
  Moon,
  RotateCcw,
  XCircle,
} from 'lucide-react-native';
import { Fragment, useState } from 'react';
import { Text, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ConfirmModal } from '@/components/ui/confirm-modal';
import { Separator } from '@/components/ui/separator';
import { formatDecimal, formatThousands, formatWeight } from '@/core/utils/format';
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
      return `${prefix} · HASIL LATIHAN`;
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
  const [pendingAction, setPendingAction] = useState<'skip' | 'reschedule' | null>(null);
  const eyebrow = getEyebrowLabel(day);
  const canStartToday = Boolean(day.isToday);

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
          label="Ubah jadwal"
          className="mt-4 rounded-xl"
          onPress={onOpenScheduleManager}
        />
      </Card>
    );
  }

  if (day.status === 'completed') {
    const summary = day.resultSummary;
    const results = summary?.exerciseResults ?? [];

    return (
      <Card className="mt-4 border-workout/35 p-4">
        <View className="flex-row items-center justify-between gap-2">
          <Text className="text-2xs font-semibold uppercase tracking-[1.2px] text-workout">
            {eyebrow}
          </Text>
          <View className="flex-row items-center gap-1 rounded-full bg-workout/15 px-2.5 py-1">
            <CheckCircle2 size={13} color={Tone.workout} strokeWidth={2.2} />
            <Text className="text-2xs font-semibold text-workout">Selesai</Text>
          </View>
        </View>

        <Text className="mt-1 text-2xl font-bold tracking-tight text-foreground">
          {day.splitName || 'Sesi Latihan'}
        </Text>

        <View className="mt-3 flex-row gap-2">
          <View className="flex-1 rounded-xl border border-border bg-background/60 p-2.5">
            <Text className="text-[10px] font-semibold uppercase text-muted-foreground">
              Set selesai
            </Text>
            <Text className="mt-0.5 text-base font-bold text-foreground">
              {summary?.totalWorkingSets ?? 0} set
            </Text>
          </View>
          <View className="flex-1 rounded-xl border border-border bg-background/60 p-2.5">
            <Text className="text-[10px] font-semibold uppercase text-muted-foreground">
              Total volume
            </Text>
            <Text className="mt-0.5 text-base font-bold text-foreground">
              {formatThousands(summary?.totalTonnageKg ?? 0)} kg
            </Text>
          </View>
          <View className="flex-1 rounded-xl border border-border bg-background/60 p-2.5">
            <Text className="text-[10px] font-semibold uppercase text-muted-foreground">
              Gerakan
            </Text>
            <Text className="mt-0.5 text-base font-bold text-foreground">
              {results.length}
            </Text>
          </View>
        </View>

        {results.length === 0 ? (
          <Text className="mt-3 text-xs text-muted-foreground">
            Sesi ditandai selesai tanpa set tercatat.
          </Text>
        ) : (
          <View className="mt-4">
            {results.map((item, idx) => (
              <Fragment key={item.exerciseId}>
                {idx > 0 ? <Separator className="my-2.5 bg-border/80" /> : null}
                <View className="flex-row items-center justify-between gap-3">
                  <View className="flex-1">
                    <Text className="text-sm font-semibold text-foreground">
                      {item.exerciseName}
                    </Text>
                    <Text className="mt-0.5 text-xs text-muted-foreground">
                      {item.workingSets} set kerja
                      {item.warmupSets > 0 ? ` · ${item.warmupSets} warmup` : ''}
                      {item.tonnageKg > 0 ? ` · Vol ${formatThousands(item.tonnageKg)} kg` : ''}
                    </Text>
                  </View>
                  <Text className="text-xs font-semibold text-workout">
                    {item.bestWeightKg !== null && item.bestReps !== null
                      ? `${formatWeight(item.bestWeightKg)} kg × ${item.bestReps}`
                      : item.bestReps !== null
                        ? `${item.bestReps} reps`
                        : 'Tercatat'}
                    {item.bestRpe !== null ? ` · RPE ${formatRpe(item.bestRpe)}` : ''}
                  </Text>
                </View>
              </Fragment>
            ))}
          </View>
        )}
      </Card>
    );
  }

  if (day.status === 'missed') {
    return (
      <Card className="mt-4 border-red-500/35 p-4">
        <Text className="text-2xs font-semibold uppercase tracking-[1.2px] text-red-400">
          {eyebrow}
        </Text>
        <View className="mt-2.5 flex-row items-center gap-3">
          <View className="h-11 w-11 items-center justify-center rounded-full bg-destructive/20">
            <XCircle size={20} color={Tone.dangerBright} strokeWidth={2} />
          </View>
          <View className="flex-1">
            <Text className="text-lg font-bold text-foreground">
              {day.splitName || 'Latihan'} tidak dijalankan
            </Text>
            <Text className="mt-0.5 text-xs text-muted-foreground">
              Hasil hari ini: 0 set tercatat (bolos latihan).
            </Text>
          </View>
        </View>
      </Card>
    );
  }

  if (day.status === 'skipped' || day.status === 'rescheduled') {
    const isRescheduled = day.status === 'rescheduled';
    return (
      <Card className="mt-4 border-border p-4">
        <Text className="text-2xs font-semibold uppercase tracking-[1.2px] text-muted-foreground">
          {eyebrow}
        </Text>
        <View className="mt-2.5 flex-row items-center gap-3">
          <View className="h-11 w-11 items-center justify-center rounded-full bg-secondary">
            {isRescheduled ? (
              <CalendarClock size={19} color={Tone.primaryLight} strokeWidth={2} />
            ) : (
              <Ban size={19} color={Tone.mutedForeground} strokeWidth={2} />
            )}
          </View>
          <View className="flex-1">
            <Text className="text-lg font-bold text-foreground">
              {day.splitName || 'Sesi Latihan'}
            </Text>
            <Text className="mt-0.5 text-xs text-muted-foreground">
              {isRescheduled
                ? `Dijadwal ulang ke ${rescheduledToDate ?? 'hari berikutnya'} (0 set di hari ini).`
                : 'Sesi ditandai dilewati (0 set tercatat).'}
            </Text>
          </View>
        </View>

        <Button
          variant="secondary"
          size="default"
          className="mt-4 rounded-xl"
          onPress={() => onRestoreWorkout(day.id)}>
          <RotateCcw size={15} color={Tone.foreground} strokeWidth={2} />
          <Text className="text-sm font-semibold text-foreground">Pulihkan jadwal</Text>
        </Button>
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

      <View className="mt-5 gap-2.5">
        {!canStartToday ? (
          <View className="flex-row items-center gap-2 rounded-xl border border-border bg-secondary/40 px-3 py-2.5">
            <Lock size={14} color={Tone.mutedForeground} strokeWidth={2} />
            <Text className="flex-1 text-xs text-muted-foreground">
              Latihan baru bisa dimulai pada harinya ({day.dayShort} {day.dayNumber}).
            </Text>
          </View>
        ) : null}
        <View className="flex-row gap-3">
          <Button
            variant={canStartToday ? 'default' : 'secondary'}
            size="lg"
            disabled={!canStartToday}
            className="flex-1 rounded-xl"
            onPress={() => {
              if (canStartToday) {
                onStartWorkout(day);
              }
            }}>
            {!canStartToday ? <Lock size={15} color={Tone.mutedForeground} strokeWidth={2} /> : null}
            <Text
              className={
                canStartToday
                  ? 'text-base font-semibold text-primary-foreground'
                  : 'text-base font-semibold text-muted-foreground'
              }>
              {canStartToday ? 'Mulai Latihan' : 'Belum Harinya'}
            </Text>
          </Button>
          <Button
            variant="outline"
            size="lg"
            label="Lewati"
            className="rounded-xl bg-background/40 px-5"
            onPress={() => setPendingAction('skip')}
          />
        </View>
        <Button
          variant="ghost"
          size="sm"
          className="rounded-xl"
          onPress={() => setPendingAction('reschedule')}>
          <CalendarClock size={14} color={Tone.primaryLight} strokeWidth={2} />
          <Text className="text-xs font-semibold text-primary-light">
            Pindahkan ke besok (Reschedule)
          </Text>
        </Button>
      </View>

      <ConfirmModal
        visible={pendingAction !== null}
        variant={pendingAction === 'skip' ? 'destructive' : 'default'}
        title={pendingAction === 'skip' ? 'Lewati latihan hari ini?' : 'Pindahkan jadwal ke besok?'}
        description={
          pendingAction === 'skip'
            ? `Sesi ${day.splitName || 'Latihan'} hari ini akan ditandai sebagai dilewati / bolos.`
            : `Sesi ${day.splitName || 'Latihan'} akan dipindahkan ke besok.`
        }
        confirmLabel={pendingAction === 'skip' ? 'Ya, Lewati' : 'Ya, Pindahkan'}
        onCancel={() => setPendingAction(null)}
        onConfirm={() => {
          if (pendingAction === 'skip') {
            onSkipWorkout(day.id);
          } else {
            onRescheduleNextDay(day.id);
          }
          setPendingAction(null);
        }}
      />
    </Card>
  );
}
