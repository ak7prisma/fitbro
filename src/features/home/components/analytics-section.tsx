import { router } from 'expo-router';
import { ArrowDownRight, ArrowUpRight, Flame, Moon, Trophy } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, Text, View, useWindowDimensions } from 'react-native';

import { Card } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { SegmentedControl } from '@/components/ui/segmented';
import { formatDuration } from '@/core/utils/date';
import { formatDecimal, formatThousands } from '@/core/utils/format';
import { Tone } from '@/theme/tokens';

import {
  RANGE_OPTIONS,
  type HomeSample,
  type MuscleVolume,
  type RangeKey,
} from '../home.sample';
import { Sparkline } from './sparkline';

function VolumeBar({ item, max }: { item: MuscleVolume; max: number }) {
  const percent = Math.max(6, Math.min(100, (item.sets / max) * 100));

  return (
    <View className="flex-row items-center gap-3">
      <Text className="w-[76px] text-sm text-muted-foreground">{item.muscle}</Text>
      <View className="h-2 flex-1 overflow-hidden rounded-full bg-white/10">
        <View className="h-full rounded-full bg-primary" style={{ width: `${percent}%` }} />
      </View>
      <Text className="w-7 text-right text-xs font-semibold text-foreground">{item.sets}</Text>
    </View>
  );
}

export function AnalyticsSection({
  volume,
  weight,
  nutrition,
  latestPr,
  weekLabel,
}: {
  volume: HomeSample['volume'];
  weight: HomeSample['weight'];
  nutrition: HomeSample['nutrition'];
  latestPr: HomeSample['latestPr'];
  weekLabel: string;
}) {
  const [range, setRange] = useState<RangeKey>('7D');
  const { width } = useWindowDimensions();
  const chartWidth = Math.min(Math.max(width - 64, 220), 520);

  const rows = volume[range];
  const maxSets = Math.max(...rows.map((row) => row.sets), 1);
  const weightDown = weight.changeKg <= 0;
  const TrendIcon = weightDown ? ArrowDownRight : ArrowUpRight;

  return (
    <View className="mt-6">
      <View className="flex-row items-center justify-between">
        <Text className="text-xl font-semibold text-foreground">Analytics</Text>
        <View className="rounded-full border border-border bg-card px-3 py-1">
          <Text className="text-xs font-medium text-muted-foreground">{weekLabel}</Text>
        </View>
      </View>

      <SegmentedControl
        options={RANGE_OPTIONS}
        value={range}
        onChange={(value) => setRange(value as RangeKey)}
        className="mt-3"
        accessibilityLabel="Rentang waktu analitik"
      />

      <Card className="mt-3 p-4">
        <View className="flex-row items-center justify-between">
          <Text className="text-sm font-medium text-foreground">Volume per otot</Text>
          <Text className="text-2xs text-muted-foreground">working set</Text>
        </View>
        <View className="mt-4 gap-3">
          {rows.map((item) => (
            <VolumeBar key={item.muscle} item={item} max={maxSets} />
          ))}
        </View>
      </Card>

      <Card className="mt-3 p-4">
        <View className="flex-row items-center justify-between">
          <Text className="text-sm font-medium text-foreground">Berat badan</Text>
          <View className="flex-row items-center gap-1">
            <TrendIcon
              size={14}
              color={weightDown ? Tone.workout : Tone.calorie}
              strokeWidth={2}
            />
            <Text
              className={
                weightDown ? 'text-sm font-semibold text-workout' : 'text-sm font-semibold text-calorie'
              }>
              {formatDecimal(weight.currentKg)} kg {weightDown ? 'turun' : 'naik'}
            </Text>
          </View>
        </View>
        <View className="mt-3">
          <Sparkline data={weight.series} width={chartWidth} height={52} id="weight-spark" />
        </View>
      </Card>

      <View className="mt-3 flex-row gap-3">
        <Card className="flex-1 p-3.5">
          <View className="flex-row items-center gap-1.5">
            <Moon size={13} color={Tone.recovery} strokeWidth={2} />
            <Text className="text-2xs uppercase tracking-wide text-muted-foreground">
              Rata-rata tidur
            </Text>
          </View>
          <Text className="mt-1.5 text-lg font-bold text-foreground">
            {formatDuration(nutrition.sleepAvgMinutes)}
          </Text>
          <Text className="text-2xs text-muted-foreground">
            Target {formatDuration(nutrition.sleepTargetMinutes)}
          </Text>
          <Progress
            value={(nutrition.sleepAvgMinutes / nutrition.sleepTargetMinutes) * 100}
            className="mt-2 h-1"
            indicatorClassName="bg-recovery"
          />
        </Card>

        <Card className="flex-1 p-3.5">
          <View className="flex-row items-center gap-1.5">
            <Flame size={13} color={Tone.calorie} strokeWidth={2} />
            <Text className="text-2xs uppercase tracking-wide text-muted-foreground">
              Rata-rata kalori
            </Text>
          </View>
          <Text className="mt-1.5 text-lg font-bold text-foreground">
            {formatThousands(nutrition.calorieAvg)}
          </Text>
          <Text className="text-2xs text-muted-foreground">
            Target {formatThousands(nutrition.calorieTarget)} kcal
          </Text>
          <Progress
            value={(nutrition.calorieAvg / nutrition.calorieTarget) * 100}
            className="mt-2 h-1"
            indicatorClassName="bg-calorie"
          />
        </Card>
      </View>

      <Card className="mt-3 p-4">
        <View className="flex-row items-center justify-between">
          <Text className="text-sm font-medium text-foreground">PR terbaru</Text>
          <Pressable
            accessibilityRole="link"
            accessibilityLabel="Lihat semua personal record"
            hitSlop={12}
            onPress={() => router.push('/workout')}
            className="px-1">
            <Text className="text-sm font-semibold text-primary-light">Lihat</Text>
          </Pressable>
        </View>
        <View className="mt-1 flex-row items-center gap-3">
          <View className="h-10 w-10 items-center justify-center rounded-full bg-primary/15">
            <Trophy size={18} color={Tone.primaryLight} strokeWidth={2} />
          </View>
          <View className="flex-1">
            <Text className="text-sm font-semibold text-foreground">{latestPr.exercise}</Text>
            <Text className="text-xs text-muted-foreground">
              {latestPr.weightKg} kg x {latestPr.reps} · est. 1RM {latestPr.estOneRepMaxKg} kg
            </Text>
          </View>
        </View>
      </Card>
    </View>
  );
}
