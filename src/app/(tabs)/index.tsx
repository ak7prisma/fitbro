import { router } from 'expo-router';
import {
  CalendarClock,
  ChevronLeft,
  ChevronRight,
  CircleCheck,
  Lock,
  MessageSquareText,
  WifiOff,
} from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  aggregateMuscleVolume,
  averageIgnoringNull,
  estimateOneRepMaxEpley,
} from '@/core/engine/aggregators';
import { evaluateProgressiveOverload } from '@/core/engine/progressiveOverload';
import { useFitBroStore } from '@/core/store/useFitBroStore';
import {
  addDaysToLocalDate,
  formatIndonesianDate,
  formatWeekRange,
  isFutureLocalDate,
  isWithinEditWindow,
  parseLocalDate,
} from '@/core/utils/date';
import { formatDecimal } from '@/core/utils/format';
import { AnalyticsSection } from '@/features/home/components/analytics-section';
import { BodyMetricsModal } from '@/features/home/components/body-metrics-modal';
import { ModuleStatusCard } from '@/features/home/components/module-status-card';
import { NutritionCard } from '@/features/home/components/nutrition-card';
import { ScheduleCard } from '@/features/home/components/schedule-card';
import { Tone } from '@/theme/tokens';

export default function TodayScreen() {
  const insets = useSafeAreaInsets();
  const [isBodyModalOpen, setIsBodyModalOpen] = useState(false);

  const todayDate = useFitBroStore((s) => s.todayDate);
  const selectedDate = useFitBroStore((s) => s.selectedDate);
  const setSelectedDate = useFitBroStore((s) => s.setSelectedDate);
  const isOfflineSimulated = useFitBroStore((s) => s.isOfflineSimulated);
  const toggleOfflineMode = useFitBroStore((s) => s.toggleOfflineMode);

  const targets = useFitBroStore((s) => s.targets);
  const dailyModules = useFitBroStore((s) => s.dailyModules);
  const bodyMetrics = useFitBroStore((s) => s.bodyMetrics);
  const mealItems = useFitBroStore((s) => s.mealItems);
  const hydrationLogs = useFitBroStore((s) => s.hydrationLogs);
  const recoveryLogs = useFitBroStore((s) => s.recoveryLogs);
  const workoutSchedules = useFitBroStore((s) => s.workoutSchedules);
  const workoutSets = useFitBroStore((s) => s.workoutSets);
  const gymLocations = useFitBroStore((s) => s.gymLocations);
  const activeLocationId = useFitBroStore((s) => s.activeLocationId);
  const saveBodyMetrics = useFitBroStore((s) => s.saveBodyMetrics);

  const selectedDateObj = useMemo(() => parseLocalDate(selectedDate), [selectedDate]);
  const isToday = selectedDate === todayDate;
  const isFuture = isFutureLocalDate(selectedDate, todayDate);
  const isReadOnly = !isFuture && !isWithinEditWindow(selectedDate, todayDate);

  const currentModules = dailyModules[selectedDate] ?? {
    bodyStatus: 'empty' as const,
    bodyUpdatedAt: null,
    nutritionStatus: 'empty' as const,
    nutritionUpdatedAt: null,
    gymStatus: 'empty' as const,
    gymUpdatedAt: null,
    postureStatus: 'empty' as const,
    postureUpdatedAt: null,
    recoveryStatus: 'empty' as const,
    recoveryUpdatedAt: null,
  };

  const todaySchedule = workoutSchedules[selectedDate];
  const activeLocationName =
    gymLocations.find((loc) => loc.id === (todaySchedule?.locationId ?? activeLocationId))?.name ??
    'Gym Fitness Center';

  const scheduleSummary = useMemo(() => {
    if (!todaySchedule) {
      return {
        split: 'Belum dijadwalkan',
        focus: 'Atur jadwal latihan',
        exerciseCount: 0,
        location: activeLocationName,
        dayType: 'workout' as const,
        status: 'planned' as const,
      };
    }
    return {
      split: todaySchedule.splitName,
      focus: todaySchedule.muscleGroups.join(', '),
      exerciseCount: todaySchedule.exercises.length,
      location: activeLocationName,
      dayType: todaySchedule.dayType,
      status: todaySchedule.status,
    };
  }, [activeLocationName, todaySchedule]);

  const dailyNutrition = useMemo(() => {
    const activeMeals = mealItems.filter(
      (item) => item.localDate === selectedDate && item.deletedAt === null
    );
    const calories = activeMeals.reduce((sum, item) => sum + (item.calories ?? 0), 0);
    const protein = activeMeals.reduce((sum, item) => sum + (item.proteinG ?? 0), 0);
    const waterMl = hydrationLogs
      .filter((item) => item.localDate === selectedDate && item.deletedAt === null)
      .reduce((sum, item) => sum + item.amountMl, 0);
    const sleepMinutes = recoveryLogs[selectedDate]?.sleepMinutes ?? null;

    return {
      calories: Math.round(calories),
      calorieTarget: targets.targetCalories,
      protein: Math.round(protein),
      proteinTarget: targets.targetProteinG,
      waterMl: Math.round(waterMl),
      waterTargetMl: targets.targetWaterMl,
      sleepMinutes,
      sleepTargetMinutes: targets.targetSleepMin,
    };
  }, [hydrationLogs, mealItems, recoveryLogs, selectedDate, targets]);

  const volumeByRange = useMemo(() => {
    const activeSets = workoutSets.filter((s) => s.deletedAt === null);
    const mapRange = (daysBack: number) => {
      const cutoff = addDaysToLocalDate(todayDate, -daysBack);
      const subset = activeSets.filter((s) => s.localDate >= cutoff && s.localDate <= todayDate);
      return aggregateMuscleVolume(subset).map((item) => ({
        muscle: item.muscle,
        sets: item.workingSets,
      }));
    };
    return {
      '7D': mapRange(6),
      '14D': mapRange(13),
      '30D': mapRange(29),
    };
  }, [todayDate, workoutSets]);

  const weightSummary = useMemo(() => {
    const entries = Object.entries(bodyMetrics)
      .filter(([, value]) => value.weightKg !== null)
      .sort(([a], [b]) => a.localeCompare(b));
    const series = entries.map(([, value]) => value.weightKg as number);
    const currentKg = series.length > 0 ? series[series.length - 1] : 72.4;
    const firstKg = series.length > 0 ? series[0] : currentKg;
    return {
      currentKg,
      changeKg: Number((currentKg - firstKg).toFixed(1)),
      series: series.length > 0 ? series : [72.4],
    };
  }, [bodyMetrics]);

  const averagesSummary = useMemo(() => {
    const sleepValues = Object.values(recoveryLogs).map((r) => r.sleepMinutes);
    const avgSleep = averageIgnoringNull(sleepValues);

    const caloriesByDate = new Map<string, number>();
    for (const item of mealItems) {
      if (item.deletedAt !== null || item.calories === null) continue;
      caloriesByDate.set(
        item.localDate,
        (caloriesByDate.get(item.localDate) ?? 0) + item.calories
      );
    }
    const avgCalories = averageIgnoringNull(Array.from(caloriesByDate.values()));

    return {
      sleepAvgMinutes: avgSleep !== null ? Math.round(avgSleep) : null,
      sleepTargetMinutes: targets.targetSleepMin,
      calorieAvg: avgCalories !== null ? Math.round(avgCalories) : null,
      calorieTarget: targets.targetCalories,
    };
  }, [mealItems, recoveryLogs, targets.targetCalories, targets.targetSleepMin]);

  const latestPr = useMemo(() => {
    const working = workoutSets.filter(
      (s) => s.deletedAt === null && s.setType === 'working' && s.weightKg && s.reps
    );
    if (working.length === 0) return null;
    const sorted = [...working].sort((a, b) => (b.weightKg ?? 0) - (a.weightKg ?? 0));
    const top = sorted[0];
    const weightKg = top.weightKg ?? 0;
    const reps = top.reps ?? 0;
    return {
      exercise: top.exerciseName,
      weightKg,
      reps,
      estOneRepMaxKg: estimateOneRepMaxEpley(weightKg, reps),
    };
  }, [workoutSets]);

  const overloadPreview = useMemo(() => {
    const targetName = 'Incline Dumbbell Press';
    const matchingSets = workoutSets.filter(
      (s) => s.deletedAt === null && s.exerciseName === targetName
    );
    const byDate = new Map<string, typeof matchingSets>();
    for (const s of matchingSets) {
      const list = byDate.get(s.localDate) ?? [];
      list.push(s);
      byDate.set(s.localDate, list);
    }
    const recentSessions = Array.from(byDate.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([localDate, sets]) => ({
        localDate,
        sets: sets.map((s) => ({
          setType: s.setType,
          weightKg: s.weightKg,
          reps: s.reps,
          rpe: s.rpe,
        })),
      }));
    const recentRecovery = Object.entries(recoveryLogs)
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-3)
      .map(([, rec]) => ({
        sleepMinutes: rec.sleepMinutes,
        targetSleepMinutes: targets.targetSleepMin,
        fatigueLevel: rec.fatigue,
      }));

    return {
      exerciseName: targetName,
      recommendation: evaluateProgressiveOverload({
        exerciseName: targetName,
        targetRepMin: 8,
        targetRepMax: 10,
        targetRpe: 8.5,
        recentSessions,
        recentRecovery,
      }),
    };
  }, [recoveryLogs, targets, workoutSets]);

  const currentBody = bodyMetrics[selectedDate];
  const weightHint =
    currentBody?.weightKg !== null && currentBody?.weightKg !== undefined
      ? `${formatDecimal(currentBody.weightKg)} kg`
      : 'Belum diisi';

  return (
    <View className="flex-1 bg-background">
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingTop: insets.top + 16,
          paddingBottom: 148,
          paddingHorizontal: 16,
        }}>
        <View className="flex-row items-start justify-between gap-2">
          <View className="flex-1">
            <Text className="text-2xl font-bold tracking-tight text-foreground">
              {isToday ? 'Hari ini' : 'Riwayat'}
            </Text>
            <Text className="mt-1 text-sm text-muted-foreground">
              {formatIndonesianDate(selectedDateObj)}
            </Text>
          </View>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={
              isOfflineSimulated
                ? 'Mode offline lokal aktif, ketuk untuk simulasi online'
                : 'Tersinkron lokal, ketuk untuk simulasi offline'
            }
            onPress={toggleOfflineMode}
            className="min-h-[36px] flex-row items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1.5 active:opacity-80">
            {isOfflineSimulated ? (
              <>
                <WifiOff size={14} color={Tone.calorie} strokeWidth={2} />
                <Text className="text-xs font-medium text-calorie">Offline lokal</Text>
              </>
            ) : (
              <>
                <CircleCheck size={14} color={Tone.workout} strokeWidth={2} />
                <Text className="text-xs font-medium text-muted-foreground">Tersinkron</Text>
              </>
            )}
          </Pressable>
        </View>

        <View className="mt-3 flex-row items-center justify-between gap-2 rounded-xl border border-border bg-card px-2 py-1.5">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Hari sebelumnya"
            onPress={() => setSelectedDate(addDaysToLocalDate(selectedDate, -1))}
            className="h-10 w-10 items-center justify-center rounded-lg active:bg-secondary">
            <ChevronLeft size={18} color={Tone.foreground} strokeWidth={2} />
          </Pressable>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Kembali ke hari ini"
            onPress={() => setSelectedDate(todayDate)}
            className="flex-1 items-center py-1.5">
            <Text className="text-xs font-semibold text-foreground">
              {isToday ? 'Hari ini (dapat diedit)' : `${selectedDate} · Ketuk ke hari ini`}
            </Text>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Hari berikutnya"
            onPress={() => setSelectedDate(addDaysToLocalDate(selectedDate, 1))}
            className="h-10 w-10 items-center justify-center rounded-lg active:bg-secondary">
            <ChevronRight size={18} color={Tone.foreground} strokeWidth={2} />
          </Pressable>
        </View>

        {isReadOnly ? (
          <View className="mt-3 flex-row items-center gap-2 rounded-xl border border-border bg-secondary/50 px-3.5 py-2.5">
            <Lock size={15} color={Tone.mutedForeground} strokeWidth={2} />
            <Text className="flex-1 text-xs leading-4 text-muted-foreground">
              Mode Read-Only: log lebih dari 7 hari lalu terkunci untuk menjaga konsistensi riwayat.
            </Text>
          </View>
        ) : null}

        {isFuture ? (
          <View className="mt-3 flex-row items-center gap-2 rounded-xl border border-primary/30 bg-primary-soft/60 px-3.5 py-2.5">
            <CalendarClock size={15} color={Tone.primaryLight} strokeWidth={2} />
            <Text className="flex-1 text-xs leading-4 text-muted-foreground">
              Tanggal mendatang: Anda dapat mengatur jadwal latihan, log aktual terkunci.
            </Text>
          </View>
        ) : null}

        <ModuleStatusCard
          modules={currentModules}
          weightLabel={weightHint}
          onOpenBodyModal={() => setIsBodyModalOpen(true)}
        />

        <ScheduleCard schedule={scheduleSummary} />
        <NutritionCard nutrition={dailyNutrition} />
        <AnalyticsSection
          volume={volumeByRange}
          weight={weightSummary}
          averages={averagesSummary}
          latestPr={latestPr}
          overloadPreview={overloadPreview}
          weekLabel={formatWeekRange(selectedDateObj)}
        />
      </ScrollView>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Buka FitBro AI"
        onPress={() => router.push('/ai')}
        style={{
          bottom: insets.bottom + 92,
          right: 20,
          backgroundColor: Tone.primaryStrong,
          shadowColor: Tone.primaryStrong,
          shadowOpacity: 0.45,
          shadowRadius: 16,
          shadowOffset: { width: 0, height: 8 },
          elevation: 12,
        }}
        className="absolute h-14 w-14 items-center justify-center rounded-full active:opacity-80">
        <MessageSquareText size={22} color={Tone.white} strokeWidth={2} />
      </Pressable>

      <BodyMetricsModal
        visible={isBodyModalOpen}
        localDate={selectedDate}
        isReadOnly={isReadOnly || isFuture}
        initialData={currentBody}
        onClose={() => setIsBodyModalOpen(false)}
        onSave={(payload, status) => {
          const result = saveBodyMetrics(selectedDate, payload, status);
          if (result.ok) {
            setIsBodyModalOpen(false);
          }
        }}
      />
    </View>
  );
}
