import { Check, Moon } from 'lucide-react-native';
import { Pressable, Text, View } from 'react-native';

import { Card } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import { Tone } from '@/theme/tokens';

import type { WorkoutDayPlan } from '../workout.sample';

type WeekProgressCardProps = {
  days: WorkoutDayPlan[];
  selectedDayId: string;
  onSelectDay: (dayId: string) => void;
};

export function WeekProgressCard({ days, selectedDayId, onSelectDay }: WeekProgressCardProps) {
  const workoutDays = days.filter((day) => day.dayType === 'workout');
  const completedCount = workoutDays.filter((day) => day.status === 'completed').length;
  const totalSessions = workoutDays.length;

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

      <View className="mt-4 flex-row items-start justify-between">
        {days.map((day, index) => {
          const isSelected = day.id === selectedDayId;
          const isRest = day.dayType === 'rest';
          const isCompleted = day.status === 'completed';
          const prevCompleted = index > 0 && days[index - 1]?.status === 'completed';
          const showLeftLine = index > 0;
          const showRightLine = index < days.length - 1;

          return (
            <Pressable
              key={day.id}
              accessibilityRole="button"
              accessibilityState={{ selected: isSelected }}
              accessibilityLabel={`${day.dayShort} ${day.dayNumber}${
                day.splitName ? `, ${day.splitName}` : ''
              }`}
              onPress={() => onSelectDay(day.id)}
              className="flex-1 items-center active:opacity-80">
              <Text
                className={cn(
                  'mb-2 text-2xs font-medium',
                  isSelected ? 'font-semibold text-primary-light' : 'text-muted-foreground'
                )}>
                {day.dayShort}
              </Text>

              <View className="w-full flex-row items-center justify-center">
                <View className="flex-1 justify-center">
                  {showLeftLine ? (
                    <View
                      className={cn(
                        'h-[2px] w-full',
                        prevCompleted && (isCompleted || isSelected)
                          ? 'bg-primary'
                          : prevCompleted
                            ? 'bg-primary/60'
                            : 'bg-border'
                      )}
                    />
                  ) : null}
                </View>

                <View
                  className={cn(
                    'h-10 w-10 items-center justify-center rounded-full border',
                    isSelected
                      ? 'border-primary bg-primary'
                      : isCompleted
                        ? 'border-primary bg-primary/20'
                        : isRest
                          ? 'border-dashed border-border bg-transparent'
                          : 'border-border bg-secondary/40'
                  )}>
                  {isCompleted && !isSelected ? (
                    <Check size={15} color={Tone.primaryLight} strokeWidth={2.5} />
                  ) : isRest && !isSelected ? (
                    <Moon size={14} color={Tone.mutedForeground} strokeWidth={2} />
                  ) : (
                    <Text
                      className={cn(
                        'text-sm font-bold',
                        isSelected ? 'text-primary-foreground' : 'text-foreground'
                      )}>
                      {day.dayNumber}
                    </Text>
                  )}
                </View>

                <View className="flex-1 justify-center">
                  {showRightLine ? (
                    <View
                      className={cn(
                        'h-[2px] w-full',
                        isCompleted ? 'bg-primary' : 'bg-border'
                      )}
                    />
                  ) : null}
                </View>
              </View>

              <Text
                numberOfLines={1}
                className={cn(
                  'mt-2 text-2xs',
                  day.splitName
                    ? isSelected
                      ? 'font-semibold text-foreground'
                      : 'text-muted-foreground'
                    : 'text-muted-foreground/50'
                )}>
                {day.splitName || '-'}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </Card>
  );
}
