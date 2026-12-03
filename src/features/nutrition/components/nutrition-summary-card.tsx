import { Text, View } from 'react-native';

import { Card } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { formatThousands } from '@/core/utils/format';

import type { NutritionTargets } from '../nutrition.sample';
import type { DailyNutritionTotals } from '../services/nutritionStats';

type NutritionSummaryCardProps = {
  totals: DailyNutritionTotals;
  targets: NutritionTargets;
};

function MacroColumn({
  label,
  current,
  target,
}: {
  label: string;
  current: number;
  target: number;
}) {
  const pct = target > 0 ? (current / target) * 100 : 0;

  return (
    <View className="flex-1">
      <Text className="text-xs text-muted-foreground">{label}</Text>
      <Text numberOfLines={1} className="mt-1 text-sm font-bold text-foreground">
        {current} / {target} g
      </Text>
      <Progress value={pct} className="mt-2 h-1.5" indicatorClassName="bg-primary-light" />
    </View>
  );
}

export function NutritionSummaryCard({ totals, targets }: NutritionSummaryCardProps) {
  const remaining = targets.calories - totals.calories;
  const caloriePct = targets.calories > 0 ? (totals.calories / targets.calories) * 100 : 0;

  return (
    <Card className="mt-4 p-4">
      <View className="flex-row items-baseline justify-between gap-2">
        <View className="flex-row items-baseline gap-1.5">
          <Text className="text-4xl font-extrabold tracking-tight text-foreground">
            {formatThousands(totals.calories)}
          </Text>
          <Text className="text-sm text-muted-foreground">
            / {formatThousands(targets.calories)} kcal
          </Text>
        </View>
        <Text className="text-sm font-semibold text-primary-light">
          {remaining >= 0
            ? `${formatThousands(remaining)} sisa`
            : `+${formatThousands(Math.abs(remaining))} berlebih`}
        </Text>
      </View>

      <Progress value={caloriePct} className="mt-3 h-2.5" indicatorClassName="bg-primary-light" />

      <View className="mt-4 flex-row gap-3">
        <MacroColumn label="Protein" current={totals.proteinG} target={targets.proteinG} />
        <MacroColumn label="Karbo" current={totals.carbsG} target={targets.carbsG} />
        <MacroColumn label="Lemak" current={totals.fatG} target={targets.fatG} />
      </View>
    </Card>
  );
}
