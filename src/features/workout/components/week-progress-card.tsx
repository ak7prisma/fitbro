import { Check, Moon, X } from 'lucide-react-native';
import { Pressable, Text, View } from 'react-native';

import { Card } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { cn } from '@/lib/utils';
import { Tone } from '@/theme/tokens';

import type { WorkoutDayPlan } from '../workout.sample';

type WeekProgressCardProps = {
  days: WorkoutDayPlan[];
  selectedDayId: string;
  onSelectDay: (dayId: string) => void;
};

function DayStatusGlyph({ day, isSelected }: { day: WorkoutDayPlan; isSelected: boolean }) {
  if (isSelected) {
    if (day.status === 'completed') {
      return <Check size={13} color={Tone.white} strokeWidth={2.5} />;
    }
    if (day.dayType === 'rest') {
      return <Moon size={13} color={Tone.white} strokeWidth={2} />;
    }
    return <View className="h-1.5 w-1.5 rounded-full bg-white" />;
  }

  if (day.status === 'completed') {
    return <Check size={13} color={Tone.foreground} strokeWidth={2.5} />;
  }

  if (day.dayType === 'rest') {
    return <Moon size={13} color={Tone.mutedForeground} strokeWidth={2} />;
  }

  if (day.status === 'skipped') {
    return <X size={13} color={Tone.mutedForeground} strokeWidth={2} />;
  }

  return <View className="h-2.5 w-2.5 rounded-full border-2 border-foreground" />;
}

export function WeekProgressCard({ days, selectedDayId, onSelectDay }: WeekProgressCardProps) {
  const workoutDays = days.filter((day) => day.dayType === 'workout');
  const completedCount = workoutDays.filter((day) => day.status === 'completed').length;
  const totalSessions = workoutDays.length;
  const progressValue = totalSessions > 0 ? (completedCount / totalSessions) * 100 : 0;

  return (
    <Card className="mt-4 p-4">
      <View className="flex-row items-center justify-between">
        <Text className="text-base font-semibold text-foreground">Minggu ini</Text>
        <View className="rounded-full bg-secondary px-3 py-1">
          <Text className="text-xs font-semibold text-foreground">
            {completedCount} / {totalSessions} sesi
          </Text>
        </View>
      </View>

      <Progress value={progressValue} className="mt-3 h-2" indicatorClassName="bg-primary" />

      <View className="mt-4 flex-row justify-between gap-1.5">
        {days.map((day) => {
          const isSelected = day.id === selectedDayId;
          const isRest = day.dayType === 'rest';
          const isCompleted = day.status === 'completed';

          return (
            <Pressable
              key={day.id}
              accessibilityRole="button"
              accessibilityState={{ selected: isSelected }}
              accessibilityLabel={`${day.dayShort} ${day.dayNumber}, ${day.splitName}`}
              onPress={() => onSelectDay(day.id)}
              className="flex-1 items-center active:opacity-80">
              <View
                className={cn(
                  'min-h-[76px] w-full items-center justify-between rounded-full border py-2.5',
                  isSelected
                    ? 'border-primary bg-primary'
                    : isRest
                      ? 'border-dashed border-border bg-transparent'
                      : isCompleted
                        ? 'border-primary/40 bg-primary/10'
                        : 'border-border bg-secondary/35'
                )}>
                <Text
                  className={cn(
                    'text-2xs font-medium',
                    isSelected ? 'text-white/90' : 'text-muted-foreground'
                  )}>
                  {day.dayShort}
                </Text>
                <Text
                  className={cn(
                    'text-sm font-bold',
                    isSelected
                      ? 'text-white'
                      : isRest
                        ? 'text-muted-foreground'
                        : 'text-foreground'
                  )}>
                  {day.dayNumber}
                </Text>
                <View className="h-4 items-center justify-center">
                  <DayStatusGlyph day={day} isSelected={isSelected} />
                </View>
              </View>
              <Text
                numberOfLines={1}
                className={cn(
                  'mt-1.5 text-2xs',
                  isSelected ? 'font-semibold text-foreground' : 'font-normal text-muted-foreground'
                )}>
                {day.splitName}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </Card>
  );
}
