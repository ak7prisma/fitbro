import { Calendar } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { SegmentedControl } from '@/components/ui/segmented';
import { detectSessionPrs, estimateOneRepMaxEpley } from '@/core/engine/aggregators';
import { evaluateProgressiveOverload } from '@/core/engine/progressiveOverload';
import type { WorkoutScheduleRecord } from '@/core/store/seedData';
import { useFitBroStore } from '@/core/store/useFitBroStore';
import {
  addDaysToLocalDate,
  getShortDayName,
  parseLocalDate,
} from '@/core/utils/date';
import { formatDecimal } from '@/core/utils/format';
import { ActiveWorkoutModal } from '@/features/workout/components/active-workout-modal';
import { ExerciseLibraryView } from '@/features/workout/components/exercise-library-view';
import { ScheduleManagerModal } from '@/features/workout/components/schedule-manager-modal';
import { TodayPrCard } from '@/features/workout/components/today-pr-card';
import { TodayWorkoutCard } from '@/features/workout/components/today-workout-card';
import { WeekProgressCard } from '@/features/workout/components/week-progress-card';
import type {
  ExerciseLibraryItem,
  WorkoutDayPlan,
  WorkoutPrItem,
} from '@/features/workout/workout.sample';
import { Tone } from '@/theme/tokens';

type WorkoutTabKey = 'schedule' | 'library';

const WORKOUT_TABS: { value: WorkoutTabKey; label: string }[] = [
  { value: 'schedule', label: 'Jadwal' },
  { value: 'library', label: 'Library' },
];

export default function WorkoutScreen() {
  const insets = useSafeAreaInsets();
  const [activeTab, setActiveTab] = useState<WorkoutTabKey>('schedule');
  const [isScheduleModalOpen, setIsScheduleModalOpen] = useState(false);
  const [activeSessionSchedule, setActiveSessionSchedule] =
    useState<WorkoutScheduleRecord | null>(null);

  const todayDate = useFitBroStore((s) => s.todayDate);
  const selectedDate = useFitBroStore((s) => s.selectedDate);
  const setSelectedDate = useFitBroStore((s) => s.setSelectedDate);
  const workoutSchedules = useFitBroStore((s) => s.workoutSchedules);
  const workoutSets = useFitBroStore((s) => s.workoutSets);
  const recoveryLogs = useFitBroStore((s) => s.recoveryLogs);
  const targets = useFitBroStore((s) => s.targets);
  const gymLocations = useFitBroStore((s) => s.gymLocations);
  const activeLocationId = useFitBroStore((s) => s.activeLocationId);
  const exercises = useFitBroStore((s) => s.exercises);

  const skipScheduledWorkout = useFitBroStore((s) => s.skipScheduledWorkout);
  const restoreScheduledWorkout = useFitBroStore((s) => s.restoreScheduledWorkout);
  const rescheduleWorkout = useFitBroStore((s) => s.rescheduleWorkout);
  const toggleScheduleDayType = useFitBroStore((s) => s.toggleScheduleDayType);
  const updateScheduleSplit = useFitBroStore((s) => s.updateScheduleSplit);
  const setActiveGymLocation = useFitBroStore((s) => s.setActiveGymLocation);
  const addGymLocation = useFitBroStore((s) => s.addGymLocation);
  const addCustomExercise = useFitBroStore((s) => s.addCustomExercise);
  const completeWorkoutSession = useFitBroStore((s) => s.completeWorkoutSession);

  const [sessionPrs, setSessionPrs] = useState<WorkoutPrItem[]>([]);

  const activeLocation = useMemo(
    () => gymLocations.find((l) => l.id === activeLocationId) ?? gymLocations[0],
    [activeLocationId, gymLocations]
  );

  // Build 7-day rolling window ending on todayDate
  const weekDates = useMemo(() => {
    const arr: string[] = [];
    for (let offset = -6; offset <= 0; offset += 1) {
      arr.push(addDaysToLocalDate(todayDate, offset));
    }
    return arr;
  }, [todayDate]);

  const activeDayId = weekDates.includes(selectedDate) ? selectedDate : todayDate;

  // Map last weight/reps per exerciseId from workoutSets
  const lastPerformanceByExercise = useMemo(() => {
    const map: Record<string, { weightKg: number | null; reps: number | null }> = {};
    const activeSets = workoutSets
      .filter((s) => s.deletedAt === null && s.setType === 'working')
      .sort((a, b) => a.localDate.localeCompare(b.localDate));

    for (const s of activeSets) {
      map[s.exerciseId] = { weightKg: s.weightKg, reps: s.reps };
    }
    return map;
  }, [workoutSets]);

  const lastRefLabelMap = useMemo(() => {
    const out: Record<string, string> = {};
    for (const [exId, perf] of Object.entries(lastPerformanceByExercise)) {
      if (perf.weightKg !== null && perf.reps !== null) {
        out[exId] = `${formatDecimal(perf.weightKg, 1).replace(',0', '')} kg × ${perf.reps}`;
      }
    }
    return out;
  }, [lastPerformanceByExercise]);

  const weekDayPlans: WorkoutDayPlan[] = useMemo(() => {
    return weekDates.map((localDate) => {
      const sch = workoutSchedules[localDate];
      const parsed = parseLocalDate(localDate);
      const dayShort = getShortDayName(localDate);
      const dayNumber = parsed.getDate();

      if (!sch || sch.dayType === 'rest') {
        return {
          id: localDate,
          dayShort,
          dayNumber,
          isToday: localDate === todayDate,
          dayType: 'rest',
          splitName: 'Rest',
          status: 'rest',
          muscleGroups: ['Recovery'],
          exercises: [],
        };
      }

      return {
        id: localDate,
        dayShort,
        dayNumber,
        isToday: localDate === todayDate,
        dayType: 'workout',
        splitName: sch.splitName,
        status:
          sch.status === 'completed'
            ? 'completed'
            : sch.status === 'skipped' || sch.status === 'rescheduled'
              ? 'skipped'
              : 'planned',
        muscleGroups: sch.muscleGroups,
        exercises: sch.exercises.map((t) => {
          const perf = lastPerformanceByExercise[t.exerciseId];
          return {
            id: t.id,
            name: t.name,
            targetSets: t.targetSets,
            repMin: t.repMin,
            repMax: t.repMax,
            targetRpe: t.targetRpe,
            lastWeightKg: perf?.weightKg ?? null,
            lastReps: perf?.reps ?? null,
          };
        }),
      };
    });
  }, [lastPerformanceByExercise, todayDate, weekDates, workoutSchedules]);

  const selectedDayPlan = useMemo(
    () => weekDayPlans.find((d) => d.id === activeDayId) ?? weekDayPlans[weekDayPlans.length - 1],
    [activeDayId, weekDayPlans]
  );

  const selectedSchedule = workoutSchedules[activeDayId] ?? null;

  // Compute deterministic progressive overload hints for each exercise in the selected day
  const overloadHints = useMemo(() => {
    const hints: Record<string, string> = {};
    if (!selectedSchedule) return hints;

    const recentRecovery = Object.entries(recoveryLogs)
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-3)
      .map(([, r]) => ({
        sleepMinutes: r.sleepMinutes,
        targetSleepMinutes: targets.targetSleepMin,
        fatigueLevel: r.fatigue,
      }));

    for (const target of selectedSchedule.exercises) {
      const exSets = workoutSets.filter(
        (s) => s.deletedAt === null && s.exerciseId === target.exerciseId
      );
      const byDate = new Map<string, typeof exSets>();
      for (const s of exSets) {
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

      if (recentSessions.length > 0) {
        const rec = evaluateProgressiveOverload({
          exerciseName: target.name,
          targetRepMin: target.repMin,
          targetRepMax: target.repMax,
          targetRpe: target.targetRpe,
          recentSessions,
          recentRecovery,
        });
        hints[target.id] = `Saran: ${rec.label}`;
      }
    }
    return hints;
  }, [recoveryLogs, selectedSchedule, targets.targetSleepMin, workoutSets]);

  // Display PRs: either newly detected session PRs or latest calculated PRs from history
  const displayedPrs: WorkoutPrItem[] = useMemo(() => {
    if (sessionPrs.length > 0) return sessionPrs;
    const flat = workoutSets.find((s) => s.exerciseId === 'lib-flat-bb' && s.deletedAt === null);
    const inc = workoutSets.find((s) => s.exerciseId === 'lib-incline-db' && s.deletedAt === null);
    const items: WorkoutPrItem[] = [];
    if (flat && flat.weightKg && flat.reps) {
      items.push({
        id: 'pr-flat-bb',
        exerciseName: flat.exerciseName,
        weightKg: flat.weightKg,
        reps: flat.reps,
        estOneRepMaxKg: estimateOneRepMaxEpley(flat.weightKg, flat.reps),
        deltaKg: 2.5,
      });
    }
    if (inc && inc.weightKg && inc.reps) {
      items.push({
        id: 'pr-incline-db',
        exerciseName: inc.exerciseName,
        weightKg: inc.weightKg,
        reps: inc.reps,
        estOneRepMaxKg: estimateOneRepMaxEpley(inc.weightKg, inc.reps),
        deltaKg: 2,
      });
    }
    return items;
  }, [sessionPrs, workoutSets]);

  const libraryItems: ExerciseLibraryItem[] = useMemo(
    () =>
      exercises
        .filter((e) => e.deletedAt === null)
        .map((e) => {
          const perf = lastPerformanceByExercise[e.id];
          return {
            id: e.id,
            name: e.name,
            primaryMuscle: e.primaryMuscle,
            secondaryMuscles: e.secondaryMuscles,
            equipment: e.equipment,
            availableAtHomeGym: activeLocation
              ? activeLocation.equipment.includes(e.equipment)
              : true,
            lastWeightKg: perf?.weightKg ?? null,
            lastReps: perf?.reps ?? null,
          };
        }),
    [activeLocation, exercises, lastPerformanceByExercise]
  );

  return (
    <View className="flex-1 bg-background">
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingTop: insets.top + 16,
          paddingBottom: 148,
          paddingHorizontal: 16,
        }}>
        <View className="flex-row items-center justify-between gap-3">
          <Text className="text-3xl font-bold tracking-tight text-foreground">Workout</Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Atur jadwal latihan"
            onPress={() => setIsScheduleModalOpen(true)}
            className="min-h-[44px] flex-row items-center gap-2 rounded-xl border border-border bg-card px-3.5 py-2 active:opacity-80">
            <Calendar size={16} color={Tone.foreground} strokeWidth={2} />
            <Text className="text-sm font-medium text-foreground">Atur jadwal</Text>
          </Pressable>
        </View>

        <SegmentedControl
          options={WORKOUT_TABS}
          value={activeTab}
          onChange={(value) => setActiveTab(value as WorkoutTabKey)}
          className="mt-4"
          accessibilityLabel="Tampilan Workout"
        />

        {activeTab === 'schedule' ? (
          <>
            <WeekProgressCard
              days={weekDayPlans}
              selectedDayId={selectedDayPlan.id}
              onSelectDay={setSelectedDate}
            />
            <TodayWorkoutCard
              day={{
                ...selectedDayPlan,
                status:
                  selectedSchedule?.status === 'rescheduled'
                    ? ('rescheduled' as WorkoutDayPlan['status'])
                    : selectedDayPlan.status,
              }}
              rescheduledToDate={selectedSchedule?.rescheduledToDate}
              overloadHints={overloadHints}
              onStartWorkout={() => {
                if (selectedSchedule) {
                  setActiveSessionSchedule(selectedSchedule);
                }
              }}
              onSkipWorkout={(dayId) => skipScheduledWorkout(dayId)}
              onRestoreWorkout={(dayId) => restoreScheduledWorkout(dayId)}
              onRescheduleNextDay={(dayId) =>
                rescheduleWorkout(dayId, addDaysToLocalDate(dayId, 1))
              }
              onOpenScheduleManager={() => setIsScheduleModalOpen(true)}
            />
            <TodayPrCard items={displayedPrs} />
          </>
        ) : (
          <ExerciseLibraryView
            items={libraryItems}
            activeLocationName={activeLocation?.name ?? 'Gym Fitness Center'}
            onAddCustomExercise={addCustomExercise}
          />
        )}
      </ScrollView>

      <ScheduleManagerModal
        visible={isScheduleModalOpen}
        days={weekDayPlans}
        gymLocations={gymLocations}
        activeLocationId={activeLocationId}
        onClose={() => setIsScheduleModalOpen(false)}
        onToggleDayType={toggleScheduleDayType}
        onUpdateDaySplit={updateScheduleSplit}
        onSelectLocation={setActiveGymLocation}
        onAddLocation={addGymLocation}
      />

      <ActiveWorkoutModal
        schedule={activeSessionSchedule}
        lastRefByExercise={lastRefLabelMap}
        onClose={() => setActiveSessionSchedule(null)}
        onFinishSession={(localDate, sets) => {
          const priorBest: Record<string, number> = {};
          for (const [exId, perf] of Object.entries(lastPerformanceByExercise)) {
            if (perf.weightKg !== null) priorBest[exId] = perf.weightKg;
          }
          const detected = detectSessionPrs(
            sets.map((s) => ({ ...s, localDate })),
            priorBest
          );
          if (detected.length > 0) {
            setSessionPrs(
              detected.map((d) => ({
                id: `pr-${d.exerciseId}-${Date.now()}`,
                exerciseName: d.exerciseName,
                weightKg: d.weightKg,
                reps: d.reps,
                estOneRepMaxKg: d.estOneRepMaxKg,
                deltaKg: d.deltaKg,
              }))
            );
          }
          completeWorkoutSession(localDate, sets);
          setActiveSessionSchedule(null);
        }}
      />
    </View>
  );
}
