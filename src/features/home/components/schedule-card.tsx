import { router } from 'expo-router';
import { Dumbbell } from 'lucide-react-native';
import { Text, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Tone } from '@/theme/tokens';

import type { HomeSample } from '../home.sample';

export function ScheduleCard({ schedule }: { schedule: HomeSample['schedule'] }) {
  return (
    <Card className="mt-5 p-4">
      <View className="flex-row items-start justify-between gap-3">
        <View className="flex-1">
          <Text className="text-2xs font-semibold uppercase tracking-[1.5px] text-primary-light">
            Jadwal hari ini
          </Text>
          <Text className="mt-1.5 text-lg font-semibold text-foreground">
            {schedule.split}{' '}
            <Text className="font-normal text-muted-foreground">· {schedule.focus}</Text>
          </Text>
          <View className="mt-2 flex-row items-center gap-1.5">
            <Dumbbell size={15} color={Tone.mutedForeground} strokeWidth={2} />
            <Text className="text-xs text-muted-foreground">
              {schedule.exerciseCount} gerakan · {schedule.location}
            </Text>
          </View>
        </View>
        <Button
          size="sm"
          label="Mulai"
          className="rounded-full px-4"
          onPress={() => router.push('/workout')}
        />
      </View>
    </Card>
  );
}
