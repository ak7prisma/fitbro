import {
  AlertCircle,
  Calendar,
  CalendarClock,
  CircleCheck,
  Lock,
  RefreshCw,
  WifiOff,
} from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BentoGrid } from '@/components/ui/bento';
import { StatusBanner } from '@/components/ui/status-banner';
import { evaluateUserBioMetrics } from '@/core/engine/aggregators';
import type { SyncStatusType } from '@/core/store/seedData';
import { useFitBroStore, useStoreHydrated } from '@/core/store/useFitBroStore';
import {
  formatIndonesianDate,
  formatWeekRange,
  isFutureLocalDate,
  isWithinEditWindow,
  parseLocalDate,
} from '@/core/utils/date';
import { AiChatModal } from '@/features/ai/components/ai-chat-modal';
import { DraggableAiFab } from '@/features/ai/components/draggable-ai-fab';
import { AnalyticsSection } from '@/features/home/components/analytics-section';
import { BodyMetricsModal } from '@/features/home/components/body-metrics-modal';
import { HomeSkeleton } from '@/features/home/components/home-skeleton';
import { NutritionCard } from '@/features/home/components/nutrition-card';
import { ScheduleCard } from '@/features/home/components/schedule-card';
import {
  buildAveragesSummary,
  buildDailyNutritionSummary,
  buildLatestPr,
  buildOverloadPreview,
  buildTodayScheduleSummary,
  buildVolumeByRange,
  buildWeightSummary,
} from '@/features/home/services/todayStats';
import { ConsistencyCalendarModal } from '@/features/recovery/components/consistency-calendar-modal';
import { resolveScheduleForDate } from '@/features/workout/services/weeklySchedule';
import { Tone } from '@/theme/tokens';

function SyncStatusPill({
  status,
  onPress,
}: {
  status: SyncStatusType;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Sinkronkan ulang dengan Supabase"
      onPress={onPress}
      className="min-h-[38px] flex-row items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1.5 active:opacity-80">
      {status === 'syncing' ? (
        <>
          <RefreshCw size={14} color={Tone.primaryLight} strokeWidth={2} />
          <Text className="text-xs font-medium text-primary-light">Sync...</Text>
        </>
      ) : status === 'synced' ? (
        <>
          <CircleCheck size={14} color={Tone.workout} strokeWidth={2} />
          <Text className="text-xs font-medium text-workout">Tersinkron</Text>
        </>
      ) : status === 'error' ? (
        <>
          <AlertCircle size={14} color={Tone.dangerBright} strokeWidth={2} />
          <Text className="text-xs font-medium text-red-400">Sync gagal</Text>
        </>
      ) : (
        <>
          <WifiOff size={14} color={Tone.calorie} strokeWidth={2} />
          <Text className="text-xs font-medium text-calorie">
            {status === 'unconfigured' ? 'Env belum siap' : 'Offline'}
          </Text>
        </>
      )}
    </Pressable>
  );
}

export default function TodayScreen() {
  const insets = useSafeAreaInsets();
  const hydrated = useStoreHydrated();
  const [isBodyModalOpen, setIsBodyModalOpen] = useState(false);
  const [isCalendarOpen, setIsCalendarOpen] = useState(false);
  const [isAiChatOpen, setIsAiChatOpen] = useState(false);

  const todayDate = useFitBroStore((s) => s.todayDate);
  const selectedDate = useFitBroStore((s) => s.selectedDate);
  const setSelectedDate = useFitBroStore((s) => s.setSelectedDate);
  const syncStatus = useFitBroStore((s) => s.syncStatus);
  const syncError = useFitBroStore((s) => s.syncError);
  const bootstrapCloudSync = useFitBroStore((s) => s.bootstrapCloudSync);

  const targets = useFitBroStore((s) => s.targets);
  const profile = useFitBroStore((s) => s.profile);
  const dailyModules = useFitBroStore((s) => s.dailyModules);
  const bodyMetrics = useFitBroStore((s) => s.bodyMetrics);
  const mealItems = useFitBroStore((s) => s.mealItems);
  const hydrationLogs = useFitBroStore((s) => s.hydrationLogs);
  const recoveryLogs = useFitBroStore((s) => s.recoveryLogs);
  const workoutSchedules = useFitBroStore((s) => s.workoutSchedules);
  const weeklyTemplate = useFitBroStore((s) => s.weeklyTemplate);
  const workoutSets = useFitBroStore((s) => s.workoutSets);
  const saveBodyMetrics = useFitBroStore((s) => s.saveBodyMetrics);

  const selectedDateObj = useMemo(() => parseLocalDate(selectedDate), [selectedDate]);
  const isToday = selectedDate === todayDate;
  const isFuture = isFutureLocalDate(selectedDate, todayDate);
  const isReadOnly = !isFuture && !isWithinEditWindow(selectedDate, todayDate);

  const scheduleSummary = useMemo(
    () =>
      buildTodayScheduleSummary(
        resolveScheduleForDate(selectedDate, workoutSchedules, weeklyTemplate)
      ),
    [selectedDate, weeklyTemplate, workoutSchedules]
  );
  const dailyNutrition = useMemo(
    () =>
      buildDailyNutritionSummary({
        selectedDate,
        mealItems,
        hydrationLogs,
        recoveryLogs,
        targets,
      }),
    [hydrationLogs, mealItems, recoveryLogs, selectedDate, targets]
  );
  const volumeByRange = useMemo(
    () => buildVolumeByRange(workoutSets, todayDate),
    [todayDate, workoutSets]
  );
  const weightSummary = useMemo(
    () => buildWeightSummary(bodyMetrics, profile.weightKg),
    [bodyMetrics, profile.weightKg]
  );
  const bioSummary = useMemo(
    () =>
      evaluateUserBioMetrics({
        weightKg: weightSummary.currentKg > 0 ? weightSummary.currentKg : profile.weightKg,
        heightCm: profile.heightCm,
        ageYears: profile.ageYears,
      }),
    [profile.ageYears, profile.heightCm, profile.weightKg, weightSummary.currentKg]
  );
  const averagesSummary = useMemo(
    () => buildAveragesSummary({ mealItems, recoveryLogs, targets }),
    [mealItems, recoveryLogs, targets]
  );
  const latestPr = useMemo(() => buildLatestPr(workoutSets), [workoutSets]);
  const overloadPreview = useMemo(
    () =>
      buildOverloadPreview({
        workoutSets,
        recoveryLogs,
        targetSleepMin: targets.targetSleepMin,
      }),
    [recoveryLogs, targets.targetSleepMin, workoutSets]
  );

  return (
    <View className="flex-1 bg-background">
      {!hydrated ? (
        <HomeSkeleton />
      ) : (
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
            <View className="mt-1 flex-row items-center gap-2">
              <Text className="text-sm text-muted-foreground">
                {formatIndonesianDate(selectedDateObj)}
              </Text>
              {!isToday ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Kembali ke hari ini"
                  onPress={() => setSelectedDate(todayDate)}
                  className="rounded-full bg-primary/15 px-2 py-0.5">
                  <Text className="text-2xs font-semibold text-primary-light">Ke hari ini</Text>
                </Pressable>
              ) : null}
            </View>
          </View>

          <View className="flex-row items-center gap-2">
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Buka kalender riwayat"
              onPress={() => setIsCalendarOpen(true)}
              className="min-h-[38px] flex-row items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1.5 active:opacity-80">
              <Calendar size={14} color={Tone.primaryLight} strokeWidth={2} />
              <Text className="text-xs font-medium text-foreground">Kalender</Text>
            </Pressable>

            <SyncStatusPill status={syncStatus} onPress={() => void bootstrapCloudSync()} />
          </View>
        </View>

        {syncError ? (
          <StatusBanner
            variant="error"
            message={syncError}
            actionLabel="Coba lagi"
            onAction={() => void bootstrapCloudSync()}
            className="mt-2.5"
          />
        ) : null}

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

        <BentoGrid className="mt-3">
          <ScheduleCard schedule={scheduleSummary} />
          <NutritionCard nutrition={dailyNutrition} />
        </BentoGrid>
        <AnalyticsSection
          volume={volumeByRange}
          weight={weightSummary}
          averages={averagesSummary}
          bioSummary={bioSummary}
          latestPr={latestPr}
          overloadPreview={overloadPreview}
          weekLabel={formatWeekRange(selectedDateObj)}
          onPressLogWeight={() => setIsBodyModalOpen(true)}
        />
        </ScrollView>
      )}

      {hydrated ? <DraggableAiFab onPress={() => setIsAiChatOpen(true)} /> : null}

      <BodyMetricsModal
        visible={isBodyModalOpen}
        localDate={selectedDate}
        isReadOnly={isReadOnly || isFuture}
        initialData={bodyMetrics[selectedDate]}
        onClose={() => setIsBodyModalOpen(false)}
        onSave={(payload, status) => {
          const result = saveBodyMetrics(selectedDate, payload, status);
          if (result.ok) {
            setIsBodyModalOpen(false);
          }
        }}
      />

      <ConsistencyCalendarModal
        visible={isCalendarOpen}
        selectedDate={selectedDate}
        todayDate={todayDate}
        dailyModules={dailyModules}
        workoutSchedules={workoutSchedules}
        weeklyTemplate={weeklyTemplate}
        onSelectDate={setSelectedDate}
        onClose={() => setIsCalendarOpen(false)}
      />

      <AiChatModal visible={isAiChatOpen} onClose={() => setIsAiChatOpen(false)} />
    </View>
  );
}
