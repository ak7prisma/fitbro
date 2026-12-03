import { router } from 'expo-router';
import { CheckCircle2, Circle, Clock } from 'lucide-react-native';
import { Pressable, Text, View } from 'react-native';

import { Card } from '@/components/ui/card';
import type { DailyModuleRecord, ModuleStatus } from '@/core/store/seedData';
import { cn } from '@/lib/utils';
import { Tone } from '@/theme/tokens';

type ModuleStatusCardProps = {
  modules: DailyModuleRecord;
  weightLabel: string;
  onOpenBodyModal: () => void;
};

type ModuleItem = {
  key: 'body' | 'nutrition' | 'gym' | 'posture' | 'recovery';
  label: string;
  status: ModuleStatus;
  hint: string;
  onPress: () => void;
};

function StatusMeta({ status }: { status: ModuleStatus }) {
  if (status === 'completed') {
    return (
      <View className="flex-row items-center gap-1">
        <CheckCircle2 size={13} color={Tone.workout} strokeWidth={2} />
        <Text className="text-2xs font-semibold text-workout">Selesai</Text>
      </View>
    );
  }
  if (status === 'draft') {
    return (
      <View className="flex-row items-center gap-1">
        <Clock size={13} color={Tone.calorie} strokeWidth={2} />
        <Text className="text-2xs font-semibold text-calorie">Draft</Text>
      </View>
    );
  }
  return (
    <View className="flex-row items-center gap-1">
      <Circle size={13} color={Tone.mutedForeground} strokeWidth={2} />
      <Text className="text-2xs font-medium text-muted-foreground">Kosong</Text>
    </View>
  );
}

export function ModuleStatusCard({
  modules,
  weightLabel,
  onOpenBodyModal,
}: ModuleStatusCardProps) {
  const items: ModuleItem[] = [
    {
      key: 'body',
      label: 'Body',
      status: modules.bodyStatus,
      hint: weightLabel,
      onPress: onOpenBodyModal,
    },
    {
      key: 'nutrition',
      label: 'Nutrisi',
      status: modules.nutritionStatus,
      hint: 'Kalori & air',
      onPress: () => router.push('/nutrition'),
    },
    {
      key: 'gym',
      label: 'Gym',
      status: modules.gymStatus,
      hint: 'Set & RPE',
      onPress: () => router.push('/workout'),
    },
    {
      key: 'posture',
      label: 'Postur',
      status: modules.postureStatus,
      hint: 'Pagi / malam',
      onPress: () => router.push('/recovery'),
    },
    {
      key: 'recovery',
      label: 'Recovery',
      status: modules.recoveryStatus,
      hint: 'Tidur & energi',
      onPress: () => router.push('/recovery'),
    },
  ];

  const completedCount = items.filter((item) => item.status === 'completed').length;

  return (
    <Card className="mt-4 p-4">
      <View className="flex-row items-center justify-between">
        <Text className="text-sm font-semibold text-foreground">Status 5 modul</Text>
        <Text className="text-xs text-muted-foreground">{completedCount} / 5 selesai</Text>
      </View>

      <View className="mt-3 flex-row flex-wrap gap-2">
        {items.map((item) => (
          <Pressable
            key={item.key}
            accessibilityRole="button"
            accessibilityLabel={`Buka modul ${item.label}, status ${item.status}`}
            onPress={item.onPress}
            className={cn(
              'min-h-[56px] min-w-[30%] flex-1 justify-between rounded-xl border p-2.5 active:opacity-80',
              item.status === 'completed'
                ? 'border-workout/35 bg-workout/10'
                : item.status === 'draft'
                  ? 'border-calorie/35 bg-calorie/10'
                  : 'border-border bg-secondary/40'
            )}>
            <View className="flex-row items-center justify-between gap-1">
              <Text className="text-xs font-semibold text-foreground">{item.label}</Text>
            </View>
            <View className="mt-1.5 flex-row items-center justify-between gap-1">
              <StatusMeta status={item.status} />
            </View>
            <Text numberOfLines={1} className="mt-1 text-2xs text-muted-foreground">
              {item.hint}
            </Text>
          </Pressable>
        ))}
      </View>
    </Card>
  );
}
