import { router } from 'expo-router';
import {
  ArrowDownRight,
  ArrowUpRight,
  Flame,
  Moon,
  TrendingUp,
  Trophy,
} from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, Text, View, useWindowDimensions } from 'react-native';

import { BentoCell, BentoColumn, BentoRow } from '@/components/ui/bento';
import { Card } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { SegmentedControl } from '@/components/ui/segmented';
import type { UserBioMetricsSummary } from '@/core/engine/aggregators';
import type { ProgressiveOverloadRecommendation } from '@/core/engine/progressiveOverload';
import { formatDuration } from '@/core/utils/date';
import { formatDecimal, formatThousands } from '@/core/utils/format';
import { Tone } from '@/theme/tokens';

import { RANGE_OPTIONS, type MuscleVolume, type RangeKey } from '../home.sample';
import { Sparkline } from './sparkline';

type AnalyticsProps = {
  volume: Record<RangeKey, MuscleVolume[]>;
  weight: {
    currentKg: number;
    changeKg: number;
    series: number[];
  };
  averages: {
    sleepAvgMinutes: number | null;
    sleepTargetMinutes: number;
    calorieAvg: number | null;
    calorieTarget: number;
  };
  bioSummary: UserBioMetricsSummary;
  latestPr: {
    exercise: string;
    weightKg: number;
    reps: number;
    estOneRepMaxKg: number;
  } | null;
  overloadPreview: {
    exerciseName: string;
    recommendation: ProgressiveOverloadRecommendation;
  };
  weekLabel: string;
  onPressLogWeight?: () => void;
};

function VolumeBar({ item, max }: { item: MuscleVolume; max: number }) {
  const percent = Math.max(6, Math.min(100, (item.sets / max) * 100));

  return (
    <View className="flex-row items-center gap-3">
      <Text className="w-[84px] text-sm text-muted-foreground">{item.muscle}</Text>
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
  averages,
  bioSummary,
  latestPr,
  overloadPreview,
  weekLabel,
  onPressLogWeight,
}: AnalyticsProps) {
  const [range, setRange] = useState<RangeKey>('7D');
  const { width } = useWindowDimensions();

  const contentWidth = Math.max(260, width - 32);
  const weightInnerWidth = Math.max(80, Math.min(((contentWidth - 12) * 1.3) / 2.3 - 32, 520));

  const rows = volume[range];
  const maxSets = Math.max(...rows.map((row) => row.sets), 1);
  const weightDown = weight.changeKg <= 0;
  const TrendIcon = weightDown ? ArrowDownRight : ArrowUpRight;

  return (
    <View className="mt-6 gap-3">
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
        accessibilityLabel="Rentang waktu analitik"
      />

      <Card className="p-4">
        <View className="flex-row items-center justify-between">
          <Text className="text-sm font-medium text-foreground">Volume per otot</Text>
          <Text className="text-2xs text-muted-foreground">working set</Text>
        </View>
        {rows.length === 0 ? (
          <Text className="mt-3 text-xs text-muted-foreground">
            Belum ada working set tercatat pada rentang waktu ini.
          </Text>
        ) : (
          <View className="mt-4 gap-3">
            {rows.map((item) => (
              <VolumeBar key={item.muscle} item={item} max={maxSets} />
            ))}
          </View>
        )}
      </Card>

      <BentoRow>
        <BentoCell flex={1.3}>
          <Card className="h-full justify-between p-4">
            <View className="flex-row items-center justify-between gap-2">
              <Text className="text-sm font-medium text-foreground">Berat badan</Text>
              <View className="flex-row items-center gap-2">
                {weight.currentKg > 0 ? (
                  <View className="flex-row items-center gap-1">
                    <TrendIcon
                      size={14}
                      color={weightDown ? Tone.workout : Tone.calorie}
                      strokeWidth={2}
                    />
                    <Text
                      className={
                        weightDown
                          ? 'text-sm font-semibold text-workout'
                          : 'text-sm font-semibold text-calorie'
                      }>
                      {formatDecimal(weight.currentKg)} kg
                    </Text>
                  </View>
                ) : (
                  <Text className="text-xs text-muted-foreground">Belum diisi</Text>
                )}
              </View>
            </View>
            {weight.currentKg > 0 ? (
              <View className="mt-3">
                <Sparkline
                  data={weight.series}
                  width={weightInnerWidth}
                  height={52}
                  id="weight-spark"
                />
              </View>
            ) : (
              <Text className="mt-2 text-xs leading-4 text-muted-foreground">
                Ketuk Catat untuk mengisi berat badan, lingkar perut, dan kondisi tubuh hari ini.
              </Text>
            )}
            {onPressLogWeight ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Catat berat badan dan lingkar perut"
                hitSlop={10}
                onPress={onPressLogWeight}
                className="mt-3 self-start rounded-full bg-primary/15 px-3 py-1.5 active:opacity-80">
                <Text className="text-xs font-semibold text-primary-light">Catat</Text>
              </Pressable>
            ) : null}
          </Card>
        </BentoCell>

        <BentoColumn>
          <Card className="flex-1 justify-between p-3.5">
            <View className="flex-row items-center gap-1.5">
              <Moon size={13} color={Tone.recovery} strokeWidth={2} />
              <Text className="text-2xs uppercase tracking-wide text-muted-foreground">
                Rata-rata tidur
              </Text>
            </View>
            <View>
              <Text className="mt-1.5 text-lg font-bold text-foreground">
                {averages.sleepAvgMinutes !== null ? formatDuration(averages.sleepAvgMinutes) : '-'}
              </Text>
              <Text className="text-2xs text-muted-foreground">
                Target {formatDuration(averages.sleepTargetMinutes)}
              </Text>
              <Progress
                value={
                  averages.sleepAvgMinutes !== null && averages.sleepTargetMinutes > 0
                    ? (averages.sleepAvgMinutes / averages.sleepTargetMinutes) * 100
                    : 0
                }
                className="mt-2 h-1"
                indicatorClassName="bg-recovery"
              />
            </View>
          </Card>

          <Card className="flex-1 justify-between p-3.5">
            <View className="flex-row items-center gap-1.5">
              <Flame size={13} color={Tone.calorie} strokeWidth={2} />
              <Text className="text-2xs uppercase tracking-wide text-muted-foreground">
                Rata-rata kalori
              </Text>
            </View>
            <View>
              <Text className="mt-1.5 text-lg font-bold text-foreground">
                {averages.calorieAvg !== null ? formatThousands(averages.calorieAvg) : '-'}
              </Text>
              <Text className="text-2xs text-muted-foreground">
                Target {formatThousands(averages.calorieTarget)} kcal
              </Text>
              <Progress
                value={
                  averages.calorieAvg !== null && averages.calorieTarget > 0
                    ? (averages.calorieAvg / averages.calorieTarget) * 100
                    : 0
                }
                className="mt-2 h-1"
                indicatorClassName="bg-calorie"
              />
            </View>
          </Card>
        </BentoColumn>
      </BentoRow>

      <Card className="p-4">
        <View className="flex-row items-center gap-2">
          <View className="h-9 w-9 items-center justify-center rounded-full bg-workout/15">
            <TrendingUp size={16} color={Tone.workout} strokeWidth={2} />
          </View>
          <View className="flex-1">
            <Text className="text-2xs font-semibold uppercase tracking-wider text-workout">
              Progressive Overload · {overloadPreview.exerciseName}
            </Text>
            <Text className="mt-0.5 text-sm font-semibold text-foreground">
              {overloadPreview.recommendation.label}
            </Text>
          </View>
        </View>
        <Text className="mt-2 text-xs leading-5 text-muted-foreground">
          {overloadPreview.recommendation.rationale}
        </Text>
      </Card>

      <Card className="p-4">
        <View className="flex-row items-center justify-between gap-2">
          <View className="flex-1">
            <Text className="text-sm font-medium text-foreground">Data Fisik & Analisis AI</Text>
            <Text className="mt-0.5 text-2xs text-muted-foreground">
              Kelengkapan profil: {bioSummary.completedFields}/{bioSummary.totalFields} metrik inti
            </Text>
          </View>
          <Pressable
            accessibilityRole="link"
            accessibilityLabel="Edit data berat, tinggi, dan umur di Settings"
            hitSlop={10}
            onPress={() => router.push('/settings')}
            className="rounded-full bg-primary/15 px-3 py-1.5 active:opacity-80">
            <Text className="text-xs font-semibold text-primary-light">
              {bioSummary.isCompleteForAnalysis ? 'Edit' : 'Lengkapi'}
            </Text>
          </Pressable>
        </View>

        <View className="mt-3 flex-row gap-2">
          <View className="flex-1 rounded-xl border border-border bg-background/60 p-2.5">
            <Text className="text-[10px] font-semibold uppercase text-muted-foreground">Berat</Text>
            <Text className="mt-0.5 text-sm font-bold text-foreground">
              {bioSummary.weightKg !== null ? `${formatDecimal(bioSummary.weightKg)} kg` : '-'}
            </Text>
          </View>
          <View className="flex-1 rounded-xl border border-border bg-background/60 p-2.5">
            <Text className="text-[10px] font-semibold uppercase text-muted-foreground">Tinggi</Text>
            <Text className="mt-0.5 text-sm font-bold text-foreground">
              {bioSummary.heightCm !== null ? `${formatDecimal(bioSummary.heightCm, 0)} cm` : '-'}
            </Text>
          </View>
          <View className="flex-1 rounded-xl border border-border bg-background/60 p-2.5">
            <Text className="text-[10px] font-semibold uppercase text-muted-foreground">Umur</Text>
            <Text className="mt-0.5 text-sm font-bold text-foreground">
              {bioSummary.ageYears !== null ? `${bioSummary.ageYears} thn` : '-'}
            </Text>
          </View>
        </View>

        {bioSummary.bmi !== null ? (
          <View className="mt-2.5 flex-row flex-wrap items-center gap-x-3 gap-y-1 rounded-xl border border-border/80 bg-secondary/40 px-3 py-2">
            <Text className="text-xs font-medium text-foreground">
              BMI {formatDecimal(bioSummary.bmi)} ({bioSummary.bmiCategory})
            </Text>
            {bioSummary.estimatedProteinMinG !== null && bioSummary.estimatedProteinMaxG !== null ? (
              <Text className="text-xs text-muted-foreground">
                Protein ideal {bioSummary.estimatedProteinMinG}-{bioSummary.estimatedProteinMaxG} g/hari
              </Text>
            ) : null}
            {bioSummary.estimatedBmrKcal !== null ? (
              <Text className="text-xs text-muted-foreground">
                Est. BMR {formatThousands(bioSummary.estimatedBmrKcal)} kcal
              </Text>
            ) : null}
          </View>
        ) : (
          <Text className="mt-2.5 text-xs leading-4 text-muted-foreground">
            Isi berat badan, tinggi badan, dan umur di Profil agar AI dapat menghitung kebutuhan
            protein, BMI, estimasi BMR, serta rekomendasi latihan yang lebih presisi.
          </Text>
        )}
      </Card>

      {latestPr ? (
        <Card className="p-4">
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
          <View className="mt-2 flex-row items-center gap-3">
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
      ) : null}
    </View>
  );
}
