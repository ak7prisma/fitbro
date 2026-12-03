import { Beef, Droplet, Flame, Moon } from 'lucide-react-native';
import { Text, View } from 'react-native';

import { Card } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { formatDuration } from '@/core/utils/date';
import { formatDecimal, formatThousands } from '@/core/utils/format';
import { Tone } from '@/theme/tokens';

import { MiniStat } from './mini-stat';

export type TodayNutritionSummary = {
  calories: number;
  calorieTarget: number;
  protein: number;
  proteinTarget: number;
  waterMl: number;
  waterTargetMl: number;
  sleepMinutes: number | null;
  sleepTargetMinutes: number;
};

export function NutritionCard({ nutrition }: { nutrition: TodayNutritionSummary }) {
  const calorieProgress =
    nutrition.calorieTarget > 0 ? (nutrition.calories / nutrition.calorieTarget) * 100 : 0;

  return (
    <Card className="mt-3 p-4">
      <View className="flex-row items-center justify-between">
        <View className="flex-row items-center gap-2">
          <View className="h-8 w-8 items-center justify-center rounded-full bg-calorie/15">
            <Flame size={16} color={Tone.calorie} strokeWidth={2} />
          </View>
          <Text className="text-sm font-medium text-foreground">Kalori hari ini</Text>
        </View>
        <Text className="text-xs text-muted-foreground">
          Target {formatThousands(nutrition.calorieTarget)} kcal
        </Text>
      </View>

      <View className="mt-3 flex-row items-baseline gap-1">
        <Text className="text-4xl font-extrabold tracking-tight text-foreground">
          {formatThousands(nutrition.calories)}
        </Text>
        <Text className="text-sm text-muted-foreground">kcal</Text>
      </View>

      <Progress value={calorieProgress} className="mt-3 h-2.5" indicatorClassName="bg-calorie" />

      <View className="mt-4 flex-row gap-3">
        <MiniStat
          icon={Beef}
          color={Tone.protein}
          label="Protein"
          value={`${nutrition.protein} / ${nutrition.proteinTarget} g`}
          progress={nutrition.proteinTarget > 0 ? nutrition.protein / nutrition.proteinTarget : 0}
          indicatorClassName="bg-protein"
        />
        <MiniStat
          icon={Droplet}
          color={Tone.hydration}
          label="Air"
          value={`${formatDecimal(nutrition.waterMl / 1000, 2)} / ${formatDecimal(
            nutrition.waterTargetMl / 1000,
            1
          )} L`}
          progress={nutrition.waterTargetMl > 0 ? nutrition.waterMl / nutrition.waterTargetMl : 0}
          indicatorClassName="bg-hydration"
        />
        <MiniStat
          icon={Moon}
          color={Tone.recovery}
          label="Tidur"
          value={
            nutrition.sleepMinutes !== null ? formatDuration(nutrition.sleepMinutes) : 'Belum diisi'
          }
          progress={
            nutrition.sleepMinutes !== null && nutrition.sleepTargetMinutes > 0
              ? nutrition.sleepMinutes / nutrition.sleepTargetMinutes
              : 0
          }
          indicatorClassName="bg-recovery"
        />
      </View>
    </Card>
  );
}
