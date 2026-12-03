import { router } from 'expo-router';
import { Dumbbell, Moon } from 'lucide-react-native';
import { Text, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Tone } from '@/theme/tokens';

export type ScheduleCardSummary = {
  split: string;
  focus: string;
  exerciseCount: number;
  location: string;
  dayType: 'workout' | 'rest';
  status: 'planned' | 'completed' | 'skipped' | 'rescheduled';
};

export function ScheduleCard({ schedule }: { schedule: ScheduleCardSummary }) {
  const statusLabel =
    schedule.status === 'completed'
      ? 'Selesai'
      : schedule.status === 'skipped'
        ? 'Dilewati'
        : schedule.status === 'rescheduled'
          ? 'Dijadwal ulang'
          : 'Direncanakan';

  return (
    <Card className="mt-4 p-4">
      <View className="flex-row items-start justify-between gap-3">
        <View className="flex-1">
          <Text className="text-2xs font-semibold uppercase tracking-[1.5px] text-primary-light">
            Jadwal hari ini · {statusLabel}
          </Text>
          <Text className="mt-1.5 text-lg font-semibold text-foreground">
            {schedule.dayType === 'rest' ? 'Rest Day' : schedule.split}{' '}
            <Text className="font-normal text-muted-foreground">· {schedule.focus}</Text>
          </Text>
          <View className="mt-2 flex-row items-center gap-1.5">
            {schedule.dayType === 'rest' ? (
              <Moon size={15} color={Tone.recovery} strokeWidth={2} />
            ) : (
              <Dumbbell size={15} color={Tone.mutedForeground} strokeWidth={2} />
            )}
            <Text className="text-xs text-muted-foreground">
              {schedule.dayType === 'rest'
                ? 'Fokus pemulihan & tidur cukup'
                : `${schedule.exerciseCount} gerakan · ${schedule.location}`}
            </Text>
          </View>
        </View>
        <Button
          size="sm"
          label={schedule.status === 'completed' ? 'Lihat' : 'Mulai'}
          className="rounded-full px-4"
          onPress={() => router.push('/workout')}
        />
      </View>
    </Card>
  );
}
