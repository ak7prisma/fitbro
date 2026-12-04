import { Check, Moon, X } from 'lucide-react-native';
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
  const workoutDays = days.filter((day) => day.dayType === 'workout' && day.splitName.length > 0);
  const completedCount = workoutDays.filter((day) => day.status === 'completed').length;
  const missedCount = workoutDays.filter((day) => day.status === 'missed').length;
  const totalSessions = workoutDays.length;
  const todayIndex = days.findIndex((day) => day.isToday);

  return (
    <Card className="mt-4 p-4">
      <View className="flex-row items-center justify-between gap-2">
        <Text className="text-base font-semibold text-foreground">Minggu ini</Text>
        <View className="flex-row items-center gap-1.5">
          {missedCount > 0 ? (
            <View className="rounded-full bg-destructive/20 px-2.5 py-1">
              <Text className="text-2xs font-semibold text-red-400">
                {missedCount} bolos
              </Text>
            </View>
          ) : null}
          <View className="rounded-full bg-secondary px-3 py-1">
            <Text className="text-xs font-semibold text-foreground">
              {completedCount} / {totalSessions} sesi
            </Text>
          </View>
        </View>
      </View>

      <View className="mt-4 flex-row items-start justify-between">
        {days.map((day, index) => {
          const isSelected = day.id === selectedDayId;
          const isToday = Boolean(day.isToday);
          const isRest = day.dayType === 'rest';
          const isCompleted = day.status === 'completed';
          const isMissed = day.status === 'missed';

          const showLeftLine = index > 0;
          const showRightLine = index < days.length - 1;
          const leftElapsed = todayIndex >= 0 && index <= todayIndex;
          const rightElapsed = todayIndex >= 0 && index < todayIndex;

          return (
            <Pressable
              key={day.id}
              accessibilityRole="button"
              accessibilityState={{ selected: isSelected }}
              accessibilityLabel={`${day.dayShort} ${day.dayNumber}${
                isMissed ? ', bolos tidak latihan' : day.splitName ? `, ${day.splitName}` : ''
              }`}
              onPress={() => onSelectDay(day.id)}
              className="flex-1 items-center active:opacity-80">
              <Text
                className={cn(
                  'mb-2 text-2xs font-medium',
                  isSelected || isToday
                    ? 'font-semibold text-primary-light'
                    : isMissed
                      ? 'text-red-400'
                      : 'text-muted-foreground'
                )}>
                {day.dayShort}
              </Text>

              <View className="w-full flex-row items-center justify-center">
                <View className="flex-1 justify-center">
                  {showLeftLine ? (
                    <View
                      className={cn(
                        'h-[2px] w-full',
                        leftElapsed ? 'bg-primary' : 'bg-border'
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
                        ? 'border-workout bg-workout/20'
                        : isMissed
                          ? 'border-red-500/60 bg-destructive/20'
                          : isToday
                            ? 'border-primary bg-primary/15'
                            : isRest
                              ? 'border-dashed border-border bg-transparent'
                              : 'border-border bg-secondary/40'
                  )}>
                  {isCompleted && !isSelected ? (
                    <Check size={15} color={Tone.workout} strokeWidth={2.5} />
                  ) : isMissed && !isSelected ? (
                    <X size={15} color={Tone.dangerBright} strokeWidth={2.5} />
                  ) : isRest && !isSelected ? (
                    <Moon size={14} color={Tone.mutedForeground} strokeWidth={2} />
                  ) : (
                    <Text
                      className={cn(
                        'text-sm font-bold',
                        isSelected
                          ? 'text-primary-foreground'
                          : isToday
                            ? 'text-primary-light'
                            : 'text-foreground'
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
                        rightElapsed ? 'bg-primary' : 'bg-border'
                      )}
                    />
                  ) : null}
                </View>
              </View>

              <Text
                numberOfLines={1}
                className={cn(
                  'mt-2 text-2xs',
                  isMissed
                    ? 'font-semibold text-red-400'
                    : day.splitName
                      ? isSelected || isToday
                        ? 'font-semibold text-foreground'
                        : 'text-muted-foreground'
                      : 'text-muted-foreground/50'
                )}>
                {isMissed ? 'Bolos' : day.splitName || '-'}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </Card>
  );
}
