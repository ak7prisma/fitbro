import { CircleDashed, Dumbbell, Moon } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { Card } from '@/components/ui/card';
import { formatDuration } from '@/core/utils/date';
import { cn } from '@/lib/utils';
import { Tone } from '@/theme/tokens';

import type { RecoveryDayEntry } from '../recovery.sample';

type SleepWeekCardProps = {
  days: RecoveryDayEntry[];
  weekRangeLabel: string;
};

const MAX_BAR_HEIGHT = 76;

function TrainingGlyph({ type }: { type: RecoveryDayEntry['trainingType'] }) {
  if (type === 'workout') {
    return <Dumbbell size={14} color={Tone.primaryLight} strokeWidth={2} />;
  }
  if (type === 'rest') {
    return <Moon size={14} color={Tone.mutedForeground} strokeWidth={2} />;
  }
  return <CircleDashed size={14} color={Tone.mutedForeground} strokeWidth={2} />;
}

export function SleepWeekCard({ days, weekRangeLabel }: SleepWeekCardProps) {
  const [focusedDayId, setFocusedDayId] = useState<string | null>(null);
  const maxSleep = Math.max(...days.map((d) => d.sleepMinutes ?? 0), 500);
  const focusedDay = days.find((d) => d.id === focusedDayId) ?? null;

  return (
    <Card className="mt-4 p-4">
      <View className="flex-row items-center justify-between">
        <Text className="text-base font-semibold text-foreground">7 hari terakhir</Text>
        <Text className="text-xs font-medium text-muted-foreground">{weekRangeLabel}</Text>
      </View>

      <View className="mt-4 flex-row items-end justify-between gap-2">
        {days.map((day) => {
          const hasSleep = day.sleepMinutes !== null;
          const belowTarget =
            hasSleep && day.sleepMinutes !== null && day.sleepMinutes < day.sleepTargetMinutes - 50;
          const barHeight = hasSleep
            ? Math.max(18, Math.round(((day.sleepMinutes ?? 0) / maxSleep) * MAX_BAR_HEIGHT))
            : 24;
          const isFocused = day.id === focusedDayId;

          return (
            <Pressable
              key={day.id}
              accessibilityRole="button"
              accessibilityLabel={`${day.dateLabel}: ${
                day.sleepMinutes !== null ? formatDuration(day.sleepMinutes) : 'Belum diisi'
              }`}
              onPress={() => setFocusedDayId((prev) => (prev === day.id ? null : day.id))}
              className="flex-1 items-center active:opacity-80">
              <View style={{ height: MAX_BAR_HEIGHT }} className="w-full justify-end">
                {hasSleep ? (
                  <View
                    style={{ height: barHeight }}
                    className={cn(
                      'w-full rounded-lg',
                      belowTarget ? 'bg-primary-strong/75' : 'bg-primary-light',
                      isFocused && 'border border-white/70'
                    )}
                  />
                ) : (
                  <View
                    style={{ height: barHeight }}
                    className={cn(
                      'w-full rounded-lg border border-dashed border-border bg-transparent',
                      isFocused && 'border-primary-light'
                    )}
                  />
                )}
              </View>
              <Text
                className={cn(
                  'mt-2 text-xs',
                  day.isToday
                    ? 'font-semibold text-primary-light'
                    : isFocused
                      ? 'font-semibold text-foreground'
                      : 'text-muted-foreground'
                )}>
                {day.dayShort}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {focusedDay ? (
        <View className="mt-2.5 rounded-xl border border-border bg-secondary/45 px-3 py-2">
          <Text className="text-xs font-medium text-foreground">
            {focusedDay.dateLabel}:{' '}
            {focusedDay.sleepMinutes !== null
              ? `Tidur ${formatDuration(focusedDay.sleepMinutes)}`
              : 'Belum diisi'}
            {focusedDay.energy !== null ? ` · Energi ${focusedDay.energy}/5` : ''}
            {focusedDay.fatigue !== null ? ` · Kelelahan ${focusedDay.fatigue}/5` : ''}
          </Text>
        </View>
      ) : null}

      <Text className="mt-3 text-xs leading-4 text-muted-foreground">
        Tinggi bar = durasi tidur. Bar gelap = di bawah target. Garis putus = belum diisi.
      </Text>

      <View className="mt-3.5 flex-row items-center gap-2">
        <Text className="w-12 text-xs text-muted-foreground">Latihan</Text>
        <View className="flex-1 flex-row justify-between">
          {days.map((day) => (
            <View key={`train-${day.id}`} className="flex-1 items-center">
              <TrainingGlyph type={day.trainingType} />
            </View>
          ))}
        </View>
      </View>
    </Card>
  );
}
