import { Beef, Droplet, Flame, Moon } from 'lucide-react-native';
import { Text, View } from 'react-native';

import { Card } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { formatDecimal, formatThousands } from '@/core/utils/format';
import { formatDuration } from '@/core/utils/date';
import { Tone } from '@/theme/tokens';

import type { HomeSample } from '../home.sample';
import { MiniStat } from './mini-stat';

export function NutritionCard({ nutrition }: { nutrition: HomeSample['nutrition'] }) {
  const calorieProgress = (nutrition.calories / nutrition.calorieTarget) * 100;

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
          progress={nutrition.protein / nutrition.proteinTarget}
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
          progress={nutrition.waterMl / nutrition.waterTargetMl}
          indicatorClassName="bg-hydration"
        />
        <MiniStat
          icon={Moon}
          color={Tone.recovery}
          label="Tidur"
          value={formatDuration(nutrition.sleepMinutes)}
          progress={nutrition.sleepMinutes / nutrition.sleepTargetMinutes}
          indicatorClassName="bg-recovery"
        />
      </View>
    </Card>
  );
}
