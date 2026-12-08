import { Calendar } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { SegmentedControl } from '@/components/ui/segmented';
import { detectSessionPrs } from '@/core/engine/aggregators';
import type { WorkoutScheduleRecord } from '@/core/store/seedData';
import { useFitBroStore, useStoreHydrated } from '@/core/store/useFitBroStore';
import { addDaysToLocalDate, getMondayToSundayRange } from '@/core/utils/date';
import { ActiveWorkoutModal } from '@/features/workout/components/active-workout-modal';
import { ExerciseLibraryView } from '@/features/workout/components/exercise-library-view';
import { ScheduleManagerModal } from '@/features/workout/components/schedule-manager-modal';
import { TodayPrCard } from '@/features/workout/components/today-pr-card';
import { TodayWorkoutCard } from '@/features/workout/components/today-workout-card';
import { WeekProgressCard } from '@/features/workout/components/week-progress-card';
import { WorkoutSkeleton } from '@/features/workout/components/workout-skeleton';
import { resolveScheduleForDate } from '@/features/workout/services/weeklySchedule';
import {
  buildDisplayedPrs,
  buildExerciseLibraryItems,
  buildLastPerformanceMap,
  buildLastRefLabelMap,
  buildWeekDayPlans,
  buildWorkoutOverloadHints,
  canStartWorkoutOnDate,
} from '@/features/workout/services/workoutPlanStats';
import type { WorkoutPrItem } from '@/features/workout/workout.sample';
import { Tone } from '@/theme/tokens';

type WorkoutTabKey = 'schedule' | 'library';

const WORKOUT_TABS: { value: WorkoutTabKey; label: string }[] = [
  { value: 'schedule', label: 'Jadwal' },
  { value: 'library', label: 'Library' },
];

export default function WorkoutScreen() {
  const insets = useSafeAreaInsets();
  const hydrated = useStoreHydrated();
  const [activeTab, setActiveTab] = useState<WorkoutTabKey>('schedule');
  const [isScheduleModalOpen, setIsScheduleModalOpen] = useState(false);
  const [activeSessionSchedule, setActiveSessionSchedule] =
    useState<WorkoutScheduleRecord | null>(null);

  const todayDate = useFitBroStore((s) => s.todayDate);
  const selectedDate = useFitBroStore((s) => s.selectedDate);
  const setSelectedDate = useFitBroStore((s) => s.setSelectedDate);
  const workoutSchedules = useFitBroStore((s) => s.workoutSchedules);
  const weeklyTemplate = useFitBroStore((s) => s.weeklyTemplate);
  const workoutPresets = useFitBroStore((s) => s.workoutPresets);
  const workoutSets = useFitBroStore((s) => s.workoutSets);
  const recoveryLogs = useFitBroStore((s) => s.recoveryLogs);
  const targets = useFitBroStore((s) => s.targets);
  const exercises = useFitBroStore((s) => s.exercises);

  const skipScheduledWorkout = useFitBroStore((s) => s.skipScheduledWorkout);
  const restoreScheduledWorkout = useFitBroStore((s) => s.restoreScheduledWorkout);
  const rescheduleWorkout = useFitBroStore((s) => s.rescheduleWorkout);
  const saveWeekdayTemplate = useFitBroStore((s) => s.saveWeekdayTemplate);
  const createWorkoutPreset = useFitBroStore((s) => s.createWorkoutPreset);
  const updateWorkoutPreset = useFitBroStore((s) => s.updateWorkoutPreset);
  const deleteWorkoutPreset = useFitBroStore((s) => s.deleteWorkoutPreset);
  const addCustomExercise = useFitBroStore((s) => s.addCustomExercise);
  const completeWorkoutSession = useFitBroStore((s) => s.completeWorkoutSession);

  const [sessionPrs, setSessionPrs] = useState<WorkoutPrItem[]>([]);

  const weekDates = useMemo(() => getMondayToSundayRange(todayDate).dates, [todayDate]);
  const activeDayId = weekDates.includes(selectedDate) ? selectedDate : todayDate;

  const lastPerformanceByExercise = useMemo(
    () => buildLastPerformanceMap(workoutSets),
    [workoutSets]
  );
  const lastRefLabelMap = useMemo(
    () => buildLastRefLabelMap(lastPerformanceByExercise),
    [lastPerformanceByExercise]
  );
  const weekDayPlans = useMemo(
    () =>
      buildWeekDayPlans({
        weekDates,
        todayDate,
        workoutSchedules,
        weeklyTemplate,
        lastPerformanceByExercise,
        workoutSets,
      }),
    [lastPerformanceByExercise, todayDate, weekDates, weeklyTemplate, workoutSchedules, workoutSets]
  );
  const selectedDayPlan = useMemo(
    () => weekDayPlans.find((d) => d.id === activeDayId) ?? weekDayPlans[weekDayPlans.length - 1],
    [activeDayId, weekDayPlans]
  );

  const selectedSchedule = useMemo(
    () => resolveScheduleForDate(activeDayId, workoutSchedules, weeklyTemplate) ?? null,
    [activeDayId, weeklyTemplate, workoutSchedules]
  );
  const overloadHints = useMemo(
    () =>
      buildWorkoutOverloadHints({
        selectedSchedule,
        workoutSets,
        recoveryLogs,
        targetSleepMin: targets.targetSleepMin,
      }),
    [recoveryLogs, selectedSchedule, targets.targetSleepMin, workoutSets]
  );
  const displayedPrs = useMemo(
    () => buildDisplayedPrs(activeDayId, sessionPrs, workoutSets),
    [activeDayId, sessionPrs, workoutSets]
  );
  const libraryItems = useMemo(
    () => buildExerciseLibraryItems(exercises, lastPerformanceByExercise),
    [exercises, lastPerformanceByExercise]
  );

  if (!hydrated) {
    return <WorkoutSkeleton />;
  }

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
              day={selectedDayPlan}
              rescheduledToDate={selectedSchedule?.rescheduledToDate}
              overloadHints={overloadHints}
              onStartWorkout={() => {
                if (!canStartWorkoutOnDate(selectedDayPlan.id, todayDate)) {
                  return;
                }
                if (selectedSchedule) {
                  setActiveSessionSchedule(selectedSchedule);
                } else {
                  setIsScheduleModalOpen(true);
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
          <ExerciseLibraryView items={libraryItems} onAddCustomExercise={addCustomExercise} />
        )}
      </ScrollView>

      <ScheduleManagerModal
        visible={isScheduleModalOpen}
        weeklyTemplate={weeklyTemplate}
        presets={workoutPresets}
        allExercises={exercises}
        onClose={() => setIsScheduleModalOpen(false)}
        onSaveWeekdayTemplate={saveWeekdayTemplate}
        onCreatePreset={createWorkoutPreset}
        onUpdatePreset={updateWorkoutPreset}
        onDeletePreset={deleteWorkoutPreset}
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
